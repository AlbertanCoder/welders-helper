'use strict';
// play/tack.js: the tacks (Shad 12 Dec, gear step 7), with the tack clamp only. Once Griff's passed the fit-up (play/fitup.js), four tacks
// about an inch long, 1:30 and 4:30, over the pipe, then 10:30 and 7:30, through the root's own routine (play/weld.js WELD.runPass with tack
// windows): hood nods, stances, the step over the pipe. You hand him the rods and catch his stubs (helper), or run them yourself (welder).
// The tacks stay; the root runs over them. Then you pull the clamp (fitup.js 'unclamp').
// The no-tack clamp (Shad 12 Dec: "you can't weld through the pipe clamps"; his pick "gaps first, pull, finish"): no tacks; the root goes
// in the four open bays between its cross plates first ('bays', clamp on), the clamp comes off, then the root pass finishes the pieces
// that were under the bars and ties into the bays (WELD.ROOTP.tacks = those pieces).
// PLAY.job.tack = {tacks, faults, time, line}; PLAY.job.bays = {bays, faults, time, line}
(function(){
const PLAY=window.PLAY,S=PLAY.state;
const pick=a=>a[Math.floor(Math.random()*a.length)];
let built=false;const TB=[],TG=[],WINS=[[],[]],BB=[],BG=[],BWINS=[[],[]],FIN=[[],[]];const TK={ph:'idle',bot:null,kind:null};
// the no-tack clamp's open bays: between its cross plates (1, 3, 5, 7, 9 and 11 o'clock, 30 mm wide, parts/gear.js) and clear of the toggle
// at 12 and the hinge at 6: centred on 2, 4, 8 and 10 o'clock, 41 degrees each, so the rod and stinger never come near a plate
const BAY_C=[2,4,8,10].map(c=>c*Math.PI/6),BAY_H=.36,TIE=.008;/* half a bay (rad); how far the finishing root runs back over each bay's ends (u) */
// the tack windows (u along each side) at the half-hours: each about 25 mm of weld
function windows(){const W=window.WELD,half=.0125/(W.SPAN*W.RB());
 for(const c of[1,3,5,7].map(k=>k*Math.PI/4)){let best=null;
  for(const s of[1,2])for(let i=0;i<=W.N;i++){const u=i/W.N,ph=W.phAt(s,u),d=Math.abs(Math.atan2(Math.sin(ph-c),Math.cos(ph-c)));if(!best||d<best.d)best={s,u,d}}
  WINS[best.s-1].push([best.u-half,best.u+half])}
 for(const w of WINS)w.sort((a,b)=>a[0]-b[0]);
 // the bays: every u on one side within BAY_H of the bay's centre; the finishing root: what's left of each side, tied into the bays
 for(const c of BAY_C){let side=null,lo=9,hi=-9;for(const s of[1,2])for(let i=0;i<=W.N;i++){const u=i/W.N,ph=W.phAt(s,u),d=Math.abs(Math.atan2(Math.sin(ph-c),Math.cos(ph-c)));
   if(d>BAY_H)continue;if(side==null)side=s;if(s!==side)continue;lo=Math.min(lo,u);hi=Math.max(hi,u)}if(side)BWINS[side-1].push([lo,hi])}
 for(let s=0;s<2;s++){const w=BWINS[s].sort((a,b)=>a[0]-b[0]);let a=0;for(const b of w){FIN[s].push([a,b[0]+TIE]);a=b[1]-TIE}FIN[s].push([a,1.02])}}/* the last runs on to the side's end: the root's own end-of-side */
// a tack bead: the root's ribbon, a shade smaller (the root covers it), squashed flat into the joint everywhere outside the windows
function build(){const W=window.WELD;if(!W||!W.beadMat())return;windows();const gm=W.GLOW[0].material,RB=W.RB();
 for(const s of[1,2]){const B=W.beadGeo(s,{r:RB,h:W.H0*.9,w:W.W0*.9}),P=B.g.attributes.position;
  for(let i=0;i<=W.N;i++){const u=i/W.N;if(WINS[s-1].some(w=>u>=w[0]-.5/W.N&&u<=w[1]+.5/W.N))continue;const ph=W.phAt(s,u);
   for(let k=0;k<B.M;k++)P.setXYZ(i*B.M+k,Math.sin(ph)*(RB-.0008),PY+Math.cos(ph)*(RB-.0008),0)}
  P.needsUpdate=true;B.g.computeVertexNormals();
  B.mesh=new THREE.Mesh(B.g,W.beadMat());B.mesh.visible=false;WELD.jf().add(B.mesh);const L=new THREE.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;WELD.jf().add(L);TB.push(B);TG.push(L)}
 // the bays' root: root-sized (a hair under, so the finishing root's ribbon covers it), flat outside the bays
 for(const s of[1,2]){const B=W.beadGeo(s,{r:RB,h:W.H0*.97,w:W.W0*.97}),P=B.g.attributes.position;
  for(let i=0;i<=W.N;i++){const u=i/W.N;if(BWINS[s-1].some(w=>u>=w[0]-.5/W.N&&u<=w[1]+.5/W.N))continue;const ph=W.phAt(s,u);
   for(let k=0;k<B.M;k++)P.setXYZ(i*B.M+k,Math.sin(ph)*(RB-.0008),PY+Math.cos(ph)*(RB-.0008),0)}
  P.needsUpdate=true;B.g.computeVertexNormals();
  B.mesh=new THREE.Mesh(B.g,W.beadMat());B.mesh.visible=false;WELD.jf().add(B.mesh);const L=new THREE.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;WELD.jf().add(L);BB.push(B);BG.push(L)}
 built=true;
 if(PLAY.before('bays')){PLAY.job.bays={skipped:true,bays:4,faults:[],line:''};W.ROOTP.tacks=FIN;if(!PLAY.before('root'))showBays()}// started past them: in, clamp off
 STEPS.push(()=>{if(PLAY.job.root&&BB[0]&&BB[0].mesh.visible)for(const B of BB)B.mesh.visible=false});/* under the finished root now (the grind lowers the root's crown) */
 if(PLAY.before('tack')||PLAY.JOBS.indexOf('tack')<0&&PLAY.before('root')&&PLAY.job.clampKind!=='notack')show();// started past it: the tacks are in
 if(PLAY.before('tack'))PLAY.job.tack={skipped:true,tacks:4,faults:[],line:''}}
function show(){for(const B of TB){B.mesh.visible=true;B.g.setDrawRange(0,window.WELD.N*36)}}
function showBays(){for(const B of BB){B.mesh.visible=true;B.g.setDrawRange(0,window.WELD.N*36)}}
// ---------- the job
const atJoint=()=>Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6;
PLAY.ACTS.unshift({label:()=>PLAY.welder()?'Tack it':'Help Griff tack it',can:()=>built&&PLAY.JOBS.includes('tack')&&PLAY.ready('tack')&&!PLAY.job.tack&&TK.ph==='idle'&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>start('tack')});
PLAY.ACTS.unshift({label:()=>PLAY.welder()?'Root between the bars':'Help Griff root the bays',can:()=>built&&PLAY.JOBS.includes('bays')&&PLAY.ready('bays')&&!PLAY.job.bays&&TK.ph==='idle'&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>start('bays')});
function start(kind){if(TK.ph!=='idle')return;kind=kind||(PLAY.JOBS.includes('bays')?'bays':'tack');TK.ph='weld';TK.kind=kind;const W=window.WELD,bays=kind==='bays';
 W.runPass({name:bays?'bays':'tack',beads:bays?BB:TB,glows:bays?BG:TG,rods:2.5,heat:1,want:window.AMPS?AMPS.WANT:130,tacks:bays?BWINS:WINS,done:bays?endBays:end});if(TK.bot!=null)W.G.bot=TK.bot;
 if(bays){PLAY.say(pick(W.G.gm?["Helper: Rods are warm. Root 'er between the bars, Griff.","Helper: Can's full. Four bays, Griff."]:["Griff: Root in the bays first, then you pull the clamp. Rod.","Griff: Between the bars. Rod, butt first."]),4);return}
 PLAY.say(pick(W.G.gm?["Helper: Rods are warm. Four tacks, Griff.","Helper: Can's full. Tack 'er, Griff."]:["Griff: Four tacks, then you pull the clamp. Rod.","Griff: Let's tack 'er. Rod, butt first."]),4)}
function end(r){TK.ph='done';show();const W=window.WELD,n=W.G.tacks||4,me=W.G.gm,at=[...new Set(r.faults.map(f=>f.clock))].slice(0,2).join(' and ');
 const line=r.faults.length?(me?`Helper: Bit ugly at ${at}, Griff. They'll hold. Clamp's next.`:`Griff: Tacked, but they're ugly at ${at}. Pull the clamp.`):pick(me?["Helper: Four tacks, Griff. Clamp's next.","Helper: Tacked. She's not going anywhere."]:["Griff: That's tacked. Pull the clamp.","Griff: Four tacks. She's not going anywhere. Pull your clamp."]);
 PLAY.job.tack={tacks:n,faults:r.faults,time:r.time,line};PLAY.say(line,4)}
function endBays(r){TK.ph='done';showBays();const W=window.WELD,me=W.G.gm,at=[...new Set(r.faults.map(f=>f.clock))].slice(0,2).join(' and ');W.ROOTP.tacks=FIN;
 const line=r.faults.length?(me?`Helper: Bit rough at ${at}, Griff. Clamp's next.`:`Griff: Bays are in, rough at ${at}. Pull the clamp.`):pick(me?["Helper: Bays are in. I'll pull the clamp, Griff.","Helper: Four bays. Clamp's coming off."]:["Griff: Bays are in. Pull the clamp.","Griff: That's the bays. Get that clamp off."]);
 PLAY.job.bays={bays:W.G.tacks||4,faults:r.faults,time:r.time,line};PLAY.say(line,4)}
window.__TK={TK,WINS,BWINS,FIN,start,on:()=>TK.ph==='weld',bot:m=>{TK.bot=m;if(window.WELD&&TK.ph==='weld')WELD.G.bot=m}};
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('tack',e)}};
})();
