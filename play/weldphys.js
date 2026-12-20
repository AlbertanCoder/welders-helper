// play/weldphys.js: the welding engine (ROADMAP Chapter 1, job 3). Plain JavaScript, no Three.js: the same code runs in node tests
// (tests/check_weldphys.js), the sandbox (lab/weld.html) and the game. How it's built: research/weldphys_design.md; numbers: research/weld_physics.md.
// Units: mm, s, J, K, kg (power W, so conductivity is W/(mm K)).
//
// Step 1, heat (this part): the steel around the arc as columns of metal (x across the joint, y along it), each a slab from zb to zt
// cut into nz layers that follow the slab. Every cell carries its enthalpy, so melting and freezing take and give their latent heat;
// temperature comes from a table. Heat moves by conduction with steel's own k(T) and cp(T), in locally one-dimensional implicit
// steps (stable at any step, energy exact), and leaves the top and underside by radiation and air. The window moves with the arc:
// rows that fall out the back go to a coarse record of the whole joint, rows coming in ahead start from it.
(function () {
'use strict';
const SIG = 5.670e-14;                                   // Stefan-Boltzmann, W/(mm2 K4)
// Low-carbon line-pipe steel against temperature (K). Sources and ranges: research/weld_physics.md. cp in J/(kg K), k in W/(m K).
const STEEL = {
  rho: 7.8e-6,                                           // kg/mm3 (solid 7.85, liquid about 7.0; the liquid's volume change is left out of the heat)
  Ts: 1753, Tl: 1793, L: 2.7e5,                          // solidus and liquidus (1480 and 1520 C), latent heat J/kg
  T:  [300, 500, 700, 900, 1000, 1040, 1100, 1200, 1400, 1600, 1753, 1793, 2500, 4000],
  cp: [460, 530, 620, 780, 950, 1200, 700, 650, 650, 670, 690, 800, 820, 820],
  k:  [52, 48, 41, 34, 30, 29, 27, 28, 30, 32, 33, 35, 40, 40],
  kLiq: 2.5,                                             // a model, stated: the stirring inside a real pool (Marangoni flow) carries heat a height field can't, so the liquid conducts this many times more
  eps: 0.8, epsLiq: 0.35, hAir: 1e-5,                    // emissivity of oxidised solid and of liquid steel; air 10 W/(m2 K) = 1e-5 W/(mm2 K)
};
const DETAIL = {                                          // PC first (Shad, 19 Dec): the same physics at every level, finer and fuller as it goes up
  low:    { dx: .4,  nz: 3, spk: 150,  smk: 300 },        // spk, smk: the most spatter and smoke parcels in the air at once
  medium: { dx: .25, nz: 4, spk: 400,  smk: 800 },
  high:   { dx: .15, nz: 6, spk: 1500, smk: 3000 },
  ultra:  { dx: .1,  nz: 8, spk: 4000, smk: 8000 },
};
const lerpTab = (X, Y, x) => { if (x <= X[0]) return Y[0]; const n = X.length - 1; if (x >= X[n]) return Y[n];
  let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X[m] <= x) lo = m; else hi = m } return Y[lo] + (Y[hi] - Y[lo]) * (x - X[lo]) / (X[hi] - X[lo]) };

// the material's tables: e(T) per kg with the latent heat spread linearly over the mushy range, its inverse, its slope, k(T)
function material(M) {
  const T0 = 200, T1 = 4200, n = T1 - T0, e = new Float64Array(n + 1), ce = new Float64Array(n + 1), kt = new Float64Array(n + 1);
  const fl = T => T <= M.Ts ? 0 : T >= M.Tl ? 1 : (T - M.Ts) / (M.Tl - M.Ts);
  e[0] = 0;
  for (let i = 0; i <= n; i++) {
    const T = T0 + i, cp = lerpTab(M.T, M.cp, T) + (T > M.Ts && T < M.Tl ? M.L / (M.Tl - M.Ts) : 0);
    ce[i] = cp; kt[i] = lerpTab(M.T, M.k, T) * 1e-3 * (1 + (M.kLiq - 1) * fl(T));
    if (i) e[i] = e[i - 1] + .5 * (ce[i - 1] + cp);
  }
  const NI = 16384, emax = e[n], inv = new Float32Array(NI + 1);  // e -> T, uniform in e
  for (let q = 0, i = 0; q <= NI; q++) { const ev = emax * q / NI; while (i < n - 1 && e[i + 1] < ev) i++; inv[q] = T0 + i + (ev - e[i]) / Math.max(1e-9, e[i + 1] - e[i]) }
  const idx = T => { const x = T - T0; return x <= 0 ? 0 : x >= n ? n - 1e-6 : x };
  return {
    M, fl, emax,
    eOf: T => { const x = idx(T), i = x | 0, f = x - i; return e[i] + (e[Math.min(n, i + 1)] - e[i]) * f },
    TOf: ev => { const x = Math.max(0, Math.min(NI - 1e-6, ev / emax * NI)), i = x | 0, f = x - i; return inv[i] + (inv[i + 1] - inv[i]) * f },
    cOf: T => ce[idx(T) | 0],                             // de/dT, J/(kg K), the latent heat included in the mushy range
    kOf: T => kt[idx(T) | 0],                             // W/(mm K)
    T0, n, ce, kt, inv, NI,                               // the raw tables, for the hot loops
    epsOf: T => T >= M.Tl ? M.epsLiq : T <= M.Ts ? M.eps : M.eps + (M.epsLiq - M.eps) * fl(T),
  };
}

// a new weld window. o: detail ('low'..'ultra' or {dx,nz}), t wall (mm), behind/ahead (mm of joint kept), xf (fine half-width), xmax (half-width),
// T0 (K, the pipe's temperature), joint: 'plate' (flat, for checks) or 'vee' (bevel, land, gap), props: a material (STEEL by default),
// losses: false to switch radiation and air off (for checks)
// ---- step 5: gas (research/weldphys_design.md "Step 5 as built"). Sieverts' constants for liquid iron, ppm by mass per root atm:
// hydrogen log K = -1900/T + 2.423 (S17), nitrogen log %N = -188/T - 1.25 (S19)
const KH = T => Math.pow(10, -1900 / T + 2.423), KN = T => 1e4 * Math.pow(10, -188 / T - 1.25);
// fH, fN: the arc's split gas dissolves past Sieverts (fH set so a 6010 at its working arc gives the measured 30-45 ml H/100 g, S13; fN stated,
// set so a 3 mm arc leaves about 95 ppm N in the weld metal and porosity starts between a 4 and a 5 mm arc, unverified: no maker gives a 6010 figure);
// km: how fast the stirred pool evens its gas out (1/s, stated); trap: the share of the bubbles formed at a freezing front that it catches (stated, set so a 6 mm arc's pores come
// to a few per cent of the weld, unverified); kA, kS: how fast the liquid nears the arc's gas under it, and gives hydrogen back to the air elsewhere (1/s, stated); ksH, ksN: the share
// the freezing solid keeps (hydrogen is trapped and diffuses out later; delta iron holds about 0.3 of the liquid's nitrogen, unverified);
// pBulk: the pressure a bubble needs to start in the pool away from a front (stated); pNuc: a bubble forms at the front past 1 atm plus a 0.05 mm bubble's surface tension, and only with the gas for at least that bubble; air0, airMm: air in the shield, 1% at a 3 mm arc,
// doubling every 1 mm longer (stated); tStir: how long the pool stays stirred once the arc goes out (s, stated); rP: a growing bubble draws its gas from about this far (mm,
// stated: scattered porosity sits a mm or more apart), so pores closer than that are one pore
// slag (research/weld_physics.md, S21): rho its density (kg/m3; cellulosic unverified, about 3000 used); Tf: it freezes into the crust below
// this (K; basic slag is fully molten at 1130-1230 C and rutile at 1240-1270, S21; cellulosic unverified, 1200 C used); vB: how fast the
// arc's push and gas blow it out over the pool (mm/s at the arc's pressure width, falling off as a wall jet does, stated); kd: how much the
// jet leans with the rod (times the rod's lean along the surface: a drag angle blows more slag back than forward, stated, set so a 15
// degree drag at 12 o'clock keeps the pool's front and the spot under the arc clear and lays the slag on the bead behind)
// M8 (19 Dec, night): molten slag is a liquid in its own right, so it spreads over any metal still above Tf, not only over the pool. It flows
// as a thin film (lubrication flow, flux per width rho g h^3 / (3 mu) down its free surface's slope and along gravity), with mu its
// viscosity: about 0.2 Pa s at 1500 C, rising as it cools with an activation energy of about 200 kJ/mol (Q/R = 24,000 K), so about 3 Pa s
// near Tf (stated: typical silicate welding slags run 0.1 to 0.5 Pa s molten; cellulosic slag unverified). And it's a poor conductor
// (k about 1 W/(m K), stated: silicate slags and glasses 0.5 to 1.5) on top of the bead, so its own surface, which radiates (eps 0.85, an
// oxide glass, stated) and meets the air, runs cooler than the metal under it: about 100 K at 1,500 K under half a millimetre
// hw: it wets the hot oxidised bead, so the levelling never drains a column below this film (mm, stated), and the crests stay coated
// sig: its surface tension, 0.4 N/m (stated: molten oxide slags run 0.3 to 0.5)
const SLAG = { rho: 3000, Tf: 1473, vB: 150, kd: 2, k: 1e-3, eps: .85, mu: .2, Tmu: 1773, Qmu: 24000, hw: .05, sig: .4 };
// shrinking (research/weld_physics.md): sA, sD: a weld's transverse shrinkage s = sA Aw/t + sD d (Aw its area, t the wall, d the root opening; the
// Blodgett attribution is unverified; TWI gives 1.5 to 3 mm for a whole 60 degree V butt weld, S22); Tl: the steel takes up load and pulls
// below this as it cools (K, about 600 C, stated); Lr: the weld behind that sets the gap just ahead (mm, stated); Lt: to the next tack, which
// holds the gap (mm: a quarter of an 8 inch pipe with four tacks, stated). The gap ahead closes by the mean shrinkage of the last Lr of weld,
// easing to none at the tack. A row's shrinkage comes on as it cools, by the thin-plate (2D Rosenthal) cooling of its centreline
const SHR = { sA: .2, sD: .05, Tl: 873, Lr: 50, Lt: 160 };
// particles: rhoA the air (kg/mm3), Cd a sphere's drag, eps a spark's emissivity (oxidised iron, stated), kA and nuA the air's conductivity
// (W/(mm K)) and kinematic viscosity (mm2/s), Tstick: spatter still this hot sticks where it lands (K, stated: soft near the solidus), rest
// and fric: a hard spark's bounce (normal kept, tangential kept, stated); Tg0: the coating's burning gas as it leaves the arc (K, stated: a
// hydrogen and carbon monoxide flame), v0 its speed up off the pool (mm/s, stated), alpha: how fast a rising parcel takes in air (the
// plume entrainment coefficient, about 0.1), turb: its curl as a share of its speed (stated); R the pipe's outside radius (8 inch, mm).
// The coating's gas burns as air mixes in: stated 40% hydrogen, 45% carbon monoxide, the rest CO2 and steam by volume (the hydrogen share
// unverified), so per kg of gas: heat 12 MJ (hydrogen 120 MJ/kg, CO 10.1) and 3.1 kg of air to burn it all (the oxygen it needs over
// air's 23%). cp: the hot gas's heat capacity (J/(kg K), stated); Tad: no hotter than hydrogen's flame in air, about 2400 K (dissociation).
// The flame is laminar (step 9a(3), 20 Dec): a root's coating gives about 0.01 g of gas a second, a flame of about 125 W, whose Reynolds number
// is tens to a hundred, so its fuel meets the air by diffusion at a thin sheet where they meet in proportion (Burke and Schumann), not by a
// turbulent plume's entrainment, which burnt it all within 10 mm and cooled it under 1,500 K by the first frame drawn. A laminar jet flame's
// length is Roper's (1977, round port, measured): L = Ro Q / ln(1 + 1/S), Ro 1330 (m per m3/s), Q the fuel's flow at room temperature (its
// mass flow over rhoF, 0.745 kg/m3 for the stated mix, 18 g/mol), S the moles of air a mole of fuel burns with (2.02 for the mix: lnS 0.402);
// about 45 mm at 90 A. So each parcel's fuel burns evenly over that length as it goes. Meanwhile the laminar flame draws in air as a laminar
// round jet does (Schlichting: its mass flow grows by 8 pi mu a metre of travel, whatever its speed, mu the gas's viscosity, 1.81e-5 Pa s at
// 293 K going as T^0.7), so each parcel, a 5 ms share of the flow, takes in 8 pi mu u te a second (te its share of time). The two agree: the
// middle of a Gaussian puff falls to the stoichiometric mixture (Burke and Schumann's flame tip) after about 45 mm, as Roper's length says.
// Once burnt out, the hot products rise as a plume and take in air by entrainment (alpha) as before.
// vw (try 3): the gas doesn't leave the arc straight up. The arc's own plasma jet (its force about 1e-4 I^2 newtons, ten times the coating
// gas's momentum) drives it into the pool, and it leaves the arc's foot along the steel as a wall jet, every way round, before it can rise:
// each parcel goes off along the surface at vw (stated 1.5 m/s, a random bearing) besides v0 up, so with the air it takes in it spreads
// about 10 mm each way first, the real plume's 16 to 20 mm width.
// M7, the smoke: each parcel also carries the welding fume made that frame (the rod's fume, measured: EPA AP-42 Table 12.19-1, total fume per
// kg of electrode consumed, E6010 25.6 g, E7018 18.4 g; mostly boiled off the tip and the drops, the pool's own iron, S.fume, a small part of
// it), and the soot its flame makes, soot (a share of the fuel burnt, stated 0.1%: the coating's gas is mostly hydrogen and carbon monoxide,
// which burn almost clean; a 6010's orange flame is mostly sodium's glow from the coating's binder, not soot), and the sodium boiled off with
// the fume (the rod's na, its share of the fume by mass: stated 3% for a 6010, whose coating is bound with sodium silicate (makers' safety
// sheets: sodium silicate 1 to 7% and sodium oxide under 2% of the electrode), so the fume carries about a tenth of the rod's sodium, the
// rest going to the slag; 0.5% for a 7018, bound mostly with potassium silicate), which play/weldfx.js draws as the flame's D-line glow
// Spatter burning in the air (step 9a(2) try 3, 20 Dec): a flying drop of liquid iron burns, Fe + O -> FeO giving 272 kJ a mole (NIST's
// heat of formation of FeO), so QO 17.0 MJ a kg of oxygen taken in and FeFeO 3.49 kg of iron burnt with it. Its oxygen arrives through the
// boundary layer like its heat leaves (the heat and mass analogy, Lewis number about 1): hc / cp of air a second a mm2 at the air's oxygen share
// Yo2 (0.233 by mass); eta, the share of that diffusion limit it reaches, is fitted so a fine drop burning in still air holds the measured
// 2,500 K of burning iron particles in air (single particles 2,300 to 2,800 K; diffusion-limited models overestimate it: research/spatter_burn.md).
// The air round the drop (kA, nuA) is taken at the film's mean temperature (conductivity as T^0.8, viscosity as T^1.7, from their 293 K
// values). Tox: it burns while its oxide is liquid (FeO melts at 1,650 K); under that a solid skin slows it to the slow scaling growth,
// taken as none. C0: its carbon (0.1%, a 6010's low-carbon core and deposit, stated). As oxygen comes in, the carbon makes carbon monoxide
// inside the drop; a share xP of drops (stated, fitted to the reference's bursts) hold it until the bubble bursts the drop once the oxygen
// taken in reaches the carbon's own (16/12 of it) times a spread of 0.5 to 1.5 (stated). The burst throws xF of the drop (stated half) as
// xN0 to xN1 fine pieces (stated 8 to 24, the reference's starburst, 4fuSXbIuuiU f0062, has 15 to 25 branches), out in all directions at the
// speed the bubble's surface energy gives them: its overpressure 2 gamma / rb (rb = xB of the drop's radius at rupture, stated: the bubble has
// grown to a thin shell) over its volume, shared as their kinetic energy. The carbon leaves as the gas, so the pieces don't burst again.
// Dust: a piece under 0.1 mm across (its oxide in) that has cooled under 1,000 K no longer glows and is too small to stick as a ball; it is let go as dust.
const PK = { rhoA: 1.2e-9, Cd: .47, eps: .6, kA: 2.6e-5, nuA: 15, Tstick: 1700, rest: .3, fric: .7, Tg0: 1900, v0: 500, alpha: .1, turb: .3, R: 109.5,
  heat: 12e6, air: 3.1, cp: 1200, Tad: 2400, soot: .001, rhoF: .745, lnS: .402, Ro: 1330, vw: 1500,
  Yo2: .233, QO: 17.0e6, FeFeO: 3.49, eta: .78, Tox: 1650, C0: .001, xP: 1, xF: .5, xN0: 8, xN1: 24, xB: .8, gam: 1.5, rDust: .05, Tdust: 1000 };
// M8, the oxide film each steel surface grows in air while it's hot and solid (the heat tint): parabolic, x^2 grows by kp dt, Paidassi's rate for
// iron in air, kp = 6.1 exp(-40500 cal/mol / RT) g^2 cm^-4 s^-1 (Paidassi 1958, as reviewed by Chen and Yuen 2003; measured 700 to 1250 C, used
// below that too, stated), turned into thickness by the scale's mass gain (FeO: 5.7 g/cm3, 22.3% oxygen), so kp = A exp(-QR / T) in um^2/s.
// A liquid surface keeps none (its oxide goes into the slag); slag on top keeps the air off (cover 1 - exp(-h / 20 um), as the drawing's);
// the root's underside is flooded by the coating's gas while it's hot (40% hydrogen, 45% carbon monoxide: reducing; the reference's rust beside the
// root went black, magnetite, which only happens in a reducing gas, where air would have turned it red): its oxidising power there is stated as
// 3.5e-6 of air's, set so the bead's film comes out the reference's temper blue (about 0.065 um: WeldTube SgLNm3KNdJI at 1:31)
const OX = { A: 6.1 * 1e8 / Math.pow(.223 * 5.7, 2), QR: 40500 / 1.987, hSl: .02, air: 3.5e-6 };
const GAS = { fH: 1.9, fN: 2.4, trap: .01, km: 30, pBulk: 3, kA: 50, kS: .2, ksH: 1, ksN: .3, pNuc: 1.6, air0: .01, airMm: 1, tStir: .1, rP: 1 };
function create(o) {
  o = Object.assign({ detail: 'medium', t: 6.35, behind: 25, ahead: 12, xf: 8, xmax: 40, T0: 293, joint: 'vee', bevel: 30, land: 1.6, gap: 2.0, losses: true }, o || {});
  const D = typeof o.detail === 'string' ? DETAIL[o.detail] : o.detail, dx = D.dx, nz = D.nz, mat = material(o.props || STEEL), rho = mat.M.rho;
  // x: fine within +-xf, then widening by 1.25 a cell out to +-xmax
  const half = []; { let s = 0; while (s < o.xf - 1e-9) { half.push(dx); s += dx } let w = dx; while (s < o.xmax) { w *= 1.25; half.push(w); s += w } }
  const wx = Float64Array.from([...half.slice().reverse(), ...half]), nx = wx.length, xc = new Float64Array(nx);
  { let s = -half.reduce((a, b) => a + b, 0); for (let i = 0; i < nx; i++) { xc[i] = s + wx[i] / 2; s += wx[i] } }
  const dy = dx, ny = Math.round((o.behind + o.ahead) / dy), NC = nx * ny, N = NC * nz;
  const zb = new Float64Array(NC), zt = new Float64Array(NC), e = new Float64Array(N), T = new Float64Array(N), Tmax = new Float32Array(N);
  const base = new Float64Array(NC), mlow = new Float64Array(NC), uf = new Float64Array(NC), vf = new Float64Array(NC);   // base metal's top; lowest z the steel melted to; liquid velocity on the +x and +y faces (mm/s)
  // gas: aH, aN the hydrogen and nitrogen in each column's liquid; sHa, sNa in its weld metal (frozen from liquid), sV that metal's volume;
  // pV the nitrogen gathering into a pore while the column freezes. All amounts in ppm mm3 (ppm by mass times volume), so they add exactly
  const aH = new Float64Array(NC), aN = new Float64Array(NC), sHa = new Float64Array(NC), sNa = new Float64Array(NC), sV = new Float64Array(NC), pV = new Float64Array(NC), Lpre = new Float64Array(NC);
  // pG, pZ: a column's pore (its nitrogen, ppm mm3, and height); melting down to it frees its gas into the liquid
  // pS, pVs: how a column's pore (and the gas gathering in pV) came about: 1 bubbles at a freezing front, 2 the column's last liquid past
  // the bubble limit, 4 the crater's last liquid; pT: when the pore first formed (s)
  const pG = new Float64Array(NC), pZ = new Float64Array(NC), rej = new Float64Array(NC), pS = new Uint8Array(NC), pVs = new Uint8Array(NC), pT = new Float64Array(NC);
  // Lg: the liquid volume each column's gas belongs to. Every move of liquid (takeTop, putTop, a drop landing) changes it with the gas, so
  // when the liquid there now differs from it, the difference melted or froze, whichever step did it
  const Lg = new Float64Array(NC);
  // slag: sl on top of each column (mm3), sb buried in it (an inclusion while it stays there) at height sbz
  const sl = new Float64Array(NC), sb = new Float64Array(NC), sbz = new Float64Array(NC);
  // Tsl: the slag's own top surface (K), cooler than the metal under it (M8); 0 where there's none
  const Tsl = new Float32Array(NC);
  // pre, preK (step 8 job 4, the ring): a row brought back from the joint's record keeps the surface this pass found there (its top, mm), so a
  // tie-in that lays new metal on the first side's bead without melting into it shows (preK 1 where a row came from the record)
  const pre = new Float32Array(NC), preK = new Uint8Array(NC);
  // oxT, oxB: the oxide film on each column's top (outside) and its underside (the root's inside), its thickness squared (um^2) (M8, OX)
  const oxT = new Float32Array(NC), oxB = new Float32Array(NC);
  const GASA = [aH, aN, sHa, sNa, sV, pV, pG, pZ, pS, pVs, pT, Lg, sl, sb, sbz, Tsl, oxT, oxB, pre, preK];
  const S = { o, D, mat, nx, ny, nz, dx, dy, wx, xc, zb, zt, e, T, Tmax, base, mlow, uf, vf, aH, aN, sHa, sNa, sV, Lg, sl, sb, sbz, Tsl, oxT, oxB, pre, preK, inclusions: [], slagAcc: { made: 0, through: 0, out: 0, inclOut: 0 }, pores: [], hRecord: new Map(), shield: null, dropGas: null,
    gas: { inH: 0, inN: 0, outH: 0, outN: 0, poreN: 0, boilN: 0, frontN: 0, lastN: 0, dropN: 0, dripH: 0, dripN: 0, lostH: 0, lostN: 0, leftH: 0, leftN: 0 }, g: [0, 0, -1], arcP: null, Y0: -o.behind, rowBehind: Math.round(o.behind / dy), time: 0, record: new Map(), Q: 0, lost: 0, inEdge: 0, inV: 0, outV: 0 };
  // the joint's shape across, for a column at x: its slab
  S.shape = (x, yp) => {
    if (o.joint === 'plate') return [0, o.t];
    const a = Math.abs(x) - (yp == null ? o.gap : S.gapAt(yp)) / 2; if (a <= 0) return o.tack && yp != null && yp >= -o.tack && yp < 0 ? [0, o.land] : [0, 0];   // o.tack: a tack weld's length (mm) ending at 0, the gap filled to the land
    return [0, Math.min(o.t, o.land + a / Math.tan(o.bevel * Math.PI / 180))];
  };
  const e0 = mat.eOf(o.T0);
  S.initRow = (j, Tp) => { const ev = mat.eOf(Tp); for (let i = 0; i < nx; i++) { const c = j * nx + i, s = S.shape(xc[i], S.gapAt ? S.Y0 + (j + .5) * dy : null); zb[c] = s[0]; zt[c] = s[1]; base[c] = s[1]; mlow[c] = 1e9; uf[c] = 0; vf[c] = 0;
    for (let k = 0; k < nz; k++) { e[c * nz + k] = ev; T[c * nz + k] = Tp; Tmax[c * nz + k] = Tp } } };
  for (let j = 0; j < ny; j++) S.initRow(j, o.T0);
  // the joint's record: pipe position of a row (mm, rounded to the row) -> its mean temperature when it left the window
  S.farT = yp => { const r = S.record.get(Math.round(yp / dy)); return r == null ? o.T0 : r };
  S.yOfRow = j => S.Y0 + (j + .5) * dy;
  // ---- step 6: shrinking. S.weld: each row of weld as it leaves the window: its place, when the arc passed it, its area (mm2) and the heat
  // put in per mm of joint then. arcT: when the arc passed each row (by its row key)
  S.weld = []; S.arcT = new Map(); S.ya = null; S.yStart = null;
  const rhoC = () => rho * mat.cOf(600), diffA = () => mat.kOf(600) / rhoC();   // J/(mm3 K) and mm2/s at 600 K, the middle of the cooling that counts
  // a row's centreline temperature tau seconds after the arc passed (thin plate, 2D Rosenthal: T - T0 = (H/t) / (rho c sqrt(4 pi a tau)))
  S.coolT = (H, tau) => o.T0 + (H / o.t) / (rhoC() * Math.sqrt(4 * Math.PI * diffA() * Math.max(1e-3, tau)));
  // ---- step 8 job 4, the ring (OFF unless o.ring; research/weldphys_design.md "Step 8"). The joint is a closed ring L mm round (the root's
  // circumference); this window's y runs round it from u0 in the direction dir (+1 or -1): ring position u = u0 + dir y, wrapped. The record is
  // kept by ring position and can be shared (o.ring.rec: another window's S.rec), so the second side meets the first side's weld at both
  // tie-ins. A row leaving the window leaves its shape there too (each column's bottom, top and first surface, its slag, each cell's peak
  // temperature) and when it left, on a clock all windows share (o.ring.t0: when this window started on it). Read by a window running the
  // other way round, a row is mirrored across the joint (x turns round with y). A row coming in takes that shape, and the temperature its
  // mean has cooled to by then: the hot band spreading sideways into the cold pipe by conduction, a band the window's width (2w) whose mean
  // over that width after dt is erf(b) - (1 - exp(-b^2)) / (b sqrt(pi)), b = 2w / sqrt(4 a dt) (a, steel's diffusivity at 600 K; the losses
  // from the surfaces left out: over a minute or two the conduction is most of it). S.flush() sends every row in the window to the record.
  const RG = o.ring ? Object.assign({ L: 2 * Math.PI * 104.8, dir: 1, u0: 0, t0: 0 }, o.ring) : null, NK = RG ? Math.round(RG.L / dy) : 0;
  S.rec = RG && RG.rec ? RG.rec : { T: S.record, geo: new Map(), t: new Map() }; S.record = S.rec.T;
  S.keyOf = yp => { if (!RG) return Math.round(yp / dy); const k = Math.round((RG.u0 + RG.dir * yp) / dy) % NK; return k < 0 ? k + NK : k };
  S.clock = () => (RG ? RG.t0 : 0) + S.time;
  const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - t * (.254829592 + t * (-.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); return x < 0 ? -y : y };  // A and S 7.1.26
  S.coolF = dt => { if (dt <= 1e-6) return 1; const b = 2 * xc[nx - 1] / Math.sqrt(4 * diffA() * dt); return erf(b) - (1 - Math.exp(-b * b)) / (b * Math.sqrt(Math.PI)) };
  S.saveRow = (j, k) => { if (!RG) return; const g = { dir: RG.dir, zb: new Float32Array(nx), zt: new Float32Array(nx), base: new Float32Array(nx), sl: new Float32Array(nx), Tmax: new Float32Array(nx * nz) };
    for (let i = 0; i < nx; i++) { const c = j * nx + i; g.zb[i] = zb[c]; g.zt[i] = zt[c]; g.base[i] = base[c]; g.sl[i] = sl[c]; for (let q = 0; q < nz; q++) g.Tmax[i * nz + q] = Tmax[c * nz + q] }
    S.rec.geo.set(k, g); S.rec.t.set(k, S.clock()) };
  S.fromRecord = j => { if (!RG) return; const g = S.rec.geo.get(S.keyOf(S.yOfRow(j))); if (!g) return; const flip = g.dir !== RG.dir;
    for (let i = 0; i < nx; i++) { const c = j * nx + i, m = flip ? nx - 1 - i : i; zb[c] = g.zb[m]; zt[c] = g.zt[m]; base[c] = g.base[m]; sl[c] = g.sl[m]; pre[c] = g.zt[m]; preK[c] = 1;
      for (let q = 0; q < nz; q++) Tmax[c * nz + q] = Math.max(Tmax[c * nz + q], g.Tmax[m * nz + q]) } };
  if (RG) { S.farT = yp => { const k = S.keyOf(yp), r = S.record.get(k); if (r == null) return o.T0; const t = S.rec.t.get(k); return o.T0 + (r - o.T0) * (t == null ? 1 : S.coolF(S.clock() - t)) };
    for (let j = 0; j < ny; j++) { const Tp = S.farT(S.yOfRow(j)); if (Tp !== o.T0) S.initRow(j, Tp); S.fromRecord(j) } }
  S.flush = () => S.follow(S.Y0 + (ny + S.rowBehind + 1) * dy);
  // a row's shrinkage now (mm): its final s, on as it cools from SHR.Tl to T0
  S.shrinkOf = (w, now) => { const T = S.coolT(w.H, now - w.t), f = Math.min(1, Math.max(0, (SHR.Tl - T) / (SHR.Tl - o.T0))); return w.sF * f };
  // how far the gap has closed a mm ahead of the arc (mm), from the last SHR.Lr of weld behind it, at time now (default the engine's)
  S.closure = (a, now) => { if (S.ya == null || a < 0 || a >= SHR.Lt) return 0; now = now == null ? S.time : now; let sum = 0;
    for (let q = S.weld.length - 1; q >= 0; q--) { const w = S.weld[q]; if (w.y < S.ya - SHR.Lr) break; sum += S.shrinkOf(w, now) * dy }
    return sum / SHR.Lr * (1 - a / SHR.Lt) };
  // the heat put into the joint per mm so far (J/mm): the arc's, and the drops' above the steel's own temperature
  S.heatPerMm = () => (S.Q + S.depE - S.depM * e0) / Math.max(1, (S.ya || 0) - (S.yStart || 0));
  S.gapAt = yp => Math.max(0, o.gap - (S.ya == null ? 0 : S.closure(yp - S.ya)));
  // rows ahead still cold and never melted take the gap as it is now: the pipes moved in (steel volume in counted as inV)
  S.reshapeAhead = () => { if (S.ya == null || o.joint === 'plate') return;
    for (let j = 0; j < ny; j++) { const yp = S.yOfRow(j); if (yp < S.ya + 1) continue; let cold = true;
      for (let i = 0; i < nx && cold; i++) { const c = j * nx + i; if (mlow[c] < 1e8 || preK[c] || Lg[c] > 0 || sl[c] > 0 || T[c * nz + nz - 1] > 600) cold = false } if (!cold) continue;
      for (let i = 0; i < nx; i++) { const c = j * nx + i, sh = S.shape(xc[i], yp), th0 = zt[c] - zb[c], th1 = sh[1] - sh[0]; if (Math.abs(th1 - th0) < 1e-9) continue;
        const Ar = wx[i] * dy; S.inV += (th1 - th0) * Ar;
        if (th0 <= 1e-9) { const nb = c + (xc[i] < 0 ? -1 : 1); for (let k = 0; k < nz; k++) { e[c * nz + k] = e[nb * nz + k]; T[c * nz + k] = T[nb * nz + k]; Tmax[c * nz + k] = T[c * nz + k] } }
        if (th1 <= 1e-9) for (let k = 0; k < nz; k++) { e[c * nz + k] = e0; T[c * nz + k] = o.T0 }
        zb[c] = sh[0]; zt[c] = sh[1]; base[c] = sh[1] } } };
  // keep the arc rowBehind rows from the back: shift rows out of the back into the record, new ones in ahead
  S.follow = ya => {
    let sh = Math.floor((ya - S.Y0) / dy) - S.rowBehind; if (sh <= 0) return;
    sh = Math.min(sh, ny);
    for (let j = 0; j < sh; j++) { let s = 0, m = 0; for (let i = 0; i < nx; i++) { const c = j * nx + i, th = zt[c] - zb[c]; if (th <= 0) continue; for (let k = 0; k < nz; k++) { s += T[c * nz + k] * wx[i] * th; m += wx[i] * th } }
      { const kk = S.keyOf(S.yOfRow(j)); S.record.set(kk, m ? s / m : o.T0); S.saveRow(j, kk) } S.defRows.set(Math.round(S.yOfRow(j) / dy), S.rowDefects(j)); if (S.onFreeze) S.onFreeze(S, j) }
    for (let c = 0; c < sh * nx; c++) S.outV += (zt[c] - zb[c]) * wx[c % nx] * dy;
    // the weld metal's hydrogen goes on the record by row (ppm); the gas leaving the window is counted out
    for (let j = 0; j < sh; j++) { let a = 0, v = 0; for (let i = 0; i < nx; i++) { const c = j * nx + i; a += sHa[c]; v += sV[c]; if (pG[c] > 0) S.pores.push(poreOf(c)); S.gas.leftH += aH[c] + sHa[c]; S.gas.leftN += aN[c] + sNa[c] }
      if (v > 1e-9) S.hRecord.set(Math.round(S.yOfRow(j) / dy), a / v)
      { const yp = S.yOfRow(j), t = S.arcT.get(Math.round(yp / dy)); let Aw = 0; for (let i = 0; i < nx; i++) Aw += sV[j * nx + i] / dy;
        if (t != null && Aw > .05) S.weld.push({ y: yp, t, Aw, sF: SHR.sA * Aw / o.t + SHR.sD * S.gapAt(yp), H: S.heatPerMm() }); S.arcT.delete(Math.round(yp / dy)) }
      for (let i = 0; i < nx; i++) { const c = j * nx + i; S.slagAcc.out += sl[c]; if (sb[c] > 0) { S.inclusions.push({ x: xc[i], y: S.yOfRow(j), z: sbz[c], v: sb[c] }); S.slagAcc.inclOut += sb[c] } } }
    for (const a of GASA) { a.copyWithin(0, sh * nx); a.fill(0, (ny - sh) * nx) }
    const cs = sh * nx; zb.copyWithin(0, cs); zt.copyWithin(0, cs); base.copyWithin(0, cs); mlow.copyWithin(0, cs); uf.copyWithin(0, cs); vf.copyWithin(0, cs); e.copyWithin(0, cs * nz); T.copyWithin(0, cs * nz); Tmax.copyWithin(0, cs * nz);
    S.Y0 += sh * dy; for (let j = ny - sh; j < ny; j++) { S.initRow(j, S.farT(S.yOfRow(j))); S.fromRecord(j); for (let i = 0; i < nx; i++) S.inV += (zt[j * nx + i] - zb[j * nx + i]) * wx[i] * dy }
  };
  // ---- M8: the weld as an inspector finds it, from the engine's own state (no dice). Each row of the joint as it leaves the window (and,
  // for S.inspect, each frozen row still in it): whether metal bridges the root (a hole where the steel melted is a burn-through), how far the root sags below
  // the pipe's inside (more than 1/8 inch is a burn-through too, API 1104 9.3.7), whether each land's root face melted down to within
  // half a millimetre of the inside (lack of root fusion where it didn't, 9.3.4), weld metal lying on steel that never melted (a cold lap,
  // lack of sidewall fusion, 9.3.5; a quarter of a millimetre or more of it, on steel whose peak stayed 50 K or more under its solidus: hotter than that, the liquid on it fuses (stated), so the feather edge at a toe doesn't count), and undercut: steel the arc melted and drained, left below its first surface where no weld metal
  // covers it, on the bevel above the bead or on the inside at the land's corner (9.3.11; on a root the grooves at the bead's toes, where
  // slag lodges and wagon tracks start unless the hot pass burns them out). Pores and slag come from their own records. Wagon tracks
  // themselves need the hot pass over this root: not yet.
  S.defRows = new Map();
  S.rowDefects = j => {
    const yp = S.yOfRow(j), r = { y: yp, hole: false, sag: 0, rootL: true, rootR: true, cold: 0, uc: 0, ucIn: 0 }; let ic = 0, b = 1e9;
    for (let i = 0; i < nx; i++) if (Math.abs(xc[i]) < b) { b = Math.abs(xc[i]); ic = i }
    let melted = false; for (let i = 0; i < nx; i++) if (mlow[j * nx + i] < 1e8) melted = true;
    const cc = j * nx + ic; r.hole = melted && zt[cc] - zb[cc] < .05; r.sag = Math.max(0, -zb[cc]);
    for (const sd of [-1, 1]) { let i = ic; while (i >= 0 && i < nx && base[j * nx + i] <= 1e-6) i += sd; if (i < 0 || i >= nx) continue;
      const c = j * nx + i, fused = zt[c] - zb[c] < .05 || mlow[c] <= zb[c] + .5 || mlow[c] <= .5; if (sd < 0) r.rootL = fused; else r.rootR = fused;
      for (let k = i; k >= 0 && k < nx && Math.abs(xc[k]) < o.t * 1.5; k += sd) { const q = j * nx + k; if (base[q] <= 1e-6) continue;
        if (zt[q] > base[q] + .25 && mlow[q] >= base[q] - .05) { const kb = Math.min(nz - 1, Math.max(0, Math.floor((base[q] - zb[q]) / ((zt[q] - zb[q]) / nz)))); if (Tmax[q * nz + kb] < mat.M.Ts - 50) r.cold += wx[k] }
        if (mlow[q] < 1e8 && zt[q] < base[q] - .05) r.uc = Math.max(r.uc, base[q] - zt[q]);
        if (k === i || k === i + sd) r.ucIn = Math.max(r.ucIn, zb[q]) } }
    if (r.hole) { r.rootL = r.rootR = true }
    return r };
  // what an inspector finds between ya and yb (mm along the joint): lengths (mm) of each, the worst depth or sag, the pores and slag
  S.inspect = (ya, yb) => {
    const out = { len: 0, burn: 0, holes: 0, sagMax: 0, rootL: 0, rootR: 0, cold: 0, uc: 0, ucMax: 0, ucIn: 0, ucInMax: 0, pores: 0, poreMax: 0, slag: 0, slagV: 0 };
    const add = r => { if (r.y < ya || r.y > yb) return; out.len += dy; if (r.hole) out.holes += dy; if (r.hole || r.sag > 3.2) out.burn += dy; out.sagMax = Math.max(out.sagMax, r.sag);
      if (!r.rootL) out.rootL += dy; if (!r.rootR) out.rootR += dy; if (r.cold > .25) out.cold += dy;
      if (r.uc > .4) out.uc += dy; out.ucMax = Math.max(out.ucMax, r.uc); if (r.ucIn > .4) out.ucIn += dy; out.ucInMax = Math.max(out.ucInMax, r.ucIn) };
    for (const r of S.defRows.values()) add(r);
    for (let j = 0; j < ny; j++) { let frozen = true, any = false; for (let i = 0; i < nx && frozen; i++) { const c = j * nx + i; if (zt[c] - zb[c] > 1e-6) any = true; if (Lg[c] > 1e-9 || T[c * nz + nz - 1] >= mat.M.Ts) frozen = false }
      if (frozen && any && !S.defRows.has(Math.round(S.yOfRow(j) / dy))) add(S.rowDefects(j)) }
    for (const pq of S.poreList()) if (pq.y >= ya && pq.y <= yb) { out.pores++; out.poreMax = Math.max(out.poreMax, pq.d) }
    const inc = S.inclusions.slice(); for (let c = 0; c < NC; c++) if (sb[c] > 0) inc.push({ y: S.yOfRow((c / nx) | 0), v: sb[c] });
    for (const q of inc) if (q.y >= ya && q.y <= yb && q.v >= .001) { out.slag++; out.slagV += q.v }
    return out };
  // ---- heat sources: power (W) into cells by weight, exact power whatever the grid
  // src: {x, y (pipe position), Q (W), r (mm, Gaussian sigma), line: true to spread through the thickness (for checks)}
  S.heat = (src, dt) => {
    const yl = src.y - S.Y0, r = src.r, R = 3 * r, j0 = Math.max(0, Math.floor((yl - R) / dy)), j1 = Math.min(ny - 1, Math.floor((yl + R) / dy));
    const cells = []; let wsum = 0;
    for (let j = j0; j <= j1; j++) { const yy = (j + .5) * dy - yl; for (let i = 0; i < nx; i++) { const xx = xc[i] - src.x; if (Math.abs(xx) > R + wx[i]) continue;
      const c = j * nx + i, th = zt[c] - zb[c]; if (th < .05) continue; const w = Math.exp(-(xx * xx + yy * yy) / (2 * r * r)) * wx[i] * dy; if (w < 1e-12) continue;   // a film thinner than 0.05 mm is burning through: the arc goes to the metal round it
      if (src.line) for (let k = 0; k < nz; k++) { cells.push(c * nz + k, w / nz, wx[i] * dy * th / nz); wsum += w / nz } else { cells.push(c * nz + nz - 1, w, wx[i] * dy * th / nz); wsum += w } } }
    if (!wsum) return 0;
    const E = src.Q * dt;
    for (let q = 0; q < cells.length; q += 3) { const id = cells[q]; e[id] += E * cells[q + 1] / wsum / (rho * cells[q + 2]); T[id] = mat.TOf(e[id]) }
    S.Q += E; return E;
  };
  // ---- conduction: one implicit sweep along each axis in turn. Each line: C (T'-T)/dt = sum G (T'nb - T'), then e += C (T'-T)/(rho V) and T
  // from e. Conductivity and capacity are taken once a step (k and C of every cell, from the tables), the same C in the solve and the update,
  // so whatever crosses a face leaves one cell and lands in the other: energy is exact. Written flat for speed (no calls per cell).
  const kc = new Float64Array(N), cc = new Float64Array(N), dzc = new Float64Array(NC), okc = new Uint8Array(NC);
  const LM = Math.max(nx, ny, nz) + 2, A = new Float64Array(LM), B = new Float64Array(LM), Cu = new Float64Array(LM), Dd = new Float64Array(LM), X = new Float64Array(LM), ids = new Int32Array(LM);
  const tT0 = mat.T0, tn = mat.n, tce = mat.ce, tkt = mat.kt, tinv = mat.inv, tNI = mat.NI, temax = mat.emax;
  const TOfe = ev => { let x = ev / temax * tNI; if (x < 0) x = 0; else if (x > tNI - 1e-6) x = tNI - 1e-6; const q = x | 0; return tinv[q] + (tinv[q + 1] - tinv[q]) * (x - q) };
  S.vol = id => { const c = (id / nz) | 0; return wx[c % nx] * dy * (zt[c] - zb[c]) / nz };
  function prep() {
    for (let c = 0; c < NC; c++) { const th = zt[c] - zb[c]; dzc[c] = th / nz; okc[c] = th > 1e-6 ? 1 : 0; const v = wx[c % nx] * dy * dzc[c];
      for (let k = 0, id = c * nz; k < nz; k++, id++) { let x = T[id] - tT0; if (x < 0) x = 0; else if (x > tn - 1) x = tn - 1; const q = x | 0; kc[id] = tkt[q]; cc[id] = rho * v * tce[q] } }
  }
  // solve the line (n cells, ids[]), write T and e back, return the line's energy change (J)
  function solve(n) {
    for (let m = 1; m < n; m++) { const w = A[m] / B[m - 1]; B[m] -= w * Cu[m - 1]; Dd[m] -= w * Dd[m - 1] }
    X[n - 1] = Dd[n - 1] / B[n - 1]; for (let m = n - 2; m >= 0; m--) X[m] = (Dd[m] - Cu[m] * X[m + 1]) / B[m];
    let dE = 0; for (let m = 0; m < n; m++) { const id = ids[m]; if (id < 0) continue; const de = cc[id] * (X[m] - T[id]); dE += de; const c = (id / nz) | 0;
      e[id] += de / (rho * wx[c % nx] * dy * dzc[c]); T[id] = TOfe(e[id]) }
    return dE;
  }
  const load = (m, id) => { ids[m] = id; if (id < 0) { A[m] = 0; Cu[m] = 0; B[m] = 1; Dd[m] = 0; return } A[m] = 0; Cu[m] = 0; B[m] = cc[id]; Dd[m] = cc[id] * T[id] };
  const link = (m, g) => { B[m] += g; B[m + 1] += g; Cu[m] -= g; A[m + 1] -= g };
  const hold = (m, g, Tf) => { B[m] += g; Dd[m] += g * Tf; };
  function sweepX(dt) {
    let dE = 0;
    for (let j = 0; j < ny; j++) { const Tf = S.farT(S.yOfRow(j));
      for (let k = 0; k < nz; k++) {
        for (let i = 0; i < nx; i++) { const c = j * nx + i; load(i, okc[c] ? c * nz + k : -1) }
        for (let i = 0; i < nx - 1; i++) { const a = ids[i], b = ids[i + 1]; if (a < 0 || b < 0) continue; const ka = kc[a], kb = kc[b], ca = j * nx + i;
          link(i, dt * 2 * ka * kb / (ka + kb) * Math.min(dzc[ca], dzc[ca + 1]) * dy / (.5 * (wx[i] + wx[i + 1]))) }
        if (ids[0] >= 0) hold(0, dt * kc[ids[0]] * dzc[j * nx] * dy / (wx[0] / 2), Tf);
        if (ids[nx - 1] >= 0) hold(nx - 1, dt * kc[ids[nx - 1]] * dzc[j * nx + nx - 1] * dy / (wx[nx - 1] / 2), Tf);
        dE += solve(nx) } }
    return dE;
  }
  function sweepY(dt) {
    let dE = 0; const Tb = S.farT(S.Y0 - dy / 2), Ta = S.farT(S.Y0 + ny * dy + dy / 2);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) { const c = j * nx + i; load(j, okc[c] ? c * nz + k : -1) }
      for (let j = 0; j < ny - 1; j++) { const a = ids[j], b = ids[j + 1]; if (a < 0 || b < 0) continue; const ka = kc[a], kb = kc[b], c = j * nx + i;
        link(j, dt * 2 * ka * kb / (ka + kb) * Math.min(dzc[c], dzc[c + nx]) * wx[i] / dy) }
      if (ids[0] >= 0) hold(0, dt * kc[ids[0]] * dzc[i] * wx[i] / (dy / 2), Tb);
      if (ids[ny - 1] >= 0) hold(ny - 1, dt * kc[ids[ny - 1]] * dzc[(ny - 1) * nx + i] * wx[i] / (dy / 2), Ta);
      dE += solve(ny) }
    return dE;
  }
  function sweepZ(dt) {
    let dE = 0; const Tair = o.Tair || 293, h0 = mat.M.hAir;
    for (let c = 0; c < NC; c++) { if (!okc[c]) continue; const i = c % nx, Ar = wx[i] * dy, dz = dzc[c];
      for (let k = 0; k < nz; k++) load(k, c * nz + k);
      for (let k = 0; k < nz - 1; k++) { const a = c * nz + k, ka = kc[a], kb = kc[a + 1]; link(k, dt * 2 * ka * kb / (ka + kb) * Ar / dz) }
      if (o.losses) for (const m of [0, nz - 1]) { const Tc = T[c * nz + m]; let U = h0 + mat.epsOf(Tc) * SIG * (Tc * Tc + Tair * Tair) * (Tc + Tair);
        // M8: slag on top (a film over its cover, as drawn: 1 - exp(-h / 20 um)) is in series with its own surface's loss, so the top loses
        // less and the slag's surface sits between the metal and the air (three passes settle its temperature)
        if (m === nz - 1) { Tsl[c] = 0; const hs = sl[c] / Ar; if (hs > 1e-6) { let Ts = Tc, Us = U;
          for (let it = 0; it < 3; it++) { const hR = h0 + SLAG.eps * SIG * (Ts * Ts + Tair * Tair) * (Ts + Tair); Us = 1 / (1 / hR + hs / SLAG.k); Ts = Tair + (Tc - Tair) * Us / hR }
          const sc = 1 - Math.exp(-hs / .02); U = U * (1 - sc) + Us * sc; Tsl[c] = Ts } }
        hold(m, dt * U * Ar, Tair) }
      dE += solve(nz) }
    return dE;
  }
  S.conduct = dt => { prep(); S.inEdge += sweepX(dt) + sweepY(dt); S.lost -= sweepZ(dt) };
  // the window's heat, J (relative to 0 K... per the e table's zero at 200 K)
  S.energy = () => { let s = 0; for (let id = 0; id < N; id++) { const c = (id / nz) | 0; if (zt[c] - zb[c] > 1e-6) s += e[id] * rho * S.vol(id) } return s };
  // one step: the arc's heat, conduction, the hottest each cell has been
  // ---- iron boiling off the hottest steel (Langmuir, with iron's vapour pressure by Clausius-Clapeyron): it takes its heat of vaporisation
  // with it, which is what holds a real pool's surface near 2,500 C however hard the arc pushes, and the iron it carries off is the welding fume.
  // m'' = pv(T) sqrt(M / (2 pi R T)), pv = 101325 exp(-(Lv M / R)(1/T - 1/Tb)); Fe: Tb 3134 K, Lv 6.09e6 J/kg, M 0.05585 kg/mol
  // At one atmosphere most of the vapour falls back (a Knudsen layer, and the gas over the pool slows it): the net flux is a small part of
  // Langmuir's vacuum rate. A stated model: o.evapF (0.03 by default) is chosen so a 1/8 in stick root boils off a few mg of iron a second,
  // the iron share of a stick rod's measured fume (research/weld_physics.md), and the pool's surface peaks near 2,400 to 2,600 K.
  const FE = { Tb: 3134, Lv: 6.09e6, M: .05585 }, LVR = FE.Lv * FE.M / 8.314, EVF = o.evapF == null ? .03 : o.evapF;
  S.fume = 0; S.evapE = 0;
  S.evaporate = dt => {
    const etop = mat.eOf(2200);
    for (let c = 0; c < NC; c++) { const th = zt[c] - zb[c]; if (th <= 1e-6) continue; const id = c * nz + nz - 1, Tc = T[id]; if (Tc < 2200) continue;
      const pv = 101325 * Math.exp(-LVR * (1 / Tc - 1 / FE.Tb)), m2 = EVF * pv * Math.sqrt(FE.M / (2 * Math.PI * 8.314 * Tc)) * 1e-6;  // kg/(mm2 s)
      const Ar = wx[c % nx] * dy, V = Ar * th / nz; let E = m2 * FE.Lv * Ar * dt; const room = (e[id] - etop) * rho * V; if (E > room) E = Math.max(0, room);
      e[id] -= E / (rho * V); T[id] = mat.TOf(e[id]); S.evapE += E; S.fume += E / FE.Lv }
  };
  // ---- metal added to the top of the joint (droplets from the rod): volume vol (mm3) at x, yp, spread over radius r, arriving with enthalpy
  // ev (J/kg). Each column it lands on grows taller and its layers are re-spaced; the heat in the old layers and the new metal is shared out
  // by overlap, so mass and heat are both exact. Gap columns (no metal yet) start their slab from where they are.
  S.depM = 0; S.depE = 0;
  // the metal in the window (mm3)
  S.volume = () => { let v = 0; for (let c = 0; c < NC; c++) v += (zt[c] - zb[c]) * wx[c % nx] * dy; return v };
  S.colAt = (x, yp) => { const j = Math.floor((yp - S.Y0) / dy); if (j < 0 || j >= ny || x < xc[0] - wx[0] / 2 || x > xc[nx - 1] + wx[nx - 1] / 2) return -1;
    let lo = 0, hi = nx - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (xc[m] + wx[m] / 2 < x) lo = m + 1; else hi = m } return j * nx + lo };
  const lay = new Float64Array(nz);
  // an empty column's walls: the nearest metal either side in its row, both at or over the middle of the melting range (the gap there can bridge)
  const meltedWalls = c => { const j = (c / nx) | 0, i = c % nx; let l = i - 1, r = i + 1; while (l >= 0 && zt[j * nx + l] - zb[j * nx + l] <= 1e-9) l--; while (r < nx && zt[j * nx + r] - zb[j * nx + r] <= 1e-9) r++;
    const Tm = (mat.M.Ts + mat.M.Tl) / 2; return l >= 0 && r < nx && T[(j * nx + l) * nz + nz - 1] >= Tm && T[(j * nx + r) * nz + nz - 1] >= Tm };
  S.deposit = (x, yp, vol, ev, r, lev) => {
    const yl = yp - S.Y0, R = 2.5 * r, j0 = Math.max(0, Math.floor((yl - R) / dy)), j1 = Math.min(ny - 1, Math.floor((yl + R) / dy)), list = []; let ws = 0;
    for (let j = j0; j <= j1; j++) { const yy = (j + .5) * dy - yl; for (let i = 0; i < nx; i++) { const xx = xc[i] - x; if (Math.abs(xx) > R + wx[i]) continue;
      const c = j * nx + i; let w = Math.exp(-(xx * xx + yy * yy) / (2 * r * r)) * wx[i] * dy;
      // metal lands where it hits: a column whose top stands well above the landing point (the drop hit its side) or a hole far below takes little
      if (lev != null) { const dz = (zt[c] - zb[c] > 1e-9 ? zt[c] : (lev - .5)) - lev; w *= Math.exp(-dz * dz / (2 * r * r)) }
      if (o.noFloor && zt[c] - zb[c] <= 1e-9 && !meltedWalls(c)) w = 0;
      if (o.jet && S.arcP && S.arcP.jet && zt[c] - zb[c] <= 1e-9) { const ax = xc[i] - S.arcP.x, ay = S.yOfRow(j) - S.arcP.y, rr = Math.max(3 * S.arcP.s, S.arcP.rc || 0); if (ax * ax + ay * ay < rr * rr) w = 0 }   // 9f: not into the jet's open slot   // M5's keyhole, OFF unless o.noFloor: a drop over the open gap bridges it only between melted walls
      if (w > 1e-9) { list.push(c, w); ws += w } } }
    if (!ws) return 0;
    for (let q = 0; q < list.length; q += 2) { const c = list[q]; if (zt[c] - zb[c] <= 1e-9 && vol * list[q + 1] / ws / (wx[c % nx] * dy) < .005) { ws -= list[q + 1]; list[q + 1] = 0 } }
    for (let q = 0; q < list.length; q += 2) {
      if (!list[q + 1]) continue;
      const c = list[q], Ar = wx[c % nx] * dy, dh = vol * list[q + 1] / ws / Ar, th0 = zt[c] - zb[c], th1 = th0 + dh, b = c * nz;
      if (th0 <= 1e-9) { zb[c] = 0; zt[c] = 0 }      // open gap or hole: fills from the inside surface up
      slagUnder(c); Lg[c] += dh * Ar;
      // new layer k spans [k, k+1] * th1/nz: what lies under th0 comes from the old layers, the rest is new metal
      for (let k = 0; k < nz; k++) { let a0 = k * th1 / nz, a1 = (k + 1) * th1 / nz, s = 0;
        if (th0 > 1e-9) for (let m = Math.floor(a0 / th0 * nz); m < nz && m * th0 / nz < a1; m++) { const o0 = Math.max(a0, m * th0 / nz), o1 = Math.min(a1, (m + 1) * th0 / nz); if (o1 > o0) s += e[b + m] * (o1 - o0) }
        if (a1 > th0) s += ev * (a1 - Math.max(a0, th0)); lay[k] = s / (a1 - a0) }
      zt[c] += dh; for (let k = 0; k < nz; k++) { e[b + k] = lay[k]; T[b + k] = mat.TOf(lay[k]); if (T[b + k] > Tmax[b + k]) Tmax[b + k] = T[b + k] }
    }
    // the drop brings the gas it took up crossing the arc (S.dropGas, ppm)
    if (S.dropGas) for (let q = 0; q < list.length; q += 2) if (list[q + 1]) { const f = vol * list[q + 1] / ws; aH[list[q]] += f * S.dropGas[0]; aN[list[q]] += f * S.dropGas[1]; S.gas.inH += f * S.dropGas[0]; S.gas.inN += f * S.dropGas[1]; S.gas.dropN += f * S.dropGas[1] }
    S.depM += vol * rho; S.depE += vol * rho * ev; return vol;
  };
  // where a ray from p along unit d first meets the metal's top (or a bevel face): its distance, or -1 within maxL. p, d: [x, yp, z]
  S.ray = (p, d, maxL) => {
    const ds = dx * .5; let prev = 0;
    const inside = s => { const c = S.colAt(p[0] + d[0] * s, p[1] + d[1] * s); if (c < 0) return 0; const z = p[2] + d[2] * s; return zt[c] - zb[c] > 1e-6 && z <= zt[c] && z >= zb[c] - .2 ? 1 : 0 };
    if (inside(0)) return 0;
    for (let s = ds; s <= maxL; s += ds) { if (inside(s)) { let a = prev, b = s; for (let it = 0; it < 6; it++) { const m = (a + b) / 2; if (inside(m)) b = m; else a = m } return b } prev = s }
    return -1;
  };
  S.liquidAt = (x, yp) => { const c = S.colAt(x, yp); return c >= 0 && zt[c] - zb[c] > 1e-6 && T[c * nz + nz - 1] >= mat.M.Tl };
  // the arc's share through the root (M6, the keyhole's roar): the arc's column spreads round its root by its pressure width s (mm), and the
  // part of it over an opening (the gap, the keyhole, a hole) plays through into the pipe. Returns that part, 0 to 1, of a Gaussian of width s
  // round (x, yp) as it falls on the window's columns.
  S.through = (x, yp, s) => { let f = 0, w = 0; const j0 = Math.max(0, Math.floor((yp - 3 * s - S.Y0) / dy)), j1 = Math.min(ny - 1, Math.floor((yp + 3 * s - S.Y0) / dy));
    for (let j = j0; j <= j1; j++) { const ey = (S.yOfRow(j) - yp) ** 2; for (let i = 0; i < nx; i++) { const ex = xc[i] - x; if (ex * ex > 9 * s * s) continue;
      const g = Math.exp(-(ex * ex + ey) / (2 * s * s)) * wx[i] * dy, c = j * nx + i; w += g; if (zt[c] - zb[c] <= 1e-6) f += g } }
    return w > 0 ? f / w : 0 };
  // ---- step 3: the liquid metal --------------------------------------------------------------------------------------------------------
  // The melted top of each column flows as a thin layer on its solid (shallow-water equations, depth-averaged), driven by:
  //   gravity through the surface (S.g's part along -z presses it into the joint on top; overhead it pulls it out) and along it (runs downhill);
  //   surface tension (pressure -gamma times the surface's curvature: what rounds the pool and holds it up overhead);
  //   the arc's push (S.arcP: the arc's own force, mu0 I^2/4pi, the coating's gas jet and the droplets landing, spread by the arc's pressure width);
  //   drag on the solid under it (3 nu u / h^2, laminar). The liquid's inertia across cells (advection) is left out: a stated model.
  // Liquid steps onto a dry neighbour only if that steel is hot (it wets) or the pool stands above it by more than hPin (stated): on cold steel the
  // edge rolls over and freezes on top, which is a cold lap. Heat moves with the liquid, exactly (each column's removed top carries its own heat).
  // Waves are carried by at most HC (1 mm, stated) of the pool's depth: short waves only stir the top of a deep pool. At a dry neighbour the
  // pool meets the steel's surface, its slope there held under SLP (stated 1.2): the edge is pinned, and over a corner (the land's edge at the
  // open gap) it can only bulge so far, so a dry step in the steel isn't taken as a cliff in the liquid. The liquid's viscosity damps waves
  // (2 nu times the velocity's Laplacian, which is what kills short ripples in about 10 ms).
  const RHOL = 7.0e-6, GAM = o.gamma || 1.5, NU = .86, GMM = 9810, HC = o.Hc || 1.0, SLP = o.edgeSlope || 1.2, HRUP = o.hRup || .15, HMIN = .005, Tmid = (mat.M.Ts + mat.M.Tl) / 2, TWET = o.Twet || 1500, HPIN = o.hPin == null ? .35 : o.hPin;
  const GH = new Float64Array(NC), GN = new Float64Array(NC);
  const hl = new Float64Array(NC), eta = new Float64Array(NC), Pr = new Float64Array(NC), out = new Float64Array(NC), eo = new Float64Array(NC), z0 = new Float64Array(NC), lv = new Float64Array(NC).fill(-1e9), VL = new Float64Array(NC), V0 = new Float64Array(NC), EL = new Float64Array(NC), tch = new Uint8Array(NC);
  S.flowSteps = 0; S.flowV = 0;
  function liqDepth(c) {
    const th = zt[c] - zb[c]; if (th <= 1e-6) return 0; const dz = th / nz, b = c * nz; if (T[b + nz - 1] < Tmid) return 0;
    for (let k = nz - 1; k > 0; k--) if (T[b + k - 1] < Tmid) { const f = (T[b + k] - Tmid) / Math.max(1e-9, T[b + k] - T[b + k - 1]); return Math.min(th, (nz - 1 - k) * dz + dz / 2 + f * dz) }
    return th;
  }
  // ---- slag. Liquid metal landing on a column whose slag has frozen (the steel under it below the slag's freezing point) runs over it
  // and buries it: lighter or not, frozen slag can't float up. Molten slag rides up through the new liquid and stays on top.
  function slagUnder(c) {
    if (!(sl[c] > 0) || zt[c] - zb[c] <= 1e-9 || T[c * nz + nz - 1] >= SLAG.Tf) return;
    sbz[c] = sb[c] > 0 ? (sbz[c] * sb[c] + zt[c] * sl[c]) / (sb[c] + sl[c]) : zt[c]; sb[c] += sl[c]; sl[c] = 0 }
  // slag made by the burning coating (vol mm3), landing with the drops round (x, yp) over radius r: on the liquid there, else on whatever
  // metal is there, else it falls through the open gap
  S.addSlag = (x, yp, vol, r) => {
    if (!(vol > 0)) return; S.slagAcc.made += vol;
    const yl = yp - S.Y0, R = 2.5 * r, j0 = Math.max(0, Math.floor((yl - R) / dy)), j1 = Math.min(ny - 1, Math.floor((yl + R) / dy)), wl = [], wm = []; let sL = 0, sM = 0;
    for (let j = j0; j <= j1; j++) { const yy = (j + .5) * dy - yl; for (let i = 0; i < nx; i++) { const xx = xc[i] - x; if (Math.abs(xx) > R + wx[i]) continue;
      const c = j * nx + i, w = Math.exp(-(xx * xx + yy * yy) / (2 * r * r)) * wx[i] * dy; if (w < 1e-12 || zt[c] - zb[c] <= 1e-9) continue;
      if (Lg[c] > 1e-9) { wl.push(c, w); sL += w } else { wm.push(c, w); sM += w } } }
    const l = sL > 0 ? wl : wm, ws = sL > 0 ? sL : sM; if (!ws) { S.slagAcc.through += vol; return }
    for (let q = 0; q < l.length; q += 2) sl[l[q]] += vol * l[q + 1] / ws };
  // slag on the pool rides the liquid (its depth-averaged speed on each face), and the arc's jet blows it out over the pool; it moves
  // only between columns that are both liquid, so it piles up at the pool's edges and stays on the bead as that freezes. Slag on a column
  // with no metal left (the keyhole, a hole) falls through; buried slag the metal melts down to, or loses its cover over, floats back up.
  const sfx = new Float64Array(NC), sfy = new Float64Array(NC);
  // the arc's gas jet hits the pool and spreads over it as a wall jet (fastest at the arc's pressure width s, falling as s/r: blow is that
  // speed per mm of offset), and leans with the rod: kd times the rod's lean along the surface, falling as s/r
  const lean = (r2, A, k) => A.d ? SLAG.kd * SLAG.vB * A.d[k] * Math.min(1, A.s / Math.max(Math.sqrt(r2), 1e-9)) : 0;
  const blow = (r2, sg) => { const r = Math.sqrt(r2) + 1e-9; return SLAG.vB * Math.min(r / sg, sg / r) / r };
  S.slagStep = dt => {
    let i0 = nx, i1 = -1, j0 = ny, j1 = -1;
    for (let c = 0; c < NC; c++) {
      if (zt[c] - zb[c] <= 1e-9) { if (sl[c] > 0 || sb[c] > 0) { S.slagAcc.through += sl[c] + sb[c]; sl[c] = 0; sb[c] = 0 } continue }
      if (sb[c] > 0 && (zt[c] <= sbz[c] + 1e-6 || (Lg[c] > 1e-9 && zt[c] - Lg[c] / (wx[c % nx] * dy) <= sbz[c]))) { sl[c] += sb[c]; sb[c] = 0 }
      if (Lg[c] > 1e-9) { const i = c % nx, j = (c / nx) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j } }
    if (i1 >= 0) { i0 = Math.max(0, i0 - 1); i1 = Math.min(nx - 2, i1); j0 = Math.max(0, j0 - 1); j1 = Math.min(ny - 2, j1);
    const A = S.arcP, liq = c => Lg[c] > 1e-9; let vmax = 0, hmin = dy; for (let i = i0; i <= i1; i++) hmin = Math.min(hmin, wx[i]);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i; sfx[c] = 0; sfy[c] = 0;
      if (liq(c) && liq(c + 1)) { let u = uf[c]; if (A) { const xx = (xc[i] + xc[i + 1]) / 2 - A.x, yy = S.yOfRow(j) - A.y; u += xx * blow(xx * xx + yy * yy, A.s) + lean(xx * xx + yy * yy, A, 0) } sfx[c] = u }
      if (liq(c) && liq(c + nx)) { let v = vf[c]; if (A) { const xx = xc[i] - A.x, yy = S.yOfRow(j) + dy / 2 - A.y; v += yy * blow(xx * xx + yy * yy, A.s) + lean(xx * xx + yy * yy, A, 1) } sfy[c] = v }
      vmax = Math.max(vmax, Math.abs(sfx[c]), Math.abs(sfy[c])) }
    const n = Math.min(60, Math.max(1, Math.ceil(vmax * dt / (.5 * hmin)))), h = dt / n;
    for (let s2 = 0; s2 < n; s2++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i;
      if (sfx[c]) { const up = sfx[c] > 0 ? c : c + 1, dn = up === c ? c + 1 : c, q = Math.min(.5 * sl[up], Math.abs(sfx[c]) * h * sl[up] / wx[up % nx]); sl[up] -= q; sl[dn] += q }
      if (sfy[c]) { const up = sfy[c] > 0 ? c : c + nx, dn = up === c ? c + nx : c, q = Math.min(.5 * sl[up], Math.abs(sfy[c]) * h * sl[up] / dy); sl[up] -= q; sl[dn] += q } } }
    slagSpread(dt);
  };
  // M8: molten slag spreads over hot metal as a thin film (see SLAG). Between two columns that both have metal above Tf under them, the film
  // moves down the slope of its free surface's potential (gravity: -g . r at the film's top, so on the top of the pipe it levels out, on
  // a side it drains downhill), at the flux per width rho h^3 / (3 mu(T)) times that slope, h and mu taken from the side it leaves (upwind, so it never
  // goes negative). Explicit sub-steps, each move held to a quarter of the slag that's there and half of what would level the two
  const Fsl = new Float64Array(NC), Psl = new Float64Array(NC), Csl = new Float64Array(NC), P0sl = new Float64Array(NC), Hsl = new Uint8Array(NC);
  function slagSpread(dt) {
    const Tf = SLAG.Tf, g = S.g, G = 9810, gz = G * g[2], rhoS = SLAG.rho * 1e-9;
    let i0 = nx, i1 = -1, j0 = ny, j1 = -1;
    for (let c = 0; c < NC; c++) { const h = zt[c] - zb[c] > 1e-9 && T[c * nz + nz - 1] >= Tf; Hsl[c] = h ? 1 : 0;
      if (h && sl[c] > 0) { const i = c % nx, j = (c / nx) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j } }
    if (i1 < 0) return; i0 = Math.max(0, i0 - 1); i1 = Math.min(nx - 1, i1 + 1); j0 = Math.max(0, j0 - 1); j1 = Math.min(ny - 1, j1 + 1);
    // per hot column, for this frame (its temperatures hold through the slag step): rho / (3 mu) at the film's mean temperature, and the
    // potential of its metal's top; the film's coefficient rho h^3 / (3 mu) (mm s; times the potential's slope, mm2/s2 a mm, it gives the flux
    // per width) and its surface's potential (mm2/s2) follow its thickness h each sub-step. The step from the thickest, hottest film (its
    // spreading rate rho g h^3 / (3 mu), mm2/s)
    let kmax = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i; if (!Hsl[c]) continue; const Tt = T[c * nz + nz - 1], Tm = Tsl[c] > 0 ? (Tt + Tsl[c]) / 2 : Tt;
      Csl[c] = rhoS / (3 * SLAG.mu * 1e-3 * Math.exp(SLAG.Qmu * (1 / Tm - 1 / SLAG.Tmu))); P0sl[c] = -(G * g[0] * xc[i] + G * g[1] * S.yOfRow(j) + gz * zt[c]);
      const h = sl[c] / (wx[i] * dy); kmax = Math.max(kmax, Csl[c] * h * h * h * G) }
    const hmin = Math.min(dy, wx[nx >> 1]), n = Math.min(40, Math.max(1, Math.ceil(dt * kmax / (.25 * hmin * hmin)))), hs = dt / n, lev = Math.abs(g[2]) > .05;
    const move = (a, b, dist, wface) => {
      if (!Hsl[b] || !(sl[a] > 0 || sl[b] > 0)) return; const dP = Psl[a] - Psl[b]; if (dP === 0) return; const up = dP > 0 ? a : b, dn = up === a ? b : a;
      if (!(sl[up] > 0)) return; const Au = wx[up % nx] * dy, Ad = wx[dn % nx] * dy;
      let q = Fsl[up] * Math.abs(dP) / dist * wface * hs; q = Math.min(q, .25 * sl[up], sl[up] - SLAG.hw * Au); if (!(q > 0)) return;
      if (lev) q = Math.min(q, .5 * Math.abs(dP) / (Math.abs(gz) * (1 / Au + 1 / Ad)));
      sl[up] -= q; sl[dn] += q };
    for (let s = 0; s < n; s++) {
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i; if (!Hsl[c]) continue; const h = sl[c] / (wx[i] * dy);
        Fsl[c] = Csl[c] * h * h * h; Psl[c] = P0sl[c] - gz * h }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i; if (!Hsl[c]) continue;
        if (i < i1) move(c, c + 1, (wx[i] + wx[i + 1]) / 2, dy);
        if (j < j1) move(c, c + nx, dy, wx[i]) } }
    // capillarity: surface tension flattens the liquid slag's top on short scales far faster than a frame. A ripple of wavelength lam
    // decays in tau = (lam / 2 pi)^4 3 mu / (sig h^3): 6 us at half a millimetre under 0.5 mm of slag at 1,500 K, 6 ms under 50 um. So
    // each frame the hot columns' tops are relaxed toward each other's (volume kept), each pair by what its shortest ripple (twice their
    // spacing) decays in the time, in a few passes; gravity's long levelling is the sub-steps above. Without it the film's edge kept
    // the pool's every splash as sub-millimetre scallops along the toes
    const np = 4, dtp = dt / np;
    const cap = (a, b, dist) => {
      if (!Hsl[b]) return; const Aa = wx[a % nx] * dy, Ab = wx[b % nx] * dy, Ha = zt[a] + sl[a] / Aa, Hb = zt[b] + sl[b] / Ab; if (Ha === Hb) return;
      const up = Ha > Hb ? a : b, Au = up === a ? Aa : Ab, h = sl[up] / Au; if (!(h > SLAG.hw)) return;
      const L = dist / Math.PI, K = SLAG.sig * h * h * h * Csl[up] / rhoS, f = .5 * (1 - Math.exp(-dtp * K / (L * L * L * L)));
      const q = Math.min(f * Math.abs(Ha - Hb) / (1 / Aa + 1 / Ab), sl[up] - SLAG.hw * Au); if (!(q > 0)) return;
      sl[up] -= q; sl[up === a ? b : a] += q };
    for (let p = 0; p < np; p++) for (let jj = j0; jj <= j1; jj++) { const j = p & 1 ? j1 + j0 - jj : jj;
      for (let ii = i0; ii <= i1; ii++) { const i = p & 1 ? i1 + i0 - ii : ii, c = j * nx + i; if (!Hsl[c]) continue;
        if (i < i1) cap(c, c + 1, (wx[i] + wx[i + 1]) / 2); if (j < j1) cap(c, c + nx, dy) } }
  }
  // where all the slag is (mm3): made against on top, buried, through the gap, and out of the window (on top, and buried: inclusions)
  S.slagBalance = () => { let t = 0, b = 0; for (let c = 0; c < NC; c++) { t += sl[c]; b += sb[c] } const a = S.slagAcc; return { made: a.made, top: t, buried: b, sum: t + b + a.through + a.out + a.inclOut } };
  S.inclusionList = () => { const l = S.inclusions.slice(); for (let c = 0; c < NC; c++) if (sb[c] > 0) l.push({ x: xc[c % nx], y: S.yOfRow((c / nx) | 0), z: sbz[c], v: sb[c] }); return l };
  // ---- step 7: particles. Spatter: molten drops thrown by shorts and bursts (the rod model), flying under gravity and the air's drag,
  // cooling by radiation and the air through freezing, sticking where they land still soft (S.stuck) and bouncing off once hard. Each stuck one
  // keeps the steel's top temperature where it landed (Tw, K) and the surface's normal there (n), so it can be drawn as it froze. Smoke and
  // the coating's flame: parcels of the coating's burning gas that rise by buoyancy, take in air as they go (cooling and growing), and curl
  // with a stated turbulence; hot, they are the flame (their soot glows by its temperature), cooler, smoke.
  S.g = [0, 0, -1]; S.spk = []; S.stuck = []; S.smk = []; S.spkAcc = { launched: 0, stuck: 0, pool: 0, gone: 0, ox: 0, dust: 0, bursts: 0, pieces: 0 };
  const xrnd = rng(((o.seed | 0) || 1) + 104729), krnd = rng(((o.seed | 0) || 1) + 15485863);           // the bursts' own random stream (xrnd) and the smoke's (krnd, step 9a(3)), so nothing else's draws move
  const capSpk = D.spk || 400, capSmk = D.smk || 800, Ta = o.T0, SB = 5.67e-14, G0 = 9810;
  // the shop's air: never quite still (o.draft, mm/s in the engine's x, y, z; stated 0.1 m/s across the joint, the drift of a closed shop's
  // air, ASHRAE's "still air" being under 0.2 m/s; outside on a pipeline it's the wind). The air a smoke parcel takes in brings the draft's
  // momentum with it, so the plume leans downwind as it slows.
  S.draft = o.draft || [100, 0, 0];
  S.addSpatter = list => { for (const q of list) { const m = rho * 4 / 3 * Math.PI * q.r ** 3; S.spkAcc.launched += m;
    if (S.spk.length >= capSpk) { S.spkAcc.gone += m; continue }
    S.spk.push(spark(q.p, q.v, q.r, m, mat.eOf(q.T), q.T, m, PK.C0 * m)) } };
  // a flying drop: fe its iron not yet burnt (kg), c its carbon (kg), ox the oxygen it has taken in (kg), xO the oxygen at which it bursts
  // (Infinity: it won't), Td its temperature's rate over the last step (K/s, for the drawing)
  const spark = (p, v, r, m, e, T, fe, c) => ({ p: p.slice(), v: v.slice(), r, m, e, T, t: 0, fe, c, ox: 0, Td: 0,
    xO: c > 0 && xrnd() < PK.xP ? 16 / 12 * c * (.5 + xrnd()) : Infinity });
  // the steel's top under a point, and its normal: the joint in the window, the pipe's outside beyond it (curving away round the pipe),
  // nothing over the open gap (a spark falls through to the inside)
  const surfAt = (x, yp) => { const c = S.colAt(x, yp);
    if (c >= 0) { if (zt[c] - zb[c] <= 1e-9) return null; const i = c % nx, j = (c / nx) | 0, zl = i > 0 ? zt[c - 1] : zt[c], zr = i < nx - 1 ? zt[c + 1] : zt[c], zd = j > 0 ? zt[c - nx] : zt[c], zu = j < ny - 1 ? zt[c + nx] : zt[c];
      const gx = -(zr - zl) / (2 * dx), gy = -(zu - zd) / (2 * dy), n = Math.hypot(gx, gy, 1); return { z: zt[c], n: [gx / n, gy / n, 1 / n], c } }
    const off = yp - (S.ya == null ? 0 : S.ya); return { z: o.t - off * off / (2 * PK.R), n: [0, -off / PK.R, 1], c: -1 } };
  // a flying drop's heat over h seconds: radiation and the air take it (Ranz and Marshall's Nusselt number, the air at the film's mean
  // temperature), its burning gives it (PK, above). Sub-stepped at a quarter of its own time constant (a 0.04 mm piece's is a few ms).
  // Returns true once it has gone as dust (its books done). A burst puts its pieces in `born`, added after the step.
  const born = [];
  const burst = k => {
    const n = PK.xN0 + Math.floor((PK.xN1 - PK.xN0 + 1) * xrnd()), mf = PK.xF * k.m, rb = PK.xB * k.r;
    const Eb = 2 * PK.gam / rb * 4 / 3 * Math.PI * rb ** 3;            // the bubble's surface energy (kg mm2/s2), given to the pieces
    const w = [], u = []; let ws = 0;
    for (let i = 0; i < n; i++) { w.push(.5 + xrnd()); ws += w[i]; const z = 2 * xrnd() - 1, ph = 2 * Math.PI * xrnd(), s = Math.sqrt(1 - z * z); u.push([s * Math.cos(ph), s * Math.sin(ph), z]) }
    // no momentum from the burst (the mass-weighted mean kick taken off), and exactly Eb of kinetic energy among the pieces
    const mi = w.map(x => mf * x / ws), mean = [0, 1, 2].map(a => u.reduce((t, ui, i) => t + mi[i] * ui[a], 0) / mf); let ke = 0;
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) u[i][a] -= mean[a]; ke += .5 * mi[i] * (u[i][0] ** 2 + u[i][1] ** 2 + u[i][2] ** 2) }
    const sc = Math.sqrt(Eb / Math.max(ke, 1e-30));
    for (let i = 0; i < n; i++) { const pc = spark(k.p, [k.v[0] + sc * u[i][0], k.v[1] + sc * u[i][1], k.v[2] + sc * u[i][2]], Math.cbrt(3 * mi[i] / (4 * Math.PI * rho)), mi[i], k.e, k.T, k.fe * mi[i] / k.m, 0); pc.pc = 1; born.push(pc) }   // pc: a burst's piece
    k.fe *= 1 - mf / k.m; k.m -= mf; k.r = Math.cbrt(3 * k.m / (4 * Math.PI * rho)); k.c = 0; k.xO = Infinity;
    S.spkAcc.bursts++; S.spkAcc.pieces += n };
  const heatSpark = (k, vr, h) => {
    const T0 = k.T; let tt = 0;
    while (tt < h) {
      const Tf = (k.T + Ta) / 2, kA = PK.kA * (Tf / 293) ** .8, nuA = PK.nuA * (Tf / 293) ** 1.7;
      const Re = vr * 2 * k.r / nuA, hc = (2 + .6 * Math.sqrt(Re) * .89) * kA / (2 * k.r), As = 4 * Math.PI * k.r * k.r;
      const mO = k.fe > 0 && k.T >= PK.Tox ? PK.eta * hc * As * PK.Yo2 / PK.cp : 0;            // oxygen burnt in, kg a second
      const loss = (PK.eps * SB * (k.T ** 4 - Ta ** 4) + hc * (k.T - Ta)) * As;
      const tau = k.m * mat.cOf(k.T) / ((4 * PK.eps * SB * k.T ** 3 + hc) * As), dh = Math.min(h - tt, Math.max(.25 * tau, 1e-6));
      const dO = Math.min(mO * dh, k.fe / PK.FeFeO), E = k.e * k.m + dO * PK.QO - loss * dh;
      k.m += dO; k.e = E / k.m; k.fe = Math.max(0, k.fe - dO * PK.FeFeO); k.ox += dO; S.spkAcc.ox += dO; k.T = mat.TOf(k.e);
      k.r = Math.cbrt(3 * k.m / (4 * Math.PI * rho)); tt += dh;
      if (k.ox >= k.xO && k.T >= mat.M.Ts) burst(k);
    }
    k.Td = (k.T - T0) / h;
    if (k.r < PK.rDust && k.T < PK.Tdust) { S.spkAcc.dust += k.m; return true }
    return false };
  const spkStep = h => {
    const g = S.g;
    for (let q = S.spk.length - 1; q >= 0; q--) { const k = S.spk[q], v = k.v, p = k.p, vr = Math.hypot(v[0], v[1], v[2]);
      const fd = .5 * PK.rhoA * PK.Cd * Math.PI * k.r * k.r * vr / k.m;
      for (let a = 0; a < 3; a++) { v[a] += (g[a] * G0 - fd * v[a]) * h; p[a] += v[a] * h }
      if (heatSpark(k, vr, h)) { S.spk.splice(q, 1); continue }
      k.t += h;
      const sf = Math.abs(p[0]) < 300 ? surfAt(p[0], p[1]) : null;
      if (sf && p[2] < sf.z && p[2] > sf.z - 3) {
        if (sf.c >= 0 && Lg[sf.c] > 1e-9) { S.spkAcc.pool += k.m; S.spk.splice(q, 1); continue }   // into the pool
        if (S.stuck.length > 4000) S.stuck.shift();
        if (k.T >= PK.Tstick) { S.stuck.push({ p: [p[0], p[1], sf.z], r: k.r, T: k.T, t: S.time, pc: k.pc, Tw: sf.c >= 0 ? T[sf.c * nz + nz - 1] : Ta, n: sf.n }); S.spkAcc.stuck += k.m; S.spk.splice(q, 1); continue }
        const n = sf.n, vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
        if (vn < 0) for (let a = 0; a < 3; a++) { const vt = v[a] - vn * n[a]; v[a] = vt * PK.fric - PK.rest * vn * n[a] }
        p[2] = sf.z + 1e-3;
        if (Math.hypot(v[0], v[1], v[2]) < 30) { S.stuck.push({ p: [p[0], p[1], sf.z], r: k.r, T: k.T, t: S.time, loose: true, pc: k.pc, Tw: sf.c >= 0 ? T[sf.c * nz + nz - 1] : Ta, n: sf.n }); S.spkAcc.stuck += k.m; S.spk.splice(q, 1); continue } }
      if (p[2] < -120 || Math.abs(p[0]) > 400 || Math.abs(p[1] - (S.ya || 0)) > 600) { S.spkAcc.gone += k.m; S.spk.splice(q, 1) } }
    // a burst's pieces never take the last quarter of the room, kept for fresh drops from the arc (the detail level's cap is for speed)
    for (const b of born) { if (S.spk.length >= .75 * capSpk) S.spkAcc.gone += b.m; else S.spk.push(b) } born.length = 0 };
  // the coating's gas this frame (kg) leaves the pool at the arc as one parcel, burning
  // The gas leaves the arc all through the frame, so it goes as one parcel for each of the smoke's sub-steps (5 ms), each held back by the
  // time into the frame it leaves (hold, s), so the flame is a stream and not one ball a frame (at 1.5 m/s a frame's gas spans 25 mm)
  S.addSmoke = (at, mg, fume, na, dt) => { if (!(mg > 0)) return; dt = dt || 1 / 60;
    const Lf = 1e3 * PK.Ro * (mg / dt / PK.rhoF) / PK.lnS;     // the flame's length at this frame's gas flow (Roper), mm
    const n = Math.max(1, Math.ceil(dt / 5e-3)), m1 = mg / n, T = PK.Tg0, V = m1 / (PK.rhoA * Ta / T), up = [-S.g[0], -S.g[1], -S.g[2]];
    // two directions along the steel: across its normal, the plate's out (z), whatever the clock (step 9a(3) try 4: they were taken across
    // gravity's up, the same on top, but with the pipe upright (3 o'clock) half the gas was sent into the steel and through the root)
    const sn = [0, 0, 1], a0 = [1, 0, 0], t1 = [sn[1] * a0[2] - sn[2] * a0[1], sn[2] * a0[0] - sn[0] * a0[2], sn[0] * a0[1] - sn[1] * a0[0]];
    const t2 = [sn[1] * t1[2] - sn[2] * t1[1], sn[2] * t1[0] - sn[0] * t1[2], sn[0] * t1[1] - sn[1] * t1[0]];
    const fm = Math.max(0, fume || 0) / n, n1 = Math.max(0, na || 0) / n;
    for (let i = 0; i < n; i++) { if (S.smk.length >= capSmk) S.smk.shift();
      const ph = 2 * Math.PI * krnd(), cw = Math.cos(ph) * PK.vw, sw = Math.sin(ph) * PK.vw;
      S.smk.push({ p: at.slice(), v: up.map((u, c) => u * PK.v0 + t1[c] * cw + t2[c] * sw), m: m1, f: m1, T, b: Math.cbrt(3 * V / (4 * Math.PI)), t: 0, z0: at[2], fm, so: 0, na: n1, f0: m1, Lf, hold: i * dt / n, te: dt / n }) } };   // f: its fuel not yet burnt (kg of the coating's gas); fm its fume, so its soot, na its sodium (kg)
  // a divergence-free curl (each part depends on a different axis), at the parcel's own size, drifting in time
  const curl = (p, b, t, out) => { const k = 1 / Math.max(.5, b), w = 3;
    out[0] = Math.cos(p[2] * k + t * w + 1.3) + .5 * Math.cos(p[2] * 2.1 * k - t * w * 1.7 + .4);
    out[1] = Math.cos(p[0] * k + t * w + 2.1) + .5 * Math.cos(p[0] * 2.1 * k - t * w * 1.7 + 2.9);
    out[2] = Math.cos(p[1] * k + t * w + .7) + .5 * Math.cos(p[1] * 2.1 * k - t * w * 1.7 + 1.6); return out };
  const cu = [0, 0, 0];
  const smkStep = h => {
    const g = S.g;
    for (let q = S.smk.length - 1; q >= 0; q--) { const k = S.smk[q], v = k.v, p = k.p, vr = Math.hypot(v[0], v[1], v[2]);
      if (k.hold > 1e-9) { k.hold -= h; continue }     // not out of the arc yet
      // buoyancy: the air it pushes aside against its own weight, (T/Ta - 1) g, up
      const aB = (k.T / Ta - 1) * G0; for (let a = 0; a < 3; a++) v[a] -= g[a] * aB * h;
      // it takes in the shop's air over its surface at alpha times its speed through it: mass up, momentum and heat shared out
      const ur = Math.hypot(v[0] - S.draft[0], v[1] - S.draft[1], v[2] - S.draft[2]);
      // while it still has fuel it is the flame: the fuel burns evenly over the flame's length (Roper) as it goes, taking in the air it burns
      // (3.1 kg of air a kg of gas); burnt out, it takes in air by a plume's entrainment, and the air burns what fuel it meets
      let dm, burn; if (k.f > 0 && k.Lf > 0) { burn = Math.min(k.f, k.f0 * ur / k.Lf * h); dm = Math.max(burn * PK.air, 8 * Math.PI * 1.81e-8 * Math.pow(k.T / Ta, .7) * ur * (k.te || 5e-3) * h) }
      else { dm = PK.alpha * ur * PK.rhoA * 4 * Math.PI * k.b * k.b * h; burn = Math.min(k.f, dm / PK.air) }
      const f = k.m / (k.m + dm), Tn = Ta + ((k.T - Ta) * k.m + burn * PK.heat / PK.cp) / (k.m + dm); k.f -= burn; k.so = (k.so || 0) + PK.soot * burn;
      for (let a = 0; a < 3; a++) v[a] = v[a] * f + (1 - f) * S.draft[a]; k.T = Math.min(PK.Tad, Tn); k.m += dm; k.b = Math.cbrt(3 * k.m / (PK.rhoA * Ta / k.T) / (4 * Math.PI));
      curl(p, k.b, S.time, cu); const tv = PK.turb * vr;
      for (let a = 0; a < 3; a++) p[a] += (v[a] + tv * cu[a]) * h; k.t += h;
      // gas can't go into the steel (step 9a(3) try 4): a parcel whose middle went under the steel's top is set back on it, its speed into the
      // steel taken off, so the wall jet and the plume run along the bevels and the plate (over the open gap it may go through to the inside)
      if (Math.abs(p[0]) < 300) { const sf = surfAt(p[0], p[1]); if (sf && p[2] < sf.z) { const n = sf.n, vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (vn < 0) for (let a = 0; a < 3; a++) v[a] -= vn * n[a]; p[2] = sf.z } }
      if (k.T - Ta < 5 || k.t > 20) S.smk.splice(q, 1) } };
  S.partStep = dt => { const n = Math.max(1, Math.ceil(dt / 1e-3)), h = dt / n; for (let s2 = 0; s2 < n; s2++) spkStep(h);
    const m = Math.max(1, Math.ceil(dt / 5e-3)); for (let s2 = 0; s2 < m; s2++) smkStep(dt / m) };
  // spatter launched, with the oxygen it burnt in from the air = in the air + stuck + into the pool + gone + let go as dust (kg)
  S.spkBalance = () => { const a = S.spkAcc; let f = 0; for (const k of S.spk) f += k.m; return { launched: a.launched + a.ox, sum: f + a.stuck + a.pool + a.gone + a.dust } };
  // take dv mm3 off the top of column c (layers re-spaced); returns the heat it carried (J)
  function takeTop(c, dv) {
    Lg[c] = Math.max(0, Lg[c] - dv);
    const Ar = wx[c % nx] * dy, th0 = zt[c] - zb[c], th1 = Math.max(0, th0 - dv / Ar), b = c * nz; let Er = 0;
    for (let m = 0; m < nz; m++) { const o0 = Math.max(th1, m * th0 / nz), o1 = (m + 1) * th0 / nz; if (o1 > o0) Er += e[b + m] * rho * Ar * (o1 - o0) }
    if (th1 <= 1e-9) { zt[c] = zb[c]; return Er }
    for (let k = 0; k < nz; k++) { const a0 = k * th1 / nz, a1 = (k + 1) * th1 / nz; let s = 0;
      for (let m = Math.floor(a0 / th0 * nz); m < nz && m * th0 / nz < a1; m++) { const o0 = Math.max(a0, m * th0 / nz), o1 = Math.min(a1, (m + 1) * th0 / nz); if (o1 > o0) s += e[b + m] * (o1 - o0) }
      lay[k] = s / (a1 - a0) }
    zt[c] = zb[c] + th1; for (let k = 0; k < nz; k++) { e[b + k] = lay[k]; T[b + k] = mat.TOf(lay[k]) }
    return Er;
  }
  function peekTop(c, dv) {
    const Ar = wx[c % nx] * dy, th0 = zt[c] - zb[c], th1 = Math.max(0, th0 - dv / Ar), b = c * nz; let Er = 0;
    for (let m = 0; m < nz; m++) { const o0 = Math.max(th1, m * th0 / nz), o1 = (m + 1) * th0 / nz; if (o1 > o0) Er += e[b + m] * rho * Ar * (o1 - o0) }
    return Er;
  }
  // put dv mm3 carrying E joules on top of column c
  function putTop(c, dv, E, lev) {
    slagUnder(c); Lg[c] += dv;
    const Ar = wx[c % nx] * dy, th0 = zt[c] - zb[c], dh = dv / Ar, th1 = th0 + dh, b = c * nz, ev = E / (rho * dv);
    if (th0 <= 1e-9) zb[c] = 0;     // an empty column (the open gap, a hole): metal fills it from the inside surface up; its underside then hangs (S.underside)
    for (let k = 0; k < nz; k++) { const a0 = k * th1 / nz, a1 = (k + 1) * th1 / nz; let s = 0;
      if (th0 > 1e-9) for (let m = Math.floor(a0 / th0 * nz); m < nz && m * th0 / nz < a1; m++) { const o0 = Math.max(a0, m * th0 / nz), o1 = Math.min(a1, (m + 1) * th0 / nz); if (o1 > o0) s += e[b + m] * (o1 - o0) }
      if (a1 > th0) s += ev * (a1 - Math.max(a0, th0)); lay[k] = s / (a1 - a0) }
    zt[c] = zb[c] + th1; for (let k = 0; k < nz; k++) { e[b + k] = lay[k]; T[b + k] = mat.TOf(lay[k]); if (T[b + k] > Tmax[b + k]) Tmax[b + k] = T[b + k] }
  }
  // 9f: Marangoni flow (OFF unless o.mar, the steel's sulphur in wt%; research/weldphys_design.md, "9f"). Surface tension falls with
  // temperature in clean iron and rises with it where sulphur sits on the surface (Sahoo, DebRoy and McNallan 1988; research/weld_physics.md S16):
  //   dgamma/dT = -A - R Gs ln(1 + K a) - (K a / (1 + K a)) Gs dH / T,  K = k1 exp(-dH / (R T)),  A 4.3e-4 N/(m K), Gs 1.3e-8 kmol/m2,
  //   k1 3.18e-3, dH -1.66e8 J/kmol
  // At 50 ppm it is negative above about 1,900 K and positive below, so the surface pulls away from the arc's hot spot and in from the rim,
  // meeting between: the hot liquid under the arc is swept off it. The pull (tau = dgamma/dT times the slope of the surface's temperature) acts
  // on the top and, where a column is liquid through, its underside, on the liquid's depth; the laminar drag above would let it run at metres
  // a second, where real pools run at under about 1 m/s (the boundary layer's limit, (tau^2 L / rho mu)^(1/3), 0.9 m/s for 100 Pa over 3 mm),
  // so the flow is capped there (UMX, stated).
  const MAR = +o.mar || 0, UMX = o.umax || 1000, DGT = new Float64Array(201);
  for (let k = 0; k <= 200; k++) { const Tk = 1500 + 10 * k, R8 = 8314, Gs = 1.3e-8, dH = -1.66e8, K = 3.18e-3 * Math.exp(-dH / (R8 * Tk)), Ka = K * MAR;
    DGT[k] = -4.3e-4 - R8 * Gs * Math.log(1 + Ka) - Ka / (1 + Ka) * Gs * dH / Tk }      // N/(m K) = kg/(s2 K): with K/mm it gives the engine's pressure unit
  const dgT = Tk => DGT[Math.max(0, Math.min(200, Math.round((Tk - 1500) / 10)))];
  S.dgT = dgT;
  const BR = new Uint8Array(NC), WR = new Float64Array(NC), PP = new Float64Array(NC), XA = new Float64Array(nx), XB = new Float64Array(nx), HXF = new Float64Array(nx), PT = new Float64Array(NC), PX = new Float64Array(NC), tc = new Float64Array(Math.max(nx, ny)), td = new Float64Array(Math.max(nx, ny));
  // 9f (o.jet): the jet's push that goes down the open keyhole lands on its walls. Over an open column the arc's push meets no metal; that
  // part of its force (the momentum going down the hole) turns on the hole's walls, mostly the back wall the rod's drag aims it at, and
  // presses them away from the axis and down: the pool's front is pushed back and metal through (the inside bead). Spread over the metal
  // within 0.75 mm of the column's edge (the back wall's slope into the hole, stated), weighted 1 + 3 cos(angle from the jet's tilt).
  const RIM = new Float64Array(NC); let rimOn = false;
  S.jetRim = () => { if (rimOn) { RIM.fill(0); rimOn = false } S.rimK = 0; const A = S.arcP; if (!o.jet || !A || !A.jet || !A.rc) return;
    const s2 = 2 * A.s * A.s, P0 = A.F / (Math.PI * s2), R1 = A.rc + (o.rimW || .75), R3 = Math.max(3 * A.s, R1), j0 = Math.max(0, Math.floor((A.y - R3 - S.Y0) / dy)), j1 = Math.min(ny - 1, Math.floor((A.y + R3 - S.Y0) / dy));
    const tl = Math.hypot(A.d[0], A.d[1]), tx = tl > 1e-3 ? A.d[0] / tl : 0, ty = tl > 1e-3 ? A.d[1] / tl : 0; let Fo = 0, ws = 0; const rim = [];
    for (let j = j0; j <= j1; j++) { const ry = S.yOfRow(j) - A.y; for (let i = 0; i < nx; i++) { const rx = xc[i] - A.x, r2 = rx * rx + ry * ry; if (r2 > R3 * R3) continue; const c = j * nx + i, ar = wx[i] * dy;
      if (zt[c] - zb[c] <= 1e-9) { Fo += P0 * Math.exp(-r2 / s2) * ar; continue }
      const r = Math.sqrt(r2); if (r > R1 || r < A.rc - .25) continue; const w = ar * (1 + 3 * Math.max(0, (rx * tx + ry * ty) / Math.max(r, 1e-6))); rim.push(c, w); ws += w } }
    if (!(Fo > 0) || !ws) return; for (let q = 0; q < rim.length; q += 2) { const c = rim[q]; RIM[c] = Fo * rim[q + 1] / ws / (wx[c % nx] * dy) } rimOn = true; S.rimF = Fo; S.rimK = Fo / ws; S.rimT = [tx, ty] };
  S.flow = dt => {
    S.jetRim();
    let i0 = nx, i1 = -1, j0 = ny, j1 = -1;
    for (let c = 0; c < NC; c++) { hl[c] = liqDepth(c); eta[c] = zt[c]; if (hl[c] > 0) { const i = c % nx, j = (c / nx) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j } else { uf[c] = 0; vf[c] = 0 } }
    if (i1 < 0) return;
    for (let c = 0; c < NC; c++) { z0[c] = zt[c]; const v = hl[c] * wx[c % nx] * dy; VL[c] = v; V0[c] = v; EL[c] = v > 0 ? peekTop(c, v) : 0; tch[c] = 0; GH[c] = aH[c]; GN[c] = aN[c] }
    i0 = Math.max(1, i0 - 2); i1 = Math.min(nx - 2, i1 + 2); j0 = Math.max(1, j0 - 2); j1 = Math.min(ny - 2, j1 + 2);
    const g = S.g, gn = -g[2] * GMM, gx = g[0] * GMM, gy = g[1] * GMM, A = S.arcP;
    // the step: the fastest wave the grid holds (shallow water with surface tension, symplectic Euler), with waves carried by at most HC of depth
    // The shortest ripples (step 8, speed). Shallow-water flow runs ripples a few cells long far too fast: real ones only stir the liquid
    // about their own length down, w^2 = (g k + gamma k^3 / rho) tanh(k H), so a 2 mm ripple takes 2.4 ms, not shallow water's 1.4. Those
    // are what limit the step. The flow's pressure is smoothed at the grid's own scale, (1 - B hx^2 d2/dx2)(1 - B dy^2 d2/dy2) with B 0.5
    // (stated): ripples two cells long swing a third as fast, 1 mm ones at Medium 2% slower, the pool's own shape barely at all.
    // (The full finite-depth rule, H^2/3 for B hx^2, was tried 19 Dec: right for ripples, but it let the arc dig the root through.)
    let hmin = dy; for (let i = i0; i <= i1; i++) hmin = Math.min(hmin, wx[i]);
    const BS = o.noDisp ? 0 : (o.rippleB == null ? .5 : o.rippleB), sx = 4 / (hmin * hmin), sy = 4 / (dy * dy); let w2 = 0;
    for (const [lx, ly] of [[sx, 0], [0, sy], [sx, sy]]) { const L = lx + ly;
      w2 = Math.max(w2, HC * L * (Math.abs(gn) + GAM / RHOL * L) / ((1 + BS * hmin * hmin * lx) * (1 + BS * dy * dy * ly))) }
    const wmax = Math.sqrt(w2), n = Math.min(o.maxSub || 600, Math.max(Math.ceil(dt * wmax / 1.6), MAR ? Math.ceil(dt * UMX / hmin) : 1)), h = dt / n;
    // the arc's pressure is the same through the frame
    const pa = (x, y) => { if (!A) return 0; const r2 = (x - A.x) * (x - A.x) + (y - A.y) * (y - A.y); return A.F / (2 * Math.PI * A.s * A.s) * Math.exp(-r2 / (2 * A.s * A.s)) };
    const PA = new Float64Array((i1 - i0 + 1) * (j1 - j0 + 1)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) PA[(j - j0) * (i1 - i0 + 1) + i - i0] = pa(xc[i], S.yOfRow(j)) + RIM[j * nx + i];
    // per-column constants of the frame (the same sums as before, worked out once): x spacing to each side, face widths
    const BW = i1 - i0 + 1, DY2 = dy * dy;
    for (let i = i0; i <= i1; i++) { XA[i] = xc[i] - xc[i - 1]; XB[i] = xc[i + 1] - xc[i]; HXF[i] = .5 * (wx[i] + wx[i + 1]) }
    // The open gap (step 4), M5's keyhole, OFF unless o.bridge (19 Dec, night: a building block, not yet the keyhole): liquid can bridge into
    // an empty column only between two melted walls (the nearest metal either side in its row at or over the middle of the melting range).
    // Steel's own melt wets it only once it melts; against solid walls a front in a 2 mm gap is held by surface tension (about gamma / a,
    // 1,500 Pa, against the pool's few hundred), so the pool can't run ahead along the gap. Without it the pool runs 2.5 to 3 mm ahead of the
    // arc filling the gap as if it had a floor (putTop fills an empty column from z = 0); with it the front stops at the melt line, about
    // 1.2 mm ahead of the rod's tip, still ahead of the arc, so still no keyhole. Engine checks all pass with it; the sound's --stick and one
    // --behave margin change, so it waits for the rest of the keyhole (research/weldphys_design.md, "M5's keyhole").
    const BRon = !!o.bridge, SHon = !!o.sheet, SHK = o.sheet === true ? 1 : +o.sheet || 0, JT = !!o.jet;
    // 9f, the 6010's jet holds its keyhole (OFF unless o.jet; research/weldphys_design.md, "9f"). The sheet rule above, with the arc's push in
    // it: a sheet of thickness th across an open slot of width w is drawn forward by wetting the slot's walls (capillary suction 2 gamma / w)
    // and pulled back by its own rim (Taylor and Culick, 2 gamma / th); the pool behind pushes it with its own pressure at the front's
    // mid-height (its weight, the arc on its top, its top's curvature), and the arc pushes back on it (the jet's pressure in the open column,
    // S.arcP centred on the rod's axis). The front advances where P_pool - P_jet + 2 gamma (1/w - 1/th) > 0, and a front where it isn't
    // pulls back. With a flat, unpushed pool it is the plain sheet rule (th > w). The sheet is the liquid's depth: a land whose top only has
    // melted wets the slot's walls only that high, so its film can't bridge the slot (the keyhole's front stays open). And where the arc's
    // own column goes down through the open slot, within the plasma channel's radius of the rod's axis (Elenbaas and Heller: I = pi Rc^2
    // sigma E, 1.8 mm at 90 A, growing as the root of the current), no liquid enters: the slot there is the plasma's, 10,000 K and more.
    // So the hole runs from the pool's front behind the column to the unmelted lands ahead; with too much drag the axis lands on the pool
    // already bridged (an existing bridge isn't cleared) and it closes. The push is the engine's own (the arc's force, the coating's gas, the drops), narrowed by the
    // coating's cup to about the core (o.jetS, stated 0.7 mm), so it is strongest where the rod points: more drag moves it back onto the
    // pool and closes the hole, pushing the rod forward opens it, more amps (I^2) open it, more metal (slower travel) thickens the sheet.
    const inCol = c => { if (!A || !A.rc) return false; const ax = xc[c % nx] - A.x, ay = S.yOfRow((c / nx) | 0) - A.y; return ax * ax + ay * ay < A.rc * A.rc },
      paAt = c => { const i = c % nx, j = (c / nx) | 0; return i < i0 || i > i1 || j < j0 || j > j1 ? 0 : PA[(j - j0) * BW + i - i0] }, jetHold = (up, dn, w) => { const th = Math.max(hl[up], 1e-6), bk = 2 * up - dn, Pp = bk >= 0 && bk < NC && hl[bk] > 0 ? PT[bk] : PT[up];
      return Pp - RHOL * gn * (zb[up] + th / 2) - paAt(dn) + 2 * GAM * (1 / w - 1 / th) > 0 };   // the pool's pressure from the column behind the front (smoothed as the flow's; the front's own bulge over the slot's edge is the pinned rim, not a push)
    // M5's keyhole, round 3, OFF unless o.sheet (true, or the factor on the opening's width): a liquid sheet across the open gap is held only
    // where it is thicker than the opening beside it. Taylor and Michael (1973, "On making holes in a sheet of fluid", J. Fluid Mech. 58):
    // a hole in a liquid sheet larger than about the sheet's thickness grows, a smaller one closes. For the open gap (a slot of width w),
    // moving the front on by dy makes 2 w dy of new top and bottom and wets 2 th dy of wall, so it bridges only where th > w and pulls back
    // where th < w. WR: each empty column's run width across its row (w).
    if (BRon || SHon || JT) for (let j = j0; j <= j1; j++) { let i = 0; while (i < nx) { const c0 = j * nx + i; if (zt[c0] - zb[c0] > 1e-9) { BR[c0] = 1; WR[c0] = 0; i++; continue }
      let e2 = i, wr = 0; while (e2 + 1 < nx && zt[j * nx + e2 + 1] - zb[j * nx + e2 + 1] <= 1e-9) e2++; for (let k = i; k <= e2; k++) wr += wx[k];
      const L = i > 0 ? j * nx + i - 1 : -1, Rr = e2 + 1 < nx ? j * nx + e2 + 1 : -1, ok = L >= 0 && Rr >= 0 && T[L * nz + nz - 1] >= Tmid && T[Rr * nz + nz - 1] >= Tmid ? 1 : 0;
      for (let k = i; k <= e2; k++) { BR[j * nx + k] = BRon ? ok : 1; WR[j * nx + k] = wr } i = e2 + 1 } }
    // 9f: the Marangoni pull across the face from c to c2 (spacing L), as an acceleration on the liquid there: both tops liquid (over the
    // melting range's middle); the underside too where both are liquid through
    const mara = (c, c2, L) => { const a = c * nz + nz - 1, b = c2 * nz + nz - 1; if (T[a] < Tmid || T[b] < Tmid) return 0;
      let tau = dgT(.5 * (T[a] + T[b])) * (T[b] - T[a]) / L; const a0 = c * nz, b0 = c2 * nz;
      if (T[a0] >= Tmid && T[b0] >= Tmid && zt[c] - zb[c] > 1e-9 && zt[c2] - zb[c2] > 1e-9) tau += dgT(.5 * (T[a0] + T[b0])) * (T[b0] - T[a0]) / L;
      return tau / (RHOL * Math.max(.05, Math.min(HC, Math.max(hl[c], hl[c2], 0)))) };
    for (let q = 0; q < n; q++) {
      // pressure: hydrostatic + arc - gamma * curvature (in x the neighbours over, nonuniform)
      for (let j = j0; j <= j1; j++) { const pb = (j - j0) * BW - i0; for (let i = i0; i <= i1; i++) { const c = j * nx + i; out[c] = 0; if (hl[c] <= 0) { Pr[c] = RHOL * gn * eta[c] + PA[pb + i]; PP[c] = Pr[c]; continue }
        const ec = eta[c], xa = XA[i], xb = XB[i];
        let k = c + 1; const er = hl[k] > 0 ? eta[k] : Math.min(ec + SLP * xb, Math.max(ec - SLP * xb, eta[k])); k = c - 1; const el = hl[k] > 0 ? eta[k] : Math.min(ec + SLP * xa, Math.max(ec - SLP * xa, eta[k]));
        k = c + nx; const eu = hl[k] > 0 ? eta[k] : Math.min(ec + SLP * dy, Math.max(ec - SLP * dy, eta[k])); k = c - nx; const ed = hl[k] > 0 ? eta[k] : Math.min(ec + SLP * dy, Math.max(ec - SLP * dy, eta[k]));
        const lapx = 2 * ((er - ec) / xb - (ec - el) / xa) / (xa + xb), lapy = (eu - 2 * ec + ed) / DY2;
        Pr[c] = RHOL * gn * ec + PA[pb + i] - GAM * (lapx + lapy); PP[c] = Pr[c] } }
      // the smoothing: along each row's runs of liquid, then each column's (walls at the dry ends); dry columns keep theirs
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i; PT[c] = Pr[c]; PX[c] = Pr[c] }
      if (BS > 0) {
        for (let j = j0; j <= j1; j++) { let i = i0; while (i <= i1) { if (hl[j * nx + i] <= 0) { i++; continue } let e2 = i; while (e2 + 1 <= i1 && hl[j * nx + e2 + 1] > 0) e2++;
          for (let k = i; k <= e2; k++) { const c = j * nx + k, w = 2 * BS * wx[k] * wx[k] / (XA[k] + XB[k]), lo = k > i ? w / XA[k] : 0, up = k < e2 ? w / XB[k] : 0, m = 1 + lo + up + (k > i ? lo * tc[k - 1] : 0);
            tc[k] = -up / m; td[k] = (Pr[c] + (k > i ? lo * td[k - 1] : 0)) / m }
          PX[j * nx + e2] = td[e2]; for (let k = e2 - 1; k >= i; k--) PX[j * nx + k] = td[k] - tc[k] * PX[j * nx + k + 1]; i = e2 + 1 } }
        for (let i = i0; i <= i1; i++) { let j = j0; while (j <= j1) { if (hl[j * nx + i] <= 0) { j++; continue } let e2 = j; while (e2 + 1 <= j1 && hl[(e2 + 1) * nx + i] > 0) e2++;
          for (let k = j; k <= e2; k++) { const c = k * nx + i, lo = k > j ? BS : 0, up = k < e2 ? BS : 0, m = 1 + lo + up + (k > j ? lo * tc[k - 1] : 0);
            tc[k] = -up / m; td[k] = (PX[c] + (k > j ? lo * td[k - 1] : 0)) / m }
          PT[e2 * nx + i] = td[e2]; for (let k = e2 - 1; k >= j; k--) PT[k * nx + i] = td[k] - tc[k] * PT[(k + 1) * nx + i]; j = e2 + 1 } } }
      // velocities on the faces (each face on its own), then the volume each moves (limited to the liquid there)
      { const U = uf; for (let j = j0; j <= j1; j++) for (let i = i0; i < i1; i++) { const c = j * nx + i, c2 = c + 1;
        if (hl[c] <= 0 && hl[c2] <= 0) { U[c] = 0; continue }
        let acc = -(PT[c2] - PT[c]) / (RHOL * HXF[i]) + gx;
        if (MAR) acc += mara(c, c2, HXF[i]);
        let u = U[c] + h * acc; if (MAR) u = Math.max(-UMX, Math.min(UMX, u)); const up = u > 0 ? c : c2, dn = u > 0 ? c2 : c, hf = hl[up];
        if (hf <= 0) { U[c] = 0; continue }
        if (hl[dn] <= 0 && T[dn * nz + nz - 1] < TWET && eta[up] - eta[dn] < HPIN) { U[c] = 0; continue }      // won't wet cold steel until it stands over it
        if (BRon && !BR[dn]) { U[c] = 0; continue }   // the open gap fills only between melted walls
        if (SHon && zt[dn] - zb[dn] <= 1e-9 && eta[up] - zb[up] < SHK * WR[dn]) { U[c] = 0; continue }   // and only from a sheet thicker than its width
        if (JT && zt[dn] - zb[dn] <= 1e-9 && (inCol(dn) || !jetHold(up, dn, WR[dn]))) { U[c] = 0; continue }   // 9f: and only where it beats the jet, and never into the arc's column
        u /= 1 + h * 3 * NU / Math.max(hf * hf, .0025); U[c] = u } }
      { const U = vf; for (let j = j0; j < j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i, c2 = c + nx;
        if (hl[c] <= 0 && hl[c2] <= 0) { U[c] = 0; continue }
        let acc = -(PT[c2] - PT[c]) / (RHOL * dy) + gy;
        if (MAR) acc += mara(c, c2, dy);
        let u = U[c] + h * acc; if (MAR) u = Math.max(-UMX, Math.min(UMX, u)); const up = u > 0 ? c : c2, dn = u > 0 ? c2 : c, hf = hl[up];
        if (hf <= 0) { U[c] = 0; continue }
        if (hl[dn] <= 0 && T[dn * nz + nz - 1] < TWET && eta[up] - eta[dn] < HPIN) { U[c] = 0; continue }      // won't wet cold steel until it stands over it
        if (BRon && !BR[dn]) { U[c] = 0; continue }   // the open gap fills only between melted walls
        if (SHon && zt[dn] - zb[dn] <= 1e-9 && eta[up] - zb[up] < SHK * WR[dn]) { U[c] = 0; continue }   // and only from a sheet thicker than its width
        if (JT && zt[dn] - zb[dn] <= 1e-9 && (inCol(dn) || !jetHold(up, dn, WR[dn]))) { U[c] = 0; continue }   // 9f: and only where it beats the jet, and never into the arc's column
        u /= 1 + h * 3 * NU / Math.max(hf * hf, .0025); U[c] = u } }
      { const kv = h * 2 * NU; for (let ax = 0; ax < 2; ax++) { const U = ax ? vf : uf; for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const c = j * nx + i; if (!U[c]) continue;
        Pr[c] = U[c] + kv * ((U[c + 1] - 2 * U[c] + U[c - 1]) / (wx[i] * wx[i]) + (U[c + nx] - 2 * U[c] + U[c - nx]) / DY2) }
        for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const c = j * nx + i; if (U[c]) U[c] = Pr[c] } } }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i;
        if (i < i1) { const u = uf[c]; if (u) { const up = u > 0 ? c : c + 1; out[up] += Math.abs(u) * Math.min(Math.max(0, hl[up]), HC) * dy * h } }
        if (j < j1) { const u = vf[c]; if (u) { const up = u > 0 ? c : c + nx; out[up] += Math.abs(u) * Math.min(Math.max(0, hl[up]), HC) * wx[i] * h } } }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i, V = Math.max(0, hl[c]) * wx[i] * dy; eo[c] = out[c] > V ? V / out[c] : 1 }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * nx + i;
        if (i < i1) { const u = uf[c]; if (u) { const c2 = c + 1; { const up = u > 0 ? c : c2, dn = u > 0 ? c2 : c;
          const vol = Math.min(Math.max(0, VL[up]), Math.abs(u) * Math.min(Math.max(0, hl[up]), HC) * dy * h * eo[up]); if (vol > 1e-15) {
          const fq = Math.min(1, vol / VL[up]), dE = EL[up] * fq, qh = GH[up] * fq, qn = GN[up] * fq; GH[up] -= qh; GN[up] -= qn; GH[dn] += qh; GN[dn] += qn; EL[up] -= dE; VL[up] -= vol; EL[dn] += dE; VL[dn] += vol; tch[up] = 1; tch[dn] = 1; if (z0[up] > lv[dn]) lv[dn] = z0[up];
          const Au = wx[up % nx] * dy, Ad = wx[dn % nx] * dy;
          eta[up] -= vol / Au; hl[up] -= vol / Au; eta[dn] += vol / Ad; hl[dn] += vol / Ad } } } }
        if (j < j1) { const u = vf[c]; if (u) { const c2 = c + nx; { const up = u > 0 ? c : c2, dn = u > 0 ? c2 : c;
          const vol = Math.min(Math.max(0, VL[up]), Math.abs(u) * Math.min(Math.max(0, hl[up]), HC) * wx[i] * h * eo[up]); if (vol > 1e-15) {
          const fq = Math.min(1, vol / VL[up]), dE = EL[up] * fq, qh = GH[up] * fq, qn = GN[up] * fq; GH[up] -= qh; GN[up] -= qn; GH[dn] += qh; GN[dn] += qn; EL[up] -= dE; VL[up] -= vol; EL[dn] += dE; VL[dn] += vol; tch[up] = 1; tch[dn] = 1; if (z0[up] > lv[dn]) lv[dn] = z0[up];
          const Au = wx[up % nx] * dy, Ad = wx[dn % nx] * dy;
          eta[up] -= vol / Au; hl[up] -= vol / Au; eta[dn] += vol / Ad; hl[dn] += vol / Ad } } } } }
    }
    S.flowSteps = n; S.flowBox = (i1 - i0 + 1) * (j1 - j0 + 1);
    // move the metal: each column that took part gives up the liquid it started the frame with and takes back the liquid it ends with, heat
    // and all (each reservoir's heat moved with its volume at every sub-step), so volume and heat are both exact
    let moved = 0;
    for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const c = jj * nx + ii; if (!tch[c]) continue;
      aH[c] = GH[c]; aN[c] = GN[c]; if (VL[c] <= 1e-12) { S.gas.lostH += aH[c]; S.gas.lostN += aN[c]; aH[c] = 0; aN[c] = 0 }
      if (V0[c] > 0) takeTop(c, V0[c]); if (VL[c] > 1e-12) putTop(c, VL[c], EL[c], lv[c]); else if (VL[c] < -1e-9) S.lostV = (S.lostV || 0) - VL[c]; moved += Math.abs(VL[c] - V0[c]) }
    // a fully liquid column thinner than HRUP can't hold: surface tension pulls it back to its neighbours and it opens (the keyhole; a hole).
    // Its metal and heat go to the wet neighbours by their depth. An empty column keeps its level as the rim the liquid must rise over to bridge it.
    for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const c = jj * nx + ii, th = zt[c] - zb[c]; if (!tch[c] || th <= 1e-9 || th >= HRUP) continue;
      if (T[c * nz] < Tmid) continue; let ws = 0; const nb = [c - 1, c + 1, c - nx, c + nx];
      for (const k of nb) { const t2 = zt[k] - zb[k]; if (t2 > HRUP && T[k * nz + nz - 1] >= Tmid) ws += t2 }
      if (!ws) continue; const V = th * wx[ii] * dy, E = takeTop(c, V), gh = aH[c], gn = aN[c]; aH[c] = 0; aN[c] = 0; S.ruptures = (S.ruptures || 0) + 1;
      for (const k of nb) { const t2 = zt[k] - zb[k]; if (t2 > HRUP && T[k * nz + nz - 1] >= Tmid) { putTop(k, V * t2 / ws, E * t2 / ws); aH[k] += gh * t2 / ws; aN[k] += gn * t2 / ws } } }
    // M5's keyhole, round 3 (o.sheet, above): a column liquid to its bottom (a sheet with a free underside) beside the open gap, thinner than
    // the gap's width there, can't hold its edge: it pulls back to its wet neighbours and the opening grows (the keyhole). Checked over the
    // whole box, not only the columns the flow touched, so an opening walks back until the sheet is thick enough. Where both lands' bottom
    // corners at the gap are still solid, the sheet's underside is pinned to those sharp edges (Gibbs: a contact line holds at an edge over a
    // range of angles) and it stays: only where a land has melted through at the gap (or opened) can the sheet pull back.
    const edgeSolid = (j, side) => { const g = S.gapAt(S.yOfRow(j)) / 2; let k = -1;
      if (side < 0) { for (let i = nx - 1; i >= 0; i--) if (xc[i] <= -g) { k = i; break } } else { for (let i = 0; i < nx; i++) if (xc[i] >= g) { k = i; break } }
      if (k < 0) return false; const c = j * nx + k; return zt[c] - zb[c] > 1e-9 && T[c * nz] < Tmid };
    if (SHon || JT) for (let jj = j0; jj <= j1; jj++) { if (edgeSolid(jj, -1) && edgeSolid(jj, 1)) continue; for (let ii = i0; ii <= i1; ii++) { const c = jj * nx + ii, th = zt[c] - zb[c]; if (th <= 1e-9 || T[c * nz] < Tmid) continue;
      let w = Infinity, kw = -1; for (const k of [c - 1, c + 1, c - nx, c + nx]) if (zt[k] - zb[k] <= 1e-9) { const j = (k / nx) | 0; let l = k % nx, r = l, wr = 0;
        while (l - 1 >= 0 && zt[j * nx + l - 1] - zb[j * nx + l - 1] <= 1e-9) l--; while (r + 1 < nx && zt[j * nx + r + 1] - zb[j * nx + r + 1] <= 1e-9) r++; for (let q = l; q <= r; q++) wr += wx[q]; if (wr < w) { w = wr; kw = k } }
      if (!(SHon && th < SHK * w) && !(JT && kw >= 0 && !jetHold(c, kw, w))) continue; let ws = 0; const nb = [c - 1, c + 1, c - nx, c + nx];
      for (const k of nb) { const t2 = zt[k] - zb[k]; if (t2 > (o.sheetTo === 'thick' ? th : HRUP) && T[k * nz + nz - 1] >= Tmid) ws += t2 }
      if (!ws) continue; const V = th * wx[ii] * dy, E = takeTop(c, V), gh = aH[c], gn = aN[c]; aH[c] = 0; aN[c] = 0; S.sheetOpen = (S.sheetOpen || 0) + 1;
      for (const k of nb) { const t2 = zt[k] - zb[k]; if (t2 > (o.sheetTo === 'thick' ? th : HRUP) && T[k * nz + nz - 1] >= Tmid) { putTop(k, V * t2 / ws, E * t2 / ws); aH[k] += gh * t2 / ws; aN[k] += gn * t2 / ws } } } }
    // a column with only a trace of metal left (under HMIN, 5 um) gives it to its thickest neighbour: it's empty
    for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const c = jj * nx + ii, th = zt[c] - zb[c]; if (th <= 1e-12 || th >= HMIN) continue;
      let kb = -1, tb = 0; for (const k of [c - 1, c + 1, c - nx, c + nx]) { const t2 = zt[k] - zb[k]; if (t2 > tb) { tb = t2; kb = k } }
      if (kb < 0) continue; const V = th * wx[ii] * dy, E = takeTop(c, V); putTop(kb, V, E); aH[kb] += aH[c]; aN[kb] += aN[c]; aH[c] = 0; aN[c] = 0 }
    for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const c = jj * nx + ii; lv[c] = -1e9; if (zt[c] - zb[c] <= 1e-12) { S.gas.lostH += aH[c] + sHa[c]; S.gas.lostN += aN[c] + sNa[c]; S.slagAcc.through += sl[c] + sb[c]; for (const a of GASA) a[c] = 0; zb[c] = 0; zt[c] = 0; for (let k = 0; k < nz; k++) { e[c * nz + k] = e0; T[c * nz + k] = o.T0; Tmax[c * nz + k] = o.T0 } } }
    S.flowV += moved;
  };
  // ---- step 4: the underside (the root's inside) ------------------------------------------------------------------------------------------
  // Where a column's bottom is liquid (metal in the open gap, or the land melted through), its underside is a free surface held only by surface
  // tension across the opening. Along each row, a run of liquid-bottomed columns is one opening of half-width a; the liquid above it presses down
  // with its weight through the wall (S.g's part along -z; overhead it pulls the other way) and the arc's push. Surface tension holds that with an
  // arc of radius R = gamma / P (a cylinder across the run): the underside hangs to that arc (the inside bead), or overhead rises into it (suck-back).
  // When R < a the opening can't hold what's on it: liquid drips through (S.drips: icicles inside) and a run that keeps dripping empties (a hole).
  // The columns slide to their place (both faces move together): a stated model of a flow that takes a few ms, much less than a frame.
  S.drips = []; S.dripV = 0;
  S.underside = dt => {
    const gn = -S.g[2] * GMM, A = S.arcP;
    const pa = (x, y) => { if (!A) return 0; const r2 = (x - A.x) * (x - A.x) + (y - A.y) * (y - A.y); return A.F / (2 * Math.PI * A.s * A.s) * Math.exp(-r2 / (2 * A.s * A.s)) };
    for (let j = 1; j < ny - 1; j++) {
      let i = 0;
      while (i < nx) {
        // the opening: a run of columns whose bottom has melted (the frozen edges of a narrowing pool still bound it)
        const op = c => zt[c] - zb[c] > HMIN && Tmax[c * nz] >= Tmid, c0 = j * nx + i; if (!op(c0)) { i++; continue }
        let i2 = i; while (i2 + 1 < nx && op(j * nx + i2 + 1)) i2++;
        let liq = false; for (let k = i; k <= i2; k++) if (T[(j * nx + k) * nz] >= Tmid) { liq = true; break } if (!liq) { i = i2 + 1; continue }
        const xl = xc[i] - wx[i] / 2, xr = xc[i2] + wx[i2] / 2, a = (xr - xl) / 2, xm = (xl + xr) / 2; let P = 0, Vr = 0, ww = 0;
        for (let k = i; k <= i2; k++) { const c = j * nx + k, th = zt[c] - zb[c]; P += (RHOL * gn * th + pa(xc[k], S.yOfRow(j)) + RIM[c]) * wx[k]; ww += wx[k]; Vr += th * wx[k] * dy }
        P /= ww;                                                         // kg/(mm s^2): 1 = 1000 Pa
        const R = Math.abs(P) > 1e-12 ? (o.gamB || GAM) / Math.abs(P) : 1e9;
        if (R <= a * 1.0001) {                                           // can't be held: a drip falls through from the middle
          const kc = j * nx + Math.round((i + i2) / 2), thc = zt[kc] - zb[kc], Vd = Math.min(thc * wx[kc % nx] * dy * .5, Math.max(.2, 2 * Math.PI * a * (o.gamB || GAM) / (RHOL * Math.max(1, Math.abs(gn))) * dt));
          if (Vd > 1e-6 && P > 0) { { const Lq = liqDepth(kc) * wx[kc % nx] * dy, fq = Lq > 1e-12 ? Math.min(1, Vd / Lq) : 0, qh = aH[kc] * fq, qn = aN[kc] * fq; aH[kc] -= qh; aN[kc] -= qn; S.gas.dripH += qh; S.gas.dripN += qn }
            const E = takeTop(kc, Vd); S.drips.push({ x: xc[kc % nx], y: S.yOfRow(j), z: zb[kc], v: Vd, e: E / (rho * Vd), t: S.time }); S.dripV += Vd; S.dripE = (S.dripE || 0) + E }
        }
        for (let k = i; k <= i2; k++) { const c = j * nx + k; if (T[c * nz] < Tmid) continue; const xx = xc[k] - xm, sg = R > a ? Math.sqrt(Math.max(0, R * R - xx * xx)) - Math.sqrt(R * R - a * a) : a;
          const target = P >= 0 ? -sg : sg, d = (target - zb[c]) * Math.min(1, dt * 60 * .5); zb[c] += d; zt[c] += d }
        i = i2 + 1;
      }
    }
  };
  // the fusion record: the lowest each column's steel has melted to (from the top down, where it crosses the solidus)
  S.meltFront = () => {
    for (let c = 0; c < NC; c++) { const th = zt[c] - zb[c]; if (th <= 1e-6) continue; const b = c * nz; if (T[b + nz - 1] < mat.M.Ts) continue; const dz = th / nz; let zm = zb[c];
      for (let k = nz - 1; k > 0; k--) if (T[b + k - 1] < mat.M.Ts) { const f = (T[b + k] - mat.M.Ts) / Math.max(1e-9, T[b + k] - T[b + k - 1]); zm = zb[c] + (k + .5) * dz - f * dz; break }
      if (zm < mlow[c]) mlow[c] = zm }
  };
  // ---- step 5: gas. Melting and freezing are booked against Lg (the liquid the gas belongs to): before the liquid flows (the arc's heat and
  // the drops since the last frame) and after conduction. That catches it whichever step did it: the arc, conduction, or hot liquid running
  // onto frozen metal and melting some of it.
  // cap: the most nitrogen the freezing metal holds (delta iron at the bubble pressure); lim: the liquid's level at that
  const Tl = mat.M.Tl, cap = GAS.ksN * KN(Tl) * Math.sqrt(GAS.pNuc), lim = cap / GAS.ksN;
  const gasPhase = () => {
    // stir: the arc has stirred the pool within the last GAS.tStir (its flow dies down in about that once the arc goes out; a short's few ms don't stop it)
    if (S.arcP) S.stirT = S.time; const stir = S.stirT !== undefined && S.time - S.stirT < GAS.tStir;
    for (let c = 0; c < NC; c++) {
      const Ar = wx[c % nx] * dy, L1 = liqDepth(c) * Ar, L0 = Lg[c], dW = L0 - L1; Lpre[c] = L1; Lg[c] = L1;
      if (L0 <= 1e-12 && L1 <= 1e-12) { if (aN[c] > 0 || aH[c] > 0) { sHa[c] += aH[c]; sNa[c] += aN[c]; aH[c] = 0; aN[c] = 0 } continue }   // gas left with no liquid: into the metal
      if (dW < -1e-12) {        // melted: the weld metal that melted (it lies on top) gives its gas back
        if (pG[c] > 0 && zt[c] - L1 / Ar <= pZ[c]) { aN[c] += pG[c]; S.gas.poreN -= pG[c]; pG[c] = 0; pS[c] = 0 }
        if (sV[c] > 1e-12) { const f = Math.min(1, -dW / sV[c]); aH[c] += sHa[c] * f; aN[c] += sNa[c] * f; sHa[c] -= sHa[c] * f; sNa[c] -= sNa[c] * f; sV[c] -= sV[c] * f } }
      else if (dW > 1e-12) {    // froze
        // Hydrogen is trapped as it freezes (it diffuses out later). Nitrogen: while the arc stirs the pool, its solute layer at the front is
        // far thinner than the freezing outruns (v delta / D about 12: Burton, Prim and Slichter), so the metal freezes at the pool's own level
        // (k_eff about 1) while the liquid right at the front sits at that level over ksN. Past the bubble limit there (the solid's cap) the
        // rest comes out as bubbles at the front; most are swept up and out through the top, and the front catches GAS.trap of them.
        // With the arc off a while (no stirring) the liquid left freezes as Scheil has it (each bit takes ksN of the liquid it froze from)
        // and the last of it, richest, goes into the liquid still beside it: the crater.
        const Vf = dW, last = L1 <= 1e-12, kH = last ? aH[c] : Vf * aH[c] / L0 * GAS.ksH; aH[c] -= kH; sHa[c] += kH;
        let take, left, ex = 0;
        if (stir) { const cL = aN[c] / L0; take = Math.min(cL, cap) * Vf; ex = Math.max(0, cL - cap) * Vf; left = last ? 0 : aN[c] - cL * Vf }
        else { left = last ? 0 : aN[c] * Math.pow(L1 / L0, GAS.ksN); take = aN[c] - left;
          if (take > cap * Vf) { if (last) rej[c] = take - cap * Vf; else ex = take - cap * Vf; take = cap * Vf }
          if (!last && left > lim * L1) { ex += left - lim * L1; left = lim * L1 } }
        sNa[c] += take; aN[c] = left; sV[c] += Vf;
        if (ex > 0) { const tr = ex * GAS.trap; S.gas.outN += ex - tr; pV[c] += tr; S.gas.poreN += tr; if (last) S.gas.lastN += ex; else S.gas.frontN += ex; pVs[c] |= last ? 2 : 1 }
        if (last && pV[c] > 0) { if (!poreAdd(c, pV[c], pVs[c], false)) { sNa[c] += pV[c]; S.gas.poreN -= pV[c] } pV[c] = 0; pVs[c] = 0 } } } };
  // the rest of a frame's gas, on the liquid as it is now (Lpre, from the last gasPhase)
  function gasRest(dt) {
    const A0 = S.arcP, sh = S.shield;
    for (let c = 0; c < NC; c++) { const L1 = Lpre[c]; if (L1 <= 1e-12) continue;
      // the liquid takes up the arc's gas under it, and gives its hydrogen back to the air elsewhere
      const Tt = T[c * nz + nz - 1]; let w = 0;
      if (A0) { const ddx = xc[c % nx] - A0.x, ddy = S.yOfRow((c / nx) | 0) - A0.y; w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * A0.s * A0.s)) }
      if (w > 1e-4 && sh) { const r = 1 - Math.exp(-GAS.kA * w * dt), dH = (GAS.fH * KH(Tt) * Math.sqrt(sh.pH) - aH[c] / L1) * r * L1, dN = (GAS.fN * KN(Tt) * Math.sqrt(sh.pN) - aN[c] / L1) * r * L1;
        aH[c] += dH; aN[c] += dN; S.gas.inH += dH; S.gas.inN += dN }
      // away from a freezing front a bubble needs more pressure to start (GAS.pBulk); past it the pool boils the gas off through its top
      { const cb = KN(Tt) * Math.sqrt(GAS.pBulk) * L1; if (aN[c] > cb) { S.gas.outN += aN[c] - cb; S.gas.boilN += aN[c] - cb; aN[c] = cb } }
      const rH = (1 - Math.exp(-GAS.kS * (1 - w) * dt)) * aH[c]; aH[c] -= rH; S.gas.outH += rH
    }
    // the pool is stirred hard by its own surface-tension flow (0.1 to 0.5 m/s turns a 5 mm pool over in tens of ms), so its gas evens out
    // through it at GAS.km (stated); the total is unchanged
    let tl = 0, th = 0, tn = 0, rs = 0; for (let c = 0; c < NC; c++) { rs += rej[c]; if (Lpre[c] > 1e-12) { tl += Lpre[c]; th += aH[c]; tn += aN[c] } }
    // what the last of the columns pushed out goes into the pool; with no pool left (the crater at the end) it comes out as bubbles there
    if (rs > 0) { if (tl > 0) { for (let c = 0; c < NC; c++) if (Lpre[c] > 1e-12) aN[c] += rs * Lpre[c] / tl; tn += rs }
      else for (let c = 0; c < NC; c++) if (rej[c] > 0) { const tr = rej[c] * GAS.trap; S.gas.outN += rej[c] - tr; S.gas.poreN += tr; poreAdd(c, tr, 4, true) }
      rej.fill(0) }
    if (tl > 0) { const f = 1 - Math.exp(-GAS.km * dt), ch = th / tl, cn = tn / tl;
      for (let c = 0; c < NC; c++) if (Lpre[c] > 1e-12) { aH[c] += (ch * Lpre[c] - aH[c]) * f; aN[c] += (cn * Lpre[c] - aN[c]) * f } }
  }
  // gas (ppm mm3) for a pore as column c freezes. A growing bubble draws its gas from about GAS.rP round it, so the gas joins the nearest pore
  // already that close; failing that it starts one in this column, if there's the gas for a bubble the size the pressure was set by (0.05 mm:
  // with less it stays in the metal, supersaturated, and this returns false) or force (the crater's last liquid)
  const poreR = Math.ceil(GAS.rP / dx);
  function poreAdd(c, gas, src, force) {
    const i = c % nx, j = (c / nx) | 0; let best = -1, bd = GAS.rP * GAS.rP + 1e-9;
    for (let jj = Math.max(0, j - poreR); jj <= Math.min(ny - 1, j + poreR); jj++) for (let ii = Math.max(0, i - poreR); ii <= Math.min(nx - 1, i + poreR); ii++) {
      const k = jj * nx + ii; if (!(pG[k] > 0)) continue; const d2 = (xc[ii] - xc[i]) ** 2 + ((jj - j) * dy) ** 2; if (d2 <= bd) { bd = d2; best = k } }
    if (best >= 0) { pG[best] += gas; pS[best] |= src; return true }
    const Vp = gas * 1e-6 * rho / .028 * 8.314 * mat.M.Tl / (GAS.pNuc * 101325) * 1e9; if (!force && Math.cbrt(6 * Vp / Math.PI) < .05) return false;
    pZ[c] = zb[c] + (zt[c] - zb[c]) * .5; pT[c] = S.time; pG[c] = gas; pS[c] = src; return true }
  // a column's pore as a record: place and size (its nitrogen as gas at the melt and the bubble pressure)
  function poreOf(c) { const mol = pG[c] * 1e-6 * rho / .028, Vp = mol * 8.314 * mat.M.Tl / (GAS.pNuc * 101325) * 1e9;
    return { x: xc[c % nx], y: S.yOfRow((c / nx) | 0), z: pZ[c], d: Math.cbrt(6 * Vp / Math.PI), n: pG[c], src: pS[c], t: pT[c] } }
  // every pore so far: those gone out of the window, and those in it now
  S.poreList = () => { const l = S.pores.slice(); for (let c = 0; c < NC; c++) if (pG[c] > 0) l.push(poreOf(c)); return l };
  // where all the gas is (ppm mm3): what came in against what's in the liquid, the weld metal, pores, drips, out of the window, lost
  S.gasBalance = () => { let lH = 0, lN = 0, wH = 0, wN = 0, pN = 0; for (let c = 0; c < NC; c++) { lH += aH[c]; lN += aN[c]; wH += sHa[c]; wN += sNa[c]; pN += pV[c] }
    const g = S.gas; return { H: [g.inH, lH + wH + g.outH + g.dripH + g.lostH + g.leftH], N: [g.inN, lN + wN + g.poreN + g.outN + g.dripN + g.lostN + g.leftN], pending: pN } };
  S.step = (dt, arc) => {
    if (arc) { S.follow(arc.y); S.heat(arc, dt) }
    gasPhase();
    if (!S.o.noFlow) { S.flow(dt); if (S.o.joint !== 'plate') S.underside(dt) }
    S.slagStep(dt);
    // the arc's place along the joint, when it passed each row (for the shrinkage record), and the gap ahead as the weld behind shrinks
    if (S.arcP) { const k1 = Math.round(S.arcP.y / dy); if (S.yStart == null) S.yStart = S.arcP.y; const k0 = S.ya == null ? k1 : Math.round(S.ya / dy);
      for (let k = Math.min(k0, k1); k <= k1; k++) if (!S.arcT.has(k)) S.arcT.set(k, S.time); S.ya = Math.max(S.ya == null ? -1e9 : S.ya, S.arcP.y) }
    S.reshapeAhead();
    S.evaporate(dt);
    S.conduct(dt);
    S.meltFront();
    gasPhase(); gasRest(dt);
    S.partStep(dt);
    for (let id = 0; id < N; id++) if (T[id] > Tmax[id]) Tmax[id] = T[id];
    S.oxidise(dt);
    S.time += dt;
  };
  // M8: the heat tint. Each surface's oxide film grows while it's solid and hot (OX): the top under no slag, the underside open to the air
  S.oxidise = dt => { const Ts = mat.M.Ts, kp = T => T > 500 ? OX.A * Math.exp(-OX.QR / T) : 0;
    for (let c = 0; c < NC; c++) { const th = zt[c] - zb[c]; if (th <= 1e-6) continue; const b = c * nz, Tb = T[b], Tt = T[b + nz - 1];
      if (Tt >= Ts) oxT[c] = 0; else oxT[c] += kp(Tt) * dt * Math.exp(-(sl[c] / (wx[c % nx] * dy)) / OX.hSl);
      if (Tb >= Ts) oxB[c] = 0; else oxB[c] += kp(Tb) * dt * OX.air } };
  // the temperature at a point of the window (x across, yp pipe position, layer k, top by default), bilinear across columns
  S.Tat = (x, yp, k) => {
    k = k == null ? nz - 1 : k; const yl = (yp - S.Y0) / dy - .5, j = Math.max(0, Math.min(ny - 2, Math.floor(yl))), fy = Math.max(0, Math.min(1, yl - j));
    let i = 0; while (i < nx - 2 && xc[i + 1] < x) i++; const fx = Math.max(0, Math.min(1, (x - xc[i]) / (xc[i + 1] - xc[i])));
    const g = (jj, ii) => T[(jj * nx + ii) * nz + k];
    return (g(j, i) * (1 - fx) + g(j, i + 1) * fx) * (1 - fy) + (g(j + 1, i) * (1 - fx) + g(j + 1, i + 1) * fx) * fy;
  };
  return S;
}

// ---- step 2: the rod and the arc ---------------------------------------------------------------------------------------------------------
// A stick rod in a holder (the player's hand). It melts at its tip from the arc's heat (I times Ve, the share of the arc that goes into the tip,
// fitted so the burn-off matches the makers' deposition figures) into a droplet, and heats along its whole length from its own current (I squared R,
// with steel's resistance rising as it heats), so a rod burns faster as it's used up, as Pistorius and Liu measured. The arc runs from the tip to the
// nearest metal round the rod's axis; its volts follow its length (V = Vc + Ea L, fitted to the working volts), the machine holds the current
// (constant current, with dig as the volts drop and a droop near open-circuit volts), and it goes out when pulled too long. Droplets go over by
// bridging (a short circuit: the crackle), by the coating's gas bursting them (explosive transfer, cellulosic rods), or by falling when big enough
// (force balance: surface tension against gravity, the arc's pinch and the gas jet). Jam the tip in and hold it there and it sticks.
// Numbers and sources: research/weld_physics.md. Stated models (not from a source) are marked "stated".
// (Ve, the tip's heating per amp, fitted to ESAB's burn-off for each size: the 5/32's to its 4.0 mm figures at 140 and 170 A, M4 of Shad's twin)
const RODS = {
  '6010-1/8':  { name: 'E6010 1/8 in', d: 3.2, D: 4.5, len: 355, grip: 25, coatG: .0115, Ve: 5.3, Vc: 19, Ea: 3.5, ocv: 70, gas: .30, slag: .45, burst: 160, cup: 1.2, h2: .4, fume: .0256, na: .03 },
  '6010-5/32': { name: 'E6010 5/32 in', d: 4.0, D: 5.6, len: 350, grip: 25, coatG: .0172, Ve: 6.1, Vc: 19, Ea: 3.2, ocv: 70, gas: .30, slag: .45, burst: 120, cup: 1.4, h2: .4, fume: .0256, na: .03 },
  '7018-1/8':  { name: 'E7018 1/8 in', d: 3.2, D: 5.3, len: 355, grip: 25, coatG: .0230, Ve: 6.3, Vc: 22, Ea: 2.6, ocv: 70, gas: .06, slag: .65, burst: 8, cup: .8, h2: .02, fume: .0184, na: .005 },
};
// low-carbon steel's electrical resistivity against temperature (ohm m): standard tables
const RES = { T: [300, 500, 700, 900, 1000, 1100, 1200, 1500], r: [1.6e-7, 3.0e-7, 4.9e-7, 7.3e-7, 8.6e-7, 1.0e-6, 1.1e-6, 1.2e-6] };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// S: the heat window. type: a RODS key or spec. machine: {amps, dig (0..1), ocv?}. o: {seed, dropT (K, droplets' temperature, stated 2500), eta}
function rod(S, type, machine, o) {
  const R = Object.assign({}, typeof type === 'string' ? RODS[type] : type), mat = S.mat, rho = mat.M.rho, M = Object.assign({ amps: 90, dig: .3 }, machine);
  // o.spread: spread landed metal this wide (mm) instead of where it lands, for checks that run before the liquid flows (step 3)
  o = Object.assign({ seed: 1, dropT: 2500, eta: .8, gamma: 1.5, rc: .004, tStick: .25, sub: 5e-4, burstRand: 0 }, o || {});
  const rnd = rng(o.seed), re = R.d / 2, A = Math.PI * re * re, eDrop = mat.eOf(o.dropT), ocv = M.ocv || R.ocv, knee = .52 * ocv;
  // the coating's gas comes in surges (stated, M6 of Shad's twin): a cellulosic coating doesn't burn evenly (moisture and cellulose in pockets, the
  // cup breaking off in bits), so the bursts' rate rides on a slow random factor (log-normal, correlation time surgeT, spread surge times the
  // rod's gas over a 6010's), fitted to how a real close-heard 8 inch root's crackle clumps: pops in 100 to 200 ms counts vary 1.5 to 2.7 times
  // as much as even ones would (research/sound_ear.md). Its own random stream, so nothing else's draws move.
  const srnd = rng((o.seed | 0) + 7919), sSd = (o.surge == null ? .5 : o.surge) * (R.gas || 0) / .3, sT = o.surgeT || .08; let sLg = 0;
  const sGauss = () => Math.sqrt(-2 * Math.log(srnd() + 1e-12)) * Math.cos(2 * Math.PI * srnd());
  const st = {
    spec: R, machine: M, L: R.len - R.grip, Trod: 293, state: 'out', V: 0, I: 0, La: 0, root: null, tip: null, dropV: 0, drop: 0,
    shorts: 0, bursts: 0, falls: 0, melted: 0, deposited: 0, spatM: 0, gasM: 0, slagM: 0, coatM: 0, spat: [], arcE: 0, arcOn: 0, t: 0, stickT: 0, Ish: 0, bridge: 0,
  };
  const Mc = () => st.L * A * rho, Mcoat = () => Math.max(0, st.L - 0) * R.coatG * 1e-3;  // kg of core and coating left beyond the holder
  // the arc's root: the nearest metal round the axis (rings at 0, 15, 35 and 55 degrees), the hottest spots a little favoured. Returns [s, x, y, z, cos]
  const rays = [[0, 0]]; for (const a of [15, 35, 55]) for (let k = 0; k < 8; k++) rays.push([a * Math.PI / 180, k * Math.PI / 4]);
  // o.rootJump (M5's keyhole, OFF unless set, e.g. 0.3): the arc's root picked at random among the spots within that fraction of the best
  // cost each sub-step (a DCEP 6010's cathode spot is mobile), so over a symmetric open gap both lands heat, not always the same one
  const cand = [];
  function findRoot(p, d, maxL) {
    // two directions square to d, for the rings
    const u = Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0]; let a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const la = Math.hypot(...a); a = a.map(v => v / la); const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
    let best = null, bc = Infinity;
    for (const [th, ph] of rays) { const s1 = Math.sin(th), c1 = Math.cos(th), r = [0, 1, 2].map(i => d[i] * c1 + (a[i] * Math.cos(ph) + b[i] * Math.sin(ph)) * s1);
      const s = S.ray(p, r, maxL); if (s < 0) continue; const x = p[0] + r[0] * s, y = p[1] + r[1] * s, z = p[2] + r[2] * s;
      const cost = s * (1 + 1.5 * (1 - c1)) * (S.liquidAt(x, y) ? .9 : 1); if (cost < bc) { bc = cost; best = [s, x, y, z, c1] } if (o.rootJump) cand.push([cost, s, x, y, z, c1]) }
    if (o.rootJump && best) { const near = cand.filter(q => q[0] <= bc * (1 + o.rootJump)); const q = near[Math.floor(rnd() * near.length)]; cand.length = 0; return q.slice(1) }
    cand.length = 0; return best;
  }
  // arc blow (step 8 job 3, M1's leftover; OFF unless o.blow is set). A magnetic field across the arc pushes on its current: I La (j x B)
  // newtons sideways, j along the rod (DCEP: the current runs down the rod into the work). Against it stands the column's own stiffness, the
  // axial momentum it carries: its plasma jet, Maecker's kM mu0 I^2 / 4 pi (kM = 1/2 + ln of the constriction from the rod's tip to the arc's
  // foot; stated 1.5, about 2.7 times), plus the coating's gas jet and the drops, as in the arc's push on the pool (S.arcP.F). So the column
  // tilts by tan th = I La |j x B| / F, and its foot is found by the usual nearest-metal rule round the bent axis: La tan th off the rod's
  // line, the arc a little longer. Fields, all stated inputs:
  //   o.blow.Br [across, along] gauss: the pipe's residual magnetism in the root gap. Specs cap it at 15 to 25 G (DNV-OS-F101: 20 average,
  //   25 any one reading); a district-heating study saw the arc unsettle at about 20 G and deflect at about 40 (Energiforsk 2023:982, DN150);
  //   TWI: arc blow may be met over about 50 G. A field across the gap (along the pipe) blows the arc along the joint; one along the joint
  //   blows it across, into a bevel.
  //   o.blow.clamp {side: +1 or -1}: the ground clamp on the pipe across the joint that way. The work current runs along that pipe to the
  //   clamp as a tube, whose field at the joint's rim is about mu0 I / (4 pi R) round the pipe (R its radius, o.blow.R, an 8 inch pipe's by
  //   default), pushing the arc away from the clamp: on pipe about a degree, as practice finds. A clamp within a pipe's radius of the
  //   joint (a plate's end, the classic case) isn't modelled.
  // st.blow: the last tilt {tan, deg, t (the tilt vector)}.
  const BL = o.blow ? Object.assign({ Br: [0, 0], clamp: null, R: 109.5, kM: 1.5 }, o.blow) : null; st.blow = null;
  function blowD(d) {
    if (!BL) return d;
    const I = st.I || M.amps, La = (st.La > .2 ? st.La : 3) * 1e-3, mdot = I * R.Ve / Math.max(1e5, eDrop - mat.eOf(st.Trod));
    const F = 1e-3 * (BL.kM * 1e-4 * I * I + R.coatG * 1e-3 * R.gas * (mdot / (A * rho)) * 3e4 + mdot * 1500);   // N
    const B = [BL.Br[0] * 1e-4, BL.Br[1] * 1e-4, 0];
    if (BL.clamp) B[1] -= (BL.clamp.side >= 0 ? 1 : -1) * 1e-7 * I / (BL.R * 1e-3);   // round the pipe at the arc: the push comes out away from the clamp
    const c = [d[1] * B[2] - d[2] * B[1], d[2] * B[0] - d[0] * B[2], d[0] * B[1] - d[1] * B[0]], k = I * La / F, t = c.map(v => v * k);
    const tn = Math.hypot(t[0], t[1], t[2]), dn = [d[0] + t[0], d[1] + t[1], d[2] + t[2]], m = Math.hypot(dn[0], dn[1], dn[2]);
    st.blow = { tan: tn, deg: Math.atan(tn) * 180 / Math.PI, t }; return dn.map(v => v / m);
  }
  // the foot carried by the bend: found on the rod's line by the usual rule (rt), then moved La tan th sideways (the tilt vector times the
  // column's length) and the metal found straight from the tip toward there, the arc's length the new distance. Not the nearest-metal search
  // round a tilted axis: that rule takes the shortest path and undid a strong blow (at 60 G the foot moved less than at 40)
  function blowRoot(tip, d, rt) {
    if (!BL || !rt) return rt; blowD(d); const t = st.blow.t, La = rt[0];
    const q = [rt[1] + t[0] * La - tip[0], rt[2] + t[1] * La - tip[1], rt[3] + t[2] * La - tip[2]], m = Math.hypot(q[0], q[1], q[2]); if (m < 1e-6) return rt;
    const r = q.map(v => v / m), s = S.ray(tip, r, 25); if (s < 0) return rt;
    return [s, tip[0] + r[0] * s, tip[1] + r[1] * s, tip[2] + r[2] * s, r[0] * d[0] + r[1] * d[1] + r[2] * d[2]];
  }
  const resist = () => lerpTab(RES.T, RES.r, st.Trod) * (st.L * 1e-3) / (A * 1e-6);
  const sparks = (m, at, d, n) => {           // spatter: m kg thrown as n particles (mean 0.3 mm, speeds 1.3/d m/s, S7)
    st.spatM += m; const room = (S.o.sparkMax || 400) - st.spat.length;
    for (let k = 0; k < Math.min(n, room); k++) { const dd = .08 + .44 * rnd() * rnd() * 2, sp = 1300 / dd * (.4 + .6 * rnd()), th = rnd() * Math.PI * 2, up = .3 + .7 * rnd();
      st.spat.push({ p: at.slice(), v: [Math.cos(th) * sp * (1 - up * .5) - d[0] * sp * up, -d[1] * sp * up + Math.sin(th) * sp * .5, -d[2] * sp * up + .3 * sp], r: dd / 2, T: o.dropT, t: 0 }) }
  };
  function land(V, at, r) {                    // a droplet of V mm3 goes into the joint at the arc's root
    if (V <= 0) return; S.deposit(at[0], at[1], V, eDrop, o.spread || Math.max(r, .6), at[2]); st.deposited += V * rho;   // at: [x, yp, z]
  }
  // one frame. pose: {h: [x, yp, z] the holder's jaws, d: unit vector along the rod toward its tip, g: unit gravity (window frame), strike: true while scratching}
  st.step = (dt, pose) => {
    const d = pose.d, g = pose.g || [0, 0, -1]; let Eh = 0, hx = 0, hy = 0, hr = 0; st.spat.length = 0; st.pw = []; st.pd = []; st.pa = []; st.pg = []; st.pf = []; st.subH = 0;
    const tip0 = [pose.h[0] + d[0] * st.L, pose.h[1] + d[1] * st.L, pose.h[2] + d[2] * st.L]; S.follow(tip0[1]);
    const n = Math.max(1, Math.ceil(dt / o.sub)), h = dt / n;
    // a hand moves smoothly: the holder goes from last frame's pose to this one across the sub-steps (9e, 20 Dec: held still for the frame,
    // the tip jumped once a frame, so the arc's length and power stepped 60 times a second, a tick heard in the sound). Not across a jump of
    // over 5 mm (a strike, a new rod, a test moving the rod).
    const hp = st.pPrev, tp = hp && [hp.h[0] + hp.d[0] * st.L, hp.h[1] + hp.d[1] * st.L, hp.h[2] + hp.d[2] * st.L],
      lerp = o.handLerp !== false && hp && Math.hypot(tip0[0] - tp[0], tip0[1] - tp[1], tip0[2] - tp[2]) < 5;
    st.pPrev = { h: pose.h.slice(), d: pose.d.slice() };
    for (let q = 0; q < n; q++) {
      st.t += h; const f = (q + 1) / n, ph = lerp ? [0, 1, 2].map(i => hp.h[i] + (pose.h[i] - hp.h[i]) * f) : pose.h;
      let pd = d; if (lerp) { pd = [0, 1, 2].map(i => hp.d[i] + (d[i] - hp.d[i]) * f); const m = Math.hypot(pd[0], pd[1], pd[2]) || 1; pd = pd.map(v => v / m) }
      const tip = [ph[0] + pd[0] * st.L, ph[1] + pd[1] * st.L, ph[2] + pd[2] * st.L]; st.tip = tip;
      const sa = S.ray(tip, d, 25), touch = sa >= 0 && sa < .05, rt = BL ? blowRoot(tip, d, findRoot(tip, d, 20)) : findRoot(tip, d, 20), rd = Math.cbrt(st.dropV * 3 / (4 * Math.PI));
      st.drop = rd;
      // the machine: constant current, dig below 18 V, the droop above the knee; a short's current ramps with the dig (2 ms, the circuit's inductance; stated)
      const Iset = M.amps, Idig = Iset * (1 + M.dig), U2 = 20 + .04 * Iset, Ic = V => Iset * (1 - .0107 * (V - U2));
      if (st.state === 'stuck') {
        st.I = Idig; st.V = st.I * .02; st.La = 0;
        if (sa > 1.5 || sa < 0) { st.state = 'out'; st.stickT = 0 }          // pulled free (a twist and a yank)
      } else if (st.state === 'out') {
        st.I = 0; st.V = ocv; st.La = 0;
        if (touch) { st.state = 'short'; st.bridge = 0; st.Ish = Iset * .5 }    // scratched on: a short, then the arc as it lifts
      } else if (st.state === 'short') {
        st.Ish += (Idig - st.Ish) * Math.min(1, h / .002); st.I = st.Ish; st.V = st.I * .02;
        if (st.bridge > 0) {                                                     // a droplet bridging: it's drawn into the pool, then the bridge fuses
          st.bridge -= h; if (st.bridge <= 0) { const at = rt ? [rt[1], rt[2], rt[3]] : tip, f = .04 * Math.pow(st.I / Iset, 2) * (R.gas / .3 + .3);
            land(st.dropV * (1 - f), at, rd); sparks(st.dropV * f * rho, at, d, 4 + (10 * f) | 0);
            st.dropV = 0; st.state = 'arc'; st.shorts++ }
        } else if (touch) {                                                      // the tip itself in the metal: it melts back from the contact's heat, or sticks
          const Pc = st.I * st.I * o.rc, dm = Pc * h / Math.max(1e5, eDrop - mat.eOf(st.Trod)); st.L -= dm / (rho * A); st.dropV += dm / rho; st.melted += dm;
          st.stickT += h; if (st.stickT > o.tStick * (1 + 2 * M.dig)) { st.state = 'stuck'; st.stickT = 0 }
        } else if (rt && rt[0] < 4) { st.state = 'arc'; st.stickT = 0 }
        else { st.state = 'out'; st.stickT = 0 }
      }
      if (st.state === 'arc') {
        if (touch) { st.state = 'short'; st.bridge = 0; st.Ish = st.I || Iset }       // the tip pushed into the metal: a dead short
        else if (!rt) { st.state = 'out'; st.I = 0 } else {
          // the machine's curve (M1 of Shad's digital twin): constant current with a real stick machine's droop, about 8 A for 5 V at 150 A
          // (TWI, 1.07% a volt), so the dial's amps come at the conventional load volts (IEC 60974-1 for stick: 20 V + 0.04 V an amp) and a
          // longer arc gets a few amps less; the dig adds current as the volts fall under 20 V (Miller); past the knee it droops to open-circuit
          const La = rt[0], V = R.Vc + R.Ea * La; let I = Ic(V);
          if (V < 20) I = Math.max(I, Ic(20) + (Idig - Ic(20)) * Math.min(1, (20 - V) / 6));
          if (V > knee) I = Ic(knee) * Math.max(0, (ocv - V) / (ocv - knee));
          if (I < .7 * Ic(knee)) { st.state = 'out'; st.I = 0; st.V = ocv; st.La = La }      // pulled too long: it goes out (stated: 70% of the machine's amps at the knee)
          else {
            st.V = V; st.I = I; st.La = La; st.root = [rt[1], rt[2], rt[3]]; st.arcOn += h; st.stickT = 0;
            // the tip melts: I Ve into the core (less what the coating takes to burn, stated 1.5 MJ/kg), from the rod's own temperature up to the droplet's
            const Pt = I * R.Ve, coat = R.coatG * 1e-3, eNeed = eDrop - mat.eOf(st.Trod);
            const dL = Pt * h / (A * rho * eNeed + coat * 1.5e6); st.L -= dL; const dm = dL * A * rho; st.dropV += dm / rho; st.melted += dm;
            st.coatM += dL * coat; st.gasM += dL * coat * R.gas; st.slagM += dL * coat * R.slag; st.fumeM = (st.fumeM || 0) + (R.fume || .02) * (dm + dL * coat);
            // the work gets eta V I less what went into the tip (that heat arrives in the droplets); spread by the arc's heat-flux width (S12)
            const Pw = Math.max(0, o.eta * V * I - Pt) * (S.o.jet && S.o.jetLoss ? 1 - S.o.jetLoss * (st.pk0 || 0) : 1), sq = 1e3 * (.161 * Math.pow(La * 1e-3, .976) + 2.23e-4 * Math.pow(I, .395));
            // 9f (o.jet): the arc's heat lands round where the rod points (the axis met at the root's height), as its push does: the root
            // itself wanders over both lands on a real open root, where the nearest-metal rule pins it to one
            let ax = rt[1], ay = rt[2]; if (S.o.jet) { const pb = BL ? blowD(pd) : pd, tq = Math.max(0, (tip[2] - rt[3]) / Math.max(.2, -pb[2])); ax = tip[0] + pb[0] * tq; ay = tip[1] + pb[1] * tq }
            Eh += Pw * h; hx += Pw * h * ax; hy += Pw * h * ay; hr += Pw * h * sq; st.arcE += o.eta * V * I * h;
            // the droplet: bridging, bursting or falling
            const rd2 = Math.cbrt(st.dropV * 3 / (4 * Math.PI));
            if (sa >= 0 && sa < 1.8 * rd2 && rd2 > .25) { st.state = 'short'; st.Ish = I; st.bridge = .003 * Math.pow(rd2, 1.5) * (100 / I) }
            else {
              if (sSd > 0) sLg += -sLg * h / sT + sSd * Math.sqrt(2 * h / sT) * sGauss();
              // the coating's gas bursting the drop. A bubble nucleates at random as the gas is made, so a drop can burst at any size: the chance
              // a second doesn't grow with the drop (9e, 20 Dec: it did, R.burst times the drop's volume, so with the drop growing steadily the
              // bursts came nearly by the clock, their gaps spread 0.52 of their mean, and the sound's big pops ticked evenly where a real root's
              // come at random). Its rate is the mean the size-driven rule gives at this growth (g mm3/s): sqrt(2 k g / pi), k = R.burst hot I/100.
              // Both, in the share burstRand (a bigger drop holds more gas, and its bubbles nucleate at random): 0.7, the gaps spread 0.90 of their
              // mean (all at random, 1.12, some drops grew to short the tight root's arc, sharp relights a real close root doesn't show);
              // o.burstBySize: true the old rule.
              const hot = 1 + Math.max(0, st.Trod - 300) / 300, kb = R.burst * hot * (I / 100), sg = sSd > 0 ? Math.exp(sLg - sSd * sSd / 2) : 1,
                bm = o.burstBySize ? 0 : o.burstRand, lam = (bm * Math.sqrt(2 * kb * Math.max(0, dL * A / h) / Math.PI) + (1 - bm) * kb * st.dropV) * sg;
              if (rnd() < lam * h) { const f = .12 * (I / 100); land(st.dropV * (1 - f), st.root, rd2); sparks(st.dropV * f * rho, st.root, d, 3 + (20 * f) | 0); st.dropV = 0; st.bursts++ }
              else { const mD = st.dropV * rho, Fg = mD * 9.81 * Math.max(0, d[0] * g[0] + d[1] * g[1] + d[2] * g[2]), Fem = 1e-7 * I * I * Math.max(0, Math.log(Math.max(rd2, re) / re) + .5),
                  Fj = (R.coatG * 1e-3 * R.gas * dL / h) * 30, Fs = 2 * Math.PI * re * 1e-3 * o.gamma;
                if (Fg + Fem + Fj > Fs) { land(st.dropV, st.root, rd2); st.dropV = 0; st.falls++ } }
            }
          }
        }
      }
      // the rod heats from its current and cools to the air (radiation off the coating, stated emissivity 0.9, and air)
      if (st.I > 0) { const P = st.I * st.I * resist(), Ar = Math.PI * R.D * st.L * 1e-6, loss = Ar * (.9 * 5.67e-8 * (Math.pow(st.Trod, 4) - Math.pow(293, 4)) + 15 * (st.Trod - 293));
        const C = Mc() * mat.cOf(Math.min(st.Trod, 1700)) + Mcoat() * 1000; st.Trod += (P - loss) * h / Math.max(1e-4, C) }
      if (st.L < 5) { st.state = 'out'; st.I = 0 }
      // the arc's power each sub-step (M1, 2,000 times a second): the sound (M6) is its rate of change (Cayo and Alfaro: sound goes as d(V I)/dt)
      st.pw.push(st.state === 'arc' || st.state === 'short' || st.state === 'stuck' ? st.V * st.I : 0); st.pd.push(st.state === 'arc' ? st.drop || 0 : 0); st.pa.push(st.state === 'arc' ? st.La : 0); st.pg.push(sSd > 0 ? Math.exp(sLg - sSd * sSd / 2) : 1); st.pf.push(q === 0 ? 1 : 0); st.subH = h   // and the drop hanging off the tip (its radius, mm): the arc rides on it; and the arc's length (mm)
    }
    // the keyhole: the arc's share through the root this frame (the steel as it stood during it), held while the arc is off; logged each sub-step
    if (Eh > 0) { const I = st.I || M.amps, La = Math.max(.3, st.La || 1.6) * 1e-3; st.pk0 = S.through(hx / Eh, hy / Eh, 1e3 * (7.03e-2 * Math.pow(La, .823) + 2.04e-4 * Math.pow(I, .376))) }
    st.pk = st.pw.map(() => st.pk0 || 0);
    if (Eh > 0) S.heat({ x: hx / Eh, y: hy / Eh, Q: Eh / dt, r: hr / Eh }, dt);
    // the arc's push on the pool (research/weld_physics.md): its own force mu0 I^2 / 4 pi, the coating's gas jet (stated 30 m/s) and the droplets
    // landing (stated 1.5 m/s), over the arc's pressure width sigma_p (TIG formula, stated for stick). Units kg mm/s^2 (1 = 1 mN).
    S.g = g;
    if (st.state === 'arc' && st.root) { const I = st.I, La = Math.max(.3, st.La) * 1e-3, sp = 1e3 * (7.03e-2 * Math.pow(La, .823) + 2.04e-4 * Math.pow(I, .376)), mdot = st.I * R.Ve / Math.max(1e5, eDrop - mat.eOf(st.Trod));
      S.arcP = { x: st.root[0], y: st.root[1], F: 1e-4 * I * I + R.coatG * 1e-3 * R.gas * (mdot / (A * rho)) * 3e4 + mdot * 1500, s: sp, d: pose.d };
      // 9f (o.jet): the push goes where the rod points, the axis met at the arc's root's height, over the cup's width (stated 0.7 mm)
      if (S.o.jet && st.tip) { const d = BL ? blowD(pose.d) : pose.d, t = Math.max(0, (st.tip[2] - st.root[2]) / Math.max(.2, -d[2])); S.arcP.x = st.tip[0] + d[0] * t; S.arcP.y = st.tip[1] + d[1] * t; S.arcP.s = S.o.jetS || .7; S.arcP.F *= S.o.jetK || 1; S.arcP.jet = 1; S.arcP.rc = S.o.jetR || Math.sqrt(I / (Math.PI * 2500 * R.Ea * 1e3)) * 1e3 } } else S.arcP = null;   // rc: the plasma channel's radius (Elenbaas and Heller, as the column's light in weldfx.js: I = pi Rc^2 sigma E, sigma 2,500 S/m)
    // the shield: the coating's gas (cellulosic about 40% hydrogen, unverified) with air drawn in as the arc lengthens; drops take up gas
    // crossing the arc at about 2500 K
    if (st.state === 'arc') { const air = Math.min(.5, GAS.air0 * Math.pow(2, (st.La - 3) / GAS.airMm)), pH = (R.h2 || 0) * (1 - air), pN = .79 * air;
      S.shield = { pH, pN, air }; S.dropGas = [GAS.fH * KH(2500) * Math.sqrt(pH), GAS.fN * KN(2500) * Math.sqrt(pN)] } else S.shield = null;
    // the coating's slag made this frame lands on the pool with the drops, at the arc's root
    if (st.state === 'arc' && st.root) S.addSlag(st.root[0], st.root[1], (st.slagM - (st.slagPut || 0)) / (SLAG.rho * 1e-9), .6); else S.slagAcc.through += (st.slagM - (st.slagPut || 0)) / (SLAG.rho * 1e-9);
    st.slagPut = st.slagM;
    // what flew off this frame: spatter, and the coating's gas rising off the pool at the arc
    S.addSpatter(st.spat);
    if (st.state === 'arc' && st.root) S.addSmoke([st.root[0], st.root[1], st.root[2]], st.gasM - (st.gasPut || 0), (st.fumeM || 0) - (st.fumePut || 0), ((st.fumeM || 0) - (st.fumePut || 0)) * (R.na || 0), dt); st.gasPut = st.gasM; st.fumePut = st.fumeM || 0;
    S.step(dt, null);
    return st;
  };
  return st;
}

const API = { create, material, rod, RODS, STEEL, DETAIL, SIG, GAS, SLAG, SHR, PK, OX };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.WELDPHYS = API;
})();
