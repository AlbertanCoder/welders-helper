'use strict';
// play/preheat.js: Step 4, clamp-up and preheat. Once the joint is lined up Griff's clamp goes on (the gap closes to a land's width), then
// you take the tiger torch and bring the joint up to temperature: circle your thumb (or drag the mouse round) to sweep the flame round
// the pipe. Frost on the coating melts back where the steel warms. The ring on screen shows the heat at every clock position: blue cold,
// amber getting there, green at temperature, red too hot (sitting in one spot). When it's green all the way round, tap Temp stick:
// the stick is touched at 12, 3, 6 and 9 and melts where the steel is hot enough. All four melt and the joint is ready for the root.
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id);
const NB=48,GOOD=.8,HOT=1.4,HEAT=.42,COOL=.02,SPREAD=.55,W_MAX=6,TEMP=h=>Math.round(12+h*135);// heat 0.8 ≈ 120 °C
const G={on:false,dir:1,glide:0,ph:0,target:0,touch:false,pid:null,sx:0,sy:0,heat:new Float32Array(NB),t:0,overs:0,warnT:0,result:null,ready:false,stick:null,touched:false};
let T=THREE,TORCH=null,FLAME=[],FLL=null,FROST=null,CLAMP=null,STICK=null,panel=null,pctx=null,ptxt=null,built=false,doneLabel='Done';
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_p=new THREE.Vector3(),_h=new THREE.Vector3(),_cr=new THREE.Vector3(),_cu=new THREE.Vector3();
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const binOf=ph=>((Math.floor(((ph/(2*Math.PI))%1+1)%1*NB))%NB+NB)%NB;// ph: 0 = top (12 o'clock), turning toward +x (3 o'clock seen from +z)
const phOfBin=k=>(k+.5)/NB*2*Math.PI;
const clockOf=ph=>{const c=Math.round(((ph/(2*Math.PI))*12%12+12)%12);return c===0?12:c};
// ---------- the pieces: torch, flame, frost, clamp, temp stick
function torch(){const g=new T.Group(),st=new T.MeshStandardMaterial({color:0x9ea3a8,roughness:.4,metalness:.9});
 const wand=new T.Mesh(new T.CylinderGeometry(.011,.011,.9,12),st);wand.rotation.z=Math.PI/2;wand.position.x=.45;g.add(wand);
 const bell=new T.Mesh(new T.CylinderGeometry(.04,.03,.16,20,1,true),new T.MeshStandardMaterial({color:0x4b3a2c,roughness:.5,metalness:.8,side:T.DoubleSide}));bell.rotation.z=Math.PI/2;bell.position.x=-.05;g.add(bell);
 const valve=new T.Mesh(new T.CylinderGeometry(.022,.022,.08,12),new T.MeshStandardMaterial({color:0xb08a30,roughness:.4,metalness:.9}));valve.rotation.z=Math.PI/2;valve.position.x=.86;g.add(valve);
 const hose=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.9,0,0),new T.Vector3(1.05,-.2,.05),new T.Vector3(1.15,-.6,.2),new T.Vector3(1.25,-1.3,.3)]),20,.01,8),new T.MeshStandardMaterial({color:0x1a1a1a,roughness:.6}));g.add(hose);
 const fm=softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)');
 for(let i=0;i<(window.LOW_GFX?22:44);i++){const s=new T.Sprite(new T.SpriteMaterial({map:fm,depthWrite:false,blending:T.AdditiveBlending,fog:false,transparent:true}));s.userData={l:Math.random()};g.add(s);FLAME.push(s)}
 if(!window.LOW_GFX){FLL=new T.PointLight(0xff9a40,0,4,2);FLL.position.x=-.3;g.add(FLL)}// a light changes every shader, so it's made now and only its brightness changes
 g.visible=false;scene.add(g);return g}
function frost(){const c=document.createElement('canvas');c.width=512;c.height=128;FROST={c,g:c.getContext('2d'),t:new T.CanvasTexture(c),last:-1};
 FROST.t.encoding=T.sRGBEncoding;FROST.t.wrapS=T.RepeatWrapping;FROST.meshes=[];
 for(const s of[-1,1]){const m=new T.Mesh(new T.CylinderGeometry(PR+.0025,PR+.0025,.3,64,1,true),new T.MeshStandardMaterial({map:FROST.t,transparent:true,roughness:.9,depthWrite:false}));
  m.rotation.x=Math.PI/2;m.position.set(0,PY,s*(.02+.15));m.visible=false;scene.add(m);FROST.meshes.push(m)}paintFrost()}
// white rime on the coating; each clock position melts back as it warms (round the tipped cylinder, u=0 sits at 6 o'clock: ph = pi - 2 pi u)
function paintFrost(){const{g,c}=FROST;g.clearRect(0,0,c.width,c.height);const n=window.LOW_GFX?2200:5000;
 for(let i=0;i<n;i++){const x=Math.random()*512,y=Math.random()*128;const ph=Math.PI-(x/512)*2*Math.PI,h=G.heat[binOf(ph)];if(Math.random()<clamp(h/GOOD,0,1))continue;
  g.fillStyle=`rgba(${225+Math.random()*25|0},${235+Math.random()*17|0},255,${(.3+Math.random()*.45)*(1-clamp(h/GOOD,0,1)*.7)})`;g.fillRect(x,y,1+Math.random()*2.5,1+Math.random()*2.5)}
 FROST.t.needsUpdate=true}
function clampTool(){const g=new T.Group(),m=new T.MeshStandardMaterial({color:0x3b3f44,roughness:.55,metalness:.7}),red=new T.MeshStandardMaterial({color:0xa3271c,roughness:.6,metalness:.3});
 for(const z of[-.1,.1]){const r=new T.Mesh(new T.TorusGeometry(PR+.03,.012,8,48),red);r.position.z=z;g.add(r)}
 for(let i=0;i<8;i++){const a=i/8*2*Math.PI+.2,b=new T.Mesh(new T.BoxGeometry(.018,.014,.24),m);b.position.set(Math.sin(a)*(PR+.035),Math.cos(a)*(PR+.035),0);b.rotation.z=-a;g.add(b)}
 const scr=new T.Mesh(new T.CylinderGeometry(.008,.008,.16,8),m);scr.position.set(0,PR+.09,.1);g.add(scr);
 const bar=new T.Mesh(new T.CylinderGeometry(.007,.007,.22,8),m);bar.rotation.z=Math.PI/2;bar.position.set(0,PR+.17,.1);g.add(bar);
 g.position.set(0,PY,0);g.visible=false;scene.add(g);return g}
function stick(){const g=new T.Group();const c=new T.Mesh(new T.CylinderGeometry(.007,.007,.13,8),new T.MeshStandardMaterial({color:0xe9e4d2,roughness:.8}));c.position.y=.065;g.add(c);
 const tip=new T.Mesh(new T.SphereGeometry(.008,8,6),new T.MeshStandardMaterial({color:0x3a8f4a,roughness:.3,emissive:0x000000}));g.add(tip);g.userData.tip=tip;g.visible=false;scene.add(g);return g}
function build(){T=THREE;TORCH=torch();frost();CLAMP=clampTool();STICK=stick();built=true}
// ---------- clamp-up: a few seconds after the joint's lined up, the clamp goes on and the gap closes
let clampT=null;
function clampUp(){CLAMP.visible=true;for(const m of FROST.meshes)m.visible=true;
 const J=window.NEXTJ;if(J&&J.parent){J.getWorldPosition(_a);_a.z+=.028;J.parent.updateMatrixWorld(true);J.position.copy(J.parent.worldToLocal(_a.clone()))}
 PLAY.job.clamp=true;const ln="Griff: Clamp's on, gap's good. Grab the torch, bring her up to 120. All the way round.";
 if(window.CREW_JOBS&&CREW_JOBS.clampUp)CREW_JOBS.clampUp(ln);else PLAY.say(ln,7)}// the crew's spacer gets his word in first (play/crew_jobs.js)
// ---------- the job
PLAY.ACTS.unshift({label:()=>'Preheat the joint',can:()=>built&&!!PLAY.job.clamp&&!PLAY.job.preheat&&!PLAY.tool&&!S.busy&&S.x>.2&&S.x<2.6&&S.z>-1.3&&S.z<1.6,run:()=>enter()});// anywhere on your side of the joint, including where you stood to signal (2.1, 1.0)
const STANCE={x:.6,z:-.5};// you kneel past the gap on the near side; the camera looks past you at the flame
const LO=new THREE.PerspectiveCamera(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const portrait=()=>innerWidth/innerHeight<1;
function frame(){const P=portrait();g1.p.set(P?1.0:.95,P?1.3:1.1,P?1.1:.85);LO.position.copy(g1.p);LO.lookAt(0,PY-.02,0);g1.q.copy(LO.quaternion)}
function enter(){G.on=true;G.dir=1;G.glide=0;G.touched=false;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);frame();
 PLAY.tool=TOOL;S.x=STANCE.x;S.z=STANCE.z;S.yaw=Math.atan2(STANCE.x,STANCE.z);S.pitch=-.3;TORCH.visible=true;
 $('camb').style.display='none';$('tback').style.display='block';const d=$('tdone');doneLabel=d.textContent;d.textContent='Temp stick';d.style.display='none';
 if(!G.t)PLAY.say('Griff: Keep it moving. Both sides of the gap, a hand-width back.',4)}
function leave(){G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent=doneLabel;showPanel(false)}
function finish(){const r={time:Math.round(G.t),overheats:G.overs};r.line=r.overheats?`Griff: She's up to temp. You cooked it in ${r.overheats>1?'a couple of spots':'one spot'}, though. Keep that flame moving.`:"Griff: That's 120 all the way round. Nice and even. Hand me a rod.";
 G.result=r;PLAY.job.preheat=r;leave();setTimeout(()=>PLAY.say(r.line,7),700);G.endT=6}
// the temp stick: touched at 12, 3, 6 and 9; it melts (tip goes shiny green) where the steel is hot enough
function tempStick(){if(G.stick)return;G.stick={i:0,t:0,cold:[]};$('tdone').style.display='none'}
function stepStick(dt){const s=G.stick;if(!s)return;s.t+=dt;const spots=[0,Math.PI/2,Math.PI,Math.PI*1.5],ph=spots[s.i];
 const rad=_a.set(Math.sin(ph),Math.cos(ph),0);STICK.visible=true;STICK.position.set(rad.x*(PR+.002),PY+rad.y*(PR+.002),.06);STICK.quaternion.setFromUnitVectors(_b.set(0,1,0),rad);
 const h=G.heat[binOf(ph)],melt=h>=GOOD;STICK.userData.tip.material.emissive.setHex(melt&&s.t>.35?0x1d6b2a:0x000000);
 if(s.t>.8){if(!melt)s.cold.push(clockOf(ph));s.i++;s.t=0;
  if(s.i>=4){STICK.visible=false;G.stick=null;
   if(s.cold.length){const l=s.cold.map(c=>c+" o'clock").join(' and ');PLAY.say(`Griff: Stick won't melt at ${l}. More heat there.`,5)}else finish()}}}
// the heat ring: each clock position, as seen from where you stand
function showPanel(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}}
function drawPanel(){const c=pctx,W=256,C=W/2;c.clearRect(0,0,W,W);const sx=1;// seen from where you stand (the +z side), the clock runs clockwise
 for(let k=0;k<NB;k++){const h=G.heat[k],a0=phOfBin(k)-Math.PI/NB,a1=a0+2*Math.PI/NB;
  c.strokeStyle=h>HOT?'#ff3b2f':h>=GOOD?'#4ee27a':h>.45?'#ffb13b':'#5a8cff';c.lineWidth=26;c.beginPath();
  c.arc(C,C,86,-Math.PI/2+sx*a0,-Math.PI/2+sx*a1,sx<0);c.stroke()}
 const a=-Math.PI/2+sx*G.ph;c.fillStyle='#fff';c.beginPath();c.arc(C+Math.cos(a)*86,C+Math.sin(a)*86,11,0,7);c.fill();
 c.fillStyle='#f3efe6';c.font='900 30px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';let lo=9,k0=0;for(let k=0;k<NB;k++)if(G.heat[k]<lo){lo=G.heat[k];k0=k}
 c.fillText(TEMP(G.heat[binOf(G.ph)])+'°',C,C-12);c.font='700 18px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText('under the flame',C,C+18)}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#hpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#hpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35)}
#hpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
@media (orientation:portrait){#hpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#hpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='hpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();tempStick()}},true);
 $('tback').addEventListener('click',()=>{if(G.on&&PLAY.tool===TOOL)leave()})});
// ---------- thumb: circling turns the flame round the pipe (the same feel as buffing); the mouse: drag round
function circleStep(){const dx=G.sx-G.rx,dy=G.ry-G.sy;if(Math.hypot(dx,dy)<6)return;G.rx=G.sx;G.ry=G.sy;const h=Math.atan2(dx,dy);
 if(G.rh!=null){const dh=wrapA(h-G.rh);if(Math.abs(dh)<1.3)G.target=G.ph+clamp(G.target-G.ph+dh,-1.5,1.5)}G.rh=h}
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
const TOOL={body:true,
 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}
  if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.sx=G.rx=e.clientX;G.sy=G.ry=e.clientY;G.rh=null;G.touch=true;G.target=G.ph;return}
  if(e.pointerId!==G.pid)return;G.sx=e.clientX;G.sy=e.clientY;if(type==='up'){G.pid=null;G.touch=false}else circleStep()},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)frame();cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fb=P?78:62,fz=lerp(fb,P?64:46,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;TORCH.visible=false;if(FLL)FLL.intensity=0;$('camb').style.display='';window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('wind.mp3',false)}}};
// ---------- every frame
function stepPreheat(dt,t){if(!built)return;
 if(!PLAY.job.clamp&&PLAY.job.lineup&&!PLAY.job.runOff){clampT=(clampT??4)-dt;if(clampT<=0)clampUp()}
 for(let k=0;k<NB;k++)if(G.heat[k]>0)G.heat[k]=Math.max(0,G.heat[k]-dt*COOL*(G.heat[k]>HOT?2:1));
 if(FROST.meshes[0].visible&&t-FROST.last>.25){FROST.last=t;paintFrost()}
 if(G.endT>0){G.endT-=dt;if(G.endT<=0&&PLAY.endCard)PLAY.endCard()}
 if(!G.on){return}
 const live=G.dir>0&&G.glide>=1;if(live)G.t+=dt;showPanel(live);if(G.bot&&live)bot(dt);
 // the flame chases your thumb round the pipe
 const d=G.target-G.ph,mx=W_MAX*dt;G.ph+=G.touch||G.bot?clamp(d,-mx,mx):0;G.ph=wrapA(G.ph);G.target=G.ph+wrapA(G.target-G.ph);
 const lit=live;
 // where the flame hits: the pipe at angle ph, swept a hand-width either side of the gap
 const rad=_a.set(Math.sin(G.ph),Math.cos(G.ph),0).clone(),zs=.07*Math.sin(t*1.7),aim=new THREE.Vector3(rad.x*PR,PY+rad.y*PR,zs);
 // the torch stands off the steel along the outward line, tipped toward where you are, and your hands slide along the wand
 const P=PLAY.me,F=PLAY.bodyFx,body=P&&F?F.wp(P.bones.spine_03).clone():cam.position.clone();
 const toBody=_b.copy(body).sub(aim).normalize(),dirX=rad.clone().multiplyScalar(1.2).add(toBody).normalize();
 const bell=aim.clone().addScaledVector(dirX,.24);TORCH.position.copy(bell);TORCH.quaternion.setFromUnitVectors(_p.set(1,0,0),dirX);TORCH.updateMatrixWorld(true);
 // flame: blue cone at the bell, orange roar licking the pipe
 for(const s of FLAME){const u=s.userData;u.l+=dt*(2.2+Math.random());if(u.l>1)u.l-=1;const k=u.l,sp=k>.55?(k-.55)*.5:0;
  s.visible=lit;s.position.set(-.07-Math.min(k,.75)*.24,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*.6,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*2);
  const blue=clamp(1-k*3,0,1);s.material.color.setRGB(lerp(7,1.5,blue)*(1-k*.6),lerp(2.6,2.4,blue)*(1-k*.7),lerp(.4,7,blue)*(1-k*.8));s.scale.setScalar(.04+k*.2);s.material.opacity=(1-k)*.85}
 if(FLL)FLL.intensity=lit?5+Math.random()*2:0;
 // your hands on the wand: right hand at the valve end of your reach, left hand further down
 if(P&&F){const B=P.bones,reach=clamp(body.distanceTo(bell)-.3,.3,.84);
  const hr=bell.clone().addScaledVector(dirX,reach),hl=bell.clone().addScaledVector(dirX,Math.max(.12,reach-.32));
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,hr);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,hl);P.root.updateMatrixWorld(true)}
 // the steel warms under the flame (both sides of the gap get it as the flame sweeps)
 if(lit){const k0=binOf(G.ph),w=Math.ceil(SPREAD/(2*Math.PI)*NB);let hot=0;
  for(let j=-w;j<=w;j++){const k=((k0+j)%NB+NB)%NB,wg=Math.exp(-Math.pow(j/(w*.6),2));G.heat[k]=Math.min(1.8,G.heat[k]+dt*HEAT*wg);hot=Math.max(hot,G.heat[k])}
  G.warnT-=dt;if(hot>HOT&&G.warnT<=0){G.overs++;G.warnT=6;PLAY.say(`Griff: Too hot at ${clockOf(G.ph)}! Keep that torch moving.`,3);window.DYLAN&&DYLAN.strike('overheat')}}
 if(window.SITE_SOUND&&SITE_SOUND.tool)SITE_SOUND.tool('wind.mp3',lit,1.9,lit?88:80,aim);
 // the ring and the read-out; Temp stick shows once it's green all the way round
 if(live&&pctx){drawPanel();let lo=9,k0=0,n=0;for(let k=0;k<NB;k++){if(G.heat[k]<lo){lo=G.heat[k];k0=k}if(G.heat[k]>=GOOD)n++}
  const all=n===NB,txt=all?'Up to temp all round. Tap Temp stick.':`Coldest: ${clockOf(phOfBin(k0))} o'clock, ${TEMP(lo)}°`;if(ptxt._t!==txt){ptxt._t=txt;ptxt.textContent=txt}
  G.pct=n/NB;$('tdone').style.display=all&&!G.stick?'block':'none';if(all&&!G.toldReady){G.toldReady=true;PLAY.say("Griff: Looks about there. Stick it.",3)}}
 stepStick(dt)}
// ---------- a stand-in helper for the tests: circles steadily, and taps the temp stick once it's up to temp
function bot(dt){G.target=G.ph+1.1*dt*6;if(G.pct>=1&&!G.stick&&!G.result)tempStick()}
const st0=PLAY.start;PLAY.start=function(){build();st0();STEPS.push(stepPreheat)};
window.__H={G,enter,leave,finish,tempStick,clampUp,clamp:()=>CLAMP,bot:m=>{G.bot=m},TEMP,GOOD,NB};
})();
