// The puddle as a pool of liquid steel with weight (Shad 17 Dec: dripping and sagging metal has to come from the real thing, not a timer).
// Root pass only for now (PLAN.md Stage 2: "Build it for the root first"). runrod.js feeds it and reads RR.sag, RR.ahead and the drips from it.
//
// What holds a puddle in the joint is surface tension. What pulls it out is its own weight. Which way the weight pulls depends on where you are
// on the pipe: on top it pushes the metal INTO the joint, down the side it pulls it along the joint ahead of you, underneath it pulls it OUT.
//
//   metal in      the rod burns off faster with more amps: about 46 cubic mm a second at the right amps (1/8 rod, plus the pipe it melts in)
//   metal out     it freezes at the back. At the right heat a bit of metal stays liquid about 1.7 s (an 8 mm pool at 4 mm a second); hotter
//                 steel round it freezes slower, so too hot or too slow means a bigger pool
//   will it hold  the pool's weight against surface tension is one number, the Bond number: density x gravity x size squared / surface tension.
//                 Under 1 the skin wins and the pool holds its shape. Over 1 the weight wins and the extra slumps to the low side
//   the drip      slumped metal hangs from the root opening until it is too heavy for its neck (Tate's law, with the usual 0.6 for what
//                 really breaks away): about 37 cubic mm, a ball about 4 mm across. The pool keeps moving, so what slumps is left behind as a sag in about two seconds; the
//                 rest freezes into the bead as a sag (Shad 17 Dec: it shouldn't drip that much). It can't drip more than the rod has put in
//
// GUESSES for Griff: how much slower hot steel freezes (the 1.3 power), the 1 mm neck the hanging metal breaks from, and the 1.7 seconds a sag takes to be left behind and freeze
// once you've fixed the heat. The rest is book numbers: liquid steel 7000 kg/m3, surface tension 1.5 N/m.
window.PUDDLE = (() => {
  const RHO = 7000, GAM = 1.5, G0 = 9.81, QIN = 46, TAU = 1.7, R0 = 4, V0 = QIN * TAU, NECK = .45, LEAVE = (typeof process !== 'undefined' && +process.env.LEAVE) || 1.7;
  const DROP = .6 * 2 * Math.PI * (NECK * 1e-3) * GAM / (RHO * G0) * 1e9;            // cubic mm that breaks away
  const P = { V: V0, S: 0, r: R0, bo: 0, boA: 0, out: 0, along: 0, sag: 0, aheadT: 0, drops: 0, dropV: DROP, dropD: 2 * Math.cbrt(3 * DROP / (4 * Math.PI)), fed: 0, force: null };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function reset() { P.V = V0; P.S = 0; P.sag = 0; P.fed = 0; P.aheadT = 0; E = null }
  // o: k the heat (1 is right: amps against travel speed), amps (1 is the amps asked for), clock (hours from 12, 0 to 6), err (rod angle off,
  // minus is pushing instead of dragging). Returns true on the step a drop lets go.
  // ---- Beta (Shad, 20 Dec): Settings > Beta swaps in the lab's welding engine (play/weldphys.js) for this pool. NOT DONE, will have bugs: the
  // engine runs the root's heat, liquid and drips at Low detail beside the game's hand (the heat k sets the travel, 4.5 mm/s over k; the
  // clock sets gravity; err the drag; the amps the machine, 130 A asked) and its pool sets what the game reads: the sag and the drops (the
  // engine's drips through the root), how far the metal runs ahead (the gap's metal 2 to 5 mm ahead of the tip), the pool's size. The old
  // pool stays the default, and runs until the engine's script has loaded.
  let E = null, wantE = false;
  const betaOn = () => !!(typeof window !== 'undefined' && window.PLAY && PLAY.beta && PLAY.beta());
  function loadE() { if (typeof window === 'undefined' || window.WELDPHYS || wantE || typeof document === 'undefined') return; wantE = true; const s = document.createElement('script'); s.src = 'play/weldphys.js'; document.head.appendChild(s) }
  function betaStep(dt, o) {
    const W = window.WELDPHYS, newRod = S => W.rod(S, '6010-5/32', { amps: 130, dig: .3 }, { seed: 5 + (E ? E.n++ : 0) });
    if (!E) { const S = W.create({ detail: 'low', joint: 'vee', T0: 293, gap: 2, land: 1.6 }); E = { S, n: 1, y: 0, t: 0, tz: 1.6, acc: 0, d0: 0 }; E.R = newRod(S); E.d0 = S.dripV }
    const S = E.S, a = o.amps || 1, k = Math.max(.2, o.k || 1), th = (o.clock || 0) * Math.PI / 6, g = [0, Math.sin(th), -Math.cos(th)];
    if (E.R.L < 40) { E.R = newRod(S); E.tz = 1.6; E.t = 0 }
    const R = E.R; R.machine.amps = 130 * a;
    const v = Math.min(9, Math.max(1, 4.5 / k)), ln = Math.max(-20, Math.min(40, 15 + 20 * (o.err || 0))) * Math.PI / 180, d = [0, -Math.sin(ln), -Math.cos(ln)];
    E.acc = Math.min(E.acc + dt, 2 / 60);
    while (E.acc >= 1 / 60 - 1e-9) { E.acc -= 1 / 60; const h = 1 / 60; E.y += v * h; E.t += h;
      if (E.t >= .1) { if (R.state === 'arc') E.tz += .25 * (1.6 - R.La); else if (R.state === 'short' || R.state === 'stuck') E.tz += .08; else E.tz -= .1; E.tz = Math.max(0, Math.min(12, E.tz)) }
      const tip = E.t < .1 ? [1.2, E.y, 1.5] : [0, E.y, E.tz]; R.step(h, { h: [tip[0] - d[0] * R.L, tip[1] - d[1] * R.L, tip[2] - d[2] * R.L], d, g }) }
    // read the pool: the liquid's extent across and along, the drips since last time, the gap's metal 2 to 5 mm ahead of the tip
    const Tl = W.STEEL.Tl; let xa = 1e9, xb = -1e9, ya = 1e9, yb = -1e9, sr = 0, kr = 0, i0 = 0, b = 1e9;
    for (let i = 0; i < S.nx; i++) if (Math.abs(S.xc[i]) < b) { b = Math.abs(S.xc[i]); i0 = i }
    for (let j = 0; j < S.ny; j++) { const yy = S.yOfRow(j); for (let i = 0; i < S.nx; i++) { const c = j * S.nx + i; if (S.zt[c] - S.zb[c] <= 1e-6 || S.T[c * S.nz + S.nz - 1] < Tl) continue;
        xa = Math.min(xa, S.xc[i]); xb = Math.max(xb, S.xc[i]); ya = Math.min(ya, yy); yb = Math.max(yb, yy) }
      if (yy >= E.y + 2 && yy <= E.y + 5) { sr += S.zt[j * S.nx + i0]; kr++ } }
    const wd = xb >= xa ? xb - xa + S.dx : 0, ln2 = yb >= ya ? yb - ya + S.dy : 0, run = kr ? sr / kr : 0;
    P.r = Math.max(.5, Math.sqrt(wd * ln2) / 2); P.V = V0 * (P.r / R0) ** 2; P.out = -Math.cos(th); P.along = Math.sin(th); P.fed += dt * QIN * a;
    const nd = Math.max(0, S.dripV - E.d0); E.d0 = S.dripV; let let_go = false;
    P.S = Math.max(0, P.S - dt * P.S / LEAVE) + nd; if (P.S >= DROP) { P.S -= DROP; P.drops++; let_go = true }
    P.sag = Math.min(1, P.S / DROP); P.aheadT = clamp((run - 1.2) / 1.6, 0, 1); P.beta = { v, wd, len: ln2, run, drip: S.dripV, state: R.state };
    return let_go;
  }
  function step(dt, o) {
    if (!(dt > 0)) return false;
    if (betaOn()) { loadE(); if (window.WELDPHYS) return betaStep(dt, P.force ? Object.assign({}, o, P.force) : o) }
    return stepOld(dt, o);
  }
  function stepOld(dt, o) {
    if (!(dt > 0)) return false; if (P.force) o = Object.assign({}, o, P.force);
    const a = o.amps || 1, k = Math.max(.2, o.k || 1), ph = (o.clock || 0) * Math.PI / 6, n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; let let_go = false;
    P.out = -Math.cos(ph); P.along = Math.sin(ph);                                     // +1 underneath pulls it out of the joint; +1 at 3 o'clock pulls it ahead of you
    for (let i = 0; i < n; i++) {
      const tau = TAU * Math.pow(k, 1.3), c = RHO * G0 * 1e-6 / GAM;                   // Bond number for a pool r mm across the half: c * r * r
      P.r = R0 * Math.sqrt(P.V / V0); P.bo = c * P.r * P.r * Math.max(0, P.out);
      const slump = P.bo > 1 ? Math.min(QIN * a, (P.bo - 1) * 6 * QIN) : 0;            // what surface tension can't hold flows to the low side
      P.V = Math.max(1, P.V + h * (QIN * a - P.V / tau - slump)); P.fed += h * QIN * a;
      P.S = Math.max(0, P.S + h * (slump - P.S / LEAVE));                                // you keep moving: the sag is left behind to freeze into the bead, so only a very hot pool hangs enough to drip
      if (P.S >= DROP) { P.S = 0; P.drops++; let_go = true }
    }
    P.sag = P.S / DROP;
    P.boA = RHO * G0 * 1e-6 / GAM * P.r * P.r * Math.max(0, P.along) * (1 + .5 * Math.max(0, -(o.err || 0)));  // pushing the rod instead of dragging lets it run
    P.aheadT = clamp((P.boA - .53) / .9, 0, 1);                                        // how far past the rod it runs, down the side
    return let_go;
  }
  // for tests/check_puddle.js: hold one heat at one place on the pipe for a while and say what the pool did
  function test(k, clock, amps, secs) {
    const sv = Object.assign({}, P); reset(); P.drops = 0; P.force = null; let first = null, t = 0, sagMax = 0, ahead = 0;
    for (; t < (secs || 30); t += 1 / 60) { if (step(1 / 60, { k, clock, amps: amps || 1 }) && first == null) first = t; sagMax = Math.max(sagMax, P.sag); ahead = P.aheadT }
    const o = { drops: P.drops, first, sagMax, ahead, r: P.r, bo: P.bo, V: P.V, fed: P.fed, dropV: DROP, dropD: P.dropD }; Object.assign(P, sv); return o;
  }
  return { P, step, reset, test, DROP };
})();
