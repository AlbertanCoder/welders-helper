// play/weldfx.js: draws the welding engine (play/weldphys.js) with Three.js, through the welding lens first (ROADMAP Chapter 1 job 3, Stage C).
// Nothing here is painted on: every surface glows by its own temperature (Planck's law at red, green and blue, times the emissivity of liquid or
// oxidised solid steel), the arc lights the steel round it by distance and angle, the liquid reflects the arc like a mirror, and the image is
// exposed through the lens and its glare like a camera behind a filter. The joint is the engine's own surface, column by column.
// World frame: mm. X = across the joint, Y = out of the wall (up on top of the pipe), Z = back along the joint (travel goes toward -Z), with the
// origin at the joint's centre at yRef (follows the arc).
(function () {
'use strict';
// Light from heat (Shad's five steps, step 1, 19 Dec): everything in real units, nothing tuned by eye.
//  - every hot surface glows with Planck's radiance at its temperature times its emissivity, taken through the eye's colour matching
//    (CIE 1931, the Wyman-Sloan-Shirley fit) to luminance in cd/m2 and linear sRGB. Checked: a blackbody at 2,042 K gives 6.0e5 cd/m2,
//    the old candela's definition. Emissivity: liquid steel 0.4 (0.45 in S12's model; liquid iron is about 0.37 at 650 nm), oxidised solid
//    0.7 (EN 1993-1-2), molten and frozen slag 0.85 (stated: oxide glass);
//  - the arc: light from lines of iron, hydrogen and the coating's vapour, bluish white (its colour taken as a Tcol body, stated 6500 K),
//    held to Okuno's measured blue-light radiance for stick welding on mild steel, 10.5 W/(cm2 sr) (Industrial Health 26, 1988), at
//    Iref (stated 120 A) and rising with the current. That's about 1e8 cd/m2, some 2,600 times the pool's edge and 175 times its middle;
//  - what reaches the eye: the lens lets through 10^(-3 (shade - 1) / 7) (shade 10 by default), and lw is the eye's white, the luminance
//    through the lens that shows as white (stated 180 cd/m2, set as the real root footage's camera was: at 40 the pool's cooler parts read as bright as the arc, at 300 the pool goes muddy; step 2 ties it to the shade). Brighter than that saturates and glares, as the arc does.
const SPEC = (() => {
  const g = (l, m, s1, s2) => { const t = (l - m) / (l < m ? s1 : s2); return Math.exp(-.5 * t * t) };
  const cmf = l => [1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)];
  const B = (lnm, T) => { const l = lnm * 1e-9; return 1.191042e-16 / l ** 5 / (Math.exp(Math.min(1.4387769e-2 / (l * T), 700)) - 1) };   // W/(m2 sr m)
  const rgb = f => { const X = [0, 0, 0]; for (let l = 380; l <= 780; l += 2) { const c = cmf(l), v = f(l) * 2e-9 * 683; for (let k = 0; k < 3; k++) X[k] += c[k] * v }
    return [3.2406 * X[0] - 1.5372 * X[1] - .4986 * X[2], -.9689 * X[0] + 1.8758 * X[1] + .0415 * X[2], .0557 * X[0] - .2040 * X[1] + 1.0570 * X[2]].map(v => Math.max(v, 0)) };
  // blue-light hazard weighting (ACGIH / ICNIRP), for holding the arc to Okuno's measurement
  const BH = [380, .006, 385, .012, 390, .025, 395, .05, 400, .1, 405, .2, 410, .4, 415, .8, 420, .9, 425, .95, 430, .98, 435, 1, 440, 1, 445, .97, 450, .94, 455, .9, 460, .8, 465, .7, 470, .62, 475, .55, 480, .45, 485, .4, 490, .22, 495, .16, 500, .1];
  const bh = l => { if (l > 500) return Math.pow(10, (450 - l) / 50); for (let k = 0; k < BH.length - 2; k += 2) if (l <= BH[k + 2]) return BH[k + 1] + (BH[k + 3] - BH[k + 1]) * (l - BH[k]) / (BH[k + 2] - BH[k]); return 0 };
  // the glow table: ln of linear sRGB (cd/m2) of a blackbody, 300 to 4300 K by 10 K
  const N = 401, tab = new Float32Array(N * 4);
  for (let q = 0; q < N; q++) { const c = rgb(l => B(l, 300 + 10 * q)); for (let k = 0; k < 3; k++) tab[q * 4 + k] = Math.log(Math.max(c[k], 1e-30)); tab[q * 4 + 3] = 1 }
  // a camera's colours (M8, 19 Dec): its blue dye passes deep red (650 to 700 nm) again, and its IR-cut filter lets some of that through, so
  // glowing steel reads a little pink on video where the eye sees it orange (the references' trailing bead runs blue as high as green).
  // The leak is stated as 8% of what the red channel gets from a 1,500 K body, through a window rising from 620 nm to full at 650 and the
  // filter's edge (half at 680, gone by 710); the camera's matrix keeps white (a 6500 K body) white. rgbC is rgb as the camera sees it
  const win = l => l < 620 ? 0 : l < 650 ? (l - 620) / 30 : l < 710 ? .5 + .5 * Math.cos(Math.PI * (l - 650) / 60) : 0;
  const deep = f => { let d = 0; for (let l = 620; l <= 710; l += 2) d += win(l) * f(l) * 2e-9 * 683; return d };
  const LEAK = .08, kD = LEAK * rgb(l => B(l, 1500))[0] / deep(l => B(l, 1500));
  const rgbL = f => { const c = rgb(f); c[2] += kD * deep(f); return c };
  const wC = (() => { const a = rgb(l => B(l, 6500)), b = rgbL(l => B(l, 6500)); return a.map((v, k) => v / b[k]) })();
  const rgbC = f => rgbL(f).map((v, k) => v * wC[k]);
  const tabC = new Float32Array(N * 4);
  for (let q = 0; q < N; q++) { const c = rgbC(l => B(l, 300 + 10 * q)); for (let k = 0; k < 3; k++) tabC[q * 4 + k] = Math.log(Math.max(c[k], 1e-30)); tabC[q * 4 + 3] = 1 }
  const glow = T => { const u = Math.min(N - 1.001, Math.max(0, (T - 300) / 10)), q = u | 0, f = u - q; return [0, 1, 2].map(k => Math.exp(tab[q * 4 + k] * (1 - f) + tab[(q + 1) * 4 + k] * f)) };
  const arc = (Tcol, LB) => { let s = 0; for (let l = 380; l <= 780; l++) s += B(l, Tcol) * bh(l) * 1e-9; const A = LB / s; return rgb(l => A * B(l, Tcol)) };
  // the lens's tint: a true-colour lens passes every colour alike; green glass (and a blue-green auto-darkening lens) absorbs least at its
  // peak, its optical density rising with the square of the distance from it (stated: peak 555 nm or 520 nm, half the density added 150 nm
  // away), the whole density scaled by the shade (a darker glass is a thicker one, so greener). tau(l, shade) is relative to the lens's
  // luminous transmittance for illuminant A (as the standards measure it), so the shade's own transmittance still sets the overall dimming
  const tint = (name, S) => { const pk = name === 'green' ? 555 : name === 'bluegreen' ? 520 : 0; if (!pk) return null; const c = 3 * (S - 1) / 7;
    const t = l => Math.pow(10, -c * ((l - pk) / 150) ** 2); let a = 0, b = 0; for (let l = 380; l <= 780; l += 2) { const v = cmf(l)[1] * B(l, 2856); a += v * t(l); b += v } return l => t(l) * b / a };
  // the glow table through a tint (the same layout as tab), and the arc's colour through it
  const tabFor = (tau, cam) => { const t = new Float32Array(N * 4), f = cam ? rgbC : rgb; for (let q = 0; q < N; q++) { const c = f(l => B(l, 300 + 10 * q) * tau(l)); for (let k = 0; k < 3; k++) t[q * 4 + k] = Math.log(Math.max(c[k], 1e-30)); t[q * 4 + 3] = 1 } return t };
  const arcT = (Tcol, LB, tau) => { const a = arc(Tcol, LB); if (!tau) return a; const n = rgb(l => B(l, Tcol)), m = rgb(l => B(l, Tcol) * tau(l)); return a.map((v, k) => v * m[k] / Math.max(n[k], 1e-30)) };
  // the eye's chromatic adaptation to the tint (von Kries on linear sRGB, a simplification): the gains that take the tinted white (a 6500 K
  // body seen through it) back toward white, to the degree D of CIECAM02 at the adapting luminance La (F = 1): about 0.83 at 1 cd/m2, 0.9 at 100
  const wb = (tau, La) => { if (!tau) return [1, 1, 1]; const w = rgb(l => B(l, 6500) * tau(l)), n = rgb(l => B(l, 6500)), D = 1 - Math.exp((-La - 42) / 92) / 3.6;
    return w.map((v, k) => Math.pow(n[k] / Math.max(v, 1e-30) * (.2126 * w[0] + .7152 * w[1] + .0722 * w[2]) / (.2126 * n[0] + .7152 * n[1] + .0722 * n[2]), D)) };
  // a camera's white balance (step 9a(2) try 4, 20 Dec): the per-channel gains that make a body at W kelvin come out as a 6500 K body does
  // (white), green kept at 1 as a camera keeps it. A camera set for tungsten light (about 2,800 to 3,200 K) shows glowing steel paler and the
  // arc blue; the 6010 root reference (4fuSXbIuuiU at 1:55) fits about 2,800 K by two things in it: its cooling bead (blue 0.66 of red) and
  // its burning spatter (0.82): research/spatter_burn.md, "The camera's white"
  const camWB = W => { const a = rgbC(l => B(l, 6500)), b = rgbC(l => B(l, W)), g = a.map((v, k) => v / b[k]); return g.map(v => v / g[1]) };
  // one spectral line (M7's flame, step 9a(3), 20 Dec: sodium's D lines at 589 nm): the linear sRGB of 1 W/(m2 sr) at lnm, as the eye sees it
  // (or the camera: its deep-red leak, 620 to 710 nm, passes none of it) through the tint; 589 nm lies outside sRGB, its negative blue clipped as rgb does
  const line = (lnm, tau, cam) => { const c = cmf(lnm), t = tau ? tau(lnm) : 1, X = c.map(v => v * 683 * t);
    const r = [3.2406 * X[0] - 1.5372 * X[1] - .4986 * X[2], -.9689 * X[0] + 1.8758 * X[1] + .0415 * X[2], .0557 * X[0] - .2040 * X[1] + 1.0570 * X[2]].map(v => Math.max(v, 0));
    return cam ? r.map((v, k) => v * wC[k]) : r };
  return { N, tab, tabC, glow, arc, shadeT: S => Math.pow(10, -3 * (S - 1) / 7), tint, tabFor, arcT, wb, camWB, line };
})();
// A real lens (Shad's five steps, step 2, 19 Dec). What's behind the filter is drawn as the real footage was filmed, a camera behind the lens
// (the 'eye' is the other observer), with three physical traits in place of a stated white, glow and floor:
//  - it meters the puddle (as an eye adapts to what it watches): the puddle's own mean luminance through the lens is put at middle grey (key,
//    0.18: a reflected-light meter's calibration, ISO 2720), the arc far above it. But it can't open up past its limit: L0 is the luminance it
//    puts at middle grey wide open (a camera at 1/30 s, f/2, ISO 3200 is about 0.5 cd/m2; an eye's cones stop adapting below their dark light,
//    about 10 td, 1 cd/m2 through a 3.5 mm pupil: Weber's law with a dark light, dL = w (L + L0)). So white is (La + L0) / key: through shade 9
//    the puddle sits at middle grey, through 13 (52 times darker) it's dimmer, and what the arc lights round it falls toward black;
//  - its own noise floor, Ld (cd/m2): anything much dimmer is lost in black (a camera's read noise at full gain, about 8 stops under white
//    wide open; an eye's Weber fraction, 2%, of its dark light). Both about 0.02 cd/m2;
//  - glare from its own scatter, not a set bloom: the CIE's disability glare function (CIE 146:2002, Vos and van den Berg), the veil round a
//    source per unit of the light it puts at the eye, fitted as five Gaussians on the glow pass's five levels at this picture's pixels per degree.
//    An eye of 30 with brown eyes scatters about a quarter of the light past 0.1 degrees; a clean camera lens far less (a veiling glare index of
//    about 2%, ISO 9358), taken as the same shape scaled to that (scatter .08).
//  The filter itself is taken as neutral (a modern true-colour lens); a green glass filter's tint is left for later.
//  The eye adapts only partly in this range: its cones follow Weber's law (the white in proportion to what it watches) only above about 80 cd/m2,
//  and less and less below (Ferwerda et al. 1996, the cones' threshold against adapting luminance, tvi). So for the eye the white is
//  tvi(La) / tvi-per-white, the same as La / key in the Weber range: through shade 9 the puddle (about 70 cd/m2) sits near middle grey, through
//  13 (about 1.3) at a sixth of that. Its floor Ld is where the centre of the eye stops seeing detail and colour: the welder looks at the
//  puddle with the fovea, which has cones only (no rods), and below about 1 cd/m2 they lose colour and detail (Shad's plan doc, 1.6; the
//  CIE's mesopic range runs from 5 down to 0.005 cd/m2). So through shade 12 the puddle's edge goes, through 13 all but its core.
//  How the floor cuts: a camera's noise floor fades dim light smoothly (a toe); an eye either sees a thing or doesn't, by the detection curve
//  (a Weibull psychometric function, 1 - exp(-(L/Ld)^beta), beta 3.5, Quick 1974's typical slope), so what's under its floor is gone, not dim.
//  Sharpness: a camera's lens and screen, about 1.5 pixels here; the eye resolves about 1 arcminute (FWHM). The eye sees no film grain.
const OBS = { camera: { L0: .5, Ld: .02, key: .18, scatter: .08, age: 30, pig: .5, beta: 0, grain: .025, softPx: 1.5 }, eye: { tvi: true, L0: 0, Ld: 1, key: .18, scatter: 1, age: 30, pig: .5, beta: 3.5, grain: 0, fwhm: 1 } };
const tviCone = La => { const l = Math.log10(Math.max(La, 1e-9)); return Math.pow(10, l <= -2.6 ? -.72 : l >= 1.9 ? l - 1.255 : Math.pow(.249 * l + .65, 2.7) - .72) };
// the white (cd/m2 through the lens shown as white) for an observer watching a puddle of La cd/m2
const whiteFor = (ob, La) => ob.tvi ? tviCone(La) * Math.pow(10, 1.255) / ob.key : (La + ob.L0) / ob.key;
// the eye's white when each spot saturates (step 9c, the lens, 20 Dec): the retina adapts spot by spot, so a spot brighter than white (the arc)
// saturates its own spot and adds no more to the eye's adjustment than a white one would (as a camera's clipped pixel does, S1). The old view
// meter read the arc's unclipped ten thousand times, so the white rose and fell with the arc and every shade looked alike. Here the white w
// is the one that is self-consistent: w = whiteFor(La(w)), La(w) the weighted mean luminance of what the eye sees, each colour of each spot
// held at cap times w. whiteFor(La(w)) / w only falls as w grows (La(w) / w falls, and so does whiteFor(La) / La), so it crosses once:
// halving in log w finds it. rgb: cd/m2 through the lens, 3 a spot; wt: each spot's weight (the fovea's Gaussian). Returns { w, La }
const eyeWhite = (ob, rgb, wt, cap) => {
  let ws = 0; for (let q = 0; q < wt.length; q++) ws += wt[q]; if (!(ws > 0)) return { w: whiteFor(ob, 0), La: 0 };
  const La = w => { const c = cap * w; let t = 0; for (let q = 0; q < wt.length; q++) { if (!(wt[q] > 0)) continue; const b = q * 3;
    t += wt[q] * (.2126 * Math.min(rgb[b], c) + .7152 * Math.min(rgb[b + 1], c) + .0722 * Math.min(rgb[b + 2], c)) } return t / ws };
  let lo = Math.log(1e-6), hi = Math.log(1e10);
  for (let k = 0; k < 64; k++) { const m = (lo + hi) / 2; if (whiteFor(ob, La(Math.exp(m))) > Math.exp(m)) lo = m; else hi = m }
  const w = Math.exp((lo + hi) / 2); return { w, La: La(w) } };
const gsf = (th, A, p) => 10 / th ** 3 + (5 / th ** 2 + .1 * p / th) * (1 + (A / 62.5) ** 4) + .0025 * p;     // sr^-1, theta 0.1 to 100 degrees
// the glare as five Gaussians of widths sig (pixels): fitted to the glare function's energy in rings from 0.1 degrees to rmax pixels
// (relative least squares, weights kept positive: every subset of the five tried); returns the weights and the energy the function puts there
function glareFit(ppd, sig, ob, rmax) {
  const rad = Math.PI / 180, r0 = Math.max(.1 * ppd, .75), N = 28, q = Math.pow(rmax / r0, 1 / N), A = [], E = [];
  for (let n = 0; n < N; n++) { const a = r0 * q ** n, b = a * q; let e = 0;
    for (let m = 0; m < 12; m++) { const r = a * Math.pow(b / a, (m + .5) / 12), th = r / ppd; e += ob.scatter * gsf(th, ob.age, ob.pig) * 2 * Math.PI * th * (r * Math.log(b / a) / 12 / ppd) * rad * rad }
    E.push(e); A.push(sig.map(s => (Math.exp(-a * a / (2 * s * s)) - Math.exp(-b * b / (2 * s * s))) / e)) }
  // inside 0.1 degrees the function says nothing (that's the image's own blur, not glare), so light a Gaussian puts there is light added: one more
  // ring, from 0 to 0.1 degrees, whose target is none, scaled by the function's energy in the ring just outside it (from 0.1 to 0.2 degrees)
  { let e = 0; const a = r0, b = 2 * r0; for (let m = 0; m < 12; m++) { const r = a * Math.pow(b / a, (m + .5) / 12), th = r / ppd; e += ob.scatter * gsf(th, ob.age, ob.pig) * 2 * Math.PI * th * (r * Math.log(b / a) / 12 / ppd) * rad * rad }
    A.push(sig.map(s => (1 - Math.exp(-r0 * r0 / (2 * s * s))) / e)); A.inner = true }
  const K = sig.length, NI = A.length; let best = null;
  for (let mask = 1; mask < 1 << K; mask++) {
    const ks = [...Array(K).keys()].filter(k => mask >> k & 1), m = ks.length, M = ks.map(() => new Array(m + 1).fill(0));
    for (let n = 0; n < NI; n++) for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) M[i][j] += A[n][ks[i]] * A[n][ks[j]]; if (n < N) M[i][m] += A[n][ks[i]] }
    for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]];
      if (Math.abs(M[i][i]) < 1e-30) break; for (let r = 0; r < m; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= m; c++) M[r][c] -= f * M[i][c] } }
    const x = ks.map((k, i) => M[i][m] / M[i][i]); if (x.some(v => !(v >= 0))) continue;
    const w = new Array(K).fill(0); ks.forEach((k, i) => w[k] = x[i]);
    let err = 0; for (let n = 0; n < NI; n++) { let s = 0; for (let k = 0; k < K; k++) s += A[n][k] * w[k]; err += (n < N ? s - 1 : s) ** 2 }
    if (!best || err < best.err) best = { w, err } }
  return { w: best.w, err: best.err / N, total: E.reduce((s, v) => s + v, 0) };
}
const glsl = {
  glow: `
    uniform sampler2D uGlowT; uniform float uExpo; uniform vec3 uWB;
    // a blackbody's linear sRGB in cd/m2 at T (from the table), times the eye's exposure through the lens
    vec3 glow(float T) {
      float u = clamp((T - 300.) / 10., 0., ${(SPEC.N - 1.001).toFixed(3)}), i = floor(u), f = u - i;
      vec3 a = texture2D(uGlowT, vec2((i + .5) / ${SPEC.N}., .5)).rgb, b = texture2D(uGlowT, vec2((i + 1.5) / ${SPEC.N}., .5)).rgb;
      return exp(mix(a, b, f)) * uExpo * uWB;
    }`,
};
// M4's spatter, its numbers (checked by tests/check_lens.js)
const SPAT = {
  // the share of the light gathering (te seconds) a point on a moving drop's streak gets: (pi r / 2) / (v te), r mm, v mm/s, at most 1
  keep: (r, v, te) => Math.min(1, Math.PI * r / 2 / Math.max(v * te, 1e-9)),
  // a stuck ball (radius r mm, energy e J/kg) cooling for h seconds into the steel under it (Tb K) through its weld patch (radius r / 2,
  // spreading resistance 1 / (4 k a), k W/(mm K)), in steps of at most 1 ms and half its time constant; returns [e, T]
  cool: (mat, r, e, Tb, h, k) => { const m = mat.M.rho * 4 / 3 * Math.PI * r ** 3, Rs = 1 / (2 * k * r); let T = Math.max(mat.TOf(e), Tb);
    for (let t = 0; t < h && T > Tb + 3;) { const d = Math.min(h - t, 1e-3, .5 * Rs * m * mat.cOf(T)); e -= (T - Tb) / (Rs * m) * d; T = Math.max(mat.TOf(e), Tb); t += d }
    return T <= Tb + 3 ? [mat.eOf(Tb), Tb] : [e, T] },
  // the contact angle (degrees) a drop at T (K) freezes at on bare steel at Tw (K). Where a drop touches steel the two meet at about the mean
  // of their temperatures (liquid and solid steel have about the same thermal effusivity, stated). If that is under the solidus the contact
  // freezes at once and the drop stays nearly round, barely fused (stated 110 degrees, about liquid iron on its own oxide); once it reaches
  // the steel's solidus Ts the steel under it melts too and the drop runs into it, nearly flush (stated 10 degrees). A drop at 2000 K on
  // steel at 300 K meets it at 1150 K: round. The engine's drops on a root's bevel walls (2490 K on 1180 K, 19 Dec probe) meet at 1835 K: flush
  angle: (T, Tw, Ts) => { const tc = (T + Tw) / 2, s = Math.min(1, Math.max(0, (tc - 1150) / (Ts - 1150))); return 110 - 100 * s * s * (3 - 2 * s) },
  // a spherical cap holding a drop of radius r (mm) at contact angle th (degrees): its sphere's radius and its height, [R, h]
  cap: (r, th) => { const c = Math.cos(th * Math.PI / 180), R = r * Math.cbrt(4 / ((1 - c) * (1 - c) * (2 + c))); return [R, R * (1 - c)] },
};
function spriteTex(soft) {
  // a Gaussian, 1/e at half the sprite's half-width, brought to zero at its edge; float data (no 8-bit steps)
  const N = 128, data = new Float32Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x - N / 2 + .5, y - N / 2 + .5) / (N / 2), v = r >= 1 ? 0 : Math.max(0, (Math.exp(-r * r * 4) - Math.exp(-4)) / (1 - Math.exp(-4))); const q = (y * N + x) * 4; data[q] = data[q + 1] = data[q + 2] = 1; data[q + 3] = v }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// S: the engine's window, R: its rod. o: {xHalf: mm across to draw, shade (the lens), lw (the eye's white, cd/m2 through the lens), Tcol (the arc's colour),
//    LB (the arc's blue-light radiance, W/(m2 sr), at Iref amps), emL, emO, emS (emissivity of liquid steel, oxidised solid, slag)}
function create(renderer, scene, S, R, o) {
  o = Object.assign({ xHalf: 11, shade: 10, lw: 'auto', obs: 'eye', tint: 'true', meter: 'view', tau: .3, Tcol: 6500, LB: 1.05e5, Iref: 120, emL: .4, emO: .7, emS: .85, dropT: 2500, fume: .02, plasma: 0, liqF0: null, liqR: .15, emB: -6, liqSm: .3, spatter: true, te: 1 / 60, kSt: .03, pupil: 3, shop: 0, lampR: 60, amb: .3, env: .25 }, o || {});
  // the liquid is opaque, so what it doesn't emit it reflects (Kirchhoff): its reflectance head on is 1 - its emissivity (about 0.6), and no matte part
  if (o.liqF0 == null) o.liqF0 = 1 - o.emL;
  const glowT = new THREE.DataTexture(new Float32Array(SPEC.tab), SPEC.N, 1, THREE.RGBAFormat, THREE.FloatType); glowT.magFilter = glowT.minFilter = THREE.NearestFilter; glowT.needsUpdate = true;
  // the lens's tint (SPEC.tint): the glow table and the arc's colour through it, and the eye's gains back toward white (SPEC.wb)
  let tau = null, tabNow = SPEC.tab, wbNow = [1, 1, 1], tintKey = '';
  // (a camera sees the glow in its own colours, SPEC.tabC; the eye in the standard observer's)
  const retint = () => { const cam = o.obs !== 'eye', k = o.tint + '@' + o.shade + '@' + cam; if (k === tintKey) return; tintKey = k; tau = SPEC.tint(o.tint, o.shade); tabNow = tau ? SPEC.tabFor(tau, cam) : cam ? SPEC.tabC : SPEC.tab; glowT.image.data.set(tabNow); glowT.needsUpdate = true };
  const glowNow = T => { const u = Math.min(SPEC.N - 1.001, Math.max(0, (T - 300) / 10)), q = u | 0, f = u - q; return [0, 1, 2].map(k => Math.exp(tabNow[q * 4 + k] * (1 - f) + tabNow[(q + 1) * 4 + k] * f)) };
  retint();
  // the white (cd/m2 through the lens that shows as white): set by the observer from the puddle it meters (adapt, below), or fixed (o.lw a number)
  let lw = typeof o.lw === 'number' ? o.lw : 180;
  const expo = () => SPEC.shadeT(o.shade) / lw;
  const fx = { S, R, o, yRef: 0, La: 0 };
  fx.obs = () => OBS[o.obs] || OBS.camera;
  fx.lw = () => lw;
  fx.black = () => fx.obs().Ld / lw;           // the noise floor in the picture's units (1 = white)
  // the final pass's settings for this observer, at ppd pixels per degree: its floor, how it cuts (beta), its grain and its softness (2 sigma, px)
  fx.view = ppd => { const ob = fx.obs(); return { black: ob.Ld / lw, beta: ob.beta, grain: ob.grain, soft: ob.fwhm ? 2 * ob.fwhm / 2.355 * ppd / 60 : ob.softPx } };
  // ---- the steel: one vertex per column (the drawn part of the window), its top and its temperature
  const ii = []; for (let i = 0; i < S.nx; i++) if (Math.abs(S.xc[i]) <= o.xHalf) ii.push(i);
  const W = ii.length, H = S.ny, pos = new Float32Array(W * H * 3), aT = new Float32Array(W * H), aL = new Float32Array(W * H), aM = new Float32Array(W * H), aS = new Float32Array(W * H), aX = new Float32Array(W * H), aP = new Float32Array(W * H), aB = new Float32Array(W * H);
  const idx = []; for (let j = 0; j < H - 1; j++) for (let k = 0; k < W - 1; k++) { const a = j * W + k, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c) }   // wound to face out of the wall (+Y)
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1)); geo.setAttribute('aL', new THREE.BufferAttribute(aL, 1)); geo.setAttribute('aM', new THREE.BufferAttribute(aM, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); geo.setAttribute('aX', new THREE.BufferAttribute(aX, 1)); geo.setAttribute('aP', new THREE.BufferAttribute(aP, 1)); geo.setAttribute('aB', new THREE.BufferAttribute(aB, 1));
  const U = { uArc: { value: new THREE.Vector3() }, uArcA: { value: new THREE.Vector3() }, uArcB: { value: new THREE.Vector3() }, uRodA: { value: new THREE.Vector3() }, uRodD: { value: new THREE.Vector3(0, 1, 0) }, uRodR: { value: 2.25 }, uPool: { value: new THREE.Vector3() }, uPoolL: { value: new THREE.Vector3() }, uPoolR: { value: 2 }, uFill: { value: new THREE.Vector3() }, uFillE: { value: new THREE.Vector3() }, uArcL: { value: new THREE.Vector3() }, uArcR: { value: 1.5 }, uGlowT: { value: glowT }, uExpo: { value: expo() }, uWB: { value: new THREE.Vector3(1, 1, 1) }, uEm: { value: new THREE.Vector3(o.emL, o.emO, o.emS) },
    uCam: { value: new THREE.Vector3() }, uDbg: { value: 0 }, uArcS: { value: 0 }, uPlasma: { value: o.plasma }, uJet: { value: new THREE.Vector4() }, uJetE: { value: new Array(32).fill(-12) }, uJetH: { value: 0 }, uBare: { value: 0 }, uLiqF0: { value: o.liqF0 }, uLiqR: { value: o.liqR }, uEmB: { value: o.emB }, uMir: { value: o.mirror == null ? 1 : o.mirror } };
  // the steel's own shadow from the arc (9c, the bead cooling, try 2): the top surface's heights (the slag's top where there's slag) on an even
  // grid, across (x, 0.1 mm) by the engine's rows, which the shader marches each point's line to the arc over. A pool sits in a crater below the
  // bead it leaves (the arc's push), so the crater's trailing rim hides the arc's root from the bead behind; a ripple's crest hides the trough
  // past it; the groove's walls hide the arc from the plate's top. Without it every face turned to the arc was lit, however buried
  // (try 1's stamped crescents, all from the arc's light: `dbg=3` against `dbg=4`). uSteelSh 0 is the old way
  const hx0 = S.xc[ii[0]], hx1 = S.xc[ii[W - 1]], NU = Math.min(1024, Math.max(64, Math.round((hx1 - hx0) / .1) + 1)), hU = new Float32Array(NU * H), uK = new Int32Array(NU), uF = new Float32Array(NU);
  for (let u = 0, k = 0; u < NU; u++) { const x = hx0 + (hx1 - hx0) * u / (NU - 1); while (k < W - 2 && S.xc[ii[k + 1]] < x) k++; uK[u] = k; uF[u] = Math.min(1, Math.max(0, (x - S.xc[ii[k]]) / (S.xc[ii[k + 1]] - S.xc[ii[k]]))) }
  const hTex = new THREE.DataTexture(hU, NU, H, THREE.RedFormat, THREE.FloatType); hTex.magFilter = hTex.minFilter = THREE.LinearFilter; hTex.needsUpdate = true;
  Object.assign(U, { uHt: { value: hTex }, uHtM: { value: new THREE.Vector4((NU - 1) / ((hx1 - hx0) * NU), (-hx0 * (NU - 1) / (hx1 - hx0) + .5) / NU, -1 / (S.dy * H), 0) }, uSteelSh: { value: o.steelSh == null ? 1 : o.steelSh } });
  // the arc's light at a point. The column from the tip (uArcA) to where it roots (uArcB) glows evenly; it's lit from sixteen points along and across
  // it, each a small sphere of radiance uArcL (together the area of one of radius uArcR): irradiance L pi r^2 / d^2, the mirror image widened by its size
  // (Karis). The rod and its coating's cup (a cylinder from uRodA, its rim, up along uRodD, radius uRodR) block what's behind them: the part of
  // the arc inside the cup lights only through its open end.
  const arcLight = `
      uniform vec3 uArcA; uniform vec3 uArcB; uniform vec3 uArcL; uniform float uArcR; uniform vec3 uCam; uniform vec3 uRodA; uniform vec3 uRodD; uniform float uRodR; uniform vec3 uPool; uniform vec3 uPoolL; uniform float uPoolR; uniform vec3 uFill; uniform vec3 uFillE;
      // how much of a light point C a surface point P sees past the rod: soft, with a penumbra of w (mm) at the rod's edge. If C is inside the cup,
      // the ray has to come out of its open end, so it's judged where it crosses the rim; if not, by how close it passes the rod's axis above the rim
      float rodClear(vec3 P, vec3 C) {
        const float w = .35;
        vec3 cA = C - uRodA; float ca = dot(cA, uRodD), cr = length(cA - ca * uRodD);
        vec3 pA = P - uRodA; float pa = dot(pA, uRodD);
        if (ca > 0. && cr < uRodR) {
          if (pa >= ca) return 0.;
          float t = ca / (ca - pa); vec3 X = cA + (pA - cA) * t; float xr = length(X - dot(X, uRodD) * uRodD);
          return 1. - smoothstep(uRodR - w, uRodR + w, xr);
        }
        vec3 dv = pA - cA; float dl = dot(dv, uRodD); vec3 dp = dv - dl * uRodD, cp = cA - ca * uRodD; float dd = dot(dp, dp);
        float t = dd > 1e-8 ? clamp(-dot(cp, dp) / dd, 0., 1.) : 0.; float ax = ca + dl * t;
        if (ax <= 0.) return 1.;
        float rm = length(cp + dp * t); return smoothstep(uRodR - w, uRodR + w, rm);
      }
      // the arc mirrored in a smooth liquid (M5): the column is one continuous capsule (from uArcA to uArcB, radius uArcR), so its image in a mirror is
      // one shape, not sixteen glints. Where the reflected ray passes within the column's radius of its axis the liquid shows the arc's radiance times
      // Fresnel; the liquid's slight roughness blurs that edge by the GGX lobe's spread (about 1.1 alpha radians) times the distance: a slab of half-width
      // uArcR convolved with that Gaussian. The rod hides it as it hides the arc
      float erfA(float x) { float x2 = x * x, a = .147; return sign(x) * sqrt(1. - exp(-x2 * (1.2732 + a * x2) / (1. + a * x2))); }
      vec3 arcMirror(vec3 P, vec3 n, float rough, float F0) {
        vec3 v = normalize(uCam - P), rd = reflect(-v, n); if (dot(rd, n) <= 0.) return vec3(0.);
        vec3 A = uArcA - P, B = uArcB - P, ab = B - A; float abl = dot(ab, ab);
        // the closest approach of the ray P + t rd to the segment A B
        float rb = dot(rd, ab), ra = dot(rd, A), aa = dot(A, ab), den = abl - rb * rb, s = clamp(den > 1e-6 ? (ra * rb - aa) / den : 0., 0., 1.);
        vec3 C = A + ab * s; float t = max(dot(C, rd), 0.); vec3 X = rd * t; float dm = length(C - X), dist = max(length(C), .1);
        float al = rough * rough, w = max(1.1 * al * dist, .02), k = .5 * (erfA((uArcR - dm) / (1.4142 * w)) + erfA((uArcR + dm) / (1.4142 * w)));
        float F = F0 + (1. - F0) * pow(1. - max(dot(v, n), 0.), 5.);
        return uArcL * F * k * rodClear(P, P + C); }
      // how much of a point C of the arc a point P on the steel sees past the steel itself: the line from just off the surface to C, marched
      // over the surface's heights (uHt; uv from x and z by uHtM) in 40 steps, stopping short of the column; soft over a tenth of a mm
      uniform sampler2D uHt; uniform vec4 uHtM;
      float steelClear(vec3 P, vec3 n, vec3 C) {
        vec3 s = P + n * .08, dv = C - s; float vis = 1.;
        for (int k = 0; k < 40; k++) {
          vec3 X = s + dv * ((float(k) + .5) / 40. * .95); vec2 uv = vec2(X.x * uHtM.x + uHtM.y, X.z * uHtM.z + uHtM.w);
          if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) continue;
          vis = min(vis, clamp((X.y - texture2D(uHt, uv).r) / .1, 0., 1.)); if (vis <= 0.) break; }
        return vis; }
      vec3 arcLitS(vec3 P, vec3 n, float albedo, float rough, float F0, float mir, float shd) {
        vec3 v = normalize(uCam - P); float nv = max(dot(n, v), .05), r = uArcR * .25; vec3 sum = vec3(0.);
        vec3 ax = normalize(uArcB - uArcA), e1 = normalize(cross(abs(ax.x) < .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), ax)), e2 = cross(ax, e1);
        // the steel's shadow, found at four points down the column (tip, thirds, root) and read between them for each of the sixteen: what
        // hides an arc from the steel is a rim or a crest cutting off its lower part, so it changes along the column, hardly across it
        float sv0 = 1., sv1 = 1., sv2 = 1., sv3 = 1.;
        if (shd > 0.) { sv0 = steelClear(P, n, uArcA); sv1 = steelClear(P, n, mix(uArcA, uArcB, 1. / 3.)); sv2 = steelClear(P, n, mix(uArcA, uArcB, 2. / 3.)); sv3 = steelClear(P, n, uArcB); }
        for (int i = 0; i < 16; i++) {
          float f = (float(i) + .5) / 16., ph = float(i) * 2.39996;      // spread through the column's width (a golden-angle spiral), for soft shadows
          vec3 C = mix(uArcA, uArcB, f) + (e1 * cos(ph) + e2 * sin(ph)) * uArcR * .8 * sqrt(f);
          float sv = f < 1. / 3. ? mix(sv0, sv1, f * 3.) : f < 2. / 3. ? mix(sv1, sv2, f * 3. - 1.) : mix(sv2, sv3, f * 3. - 2.);
          float vis = rodClear(P, C) * mix(1., sv, shd); if (vis <= 0.) continue;
          vec3 l = C - P; float d2 = max(dot(l, l), r * r); float d = sqrt(d2); l /= max(length(l), 1e-4);
          float nl = max(dot(n, l), 0.); vec3 E = uArcL * 3.14159 * r * r / d2;
          vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), F = F0 + (1. - F0) * pow(1. - max(dot(v, h), 0.), 5.);
          float al = min(1., rough * rough + r / (2. * d)), a2 = al * al, dd = nh * nh * (a2 - 1.) + 1., D = a2 / (3.14159 * dd * dd);
          float Vs = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5);   // Smith's shadowing of the micro-facets
          sum += vis * E * nl * (albedo / 3.14159 + (1. - mir) * F * D * Vs);
        }
        // the fume round the arc scatters a little of its light back onto everything near (stated: a soft source of irradiance uFillE at
        // uFill, about 5 mm across, fading out past about 20 mm)
        vec3 lf = uFill - P; float df2 = dot(lf, lf) + 25.; sum += uFillE * 25. / df2 * exp(-df2 / 400.) * (.5 + .5 * dot(n, normalize(lf))) * albedo / 3.14159;
        // and shiny metal mirrors that lit fume: the liquid most (that's what makes a pool read as a liquid with an edge, where the rough solid
        // round it doesn't), taken as a sphere light 5 mm across with the same GGX and widening as the arc
        { vec3 l = normalize(lf); float nl = max(dot(n, l), 0.); vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), F = F0 + (1. - F0) * pow(1. - max(dot(v, h), 0.), 5.);
          float al = min(1., rough * rough + 5. / (2. * sqrt(df2))), a2 = al * al, dd = nh * nh * (a2 - 1.) + 1., D = a2 / (3.14159 * dd * dd);
          float Vs = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5);
          sum += uFillE * 25. / df2 * exp(-df2 / 400.) * nl * F * D * Vs; }
        // the pool's own glow lights what faces it (the rod above it most): a glowing disc of radiance uPoolL, radius uPoolR, at uPool
        vec3 lp = uPool - P; float dp2 = max(dot(lp, lp), uPoolR * uPoolR); lp = normalize(lp);
        sum += uPoolL * 3.14159 * uPoolR * uPoolR / dp2 * max(dot(n, lp), 0.) * max(dot(vec3(0., 1., 0.), -lp), 0.) * albedo / 3.14159;
        if (mir > 0.) sum += mir * arcMirror(P, n, rough, F0);
        return sum;
      }
      vec3 arcLitM(vec3 P, vec3 n, float albedo, float rough, float F0, float mir) { return arcLitS(P, n, albedo, rough, F0, mir, 0.); }
      vec3 arcLit(vec3 P, vec3 n, float albedo, float rough, float F0) { return arcLitM(P, n, albedo, rough, F0, 0.); }`;
  Object.assign(U, { uFarL: { value: new THREE.Vector3() }, uFarP: { value: new THREE.Vector3() }, uFarR: { value: 77 }, uShopE: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector3(0, -400, 0) }, uLampR: { value: o.lampR }, uAmb: { value: o.amb }, uEnv: { value: o.env }, uTs: { value: S.mat.M.Ts } });
  // the shop's light on a surface: the lamp as a sphere light (Lambert, and GGX for its highlight, widened by the lamp's size as the arc's is),
  // and the room's share evenly from all round (matte: albedo E / pi; shine: the room mirrored, which is lit surfaces, not lamps, so F times
  // their albedo o.env (stated, a pipe's dim inside and the shop round it) times E / pi). uShopE is the lamp's illuminance
  // where the camera looks (lux) times the exposure; it falls off with the square of the distance from there
  const surfFns = `
      float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      vec2 cm(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
      vec2 cd(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / dot(b, b); }
      // a film of thickness x (um) and index nf on a metal of index nm, from air, head on (Airy): its reflectance at wavelength lam (um)
      float film(float x, float lam, vec2 nf, vec2 nm) {
        vec2 one = vec2(1., 0.), r01 = cd(one - nf, one + nf), r12 = cd(nf - nm, nf + nm);
        vec2 b = 2. * 3.14159 * x / lam * nf * 2.;                       // the round trip's phase (2 beta), complex: its imaginary part is the film's absorption
        vec2 e = exp(-b.y) * vec2(cos(b.x), sin(b.x)), t = cm(r12, e);
        vec2 r = cd(r01 + t, one + cm(r01, t)); return dot(r, r); }
`;
  const shopLight = `
      uniform vec3 uShopE; uniform vec3 uLamp; uniform float uLampR; uniform float uAmb; uniform float uEnv; uniform vec3 uFarL; uniform vec3 uFarP; uniform float uFarR;
      vec3 shopLit(vec3 P, vec3 n, vec3 alb, float rough, vec3 F0) {
        vec3 v = normalize(uCam - P), l = uLamp - P; float d = length(l); l /= d; float d0 = length(uLamp - uCam) + 60.;
        float nl = max(dot(n, l), 0.), nv = max(dot(n, v), .05); vec3 E = uShopE * (1. - uAmb) * d0 * d0 / (d * d);
        vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.); vec3 F = F0 + (1. - F0) * pow(1. - max(dot(v, h), 0.), 5.);
        float al = min(1., rough * rough + uLampR / (2. * d)), a2 = al * al, dd = nh * nh * (a2 - 1.) + 1., D = a2 / (3.14159 * dd * dd);
        float Vs = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5);
        vec3 Fv = F0 + (1. - F0) * pow(1. - nv, 5.);
        vec3 sum = E * nl * (alb / 3.14159 + F * D * Vs) + uShopE * uAmb * (alb + Fv * uEnv) / 3.14159;
        // inside a pipe, the far open end: a bright disc (the shop seen through it, luminance uFarL, radius uFarR) the shine mirrors
        if (uFarR > 0.) { vec3 lf = uFarP - P; float df = length(lf); lf /= df; float nlf = max(dot(n, lf), 0.); vec3 hf = normalize(lf + v); float nhf = max(dot(n, hf), 0.);
          vec3 Ffr = F0 + (1. - F0) * pow(1. - max(dot(v, hf), 0.), 5.); float alf = min(1., rough * rough + uFarR / (2. * df)), a2f = alf * alf, ddf = nhf * nhf * (a2f - 1.) + 1., Df = a2f / (3.14159 * ddf * ddf);
          float Vf = .5 / (nlf * sqrt(nv * nv * (1. - a2f) + a2f) + nv * sqrt(nlf * nlf * (1. - a2f) + a2f) + 1e-5);
          sum += uFarL * 3.14159 * uFarR * uFarR / (df * df) * nlf * (alb / 3.14159 + Ffr * Df * Vf); }
        return sum; }`;
  const steel = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `
      attribute float aT; attribute float aL; attribute float aM; attribute float aS; attribute float aX; attribute float aP; attribute float aB; varying float vT; varying float vL; varying float vM; varying float vS; varying float vX; varying float vPk; varying float vB; varying vec3 vP; varying vec3 vN;
      void main() { vT = aT; vL = aL; vM = aM; vS = aS; vX = aX; vPk = aP; vB = aB; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: glsl.glow + arcLight + surfFns + shopLight + `
      uniform float uTs; varying float vX; varying float vPk; varying float vB;
      uniform vec4 uJet; uniform float uJetE[32]; uniform float uJetH; uniform float uBare;
      uniform float uSteelSh;
      uniform float uDbg; uniform vec3 uArc; uniform float uArcS; uniform float uPlasma; uniform float uLiqF0; uniform float uLiqR; uniform float uEmB; uniform float uMir; uniform vec3 uEm; varying float vT; varying float vL; varying float vM; varying float vS; varying vec3 vP; varying vec3 vN;
      void main() {
        vec3 n = normalize(vN); float liq = clamp(vL, 0., 1.);
        // its own glow: liquid steel's emissivity (uEm.x), oxidised solid's (uEm.y); the oxide film builds up over a few hundred K as it freezes and
        // cools, so the glow falls off steadily from the pool rather than leaving a bright ring at its edge. Slag on top (vS, the engine's slag, its
        // cover 1 - exp(-thickness / 20 um), stated) glows as oxide glass (uEm.z) and is no mirror (reflects 4% head on, a little rough)
        float sc = 1. - exp(-vS / .02), em = mix(mix(uEm.y, uEm.x, smoothstep(uEmB, 1., vL)), uEm.z, sc);
        vec3 col = uDbg > 3.5 || uDbg < 2.5 ? em * glow(vT) : vec3(0.);
        // lit by the arc: the bevel is machined and lightly oxidised (albedo .1, rough), once hot it's darker oxide. The liquid is a mirror (Fresnel .35, a
        // little rough from its ripples, and its thin slag film scatters a little): so the groove's walls go white round the arc while the pool
        // in the middle shows its own glow, as on real footage
        float alb = mix(mix(mix(.1, .06, vM), .03 * (1. - uMir), liq), .05, sc), rough = mix(mix(mix(.7, .75, vM), uLiqR, liq), .3, sc), F0 = mix(mix(mix(.08, .06, vM), uLiqF0, liq), .04, sc);
        // step 9c try 4: the bevel faces (ground) and the frozen weld metal are bare steel, drawn as the hood-up view draws them below: a rough
        // metal mirror (iron's reflectance through the engine's oxide film vX, Airy's sum, at 550 nm; roughness .42) with next to no diffuse
        // light (.03, less once the oxide is thick). The plate's top keeps its scale (matte). So a groove's wall sends the arc's light on along
        // its mirror direction instead of glowing evenly grey wherever the arc reaches it. OFF by default (uBare 0, the matte bevel): judged worse,
        // a soft glow both sides of the rod and a drawn-looking ring where the bevel meets the weld metal (try 4, 3 against try 3's 4)
        { float meltA = smoothstep(uTs - 30., uTs, vPk), bareA = uBare * max(vB * (1. - meltA), meltA) * (1. - liq) * (1. - sc);
          if (bareA > 0.) { float xa = max(vX, 0.), Fa = film(xa, .55, vec2(2.4, .5), vec2(2.87, 2.95));
            alb = mix(alb, mix(.03, .022, smoothstep(.2, .5, log(xa + 1e-3) / 2.3026)), bareA); F0 = mix(F0, Fa, bareA); rough = mix(rough, .42, bareA); } }
        if (uDbg < 3.5) col += arcLitS(vP, n, alb, rough, F0, uMir * liq * (1. - sc), uSteelSh);
        // the arc's plasma where it meets the work spreads over the surface as a thin glowing layer (about a quarter of the column's radiance),
        // falling off like its luminous core (Gaussian, about 0.9 mm at 90 A, 0.47 of the heat's sigma uArcS), so the rod hides its
        // middle and leaves a crescent round its end (stated)
        { vec3 dr = vP - uArcB; float sg = .47 * uArcS, q2 = dot(dr, dr) / (2. * sg * sg); if (uArcS > 0. && uDbg < 3.5) col += uPlasma * uArcL * exp(-q2); }
        // step 9c try 2: the arc's plasma leaving the coating's cup (fx.jet, below). It leaves under the rim through the slot between the rim and
        // the steel, all round at one speed, as a layer as thick as the slot there (h: the rim's nearest point over this point's own tangent plane),
        // thinning as it spreads out radially, and cools into the steel and the air beside it: the table uJetE holds the radiance it keeps (log10,
        // over the column's) against the reduced distance g = s' / (uJet.y h^2), s' the distance past the rim stretched for the thinning. Thin
        // gas glows by how much of it the eye looks through: the layer's thickness over the view's cosine, over the bright core's own width
        if (uJet.x > 0. && uDbg < 3.5) {
          vec3 pA = vP - uRodA; float pa = dot(pA, uRodD); vec3 rv = pA - pa * uRodD; float rr = length(rv), s = rr - uRodR;
          vec3 Q = uRodA + rv / max(rr, 1e-4) * uRodR; float h = min(dot(Q - vP, n), uJetH);   // no thicker than the slot's widest, round the rim
          if (s > 0. && h > .02 && pa < 0.) {
            float R0 = uRodR, sp = (pow(R0 + s, 3.) - R0 * R0 * R0) / (3. * R0 * R0), g = sp / (uJet.y * h * h), u = clamp(g / uJet.z, 0., 1.) * 31.;
            int k0 = int(floor(min(u, 30.999))); float f = u - float(k0), e0 = 0., e1 = 0.;
            for (int k = 0; k < 32; k++) { if (k == k0) e0 = uJetE[k]; if (k == k0 + 1) e1 = uJetE[k]; }
            float lg = g >= uJet.z ? -12. : mix(e0, e1, f), dl = h * R0 / (R0 + s), path = dl / max(abs(dot(n, normalize(uCam - vP))), .15);
            col += uArcL * pow(10., lg) * path / uJet.w;
          }
        }
        // M8: the outside with the hood up, by the shop's light (none through a dark lens to speak of). From what the engine says happened there:
        //  - the plate's top keeps its mill scale (grey-black, matte; stated albedo), the bevels their ground steel (bright, a little rough);
        //  - the oxide the engine grew in air (vX, um, Paidassi's rate; none under slag or on liquid): on bare steel by thin-film interference
        //    (straw, brown, purple, blue, then grey), on the scale as hematite's red-brown where it's thin (stated: air turns the scale's top to
        //    hematite) going black as it thickens past a micron or two;
        //  - the slag (vS, its thickness, mm): a 6010's is thin dark glass (stated albedo .05, glossy) that cracks and partly pops off as it
        //    cools (stated: about a third of it, in flakes a mm or two across), showing the bright weld metal under it, where no oxide grew;
        //    at its thin edges it's a translucent red-brown
        if (uDbg < .5 && uShopE.g > 0.) {
          float melted = smoothstep(uTs - 30., uTs, vPk), bev = vB * (1. - melted);
          // the oxide's thickness wanders a little with the scale and the air (stated, a factor of 1.5 either way), so its bands' edges aren't ruled lines
          float x = max(vX, 0.) * exp(.8 * (vn(vP * vec3(.35, .35, .12)) - .5));
          vec3 Ff = vec3(film(x, .61, vec2(2.35, .45), vec2(2.95, 3.)), film(x, .55, vec2(2.4, .5), vec2(2.87, 2.95)), film(x, .465, vec2(2.45, .6), vec2(2.6, 2.8)));
          // mill scale: blue-grey, matte, mottled where it has flaked and weathered, streaked along the rolling direction (along the weld), stated
          float mot = vn(vP * .12), str = vn(vec3(vP.x * 1.8, vP.y, vP.z * .04)), fin = vn(vP * 9.);
          vec3 msc = vec3(.055, .058, .066) * (.75 + .45 * mot + .25 * (str - .5) + .15 * (fin - .5)) + vec3(.03, .03, .028) * smoothstep(.68, .8, vn(vP * .07 + 7.));
          // its heat bands by the oxide grown on it (um, log steps, stated as the reference's): straw at a few tenths, brown about one, dark brown
          // to black past a few
          float lx = log(x + 1e-3) / 2.3026;
          vec3 albS = mix(msc, vec3(.09, .075, .06), .5 * smoothstep(-.6, -.4, lx));
          albS = mix(albS, vec3(.085, .05, .035), smoothstep(-.1, .05, lx));
          albS = mix(albS, vec3(.045, .033, .028), smoothstep(0., .25, lx));
          albS = mix(albS, vec3(.018, .02, .026), smoothstep(.45, .7, lx));
          // fine spatter and grit stuck on the plate (dark specks, more near the joint; stated)
          { vec3 g = vP * vec3(1.3, 1.3, 1.3); vec3 ci = floor(g), cf = fract(g) - .5; float r = .04 + .16 * pow(hs(ci + 3.), 3.), keep = step(hs(ci), .3 * exp(-abs(vP.x) / 9.));
            albS = mix(albS, vec3(.012), keep * (1. - smoothstep(r * .7, r, length((cf.xz - (vec2(hs(ci + 1.), hs(ci + 2.)) - .5) * .5) * vec2(1., .6 + .8 * hs(ci + 4.)))))); }
          // the smoke's dust: 6010 fume is iron oxide that settles brown on the plate near the joint where the plume went, in streaks and smudges (stated)
          float fu = exp(-abs(vP.x) / 5.) * smoothstep(.55, .85, vn(vP * vec3(.3, .3, .08) + 2.) + .3 * vn(vP * 1.3));
          albS = mix(albS, vec3(.11, .065, .04) * (.8 + .4 * vn(vP * 3.)), .7 * fu);
          // scuffs and scratches through the scale from handling, bright steel showing (stated)
          float sc1 = abs(fract(dot(vP.xz, vec2(.82, .57)) * .35 + .04 * vn(vP * .2)) - .5), sc2 = abs(fract(dot(vP.xz, vec2(-.3, .95)) * .22 + .05 * vn(vP * .15 + 4.)) - .5);
          float scr = .35 * ((1. - smoothstep(.002, .006, sc1)) * smoothstep(.72, .8, vn(vP * .3 + 8.)) + (1. - smoothstep(.002, .005, sc2)) * smoothstep(.75, .82, vn(vP * .25 + 1.)));
          albS = mix(albS, vec3(.13, .13, .135), clamp(scr, 0., 1.) * (1. - fu));
          vec3 F0S = vec3(.04) + .3 * clamp(scr, 0., 1.); float rS = .62 - .2 * clamp(scr, 0., 1.);
          vec3 albM = vec3(.03) * (1. - smoothstep(.2, .5, lx)) + vec3(.018, .02, .026) * smoothstep(.2, .5, lx); vec3 F0M = Ff; float rM = .42;
          float bare = max(bev, melted);
          vec3 al = mix(albS, albM, bare), F0o = mix(F0S, F0M, bare); float ro = mix(rS, rM, bare);
          // the weld metal's ripples: each freezes where the pool's tail stood, a curved front bowed back from the bead's middle (stated: pitch about
          // 1.6 mm on a 6010 root, height about 0.15 mm, the steep side forward), irregular with the hand
          vec3 nn = n;
          if (melted > .01) { float s0 = vP.z + .28 * vP.x * vP.x + 1.2 * vn(vec3(vP.z * .5, 0., 1.)), pch = 1.6, f = fract(s0 / pch);
            float dh = .07 * 6.2832 / pch * cos(6.2832 * (f + .12 * sin(6.2832 * f))) * (.6 + .8 * vn(vec3(floor(s0 / pch), 2., 0.))) * smoothstep(3.2, 2.2, abs(vP.x));
            float e = .06; vec3 q = vP * .5; float l0 = vn(q), lx2 = vn(q + vec3(e * .5, 0., 0.)), lz = vn(q + vec3(0., 0., e * .5));
            vec2 sl = .08 * vec2(lx2 - l0, lz - l0) / e; nn = normalize(n + melted * vec3(-sl.x - dh * .56 * vP.x, 0., -sl.y - dh)); }
          // the slag over it: dark glass, cracked into plates a couple of mm across as it cooled (stated); a few small flakes popped off showing
          // the bright metal (the reference: black glassy lumps with a few silver spots); lumpy, conforming to the ripples; red-brown only in its
          // thinnest slivers at the bead's edges. Glass: blue-black body (stated albedo .025), smooth (roughness .1 to .22), Fresnel F0 .04 (n 1.5),
          // in lumps a mm or two across over the ripples, so it's dark but for glints wherever a lump faces the light. Judged best of four looks
          // (step 9a, 20 Dec: rough grey 3, this 4, satin 2 to 5 mm lumps hiding the ripples 3 (read as liquid)); real slag needs drawing from the
          // engine's own slag layer, its cracks and lumps, not noise (research/parked_rootcause/finished_root.md)
          float cr = vn(vP * vec3(.9, .9, .7) + 5.), crack = 1. - smoothstep(.0, .025, abs(cr - .5));
          float flk = smoothstep(.93, .96, vn(vP * 2.6 + 3.) + .35 * vn(vP * 7.)), cov = (1. - exp(-vS / .02)) * (1. - flk);
          float thin = exp(-vS / .03) * smoothstep(.55, .7, vn(vP * 1.7 + 9.));
          vec3 albG = mix(vec3(.022, .024, .03), vec3(.2, .05, .035), thin) * (.7 + .4 * vn(vP * 4.) + .2 * (vn(vP * 14.) - .5)) * (1. - .6 * crack);
          float rG = .1 + .12 * vn(vP * 2.5) + .5 * crack;
          { float e = .05; vec3 q = vP * .9 + 11.; float g0 = vn(q) + .3 * vn(q * 2.6), gx = vn(q + vec3(e * .9, 0., 0.)) + .3 * vn((q + vec3(e * .9, 0., 0.)) * 2.6), gz = vn(q + vec3(0., 0., e * .9)) + .3 * vn((q + vec3(0., 0., e * .9)) * 2.6);
            nn = normalize(mix(nn, normalize(nn + .3 * vec3(-(gx - g0) / e, 0., -(gz - g0) / e)), cov)); }   // lumps a mm or two across, smooth: glass
          al = mix(al, albG, cov); F0o = mix(F0o, vec3(.04), cov); ro = mix(ro, rG, cov);
          col += shopLit(vP, nn, al, ro, F0o);
        }
        if (uDbg > .5 && uDbg < 2.5) { vec3 l = mix(uArcA, uArcB, .5) - vP; float d = length(l); col = uDbg < 1.5 ? n * .5 + .5 : vec3(max(dot(n, l / d), 0.), d / 20., 0.); }   // checks: 1 normals, 2 light angle and distance, 3 the arc's light only, 4 the metal's own glow only
        if (uDbg > 4.5 && uDbg < 5.5) col = vec3(steelClear(vP, n, mix(uArcA, uArcB, .5)));   // 5: what the steel lets through of the column's middle (white seen, black hidden)
        gl_FragColor = vec4(col, 1.);
      }` });
  const mesh = new THREE.Mesh(geo, steel); mesh.frustumCulled = false; scene.add(mesh); fx.mesh = mesh;
  // ---- M8, the steel's underside (the root's inside), drawn from the engine's zb: seen from inside the pipe with the hood up, by the shop's
  // light (o.shop, lux; a lamp of radius o.lampR mm at fx.lamp, plus o.amb of it coming evenly from the room), and by its own glow while hot.
  // Its look from what the engine says happened there: steel that melted (its bottom's peak temperature past the solidus) is new weld metal,
  // the rest keeps the pipe's own inside, a pale rust and mill scale; on both the oxide film the engine grew (S.oxB, Paidassi's rate) colours
  // it: on bare metal by thin-film interference (Airy's sum, a magnetite film on iron, stated optical constants), over rust by hiding it
  const bPos = new Float32Array(W * H * 3), bT = new Float32Array(W * H), bP = new Float32Array(W * H), bX = new Float32Array(W * H), bH = new Float32Array(W * H);
  const bIdx = []; for (let j = 0; j < H - 1; j++) for (let k = 0; k < W - 1; k++) { const a = j * W + k, b = a + 1, c = a + W, d = c + 1; bIdx.push(a, c, b, b, c, d) }   // wound to face into the pipe (-Y)
  const bGeo = new THREE.BufferGeometry(); bGeo.setIndex(bIdx);
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3)); bGeo.setAttribute('aT', new THREE.BufferAttribute(bT, 1)); bGeo.setAttribute('aP', new THREE.BufferAttribute(bP, 1)); bGeo.setAttribute('aX', new THREE.BufferAttribute(bX, 1)); bGeo.setAttribute('aH', new THREE.BufferAttribute(bH, 1));
  const under = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `
      attribute float aT; attribute float aP; attribute float aX; attribute float aH; varying float vT; varying float vP; varying float vX; varying float vH; varying vec3 vPos; varying vec3 vN;
      void main() { vT = aT; vP = aP; vX = aX; vH = aH; vPos = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: glsl.glow + `uniform vec3 uCam; uniform float uTs; uniform vec3 uEm; uniform float uBsf; uniform float uBrW;` + surfFns + shopLight + `
      varying float vT; varying float vP; varying float vX; varying float vH; varying vec3 vPos; varying vec3 vN;
      // a hemisphere of radius r at c (a spatter ball, or a pit if sunk): its outward slope at point g, and 1 inside it
      vec3 dome(vec2 g, vec2 c, float r) { vec2 d = g - c; float q = dot(d, d); if (q >= r * r) return vec3(0.); float h = sqrt(r * r - q); return vec3(d / max(h, r * .2), 1.); }
      void main() {
        if (vH < .5) discard;                                            // the open gap, or a hole burnt through
        vec3 n = normalize(vN); vec2 g = vPos.xz; float x = max(vX, 0.);
        // the toes wander a little where the drops splashed and wet the steel (stated: the melt line about 0.1 mm either way under the engine's grid)
        float mv = vP + 110. * (vn(vPos * 1.5) - .5) + 50. * (vn(vPos * 5.) - .5), melted = smoothstep(uTs - 30., uTs, mv);
        // the toe: the corner where the bead wet the land, a shallow groove where the coating's slag and soot settle (stated: 0.15 mm wide, dark)
        float toe = exp(-pow((mv - uTs + 15.) / 45., 2.));
        // stated optical constants: iron (Johnson and Christy) and magnetite (its n about 2.4, k 0.45 to 0.6 across the visible)
        vec3 Ff = vec3(film(x, .61, vec2(2.35, .45), vec2(2.95, 3.)), film(x, .55, vec2(2.4, .5), vec2(2.87, 2.95)), film(x, .465, vec2(2.45, .6), vec2(2.6, 2.8)));
        // ---- the pipe's inside: pale rust over mill scale (stated albedo, its colour from the reference's tan), patchy over several mm, grainy,
        // with darker leftover scale in patches; rough and matte
        float pat = .8 + .25 * vn(vPos * .35) + .15 * vn(vPos * 1.9) + .2 * (vn(vPos * 6.) - .5) + .15 * (vn(vPos * 14.) - .5) + .18 * (vn(vPos * 32.) - .5);
        float msc = smoothstep(.66, .8, vn(vPos * .8 + 7.) + .25 * vn(vPos * 3.));
        vec3 rust = mix(vec3(.40, .29, .20), vec3(.16, .14, .13), msc * .3) * pat;
        // the rust goes black where the coating's hydrogen and carbon monoxide reduce it to magnetite (fast above 570 C; stated: black where a spot
        // peaked past about 1250 K, matched to the reference's band, about the bead's width each side, hard-edged), sooner where the rust is thin, so the
        // band's edge is blotchy and ragged
        float Tr = 1250. + 120. * (vn(vPos * .8) - .5) + 60. * (vn(vPos * 4.) - .5), hr = uBsf > 0. ? smoothstep(1250. - uBsf, 1250. + .4 * uBsf, vP + 40. * (vn(vPos * .8) - .5)) : smoothstep(Tr - 40., Tr + 40., vP);
        // (uBsf, K: the reduction runs at a rate rising steeply with temperature, so the band fades over the peak temperatures where it was
        // partly done, about 1,000 to 1,350 K (stated), and its edge is soft as in the reference, not a ruled isotherm)
        vec3 scale = vec3(.022, .026, .034);
        // a used pipe's inside (stated): pits, ragged flakes of scale, and old spatter balls, in each 1 mm square a pit a quarter of the time, in each
        // 1.3 mm square a ball a fifth of the time (0.05 to 0.18 mm, steel under a thin blue film, so they catch the light), and in each 3 mm
        // square a flake a sixth of the time. The pits and balls bend the surface: their slopes go into the normal
        float pit = 0., ball = 0., flk = 0.; vec2 sl = vec2(0.);
        // pits: sizes spread over a decade (0.03 to 0.3 mm, more small than large), ragged, some drawn out into gouges along a random line
        for (int k = 0; k < 2; k++) { float sc = k == 0 ? 1. : 2.6; vec2 G = g / sc, c = floor(G), f = G - c;
          float h1 = hs(vec3(c, 1. + 9. * float(k))), h2 = hs(vec3(c, 2. + 9. * float(k))), h3 = hs(vec3(c, 3. + 9. * float(k))), h4 = hs(vec3(c, 4. + 9. * float(k))), h5 = hs(vec3(c, 5.5 + 9. * float(k)));
          if (h4 < (k == 0 ? .3 : .22)) { float r = (.03 * exp(2.3 * h3 * h3)) / sc * (k == 0 ? 1. : 1.6), an = 6.2832 * h5, el = h5 < .4 ? 1. + 3. * h5 : 1.;
            vec2 d = f - vec2(.2 + .6 * h1, .2 + .6 * h2), u = vec2(cos(an), sin(an)); d = vec2(dot(d, u) / el, dot(d, vec2(-u.y, u.x)));
            r *= .7 + .6 * vn(vec3(g * 9., 1.)); vec3 dm = dome(d, vec2(0.), r); pit = max(pit, dm.z * (.6 + .4 * h3)); sl -= dm.xy * .5; } }
        { vec2 G = g / 1.3, c = floor(G), f = G - c; float h1 = hs(vec3(c, 11.)), h2 = hs(vec3(c, 12.)), h3 = hs(vec3(c, 13.)), h4 = hs(vec3(c, 14.));
          if (h4 < .2) { float r = (.04 + .1 * h3); vec3 dm = dome(f, vec2(.2 + .6 * h1, .2 + .6 * h2), r); ball = dm.z; sl += dm.xy; } }
        { vec2 G = g / 3., c = floor(G), f = G - c; float h1 = hs(vec3(c, 5.)), h2 = hs(vec3(c, 6.)), h3 = hs(vec3(c, 7.)), h4 = hs(vec3(c, 8.));
          float r = (.05 + .07 * h3) * (.6 + .8 * vn(vPos * 4.)); if (h4 < .17) flk = 1. - smoothstep(r * .8, r, length(f - vec2(.2 + .6 * h1, .2 + .6 * h2))); }
        vec3 albB = mix(rust, scale, hr) * (1. - .5 * flk) * (1. - .7 * pit), F0B = vec3(.03); float rB = .8;
        // ---- the weld metal: its own frozen surface under its film (Ff: the thin film's colours), smooth and glossy from the liquid, with uneven
        // lumps from the drops, 1.5 to 3 mm across (stated, under the engine's grid: about 0.06 mm high)
        vec2 rp; { float e = .06; vec3 q = vPos * .45, q2 = vPos * .9;
          float l0 = vn(q) + .5 * vn(q2), lx = vn(q + vec3(e * .45, 0., 0.)) + .5 * vn(q2 + vec3(e * .9, 0., 0.)), lz = vn(q + vec3(0., 0., e * .45)) + .5 * vn(q2 + vec3(0., 0., e * .9));
          rp = .09 * vec2(lx - l0, lz - l0) / e; }
        vec3 albW = vec3(.015), F0W = Ff; float rW = uBrW > 0. ? uBrW : .15;   // uBrW: the frozen bead's roughness (a satin skin of oxide and the inside's scale dust, stated .35)
        // the spatter balls are steel too
        albB = mix(albB, vec3(.02), ball); F0B = mix(F0B, vec3(.25, .3, .4), ball);     // (a thin blue film, as the bead's) rB = mix(rB, .25, ball);
        vec2 slope = mix(sl, rp, melted);
        n = normalize(n + vec3(-slope.x, 0., -slope.y));
        vec3 alb = mix(albB, albW, melted) * (1. - .7 * toe), F0 = mix(F0B, F0W, melted) * (1. - .6 * toe); float rough = mix(rB, rW, melted);
        vec3 col = shopLit(vPos, n, alb, rough, F0) + mix(uEm.y, uEm.x, smoothstep(uTs - 30., uTs + 30., vT)) * glow(vT);
        gl_FragColor = vec4(col, 1.);
      }` });
  U.uBsf = { value: o.bSoft || 0 }; U.uBrW = { value: o.bRough || 0 };   // the underside's scorch fade (K) and the bead's roughness: 0 = the old look
  const bMesh = new THREE.Mesh(bGeo, under); bMesh.frustumCulled = false; scene.add(bMesh); fx.under = bMesh;
  fx.lamp = null;           // where the shop's lamp is (a THREE.Vector3, world mm); none: behind the camera
  fx.far = null;            // inside a pipe, its far open end: { P: THREE.Vector3 (world mm), R: its radius (mm), L: its luminance (cd/m2) }
  // ---- the rod: its coating (lit by the arc), the coating's glowing cup at the end, and the droplet hanging off the core
  const rodMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: glsl.glow + arcLight + `varying vec3 vP; varying vec3 vN;
      float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main(){
        // the coating is pressed flux, not a smooth tube: its shade varies over a fraction of a millimetre
        float alb = .3 * (.55 + .35 * vn(vP * 1.7) + .3 * vn(vP * 5.3));
        // and the last couple of millimetres are red hot from the arc in the cup: about 1250 K at the rim, falling off over 1.5 mm up the rod
        float s = max(dot(vP - uRodA, uRodD), 0.), Tc = 293. + 960. * exp(-s / 1.5);
        gl_FragColor = vec4(arcLit(vP, normalize(vN), alb, .8, .04) + .9 * glow(Tc), 1.); }` });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), rodMat); scene.add(rod);
  const glowMat = T => new THREE.ShaderMaterial({ uniforms: { uGlowT: U.uGlowT, uExpo: U.uExpo, uWB: U.uWB, uT: { value: T } }, side: THREE.DoubleSide, vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position,1.); vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: glsl.glow + `uniform float uT; varying vec3 vN; varying vec3 vV; void main(){ float m = .35 + .4 * pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.); gl_FragColor = vec4(m * glow(uT), 1.); }` });
  const cupMat = glowMat(1800), cup = new THREE.Mesh(new THREE.RingGeometry(.55, 1, 24), cupMat); scene.add(cup);
  const dropMat = glowMat(o.dropT || 2500), drop = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), dropMat); scene.add(drop);
  // ---- the arc: its plasma column as a glowing bell round the line from the tip to where it roots, as narrow as the rod's core up in the coating's
  // cup and widening toward the work (its spread over the surface is drawn on the steel itself). A thin gas glows by how much of it you look through: brightest through its middle, fading to its rim (n.v). It's a
  // real shape in the scene, so the rod and the groove's walls hide what's behind them (that's what leaves the crescent you see past the rod).
  const NS = 32, NT = 10, bellPos = new Float32Array(NS * NT * 3), bellIdx = [];
  for (let t = 0; t < NT - 1; t++) for (let k = 0; k < NS; k++) { const a = t * NS + k, b = t * NS + (k + 1) % NS, c = a + NS, d = b + NS; bellIdx.push(a, b, c, b, d, c) }   // wound so its normals face out: the near wall is the one drawn
  const bellGeo = new THREE.BufferGeometry(); bellGeo.setIndex(bellIdx); bellGeo.setAttribute('position', new THREE.BufferAttribute(bellPos, 3));
  // M2: the column is a glowing gas, brightest on its axis and falling off as a Gaussian across it (sigma a third of the bell's radius, the same
  // width as before), from the coating's cup mouth (inside the cup it's hidden) to where it roots. Each pixel of the bell's near wall shows what
  // its line of sight gathers: the radiance on the axis times exp(-p^2 / 2 sigma^2), p its closest pass to the axis, times how much longer the
  // path through the column is when it's seen end on (1 / sin of the angle to the axis, at most the column's length over its width). So the edge
  // is soft and, through a darker shade, less of it clears the white: the crescent thins.
  // Step 9d (S2, uCm 1, the default): the same line of sight, but what it gathers comes from the column's temperature (colTable below: the
  // channel's radius by Ohm's law, the heat conducted out past it, the plasma's emission at each temperature), so across the column it's the
  // table uCt (log10, 64 steps) of p over the column's outer radius (uR0 at the cup's mouth, uR1 at the root), and end on the path is the column's length over
  // its width as the table sees it (uDe). uCm 0 is the old Gaussian (lab colm=0, for before pictures)
  const bellU = { uL: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uS0: { value: 1 }, uS1: { value: 1 },
    uCm: { value: 1 }, uR0: { value: 1 }, uR1: { value: 1 }, uDe: { value: 1 }, uCt: { value: new Array(64).fill(-12) } };
  const bell = new THREE.Mesh(bellGeo, new THREE.ShaderMaterial({ uniforms: bellU, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, side: THREE.FrontSide,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uL; uniform vec3 uA; uniform vec3 uB; uniform float uS0; uniform float uS1; uniform float uCm; uniform float uR0; uniform float uR1; uniform float uDe; uniform float uCt[64]; varying vec3 vW;
      void main(){ vec3 rd = normalize(vW - cameraPosition), A = uA - cameraPosition, ab = uB - uA; float abl = max(dot(ab, ab), 1e-6);
        float rb = dot(rd, ab), ra = dot(rd, A), aa = dot(A, ab), den = abl - rb * rb, u = clamp(den > 1e-6 ? (ra * rb - aa) / den : 0., 0., 1.);
        vec3 C = A + ab * u; float t = max(dot(C, rd), 0.), p = length(C - rd * t), sg = mix(uS0, uS1, u);
        float sn = sqrt(max(1. - rb * rb / abl, 1e-4));
        if (uCm > .5) {
          float q = p / mix(uR0, uR1, u) * 63.; if (q >= 63.) discard;
          int i0 = int(q); float f = q - float(i0), c0 = -12., c1 = -12.;
          for (int k = 0; k < 64; k++) { if (k == i0) c0 = uCt[k]; if (k == i0 + 1) c1 = uCt[k]; }
          gl_FragColor = vec4(uL * pow(10., mix(c0, c1, f)) * min(1. / sn, sqrt(abl) / uDe), 1.);
        } else gl_FragColor = vec4(uL * exp(-p * p / (2. * sg * sg)) * min(1. / sn, sqrt(abl) / (2.5066 * sg)), 1.); }` }));
  bell.frustumCulled = false; scene.add(bell);
  // the arc's plasma stands above the pool: only the rod and its cup hide it, not the pool's ripples (cut by them, it showed as white ribbons).
  // The steel is drawn first; then the depth is cleared and the rod, its cup and the drop are drawn, and the arc is tested against them alone
  mesh.renderOrder = 0; rod.renderOrder = 1; cup.renderOrder = 2; drop.renderOrder = 2; rod.onBeforeRender = r => r.clearDepth();
  const arcS = [];
  // ---- M4, the spatter (Shad's doc: drops thrown off as orange streaks that cool in flight and stick to the bevel as small balls). The engine
  // flies each drop (S.spk: gravity, the air's drag, cooling by radiation and the air) and sticks it where it lands (S.stuck); this draws them.
  // A flying drop shows as the streak it leaves while the light is gathered: the path it took (back along its velocity, with the same gravity
  // and drag), its temperature along it (the tail hotter, by the drop's own cooling rate), glowing by its emissivity (PK.eps, as the engine
  // cools it). A camera's shutter gathers evenly for o.te seconds, so its streak is even; the eye's response fades (taken as first order, time
  // constant o.te, stated), so what the eye sees is a comet: brightest at the drop, fading behind it as exp(-s / te), drawn back 4 te. The light
  // is kept either way: a point on the streak is covered only while the drop passes, (pi r / 2) / (v te) of the time at the head; a drop
  // narrower than a pixel and a half is widened, its radiance cut to match. And the eye is focused on the arc: a drop nearer or further is
  // out of focus, its light spread over a blur circle o.pupil |Df - D| / Df wide at its own distance D (Df the arc's; the pupil 3 mm, Moon
  // and Spencer's at the tens to hundreds of cd/m2 the eye meters through the lens, stated), so a drop flying out toward the welder blurs
  // and fades and the sharp ones are those near the arc
  const PKf = (typeof WELDPHYS !== 'undefined' && WELDPHYS.PK) || { rhoA: 1.2e-9, Cd: .47, eps: .6, kA: 2.6e-5, nuA: 15 }, SBf = 5.67e-14, G0f = 9810, Ta = 293;
  const SMAX = 4000, SEG = 6, SV = (SEG + 1) * 2;
  const spPos = new Float32Array(SMAX * SV * 3), spT = new Float32Array(SMAX * SV), spK = new Float32Array(SMAX * SV), spM = new Float32Array(SMAX * SV), spU = new Float32Array(SMAX * SV), spIdx = [];
  for (let s = 0; s < SMAX; s++) for (let g = 0; g < SEG; g++) { const a = s * SV + g * 2; spIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  for (let v = 0; v < SMAX * SV; v++) spU[v] = v & 1 ? 1 : -1;
  const spGeo = new THREE.BufferGeometry(); spGeo.setIndex(spIdx);
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3)); spGeo.setAttribute('aT', new THREE.BufferAttribute(spT, 1)); spGeo.setAttribute('aK', new THREE.BufferAttribute(spK, 1)); spGeo.setAttribute('aU', new THREE.BufferAttribute(spU, 1)); spGeo.setAttribute('aM', new THREE.BufferAttribute(spM, 1));
  // added light, depth-tested against the steel (drawn in the opaque list, after the steel and before the rod clears the depth), never hiding anything
  const spMesh = new THREE.Mesh(spGeo, new THREE.ShaderMaterial({ uniforms: { uGlowT: U.uGlowT, uExpo: U.uExpo, uWB: U.uWB, uArcL: U.uArcL }, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    vertexShader: `attribute float aT; attribute float aK; attribute float aU; attribute float aM; varying float vT; varying float vK; varying float vU; varying float vM; void main(){ vT = aT; vK = aK; vU = aU; vM = aM; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // across the streak a rounded profile whose mean is 1 (1.5 (1 - u^2)), so the light across it is the drop's
    fragmentShader: glsl.glow + `uniform vec3 uArcL; varying float vT; varying float vK; varying float vU; varying float vM; void main(){ gl_FragColor = vec4(1.5 * (1. - vU * vU) * (vK * glow(vT) + vM * uArcL), 1.); }` }));
  spMesh.frustumCulled = false; spMesh.renderOrder = .5; scene.add(spMesh);
  // the stuck ones: small balls sitting on the steel (centre .4 r above it), glowing by their own temperature. Spatter freezes under a skin of
  // oxide grown in flight, dull grey-black, so a ball is lit by the arc as the heated oxide on the bevel round it (albedo .06, rough .6, F0 .06;
  // tried as a smooth mirror of the arc, 19 Dec: every ball a white glint, read as glitter). A ball welded on by a patch of radius r / 2 loses its heat into the steel through
  // that patch's spreading resistance, 1 / (4 k a) (k o.kSt, steel's conductivity near red heat, stated), toward the steel's own temperature under
  // it: a 0.3 mm ball goes dark within a few hundredths of a second, one on the hot bevel next to the pool stays lit
  const BMAX = 4000, aTb = new THREE.InstancedBufferAttribute(new Float32Array(BMAX), 1), aWb = new THREE.InstancedBufferAttribute(new Float32Array(BMAX), 1), aXb = new THREE.InstancedBufferAttribute(new Float32Array(BMAX), 1), ballGeo = new THREE.SphereGeometry(1, 16, 10); ballGeo.setAttribute('aT', aTb); ballGeo.setAttribute('aW', aWb); ballGeo.setAttribute('aX', aXb);
  const ball = new THREE.InstancedMesh(ballGeo, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute float aT; attribute float aW; attribute float aX; varying float vT; varying float vW; varying float vX; varying vec3 vP; varying vec3 vN; void main(){ vT = aT; vW = aW; vX = aX; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * transpose(inverse(mat3(instanceMatrix))) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: glsl.glow + arcLight + surfFns + shopLight + `uniform vec3 uEm; varying float vT; varying float vW; varying float vX; varying vec3 vP; varying vec3 vN;
      void main(){ float em = mix(uEm.y, uEm.x, smoothstep(${S.mat.M.Ts.toFixed(1)}, ${S.mat.M.Tl.toFixed(1)}, vT));
        // with the hood up: a ball that froze round on cold steel is dark oxide, matte; one that fused flat into hot bare steel cooled with it
        // and grew the same oxide film as the steel round it (vX, the engine's film there, um^.5 as the steel's), shaded as the steel shader
        // shades bare metal (vW, its fused share)
        float x = max(vX, 0.); vec3 Ff = vec3(film(x, .61, vec2(2.35, .45), vec2(2.95, 3.)), film(x, .55, vec2(2.4, .5), vec2(2.87, 2.95)), film(x, .465, vec2(2.45, .6), vec2(2.6, 2.8)));
        float lx = log(x + 1e-3) / 2.3026; vec3 albM = vec3(.03) * (1. - smoothstep(.2, .5, lx)) + vec3(.018, .02, .026) * smoothstep(.2, .5, lx);
        gl_FragColor = vec4(arcLit(vP, normalize(vN), .06, .6, .06) + em * glow(vT) + (uShopE.g > 0. ? shopLit(vP, normalize(vN), mix(vec3(.035), albM, vW), mix(1., .42, vW), mix(vec3(.02), Ff, vW)) : vec3(0.)), 1.); }` }), BMAX);
  ball.frustumCulled = false; ball.renderOrder = .5; ball.count = 0; scene.add(ball);
  const v2 = new THREE.Vector2(), mB = new THREE.Matrix4(), qB = new THREE.Quaternion(), sB = new THREE.Vector3(), pB = new THREE.Vector3(), UPB = new THREE.Vector3(0, 1, 0);
  const spatter = cam => {
    const L = o.spatter ? S.spk || [] : [], n = Math.min(L.length, SMAX), te = o.te, g = S.g || [0, 0, -1], yR = fx.yRef, eye = o.obs === 'eye';
    renderer.getDrawingBufferSize(v2); const mpp = 2 * Math.tan(cam.fov * Math.PI / 360) / v2.y;     // mm a pixel, a millimetre from the camera
    const arcC = U.uArc.value, aR = U.uArcR.value, arcOn = U.uArcL.value.x > 0 && o.spMirror !== 0; const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, fa = R.root || R.tip, Df = fa ? cam.position.distanceTo(W3(fa[0], fa[1], fa[2])) : 400;
    for (let s = 0; s < n; s++) {
      const k = L[s], p = k.p, v = k.v, vr = Math.hypot(v[0], v[1], v[2]) || 1e-6, r = k.r;
      const fd = .5 * PKf.rhoA * PKf.Cd * Math.PI * r * r * vr / k.m, a0 = g[0] * G0f - fd * v[0], a1 = g[1] * G0f - fd * v[1], a2 = g[2] * G0f - fd * v[2];
      // how fast it was cooling: the engine's own rate over its last step (k.Td, K/s), which has its burning in it (a burning piece holds its
      // heat, so its tail isn't drawn hotter than it was); radiation and the air alone for a drop from an engine without it
      const Re = vr * 2 * r / PKf.nuA, hc = (2 + .6 * Math.sqrt(Re) * .89) * PKf.kA / (2 * r), Tdot = k.Td != null ? -k.Td : (PKf.eps * SBf * (k.T ** 4 - Ta ** 4) + hc * (k.T - Ta)) * 4 * Math.PI * r * r / (k.m * S.mat.cOf(k.T));
      const span = Math.min(eye ? 4 * te : te, k.t), kt = SPAT.keep(r, vr, te);
      for (let gq = 0; gq <= SEG; gq++) {
        const f = gq / SEG, sb = span * (eye ? f * f : f), wt = eye ? Math.exp(-sb / te) : 1, ex = p[0] - v[0] * sb + .5 * a0 * sb * sb, ey = p[1] - v[1] * sb + .5 * a1 * sb * sb, ez = p[2] - v[2] * sb + .5 * a2 * sb * sb;     // (the eye's samples closer together near the head)
        const X = ex, Y = ez, Z = -(ey - yR), tx = v[0] - a0 * sb, ty = v[2] - a2 * sb, tz = -(v[1] - a1 * sb);           // where it was, and its heading then (world)
        const ox = cx - X, oy = cy - Y, oz = cz - Z, D = Math.hypot(ox, oy, oz) || 1;
        let sx = ty * oz - tz * oy, sy = tz * ox - tx * oz, sz = tx * oy - ty * ox; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
        const w = Math.max(Math.hypot(2 * r, o.pupil * Math.abs(Df - D) / Df), 1.5 * D * mpp), hw = w / 2, kw = 2 * r / w, q = s * SV + gq * 2;
        spPos[q * 3] = X - sx * hw; spPos[q * 3 + 1] = Y - sy * hw; spPos[q * 3 + 2] = Z - sz * hw; spPos[q * 3 + 3] = X + sx * hw; spPos[q * 3 + 4] = Y + sy * hw; spPos[q * 3 + 5] = Z + sz * hw;
        spT[q] = spT[q + 1] = Math.max(Ta, Math.min(k.T + Tdot * sb, 3200)); spK[q] = spK[q + 1] = PKf.eps * kt * kw * wt;
        // and the arc mirrored in it: a shiny sphere of radius r sends a mirror's share rho of the irradiance E falling on it out evenly, so it
        // looks like a disc of radiance rho E / (4 pi); E from the arc (radiance uArcL, the area of a sphere of radius aR) at distance d is
        // uArcL pi aR^2 / d^2, so the disc's radiance is rho uArcL aR^2 / (4 d^2). rho: liquid, 1 - its emissivity; frozen under its oxide skin, .06
        // (stated). So a drop just off the arc shines with the arc's own white, and warms to its own orange as it flies out (step 9a, 20 Dec)
        { const dA = Math.hypot(X - arcC.x, Y - arcC.y, Z - arcC.z), rho = spT[q] > S.mat.M.Ts ? 1 - PKf.eps : .06; spM[q] = spM[q + 1] = arcOn ? rho * kt * kw * wt * aR * aR / (4 * (dA * dA + aR * aR)) : 0 } }
    }
    spGeo.setDrawRange(0, n * SEG * 6);
    for (const nm of ['position', 'aT', 'aK', 'aM']) spGeo.attributes[nm].needsUpdate = true;
    // the stuck balls on the drawn steel (not under new weld metal, not melted back into the pool)
    const B = o.spatter ? S.stuck || [] : [], nz = S.nz; let nb = 0;
    for (let s = B.length - 1; s >= 0 && nb < BMAX; s--) {
      const k = B[s], p = k.p, r = k.r; if (Math.abs(p[0]) > o.xHalf) continue;
      const c = S.colAt(p[0], p[1]); if (c < 0) continue;
      const zt = S.zt[c], Tb = S.T[c * nz + nz - 1]; if (zt > p[2] + .5 * r || zt < p[2] - r || Tb >= S.mat.M.Ts) continue;
      if (k.e == null) { k.e = S.mat.eOf(k.T); k.Td = k.T; k.tu = k.t }       // (k.Td the drawn temperature: the engine's k.T stays as it landed)
      if (S.time > k.tu) { const c2 = SPAT.cool(S.mat, r, k.e, Tb, S.time - k.tu, o.kSt); k.e = c2[0]; k.Td = c2[1]; k.tu = S.time }
      if (k.R == null) {     // its shape, once: a cap of the drop's own volume at the contact angle it froze at (SPAT.cap), turned to the surface.
        // Flatter than a half ball (th under 90): a dome of the cap's base radius and height, its middle on the surface (its lower half in the
        // steel); rounder: the cap's own sphere, its centre above the surface. (19 Dec: a flat cap drawn as its big sphere buried in the steel
        // poked out of the next face at the bevel's edges as whole pearls.)
        const th = k.loose ? 170 : SPAT.angle(k.T, k.Tw == null ? Ta : k.Tw, S.mat.M.Ts), cp = SPAT.cap(r, th), nn = k.n || [0, 0, 1];
        k.R = cp[0]; k.h = cp[1]; k.th = th; k.w = Math.min(1, Math.max(0, (110 - th) / 100)); k.nW = new THREE.Vector3(nn[0], nn[2], -nn[1]).normalize() }
      // fused nearly flush (under 45 degrees) it's weld metal in the steel now, under the same oxide, a bump of a few hundredths of a mm: it's
      // drawn as the steel itself once it has cooled to the steel's own temperature, not as a piece of its own (19 Dec: as flat discs on the
      // engine's surface they stood out of the drawn one as coins); while still hotter than the steel it glows as its own small dome
      if (k.th < 45 && k.Td <= Tb + 50) continue;
      qB.setFromUnitVectors(UPB, k.nW); pB.set(p[0], zt, -(p[1] - yR));
      if (k.th <= 90) { const a = k.R * Math.sin(k.th * Math.PI / 180); sB.set(a, k.h, a) } else { pB.addScaledVector(k.nW, k.h - k.R); sB.setScalar(k.R) }
      mB.compose(pB, qB, sB); ball.setMatrixAt(nb, mB); aTb.array[nb] = k.Td; aWb.array[nb] = k.w; aXb.array[nb] = S.oxT ? Math.sqrt(S.oxT[c]) : 0; nb++ }
    ball.count = nb; ball.instanceMatrix.needsUpdate = true; aTb.needsUpdate = true; aWb.needsUpdate = true; aXb.needsUpdate = true;
  };
  // ---- M7, the smoke (Shad's doc: no glow of its own but the flame's, lit only by the arc and the shop; through the lens a faint orange-white
  // haze close to the arc, gone further out). The engine flies the coating's burning gas as parcels (S.smk: buoyant, taking in air, burning),
  // each carrying the fume made that frame (fm) and the soot its flame has made (so), kg. Each is drawn as a soft ball of light facing the eye,
  // a Gaussian sigma b / 2 across (b its radius, mm), added light, depth-tested against the steel like the spatter:
  //  - the flame: its soot glowing by its temperature, (1 - exp(-tau_a)) times a blackbody's light, tau_a = kS so / (2 pi sigma^2) through its
  //    middle (soot's specific extinction 8.7 m2/g, Mulholland and Croarkin 2000, nearly all of it absorption);
  //  - the haze: its fume scattering the arc's and the pool's light toward the eye, omega (1 - exp(-tau_e)) E p(theta), tau_e = kF fm / (2 pi
  //    sigma^2) (iron oxide fume's extinction o.smkK, about 4 m2/g, and its single-scattering albedo o.smkW, 0.5, stated), E the light falling
  //    on it from the arc (its radiance times pi r^2 / d^2, as arcLit takes it) and the pool, p a Henyey-Greenstein phase (o.smkG 0.3:
  //    fume chains of a tenth to a few tenths of a micron throw light somewhat forward; 0.3 with the patchiness 0.5 below fits the real root's
  //    haze, its median brightness against distance from the arc, 0.2 to 0.7 frame heights out, within 2 levels of 255: research/lens_refs.md). Both are taken at each point of the ball's middle plane (the
  //    one facing the eye), so a parcel bigger than its distance to the arc glows on its side toward the arc and fades away from it as 1 / d^2. Fresh fume scatters little: it's born as particles of a few hundredths of a micron, which mostly
  //    absorb (Rayleigh: their scattering per gram goes as their volume) and stick together into chains a few tenths across as it rises, so its
  //    scattering grows from 10% of the aged fume's as 1 - 0.9 exp(-t / o.smkAg), the parcel's age over 0.1 s (stated: so close to the arc,
  //    a few grams of fume a cubic metre, its primary particles collide within milliseconds, but their chains take tenths of a second to grow). And the rod shadows it: light from the arc
  //    going up along the rod is blocked by the rod and its coating (diameter D), so a point within D / 2 of the rod's line, above its tip,
  //    is dark: the arc's light is taken from four points down its column, each judged past the rod and its cup as the steel's is (rodClear),
  //    so the arc burning inside the cup lights the smoke only through the cup's open end. The plume is patchy, not smooth: the concentration
  //    along a line of sight through a turbulent plume wanders by about half its mean or more (Papanicolaou and List 1988 measured about 0.4 on
  //    a plume's axis, more at its edges), drawn as thin sheets and threads (ridged noise, a few across each parcel), o.smkC 0.5 (fitted with the phase above).
  //    Soot's own scattering is small and left out, and so is the
  //    light the smoke takes out of what's behind it (thin: a few per cent).
  // So the haze is brightest right by the arc and fades as 1 / d^2 and as each parcel spreads.
  const KMAX = 8000, kGeo = new THREE.PlaneGeometry(2, 2), mk = (nm, w) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(KMAX * w), w); at.setUsage(THREE.DynamicDrawUsage); kGeo.setAttribute(nm, at); return at };
  // (packed, WebGL's 16 vertex inputs: iM = sigma across, T, seed, age; iK = soot's and fume's depths, sodium's column, mixture fraction; iD = its motion's direction, sigma along)
  const kP = mk('iP', 3), kM = mk('iM', 4), kK = mk('iK', 4), kD = mk('iD', 4); let kSeed = 0;
  const KU = { uSmkW: { value: .5 }, uSmkG: { value: .5 }, uSmkOn: { value: 0 }, uSmkC: { value: 2.5 }, uNaC: { value: new THREE.Vector3() }, uNaG: { value: 6.5e9 }, uZst: { value: .244 }, uTst: { value: 2400 }, uTF: { value: 1900 }, uTa: { value: 293 } };
  const smk = new THREE.InstancedMesh(kGeo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, KU), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 iP; attribute vec4 iM; attribute vec4 iK; attribute vec4 iD; varying float vZ; varying vec2 vU2; varying float vH; varying float vT; varying float vA; varying float vE; varying vec3 vW; varying vec3 vQ; varying float vS; varying float vN;
      void main(){ vec3 Rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        float iS = iM.x, iT = iM.y, iA = iK.x, iE = iK.y, iN = iK.z, iZ = iK.w, iL = iD.w; vec2 iR = iM.zw; vec3 iV = iD.xyz;
        // each parcel is the stretch of the stream that left the arc in its share of time (try 2): a segment iL long (half, on the screen)
        // along its motion, spread by a Gaussian iS across (a capsule), so the parcels join into a stream; its noise stretched along it
        vec2 d = vec2(dot(Rt, iV), dot(Up, iV)); float dl = length(d); d = dl > 1e-4 ? d / dl : vec2(1., 0.); vec2 e = vec2(-d.y, d.x);
        vec2 q = vec2(position.x * (iL / iS + 4.5), position.y * 4.5);
        vU2 = q; vH = iL / iS; vT = iT; vA = iA; vE = iE; vS = iS; vN = iN; vZ = iZ; vW = iP + (Rt * (d.x * q.x + e.x * q.y) + Up * (d.y * q.x + e.y * q.y)) * iS;
        vQ = vec3(q.x * 2.5 / (1. + .5 * vH), q.y * 2.5, iR.y * 4.) + iR.x; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: glsl.glow + arcLight + `uniform float uSmkW; uniform float uSmkG; uniform float uSmkOn; uniform float uSmkC; uniform vec3 uNaC; uniform float uNaG; uniform float uZst; uniform float uTst; uniform float uTF; uniform float uTa; varying float vZ; varying vec2 vU2; varying float vH; varying float vT; varying float vA; varying float vE; varying vec3 vW; varying vec3 vQ; varying float vS; varying float vN;
      float hg(float c){ float g2 = uSmkG * uSmkG; return (1. - g2) / (12.566 * pow(1. + g2 - 2. * uSmkG * c, 1.5)); }
      float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hs(i), hs(i + vec3(1., 0., 0.)), f.x), mix(hs(i + vec3(0., 1., 0.)), hs(i + vec3(1., 1., 0.)), f.x), f.y),
                   mix(mix(hs(i + vec3(0., 0., 1.)), hs(i + vec3(1., 0., 1.)), f.x), mix(hs(i + vec3(0., 1., 1.)), hs(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
      void main(){ vec2 vU = vec2(max(abs(vU2.x) - vH, 0.), vU2.y); float g = exp(-.5 * dot(vU, vU));
        // the plume's patchiness: its fume gathers in thin sheets and threads that the eddies stretch (three octaves of ridged noise, a few
        // across the parcel, evolving with its age), its mean kept
        float fb = 0., a = .5; vec3 q = vQ; for (int i = 0; i < 3; i++) { float r = 1. - abs(2. * vn(q) - 1.); fb += a * r * r * r; a *= .5; q = q * 2.03 + 5.1; }
        float m = clamp(1. + uSmkC * (fb / .22 - 1.), 0., 6.);
        vec3 V = normalize(uCam - vW), c = vec3(0.);
        // the arc's light reaching this point past the rod and its cup (four points down the column, each a quarter of it)
        // (each judged at three depths through the ball along the line of sight, so a shadow's edge in the haze is soft, as in a real volume)
        if (uSmkOn > 0.) for (int i = 0; i < 4; i++) { vec3 C = mix(uArcA, uArcB, (float(i) + .5) / 4.), l = vW - C; float d2 = dot(l, l);
          float vis = (rodClear(vW - V * vS, C) + rodClear(vW, C) + rodClear(vW + V * vS, C)) / 3.;
          c += .25 * vis * uArcL * 3.1416 * uArcR * uArcR / (d2 + uArcR * uArcR) * hg(dot(l, V) / sqrt(d2 + 1e-6)); }
        // and the pool's, a glowing disc facing up
        vec3 l = vW - uPool; float d2 = dot(l, l), dl = sqrt(d2 + 1e-6);
        c += uPoolL * 3.1416 * uPoolR * uPoolR / (d2 + uPoolR * uPoolR) * max(l.y / dl, 0.) * hg(dot(l, V) / dl);
        // the flame's sodium (step 9a(3)): its two D lines. A hot gas gives at each frequency the blackbody's radiance times 1 - exp(-tau)
        // (Kirchhoff), so a uniform layer gives B_nu(T) times the line's equivalent width W, by the curve of growth of a pressure-broadened
        // line: W = S / sqrt(1 + S / (4 gamma)), S = N sigma_int f (N the free atoms a m2 along the sight line, sigma_int = e^2 / (4 eps0 m_e c)
        // = 2.654e-6 m2 Hz, f 0.641 for D2 and 0.320 for D1): linear while thin, 2 sqrt(S gamma) once the line's core is black and only its
        // wings grow. gamma, the lines' half width from collisions in a flame at one atmosphere (uNaG, stated 6.5e9 Hz, a 0.015 nm full
        // width). B_nu at 589.3 nm = 2 h nu^3 / c^2 / (exp(h nu / k T) - 1), h nu / k = 24,415 K.
        // But a laminar flame is not one temperature (try 2): in each parcel (a Gaussian puff) the mixture fraction Z, the share of its gas
        // that came off the coating, is vZ in its middle (from the engine: 2.13 times its gas over all it holds, the middle of a Gaussian of
        // the parcel's volume) and falls off as the puff does. Burke and Schumann's flame sheet sits where Z is stoichiometric (uZst, 0.244:
        // 3.1 kg of air a kg of gas) at the flame's temperature (uTst, the engine's Tad); inside it the gas is cooler toward the fuel's own
        // (uTF, the engine's Tg0), outside it falls to the room's. The sodium came with the fuel, so it goes as Z. Along the sight line (12
        // steps through 3 sigma each side) each layer adds its sodium N, and the radiance grows by that layer's B_nu(T) times the growth it
        // gives W(N), counted from the eye's side (once the core is black, the layers in front set it and those behind add only wings)
        vec3 na = vec3(0.); if (vN > 0.) { float r2 = dot(vU, vU), Nc = 0., Wa = 0., Ls = 0.;
          for (int i = 0; i < 12; i++) { float u = -2.75 + float(i) * .5, e = exp(-.5 * (r2 + u * u)), Z = vZ * e;
            float Tz = Z > uZst ? uTst + (uTF - uTst) * (Z - uZst) / (1. - uZst) : uTa + (uTst - uTa) * Z / uZst;
            Nc += vN * m * e * .19947;     // du 0.5 over sqrt(2 pi)
            float S2 = Nc * 1.701e-6, S1 = Nc * .8493e-6, Wn = S2 / sqrt(1. + S2 / (4. * uNaG)) + S1 / sqrt(1. + S1 / (4. * uNaG));
            Ls += 1.942e-6 / (exp(min(24415. / max(Tz, 300.), 80.)) - 1.) * (Wn - Wa); Wa = Wn; }
          na = uNaC * Ls * uExpo * uWB; }
        gl_FragColor = vec4((1. - exp(-vA * g * m)) * glow(vT) + na + uSmkW * (1. - exp(-vE * g * m)) * c, 1.); }` }), KMAX);
  smk.frustumCulled = false; smk.renderOrder = .6; smk.count = 0; scene.add(smk);
  // ---- the coating's flame from the summed gas (step 9a(3) try 4). Tries 1 to 3 drew each parcel's flame sheet from its own mixture
  // fraction, as if it sat alone in air, so the flame beaded or broke into balls. Real gas from a steady source is one field: the parcels'
  // gas overlaps and adds up, and the flame sheet is one surface round the whole plume. So every parcel's coating gas (f0, kg) and sodium
  // (na) is laid into a 3D grid round the arc as its Gaussian (sigma b / 2, as drawn), and one pass marches each sight line through it:
  //  - the mixture fraction from the summed gas: Z = rho_f / rho, the gas's density from its temperature (the same pressure everywhere:
  //    rho = rho_air Ta / T) and T from Z by Burke and Schumann's sheet (as try 2); solved in closed form on each side of the sheet;
  //  - the sodium's column from the eye, and the D lines' radiance by the curve of growth, each layer adding B_nu(T) times its growth (as try 2);
  //  - the rod (a solid cylinder above its tip) and the steel (a third channel of the grid, 1 inside it) end the sight line.
  // And the camera gathers light over its exposure (te, 1/60 s, as the spatter's streaks): the field is laid down at o.naSub moments back
  // through it (each parcel back along its path, if it had left the arc by then) and each drawn at 1 / naSub of the light, so a flapping
  // flame averages soft. (Averaging the light, not the gas: the glow isn't linear in the gas.) Lab: nafield=0 for the old per-parcel flame.
  const FD = 64, NSUB = Math.max(1, Math.round(o.naSub || 4)), fieldOn = () => o.naField !== false;
  const fGrid = [], fBox = { min: [0, 0, 0], size: [1, 1, 1] }; let fKey = '';
  const fGeo = new THREE.BoxGeometry(1, 1, 1);
  for (let j = 0; j < NSUB; j++) {
    const data = new Float32Array(FD * FD * FD * 4), tex = new THREE.Data3DTexture(data, FD, FD, FD);
    tex.format = THREE.RGBAFormat; tex.type = THREE.FloatType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping; tex.unpackAlignment = 1; tex.needsUpdate = true;
    const FU = { tF: { value: tex }, uGMin: { value: new THREE.Vector3() }, uGSize: { value: new THREE.Vector3(1, 1, 1) }, uGyR: { value: 0 }, uDs: { value: .6 }, uRhoTa: { value: 1.2 * 293 }, uWt: { value: 1 / NSUB }, uJit: { value: j / NSUB } };
    const mesh = new THREE.Mesh(fGeo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, KU, FU), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, side: THREE.BackSide,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp sampler3D; uniform sampler3D tF; uniform vec3 uGMin; uniform vec3 uGSize; uniform float uGyR; uniform float uDs; uniform float uRhoTa; uniform float uWt; uniform float uJit;
        uniform vec3 uCam; uniform vec3 uRodA; uniform vec3 uRodD; uniform float uRodR; uniform float uExpo; uniform vec3 uWB; uniform vec3 uNaC; uniform float uNaG; uniform float uZst; uniform float uTst; uniform float uTF; uniform float uTa; varying vec3 vW;
        void main(){ vec3 O = uCam, V = normalize(vW - uCam);
          // the grid's box in the world (engine x, y, z to world x, z, -(y - yRef))
          vec3 bmin = vec3(uGMin.x, uGMin.z, uGyR - uGMin.y - uGSize.y), bmax = vec3(uGMin.x + uGSize.x, uGMin.z + uGSize.z, uGyR - uGMin.y);
          vec3 iv = 1. / V, ta = (bmin - O) * iv, tb = (bmax - O) * iv, tn = min(ta, tb), tx = max(ta, tb);
          float t0 = max(max(max(tn.x, tn.y), tn.z), 0.), t1 = min(min(tx.x, tx.y), tx.z);
          // the rod: a solid cylinder up from its cup's mouth
          { vec3 w = O - uRodA, Vp = V - dot(V, uRodD) * uRodD, wp = w - dot(w, uRodD) * uRodD; float a = dot(Vp, Vp), b = 2. * dot(wp, Vp), c = dot(wp, wp) - uRodR * uRodR, D = b * b - 4. * a * c;
            if (D > 0. && a > 1e-9) { float th = (-b - sqrt(D)) / (2. * a); if (th > 0. && dot(w + V * th, uRodD) > 0.) t1 = min(t1, th); } }
          if (t1 <= t0) discard;
          float Nc = 0., Wa = 0., Ls = 0., t = t0 + uDs * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uJit * 7.3) * 43758.5453);
          float kR = (uTF - uTst) / (1. - uZst);
          for (int i = 0; i < 400; i++) { if (t >= t1) break; vec3 P = O + V * t, e = vec3(P.x, uGyR - P.z, P.y); vec4 f = texture(tF, (e - uGMin) / uGSize);
            if (f.b > .5) break;                    // into the steel
            float a = max(f.r, 0.) / uRhoTa, Z, Tz;
            if (a < uZst / uTst) { Z = a * uTa / (1. - a * (uTst - uTa) / uZst); Tz = uTa + (uTst - uTa) * Z / uZst; }
            else { Z = min(1., a * (uTst - kR * uZst) / (1. - a * kR)); Tz = uTst + kR * (Z - uZst); }
            Nc += max(f.g, 0.) * 1e20 * uDs * 1e-3;  // free sodium atoms a m2 so far from the eye
            float S2 = Nc * 1.701e-6, S1 = Nc * .8493e-6, Wn = S2 / sqrt(1. + S2 / (4. * uNaG)) + S1 / sqrt(1. + S1 / (4. * uNaG));
            Ls += 1.942e-6 / (exp(min(24415. / max(Tz, 300.), 80.)) - 1.) * (Wn - Wa); Wa = Wn; t += uDs; }
          gl_FragColor = vec4(uNaC * Ls * uExpo * uWB * uWt, 1.); }` }));
    mesh.frustumCulled = false; mesh.renderOrder = .61; mesh.visible = false; scene.add(mesh); fGrid.push({ data, tex, mesh, FU });
  }
  // lay the field down (once per engine moment; the scene is drawn several times a frame)
  const fieldBuild = (L, NA) => {
    const key = S.time + ':' + L.length; if (key === fKey) return; fKey = key;
    const a = R.root || R.tip, te = o.te || 1 / 60, SPL = [], PKw = (typeof WELDPHYS !== 'undefined' && WELDPHYS.PK) || {};
    for (let j = 0; j < NSUB; j++) SPL.push([]);
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    if (a) for (const k of L) { if (k.hold > 1e-9 || !(k.f0 > 0)) continue; const s = Math.max(.3, k.b / 2);
      if (2.128 * k.f0 / k.m < 2e-3) continue;       // too thin with air to change anything near the flame
      for (let j = 0; j < NSUB; j++) { const tau = (j + .5) / NSUB * te; if (tau > k.t) break;
        const p = [k.p[0] - k.v[0] * tau, k.p[1] - k.v[1] * tau, k.p[2] - k.v[2] * tau];
        if (Math.abs(p[0] - a[0]) > 60 || Math.abs(p[1] - a[1]) > 60 || Math.abs(p[2] - a[2]) > 60) continue;
        SPL[j].push(p, s, k.f0, k.na || 0);
        for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c] - 3 * s); hi[c] = Math.max(hi[c], p[c] + 3 * s) } } }
    if (!(hi[0] > lo[0])) { for (const g of fGrid) g.mesh.visible = false; return }
    for (let c = 0; c < 3; c++) { lo[c] = Math.max(lo[c], a[c] - 60); hi[c] = Math.min(hi[c], a[c] + 60) }
    const h = [0, 1, 2].map(c => (hi[c] - lo[c]) / FD), N3 = FD * FD * FD;
    // the steel in the box: inside the joint's window its columns (open over the gap), beyond it the pipe's wall curving away
    const steel = new Uint8Array(N3), PKR = PKw.R || 109.5, wall = S.o.t;
    for (let iy = 0; iy < FD; iy++) { const y = lo[1] + (iy + .5) * h[1];
      for (let ix = 0; ix < FD; ix++) { const x = lo[0] + (ix + .5) * h[0], c = S.colAt(x, y); let zt, zb;
        if (c >= 0) { zt = S.zt[c]; zb = S.zb[c]; if (zt - zb <= 1e-9) continue } else { const off = y - (S.ya == null ? 0 : S.ya); zt = wall - off * off / (2 * PKR); zb = zt - wall }
        for (let iz = 0; iz < FD; iz++) { const z = lo[2] + (iz + .5) * h[2]; if (z < zt && z > zb) steel[(iz * FD + iy) * FD + ix] = 1 } } }
    const wx = new Float32Array(FD), wy = new Float32Array(FD), wz = new Float32Array(FD);
    for (let j = 0; j < NSUB; j++) { const g = fGrid[j], D4 = g.data, sp = SPL[j]; D4.fill(0);
      if (o.naSteel !== false) for (let q = 0; q < N3; q++) D4[q * 4 + 2] = steel[q];     // (lab nasteel=0: the steel doesn't end the sight lines, a check)
      for (let i = 0; i < sp.length; i += 4) { const p = sp[i], s = sp[i + 1], A = 1e9 / (15.7496 * s * s * s), fr = sp[i + 2] * A, nr = NA * sp[i + 3] * A / 1e20;
        const rg = [0, 1, 2].map(c => [Math.max(0, Math.floor((p[c] - 3 * s - lo[c]) / h[c])), Math.min(FD - 1, Math.ceil((p[c] + 3 * s - lo[c]) / h[c]))]);
        const wf = (w, c) => { for (let m = rg[c][0]; m <= rg[c][1]; m++) { const d = (lo[c] + (m + .5) * h[c] - p[c]) / s; w[m] = Math.exp(-.5 * d * d) } };
        wf(wx, 0); wf(wy, 1); wf(wz, 2);
        for (let iz = rg[2][0]; iz <= rg[2][1]; iz++) for (let iy = rg[1][0]; iy <= rg[1][1]; iy++) { const wyz = wy[iy] * wz[iz]; if (wyz < 1e-4) continue; const b = (iz * FD + iy) * FD;
          for (let ix = rg[0][0]; ix <= rg[0][1]; ix++) { const w = wx[ix] * wyz, q = (b + ix) * 4; D4[q] += fr * w; D4[q + 1] += nr * w } } }
      g.tex.needsUpdate = true;
      const yR = fx.yRef; g.FU.uGMin.value.set(lo[0], lo[1], lo[2]); g.FU.uGSize.value.set(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); g.FU.uGyR.value = yR;
      g.FU.uDs.value = Math.min(1, Math.max(.4, .5 * (h[0] + h[1] + h[2]) / 3)); g.FU.uRhoTa.value = (PKw.rhoA || 1.2e-9) * 1e9 * ((S.o && S.o.T0) || 293);
      g.mesh.position.set((lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2, -((lo[1] + hi[1]) / 2 - yR)); g.mesh.scale.set(hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]); g.mesh.visible = true }
    fx.flameBox = { lo, hi, h, splats: SPL.map(l => l.length / 4) } };
  // a probe (numbers, no drawing): march one sight line from the eye through the world point P as the shader does (trilinear, the same
  // closure and curve of growth, the rod left out), averaged over the moments; returns the picture's linear rgb there (1 = white), the
  // hottest T met, the sodium column (atoms/m2) and the most fuel (kg/m3)
  fx.flameProbe = (P, eye) => { const B = fx.flameBox; if (!B) return null; const { lo, hi, h } = B, V = P.clone().sub(eye).normalize(), out = { rgb: [0, 0, 0], Tmax: 0, N: 0, rf: 0 };
    const PKw = (typeof WELDPHYS !== 'undefined' && WELDPHYS.PK) || {}, rTa = (PKw.rhoA || 1.2e-9) * 1e9 * ((S.o && S.o.T0) || 293), Zst = KU.uZst.value, Tst = KU.uTst.value, TF = KU.uTF.value, Ta = KU.uTa.value, gam = KU.uNaG.value, kR = (TF - Tst) / (1 - Zst);
    const smp = (D4, e) => { const u = [0, 1, 2].map(c => (e[c] - lo[c]) / h[c] - .5); if (u.some(v => v < 0 || v > FD - 1)) return [0, 0, 0];
      const i0 = u.map(Math.floor), f = u.map((v, c) => v - i0[c]), r = [0, 0, 0];
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const ix = Math.min(FD - 1, i0[0] + dx), iy = Math.min(FD - 1, i0[1] + dy), iz = Math.min(FD - 1, i0[2] + dz), w = (dx ? f[0] : 1 - f[0]) * (dy ? f[1] : 1 - f[1]) * (dz ? f[2] : 1 - f[2]), q = ((iz * FD + iy) * FD + ix) * 4;
        for (let c = 0; c < 3; c++) r[c] += w * D4[q + c] } return r };
    const ds = .5;
    for (const g of fGrid) { if (!g.mesh.visible) continue; let Nc = 0, Wa = 0, Ls = 0;
      for (let t = -80; t <= 80; t += ds) { const X = P.clone().addScaledVector(V, t), e = [X.x, fx.yRef - X.z, X.y], f = smp(g.data, e); if (f[2] > .5 && t > 0) break;
        const a = Math.max(f[0], 0) / rTa; let Z, Tz; if (a < Zst / Tst) { Z = a * Ta / (1 - a * (Tst - Ta) / Zst); Tz = Ta + (Tst - Ta) * Z / Zst } else { Z = Math.min(1, a * (Tst - kR * Zst) / (1 - a * kR)); Tz = Tst + kR * (Z - Zst) }
        Nc += Math.max(f[1], 0) * 1e20 * ds * 1e-3; const S2 = Nc * 1.701e-6, S1 = Nc * .8493e-6, Wn = S2 / Math.sqrt(1 + S2 / (4 * gam)) + S1 / Math.sqrt(1 + S1 / (4 * gam));
        Ls += 1.942e-6 / (Math.exp(Math.min(24415 / Math.max(Tz, 300), 80)) - 1) * (Wn - Wa); Wa = Wn; out.Tmax = Math.max(out.Tmax, Tz); out.rf = Math.max(out.rf, f[0]) }
      const k = Ls * U.uExpo.value / NSUB; out.rgb = out.rgb.map((v, c) => v + k * KU.uNaC.value.getComponent(c) * U.uWB.value.getComponent(c)); out.N += Nc / NSUB }
    return out };
  const smoke = (cam, on) => {
    const L = o.smoke === false ? [] : S.smk || [], yR = fx.yRef, KS = 8.7e9, KF = (o.smkK || 4) * 1e9, ag = o.smkAg || .1;
    KU.uSmkW.value = o.smkW == null ? .5 : o.smkW; KU.uSmkG.value = o.smkG == null ? .3 : o.smkG; KU.uSmkOn.value = on ? 1 : 0; KU.uSmkC.value = o.smkC == null ? .5 : o.smkC;
    // sodium's D lines through the lens, as this observer sees them; naFree: the share of the flame's sodium that is free atoms (stated 0.5:
    // in the hot burnt gas some is held as NaOH by the steam, a little ionised), na=0 to leave the flame's sodium out
    const nc = SPEC.line(589.3, tau, o.obs !== 'eye'), NA = (o.na === false ? 0 : 1) * (o.naFree == null ? .5 : o.naFree) * 6.02214e23 / .02299;
    KU.uNaC.value.set(nc[0], nc[1], nc[2]); KU.uNaG.value = o.naG || 6.5e9;
    const fOn = fieldOn() && NA > 0; if (fOn) fieldBuild(L, NA); else for (const g of fGrid) g.mesh.visible = false;
    const PKe = (typeof WELDPHYS !== 'undefined' && WELDPHYS.PK) || {}; KU.uTst.value = PKe.Tad || 2400; KU.uTF.value = PKe.Tg0 || 1900; KU.uZst.value = 1 / (1 + (PKe.air || 3.1));
    let n = 0;
    const cp = cam.position;
    for (let q = 0; q < L.length && n < KMAX; q++) { const k = L[q], s0 = Math.max(.3, k.b / 2);
      // the parcel as a stretch of the stream (try 2): it left the arc over te (5 ms), so it spans its speed times that, Ls, along its
      // motion: a segment Ls long spread by a Gaussian sg across (a capsule). It holds the same Gaussian volume as the round one,
      // 2 pi sg^2 (sqrt(2 pi) sg + Ls) = (2 pi)^1.5 s0^3 (solved by Newton), so its middle's mixture fraction is the engine's; seen at an
      // angle its length foreshortens (sl, half of it on the screen), and ar is the area it covers, for the depths through its middle
      const vw = [k.v[0], k.v[2], -k.v[1]], vm = Math.hypot(vw[0], vw[1], vw[2]) || 1, Ls = vm * (k.te || 5e-3), s3 = 15.7496 * s0 * s0 * s0; let sg = s0;
      for (let it = 0; it < 6; it++) { const f = 6.2832 * sg * sg * (2.5066 * sg + Ls) - s3, df = 6.2832 * (3 * 2.5066 * sg * sg + 2 * sg * Ls); sg = Math.max(.05, sg - f / df) }
      const ex = cp.x - k.p[0], ey = cp.y - k.p[2], ez = cp.z + (k.p[1] - yR), em = Math.hypot(ex, ey, ez) || 1, cv = (vw[0] * ex + vw[1] * ey + vw[2] * ez) / (vm * em);
      const Lp = Ls * Math.sqrt(Math.max(0, 1 - cv * cv)), sl = Lp / 2, ar = 2 * Math.PI * sg * sg + 2.5066 * sg * Lp;
      const tA = KS * (k.so || 0) / ar, tE = KF * (k.fm || 0) / ar * (1 - (1 - (o.smkY == null ? .1 : o.smkY)) * Math.exp(-k.t / ag)); if (tA < 1e-5 && tE < 1e-5 && !(k.na > 0 && NA > 0 && !fOn)) continue;
      if (k.sd == null) k.sd = (kSeed++ * 37.17) % 97;
      kP.array[n * 3] = k.p[0]; kP.array[n * 3 + 1] = k.p[2]; kP.array[n * 3 + 2] = -(k.p[1] - yR);
      kM.array[n * 4] = sg; kM.array[n * 4 + 1] = k.T; kM.array[n * 4 + 2] = k.sd; kM.array[n * 4 + 3] = k.t;
      // free sodium atoms a m2 through the middle; the mixture fraction there
      kK.array[n * 4] = tA; kK.array[n * 4 + 1] = tE; kK.array[n * 4 + 2] = fOn ? 0 : NA * (k.na || 0) / (ar * 1e-6); kK.array[n * 4 + 3] = Math.min(1, 2.128 * (k.f0 || 0) / k.m);
      kD.array[n * 4] = vw[0] / vm; kD.array[n * 4 + 1] = vw[1] / vm; kD.array[n * 4 + 2] = vw[2] / vm; kD.array[n * 4 + 3] = sl; n++ }
    smk.count = n; for (const at of [kP, kM, kK, kD]) at.needsUpdate = true;
  };
  fx.smokeOn = () => smk.count;
  // the arc's radiance at this exposure (linear sRGB, display units: 1 is the eye's white), at Iref amps; scaled by the current in update
  const arcL = () => { const e = expo(); return SPEC.arcT(o.Tcol, o.LB, tau).map((v, k) => v * e * wbNow[k]) };
  const Larc = arcL();
  fx.parts = { rod, cup, drop, bell, U };
  fx.SPEC = SPEC; fx.arcCd = () => SPEC.arc(o.Tcol, o.LB);
  const setLw = v => { lw = v; U.uExpo.value = expo(); const L = arcL(); for (let i = 0; i < 3; i++) Larc[i] = L[i] };
  // the lens's shade, and the white: a number fixes it, 'auto' lets the observer meter the puddle (and an observer: 'camera' or 'eye')
  fx.setExposure = (shade, w, obs) => { if (obs && obs !== o.obs) { o.obs = obs; retint() } if (shade === o.shade && w === o.lw) return; o.shade = shade; o.lw = w; retint(); if (typeof w === 'number') setLw(w); else setLw(lw) };
  // the eye adapting to what it sees round the arc (o.meter 'view'): La, cd/m2 through the lens, measured off the drawn picture (composer's
  // C.meter, times the white it was drawn with). The white follows it, over tau seconds with dt, at once without
  fx.meterView = (LaView, dt) => { fx.LaView = LaView; if (typeof o.lw === 'number') return; const want = whiteFor(fx.obs(), LaView);
    setLw(dt > 0 && o.tau > 0 ? lw * Math.pow(want / lw, 1 - Math.exp(-dt / o.tau)) : want) };
  // a camera's white from its own meter (composer's C.meterCam, step 9c): at once, or over tau seconds with dt; never under the camera's limit
  // (L0 / key: past it the camera can open no further)
  fx.meterWhite = (want, dt) => { if (typeof o.lw === 'number') return; const ob = fx.obs(); want = Math.max(want, (ob.L0 || 0) / ob.key);
    setLw(dt > 0 && o.tau > 0 ? lw * Math.pow(want / lw, 1 - Math.exp(-dt / o.tau)) : want) };
  fx.setTint = name => { o.tint = name || 'true'; retint(); setLw(lw) };
  const hs = new Float32Array(W * H), ht = new Float32Array(W * H);
  const smoothLiquid = sg => {
    const nr = geo.attributes.normal.array, xs = k => S.xc[ii[k]], ys = j => S.yOfRow(j), R2 = 2 * sg * sg;
    let any = false; for (let q = 0; q < W * H; q++) if (aL[q] > 0) { any = true; break } if (!any) return;
    for (let q = 0; q < W * H; q++) hs[q] = pos[q * 3 + 1];
    for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { let sw = 0, sh = 0;            // across
      for (let m = Math.max(0, k - 4); m <= Math.min(W - 1, k + 4); m++) { const dx = xs(m) - xs(k), w = Math.exp(-dx * dx / R2); sw += w; sh += w * hs[j * W + m] } ht[j * W + k] = sh / sw }
    for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { let sw = 0, sh = 0;            // along
      for (let m = Math.max(0, j - 4); m <= Math.min(H - 1, j + 4); m++) { const dy = ys(m) - ys(j), w = Math.exp(-dy * dy / R2); sw += w; sh += w * ht[m * W + k] } hs[j * W + k] = sh / sw }
    for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { const q = j * W + k, wl = Math.min(1, Math.max(0, aL[q])); if (wl <= 0) continue;
      const k0 = Math.max(0, k - 1), k1 = Math.min(W - 1, k + 1), j0 = Math.max(0, j - 1), j1 = Math.min(H - 1, j + 1);
      const gx = (hs[j * W + k1] - hs[j * W + k0]) / (xs(k1) - xs(k0) || 1), gy = (hs[j1 * W + k] - hs[j0 * W + k]) / (ys(j1) - ys(j0) || 1);
      let nx = -gx, ny = 1, nz = gy; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;          // world: x across, y up, z = -(engine y)
      const sgn = nr[q * 3 + 1] < 0 ? -1 : 1, w = wl * wl * (3 - 2 * wl);
      let ax = nr[q * 3] * (1 - w) + sgn * nx * w, ay = nr[q * 3 + 1] * (1 - w) + sgn * ny * w, az = nr[q * 3 + 2] * (1 - w) + sgn * nz * w; const al = Math.hypot(ax, ay, az) || 1;
      nr[q * 3] = ax / al; nr[q * 3 + 1] = ay / al; nr[q * 3 + 2] = az / al }
    geo.attributes.normal.needsUpdate = true };
  const W3 = (x, y, z) => new THREE.Vector3(x, z, -(y - fx.yRef));            // engine (x across, y along, z out) to world
  fx.world = W3;
  fx.setRod = r => { R = r };   // a new rod (the round's rod change, lab round=1)
  // ---- step 9c try 2: the arc's plasma leaving the coating's cup (research/parked_rootcause/light_lens_pool.md, "Try 2"). On a drag root the
  // cup's rim rides a fraction of a mm over the steel, so the column burns inside the cup and a camera sees the plasma that leaves it: the
  // coating's gas, heated by the arc, out through the slot between the rim and the steel and along the steel as a thin layer. All round the
  // rim it leaves at one speed (one pressure in the cup), u = mdot / (rho A), A the slot's area (its height h round the rim), so a layer of
  // thickness h carries rho u h. Crossing it, the heat goes out to the steel on one side and the air it meets on the other (the slowest mode
  // of a layer cooled on both faces, decay rate pi^2 alpha / h^2), so along it rho cp u h dT/ds = -pi^2 k (T - Tw) / h, and the distance to
  // fall from T0 to T is s = (mdot / (pi^2 A)) h^2 G(T), G(T) the integral of (cp / k) dT' / (T' - Tw) from T to T0: the gas's own
  // properties, not its density. Spreading out radially the layer thins as R / r, folded into the distance s' the shader uses. Its glow is
  // the plasma's emission coefficient at T over the column's (PJ.lgE), through the layer's thickness, over the bright core's width
  const PJ = {
    // cp / k (s m / kg) against T: hydrogen's at 1 atm (cp Murphy's, k Chen and Wang's, both from Chen and Wang 2011, IEPC-2011-152, figs 4
    // and 13a, read off the graphs). The coating's gas is 40% hydrogen by volume but mostly CO by mass, whose tables we haven't found;
    // hydrogen has the most heat per kg of any gas, so this is the slow-cooling bound: the glow reaches as far as it can
    Tk: [3000, 3800, 5000, 7000, 10000, 12000, 15000], cpk: [13300, 13800, 10300, 8300, 10800, 16600, 44400],
    // the emission coefficient, log10 W / (m3 sr), against T: an arc gas with 10% iron vapour, seen through 1 mm (Wang, Cressault et al.
    // 2022, Materials 15:6415, figs 3b and 4, read off the graphs: 5 kK 2e7, 7 kK 5e8, 10 kK 2.4e9, 15 kK 1.7e10; 12 kK between). Why 10%:
    // the rod's fume (the engine's, AP-42's 25.6 g a kg for a 6010) boils off as iron vapour at about half the coating gas's mass, some 10 to
    // 15% of the moles. Under 5 kK it falls as iron's excited levels empty, exp(-E / kT) with E fitted to 5 and 7 kK (4.9 eV)
    Te: [3000, 4000, 5000, 7000, 10000, 12000, 15000], lgE: [4.04, 6.08, 7.30, 8.70, 9.38, 9.72, 10.23],
    // the column's temperature that the arc's radiance (Okuno's) stands for, and where the gas starts out: Glickstein (1976, Welding Journal
    // 55, 222s) measured a 100 A, 2 mm TIG arc, much this one's size: 11,000 K near the narrow end, 8,000 K near the other; the middle taken.
    // Tw: the steel under the gas, about the liquid's surface (stated)
    Tc: 10000, Tw: 2000
  };
  const lerpT = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let k = 1; k < xs.length; k++) if (x <= xs[k]) return ys[k - 1] + (ys[k] - ys[k - 1]) * (x - xs[k - 1]) / (xs[k] - xs[k - 1]); return ys[ys.length - 1] };
  // Gc(T): the integral of (cp / k) dT' / (T' - Tw) from T up to Tc, every 10 K, and the emission there over the column's (log10)
  const jetG = (() => { const lc = lerpT(PJ.Te, PJ.lgE, PJ.Tc), Ts = [PJ.Tc], Gs = [0], Ls = [0]; let G = 0;
    for (let T = PJ.Tc; T > PJ.Tw + 310; T -= 10) { G += lerpT(PJ.Tk, PJ.cpk, T - 5) * 10 / (T - 5 - PJ.Tw); Ts.push(T - 10); Gs.push(G); Ls.push(lerpT(PJ.Te, PJ.lgE, T - 10) - lc) }
    return { Ts, Gs, Ls } })();
  // the table: from the column's edge (r0, the bright core's radius) the gas spreads out under the cup between the pool and the coating, a
  // layer as thick as the arc is long, so by the rim it has used up Gu = pi^3 (R^2 - r0^2) / (mdot La) (the same balance in the radial
  // flow: rho u = mdot / (2 pi r La)); past the rim, g more. The radiance kept (log10, over the column's) against g, 32 steps up to where
  // it's a millionth
  const jetTable = Gu => { const { Gs, Ls, Ts } = jetG, Gend = Gs[Gs.length - 1]; let kk = Ls.findIndex(v => v < -6); const Gm = kk > 0 ? Gs[kk] : Gend;
    const gMax = Math.max(1, Gm - Gu), e = new Array(32); for (let k = 0; k < 32; k++) { const G = Gu + gMax * k / 31; e[k] = G > Gend ? -12 : lerpT(Gs, Ls, G) }
    return { gMax, e, T0: lerpT(Gs, Ts, Gu) } };
  fx.jetG = jetG; fx.jetTable = jetTable;
  // ---- step 9d (S2): the arc's column, its light from its temperature in place of a tuned Gaussian (research/parked_rootcause/light_lens_pool.md,
  // "Step 9d"). Elenbaas and Heller's channel model: the current flows in a channel where the plasma conducts, at about the column's
  // temperature (PJ.Tc), so Ohm's law over it, I = pi Rc^2 sigma E, gives its radius from the engine's own field E (R.Ea, V/mm) and current.
  // Outside it nothing conducts, and the column's heat (E I a metre) is carried out by conduction across each radius r:
  // kappa(T) dT/dr = -E I / (2 pi r). Radiation and the coating's gas carry some of it too (taken as none: the steepest edge this model
  // gives). Each line of sight past the axis at p then gathers the plasma's emission (PJ.lgE) along it (Abel's integral), kept as a table
  // of p over the outer radius Rm (where the emission is a millionth of the axis's), over its value through the axis
  const COLM = {
    // electrical conductivity at PJ.Tc (10 kK), S/m: hydrogen 2,224 (Grier 1966, NASA TN D-3186, its 1 atm table); half CO2, half H2 about
    // 2,800 (Tanaka et al. 2006, IEEJ Trans. PE 126(1):80, fig. 15, off the graph); CO2 with 1% iron about 3,500 (Methong et al. 2017,
    // QJJWS 35(2):103s, fig. 6). The coating's gas is about 40% hydrogen by volume, the rest mostly CO (no table found): 2,500 taken
    sig: 2500,
    // thermal conductivity, W/(m K), against T: hydrogen's, the gas that carries heat best (so this is the softest edge the
    // model gives; the coating's CO and CO2 conduct less: half CO2, half H2 about 1.1 to 2.7 from 5 to 8 kK, Tanaka et al. 2006, fig. 17). From 6 kK
    // up Grier's printed 1 atm table (NASA TN D-3186, atomic hydrogen); under it, where the molecules splitting add their own peak, Boulos's
    // data off the graph in Mauer and Vassen 2025 (Sci. Rep., fig. 4): 7 at 3 kK, 16.6 at 3.7 kK, 14 at 4 kK, 3.3 at 5 kK
    Tk: [3000, 3700, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000], kap: [7, 16.6, 14, 3.3, 2.04, 2.39, 2.82, 3.90, 4.87, 5.65]
  };
  const colTable = (I, Ea) => {
    const E = Ea * 1e3, Rc = Math.sqrt(I / (Math.PI * COLM.sig * E)) * 1e3, lc = lerpT(PJ.Te, PJ.lgE, PJ.Tc);
    // T(r) out from the channel's edge in steps of 2 microns, down to the table's floor (3,000 K)
    const rs = [0, Rc], Tr = [PJ.Tc, PJ.Tc]; let r = Rc, T = PJ.Tc;
    while (T > PJ.Te[0] && r < Rc + 20) { const dr = .002, g = E * I / (2 * Math.PI * r * 1e-3 * lerpT(COLM.Tk, COLM.kap, T)); T -= g * dr * 1e-3; r += dr; rs.push(r); Tr.push(T) }
    const lgAt = rr => rr >= r ? -99 : lerpT(PJ.Te, PJ.lgE, lerpT(rs, Tr, rr)) - lc;
    let Rm = Rc; for (let k = 0; k < rs.length; k++) if (lerpT(PJ.Te, PJ.lgE, Tr[k]) - lc > -6) Rm = rs[k];
    // the chord integral at each p (in mm, the axis's emission as 1), 400 steps along the half chord; the table holds its log10 over the axis's
    const chord = p => { const h = Math.sqrt(Math.max(0, Rm * Rm - p * p)); let s = 0; for (let k = 0; k < 400; k++) { const x = (k + .5) / 400 * h; s += Math.pow(10, lgAt(Math.hypot(p, x))) } return 2 * s * h / 400 };
    const c0 = chord(0), t = new Array(64); for (let q = 0; q < 64; q++) t[q] = q === 63 ? -12 : Math.max(-12, Math.log10(Math.max(1e-30, chord(Rm * q / 63) / c0)));
    return { Rc, Rm, De: c0, t, rs, Tr } };
  // cached by the current to the amp and the field
  const colCache = new Map(), colFor = (I, Ea) => { const key = Math.round(I) + '@' + Ea; let c = colCache.get(key); if (!c) { c = colTable(Math.max(5, Math.round(I)), Ea); colCache.set(key, c) } return c };
  fx.colTable = colTable;
  // the slot: the rim's height over the steel at 36 points round it (the engine's surface under each, slag on top), and the gas's flow
  const jetSet = (rim, up, Rr) => {
    if (o.jet === 0 || !(R.arcOn > 0)) { U.uJet.value.x = 0; return }
    const a = up.clone().normalize(), e1 = new THREE.Vector3(1, 0, 0).cross(a); if (e1.lengthSq() < 1e-6) e1.set(0, 0, 1).cross(a); e1.normalize(); const e2 = a.clone().cross(e1);
    let A = 0; const hs36 = [];
    for (let k = 0; k < 36; k++) { const ph = k / 36 * 2 * Math.PI, Q = rim.clone().addScaledVector(e1, Math.cos(ph) * Rr).addScaledVector(e2, Math.sin(ph) * Rr);
      const x = Q.x, y = fx.yRef - Q.z, j = Math.floor((y - S.Y0) / S.dy); let i = 0, bb = 1e9; for (let q = 0; q < S.nx; q++) { const dd = Math.abs(S.xc[q] - x); if (dd < bb) { bb = dd; i = q } }
      let h = 0; if (j >= 0 && j < S.ny) { const c = j * S.nx + i, th = S.zt[c] - S.zb[c], z = th > .005 ? S.zt[c] + (S.sl ? S.sl[c] / (S.wx[i] * S.dy) : 0) : -1e9; h = Math.min(Math.max(0, Q.y - z), 6) }   // the vertical gap (a little more than the shortest, on the bevel walls; an open gap below counted as 6 mm)
      hs36.push(h); A += h * Rr * 2 * Math.PI / 36 }
    const mdot = R.gasM / R.arcOn, r0 = U.uArcR.value, La = Math.max(.5, R.La || 1.6), Gu = Math.pow(Math.PI, 3) * Math.max(0, Rr * Rr - r0 * r0) * 1e-3 / (mdot * La);
    const kJ = 1e3 * mdot / (Math.PI * Math.PI * Math.max(A, .05)), tb = jetTable(Gu);
    U.uJet.value.set(1, kJ, tb.gMax, 2 * U.uArcR.value); U.uJetH.value = Math.max(...hs36); for (let k = 0; k < 32; k++) U.uJetE.value[k] = tb.e[k];
    fx.jet = { A, h: hs36, mdot, kJ, Gu, T0: tb.T0, gMax: tb.gMax, e: tb.e, rhoU: mdot / (Math.max(A, .05) * 1e-6) };
  };
  fx.update = (cam, pose, dt) => {
    const nz = S.nz; fx.yRef = R.tip ? R.tip[1] : fx.yRef;
    for (let j = 0; j < H; j++) { const y = S.yOfRow(j); for (let k = 0; k < W; k++) { const i = ii[k], c = j * S.nx + i, q = j * W + k, th = S.zt[c] - S.zb[c];
      // M8: what's seen on top is the slag where there is some: its film's top (the metal's top plus its thickness), glowing at its own
      // surface's temperature (the engine's Tsl, cooler than the metal under it), over its cover (1 - exp(-h / 20 um), as the shader's)
      const hsl = th > .005 && S.sl ? S.sl[c] / (S.wx[i] * S.dy) : 0, z = th > .005 ? S.zt[c] + hsl : 0; pos[q * 3] = S.xc[i]; pos[q * 3 + 1] = z; pos[q * 3 + 2] = -(y - fx.yRef);
      const Tm = th > .005 ? S.T[c * nz + nz - 1] : 293, Tsl = S.Tsl && S.Tsl[c] > 0 ? S.Tsl[c] : Tm, Tt = Tm + (Tsl - Tm) * (1 - Math.exp(-hsl / .02));
      aX[q] = th > .005 && S.oxT ? Math.sqrt(S.oxT[c]) : 0; aP[q] = th > .005 ? S.Tmax[c * nz + nz - 1] : 293; aB[q] = th > .005 && S.base[c] < S.o.t - .01 ? 1 : 0;
      aT[q] = Tt; aS[q] = hsl; aL[q] = (Tm - S.mat.M.Ts) / (S.mat.M.Tl - S.mat.M.Ts); aM[q] = th > .005 ? Math.min(1, Math.max(0, (S.Tmax[c * nz + nz - 1] - 900) / 900)) : 0
      bPos[q * 3] = S.xc[i]; bPos[q * 3 + 1] = th > .005 ? S.zb[c] : 0; bPos[q * 3 + 2] = pos[q * 3 + 2]; bH[q] = th > .005 ? 1 : 0;
      bT[q] = th > .005 ? S.T[c * nz] : 293; bP[q] = th > .005 ? S.Tmax[c * nz] : 293; bX[q] = S.oxB ? Math.sqrt(S.oxB[c]) : 0 } }
    // the steel's heights on the shadow's even grid, and where its rows sit now (the window moves with the arc, and z is taken from the tip)
    if (U.uSteelSh.value > 0) { for (let j = 0; j < H; j++) for (let u = 0; u < NU; u++) { const q = (j * W + uK[u]) * 3 + 1; hU[j * NU + u] = pos[q] + (pos[q + 3] - pos[q]) * uF[u] }
      hTex.needsUpdate = true; U.uHtM.value.w = (fx.yRef - S.Y0) / (S.dy * H) }
    { let A = 0, sx = 0, sy = 0, sz = 0, g = [0, 0, 0];
      for (let q = 0; q < W * H; q++) if (aL[q] > .5) { const pl = glowNow(aT[q]), cell = S.wx[ii[q % W]] * S.dy; A += cell; sx += pos[q * 3] * cell; sy += pos[q * 3 + 1] * cell; sz += pos[q * 3 + 2] * cell; for (let c = 0; c < 3; c++) g[c] += o.emL * pl[c] * cell }
      // the observer meters the puddle: its mean luminance through the lens (La, cd/m2) at middle grey, no brighter than its limit lets it
      // (see OBS). With dt it adapts over tau seconds (in log steps, as an eye or a camera's exposure does); without, at once
      fx.La = A > 0 ? (.2126 * g[0] + .7152 * g[1] + .0722 * g[2]) / A * SPEC.shadeT(o.shade) : 0;
      wbNow = SPEC.wb(tau, fx.La); U.uWB.value.set(wbNow[0], wbNow[1], wbNow[2]);
      if (typeof o.lw !== 'number' && o.meter !== 'view') { const ob = fx.obs(), want = whiteFor(ob, fx.La); setLw(dt > 0 && o.tau > 0 ? lw * Math.pow(want / lw, 1 - Math.exp(-dt / o.tau)) : want) } else setLw(lw)
      if (A > 0) { const e = expo(); U.uPool.value.set(sx / A, sy / A + .2, sz / A); { const pg = fx.poolGl == null ? 1 : fx.poolGl; U.uPoolL.value.set(g[0] / A * e * wbNow[0] * pg, g[1] / A * e * wbNow[1] * pg, g[2] / A * e * wbNow[2] * pg) } U.uPoolR.value = Math.sqrt(A / Math.PI) } else U.uPoolL.value.set(0, 0, 0) }
    // the underside's grid noise, smoothed along the bead (o.bSm, mm; 0 = off): the engine hangs each row on its own, so its heights jump by
    // a few hundredths of a mm row to row, which no real underside keeps: surface tension flattens any ripple under about a millimetre in a
    // few ms (capillary time sqrt(rho L^3 / gamma), 2 ms at 1 mm), long before it freezes. A Gaussian along y over the metal's rows
    if (o.bSm > 0) { const sr = o.bSm / S.dy, K = Math.ceil(2.5 * sr), wk = []; for (let m = -K; m <= K; m++) wk.push(Math.exp(-m * m / (2 * sr * sr)));
      if (!fx._bz || fx._bz.length !== W * H) fx._bz = new Float32Array(W * H); const bz = fx._bz; for (let q = 0; q < W * H; q++) bz[q] = bPos[q * 3 + 1];
      for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { const q = j * W + k; if (!bH[q]) continue; let a = 0, w = 0;
        for (let m = -K; m <= K; m++) { const jj = j + m; if (jj < 0 || jj >= H) continue; const qq = jj * W + k; if (!bH[qq]) continue; a += wk[m + K] * bz[qq]; w += wk[m + K] }
        bPos[q * 3 + 1] = a / w } }
    for (const k of ['position', 'aT', 'aP', 'aX', 'aH']) bGeo.attributes[k].needsUpdate = true; bGeo.computeVertexNormals();
    geo.attributes.position.needsUpdate = true; geo.attributes.aT.needsUpdate = true; geo.attributes.aL.needsUpdate = true; geo.attributes.aM.needsUpdate = true; geo.attributes.aS.needsUpdate = true; geo.attributes.aX.needsUpdate = true; geo.attributes.aP.needsUpdate = true; geo.attributes.aB.needsUpdate = true; geo.computeVertexNormals();
    // M5, the pool a smooth moving mirror: a liquid's ripples shorter than about 1.2 mm die (viscous damping, 2 nu k^2, steel's nu about 8.6e-7 m2/s)
    // faster than the drops (about 50 a second) renew them, and the grid's are finer still; so the liquid's normals come from its surface smoothed
    // over o.liqSm (sigma, mm), blended in by how liquid it is, and the solid keeps its own (the edge shows as a change in shine)
    if (o.liqSm > 0) smoothLiquid(o.liqSm);
    U.uCam.value.copy(cam.position);
    { const e = expo() * o.shop; U.uShopE.value.set(e * wbNow[0], e * wbNow[1], e * wbNow[2]);
      if (fx.lamp) U.uLamp.value.copy(fx.lamp); else { const f = new THREE.Vector3(); cam.getWorldDirection(f); U.uLamp.value.copy(cam.position).addScaledVector(f, -400) } U.uLampR.value = o.lampR; U.uAmb.value = o.amb;
      if (fx.far) { const f = expo() * fx.far.L; U.uFarL.value.set(f * wbNow[0], f * wbNow[1], f * wbNow[2]); U.uFarP.value.copy(fx.far.P); U.uFarR.value = fx.far.R } else U.uFarR.value = 0 }
    // the rod, from the holder's jaws to its tip along d
    const d = pose.d, h = pose.h, tip = R.tip || [h[0] + d[0] * R.L, h[1] + d[1] * R.L, h[2] + d[2] * R.L], cupL = R.spec.cup || 1;
    const a = W3(h[0], h[1], h[2]), b = W3(tip[0] + d[0] * cupL, tip[1] + d[1] * cupL, tip[2] + d[2] * cupL), mid = a.clone().add(b).multiplyScalar(.5), len = a.distanceTo(b);
    rod.position.copy(mid); rod.scale.set(R.spec.D / 2, len, R.spec.D / 2); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    U.uRodA.value.copy(b); U.uRodD.value.copy(a).sub(b).normalize(); U.uRodR.value = R.spec.D / 2;
        cup.position.copy(b); cup.scale.setScalar(R.spec.D / 2); cup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    const tw = W3(tip[0], tip[1], tip[2]), rd = Math.max(.35, Math.cbrt(3 * (R.dropV || 0) / (4 * Math.PI))); drop.position.copy(tw).add(b.clone().sub(a).normalize().multiplyScalar(rd * .6)); drop.scale.setScalar(rd);
    // the arc
    const on = R.state === 'arc' && R.root;
    if (on) {
      // (fx.rootDz, lab rootdz=: a probe only, 9d: the drawn arc's root, its light and its column, lowered that many mm into the joint, as
      // if it rooted down in a keyhole; the engine's root is unchanged)
      const r = W3(R.root[0], R.root[1], R.root[2] - (fx.rootDz || 0)), k = R.I / o.Iref;       // radiance rising with the current (Okuno's group; in proportion, stated)
      const sig = .161 * Math.pow(R.La * 1e-3, .976) * 1e3 + .223 * Math.pow(R.I, .395);           // the arc's width on the steel (the engine's, S12)
      U.uArc.value.copy(tw).lerp(r, .55); U.uArcA.value.copy(tw); U.uArcB.value.copy(r); U.uArcS.value = sig;
      // the fume's fill: the arc's light output (radiance times its glowing area, pi r^2 each way) times the share the fume scatters back, o.fume
      // (aged fume's). The fume round the arc is young: born as particles a few hundredths of a micron across, which scatter about a tenth of
      // what aged fume does, growing as 1 - 0.9 exp(-t / o.smkAg) (the smoke's own rule, below); at the fill's reach (about 20 mm) on the plume's
      // 0.5 m/s (the engine's PK.v0) it's 0.04 s old, so it scatters about 0.4 of aged fume's (step 9c try 4: the real downhill root's rod and
      // plate sit at the frame's black, i7lxXL1ydFA 95 s, where the full share lit ours a mid grey slab)
      U.uFill.value.copy(r).add(new THREE.Vector3(0, 6, 0)); { const PKy = (typeof WELDPHYS !== 'undefined' && WELDPHYS.PK) || {}, young = o.fumeYoung === false ? 1 : 1 - .9 * Math.exp(-(20 / (PKy.v0 || 500)) / (o.smkAg || .1));
        // and only the arc's light that gets out of the groove reaches the plume above it: from the column's middle, at zc up the wall, the vee's
        // two top edges leave an opening of half angle atan(xtop / (t - zc)) across the joint, open along it, so a share beta / pi of an
        // even glow gets out (a root, the arc down by the land: about a fifth; a flat plate or the top of the groove: half). The rest lands on
        // the walls and the root (lit directly, above) or goes down through the gap into the pipe
        const so = S.o || {}, tW = so.t || 6.35, zc = Math.min(tW, Math.max(0, (R.root[2] + tip[2]) / 2)), xtop = (so.gap == null ? 2 : so.gap) / 2 + (tW - (so.land == null ? 1.6 : so.land)) * Math.tan((so.bevel == null ? 30 : so.bevel) * Math.PI / 180);
        const esc = o.fumeEsc === false ? 1 : so.joint === 'plate' ? .5 : (zc >= tW - 1e-6 ? Math.PI / 2 : Math.atan(xtop / (tW - zc))) / Math.PI; fx.fillShare = young * esc;
        const sc = young * esc * o.fume * 4 * Math.PI * U.uArcR.value * U.uArcR.value * Math.PI / (4 * Math.PI * 100); U.uFillE.value.set(Larc[0] * k * sc * 4, Larc[1] * k * sc * 4, Larc[2] * k * sc * 4) } U.uArcL.value.set(Larc[0] * k, Larc[1] * k, Larc[2] * k);
      U.uArcR.value = .6 * Math.sqrt(R.I / 90);      // the light comes from the arc's bright core, about 1.2 mm across at 90 A (stated)
      jetSet(b, U.uRodD.value, R.spec.D / 2);
      // the bell, round the axis from the tip to the root
      const ax = r.clone().sub(tw), Lb = Math.max(ax.length(), .3); ax.normalize();
      const e1 = new THREE.Vector3(1, 0, 0).cross(ax); if (e1.lengthSq() < 1e-6) e1.set(0, 1, 0).cross(ax); e1.normalize(); const e2 = ax.clone().cross(e1);
      // its width from the engine: the core wire's at the tip, twice the arc's heat width (sigma, S12) where it meets the steel
      // its width: the core wire's at the tip, widening toward the work as the arc's heat does (S12), times 0.7, tuned against real through-the-lens
      // video (the stated width was an estimate; the doc says to tune those against footage): the crescent past the coating is about a third of
      // the rod's width (weldingtipsandtricks, 4fuSXbIuuiU, 115 to 160 s)
      const Rb = f => (fx.bellR || .7) * (R.spec.d / 2 + (2 * sig - R.spec.d / 2) * f), f0 = Math.min(.95, cupL / Lb);
      bellU.uA.value.copy(tw).addScaledVector(ax, f0 * Lb); bellU.uB.value.copy(r); bellU.uS0.value = Rb(f0) / 3; bellU.uS1.value = Rb(1) / 3;
      // 9d: from the column's temperature (colTable): one width all along, as the channel's is (the same field and current all along it)
      const cm = fx.colM !== 0, ct = cm ? colFor(R.I, R.Ea || (R.spec && R.spec.Ea) || 3.5) : null;
      bellU.uCm.value = cm ? 1 : 0; if (ct) { bellU.uR0.value = bellU.uR1.value = ct.Rm; bellU.uDe.value = ct.De; for (let q = 0; q < 64; q++) bellU.uCt.value[q] = ct.t[q] }
      // the near wall it's drawn on: from the cup mouth to the root, wide enough (1.6 times the bell, 4.8 sigma) to hold all of its glow
      for (let t = 0; t < NT; t++) { const f = f0 + (1 - f0) * t / (NT - 1), rr = ct ? 1.02 * ct.Rm : 1.6 * Rb(f);
        for (let kk = 0; kk < NS; kk++) { const ph = kk / NS * 2 * Math.PI, q = (t * NS + kk) * 3, cx = Math.cos(ph) * rr, cy = Math.sin(ph) * rr;
          bellPos[q] = tw.x + ax.x * f * Lb + e1.x * cx + e2.x * cy; bellPos[q + 1] = tw.y + ax.y * f * Lb + e1.y * cx + e2.y * cy; bellPos[q + 2] = tw.z + ax.z * f * Lb + e1.z * cx + e2.z * cy } }
      bellGeo.attributes.position.needsUpdate = true; bellGeo.computeVertexNormals(); bell.visible = true; bellU.uL.value.set(Larc[0] * k, Larc[1] * k, Larc[2] * k);
    } else { bell.visible = false; U.uArcL.value.set(0, 0, 0); U.uFillE.value.set(0, 0, 0); U.uArcS.value = 0; U.uJet.value.x = 0 }
    spatter(cam); smoke(cam, on);
  };
  return fx;
}
// the final pass: exposure, a camera's white balance (uWBc, SPEC.camWB; 1 for the eye), the sensor's toe (its faintest light fades smoothly to black), the tone curve, sRGB,
// and the black level (compressed video sits a little above black). The tone curve: for the eye (uKnee 0) a film curve (ACES); for a camera (uKnee > 0,
// step 9c, S1(b)) its sensor: straight up to the knee, a short shoulder, then a hard clip at white, each colour on its own. A sensor's well fills
// and stops (a camera holds about 1,000 to 1; Xiris), so an arc 25 to 100 times over white clips flat with a hard edge, where the film curve only
// reached white at about 12 times it and drew the arc's tail as a wide soft band. The shoulder (video's knee, from 0.85 of white) bends in
// smoothly and meets white flat at 2 - k (1.15)
const FinalShader = { uniforms: { tDiffuse: { value: null }, uExp: { value: 1 }, uLift: { value: .055 }, uBlack: { value: .01 }, uBeta: { value: 0 }, uPx: { value: new THREE.Vector2() }, uSoft: { value: 1.5 }, uGrain: { value: .025 }, uSeed: { value: 0 }, uWBc: { value: new THREE.Vector3(1, 1, 1) }, uKnee: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uExp; uniform float uLift; uniform float uBlack; uniform float uBeta; uniform vec2 uPx; uniform float uSoft; uniform float uGrain; uniform float uSeed; uniform vec3 uWBc; uniform float uKnee; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    vec3 aces(vec3 x){ x *= .6; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
    vec3 sensor(vec3 x, float k){ vec3 u = clamp(x - k, 0., 2. * (1. - k)); return mix(x, k + u - u * u / (4. * (1. - k)), step(k, x)); }   // k + u - u^2 / 4 (1 - k): 1, and flat, at u = 2 (1 - k); held there past it
    void main(){
      // the lens's softness at this range: a small Gaussian (uSoft pixels)
      vec3 c = vec3(0.); float ws = 0.;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 o = vec2(float(i), float(j)); float w = exp(-dot(o, o) / 2.); c += texture2D(tDiffuse, vUv + o * uPx * uSoft * .5).rgb * w; ws += w; }
      c = c / ws * uExp * uWBc; if (uBeta > 0.) { float y = dot(c, vec3(.2126, .7152, .0722)); c *= 1. - exp(-pow(max(y, 0.) / uBlack, uBeta)); } else c = c * c / (c + uBlack); c = uKnee > 0. ? sensor(c, uKnee) : aces(c); c = pow(c, vec3(1./2.2)); c += (hash(vUv * 977.) - .5) * uGrain; gl_FragColor = vec4(uLift + (1. - uLift) * c, 1.); }   // and the sensor's grain` };
// a composer: the scene in HDR, the lens's glare (bloom), then the film curve
function composer(renderer, scene, camera, w, h, o) {
  o = Object.assign({ bloom: .04, radius: .4, threshold: 1, exposure: 1, cap: 200, soft: 1.5, grain: .025 }, o || {});
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), C = new THREE.EffectComposer(renderer, rt);
  C.addPass(new THREE.RenderPass(scene, camera)); const bl = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), o.bloom, o.radius, o.threshold); C.addPass(bl);
  // the glare takes the bright parts at their real brightness (capped at o.cap, 200 times white); o.bloom is the share a lens scatters: past that its faint outer levels show their edges
  // the add-on cuts each blur's Gaussian off at one sigma, which leaves hard square edges round a very bright source: carry each to four sigmas
  // its buffers are 8-bit: that clips the arc to plain white before it glares (so it glares no more than a white wall would) and cuts faint
  // glare into 1/255 steps that show as rings. Floating point keeps the arc's real brightness and a smooth falloff
  [bl.renderTargetBright, ...bl.renderTargetsHorizontal, ...bl.renderTargetsVertical].forEach(rt => { rt.texture.type = THREE.HalfFloatType });
  bl.separableBlurMaterials.forEach(m => { m.defines.KERNEL_RADIUS = 4 * m.defines.SIGMA; m.needsUpdate = true });
  // the levels are stretched back up with straight-line (bilinear) blending, which leaves straight-edged steps round a bright source: blend
  // them with a cubic B-spline instead (four taps each), so the glare falls off smoothly at every level
  { const cm = bl.compositeMaterial; cm.uniforms.uRes = { value: new THREE.Vector2(w, h) };
    cm.fragmentShader = cm.fragmentShader.replace('uniform float bloomStrength;', `uniform float bloomStrength; uniform vec2 uRes;
      vec4 bsp(sampler2D t, vec2 uv, vec2 sz) {
        vec2 x = uv * sz - .5, i = floor(x), f = x - i, f2 = f * f, f3 = f2 * f;
        vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w2 = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., w3 = f3 / 6.;
        vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 1. + w1 / g0 + .5) / sz, h1 = (i + 1. + w3 / g1 + .5) / sz;
        return g0.y * (g0.x * texture2D(t, h0) + g1.x * texture2D(t, vec2(h1.x, h0.y))) + g1.y * (g0.x * texture2D(t, vec2(h0.x, h1.y)) + g1.x * texture2D(t, h1));
      }`);
    for (let k = 1; k <= 5; k++) cm.fragmentShader = cm.fragmentShader.replace('texture2D(blurTexture' + k + ', vUv)', 'bsp(blurTexture' + k + ', vUv, floor(uRes / ' + Math.pow(2, k).toFixed(1) + ' + .5))');
    cm.needsUpdate = true; }
  bl.radius = 0; bl.compositeMaterial.uniforms.bloomFactors.value = [1, .8, .6, .4, .2];
  // glare from the observer's own scatter (OBS, glareFit): with o.fov (the picture's height in degrees) and o.obs, all the light scatters
  // (no threshold, no cap), each of the five levels weighted by the fit. Each level's width in pixels: its own blur (3, 5, 7, 9, 11 texels)
  // on top of the level before it, and the B-spline that stretches it back up (a third of a texel squared)
  C.glareFor = (fov, obs) => {
    const ob = OBS[obs] || OBS.camera, ppd = h / fov, sig = []; let rx = Math.round(w / 2), s2 = 0;
    [3, 5, 7, 9, 11].forEach(kr => { const t = w / rx; s2 += (kr * t) ** 2; sig.push(Math.sqrt(s2 + t * t / 3)); rx = Math.round(rx / 2) });
    const f = glareFit(ppd, sig, ob, Math.hypot(w, h));
    bl.threshold = 0; bl.strength = 1; bl.compositeMaterial.uniforms.bloomFactors.value = f.w; if (hp.uniforms.uCap) hp.uniforms.uCap.value = 6e4;
    C.glare = Object.assign({ sig, ppd, obs, fov }, f); return C.glare };
  const hp = bl.materialHighPassFilter; hp.uniforms.uCap = { value: o.cap }; hp.fragmentShader = hp.fragmentShader.replace('uniform float smoothWidth;', 'uniform float smoothWidth; uniform float uCap;')
    .replace('gl_FragColor = mix( outputColor, texel, alpha );', 'gl_FragColor = mix( outputColor, min(texel, vec4(uCap)), alpha );'); hp.needsUpdate = true;
  // the eye's meter (Shad's doc, M3: the eye adapts toward the bright arc): what reaches it, glare and all, averaged into a small float picture
  // (each cell the mean of a 4 x 4 grid of samples over its patch) and read back; C.meter(x, y, sig) is the luminance (in the picture's
  // units, 1 = white) round x, y (0..1 across and up), weighted by a Gaussian of sig pixels. Read only when C.metering is set (it stalls the GPU)
  { const MW = 96, MH = Math.max(8, Math.round(96 * h / w)), mrt = new THREE.WebGLRenderTarget(MW, MH, { type: THREE.FloatType }), buf = new Float32Array(MW * MH * 4);
    const mq = new THREE.FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uCell: { value: new THREE.Vector2(1 / MW, 1 / MH) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uCell; varying vec2 vUv; void main(){ vec3 c = vec3(0.);
        for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += texture2D(tDiffuse, vUv + (vec2(float(i), float(j)) - 1.5) / 4. * uCell).rgb;
        gl_FragColor = vec4(c / 16., 1.); }` }));
    const mp = new THREE.Pass(); mp.needsSwap = false;
    mp.render = (r, wb, rb) => { if (!C.metering) return; mq.material.uniforms.tDiffuse.value = rb.texture; r.setRenderTarget(mrt); mq.render(r); r.readRenderTargetPixels(mrt, 0, 0, MW, MH, buf); C.metered = true };
    C.addPass(mp);
    C.meter = (x, y, sig) => { const sc = sig * MW / w; let s = 0, ws = 0;
      for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const dx = (i + .5) / MW - x, dy = (j + .5) / MH - y, wt = Math.exp(-((dx * MW) ** 2 + (dy * MH * (h / MH) / (w / MW)) ** 2) / (2 * sc * sc)), q = (j * MW + i) * 4;
        s += wt * (.2126 * buf[q] + .7152 * buf[q + 1] + .0722 * buf[q + 2]); ws += wt }
      return ws > 0 ? s / ws : 0 } }
  // a camera's meter (step 9c, S1(a)): a camera meters its own sensor, where nothing reads brighter than full; the eye's meter above reads the
  // picture before it clips, so the arc's ten thousand times dragged the exposure down and left the pool dim. Here the picture is sampled
  // once per cell (no averaging before the clip: a cell half on the arc would read as half white) into a float picture and read back;
  // C.meterCam(gain, key, sigH) finds the scale s on the picture (its white over the new white) at which the centre-weighted mean of
  // the clipped picture, each colour times gain (the final pass's exposure and white balance) clipped at 1, is key: centre-weighted as
  // a camera's is, a Gaussian of sigma sigH picture heights round the picture's centre (0.15: three quarters of the weight in the middle
  // half of the picture's height). The picture scales exactly with the white (every light in it goes by the exposure), so one look does.
  // Checked on the real frames (4fuSXbIuuiU at 120, 155, 160 s, i7lxXL1ydFA at 95 s, SgLNm3KNdJI at 70 s): this meter reads 0.12 to 0.18
  // on each, about the key; the frame's plain mean reads 0.02 to 0.03, so they weren't metered on the whole frame. Read only when
  // C.metering is set (it stalls the GPU)
  { const CW = 160, CH = Math.max(8, Math.round(160 * h / w)), crt = new THREE.WebGLRenderTarget(CW, CH, { type: THREE.FloatType }), cb = new Float32Array(CW * CH * 4);
    // each cell reads the one pixel at its middle (snapped to that pixel's centre, where the linear filter returns it unmixed)
    const cq = new THREE.FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uSrc: { value: new THREE.Vector2(w, h) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSrc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, (floor(vUv * uSrc) + .5) / uSrc).rgb, 1.); }` }));
    const cp = new THREE.Pass(); cp.needsSwap = false;
    cp.render = (r, wb, rb) => { if (!C.metering) return; cq.material.uniforms.tDiffuse.value = rb.texture; r.setRenderTarget(crt); cq.render(r); r.readRenderTargetPixels(crt, 0, 0, CW, CH, cb) };
    C.addPass(cp);
    C.meterCam = (gain, key, sigH) => {
      const wt = new Float32Array(CW * CH); let ws = 0; const sc = sigH * CH;
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const dx = (i + .5 - CW / 2) * (w / CW) / (h / CH), dy = j + .5 - CH / 2, v = Math.exp(-(dx * dx + dy * dy) / (2 * sc * sc)); wt[j * CW + i] = v; ws += v }
      const M = sv => { let t = 0; for (let q = 0; q < CW * CH; q++) { if (wt[q] < 1e-6) continue; const b = q * 4;
        t += wt[q] * (.2126 * Math.min(1, cb[b] * gain[0] * sv) + .7152 * Math.min(1, cb[b + 1] * gain[1] * sv) + .0722 * Math.min(1, cb[b + 2] * gain[2] * sv)) } return t / ws };
      let lo = Math.log(1e-6), hi = Math.log(1e6);
      if (M(Math.exp(hi)) < key) return Math.exp(hi);        // too little light anywhere to reach the key: the camera's at its limit
      for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (M(Math.exp(mid)) < key) lo = mid; else hi = mid }
      C.camRead = M(1); return Math.exp((lo + hi) / 2) };
    // the eye's meter with each spot saturating (step 9c, the lens): the same one-pixel-a-cell picture, as cd/m2 through the lens (times gain,
    // the final pass's, and lw, the white it was drawn with), weighted by the fovea's Gaussian of sig pixels round x, y (0..1 across and up);
    // the white is the self-consistent one with each colour of each spot held at cap times it (lens.eyeWhite). Returns { w, La }
    C.meterEye = (x, y, sig, gain, lw, ob, cap) => {
      const rgb = new Float64Array(CW * CH * 3), wt = new Float64Array(CW * CH);
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const q = j * CW + i, dx = ((i + .5) / CW - x) * w, dy = ((j + .5) / CH - y) * h;
        wt[q] = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig)); for (let c = 0; c < 3; c++) rgb[q * 3 + c] = cb[q * 4 + c] * gain[c] * lw }
      return eyeWhite(ob, rgb, wt, cap) };
    C.camBuf = () => ({ cb, CW, CH }) }     // for probes: the last metered picture, before the clip (1 = white at the white it was drawn with)
  const fin = new THREE.ShaderPass(FinalShader); fin.uniforms.uExp.value = o.exposure; fin.uniforms.uPx.value.set(1 / w, 1 / h); fin.uniforms.uSoft.value = o.soft; fin.uniforms.uGrain.value = o.grain; C.addPass(fin); C.bloom = bl; C.fin = fin;
  if (o.fov) C.glareFor(o.fov, o.obs); return C;
}
window.WELDFX = { create, composer, lens: { SPEC, OBS, gsf, glareFit, tviCone, whiteFor, eyeWhite }, SPAT };
})();
