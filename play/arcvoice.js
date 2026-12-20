'use strict';
// play/arcvoice.js: M6 of Shad's digital twin (research/digital_twin_plan.md), the arc's sound made from the engine (play/weldphys.js). Nothing
// recorded, no loops. An arc is a small source of sound whose pressure goes as the rate of change of its power, p ~ d(V I)/dt (Cayo and Alfaro);
// the engine logs V I every sub-step (R.pw, about 2,000 a second), so every change it makes (a drop bursting or leaving and the arc's length
// jumping, a short and its relight, the arc shortening as the drop grows) is heard. What the engine can't resolve is stated here:
//  - when inside a sub-step a change happens (the engine says only that it did): at a random moment in it;
//  - how fast the arc's power follows a change (rise, s): the drop's neck breaking and the arc re-rooting, stated 20 microseconds (it was 0.3 ms,
//    which rounded every pop off above about 500 Hz: Shad heard hiss, not crackle; a real root's pops are clicks right up to 14 kHz);
//  - the arc's root jumping about for a moment after each change (a 6010's hydrogen arc is unsteady): the power swinging by kick times the
//    change, as noise dying over dec seconds;
//  - its fry: the power flickering by fry (a fraction of itself), the plasma's own unsteadiness; the arc rides on the drop hanging off the
//    tip, so the fry grows with the drop (in proportion to its radius over rd0, stated) and falls back each time one goes; it rides on the
//    coating's gas surges too (the engine's R.pg, to the power gx), so the crackle comes in clumps and lulls as a real root's does; and the
//    column's unsteadiness grows with its length (the fry in proportion to the arc's length over la0, the root's tight 1.6 mm it was fitted
//    at), and a long column wanders: the fry swells and dips at a few tens of hertz (wander, by how far past la0 it is, stated);
//  - what's between the arc and your ear (the hood, the air): one fixed filter, twelve half-octave bands, measured once against a real 8 inch
//    root heard close (Weld.com's downhill root, TwvLku46I7k 7:15 to 8:30, research/sound_ear.md; until 19 Dec, night, it was fitted to one
//    filmed from metres back, which made it dull and hissy: Shad graded that 4 to 5);
//  - the pipe, measured on that same root: its wall rings as each pop strikes it (ring: notes standing about 4 dB proud at 1,133, 2,750,
//    3,830, 6,110 and 7,180 Hz; 1.1 kHz shows on the same joint's later passes too), and its inside returns the part of the arc that plays
//    through the root (tube: the root's sound comes back 2.2 to 2.7 ms later and again near 5 ms, each repeat about a quarter of the last;
//    on the same joint's hot pass, fill and cap only 0.1, so the rest of it is the pipe through the open root). The repeats are driven by the
//    arc's share through the root (the engine's R.pk), at full strength when that share is a keyhole the core's size (k0: 3.2 mm across under
//    the root's arc, pressure width 1.46 mm, takes 1 - exp(-1.6^2 / (2 1.46^2)) = 0.45 of it); their delays scale with the pipe's inside
//    diameter (pipe, mm; 202.7 for 8 inch standard wall). With no share given, the keyhole is taken as open (keyhole 1).
// kick, dec, fry and the filter were set against the close real root's measures (tests/twin_sound.py --check, tests/sound_ear.py, 19 Dec,
// night): crackle (hits, how far they stand out, how spiky, the share of the sound in pops), tone (every band within 3 dB, the centre about
// 5.5 kHz), the tube (the repeat near 2.4 ms) and the rhythm (the 50 ms level's spread, the clumping).
// render(pw, hs, o, pd, pa, pk, pg, pf) -> Float32Array: pw the power each sub-step (W), hs each sub-step's length (s), pd the drop's radius then
// (mm), pa the arc's length then (mm), pk the arc's share through the root then (0 to 1), pg the coating's gas surge then (about 1), pf 1 on
// each frame's first sub-step (the engine's liquid moves once a frame, so the change there is the pool settling: see settle).
(function () {
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// the hood and air for a root, fitted by tests/twin_sound.py --fit (refitted 20 Dec, 9e, with the micro-bursts; dB, half-octave bands from 250 Hz to 16 kHz); the pipe's wall notes
// (Hz, quality, dB: 6 dB stands them about 4.5 dB proud, as on the real root) and its inside's repeats (ms on an 8 inch pipe, each one's weight)
const ROOT = { eq: [10.1, 9.6, 3.4, -1.7, 0.0, -9.1, -11.2, -2.6, 0.2, -0.4, 5.9, -5.0], ring: [[1133, 30, 6], [2750, 30, 6], [3830, 25, 6], [6110, 30, 6], [7180, 30, 6]], tube: { d: [2.22, 2.44, 2.69], w: [.14, .17, .14] } };
const ED = [250, 355, 500, 710, 1000, 1400, 2000, 2800, 4000, 5600, 8000, 11000, 16000];
// The micro-bursts (9e, 20 Dec; research/parked_rootcause/sound.md): a 6010's coating gas forms inside the hanging drop and the pool and bursts
// out (explosive transfer, the most spatter of any rod: Xu, Liu and Bang 2004), each burst throwing the arc's root over it for a moment, as
// frying's crackle is steam bursting from fat (Kiyama et al. 2022). The engine's 0.5 ms steps see only the biggest; the rest are stated:
//  - when: at random (Poisson), mb a second on the tight root, riding on the drop (its radius over rd0), the coating's gas surge (pg) and the
//    arc's length (la over la0), and fluttering with a long column's wander;
//  - how big: spread wide, many small and a few big (Pareto, index mba, the smallest a share mbp of the arc's power, capped at mbc times that);
//  - its shape: the arc's power jumps in rise (20 microseconds: the root re-forming) and the plasma settles back over body seconds (about a
//    millisecond), so each is a sharp click with a short body. The burst also throws the pool's surface under the arc, and the arc's length
//    follows it: ripples a drop's size to the pool's half width long (lam, 0.6 to 2 mm) ring at their capillary frequency, sqrt(gamma k^3 /
//    rho) / 2 pi with k = 2 pi / lam (0.4 to 2.5 kHz on liquid steel, 1.5 N/m, 7,000 kg/m3), for about the time they take to cross the arc's
//    root (body, about a millisecond: a 1 mm ripple's group speed is about 1.7 m/s); a share mbw of each burst rings so. Real root pops ring
//    1.2 to 1.9 ms between 300 Hz and 3 kHz (tests/sound_ear.py, ring ms), a plain relaxation 0.3 to 0.7. The engine's own big changes (a drop
//    leaving or landing) follow over erise (0.3 ms: a neck of liquid steel 0.3 mm across pinches off over its capillary time, sqrt(rho r^3 /
//    gamma); a bigger drop's slower, as its radius over rd0 to the power epow, 1.5), not the arc's 20 microseconds: sharp, those 50 a second stood 20 dB over the crackle, where real roots have 0.2 to 10 such pops.
//    A short and its relight stay electrical (the arc out and back in microseconds; a relight is the arc's loudest sound, Cayo and Alfaro):
//    a change of over elec (a quarter) of the arc's power is one, as the volts fall to about 2 in a short, where a drop's leaving moves the
//    arc's length by under a drop's size (under about a tenth of its power). A short forming is slower: the liquid bridge widens over its
//    wetting time (swet, 0.3 ms, a drop's capillary time); only the relight, the bridge fusing, snaps.
//    mb, mbp, mba, gx, body, mbw and evw were set against three real roots' texture (tests/sound_ear.py: pops 10 and 20 dB over their 10 ms a
//    second, the sizzle between them, the roar under them, the ring, the gaps' spread, the pops' share; research/parked_rootcause/sound.md,
//    "Step 9e"): 30,000 bursts a second, the smallest 0.09% of the arc's power, Pareto 2.7 (one in 6 is twice the smallest, one in 500 ten
//    times; capped at 20 times, try 3: at 60 the biggest made lone ticks 25 times the average where a real root's peaks are 11 to 16), riding the gas
//    surge to the power 1.25 (the real close root's slow 2 to 8 Hz wobble, 12%, and its dips; its mean held; squared, try 1, and to the power 1.5, try 2, the lulls went near silent: the real close root has none, and its
//    unevenness comes from randomly timed pops: the engine's drop bursts, now random, play/weldphys.js). After each of the engine's big changes the arc's root dances for dec (0.5 ms, was
//    1 ms): that short burst is a big pop's crackle above 2.5 kHz (0.53 ms wide, real 0.66; without it a lone tick, 0.34). They replace the
//    smooth flicker (fry) on the tight root: that was smooth random noise, which is hiss through any filter (Shad: "hiss not crackle"). The fry is kept only for a column longer than
//    the tight root's (la0): a long arc's column is unsteady, and it thins to hiss and flutter (Shad's doc); fry (7e-4 a la0 past it, was
//    1.8e-3 at every length) set so tests/twin_sound.py --behave still holds with the bursts riding the arc's length too.
// The drop's gas bursting (9e try 4, 20 Dec): a 6010's drop leaves the tip by bursting (the engine's R.bursts, about 45 a second on the tight
// root), and until now that was heard only as the arc's power changing as the drop went (over erise, 0.3 ms: a dull thump under 1 kHz). The
// gas itself rushing out is a second sound source, a burst of volume: its pressure goes as the rate of change of the flow, so a pulse of flow
// sounds as a sharp push then a pull, either of which can be the bigger (the flow can start or stop the faster). Stated here as a pulse added
// to the power (a share gb, 2%, of the arc's power, by the drop's volume over a rd0 drop's), rising and falling over two random times each between
// gt's (0.1 to 0.5 ms: a 0.6 mm drop emptying at 1 to 6 m/s). Without it the real root's big pops stood 8 to 10 dB over its floor from 0.5
// to 14 kHz and ours 1 to 3 dB between 1 and 8 kHz (they were thumps); with it 4 to 10 dB, its big pops as often up as down (the
// real 32 to 52% down; ours had been 87%). gb with the filter refitted: at 2% every measure of tests/twin_sound.py --check holds but the
// gaps' spread (the engine's drops bursting nearly by the clock); at 3% and over the old ruler's spikiness passes 25.
// Tried and left out (try 4): the space round the arc as early reflections (the bevel, glove, hood and chest sending each pop back 0.1 to
// 6 ms late, random sign, dying over 1 ms). A few distinct ones gave the real pops' 2 ms ring, but a fixed set combs the spectrum into
// lines, wandering ones into wavy lines, and each random set colours the tone its own way (the fine crackle 0.33 to 1.49, the ring 0.66 to
// 3.45 ms across four draws); twenty a millisecond smear the fine crackle into hiss. Echoes ring the floor as much as the pops; a real
// root's pops ring and its floor stays crisp, so the ring belongs to the pop's source. Tried and left out: random sizes for the gas
// pockets (log-normal) left the gaps' spread unmoved and made the old ruler's spikiness 38 to 115.
// The pool settling (9e, 20 Dec): a landed drop's metal stands under the arc until the engine's liquid step (once a frame) spreads it, so
// the arc's length jumped back at every frame's start, 60 clicks a second (half the engine's big changes). A real pool spreads a drop's bump
// over its capillary time, sqrt(rho r^3 / gamma), about 3 ms for 1.2 mm of liquid steel (7,000 kg/m3, 1.5 N/m): so a change on a frame's
// first sub-step is followed over settle seconds, not the arc's 20 microseconds.
function render(pw, hs, o, pd, pa, pk, pg, pf) {
  o = Object.assign({ sr: 44100, rise: 2e-5, kick: .15, dec: 5e-4, fry: 7e-4, frytight: 0, rd0: .6, fl: 0, thr: 10, ref: 1.275e5, lvl: .125, la0: 1.6, wander: .5, wf: 25, seed: 7, gx: 1.25, eq: ROOT.eq, ring: ROOT.ring, tube: ROOT.tube, pipe: 202.7, keyhole: 1, k0: .45,
    mb: 3e4, mbp: 9e-4, mba: 2.7, mbc: 20, body: 1.3e-3, settle: 3e-3, mbw: .7, lam: [.6, 2], gamma: 1.5, rho: 7000, evw: .2, erise: 3e-4, epow: 1.5, elec: .25, swet: 3e-4, gb: .02, gt: [1e-4, 5e-4] }, o || {});
  const sr = o.sr, r = rng(o.seed), T = hs.reduce((a, b) => a + b, 0), n = Math.ceil(T * sr) + 2;
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  // the power at audio rate. Small changes (under thr watts a sub-step: the drop growing, the tip burning back) are the engine sampling a
  // smooth change, so they're joined smoothly (linear between sub-step centres; held as steps they'd buzz at the engine's own rate). Bigger
  // ones are events: a step taken up at a random moment inside its sub-step, followed with the arc's rise time, and setting the root jumping
  // (kick times the change, dying over dec)
  const ev = [], sm = new Float64Array(pw.length); let t = 0, off = 0;
  for (let k = 0; k < pw.length; k++) { const d = k ? pw[k] - pw[k - 1] : 0; if (Math.abs(d) > o.thr) { ev.push([t + r() * hs[k], d, pf && pf[k] ? 1 : Math.abs(d) < o.elec * Math.max(pw[k], pw[k - 1]) ? 2 : d < 0 ? 3 : 0, pd && o.epow ? Math.pow(Math.max(.2, (pd[k - 1] || o.rd0) / o.rd0), o.epow) : 1, pd && pd[k] < .5 * (pd[k - 1] || 0) ? pd[k - 1] : 0]); off += d } sm[k] = pw[k] - off; t += hs[k] }
  const P = new Float64Array(n), a = 1 - Math.exp(-1 / (sr * o.rise));
  let ae = 1 - Math.exp(-1 / (sr * (o.erise || o.rise)));
  const ad = Math.exp(-1 / (sr * o.dec)), as = 1 - Math.exp(-1 / (sr * o.settle)); let stS = 0, curS = 0, stD = 0, curD = 0;
  const kf = pk ? new Float64Array(n) : null, ak = 1 - Math.exp(-1 / (sr * .005));   // the keyhole's drive each sample, eased over 5 ms (the engine's is per frame)
  let tc = hs[0] / 2, k = 0, e = 0, stp = 0, cur = 0, amp = 0, wn = 0, kv = pk ? (pk[0] || 0) / o.k0 : 0; const aw = 1 - Math.exp(-2 * Math.PI * o.wf / sr), gw = Math.sqrt(2 * sr / (2 * Math.PI * o.wf));
  // the surge to the power gx, over its mean so the bursts' mean rate stays mb
  let gm = 1; if (pg && pg.length) { gm = 0; for (let i = 0; i < pg.length; i++) gm += Math.pow(pg[i] || 1, o.gx); gm /= pg.length }
  const rb = rng(o.seed * 7919 + 13), ab = Math.exp(-1 / (sr * o.body)); let bt = 0, bc = 0; const rg = [], gpl = [];
  // a ripple of amplitude A W ringing under the arc (see above); the engine's own big changes (a drop leaving or landing) set one ringing too, a share evw of the change
  const ripple = A => { const lam = o.lam[0] * Math.pow(o.lam[1] / o.lam[0], rb()) * 1e-3, kk = 2 * Math.PI / lam, w = Math.sqrt(o.gamma * kk * kk * kk / o.rho) / sr; rg.push([A, 0, ab * Math.cos(w), ab * Math.sin(w)]) };   // the micro-bursts: their own random stream; target and level; the ripples ringing [re, im, rotation re, im]
  for (let s = 0; s < n; s++) { const ts = s / sr;
    while (k < pw.length - 1 && tc + (hs[k] + hs[k + 1]) / 2 < ts) { tc += (hs[k] + hs[k + 1]) / 2; k++ }
    const u = k < pw.length - 1 ? Math.min(1, Math.max(0, (ts - tc) / ((hs[k] + hs[k + 1]) / 2))) : 0, base = sm[k] + (k < pw.length - 1 ? (sm[k + 1] - sm[k]) * u : 0);
    while (e < ev.length && ev[e][0] <= ts) { const [, d, kind, sl, rl] = ev[e]; if (kind === 1) stS += d; else { if (kind === 2) { stD += d; ae = 1 - Math.exp(-1 / (sr * o.erise * sl));
        if (rl && o.gb > 0) { const ed = () => Math.max(1, Math.round(o.gt[0] * Math.pow(o.gt[1] / o.gt[0], rb()) * sr)); gpl.push([s, ed(), ed(), o.gb * Math.pow(rl / o.rd0, 3)]) } } else if (kind === 3) { stD += d; ae = 1 - Math.exp(-1 / (sr * o.swet)) } else stp += d; amp += o.kick * Math.abs(d); if (o.evw > 0) ripple(d * o.evw) } e++ }
    cur += (stp - cur) * a; curD += (stD - curD) * ae; curS += (stS - curS) * as; amp *= ad;
    wn += (gauss() * gw - wn) * aw; const la = pa ? pa[k] || 0 : o.la0, long = Math.max(0, la - o.la0) / o.la0;
    const ride = (pd ? o.fl + (pd[k] || 0) / o.rd0 : 1) * (pg ? Math.pow(pg[k] || 1, o.gx) / gm : 1) * (la / o.la0) * Math.max(0, 1 + o.wander * long * wn), Pt = base + cur + curD + curS;
    const fr = (o.frytight + o.fry * long) * ride;
    // this sample's bursts (Poisson: rate times the sample's length, almost never more than one)
    let q = o.mb * ride / sr; while (rb() < q) { const A = Pt * o.mbp * Math.min(o.mbc, Math.pow(rb() + 1e-12, -1 / o.mba)); bt += A * (1 - o.mbw);
      if (o.mbw > 0) ripple(A * o.mbw);
      q -= 1 }
    let ring = 0; for (let i = rg.length - 1; i >= 0; i--) { const z = rg[i], x0 = z[0]; z[0] = x0 * z[2] - z[1] * z[3]; z[1] = x0 * z[3] + z[1] * z[2]; ring += z[0];
      if (Math.abs(z[0]) + Math.abs(z[1]) < 1e-3 * Pt * o.mbp) rg.splice(i, 1) }
    bt *= ab; bc += (bt + ring - bc) * a;
    let gas = 0; for (let i = gpl.length - 1; i >= 0; i--) { const [s0, n1, n2, B] = gpl[i], j = s - s0; if (j >= n1 + n2) { gpl.splice(i, 1); continue }
      gas += B * (j < n1 ? .5 - .5 * Math.cos(Math.PI * j / n1) : .5 + .5 * Math.cos(Math.PI * (j - n1) / n2)) }
    P[s] = Pt * (1 + fr * gauss()) + amp * gauss() + bc + gas * Pt;
    if (kf) { kv += ((pk[k] || 0) / o.k0 - kv) * ak; kf[s] = kv } }
  // pressure: the rate of change of the power
  let x = new Float64Array(n); for (let s = 1; s < n; s++) x[s] = (P[s] - P[s - 1]) * sr;
  // between the arc and the ear: the fitted bands (gains blended smoothly between band centres, in the frequency domain) and the pipe's notes
  x = shape(x, sr, o.eq);
  // the pipe's wall rings as each pop strikes it (every pass), and its inside returns the part of the arc that plays through the root
  for (const [f, q, gdb] of o.ring) { const g = Math.pow(10, gdb / 20) - 1; if (g <= 0) continue; const y = reson(x, sr, f, q); for (let s = 0; s < n; s++) x[s] += g * y[s] }
  if (o.keyhole > 0 && o.tube) { const xin = kf ? x.map((v, s) => v * kf[s] * o.keyhole) : x.map(v => v * o.keyhole), r = tube(xin, sr, o.tube.d.map(ms => ms * o.pipe / 202.7), o.tube.w);
    for (let s = 0; s < n; s++) x[s] += r[s] }
  // one fixed scale (o.ref: the pressure the 90 A root makes shows at 0.1 times lvl), so a louder arc is louder. lvl 1/8 (9e, 20 Dec): at 0.1 the
  // crackle's peaks (12 to 30 times its average, as a real root's) clipped a 16-bit file; a player turns it up
  let m = 0; for (let s = 0; s < n; s++) m += x[s] * x[s]; m = Math.sqrt(m / n);
  const out = new Float32Array(n); for (let s = 0; s < n; s++) out[s] = x[s] / o.ref * .1 * o.lvl; out.rms = m; return out;
}
// the pipe's inside as repeats: r = sum of w_i (x + r) d_i ms earlier (the root's sound coming back out of the pipe, and back again)
function tube(x, sr, d, w) { const D = d.map(ms => Math.max(1, Math.round(ms * 1e-3 * sr))), r = new Float64Array(x.length);
  for (let s = 0; s < x.length; s++) { let a = 0; for (let i = 0; i < D.length; i++) { const k = s - D[i]; if (k >= 0) a += w[i] * (x[k] + r[k]) } r[s] = a } return r }
// a two-pole resonator at f Hz, quality q, peak gain 1
function reson(x, sr, f, q) { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), b0 = al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al, y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let s = 0; s < x.length; s++) { const v = (b0 * x[s] - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[s]; y2 = y1; y1 = v; y[s] = v } return y }
// gains in dB at the twelve bands' centres (log-spaced), interpolated in log frequency, flat outside; done with one big FFT
function shape(x, sr, eq) {
  if (!eq || eq.every(v => !v)) return x;
  let N = 1; while (N < x.length) N <<= 1; const re = new Float64Array(N), im = new Float64Array(N); re.set(x); fft(re, im, false);
  const cs = eq.map((_, j) => Math.log(Math.sqrt(ED[j] * ED[j + 1])));
  for (let k = 0; k <= N / 2; k++) { const f = k * sr / N, lf = Math.log(Math.max(f, 1)); let g;
    if (lf <= cs[0]) g = eq[0]; else if (lf >= cs[cs.length - 1]) g = eq[eq.length - 1]; else { let j = 0; while (cs[j + 1] < lf) j++; const u = (lf - cs[j]) / (cs[j + 1] - cs[j]); g = eq[j] * (1 - u) + eq[j + 1] * u }
    const G = Math.pow(10, g / 20); re[k] *= G; im[k] *= G; if (k > 0 && k < N / 2) { re[N - k] *= G; im[N - k] *= G } }
  fft(re, im, true); return re.slice(0, x.length);
}
function fft(re, im, inv) { const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let len = 2; len <= N; len <<= 1) { const ang = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr } } }
  if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N } }
const API = { render, ROOT, ED, tube };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.ARCVOICE = API;
})();
