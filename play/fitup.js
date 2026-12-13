'use strict';
// play/fitup.js: the line-up gear jobs (Shad 12 Dec: Sawyer-style blue hand lever cage clamp, wedges and hammers), by your own hands, with
// Kurt (the spacer) watching and coaching. PLAY.JOBS: 'hang' (after the joint's signalled in), 'fit', 'hilo'.
//  hang: two cage clamps wait on the skid: the tack clamp (flat cross plates: Griff tacks, you pull it, then the root) and the no-tack
//        (arched plates: he runs the whole root with it on). Pick one, carry it to the joint, tap the joint: it swings open on its bottom pin,
//        goes over the joint (a ring on each pipe end) and closes. Off centre, Kurt calls it and you tap again to slide it.
//  fit:  pull the lever down past centre with your thumb till the toggle snaps and locks: the pads squeeze both ends round and roughly in
//        line. Then the gap: pick the spacing wedge off the tool strip, tap the tight spot, drive it with the 4 lb drilling hammer (swipe
//        along it into the gap; a swipe across backs it off) and trim with the ball-peen; check it with a rod stub; knock the wedge out.
//        Wrong wedge: the hi-lo wedge blows the gap open, the jack screw won't go in. A hard drilling-hammer blow jumps it past loose.
//  hilo: the high side: the hi-lo wedge driven under the joint-side ring there, or the jack screw wedge seated there and run in with your
//        thumb circling its T-handle; the drilling hammer on the new joint taps it into line; the ball-peen trims. On the low side it gets
//        worse; the spacing wedge just slips; a hard drilling-hammer blow can push it past line the other way. The wedge stays till the
//        clamp comes off. Done: preheat.js clampUp() opens the preheat.
//  unclamp: (after the tacks, play/tack.js; with the no-tack clamp after the root) knock the hi-lo wedge out across its head or back the jack
//        off (thumb round the other way), push the lever up till the toggle lets go, tap the clamp to lift it off, set it on the skid.
// The clamp is for lining up only: the joint stays in the sideboom's slings, so it never carries the pipe.
// Clocks: 0 = 12 o'clock, turning toward +x (3 o'clock seen from your side). The laid pipe is +z, the new joint -z. Gaps and hi-lo in mm.
(function(){
const PLAY=window.PLAY,S=PLAY.state,Q=new URLSearchParams(location.search),$=id=>document.getElementById(id);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,HP=Math.PI/2;
// ?seed=N makes the hi-lo and the tight spot the same every time (tests)
let seed=(+Q.get('seed')||0)||((Math.random()*2147483647)|0);
function rand(){seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}
const wrapA=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const clockOf=ph=>{const c=Math.round(((ph/TAU)*12%12+12)%12);return c===0?12:c};
const clockHalf=ph=>{const h=Math.round(((ph/TAU)*24%24+24)%24)/2,w=Math.floor(h)||12;return h%1?w+':30':''+w};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f),mix=(a,b,f)=>a+(b-a)*f;
const TOUCH=matchMedia('(pointer:coarse)').matches;
// ---------- numbers
const SKID={x:1.05,z:1.85};// the clamps' skid: your side, a step back from the joint
const CENTRE=.03;// set within 3 cm of the joint, a ring sits on each pipe end
const HOK=1.6,HMAX=3.2,KH=.5;// hi-lo target (1/16"), hard limit (1/8"), mm the jack screw moves the joint per turn
const gapT=()=>PLAY.gapMM?PLAY.gapMM():1.6,GLO=()=>gapT()-.4,GHI=()=>Math.min(gapT()+.8,2.6),gapName=()=>PLAY.gapName?PLAY.gapName():'1/16"';
const HK={drill:1,peen:.22,chip:0};// how far a blow moves things, against the 4 lb drilling hammer
// where a wedge can go: the gap wedge between the cross plates (2, 4, 8, 10 o'clock: the plates sit at the odd clocks, the toggle at 12, the
// hinge at 6); the hi-lo wedge and jack screw between the pads at the half-hours (1:30, 4:30, 7:30, 10:30), clear of plates and handles
const near=(ph,list)=>{let b=list[0],bd=9;for(const s of list){const d=Math.abs(wrapA(ph-s));if(d<bd){bd=d;b=s}}return b};
const GAPS=[2,4,8,10].map(c=>c*TAU/12),HIS=[1,3,5,7].map(k=>k*Math.PI/4);
const slotOf=ph=>near(ph,HIS),gapSlot=ph=>near(ph,GAPS);
const ZJ=-.07;// the joint-side ring (the hi-lo wedge and jack screw go under it)
// ---------- the state
const G={job:null,ph:null,on:false,dir:1,glide:0,t:0,t0:{},kind:null,carry:false,placed:false,hz:0,tries:0,open:0,lev:1,shutDone:false,biteT:0,
 d:{x:0,y:0},ov:{a:.35,p:0},gp:{gm:1.3,ga:.7,t:HP},w:0,wAt:null,wk:'spacing',pull:0,pulling:false,blows:0,misses:0,hard:0,wrong:{},overSaid:false,
 hw:null,hiBlows:0,turns:0,doneT:0,setT:0,stubFails:0,stub:{ph:HP,seen:new Array(12).fill(null)},
 camPh:HP,said:{},anim:null,ham:null,endT:0,bot:null,inited:false,needClampUp:false,baked:[]};// baked: wedges knocked out (the locked clamp holds what they set) and hard-blow jolts
// the welder role: about one joint in three your helper's fit-up is off at one spot, tight, wide open or high (?flaw=tight|open|hilo|none)
const FL={k:null,ph:0,a:0},flawAt=ph=>{const d=wrapA(ph-FL.ph);return FL.a*Math.exp(-(d/.6)*(d/.6))};
const hiloAt=ph=>G.d.x*Math.sin(ph)+G.d.y*Math.cos(ph)+G.ov.a*Math.cos(2*(ph-G.ov.p))+(FL.k==='hilo'?flawAt(ph):0);// + the joint sits high there
function gapCoef(){let c0=G.gp.gm,c1=-G.gp.ga*Math.cos(G.gp.t),s1=-G.gp.ga*Math.sin(G.gp.t);// gap(ph) = c0 + c1 cos ph + s1 sin ph (mm)
 const add=(a,w)=>{c0+=.45*w;c1+=.55*w*Math.cos(a);s1+=.55*w*Math.sin(a)};// a wedge opens it most at its clock, a little all round
 for(const b of G.baked)add(b.a,b.w);if(G.wAt!=null)add(G.wAt,G.w*(G.wk==='hilo'?2.6:1));return{c0,c1,s1}}// the fat hi-lo wedge opens it far more
const gapAt=ph=>{const g=gapCoef();return g.c0+g.c1*Math.cos(ph)+g.s1*Math.sin(ph)+(FL.k==='tight'||FL.k==='open'?flawAt(ph):0)};
const tightest=()=>{let v=9,at=0;for(let i=0;i<48;i++){const ph=i*TAU/48,g=gapAt(ph);if(g<v){v=g;at=ph}}return{v,at}};
const by12=f=>Array.from({length:12},(_,i)=>+f(i*TAU/12).toFixed(1));
function worst(){let w=0,at=0;for(let i=0;i<48;i++){const ph=i*TAU/48,v=Math.abs(hiloAt(ph));if(v>w){w=v;at=ph}}return{w,at}}
function highest(){let v=-9,at=0;for(let i=0;i<48;i++){const ph=i*TAU/48,h=hiloAt(ph);if(h>v){v=h;at=ph}}return{v,at}}// where the joint sits highest: the side to push
const gapKind=g=>g<GLO()?'tight':g>GHI()?'loose':'good';
function initFit(){const h=[HIS[0],HIS[1],HIS[3]][Math.floor(rand()*3)]+(rand()-.5)*.5;G.ov={a:.35,p:h};const m=4.6;G.d={x:Math.sin(h)*m,y:Math.cos(h)*m};// about 5 mm of hi-lo before it's locked, high near a half-hour
 G.gp={gm:gapT()-.3,ga:.7,t:[GAPS[0],GAPS[1],GAPS[3]][Math.floor(rand()*3)]};G.w=0;G.wAt=null;G.inited=true}// tight at 2, 4 or 10 (the top and your side: Griff waits on the far side), open across from it
// ---------- what you hear: made here in Web Audio, no sound files
function ac(){const L=window.SITE_SOUND&&SITE_SOUND.live;return L&&L.ctx&&L.ctx.state==='running'?L:null}
let NOISE=null;
function ping(parts,decay,gain,noise){const L=ac();if(!L)return;const c=L.ctx,t=c.currentTime,out=c.createGain();out.gain.value=gain;out.connect(L.master||c.destination);
 for(const[f,a,k]of parts){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*(1+(Math.random()-.5)*.02);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(1e-4,t+k*decay);o.connect(g);g.connect(out);o.start(t);o.stop(t+k*decay+.05)}
 if(noise){if(!NOISE){NOISE=c.createBuffer(1,c.sampleRate*.06|0,c.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.12))}
  const n=c.createBufferSource(),f=c.createBiquadFilter();n.buffer=NOISE;f.type='bandpass';f.frequency.value=noise;f.Q.value=1.1;n.connect(f);f.connect(out);n.start(t)}}
const SND={
 tink:s=>ping([[1180,.5,1],[3260,.32,.6],[6340,.18,.35],[9850,.08,.2]],.5,.05+.05*s,4200),// the wedge rings bright while it's still moving
 thunk:s=>ping([[430,.6,1],[1090,.22,.5],[2400,.08,.3]],.14,.07+.05*s,1400),// …and goes dull once it's seated
 back:s=>ping([[860,.4,1],[2300,.2,.5]],.18,.05+.03*s,2600),// knocked from the side
 clang:()=>ping([[690,.5,1],[1870,.4,.8],[2950,.3,.6],[4470,.22,.45]],.7,.12,3000),// steel on the bevel
 click:k=>ping([[2500+k*400,.3,1]],.025,.035,3800),// the jack screw's thread, the lever's pins
 bite:()=>ping([[300,.6,1],[880,.3,.6]],.12,.1,1100),// the toggle snapping over centre
 thud:s=>ping([[160,.7,1],[420,.25,.4]],.2,.1+.06*s,600),// the hammer on the pipe
 rattle:()=>{for(let i=0;i<6;i++)setTimeout(()=>ping([[1500+Math.random()*1200,.3,1]],.05,.035,3200),i*55)},
 stub:k=>k==='good'?ping([[2100,.3,1]],.05,.03,0):k==='loose'?[0,60,120].forEach(d=>setTimeout(()=>ping([[1700,.3,1]],.03,.025,0),d)):ping([[900,.3,1]],.03,.03,2000)};
// ---------- the pieces (all made while loading, inside PLAY.start: nothing new after the warm-up)
let ARROW,CL=null,CG=null,SPW,HLW,JKW,STUB,SPK,SKIDM,built=false;const CAGE={},HAMS={},GL={},SLV={};
const SPN=48,SPP=new Float32Array(SPN*6),SPC=new Float32Array(SPN*6),SPS=[];
function glove(M){const T=THREE,g=new T.Group();// a leather gauntlet closed on a handle that runs along its y, about (.035,0,.03) from its origin
 const cuff=new T.Mesh(new T.LatheGeometry([[.046,0],[.05,.04],[.058,.08],[.064,.12]].map(p=>new T.Vector2(p[0],p[1])),16),M);cuff.rotation.z=HP;cuff.position.x=-.04;g.add(cuff);
 const palm=new T.Mesh(new T.CapsuleGeometry(.038,.045,4,12),M);palm.rotation.z=HP;palm.scale.set(1,1,.75);g.add(palm);
 for(let f=0;f<4;f++){const fg=new T.Mesh(new T.CapsuleGeometry(.0115,.028,4,8),M);fg.position.set(.05,-.033+f*.022,.028);fg.rotation.x=HP;fg.rotation.y=-.5;g.add(fg)}
 const th=new T.Mesh(new T.CapsuleGeometry(.013,.035,4,8),M);th.position.set(.035,-.045,-.012);th.rotation.set(.4,0,.3);g.add(th);
 g.visible=false;scene.add(g);return g}
function sleeve(M,tape){const T=THREE,g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.043,.05,1,14,1,true),M);m.position.y=.5;g.add(m);
 const t=new T.Mesh(new T.CylinderGeometry(.0445,.047,.035,14,1,true),tape);t.position.y=.55;g.add(t);g.visible=false;scene.add(g);return g}
function build(){const T=THREE;
 for(const k of['tack','notack']){CAGE[k]=GEAR.cage(k);scene.add(CAGE[k].root)}
 // the skid they wait on: two long 4x6s with three across, the clamps lying flat on top, lever folded
 const tb=[];for(const z of[-.28,.28])tb.push(new T.BoxGeometry(1.5,.1,.14).translate(0,.05,z));for(const x of[-.55,0,.55])tb.push(new T.BoxGeometry(.14,.1,.9).translate(x,.15,0));
 SKIDM=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(tb),(typeof M!=='undefined'&&M.timber)||new T.MeshStandardMaterial({color:0x9b7a55,roughness:1}));
 SKIDM.position.set(SKID.x,0,SKID.z);SKIDM.rotation.y=.4;SKIDM.castShadow=SKIDM.receiveShadow=true;scene.add(SKIDM);
 SPW=GEAR.spacingWedge();HLW=GEAR.hiloWedge();JKW=GEAR.jackWedge();for(const w of[SPW,HLW,JKW]){w.visible=false;scene.add(w)}
 HAMS.drill=GEAR.drillHammer();HAMS.peen=GEAR.ballPeen();HAMS.chip=GEAR.chipHammer();for(const k in HAMS){HAMS[k].visible=false;scene.add(HAMS[k])}
 // a bare rod stub, 1/8" x 3" (the point at the origin, along +y): the gap gauge
 STUB=new T.Mesh(new T.CylinderGeometry(.0016,.0016,.076,6).translate(0,.038,0),new T.MeshStandardMaterial({color:0x8f8a84,roughness:.6,metalness:.6}));STUB.visible=false;scene.add(STUB);
 // your gloves and sleeves (the same leather and coverall as the buffing job)
 const LE=pbr('brown_leather',[1.5,1.5],{color:0xe2c08a,roughness:1}),SL=pbr('denim_fabric_03',[2,3],{color:0x34466a,roughness:1}),TP=new T.MeshStandardMaterial({color:0xd8dde2,roughness:.3,metalness:.55});
 for(const s of['r','l']){GL[s]=glove(LE);SLV[s]=sleeve(SL,TP)}
 // sparks when a hammer finds the bevel instead of the wedge
 const sgm=new T.BufferGeometry();sgm.setAttribute('position',new T.BufferAttribute(SPP,3));sgm.setAttribute('color',new T.BufferAttribute(SPC,3));
 SPK=new T.LineSegments(sgm,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPK.frustumCulled=false;scene.add(SPK);
 for(let i=0;i<SPN;i++)SPS.push({p:V(0,0,0),v:V(0,0,0),life:1,max:0});
 ARROW=new T.Mesh(new T.ConeGeometry(.07,.16,16),new T.MeshBasicMaterial({color:0xff8a2a,fog:false}));ARROW.rotation.x=Math.PI;ARROW.visible=false;scene.add(ARROW);
 for(const k in CAGE)restOn(k,true);built=true}
function sparks(p,n){for(let k=0;k<n;k++){const s=SPS[(sparks.i=((sparks.i|0)+1)%SPN)];s.p.copy(p);s.v.set(Math.random()-.5,Math.random()*.8+.2,Math.random()-.5).normalize().multiplyScalar(1.5+Math.random()*2.5);s.life=0;s.max=.2+Math.random()*.35}}
function stepSparks(dt){for(let i=0;i<SPN;i++){const s=SPS[i],o=i*6;if(s.life>=s.max){SPP.fill(0,o,o+6);SPC.fill(0,o,o+6);continue}s.life+=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);
 const k=1-s.life/s.max,sp=s.v.length()||1,l=.02+sp*.012;SPP[o]=s.p.x;SPP[o+1]=s.p.y;SPP[o+2]=s.p.z;SPP[o+3]=s.p.x-s.v.x/sp*l;SPP[o+4]=s.p.y-s.v.y/sp*l;SPP[o+5]=s.p.z-s.v.z/sp*l;
 SPC[o]=6*k;SPC[o+1]=(2+2.5*k)*k;SPC[o+2]=(.4+1.5*k*k)*k;SPC[o+3]=2*k;SPC[o+4]=.5*k;SPC[o+5]=.05*k}
 SPK.geometry.attributes.position.needsUpdate=SPK.geometry.attributes.color.needsUpdate=true}
// ---------- captions: Kurt (and the rest) go through the crew's queue (play/crew_jobs.js), so they wait for Griff to finish
const say=(text,secs=3.5)=>{if(CP.on&&/^Kurt:/.test(text))return;const C=window.CREW_JOBS;if(C&&C.say)C.say(text,secs,{pri:1,ttl:5});else PLAY.say(text,secs)};
const sayOnce=(k,text,secs)=>{if(G.said[k])return;G.said[k]=1;say(text,secs)};
const wrong=k=>{G.wrong[k]=(G.wrong[k]||0)+1};
// ---------- the new joint: drawn in as the lever goes down, then sat where the hi-lo and gap put it (NEXTJ hangs in the sideboom's slings)
const JT={on:false,f:0,p0:V(0,0,0),q0:new THREE.Quaternion()};
const _m=new THREE.Matrix4(),_mi=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_v=V(0,0,0),_w=V(0,0,0),_u=V(0,0,0),_s=V(1,1,1),_o=new THREE.Object3D();
function startJoint(){const J=window.NEXTJ;if(!J)return;J.updateMatrixWorld(true);J.matrixWorld.decompose(JT.p0,JT.q0,_s);JT.on=true}
function jointVis(){const J=window.NEXTJ;if(!JT.on||!J||!J.parent)return;JT.f=G.shutDone||PLAY.job.tack||PLAY.job.bays?1:sm(G.lev);
 /* once it's tacked (or the bays are in) the weld holds the joint where the clamp set it: pulling the clamp used to slide it back out to where it
    hung, and in the welder role you ran the root across a 32 mm gap (Shad, 12 Dec: "welder never weld with that much gap") */
 const{c0,c1,s1}=gapCoef();
 // the end face tips so the gap round it is c0 + c1 cos + s1 sin (mm), and shifts by the hi-lo
 _q.setFromUnitVectors(_w.set(0,0,1),_v.set(s1/(1000*PR),c1/(1000*PR),1).normalize());
 const z0=window.NEXTJ_Z0||0,pT=_u.set(0,-PY,-z0).applyQuaternion(_q).add(_w.set(G.d.x/1000,PY+G.d.y/1000,-c0/1000));
 const p=_v.copy(JT.p0).lerp(pT,JT.f);_q2.copy(JT.q0).slerp(_q,JT.f);_m.compose(p,_q2,_s.set(1,1,1));
 J.parent.updateMatrixWorld(true);_m.premultiply(_mi.copy(J.parent.matrixWorld).invert());_m.decompose(J.position,J.quaternion,J.scale);J.updateMatrixWorld(true)}
// ---------- where things are on screen, and taps on the pipe
const scr=v=>{const p=_u.copy(v).project(cam);return{x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,z:p.z}};
const seam=(ph,r=PR,z=0)=>V(Math.sin(ph)*r,PY+Math.cos(ph)*r,z);
const jr=ph=>PR+(G.d.x*Math.sin(ph)+G.d.y*Math.cos(ph))/1000;// the new joint's surface there (it sits where the hi-lo puts it)
const RC=new THREE.Raycaster();
function hitPipe(x,y,r=PR){RC.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const o=RC.ray.origin,d=RC.ray.direction,oy=o.y-PY;
 const a=d.x*d.x+d.y*d.y,b=2*(o.x*d.x+oy*d.y),c=o.x*o.x+oy*oy-r*r,D=b*b-4*a*c;if(D<0||a<1e-9)return null;const t=(-b-Math.sqrt(D))/(2*a);return t>0?o.clone().addScaledVector(d,t):null}
const clockAt=h=>Math.atan2(h.x,h.y-PY);
// ---------- the clamps, every frame: on the skid, carried, held open in front of you, or on the joint (open, closed, locked)
function restPose(k){_o.position.set(SKID.x,0,SKID.z);_o.rotation.set(0,.4,0);_o.updateMatrix();const p=V(k==='tack'?-.37:.37,.287,0).applyMatrix4(_o.matrix);
 const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,.4,0)).multiply(_q2.setFromEuler(new THREE.Euler(-HP,0,0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,k==='tack'?HP:-HP)));return{p,q}}
function restOn(k,now){const c=CAGE[k],r=restPose(k);c.root.position.copy(r.p);c.root.quaternion.copy(r.q);c.set(0,1);c.root.updateMatrixWorld(true)}
const curPose=()=>({p:CL.position.clone(),q:CL.quaternion.clone()});
function clampVis(dt){if(!CL){for(const k in CAGE)restOn(k);return}for(const k in CAGE)if(CAGE[k]!==CG)restOn(k);
 // open on its pin while it's held up to the joint; on the joint it's shut, the lever where your thumb left it
 const aim=G.on&&G.job==='hang'&&G.ph==='aim'&&!G.placed,wantO=aim?1:G.placed&&G.ph==='off'?.12:0,/* let go: the halves sag open a touch on the pin */wantL=aim?0:G.placed?G.lev:1;
 G.open+=(wantO-G.open)*(1-Math.exp(-dt*7));G.levV=(G.levV??wantL)+(wantL-(G.levV??wantL))*(1-Math.exp(-dt*(G.placed?25:6)));CG.set(G.open,G.levV);
 if(G.placed){CL.position.set(0,PY,G.hz);CL.quaternion.identity()}
 else if(aim){CL.position.copy(cam.localToWorld(_v.set(.16,-.26,-.62)));CL.quaternion.identity()}// held up in front of you, open
 else if(G.carry){const cH=CP.on&&window.CREWHAND&&CREWHAND.H(),yw=cH?cH.root.rotation.y-Math.PI:S.yaw,X=cH?cH.root.position.x:S.x,Z=cH?cH.root.position.z:S.z;/* your helper carries it in the welder role */
  const f=_v.set(-Math.sin(yw),0,-Math.cos(yw)),r=_w.set(-Math.cos(yw),0,Math.sin(yw));// by a carry handle in your right hand, low at your side
  CL.position.set(X-r.x*.42+f.x*.1,.6,Z-r.z*.42+f.z*.1);_m.makeBasis(f,_u.set(0,1,0),_s.copy(r).negate());CL.quaternion.setFromRotationMatrix(_m);CL.rotateZ(-HP);_s.set(1,1,1)}
 else{const r=restPose(CG===CAGE.notack?'notack':'tack');CL.position.copy(r.p);CL.quaternion.copy(r.q)}
 if(G.anim){const a=G.anim;a.t+=dt;const f=ease(Math.min(1,a.t/a.dur));CL.position.lerpVectors(a.p0,CL.position.clone(),f);CL.quaternion.copy(a.q0).slerp(_q.copy(CL.quaternion),f);if(a.t>=a.dur)G.anim=null}
 CL.updateMatrixWorld(true)}
const cageW=v=>CL.localToWorld(v.clone());
// the lever: its pivot and its grip end, in the world, for a lever position l (0 up .. 1 locked)
function leverEnd(l){const sp=CG.spots(),A=sp.leverPivot,bd=(95-110*l)*Math.PI/180;return cageW(V(A.x+Math.cos(bd)*.55,A.y+Math.sin(bd)*.55,0))}
// ---------- your hands: gloves on whatever you're holding, sleeves running off the bottom of the screen
const _a=V(0,0,0);
function setGlove(sd,on,grip,axis){const g=GL[sd],sl=SLV[sd];g.visible=sl.visible=!!on;if(!on)return;
 const anc=cam.localToWorld(_a.set(sd==='r'?.26:-.26,-.55,-.18)),x=grip.clone().sub(anc).normalize(),y=axis.clone().addScaledVector(x,-axis.dot(x));
 if(y.lengthSq()<1e-6)y.set(0,1,0).addScaledVector(x,-x.y);y.normalize();const z=V(0,0,0).crossVectors(x,y);_m.makeBasis(x,y,z);g.quaternion.setFromRotationMatrix(_m);
 g.position.copy(grip).addScaledVector(x,-.035).addScaledVector(z,-.03);g.updateMatrixWorld(true);
 const from=g.position.clone().addScaledVector(x,-.12),d=anc.clone().sub(from),L=Math.min(.22,d.length());sl.position.copy(from);sl.scale.set(1,L,1);sl.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
const tool=()=>PLAY.strip&&PLAY.strip.on?PLAY.strip.sel:null,isHam=k=>k==='drill'||k==='peen'||k==='chip';
function handsVis(dt){const on=G.on&&G.glide>.05,ph=G.ph;let r=null,ra=null,l=null,la=null;for(const k in HAMS)HAMS[k].visible=false;STUB.visible=false;
 if(on&&G.job==='hang'&&CL&&ph==='aim'){const sp=CG.spots(),bz=V(0,0,1).applyQuaternion(CL.quaternion);r=cageW(sp.handleR);l=cageW(sp.handleL);ra=la=bz}
 else if(on&&(ph==='shut'||ph==='lift')&&CL){const sp=CG.spots();r=leverEnd(G.lev);ra=r.clone().sub(cageW(sp.leverPivot)).normalize();l=cageW(sp.handleR);la=V(0,0,1)}
 else if(on&&(ph==='stub'||ph==='check')){const a=ph==='check'?CK.ph:G.stub.ph,k=gapKind(gapAt(a)),dep=k==='tight'?-.0012:k==='good'?.004:.006+.0015*Math.sin(G.t*40),rad=V(Math.sin(a),Math.cos(a),0);
  const tip=seam(a,PR-dep),toC=cam.position.clone().sub(tip).normalize(),ax=rad.clone().multiplyScalar(1.2).add(toC).normalize();
  STUB.visible=true;STUB.position.copy(tip);STUB.quaternion.setFromUnitVectors(V(0,1,0),ax);if(ph==='stub'){r=tip.clone().addScaledVector(ax,.07);ra=V(0,0,1)}}/* checking: just the stub in the gap (a glove there hides the joint) */
 else if(on&&(G.job==='fit'||G.job==='hilo'||ph==='wout')&&ph!=='fin'){const k=tool();
  if(isHam(k)){const H=hammerVis(dt,k);r=H.localToWorld(V(0,-H.userData.grip,0));ra=V(0,-1,0).applyQuaternion(H.quaternion)}
  else if(k==='jack'&&G.hw&&G.hw.k==='jack'&&JKW.visible){const hb=jackHub();r=hb.clone().add(V(.05,0,0).applyQuaternion(JKW.quaternion).applyAxisAngle(V(Math.sin(G.hw.a),Math.cos(G.hw.a),0),(G.hw.dep-(G.hw.back||0))/KH*TAU));ra=r.clone().sub(hb).normalize()}}
 setGlove('r',r,r,ra||V(0,1,0));setGlove('l',l,l,la||V(0,1,0))}
// the spacing wedge (or the wrong one) sits in the gap at its slot, sinking as it's driven, and comes out when it's knocked; the hi-lo wedge
// and the jack screw lie along the pipe under the joint-side ring at their clock, point toward the joint
function wedgeVis(){SPW.visible=HLW.visible=JKW.visible=false;
 if(G.wAt!=null&&G.pull<1){const W=G.wk==='hilo'?HLW:SPW,a=G.wAt,ins=.006+Math.min(.028,G.w*(G.wk==='hilo'?.018:.011))-G.pull*.12;
  W.visible=true;W.scale.set(1,1,1);W.position.copy(seam(a,PR-ins+.004));W.rotation.set(0,0,-a);W.updateMatrixWorld(true)}
 if(G.hw){const a=G.hw.a,t=V(Math.cos(a),-Math.sin(a),0),rd=V(Math.sin(a),Math.cos(a),0),Z=V(0,0,1);
  if(G.hw.k==='jack'){// standing on its bracket, hooked round the joint-side ring; the foot rides the joint's surface
   _m.makeBasis(t,rd,Z);JKW.quaternion.setFromRotationMatrix(_m);JKW.position.set(0,PY,G.hz+ZJ-.016).addScaledVector(rd,PR);JKW.pose(jackExt(),(G.hw.dep-(G.hw.back||0))/KH*TAU);JKW.visible=true;JKW.updateMatrixWorld(true)}
  else{// lying on the joint, point toward the gap, slid in under the ring as it's driven (thickened to fill the space under the ring)
   _m.makeBasis(t,Z.clone().negate(),rd);HLW.quaternion.setFromRotationMatrix(_m);HLW.scale.set(1,1,1.8);
   HLW.position.set(0,PY,G.hz+ZJ+.03+Math.min(.024,G.hw.dep*.008)-(G.hw.out||0)*.2).addScaledVector(rd,jr(a)+.0004);HLW.visible=true;HLW.updateMatrixWorld(true)}}}
const wTarget=()=>{if((G.job==='fit')&&G.wAt!=null&&G.pull<1){const W=G.wk==='hilo'?HLW:SPW;return{W,head:W.localToWorld(V(0,W.userData.len-.004,0)),inn:W.localToWorld(V(0,W.userData.len*.45,0)),dir:V(0,1,0).applyQuaternion(W.quaternion)}}
 if((G.job==='hilo'||G.ph==='wout')&&G.hw&&G.hw.k==='hilo'){const W=HLW;return{W,head:W.localToWorld(V(0,W.userData.len-.004,0)),inn:W.localToWorld(V(0,W.userData.len*.45,0)),dir:V(0,1,0).applyQuaternion(W.quaternion)}}return null};
// the hammer in your hand rests up and back from what it's going to hit and swings onto it
function hammerVis(dt,k){const H=HAMS[k];H.visible=true;let tgt,dir;const w=wTarget();
 if(w){tgt=w.head;dir=w.dir}else{tgt=cam.localToWorld(V(.14,-.12,-.42));dir=V(0,1,0)}
 const h=G.ham;let lift=w?.06:0,side=0;if(h){h.t+=dt;const f=h.t/.2;if(f>=1)G.ham=null;else{const kk=f<.45?f/.45:1-(f-.45)/.55;lift*=1-kk;if(h.kind==='side')side=kk*.05;if(h.at){tgt=h.at.clone().lerp(tgt,1-kk);}}}
 let hand;if(hiV()&&w)hand=V(Math.sin(G.hw.a),Math.cos(G.hw.a),0).multiplyScalar(.8).add(V(0,0,-.5));// up off the pipe and back toward you
 else if(h&&h.at&&!w){const r=V(h.at.x,h.at.y-PY,0).normalize();dir=r;hand=r.clone().multiplyScalar(.7).add(V(0,0,-.6))}
 else hand=V(dir.y,-dir.x,0).multiplyScalar(.75).add(V(0,0,.66));// to the side and back toward you
 hand.addScaledVector(dir,-hand.dot(dir));if(hand.lengthSq()<1e-6)hand.set(1,0,0);hand.normalize();
 const x=dir.clone().negate(),y=hand.clone().negate(),z=V(0,0,0).crossVectors(x,y).normalize();y.crossVectors(z,x);// the face (+x) toward what it hits, the handle (-y) toward your hand
 _m.makeBasis(x,y,z);H.quaternion.setFromRotationMatrix(_m);H.position.copy(tgt).addScaledVector(dir,H.userData.face.x+lift).addScaledVector(z,side).addScaledVector(y,-lift*.6-(hiV()&&w?.01:0));H.updateMatrixWorld(true);return H}
// ---------- the jobs
function nearEnd(){return S.x>.2&&S.x<2.6&&S.z>-1.3&&S.z<1.6}
function nearSkid(){return Math.hypot(S.x-SKID.x,S.z-SKID.z)<1.2}
function enter(job){if(G.on&&G.job===job&&G.dir>0)return;G.job=job;G.on=true;G.dir=1;G.endT=0;G.glide=0;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);PLAY.tool=TOOL;PT.id=null;
 if(G.t0[job]==null){G.t0[job]=G.t;if(job==='hilo')G.hard=0}// hard blows count per job
 if(job==='pick'){G.ph='pick';sayOnce('which',"Kurt: Flat bars is the tack clamp: Griff tacks 'er, you pull it, then the root. Humped bars is the no-tack: he roots it between the bars with it on, you pull it, then he finishes the root. Your call.",6)}
 else if(job==='hang'){G.ph='aim';G.carry=false}
 else if(job==='fit'){if(!G.inited)initFit();if(!JT.on)startJoint();G.ph=!G.shutDone?'shut':G.pulling?'pull':G.wAt==null?'wedge':'hammer';
  if(!G.shutDone)sayOnce('shut',"Kurt: Now pull that lever down. All the way, past centre, till she snaps.",4);else introGap();
  if(G.shutDone)PLAY.strip.show(null,picked)}
 else if(job==='hilo'){G.ph='hilo';PLAY.strip.show(G.hw?G.hw.k:null,picked);const w=worst(),hs=highest();sayOnce('hiloin',`Kurt: ${w.w.toFixed(1)} mil of hi-lo, high at ${clockOf(hs.at)}. Hi-lo wedge or the jack on the high side, under the ring.`,5)}
 else if(job==='check'){G.ph='check';sayOnce('ckin',"Helper: She's gapped and clamped, Griff. Have a look.",3.5)}
 else if(job==='unclamp'){G.ph=G.hw?'wout':'lift';if(G.hw)PLAY.strip.show(G.hw.k==='jack'?'jack':'drill',picked);G.rel=false;
  sayOnce('unin',G.hw?(G.hw.k==='jack'?"Kurt: Back the jack off first. Thumb round the other way.":"Kurt: Knock that hi-lo wedge out first. Hit it across the head."):"Kurt: Push the lever up. All the way.",4)}
 if(job!=='pick'){S.x=.8;S.z=.6;S.yaw=Math.atan2(.8,.6)}if(PLAY.me)PLAY.me.root.visible=false;// your body steps aside: the view is your hands
 $('camb').style.display='none';$('tback').style.display='block';$('tdone').style.display='none'}
function leave(){if(!G.on)return;G.dir=-1;G.glide=Math.min(G.glide,1);PT.id=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent='Done';showUI(false);PLAY.strip&&PLAY.strip.hide()}
function endTool(){PLAY.tool=null;G.on=false;if(PLAY.me)PLAY.me.root.visible=true;$('camb').style.display='';for(const s of['r','l'])setGlove(s,null);for(const k in HAMS)HAMS[k].visible=false;STUB.visible=false}
// a tool off the strip: what it means here
function picked(k){if(G.job==='fit'&&(G.ph==='wedge'||G.ph==='hammer')){if(k==='jack')sayOnce('jackgap',"Kurt: Jack screw's for hi-lo, bud. Spacing wedge for the gap.",3.5);
  else if(k==='chip')sayOnce('chipgap',"Kurt: That's your chipping hammer. Grab the 4-pounder for wedges.",3.5)}
 if(G.job==='hilo'){if(k==='spacing'){wrong('spacingHilo');sayOnce('sphilo',"Kurt: A spacing wedge'll just slip out under the ring. Hi-lo wedge or the jack.",4)}
  else if(k==='chip')sayOnce('chiphilo',"Kurt: Chipping hammer's for slag. Use the 4-pounder.",3.5)}}
// --- hang: pick a clamp, carry it, set it over the joint
function pick(k){G.kind=k;CG=CAGE[k];CL=CG.root;G.carry=true;G.placed=false;G.open=0;SND.rattle();PLAY.job.clampKind=k;PLAY.clampJobs&&PLAY.clampJobs(k);
 sayOnce('lift',`Kurt: ${k==='notack'?"No-tack it is":"Tack clamp, good"}. She's for lining up only, mind. Never lift pipe with her.`,4);
 if(G.on&&G.job==='pick'){G.endT=.9;G.ph='picked'}}
function place(z){G.anim={t:0,dur:.55,...curPoseAnim()};G.placed=true;G.carry=false;G.tries++;SND.rattle();G.lev=0;
 if(Math.abs(z)<=CENTRE){G.hz=0;G.ph='set';G.setT=0;sayOnce('set',"Kurt: That's got a ring on each end. Now lock 'er.",3)}
 else{G.hz=cl(z,-.25,.3);G.ph='aim2';say("Kurt: Centre it on the joint, bud. One ring on each pipe, the gap in the middle.",4)}}
const curPoseAnim=()=>({p0:CL.position.clone(),q0:CL.quaternion.clone()});
function finishHang(){const r={kind:G.kind,time:Math.round(G.t-G.t0.hang),tries:G.tries};
 r.line=G.tries>1?"Kurt: She's on. Right over the joint first go next time.":`Kurt: That's on. ${G.kind==='notack'?"No-tack":"Tack clamp"}, centred. Good.`;
 PLAY.job.hang=r;say(r.line,3.5);G.ph='done';G.endT=1.2}
// --- fit: the lever, then the gap
function leverTo(){const sp=CG.spots(),P=scr(cageW(sp.leverPivot)),U=scr(leverEnd(0)),D=scr(leverEnd(1));if(Math.hypot(PT.x-P.x,PT.y-P.y)<16)return;
 const a=Math.atan2(PT.x-P.x,-(PT.y-P.y)),aU=Math.atan2(U.x-P.x,-(U.y-P.y)),aD=Math.atan2(D.x-P.x,-(D.y-P.y)),span=wrapA(aD-aU)||1;leverBy(cl(wrapA(a-aU)/span,0,1)-G.lev)}
function leverBy(d){if(G.shutDone)return;const before=G.lev;G.lev=cl(G.lev+d,0,1);if(Math.floor(G.lev*6)!==Math.floor(before*6))SND.click(1+G.lev);
 if(G.lev>=.96)lockIt()}
function lockIt(){G.lev=1;G.shutDone=true;G.biteT=.9;SND.bite();// over centre: the pads squeeze both ends round and pull them most of the way into line
 G.d.x*=.5;G.d.y*=.5;G.ov.a*=.5;say("Kurt: That's got 'er. Pulled 'er round. Gap next.",3)}
function introGap(){if(G.wAt!=null)return;const tt=G.gp.t;sayOnce('gapin',`Kurt: Tight at ${clockOf(tt)}, open at ${clockOf(tt+Math.PI)}. Spacing wedge where she's tight. ${gapName()} gap.`,4.5)}
function setWedge(ph,k){if(k==='jack'){wrong('jackGap');say("Kurt: A jack screw won't go in the gap, bud. Spacing wedge.",3.5);return}
 const a=gapSlot(ph);if(G.wAt!=null&&Math.abs(wrapA(a-G.wAt))<.01&&G.wk===k)return;const moved=G.wAt!=null;G.wAt=a;G.wk=k;G.w=0;G.pull=0;G.overSaid=false;G.ph='hammer';SND.back(.4);
 if(k==='hilo'){wrong('hiloGap')}
 if(Math.abs(wrapA(a-tightest().at))>Math.PI/3)say("Kurt: That's the open side. Set it where she's tight.",3.5);else if(!moved)say("Kurt: Good. Now give 'er a few taps. 4-pounder to drive it, ball-peen to trim.",3.5)}
function blow(kind,s,at){const k=tool()||'drill',m=HK[k]??1;G.ham={t:0,kind,at:at||null};const a=G.wAt;
 if(kind==='drive'){let dw=(.08+.32*s)*m;if(k==='drill'&&s>.85){dw+=.3;G.hard++;sayOnce('hard',"Kurt: Easy! Tap 'er, don't kill 'er.",3)}G.w=Math.min(3.2,G.w+dw);G.blows++;const g=gapAt(a);(g<GLO()+.1?SND.tink:SND.thunk)(s);
  if(G.wk==='hilo'&&!G.said.hilogap){G.said.hilogap=1;say("Kurt: That's a hi-lo wedge, bud! Way too fat for the gap. You've blown 'er wide open.",4.5)}
  else if(g>GHI()&&!G.overSaid){G.overSaid=true;say("Kurt: Whoa, too much. Tap it from the side to back it off.",3.5)}}
 else if(kind==='side'){G.w=Math.max(0,G.w-(.1+.25*s)*Math.max(m,.4));G.blows++;SND.back(s);if(gapAt(a)<=GHI())G.overSaid=false}
 else if(kind==='bevel'){G.misses++;SND.clang();if(at)sparks(at,18+s*14|0);say("Kurt: Watch the bevel! Hit the wedge.",3);window.DYLAN&&DYLAN.strike('hammer')}}
function startStub(){G.ph='stub';G.stub.seen.fill(null);G.stub.ph=G.wAt!=null?G.wAt:HP;G.stub.last=-1}
function stubRead(){const s=G.stub,k=((Math.round(s.ph/(TAU/12))%12)+12)%12;if(Math.abs(wrapA(s.ph-k*TAU/12))>.2)return;if(s.seen[k])return;
 const kind=gapKind(gapAt(k*TAU/12));s.seen[k]=kind;SND.stub(kind);
 if(s.seen.every(Boolean)){const list=w=>s.seen.map((v,i)=>v===w?(i||12):0).filter(Boolean),tight=list('tight'),loose=list('loose'),cs=a=>a.slice(0,3).join(' and ');
  if(!tight.length&&!loose.length){G.ph='pull';say("Kurt: Gap's good all round. Knock that wedge out: hit it across.",3.5);return}
  G.stubFails++;say(`Kurt: ${tight.length?'Tight at '+cs(tight):''}${tight.length&&loose.length?', loose at ':loose.length?'Loose at ':''}${loose.length?cs(loose):''}. ${loose.length&&!tight.length?'Back that wedge off a touch.':"Give 'er another tap."}`,4);G.ph='hammer'}}
function knockOut(s){if(G.pulling)return;G.pulling=true;G.pull=0;SND.back(s);G.ham={t:0,kind:'side',at:null}}
function finishFit(){const r={kind:G.kind,target:gapT(),byClock:by12(gapAt),blows:G.blows,misses:G.misses,hard:G.hard,wedge:G.wk,wedgeAt:clockOf(G.wAt),time:Math.round(G.t-G.t0.fit)};
 G.baked.push({a:G.wAt,w:G.w*(G.wk==='hilo'?2.6:1),k:G.wk});G.wAt=null;G.w=0;G.pull=0;G.pulling=false;// it's out: the locked clamp holds the gap it set
 const bad=r.byClock.some(g=>gapKind(g)!=='good');r.line=bad?"Kurt: Gap's off in spots. Griff'll have something to say.":G.misses?`Kurt: Locked, ${gapName()} gap all round. Watch where that hammer lands, though.`:`Kurt: Locked, ${gapName()} gap all round.`;
 PLAY.job.fit=r;say(r.line,4);G.ph='fin';G.endT=2.2}
// --- hilo: the hi-lo wedge, the jack screw, the hammer on the pipe
function setHw(k,ph){const a=slotOf(ph);if(G.hw&&G.hw.k===k&&Math.abs(wrapA(G.hw.a-a))<.01)return;G.hw={k,a,dep:0};SND.back(.4);
 if(hiloAt(a)<-.3)say("Kurt: That's your low side, bud. She's high across from there.",3.5);
 else say(k==='jack'?"Kurt: Jack's seated. Run 'er in: circle the handle.":"Kurt: That's the spot. Drive 'er under. 4-pounder, then trim with the ball-peen.",3.5)}
function push(a,mm){const before=hiloAt(a);G.d.x-=mm*Math.sin(a);G.d.y-=mm*Math.cos(a);const m=Math.hypot(G.d.x,G.d.y);if(m>6){G.d.x*=6/m;G.d.y*=6/m}
 if(mm>0&&before<-.3){wrong('lowSide');sayOnce('low'+clockOf(a),"Kurt: Other side. That's your low side; you're making it worse.",3.5)}
 if(mm>0&&before>.2&&hiloAt(a)<-.6)sayOnce('past'+clockOf(a),"Kurt: Too much! You've pushed 'er past. She's low there now.",3.5)}
function hiBlow(kind,s){const k=tool(),m=HK[k]??1,a=G.hw.a;G.ham={t:0,kind,at:null};G.hiBlows++;
 if(kind==='drive'){let mm=(.25+.6*s)*m;if(k==='drill'&&s>.85){mm+=.6;G.hard++;jolt(a);sayOnce('hardhi',"Kurt: Easy on 'er!",2.5)}G.hw.dep+=mm;push(a,mm);(Math.abs(hiloAt(a))<.6?SND.thunk:SND.tink)(s)}
 else{const mm=Math.min(G.hw.dep,(.2+.3*s)*Math.max(m,.4));G.hw.dep-=mm;push(a,-mm);SND.back(s)}}
function tapLine(at,s){const k=tool(),m=HK[k]??1,a=clockAt(at);let mm=(.3+.7*s)*m;if(k==='drill'&&s>.85){mm+=.5;G.hard++;jolt(a)}G.hiBlows++;G.ham={t:0,kind:'drive',at};SND.thud(s);push(a,mm);
 sayOnce('tapline',"Kurt: That's it, knock 'er into line. Easy blows.",3)}
function jolt(a){G.baked.push({a,w:-.5,k:'jolt'})}// a hard blow with the 4-pounder knocks the gap tight there: Griff will find it
function jackBy(turn){if(!G.hw||G.hw.k!=='jack')return;const mm=Math.max(-G.hw.dep,KH*turn);if(Math.abs(mm)<1e-5)return;G.hw.dep+=mm;push(G.hw.a,mm);G.turns+=Math.abs(turn);
 if(Math.floor(G.hw.dep*4)!==Math.floor((G.hw.dep-mm)*4))SND.click(0)}
function finishHilo(){const w=worst(),ok=w.w<HOK;
 const line=ok?"Kurt: Hi-lo's good. Under a sixteenth all the way round. Leave that wedge in till the clamp comes off.":`Kurt: ${w.w.toFixed(1)} mil of hi-lo at ${clockOf(w.at)}. It'll pass, but Griff'll feel it in the root.`;
 PLAY.job.hilo={hilo:by12(ph=>Math.abs(hiloAt(ph))),worst:+w.w.toFixed(1),at:clockOf(w.at),wedge:G.hw?G.hw.k:null,wedgeAt:G.hw?clockHalf(G.hw.a):null,blows:G.hiBlows,turns:+G.turns.toFixed(1),
  hard:G.hard,wrong:Object.assign({},G.wrong),line,time:Math.round(G.t-(G.t0.hilo||0))};
 say(line,4.5);G.ph='fin';G.endT=2.2;G.needClampUp=true}
// --- unclamp: the wedge out, the lever up, the clamp off and back on the skid
function knockHw(s){if(!G.hw||G.hw.out)return;G.hw.out=.001;SND.back(s);G.ham={t:0,kind:'side',at:null}}
function jackOut(turn){if(!G.hw||G.hw.k!=='jack'||G.hw.out)return;if(turn>0){sayOnce('jackway',"Kurt: Other way, bud. Anticlockwise backs it off.",3);return}
 const b0=G.hw.back||0;G.hw.back=Math.min(G.hw.dep+1,b0-turn*KH);G.turns+=Math.abs(turn);if(Math.floor(G.hw.back*4)!==Math.floor(b0*4))SND.click(0);if(G.hw.back>=G.hw.dep+KH)G.hw.out=.001}/* one turn past where it bore: it's free */
function wedgeGone(){G.hw=null;G.ph='lift';PLAY.strip.hide();say("Kurt: That's out. Now push the lever up till she lets go.",3.5)}
function leverUp(){const sp=CG.spots(),P=scr(cageW(sp.leverPivot)),U=scr(leverEnd(0)),D=scr(leverEnd(1));if(Math.hypot(PT.x-P.x,PT.y-P.y)<16)return;
 const a=Math.atan2(PT.x-P.x,-(PT.y-P.y)),aU=Math.atan2(U.x-P.x,-(U.y-P.y)),aD=Math.atan2(D.x-P.x,-(D.y-P.y)),span=wrapA(aD-aU)||1;liftTo(cl(wrapA(a-aU)/span,0,1))}
function liftTo(l){if(l>=G.lev)return;const b=G.lev;G.lev=l;if(Math.floor(l*6)!==Math.floor(b*6))SND.click(1+l);
 if(!G.rel&&l<.6){G.rel=true;SND.bite();G.shutDone=false}if(l<=.04){G.lev=0;G.ph='off';say("Kurt: She's loose. Lift 'er off.",3)}}
function liftOff(){if(G.ph!=='off')return;G.anim={t:0,dur:.6,...curPoseAnim()};G.placed=false;G.carry=true;SND.rattle();G.ph='carried';G.endT=.9;
 say("Kurt: Back on the skid with her.",3)}
function setDown(){if(!G.carry)return;G.anim={t:0,dur:.6,...curPoseAnim()};G.carry=false;SND.rattle();
 const line=CP.on?(PLAY.job.root?"Helper: Clamp's on the skid. I'll grind 'er.":"Helper: Clamp's on the skid. Root's all yours, Griff."):PLAY.job.root?"Kurt: Clamp's on the skid. Good work.":PLAY.welder()?"Kurt: Clamp's on the skid. Root's yours, bud.":"Kurt: Clamp's on the skid. She's all Griff's.";
 PLAY.job.unclamp={kind:G.kind,time:Math.round(G.t-(G.t0.unclamp??G.t)),line};say(line,3.5)}
function doneBtn(){if(G.ph==='check')ckPass();else if(G.ph==='hilo'&&worst().w<HMAX)finishHilo();else if(G.ph==='hammer'&&G.wAt!=null)startStub();else if(G.ph==='stub')G.ph='hammer'}
// ---------- Griff's check: once his amps are set he reads your fit-up at every clock before he strikes. Out the first time: he calls it and
// that job opens again (nothing after his amps till it's fixed). Out the second time: he welds it, and each bad clock goes into the root's
// faults (play/weld.js) and onto the end card. PLAY.job.fitup = {ok, checks, faults:[{clock, kind 'lof'|'bt'|'hilo', why}], card}
const CHK={n:0,on:false,t:0,done:false,reopen:[]};
const jobIx=n=>PLAY.JOBS.indexOf(n);
PLAY.wait=n=>!CHK.done&&jobIx(n)>jobIx('amps')&&(CHK.on||CHK.reopen.some(h=>!PLAY.job[h]));// play.js ready(): hold the welding till it's checked
PLAY.gapSeen=()=>{const J=window.NEXTJ;if(!J||!J.parent)return null;J.updateMatrixWorld(true);const z0=window.NEXTJ_Z0||0,o=[];
 for(let i=0;i<12;i++){const ph=i*TAU/12;o.push(+(-V(Math.sin(ph)*PR,PY+Math.cos(ph)*PR,z0).applyMatrix4(J.matrixWorld).z*1000).toFixed(2))}return o};
function fitBad(){const tight=[],loose=[],hl=[];for(let i=0;i<12;i++){const ph=i*TAU/12,c=i||12,k=gapKind(gapAt(ph));if(k==='tight')tight.push(c);else if(k==='loose')loose.push(c);if(Math.abs(hiloAt(ph))>=HOK)hl.push(c)}
 return{tight,loose,hl,bad:tight.length+loose.length+hl.length>0}}
const clist=a=>a.slice(0,3).join(' and ');
function checkStep(dt){if(CHK.done)return;
 if(!CHK.on){if(PLAY.job.amps&&PLAY.job.fit&&PLAY.job.hilo&&!PLAY.tool&&!G.on){CHK.on=true;CHK.t=0;say(CHK.n?"Griff: Let's see it again.":"Griff: Hang on. Let me look at your fit-up before I strike.",3)}return}
 CHK.t+=dt;if(CHK.t<3.5)return;CHK.on=false;const f=fitBad();
 if(!f.bad){CHK.done=true;PLAY.job.fitup={ok:true,checks:CHK.n+1,faults:[],card:CHK.n?'fixed after Griff sent you back':'Griff passed it first look'};
  say(CHK.n?"Griff: That's better. Now we weld.":`Griff: ${gapName()} gap, no hi-lo to speak of. That's a fit-up. Let's weld.`,3.5);return}
 /* Shad 12 Dec: "in real life a welder would never weld pipe with a gap that big": a bad fit-up goes back as often as it takes */
 const bits=[],card=[];if(f.tight.length){bits.push(`gap's tight at ${clist(f.tight)}`);card.push(`tight at ${clist(f.tight)}`)}
 if(f.loose.length){bits.push(`gap's wide open at ${clist(f.loose)}`);card.push(`open at ${clist(f.loose)}`)}if(f.hl.length){bits.push(`I've got hi-lo at ${clist(f.hl)}`);card.push(`hi-lo at ${clist(f.hl)}`)}
 const said=bits.join(', ').replace(/^./,c=>c.toUpperCase());
 CHK.n++;const re=[];if(f.tight.length||f.loose.length)re.push('fit');if(f.hl.length)re.push('hilo');CHK.reopen=re;for(const j of re)delete PLAY.job[j];
 const fix=re.length>1?'Fix the gap, then the hi-lo.':re[0]==='fit'?'Fix that gap.':'Take it out.';
 say(CHK.n===1?`Griff: Whoa. ${said}. ${fix} I'm not striking on that.`:`Griff: Still no good. ${said}. ${fix} Nobody welds a gap like that.`,5);
 if(CHK.n>=3&&window.DYLAN)DYLAN.strike('fitup')}
// ---------- the welder role: you check your helper's fit-up before you strike (Shad 12 Dec: walk up, check the fit-up, weld). A rod stub
// in the gap goes round under your thumb; the gauge reads the gap and the hi-lo at that clock, and each clock you've looked at goes green
// or red. Good, I'll strike passes it (a bad spot you passed goes into the root's faults, as Griff's own check does in the helper role);
// Fix it sends him back once: he works it with the hammer and you look again. Sending back a good one costs you the time.
const CK={ph:HP,seen:new Array(12).fill(null),n:0,wasted:false,fix:null};let CHAM=null;
function setFlaw(k){FL.k=null;if(!k)return;const c=[1,2,4,5,7,8,10,11][Math.random()*8|0],ph=c/12*TAU,base=k==='hilo'?hiloAt(ph):gapAt(ph);
 const want=k==='tight'?GLO()-.6:k==='open'?GHI()+.8:(base<0?-1:1)*(HOK+.8);FL.k=k;FL.ph=ph;FL.a=want-base}
const ckKind=ph=>Math.abs(hiloAt(ph))>=HOK?'hilo':gapKind(gapAt(ph));
function ckRead(){const i=((Math.round(CK.ph/TAU*12))%12+12)%12;CK.seen[i]=ckKind(i/12*TAU)}
function ckDrag(){const ph=CK.ph,a=scr(seam(ph-.06)),b=scr(seam(ph+.06)),tx=b.x-a.x,ty=b.y-a.y,L=Math.hypot(tx,ty)||1,mv=((PT.x-PT.lx)*tx+(PT.y-PT.ly)*ty)/L;
 PT.lx=PT.x;PT.ly=PT.y;CK.ph=wrapA(ph+cl(mv/L*.12,-.25,.25))}
function ckPass(){if(G.ph!=='check')return;const f=fitBad(),faults=[],card=[];
 if(f.tight.length||f.loose.length||f.hl.length){/* you missed it: your helper won't let you strike on that (Shad: a welder never welds a gap like that) */
  const bit=f.loose.length?`that's wide open at ${clist(f.loose)}`:f.tight.length?`that's tight at ${clist(f.tight)}`:`I left hi-lo at ${clist(f.hl)}`;
  CK.missed=(CK.missed||0)+1;ckFix(`Helper: Griff, ${bit}. I'm not letting you strike on that. Gimme a minute.`);window.DYLAN&&DYLAN.strike('fitmiss');return}for(const c of f.tight)faults.push({clock:c,kind:'lof',why:'tight gap'});
 for(const c of f.loose)faults.push({clock:c,kind:'bt',why:'open gap'});for(const c of f.hl)faults.push({clock:c,kind:'hilo',why:'hi-lo'});
 if(f.tight.length)card.push(`tight at ${clist(f.tight)}`);if(f.loose.length)card.push(`open at ${clist(f.loose)}`);if(f.hl.length)card.push(`hi-lo at ${clist(f.hl)}`);
 const bad=faults.length>0;PLAY.job.fitup={ok:!bad,checks:CK.n+1,faults,card:bad?'you passed it as it was: '+card.join(', '):CK.missed?'your helper caught what you missed':CK.wasted?'good, sent back for nothing':CK.n?'fixed after you sent it back':'good first look'};
 PLAY.job.check={ok:!bad,sentBack:CK.n,looked:CK.seen.filter(Boolean).length,wasted:CK.wasted,line:''};G.ph='done';leave();
 say(bad?'Helper: Your call, Griff.':CK.wasted?"Helper: Told you she was good.":'Helper: Hood down then. Let\'s burn some rod.',3)}
function ckFix(line){if(G.ph!=='check')return;CK.n++;if(!FL.k)CK.wasted=true;CK.fix={st:0,t:0,w:0,dur:FL.k?14:9,ph:FL.k?FL.ph:CK.ph,hits:0};G.ph='done';leave();
 say(line||(FL.k?"Helper: Ah fuck, yeah. I see it. Gimme a minute.":"Helper: That's good, Griff. ...Fine, I'll go over 'er again."),3.5)}
// him working it: he walks to the clock (over the pipe if it's on the far side), gets down to it and drives it with the hammer
function ckStep(dt){const F=CK.fix;if(!F)return;const CH=window.CREWHAND,H=CH&&CH.on()&&CH.H();F.t+=dt;if(!H){F.w+=dt;if(F.w>=F.dur)ckFixed();return}
 const ph=F.ph,sn=Math.sin(ph),s=Math.abs(sn)>.25?Math.sign(sn):(Math.sign(H.root.position.x)||1),pt=seam(ph,PR+.012),n=V(sn,Math.cos(ph),0);
 if(F.st===0){const x=s*Math.max(.5,Math.abs(pt.x)+.38),z=-.4;CH.to(x,z,Math.atan2(pt.x-x,pt.z-z));CH.job('check',"Your helper's fixing the fit-up.",()=>cl(F.w/F.dur,0,1));F.st=1;F.t=0;return}
 CH.look(pt);
 if(F.st===1){if(CH.there()&&F.t>.3){F.st=2;const lo=pt.y<PY-.04;H.setMode(lo?'crouch':'idle');H.lean&&H.lean(lo?.1:.3)}return}
 F.w+=dt;const cyc=(F.w%1)/1,up=cyc<.7?cyc/.7:1-(cyc-.7)/.3,hp=pt.clone().addScaledVector(n,.2+.16*up).add(V(0,.05*up,-.08));H.reach('r',hp);
 const k=Math.floor(F.w);if(k!==F.hits){F.hits=k;SND.thunk(.7)}
 swingHam(H,pt);
 if(F.w>=F.dur)ckFixed()}
// ---------- the welder role: your helper pulls the clamp (Shad 12 Dec: his jobs, while you wait). He knocks out the hi-lo wedge left in
// from the fit-up (or backs the jack off), pushes the lever up till she lets go, lifts it off, carries it to the skid and sets it down.
const CP={on:false,done:false,st:0,t:0,hits:0};
function cpStep(dt){const CH=window.CREWHAND;
 if(!CP.on){if(!CP.done&&built&&PLAY.welder()&&CH&&CH.on()&&PLAY.JOBS.includes('unclamp')&&PLAY.ready('unclamp')&&!PLAY.job.unclamp&&G.placed&&!G.on&&!PLAY.tool&&CL){
   CP.on=true;CP.st=0;CP.t=0;G.job='unclamp';G.ph=G.hw?'wout':'lift';G.rel=false;if(G.t0.unclamp==null)G.t0.unclamp=G.t;
   CH.job('unclamp',"Your helper's pulling the clamp.",()=>CP.st<=3?.15+.45*(1-G.lev):CP.st<6?.75:1);say(PLAY.job.bays?"Helper: Bays are in. I'll pull the clamp, Griff.":"Helper: Tacked. I'll pull the clamp, Griff.",3)}return}
 const H=CH.H();if(!H)return;CP.t+=dt;const sp=CG.spots(),piv=cageW(sp.leverPivot);
 if(CP.st===0){const s=Math.sign(H.root.position.x)||1,x=s*.6,z=-.36;CH.to(x,z,Math.atan2(piv.x-x,piv.z-z));CP.st=1;CP.t=0;return}
 if(CP.st===1){CH.look(piv);if(CH.there()&&CP.t>.3){CP.st=G.hw&&!G.hw.out?2:3;CP.t=0;CP.hits=0;H.setMode('idle');H.lean&&H.lean(.3)}return}
 if(CP.st===2){if(!G.hw){CP.st=3;CP.t=0;if(CHAM)CHAM.visible=false;return}const W=G.hw.k==='jack'?JKW:HLW,at=W.getWorldPosition(V(0,0,0));CH.look(at);
  if(G.hw.k==='jack'){if(JKW.visible)H.reach('r',jackHub());if(!G.hw.out)jackOut(-dt*2.2);return}
  const cyc=CP.t%.9/.9,up=cyc<.65?cyc/.65:1-(cyc-.65)/.35;H.reach('r',at.clone().add(V(Math.sign(at.x||1)*(.12+.14*up),.1+.12*up,-.05)));swingHam(H,at);
  const k=Math.floor(CP.t/.9);if(k!==CP.hits){CP.hits=k;SND.back(.6);if(k>=2&&!G.hw.out)knockHw(.6)}return}
 if(CHAM)CHAM.visible=false;
 if(CP.st===3){const e=leverEnd(G.lev);CH.look(e);H.reach('r',e);H.reach('l',cageW(sp.handleR));if(CP.t>.5)liftTo(G.lev-dt*.8);if(G.ph==='off'){CP.st=4;CP.t=0}return}
 if(CP.st===4){H.reach('r',cageW(sp.handleR));H.reach('l',cageW(sp.handleL));if(CP.t>.5){liftOff();CP.st=5;CP.t=0;H.lean&&H.lean(0)}return}
 H.reach('r',cageW(sp.handleR));H.reach('l',null);
 if(CP.st===5&&CP.t>.6){CH.to(SKID.x,SKID.z-.55,0);CP.st=6;CP.t=0;return}
 if(CP.st===6&&CH.there()&&CP.t>.3){setDown();H.reach('r',null);CP.on=false;CP.done=true;CH.done('unclamp');CH.to(.8,-1.05,Math.atan2(.1-.8,1.05))}}
// the hammer in his hand: from his glove to what he's hitting
function swingHam(H,at){if(!CHAM)return;const hand=H.bones.hand_r.getWorldPosition(V(0,0,0)),d=at.clone().sub(hand),L=d.length()||1;d.multiplyScalar(1/L);
 CHAM.position.copy(hand).addScaledVector(d,Math.min(L,CHAM.userData.grip||.25));CHAM.quaternion.setFromUnitVectors(V(0,-1,0),d.clone().negate());CHAM.visible=true;CHAM.updateMatrixWorld(true)}
function ckFixed(){const CH=window.CREWHAND,H=CH&&CH.on()&&CH.H();CK.fix=null;FL.k=null;CK.seen.fill(null);G.ph='check';if(CHAM)CHAM.visible=false;
 {const f=fitBad();if(f.tight.length||f.loose.length){G.gp.gm=gapT();G.gp.ga=0}if(f.hl.length){G.d.x=G.d.y=0;G.ov.a=Math.min(G.ov.a,HOK*.4)}}/* he hammers the lot right */
 if(H){H.reach('r',null);H.lean&&H.lean(0);H.setMode('idle');CH.done('check');CH.to(.8,-1.05,Math.atan2(.1-.8,1.05))}
 say(CK.wasted?"Helper: Same as she was. Have another look, Griff.":"Helper: Try 'er now, Griff.",3.5)}
// ---------- the camera: close on your hands at the clamp; for the wedges and the stub it swings round the joint to where you're working
const LO=new THREE.PerspectiveCamera(),g0={p:V(0,0,0),q:new THREE.Quaternion()},g1={p:V(0,0,0),q:new THREE.Quaternion()};
const portrait=()=>innerWidth<innerHeight;
// where the camera sits for the work at the joint: off = how far round from the work (radians), r = out from the axis, z = along the pipe
const hiV=()=>G.job==='hilo'||G.ph==='wout';
const CAM={lift:[{p:[.35,1.0,1.4],l:[.25,.15,0]},{p:[.55,.9,1.3],l:[.25,.1,-.02]}],gap:{off:.6,r:[.75,.6],z:[.3,.25],la:.2,lz:0},hilo:{off:.9,r:[.6,.5],z:[-.7,-.6],la:.1,lz:-.2}},hi_=hiV;
function focus(){if(G.ph==='check')return CK.ph;if(G.ph==='wout'&&G.hw)return G.hw.a;if(G.ph==='hilo')return G.hw?G.hw.a:highest().at;if(G.ph==='stub')return G.stub.ph;if(G.wAt!=null)return G.wAt;return tightest().at}
function camTarget(dt){const P=portrait();
 if(G.job==='pick'){// over the skid: upright, looking down its length (one clamp above the other); sideways, across it (side by side)
  const u=V(Math.cos(.4),0,-Math.sin(.4)),v=V(Math.sin(.4),0,Math.cos(.4));
  if(P)g1.p.set(SKID.x,1.8,SKID.z).addScaledVector(u,-.35).addScaledVector(v,-.2);else g1.p.set(SKID.x,1.45,SKID.z).addScaledVector(v,-.8);
  LO.position.copy(g1.p);LO.lookAt(SKID.x,.25,SKID.z)}
 else if(G.ph==='lift'||G.ph==='off'||G.ph==='carried'){const c=CAM.lift[P?0:1];g1.p.set(c.p[0],PY+c.p[1],c.p[2]);LO.position.copy(g1.p);LO.lookAt(c.l[0],PY+c.l[1],c.l[2])}/* the locked lever lies out to the side: back off so its grip is on screen */
 else if(G.job==='hang'||G.ph==='shut'||(G.job==='fit'&&G.biteT>0)){g1.p.set(P?.82:.78,PY+(P?.7:.68),P?1.0:.92);LO.position.copy(g1.p);LO.lookAt(.1,PY+(P?PR*.6:PR+.08),-.02)}/* the whole lever and its swing on screen */
 else{// over the pipe at the clock you're working, looking back along it at the joint: the wedge and hammer show side-on. For the hi-lo it's
  // from the new joint's side, where the wedge goes under the ring
  const C=CAM[hi_()?'hilo':'gap'],fo=focus(),hi=hi_(),off=/hilo|hammer|stub|pull/.test(G.ph)?(wrapA(fo)>0?-C.off:C.off):0;
  G.camPh+=wrapA((G.ph==='check'?wrapA(fo):cl(wrapA(fo+off),-1.2,1.75))-G.camPh)*(1-Math.exp(-dt*3));const a=G.camPh,r=P?C.r[0]:C.r[1],sa=Math.sin(a),ca=Math.cos(a),la=G.ph==='hammer'?PR+C.la:PR*.95;
  g1.p.set(sa*r,Math.max(.4,PY+ca*r),P?C.z[0]:C.z[1]);/* the gap: low enough to see between the rings */LO.position.copy(g1.p);G.lookPh=(G.lookPh??fo)+wrapA(fo-(G.lookPh??fo))*(1-Math.exp(-dt*4));LO.lookAt(Math.sin(G.lookPh)*la,PY+Math.cos(G.lookPh)*la,C.lz)}
 g1.q.copy(LO.quaternion)}
const PT={id:null,x0:0,y0:0,x:0,y:0,t0:0,rx:0,ry:0,rh:null,lx:0,ly:0,moved:0};
// your thumb going round the part on screen (the jack screw's T-handle): the angle round it, not the heading of your swipe. Clockwise = in.
const jackExt=()=>PR-jr(G.hw.a)-(G.hw.back||0)/1000,jackHub=()=>JKW.localToWorld(V(0,JKW.userData.hub-jackExt(),0));
function hubOf(){if((G.ph==='hilo'||G.ph==='wout')&&G.hw&&G.hw.k==='jack'&&JKW.visible)return jackHub();return null}
function around(){const h=hubOf();if(!h)return circle();const c=scr(h),dx=PT.x-c.x,dy=PT.y-c.y;if(Math.hypot(dx,dy)<12){PT.ha=null;return 0}
 const a=Math.atan2(dx,-dy);const d=PT.ha==null?0:wrapA(a-PT.ha);PT.ha=a;return d/TAU}
function circle(){const dx=PT.x-PT.rx,dy=PT.ry-PT.y;if(Math.hypot(dx,dy)<6)return 0;PT.rx=PT.x;PT.ry=PT.y;const h=Math.atan2(dx,dy);let turn=0;
 if(PT.rh!=null){const dh=wrapA(h-PT.rh);if(Math.abs(dh)<1.3)turn=dh/TAU}PT.rh=h;return turn}
function pickAt(x,y){let best=null,bd=Math.max(90,innerHeight*.2);for(const k in CAGE){const p=scr(CAGE[k].root.getWorldPosition(V(0,0,0)));const d=Math.hypot(p.x-x,p.y-y);if(p.z<1&&d<bd){bd=d;best=k}}return best}
function onTap(x,y){const ph=G.ph,k=tool();
 if(ph==='pick'){const c=pickAt(x,y);if(c)pick(c)}
 else if(ph==='aim'||ph==='aim2'){const h=hitPipe(x,y,PR+.03);if(h&&h.z>-.4&&h.z<.4){if(ph==='aim2'){G.anim={t:0,dur:.45,...curPoseAnim()};G.tries++;SND.rattle();if(Math.abs(h.z)<=CENTRE){G.hz=0;G.ph='set';G.setT=0;sayOnce('set',"Kurt: That's got a ring on each end. Now lock 'er.",3)}else G.hz=cl(h.z,-.25,.3)}else place(h.z)}}
 else if(ph==='check'){const h=hitPipe(x,y,PR+.01);if(h&&Math.abs(h.z)<.2)CK.ph=clockAt(h)}
 else if(ph==='wedge'||ph==='hammer'){const h=hitPipe(x,y,PR+.01);if(!h||Math.abs(h.z)>.1)return;if(k==='spacing'||k==='hilo'||k==='jack')setWedge(clockAt(h),k);else if(G.wAt==null)sayOnce('pickw',"Kurt: Grab a spacing wedge off the bucket first, bud.",3)}
 else if(ph==='hilo'){if(k==='hilo'||k==='jack'){const h=hitPipe(x,y,PR+.03);if(h&&h.z>-.25&&h.z<.06)setHw(k,clockAt(h))}else if(k==='spacing')picked('spacing')}}
// a swing: where it passes closest to the wedge head, and along the wedge (drives it) or across it (backs it off)
function swing(){const k=tool();if(!isHam(k)){if(G.ph==='hammer'||G.ph==='hilo'||G.ph==='pull'||G.ph==='wout')sayOnce('pickh',"Kurt: Grab a hammer, bud. 4-pounder.",2.5);return}
 if(k==='chip'){picked('chip');G.ham={t:0,kind:'miss'};return}
 const dx=PT.x-PT.x0,dy=PT.y-PT.y0,dist=Math.hypot(dx,dy),dur=Math.max(.03,performance.now()/1000-PT.t0),s=dist<12?.45:cl(dist/dur/1400,.3,1),R=Math.max(46,innerHeight*.1);
 const w=wTarget();
 if(w){const H=scr(w.head),I=scr(w.inn),ix=I.x-H.x,iy=I.y-H.y,il=Math.hypot(ix,iy)||1,sx=dx,sy=dy,l2=sx*sx+sy*sy||1,kk=cl(((H.x-PT.x0)*sx+(H.y-PT.y0)*sy)/l2,0,1),sd=Math.hypot(PT.x0+sx*kk-H.x,PT.y0+sy*kk-H.y);
  if(sd<R){const along=(dx*ix+dy*iy)/(il*(dist||1)),kind=dist<12||along>.45?'drive':Math.abs(along)<.6?'side':'drive';
   if(G.ph==='pull'){knockOut(s);return}if(G.ph==='wout'){knockHw(s);return}if(G.job==='hilo')hiBlow(kind,s);else blow(kind,s);return}}
 if(G.job==='hilo'){const h=hitPipe(PT.x,PT.y,PR+.004)||hitPipe(PT.x0,PT.y0,PR+.004);if(h&&h.z<-.085&&h.z>-.6){tapLine(h,s);return}if(h&&Math.abs(h.z)<.03){blowBevel(s,h);return}G.ham={t:0,kind:'miss'};return}
 const h=hitPipe(PT.x0,PT.y0)||hitPipe(PT.x,PT.y);if(h&&Math.abs(h.z)<.14)blowBevel(s,h);else G.ham={t:0,kind:'miss'}}
function blowBevel(s,h){G.misses++;G.ham={t:0,kind:'bevel',at:h};SND.clang();sparks(h,18+s*14|0);say("Kurt: Watch the bevel! Hit the wedge.",3);window.DYLAN&&DYLAN.strike('hammer')}
function stubDrag(){const ph=G.stub.ph,a=scr(seam(ph-.06)),b=scr(seam(ph+.06)),tx=b.x-a.x,ty=b.y-a.y,L=Math.hypot(tx,ty)||1,mv=((PT.x-PT.lx)*tx+(PT.y-PT.ly)*ty)/L;
 PT.lx=PT.x;PT.ly=PT.y;G.stub.ph=wrapA(ph+cl(mv/L*.12,-.25,.25))}
const TOOL={body:false,crouch:false,
 ptr(type,e){if(type==='lost'){PT.id=null;return}const live=G.dir>0&&G.glide>=1;
  if(type==='down'){if(PT.id!=null)return;PT.id=e.pointerId;PT.x0=PT.x=PT.rx=PT.lx=e.clientX;PT.y0=PT.y=PT.ry=PT.ly=e.clientY;PT.t0=performance.now()/1000;PT.rh=null;PT.ha=null;PT.moved=0;if(G.ph==='shut'&&live)leverTo();if(G.ph==='lift'&&live)leverUp();return}
  if(e.pointerId!==PT.id)return;PT.x=e.clientX;PT.y=e.clientY;PT.moved=Math.max(PT.moved,Math.hypot(PT.x-PT.x0,PT.y-PT.y0));
  if(type==='up'){PT.id=null;if(!live)return;const tap=PT.moved<14&&performance.now()/1000-PT.t0<.6;
   if(G.ph==='hammer'||G.ph==='pull'){if(tap&&!isHam(tool()))onTap(PT.x0,PT.y0);else swing();return}
   if(G.ph==='hilo'){if(tap&&!isHam(tool()))onTap(PT.x0,PT.y0);else if(!(G.hw&&G.hw.k==='jack'&&tool()==='jack'))swing();return}
   if(G.ph==='wout'){if(!(G.hw&&G.hw.k==='jack'&&tool()==='jack'))swing();return}
   if(G.ph==='off'){if(tap)liftOff();return}
   if(tap)onTap(PT.x0,PT.y0);return}
  const ph=G.ph;if(ph==='lift')leverUp();else if(ph==='wout'&&tool()==='jack'&&G.hw&&G.hw.k==='jack')jackOut(around());else if(ph==='shut')leverTo();else if(ph==='hilo'&&tool()==='jack'&&G.hw&&G.hw.k==='jack')jackBy(around());else if(ph==='stub')stubDrag();else if(ph==='check')ckDrag()},
 cam(dt){G.glide=cl(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)camTarget(dt);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fz=mix(P?78:62,P?66:50,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0)endTool()}};
// ---------- the gap / hi-lo gauge (styled like the preheat ring) and the line saying what to do
let panel=null,pctx=null,ptxt=null,chip=null,cue=null;
function showUI(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}if(chip&&!on)chip.style.display='none';if(cue&&!on)cue.style.display='none'}
function drawPanel(){const c=pctx,W=256,C=128;c.clearRect(0,0,W,W);const ph=G.ph,hl=ph==='hilo';
 for(let i=0;i<12;i++){const a=i/12*TAU;let col;
  if(hl){const v=Math.abs(hiloAt(a));col=v>=HMAX?'#ff3b2f':v>=HOK?'#ffb13b':'#4ee27a'}
  else if(ph==='check'){const s=CK.seen[i];col=!s?'rgba(255,255,255,.13)':s==='good'?'#4ee27a':'#ff3b2f'}
  else if(ph==='stub'){const s=G.stub.seen[i];col=!s?'rgba(255,255,255,.13)':s==='good'?'#4ee27a':s==='tight'?'#ff3b2f':'#ffb13b'}
  else{const k=gapKind(gapAt(a));col=k==='good'?'#4ee27a':k==='tight'?'#ff3b2f':'#ffb13b'}
  c.strokeStyle=col;c.lineWidth=28;c.beginPath();c.arc(C,C,90,-HP+a-TAU/24+.04,-HP+a+TAU/24-.04);c.stroke()}
 const pt=(a,r)=>[C+Math.sin(a)*r,C-Math.cos(a)*r];
 c.fillStyle='rgba(198,207,226,.8)';c.font='800 17px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';for(const[n,a]of[['12',0],['3',HP],['6',Math.PI],['9',-HP]]){const[x,y]=pt(a,58);c.fillText(n,x,y)}
 const mark=a=>{const[x,y]=pt(a,90);c.fillStyle='#fff';c.beginPath();c.moveTo(x+Math.sin(a)*16,y-Math.cos(a)*16);c.lineTo(x-Math.cos(a)*9,y-Math.sin(a)*9);c.lineTo(x+Math.cos(a)*9,y+Math.sin(a)*9);c.fill()};
 if(hl&&G.hw)mark(G.hw.a);if(!hl&&G.wAt!=null&&ph!=='stub'&&G.pull<1)mark(G.wAt);
 if(ph==='check'){const[x,y]=pt(CK.ph,90);c.fillStyle='#fff';c.beginPath();c.arc(x,y,10,0,7);c.fill();const k=ckKind(CK.ph),h=Math.abs(hiloAt(CK.ph));
  c.fillStyle=k==='good'?'#f3efe6':'#ff6b5f';c.font='900 38px system-ui,sans-serif';c.fillText(gapAt(CK.ph).toFixed(1),C,C-16);c.font='700 16px system-ui,sans-serif';c.fillStyle='#c6cfe2';
  c.fillText('mm gap at '+clockOf(CK.ph),C,C+12);c.fillStyle=h>=HOK?'#ff6b5f':'#c6cfe2';c.fillText('hi-lo '+h.toFixed(1)+' mm',C,C+32);return}
 if(ph==='stub'){const[x,y]=pt(G.stub.ph,90);c.fillStyle='#fff';c.beginPath();c.arc(x,y,10,0,7);c.fill()}
 let big,small;if(hl){const w=worst();if(G.hw){big=hiloAt(G.hw.a).toFixed(1);small='mm at '+clockHalf(G.hw.a)}else{big=w.w.toFixed(1);small='mm hi-lo'}}
 else if(ph==='stub'){big=G.stub.seen.filter(Boolean).length+'/12';small='checked'}
 else{const a=G.wAt!=null?G.wAt:tightest().at;big=gapAt(a).toFixed(1);small='mm gap at '+clockOf(a)}
 c.fillStyle='#f3efe6';c.font='900 40px system-ui,sans-serif';c.fillText(big,C,C-8);c.font='700 17px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText(small,C,C+24)}
function hint(){const ph=G.ph,mouse=!TOUCH,k=tool(),T_=mouse?'Click':'Tap',SW=mouse?'Drag':'Swipe';
 if(!G.on){if(G.carry&&PLAY.job.hang&&!PLAY.job.unclamp)return'Carry it back to the skid.';if(PLAY.job.hang||!PLAY.ready('hang'))return'';return G.placed?'It\'s on. Set it over the joint.':G.carry?'Carry it to the joint.':'Pick a clamp off the skid.'}
 if(ph==='pick')return`${T_} a clamp: flat bars = tack clamp, humped bars = no-tack.`;
 if(ph==='aim')return`${T_} the joint to set the clamp over it.`;
 if(ph==='aim2')return`${T_} right on the joint to slide it over.`;
 if(ph==='set'||ph==='done'||ph==='picked')return'';
 if(ph==='shut')return G.shutDone?'Locked.':(mouse?'Drag the lever down past centre till it snaps.':'Pull the lever down with your thumb, past centre, till it snaps.');
 if(ph==='wedge')return k==='spacing'||k==='hilo'?`${T_} the tight spot on the gap to set the wedge.`:'Pick the spacing wedge from the tools.';
 if(ph==='hammer'){if(!isHam(k))return k==='spacing'||k==='hilo'?`${T_} the gap to move the wedge, or pick a hammer.`:'Pick a hammer: 4 lb to drive, ball-peen to trim.';
  return G.w<.05?`${SW} from the green ring along the wedge, into the gap, to drive it.`:gapAt(G.wAt)>GHI()?`Too open: ${SW.toLowerCase()} across the wedge to back it off.`:`Drive it till the gap reads ${gapT().toFixed(1)}, then Rod stub.`}
 if(ph==='wout'){if(G.hw&&G.hw.k==='jack')return k==='jack'?(mouse?'Drag circles round the T-handle the other way (anticlockwise) to back it off.':'Circle your thumb round the T-handle the other way (anticlockwise) to back it off.'):'Pick the jack to turn it.';
  return isHam(k)?`${SW} across the wedge head to knock it out.`:'Pick the 4 lb hammer.'}
 if(ph==='lift')return mouse?'Drag the lever up till the toggle lets go.':'Push the lever up with your thumb till the toggle lets go.';
 if(ph==='off')return`${T_} the clamp to lift it off.`;
 if(ph==='carried')return'';
 if(ph==='check')return(mouse?'Drag along the gap':'Slide your finger along the gap')+' to run the stub round. Red is out.';
 if(ph==='stub')return mouse?'Drag along the gap to slide the stub round.':'Slide your finger along the gap to run the stub round.';
 if(ph==='pull')return isHam(k)?`${SW} across the wedge to knock it out.`:'Pick a hammer and knock the wedge out.';
 if(ph==='hilo'){const w=worst(),hs=highest();if(!G.hw)return k==='hilo'||k==='jack'?`High at ${clockOf(hs.at)}. ${T_} the joint there, by the ring, to set it.`:`Worst ${w.w.toFixed(1)} mm, high at ${clockOf(hs.at)}. Pick the hi-lo wedge or the jack.`;
  if(G.hw.k==='jack')return k==='jack'?(mouse?'Drag circles round the T-handle: clockwise runs it in.':'Circle your thumb round the T-handle: clockwise runs it in.'):isHam(k)?`${SW} onto the new joint to tap it into line.`:'Pick the jack to turn it.';
  return isHam(k)?`${SW} along the wedge to drive it; across it backs it off.`:`Pick a hammer to drive the wedge.`}
 return''}
function uiVis(t){const live=G.on&&G.dir>0&&G.glide>=1,ph=G.ph,pan=live&&(G.job==='fit'||G.job==='hilo'||ph==='check')&&ph!=='fin'&&ph!=='shut';showUI(live);
 if(panel){panel.style.display=pan?'flex':'none';panel._on=pan;if(pan){drawPanel();const d=hint();if(ptxt._t!==d){ptxt._t=d;ptxt.textContent=d}}}
 if(chip){const s=live&&!pan?hint():'';chip.style.display=s?'block':'none';if(s&&chip._t!==s){chip._t=s;chip.textContent=s}}
 if(live&&G.shutDone&&(G.job==='fit'||G.job==='hilo')&&ph!=='fin'&&!PLAY.strip.on)PLAY.strip.show(null,picked);
 if(live&&ph==='wout'&&!PLAY.strip.on)PLAY.strip.show(null,picked);
 // the Done button means: good enough (hi-lo under 1/8"), rod stub time, or back to the hammer
 const d=$('tdone');if(live){const lab=ph==='check'?'Good, I\'ll strike':ph==='hilo'&&worst().w<HMAX&&worst().w>=HOK?'Good enough':ph==='hammer'&&G.w>.15&&G.wk==='spacing'?'Rod stub':ph==='stub'?'Hammer':null;
  d.style.display=lab?'block':'none';if(lab&&d.textContent!==lab)d.textContent=lab}
 const fx=$('tfix');if(fx){const v=live&&ph==='check'&&!CK.n;if(fx._v!==v){fx._v=v;fx.style.display=v?'block':'none'}
  if(v){const r=d.getBoundingClientRect(),w=fx.offsetWidth||90,x=r.right+10+w<innerWidth-8?r.right+10:r.left-10-w;fx.style.left=x+'px';fx.style.top=r.top+'px'}}/* beside Good, I'll strike, wherever that sits */
 // the ring on what your thumb works: the lever's grip, the wedge head, the jack's handle
 if(cue){let p=null;if(live){const w=wTarget();if((ph==='shut'&&!G.shutDone||ph==='lift')&&CL)p=leverEnd(G.lev);else if(ph==='off'&&CL)p=cageW(CG.spots().leverPivot);else if((ph==='hammer'||ph==='pull'||ph==='hilo'||ph==='wout')&&w&&isHam(tool()))p=w.head;else if((ph==='hilo'||ph==='wout')&&G.hw&&G.hw.k==='jack'&&JKW.visible)p=jackHub()}
  cue.style.display=p?'block':'none';if(p){const s=scr(p);cue.style.left=s.x+'px';cue.style.top=s.y+'px';cue.style.borderColor=ph==='hammer'&&G.wAt!=null&&gapAt(G.wAt)>GHI()?'#ffb020':'#4ee27a'}}}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#fpanel{position:fixed;z-index:3;display:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#fpanel canvas{width:136px;height:136px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35);touch-action:none}
#fpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:200px;pointer-events:none}
#fchip{position:fixed;z-index:4;display:none;pointer-events:none;right:max(14px,calc(env(safe-area-inset-right) + 8px));top:calc(max(10px,env(safe-area-inset-top)) + 58px);max-width:min(300px,36vw);text-align:center;
 font:900 14px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.8);border:1px solid rgba(255,177,59,.35);border-radius:10px;padding:6px 12px}
@media (orientation:portrait){#fpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#fpanel canvas{width:120px;height:120px}#fpanel .d{max-width:150px}
 #fchip{top:auto;right:auto;left:50%;transform:translateX(-50%);bottom:max(40px,calc(env(safe-area-inset-bottom) + 30px));max-width:84vw}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='fpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');chip=document.createElement('div');chip.id='fchip';document.body.appendChild(chip);cue=$('cue');
 // tapping a clock on the gauge sets (or moves) the wedge there, with whatever wedge you're holding
 panel.querySelector('canvas').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!(G.on&&G.dir>0&&G.glide>=1))return;const r=e.target.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  if(Math.hypot(x,y)<r.width*.2)return;const a=Math.atan2(x,-y),k=tool();if(G.ph==='check'){CK.ph=a;return}if(G.ph==='hilo'){if(k==='hilo'||k==='jack')setHw(k,a);else if(k==='spacing')picked('spacing')}else if((G.ph==='wedge'||G.ph==='hammer')&&(k==='spacing'||k==='hilo'||k==='jack'))setWedge(a,k)});
 panel.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 // Fix it: beside Good, I'll strike (the Done button's look)
 const fx=document.createElement('button');fx.className='btn';fx.id='tfix';fx.textContent='Fix it';fx.style.cssText='position:fixed;z-index:5;display:none;right:auto;bottom:auto;background:rgba(255,177,59,.92);color:#1a0f00;border:0;padding:14px 20px';
 document.body.appendChild(fx);fx.addEventListener('click',e=>{e.stopPropagation();if(G.on&&PLAY.tool===TOOL)ckFix()});
 // Done / Back belong to this job while it's on (buff.js and preheat.js listen to the same buttons)
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();doneBtn()}},true);
 $('tback').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();leave()}},true)});
// ---------- every frame
function step(dt,t){if(!built)return;
 if(G.needClampUp&&!G.on){G.needClampUp=false;if(window.__H&&__H.clampUp)__H.clampUp()}
 const live=G.on&&G.dir>0&&G.glide>=1;if(live){G.t+=dt;if(G.bot&&G.bot.job)bot(dt)}
 if(G.ph==='set'&&live&&!G.anim){G.setT+=dt;if(G.setT>.6)finishHang()}
 if(G.biteT>0){G.biteT-=dt;if(G.biteT<=0&&G.ph==='shut'){G.ph='wedge';introGap();PLAY.strip.show(null,picked)}}
 if(G.ph==='hilo'&&live){if(worst().w<HOK&&PT.id==null){G.doneT+=dt;if(G.doneT>.8)finishHilo()}else G.doneT=0}
 if(G.ph==='stub'&&live)stubRead();if(G.ph==='check'&&live)ckRead();ckStep(dt);cpStep(dt);
 if(G.hw&&G.hw.out){G.hw.out+=dt/.5;if(G.hw.out>=1)wedgeGone()}
 if(G.bot&&G.bot.job==='unclamp'&&G.carry&&!G.on&&!PLAY.tool)setDown();// the test helper walks it to the skid
 checkStep(dt);
 if(G.pulling&&G.ph==='pull'){G.pull=Math.min(1,G.pull+dt/.7);if(G.pull>=1){G.pulling=false;finishFit()}}
 if(G.endT>0){G.endT-=dt;if(G.endT<=0)leave()}
 if(G.bot&&G.bot.job==='hang'&&G.carry&&!G.on&&!PLAY.tool)enter('hang');// the test helper walks it straight to the joint
 if(G.on&&!window.LOW_GFX&&typeof fin!=='undefined'&&fin)fin.uniforms.exp.value*=mix(1,.72,ease(G.glide));
 clampVis(dt);wedgeVis();jointVis();handsVis(dt);stepSparks(dt);uiVis(t);
 if(G.carry&&!PLAY.tool&&!CP.on)carryHands();ARROW.visible=false}// play/guide.js points the way
// carrying it: your right hand on a carry handle (seen in third person)
function carryHands(){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F||!CL)return;const B=P.bones;CL.updateMatrixWorld(true);
 F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,cageW(CG.spots().handleR));P.root.updateMatrixWorld(true)}
// ---------- the jobs offer themselves on the context button
PLAY.ACTS.unshift(
 {label:'Pick a clamp',can:()=>built&&PLAY.ready('hang')&&!PLAY.job.hang&&!G.carry&&!G.placed&&!PLAY.tool&&!S.busy&&nearSkid(),run:()=>enter('pick')},
 {label:'Set the clamp',can:()=>built&&!PLAY.job.hang&&(G.carry||G.placed)&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('hang')},
 {label:()=>G.shutDone?'Set the gap':'Lock the clamp',can:()=>built&&PLAY.ready('fit')&&!PLAY.job.fit&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('fit')},
 {label:'Check the fit-up',can:()=>built&&PLAY.JOBS.includes('check')&&PLAY.ready('check')&&!PLAY.job.check&&!CK.fix&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('check')},
 {label:'Take out the hi-lo',can:()=>built&&PLAY.ready('hilo')&&!PLAY.job.hilo&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('hilo')},
 {label:'Pull the clamp',can:()=>built&&!PLAY.welder()&&PLAY.JOBS.includes('unclamp')&&PLAY.ready('unclamp')&&!PLAY.job.unclamp&&G.placed&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('unclamp')},
 {label:'Set it on the skid',can:()=>built&&!CP.on&&PLAY.job.hang&&G.carry&&!PLAY.job.unclamp&&!PLAY.tool&&!S.busy&&nearSkid(),run:()=>setDown()});
// ---------- a stand-in helper for the tests: bot(1) does it right, bot(0) makes the usual mistakes and still gets there
function bot(dt){const b=G.bot,good=b.good;b.w=(b.w||0)-dt;const ph=G.ph,str=k=>{if(PLAY.strip.sel!==k)PLAY.strip.set(k,true)};if(b.w>0)return;
 if(ph==='pick'){pick(b.kind||'tack');b.w=.5}
 else if(ph==='aim'){if(!good&&!b.miss){b.miss=1;place(.12);b.w=1}else{place(0);b.w=.5}}
 else if(ph==='aim2'){G.anim={t:0,dur:.45,...curPoseAnim()};G.tries++;G.hz=0;G.ph='set';G.setT=0;b.w=.5}
 else if(ph==='shut')leverBy(dt*1.4);
 else if(ph==='wedge'){str('spacing');b.w=.3;if(PLAY.strip.sel==='spacing'){setWedge(tightest().at,'spacing');b.w=.4}}
 else if(ph==='hammer'){const g=gapAt(G.wAt),T_=gapT();b.w=.35;
  if(!good&&!b.bev){str('drill');b.bev=1;blowBevel(.6,seam(G.wAt+.25,PR+.002));return}
  if(!good&&!b.od){str('drill');if(g<GHI()+.2)blow('drive',.95);else b.od=1;return}
  if(g>GHI()-.2){str('drill');blow('side',.5);return}
  if(g<T_-.35){str('drill');blow('drive',.5);return}if(g<T_-.05){str('peen');blow('drive',.6);return}doneBtn()}
 else if(ph==='stub')G.stub.ph=wrapA(G.stub.ph+dt*2.6);
 else if(ph==='check'){b.sw=(b.sw||0)+dt*1.6;CK.ph=wrapA(HP+b.sw);if(b.sw<TAU+.3)return;b.sw=0;if(CK.seen.some(v=>v&&v!=='good')&&good)ckFix();else ckPass()}
 else if(ph==='wout'){if(G.hw.out)return;if(G.hw.k==='jack'){str('jack');jackOut(-dt*2)}else{str('drill');knockHw(.6);b.w=1}}
 else if(ph==='lift')liftTo(G.lev-dt*1.4);
 else if(ph==='off'){liftOff();b.w=1}
 else if(ph==='pull'){str('drill');knockOut(.5);b.w=1}
 else if(ph==='hilo'){const w=worst(),k=b.kind==='jack'?'jack':'hilo';
  if(!good&&!b.sp){b.sp=1;str('spacing');b.w=.8;return}// the usual mistakes: the spacing wedge, then the low side
  if(!good&&!b.low){str(k);b.w=.4;if(PLAY.strip.sel===k){setHw(k,highest().at+Math.PI);b.low=1}return}
  if(!good&&b.low===1){b.low=2;b.w=.5;if(k==='jack')jackBy(1);else{str('drill');hiBlow('drive',.5)}return}
  if(!good&&b.low===2&&w.w>=HOK&&w.w<HMAX&&b.ge==null){b.ge=1;finishHilo();return}// calls it good enough: Griff's check catches it
  const hs=highest();
  if(!G.hw||Math.abs(wrapA(G.hw.a-slotOf(hs.at)))>.01&&hiloAt(G.hw.a)<.5){str(k);b.w=.3;if(PLAY.strip.sel===k){setHw(k,hs.at);b.w=.4}return}
  const v=hiloAt(G.hw.a),tap=()=>{str('drill');tapLine(seam(hs.at,jr(hs.at),-.15),.4);b.w=.4};
  if(k==='jack'){str('jack');if(v>.05){jackBy(Math.min(dt*1.5,v/KH+.01));b.w=0}else if(v<-.4&&G.hw.dep>.05)jackBy(-dt);else if(w.w>=HOK)tap();return}
  if(v<-.4&&G.hw.dep>.05){str('drill');hiBlow('side',.5);b.w=.35;return}
  if(v>1.2){str('drill');hiBlow('drive',.5);b.w=.35;return}if(v>.05){str('peen');hiBlow('drive',.6);b.w=.35;return}
  if(w.w>=HOK)tap()}}
// ---------- start: pieces built while loading; a page opened past these jobs (?at=) finds the clamp on, locked, gapped and lined up
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('fitup',e);return}STEPS.push(step);
 const k0=Q.get('clamp')==='notack'?'notack':'tack';
 if(PLAY.before&&PLAY.before('hang')){CG=CAGE[k0];CL=CG.root;G.kind=k0;PLAY.job.clampKind=k0;G.placed=true;G.carry=false;G.hz=0;G.lev=0;G.levV=0;PLAY.job.hang={skipped:true,kind:k0}}
 if(PLAY.before&&PLAY.before('fit')){initFit();G.lev=1;G.levV=1;G.shutDone=true;G.d.x*=.5;G.d.y*=.5;G.ov.a*=.5;JT.on=true;JT.f=1;G.baked.push({a:gapSlot(G.gp.t),w:1,k:'spacing'});
  PLAY.job.fit={skipped:true,kind:k0,byClock:by12(gapAt),line:''}}
 if(PLAY.before&&PLAY.before('amps')||PLAY.welder())CHK.done=true;
 if(PLAY.before&&PLAY.before('unclamp')&&PLAY.JOBS.includes('unclamp')){G.placed=false;G.carry=false;G.hw=null;G.lev=1;PLAY.job.unclamp={skipped:true,kind:k0,line:''}}/* started past the pull: it's back on the skid */// started past his check
 if(PLAY.before&&PLAY.before('hilo')){G.d.x=G.d.y=0;G.ov.a=.3;const a=slotOf(G.ov.p);G.hw={k:'hilo',a,dep:1.5};PLAY.job.hilo={skipped:true,hilo:by12(ph=>Math.abs(hiloAt(ph))),worst:.3,line:''};G.needClampUp=true}
  if(PLAY.before('check'))PLAY.job.check={skipped:true,ok:true,line:''};/* started past it (?at=) */
 if(PLAY.welder()&&PLAY.JOBS.includes('check')&&!PLAY.before('check')){const q=Q.get('flaw');setFlaw(q?(q==='none'?null:q):Math.random()<1/3?['tight','open','hilo'][Math.random()*3|0]:null)}
  if(HAMS.drill){CHAM=HAMS.drill.clone();CHAM.visible=false;scene.add(CHAM)}};
window.__F={G,CAM,parts:()=>({HAMS,SPW,HLW,JKW,STUB,GL}),spots:()=>{const w=worst(),sp_=G.stub&&G.stub.ph!=null?G.stub.ph:0,W=wTarget();// screen points, for the human-like test
 const o={skid:{tack:CAGE.tack?scr(CAGE.tack.root.getWorldPosition(V(0,0,0))):null,notack:CAGE.notack?scr(CAGE.notack.root.getWorldPosition(V(0,0,0))):null},joint:scr(seam(.5,PR+.02,0)),
  gap:{tight:tightest().at,tightPt:scr(seam(gapSlot(tightest().at),PR+.01)),wAt:G.wAt,g:G.wAt!=null?gapAt(G.wAt):null,head:W?scr(W.head):null,inn:W?scr(W.inn):null,stubA:scr(seam(sp_-.06)),stubB:scr(seam(sp_+.06))},
  worst:{mm:w.w,at:w.at},high:(()=>{const h=highest(),s_=slotOf(h.at);return{v:h.v,at:h.at,slot:s_,pt:scr(seam(s_,jr(s_)+.01,ZJ-.03)),tapPt:scr(seam(h.at,jr(h.at),-.16))}})(),hw:G.hw?{k:G.hw.k,a:G.hw.a,v:hiloAt(G.hw.a)}:null,jackHub:hubOf()?scr(hubOf()):null,
  ph:G.ph,shutDone:!!G.shutDone,lev:G.lev,tool:tool()};
 if(CL&&CG){const sp=CG.spots();o.pivot=scr(cageW(sp.leverPivot));o.up=scr(leverEnd(0));o.down=scr(leverEnd(1));o.lever=scr(leverEnd(G.lev))}return o},
 CHK,CK,CP,FL,setFlaw,ckPass,ckFix,fitBad,knockHw,jackOut,liftTo,liftOff,setDown,enter,leave,pick,place,leverBy,setWedge,blow,setHw,hiBlow,tapLine,jackBy,startStub,doneBtn,knockOut,hiloAt,gapAt,worst,clamp:()=>CL,cage:()=>CG,cages:CAGE,
 status:()=>({job:CK.fix?'check':G.on?(G.job==='pick'?'hang':G.job):(!PLAY.job.hang?'hang':!PLAY.job.fit?'fit':!PLAY.job.hilo?'hilo':'unclamp'),phase:G.ph,hint:hint(),bar:G.ph==='shut'?G.lev:G.ph==='lift'?1-G.lev:G.ph==='stub'?G.stub.seen.filter(Boolean).length/12:null}),
 bot:(name,good,kind)=>{if(name==='check'&&G.bot&&G.bot.job==='check'){if(!CK.fix&&!G.on)enter('check');return}/* called again: carry on looking */G.bot={job:name,good:!!good,kind};if(name==='unclamp'){if(G.carry)setDown();else enter('unclamp');return}if(name==='check'){if(!CK.fix)enter('check');return}if(name==='hang'){if(!G.carry&&!G.placed){enter('pick');return}enter('hang')}else if(name==='fit')enter('fit');else if(name==='hilo')enter('hilo')},
 seed:()=>seed};
})();
