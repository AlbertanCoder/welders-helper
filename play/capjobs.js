'use strict';
// play/capjobs.js: the wire wheel on the fill and the cap, and the weld's number (Shad 12 Dec, the welding simulator: root, hot pass, fill
// and cap). Loaded after play/fillcap.js and play/rootgrind.js (the hot pass's brush, job 'brush1', stays there as it was).
// Brush the fill (job 'brush2') and buff the cap (job 'buffcap'): each pass comes out under a slag crust (play/fillcap.js paint: 1 crust,
// 0 bright). The 4.5" grinder with the knotted wire wheel (as on the hot pass) rides the bead's crown round the whole joint and pops the
// crust off in chips to bright metal. Helper role: your finger drags the wheel along the joint (the ring: grey crust, green bright); lift
// off once it's bright all round, or Done. Welder role: your helper does it on his own (play/crewhand.js), his half first, then over the
// pipe for the other.
//  PLAY.job.brush2 / PLAY.job.buffcap = {slagLeft:[clocks], time (s on the wheel), line, by:'helper' in the welder role}
// Mark the weld (job 'mark'): Griff crouches by the joint and writes the weld number and his initials on the pipe beside the cap with a
// yellow paint stick, "W-1 GR" (PLAY.joint, else 1), stroke by stroke over about 3 s, and it stays there. Welder role: you're Griff, one
// tap on the job button. Helper role: he does it himself once the cap's buffed; the job button gives you a close look while he's at it.
//  PLAY.job.mark = {text, weld, clock (where round the pipe), line, by:'you'|'griff'}
// Also the comic look's ink ripples on the beads (parts/looks.js beadInk): the bead materials get their inked normals pass here.
// Test hooks: __BC.bot(1) sweeps round steadily, slower on crust, till it's bright (bot(0) races round once and quits; null: off); the
// brush's own __RG.bot / __BR.bot / __W.bot set it too. __MK.bot(1): the welder role taps the job for you, the helper role takes the close
// look. ?at=brush2 / buffcap / mark start there: passes not yet done by a fill or cap job are shown finished, crusted till brushed.
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const NB=96,HW=2,W_MAX=9,BRUSH=1.05;// bins round the joint (about 11 mm each); the wheel's bite either side in bins; fastest it follows (rad/s); crust off per second right under it
const TOUCH=matchMedia('(pointer:coarse)').matches;
// mode 'fill' is job brush2, mode 'cap' is job buffcap; SL: the crust left round the joint on each
const JOB={fill:'brush2',cap:'buffcap'},SL={fill:new Float32Array(NB).fill(1),cap:new Float32Array(NB).fill(1)};
const B={mode:'cap',on:false,dir:1,glide:0,ph:.3,target:.3,phc:.3,c:0,w:0,spin:0,touch:false,pid:null,lx:0,ly:0,touched:false,t:0,pct:0,
 dirty:false,lastPaint:-1,doneT:0,bot:null,botOn:false,b:null,cw:null,said:{},fade:1};
let built=false,init=false,GR=null,CHIPS=null,panel=null,pctx=null,ptxt=null,cue=null,doneLabel='Done';
const binOf=ph=>((Math.floor(((ph/TAU)%1+1)%1*NB))%NB+NB)%NB,phOfBin=k=>(k+.5)/NB*TAU;
const clockOf=ph=>window.WELD?WELD.clockOf(((ph%TAU)+TAU)%TAU):12;
function at(A,ph){const f=((ph/TAU)%1+1)%1*NB-.5,k=Math.floor(f),a=f-k;return A[(k+NB)%NB]*(1-a)+A[(k+1)%NB]*a}
const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
const clocksWhere=(A,f)=>{const s=new Set();for(let k=0;k<NB;k++)if(f(A[k],k))s.add(clockOf(phOfBin(k)));return[...s].sort((a,b)=>a-b)};
const pick=a=>a[Math.floor(Math.random()*a.length)],ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
const crewRole=()=>!!(PLAY.welder&&PLAY.welder())&&window.MODE!=='weld'/* weld mode: you brush and buff your own */,CRW=()=>window.CREWHAND&&CREWHAND.on()?CREWHAND:null;
const atJoint=()=>Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6;
const gapM=ph=>{const F=window.__F;let g=F&&F.gapAt?F.gapAt(ph):1.6;if(!(g>.2&&g<6))g=1.6;return g/1000};
// the bead's crown off the pipe's centre (play/fillcap.js: the fill's toes sit base under the pipe's outside, its crown over them; the
// cap's crown is over the pipe)
const topR=m=>{const p=window.FILLCAP&&FILLCAP.P[m];return p?PR-p.base+(m==='fill'?p.crown:p.base+p.crown):PR+.001};
let WT=0;const TM=[],later=(s,fn)=>TM.push([WT+s,fn]);// game-time timers (the tests step the world faster than real time)
const paint=m=>{if(window.FILLCAP)FILLCAP.paint(m,ph=>at(SL[m],ph))};
const want=m=>built&&PLAY.ready(JOB[m])&&!PLAY.job[JOB[m]],wanted=()=>want('fill')?'fill':want('cap')?'cap':null;
// ---------- build at load: the ink, the grinder (its own, the same parts as the brush's), the slag chips, the paint stick and the mark
const CN=window.LOW_GFX?90:180,CP=new Float32Array(CN*3),CC=new Float32Array(CN*3),CH=[];let chI=0;const CLP=new Float32Array(CN*6),CLC=new Float32Array(CN*8);let CHL=null;/* flying chips: the streak each leaves over a frame (step 9b) */
function build(){if(!window.WELD||!window.FILLCAP||!WELD.BEAD.length)return;ink();
 GR=window.TOOLS?TOOLS.grinder({size:4.5,disc:'wire',side:'left'}):new THREE.Group();GR.visible=false;scene.add(GR);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(CP,3));g.setAttribute('color',new THREE.BufferAttribute(CC,3));
 CHIPS=new THREE.Points(g,new THREE.PointsMaterial({size:window.LOW_GFX?.0024:.0016,vertexColors:true,sizeAttenuation:true,map:flake(),alphaTest:.5}));CHIPS.frustumCulled=false;scene.add(CHIPS);/* landed bits only, their real size (0.5 to 2 mm; it was 4.2) */
 CHL=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(CLP,3)).setAttribute('color',new THREE.BufferAttribute(CLC,4)),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));CHL.frustumCulled=false;CHL.visible=false;scene.add(CHL);
 for(let i=0;i<CN;i++){CH.push({p:V(0,-9,0),q:V(0,-9,0),v:V(0,0,0),life:1,max:0,k:0,s:0});CP[i*3+1]=-9}
 for(const m of['fill','cap'])if(PLAY.before(JOB[m])){SL[m].fill(0);PLAY.job[JOB[m]]={skipped:true,slagLeft:[],time:0,line:''}}
 markBuild();built=true;STEPS.push(step)}
// The comic look's ink ripples (parts/looks.js beadInk) for every bead: the root's, the tacks' and the hot pass's ribbons (weld.js's bead
// material) run their ripples straight across in uv, so their ink adds an arc; the fill's and cap's uv carries its own arc (chev), so each
// draws from its own copy of that material (the same shader in the realistic look) inked along it. Built here, before the loading screen
// builds every shader.
function ink(){const LK=window.LOOK,bm=WELD.beadMat();if(!LK||!LK.beadInk||!bm)return;if(!bm.lookN)bm.lookN=LK.beadInk(.6,0);
 for(const n of['fill','cap']){const k=FILLCAP.K[n];if(!k)continue;let fm=null;for(const b of k.B)if(b.mesh&&b.mesh.material===bm){if(!fm){fm=bm.clone();fm.lookN=LK.beadInk(0,FILLCAP.P[n].chev)}b.mesh.material=fm}}}
// the chip points are drawn through this (squares read as pixels):
// a slag flake: one irregular outline for all of them, cut sharp with alphaTest
let FLK=null;function flake(){if(FLK)return FLK;return FLK=canvasTex(32,32,(d,w,h)=>{d.fillStyle='#fff';d.beginPath();for(let i=0;i<9;i++){const a=i/9*Math.PI*2,r=w*(.28+.17*Math.abs(Math.sin(i*2.3+1)));d[i?'lineTo':'moveTo'](w/2+Math.cos(a)*r,h/2+Math.sin(a)*r*.8)}d.fill()})}
// (step 9b, 20 Dec) the wheel's rim runs 45 to 59 m/s (a 4 in wheel at 8,500 to 11,000 rpm), and slag bits leave it at 8 to 30 m/s (they were
// drawn at 0.6 to 1.8, hanging in the air): 0.5 to 2 mm across, slowing by the air's drag (0.5 rho Cd A / m, a flake a quarter as thick as
// it's wide: k = 0.00096 / size per m) and falling
function chip(p,dir){const c=CH[chI=(chI+1)%CN];c.p.copy(p);c.q.copy(p);c.v.copy(dir).add(V(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).multiplyScalar(.9)).normalize().multiplyScalar(rnd(8,30));c.life=0;c.max=rnd(.5,1.2);c.s=rnd(.0005,.002);c.k=.00096/c.s;
 /* slag: mostly dark glassy grey-black flakes, about one in five catching the light */const gl=Math.random()<.2,v=gl?rnd(.22,.38):rnd(.025,.075);CC[chI*3]=v*(gl?1:.92);CC[chI*3+1]=v*(gl?1:.95);CC[chI*3+2]=v*(gl?1.05:1.08)}
// a flying bit is drawn as the streak it leaves over the frame (where it was to where it is), each spot on it covered for only the share of
// the frame the bit sat there (its size over the streak's length): at these speeds a dark flake is a faint line or nothing, as on video
// (the real frame: duGtsZ8ScaY at 0:20, a stringer wheel on a pipe weld, shows no flakes in the air). Landed bits are crisp specks.
function stepChips(dt){let any=false,anyL=false;for(let i=0;i<CN;i++){const c=CH[i],o=i*6,q=i*8;if(c.life>=c.max){if(CP[i*3+1]>-8){CP[i*3+1]=-9;any=true}if(CLC[q+3]||CLC[q+7]){CLC[q+3]=CLC[q+7]=0;anyL=true}continue}any=true;
  c.life+=dt;c.q.copy(c.p);const sp=c.v.length();if(sp>0){c.v.multiplyScalar(1/(1+c.k*sp*dt));c.v.y-=9.8*dt}c.p.addScaledVector(c.v,dt);if(c.p.y<.01){c.p.y=.01;c.v.set(0,0,0)}
  const L=c.p.distanceTo(c.q);
  if(L>c.s){CP[i*3+1]=-9;CLP[o]=c.q.x;CLP[o+1]=c.q.y;CLP[o+2]=c.q.z;CLP[o+3]=c.p.x;CLP[o+4]=c.p.y;CLP[o+5]=c.p.z;const a=Math.min(1,c.s/L);for(const e of[0,4]){CLC[q+e]=CC[i*3];CLC[q+e+1]=CC[i*3+1];CLC[q+e+2]=CC[i*3+2];CLC[q+e+3]=a}anyL=true}
  else{CP[i*3]=c.p.x;CP[i*3+1]=c.p.y;CP[i*3+2]=c.p.z;if(CLC[q+3]||CLC[q+7]){CLC[q+3]=CLC[q+7]=0;anyL=true}}}
 if(any){CHIPS.geometry.attributes.position.needsUpdate=true;CHIPS.geometry.attributes.color.needsUpdate=true}CHIPS.visible=any;
 if(anyL){CHL.geometry.attributes.position.needsUpdate=true;CHL.geometry.attributes.color.needsUpdate=true}CHL.visible=any}
let NZ=null;function crackle(){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running')return;
 if(!NZ){NZ=c.createBuffer(1,c.sampleRate*.05|0,c.sampleRate);const d=NZ.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.15))}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=NZ;s.playbackRate.value=rnd(.7,1.4);f.type='bandpass';f.frequency.value=rnd(2200,5200);f.Q.value=1.2;
 g.gain.value=Math.pow(10,(rnd(74,84)-100)/20);s.connect(f);f.connect(g);g.connect(L.master||c.destination);s.start()}
// ---------- the wire wheel in your hands (helper role)
const LBL={fill:'Wire-brush the fill',cap:'Buff the cap'};
for(const m of['fill','cap'])PLAY.ACTS.unshift({label:LBL[m],can:()=>!crewRole()&&want(m)&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>enter(m)});
function enter(m){if(B.on)return;B.sgT=null;RO.x=RO.z=0;RO.sd=0;/* pick your side afresh (mySide) */B.mode=m;B.on=true;B.dir=1;B.glide=0;B.touched=false;B.touch=false;B.pid=null;B.doneT=0;B.c=0;B.spin=0;B.t=0;B.b=null;
 g0.p.copy(cam.position);g0.q.copy(cam.quaternion);B.target=B.ph;B.phc=B.ph;GR.userData.setDisc&&GR.userData.setDisc('wire');GR.visible=true;PLAY.tool=TOOL;paint(m);
 $('camb').style.display='none';$('tback').style.display='block';const d=$('tdone');doneLabel=d.textContent;d.textContent='Done';d.style.display='none';
 if(!B.said[m]){B.said[m]=true;PLAY.say(m==='fill'?"Griff: Brush the fill. Toes too, slag hides in the corners.":"Griff: Wire wheel the cap. Toe to toe, all the way round. Make 'er shine.",4.5)}}
function leave(){if(B.dir<0)return;B.dir=-1;B.glide=1;B.touch=false;B.pid=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent=doneLabel;showPanel(false);if(cue)cue.style.display='none'}
function finish(){const m=B.mode,j=JOB[m];if(PLAY.job[j])return;const slagLeft=clocksWhere(SL[m],v=>v>.35);
 const line=m==='fill'?(slagLeft.length?`Griff: Slag still on at ${list(slagLeft)}. That gets buried under my cap and the X-ray finds it.`:pick(["Griff: Fill's clean. Bright all round. Cap's next.","Griff: That's clean, toes and all. Cap next."]))
  :slagLeft.length?`Griff: Still crust at ${list(slagLeft)}. Inspector sees that from the truck, he'll have a fuckin' fit.`:pick(["Griff: Shines like a new loonie. Good.","Griff: Now that's a cap. Bright all round, toes too."]);
 const r={slagLeft,time:Math.round(B.t),line};PLAY.job[j]=r;leave();later(.7,()=>PLAY.say(r.line,6))}
// the view: back off the wheel, ahead of it along the joint and off to one side, the bead running up the screen into it (as the brush's)
const LO=new THREE.PerspectiveCamera(),g0={p:V(0,0,0),q:new THREE.Quaternion()},g1={p:V(0,0,0),q:new THREE.Quaternion()},CPT=V(0,0,0);
const _a=V(0,0,0),_b=V(0,0,0),_e=V(0,0,0),_n=V(0,0,0),_t=V(0,0,0),_z=V(0,0,0),_l=V(0,0,0),_p=V(0,0,0),_m=new THREE.Matrix4();
const portrait=()=>innerWidth/innerHeight<1;
const CAMK={p:{n:.5,t:.27,z:.36,lt:.04,ln:-.04},l:{n:.42,t:.24,z:.3,lt:.03,ln:.05}};// closer than the hot pass's brush: these beads are two and three times as wide
function frame(){const P=portrait(),ph=B.phc,s=Math.sin(ph),c=Math.cos(ph);CPT.set(s*PR,PY+c*PR,0);_n.set(s,c,0);_t.set(c,-s,0);
 const K=B.camK&&B.camK[P?'p':'l']||CAMK[P?'p':'l'];_l.copy(CPT).addScaledVector(_t,K.lt).addScaledVector(_n,K.ln);
 g1.p.copy(CPT).addScaledVector(_n,K.n).addScaledVector(_t,K.t).add(_z.set(0,0,K.z));LO.position.copy(g1.p);LO.up.copy(_n);LO.lookAt(_l);g1.q.copy(LO.quaternion)}
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
// your finger drags the wheel along the joint: finger travel along the bead's line on screen moves the wheel the same distance
function drag(dx,dy){const s=Math.sin(B.ph),c=Math.cos(B.ph);_a.set(s*PR,PY+c*PR,0);const[x0,y0]=scr(_a);_a.addScaledVector(_t.set(c,-s,0),.01);const[x1,y1]=scr(_a);
 const tx=x1-x0,ty=y1-y0,L2=tx*tx+ty*ty;if(L2<1)return;B.target+=Math.max(-6,Math.min(6,(dx*tx+dy*ty)/L2))*.01/PR}
const TOOL={body:true,crouch:true,
 ptr(type,e){if(type==='lost'){B.pid=null;B.touch=false;return}
  if(type==='down'){B.touched=true;if(B.pid!=null||B.dir<0)return;B.pid=e.pointerId;B.lx=e.clientX;B.ly=e.clientY;B.touch=true;B.target=B.ph;return}
  if(e.pointerId!==B.pid)return;if(type==='move'){drag(e.clientX-B.lx,e.clientY-B.ly);B.lx=e.clientX;B.ly=e.clientY}if(type==='up'){B.pid=null;B.touch=false}},
 cam(dt){B.glide=clamp(B.glide+B.dir*dt/.7,0,1);const f=ease(B.glide);B.phc+=(B.ph-B.phc)*(1-Math.exp(-dt*14));frame();
  cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fz=lerp(P?78:62,P?58:48,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  // your body kneels on your side of the joint, behind the grinder's back handle, facing the wheel
  if(B.dir>0&&GR.userData.grips){const g=GR.localToWorld(GR.userData.grips.rear.c.clone()),sd=B.sg<0?-1:1,lo=Math.max(0,Math.min(1,(.72-g.y)/.3));let x=sd*Math.max(.45-.07*lo,sd*g.x*1.15),z=g.z-.42+.14*lo;/* on your side (mySide); in closer as the back handle goes down under the pipe (at the bottom your hands stopped 13 to 15 cm short of the handles) */
   const ro=reachIn(dt,sd);x+=ro.x;z+=ro.z;if(sd*x<.3)x=sd*.3;/* (never nearer the pipe than 30 cm) */
   S.x=x;S.z=z;S.yaw=Math.atan2(-(CPT.x-x),-(CPT.z-z));S.pitch=-.3}
  S.headHidden=true;
  if(B.dir<0&&B.glide<=0){PLAY.tool=null;B.on=false;GR.visible=false;setFade(1);$('camb').style.display='';window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false)}}};
// hands on the grinder (as play/rootgrind.js); your arm see-through when it's between your eyes and the wheel
function worldGrip(o,h){return{c:o.localToWorld(h.c.clone()),ax:h.ax.clone().transformDirection(o.matrixWorld),up:h.up.clone().transformDirection(o.matrixWorld),r:h.r*(o.scale.x||1)}}
function setFade(f){const M=window.__B&&__B.G.mats;if(!M)return;const o=f<.99?f:1;for(const m of M)m.opacity=o}
const _sa=V(0,0,0),_sb=V(0,0,0),_so=V(0,0,0);
function segHits(a,b,c,r){_sa.copy(a).project(cam);_sb.copy(b).project(cam);const asp=innerWidth/innerHeight;_sa.x*=asp;_sb.x*=asp;const dx=_sb.x-_sa.x,dy=_sb.y-_sa.y,l=dx*dx+dy*dy||1e-6,k=clamp(((c.x-_sa.x)*dx+(c.y-_sa.y)*dy)/l,0,1);return Math.hypot(_sa.x+dx*k-c.x,_sa.y+dy*k-c.y)<r}
function hands(dt,cp){const P=PLAY.me,F=PLAY.bodyFx,gp=GR.userData.grips;if(!P||!F||!gp||!gp.rear)return;const Bn=P.bones;
 const r=worldGrip(GR,gp.rear),l=gp.side?worldGrip(GR,gp.side):r;
 if(window.HANDS){HANDS.grip(P,'r',r);HANDS.grip(P,'l',l)}else{F.ik2(Bn.upperarm_r,Bn.lowerarm_r,Bn.hand_r,r.c);F.ik2(Bn.upperarm_l,Bn.lowerarm_l,Bn.hand_l,l.c)}P.root.updateMatrixWorld(true);
 _so.copy(cp).project(cam);const asp=innerWidth/innerHeight;_so.x*=asp;let hit=false;
 for(const sd of['r','l']){const u=F.wp(Bn['upperarm_'+sd]),e=F.wp(Bn['lowerarm_'+sd]),h=F.wp(Bn['hand_'+sd]);if(segHits(u,e,_so,.25)||segHits(e,h,_so,.25)){hit=true;break}}
 const w=hit&&B.dir>0?.3:1;B.fade+=(w-B.fade)*(1-Math.exp(-dt*10));setFade(B.fade)}
// the grinder on edge at angle ph: the wire wheel's rim on the bead's crown, over the groove's middle, the motor back along the joint and out
/* which side of the pipe you grind from (ROADMAP Chapter 0 step 6, floating arms): the half the wheel is on, changed only once it's
   well into the other one (the bot and your thumb run a little past 12 and 6), eased over a fifth of a second. The motor sticks out
   toward you on your side and a little up, the way your helper holds it (a bit further your way than his). It used to trail back along the groove: on the left half that
   hung it straight down under the pipe at the bottom, the back handle 25 cm out of your reach, at 2 o'clock the side handle sat across
   the top of the pipe (left hand 11 cm off it), and your body jumped sides partway down each half where the back handle crossed over */
/* PLAN 5b: if a handle's out of reach from your spot, you shuffle in toward it, and ease back out once both hands have room (ROADMAP
   Chapter 0 step 6). Kneeling just past 12 on your right half, the side handle stands up over the top of the pipe, 60 cm from your left
   shoulder (your left palm stopped 16 cm short of it), and just past 6 the back handle hangs under the far side of the pipe (your right
   palm 13 cm short). REACH: shoulder to the handle's middle, m, a little short of a straight arm. Mirrored across when you change sides */
const RO={x:0,z:0,sd:0},REACH=.46,_ra=V(0,0,0);
function reachIn(dt,sd){const P=PLAY.me,g=grips();if(!P||!P.bones||!P.bones.upperarm_l||!g)return RO;if(RO.sd&&RO.sd!==sd)RO.x=-RO.x;RO.sd=sd;
 let nx=0,nz=0,need=false,slack=9;
 for(const sh of['r','l']){const gp=sh==='r'?g.r:g.l,s=P.bones['upperarm_'+sh].getWorldPosition(_ra),dx=gp.x-s.x,dy=gp.y-s.y,dz=gp.z-s.z,d=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),ex=d-REACH;slack=Math.min(slack,-ex);
  if(ex>0&&h>.05){const k=Math.min(.25,ex*d/h)/h;nx+=dx*k;nz+=dz*k;need=true}}
 if(need){const f=1-Math.exp(-dt*8);RO.x+=nx*f;RO.z+=nz*f}else if(slack>.03){const r=1-Math.exp(-dt*1.5);RO.x-=RO.x*r;RO.z-=RO.z*r}
 const l=Math.hypot(RO.x,RO.z);if(l>.3){RO.x*=.3/l;RO.z*=.3/l}return RO}
function mySide(dt){const s=Math.sin(B.ph);if(B.sgT==null)B.sgT=B.sg=s<-.05?-1:1;else if(s*B.sgT<-.25)B.sgT=-B.sgT;B.sg+=(B.sgT-B.sg)*(1-Math.exp(-(dt||0)*5))}
function pose(dt){const ph=B.ph,s=Math.sin(ph),c=Math.cos(ph),R=topR(B.mode),z=-gapM(ph)/2;_n.set(s,c,0);_t.set(c,-s,0);
 const dr=(GR.userData.discR||.035),lift=(1-B.c)*.008,dc=_a.set(s,c,0).multiplyScalar(R-.0003+dr+lift).add(_b.set(0,PY,z));
 mySide(dt);const ax=_e.copy(_n).add(_p.set(B.cw?B.cw.s*.6:B.sg/* yours leans harder your way: past 6 at .6 it pointed down under the pipe, the back handle 28 cm out of reach */,.25,0)).normalize().clone(),ay=V(0,0,-1),az=V().crossVectors(ax,ay);
 GR.quaternion.setFromRotationMatrix(_m.makeBasis(ax,ay,az));GR.position.set(0,0,0);GR.updateMatrixWorld(true);
 const off=GR.localToWorld(V(0,-.076,0));GR.position.copy(dc).sub(off);if(B.c>.6)GR.position.add(_p.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.0006));GR.updateMatrixWorld(true);
 if(GR.userData.disc)GR.userData.disc.rotation.y+=dt*70*B.spin;if(GR.userData.squeeze)GR.userData.squeeze(B.spin);{const dk=GR.userData.discs&&GR.userData.discs[GR.userData.discKind];if(dk&&dk.userData.spin)dk.userData.spin(B.spin)}/* (the wire wheel blurs at speed) */GR.updateMatrixWorld(true);
 return _l.set(s*R,PY+c*R,z)}
// ---------- the wire wheel in your helper's hands (welder role), the way he brushes the hot pass: his half 12 down to 6 and back till it's
// bright, over the pipe, the other half
const EDGE=.15,HALF_MAX=60,wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
const inHalf=(ph,s)=>{const u=wr(ph)*s;return u>=-EDGE||u<=-Math.PI+EDGE};
function halfClean(s){const A=SL[B.mode];for(let k=0;k<NB;k++)if(inHalf(phOfBin(k),s)&&A[k]>=.1)return false;return true}
const _gp=V(0,0,0),_gs=V(0,0,0),_bx=V(0,0,0),_by=V(0,0,0),_bz=V(0,0,0),_gq=new THREE.Quaternion();
function grips(){const g=GR.userData.grips;if(!g||!g.rear)return null;GR.localToWorld(_gp.copy(g.rear.c));GR.localToWorld(_gs.copy((g.side||g.rear).c));return{r:_gp,l:_gs}}
function spotFor(cp){const g=grips(),s=B.cw.s;const x=s*Math.max(.45,s*(g?g.r.x:cp.x)*1.15),z=(g?g.r.z:cp.z)-.42;return{x,z,ry:Math.atan2(cp.x-x,cp.z-z),low:(g?g.r.y:cp.y)<.9}}
function crewStart(m){B.mode=m;B.dir=1;B.c=0;B.spin=0;B.w=0;B.t=0;B.botOn=false;B.doneT=0;GR.userData.setDisc&&GR.userData.setDisc('wire');GR.visible=true;paint(m);
 const c=CRW(),H=c&&c.H();B.cw={s:H?(Math.sign(H.root.position.x)||1):1,st:'wait',t:0,halves:0,dir:1,ht:0,work:false,drive:false};
 if(c)c.job(JOB[m],m==='fill'?"Your helper's brushing the fill.":"Your helper's buffing the cap.",()=>B.pct);
 PLAY.say(m==='fill'?pick(["Helper: Wire wheel. I'll do your fill, Griff.","Helper: I'll knock the slag off your fill."]):pick(["Helper: I'll buff your cap, Griff. Go have a coffee.","Helper: Wire wheel's on. I got the cap."]),3.5)}
function crewFrame(dt){const w=B.cw,c=CRW(),H=c&&c.H(),A=SL[B.mode];w.t+=dt;
 if(w.st==='wait'){carry(H,dt);if(w.t>1.2){w.st='go';w.t=0}return}
 if(w.st==='go'){const q0=GR.quaternion.clone(),p0=GR.position.clone();B.ph=B.target=w.s*(-.1);B.phc=B.ph;const cp=pose(0).clone(),sp=spotFor(cp);GR.quaternion.copy(q0);GR.position.copy(p0);if(c)c.to(sp.x,sp.z,sp.ry);w.st='walk';w.t=0;w.cq=w.halves?.6:0;carry(H,0);return}
 if(w.st==='walk'){carry(H,dt);if(!c||c.there()&&w.t>.3){w.st='settle';w.t=0;w.work=true;w.ht=0;w.c0={p:GR.position.clone(),q:GR.quaternion.clone()}}return}
 if(w.st==='settle'&&w.t>.9){w.st='work';w.t=0;w.drive=true}
 if(w.st==='work'){w.ht+=dt;if(halfClean(w.s)||w.ht>HALF_MAX){w.st='lift';w.t=0;w.drive=false}}
 if(w.st==='lift'&&w.t>.7){w.halves++;w.work=false;B.c=B.spin=0;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);if(w.halves<2&&!(B.pct>=1)){w.s=-w.s;w.st='go'}else crewDone();return}
 B.botOn=w.drive;if(w.drive){const k=binOf(B.ph),u=B.ph*w.s;if(u>Math.PI+EDGE)w.dir=-1;else if(u<-EDGE)w.dir=1;B.target=B.ph+w.s*w.dir*dt*(A[k]>.05?.7:1.6)}}
function crewBody(dt,cp){const c=CRW(),H=c&&c.H();if(!H)return;const w=B.cw,sp=spotFor(cp),p=H.root.position,f=1-Math.exp(-dt*3);
 if(!w.placed){w.placed=true;w.bx=p.x;w.bz=p.z}w.bx+=(sp.x-w.bx)*f;w.bz+=(sp.z-w.bz)*f;H.place(w.bx,w.bz,Math.atan2(cp.x-w.bx,cp.z-w.bz));
 H.setMode(sp.low?'crouch':'idle');H.lean&&H.lean(sp.low?.12:.35);handOn(w);const g=grips();if(g){const gp=GR.userData.grips,gs=gp.side||gp.rear;H.reach('r',g.r,{tight:true,v:4,k:10,dir:_bx.copy(gp.rear.ax).transformDirection(GR.matrixWorld).negate(),r:gp.rear.r});H.reach('l',g.l,{tight:true,v:4,k:10,dir:_by.copy(gs.ax).transformDirection(GR.matrixWorld).negate(),r:gs.r})}
 /* a tool grip on each handle (dir: pinky to index, the grips' ax run the other way), locked to it: the grinder leads and his hands keep up. As plain holds they
    were capped at .6 m/s and trailed it 50 cm as he set it on the pipe */c.look(cp)}
/* the grinder goes from his hand onto the pipe and lifts off it with his hands on its handles (as play/rootgrind.js handOn, ROADMAP Chapter 0 step 6) */
function handOn(w){if(w.st==='settle'&&w.c0){const e=ease(Math.max(0,Math.min(1,(w.t-.3)/.6)));if(e<1){_gq.copy(w.c0.q).slerp(GR.quaternion,e);GR.position.lerpVectors(w.c0.p,GR.position,e);GR.quaternion.copy(_gq);GR.updateMatrixWorld(true)}}
 else if(w.st==='lift'){const e=ease(Math.min(1,w.t/.7));GR.position.addScaledVector(_p.set(Math.sin(B.ph),Math.cos(B.ph),0),.07*e);GR.position.y+=.05*e;GR.updateMatrixWorld(true)}}
// walking with it: the grinder hangs from his right hand by the back handle (turning into that over .6 s after it comes off the pipe)
function carry(H,dt){if(!H||!GR.userData.grips){GR.visible=false;return}const w=B.cw;w.placed=false;GR.visible=true;H.root.updateMatrixWorld(true);const hp=H.bones.hand_r.getWorldPosition(_gp),ry=H.root.rotation.y;
 _bx.set(-Math.sin(ry),.55,-Math.cos(ry)).normalize();_by.set(0,1,0).addScaledVector(_bx,-_bx.y).normalize();_bz.crossVectors(_bx,_by);
 _gq.setFromRotationMatrix(_m.makeBasis(_bx,_by,_bz));if(w.cq>0){w.cq-=dt||0;GR.quaternion.slerp(_gq,1-Math.exp(-(dt||0)*8))}else GR.quaternion.copy(_gq);
 GR.position.copy(hp).sub(_p.copy(GR.userData.grips.rear.c).applyQuaternion(GR.quaternion));GR.updateMatrixWorld(true)}
function crewDone(){const c=CRW(),H=c&&c.H(),m=B.mode,j=JOB[m];B.cw=null;B.botOn=false;B.c=0;B.spin=0;GR.visible=false;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);
 if(H){H.reach('r',null);H.reach('l',null);H.lean&&H.lean(0);H.setMode('idle');H.lookAt(null);c.done(j);c.to(.8,-1.05,Math.atan2(.1-.8,1.05))}
 const slagLeft=clocksWhere(SL[m],v=>v>.35),line=m==='fill'?(slagLeft.length?`Helper: Couldn't get it all at ${list(slagLeft)}, Griff. Fuck. That's under your cap now.`:pick(["Helper: Fill's brushed. Clean all round, Griff.","Helper: Slag's off your fill. Cap 'er."]))
  :slagLeft.length?`Helper: Couldn't get all the crust at ${list(slagLeft)}, Griff. Fuck. I'll hit it again after.`:pick(["Helper: Cap's buffed. Shines like a new loonie, Griff.","Helper: Buffed 'er bright all round. Prettiest cap on the spread."]);
 const r={slagLeft,time:Math.round(B.t),line,by:'helper'};PLAY.job[j]=r;later(.7,()=>PLAY.say(r.line,5))}
// your headlamp while you brush: the welder's arc light stands in for it, as on the hot pass (no new light can be made after loading)
let lampOn=false;function lamp(){const L=window.WELD&&WELD.ARCL();if(!L)return;const w=(B.on||!!(B.cw&&B.cw.work))&&!(WELD.arcOn&&WELD.arcOn());
 if(w){if(!lampOn){lampOn=true;L.color.setRGB(1,.96,.9)}L.position.copy(CPT).add(_p.set(CPT.x,CPT.y-PY,0).multiplyScalar(1.1)).add(_e.set(0,0,.18));L.intensity=(window.LOW_GFX?.35:.3)*(B.cw?1:ease(B.glide))}
 else if(lampOn){lampOn=false;L.intensity=0;L.color.setHex(0xd6e6ff)}}
// ---------- every frame
function step(dt,t){if(!built)return;WT+=dt;for(let i=TM.length-1;i>=0;i--)if(WT>=TM[i][0]){const f=TM[i][1];TM.splice(i,1);f()}
 if(!init){init=true;// started past a pass with no fill or cap job in yet to show it (?at=): the pass finished, crusted till it's brushed
  for(const m of['fill','cap']){if(PLAY.before(m)&&!PLAY.job[m]){FILLCAP.show(m);PLAY.job[m]={skipped:true,faults:[],repairs:[],line:''}}if(PLAY.before(m))paint(m)}}
 stepChips(dt);markStep(dt);
 const wm=wanted();if(crewRole()){if(!B.cw&&!B.on&&wm)crewStart(wm)}else if(B.bot!=null&&!B.on&&!PLAY.tool&&wm)enter(wm);
 if(B.dirty&&t-B.lastPaint>.08){B.dirty=false;B.lastPaint=t;paint(B.mode)}
 lamp();if(B.cw){crewFrame(dt);if(!B.cw||!B.cw.work)return}else if(!B.on)return;const cw=!!B.cw,A=SL[B.mode];
 const live=cw||B.dir>0&&B.glide>=1;if(live&&(!cw||B.cw.drive))B.t+=dt;
 if(cw){}/* crewFrame drives the wheel */else if(B.bot!=null&&live)bot(dt);else B.botOn=false;
 // the wheel chases your finger round the joint, with weight
 const press=(B.touch||B.botOn)&&live,d=Math.max(-.3,Math.min(.3,B.target-B.ph));B.target=B.ph+d;const st=press?Math.max(-W_MAX*dt,Math.min(W_MAX*dt,d)):0;B.ph+=st;
 B.w+=(Math.abs(st)/Math.max(dt,1e-4)-B.w)*(1-Math.exp(-dt*8));
 B.c+=((press?1:0)-B.c)*(1-Math.exp(-dt*(press?9:6)));B.spin+=((press?1:0)-B.spin)*(1-Math.exp(-dt*(press?6:1.5)));
 if(cw){CPT.set(Math.sin(B.ph)*PR,PY+Math.cos(B.ph)*PR,0);B.phc=B.ph}/* (the headlamp aims at his wheel) */
 const cp=pose(dt).clone();if(cw)crewBody(dt,cp);else hands(dt,cp);
 const k0=binOf(B.ph),on=B.c>.6&&live,eff=1-.65*Math.max(0,Math.min(1,(B.w-1.5)/1)),s=Math.sin(B.ph),c=Math.cos(B.ph);_n.set(s,c,0);_t.set(c,-s,0);let dirtyHere=0;// too fast and the wheel only skims
 if(on){for(let j=-HW;j<=HW;j++){const k=((k0+j)%NB+NB)%NB,wg=1-Math.pow(Math.abs(j)/(HW+1),2),a=dt*wg*eff*B.c;
   if(A[k]>0){const was=A[k];A[k]=Math.max(0,A[k]-a*BRUSH);if(was>.05&&Math.random()<dt*(window.LOW_GFX?60:110)*wg)chip(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.8).add(_z.set(0,.3,-.5)));
    if(Math.random()<dt*22*wg*was)crackle();B.dirty=true}dirtyHere=Math.max(dirtyHere,A[k])}
  window.WELD&&WELD.emit(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.35).add(_z.set(0,-.2,-.45)),.65,3.4,Math.round(dt*210),.14);
  if(window.WELD)if(dirtyHere>.03&&WELD.dust)WELD.dust(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.5),Math.floor(dt*(window.LOW_GFX?140:300)*Math.min(1,dirtyHere*2)+Math.random()));/* slag dust, as long as there's slag under the wheel */}
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',B.spin>.05&&B.dir>0,1.0-.14*B.c,on?95:86,cp);
 if(cue&&!cw){const show=live&&(B.touch||B.c>.1);cue.style.display=show?'block':'none';if(show){const[x,y]=scr(cp);cue.style.left=x+'px';cue.style.top=y+'px';cue.style.borderColor=dirtyHere>.05?'#4ee27a':'rgba(255,255,255,.85)'}}
 let n=0;for(let k=0;k<NB;k++)if(A[k]<.1)n++;B.pct=n/NB;
 if(cw)return;
 showPanel(live);if(live)drawPanel();
 if(live){$('tdone').style.display=B.pct>.85||B.t>40?'block':'none';
  if(B.pct>=1&&!B.touch&&(B.touched||B.bot!=null)&&!B.botOn){B.doneT+=dt;if(B.doneT>.9){B.doneT=0;finish()}}else B.doneT=0}}
// the stand-in helper: bot(1) sweeps round steadily, slower on crust, lifts off when it's bright; bot(0) races round once and quits
function bot(dt){const good=!!B.bot,b=B.b||(B.b={t:0,dir:1});b.t+=dt;B.botOn=true;const k=binOf(B.ph);
 if(good){if(B.pct>=1){B.botOn=false;return}B.target=B.ph+b.dir*dt*(SL[B.mode][k]>.05?.7:1.6)}
 else{if(b.t<5)B.target=B.ph+dt*2.6;else{B.botOn=false;if(b.t>6){B.b=null;finish()}}}}
// ---------- the ring: the whole joint as the view sees it (12 at the top)
function showPanel(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}}
function drawPanel(){const c=pctx,W=256,C=W/2,A=SL[B.mode];c.clearRect(0,0,W,W);
 for(let k=0;k<NB;k++){const a0=phOfBin(k)-Math.PI/NB-Math.PI/2,a1=a0+TAU/NB;c.strokeStyle=A[k]>.1?(A[k]>.6?'#5d6168':'#8f8a7a'):'#4ee27a';c.lineWidth=26;c.beginPath();c.arc(C,C,86,a0,a1+.004);c.stroke()}
 const a=B.ph-Math.PI/2;c.fillStyle='#fff';c.beginPath();c.arc(C+Math.cos(a)*86,C+Math.sin(a)*86,11,0,7);c.fill();
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f3efe6';c.font='900 34px system-ui,sans-serif';c.fillText(Math.floor(B.pct*100)+'%',C,C-10);
 c.font='700 17px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText(B.mode==='fill'?'slag off':'bright',C,C+20);
 const txt=B.pct>=1?'Bright all round. Lift off.':B.mode==='fill'?'Grey is slag. Run the wire wheel over it.':'Grey is crust. Run the wire wheel over it.';if(ptxt._t!==txt){ptxt._t=txt;ptxt.textContent=txt}}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#bcpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#bcpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35)}
#bcpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
@media (orientation:portrait){#bcpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#bcpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='bcpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');cue=$('cue');
 // Done and Back belong to whichever job is in your hands: take them first while this one is
 $('tdone').addEventListener('click',e=>{if(B.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();finish()}},true);
 $('tback').addEventListener('click',e=>{if(B.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();leave()}},true)});

// ================= mark the weld =================
// The paint stick: a yellow stick of paint in a grey holder, held like a fat marker. The mark: a thin curved patch on the pipe, 1.2 mm off it,
// at half past 1 on the side Griff works from, beside the cap on the pipe to his left, reading along the pipe the right way for someone
// crouched there; its letters drawn into a canvas stroke by stroke (one-stroke letters, a paler streak down each where the wax went on thick).
const MK={ph:'idle',t:0,p:0,text:'',weld:1,sgn:1,bot:null,watch:false,res:null,said:false,wait:0,glide:0};
const MW=1024,MH=256,ML=.16,MHT=ML*MH/MW,MZ0=.024,WRITE=3.2;let MR=.163;// canvas; the patch's length along the pipe and height round it (m); its start off the joint; writing time (s); its radius (1.2 mm off the pipe, set at build)
let STICK=null,MARK=null,MCV=null,MTEX=null,GLY=null;
// one-stroke letters in a box 1 high (y up): [width, strokes]
const F_={'W':[.66,[[[0,1],[.15,0],[.33,.62],[.51,0],[.66,1]]]],'-':[.42,[[[.06,.48],[.38,.48]]]],' ':[.32,[]],
 'G':[.62,[[[.6,.82],[.44,.98],[.22,.96],[.05,.75],[.02,.38],[.15,.08],[.38,0],[.6,.12],[.62,.44],[.36,.44]]]],
 'R':[.58,[[[.04,0],[.04,1],[.38,1],[.55,.88],[.55,.64],[.38,.52],[.04,.52]],[[.3,.52],[.58,0]]]],
 '0':[.56,[[[.28,1],[.08,.85],[.02,.5],[.08,.14],[.28,0],[.48,.14],[.54,.5],[.48,.85],[.28,1]]]],'1':[.36,[[[.04,.78],[.24,1],[.24,0]]]],
 '2':[.56,[[[.04,.8],[.2,.98],[.42,.98],[.54,.8],[.48,.58],[.04,0],[.56,0]]]],'3':[.54,[[[.04,.9],[.24,1],[.46,.96],[.52,.76],[.28,.54],[.52,.4],[.54,.14],[.3,0],[.04,.08]]]],
 '4':[.58,[[[.44,0],[.44,1],[0,.3],[.58,.3]]]],'5':[.54,[[[.52,1],[.1,1],[.06,.56],[.32,.6],[.52,.42],[.5,.12],[.26,0],[.02,.1]]]],
 '6':[.54,[[[.48,.96],[.26,1],[.06,.72],[.04,.26],[.24,0],[.46,.08],[.52,.34],[.34,.5],[.06,.36]]]],'7':[.54,[[[0,1],[.54,1],[.2,0]]]],
 '8':[.54,[[[.27,.54],[.06,.7],[.1,.94],[.27,1],[.46,.94],[.5,.7],[.27,.54],[.04,.34],[.08,.06],[.27,0],[.48,.06],[.52,.34],[.27,.54]]]],
 '9':[.54,[[[.5,.64],[.3,.5],[.08,.6],[.06,.88],[.26,1],[.48,.9],[.52,.5],[.42,.1],[.18,0],[.04,.08]]]]};
// the text laid out on the canvas as pen moves: strokes (pen down) and the hops between them (pen up), with lengths for timing
function layout(text){const H=172,base=MH-42,gap=.2*H,pts=[];let x=46,last=null;
 for(const ch of text){const g=F_[ch]||F_[' '];for(const s of g[1]){const p=s.map(q=>[x+q[0]*H+rnd(-3,3),base-q[1]*H+rnd(-3,3)]);if(last)pts.push({up:true,a:last,b:p[0]});
   for(let i=1;i<p.length;i++)pts.push({up:false,a:p[i-1],b:p[i]});last=p[p.length-1]}x+=g[0]*H+gap}
 let L=0;for(const s of pts){s.l=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])*(s.up?.55:1);s.l0=L;L+=s.l}return{segs:pts,L}}
// the strokes up to fraction p of the way; returns the pen's spot on the canvas [x, y, down]
function drawTo(p){const c=MCV.getContext('2d'),G=GLY;c.clearRect(0,0,MW,MH);if(!G)return null;const L=p*G.L;let pen=null;c.lineCap=c.lineJoin='round';
 for(const pass of[0,1]){c.strokeStyle=pass?'rgba(255,236,140,.55)':'#f2c21b';c.lineWidth=pass?12:32;c.beginPath();let open=false;
  for(const s of G.segs){if(s.l0>=L)break;const f=Math.min(1,(L-s.l0)/s.l),x=s.a[0]+(s.b[0]-s.a[0])*f,y=s.a[1]+(s.b[1]-s.a[1])*f;
   if(s.up){open=false;if(!pass)pen=[x,y,0];continue}
   if(!open){c.moveTo(s.a[0]+(pass?3:0),s.a[1]-(pass?3:0));open=true}c.lineTo(x+(pass?3:0),y-(pass?3:0));if(!pass)pen=[x,y,1]}
  c.stroke()}
 MTEX.needsUpdate=true;return pen}
// the patch's frame: u along the pipe (left to right as he reads it: 1 at the joint end), v round it (1 toward 12 o'clock), lift off the pipe (m)
function onMark(u,v,lift,out){const s=MK.sgn,z=s>0?MZ0+(1-u)*ML:-(MZ0+gapM(GL.ph))-(1-u)*ML,ph=s*GL.ph-s*(v-.5)*MHT/MR,r=MR+lift;return(out||V()).set(Math.sin(ph)*r,PY+Math.cos(ph)*r,z)}
function markGeo(){const nu=16,nv=6,pos=[],uv=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=onMark(i/nu,j/nv,0);pos.push(p.x,p.y,p.z);uv.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,b,c,b,d,c)}// facing out on either side (u and v both turn round)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function markBuild(){const T=THREE;MR=PR+.0012;MTEX=canvasTex(MW,MH,()=>{});MCV=MTEX.image;MTEX.generateMipmaps=false;MTEX.minFilter=T.LinearFilter;// no mip levels: the letters keep their strokes at a distance (and the comic look's blur leaves them be)
 MARK=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshStandardMaterial({map:MTEX,alphaTest:.5,roughness:.85,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 MARK.visible=false;MARK.receiveShadow=true;WELD.jf().add(MARK);
 // the paint stick: a 13 mm stick of yellow paint out of a grey holder; its tip at the group's origin, the holder up its y
 STICK=new T.Group();const hold=new T.Mesh(new T.CylinderGeometry(.0085,.0085,.11,10),new T.MeshStandardMaterial({color:0x585c60,roughness:.55,metalness:.4}));hold.position.y=.08;
 const tip=new T.Mesh(new T.CylinderGeometry(.0065,.0068,.026,10),new T.MeshStandardMaterial({color:0xf2c21b,roughness:.7,metalness:0}));tip.position.y=.013;STICK.add(hold,tip);
 STICK.traverse(o=>{if(o.isMesh)o.castShadow=true});STICK.visible=false;scene.add(STICK);
 if(PLAY.before('mark')){MK.ph='done';PLAY.job.mark={skipped:true,line:''}}}
// where the writer crouches: off the pipe on his side, square to the text, a little left of its middle (his right hand does the writing)
const GL={lean:-.45,auto:0,x:.65,ph:.75,an:.6,ay:.35,az:.55,gr:.09};// the crouch: straighter than the clip's own bend, no reaching lean (they bent him double, his head down by the paint), back off the pipe; the mark's spot round the pipe (rad off 12); the stick's lean: out, up, to his right; his grip up it (m)
function markSpot(){const s=MK.sgn,c=onMark(.42,.5,0);return{x:s*GL.x,z:c.z,ry:s>0?-Math.PI/2:Math.PI/2}}
// the stick in the hand: its tip on the pen's spot (lifted off between strokes), leaning out off the pipe, up, and well over to the
// writer's right like anyone right-handed writes (his fist off to the right of what he's written); returns where the hand holds it
const _u=V(0,1,0),_k=V(0,0,0),_h=V(0,0,0),_ax=V(0,0,0);
function stickAt(pen){const s=MK.sgn,u=pen?pen[0]/MW:.3,v=pen?1-pen[1]/MH:.5,lift=pen&&pen[2]?.0045:.016;onMark(u,v,lift,_k);
 _n.set(_k.x,_k.y-PY,0).normalize();_ax.copy(_n).multiplyScalar(GL.an).add(_p.set(0,GL.ay,-s*GL.az)).normalize();
 STICK.position.copy(_k);STICK.quaternion.setFromUnitVectors(_u,_ax);STICK.visible=true;STICK.updateMatrixWorld(true);return _h.copy(_k).addScaledVector(_ax,GL.gr)}
const GRF=()=>window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff;
const wantMark=()=>built&&PLAY.ready('mark')&&!PLAY.job.mark;
// the close look: from over the writer's left side, past his head, down at the writing and the fist on the stick
function watch(){if(PLAY.tool)return;MK.watch=true;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);MK.glide=0;PLAY.tool=MTOOL;$('camb').style.display='none'}
// the welder role: one tap at the joint; the helper role: a close look while Griff's at it
PLAY.ACTS.unshift({label:'Mark the weld',can:()=>crewRole()&&wantMark()&&MK.ph==='idle'&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>markGo()});
PLAY.ACTS.unshift({label:'Watch Griff mark it',can:()=>!crewRole()&&wantMark()&&/walk|down|write/.test(MK.ph)&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>watch()});
function markGo(){if(MK.ph!=='idle')return;const n=Math.max(1,Math.round(+PLAY.joint||1));MK.weld=n;MK.text=`W-${n} GR`;
 const g=GRF(),you=crewRole(),gx=you?S.x:g?g.root.position.x:1;MK.sgn=gx<0?-1:1;
 MARK.geometry.dispose();MARK.geometry=markGeo();GLY=layout(MK.text);
 drawTo(0);MARK.visible=true;MK.p=0;MK.t=0;const sp=markSpot();
 if(you){MK.ph='down';watch()}
 else{MK.ph='walk';if(g){g.reach('r',null);g.reach('l',null);g.setMode('idle');g.go([[sp.x,sp.z]],sp.ry)}if(!MK.said){MK.said=true;PLAY.say(pick(["Griff: Paint stick. Gotta sign my work.","Griff: Hang on. Gotta put my name on 'er."]),3.5)}}}
const MV={p:V(0,0,0),l:V(0,0,0)},MVK={n:.45,y:.12,z:.55};
function markView(){const s=MK.sgn,c=onMark(.5,.5,0);_n.set(c.x,c.y-PY,0).normalize();MV.l.copy(c);
 MV.p.copy(c).addScaledVector(_n,MVK.n).add(_p.set(0,MVK.y,0));MV.p.z=c.z+s*MVK.z;LO.position.copy(MV.p);LO.up.set(-s*Math.cos(GL.ph),Math.sin(GL.ph),0);LO.lookAt(MV.l);/* rolled so the letters run straight across */g1.p.copy(MV.p);g1.q.copy(LO.quaternion)}
const MTOOL={get body(){return crewRole()},crouch:true,wholeBody:true,
 bodyAt(){if(!crewRole()||MK.ph==='idle')return null;const sp=markSpot();return{x:sp.x,z:sp.z,yaw:sp.ry}},ptr(){},
 cam(dt){const out=MK.ph==='done'||MK.ph==='up';MK.glide=clamp(MK.glide+(out?-1:1)*dt/.7,0,1);const f=ease(MK.glide);markView();
  cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);const P=portrait(),fz=lerp(P?78:62,P?36:28,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(crewRole()&&MK.ph!=='idle'){const sp=markSpot();S.x=sp.x;S.z=sp.z;S.yaw=sp.ry+Math.PI}S.headHidden=false;
  if(out&&MK.glide<=0){PLAY.tool=null;MK.watch=false;$('camb').style.display=''}}};
// once a frame: walk up, get down, write it stroke by stroke with the hand on the stick, get up, say it
function markStep(dt){
 if(MK.ph==='idle'){if(!wantMark())return;if(crewRole()){if(MK.bot&&!PLAY.tool)markGo()}else if(!B.on&&(MK.wait+=dt)>2.2)markGo();return}
 if(MK.ph==='done')return;MK.t+=dt;const you=crewRole(),g=GRF(),P=you?PLAY.me:g;
 if(!you&&MK.bot&&!MK.watch&&/walk|down|write/.test(MK.ph))watch();
 if(MK.ph==='walk'){if(!g||!g.busy()&&MK.t>.3){MK.ph='down';MK.t=0}return}
 if(MK.ph==='down'){if(P&&!you){P.setMode('crouch');P.lean&&P.lean(GL.lean)}reachStick(P,stickAt(null),you);if(MK.t>(you?.9:.8)){MK.ph='write';MK.t=0}return}
 if(MK.ph==='write'){MK.p=Math.min(1,MK.t/WRITE);const h=stickAt(drawTo(MK.p));reachStick(P,h,you);if(P&&!you){P.lookAt(_k);P.gazeAt&&P.gazeAt(_k)}
  if(MK.p>=1){MK.ph='up';MK.t=0}return}
 if(MK.ph==='up'){if(MK.t<.35)reachStick(P,stickAt(null),you);else if(STICK.visible){STICK.visible=false;if(P&&!you){P.reach('r',null);P.reach('l',null);P.lean&&P.lean(0);P.setMode('idle');P.lookAt(null);P.gazeAt&&P.gazeAt(null)}}
  if(MK.t>.9&&!MK.res){const tx=MK.text.replace(' ',', '),line=you?pick([`Helper: ${tx}. Your name's on it now, Griff. Better shoot good.`,`Helper: ${tx}. Pretty. X-ray gets it tonight.`])
     :pick([`Griff: ${tx}. My name's on it now. Better shoot good.`,`Griff: There. ${tx}. If that one shoots bad, it was the helper.`]);
   MK.res={text:MK.text,weld:MK.weld,clock:clockOf(MK.sgn*GL.ph),line,by:you?'you':'griff'};PLAY.job.mark=MK.res;PLAY.say(line,5)}
  if(MK.t>1.2){MK.ph='done';if(!you&&g)g.go([[MK.sgn*1.15,.9]],MK.sgn>0?2.5:-2.5)}}}
// the hand on the stick: yours (welder role) gripped by parts/hands.js after your crouch is posed, the knuckles along the stick and the palm
// toward your left; Griff's by his own reach, held like his stinger
function reachStick(P,h,you){if(!P)return;if(!you){P.reach('r',h,{dir:_p.copy(_ax).negate(),r:.0085,tight:true});P.autoMax&&P.autoMax(GL.auto);return}/* his fist round the holder, index side toward the tip (a bare reach left the wrist on the spot and the fist hanging over the writing) */if(!window.HANDS)return;
 HANDS.grip(P,'r',{c:h.clone(),ax:_ax.clone(),up:V(0,1,0).crossVectors(_ax,_u).normalize(),r:.0085});P.root.updateMatrixWorld(true)}
// ---------- hooks: the job cards (play/ui.js), tests
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('cap jobs',e)}};
const W_=window.__W=window.__W||{};W_.jobs=W_.jobs||{};
const tap=()=>TOUCH?'Tap the orange button.':'Press E.';
for(const m of['fill','cap']){const j=JOB[m],what=m==='fill'?'fill':'cap';
 W_.jobs[j]={get title(){return crewRole()?(m==='fill'?'Helper brushes the fill':'Helper buffs the cap'):LBL[m]},done:m==='fill'?'Fill brushed':'Cap buffed',on:()=>want(m),
  hint:()=>crewRole()?`Your helper's ${m==='fill'?'brushing the fill':'buffing the cap'}.`:B.on&&B.mode===m?(TOUCH?`Drag the wire wheel along the ${what}`:`Drag along the ${what}`)+` till the grey ${m==='fill'?'slag':'crust'} is gone all round.`:PLAY._bl===LBL[m]?tap():'Back to the joint. Wire wheel on the grinder.',
  bar:()=>(B.on||B.cw)&&B.mode===m?B.pct:null,get walk(){return crewRole()?'':'Back to the joint. Wire wheel on the grinder.'}}}
W_.jobs.mark={get title(){return crewRole()?'Mark the weld':'Griff marks the weld'},done:'Weld marked',on:()=>wantMark(),
 hint:()=>crewRole()?(MK.ph==='idle'?(PLAY._bl==='Mark the weld'?tap():'Back to the joint. Paint stick: your number on it.'):'Your number and initials, beside the cap.')
  :MK.ph==='idle'?'Griff\'s coming to put his number on it.':PLAY._bl==='Watch Griff mark it'?'Tap the orange button to watch.':'Griff\'s putting his number on it.',
 bar:()=>MK.ph==='write'?MK.p:MK.ph==='up'?1:null,get walk(){return crewRole()?'Back to the joint. Paint stick: your number on it.':''}};
const bcBot=m=>{B.bot=m;B.b=null;if(m==null){if(!B.cw)B.botOn=false}else{const wm=wanted();if(!crewRole()&&!B.on&&!PLAY.tool&&wm)enter(wm)}};
window.__BC={B,SL,enter,leave,finish,paint,bot:bcBot,fill:(m,v)=>{SL[m].fill(v);B.mode=m;B.dirty=true}};
window.__MK={MK,GL,MVK,go:markGo,bot:m=>{MK.bot=m},draw:p=>drawTo(p),mark:()=>MARK,stick:()=>STICK};
// the brush's bot hook (play/rootgrind.js __RG.bot, which __BR.bot and weld.js's __W.bot call) drives these brushes too
if(window.__RG&&__RG.bot){const b0=__RG.bot;__RG.bot=m=>{b0(m);bcBot(m)}}
})();
