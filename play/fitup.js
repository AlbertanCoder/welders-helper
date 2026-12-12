'use strict';
// play/fitup.js: jobs 4, 6 and 7 (PLAY.JOBS 'hang', 'fit', 'gap'): the external chain clamp, by your own hands, with Kurt (the spacer)
// watching and coaching (reports/Pipeline girth weld step by step.md, steps 6-8; Shad 10 Dec: "you hang it, crank it and run the screws down").
//  hang: pick the clamp up off its skid by the pipe end, carry it over, tap the laid end to hang it halfway over, then circle your thumb on
//        the crank to snug it hand-tight. Each turn shows: the crank goes round, the nut walks along the screw, the chain draws in.
//  fit:  once the joint's signalled in, crank it shut till the shoes bite (ratchet clicks, the lock lever drops), then take out the hi-lo:
//        tap the jack screw over the high side (on the pipe or on the gauge) and circle to run it down; the screw opposite backs off.
//  gap:  tap the tight spot to set a wedge, hammer it (swipe down on it; a sideways swipe knocks it back), drag a rod stub round the gap.
//        Every clock good: the wedge comes out, Kurt calls it, and preheat.js clampUp() opens the preheat.
// Clocks: 0 = 12 o'clock, turning toward +x (3 o'clock seen from your side, the laid pipe looking at the new joint). Gaps and hi-lo in mm.
(function(){
const PLAY=window.PLAY,S=PLAY.state,Q=new URLSearchParams(location.search),$=id=>document.getElementById(id);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,HP=Math.PI/2;
// ?seed=N makes the hi-lo and the tight spot the same every time (tests)
let seed=(+Q.get('seed')||0)||((Math.random()*2147483647)|0);
function rand(){seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}
const wrapA=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const clockOf=ph=>{const c=Math.round(((ph/TAU)*12%12+12)%12);return c===0?12:c};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f),mix=(a,b,f)=>a+(b-a)*f;
const TOUCH=matchMedia('(pointer:coarse)').matches;
// ---------- numbers
const NBAR=8,BAR0=Math.PI/8;// jack bars at 22.5, 67.5 … degrees; the crank block sits at 12 between two of them
const barA=i=>BAR0+i*TAU/NBAR;
const SKID={x:1.05,z:1.85};// the clamp's skid: your side, a step back from the pipe end
const HUNG_Z=.02;// hung halfway over: the bars straddle the end, a hair more on the laid pipe
const SNUG=4,OVER=5.5,BITE=3;// crank turns: loose to hand-tight; past this you're cranking, not snugging; then (joint in) to the shoes biting
const GLO=1.2,GHI=2.4,PEN=1.6,HOK=1.6,HMAX=3.2,KH=.5;// good gap range, penny gap, hi-lo target and hard limit (1/8"), mm the joint moves per screw turn
const slotOf=ph=>{let k=Math.round(wrapA(ph)/(Math.PI/4));k=((k%8)+8)%8;if(k===0)k=wrapA(ph)>=0?1:7;return k*Math.PI/4};// wedges go between the bars, never under the block
// ---------- the state
const G={job:null,ph:null,on:false,dir:1,glide:0,t:0,t0:{},carry:false,placed:false,hz:HUNG_Z,tries:0,crank:0,over:false,snugT:0,lastQ:0,
 shut:0,shutDone:false,biteT:0,lever:0,d:{x:0,y:0},ov:{a:.35,p:0},sel:-1,st:new Float32Array(NBAR),wrong:0,turns:0,doneT:0,
 gp:{gm:1.3,ga:.7,t:Math.PI/2},w:0,wAt:null,wIn:0,blows:0,misses:0,overSaid:false,stubFails:0,stub:{ph:HP,seen:new Array(12).fill(null)},
 camPh:HP,said:{},anim:null,ham:null,pull:0,nextT:0,endT:0,bot:null,inited:false};
const hiloAt=ph=>G.d.x*Math.sin(ph)+G.d.y*Math.cos(ph)+G.ov.a*Math.cos(2*(ph-G.ov.p));// + the joint sits high there
const gapAt=ph=>G.gp.gm-G.gp.ga*Math.cos(ph-G.gp.t)+(G.wAt==null?0:G.w*(.45+.55*Math.cos(ph-G.wAt)));// a wedge opens it there, nips the far side a touch
const by12=f=>Array.from({length:12},(_,i)=>+f(i*TAU/12).toFixed(1));
function worst(){let w=0,at=0;for(let i=0;i<48;i++){const ph=i*TAU/48,v=Math.abs(hiloAt(ph));if(v>w){w=v;at=ph}}return{w,at}}
const gapKind=g=>g<GLO?'tight':g>GHI?'loose':'good';
function initFit(){const h=rand()*TAU;G.ov={a:.35,p:h};const m=2.5-.35;G.d={x:Math.sin(h)*m,y:Math.cos(h)*m};// worst about 2.5 mm at a random clock
 const c=1+Math.floor(rand()*11);G.gp={gm:1.3,ga:.7,t:c*TAU/12};G.w=0;G.wAt=null;G.inited=true}// tight (0.6) at one clock 1..11, open (2.0) across from it
// ---------- what you hear: made here in Web Audio, no sound files
function ac(){const L=window.SITE_SOUND&&SITE_SOUND.live;return L&&L.ctx&&L.ctx.state==='running'?L:null}
let NOISE=null;
function ping(parts,decay,gain,noise){const L=ac();if(!L)return;const c=L.ctx,t=c.currentTime,out=c.createGain();out.gain.value=gain;out.connect(L.master||c.destination);
 for(const[f,a,k]of parts){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*(1+(Math.random()-.5)*.02);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(1e-4,t+k*decay);o.connect(g);g.connect(out);o.start(t);o.stop(t+k*decay+.03)}
 if(noise){if(!NOISE){NOISE=c.createBuffer(1,c.sampleRate*.06|0,c.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.12))}
  const n=c.createBufferSource(),f=c.createBiquadFilter();n.buffer=NOISE;f.type='bandpass';f.frequency.value=noise;f.Q.value=1.1;n.connect(f);f.connect(out);n.start(t)}}
const SND={
 tink:s=>ping([[1180,.5,1],[3260,.32,.6],[6340,.18,.35],[9850,.08,.2]],.5,.05+.05*s,4200),// the wedge rings bright while it's still moving
 thunk:s=>ping([[430,.6,1],[1090,.22,.5],[2400,.08,.3]],.14,.07+.05*s,1400),// …and goes dull once it's seated
 back:s=>ping([[860,.4,1],[2300,.2,.5]],.18,.05+.03*s,2600),// knocked from the side
 clang:()=>ping([[690,.5,1],[1870,.4,.8],[2950,.3,.6],[4470,.22,.45]],.7,.12,3000),// steel on the bevel
 click:k=>ping([[2500+k*400,.3,1]],.025,.035,3800),// the crank's ratchet
 bite:()=>ping([[300,.6,1],[880,.3,.6]],.12,.1,1100),
 rattle:()=>{for(let i=0;i<6;i++)setTimeout(()=>ping([[1500+Math.random()*1200,.3,1]],.05,.035,3200),i*55)},
 stub:k=>k==='good'?ping([[2100,.3,1]],.05,.03,0):k==='loose'?[0,60,120].forEach(d=>setTimeout(()=>ping([[1700,.3,1]],.03,.025,0),d)):ping([[900,.3,1]],.03,.03,2000)};
// ---------- the pieces (all made while loading, inside PLAY.start: nothing new after the warm-up)
const HALF={};let ARROW,CL,LOOP,SCR,BLOCKP,CRANK,KNOB,NUT,LEVER,WEDGE,HAM,STUB,DRV,SPK,SKIDM,RB=0,built=false;const GL={},SLV={};
const SPN=48,SPP=new Float32Array(SPN*6),SPC=new Float32Array(SPN*6),SPS=[];
function chainTex(){const t=canvasTex(256,32,(d,w,h)=>{d.clearRect(0,0,w,h);// 1/2" roller chain from the side: plates, then the pins showing through
 for(let i=0;i<8;i++){const x=i*32;d.fillStyle=i%2?'#3c3f43':'#4a4d52';d.beginPath();d.ellipse(x+16,16,15,10,0,0,7);d.fill();d.fillStyle='#8e9398';for(const p of[x+5,x+27]){d.beginPath();d.arc(p,16,4.5,0,7);d.fill()}}});
 t.wrapS=THREE.RepeatWrapping;t.repeat.set(12,1);return t}
function glove(M){const T=THREE,g=new T.Group();// a leather gauntlet closed on a handle that runs along its y, about (.035,0,.03) from its origin
 const cuff=new T.Mesh(new T.LatheGeometry([[.046,0],[.05,.04],[.058,.08],[.064,.12]].map(p=>new T.Vector2(p[0],p[1])),16),M);cuff.rotation.z=HP;cuff.position.x=-.04;g.add(cuff);
 const palm=new T.Mesh(new T.CapsuleGeometry(.038,.045,4,12),M);palm.rotation.z=HP;palm.scale.set(1,1,.75);g.add(palm);
 for(let f=0;f<4;f++){const fg=new T.Mesh(new T.CapsuleGeometry(.0115,.028,4,8),M);fg.position.set(.05,-.033+f*.022,.028);fg.rotation.x=HP;fg.rotation.y=-.5;g.add(fg)}
 const th=new T.Mesh(new T.CapsuleGeometry(.013,.035,4,8),M);th.position.set(.035,-.045,-.012);th.rotation.set(.4,0,.3);g.add(th);
 g.visible=false;scene.add(g);return g}
function sleeve(M,tape){const T=THREE,g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.043,.05,1,14,1,true),M);m.position.y=.5;g.add(m);
 const t=new T.Mesh(new T.CylinderGeometry(.0445,.047,.035,14,1,true),tape);t.position.y=.55;g.add(t);g.visible=false;scene.add(g);return g}
function build(){const T=THREE;RB=PR+.03;
 const red=new T.MeshStandardMaterial({color:0xa3271c,roughness:.55,metalness:.35}),stl=new T.MeshStandardMaterial({color:0xa4a9ae,roughness:.32,metalness:.9}),
  dk=new T.MeshStandardMaterial({color:0x5e6267,roughness:.42,metalness:.85});
 const mg=a=>T.BufferGeometryUtils.mergeBufferGeometries(a),at=(g,a,r,z)=>g.applyMatrix4(new T.Matrix4().makeRotationZ(-a).setPosition(Math.sin(a)*r,Math.cos(a)*r,z));
 CL=new T.Group();CL.name='cageClamp';LOOP=new T.Group();CL.add(LOOP);
 // the hand-lever cage clamp (audit finding 21; Sawyer/Tipton style, research/ref): two halves hinged at 6 o'clock, each two flat steel rings
 // (one each side of the weld) joined by shoes that sit on the pipe; at 12 a swing eye-bolt drops into a slotted lug and a spinner nut snugs
 // it; a long lever pulls it shut and locks over centre; a carry handle at 10:30. The jack screws ride in the shoes.
 const HZ=RB+.022,arc=(a0,a1,r0,r1,w,z)=>{const g=new T.LatheGeometry([new T.Vector2(r0,-w/2),new T.Vector2(r1,-w/2),new T.Vector2(r1,w/2),new T.Vector2(r0,w/2),new T.Vector2(r0,-w/2)],24,a0,a1-a0);g.rotateX(-HP);g.translate(0,0,z);return g};
 const half=sd=>{const g=new T.Group();g.position.set(0,-HZ,0);LOOP.add(g);const red_=[],stl_=[],a0=sd>0?.02:Math.PI+.02,a1=sd>0?Math.PI-.02:TAU-.02;
  for(const z of[-.092,.092])red_.push(arc(a0,a1,RB-.006,RB+.02,.016,z));// the twin flat rings
  for(let i=0;i<NBAR;i++){const a=barA(i);if((Math.sin(a)>0)!==(sd>0))continue;red_.push(at(new T.BoxGeometry(.032,.014,.2),a,RB,0));// a shoe
   for(const z of[-.045,.045])red_.push(at(new T.BoxGeometry(.026,.018,.022),a,RB+.012,z))}// the boss each jack screw runs through
  for(const z of(sd>0?[-.075,.025]:[-.025,.075]))stl_.push(new T.CylinderGeometry(.011,.011,.046,12).rotateX(HP).translate(0,-HZ,z));// hinge knuckles
  if(sd>0){red_.push(at(new T.BoxGeometry(.012,.04,.05),.13,RB+.03,0).translate(.006,0,0),at(new T.BoxGeometry(.012,.04,.05),.13,RB+.03,0).translate(-.006,0,0));// the slotted lug
   red_.push(at(new T.BoxGeometry(.02,.024,.03),.36,RB+.02,.07))}// the lever's pivot block
  else{red_.push(at(new T.BoxGeometry(.03,.026,.04),-.13,RB+.024,0));// the eye-bolt's pivot block
   const hp=a=>V(Math.sin(a)*(RB+.075),Math.cos(a)*(RB+.075),0);// carry handle: two posts and a grip, at 10:30
   for(const z of[-.06,.06])red_.push(at(new T.BoxGeometry(.016,.07,.014),-.8,RB+.045,z));const gr=new T.CylinderGeometry(.011,.011,.14,12).rotateX(HP);gr.translate(hp(-.8).x,hp(-.8).y,0);stl_.push(gr)}
  for(const q of red_)q.translate(0,HZ,0);for(const q of stl_)q.translate(0,HZ,0);
  g.add(new T.Mesh(mg(red_),red));if(stl_.length)g.add(new T.Mesh(mg(stl_),dk));return g};
 HALF.a=half(1);HALF.b=half(-1);
 const pin=new T.Mesh(new T.CylinderGeometry(.005,.005,.2,8).rotateX(HP),stl);pin.position.set(0,-HZ,0);LOOP.add(pin);
 // the jack screws: one draw call, each placed every frame (the joint-side ones ride on the new joint)
 const sg=mg([new T.CylinderGeometry(.0055,.0055,.06,8).translate(0,.03,0),new T.CylinderGeometry(.0105,.0105,.011,6).translate(0,.066,0),new T.CylinderGeometry(.009,.009,.004,10).translate(0,.002,0)]);
 SCR=new T.InstancedMesh(sg,stl,NBAR*2);SCR.instanceMatrix.setUsage(T.DynamicDrawUsage);SCR.frustumCulled=false;LOOP.add(SCR);
 // the eye-bolt (on the left half) across the top into the lug, the spinner nut that snugs it, its spinner handle going round
 const B_=HALF.b,o=V(0,HZ,0);const cs=new T.Mesh(new T.CylinderGeometry(.0075,.0075,.16,10).rotateZ(HP),stl);cs.position.set(.03,PR+.078,0).add(o);B_.add(cs);
 const eye=new T.Mesh(new T.TorusGeometry(.013,.005,8,16).rotateY(HP),stl);eye.position.set(-.052,PR+.078,0).add(o);B_.add(eye);
 NUT=new T.Mesh(new T.CylinderGeometry(.015,.015,.016,6).rotateZ(HP),dk);NUT.position.set(.08,PR+.078,0);B_.add(NUT);NUT.userData.o=o;
 CRANK=new T.Group();CRANK.position.set(.11,PR+.078,0).add(o);B_.add(CRANK);
 const arm=new T.Mesh(new T.BoxGeometry(.009,.085,.016).translate(0,.04,0),dk);CRANK.add(arm);
 KNOB=new T.Mesh(new T.CylinderGeometry(.011,.011,.05,10).rotateZ(HP).translate(.026,.08,0),new T.MeshStandardMaterial({color:0x1c1d1f,roughness:.8}));CRANK.add(KNOB);
 // the lever (on the right half): a long bar with a rubber grip, up when open, pulled down over the top to lock
 LEVER=new T.Group();LEVER.position.set(Math.sin(.36)*(RB+.03),Math.cos(.36)*(RB+.03),.07).add(o);HALF.a.add(LEVER);
 LEVER.add(new T.Mesh(new T.BoxGeometry(.014,.26,.012).translate(0,.13,0),red));LEVER.add(new T.Mesh(new T.CylinderGeometry(.012,.012,.08,10).translate(0,.23,0),new T.MeshStandardMaterial({color:0x1c1d1f,roughness:.85})));
 BLOCKP=new T.Object3D();BLOCKP.position.set(Math.sin(-.8)*(RB+.075),Math.cos(-.8)*(RB+.075)+HZ,0);HALF.b.add(BLOCKP);// your other hand on the carry handle
 scene.add(CL);
 // the skid it waits on: two layers of crossed 4x6s
 const tb=[];for(const z of[-.28,.28])tb.push(new T.BoxGeometry(.9,.1,.14).translate(0,.05,z));for(const x of[-.28,.28])tb.push(new T.BoxGeometry(.14,.1,.9).translate(x,.15,0));
 SKIDM=new T.Mesh(mg(tb),(typeof M!=='undefined'&&M.timber)||new T.MeshStandardMaterial({color:0x9b7a55,roughness:1}));SKIDM.position.set(SKID.x,0,SKID.z);SKIDM.rotation.y=.4;scene.add(SKIDM);
 // the spacing wedge: 8-3/4 x 1-3/4 x 1/4", tapering to a chisel point (length along +y from the point, thickness along z)
 const sh=new T.Shape();sh.moveTo(0,-.0003);sh.lineTo(.13,-.00318);sh.lineTo(.222,-.00318);sh.lineTo(.222,.00318);sh.lineTo(.13,.00318);sh.lineTo(0,.0003);sh.closePath();
 const wg=new T.ExtrudeGeometry(sh,{depth:.0445,bevelEnabled:false});wg.translate(0,0,-.02225);wg.applyMatrix4(new T.Matrix4().makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)));
 WEDGE=new T.Mesh(wg,new T.MeshStandardMaterial({color:0x707479,roughness:.38,metalness:.85}));WEDGE.visible=false;scene.add(WEDGE);
 // a 3 lb hand-drilling hammer: octagonal head along x (the face at +x), hickory handle down -y
 HAM=new T.Group();HAM.add(new T.Mesh(new T.CylinderGeometry(.021,.021,.105,8).rotateZ(HP),dk));
 HAM.add(new T.Mesh(new T.CylinderGeometry(.0125,.0155,.27,10).translate(0,-.145,0),new T.MeshStandardMaterial({color:0xb08250,roughness:.7})));HAM.visible=false;scene.add(HAM);
 // a bare rod stub, 1/8" x 3" (the point at the origin, along +y)
 STUB=new T.Mesh(new T.CylinderGeometry(.0016,.0016,.076,6).translate(0,.038,0),new T.MeshStandardMaterial({color:0x8f8a84,roughness:.6,metalness:.6}));STUB.visible=false;scene.add(STUB);
 // a 1/2" nut driver for the jack screws (the socket at the origin, along +y)
 DRV=new T.Group();DRV.add(new T.Mesh(mg([new T.CylinderGeometry(.011,.011,.03,10).translate(0,.015,0),new T.CylinderGeometry(.005,.005,.07,8).translate(0,.065,0)]),stl));
 DRV.add(new T.Mesh(new T.CylinderGeometry(.015,.015,.085,10).translate(0,.14,0),new T.MeshStandardMaterial({color:0xc8902a,roughness:.55})));DRV.visible=false;scene.add(DRV);
 // your gloves and sleeves (the same leather and coverall as the buffing job)
 const LE=pbr('brown_leather',[1.5,1.5],{color:0xe2c08a,roughness:1}),SL=pbr('denim_fabric_03',[2,3],{color:0x34466a,roughness:1}),TP=new T.MeshStandardMaterial({color:0xd8dde2,roughness:.3,metalness:.55});
 for(const s of['r','l']){GL[s]=glove(LE);SLV[s]=sleeve(SL,TP)}
 // sparks when the hammer finds the bevel instead of the wedge
 const sgm=new T.BufferGeometry();sgm.setAttribute('position',new T.BufferAttribute(SPP,3));sgm.setAttribute('color',new T.BufferAttribute(SPC,3));
 SPK=new T.LineSegments(sgm,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPK.frustumCulled=false;scene.add(SPK);
 for(let i=0;i<SPN;i++)SPS.push({p:V(0,0,0),v:V(0,0,0),life:1,max:0});
 ARROW=new T.Mesh(new T.ConeGeometry(.07,.16,16),new T.MeshBasicMaterial({color:0xff8a2a,fog:false}));ARROW.rotation.x=Math.PI;ARROW.visible=false;scene.add(ARROW);// 'the job is here', like the buffing arrow
 built=true}
function sparks(p,n){for(let k=0;k<n;k++){const s=SPS[(sparks.i=((sparks.i|0)+1)%SPN)];s.p.copy(p);s.v.set(Math.random()-.5,Math.random()*.8+.2,Math.random()-.5).normalize().multiplyScalar(1.5+Math.random()*2.5);s.life=0;s.max=.2+Math.random()*.35}}
function stepSparks(dt){for(let i=0;i<SPN;i++){const s=SPS[i],o=i*6;if(s.life>=s.max){SPP.fill(0,o,o+6);SPC.fill(0,o,o+6);continue}s.life+=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);
 const k=1-s.life/s.max,sp=s.v.length()||1,l=.02+sp*.012;SPP[o]=s.p.x;SPP[o+1]=s.p.y;SPP[o+2]=s.p.z;SPP[o+3]=s.p.x-s.v.x/sp*l;SPP[o+4]=s.p.y-s.v.y/sp*l;SPP[o+5]=s.p.z-s.v.z/sp*l;
 SPC[o]=6*k;SPC[o+1]=(2+2.5*k)*k;SPC[o+2]=(.4+1.5*k*k)*k;SPC[o+3]=2*k;SPC[o+4]=.5*k;SPC[o+5]=.05*k}
 SPK.geometry.attributes.position.needsUpdate=SPK.geometry.attributes.color.needsUpdate=true}
// ---------- captions: Kurt (and the rest) go through the crew's queue (play/crew_jobs.js), so they wait for Griff to finish
const say=(text,secs=3.5)=>{const C=window.CREW_JOBS;if(C&&C.say)C.say(text,secs,{pri:1,ttl:5});else PLAY.say(text,secs)};
const sayOnce=(k,text,secs)=>{if(G.said[k])return;G.said[k]=1;say(text,secs)};
// ---------- the new joint: drawn in as the clamp shuts, then sat where the hi-lo and gap put it (NEXTJ hangs in the sideboom's slings)
const JT={on:false,f:0,p0:V(0,0,0),q0:new THREE.Quaternion()};
const _m=new THREE.Matrix4(),_mi=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_v=V(0,0,0),_w=V(0,0,0),_u=V(0,0,0),_s=V(1,1,1),_o=new THREE.Object3D();
function startJoint(){const J=window.NEXTJ;if(!J)return;J.updateMatrixWorld(true);J.matrixWorld.decompose(JT.p0,JT.q0,_s);JT.on=true}
function jointVis(){const J=window.NEXTJ;if(!JT.on||!J||!J.parent)return;JT.f=G.shutDone?1:sm(G.shut/BITE);
 const wv=G.wAt==null?0:G.w,wa=G.wAt||0,ga=G.gp.ga,tt=G.gp.t,c0=G.gp.gm+.45*wv,c1=-ga*Math.cos(tt)+.55*wv*Math.cos(wa),s1=-ga*Math.sin(tt)+.55*wv*Math.sin(wa);
 // the end face tips so the gap round it is c0 + c1 cos + s1 sin (mm), and shifts by the hi-lo
 _q.setFromUnitVectors(_w.set(0,0,1),_v.set(s1/(1000*PR),c1/(1000*PR),1).normalize());
 const z0=window.NEXTJ_Z0||0,pT=_u.set(0,-PY,-z0).applyQuaternion(_q).add(_w.set(G.d.x/1000,PY+G.d.y/1000,-c0/1000));
 const p=_v.copy(JT.p0).lerp(pT,JT.f);_q2.copy(JT.q0).slerp(_q,JT.f);_m.compose(p,_q2,_s.set(1,1,1));
 J.parent.updateMatrixWorld(true);_m.premultiply(_mi.copy(J.parent.matrixWorld).invert());_m.decompose(J.position,J.quaternion,J.scale);J.updateMatrixWorld(true)}
// ---------- where things are on screen, and taps on the pipe
const scr=v=>{const p=_u.copy(v).project(cam);return{x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,z:p.z}};
const seam=(ph,r=PR)=>V(Math.sin(ph)*r,PY+Math.cos(ph)*r,0);
const RC=new THREE.Raycaster();
function hitPipe(x,y,r=PR){RC.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const o=RC.ray.origin,d=RC.ray.direction,oy=o.y-PY;
 const a=d.x*d.x+d.y*d.y,b=2*(o.x*d.x+oy*d.y),c=o.x*o.x+oy*oy-r*r,D=b*b-4*a*c;if(D<0||a<1e-9)return null;const t=(-b-Math.sqrt(D))/(2*a);return t>0?o.clone().addScaledVector(d,t):null}
// a tap on the pipe end itself (its face or the opening) counts as "right at the end" (audit finding 23): the cylinder test above runs
// on past the end into thin air, so tapping the end you can see used to do nothing
function hitEnd(x,y){RC.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const o=RC.ray.origin,d=RC.ray.direction;if(Math.abs(d.z)<1e-6)return null;
 const t=-o.z/d.z;if(t<=0)return null;const q=o.clone().addScaledVector(d,t);return Math.hypot(q.x,q.y-PY)<PR+.05?q:null}
function hitHang(x,y){let h=hitPipe(x,y,PR+.02);const e=hitEnd(x,y);if(e&&(!h||h.z>.09||h.z<-.06))h=new THREE.Vector3(e.x,e.y,0);return h}
// ---------- the clamp, every frame: on the skid, carried, held up to the pipe, or hung; chain slack, crank, lever, screws
function clampVis(dt){const slack=G.placed?1-Math.min(1,G.crank/SNUG):1;
 // open on its hinge while it's carried or held up; set on the pipe it closes, a hair loose till the nut's snug
 const want=G.placed?.035*slack:(G.carry||(G.on&&G.job==='hang'))?1:.04;G.open=(G.open??want)+(want-(G.open??want))*(1-Math.exp(-dt*8));
 HALF.a.rotation.z=-G.open*.75;HALF.b.rotation.z=G.open*.75;SCR.visible=G.open<.06;
 const turns=G.crank+G.shut;CRANK.rotation.x=-turns*TAU;NUT.position.x=.09-Math.min(.1,turns*.0055);NUT.position.y=PR+.078+NUT.userData.o.y;
 G.lever+=((G.shutDone?1:G.shut/BITE)-G.lever)*(1-Math.exp(-dt*20));LEVER.rotation.z=G.lever*1.35;
 if(G.placed)CL.position.set(0,PY,G.hz),CL.quaternion.identity();
 else if(G.on&&G.job==='hang'){CL.position.copy(cam.localToWorld(_v.set(.02,-.2,-.6)));CL.quaternion.identity()}// held up in front of you
 else if(G.carry){const f=_v.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw)),r=_w.set(-Math.cos(S.yaw),0,Math.sin(S.yaw));// in your hands by its sides, the hoop in front of you
  // by its carry handle in your right hand, low at your side, edge-on to the way you walk: out of your view (audit finding 11)
  CL.position.set(S.x-r.x*.4+f.x*.12,.56,S.z-r.z*.4+f.z*.12);_m.makeBasis(f,_u.set(0,1,0),_s.copy(r).negate());CL.quaternion.setFromRotationMatrix(_m);CL.rotateZ(-.8)}
 else{CL.position.set(SKID.x,.235,SKID.z);CL.quaternion.setFromEuler(new THREE.Euler(-HP,0,.4))}
 if(G.anim){const a=G.anim;a.t+=dt;const f=ease(Math.min(1,a.t/a.dur));CL.position.lerpVectors(a.p0,CL.position.clone(),f);CL.quaternion.copy(a.q0).slerp(_q.copy(CL.quaternion),f);if(a.t>=a.dur)G.anim=null}
 // the screws: the laid side ones come down onto the pipe as it snugs; the joint side ones ride the new joint (backed off until it shuts)
 const jf=JT.on?JT.f:0;
 for(let i=0;i<NBAR;i++){const a=barA(i),sa=Math.sin(a),ca=Math.cos(a);
  for(let k=0;k<2;k++){const z=k?-.045:.045,r=k?(JT.on?PR+(G.d.x*sa+G.d.y*ca)/1000*jf+.0005+(1-jf)*.008:PR+.008):PR+(G.placed&&G.crank>=SNUG*.9?.0005:.007);
   _o.position.set(sa*r,ca*r,z);_o.rotation.set(0,0,-a);_o.rotateY(k?G.st[i]*TAU:0);_o.updateMatrix();SCR.setMatrixAt(i*2+k,_o.matrix)}}
 SCR.instanceMatrix.needsUpdate=true;CL.updateMatrixWorld(true)}
// ---------- your hands: gloves on whatever you're holding, sleeves running off the bottom of the screen
const _a=V(0,0,0);
function setGlove(sd,on,grip,axis){const g=GL[sd],sl=SLV[sd];g.visible=sl.visible=!!on;if(!on)return;
 const anc=cam.localToWorld(_a.set(sd==='r'?.26:-.26,-.55,-.18)),x=grip.clone().sub(anc).normalize(),y=axis.clone().addScaledVector(x,-axis.dot(x));
 if(y.lengthSq()<1e-6)y.set(0,1,0).addScaledVector(x,-x.y);y.normalize();const z=V(0,0,0).crossVectors(x,y);_m.makeBasis(x,y,z);g.quaternion.setFromRotationMatrix(_m);
 g.position.copy(grip).addScaledVector(x,-.035).addScaledVector(z,-.03);g.updateMatrixWorld(true);
 const from=g.position.clone().addScaledVector(x,-.12),d=anc.clone().sub(from),L=Math.min(.22,d.length());sl.position.copy(from);sl.scale.set(1,L,1);sl.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
function handsVis(dt){const on=G.on&&G.glide>.05,ph=G.ph;let r=null,ra=null,l=null,la=null;
 HAM.visible=STUB.visible=DRV.visible=false;
 if(on&&(ph==='aim'||ph==='crank'||ph==='shut'||(G.job==='hang'&&ph==='done'))){const bz=V(0,0,1).applyQuaternion(CL.quaternion);
  l=BLOCKP.getWorldPosition(V(0,0,0));la=bz;
  if(ph==='aim'||!G.placed){const k=RB+.022,g=2.1;r=HALF.a.localToWorld(V(Math.sin(g)*(RB+.01),Math.cos(g)*(RB+.01)+k,0));ra=bz}/* by the right half's ring, low, not over the pipe end you're aiming at */else{r=KNOB.localToWorld(V(.026,.08,0));ra=V(1,0,0).applyQuaternion(CRANK.getWorldQuaternion(_q))}}
 else if(on&&ph==='hilo'&&G.sel>=0){const i=G.sel,a=barA(i),rr=PR+(G.d.x*Math.sin(a)+G.d.y*Math.cos(a))/1000+.0005+.071,p=LOOP.localToWorld(V(Math.sin(a)*rr,Math.cos(a)*rr,-.045));
  const rad=V(Math.sin(a),Math.cos(a),0);DRV.visible=true;DRV.position.copy(p);DRV.quaternion.setFromUnitVectors(V(0,1,0),rad).multiply(_q.setFromAxisAngle(V(0,1,0),G.st[i]*TAU));
  r=p.clone().addScaledVector(rad,.14);ra=rad}
 else if(on&&(ph==='wedge'||ph==='hammer'||ph==='wait')&&G.job==='gap'){hammerVis(dt);r=HAM.localToWorld(V(0,-.24,0));ra=V(0,-1,0).applyQuaternion(HAM.quaternion)}
 else if(on&&ph==='stub'){const a=G.stub.ph,k=gapKind(gapAt(a)),dep=k==='tight'?-.0012:k==='good'?.004:.006+.0015*Math.sin(G.t*40),rad=V(Math.sin(a),Math.cos(a),0);
  const tip=seam(a,PR-dep),toC=cam.position.clone().sub(tip).normalize(),ax=rad.clone().multiplyScalar(1.2).add(toC).normalize();
  STUB.visible=true;STUB.position.copy(tip);STUB.quaternion.setFromUnitVectors(V(0,1,0),ax);r=tip.clone().addScaledVector(ax,.07);ra=V(0,0,1)}
 if(on&&ph==='pull'&&WEDGE.visible){l=WEDGE.localToWorld(V(0,.21,0));la=V(0,0,1)}
 setGlove('r',r,r,ra||V(0,1,0));setGlove('l',l,l,la||V(0,1,0))}
// the wedge sits in the gap at its slot, sinking as it's driven; the hammer rests up and back from its head and swings down onto it
function wedgeVis(dt){if(G.wAt==null||G.pull>=1){WEDGE.visible=false;return}const a=G.wAt,ins=.006+Math.min(.03,G.w*.011)-G.pull*.12;
 WEDGE.visible=true;WEDGE.position.copy(seam(a,PR-ins+.004));WEDGE.rotation.set(0,0,-a);WEDGE.updateMatrixWorld(true)}
function hammerVis(dt){HAM.visible=true;let tgt,dir;
 if(G.wAt!=null){tgt=WEDGE.localToWorld(V(0,.222,0));dir=V(Math.sin(G.wAt),Math.cos(G.wAt),0)}else{tgt=cam.localToWorld(V(.14,-.12,-.42));dir=V(0,1,0)}
 const h=G.ham;let lift=G.wAt!=null?.09:0,side=0;if(h){h.t+=dt;const f=h.t/.2;if(f>=1)G.ham=null;else{const k=f<.45?f/.45:1-(f-.45)/.55;lift*=1-k;if(h.kind==='side')side=k*.05;if(h.at){tgt=h.at.clone().lerp(tgt,1-k);}}}
 const toC=V(dir.y,-dir.x,0).multiplyScalar(.75).add(V(0,0,.66));toC.addScaledVector(dir,-toC.dot(dir)).normalize();// the handle runs off to the side and back toward you
 const x=dir.clone().negate(),y=toC.clone(),z=V(0,0,0).crossVectors(x,y).normalize();y.crossVectors(z,x);// the face (+x) points at the wedge head, the handle (-y) back toward you
 _m.makeBasis(x,y,z);HAM.quaternion.setFromRotationMatrix(_m);HAM.position.copy(tgt).addScaledVector(dir,.0525+lift).addScaledVector(z,side).addScaledVector(y,-lift*.6);HAM.updateMatrixWorld(true)}
// ---------- the jobs
function pick(){G.carry=true;SND.rattle();sayOnce('pick',"Kurt: Halfway over the end, screws toward the weld.",4)}
function nearEnd(){return S.x>.2&&S.x<2.6&&S.z>-1.3&&S.z<1.6}
function enter(job){if(G.on&&G.job===job)return;G.job=job;G.on=true;G.dir=1;G.glide=0;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);PLAY.tool=TOOL;PT.id=null;
 if(G.t0[job]==null)G.t0[job]=G.t;
 if(job==='hang'){G.carry=!G.placed;G.ph=G.placed?'crank':'aim'}
 else if(job==='fit'){if(!G.inited)initFit();if(!JT.on)startJoint();G.ph=G.shutDone?'hilo':'shut';if(!G.shutDone)sayOnce('shut',"Kurt: She's in. Crank 'er shut till the shoes bite.",3.5)}
 else{if(!G.inited)initFit();if(!JT.on){startJoint();G.shut=BITE;G.shutDone=true}G.ph=G.wAt==null?'wedge':'hammer';introGap()}
 S.x=.8;S.z=.6;S.yaw=Math.atan2(.8,.6);if(PLAY.me)PLAY.me.root.visible=false;// your body steps aside: the view is your hands
 $('camb').style.display='none';$('tback').style.display='block';$('tdone').style.display='none'}
function leave(){if(!G.on)return;G.dir=-1;G.glide=Math.min(G.glide,1);PT.id=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent='Done';showUI(false)}
function endTool(){PLAY.tool=null;G.on=false;if(PLAY.me)PLAY.me.root.visible=true;$('camb').style.display='';for(const s of['r','l'])setGlove(s,null);HAM.visible=STUB.visible=DRV.visible=false;if(G.ph==='aim'&&!G.placed)G.carry=true}
function place(z){G.anim={t:0,dur:.55,p0:CL.position.clone(),q0:CL.quaternion.clone()};G.placed=true;G.carry=false;G.tries++;SND.rattle();
 if(z<=.09){G.hz=HUNG_Z;G.ph='crank';sayOnce('snug',"Kurt: Snug 'er up, not cranked yet.",3.5)}
 else{G.hz=Math.min(.45,z);say("Kurt: Halfway over, bud. Half of it hangs past the end for the new joint to stab into.",4.5)}}// it sits where you put it; tap the end again to slide it
function crankBy(turn){G.crank=Math.max(0,G.crank+turn*(G.crank>SNUG?.6:1));const q=Math.floor(G.crank*4);if(q!==G.lastQ){G.lastQ=q;SND.click(G.crank>SNUG?1:0)}// stiffer once it's snug
 if(G.crank>OVER&&!G.over){G.over=true;say("Kurt: Easy! Hand-tight, that's all. Back 'er off a hair.",3.5)}}
function finishHang(){const r={time:Math.round(G.t-G.t0.hang),tries:G.tries,overCrank:G.over,turns:+G.crank.toFixed(1)};
 r.line=G.over||G.tries>1?"Kurt: She's on. Halfway over and just snug next time; the crankin' comes after the joint's in.":"Kurt: That's hung. Snug, not cranked. Good.";
 PLAY.job.hang=r;say(r.line,4);G.ph='done';G.endT=1.2}
function shutBy(turn){if(G.shutDone)return;G.shut=cl(G.shut+turn,0,BITE);const q=Math.floor(G.shut*4);if(q!==G.lastQ){G.lastQ=q;SND.click(1+G.shut/BITE)}
 if(G.shut>=BITE){G.shutDone=true;G.biteT=.9;SND.bite();say("Kurt: That's got 'er. Now check your hi-lo.",3.5)}}
function select(i){if(G.sel===i)return;G.sel=i;SND.click(2);const v=hiloAt(barA(i));
 if(v>=1)say("Kurt: That's the one. Run that one down a hair.",3);else if(v<-.6)say("Kurt: That's your low side, bud. Other side.",3)}
const nearBar=ph=>{let b=0,bd=9;for(let i=0;i<NBAR;i++){const d=Math.abs(wrapA(ph-barA(i)));if(d<bd){bd=d;b=i}}return b};
function applyScrew(i,turn){const a=barA(i),before=hiloAt(a);G.d.x-=KH*turn*Math.sin(a);G.d.y-=KH*turn*Math.cos(a);const m=Math.hypot(G.d.x,G.d.y);if(m>4){G.d.x*=4/m;G.d.y*=4/m}
 G.st[i]+=turn;G.st[(i+4)%NBAR]-=turn;G.turns+=Math.abs(turn);if(Math.floor(G.st[i]*4)!==Math.floor((G.st[i]-turn)*4))SND.click(0);
 if(turn>0&&before<-.3){G.wrong+=turn;sayOnce('wrong'+i,"Kurt: Other side. That's your low side; you're making it worse.",3.5)}}
function finishFit(){const w=worst(),ok=w.w<HOK;
 const line=ok?"Kurt: Hi-lo's good. Under a sixteenth all the way round.":`Kurt: ${w.w.toFixed(1)} mm of hi-lo at ${clockOf(w.at)}. It'll pass, but Griff'll feel it in the root.`;
 PLAY.job.fit={hilo:by12(ph=>Math.abs(hiloAt(ph))),worst:+w.w.toFixed(1),line,time:Math.round(G.t-G.t0.fit),wrong:+G.wrong.toFixed(1),turns:+G.turns.toFixed(1)};
 say(line,4.5);G.sel=-1;G.ph='wait';G.nextT=2.2}
function introGap(){if(G.wAt!=null)return;const tt=G.gp.t;sayOnce('gapin',`Kurt: Tight at ${clockOf(tt)}, open at ${clockOf(tt+Math.PI)}. Wedge 'er where she's tight.`,4.5)}
function setWedge(ph){const a=slotOf(ph);if(G.wAt!=null&&Math.abs(wrapA(a-G.wAt))<.01)return;const moved=G.wAt!=null;G.wAt=a;G.w=0;G.pull=0;G.overSaid=false;G.ph='hammer';SND.back(.4);
 if(Math.abs(wrapA(a-G.gp.t))>Math.PI/3)say("Kurt: That's the open side. Set it where she's tight.",3.5);else if(!moved)say("Kurt: Good. Now give 'er a few taps.",3)}
function blow(kind,s,at){G.ham={t:0,kind,at:at||null};const a=G.wAt;
 if(kind==='drive'){G.w=Math.min(3.2,G.w+.08+.32*s);G.blows++;const g=gapAt(a);(g<1.45?SND.tink:SND.thunk)(s);
  if(g>GHI&&!G.overSaid){G.overSaid=true;say("Kurt: Whoa, too much. Tap it from the side to back it off.",3.5)}}
 else if(kind==='side'){G.w=Math.max(0,G.w-(.1+.25*s));G.blows++;SND.back(s);if(gapAt(a)<=GHI)G.overSaid=false}
 else if(kind==='bevel'){G.misses++;SND.clang();if(at)sparks(at,18+s*14|0);say("Kurt: Watch the bevel! Hit the wedge.",3);window.DYLAN&&DYLAN.strike('hammer')}}
function startStub(){G.ph='stub';G.stub.seen.fill(null);G.stub.ph=G.wAt!=null?G.wAt:HP;G.stub.last=-1}
function stubRead(){const s=G.stub,k=((Math.round(s.ph/(TAU/12))%12)+12)%12;if(Math.abs(wrapA(s.ph-k*TAU/12))>.2)return;if(s.seen[k])return;
 const kind=gapKind(gapAt(k*TAU/12));s.seen[k]=kind;SND.stub(kind);
 if(s.seen.every(Boolean)){const list=w=>s.seen.map((v,i)=>v===w?(i||12):0).filter(Boolean),tight=list('tight'),loose=list('loose'),cs=a=>a.slice(0,3).join(' and ');
  if(!tight.length&&!loose.length){G.ph='pull';G.pull=0;SND.back(.3);return}
  G.stubFails++;say(`Kurt: ${tight.length?'Tight at '+cs(tight):''}${tight.length&&loose.length?', loose at ':loose.length?'Loose at ':''}${loose.length?cs(loose):''}. ${loose.length&&!tight.length?'Back that wedge off a touch.':"Give 'er another tap."}`,4);G.ph='hammer'}}
function finishGap(){const r={byClock:by12(gapAt),blows:G.blows,misses:G.misses,wedgeAt:clockOf(G.wAt),time:Math.round(G.t-G.t0.gap)};
 r.line=G.misses?"Kurt: Gap's good, penny gap. Watch where that hammer lands, though.":"Kurt: Gap's good, penny gap.";PLAY.job.gap=r;WEDGE.visible=false;
 if(window.__H&&__H.clampUp)__H.clampUp();else{PLAY.job.clamp=true;say(r.line,4)}G.ph='fin';G.endT=2.4}// clampUp: Kurt's line, then Griff's about the torch
function doneBtn(){if(G.ph==='hilo'&&worst().w<HMAX)finishFit();else if(G.ph==='hammer'&&G.wAt!=null)startStub();else if(G.ph==='stub')G.ph='hammer'}
// ---------- the camera: close on your hands at the clamp; for the screws, wedge and stub it swings round the joint to where you're working
const LO=new THREE.PerspectiveCamera(),g0={p:V(0,0,0),q:new THREE.Quaternion()},g1={p:V(0,0,0),q:new THREE.Quaternion()};
const portrait=()=>innerWidth<innerHeight;
function focus(){if(G.ph==='hilo')return G.sel>=0?barA(G.sel):worst().at;if(G.ph==='stub')return G.stub.ph;if(G.wAt!=null)return G.wAt;return G.gp.t}
function camTarget(dt){const P=portrait();
 if(G.job==='hang'||G.ph==='shut'||(G.job==='fit'&&G.biteT>0)){g1.p.set(P?.66:.62,PY+(P?.58:.62),P?.8:.78);LO.position.copy(g1.p);LO.lookAt(-.01,PY+(P?PR*.45:PR+.06),-.01)}/* audit 2: sideways and on a computer the whole lever and its swing stay on screen (its top was off the top edge) */
 else{// over the laid pipe at the clock you're working, looking back along it at the joint: the driver, wedge and hammer show side-on
  const fo=focus(),off=/hilo|hammer|stub/.test(G.ph)?(wrapA(fo)>0?-.35:.35):0;// a little round toward the top, so the tool in your hand doesn't cover what it's on
  G.camPh+=wrapA(fo+off-G.camPh)*(1-Math.exp(-dt*3));const a=G.camPh,r=P?.56:.4,sa=Math.sin(a),ca=Math.cos(a),la=G.ph==='hammer'?PR+.06:PR*.95;
  g1.p.set(sa*r,Math.max(.2,PY+ca*r),P?.46:.52);LO.position.copy(g1.p);G.lookPh=(G.lookPh??fo)+wrapA(fo-(G.lookPh??fo))*(1-Math.exp(-dt*4));LO.lookAt(Math.sin(G.lookPh)*la,PY+Math.cos(G.lookPh)*la,-.02)}
 g1.q.copy(LO.quaternion)}
const PT={id:null,x0:0,y0:0,x:0,y:0,t0:0,rx:0,ry:0,rh:null,lx:0,ly:0,moved:0};
// your thumb going round the part on screen (the spinner nut's hub, the screw): the angle round it, not the heading of your swipe, so a
// fast or tight circle never drops a turn (audit finding C). Clockwise on screen = clockwise turn.
function hubOf(){if(G.ph==='crank')return CRANK.getWorldPosition(V(0,0,0));if(G.ph==='hilo'&&G.sel>=0){const a=barA(G.sel);return LOOP.localToWorld(V(Math.sin(a)*(RB+.04),Math.cos(a)*(RB+.04),-.045))}return null}
function around(){const h=hubOf();if(!h)return circle();const c=scr(h),dx=PT.x-c.x,dy=PT.y-c.y;if(Math.hypot(dx,dy)<12){PT.ha=null;return 0}
 const a=Math.atan2(dx,-dy);const d=PT.ha==null?0:wrapA(a-PT.ha);PT.ha=a;return d/TAU}
// the lever: it sits where your thumb is round its pivot, from up (open) to down over the top (locked), and shuts the clamp as it goes
function leverTo(){const pv=LEVER.getWorldPosition(V(0,0,0)),up=LEVER.parent.localToWorld(LEVER.position.clone().add(V(0,.26,0))),P=scr(pv),U=scr(up);
 const a=Math.atan2(PT.x-P.x,-(PT.y-P.y)),a0=Math.atan2(U.x-P.x,-(U.y-P.y));if(Math.hypot(PT.x-P.x,PT.y-P.y)<16)return;
 const ang=cl(-wrapA(a-a0),0,1.35);shutBy(ang/1.35*BITE-G.shut)}
function circle(){const dx=PT.x-PT.rx,dy=PT.ry-PT.y;if(Math.hypot(dx,dy)<6)return 0;PT.rx=PT.x;PT.ry=PT.y;const h=Math.atan2(dx,dy);let turn=0;
 if(PT.rh!=null){const dh=wrapA(h-PT.rh);if(Math.abs(dh)<1.3)turn=dh/TAU}PT.rh=h;return turn}// a clockwise circle on screen = a turn clockwise
function onTap(x,y){const ph=G.ph;
 if(ph==='aim'){const h=hitHang(x,y);if(h&&h.z>-.06&&h.z<.6)place(h.z)}
 else if(ph==='crank'&&G.hz>.09){const h=hitHang(x,y);if(h&&h.z>-.06&&h.z<.6){G.anim={t:0,dur:.45,p0:CL.position.clone(),q0:CL.quaternion.clone()};G.tries++;if(h.z<=.09){G.hz=HUNG_Z;sayOnce('snug',"Kurt: Snug 'er up, not cranked yet.",3.5)}else G.hz=Math.min(.45,h.z);SND.rattle()}}
 else if(ph==='hilo'){let b=-1,bd=Math.max(60,innerHeight*.12);for(let i=0;i<NBAR;i++){const a=barA(i),rr=PR+(G.d.x*Math.sin(a)+G.d.y*Math.cos(a))/1000+.07,p=scr(LOOP.localToWorld(V(Math.sin(a)*rr,Math.cos(a)*rr,-.045)));const d=Math.hypot(p.x-x,p.y-y);if(p.z<1&&d<bd){bd=d;b=i}}if(b>=0)select(b)}
 else if(ph==='wedge'){const h=hitPipe(x,y,PR+.01);if(h&&Math.abs(h.z)<.1)setWedge(Math.atan2(h.x,h.y-PY))}}
function swing(){if(G.wAt==null)return;const dx=PT.x-PT.x0,dy=PT.y-PT.y0,dist=Math.hypot(dx,dy),dur=Math.max(.03,performance.now()/1000-PT.t0);
 const H=scr(WEDGE.localToWorld(V(0,.21,0))),I=scr(WEDGE.localToWorld(V(0,.12,0))),ix=I.x-H.x,iy=I.y-H.y,il=Math.hypot(ix,iy)||1;
 // where the swing passes closest to the wedge head
 const sx=PT.x-PT.x0,sy=PT.y-PT.y0,l2=sx*sx+sy*sy||1,k=cl(((H.x-PT.x0)*sx+(H.y-PT.y0)*sy)/l2,0,1),sd=Math.hypot(PT.x0+sx*k-H.x,PT.y0+sy*k-H.y);
 const s=dist<12?.45:cl(dist/dur/1400,.3,1),R=Math.max(46,innerHeight*.1);
 if(sd<R){const along=(dx*ix+dy*iy)/(il*(dist||1));blow(dist<12||along>.45?'drive':Math.abs(along)<.6?'side':'drive',s)}/* along the wedge into the gap drives it; across it knocks it back (audit: 'swipe down' only worked for some wedge angles) */
 else{const h=hitPipe(PT.x0,PT.y0)||hitPipe(PT.x,PT.y);if(h&&Math.abs(h.z)<.14)blow('bevel',s,h);else G.ham={t:0,kind:'miss'}}}
function stubDrag(){const ph=G.stub.ph,a=scr(seam(ph-.06)),b=scr(seam(ph+.06)),tx=b.x-a.x,ty=b.y-a.y,L=Math.hypot(tx,ty)||1,mv=((PT.x-PT.lx)*tx+(PT.y-PT.ly)*ty)/L;
 PT.lx=PT.x;PT.ly=PT.y;G.stub.ph=wrapA(ph+cl(mv/L*.12,-.25,.25))}
const TOOL={body:false,crouch:false,
 ptr(type,e){if(type==='lost'){PT.id=null;return}const live=G.dir>0&&G.glide>=1;
  if(type==='down'){if(PT.id!=null)return;PT.id=e.pointerId;PT.x0=PT.x=PT.rx=PT.lx=e.clientX;PT.y0=PT.y=PT.ry=PT.ly=e.clientY;PT.t0=performance.now()/1000;PT.rh=null;PT.ha=null;PT.moved=0;if(G.ph==='shut'&&live)leverTo();return}
  if(e.pointerId!==PT.id)return;PT.x=e.clientX;PT.y=e.clientY;PT.moved=Math.max(PT.moved,Math.hypot(PT.x-PT.x0,PT.y-PT.y0));
  if(type==='up'){PT.id=null;if(G.ph==='hammer'){swing();return}if(PT.moved<14&&performance.now()/1000-PT.t0<.6)onTap(PT.x0,PT.y0);return}
  const ph=G.ph;if(ph==='crank')crankBy(around());else if(ph==='shut')leverTo();else if(ph==='hilo'&&G.sel>=0)applyScrew(G.sel,around());else if(ph==='stub')stubDrag()},
 cam(dt){G.glide=cl(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)camTarget(dt);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fz=mix(P?78:62,P?66:50,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0)endTool()}};
// ---------- the hi-lo / gap gauge (styled like the preheat ring) and the line saying what to do
let panel=null,pctx=null,ptxt=null,chip=null,cue=null;
function showUI(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}if(chip&&!on)chip.style.display='none';if(cue&&!on)cue.style.display='none'}
function drawPanel(){const c=pctx,W=256,C=128;c.clearRect(0,0,W,W);const ph=G.ph,hl=ph==='hilo'||(G.job==='fit'&&ph!=='wait');
 for(let i=0;i<12;i++){const a=i/12*TAU;let col;
  if(hl){const v=Math.abs(hiloAt(a));col=v>=HMAX?'#ff3b2f':v>=HOK?'#ffb13b':'#4ee27a'}
  else if(ph==='stub'){const s=G.stub.seen[i];col=!s?'rgba(255,255,255,.13)':s==='good'?'#4ee27a':s==='tight'?'#ff3b2f':'#ffb13b'}
  else{const k=gapKind(gapAt(a));col=k==='good'?'#4ee27a':k==='tight'?'#ff3b2f':'#ffb13b'}
  c.strokeStyle=col;c.lineWidth=28;c.beginPath();c.arc(C,C,90,-HP+a-TAU/24+.04,-HP+a+TAU/24-.04);c.stroke()}
 const pt=(a,r)=>[C+Math.sin(a)*r,C-Math.cos(a)*r];
 c.fillStyle='rgba(198,207,226,.8)';c.font='800 17px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';for(const[n,a]of[['12',0],['3',HP],['6',Math.PI],['9',-HP]]){const[x,y]=pt(a,58);c.fillText(n,x,y)}
 if(hl)for(let i=0;i<NBAR;i++){const[x,y]=pt(barA(i),90);c.fillStyle=i===G.sel?'#fff':'rgba(11,18,38,.9)';c.beginPath();c.arc(x,y,i===G.sel?11:7,0,7);c.fill();if(i===G.sel){c.strokeStyle='#0b1226';c.lineWidth=3;c.stroke()}}
 if(!hl&&G.wAt!=null&&ph!=='stub'){const[x,y]=pt(G.wAt,90);c.fillStyle='#fff';c.beginPath();c.moveTo(x+Math.sin(G.wAt)*16,y-Math.cos(G.wAt)*16);c.lineTo(x-Math.cos(G.wAt)*9,y-Math.sin(G.wAt)*9);c.lineTo(x+Math.cos(G.wAt)*9,y+Math.sin(G.wAt)*9);c.fill()}
 if(ph==='stub'){const[x,y]=pt(G.stub.ph,90);c.fillStyle='#fff';c.beginPath();c.arc(x,y,10,0,7);c.fill()}
 let big,small;if(hl){const w=worst();if(G.sel>=0){big=Math.abs(hiloAt(barA(G.sel))).toFixed(1);small='mm at '+clockOf(barA(G.sel))}else{big=w.w.toFixed(1);small='mm hi-lo'}}
 else if(ph==='stub'){big=G.stub.seen.filter(Boolean).length+'/12';small='checked'}
 else{const a=G.wAt!=null?G.wAt:G.gp.t;big=gapAt(a).toFixed(1);small='mm gap at '+clockOf(a)}
 c.fillStyle='#f3efe6';c.font='900 40px system-ui,sans-serif';c.fillText(big,C,C-8);c.font='700 17px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText(small,C,C+24)}
function hint(){const ph=G.ph,mouse=!TOUCH;
 if(!G.on){if(PLAY.job.hang||!PLAY.ready('hang'))return'';return G.placed?'It\'s hung. Tap Crank the clamp and snug it hand-tight.':G.carry?'Carry it to the open pipe end.':'Pick up the clamp off the skid by the pipe end.'}
 if(ph==='aim')return mouse?'Click the pipe end to hang it halfway over.':'Tap the pipe end to hang it halfway over.';
 if(ph==='crank')return G.hz>.09?'Tap the very end of the pipe to slide it halfway over.':G.crank>OVER?'Too tight: circle the other way to back it off.':G.crank>=SNUG?'Snug. Let go.':(mouse?'Drag circles clockwise to crank it snug.':'Circle your thumb clockwise to crank it snug.');
 if(ph==='shut')return G.shutDone?'Locked. Shoes are biting.':(mouse?'Drag the lever down over the top till it locks.':'Pull the lever down over the top with your thumb till it locks.');
 if(ph==='hilo'){const w=worst();return G.sel<0?`Worst ${w.w.toFixed(1)} mm at ${clockOf(w.at)}. Tap the screw over the high side.`:(mouse?'Drag circles: clockwise runs it down, back the other way.':'Circle clockwise to run it down; the other way backs it off.')}
 if(ph==='wedge')return mouse?'Click the tight spot on the gap to set a wedge.':'Tap the tight spot on the gap to set a wedge.';
 if(ph==='hammer')return G.w<.05?(mouse?'Drag from the green ring along the wedge, into the gap, to drive it.':'Swipe from the green ring along the wedge, into the gap, to drive it.'):gapAt(G.wAt)>GHI?(mouse?'Too open: drag across the wedge to knock it back.':'Too open: swipe across the wedge to knock it back.'):'Drive it till the gap reads green, then Rod stub.';
 if(ph==='stub')return mouse?'Drag along the gap to slide the stub round.':'Slide your finger along the gap to run the stub round.';
 return''}
function uiVis(t){const live=G.on&&G.dir>0&&G.glide>=1,ph=G.ph,pan=live&&(G.job==='fit'||G.job==='gap')&&ph!=='fin'&&!(G.job==='fit'&&ph==='shut');showUI(live);
 if(panel){panel.style.display=pan?'flex':'none';panel._on=pan;if(pan){drawPanel();const d=hint();if(ptxt._t!==d){ptxt._t=d;ptxt.textContent=d}}}
 if(chip){const s=live&&!pan?hint():'';chip.style.display=s?'block':'none';if(s&&chip._t!==s){chip._t=s;chip.textContent=s}}
 // the Done button means: good enough (hi-lo under 1/8"), rod stub time, or back to the hammer
 const d=$('tdone');if(live){const lab=ph==='hilo'&&worst().w<HMAX&&worst().w>=HOK?'Good enough':ph==='hammer'&&G.w>.15?'Rod stub':ph==='stub'?'Hammer':null;
  d.style.display=lab?'block':'none';if(lab&&d.textContent!==lab)d.textContent=lab}
 // the ring on what your thumb works: the crank knob, the chosen screw, the wedge head
 if(cue){let p=null;if(live){if(ph==='crank')p=KNOB.localToWorld(V(.026,.08,0));else if(ph==='shut'&&!G.shutDone)p=LEVER.localToWorld(V(0,.23,0));// the lever's gripelse if(ph==='hilo'&&G.sel>=0){const a=barA(G.sel),rr=PR+(G.d.x*Math.sin(a)+G.d.y*Math.cos(a))/1000+.07;p=LOOP.localToWorld(V(Math.sin(a)*rr,Math.cos(a)*rr,-.045))}
   else if(ph==='hammer'&&WEDGE.visible)p=WEDGE.localToWorld(V(0,.21,0))}
  cue.style.display=p?'block':'none';if(p){const s=scr(p);cue.style.left=s.x+'px';cue.style.top=s.y+'px';cue.style.borderColor=ph==='hammer'&&gapAt(G.wAt)>GHI?'#ffb020':'#4ee27a'}}}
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
 // tapping a clock on the gauge picks that screw, or sets / moves the wedge there
 panel.querySelector('canvas').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!(G.on&&G.dir>0&&G.glide>=1))return;const r=e.target.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  if(Math.hypot(x,y)<r.width*.2)return;const a=Math.atan2(x,-y);if(G.ph==='hilo')select(nearBar(a));else if(G.ph==='wedge'||G.ph==='hammer')setWedge(a)});
 panel.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 // Done / Back belong to this job while it's on (buff.js and preheat.js listen to the same buttons)
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();doneBtn()}},true);
 $('tback').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();leave()}},true)});
// ---------- every frame
function step(dt,t){if(!built)return;
 if(G.needClampUp){G.needClampUp=false;if(window.__H&&__H.clampUp)__H.clampUp()}
 const live=G.on&&G.dir>0&&G.glide>=1;if(live){G.t+=dt;if(G.bot&&G.bot.job)bot(dt)}
 if(G.ph==='crank'&&live){if(G.hz<=.09&&G.crank>=SNUG&&G.crank<=OVER&&PT.id==null){G.snugT+=dt;if(G.snugT>.6)finishHang()}else G.snugT=0}
 if(G.biteT>0){G.biteT-=dt;if(G.biteT<=0&&G.ph==='shut')G.ph='hilo'}
 if(G.ph==='hilo'&&live){if(worst().w<HOK&&PT.id==null){G.doneT+=dt;if(G.doneT>.8)finishFit()}else G.doneT=0}
 if(G.ph==='wait'&&G.nextT>0){G.nextT-=dt;if(G.nextT<=0){if(G.on){G.job='gap';G.t0.gap=G.t;G.ph='wedge';introGap()}else G.ph=null}}
 if(G.ph==='stub'&&live)stubRead();
 if(G.ph==='pull'){G.pull=Math.min(1,G.pull+dt/.8);if(G.pull>=1)finishGap()}
 if(G.endT>0){G.endT-=dt;if(G.endT<=0)leave()}
 if(G.on&&!window.LOW_GFX&&typeof fin!=='undefined'&&fin)fin.uniforms.exp.value*=mix(1,.72,ease(G.glide));
 clampVis(dt);wedgeVis(dt);jointVis();handsVis(dt);stepSparks(dt);uiVis(t);
 if(G.carry&&!PLAY.tool)carryHands();
 // the orange arrow: over the clamp on its skid, then over the pipe end while you carry it
 const aw=false;ARROW.visible=false;// play/guide.js points the way now
 if(aw){ARROW.position.set(G.carry?0:SKID.x,(G.carry?PY+.55:.75)+.05*Math.sin(t*3),G.carry?.12:SKID.z);ARROW.rotation.y+=dt*1.5}}
// carrying it: your two hands on the top of the clamp, out in front (seen in first person at the bottom of the view)
function carryHands(){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;CL.updateMatrixWorld(true);
 F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,BLOCKP.getWorldPosition(V(0,0,0)));P.root.updateMatrixWorld(true)}// your right hand on the carry handle
// ---------- the jobs offer themselves on the context button
PLAY.ACTS.unshift(
 {label:'Pick up the clamp',can:()=>built&&PLAY.ready('hang')&&!PLAY.job.hang&&!G.carry&&!G.placed&&!PLAY.tool&&!S.busy&&Math.hypot(S.x-SKID.x,S.z-SKID.z)<1.0,run:pick},
 {label:()=>G.placed?'Crank the clamp':'Hang the clamp',can:()=>built&&!PLAY.job.hang&&(G.carry||G.placed)&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('hang')},
 {label:()=>G.shutDone?'Take out the hi-lo':'Lock the clamp',can:()=>built&&PLAY.ready('fit')&&!PLAY.job.fit&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('fit')},
 {label:()=>G.wAt==null?'Wedge the gap':'Check the gap',can:()=>built&&PLAY.ready('gap')&&!PLAY.job.gap&&!PLAY.tool&&!S.busy&&nearEnd(),run:()=>enter('gap')});
// ---------- a stand-in helper for the tests: bot(1) does it right, bot(0) makes the usual mistakes and still gets there
function bot(dt){const b=G.bot,good=b.good;b.w=(b.w||0)-dt;const ph=G.ph;
 if(ph==='aim'){if(b.w>0)return;if(!good&&!b.miss){b.miss=1;place(.3);b.w=1.2}else place(HUNG_Z),b.w=.6}
 else if(ph==='crank'){if(b.w>0)return;if(G.hz>.09){place(HUNG_Z);b.w=.6;return}if(!good&&G.crank>=6.2)b.over=1;const tgt=good?4.6:b.over?5.0:6.4,d=tgt-G.crank;if(Math.abs(d)>.04){PT.id=-1;crankBy(Math.sign(d)*Math.min(Math.abs(d),dt*1.8))}else PT.id=null}// its 'thumb' stays down while it cranks
 else if(ph==='shut')shutBy(dt*1.6);
 else if(ph==='hilo'){if(b.w>0)return;const w=worst();
  if(!good&&!b.wr){const i=nearBar(w.at+Math.PI);if(G.sel!==i){select(i);b.w=.3;return}applyScrew(i,dt*1.5);b.wt=(b.wt||0)+dt*1.5;if(b.wt>1)b.wr=1;return}
  if(!good&&w.w<2.2){doneBtn();return}
  const i=nearBar(w.at),v=hiloAt(barA(i));if(G.sel!==i){select(i);b.w=.3;return}if(v>.03)applyScrew(i,Math.min(dt*1.5,v/KH+.01));else{const j=nearBar(w.at+(wrapA(w.at-barA(i))>0?.5:-.5));if(j!==i){select(j);b.w=.3}}}
 else if(ph==='wedge'){if(b.w>0)return;setWedge(G.gp.t);b.w=.5}
 else if(ph==='hammer'){if(b.w>0)return;b.w=.4;const g=gapAt(G.wAt),at=WEDGE.localToWorld(V(0,.1,.03));
  if(good){if(g<1.5)blow('drive',.55);else doneBtn();return}
  if(!b.bev){b.bev=1;blow('bevel',.6,seam(G.wAt+.25,PR+.002));return}
  if(!b.od){if(g<2.7)blow('drive',1);else{b.od=1;doneBtn()}return}
  if(g>2.1)blow('side',.6);else doneBtn()}
 else if(ph==='stub')G.stub.ph=wrapA(G.stub.ph+dt*2.6)}
// ---------- start: pieces built while loading; a page opened past these jobs (?at=) finds the clamp hung, shut and gapped
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('fitup',e);return}STEPS.push(step);
 if(PLAY.before&&PLAY.before('hang')){G.placed=true;G.carry=false;G.crank=SNUG;G.hz=HUNG_Z;PLAY.job.hang={skipped:true}}
 if(PLAY.before&&PLAY.before('fit')){initFit();G.d.x=G.d.y=0;G.ov.a=.3;G.shut=BITE;G.shutDone=true;G.lever=1;JT.on=true;JT.f=1;PLAY.job.fit={skipped:true,hilo:by12(ph=>Math.abs(hiloAt(ph))),worst:.3,line:''}}
 if(PLAY.before&&PLAY.before('gap')){G.wAt=slotOf(G.gp.t);G.w=1;G.pull=1;PLAY.job.gap={skipped:true,byClock:by12(gapAt),line:''};G.needClampUp=true}};
window.__F={spots:()=>{const pv=LEVER.getWorldPosition(V(0,0,0)),up=LEVER.parent.localToWorld(LEVER.position.clone().add(V(0,.26,0))),w=worst();// screen points, for the human-like test
 const sp_=G.stub&&G.stub.ph!=null?G.stub.ph:0;
 return{gap:{tight:G.gp?G.gp.t:0,tightPt:G.gp?scr(seam(G.gp.t,PR+.01)):null,tip:WEDGE.visible?scr(WEDGE.localToWorld(V(0,.12,0))):null,wAt:G.wAt,g:G.wAt!=null?gapAt(G.wAt):null,head:WEDGE.visible?scr(WEDGE.localToWorld(V(0,.21,0))):null,stubA:scr(seam(sp_-.06)),stubB:scr(seam(sp_+.06))},pivot:scr(pv),up:scr(up),crank:scr(CRANK.getWorldPosition(V(0,0,0))),worst:{mm:w.w,at:w.at},sel:G.sel,ph:G.ph,shutDone:!!G.shutDone,
  screws:Array.from({length:NBAR},(_,i)=>{const a=barA(i),rr=PR+(G.d.x*Math.sin(a)+G.d.y*Math.cos(a))/1000+.07,q=scr(LOOP.localToWorld(V(Math.sin(a)*rr,Math.cos(a)*rr,-.045))),h=scr(LOOP.localToWorld(V(Math.sin(a)*(RB+.04),Math.cos(a)*(RB+.04),-.045)));return{i,a,tap:q,hub:h,v:hiloAt(a)}})}},G,enterHang:()=>{if(!G.carry&&!G.placed)pick();enter('hang')},enterFit:()=>enter('fit'),enterGap:()=>enter('gap'),enter,leave,pick,place,crankBy,shutBy,select,applyScrew,setWedge,blow,startStub,doneBtn,
 hiloAt,gapAt,worst,clamp:()=>CL,status:()=>({job:G.on?G.job:(!PLAY.job.hang?'hang':!PLAY.job.fit?'fit':'gap'),phase:G.ph,hint:hint(),bar:G.ph==='crank'?Math.min(1,G.crank/SNUG):G.ph==='shut'?G.shut/BITE:G.ph==='stub'?G.stub.seen.filter(Boolean).length/12:null}),
 bot:(name,good)=>{G.bot={job:name,good:!!good};if(name==='hang'){if(!G.carry&&!G.placed)pick();enter('hang')}else if(name==='fit')enter('fit');else if(name==='gap'&&!(G.on&&G.job==='gap'))enter('gap')},
 seed:()=>seed};
})();
