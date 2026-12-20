// play/pipewelder.js: a welder running the engine's root down one side of a level (5G) pipe, 12 to 6 o'clock (the twin's step 8, job 2;
// research/weldphys_design.md, "Step 8"). Plain JavaScript; the same code runs in node (tests/full_root.js) and the lab (lab/weld.html round=1).
// What he does, as a real pipeline welder does on a downhill 6010 root:
//   - gravity moves with him: at clock angle th (0 at 12, 90 degrees at 3) it is [0, sin th, -cos th] in the engine's window frame;
//   - the rod's drag from the game's own angle by position (play/rodpad.js RODPAD.ideal: about 12 degrees on top, 23 down the side so the
//     arc holds the puddle up, 8 underneath) and his push underneath (RODPAD.need), which shortens the arc;
//   - the amps called down by twos past about 4:30 (play/runrod.js wantAt: 10 down for the bottom; Griff calls twos);
//   - his speed read off the puddle: he keeps it the size he likes (its width) and speeds up when it runs ahead into the gap;
//   - the rod change when the rod is down to a stub: a flick out, a few seconds for the helper to slap a new rod in, the new rod struck just
//     ahead of the crater and dragged back into it, a moment there, then on.
// WELDER.create(W, S, o) -> { step(dt) -> {R, pose, state}, log, clock, y }. o: rod, amps, drop, v, arc, push, R (the root's radius, mm), c0, c1
// (clocks to start and end), stub (mm of rod left beyond the holder when he stops), change (s), wAim and runAim (the puddle he likes: its width,
// and the gap's metal 2 to 5 mm ahead; set to the engine's own at 12 o'clock with the nominal hand), kw and kr (how much he speeds up per unit
// off; kr 1: with 0.25 he carried too little speed down the side and left 12 mm of cold lap at 3 o'clock, as a real welder would), stiff
// (true: the 12 o'clock hand carried all the way down: the same drag, arc, amps and speed, for the checks).
(function () {
'use strict';
const SS = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
const ideal = c => 12 + 11 * SS(c, .6, 2.2) * (1 - SS(c, 3.8, 5.2)) - 4 * SS(c, 4.6, 5.6);   // RODPAD.ideal, degrees of drag
const need = c => .35 * SS(c, 4.5, 5.4);                                                     // RODPAD.need, the push underneath
const LOW = c => SS(c, 4.2, 4.7);                                                           // runrod.js: the bottom's drop
const gAt = c => { const th = c * Math.PI / 6; return [0, Math.sin(th), -Math.cos(th)] };

function create(W, S, o) {
  o = Object.assign({ rod: '6010-5/32', amps: 130, drop: 10, dig: .3, v: 4.5, arc: 1.6, push: .6, R: 104.8, c0: 0, c1: 6, stub: 45, change: 6, seed: 5,
    react: .5, wAim: 5.6, runAim: 1.2, kw: .6, kr: 1, vMin: .7, vMax: 1.5, stiff: false, holdMax: .3 }, o || {});
  const Tl = W.STEEL.Tl; let i0 = 0, b = 1e9; for (let i = 0; i < S.nx; i++) if (Math.abs(S.xc[i]) < b) { b = Math.abs(S.xc[i]); i0 = i }
  const me = { o, R: null, rods: 0, y: 0, t: 0, v: o.v, tz: o.arc, state: 'strike', st: 0, stops: [], starts: [], calls: [], log: [], amps: o.amps, lean: ideal(o.c0), aim: o.arc, w: o.wAim, run: o.runAim };
  me.clock = y => o.c0 + (y / o.R) * 6 / Math.PI;
  me.yAt = c => (c - o.c0) * o.R * Math.PI / 6;
  const newRod = () => { me.R = W.rod(S, o.rod, { amps: me.amps, dig: o.dig }, { seed: o.seed + 17 * me.rods }); me.rods++ };
  // what he sees: the puddle's width (the widest liquid across a row) and the gap's metal 2 to 5 mm ahead of the tip
  const look = () => { let wd = 0; for (let j = 0; j < S.ny; j++) { let xa = 1e9, xb = -1e9; for (let i = 0; i < S.nx; i++) { const c = j * S.nx + i;
      if (Math.abs(S.xc[i]) > 8 || S.zt[c] - S.zb[c] <= 1e-6 || S.T[c * S.nz + S.nz - 1] < Tl) continue; if (S.xc[i] < xa) xa = S.xc[i]; if (S.xc[i] > xb) xb = S.xc[i] }
      if (xb >= xa) wd = Math.max(wd, xb - xa + S.dx) }
    let sr = 0, kr = 0; for (let yy = me.y + 2; yy <= me.y + 5.01; yy += S.dy) { const j = Math.floor((yy - S.Y0) / S.dy); if (j < 0 || j >= S.ny) continue; sr += S.zt[j * S.nx + i0]; kr++ }
    return [wd, kr ? sr / kr : 0] };
  newRod();
  me.step = dt => {
    const R = me.R; me.t += dt; me.st += dt; const c = me.clock(me.y), g = gAt(c);
    me.lean = o.stiff ? ideal(o.c0) : ideal(c); const th = me.lean * Math.PI / 180, d = [0, -Math.sin(th), -Math.cos(th)];
    if (me.state === 'change') {                     // the rod's out: the arc's off, the crater cools while the helper slaps a new rod in
      me.tz = Math.min(150, me.tz + 2); const tip = [0, me.y, me.tz]; R.step(dt, { h: [tip[0] - d[0] * R.L, tip[1] - d[1] * R.L, tip[2] - d[2] * R.L], d, g });
      if (me.st >= o.change) { newRod(); me.state = 'strike'; me.st = 0; me.tz = me.aim; me.yc = me.y; me.y += 3; me.starts.push({ y: me.y, c: me.clock(me.y), t: me.t }) }
      return { R: me.R, state: me.state, g };
    }
    if (me.state === 'done') { me.tz = Math.min(150, me.tz + 2); const tip = [0, me.y, me.tz]; R.step(dt, { h: [tip[0] - d[0] * R.L, tip[1] - d[1] * R.L, tip[2] - d[2] * R.L], d, g }); return { R, state: me.state, g } }
    // the amps he's called for (by twos), his push underneath (a shorter arc), and how fast he goes
    const want = o.stiff ? o.amps : o.amps - 2 * Math.round(o.drop * LOW(c) / 2); if (want !== me.amps) { me.amps = want; me.calls.push({ c, amps: want }) } R.machine.amps = me.amps;
    me.aim = o.stiff ? o.arc : o.arc - o.push * need(c) / .35;
    let v = 0;
    if (me.state === 'strike') { if (me.st > .1) { if (me.yc != null) { v = -3 / .4; if (me.y <= me.yc) { me.y = me.yc; me.state = 'hold'; me.st = 0 } } else { me.state = 'weld'; me.st = 0 } } }
    // holdMax (s): how long he may warm the crater for a puddle again the size he likes (Griff: "warm 'er up before you drop in"). Tried at 2 s
    // (19 Dec, night): the tie-in's cold lap went from 3.6 to 8.4 mm (the metal piled in the crater runs over cold steel), its pores 11 to 7. So 0.3 s,
    // the tie-in's own work is step 8's job 4.
    else if (me.state === 'hold') {
      const [wd] = look(); me.w = wd; if ((me.st > .3 && S.liquidAt(0, me.yc - 1) && wd >= .8 * o.wAim) || me.st > o.holdMax) { me.state = 'weld'; me.st = 0; me.yc = null } }
    else { const [wd, run] = look(), k = 1 - Math.exp(-dt / o.react); me.w += (wd - me.w) * k; me.run += (run - me.run) * k;
      const f = Math.max(o.vMin, Math.min(o.vMax, 1 + o.kw * (me.w - o.wAim) / o.wAim + o.kr * (me.run - o.runAim))); me.v += (o.v * (o.stiff ? 1 : f) - me.v) * k; v = me.v }
    me.y += v * dt;
    if (me.st >= .1 || me.state !== 'strike') { if (R.state === 'arc') me.tz += .25 * (me.aim - R.La); else if (R.state === 'short' || R.state === 'stuck') me.tz += .08; else me.tz -= .1; me.tz = Math.max(0, Math.min(12, me.tz)) }
    const tip = me.state === 'strike' && me.st < .1 ? [1.2, me.y, 1.5] : [0, me.y, me.tz];
    const pose = { h: [tip[0] - d[0] * R.L, tip[1] - d[1] * R.L, tip[2] - d[2] * R.L], d, g }; R.step(dt, pose);
    if (me.state === 'weld' && R.L <= o.stub) { me.state = 'change'; me.st = 0; me.stops.push({ y: me.y, c, t: me.t }) }
    if (me.state === 'weld' && c >= o.c1) { me.state = 'done'; me.st = 0; me.stops.push({ y: me.y, c, t: me.t, end: true }) }
    // his log, every 0.1 hour of the clock: what he did and what the puddle did, and the root's inside and outside 12 to 14 mm behind
    if (!me.log.length || c - me.log[me.log.length - 1].c >= .1) { let sIn = 0, sOut = 0, kk = 0;
      for (let j = 0; j < S.ny; j++) { const yy = S.yOfRow(j) - me.y; if (yy < -14 || yy > -12) continue; const q = j * S.nx + i0; sIn += -S.zb[q]; sOut += S.zt[q]; kk++ }
      me.log.push({ c, t: me.t, amps: me.amps, lean: me.lean, aim: me.aim, La: R.La, v: me.v, w: me.w, run: me.run, cBehind: me.clock(me.y - 13), inside: kk ? sIn / kk : NaN, outside: kk ? sOut / kk : NaN, rod: me.rods, L: R.L }) }
    return { R, pose, state: me.state, g };
  };
  return me;
}
const API = { create, ideal, need, LOW, gAt };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.PIPEWELDER = API;
})();
