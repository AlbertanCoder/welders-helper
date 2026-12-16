'use strict';
// play/welder.js: Step 5, set Griff's amps. After preheat Griff wants 130 for the root: walk to the blue welder on the truck, tap
// "Set the amps", and your eyes go to its front panel. A big dial on screen is the current knob: drag round it (or the mouse wheel, or
// the - / + buttons, or the arrow keys) and the number follows, one amp a click. Griff only ever calls "Up 2" or "Down 2" during the
// root (play/weld.js pops this same panel then): turn it exactly that much. More than he asked, and when he notices he chews you out.
// window.AMPS is the panel and the welder's current setting; the root reads AMPS.amps for its faults.
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const WANT=130,STEP=Math.PI/15;// Lincoln's root starting point (reports: Step 10); 12 degrees of knob per amp
const A={on:false,dir:1,glide:0,amps:110+Math.floor(Math.random()*8),mode:'set',base:0,ask:0,t:0,result:null,cb:null,pid:null,acc:0,la:0,said:false,nagT:0,bot:null,botT:0,prev:null,since:0,clicks:0};
let built=false,KNOB=null,PTR=null,ARROW=null,KP=null,KN=null,KU=null,KS=null,STAND=null,box=null,cv=null,cx=null,rd=null,ask=null;
const g0={p:V(0,0,0),q:new THREE.Quaternion()},g1={p:V(0,0,0),q:new THREE.Quaternion()},LO=new THREE.PerspectiveCamera();
const portrait=()=>innerWidth/innerHeight<1,ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
// ---------- the knob on the truck's welder: a fluted current knob over the painted one (parts/truck.js draws the panel), turned by the dial
function build(){const T=THREE;
 // the current knob sits at (PF-.006, py(.47), pz(-.105)) in the rig's frame, the panel facing the rig's -x (parts/truck.js)
 if(typeof RIG!=="undefined"&&RIG){RIG.updateMatrixWorld(true);KP=RIG.localToWorld(V(.297,1.675,-.7));KN=V(-1,0,0).transformDirection(RIG.matrixWorld)}
 else{KP=V(7.98,1.675,-2.97);KN=V(0,0,1)}
 KU=V(0,1,0);KS=V().crossVectors(KU,KN).normalize();// along the panel, to your right as you face it
 const dark=new T.MeshStandardMaterial({color:0x1c1d1f,roughness:.5,metalness:.3});
 const kg=new T.CylinderGeometry(.064,.071,.066,28);kg.rotateX(Math.PI/2);KNOB=new T.Mesh(kg,dark);// big enough to cover the painted-on knob
 PTR=new T.Mesh(new T.BoxGeometry(.009,.05,.006),new T.MeshBasicMaterial({color:0xf2d21a}));PTR.geometry.translate(0,.03,.034);KNOB.add(PTR);
 KNOB.position.copy(KP).addScaledVector(KN,.033);KNOB.quaternion.setFromUnitVectors(V(0,0,1),KN);scene.add(KNOB);setKnob();
 // where you stand to reach it: out from the panel, clear of the truck
 const st=KP.clone().addScaledVector(KN,1.0);STAND={x:st.x,z:Math.max(-1.75,st.z)};
 ARROW=new T.Mesh(new T.ConeGeometry(.07,.16,16),new T.MeshBasicMaterial({color:0xff8a2a,fog:false}));ARROW.rotation.x=Math.PI;ARROW.position.copy(KP).addScaledVector(KN,.25).add(V(0,.55,0));ARROW.visible=false;scene.add(ARROW);
 if(PLAY.before('amps'))skip();built=true;STEPS.push(step)}
// the painted scale runs 40 to 300 A over 270 degrees: the pointer sits where the amps are
let SP=null;/* the remote at the pipe (play/stand.js): its dial instead of the truck's */
// the remote's knob: a polished pointer you can get a glove on, standing on a black skirt
function pointer(){const T=THREE,s=new T.Shape();s.moveTo(0,.112);s.quadraticCurveTo(.012,.098,.015,.06);s.quadraticCurveTo(.03,.03,.026,-.01);s.quadraticCurveTo(.024,-.05,0,-.056);s.quadraticCurveTo(-.024,-.05,-.026,-.01);s.quadraticCurveTo(-.03,.03,-.015,.06);s.quadraticCurveTo(-.012,.098,0,.112);
 const g=new T.ExtrudeGeometry(s,{depth:.026,bevelEnabled:true,bevelThickness:.012,bevelSize:.009,bevelOffset:-.006,bevelSegments:5,curveSegments:10});g.translate(0,0,-.02);const sk=new T.CylinderGeometry(.058,.064,.016,36);sk.rotateX(Math.PI/2);sk.translate(0,0,-.024);KNOB.geometry.dispose();KNOB.geometry=sk;
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xc9ccd0,roughness:.28,metalness:.75}));m.castShadow=true;KNOB.add(m);PTR.geometry.dispose();PTR.geometry=new T.BoxGeometry(.0045,.046,.003);PTR.geometry.translate(0,.066,.0185);PTR.material=new T.MeshStandardMaterial({color:0x9c1c14,roughness:.6})}
function place(o){if(!SP)pointer();SP=o;A.spot=true;KP=o.p;KN=o.n;KS=o.s;KU=o.u;KNOB.scale.setScalar(o.k);KNOB.position.copy(KP).addScaledVector(KN,.033*o.k);setKnob()}
function setKnob(){if(!KNOB)return;if(SP){KNOB.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(KS,KU,KN));KNOB.rotateZ(-(-2.36+(A.amps-40)/260*4.72));return}KNOB.rotation.z=0;KNOB.quaternion.setFromUnitVectors(V(0,0,1),KN);KNOB.rotateZ(-(-2.36+(A.amps-40)/260*4.72))}
function skip(){A.amps=WANT;setKnob();PLAY.job.amps={skipped:true,set:WANT,want:WANT,off:0,time:0,line:''}}
// ---------- the job
PLAY.ACTS.unshift({label:'Set the amps',can:()=>built&&PLAY.ready('amps')&&!PLAY.job.amps&&!PLAY.tool&&!S.busy&&Math.hypot(S.x-STAND.x,S.z-STAND.z)<1.5,run:()=>open('set')});
// mode 'set': dial it to Griff's number for the pass. mode 'call': Griff called up or down (ask = +2 / -2); cb gets what you did.
// a later pass (play/hotpass.js) opens 'set' with {want, pass:'hot pass'} and a cb: the result goes to cb, not PLAY.job.amps
function open(mode,o={},cb=null){A.here=window.MODE==='weld';/* on the remote at the joint: nobody walks to the truck */A.mode=mode;A.cb=cb;A.base=A.amps;A.ask=o.ask||0;A.want=o.want??WANT;A.pass=o.pass||'root';A.on=true;A.dir=1;A.glide=0;A.t=0;A.acc=0;A.pid=null;A.botT=0;A.clicks=0;
 A.prev=PLAY.tool;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);frame();PLAY.tool=TOOL;
 if(mode==='set'&&!A.here){S.x=STAND.x;S.z=STAND.z;S.yaw=Math.atan2(STAND.x-KP.x,STAND.z-KP.z);S.pitch=-.1}
 $('camb').style.display='none';draw();showBox(true)}
function frame(){if(A.here&&!A.spot){g1.p.copy(g0.p);g1.q.copy(g0.q);return}const P=portrait();if(SP){/* bent down to the box: the dial in the top half, your own dial under it */const d=P?.4:.34;g1.p.copy(KP).addScaledVector(KN,d).addScaledVector(KU,P?.02:.03).addScaledVector(KS,P?0:.07);LO.position.copy(g1.p);LO.up.copy(KU);LO.lookAt(KP.clone().addScaledVector(KU,P?-.075:-.03).addScaledVector(KS,P?0:.07));LO.up.set(0,1,0);g1.q.copy(LO.quaternion);return}g1.p.copy(KP).addScaledVector(KN,P?.95:.78).addScaledVector(KS,P?.1:.28).add(V(0,P?.12:.08,0));
 LO.position.copy(g1.p);LO.lookAt(KP.clone().addScaledVector(KS,P?.1:.27).add(V(0,P?-.12:.02,0)));g1.q.copy(LO.quaternion)}
function close(){if(!A.on||A.dir<0)return;A.dir=-1;A.glide=1;A.pid=null;showBox(false);
 if(A.mode==='set'&&A.cb){const cb=A.cb;A.cb=null;cb({set:A.amps,want:A.want,off:A.amps-A.want,time:Math.round(A.t)})}
 else if(A.mode==='set'){const off=A.amps-A.want,r={set:A.amps,want:A.want,off,time:Math.round(A.t)};
  r.line=PLAY.welder()?(Math.abs(off)<=2?`Helper: ${A.amps}? Dialled. Rod can's at the joint, Griff.`:`Helper: ${A.amps}? The ${A.pass||'root'} wants ${A.want}, Griff. Your call.`):Math.abs(off)<=2?`Griff: ${A.amps}? Dialed. Grab the rod can and get over here.`:`Griff: You set me at ${A.amps}? I said ${A.want}. …Fine. Rod can, let's go.`;
  A.result=r;PLAY.job.amps=r;setTimeout(()=>PLAY.say(r.line,6),700)}
 else if(A.cb){const cb=A.cb;A.cb=null;cb({asked:A.ask,turned:A.amps-A.base,amps:A.amps,time:A.t})}}
// at the remote you turn the dial itself: your finger goes round it and it follows, the way the pointer really moves (a hair over a degree an amp)
const _ks=V(0,0,0);function turn(type,e){if(!SP||!A.on||A.dir<0)return;if(type==='up'||type==='lost'){A.pid=null;return}_ks.copy(KP).project(cam);const x=e.clientX-(_ks.x+1)/2*innerWidth,y=(1-_ks.y)/2*innerHeight-e.clientY,r=Math.hypot(x,y),a=r<innerWidth*.05?null:Math.atan2(x,y);
 if(type==='down'){if(r>innerWidth*.42)return;A.pid=e.pointerId;A.la=a;A.acc=0;return}if(e.pointerId!==A.pid||a==null)return;if(A.la==null){A.la=a;return}let d=a-A.la;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;A.la=a;A.acc+=d;const s=4.72/260,n=Math.trunc(A.acc/s);if(n){A.acc-=n*s;bump(n)}}
const TOOL={body:true,crouch:false,ptr:turn,
 cam(dt){A.glide=clamp(A.glide+A.dir*dt/.6,0,1);const f=ease(A.glide);if(A.dir>0)frame();cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fb=P?78:62,fz=lerp(fb,P?52:40,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(A.dir<0&&A.glide<=0){A.on=false;PLAY.tool=A.prev&&A.prev!==TOOL?A.prev:null;A.prev=null;if(!PLAY.tool)$('camb').style.display=''}}};
// ---------- one amp a click
function bump(n){if(!n)return;A.amps=clamp(A.amps+n,60,230);A.clicks+=Math.abs(n);setKnob();click();draw()}
function click(){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running'||!L.master)return;
 const o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=2400;g.gain.setValueAtTime(.025,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.025);o.connect(g);g.connect(L.master);o.start();o.stop(c.currentTime+.03)}
// the dial: an outer scale (90 to 170 A, the green band where Griff wants it) and the knob itself, which turns 12 degrees an amp
function draw(){if(!cx)return;const W=cv.width,C=W/2,k=W/240,a0=-.75*Math.PI,span=1.5*Math.PI,lo=Math.round(((A.mode==='set'?A.want:A.base+A.ask)-40)/10)*10,hi=lo+80,ang=v=>a0+(clamp(v,lo,hi)-lo)/(hi-lo)*span,pt=(a,r)=>[C+Math.sin(a)*r,C-Math.cos(a)*r];
 cx.clearRect(0,0,W,W);const tgt=A.mode==='set'?A.want:A.base+A.ask;
 cx.lineCap='round';cx.strokeStyle='rgba(78,226,122,.85)';cx.lineWidth=14*k;cx.beginPath();cx.arc(C,C,108*k,ang(tgt-2)-Math.PI/2,ang(tgt+2)-Math.PI/2);cx.stroke();
 for(let v=lo;v<=hi;v+=2){const a=ang(v),big=v%10===0,[x0,y0]=pt(a,big?96*k:100*k),[x1,y1]=pt(a,110*k);cx.strokeStyle=big?'#f3efe6':'rgba(243,239,230,.55)';cx.lineWidth=(big?3:1.5)*k;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke();
  if(big&&v%20===10){const[x,y]=pt(a,84*k);cx.fillStyle='#c6cfe2';cx.font=`700 ${12*k}px system-ui,sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(v,x,y)}}
 {const a=ang(A.amps),[x0,y0]=pt(a,72*k),[x1,y1]=pt(a,114*k);cx.strokeStyle='#ff8a1e';cx.lineWidth=5*k;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke()}
 // the knob: dark, fluted, a white line; it turns with every amp
 const kr=64*k,ka=(A.amps-100)*STEP;const gr=cx.createRadialGradient(C-kr*.3,C-kr*.35,kr*.1,C,C,kr);gr.addColorStop(0,'#4a4e55');gr.addColorStop(1,'#141518');
 cx.fillStyle=gr;cx.beginPath();cx.arc(C,C,kr,0,7);cx.fill();
 for(let i=0;i<24;i++){const a=ka+i/24*2*Math.PI,[x0,y0]=pt(a,kr*.86),[x1,y1]=pt(a,kr);cx.strokeStyle='rgba(0,0,0,.6)';cx.lineWidth=4*k;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke()}
 {const[x0,y0]=pt(ka,kr*.25),[x1,y1]=pt(ka,kr*.9);cx.strokeStyle='#f2d21a';cx.lineWidth=6*k;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke()}
 // the read-out and what Griff asked for
 const d=A.amps-A.base;rd.classList.toggle('good',A.mode==='set'&&Math.abs(A.amps-A.want)<=2);rd.innerHTML=`${A.amps}<small> A</small>`+(A.mode==='call'?`<em class="${d===A.ask?'ok':Math.abs(d)>Math.abs(A.ask)?'bad':''}">${d>0?'+':''}${d}</em>`:'');
 const t=A.mode==='set'?`${PLAY.welder()?'Run':'Griff wants'} <b>${A.want}</b> for the ${A.pass||'root'}`:`Griff: <b>${A.ask>0?'UP':'DOWN'} ${Math.abs(A.ask)}</b> · it was ${A.base}`;if(ask._t!==t){ask._t=t;ask.innerHTML=t}}
function showBox(on){if(box){box.style.display=on?'flex':'none';box.classList.toggle('real',!!SP)}}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#apanel{position:fixed;z-index:4;display:none;flex-direction:column;align-items:center;gap:6px;right:max(14px,calc(env(safe-area-inset-right) + 8px));top:50%;transform:translateY(-50%);width:250px;padding:10px 12px 12px;border-radius:16px;background:linear-gradient(180deg,rgba(19,28,56,.9),rgba(11,18,38,.9));border:1px solid rgba(255,177,59,.3);touch-action:none;font-family:system-ui,sans-serif;color:#f3efe6}
#apanel .q{font:600 13px/1.25 system-ui,sans-serif;color:#c6cfe2;text-align:center}#apanel .q b{color:#ffb13b;font-size:15px}
#apanel .r{font:900 34px/1 "Avenir Next Condensed","Bahnschrift Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif;letter-spacing:.02em}#apanel .r small{font-size:18px;color:#c6cfe2}
#apanel .r em{font-style:normal;font-size:20px;margin-left:10px;color:#c6cfe2}#apanel .r em.ok{color:#7cf29a}#apanel .r em.bad{color:#ff7a5a}
#apanel canvas{width:200px;height:200px;touch-action:none;cursor:grab}
#apanel .row{display:flex;gap:8px;width:100%}
#apanel.real canvas{display:none}#apanel.real .r.good{color:#7cf29a}
#apanel button{flex:1;min-height:46px;border-radius:12px;border:2px solid rgba(255,177,59,.3);background:rgba(11,18,38,.9);color:#f3efe6;font:900 22px system-ui,sans-serif}
#apanel button.set{flex:2;border:0;background:linear-gradient(180deg,#ffb13b,#ff7a12);color:#170800;font:900 19px "Avenir Next Condensed","Arial Narrow",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 3px 0 #8a3a06}
@media (max-height:420px){#apanel{width:232px;gap:4px;padding:8px 10px 10px}#apanel canvas{width:176px;height:176px}#apanel .r{font-size:28px}#apanel button{min-height:42px}}
@media (orientation:portrait){#apanel{top:auto;transform:translateX(50%);right:50%;bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}}`;document.head.appendChild(css);
 box=document.createElement('div');box.id='apanel';box.innerHTML='<div class="q"></div><div class="r"></div><canvas width="480" height="480"></canvas><div class="row"><button class="dn" aria-label="Down one amp">−</button><button class="set">Set</button><button class="up" aria-label="Up one amp">+</button></div>';
 document.body.appendChild(box);cv=box.querySelector('canvas');cx=cv.getContext('2d');rd=box.querySelector('.r');ask=box.querySelector('.q');
 for(const ev of['pointerdown','pointerup','touchstart'])box.addEventListener(ev,e=>e.stopPropagation());
 const angAt=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=(r.top+r.height/2)-e.clientY;return Math.hypot(x,y)<r.width*.12?null:Math.atan2(x,y)};// near the middle the angle jumps about: ignored (audit: dial dead zone)
 cv.addEventListener('pointerdown',e=>{if(!A.on||A.dir<0)return;e.preventDefault();cv.setPointerCapture(e.pointerId);A.pid=e.pointerId;A.la=angAt(e);A.acc=0});
 
 cv.addEventListener('pointermove',e=>{if(e.pointerId!==A.pid)return;const a=angAt(e);if(a==null)return;if(A.la==null){A.la=a;return}let d=a-A.la;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;A.la=a;A.acc+=d;
  const n=Math.trunc(A.acc/STEP);if(n){A.acc-=n*STEP;bump(n)}});
 const up=e=>{if(e.pointerId===A.pid)A.pid=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up);
 cv.addEventListener('wheel',e=>{if(!A.on)return;e.preventDefault();bump(e.deltaY<0?1:-1)},{passive:false});
 box.querySelector('.dn').addEventListener('click',e=>{e.stopPropagation();bump(SP?-2:-1)});box.querySelector('.up').addEventListener('click',e=>{e.stopPropagation();bump(SP?2:1)});
 box.querySelector('.set').addEventListener('click',e=>{e.stopPropagation();close()});
 addEventListener('keydown',e=>{if(!A.on||A.dir<0)return;if(e.code==='ArrowUp'||e.code==='ArrowRight')bump(1);else if(e.code==='ArrowDown'||e.code==='ArrowLeft')bump(-1);else if(e.code==='Enter')close()})});
// ---------- every frame: Griff asks for it, the arrow over the welder until you've been, the bot
function step(dt,t){if(!built)return;
 const want=PLAY.ready('amps')&&!PLAY.job.amps&&!PLAY.job.runOff;
 ARROW.visible=false;// play/guide.js points the way now (A.need: a later pass wants the amps set, play/hotpass.js)
 if(ARROW.visible){ARROW.position.y=KP.y+.55+.05*Math.sin(t*3);ARROW.rotation.y+=dt*1.5}
 if(want){A.since+=dt;const card=$('endcard'),cardUp=card&&card.style.display==='flex';
  if(!A.said&&!cardUp&&A.since>(PLAY.job.preheat&&PLAY.job.preheat.skipped?2:8)){A.said=true;A.nagT=30;PLAY.say(PLAY.welder()?`Helper: Set yourself up at ${WANT} for the root, Griff. Welder's on your truck.`:`Griff: Set me at ${WANT} for the root. Welder's on the truck.`,6)}
  else if(A.said&&!A.on&&!PLAY.tool&&PLAY._bl!=='Set the amps'){A.nagT-=dt;if(A.nagT<=0){A.nagT=30;PLAY.say(`Griff: The welder, on the truck. ${WANT}. Let's go, I'm getting cold.`,5)}}}
 if(A.on){if(A.dir>0&&A.glide>=1)A.t+=dt;if(A.bot!=null&&A.dir>0&&A.glide>=1)bot(dt)}}
// the stand-in helper: bot(1) turns it straight to the number (or exactly what he asked), bot(0) overshoots and sets it wrong
function bot(dt){A.botT+=dt;if(A.botT<.25)return;A.botT=0;const good=!!A.bot,tgt=A.mode==='set'?(good?A.want:A.want-8):A.base+(good?A.ask:A.ask*2);
 if(A.amps!==tgt)bump(Math.sign(tgt-A.amps));else close()}
window.AMPS={knob:()=>KP&&KP.clone(),open,close,place,get amps(){return A.amps},set amps(v){A.amps=v;setKnob();draw()},on:()=>A.on,WANT,A,bump,stand:()=>STAND};
const st0=PLAY.start;PLAY.start=function(){st0();build()};
})();
