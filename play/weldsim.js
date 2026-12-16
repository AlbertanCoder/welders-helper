'use strict';
// play/weldsim.js: the weld by itself (Shad 15 Dec: "turn the welding game into a realistic pipe welding simulation"). 8-inch line pipe, fitted and tacked
// before you get there. Press Start and you're at the joint: root, grind it, hot pass, brush, fill, brush, cap, buff, film. No walking, no orange
// button and nobody goes to the truck: each job starts the next (SEQ), and the amps come off the remote at the pipe (play/welder.js, A.here).
// Only runs when window.MODE is 'weld' (play.html). The jobs themselves are the same ones the crew day uses.
(function(){
if(window.MODE!=='weld')return;
const PLAY=window.PLAY,S=PLAY.state,SEQ=['root','rootgrind','hot','brush1','fill','brush2','cap','buffcap'];
const D={t:0,wait:0,up:0,on:true,log:[]};
const free=()=>!PLAY.tool&&!S.busy&&!(window.AMPS&&AMPS.on())&&!(window.LOOKIN&&LOOKIN.on())&&!(window.CUTAWAY&&CUTAWAY.on())&&!(window.UI&&UI.screen)&&!PLAY.paused;
const cur=()=>SEQ.find(j=>!PLAY.job[j]);
// what starts each job, once nothing's in your hands. Returns true when it did something
function go(j){const H=window.__HP,F=window.__FC;
 if(j==='root'){if(!D.set){D.set=true;AMPS.amps=112+Math.floor(Math.random()*8);AMPS.open('set',{want:AMPS.WANT,pass:'root'},r=>{PLAY.job.amps=r;PLAY.say(Math.abs(r.off)<=2?`Helper: ${r.set}. Dialled, Griff.`:`Helper: ${r.set}? The root likes ${r.want}. Your call.`,3)});return true}__W.enter();return true}
 if(j==='rootgrind'){__RG.enter('grind');return true}if(j==='brush1'){__RG.enter('brush');return true}
 if(j==='hot'){if(H.H.ph==='amps'){H.amps();return true}if(H.H.ph==='ready'){H.start();return true}return false}
 if(j==='fill'||j==='cap'){const p=F.JS[j].ph;if(p==='amps'){F.amps(j);return true}if(p==='ready'){F.start(j);return true}return false}
 if(j==='brush2'){__BC.enter('fill');return true}if(j==='buffcap'){__BC.enter('cap');return true}return false}
const GAP={root:.6,rootgrind:3.2,hot:2.2,brush1:2.6,fill:2,brush2:2.6,cap:2,buffcap:3};/* s between jobs: long enough to look at what you did */
let last=null;
function step(dt){if(!D.on||!PLAY._started)return;const j=cur();
 if(!j){if(!PLAY.job.mark&&free()){D.wait+=dt;if(D.wait>1.5)PLAY.job.mark={text:''}}return}/* play/weldcard.js takes it from there: the film */
 // the grinder goes back by itself once it's clean all round and you've lifted off it
 const gr=[__RG,__BC].find(o=>(o.G||o.B).on);if(gr){const g=gr.G||gr.B,d=PLAY.job[g.mode==='grind'?'rootgrind':g.mode==='brush'?'brush1':g.mode==='fill'?'brush2':'buffcap'];D.up=d&&g.pid==null?(D.up||0)+dt:0;if(D.up>1.8&&g.dir>0){D.up=0;gr.leave()}}
 if(!free()){D.wait=0;return}
 D.wait+=dt;const ph=j==='hot'?__HP.H.ph:j==='fill'||j==='cap'?__FC.JS[j].ph:'';if(D.wait<(ph==='ready'?.5:GAP[j]))return;
 S.x=.95;S.z=-.5;S.yaw=Math.PI/2;if(go(j)){D.wait=0;if(last!==j){last=j;D.log.push(j)}}}
const st0=PLAY.start;PLAY.start=function(){st0();S.x=.95;S.z=-.5;S.yaw=Math.PI/2;STEPS.push(step)};
// the job card between jobs (play/ui.js)
const next=j=>j==='root'?(window.AMPS&&AMPS.on()?`Turn the dial on the remote to ${AMPS.WANT} amps for the root.`:'6010 rods for the root. Hood down.'):j==='rootgrind'?'Have a look at it, then the grinder off the stand.':j==='hot'?'6010 again for the hot pass.':/^b/.test(j)?'Have a look at it, then the wire wheel off the stand.':'8010 rods from here.';
window.WELDSIM={D,SEQ,cur,next,num:j=>SEQ.indexOf(j)+1};
})();
