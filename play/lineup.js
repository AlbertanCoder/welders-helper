'use strict';
// play/lineup.js: Step 3, bringing the next joint in. The joint hangs on the sideboom, swung out toward the machine and held up;
// you stand at the end and give the operator hand signals with your right thumb, drawn like the real ones:
//  circle your thumb high on the screen = hoist (finger up, circling), circle low = lower (finger down, circling),
//  hold your thumb out to one side = swing the boom that way (arm out, pointing), wave side to side = stop.
// Lift your thumb and he eases off, but the joint drifts; the stop wave brakes it. The operator answers a beat late and the joint
// swings on the hook, so you stop early. Line the end up on the pipe you buffed without banging the bevels together.
(function(){
const PLAY=window.PLAY,Q=new URLSearchParams(location.search);
window.LOAD_LIVE=true;window.HOARD_OPEN_BACK=true;window.NEXT_DZ=-.03;// the joint hangs at the right distance, waiting to be swung in
const START={x:-.9,y:.45};
const LAG=.6,V_HOIST=.11,V_SWING=.17,ACC=.32,BRAKE=.7,COAST=.4,ARM=1.22,GRAV=9.8,SDAMP=.5,HAND=2.2;
const L={x:START.x,y:START.y,vx:0,vy:0,th:0,om:0,ax:0};// hook offset from lined up (m), its speed, the joint's swing about the hook
const G={on:false,dir:1,glide:0,sig:null,hist:[],pts:[],pid:null,t:0,bumps:0,overs:0,hold:0,done:false,result:null,under:0,eye:null,armW:0,lastSig:null,sigT:0};
const $=id=>document.getElementById(id),S=PLAY.state;
const st0=PLAY.start;PLAY.start=function(){if(window.SB_LOAD)SB_LOAD.set(L.x,L.y,0);st0();
 if(Q.get('step')==='3'){PLAY.job.buff={clean:100,misses:[],flats:[],skipped:true};S.x=.85;S.z=-.5;S.yaw=Math.PI*.5}
 STEPS.push(stepLineup)};
// Griff calls for the joint once the end is buffed
let called=false;
PLAY.ACTS.unshift({label:()=>G.result?'Signal it again':'Signal the joint in',can:()=>{const b=PLAY.job.buff;return!!b&&!b.misses.length&&!b.flats.length&&!PLAY.tool&&!S.busy&&S.x>.25&&S.x<1.4&&S.z>-1.5&&S.z<1.2},run:()=>enter()});
// ---------- where you stand and where you look: inside the hoarding by the door, the gap in front of you, the joint coming in over the pipe
const STAND={x:.95,z:.15},EYE=new THREE.Vector3(1.3,1.95,1.3),LOOK=new THREE.Vector3(-.6,.75,-.6);
const LO=new THREE.PerspectiveCamera(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:EYE,q:new THREE.Quaternion()};
function enter(){if(G.result)reset();G.on=true;G.dir=1;G.glide=0;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);LO.position.copy(EYE);LO.lookAt(LOOK);g1.q.copy(LO.quaternion);
 PLAY.tool=TOOL;S.x=STAND.x;S.z=STAND.z;S.yaw=Math.atan2(STAND.x-LOOK.x,STAND.z-LOOK.z);S.pitch=-.3;$('camb').style.display='none';$('tback').style.display='block';
 const h=$('hint');if(h){h.innerHTML='Circle <b>high</b>: hoist · circle <b>low</b>: lower · hold to a <b>side</b>: swing · <b>wave</b>: stop';h.style.opacity=1;h.dataset.job='1'}
 PLAY.say('Griff: Bring her in. Easy.',3)}
function leave(){const h=$('hint');if(h&&h.dataset.job){h.style.opacity=0;delete h.dataset.job}G.dir=-1;G.glide=1;G.pid=null;G.pts.length=0;G.sig=null;$('tback').style.display='none';sigEl.style.display='none'}
function reset(){G.endT=0;Object.assign(L,{x:START.x,y:START.y,vx:0,vy:0,th:0,om:0});G.hist.length=0;G.op=null;G.opT=0;G.stopT=0;G.px=null;G.bumpT=0;G.lastSig=null;G.pid=null;G.pts.length=0;if(typeof BT!=="undefined"){BT.g=null;BT.wait=0}G.bumps=0;G.overs=0;G.hold=0;G.t=0;G.result=null;G.done=false;if(window.SB_LOAD)SB_LOAD.set(L.x,L.y,0)}
function finish(){const r={time:Math.round(G.t),bumps:G.bumps,overshoots:G.overs};
 r.line=r.bumps?`Griff: Hold it. You banged the bevels together ${r.bumps>1?r.bumps+' times':'once'}. That's a ding I've got to file out.`:
  r.overshoots>2?"Griff: Got there. Lot of chasing it around, though. Stop early, let it settle.":"Griff: Hold it right there. That's lined up. Clamp's going on.";
 G.result=r;PLAY.job.lineup=r;leave();setTimeout(()=>PLAY.say(r.line,7),700);G.endT=5}
// ---------- the end of what's built so far: what you did, what's next, play again
function endCard(fired){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';
  e.style.cssText='position:fixed;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:rgba(5,6,9,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)';document.body.appendChild(e)}
 const b=PLAY.job.buff||{},l=PLAY.job.lineup||{};
 if(fired){e.innerHTML=`<div style="max-width:min(520px,92vw);background:#14171c;border:1px solid rgba(255,90,60,.5);border-radius:16px;padding:18px 20px;font:15px/1.45 system-ui,sans-serif;color:#f2efe8"><div style="font:800 20px system-ui,sans-serif;margin-bottom:6px">Run off the job</div><div>You stood under a hanging load. On a real spread that's your day done, or worse. Never under the load, never between it and anything solid.</div><div style="margin-top:14px"><button id="endagain" class="btn" style="position:static;background:rgba(255,138,42,.95);color:#1a0d02;border:0">Try again</button></div></div>`;
  e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();return}
 e.innerHTML=`<div style="max-width:min(560px,92vw);max-height:90vh;overflow:auto;background:#14171c;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:18px 20px;font:15px/1.45 system-ui,sans-serif;color:#f2efe8">
  <div style="font:800 20px system-ui,sans-serif;margin-bottom:6px">Joint's lined up</div>
  <div>Buffed the bevel: <b>${b.clean??100}% bright</b>${b.time?` in ${b.time} s`:''}.</div>
  <div>Brought the joint in: <b>${l.time} s</b>, ${l.bumps?`<b>${l.bumps} bang${l.bumps>1?'s':''}</b> on the bevel`:'no bangs'}.</div>
  <div style="margin-top:10px;color:#b9c0c7">That's as far as the job goes for now. Coming next: clamping up, preheat, the root with Griff, grinding the root, and moving up to the next joint.</div>
  <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button id="endagain" class="btn" style="position:static;background:rgba(255,138,42,.95);color:#1a0d02;border:0">Play again</button><button id="endstay" class="btn" style="position:static">Keep looking around</button></div></div>`;
 e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'}}
// ---------- your thumb: a short history of where it went, read as a signal
let sigEl=null;addEventListener('DOMContentLoaded',()=>{sigEl=document.createElement('div');sigEl.id='sig';
 sigEl.style.cssText='position:fixed;z-index:3;display:none;transform:translate(-50%,-150%);font:800 14px system-ui,sans-serif;letter-spacing:.06em;color:#fff;background:rgba(12,14,18,.72);border:2px solid #ffb020;border-radius:999px;padding:6px 12px;pointer-events:none;white-space:nowrap';document.body.appendChild(sigEl);
 $('tback').addEventListener('click',()=>{if(G.on&&PLAY.tool===TOOL)leave()})});
const TOOL={body:true,crouch:false,
 ptr(type,e){const now=performance.now()/1000;if(type==='lost'){G.pid=null;G.pts.length=0;return}
  if(type==='down'){if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.pts.length=0;G.ox=e.clientX;G.oy=e.clientY}
  if(e.pointerId!==G.pid)return;G.pts.push([e.clientX,e.clientY,G.clock]);if(G.pts.length>90)G.pts.shift();if(type==='up'){G.pid=null;G.pts.length=0}},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const fb=innerWidth/innerHeight<1?78:62,fz=lerp(fb,innerWidth/innerHeight<1?66:50,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;$('camb').style.display=''}}};
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
G.clock=0;
function readThumb(){// -> 'hoist' | 'lower' | 'left' | 'right' | 'stop' | null
 if(G.pid==null)return null;const P=G.pts,now=G.clock;let i0=P.length-1;while(i0>0&&now-P[i0-1][2]<.9)i0--;const R=P.slice(i0);if(R.length<3)return G.lastSig==='stop'?null:hold();
 // stop: quick side-to-side, at least two turn-backs, wider than it is tall
 let rev=0,lastDx=0,minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;for(let i=1;i<R.length;i++){const dx=R[i][0]-R[i-1][0];if(Math.abs(dx)>2){if(lastDx&&Math.sign(dx)!==Math.sign(lastDx))rev++;lastDx=dx}minX=Math.min(minX,R[i][0]);maxX=Math.max(maxX,R[i][0]);minY=Math.min(minY,R[i][1]);maxY=Math.max(maxY,R[i][1])}
 // circling: the direction of travel keeps turning the same way
 let turn=0,len=0,cy=0;for(let i=2;i<R.length;i++){const ax=R[i-1][0]-R[i-2][0],ay=R[i-1][1]-R[i-2][1],bx=R[i][0]-R[i-1][0],by=R[i][1]-R[i-1][1];const la=Math.hypot(ax,ay),lb=Math.hypot(bx,by);if(la<1.5||lb<1.5)continue;turn+=Math.atan2(ax*by-ay*bx,ax*bx+ay*by);len+=lb}
 for(const p of R)cy+=p[1];cy/=R.length;
 const bw=maxX-minX,bh=maxY-minY,fresh=now-R[R.length-1][2]<.3;
 if(rev>=2&&bw>40&&bh<bw*.45&&fresh)return'stop';// a wave: wide and flat (checked first: a wobbly wave adds up turning too)
 if(Math.abs(turn)>3&&len>100&&bh>bw*.5&&bw>bh*.5&&bw>25&&fresh){// a circle: about as tall as it is wide
  const hi=innerHeight;return cy<hi*.44?'hoist':cy>hi*.56?'lower':(G.lastSig==='hoist'||G.lastSig==='lower')?G.lastSig:(cy<hi*.5?'hoist':'lower')}
 return hold()}
function hold(){// thumb held out to one side of where it went down, and fairly still
 const P=G.pts;if(!P.length)return null;const p=P[P.length-1],dx=p[0]-G.ox,dy=p[1]-G.oy;if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.3)return null;
 let sx0=1e9,sx1=-1e9,sy0=1e9,sy1=-1e9;for(let i=P.length-1;i>=0&&G.clock-P[i][2]<.3;i--){sx0=Math.min(sx0,P[i][0]);sx1=Math.max(sx1,P[i][0]);sy0=Math.min(sy0,P[i][1]);sy1=Math.max(sy1,P[i][1])}
 if(sx1-sx0>30||sy1-sy0>30)return G.lastSig==='left'||G.lastSig==='right'?G.lastSig:null;// still moving: not a held swing yet
 // screen left/right -> along world x, using the camera's right
 const r=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion);return(dx*r.x>0)?'right':'left'}
const NAME={hoist:'HOIST',lower:'LOWER',left:'SWING',right:'SWING',stop:'STOP'};
// ---------- the operator and the load
function stepLineup(dt,t){if(!window.SB_LOAD)return;G.clock+=dt;if(G.endT>0){G.endT-=dt;if(G.endT<=0)endCard()}if(G.bot&&G.on&&G.dir>0&&G.glide>=1)bot(dt);
 let sig=null;if(G.on&&G.dir>0&&G.glide>=1){G.t+=dt;sig=readThumb();if(sig==='stop')G.stopT=.5;else if(G.stopT>0){G.stopT-=dt;if(!sig||sig==='stop')sig='stop'}}
 if(sig!==G.lastSig){G.lastSig=sig;G.sigT=0}else G.sigT+=dt;G.sig=sig;
 G.hist.push([G.clock,sig]);while(G.hist.length>2&&G.hist[1][0]<=G.clock-LAG)G.hist.shift();
 const op=G.hist[0][0]<=G.clock-LAG?G.hist[0][1]:null;// what the operator is acting on: your signal from a beat ago
 // hook: ramp toward the signalled speed; stop brakes hard, nothing = he eases off and it coasts
 // a short signal is a nudge: he feathers it in and only goes full speed if you keep signalling
 if(op!==G.op){G.op=op;G.opT=0}else G.opT+=dt;const fe=Math.min(1,.2+G.opT/2.5);
 const tvx=op==='left'||op==='right'?(op==='right'?1:-1)*V_SWING*fe:0,tvy=op==='hoist'?V_HOIST*fe:op==='lower'?-V_HOIST*fe:0;
 const ax=op==='stop'?BRAKE:(tvx?ACC:COAST),ay=op==='stop'?BRAKE:(tvy?ACC:COAST);
 const ovx=L.vx;L.vx+=clamp(tvx-L.vx,-ax*dt,ax*dt);L.vy+=clamp(tvy-L.vy,-ay*dt,ay*dt);
 L.x+=L.vx*dt;L.y+=L.vy*dt;if(L.x<-1.3||L.x>.6){L.x=clamp(L.x,-1.3,.6);L.vx=0}if(L.y<-.28||L.y>.9){L.y=clamp(L.y,-.28,.9);L.vy=0}
 // the joint swings under the hook: pushed back when the hook speeds up, then rocks
 const hax=(L.vx-ovx)/Math.max(dt,1e-4);const near=Math.hypot(L.x,L.y)<.3;L.om+=(-(GRAV/ARM)*Math.sin(L.th)-(near?HAND:SDAMP)*L.om-.4*hax/ARM*Math.cos(L.th))*dt;L.th+=L.om*dt;
 // where the end of the joint is against the pipe you buffed, and how fast it's moving
 const ex=L.x+ARM*Math.sin(L.th),ey=L.y+ARM*(1-Math.cos(L.th)),evx=L.vx+ARM*Math.cos(L.th)*L.om,sp=Math.hypot(evx,L.vy);
 // bevel to bevel: if the ends are overlapping and it comes across fast, they bang
 const off=Math.hypot(ex,ey);if(G.on&&off<.08&&off>.012&&sp>.12&&!G.bumpT){G.bumps++;(G.blog=G.blog||[]).push([G.t.toFixed(1),ex.toFixed(3),ey.toFixed(3),sp.toFixed(3),L.vx.toFixed(3),L.om.toFixed(3),String(G.op),G.bot]);G.bumpT=1.2;L.vx*=-.25;L.om*=-.3;PLAY.say('Clang! Griff: Easy! That\'s my bevel!',3)}
 if(G.bumpT>0)G.bumpT=Math.max(0,G.bumpT-dt);
 // overshoot: crossing the line-up point moving faster than a crawl
 if(G.on&&G.px!=null&&Math.sign(ex)!==Math.sign(G.px)&&Math.abs(evx)>.04)G.overs++;G.px=ex;
 SB_LOAD.set(L.x,L.y,L.th);
 // lined up and settled for a second: done
 if(G.on&&G.dir>0&&!G.done){if(off<.03&&sp<.015&&Math.abs(L.om)<.03){G.hold+=dt;if(G.hold>.8){G.done=true;finish()}}else G.hold=0}
 G.ex=ex;G.ey=ey;G.sp=sp;
 // the signal you're giving, by your thumb
 if(sigEl){const show=G.on&&G.dir>0&&G.pid!=null&&sig;sigEl.style.display=show?'block':'none';if(show){const p=G.pts[G.pts.length-1];if(p){sigEl.style.left=p[0]+'px';sigEl.style.top=p[1]+'px'}sigEl.textContent=NAME[sig]+(sig==='left'||sig==='right'?(sig==='left'?' ◀':' ▶'):'')}}
 // your arm gives the signal
 armSignal(dt,t,G.on&&G.dir>0?sig:null);
 // standing under the hanging joint gets you run off
 underLoad(dt,ex)}
// ---------- your right arm: hoist (forearm up, finger circling), lower (arm down, circling), swing (arm out pointing), stop (arm out, waving)
const _s=new THREE.Vector3(),_t=new THREE.Vector3(),_fw=new THREE.Vector3(),_rt=new THREE.Vector3(),UPV=new THREE.Vector3(0,1,0);
function armSignal(dt,t,sig){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const want=sig?1:0;G.armW+=(want-G.armW)*(1-Math.exp(-dt*8));if(G.armW<.02)return;
 if(sig)G.armSig=sig;const s=G.armSig,B=P.bones;F.wp(B.upperarm_r);_s.copy(F.wp(B.upperarm_r));
 _fw.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw));_rt.set(Math.cos(S.yaw),0,-Math.sin(S.yaw));const c=Math.cos(t*7),sn=Math.sin(t*7);
 if(s==='hoist')_t.copy(_s).addScaledVector(UPV,.5).addScaledVector(_fw,.12).addScaledVector(_rt,.08).addScaledVector(_fw,.05*c).addScaledVector(_rt,.05*sn);
 else if(s==='lower')_t.copy(_s).addScaledVector(UPV,-.42).addScaledVector(_fw,.3).addScaledVector(_rt,.1).addScaledVector(_fw,.05*c).addScaledVector(_rt,.05*sn);
 else if(s==='stop')_t.copy(_s).addScaledVector(_fw,.5).addScaledVector(UPV,.02).addScaledVector(_rt,.16*Math.sin(t*9));
 else{const dir=s==='right'?1:-1;_t.copy(_s).add(new THREE.Vector3(dir*.58,.06,0))}
 _t.lerp(F.wp(B.hand_r),1-G.armW);F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,_t);P.root.updateMatrixWorld(true)}
// ---------- the one rule that ends your day: don't stand under a hanging load
function underLoad(dt,ex){if(PLAY.tool||PLAY.job.runOff)return;const under=Math.abs(S.x-ex)<.5&&S.z<-.05&&S.z>-12.2;
 if(under){G.under+=dt;if(G.under>.1&&!G.warnU){G.warnU=true;PLAY.say('Griff: HEY! Get out from under that load!',3)}if(G.under>2.2){PLAY.job.runOff=true;PLAY.say('Griff: That\'s it, you\'re done. Go sit in the truck. You don\'t stand under a load. Ever.',10);setTimeout(()=>endCard(true),3500)}}
 else{G.under=Math.max(0,G.under-dt);if(G.under===0)G.warnU=false}}
// ---------- a stand-in thumb for the tests: plays the signals the way a careful helper would, through the same thumb reading
const BT={g:null,a:0,id:100};
function bot(dt){const ex=G.ex||0,ey=G.ey||0,vx=L.vx,vy=L.vy,px=ex+vx*2.4,py=ey+vy*1.6,sp=Math.hypot(vx,vy),fast=G.bot==='fast';
 let want=null;if(Math.abs(py)>.025)want=py>0?'lower':'hoist';else if(Math.abs(vy)>.012)want='stop';else if(Math.abs(px)>(fast?.0:.025))want=px<0?'right':'left';else if(sp>.01)want='stop';
 if(fast&&ex<-.02)want='right';
 if(want==='stop'&&G.lastSig==='stop'&&G.stopT>.3)want=null;// it's been seen, let it settle
 // close in, a careful helper gives short nudges and lets each one land before the next
 const close=(want==='hoist'||want==='lower')?Math.abs(ey)<.1:(want==='left'||want==='right')?Math.abs(ex)<.15:false;BT.wait=(BT.wait||0)-dt;
 if(!fast&&close){if(BT.g===want&&BT.a>.5){want=null;BT.wait=1.8}else if(BT.g!==want&&BT.wait>0)want=null}
 if(want!==BT.g){if(BT.g)TOOL.ptr('up',{pointerId:BT.id,clientX:0,clientY:0});BT.g=want;BT.a=0;BT.id++;
  if(want){const x0=innerWidth*.72,y0=want==='hoist'?innerHeight*.28:want==='lower'?innerHeight*.72:innerHeight*.5;BT.x0=x0;BT.y0=y0;TOOL.ptr('down',{pointerId:BT.id,clientX:x0,clientY:y0})}}
 if(!want)return;BT.a+=dt;let x=BT.x0,y=BT.y0;
 if(want==='hoist'||want==='lower'){x+=50*Math.cos(BT.a*9);y+=50*Math.sin(BT.a*9)}
 else if(want==='stop')x+=55*Math.sin(BT.a*2*Math.PI*3);
 else{const r=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion),sx=(want==='right')===(r.x>0)?1:-1;x+=sx*Math.min(1,BT.a*6)*130}
 TOOL.ptr('move',{pointerId:BT.id,clientX:x,clientY:y})}
// test hooks
window.__L={L,G,endCard,bot:m=>{G.bot=m},enter,leave,finish,reset,readThumb,setThumb:(pts,ox,oy)=>{G.pid=1;G.pts=pts;G.ox=ox;G.oy=oy},lift:()=>{G.pid=null;G.pts.length=0}};
})();
