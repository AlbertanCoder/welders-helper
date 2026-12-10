'use strict';
// play/crew_jobs.js: the line-up crew at the joint (stabber, spacer, preheater, foreman, sideboom operator, hot pass rig), scripted per job step.
// Real order (reports/Pipeline crew roles and duties.md): buff the ends; the spacer (Kurt) hangs the external clamp halfway over the laid
// end and hand-tightens it; the stabber (Moose) checks the new end is clean, then steers the joint by its body, never the ends, from the
// side away from the clamp; the spacer calls hands clear and hands the boom to you; clamp tight, gap checked with a bare rod stub
// ("penny land, penny gap", 1/16"); the preheater (Smitty) runs a tiger torch on the far side while you do yours. Shayne runs the
// sideboom from the cab; Rusty and Tanner wait one joint back with the hot pass. Dylan, the foreman, walks the job and loses it.
// Everyone stays on the far (-x) side: your side, the joint's near side and your job spots stay clear, and nobody stands under the load.
// Captions: the crew waits for a gap in what Griff is saying, one line every 6 s or so (calls during the lift get through sooner).
(function(){
const PLAY=window.PLAY,S=PLAY.state,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const CJ=window.CREW_JOBS={};
let P={},ok=false,clock=0,stage=null,stT=0,first=true;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const has=id=>!!P[id];
// ---------- captions: crew lines queue up behind Griff's
let capUntil=-1,lastCrew=-99,queue=[],timers=[];
const NAMES=/^(Kurt|Moose|Smitty|Shayne|Rusty|Tanner):\s*(.*)$/;
const say0=PLAY.say;
PLAY.say=function(text,secs=4){say0(text,secs);if(window.UI&&UI.screen==='title'&&!PLAY._started)return;capUntil=clock+secs;
 const e=document.getElementById('say'),m=NAMES.exec(text);if(e&&m&&e.textContent===text){e.textContent='';const w=document.createElement('span');w.className='who';w.textContent=m[1].toUpperCase();e.appendChild(w);e.appendChild(document.createTextNode(m[2]))}};
function crewSay(text,secs=3.5,o={}){queue.push({text,secs,until:clock+(o.ttl??10),pri:!!o.pri,calm:!!o.calm,then:o.then})}// calm: waits until your hands are free of a job
function pump(){queue=queue.filter(q=>q.until>clock);if(!queue.length||clock<capUntil+1.2)return;
 const i=queue.findIndex(q=>(q.pri||clock-lastCrew>=6)&&!(q.calm&&PLAY.tool));if(i<0)return;const q=queue.splice(i,1)[0];PLAY.say(q.text,q.secs);lastCrew=clock;if(q.then)q.then()}
const after=(s,fn)=>timers.push([clock+s,fn]);
// ---------- little scripts: generators that yield a condition to wait for; they end when the job step changes
let jobs=[];
const run=(gen,any)=>jobs.push({g:gen,w:null,st:any?'*':stage});
const wait=s=>{const t=clock+s;return()=>clock>=t};
// where each man is meant to be; a man Dylan has "fired" keeps his orders and goes there when he's hired back
const HOME={},FIRED={};
function send(id,pts,ry,mode){if(!has(id))return;HOME[id]={pts,ry,mode};if(FIRED[id])return;const p=P[id];if(mode)p.setMode(mode);
 if(first&&!p._placed){const l=pts[pts.length-1];p.place(l[0],l[1],ry);p._placed=true}else p.go(pts,ry)}
const at=id=>()=>{if(!has(id)||FIRED[id])return false;const p=P[id],h=HOME[id];if(p.busy())return false;if(!h)return true;const l=h.pts[h.pts.length-1];return Math.hypot(p.root.position.x-l[0],p.root.position.z-l[1])<.15};
const faceTo=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z);
// ---------- props: the clamp (preheat.js's, carried and hung by Kurt), Smitty's bottle, torch, hose and flame, Kurt's rod stub
let CL=null,TORCH=null,FLAME=[],HOSE=null,STUB=null,BOTTLE=V(-1.95,0,2.35);
const CLS={mode:'carry',p0:V(0,0,0),q0:new THREE.Quaternion(),p1:V(0,0,0),q1:new THREE.Quaternion(),t:0,dur:1,toCarry:false,hold:false};
const TS={mode:'ground',lit:false,hoseN:0};
function build(){CL=window.__H&&__H.clamp&&__H.clamp();
 const st=new THREE.MeshStandardMaterial({color:0x9ea3a8,roughness:.4,metalness:.9}),g=new THREE.Group();
 const wand=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.9,10),st);wand.rotation.z=Math.PI/2;wand.position.x=.45;g.add(wand);
 const bell=new THREE.Mesh(new THREE.CylinderGeometry(.04,.03,.16,16,1,true),new THREE.MeshStandardMaterial({color:0x4b3a2c,roughness:.5,metalness:.8,side:THREE.DoubleSide}));bell.rotation.z=Math.PI/2;bell.position.x=-.05;g.add(bell);
 const valve=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.08,10),new THREE.MeshStandardMaterial({color:0xb08a30,roughness:.4,metalness:.9}));valve.rotation.z=Math.PI/2;valve.position.x=.86;g.add(valve);
 const fm=softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)');
 for(let i=0;i<(window.LOW_GFX?12:26);i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:fm,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,transparent:true}));s.userData={l:Math.random()};s.visible=false;g.add(s);FLAME.push(s)}
 scene.add(g);TORCH=g;
 const bm=M.bottle||st,vm=M.valve||st,b=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,1,16),bm);b.position.set(BOTTLE.x,.5,BOTTLE.z);scene.add(b);
 const bv=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.14,10),vm);bv.position.set(BOTTLE.x,1.06,BOTTLE.z);scene.add(bv);
 HOSE=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:.6}));HOSE.frustumCulled=false;scene.add(HOSE);
 STUB=new THREE.Mesh(new THREE.CylinderGeometry(.0024,.0024,.3,6),new THREE.MeshStandardMaterial({color:0x8f8a84,roughness:.7,metalness:.6}));STUB.visible=false;scene.add(STUB);
 // Shayne in the cab: the seat sits about where the sideboom's old block-man was, so he covers him
 const sb=new THREE.Object3D(),SBS=new URLSearchParams(location.search).get('sbs')==='near'?1:-1;sb.position.set(SBS*3.9,0,SZ);sb.rotation.y=-SBS*Math.PI/2;sb.updateMatrixWorld(true);
 CJ.sbw=(x,y,z)=>sb.localToWorld(V(x,y,z));
 if(has('shayne')){const h=CJ.sbw(1.22,2.53,0),f=CJ.sbw(-1,0,0).sub(CJ.sbw(0,0,0));P.shayne.place(h.x,h.z,Math.atan2(f.x,f.z));P.shayne.setMode('sit');P.shayne.sitAt(h);P.shayne.lookAt(V(0,PY+.3,-.5))}
 if(has('rusty')){P.rusty.lookAt(V(-1.4,1.5,11.75))}if(has('tanner')){P.tanner.lookAt(V(-.85,1.55,12.5))}}
// ---------- the clamp
function carryPose(p,q){const k=P.kurt,r=k.root,ry=r.rotation.y;p.set(r.position.x+Math.sin(ry)*.42,.8,r.position.z+Math.cos(ry)*.42);q.setFromAxisAngle(V(0,1,0),ry-Math.PI/2)}// rings either side of him
function clampTo(p,q,dur){CLS.mode='tween';CLS.toCarry=!p;CLS.p0.copy(CL.position);CLS.q0.copy(CL.quaternion);if(p){CLS.p1.copy(p);CLS.q1.copy(q)}CLS.t=0;CLS.dur=dur}
const Q0=new THREE.Quaternion(),HUNG=()=>V(0,PY,.1),SHUT=()=>V(0,PY,0);
function stepClamp(dt){if(!CL||!has('kurt'))return;const k=P.kurt;
 if(CLS.mode==='carry'){CL.visible=true;carryPose(CL.position,CL.quaternion)}
 else if(CLS.mode==='tween'){CL.visible=true;CLS.t=Math.min(1,CLS.t+dt/CLS.dur);if(CLS.toCarry)carryPose(CLS.p1,CLS.q1);const f=CLS.t<.5?2*CLS.t*CLS.t:1-2*(1-CLS.t)*(1-CLS.t);
  CL.position.lerpVectors(CLS.p0,CLS.p1,f);CL.quaternion.copy(CLS.q0).slerp(CLS.q1,f);if(CLS.t>=1)CLS.mode=CLS.toCarry?'carry':'still'}
 CL.updateMatrixWorld(true);
 // his hands on the two rings, on the side toward him
 if(CLS.hold&&!FIRED.kurt){k.reach('r',CL.localToWorld(V(-.11,.14,.1)).add(V(0,.05,0)));k.reach('l',CL.localToWorld(V(-.11,.14,-.1)).add(V(0,.05,0)))}}
const kurtHands=on=>{CLS.hold=on;if(!on&&has('kurt')){P.kurt.reach('r',null);P.kurt.reach('l',null)}};
// ---------- Smitty's torch: lying by the bottle, carried, or on the far side of the joint with the flame going
const _a=V(0,0,0),_b=V(0,0,0),_d=V(0,0,0),X1=V(1,0,0);
function setTorch(bell,dir){TORCH.position.copy(bell);TORCH.quaternion.setFromUnitVectors(X1,dir);TORCH.updateMatrixWorld(true)}
function stepTorch(dt,t){if(!TORCH)return;const sm=P.smitty;let bell=null,dir=null;
 const gr=TS.mode==='ground'||!sm||FIRED.smitty;if(gr!==TS.gr){TS.gr=gr;if(gr&&sm){sm.reach('r',null);sm.reach('l',null)}}// hands off the wand once, as he puts it down
 if(gr){bell=V(-1.35,.045,1.5);dir=V(BOTTLE.x+.15,.045,BOTTLE.z-.35).sub(bell).normalize()}
 else if(TS.mode==='carry'){const r=sm.root,ry=r.rotation.y,f=V(Math.sin(ry),0,Math.cos(ry)),rt=V(-Math.cos(ry),0,Math.sin(ry));
  bell=r.position.clone().addScaledVector(f,.72).add(V(0,.38,0));const grip=r.position.clone().addScaledVector(f,.2).addScaledVector(rt,.1).add(V(0,.95,0));dir=grip.sub(bell).normalize();
  sm.reach('r',bell.clone().addScaledVector(dir,.66));sm.reach('l',bell.clone().addScaledVector(dir,.38))}
 else{// heating the far side: the flame wanders from about 7 to 11 o'clock and a hand-width either side of the gap
  const ph=1.5*Math.PI+.95*Math.sin(t*.8),rad=V(Math.sin(ph),Math.cos(ph),0),aim=V(rad.x*PR,PY+rad.y*PR,.07*Math.sin(t*1.7));
  const body=sm.bodyPos(),toB=body.clone().sub(aim).normalize();dir=rad.clone().multiplyScalar(1.2).add(toB).normalize();bell=aim.clone().addScaledVector(dir,.24);
  const reach=clampN(body.distanceTo(bell)-.3,.3,.84);sm.reach('r',bell.clone().addScaledVector(dir,reach));sm.reach('l',bell.clone().addScaledVector(dir,Math.max(.12,reach-.32)));
  // his heat goes into the same ring the player's does: gently, never past about 135 °C, and never far ahead of your side, so a
  // full sweep of yours doesn't cook his; heat just your near side and his far side meets you there
  const H=window.__H;if(H&&!PLAY.job.preheat&&TS.lit){let nr=0;for(let k=0;k<H.NB/2;k++)nr+=H.G.heat[k];const capH=Math.min(.9,nr/(H.NB/2)+.35),NB=H.NB,k0=((Math.floor(((ph/(2*Math.PI))%1+1)%1*NB))%NB+NB)%NB,w=Math.ceil(.55/(2*Math.PI)*NB);
   for(let j=-w;j<=w;j++){const k=((k0+j)%NB+NB)%NB,wg=Math.exp(-Math.pow(j/(w*.6),2));if(H.G.heat[k]<capH)H.G.heat[k]=Math.min(capH,H.G.heat[k]+dt*.2*wg)}}}
 setTorch(bell,dir);
 for(const s of FLAME){const u=s.userData;s.visible=TS.lit;if(!TS.lit)continue;u.l+=dt*(2.2+Math.random());if(u.l>1)u.l-=1;const k=u.l,sp=k>.55?(k-.55)*.5:0;
  s.position.set(-.07-Math.min(k,.75)*.24,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*.6,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*2);
  const blue=clampN(1-k*3,0,1),L=(a,b,f)=>a+(b-a)*f;s.material.color.setRGB(L(7,1.5,blue)*(1-k*.6),L(2.6,2.4,blue)*(1-k*.7),L(.4,7,blue)*(1-k*.8));s.scale.setScalar(.04+k*.2);s.material.opacity=(1-k)*.85}
 // the hose from the valve end of the wand, down to the snow and over to the bottle (re-laid now and then, it's a long hose)
 if(++TS.hoseN%3===0||!HOSE.geometry.attributes.position){const v=TORCH.localToWorld(V(.9,0,0)),bv=V(BOTTLE.x,1.03,BOTTLE.z),m=v.clone().lerp(bv,.5);
  const c=new THREE.CatmullRomCurve3([v,v.clone().addScaledVector(dir,.12).add(V(0,-.3,0)),V(m.x-.1,.03,m.z),V(BOTTLE.x+.2,.05,BOTTLE.z-.15),V(BOTTLE.x+.1,.6,BOTTLE.z-.12),bv]);
  HOSE.geometry.dispose();HOSE.geometry=new THREE.TubeGeometry(c,28,.009,5)}}
// ---------- the job step, from what's been done
function want(){const j=PLAY.job,b=j.buff;if(j.preheat)return'done';if(j.clamp)return'preheat';if(j.lineup)return'clamp';if(b&&!b.misses.length&&!b.flats.length)return'ready';return'buff'}
const F={};// flags for this joint
let GAP=null;const JEND=()=>{const L=window.__L&&__L.G;return V(L&&L.ex!=null?L.ex:-.9,PY+(L&&L.ey!=null?L.ey:.45),-.6)};
const STEER_Z=-2.4;
function enter(st){
 if(st==='buff'){
  if(has('kurt')){P.kurt.place(-1.55,3.1,2.8);P.kurt._placed=true}send('kurt',[[-1.0,1.25]],2.45,'idle');
  run(function*(){CLS.mode='carry';kurtHands(true);yield at('kurt');P.kurt.setMode('crouch');yield wait(.35);
   const k=P.kurt.root,p=V(k.position.x+Math.sin(k.rotation.y)*.52,PR+.045,k.position.z+Math.cos(k.rotation.y)*.52);clampTo(p,new THREE.Quaternion().setFromAxisAngle(V(0,1,0),k.rotation.y-Math.PI/2),.8);
   yield wait(1);kurtHands(false);P.kurt.setMode('idle');P.kurt.lookAt(V(0,PY,0));yield wait(3);crewSay("Kurt: Buff 'er bright, bud. Clamp's ready when you are.",4,{ttl:25})}());
  send('moose',[[-1.5,-3]],Math.PI/2,'idle');
  send('smitty',[[-1.5,2.0]],faceTo(-1.5,2,BOTTLE.x,BOTTLE.z),'idle');
  run(function*(){if(!has('smitty'))return;yield at('smitty');P.smitty.reach('r',V(BOTTLE.x+.05,1.12,BOTTLE.z-.06));P.smitty.reach('l',V(BOTTLE.x+.12,1.0,BOTTLE.z-.1));P.smitty.lookAt(V(BOTTLE.x,1.05,BOTTLE.z));
   yield wait(6);P.smitty.reach('r',null);P.smitty.reach('l',null);P.smitty.lookAt(null);yield wait(4);crewSay("Smitty: Tiger torch is hooked up, bottle's full. Holler when you want heat.",4,{ttl:30})}());
  if(has('dylan')){if(first)P.dylan.place(-2.4,-6.2,0);DY.task='walkby';
   run(function*(){yield wait(4);P.dylan.go([[-2.3,-1.5],[-2.45,1.5],[-2.6,4.6]],Math.PI);yield()=>P.dylan.root.position.z>-1.4;
    crewSay("Dylan: Morning boys! Love it, love it, love it. …Why is that joint still HANGING?! Let's GO!",5,{ttl:8,pri:1});yield()=>!P.dylan.busy();DY.task=null;DY.next=clock+12}())}}
 else if(st==='ready'){
  rehireIf(['moose','kurt']);
  if(first){if(CL){CLS.mode='still';CL.visible=true;CL.position.copy(HUNG());CL.quaternion.identity()}send('kurt',[[-1.0,1.35]],2.5,'idle');P.kurt&&P.kurt.lookAt(GAP);F.kurtSaid=true}
  else run(function*(){if(!has('kurt'))return;send('kurt',[[-1.0,1.25]],2.45,'crouch');yield at('kurt');yield wait(.4);kurtHands(true);yield wait(.7);clampTo(null,null,.7);yield wait(.4);P.kurt.setMode('idle');yield wait(.6);
   send('kurt',[[-.5,.4]],2.24,'idle');yield at('kurt');clampTo(HUNG(),Q0,1.2);yield wait(1.5);kurtHands(false);P.kurt.lookAt(GAP);
   send('kurt',[[-1.0,1.35]],2.5,'idle');yield at('kurt');P.kurt.lookAt(GAP);
   yield()=>F.mooseChecked;yield wait(.5);crewSay("Kurt: Clamp's hung, hands are clear. Your boom, bud. Bring 'er in.",4.5,{ttl:30,then:()=>F.kurtSaid=true})}());// hands clear: he steps back off the end while it swings in
  if(first){send('moose',[[-1.6,STEER_Z]],Math.PI/2,'idle');F.mooseChecked=F.mooseTrack=true}
  else run(function*(){if(!has('moose')){F.mooseChecked=true;return}send('moose',[[-1.75,.6],[-1.05,.55]],Math.PI,'idle');yield at('moose');P.moose.lookAt(V(-.9,PY+.4,-1.2));yield wait(1.4);
   crewSay("Moose: End's clean. No snow, no rocks. She's good to stab.",3.5,{ttl:12,then:()=>F.mooseChecked=true});yield wait(2);F.mooseChecked=true;P.moose.lookAt(null);
   send('moose',[[-1.75,.75],[-1.7,STEER_Z]],Math.PI/2,'idle');yield at('moose');F.mooseTrack=true}());
  send('smitty',[[-1.5,2.0]],faceTo(-1.5,2,0,-.5),'idle');
  if(first&&has('dylan'))P.dylan.place(-2.6,7.5,Math.PI);
  run(function*(){yield()=>window.__L&&__L.G.on;yield wait(4.5);crewSay("Shayne: I've got your hands, bud. Nice and slow.",3,{ttl:6})}())}
 else if(st==='clamp'){
  // lined up: the spacer takes the clamp, the foreman comes over to look
  if(has('kurt')){P.kurt.setMode('idle');if(CL&&CL.position.distanceTo(HUNG())>.05)clampTo(HUNG(),Q0,1);// (if you were quicker than him)
   run(function*(){send('kurt',[[-.5,.4]],2.24,'idle');yield at('kurt');kurtHands(true)}())}// lined up: back in at the clamp
  if(has('dylan')){DY.task='check';run(function*(){yield()=>!DY.storm;P.dylan.go([[-2.5,2.6],[-2.1,1.0],[-1.25,.3]],1.6);yield()=>!P.dylan.busy();P.dylan.lookAt(GAP);
   yield()=>PLAY.job.clamp;yield wait(3);
   crewSay("Dylan: Hi-lo's flush, gap's a penny. Beauty, boys! …So why is nobody HEATING it?! Torch! Now!",5,{ttl:25,pri:1});yield wait(9);P.dylan.lookAt(null);DY.task=null;DY.next=clock}(),true)}}
 else if(st==='preheat'){
  rehireIf(['smitty','kurt']);
  run(function*(){if(!has('kurt'))return;kurtHands(true);if(CL){clampTo(SHUT(),Q0,.8)}yield wait(1.1);kurtHands(false);
   // the rod stub slid into the gap at about 10 o'clock, his side
   const g=V(-PR*.74,PY+PR*.67,0),out=V(-.74,.67,0);STUB.visible=true;F.stub={g,out};P.kurt.reach('r',g.clone().addScaledVector(out,.25).add(V(0,.03,.05)));P.kurt.lookAt(g);
   yield wait(2.4);STUB.visible=false;F.stub=null;P.kurt.reach('r',null);P.kurt.lookAt(GAP);yield wait(1);send('kurt',[[-1.0,1.35]],2.5,'idle')}());// then a step back: the spacer stays by his clamp
  run(function*(){yield wait(2.5);F.mooseTrack=false;if(!has('moose'))return;P.moose.reach('r',null);P.moose.reach('l',null);P.moose.lean(0);send('moose',[[-1.85,-2.9]],1.2,'idle')}());
  run(function*(){if(!has('smitty'))return;send('smitty',[[-1.5,1.8]],faceTo(-1.5,1.8,-1.35,1.5),'idle');yield at('smitty');P.smitty.setMode('crouch');yield wait(.7);TS.mode='carry';yield wait(.3);P.smitty.setMode('idle');
   send('smitty',[[-1.75,.9],[-1.75,-.2],[-1.05,-.45]],Math.PI/2,'idle');yield at('smitty');P.smitty.lookAt(V(-PR,PY,0));TS.mode='heat';yield wait(.6);TS.lit=true;
   crewSay("Smitty: I've got the far side, bud. You take yours.",3.5,{ttl:15})}());
  run(function*(){yield wait(16);if(has('rusty'))crewSay("Rusty: Hot pass is warmed up and waiting, Griff. Don't make me stand here.",4,{ttl:40})}())}
 else if(st==='done'){
  // up to temp: the torch goes out, everyone steps back, Griff comes to the joint
  TS.lit=false;
  run(function*(){if(!has('smitty'))return;TS.mode='carry';send('smitty',[[-1.75,-.2],[-1.75,.9],[-1.5,1.8]],faceTo(-1.5,1.8,-1.35,1.5),'idle');yield at('smitty');P.smitty.setMode('crouch');yield wait(.6);TS.mode='ground';yield wait(.4);P.smitty.setMode('idle');P.smitty.lookAt(GAP)}());
  if(has('kurt'))send('kurt',[[-1.0,1.35]],2.5,'idle');
  if(has('griff'))run(function*(){yield wait(1.5);send('griff',[[2.2,1.7],[1.15,1.05]],faceTo(1.15,1.05,0,0),'idle');yield at('griff');P.griff.lookAt(GAP)}())}}
function rehireIf(ids){for(const id of ids)if(FIRED[id])rehire(id,true)}
// ---------- per frame
function step(dt,t){if(!ok)return;clock+=dt;stT+=dt;
 const w=want();if(w!==stage){stage=w;stT=0;enter(w);first=false}
 for(const j of jobs){if(j.st!=='*'&&j.st!==stage){j.dead=1;continue}if(j.w&&!j.w())continue;const r=j.g.next();if(r.done)j.dead=1;else j.w=r.value}jobs=jobs.filter(j=>!j.dead);
 for(let i=timers.length-1;i>=0;i--)if(clock>=timers[i][0]){const f=timers[i][1];timers.splice(i,1);f()}
 stepClamp(dt);stepTorch(dt,t);stepMoose(dt);stepShayne(dt);stepDylan(dt);
 if(STUB.visible&&F.stub&&has('kurt')){const h=P.kurt.handPos('r'),g=F.stub.g;_d.copy(g).sub(h);const L=_d.length();STUB.position.copy(h).addScaledVector(_d,.5);STUB.scale.set(1,L/.3,1);STUB.quaternion.setFromUnitVectors(V(0,1,0),_d.normalize())}
 // stalling: once a joint, Dylan notices
 if(!F.slow&&((stage==='ready'&&stT>150&&!(window.__L&&__L.G.on))||(stage==='preheat'&&stT>240))){F.slow=true;DYLAN.strike('slow')}
 pump()}
// Moose steers the joint by its body from the far side: he keeps an arm's length off it as it swings in and calls it
function stepMoose(dt){if(!has('moose')||FIRED.moose||!F.mooseTrack)return;const m=P.moose,L=window.__L&&__L.G;if(!L)return;
 const ex=L.ex??-.9,ey=L.ey??.45,tx=clampN(ex-.47,-1.8,-.5),r=m.root.position;
 if(Math.abs(tx-r.x)>.14&&!m.busy())m.go([[tx,STEER_Z]],Math.PI/2,{strafe:true});
 const hx=ex-PR*.8;if(hx-r.x<.45&&stage!=='buff'){m.reach('r',V(hx,PY+ey+PR*.75,STEER_Z+.2));m.reach('l',V(hx,PY+ey+PR*.75,STEER_Z-.2));m.lean(.4);m.lookAt(V(ex,PY+ey,STEER_Z-1))}else{m.reach('r',null);m.reach('l',null);m.lean(0)}// gloves on the far upper side of the body, leaning in
 if(stage==='ready'&&L.on){const off=Math.hypot(ex,ey);if(off<.35&&off>.06&&!F.easy){F.easy=true;crewSay('Moose: Easy… easy…',2,{pri:1,ttl:1.5})}if(off>.6)F.easy=false;
  if((L.hold||0)>.2&&!F.hold){F.hold=true;crewSay("Moose: Hold 'er there!",1.6,{pri:1,ttl:1})}}}
// Shayne's hands on the levers: the right one works the load line (hoist / lower), the left the boom (swing), a beat behind your signal
const LV={r:0,l:0};
function stepShayne(dt){if(!has('shayne')||!CJ.sbw)return;const op=window.__L&&__L.G.op,k=1-Math.exp(-dt*6);
 LV.r+=((op==='hoist'?.06:op==='lower'?-.06:0)-LV.r)*k;LV.l+=((op==='left'?.06:op==='right'?-.06:0)-LV.l)*k;
 P.shayne.reach('r',CJ.sbw(.88+LV.r,2.3,-.42));P.shayne.reach('l',CJ.sbw(.88+LV.l,2.3,.4))}
// ---------- Dylan: walks the job, fires people for nothing, hires them back like it never happened, and gives you strikes
const DY={task:null,next:20,fire:{next:55,victim:null,back:0},storm:null};
const PATROL=[[-2.5,4.6,Math.PI],[-2.4,-4.8,0],[-2.25,1.5,2.0],[-2.6,8.5,Math.PI]];let pi=0;
const TRUCK=[-4.4,5.8];// off in the dark, where the crew truck sits
const WHO_NAME={moose:'Moose',smitty:'Smitty',kurt:'Kurt',rusty:'Rusty',tanner:'Tanner'};
const FIRE=["your coffee's too loud","you're breathing in my direction","your boots are too clean. Nobody trusts clean boots","you looked at the sideboom funny",
 "your hard hat's crooked. I can see it from my truck","I don't like how you're standing","you said 'morning' like it was a question","your gloves don't match","you're too calm. It's making me nervous"];
const REHIRE=["{N}? Why are you sitting in the truck? Get back on the joint!","{N}! What are you doing in the truck?! We're paying you to work, bud! Get out here!","Who told {N} he could take a break?! Back on the joint, let's GO!"];
const ROLE={buff:['moose','smitty'],ready:['rusty','tanner'],clamp:[],preheat:['moose','rusty','tanner'],done:['moose','tanner','rusty']};
function stepDylan(dt){if(!has('dylan'))return;const d=P.dylan;
 // the running gag: one firing every few minutes, never while you're bringing a load in or working a tool
 const f=DY.fire;
 if(f.victim&&clock>=f.back)rehire(f.victim);
 if(!f.victim&&clock>=f.next&&!DY.task&&!DY.storm&&!PLAY.tool&&!(window.__L&&__L.G.on)&&!queue.length&&clock>capUntil+2){
  const c=(ROLE[stage]||[]).filter(id=>has(id)&&!FIRED[id]&&!(id==='smitty'&&stage==='buff'&&stT<14)&&!(id==='moose'&&stage==='preheat'&&stT<6));
  if(!c.length)f.next=clock+20;else{const id=pick(c),N=WHO_NAME[id];f.victim=id;f.back=Infinity;f.next=clock+rnd(150,220);d.lookAt(P[id].bodyPos());
   crewSay(`Dylan: ${N.toUpperCase()}! ${cap(pick(FIRE))}! You're FIRED! Go sit in the truck!`,4.5,{pri:1,ttl:4,then:()=>{FIRED[id]=true;f.back=clock+rnd(45,60);const p=P[id];p.reach('r',null);p.reach('l',null);p.lookAt(null);p.setMode('idle');
    const r=p.root.position;p.go([[(r.x+TRUCK[0])/2-.3,(r.z+TRUCK[1])/2],TRUCK],-2.2);after(3,()=>d.lookAt(null))}})}}
 // otherwise he wanders up and down the far side of the line
 if(!DY.task&&!DY.storm&&clock>=DY.next&&!d.busy()){const s=PATROL[pi++%PATROL.length];d.lookAt(null);d.go([[s[0],s[1]]],s[2]);DY.next=clock+rnd(16,26)}}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function rehire(id,now){const f=DY.fire;if(f.victim===id)f.victim=null;if(!FIRED[id])return;FIRED[id]=false;
 crewSay('Dylan: '+pick(REHIRE).replace('{N}',WHO_NAME[id]||id),4,{pri:1,calm:1,ttl:now?40:30});
 const h=HOME[id],p=P[id];if(h&&p){if(h.mode)p.setMode(h.mode);const r=p.root.position;p.go([[(r.x+h.pts[h.pts.length-1][0])/2-.2,(r.z+h.pts[h.pts.length-1][1])/2],...h.pts],h.ry)}}
// strikes: your small mistakes. One per kind of mistake per job step; three and you're run off (PLAY.runOff, built elsewhere)
const RANT={bang:["That's steel on steel! You know what a bevel costs?!","I heard that clang from my truck! Feather it in!"],
 underload:["UNDER THE LOAD?! Not on my spread! Not today, not ever!"],overheat:["You're cooking it like a frozen pizza! Keep that torch MOVING!"],
 slow:["I've seen glaciers move faster! Pick it up!","Are we welding today or just looking at it?!"]};
const NUM=['zero','one','two','three'],seen={};
window.DYLAN={strike(reason){const key=reason+':'+(stage||'')+':'+(PLAY.joint||0);if(seen[key])return;seen[key]=true;
 PLAY.strikes=(PLAY.strikes||0)+1;const n=PLAY.strikes,line=pick(RANT[reason]||["That's a strike! Don't make me come back here!"]);
 if(n>=3){PLAY.strikes=0;crewSay("Dylan: That's THREE! You're done! Go sit in the truck! …I'll call you in the morning.",5,{pri:1,calm:1,ttl:60,then:()=>{if(PLAY.runOff)setTimeout(()=>PLAY.runOff(reason),1500)}})}
 else crewSay(`Dylan: ${line} Strike ${NUM[n]}!`,4,{pri:1,calm:1,ttl:60});// after the job, not over Griff mid-lift
 // he storms over to the far side of the joint and glares at you
 if(has('dylan')&&!DY.storm){DY.storm=true;const d=P.dylan;d.go([[-2.3,1.2],[-1.6,.6]],2.0);d.lookAt(V(S.x,1.6,S.z));after(9,()=>{DY.storm=false;d.lookAt(null);DY.next=clock+4})}},
 get strikes(){return PLAY.strikes||0}};
// ---------- the clamp-up hook from play/preheat.js: Kurt says the gap's good, then Griff's line (unless you've already got the torch going)
function clampUp(line){PLAY.say("Kurt: Snugged 'er up. Gap's good, penny gap.",2.6);after(2.7,()=>{if(!(window.__H&&__H.G.on))PLAY.say(line,7)})}
// ---------- start: after the crew's built and preheat.js has its clamp
const st0=PLAY.start;PLAY.start=function(){st0();const C=window.CREW_S;if(!C||!C.byId)return;
 for(const id of['moose','kurt','smitty','dylan','shayne','rusty','tanner','griff'])if(C.byId[id]&&C.byId[id].drv)P[id]=C.byId[id];
 for(const p of Object.values(P)){p.bodyPos=()=>p.bones.spine_03.getWorldPosition(V(0,0,0));p.handPos=sd=>p.bones['hand_'+sd].getWorldPosition(V(0,0,0))}
 GAP=V(0,PY,0);try{build()}catch(e){console.error('crew jobs',e);return}
 ok=true;CJ.clampUp=clampUp;STEPS.push(step)};
window.__CJ={P,F,FIRED,DY,TS,CLS,queue,stage:()=>stage,clock:()=>clock,crewSay};
})();
