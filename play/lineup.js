'use strict';
// play/lineup.js: Step 3, bringing the next joint in. The joint hangs on the sideboom, swung out toward the machine and held up;
// you stand at the end and signal the operator with the signal pad (press and hold): up = hoist, down = lower, left/right = swing
// the boom that way (as you see it on screen), the middle = stop. Desktop: W/S or up/down, A/D or left/right, Space = stop.
// Your arm gives the real hand signal while you hold one. The operator answers a beat late and creeps it in once it's close;
// the joint swings on the hook, so let it settle. Line the end up on the pipe you buffed (within 3 cm) without banging the bevels.
// The target panel shows the joint's end against the pipe end, looking down the line, and says which way and how far.
(function(){
const PLAY=window.PLAY,Q=new URLSearchParams(location.search);
window.LOAD_LIVE=true;window.HOARD_OPEN_BACK=true;window.NEXT_DZ=-.03;// the joint hangs at the right distance, waiting to be swung in
const START={x:-.9,y:.45};
const LAG=.3,V_HOIST=.1,V_SWING=.18,ACC=.35,BRAKE=1.4,COAST=.45,ARM=1.22,GRAV=9.8,SDAMP=.5,HAND=2.2,NEAR=.25,TOL=.03;
const L={x:START.x,y:START.y,vx:0,vy:0,th:0,om:0,ax:0};// hook offset from lined up (m), its speed, the joint's swing about the hook
const G={on:false,dir:1,glide:0,sig:null,hist:[],t:0,bumps:0,overs:0,hold:0,done:false,result:null,under:0,eye:null,armW:0,lastSig:null,sigT:0,btn:null,keys:{},warnFast:0};
const $=id=>document.getElementById(id),S=PLAY.state;
const st0=PLAY.start;PLAY.start=function(){if(window.SB_LOAD)SB_LOAD.set(L.x,L.y,0);st0();
 if(Q.get('step')==='3'){PLAY.job.buff={clean:100,misses:[],flats:[],skipped:true};S.x=.85;S.z=-.5;S.yaw=Math.PI*.5}
 if(Q.get('step')==='3')for(const n of['thaw','land','hang'])PLAY.job[n]=PLAY.job[n]||{skipped:true,line:''};// the old test start: straight to signalling
 if(PLAY.before('lineup')){Object.assign(L,{x:0,y:0,vx:0,vy:0,th:0,om:0});G.done=true;G.result=PLAY.job.lineup={time:0,bumps:0,overshoots:0,skipped:true,line:''};if(window.SB_LOAD)SB_LOAD.set(0,0,0)}// ?at= a later job: the joint's already in
 STEPS.push(stepLineup)};
PLAY.ACTS.unshift({label:()=>G.result?'Signal it again':'Signal the joint in',can:()=>{return PLAY.ready('lineup')&&!PLAY.job.lineup&&!PLAY.job.fit&&!PLAY.job.clamp&&!PLAY.tool&&!S.busy&&S.x>.25&&S.x<2.6&&S.z>-1.5&&S.z<1.6},run:()=>enter()});// your side of the joint, including the signalling spot (2.1, 1.0) you're left at after Back
// ---------- where you stand and where the camera is: beside the end, out in the open; the camera up behind your right shoulder, off the +x side,
// looking down the line past you so the crew on the far side (Kurt at the clamp, Moose on the joint) are in view, not in the way
// (with the shack gone the camera can stand back; each phone direction gets its own framing)
const STAND={x:2.1,z:1.0},LOOK=new THREE.Vector3(-.35,.82,-.9);// you stand off the +x side, clear of the swing, beside the camera (not in front of it)
const LO=new THREE.PerspectiveCamera(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const portrait=()=>innerWidth/innerHeight<1;
function frame(){// camera spot for this screen shape
 const P=portrait();g1.p.set(P?1.5:1.85,P?2.05:1.8,P?1.75:1.45);LO.position.copy(g1.p);LO.lookAt(P?new THREE.Vector3(-.45,.7,-1.3):new THREE.Vector3(-.55,.75,-1.25));g1.q.copy(LO.quaternion)}
function enter(){if(G.result)reset();G.on=true;G.dir=1;G.glide=0;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);frame();
 PLAY.tool=TOOL;S.x=STAND.x;S.z=STAND.z;S.yaw=Math.atan2(STAND.x-LOOK.x,STAND.z-LOOK.z);S.pitch=-.2;$('camb').style.display='none';$('tback').style.display='block';
 G.btn=null;G.keys={};PLAY.say('Griff: Bring her in. Easy.',3)}
function leave(){G.dir=-1;G.glide=1;G.btn=null;G.keys={};G.sig=null;$('tback').style.display='none';showPad(false);
 if(!G.done){Object.assign(L,{x:START.x,y:START.y,vx:0,vy:0,th:0,om:0});G.hist.length=0;G.op=null;if(window.SB_LOAD)SB_LOAD.set(L.x,L.y,0)}}// backed out: the operator takes it back out
function reset(){G.endT=0;Object.assign(L,{x:START.x,y:START.y,vx:0,vy:0,th:0,om:0});G.hist.length=0;G.op=null;G.opT=0;G.stopT=0;G.px=null;G.bumpT=0;G.lastSig=null;G.btn=null;G.keys={};BT.g=null;BT.wait=0;BT.a=0;
 G.bumps=0;G.blog=[];G.overs=0;G.hold=0;G.t=0;G.result=null;G.done=false;G.warnFast=0;if(window.SB_LOAD)SB_LOAD.set(L.x,L.y,0)}
function finish(){const r={time:Math.round(G.t),bumps:G.bumps,overshoots:G.overs};
 r.line=r.bumps?`Griff: Hold it. You banged the bevels together ${r.bumps>1?r.bumps+' times':'once'}. That's a ding I've got to file out.`:
  r.overshoots>2?"Griff: Got there. Lot of chasing it around, though. Stop early, let it settle.":"Griff: Hold it right there. That's lined up. Clamp's going on.";
 G.result=r;PLAY.job.lineup=r;leave();setTimeout(()=>PLAY.say(r.line,7),700)}
// the job as a "tool": the pad does the signalling, so touches on the picture do nothing here; the camera glides to the job spot
const TOOL={body:true,crouch:false,ptr(){},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)frame();cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fb=P?78:62,fz=lerp(fb,P?70:52,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;$('camb').style.display=''}}};
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
// ---------- the end of what's built so far: what you did, what's next, play again
function endCard(fired){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const b=PLAY.job.buff||{},l=PLAY.job.lineup||{},h=PLAY.job.preheat||{};
 if(fired){e.innerHTML=`<div class="uiCard"><div class="uiPanel bad"><div class="uiH">Run off the job</div><div>You stood under a hanging load. On a real spread that's your day done, or worse. Never under the load, never between it and anything solid.</div></div><button id="endagain" class="uiB main">Try again</button></div>`;
  e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();return}
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Joint's lined up</div><div class="uiPanel">
  <div class="uiRow"><span>Buffed the bevel</span><b>${b.clean??100}% bright${b.time?` · ${b.time} s`:''}</b></div>
  <div class="uiRow"><span>Brought the joint in</span><b>${l.time} s · ${l.bumps?`${l.bumps} bang${l.bumps>1?'s':''}`:'no bangs'}</b></div>
  ${h.time!=null?`<div class="uiRow"><span>Preheated the joint</span><b>${h.time} s · ${h.overheats?h.overheats+' hot spot'+(h.overheats>1?'s':''):'nice and even'}</b></div>`:''}
  <div style="margin-top:10px;color:#aab3c5;font-size:14px">That's as far as the job goes for now. Coming next: the root with Griff (you hand him rods and grind his stops), the hot pass, then Griff hands you the stinger for the cap.</div></div>
  <button id="endagain" class="uiB main">Play again</button><button id="endstay" class="uiB">Keep looking around</button></div>`;
 e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'}}
// ---------- the signal pad, the target panel and the operator chip
const SIGS=[['hoist','up','HOIST'],['left','left','SWING'],['stop','mid','STOP'],['right','right','SWING'],['lower','down','LOWER']];
const ICON={up:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 4l7 9h-4v7H9v-7H5z" fill="currentColor"/></svg>',
 down:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 20l7-9h-4V4H9v7H5z" fill="currentColor"/></svg>',
 left:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 12l9-7v4h7v6h-7v4z" fill="currentColor"/></svg>',
 right:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 12l-9-7v4H4v6h7v4z" fill="currentColor"/></svg>',
 mid:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" fill="currentColor"/></svg>'};
let pad=null,panel=null,pctx=null,chip=null,dist=null;
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#sigpad{position:fixed;z-index:4;display:none;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,64px);gap:6px;
 right:max(16px,calc(env(safe-area-inset-right) + 10px));bottom:max(16px,calc(env(safe-area-inset-bottom) + 10px))}
#sigpad button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:16px;border:2px solid rgba(255,177,59,.55);
 background:rgba(11,18,38,.78);color:#ffd9a0;font:900 10px/1 var(--ui-font,system-ui),sans-serif;letter-spacing:.08em;touch-action:none;-webkit-user-select:none;user-select:none;padding:0}
#sigpad button.on{background:#ff8a1e;color:#140800;border-color:#ffd29a;transform:scale(.96)}
#sigpad [data-s=stop]{border-color:rgba(255,80,60,.7);color:#ffb3a8}#sigpad [data-s=stop].on{background:#ff4a32;color:#fff}
#sigpad [data-s=hoist]{grid-column:2;grid-row:1}#sigpad [data-s=left]{grid-column:1;grid-row:2}#sigpad [data-s=stop]{grid-column:2;grid-row:2}
#sigpad [data-s=right]{grid-column:3;grid-row:2}#sigpad [data-s=lower]{grid-column:2;grid-row:3}
#lpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;
 left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#lpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35)}
#lpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
#lpanel .op{font:900 11px var(--ui-font,system-ui),sans-serif;letter-spacing:.12em;color:#140800;background:#ffb13b;border-radius:999px;padding:4px 10px}
#lpanel .op.idle{background:rgba(11,18,38,.85);color:#c6cfe2;border:1px solid rgba(255,255,255,.18)}
@media (orientation:portrait){#sigpad{right:auto;left:50%;transform:translateX(-50%);bottom:max(18px,calc(env(safe-area-inset-bottom) + 8px))}
 #lpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}
 #lpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 pad=document.createElement('div');pad.id='sigpad';
 for(const[s,ic,lab]of SIGS){const b=document.createElement('button');b.dataset.s=s;b.innerHTML=ICON[ic]+'<span>'+lab+'</span>';b.setAttribute('aria-label',lab+(s==='left'?' left':s==='right'?' right':''));
  const off=e=>{if(b._pid===e.pointerId){b._pid=null;b.classList.remove('on');if(G.btn===s){const still=[...pad.querySelectorAll('button')].find(o=>o._pid!=null);G.btn=still?still.dataset.s:null}}};// a button still held takes over
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b._pid=e.pointerId;try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('on');G.btn=s;if(s==='stop')G.stopT=.6});
  b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('contextmenu',e=>e.preventDefault());
  pad.appendChild(b)}
 document.body.appendChild(pad);
 panel=document.createElement('div');panel.id='lpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div><div class="op idle">OPERATOR: WAITING</div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');dist=panel.querySelector('.d');chip=panel.querySelector('.op');
 $('tback').addEventListener('click',()=>{if(G.on&&PLAY.tool===TOOL)leave()});
 // desktop keys while signalling
 const KEY={KeyW:'hoist',ArrowUp:'hoist',KeyS:'lower',ArrowDown:'lower',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'stop'};
 addEventListener('keydown',e=>{if(!(G.on&&G.dir>0))return;const k=KEY[e.code];if(k){e.preventDefault();e.stopPropagation();G.keys[k]=true;if(k==='stop')G.stopT=.6}},true);
 addEventListener('keyup',e=>{const k=KEY[e.code];if(k)G.keys[k]=false},true)});
function showPad(on){if(pad&&pad._on!==on){pad._on=on;pad.style.display=on?'grid':'none';panel.style.display=on?'flex':'none'}}
// screen left/right -> world x, using the camera's right (so the arrows always match what you see)
function worldSide(s){if(s!=='left'&&s!=='right')return s;const r=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion);return((s==='right')===(r.x>0))?'right':'left'}
function screenSide(world){const r=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion);return((world==='right')===(r.x>0))?'▶':'◀'}
function readSignal(){const k=G.keys;return G.btn||(k.stop?'stop':k.hoist?'hoist':k.lower?'lower':k.left?'left':k.right?'right':null)}
function drawPanel(ex,ey){if(!pctx)return;const c=pctx,W=256,C=W/2;c.clearRect(0,0,W,W);
 // looking down the line from behind the pipe: the pipe end in the middle, the joint's end where it is. Close in is magnified.
 const r=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion),sx=r.x>0?1:-1,map=v=>Math.sign(v)*Math.min(1,Math.sqrt(Math.abs(v)/1.2))*(C-26);
 const jx=C+sx*map(ex),jy=C-map(ey),ok=Math.hypot(ex,ey)<TOL;
 c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.beginPath();c.moveTo(C,8);c.lineTo(C,W-8);c.moveTo(8,C);c.lineTo(W-8,C);c.stroke();
 c.fillStyle='rgba(169,184,162,.35)';c.strokeStyle='#a9b8a2';c.lineWidth=5;c.beginPath();c.arc(C,C,30,0,7);c.fill();c.stroke();// the pipe end you buffed
 c.strokeStyle=ok?'#4ee27a':'rgba(255,255,255,.55)';c.setLineDash([6,6]);c.lineWidth=3;c.beginPath();c.arc(C,C,40,0,7);c.stroke();c.setLineDash([]);// 3 cm: lined up
 c.strokeStyle=ok?'#4ee27a':'#ffb13b';c.lineWidth=6;c.beginPath();c.arc(jx,jy,28,0,7);c.stroke();// the joint's end
 c.fillStyle=ok?'#4ee27a':'#ffb13b';c.beginPath();c.arc(jx,jy,5,0,7);c.fill()}
const OPN={hoist:'HOISTING',lower:'LOWERING',left:'SWINGING',right:'SWINGING',stop:'STOPPING'};
// ---------- the operator and the load
function stepLineup(dt,t){if(!window.SB_LOAD)return;G.clock=(G.clock||0)+dt;if(G.endT>0){G.endT-=dt;if(G.endT<=0)endCard()}
 const live=G.on&&G.dir>0&&G.glide>=1;if(G.bot&&live)bot(dt);showPad(live);
 let sig=null;if(live){G.t+=dt;sig=readSignal();if(sig==='stop')G.stopT=Math.max(G.stopT||0,.6);else if(G.stopT>0){G.stopT-=dt;if(!sig)sig='stop'}}
 sig=worldSide(sig);
 if(sig!==G.lastSig){G.lastSig=sig;G.sigT=0}else G.sigT+=dt;G.sig=sig;
 G.hist.push([G.clock,sig]);while(G.hist.length>2&&G.hist[1][0]<=G.clock-LAG)G.hist.shift();
 const op=G.hist[0][0]<=G.clock-LAG?G.hist[0][1]:null;// what the operator is acting on: your signal from a beat ago
 // he feathers a new signal in: half speed at first, full after a second (more gently once the ends are close). Short presses
 // near the bevel creep it in; holding a swing all the way in comes across fast enough to bang.
 if(op!==G.op){G.op=op;G.opT=0}else G.opT+=dt;const near0=Math.hypot(G.ex??1,G.ey??1)<NEAR,fe=near0?Math.min(1,.35+G.opT/3):Math.min(1,.5+G.opT/2);
 const tvx=op==='left'||op==='right'?(op==='right'?1:-1)*V_SWING*fe:0,tvy=op==='hoist'?V_HOIST*fe:op==='lower'?-V_HOIST*fe:0;
 const ax=op==='stop'?BRAKE:(tvx?ACC:COAST),ay=op==='stop'?BRAKE:(tvy?ACC:COAST);
 const ovx=L.vx;L.vx+=clamp(tvx-L.vx,-ax*dt,ax*dt);L.vy+=clamp(tvy-L.vy,-ay*dt,ay*dt);
 L.x+=L.vx*dt;L.y+=L.vy*dt;if(L.x<-1.3||L.x>.6){L.x=clamp(L.x,-1.3,.6);L.vx=0}if(L.y<-.28||L.y>.9){L.y=clamp(L.y,-.28,.9);L.vy=0}
 // the joint swings under the hook: pushed back when the hook speeds up, then rocks
 const hax=(L.vx-ovx)/Math.max(dt,1e-4);const near=Math.hypot(L.x,L.y)<.3;L.om+=(-(GRAV/ARM)*Math.sin(L.th)-(near?HAND:SDAMP)*L.om-.4*hax/ARM*Math.cos(L.th))*dt;L.th+=L.om*dt;
 // where the end of the joint is against the pipe you buffed, and how fast it's moving
 const ex=L.x+ARM*Math.sin(L.th),ey=L.y+ARM*(1-Math.cos(L.th)),evx=L.vx+ARM*Math.cos(L.th)*L.om,sp=Math.hypot(evx,L.vy);
 // bevel to bevel: coming across fast with the ends overlapping bangs them; Griff warns you first
 const off=Math.hypot(ex,ey);
 if(G.on&&off<.2&&sp>.09&&G.warnFast<=0){G.warnFast=4;PLAY.say('Griff: Slow it down, slow it down…',2)}if(G.warnFast>0)G.warnFast-=dt;
 if(G.on&&off<.06&&off>.012&&sp>.13&&!G.bumpT){G.bumps++;(G.blog=G.blog||[]).push([G.t.toFixed(1),ex.toFixed(3),ey.toFixed(3),sp.toFixed(3),String(G.op)]);G.bumpT=1.2;G.warnFast=4;L.vx*=-.25;L.om*=-.3;PLAY.say('Clang! Griff: Easy! That\'s my bevel!',3);window.DYLAN&&DYLAN.strike('bang')}
 if(G.bumpT>0)G.bumpT=Math.max(0,G.bumpT-dt);
 // overshoot: crossing the line-up point moving faster than a crawl
 if(G.on&&G.px!=null&&Math.sign(ex)!==Math.sign(G.px)&&Math.abs(evx)>.04)G.overs++;G.px=ex;
 SB_LOAD.set(L.x,L.y,L.th);
 // lined up and settled for a moment: done
 if(G.on&&G.dir>0&&!G.done){if(off<TOL&&sp<.015&&Math.abs(L.om)<.03){G.hold+=dt;if(G.hold>.8){G.done=true;finish()}}else G.hold=0}
 G.ex=ex;G.ey=ey;G.sp=sp;
 // the panel: where it is, which way to signal, what the operator is doing
 if(live&&dist){drawPanel(ex,ey);const cm=v=>Math.round(Math.abs(v)*100);let d;
  if(off<TOL)d=sp<.015?'Lined up. Hold it…':'Lined up. Let it settle…';
  else{const parts=[];if(Math.abs(ex)>=.015)parts.push('Swing '+screenSide(ex<0?'right':'left')+' '+cm(ex)+' cm');if(Math.abs(ey)>=.015)parts.push((ey>0?'Lower ':'Hoist ')+cm(ey)+' cm');d=parts.join(' · ')||'Almost. Let it settle…'}
  if(dist._d!==d){dist._d=d;dist.textContent=d}
  const o=G.op?('OPERATOR: '+OPN[G.op]+(G.op==='left'||G.op==='right'?' '+screenSide(G.op):'')):'OPERATOR: WAITING';if(chip._o!==o){chip._o=o;chip.textContent=o;chip.classList.toggle('idle',!G.op)}}
 // your arm gives the signal
 armSignal(dt,t,live?sig:null);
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
// ---------- the one rule that ends your day: don't stand under a hanging load (beside it, at the end, is where you work)
function underLoad(dt,ex){if(PLAY.tool||PLAY.job.runOff||G.done)return;const under=Math.abs(S.x-ex)<.35&&S.z<-.2&&S.z>-12.2;
 if(under){G.under+=dt;if(G.under>.1&&!G.warnU){G.warnU=true;PLAY.say('Griff: HEY! Get out from under that load!',3);window.DYLAN&&DYLAN.strike('underload')}if(G.under>2.2){PLAY.job.runOff=true;PLAY.say('Griff: That\'s it, you\'re done. Go sit in the truck. You don\'t stand under a load. Ever.',10);setTimeout(()=>endCard(true),3500)}}
 else{G.under=Math.max(0,G.under-dt);if(G.under===0)G.warnU=false}}
// ---------- a stand-in helper for the tests: presses the same signals the way a careful helper would (it thinks in world x,
// then presses the pad's screen arrow that means that, the way a player reads the screen)
const BT={g:null,a:0,wait:0};
function bot(dt){const ex=G.ex||0,ey=G.ey||0,vx=L.vx,vy=L.vy,px=ex+vx*1.2,py=ey+vy*1.0,sp=Math.hypot(vx,vy),fast=G.bot==='fast';
 let want=null;if(Math.abs(py)>.025)want=py>0?'lower':'hoist';else if(Math.abs(px)>(fast?0:.02))want=px<0?'right':'left';else if(Math.abs(vx)>.02)want='stop';
 if(!fast&&Math.hypot(ex,ey)<.022&&Math.abs(vx)<.03&&Math.abs(vy)<.03)want=null;// there: hands off, let it settle
 if(fast&&ex<-.02)want='right';
 if(want==='stop'&&G.lastSig==='stop'&&G.stopT>.3)want=null;
 const close=(want==='hoist'||want==='lower')?Math.abs(ey)<.08:(want==='left'||want==='right')?Math.abs(ex)<.12:false;BT.wait-=dt;
 const lim=clamp(((want==='hoist'||want==='lower')?Math.abs(ey):Math.abs(ex))*6,.1,.6);// short taps close in
 if(!fast&&close){if(BT.g===want&&BT.a>lim){want=null;BT.wait=1.2}else if(BT.g!==want&&BT.wait>0)want=null}
 if(want!==BT.g){BT.g=want;BT.a=0}if(want)BT.a+=dt;
 G.btn=want&&(want==='left'||want==='right')?(worldSide(want)===want?want:(want==='left'?'right':'left')):want;if(want==='stop')G.stopT=.6}
// test hooks
PLAY.endCard=endCard;
window.__L={L,G,endCard,bot:m=>{G.bot=m;if(!m)G.btn=null},enter,leave,finish,reset,press:s=>{G.btn=s;if(s==='stop')G.stopT=.6},release:()=>{G.btn=null},worldSide};
})();
