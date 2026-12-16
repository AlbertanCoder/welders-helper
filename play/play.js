'use strict';
// play/play.js: you, on the night site. Loaded before scene.js, which calls PLAY.cam(dt,t) every frame and PLAY.start() when built.
// Phone held sideways: left thumb anywhere on the left side = a floating walk stick; right side = look. One context button (bottom right)
// does whatever is in reach; the camera button flips first/third person. Desktop: WASD/arrows walk, drag to look, E acts, C flips the camera.
// Your body is the site's helper (parts/crew.js makes it and, in play mode, hands it to PLAY.me).
(function(){
// buttons answer the finger lifting off them: a phone can drop the click when another thumb was just on the screen (the walk stick),
// so a touch that goes down and up on the same button presses it, and the late native click (if one comes) is ignored
(()=>{const downOn=new Map();let tapT=-1e9;// which button each finger went down on
 addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')downOn.set(e.pointerId,e.target.closest&&e.target.closest('button'))},true);
 addEventListener('pointerup',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&b===downOn.get(e.pointerId)&&e.pointerType!=='mouse'){tapT=performance.now();b.click()}downOn.delete(e.pointerId)},true);
 addEventListener('pointercancel',e=>downOn.delete(e.pointerId),true);
 addEventListener('gesturestart',e=>e.preventDefault());// no pinch zoom on iPhone
 // the phone's own late click is dropped, wherever it lands: a menu that changed under the finger would otherwise get a second press
 addEventListener('click',e=>{if(e.isTrusted&&performance.now()-tapT<700){e.stopPropagation();e.preventDefault()}},true)})();
const PLAY=window.PLAY={tool:null,job:{},expIn:.45};
// The job order (Shad, 10 Dec: torch the frost, buff, land, clamp, preheat). Each job sets PLAY.job[name] when it's done and only offers
// itself once the one before it is done. ?at=<name> starts the game at that job: every job before it marks itself done (skipped) at start.
PLAY.JOBS=['thaw','buff','land','lineup','hang','fit','hilo','preheat','amps','tack','unclamp','root','rootgrind','hot','brush1','fill','brush2','cap','buffcap','mark'];// welding from 'amps' on (Part B)
PLAY.at=new URLSearchParams(location.search).get('at');
// your role on the welding jobs: 'helper' (Griff welds, you help) or 'welder' (you run the rod, Griff helps). Picked on the title screen.
PLAY.role=window.ROLE==='welder'?'welder':'helper';PLAY.welder=()=>PLAY.role==='welder';
// the welder role (Shad 12 Dec: "you should be able to switch to Griff and weld"): you're Griff, and you walk up to a joint your helper's
// already prepped and clamped, so everything before the amps is his, done before you get there (the jobs' own 'start past it' states)
if(window.MODE==='weld'&&!PLAY.at)PLAY.at='root';// the weld by itself (play/weldsim.js): fitted, preheated, tacked and the clamp off before you strike
if(PLAY.welder()&&!PLAY.at){PLAY.at='amps';PLAY.griffStart=true}
// ...and you check his fit-up at the joint once your amps are set, before you strike (play/fitup.js: the check job)
if(PLAY.welder())PLAY.JOBS.splice(PLAY.JOBS.indexOf('amps')+1,0,'check');
// the clamp sets the order (fitup.js calls this when you pick one): the tack clamp is tacked and pulled before the root; the no-tack one
// stays on for the whole root (no 'tack' job) and comes off after it. The list is changed in place: everything holds on to PLAY.JOBS.
PLAY.clampJobs=k=>{const J=PLAY.JOBS,rm=n=>{const i=J.indexOf(n);if(i>=0)J.splice(i,1)};rm('tack');rm('bays');rm('unclamp');const r=J.indexOf('root');if(r<0)return;
 if(k==='notack')J.splice(r,0,'bays','unclamp');else J.splice(r,0,'tack','unclamp')};/* no-tack (Shad 12 Dec): root the bays between the bars, pull it, finish the root */
if(new URLSearchParams(location.search).get('clamp')==='notack')PLAY.clampJobs('notack');// tests and ?at= starts: the no-tack order from the start
PLAY.before=n=>!!PLAY.at&&PLAY.JOBS.indexOf(n)>=0&&PLAY.JOBS.indexOf(n)<PLAY.JOBS.indexOf(PLAY.at);// skip this job (done before the start point)
PLAY.ready=n=>{const i=PLAY.JOBS.indexOf(n);if(PLAY.wait&&PLAY.wait(n))return false;return i<=0||!!PLAY.job[PLAY.JOBS[i-1]]};/* PLAY.wait: a job sent back holds the ones after it (fitup.js, Griff's check) */// the job before n is done// tool: a job in your hands takes the camera and the right thumb (play/buff.js)
const Q=new URLSearchParams(location.search);
const S={x:5.4,y:0,z:3.4,yaw:1.0,pitch:-.06,speed:0,vx:0,vz:0,fp:!Q.has('tp'),dist:0,headHidden:true,busy:null,exp:1};// yaw 0 looks down -z
const IN={mx:0,my:0,keys:{}};
const STICK=60,LOOK_K=.0052,WALK=1.45,R_ME=.3,TP_DIST=2.4;
// ---------- what you can't walk through (x0,x1,z0,z1,height): the line, hoarding walls, truck, sideboom, light tower, heater, propane bottle
// Shad 10 Dec: "most of the time we don't weld in tarp shacks, it's usually out in the open". No shack unless ?shack=1 (parts/hoarding.js reads window.SHACK).
window.SHACK=/[?&]shack=1/.test(location.search);
const BOX=[
 [-.36,.36,-400,400,.9],// the pipe on its skids, all the way along
 ...(window.SHACK?[[1.36,1.56,-1.62,-.3,2.4],[-1.56,-1.36,-1.62,1.62,2.4],[-1.56,1.56,1.5,1.7,2.4],[-1.56,1.56,-1.7,-1.5,2.4]]:[]),// shack walls (only with ?shack=1); door: +x side, z -0.3..1.6
 [6.8,10.1,-9.7,-2.1,2.6],// Griff's truck
 [-5.9,-.4,-12.3,-7.6,3.2],// sideboom
 [-8.8,-4.4,-7.1,-3.1,2],// light tower trailer
 ...(window.SHACK?[[-3.1,-2.2,-1.5,-.1,2]]:[]),// heater (only with the shack)
 [2.65,3.55,-2.55,-1.65,2.8],// the work-light stand aimed at the joint
 [1.7,2.0,-1.1,-.7,1.1]];// propane bottle
const BOUND=[-7.1,13.2,-60,30];
const inHoard=(x,z)=>x>-1.45&&x<1.45&&z>-1.6&&z<1.6;
function collide(){for(let k=0;k<2;k++)for(const b of BOX){const cx=Math.max(b[0],Math.min(b[1],S.x)),cz=Math.max(b[2],Math.min(b[3],S.z)),dx=S.x-cx,dz=S.z-cz,d=Math.hypot(dx,dz);
  if(d<R_ME){if(d>1e-6){S.x=cx+dx/d*R_ME;S.z=cz+dz/d*R_ME}else{// centre inside the box: out the nearest side
    const o=[S.x-b[0],b[1]-S.x,S.z-b[2],b[3]-S.z],m=Math.min(...o);if(m===o[0])S.x=b[0]-R_ME;else if(m===o[1])S.x=b[1]+R_ME;else if(m===o[2])S.z=b[2]-R_ME;else S.z=b[3]+R_ME}}}
 for(const P of(window.CREW_S?CREW_S.people:[])){if(P.me)continue;const p=P.root.position,dx=S.x-p.x,dz=S.z-p.z,d=Math.hypot(dx,dz),r=R_ME+.32;if(d<r&&d>1e-6){S.x=p.x+dx/d*r;S.z=p.z+dz/d*r}}
 S.x=Math.max(BOUND[0],Math.min(BOUND[1],S.x));S.z=Math.max(BOUND[2],Math.min(BOUND[3],S.z))}
// ---------- things in reach: the context button shows the nearest one
const ACTS=[
 {label:'Step over the pipe',last:true,can:()=>Math.abs(S.x)<1.3&&(S.z>1.95||S.z<-.5)&&!S.busy&&across(),run:()=>{// over the welded string or past the hanging joint, never under the load
   const to=S.x>0?-.75:.75,from=S.x;busy(1.3,f=>{S.x=from+(to-from)*ease(f);S.y=Math.sin(f*Math.PI)*.3})}},
];
let curAct=null;
// audit 2 (sideways run stepped back and forth 39 times): only offer the step-over when where you're headed is on the other side of the pipe
function across(){const g=window.GUIDE&&GUIDE.cur,t=g&&(g.stand||g.arrow);return !t||Math.abs(t.x)<.3||Math.sign(t.x)!==Math.sign(S.x)}
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
function busy(dur,fn){S.busy={t:0,dur,fn}}
// ---------- input
const $=id=>document.getElementById(id);
const touch={stick:null,look:null};
// the tool in your hands listens to one finger: the newest one down (audit finding 6: a resting thumb used to keep the lock and the working
// thumb did nothing). When the tool changes (a panel opens, a job ends) the old tool is told its finger's gone (finding 5).
const TP={id:null,tool:null};
function toolLost(){if(TP.tool&&TP.tool.ptr&&TP.id!=null)try{TP.tool.ptr('lost',{pointerId:TP.id})}catch(e){}TP.id=null;TP.tool=null}
PLAY.toolFinger=()=>TP.id;
addEventListener('DOMContentLoaded',()=>{
 const pad=$('touch'),ring=$('ring'),knob=$('knob');
 pad.style.touchAction='none';// iPhone: never treat a hold or a drag on the 3D view as a scroll, a zoom or a long-press
 pad.addEventListener('pointerdown',e=>{e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(_){}hideHint();
  if(PLAY.tool){if(TP.id!=null&&TP.id!==e.pointerId)toolLost();TP.id=e.pointerId;TP.tool=PLAY.tool;PLAY.tool.ptr('down',e);return}
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&!touch.stick){/* a mouse always looks; keys walk */touch.stick={id:e.pointerId,ox:e.clientX,oy:e.clientY};ring.style.left=knob.style.left=e.clientX+'px';ring.style.top=knob.style.top=e.clientY+'px';ring.style.display=knob.style.display='block'}
  else if(!touch.look)touch.look={id:e.pointerId,x:e.clientX,y:e.clientY};
  hideHint()});
 pad.addEventListener('pointermove',e=>{if(PLAY.tool){if(e.pointerId===TP.id&&TP.tool===PLAY.tool)PLAY.tool.ptr('move',e);return}const s=touch.stick,l=touch.look;
  if(s&&e.pointerId===s.id){let dx=e.clientX-s.ox,dy=e.clientY-s.oy;const d=Math.hypot(dx,dy);if(d>STICK){dx*=STICK/d;dy*=STICK/d}
   IN.mx=dx/STICK;IN.my=dy/STICK;knob.style.left=(s.ox+dx)+'px';knob.style.top=(s.oy+dy)+'px'}
  else if(l&&e.pointerId===l.id){const lk=LOOK_K*(PLAY.lookMul||1);S.yaw-=(e.clientX-l.x)*lk;S.pitch=Math.max(-1.25,Math.min(.95,S.pitch-(e.clientY-l.y)*lk));l.x=e.clientX;l.y=e.clientY}});
 const up=e=>{if(PLAY.tool&&e.pointerId===TP.id&&TP.tool===PLAY.tool){PLAY.tool.ptr('up',e);TP.id=null;TP.tool=null}if(touch.stick&&e.pointerId===touch.stick.id){touch.stick=null;IN.mx=IN.my=0;ring.style.display=knob.style.display='none'}if(touch.look&&e.pointerId===touch.look.id)touch.look=null};
 pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);pad.addEventListener('lostpointercapture',up);
 $('camb').addEventListener('click',e=>{e.stopPropagation();flipCam()});
 $('act').addEventListener('click',e=>{e.stopPropagation();doAct()});
 addEventListener('keydown',e=>{IN.keys[e.code]=true;if(e.code==='KeyC')flipCam();if(e.code==='KeyE'||e.code==='Space')doAct();hideHint()});
 addEventListener('keyup',e=>{IN.keys[e.code]=false});
 // the app losing focus (a call, the home bar, a notification) can swallow the finger lifting: let go of everything
 const letGo=()=>{IN.keys={};touch.stick=touch.look=null;IN.mx=IN.my=0;ring.style.display=knob.style.display='none';if(PLAY.tool&&PLAY.tool.ptr)PLAY.tool.ptr('lost',{pointerId:null});TP.id=null;TP.tool=null};
 addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden)letGo()});
});
let hintT=null;function hideHint(){if(hintT)return;hintT=setTimeout(()=>{const h=$('hint');if(h)h.style.opacity=0},2500)}
function flipCam(){if(PLAY.tool&&PLAY.tool.flip&&PLAY.tool.flip())return;/* a job can use the eye button itself (welding as Griff: through his hood) */S.fp=!S.fp;$('camb').title=S.fp?'Third person':'First person'}
function doAct(){if(curAct&&curAct.can()&&!PLAY.tool)curAct.run()}
const lbl=a=>typeof a.label==='function'?a.label():a.label;
// Griff and the crew talk in a caption at the bottom
let sayT=null;PLAY.say=function(text,secs=4){const el=$('say');if(!el)return;el.textContent=text;el.style.opacity=1;clearTimeout(sayT);sayT=setTimeout(()=>el.style.opacity=0,secs*1000)};
// ---------- per frame: walk, collide, camera, eyes adjusting, the context button, frame rate
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),_h=V3(),_f=V3(),_r=V3(),_c=V3(),ray=new THREE.Ray(),bx=new THREE.Box3();
let fpsN=0,fpsT=0,fps=60,slowT=0,fastT=0,pr=null,prMax=1;
function move(dt){
 if(S.busy){const b=S.busy;b.t+=dt;b.fn(Math.min(1,b.t/b.dur));S.speed=1;if(b.t>=b.dur){S.busy=null;S.y=0}collide();return}
 const k=IN.keys;let mx=IN.mx+((k.KeyD||k.ArrowRight)?1:0)-((k.KeyA||k.ArrowLeft)?1:0),my=IN.my+((k.KeyS||k.ArrowDown)?1:0)-((k.KeyW||k.ArrowUp)?1:0);
 const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
 const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw);
 const tvx=(fx*-my+rx*mx)*WALK,tvz=(fz*-my+rz*mx)*WALK,a=1-Math.exp(-dt*(m>.05?7:10));
 S.vx+=(tvx-S.vx)*a;S.vz+=(tvz-S.vz)*a;const ox=S.x,oz=S.z;S.x+=S.vx*dt;S.z+=S.vz*dt;collide();
 S.speed=Math.hypot(S.x-ox,S.z-oz)/Math.max(dt,1e-4)}
function headPos(out){const P=PLAY.me;if(P&&P.bones.Head){P.bones.Head.getWorldPosition(out);out.y+=.06}else out.set(S.x,S.y+1.6,S.z);return out}
PLAY.cam=function(dt,t){
 dt=Math.min(dt,.05);
 if(TP.tool&&TP.tool!==PLAY.tool)toolLost();
 if(PLAY.tool){if(touch.stick){const r=$('ring'),k=$('knob');if(r)r.style.display=k.style.display='none'}IN.mx=IN.my=0;touch.stick=touch.look=null;S.speed=0;S.vx=S.vz=0;S.headHidden=!PLAY.tool.body;S.dist=0;PLAY.tool.cam(dt,t)}else{
 move(dt);
 // third person pulls the camera back over your right shoulder; first person sits at your eyes
 const want=S.fp?0:TP_DIST;S.dist+=(want-S.dist)*(1-Math.exp(-dt*9));S.headHidden=S.dist<.45;
 headPos(_h);const cp=Math.cos(S.pitch);_f.set(-Math.sin(S.yaw)*cp,Math.sin(S.pitch),-Math.cos(S.yaw)*cp);_r.set(Math.cos(S.yaw),0,-Math.sin(S.yaw));
 if(S.dist<.02){cam.position.copy(_h).addScaledVector(_f,.1)}
 else{const piv=_c.copy(_h).addScaledVector(_r,.42*Math.min(1,S.dist/TP_DIST)).add(V3(0,.12,0));let d=S.dist;
  ray.set(piv,_f.clone().negate());for(const b of BOX){bx.min.set(b[0],0,b[2]);bx.max.set(b[1],b[4],b[3]);if(bx.containsPoint(piv))continue;const hit=ray.intersectBox(bx,V3());if(hit){const hd=hit.distanceTo(piv)-.2;if(hd<d)d=Math.max(.25,hd)}}
  cam.position.copy(piv).addScaledVector(_f,-d)}
 cam.lookAt(cam.position.clone().add(_f))}
 // eyes adjusting: stepping into the light at the joint stops you down, back out in the dark opens up again
 const ex=window.SHACK&&inHoard(S.x,S.z)?PLAY.expIn:!window.SHACK&&Math.hypot(S.x,S.z)<1.8?.8:(Math.hypot(S.x-1.45,S.z-.65)<2.2?.75:1);S.exp+=(ex-S.exp)*(1-Math.exp(-dt*1.6));if(typeof fin!=='undefined'&&fin)fin.uniforms.exp.value=S.exp;
 // the context button: the nearest thing you can do
 let best=null;if(!PLAY.tool){for(const a of ACTS)if(!a.last&&a.can()){best=a;break}if(!best)for(const a of ACTS)if(a.last&&a.can()){best=a;break}}// 'last': only when no job wants the button (stepping over the pipe)
 const bl=best&&lbl(best);if(best!==curAct||bl!==PLAY._bl){curAct=best;PLAY._bl=bl;const b=$('act');if(b){b.style.display=best?'block':'none';if(best)b.textContent=bl}}
 // frame rate, and drop the resolution if the phone can't keep up
 fpsN++;fpsT+=dt;if(fpsT>=1){fps=fpsN/fpsT;fpsN=0;fpsT=0;const el=$('fps');if(el)el.textContent=Math.round(fps)+' fps'+(pr?' · '+pr.toFixed(2)+'x':'');
  if(pr==null)pr=prMax=R.getPixelRatio();if(Q.has('manual')){}else if(fps<27){slowT++;fastT=0;if(slowT>=2&&pr>.6){pr=Math.max(.6,pr-.15);R.setPixelRatio(pr);resize();slowT=0}}
  else{slowT=0;if(fps>50&&pr<prMax){if(++fastT>=4){pr=Math.min(prMax,pr+.1);R.setPixelRatio(pr);resize();fastT=0}}else fastT=0}}// sharper again once it keeps up
};
PLAY.feet=()=>V3(S.x,0,S.z);
PLAY.state=S;PLAY.ACTS=ACTS;PLAY.flipCam=flipCam;
PLAY.start=function(){
 if(!window.LOW_GFX&&matchMedia('(pointer:coarse)').matches){R.setPixelRatio(Math.min(devicePixelRatio||1,1.25));resize()}
 if(Q.has('manual')){window.tick=(dt,n=1,draw=true)=>{for(let i=0;i<n;i++)step(dt,draw&&i===n-1);return S};return}// tests step the world themselves
 let last=performance.now();let errN=0;const loop=now=>{requestAnimationFrame(loop);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(PLAY.paused||window.WARMING||!dt)return;
  try{step(dt)}catch(e){if(errN++<3)console.error(e)}};/* the frame time can come in a hair before the start time; and one bad frame never stops the game *//* paused: the menu is up, the world holds still */requestAnimationFrame(loop)};
// test hooks
window.__P={S,IN,ACTS,act:doAct,flip:flipCam,put:(x,z,yaw)=>{S.x=x;S.z=z;if(yaw!=null)S.yaw=yaw},cur:()=>curAct&&lbl(curAct)};
})();
// iPhone: holding a thumb on a signal button or on the 3D view brought up Safari's magnifier bubble (Shad's screenshot, 10 Dec).
// Stopping the touch's default there stops the magnifier, text selection and the callout; pointer events still arrive.
// Menu buttons are left alone so their taps still click.
for(const ev of['touchstart','touchmove'])document.addEventListener(ev,e=>{const t=e.target;if(t&&t.closest&&t.closest('canvas,#sigpad,#hpanel,#lpanel,#ldpanel,#fpanel,#cue'))e.preventDefault()},{passive:false});
document.addEventListener('selectstart',e=>e.preventDefault());
