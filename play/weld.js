'use strict';
// play/weld.js: Step 7 to 9, Griff's root. Griff runs the 6010 root himself, downhill: hood down, he strikes just past 12 on your
// side and drags down to 6 (side 1), then goes round and runs the far side (side 2), tying in at 6 and 12. A rod burns about 15 s (game time; halved 2026-12-11 so the root isn't a 3-minute watch).
// You're his helper, and the root only goes in as well as you help it:
//  - Rod change (2 or 3 a side): he calls "Rod!", breaks the arc and holds the stinger up. Tap the hot stub to catch it (it goes in the
//    stub bucket), feather the crater with the grinder (circle your finger on the stop, three times round), then hand him a fresh rod
//    butt first (drag from the rod can to his glove, or tap the can then his glove). A slow change lets the stop go cold (cold tie-in
//    risk at that clock); a poor feather is logged too.
//  - The clamp: at half the root he says "Pull the clamp": tap to knock it off. Too early (before half) risks cracking the root.
//  - Amps: once during the root he calls "Up 2!" or "Down 2!": turn exactly that much at the welder (play/welder.js).
// You watch from beside him (Griff, the arc and the bead in view); each helper moment drops the view to your hands.
// Rules borrowed from index.html roamRoot; the bead is a ribbon in the groove that grows as he goes (ripples per rod, as index.html beadT).
// PLAY.job.root = {stops:[{clock,feather,late}], clampAt (always null now: the gear jobs pull the clamp), faults:[{clock,kind,why}], line}. window.WELD shares the bead with the grind.
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const A0=.07,SPAN=Math.PI+2*A0,N=150,ROD_=()=>PLAY.welder&&PLAY.welder()&&PLAY.level&&PLAY.level()==='journeyman'&&!window.SHORT_RODS?60:27,/* seconds a rod (Shad 15 Dec 2026): real on Journeyman, about a minute; short on Apprentice */rodSecs=()=>ROD_()*(.95+Math.random()*.1);// a side is 12 to 6 plus a tie-in past each; about 2.5 rods a side
let RB=.158;const H0=.0028,W0=.0045;// the root ribbon: its base down in the groove, crown height, half-width across the gap
const G={ph:'idle',side:1,u:0,rodT:0,rodLen:.33,rodN:0,t:0,stopT:0,stops:[],faults:[],repairs:[],clampAt:null,clampLate:0,clampOff:false,
 want:130,calls:0,call:null,callAt:null,notice:null,hot:0,said:{},bot:null,botT:0,cool:0,result:null,amps0:null,rodFaults:{},flash:0,jaw:V(0,0,0),me:false};
let T=THREE,built=false,BEAD=[],GLOW_=[],ARCL=null,CORE=null,HAZE=null,CRATER=null,STING=null,RODM=null,RODB=null,STUB=null,HELD=null,CAN=null,BUCKET=null,GR=null,CL=null;
let griff=null,wb=null,cue=null,tip=null,fade=null,BMAT=null;
// the pass Griff's running. The root by default; WELD.runPass(cfg) runs a later pass (the hot pass: play/hotpass.js) through the same
// routine: its own ribbons, speed (rods a side), heat, and no feathering, clamp or amps call unless it asks for them.
const ROOTP={name:'root',beads:BEAD,glows:GLOW_,rods:2.5*(window.PIPE_K||1),heat:1,feather:true,clamp:false,call:true,hump:true};/* clamp:false: no half-way pull any more (the gear jobs in fitup.js take it off) */let PASS=ROOTP;
const portrait=()=>innerWidth/innerHeight<1;
const sideSign=()=>G.side===1?1:-1;
const OWN=false;/* own hands: you knock the stub, feather the stop and load the rod yourself, whoever's welding (G.solo) */
const phAt=(side,u)=>side===1?-A0+u*SPAN:A0-u*SPAN;// side 1 runs 12 -> 3 -> 6 (ph up), side 2 runs 12 -> 9 -> 6 (ph down)
const clockOf=ph=>{const c=Math.round(((ph/TAU)*12%12+12)%12);return c===0?12:c};
const onPipe=(ph,r,out)=>(out||V()).set(Math.sin(ph)*r,PY+Math.cos(ph)*r,0);
/* the joint frame: the welding code works in the joint's own space, the pipeline's (the joint in the x-y plane round (0,PY,0), the
   pipe along z), and JF carries that into the world. On the pipeline it never moves, so nothing changes;
   setFrame can hang the joint anywhere, at any tilt. Meshes built in joint space hang off JF; points handed to the world (the
   arc, the crater, the camera, the sparks) go through toW, directions through toWD (toL and toLD come back). */
let JF=null,JFI=true;const JFM=new THREE.Matrix4(),JFQ=new THREE.Quaternion();
const jf=()=>{if(!JF){JF=new THREE.Group();JF.name='joint frame';scene.add(JF)}return JF},
 toW=v=>JFI?v:v.applyMatrix4(JF.matrixWorld),toWD=v=>JFI?v:v.applyQuaternion(JF.quaternion),
 toL=v=>JFI?v:v.applyMatrix4(JFM),toLD=v=>JFI?v:v.applyQuaternion(JFQ);
function setFrame(pos,quat){/* the joint's centre goes to pos, the pipe's axis turned by quat */const f=jf();f.quaternion.copy(quat);
 f.position.copy(pos).sub(V(0,PY,0).applyQuaternion(quat));f.updateMatrixWorld(true);JFM.copy(f.matrixWorld).invert();JFQ.copy(quat).invert();JFI=false}
const overall=()=>G.side===1?G.u/2:.5+G.u/2;
// ---------- the bead: one ribbon per side, samples along the groove (outer loop) so drawRange grows it as Griff goes
const ripTex=()=>canvasTex(64,16,(d,w,h)=>{for(let x=0;x<w;x++){const k=.5+.5*Math.cos(x/w*TAU),v=Math.round(120+k*90);d.fillStyle=`rgb(${v},${v+3},${v+8})`;d.fillRect(x,0,1,h)}
 d.fillStyle='rgba(30,28,26,.5)';d.fillRect(0,0,w,3);d.fillRect(0,h-3,w,3)});
// o: {r,h,w} for a later pass's ribbon (its base radius, crown, half-width); the root's by default
function beadGeo(side,o={}){const M=7,pos=new Float32Array((N+1)*M*3),col=new Float32Array((N+1)*M*3),uv=new Float32Array((N+1)*M*2),ah=new Float32Array((N+1)*M*2),idx=[],rb=o.r??RB,h0=o.h??H0,w0=o.w??W0;
 for(let i=0;i<=N;i++){const ph=phAt(side,i/N);for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=rb+h0*Math.sin(th),z=-w0*Math.cos(th),o=(i*M+k);
   pos[o*3]=Math.sin(ph)*r;pos[o*3+1]=PY+Math.cos(ph)*r;pos[o*3+2]=z;ah[o*2]=uv[o*2]=i/N*SPAN*PR/.0055;ah[o*2+1]=uv[o*2+1]=k/(M-1);
   const toe=k<2||k>M-3,c=toe?.2:.5;col[o*3]=c;col[o*3+1]=c*.97;col[o*3+2]=c*.93}}// dark slag lines along the toes: the wagon tracks
 // side 1 runs the other way round the pipe: wind its triangles the other way so both ribbons face out (side 1 was culled from outside)
 for(let i=0;i<N;i++)for(let k=0;k<M-1;k++){const a=i*M+k,b=a+1,c=a+M,d=c+1;if(side===1)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry(),P=new T.BufferAttribute(pos,3),I=new T.BufferAttribute(new Uint16Array(idx),1);
 g.setAttribute('position',P);g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('aH',new T.BufferAttribute(ah,2));/* where it is along and across, never changed: the grinder and the weave rewrite uv for their ripples (the hood's heat, play/hood.js) */g.setIndex(I);g.computeVertexNormals();g.setDrawRange(0,0);
 const gg=new T.BufferGeometry();gg.setAttribute('position',P);gg.setAttribute('color',new T.BufferAttribute(new Float32Array((N+1)*M*3),3));gg.setIndex(I);gg.setDrawRange(0,0);
 return{g,gg,M,side}}
// how far along a side the bead reaches (0..1), and the hot tail behind the arc (b: 0..1 brightness)
function setBead(side,u,hot){const B=PASS.beads[side-1],L=PASS.glows[side-1],n=Math.round(clamp(u,0,1)*N);B.mesh.visible=n>0;B.g.setDrawRange(0,n*36);
 const tailN=24,i0=Math.max(0,n-tailN),c=B.gg.attributes.color,M=B.M;L.visible=n>0&&hot>.01;B.gg.setDrawRange(i0*36,(n-i0)*36);
 if(L.visible){for(let i=i0;i<=Math.min(N,n);i++){const b=Math.exp(-(n-i)/7)*hot;for(let k=0;k<M;k++){const e=.55+.45*Math.sin(k/(M-1)*Math.PI),o=(i*M+k)*3;c.array[o]=2.6*b*e;c.array[o+1]=.85*b*e*e;c.array[o+2]=.18*b*e*e}}c.needsUpdate=true}}
// the root goes in where your hand was: each stretch you run sits as far off the middle of the gap as the rod did (o, m). No o: back to the middle
function lay(side,u0,u1,o){if(PASS!==ROOTP&&PASS.name!=='bays'||!BEAD[side-1])return;const B=BEAD[side-1],P=B.g.attributes.position,M=B.M,a=Math.max(0,Math.round(u0*N)),b=Math.min(N,Math.round(u1*N)+1);
 const BL=window.BEADLOG;
 for(let i=a;i<=b;i++){const w=W0*(BL?BL.wide(side,i):1);/* as wide as your pace left it */for(let k=0;k<M;k++)P.setZ(i*M+k,-w*Math.cos(k/(M-1)*Math.PI)+(o||0)*.85)}P.needsUpdate=true}
// a stop leaves a little hump (the crater's lip): the grind takes it down
function hump(side,u){const B=BEAD[side-1],P=B.g.attributes.position,M=B.M,ic=Math.round(u*N);
 for(let i=Math.max(0,ic-4);i<=Math.min(N,ic+2);i++){const w=Math.exp(-Math.pow((i-ic+1)/2.2,2)),ph=phAt(side,i/N);
  for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=RB+(H0+.0016*w)*Math.sin(th);P.setXYZ(i*M+k,Math.sin(ph)*r,PY+Math.cos(ph)*r,P.getZ(i*M+k))}}
 P.needsUpdate=true;B.g.computeVertexNormals()}
// ---------- sparks: streaks, white-hot to orange, bounce once off the snow (as play/buff.js)
const SN=window.LOW_GFX?240:560,SP=new Float32Array(SN*6),SC=new Float32Array(SN*6),SPK=[];let spI=0,SPARKS=null;
function sparks(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(SP,3));g.setAttribute('color',new T.BufferAttribute(SC,3));
 SPARKS=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPARKS.frustumCulled=false;scene.add(SPARKS);
 for(let i=0;i<SN;i++)SPK.push({p:V(0,0,0),v:V(0,0,0),life:1,max:0,b:0,g:0})}
const _r=V(0,0,0);
// ---------- the wire wheel's dust (ROADMAP Chapter 0 step 7): a fine grey haze of slag dust thrown off the wheel, slowing fast in the air
const DN=window.LOW_GFX?120:320,DP=new Float32Array(DN*3).fill(-9),DC=new Float32Array(DN*4),DS=new Float32Array(DN),DU=[];let duI=0,DUST=null;
// (step 9b, 20 Dec) not specks: each puff is a soft, see-through cloud of fine dust that grows as the air mixes it (about 2 cm a second) and
// thins as it grows (the same dust over a wider patch: its cover goes as the square of its first size over its size), fading out over its life;
// grey-brown (slag dust and the wire's own). The real frame (duGtsZ8ScaY at 0:20) shows no cloud at all at the wheel, so it stays faint
function dustInit(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(DP,3));g.setAttribute('color',new T.BufferAttribute(DC,4));g.setAttribute('aS',new T.BufferAttribute(DS,1));
 const m=new T.PointsMaterial({size:1,vertexColors:true,transparent:true,depthWrite:false,sizeAttenuation:true,map:canvasTex(32,32,(d,w,h)=>{const r=d.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');d.fillStyle=r;d.fillRect(0,0,w,h)})});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('void main() {','attribute float aS;\nvoid main() {').replace('gl_PointSize = size;','gl_PointSize = size * aS;')};
 DUST=new T.Points(g,m);DUST.frustumCulled=false;scene.add(DUST);
 for(let i=0;i<DN;i++)DU.push({p:V(0,0,0),v:V(0,0,0),life:1,max:0,s0:0})}
function dust(p,dir,n){if(!DUST)dustInit();for(let k=0;k<n;k++){const d=DU[duI=(duI+1)%DN];d.p.copy(p);d.v.copy(dir).add(_r.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.9)).normalize().multiplyScalar(rnd(.3,1.6));
  d.life=0;d.max=rnd(.3,.7);d.s0=rnd(.002,.004);const c=rnd(.3,.45);DC[duI*4]=c;DC[duI*4+1]=c*.95;DC[duI*4+2]=c*.88;DC[duI*4+3]=0}DUST.geometry.attributes.color.needsUpdate=true}
function stepDust(dt){if(!DUST)return;let any=false;for(let i=0;i<DN;i++){const d=DU[i];if(d.life>=d.max){if(DP[i*3+1]>-8){DP[i*3+1]=-9;DC[i*4+3]=0;any=true}continue}any=true;
  d.life+=dt;d.v.multiplyScalar(Math.exp(-dt*5));d.v.y-=.5*dt;d.p.addScaledVector(d.v,dt);DP[i*3]=d.p.x;DP[i*3+1]=d.p.y;DP[i*3+2]=d.p.z;
  const S=d.s0+.02*d.life;DS[i]=S;DC[i*4+3]=.6*(d.s0/S)*(d.s0/S)*(1-d.life/d.max)}
 if(any){DUST.geometry.attributes.position.needsUpdate=true;DUST.geometry.attributes.color.needsUpdate=true;DUST.geometry.attributes.aS.needsUpdate=true}DUST.visible=any}
/* ln: streak length times this, and a shorter life (the wire wheel's fine, short sparks: .28; ROADMAP Chapter 0 step 7) */
function emit(p,dir,spread,speed,n,ln){for(let k=0;k<n;k++){const s=SPK[spI=(spI+1)%SN];s.p.copy(p);s.v.copy(dir).add(_r.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize().multiplyScalar(speed*rnd(.4,1.2));s.life=0;s.max=rnd(.25,.9)*(ln?.55:1);s.b=0;s.g=0;s.ls=ln||1}}
function stepSparks(dt){let any=false;const cm=!!(window.LOOK&&LOOK.n);for(let i=0;i<SN;i++){const s=SPK[i],o=i*6;if(s.life>=s.max){if(SP[o+1]!==0){SP.fill(0,o,o+6);SC.fill(0,o,o+6);any=true}continue}any=true;
  s.life+=dt;s.v.y-=9.8*dt;s.v.multiplyScalar(1-.6*dt);s.p.addScaledVector(s.v,dt);
   /* Shad's photos: the spray skips along the pipe (up to three times), then off the snow once and dies */
   {toL(s.p);toLD(s.v);const rx=s.p.x,ry=s.p.y-PY,rr=Math.hypot(rx,ry);if(rr<PR+.002&&rr>.02&&Math.abs(s.p.z)<(JFI?6:.15)){const nx=rx/rr,ny=ry/rr,vn=s.v.x*nx+s.v.y*ny;if(vn<0){s.v.x-=1.55*vn*nx;s.v.y-=1.55*vn*ny;s.v.multiplyScalar(.6);if(++s.b>3)s.life=s.max}s.p.x=nx*(PR+.002);s.p.y=PY+ny*(PR+.002)}toW(s.p);toWD(s.v)}
   if(s.p.y<.01&&s.v.y<0){if(s.g)s.life=s.max;s.p.y=.01;s.v.y*=-.3;s.v.x*=.5;s.v.z*=.5;s.g=1}
  const k=1-s.life/s.max,sp=s.v.length()||1,len=(.03+sp*.024)*(s.ls||1);SP[o]=s.p.x;SP[o+1]=s.p.y;SP[o+2]=s.p.z;SP[o+3]=s.p.x-s.v.x/sp*len;SP[o+4]=s.p.y-s.v.y/sp*len;SP[o+5]=s.p.z-s.v.z/sp*len;
  if(cm){const w=k>.85?.62:.36;SC[o]=w;SC[o+1]=.8*w;SC[o+2]=.2*w;SC[o+3]=.3;SC[o+4]=.24;SC[o+5]=.06}/* the comic look paints glow over .26 flat yellow and over .5 white (under .24 it inks a black ring): yellow streaks, white when fresh */
  else{const h=.35+.65*k;SC[o]=3.2*h;SC[o+1]=(1.1+1.3*k)*h;SC[o+2]=(.15+.9*k*k*k)*h;SC[o+3]=1.5*h;SC[o+4]=.38*h;SC[o+5]=.04*h}}/* orange-yellow heads, orange tails, white-hot only when fresh (brighter than this the tone curve washes them white) */
 if(any){SPARKS.geometry.attributes.position.needsUpdate=true;SPARKS.geometry.attributes.color.needsUpdate=true}}
// smoke (Shad's photos): grey-blue wisps curling up off the arc round his hood and drifting off. One Points draw, made while loading.
const SMN=window.LOW_GFX?36:80,SMP=new Float32Array(SMN*3),SMC=new Float32Array(SMN*4),SMK=[];let smI=0,SMOKE=null,smAny=true;
function smoke(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(SMP,3));g.setAttribute('color',new T.BufferAttribute(SMC,4));
 SMOKE=new T.Points(g,new T.PointsMaterial({size:window.LOW_GFX?.24:.2,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,sizeAttenuation:true}));SMOKE.frustumCulled=false;SMOKE.renderOrder=2;scene.add(SMOKE);
 for(let i=0;i<SMN;i++){SMK.push({p:V(0,-9,0),v:V(0,0,0),life:1,max:0,ph:0});SMP[i*3+1]=-9}}
function puff(p){const s=SMK[smI=(smI+1)%SMN];s.p.copy(p);s.v.set(rnd(-.03,.03),rnd(.16,.28),rnd(-.03,.03));s.life=0;s.max=rnd(2,3.2);s.ph=rnd(0,TAU);smAny=true}
function stepSmoke(dt,t){if(!SMOKE||!smAny)return;let any=false;const lit=arcOn?ARCL.intensity/7:0,L=ARCL.position,dim=DAY?1:.55,C=cam.position;
 for(let i=0;i<SMN;i++){const s=SMK[i],o=i*4;if(s.life>=s.max){if(SMP[i*3+1]>-8){SMP[i*3+1]=-9;SMC[o+3]=0;any=true}continue}any=true;s.life+=dt;const f=s.life/s.max;
  s.v.x+=Math.sin(t*1.9+s.ph)*.16*dt;s.v.z+=Math.cos(t*1.4+s.ph*1.3)*.16*dt;s.v.y+=.04*dt;if(s.p.y>PY+PR+.2){s.v.x+=.14*dt;s.v.z+=.2*dt}s.v.multiplyScalar(1-.25*dt);s.p.addScaledVector(s.v,dt);/* curls as it rises; once it's up round his hood the breeze takes it off sideways */
  const d2=s.p.distanceToSquared(L),b=lit/(1+d2*40);SMP[i*3]=s.p.x;SMP[i*3+1]=s.p.y;SMP[i*3+2]=s.p.z;
  SMC[o]=(.5+.3*b)*dim+.1*b;SMC[o+1]=(.55+.36*b)*dim+.14*b;SMC[o+2]=(.66+.5*b)*dim+.2*b;SMC[o+3]=.8*Math.min(1,f*4)*(1-f)*Math.max(0,Math.min(1,(s.p.distanceTo(C)-.2)/.35))}/* and thins out right in front of the eye (through the hood it drifts past the lens) *//* (the soft dot is mostly a third opaque or less, so it's still there as it clears his hood) */
 smAny=any;SMOKE.geometry.attributes.position.needsUpdate=true;SMOKE.geometry.attributes.color.needsUpdate=true}
// the comic look draws nothing see-through, so there the smoke is a few solid grey-blue puffs it outlines like cartoon clouds: they swell as they
// rise and shrink away. Not through the hood (they'd pass right over the lens). Made while loading, one shared shape and colour
const CLN=window.LOW_GFX?5:8,CLK=[];let clI=0,clAny=false;
function clouds(){const bs=[[0,0,0,1],[.75,.15,.1,.7],[-.7,.1,-.1,.75],[.1,.55,0,.65]].map(([x,y,z,r])=>new T.IcosahedronGeometry(r,1).translate(x,y,z)),g=THREE.BufferGeometryUtils.mergeBufferGeometries(bs);bs.forEach(b=>b.dispose());const m=new T.MeshStandardMaterial({color:0xa3aec0,roughness:1});/* four lumps: a cartoon cloud, not a ball */for(let i=0;i<CLN;i++){const o=new T.Mesh(g,m);o.visible=false;o.castShadow=o.receiveShadow=false;scene.add(o);CLK.push({o,p:V(0,0,0),v:V(0,0,0),life:1,max:0,ph:0})}}
function cloud(p){const c=CLK[clI=(clI+1)%CLN];c.p.copy(p);c.v.set(rnd(-.03,.03),rnd(.14,.22),rnd(-.03,.03));c.life=0;c.max=rnd(1.3,2.1);c.ph=rnd(0,TAU);clAny=true}
function stepClouds(dt,t){if(!clAny)return;const show=!!(window.LOOK&&LOOK.n)&&!(G.gm&&G.lens);let any=false;
 for(const c of CLK){if(c.life>=c.max){c.o.visible=false;continue}any=true;c.life+=dt;const f=Math.min(1,c.life/c.max);
  c.v.x+=Math.sin(t*1.7+c.ph)*.14*dt+(c.p.y>PY+PR+.2?.14:.03)*dt;c.v.z+=Math.cos(t*1.3+c.ph)*.14*dt+(c.p.y>PY+PR+.2?.2:0)*dt;c.v.multiplyScalar(1-.2*dt);c.p.addScaledVector(c.v,dt);
  c.o.visible=show&&f<1;c.o.position.copy(c.p);c.o.rotation.set(c.ph+t*.4,c.ph*1.7,0);c.o.scale.setScalar((.01+.04*f)*(f<.75?1:Math.max(0,(1-f)/.25)))}clAny=any}
// ---------- the kit: stinger (jaw and handle, the rod in it), a stub, the rod in your hand, rod can, stub bucket. One mesh each,
// coloured by vertex so the stinger and the can are one draw call apiece.
function painted(parts){const gs=[];for(const[geo,hex,m]of parts){const g=(geo.index?geo.toNonIndexed():geo);if(m)g.applyMatrix4(m);const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!/^(position|normal|color)$/.test(k))g.deleteAttribute(k);gs.push(g)}
 return T.BufferGeometryUtils.mergeBufferGeometries(gs)}
const MX=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1));
function kit(){const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.35});
 // stinger: origin at the jaw, +z back along the handle
 STING=new T.Mesh(window.TOOLS&&TOOLS.stinger?TOOLS.stinger():painted([[new T.BoxGeometry(.026,.024,.055),0x8a5a2e,MX(0,0,.02)],[new T.CylinderGeometry(.018,.02,.15,10),0x1b1c1e,MX(0,0,.12,Math.PI/2)],[new T.CylinderGeometry(.011,.011,.12,6),0x111111,MX(0,-.02,.25,Math.PI/2+.4)]]),mat);
 // a 5/32" 6010 rod, 14" long: bare butt (grey steel) then the flux (tan); local +y from the tip (0) to the butt (1)
 const rodG=()=>painted([[new T.CylinderGeometry(.0028,.0019,.004,12),0x8f8474,MX(0,.002,0)],[new T.CylinderGeometry(.0028,.0028,.31,12,1,true),0xb3a48f,MX(0,.159,0)],[new T.CylinderGeometry(.0021,.0028,.004,12,1,true),0x7d7264,MX(0,.316,0)],[new T.CylinderGeometry(.002,.002,.037,12),0x9a9da2,MX(0,.3365,0)]]);
 RODM=new T.Mesh(rodG(),mat);RODB=new T.Mesh(painted([[new T.CylinderGeometry(.0028,.0028,1,12),0xb3a48f,MX(0,.5,0)]]),mat);/* the tip end of a bent rod */HELD=new T.Mesh(rodG(),mat);
 STUB=new T.Mesh(painted([[new T.CylinderGeometry(.0030,.0026,.008,12),0x2a2521,MX(0,.004,0)],[new T.CylinderGeometry(.0028,.0029,.022,12),0x6f6252,MX(0,.019,0)],[new T.CylinderGeometry(.002,.002,.03,12),0x8d8f93,MX(0,.045,0)]]),mat);
 // the rod pail (ROADMAP Chapter 0 step 4): a steel pail on the snow by the joint, the rods standing butt up the way most welders keep
 // them, with a wire bail the helper carries it by (laid down on the rim while it sits). Origin at the bottom; the stub bucket on the snow
 const sg=(a,b,r,c)=>{const d=b.clone().sub(a),l=d.length();return[new T.CylinderGeometry(r,r,l,6),c,new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))]};
 const cg=[[new T.CylinderGeometry(.125,.1,.25,24,1,true),0x5f666c,MX(0,.125,0)],[new T.CircleGeometry(.1,24),0x50555a,MX(0,.003,0,-Math.PI/2)],
  [new T.TorusGeometry(.125,.005,5,28),0x464c51,MX(0,.249,0,Math.PI/2)],[new T.TorusGeometry(.113,.0035,5,28),0x464c51,MX(0,.15,0,Math.PI/2)],[new T.TorusGeometry(.105,.0035,5,28),0x464c51,MX(0,.055,0,Math.PI/2)]];
 for(let i=0;i<18;i++){const a=i*2.4,r=.014+.08*Math.sqrt((i+.5)/18),x=Math.cos(a)*r,z=Math.sin(a)*r,b=V(x*.6,.012,z*.6),t=V(x*1.1,.368,z*1.1),m=b.clone().lerp(t,.896);/* 14" rods, bare butt up, fanned a touch */
  cg.push(sg(b,m,.0028,0xb3a48f),sg(m,t,.002,0x9a9da2))}
 CAN=new T.Mesh(painted(cg),mat);CAN.material.side=T.DoubleSide;
 {const bl=new T.Mesh(painted([[new T.TorusGeometry(.127,.006,6,32,Math.PI),0x1e2124,new T.Matrix4().makeScale(1,1.25,1)],[new T.CylinderGeometry(.016,.016,.1,10),0x141517,MX(0,.159,0,0,0,Math.PI/2)],[new T.SphereGeometry(.011,8,6),0x1e2124,MX(.127,0,0)],[new T.SphereGeometry(.011,8,6),0x1e2124,MX(-.127,0,0)]]),mat);bl.position.y=.235;CAN.add(bl);CAN.userData.bail=bl}/* the bail: a wire arc standing .14 over its ears, a black grip at the top */
 BUCKET=new T.Mesh(painted([[new T.CylinderGeometry(.11,.095,.24,14,1,true),0xd9d4c4,MX(0,.12,0)],[new T.CircleGeometry(.095,14),0x3a332c,MX(0,.03,0,-Math.PI/2)]]),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
 for(const m of[STING,RODM,RODB,HELD,STUB,CAN,BUCKET]){m.visible=false;scene.add(m)}}
// ---------- build at load: every light and material now, so the loading warm-up compiles them (the arc light starts at zero)
function build(){T=THREE;RB=PR-.0034;const rt=ripTex();rt.wrapS=T.RepeatWrapping;
 const bm=BMAT=new T.MeshStandardMaterial({vertexColors:true,map:rt,roughness:.5,metalness:.3}),gm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
 for(const s of[1,2]){const B=beadGeo(s);B.mesh=new T.Mesh(B.g,bm);B.mesh.visible=false;BEAD.push(B);jf().add(B.mesh);const L=new T.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;GLOW_.push(L);jf().add(L)}
 ARCL=new T.PointLight(0xd6e6ff,0,4.5,2);ARCL.position.set(.3,PY+.3,-.2);scene.add(ARCL);
 CORE=glowSprite([30,30,36],.05,V(0,PY+PR,0));HAZE=glowSprite([2,2.4,3.6],.5,V(0,PY+PR,0));CRATER=glowSprite([3,1,.2],.04,V(0,PY+PR,0));for(const s of[CORE,HAZE,CRATER])s.visible=false;
 sparks();smoke();clouds();kit();
 GR=window.TOOLS?TOOLS.grinder({size:4.5,disc:'wheel',side:'left'}):new T.Group();GR.visible=false;scene.add(GR);
 CL=window.__F&&__F.clamp&&__F.clamp();// fitup.js's clamp, the one hung on the joint
 griff=window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff;
 mkCB();if(PLAY.before('root'))skip();built=true;STEPS.push(step)}
// started at a later job: the root's in, the clamp's off and lying on the snow
function skip(){for(const s of[1,2])setBead(s,1,0);/* the clamp: fitup.js puts it where the job order says (on the skid past 'unclamp') */G.ph='done';PLAY.job.root={skipped:true,stops:[],clampAt:.5,faults:[],line:''};G.result=PLAY.job.root}
const CL_REST=()=>({p:V(.85,.06,1.2),q:new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2)});
// knocked off: fitup.js puts an un-hung clamp back on its skid; its own tween (G.anim) carries it there
let clT=null;function clampAway(f){if(!CL&&window.__F&&__F.clamp)CL=__F.clamp();if(!CL)return;const F=window.__F&&__F.G;if(F){F.placed=false;F.carry=false;F.anim=f>=1?null:{t:0,dur:1.2,p0:CL.position.clone(),q0:CL.quaternion.clone()};return}const r=CL_REST();if(f>=1){CL.position.copy(r.p);CL.quaternion.copy(r.q);CL.visible=true;return}
 if(!clT)clT={p:CL.position.clone(),q:CL.quaternion.clone(),f:0}}
function stepClampOff(dt){if(!clT||!CL)return;clT.f=Math.min(1,clT.f+dt/1.3);const f=clT.f,r=CL_REST(),e=f<.5?2*f*f:1-2*(1-f)*(1-f);
 CL.position.lerpVectors(clT.p,r.p,e);CL.position.y+=Math.sin(f*Math.PI)*.35;CL.quaternion.copy(clT.q).slerp(r.q,e);if(f>=1)clT=null}
// ---------- the job: walk up to Griff at the joint; you're on the root till it's in
PLAY.ACTS.unshift({label:()=>PLAY.welder()?'Run the root':'Help Griff on the root',can:()=>built&&PLAY.ready('root')&&!PLAY.job.root&&!PLAY.tool&&!S.busy&&Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6,run:()=>enter()});
const crewG=()=>(window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff)||null;// looked up live: the crew can be built (or rebuilt) after this file
// the root starts from scratch even when the tacks (play/tack.js) ran through runPass first and left their own pass and counts behind
function rootFresh(){if(!G.u&&G.side===1&&window.BEADLOG)BEADLOG.fresh();if(PASS===ROOTP){if(!G.u&&G.side===1)for(const s of[1,2])lay(s,0,1,0);return}PASS=ROOTP;strikeClear();Object.assign(G,{stops:[],faults:[],repairs:[],rodFaults:{},clampAt:null,clampLate:0,clampOff:false,calls:0,called:false,callDone:false,
 call:null,callAt:null,notice:null,cool:0,result:null,leaving:false,rodCalled:false,swapped:false,offT:0,fly:null,crater:null,stopSide:null,stopU:null,feather:null,handsOff:false,
 stubOut:false,caught:false,handed:false,tkS:null,ti:0,tacks:0,tkSideDone:false,fuIn:false})}
function enter(){rootFresh();griff=crewG();G.gm=PLAY.welder();G.ph='rod';const FU=PLAY.job.fitup;if(FU&&FU.faults&&!G.fuIn){G.fuIn=true;for(const x of FU.faults)G.faults.push(Object.assign({},x))}/* a bad fit-up he welded anyway (fitup.js) */const BY=PLAY.job.bays;if(BY&&BY.faults&&!G.byIn){G.byIn=true;for(const x of BY.faults)G.faults.push(Object.assign({},x))}/* the no-tack bays are root too (tack.js) */G.side=1;G.u=0;G.rodN=0;G.t=0;G.stopT=G.t;G.rodLen=0;G.first=true;G.held=false;G.grab=false;G.want=window.AMPS?AMPS.WANT:130;
 G.amps0=window.AMPS?AMPS.amps:130;PLAY.tool=TOOL;$('camb').style.display='none';
 
 G.solo=OWN;if(G.gm){gmStart();if(!G.solo)PLAY.say(pick(["Helper: Rods are warm. Hood down, I've got you.","Helper: Can's full. Burn 'em in, Griff."]),4);return}
 helperTo('hands');griffTo(1,'idle');
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove (or click the can, then his glove)');
 PLAY.say("Griff: Hood's down. Rod, butt end first. Let's go.",4)}
const TOUCH=matchMedia('(pointer:coarse)').matches;
const rodTip=()=>G.solo?(TOUCH?'Drag a rod from the can to your glove (or tap the can, then your glove)':'Drag a rod from the can to your glove'):TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove';
const MINE=()=>!!(window.MYROD&&MYROD.on());/* your own rod changes on the root: play/rodchange.js */
const SPAN_M=()=>Math.abs(phAt(1,1)-phAt(1,0))*PR;/* a side of the joint, metres */
const beadU=()=>Math.max(G.u,G.top||0);/* where the bead's got to: past the rod while you run up it from an inch back */
const SOLO=()=>!!G.solo&&(G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod');/* solo, between rods: the helper's touches, the helper's camera */
// where Griff and you are: Griff crouched at the joint on the side he's running, facing it; you beside him
function griffTo(side){if(!griff)return;SMG.on=false;/* moved bodily: his stinger comes with him */G.lnA=0;griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);
 G.nextMax=rodSecs();const n=rodStance(side,side===G.side?G.u:0,G.nextMax),sp=spotOf(n,side);G.st=n;G.nx=null;G.bend=G.bendA=rodBend(n,side,side===G.side?G.u:0,G.nextMax);griff.place(sp.x,sp.z,sp.ry);griff.setMode(STN[n].mode);if(griff.drv)griff.drv.fade=1;/* he's just been moved round to this side: no slow blend from the old stance */
 cardboard(n==='kneel'?sp:null);freeHand()}
function helperTo(v){const s=sideSign();S.x=s*.75;S.z=-s*1.0;/* Shad 11 Dec: on the far side you stood behind his back; now you face him across the joint on both sides */S.yaw=Math.atan2(S.x-s*.1,S.z);S.pitch=-.3}
// first person: your body kneels just behind the camera, facing where you look (your arms reach into view for the helper moments)
function helperAt(cp,cl){let hx=cl.x-cp.x,hz=cl.z-cp.z;const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;let x=cp.x-hx*.3,z=cp.z-hz*.3;if(Math.abs(x)<.45)x=(x<0?-1:1)*.45;S.x=x;S.z=z;S.yaw=Math.atan2(-hx,-hz);S.pitch=-.3}
// ---------- Griff's stinger: welding (tip on the arc) or held up for a rod change (the stub pointing at you)
const _d=V(0,0,0),_n=V(0,0,0),_tv=V(0,0,0),_j=V(0,0,0),_h=V(0,0,0),_q=new THREE.Quaternion(),Z1=V(0,0,1),Y1=V(0,1,0);
function arcPoint(out){const p=onPipe(phAt(G.side,G.u),PR+.0005,out);if(G.off)p.z+=G.off;return toW(p)}/* G.off: your thumb across the joint (play/runrod.js), 0 when Griff runs it himself */
/* the welder role, a pass you run with your thumb (play/runrod.js): the strike waits for your thumb, travel follows it, lifting it breaks the arc ('lift') */
const TH=()=>!!(G.gm&&window.RUNROD&&RUNROD.active()),WELDING=()=>G.ph==='weld'||G.ph==='lift'&&TH();
function poseWeld(tipP,ph){const s=sideSign();G.phNow=ph;_n.set(Math.sin(ph),Math.cos(ph),0);_tv.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(s);
 {/* drag, all the way round (Shad's Q2): the stinger end leans the way he's travelling and the tip trails, 27 deg over the top and
   down the sides, easing to 10 deg at 6 so the rod points up into the joint from below; a 4 deg lean toward his own side; never a push */
  const e=Math.max(0,Math.min(1,(Math.abs(ph)-2)/(Math.PI-2))),a=(27-17*e*e*(3-2*e))*Math.PI/180;_d.copy(_n).multiplyScalar(Math.cos(a)).addScaledVector(_tv,Math.sin(a)).add(_r.set(0,0,s*.07)).normalize();toWD(_d)}
 const j=placeSting(tipP,_d,G.ph==='weld'||G.ph==='lift'?armLen(ph):G.rodLen);stance(ph,tipP);return j}
// seen from outside, the stinger comes in as the rod burns only as far as his arm can follow it: all the way over the top, less from 3 o'clock down
// (a 5 cm stub under the pipe pulled the handle 10 cm out of his hand). Through the hood the rod's its real length (play/hood.js)
function armLen(ph){const c=Math.abs(ph)*6/Math.PI,f=clamp((c-2.6)/.9,0,1),g=clamp((c-3.7)/.6,0,1);return Math.max(G.rodLen,.10+.18*f+.05*g)}
/* pose fix step 3 (Shad's Q3, Q4, Q17): one stance a rod, picked when the rod before it stops, from the clock the next rod will run through:
   stand bent at the hips for 11-1 (free hand flat on the pipe), squat on his heels for 2-4, one knee down on a piece of cardboard for 5-6
   (side 2 mirrored; at the sides and bottom his free hand holds his stinger forearm, elbows in). While you deal with the stub he stands,
   shuffles to the next rod's spot and settles into it; nothing changes under the arc. Spots: d out from the pipe's centre, z along it from
   the joint (his right hand toward the joint), yaw turned in toward the joint. */
const STF=1.5;/* seconds to get up or down: quicker reads as a lurch */const STN={stand:{mode:'idle',d:.7,z:.35,yaw:.2,bend:0,drop:.2,lean:.42},/* bend: see rodBend */squat:{mode:'crouch',d:.75,z:.15,yaw:.9,bend:0,drop:.13,lean:-.35,lean2:.3},kneel:{mode:'kneel',d:.6,z:.15,yaw:.6,bend:0,drop:.17,lean:0,lean2:-.12,back:-.45}};/* DUCK, PARKED (18 Dec night, Chapter 0 step 2, waiting on Shad): his head ducked under the pipe at the bottom. Kneeling .7 out, turned .3,
   bowed in (lean2 .25) with his upper back arched (crew.js arch) to look up, the hood in to 20 cm by 5:30, and the stinger handle held level
   under the joint. Judged 6.5 (the old pose: head above the pipe looking down at the joint); it trips check_pose (face over 45 deg off the
   arc at 6, hood under 20 cm, grip), so it's off. ?duck=1 in the address turns it on */
const DUCK=/[?&]duck=1/.test(location.search);if(DUCK)Object.assign(STN.kneel,{d:.7,yaw:.3,drop:.25,lean2:.25});/* kneel: sinks .17 and sits up a little toward the bottom (4:25 to 5:30, KR) so he sees up into it and his hood stays off the steel; back: how far he sits back out from under with the arc off, so the hood clears the pipe going up *//* low: in along the pipe and (squatting) turned to the joint, so the stinger's in front of him and his left hand holds that wrist with the elbow bent (at z .30 it was out of reach, the arm locked straight across his chest); squatting a little further back and sat up keeps his hood off the stinger and his hands (from 2 o'clock). Kneeling turned any further, his grip slipped at the very bottom */
/* the stance whose comfortable reach covers the most of where this rod will run (side 2 mirrored onto 12 to 6): standing reaches 12 to
   3:30, squatting 2:30 to 4:45 (sat back off his hands, his stinger hand comes up short past that), kneeling 3:30 to 6 and the tie-in past it; a long rod over the top stands, one that ends at 6 kneels */
const REACH={stand:[0,3.5],squat:[2.5,4.75],kneel:[3.5,6.3]};
const mclk=(side,u)=>{const c=Math.abs(phAt(side,u))/TAU*12;return c};
function rodStance(side,u0,mx){const a=mclk(side,u0),b=mclk(side,Math.min(1,u0+(mx||ROD_())/(PASS.rods*ROD_())));let best='stand',bv=-1;
 for(const n of['stand','squat','kneel']){const r=REACH[n],v=Math.min(b,r[1])-Math.max(a,r[0]);if(v>bv+1e-6){bv=v;best=n}}return best}
/* the rod's bend: none. Shad's playtest (18 Dec night): "the welding rods look all bent up and weird looking, make them straight and realistic".
   Every rod goes in straight; the old bend (46 degrees squatting, 77 kneeling) stays here only as the stances' bend:0 */
function rodBend(n,side,u0,mx){return 0;const e=STN[n].bend;if(e||n!=='stand')return e;let c=((phAt(side,Math.min(1,u0+(mx||ROD_())/(PASS.rods*ROD_())))/TAU)*12%12+12)%12;if(c>6)c=12-c;return c>=3?.4:0}
function spotOf(n,side){const s=side===1?1:-1,e=STN[n],c=toW(V(0,PY,0));return{x:c.x+s*e.d,z:c.z+s*e.z,ry:-s*Math.PI/2-e.yaw}}
const _lw=V(0,0,0),_ln=V(0,0,0);let FHA=.6,FHZ=.2,AUTOM=.15;/* free hand: angle round from the top toward him, and along the pipe from where he stands */
function bodyAt(fw,rt,y,o){/* a point in his own frame where he stands now: fw ahead, rt to his right */const r=griff.root,a=r.rotation.y;return(o||V(0,0,0)).set(r.position.x+Math.sin(a)*fw-Math.cos(a)*rt,y,r.position.z+Math.cos(a)*fw+Math.sin(a)*rt)}
function freeHand(ph){if(!griff)return;/* Shad's Q4: flat on the pipe over the top, his stinger wrist at the sides and bottom. Taken by stance (it only changes
 between rods): standing (the rods over the top) flat on the pipe; squatting or kneeling, his stinger wrist. Standing, holding that wrist at 1:30
 to 2 his arm had to cross his chest, with no elbow spot clear of his chest, his face and a bad roll (pose fix, step 3) */
 const arc=(WELDING()||G.ph==='strike'&&!(STN[G.st||'stand'].back&&(!G.nod||G.leanIn)))&&ph!=null;/* kneeling: his hand stays on his thigh until he's nodded and leaned in */if(!arc&&G.nx){griff.reach('l',null,{k:2});return}/* let go a little slower: he's straightening up at the same time *//* getting up, moving over and settling into the new stance: hand off (reaching for his thigh while he sank into a squat, his elbow swung 8 cm a frame: the welder role's rod change, the crew hand's feather starting mid-squat); goStance puts it back once he's set */
 /* squatting or kneeling: on his stinger wrist from the strike (both hands set before the arc), and between rods resting on his left thigh
    (up in both stances), the way a hand squats. Holding that wrist between rods too, his arm locked straight across under his face */
 if((G.st||'stand')!=='stand'&&!arc){griff.reach('l',null,{bone:'thigh_l',to:'calf_l',f:.6,up:.07,k:3,v:.35});return}/* between rods, squatting or kneeling: on his left thigh short of the knee */
 brace(ph)}
/* Shad's photos (12 Dec): at every clock his left glove is braced on the pipe beside the joint, a little above the arc on his own side (over
   the top his forearm lies along the pipe), or on the clamp's near ring when a clamp is on. BRA: how far above the arc (rad); BRZ: out from the joint */
const BRA={stand:.5,squat:.5,kneel:.55},BRZ={stand:.16,squat:.13,kneel:.13};
function brace(ph){const s=sideSign(),st=G.st||'stand',a=Math.max(.35,Math.min(2.7,Math.abs(ph??phAt(G.side,G.u))-BRA[st])),F=window.__F,c=F&&F.G&&F.G.placed&&F.clamp&&F.clamp();
 _ln.set(s*Math.sin(a),Math.cos(a),0);if(c)_lw.set(0,PY,c.position.z+s*.07).addScaledVector(_ln,PR+.04);else _lw.set(0,PY,s*BRZ[st]).addScaledVector(_ln,PR-.008);/* (the palm settles 2 to 5 cm above the point it is given: on the ring its top is 6 cm off the pipe) */
 griff.reach('l',_lw,{flat:_ln,k:3,v:.35})}
function stance(ph,tip){if(!griff||G.handsOff)return;if(DUCK&&griff.archMax==null)Object.assign(griff,{archMax:.6,neckUp:1});const st=G.st||'stand',c=Math.cos(ph),low=Math.max(0,-c);
 G.lnA=0;/* pose fix: the old head back-off nudge built up over every rod (bent over the stinger his head is always near his hand) and pulled him off the handle; the stance spots keep his head clear */
 stanceBody(st,ph);freeHand(ph)}
/* within a rod only the lean and the sink change, slowly: standing, his knees give from 2 o'clock as the arc goes under; squatting he sits up
   to look down at it, then leans in from 4; the reach can add a little more lean (all of it standing) */
const SQH=.2;/* how far a half squat stands him up from the clip's full one */const KR=low=>Math.max(0,Math.min(1,(low-.66)/.3));/* the kneel's sink and sit-up: 4:25 to 5:30 */
function stanceBody(st,ph){const c=Math.cos(ph),low=Math.max(0,-c);
 griff.drop&&griff.drop(st==='stand'?STN.stand.drop*Math.max(0,Math.min(1.6,(.5-c)/.5)):st==='squat'&&c>0?-SQH*Math.min(1,c/.26):STN[st].drop*(st==='kneel'?KR(low):Math.min(1,low/.5)));/* squatting above 3 o'clock he's in a half squat, sinking to the full one by 3 (down on his heels at 2:30 his head was 15 cm over the joint and his hands under his hood) *//* kneeling he sinks from 4:25 to 5:30, with the lean: before that his left elbow needs the room */
 const e=STN[st],out=e.back&&!arcOn&&!G.nod?e.back:0;griff.lean&&griff.lean(out+e.lean+((e.lean2??e.lean)-e.lean)*(st==='kneel'?KR(low):Math.max(0,Math.min(1,(low-.5)/.37)))+hoodTrim(st,out));/* the clip is already bent over him; a negative lean sits him up to look down at the arc, easing to lean2 from 4 to 5 o'clock as it goes under */
 griff.autoMax&&griff.autoMax(st==='stand'?.45:AUTOM)}
/* Shad's photos: his hood comes right down over the arc, 20 to 30 cm off it. Each stance's lean gets it near; from the strike on, a trim on the
   lean holds the hood's nearest point at about 27 cm (24.5 kneeling, where leaning back strains his stinger arm; at 23.5 it dipped under 20 cm at 7 o'clock as he sits up, the welder role's no-tack root), kept per stance and per 15 degrees round the joint (both sides alike: 7 o'clock starts where 5 o'clock left off), from rod to rod.
   It's measured where the hood sits when down, so it settles while he's still nodding it shut */
const HT={stand:.12,squat:.04,kneel:-.3},HTT={stand:.27,squat:.27,kneel:.245,kneelLow:DUCK?.2:.245},HTB={stand:[],squat:[],kneel:[]},_hv=V(0,0,0),_ha=V(0,0,0),_hm=new THREE.Matrix4();let HSM=null;
function hoodNear(){const hs=griff.hoodG&&griff.hoodG.children[0],m=hs&&hs.children[0];if(!m||!m.geometry)return null;const ps=m.geometry.attributes.position;
 const H=griff.bones.Head,hk=H.scale.x;if(hk!==1){H.scale.setScalar(1);H.updateMatrixWorld(true)}/* the welder role through the hood (gmCam): his head's shrunk out of the lens, hood and all. Measured shrunk, the hood read about 17 cm further off than it was and the trim leaned him in too far (into the pipe at the bottom) */
 if(!HSM||HSM.m!==m){HSM={m,ix:[]};for(let i=0;i<ps.count;i+=13)HSM.ix.push(i)}arcPoint(_ha);_hm.multiplyMatrices(griff.hoodG.parent.matrixWorld,m.matrix);/* down, the hood's two pivots cancel */let d=9;for(const i of HSM.ix){_hv.fromBufferAttribute(ps,i).applyMatrix4(_hm);const e=_hv.distanceToSquared(_ha);if(e<d)d=e}
 if(hk!==1){H.scale.setScalar(hk);H.updateMatrixWorld(true)}return Math.sqrt(d)}
function hoodTrim(st,out){if(!(st in HT))return 0;const b=HTB[st],x=Math.min(Math.PI-1e-6,Math.abs(phAt(G.side,G.u)))/Math.PI*12,i=Math.floor(x),f=x-i,v0=b[i]??htNear(b,i,HT[st]),v1=b[i+1]??v0;
 if((WELDING()||G.ph==='strike'&&griff.drv&&Math.abs(griff.drv.leanT-griff.drv.lean)<.08)&&!out&&!G.nx&&griff.hoodG&&griff.hoodG.parent){/* at the strike, only once his body has caught up with its lean, or the trim runs ahead and he nods his hood into the pipe */
  const d=hoodNear(),tg=st==='kneel'?HTT.kneel+(HTT.kneelLow-HTT.kneel)*KR(Math.max(0,-Math.cos(phAt(G.side,G.u)))):HTT[st];/* kneeling, the hood comes in to 20 cm by 5:30 as his head ducks under the pipe */if(d!=null){const e=(d-tg)*WDT*5;b[i]=Math.max(-.6,Math.min(.4,v0+e*(1-f)));b[i+1]=Math.max(-.6,Math.min(.4,v1+e*f))}}
 return v0+(v1-v0)*f}
function htNear(b,i,v){for(let d=1;d<=12;d++){if(b[i-d]!=null)return b[i-d];if(b[i+d]!=null)return b[i+d]}return v}
/* the next rod's stance: he stands up if he's down, shuffles sideways to its spot, then settles into it (0.9 s) */
function goStance(){if(!griff||!G.nx)return;const nx=G.nx,sp=spotOf(nx,G.side),D=griff.drv;G.nxT=(G.nxT||0)+WDT;
 if(G.nxS===0){const far=Math.hypot(griff.root.position.x-sp.x,griff.root.position.z-sp.z)>.04,low=D&&D.mode!=='idle'&&nx!=='stand';freeHand();
  if(!far)G.nxS=3;else if(low){/* squat <-> kneel: he shifts over on his heels as he drops the knee, no standing up */G.nxG={x:griff.root.position.x,z:griff.root.position.z,ry:griff.root.rotation.y};G.nxS=4;G.nxT=0;griff.setMode(STN[nx].mode,STF);G.st=nx;if(nx==='kneel')cardboard(sp)}
  else{if(D&&D.mode!=='idle'){griff.setMode('idle',STF);if(G.st==='kneel')cardboard(null)}G.nxS=1;G.nxT=0}}
 if(G.nxS===4){const f=Math.min(1,G.nxT/STF),e=f*f*(3-2*f),g=G.nxG;griff.place(g.x+(sp.x-g.x)*e,g.z+(sp.z-g.z)*e,g.ry+Math.atan2(Math.sin(sp.ry-g.ry),Math.cos(sp.ry-g.ry))*e);if(f>=1){G.nx=null;freeHand()}return}
 if(G.nxS===1&&G.nxT>(D&&D.old&&D.old!=='idle'?STF:0)&&(!D||((D.lean||0)<.22&&Math.abs(D.drop||0)<.04)||G.nxT>1.5)){/* straightened up before he walks */griff.go([[sp.x,sp.z]],sp.ry,{strafe:true});G.nxS=2}
 if(G.nxS===2&&!griff.busy())G.nxS=3;
 if(G.nxS===3){G.st=nx;griff.setMode(STN[nx].mode,STF);if(nx==='kneel')cardboard(sp);G.nxS=5;G.nxT=0}
 if(G.nxS===5&&G.nxT>=STF){G.nx=null;freeHand()}}/* set: the strike can go */
/* the cardboard he kneels on: dropped flat under his right knee, picked up when he gets up off it */
let CB=null;function mkCB(){CB=new T.Mesh(new T.BoxGeometry(.42,.006,.34),new T.MeshStandardMaterial({color:0x9a7b55,roughness:1}));CB.visible=false;CB.receiveShadow=true;CB.userData.f=1;scene.add(CB)}
function cardboard(sp){if(!CB)return;if(!sp||!griff){CB.visible=false;if(griff)griff.kneelY=null;return}const r=griff.root;bodyAt(.14,.1,.003,CB.position);CB.rotation.set(0,r.rotation.y+.15,0);CB.userData.f=0;CB.visible=true;griff.kneelY=.006}
window.__CB=()=>CB&&CB.visible?CB.position.y+.003:null;
function poseChange(){const s=sideSign();goStance();const md=griff&&griff.drv?griff.drv.mode:'idle',up=md==='idle';
 if(G.ph==='feather'){if(griff){if(up)bodyAt(.08,.18,.92,_h);else bodyAt(.3,.08,md==='kneel'?.5:.6,_h);/* low: in front of him, just right of centre, where a rod gets changed (out by his right knee his left arm reached across under his face to keep hold of that wrist) */if(md==='kneel')stanceBody('kneel',phAt(G.side,Math.min(1,G.u)));/* kneeling he stays down, sat back out from under (hood up) */else{griff.lean&&griff.lean(0);griff.drop&&griff.drop(0);griff.autoMax&&griff.autoMax(AUTOM)}}else _h.set(s*.52,.92,s*.1);/* he sits back, hood up, stinger down by his right hip on his own end of the joint while you feather */
  _d.set(0,1,0);_j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
 else{if(griff){bodyAt(up?.2:.32,up?.38:.3,up?1.02:md==='kneel'?.45:.6,_h);if(G.nx&&G.nxS<3){griff.lean&&griff.lean(.15);griff.drop&&griff.drop(0);griff.autoMax&&griff.autoMax(AUTOM)}else stanceBody(G.st||'stand',phAt(G.side,Math.min(1,G.u)))}else _h.set(s*.4,1.02,-s*.1)}/* stinger held at his chest for the next rod, in whatever stance he's in */
 _d.set(s*.35,-.3,s).normalize();_j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
const _sd=V(0,0,0),_w=V(0,0,0);
function stingDir(d){const s=sideSign();_w.set(s,0,-s*.75);if(griff){/* pose fix: the handle lies across his fist, square to the line from his shoulder (a hammer grip: his wrist straight, his arm
   with room to reach), its tail and the lead hanging down and away from his face; the jaws' grooves (straight, 45, 90, 135 deg) let the rod sit how the weld needs it */
  const S=griff.bones.upperarm_r.getWorldPosition(_tp),a=V(0,0,0).copy(_j).sub(S).normalize(),bh=V(S.x-_j.x,0,S.z-_j.z);if(bh.lengthSq()<1e-6)bh.set(s,0,0);bh.normalize();
  /* the tail back toward him and down (thumb up, wrist straight): reaching out level it hangs down, reaching down it points back at him */const pd=bh.multiplyScalar(.75).add(V(0,-.66,0));pd.addScaledVector(a,-pd.dot(a));if(pd.lengthSq()<1e-4)pd.set(0,0,-s);pd.normalize();
  const dn=DUCK?Math.max(0,Math.min(1,(-d.y-.7)/.2)):0;if(dn>0){/* under the bottom the straight rod points down at his jaws (18 Dec night): he clamps it in the 90 degree groove and holds the
   handle level, out toward himself. Hanging in line below the jaws, its grip sat 5 cm off the snow and 21 cm out of his reach */pd.lerp(V(bh.x,0,bh.z).normalize().setY(-.15).normalize(),dn).normalize()}
  _w.copy(pd)}
 _w.normalize();
 const a=d.angleTo(_w),k=a>1e-3?Math.min(1,2.36/a):0;/* your view keeps today's 66 deg; Griff's stinger uses the 135 deg groove when he needs it */_sd.copy(d).lerp(_w,k).normalize();return _sd}// up to ~66 degrees between the rod and the handle, the way pipeliners clamp it
const SMG={j:V(0,0,0),d:V(0,0,0),sd:V(0,0,0),on:false},STV=1.0,_tp=V(0,0,0);let WDT=.05;
function turnTo(a,b,k,mx){const an=a.angleTo(b);if(an<1e-5)return;const ax=_tp.crossVectors(a,b);if(ax.lengthSq()<1e-10){a.copy(b);return}a.applyAxisAngle(ax.normalize(),Math.min(an*k,mx))}
/* a bent rod (pose fix: for the bottom a pipeliner puts a bend in his rod): the last BENDL m to the tip still drags into the joint, the rest
   bends out toward his own side by G.bendA rad, so the stinger comes out from under the pipe where he can hold it */
const BENDL=.1,_d2=V(0,0,0),_z1=V(0,0,1);
function placeSting(tipP,d,len){const bent=(G.bendA||0)>.01&&len>BENDL+.02,b=bent?BENDL:0,bend=o=>bent?o.copy(d).applyAxisAngle(_z1,G.bendA*sideSign()):o.copy(d);
 bend(_d2);_j.copy(tipP).addScaledVector(d,b).addScaledVector(_d2,len-b);let sd=stingDir(_d2);
 
 if(griff){/* Griff's stinger: glides to each new spot at STV m/s at most and turns at 5 rad/s at most; under the arc it lags the rod by a millimetre or two */
  if(!SMG.on){SMG.j.copy(_j);SMG.d.copy(d);SMG.sd.copy(sd);SMG.on=true}else{const k=1-Math.exp(-WDT*16),dv=V(0,0,0).copy(_j).sub(SMG.j),l=dv.length(),mv=Math.min(l*k,(WELDING()?STV:G.ph==='switch'&&G.sw>=1&&G.sw<4?1.1:.45)*WDT);/* to the joint for the strike and between rods it moves slower */
   if(l>1e-6)SMG.j.addScaledVector(dv,mv/l);const tr=(WELDING()||G.ph==='strike'?5:G.ph==='switch'?4:3)*WDT;turnTo(SMG.d,d,k,tr);turnTo(SMG.sd,sd,k,tr);SMG.err=Math.max(0,l-mv)+.1*(SMG.d.angleTo(d)+SMG.sd.angleTo(sd))}
  _j.copy(SMG.j);d=SMG.d;sd=SMG.sd;bend(_d2);tipP=V(0,0,0).copy(_j).addScaledVector(_d2,b-len).addScaledVector(d,-b)}
 STING.position.copy(_j);STING.quaternion.setFromUnitVectors(Z1,sd);(G.tipD||(G.tipD=V(0,0,0))).copy(d);
 RODM.visible=len>.001&&STING.visible;if(RODM.visible){RODM.position.copy(tipP).addScaledVector(d,b);RODM.quaternion.setFromUnitVectors(Y1,_d2);RODM.scale.set(1,(len-b)/.355,1)}
 RODB.visible=bent&&RODM.visible;if(RODB.visible){RODB.position.copy(tipP);RODB.quaternion.setFromUnitVectors(Y1,d);RODB.scale.set(1,b,1)}
 _h.copy(_j).addScaledVector(sd,.13);G.jaw.copy(_j);if(griff)griff.reach('r',_h,{dir:_tp.copy(sd).negate(),v:WELDING()?1:G.ph==='switch'&&G.sw>=1&&G.sw<4?2:.7,tight:1});/* the handle across his palm, index side toward the jaws */return _j}
// ---------- input: taps on the stub / can / glove, circling on the crater, dragging the rod
const _p=V(0,0,0);
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
function near(e,v,r){const[x,y,ok]=scr(v);return ok&&Math.hypot(e.clientX-x,e.clientY-y)<r}
const CANM=()=>CAN.localToWorld(V(0,.355,0)),/* the rod butts in the pail */GLOVE=()=>griff?griff.bones.hand_r.getWorldPosition(V(0,0,0)):_j.clone();
const _ray=new THREE.Raycaster(),_pl=new THREE.Plane();
function fingerAt(e,depthPt){const ndc=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);_ray.setFromCamera(ndc,cam);
 cam.getWorldDirection(_n);_pl.setFromNormalAndCoplanarPoint(_n,depthPt);const o=V(0,0,0);return _ray.ray.intersectPlane(_pl,o)?o:depthPt.clone()}
const TOOL={body:true,crouch:true,meCut:.24/* only your gloves and wrists in the close helper views */,ptr(type,e){if(MINE()&&MYROD.busy()){MYROD.ptr(type,e);return}if(G.gm&&!SOLO()){window.RUNROD&&RUNROD.ptr(type,e);return}if(type==='lost'){G.pid=null;G.drag=false;return}const ph=G.ph,R=Math.max(56,innerWidth*.07);
 if(type==='down'){if(G.pid!=null)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;
  if(ph==='stub'||ph==='final'){if(G.stubOut&&!G.caught&&near(e,G.stubTip,R*1.2))catchStub()}
  else if(ph==='feather'){G.circ={a:null}}
  else if(ph==='rod'&&!G.handed){if(!G.held&&near(e,CANM(),R*1.2)){G.held=true;G.drag=true;G.hp=CANM()}else if(G.held&&near(e,GLOVE(),R*1.3))handRod();else if(G.held){G.drag=true}}
  return}
 if(e.pointerId!==G.pid)return;
 if(type==='move'){if(ph==='feather'){if(!G.circ)G.circ={a:null};circle(e.clientX,e.clientY)}// a thumb still down from the stub counts too
  if(ph==='rod'&&G.drag&&G.held)G.hp=fingerAt(e,GLOVE())}
 if(type==='up'){G.pid=null;if(ph==='rod'&&G.drag&&G.held){G.drag=false;if(near(e,GLOVE(),R*1.4))handRod();else G.hp=CANM()}G.circ=null}},// let go short of his glove: the rod goes back by the can, still yours to tap to his glove
 cam(dt,t){if(G.gm)gmCam(dt,t);else rootCam(dt,t)},
 flip(){if(!G.gm||G.ph==='idle'||G.ph==='done')return false;G.lens=!G.lens;G.cut=true;return true}};
// circling round the crater on screen: each full turn of your finger round it is one feather pass
function circle(x,y){const[cx,cy]=scr(G.crater);const a=Math.atan2(x-cx,cy-y),c=G.circ;if(Math.hypot(x-cx,y-cy)<10)return;
 if(c.a!=null){let d=a-c.a;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;if(Math.abs(d)<1.2){G.fa+=Math.abs(d);G.wob=(G.wob||0)+d}}c.a=a}
// ---------- the rod change, step by step
function stop(end){if(TH()){if(MINE())G.jab=RUNROD.jabbed();RUNROD.lift()}G.u=beadU();G.top=0;const s=sideSign(),ph=phAt(G.side,G.u),cr=toW(onPipe(ph,PR+.001));G.crater=cr;G.stopT=G.t;G.stopPh=ph;G.stopSide=G.side;G.stopU=G.u;G.caught=false;G.stubOut=true;
 G.fa=0;G.handed=false;G.held=false;G.drag=false;G.cool=1;if(PASS.hump)hump(G.side,G.u);G.rodLen=.055;G.ph=end==='final'?'final':'stub';G.phT=0;
 if(end!=='final'&&G.u<1){G.nextMax=rodSecs();const n=rodStance(G.side,G.u,G.nextMax);G.nx=n;G.nxS=0;G.nxT=0}
 G.stubTip=V(0,0,0);tipSay(G.gm&&!G.solo?null:G.solo?(TOUCH?'Tap the hot stub to knock it out':'Click the hot stub to knock it out'):TOUCH?'Tap the hot stub to catch it':'Click the hot stub to catch it');arcOff()}
function catchStub(){G.caught=true;G.stubOut=false;G.fly={p:G.stubTip.clone(),f:0};G.rodLen=0;
 G.stubCaughtT=G.t-G.stopT;if(G.ph==='final'){G.phT=0;return}
 later(.45,()=>{if(G.ph!=='stub')return;if(MINE()){G.ph='rod';G.phT=0;return}if(!PASS.feather&&!G.repair){G.feather=1;G.ph='rod';G.phT=0;if(!G.gm||G.solo)tipSay(rodTip());return}G.ph='feather';G.phT=0;G.fa=0;if(!G.gm||G.solo)tipSay(TOUCH?'Circle your finger round the stop to feather it':'Drag the mouse round the stop to feather it')},450)}
function featherDone(){if(G.repair){const R=G.repair;G.repair=null;G.u=R.u0;G.stopU=R.u0;setBead(G.side,G.u,0);if(HOLE)HOLE.visible=false;if(LUMP)LUMP.visible=false;G.fa=3*TAU;if(!G.solo)PLAY.say(MINE()?"Griff: That's clean. Strike back on the bead and tie 'er in.":"Helper: Ground out. Tie in on the taper.",2.5)}
 const f=clamp(G.fa/(3*TAU),0,1);G.feather=f;G.ph='rod';G.phT=0;GR.visible=false;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);
 if(MINE()){const took=G.t-G.stopT;G.stops.push({clock:clockOf(G.stopPh),feather:1,late:false,secs:+took.toFixed(1),ph:+G.stopPh.toFixed(3)});G.feather=null;G.cold=took>25;if(G.side===1&&(G.u>=1||G.tkSideDone)){G.tkSideDone=false;if(G.clampOff||!PASS.clamp)toSide2();else{G.ph='clamp';G.phT=0;G.yell=0;PLAY.say("Griff: That's half. Pull the clamp.",4)}}else{G.ph='strike';G.phT=0}return}
 if(!G.gm||G.solo)tipSay(rodTip())}
function handRod(){if(G.handed)return;G.handed=true;G.held=false;G.drag=false;G.rodLen=.33;G.rodN++;G.rodT=0;G.rodMax=G.nextMax??rodSecs();G.nextMax=null;G.bend=G.bendA=rodBend(G.nx||G.st||'stand',G.side,G.u,G.rodMax);/* the rod comes bent */tipSay(null);
 if(G.first){G.first=false;G.ph='strike';G.phT=0;return}
 if(MINE()){G.ph='feather';G.phT=0;G.fa=0;G.handsOff=false;return}/* yours: loaded, now feather the stop; tieDone() after */
 const took=G.t-G.stopT,late=(!G.gm&&took>12||G.solo&&took>20)/* as Griff, your crew hand's pace isn't counted against you; with your own hands a feathered stop keeps 20 s */,f=G.feather??0,clock=clockOf(G.stopPh);G.stops.push({clock,feather:+f.toFixed(2),late,secs:+took.toFixed(1),ph:+G.stopPh.toFixed(3)});
 if(late)G.faults.push({clock,kind:'tie',why:'late'});else if(PASS.feather&&f<.67)G.faults.push({clock,kind:'tie',why:'feather'});
 if(G.gm){if(!G.solo)PLAY.say(pick(["Helper: Rod's in. Give'r.","Helper: Loaded. Burn 'er in.","Helper: Hot one's in, Griff."]),2)}
 
 else if(late)PLAY.say(pick([`Griff: Took your time. That stop's gone cold at ${clock}.`,"Griff: Hurry up fuck. Stop's cold."]),3.5);
 else if(PASS.feather&&f<.67)PLAY.say(`Griff: You barely touched that stop at ${clock}. Feather it right next time.`,3.5);
 else PLAY.say(pick(["Griff: Good.","Griff: There we go.","Griff: Dialed."]),2);
 G.feather=null;
 if(G.side===1&&(G.u>=1||G.tkSideDone)){G.tkSideDone=false;if(G.clampOff||!PASS.clamp)toSide2();else{G.ph='clamp';G.phT=0;G.yell=0;PLAY.say("Griff: That's half. Pull the clamp.",4)}}else{G.ph='strike';G.phT=0}}
function knockClamp(){if(G.clampOff||!PASS.clamp)return;G.clampOff=true;G.clampAt=+overall().toFixed(2);clampAway(0);
 if(G.side===1&&G.u<1){const c=clockOf(phAt(1,G.u));G.faults.push({clock:c,kind:'crack',why:'clamp early'});PLAY.say("Griff: Not yet! I'm not halfway! You'll crack my root pulling that early!",4.5)}
 else{G.clampLate=+G.phT.toFixed(1);PLAY.say(G.phT>8?"Griff: About time. Hurry up fuck.":"Kurt: Clamp's off. Keep 'er lit.",3);later(.9,()=>{if(G.ph==='clamp')toSide2()})}}
function toSide2(){G.ph='switch';G.phT=0;G.swapped=false;G.sw=null;G.swC=null;PLAY.say(G.gm?"Helper: Your side's done, Griff. Can's coming round.":"Griff: Other side.",2.5)}
/* ---------- the side change (pose fix step 5, Shad's Q6: no fade). Griff stands and goes over the pipe on the grinder side of the joint
   (ROADMAP Chapter 0 step 5), close in: between the joint and the grinder rack (STAND.ZS, its plate starts .73 along), facing the rack, his
   legs swung back over the joint (swung the other way they went through the rack). He used to go a metre out on whichever end he stood,
   and kneeling for the bottom he stands just to the grinder side, so that was through the rack. Then he walks to the far side of the
   joint. The helper (you, or the crew hand) carries the rod pail and the stub bucket round past the far end of the rack and over there,
   on the grinder side too. All in view, nothing jumps. */
const SWZ=.26/* his hips; leaning in as his legs go up, his head comes about 25 cm toward the rack */,SWX=.44,sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ss=(a,b,x)=>sm((x-a)/(b-a));
function swapSides(){G.top=0;G.swapped=true;G.side=2;G.u=0;G.rodT=0;setBead(1,1,0);G.ph2=true;
 
 G.nextMax=rodSecs();const n=rodStance(2,0,G.nextMax);G.st=n;G.nx=null;G.bend=rodBend(n,2,0,G.nextMax);return spotOf(n,2)}
/* your eyes over the pipe at z=zc: along your own side first and over at the far end (helping), or over at once and along the far side (welding) */
function swPath(A,B,zc,along){const sx=Math.sign(A.x)||1,y=A.y,xa=sx*Math.max(Math.abs(A.x),.8),xb=-sx*Math.max(Math.abs(B.x),.8),over=[V(sx*.42,y+.1,zc),V(0,y+.2,zc),V(-sx*.42,y+.1,zc)];
 const c=new T.CatmullRomCurve3(along?[A.clone(),V(xa,y,(A.z+zc)/2),V(xa,y,zc),...over,B.clone()]:[A.clone(),...over,V(xb,y,zc*.6+B.z*.4),V(xb,y,zc*.25+B.z*.75),B.clone()],false,'centripetal');c.L=c.getLength();return c}
function swCamFrame(cp,cl){const C=G.swC,u=C.u;cp.copy(C.p);
 const g=griff?griff.bones.spine_03.getWorldPosition(_tp):C.l1;/* Griff while he's ahead of you, the way you're going once he's behind you, then the joint from your new spot */
 _e.set(g.x-C.p.x,0,g.z-C.p.z).normalize();const ah=C.t>0?ss(-.17,.5,_e.dot(C.f)):1;_c.copy(C.p).addScaledVector(C.f,2);_c.y=.9;g.lerp(_c,1-ah);
 cl.copy(C.l0).lerp(g,ss(0,1,G.phT)).lerp(C.l1,ss(.65,1,u))}
function swMe(){/* your body under your eyes (no clamp off the pipe), out of sight while you're over the steel */const C=G.swC,f=C.f;S.x=C.p.x-f.x*.3;S.z=C.p.z-f.z*.3;S.yaw=Math.atan2(-f.x,-f.z);
 if(PLAY.me)PLAY.me.root.visible=!(G.swC&&G.swC.t>0&&G.swC.u<1)}
function swCarry(){/* the rod can and the stub bucket: picked up as you set off, carried low at your sides (below the view), set down on your new spot */
 const C=G.swC;if(!C)return;
 
 const f=C.f,rx=-f.z,rz=f.x,c=C.p,k1=ss(0,.8,C.t),k2=ss(C.T-1,C.T,C.t);
 const put=(o,p1,p2,side,y)=>{_a.set(c.x-f.x*.15+rx*side*.22,c.y-y,c.z-f.z*.15+rz*side*.22);if(k2>0)o.position.copy(_a).lerp(p2,k2);else o.position.copy(p1).lerp(_a,k1)};
 put(BUCKET,V(1.15,0,-.55),V(-1.15,0,.55),-1,1.15);put(CAN,V(PAIL[0],0,-PAIL[1]),V(-PAIL[0],0,PAIL[1]),1,1.3);bail(Math.min(k1,1-k2))}
const _fr=new T.Frustum(),_pm=new T.Matrix4(),_sph=new T.Sphere();
function inView(p){cam.updateMatrixWorld();_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);_sph.set(p,.3);return _fr.intersectsSphere(_sph)}
function swSting(){/* Griff carries his stinger low in front of him, his elbow bent, the rod forward and up, clear of his legs and the steel */
 const r=griff.root,a=r.rotation.y,fx=Math.sin(a),fz=Math.cos(a);if(G.sw===0)bodyAt(.28,.3,r.position.y+1.0,_h);/* getting up off his knee: in front of his hip where he'll stand (from his low shoulder it pulled him forward under the pipe) */else{const S=griff.bones.upperarm_r.getWorldPosition(_tp),k=G.swUp||0,f=.12+.1*k,o=.14-.08*k;_h.set(S.x+fx*f-fz*o,S.y-.46+.2*k,S.z+fz*f+fx*o)}/* climbing over (k): held up in front of him, or it trailed across the top of the pipe behind him *//* at his side by his hip, the arm hanging near straight (in front of him, the elbow wandered in across his belly) *//* hung from his shoulder, not his feet: bent over to climb, a point fixed to his feet folded his arm back into his side */_d.set(-.8*fx,-.6,-.8*fz).normalize();
 _j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
function switchFrame(dt){const P=portrait();
 if(!griff){if(!G.swapped&&G.phT>.5)swapSides();if(G.phT>1){G.ph='strike';G.phT=0}return}
 const D=griff.drv,s=1;
 if(G.sw==null){G.sw=0;G.swT=0;G.swUp=0;G.swOff=0;G.gz=SWZ;window.CREW_JOBS&&CREW_JOBS.side2&&CREW_JOBS.side2()/* helping, your new spot is where Kurt and Smitty stand: they step back to the other end (welding, that other end is yours: they stay put) */;
  griff.reach('l',null,{k:3});griff.lean&&griff.lean(0);griff.drop&&griff.drop(0);if(D.mode!=='idle')griff.setMode('idle',STF);G.swKn=G.st==='kneel';G.swX0=griff.root.position.x;if(G.swKn)cardboard(null);G.st='stand';
  const A=V(P?.7:.55,P?1.4:1.1,-(P?1.45:1.15)),B=V(-(P?.7:.55),P?1.4:1.1,P?1.45:1.15),zc=B.z+Math.sign(B.z)*.5;/* along your own side to the end your new spot's at, and over well past where he does (the view eases in behind the path and cut the corner past his back) */
  const curve=swPath(A,B,zc,true);G.swC={curve,t:0,u:0,T:curve.L/.9,p:A.clone(),f:V(0,0,1),l0:V(.12,PY+(P?-.05:.02),.02),l1:V(-.12,PY+(P?-.05:.02),-.02)}}
 G.swT+=dt;const C=G.swC;if(G.sw>=2)C.t+=dt;/* helping, you set off once he's climbing; welding, straight away */
 C.u=sm(Math.min(1,C.t/C.T));C.curve.getPointAt(C.u,C.p);{const tg=C.curve.getTangentAt(Math.min(.999,C.u),_c);tg.y=0;if(C.t>0&&tg.lengthSq()>1e-6)C.f.lerp(tg.normalize(),.2).normalize();else if(C.t<=0)C.f.set(C.l0.x-C.p.x,0,C.l0.z-C.p.z).normalize()}
 G.bendA=(G.bendA||0)+Math.max(-dt*1.2,Math.min(dt*1.2,(G.sw>=3?G.bend||0:0)-(G.bendA||0)));/* the rod's bend eases out for the carry (its side flips over there) and back in for the new side */
 if(G.sw===0&&G.swKn&&!griff.busy())griff.root.position.x=G.swX0+Math.sign(G.swX0)*.22*ss(0,1.2,G.swT);/* he pushes back off the pipe as he gets up: the kneel let go, his body came 17 cm in toward it at pipe height and the raised hood went into the steel */
 if(G.sw===0&&G.swKn)griff.lean((D.kw||0)>.25?STN.kneel.back:0);/* off his knee sat back, hood up and clear of the steel over him; upright once he's off it (straightened at once, he tipped forward still low and the hood dipped under the pipe) */
 if(G.sw===0&&(G.swT>STF+.15&&(D.lean||0)<.22&&Math.abs(D.lean||0)<.22&&Math.abs(D.drop||0)<.04&&(D.kw||0)<.1||G.swT>3)){griff.go([[s*SWX,G.gz]],0);G.sw=1}/* side-on to the pipe, facing along it toward the rack */
 if(G.sw===1&&!griff.busy()){const e=D.ry-griff.root.rotation.y;if(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.06){griff.over({x0:s*SWX,x1:-s*SWX,z:G.gz,back:-1,T:3.6});G.sw=2}}
 if(G.sw===2&&!griff.overing()&&(G.swOff=(G.swOff||0)+dt)>.4){/* a moment on both feet, his hand back at his side, before he turns to walk */const sp=swapSides();G.swSp=sp;G.sw=3;griff.go([[sp.x,sp.z]],sp.ry)}
 if(G.sw===3&&!griff.busy()){G.sw=4;G.swT=0;{const n=G.st;griff.setMode(STN[n].mode,STF);if(n==='kneel')cardboard(G.swSp)}}
 {const lk=G.sw<2?V(s*.2,PY+PR,G.gz):G.sw===2?V(-s*.6,.4,G.gz):V(0,PY,0);griff.lookAt(lk);griff.gazeAt&&griff.gazeAt(lk)}/* his eyes on where he's going (let go all at once, his head jumped back) */
 
 if(G.sw>=4)poseChange();else{G.swUp=(G.swUp||0)+Math.max(-dt/.8,Math.min(dt/.8,(G.sw===2||G.sw===1&&!griff.busy()?1:0)-(G.swUp||0)));swSting()}
 if(!G.gm)swCarry();
 if(G.sw===4&&(G.gm||C.u>=1)&&(G.swT>=STF)){freeHand();if(PLAY.me)PLAY.me.root.visible=true;G.swC=null;G.ph='strike';G.phT=0}}
// the end of what's built: an honest card in lineup.js's endCard style (same #endcard element and classes)
function upNext(){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const a=PLAY.job.amps||{},r=PLAY.job.root||{},st=r.stops||[],ties=(r.faults||[]).filter(f=>f.kind==='tie').length,fl=st.length?Math.round(100*st.reduce((s,x)=>s+(x.feather||0),0)/st.length):100;
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Root's in</div><div class="uiPanel">
  ${a.set!=null?`<div class="uiRow"><span>${PLAY.welder()?'Your amps':'Set Griff\'s amps'}</span><b>${a.set} A${a.off?` · wanted ${a.want}`:' · dialed'}</b></div>`:''}
  <div class="uiRow"><span>Rod changes</span><b>${st.length} · ${ties?ties+' cold tie-in'+(ties>1?'s':''):'all hot'} · feathered ${fl}%</b></div>
  <div class="uiRow"><span>Clamp</span><b>${PLAY.job.clampKind==='notack'?'no-tack · root between the bars, pulled, then finished':PLAY.job.tack?`tack clamp · ${PLAY.job.tack.tacks||4} tacks, pulled before the root`:'-'}</b></div>
  ${r.time!=null?`<div class="uiRow"><span>Root time</span><b>${Math.floor(r.time/60)}:${String(Math.round(r.time%60)).padStart(2,'0')}</b></div>`:''}
  <div style="margin-top:10px;color:#aab3c5;font-size:14px">Up next: grind the root before the hot pass catches you (4.5 inch grinder, 1/8 wheel, five minutes). That part's still being built.</div></div>
  <button id="endagain" class="uiB main">Play again</button><button id="endstay" class="uiB">Keep looking around</button></div>`;
 e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'}}
function finish(){if(PASS!==ROOTP){passEnd();return}if(window.BEADLOG&&G.gm)for(const x of BEADLOG.faults())if(!G.faults.some(y=>y.kind===x.kind&&y.clock===x.clock))G.faults.push(x);G.ph='done';arcOff();tipSay(null);wbtn(null);const f=G.faults,ties=f.filter(x=>x.kind==='tie').map(x=>x.clock),cr=f.some(x=>x.kind==='crack'),hot=f.filter(x=>x.kind==='bt'&&x.why!=='open gap').map(x=>x.clock),cold=f.filter(x=>x.kind==='lof'&&x.why!=='tight gap').map(x=>x.clock),fuT=f.filter(x=>x.why==='tight gap').map(x=>x.clock),fuO=f.filter(x=>x.why==='open gap').map(x=>x.clock),fuH=f.filter(x=>x.kind==='hilo').map(x=>x.clock);
 const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
 const rq=k=>(G.repairs||[]).filter(x=>(x.kind||'bt')===k).map(x=>x.clock),rep=rq('bt'),rst=rq('stick'),rps=[rep.length?`grind out a blow-through at ${list(rep)}`:'',rst.length?`grind out a stuck rod at ${list(rst)}`:''].filter(Boolean).join(' and ');
 let line;if(!f.length)line=rps?`Griff: Root's in. Had to ${rps}, but she's fixed. Grind it.`:"Griff: Root's in. Fucking dialed. Now grind it.";
 else{const bits=[];if(ties.length)bits.push(`stops went cold at ${list(ties)}`);if(cr)bits.push('you pulled my clamp early');const dr=f.filter(x=>x.kind==='drip').map(x=>x.clock);if(dr.length)bits.push(`it dripped at ${list(dr)}`);if(hot.length)bits.push(`too hot at ${list(hot)}`);const sb=f.filter(x=>x.kind==='sb').map(x=>x.clock),xp=f.filter(x=>x.kind==='xp').map(x=>x.clock);if(sb.length)bits.push(`she sucked back at ${list(sb)}`);if(xp.length)bits.push(`too much hanging inside at ${list(xp)}`);if(rps)bits.push(`had to ${rps}`);if(cold.length)bits.push(`too cold at ${list(cold)}`);if(fuT.length)bits.push(`no penetration where the gap was tight at ${list(fuT)}`);if(fuO.length)bits.push(`burned through where it was open at ${list(fuO)}`);if(fuH.length)bits.push(`lack of fusion on the high side at ${list(fuH)}`);
  line=`Griff: Root's in. ${bits.join(', ').replace(/^./,c=>c.toUpperCase())}. X-ray'll tell us. Grind it.`}
 if(G.solo)line=`Root's in.${rps?` Had to ${rps}, but she's fixed.`:''}${f.length?` ${f.length} spot${f.length>1?'s':''} the bends could find.`:''}`;
 {const as=(G.strikes||[]).map(x=>x.clock);if(as.length){const t=`arc strike at ${list(as)}: grind it out before the inspector sees it.`;line=line==="Griff: Root's in. Fucking dialed. Now grind it."?`Griff: Root's in, but there's an ${t}`:`${line} ${G.solo?'Arc':'And an arc'} ${t.slice(4)}`}}/* off the groove (play/runrod.js arcStrike): a visual reject, not one for the X-ray */
 const r={stops:G.stops,clampAt:G.clampAt,clampLate:G.clampLate,faults:G.faults,repairs:G.repairs||[],strikes:(G.strikes||[]).slice(),time:Math.round(G.t),line};G.result=r;
 later(1.2,()=>{PLAY.job.root=r;leave();PLAY.say(r.line,7);later(7,()=>{if(!G.solo&&!PLAY.job.rootgrind&&!(window.__RG&&__RG.live))upNext()})})}
// a later pass is done: its job gets the stops and faults (and decides what they mean)
function passEnd(){G.ph='done';arcOff();tipSay(null);wbtn(null);const P_=PASS,r={stops:G.stops,faults:G.faults,repairs:G.repairs||[],time:Math.round(G.t)};later(1.2,()=>{leave();if(P_.done)P_.done(r)})}
// Griff runs a later pass with you on rods (play/hotpass.js): cfg {name, beads:[side1,side2], glows:[..], rods (a side), heat, want (amps), done(result)}.
// The same rod changes as the root; no feathering, clamp or amps call unless cfg turns them on.
// tacks (play/tack.js): the arc runs only inside each side's tack windows [[u0,u1],...]; at the end of one it goes out and he moves to the
// next and strikes again; after a side's last tack the rod comes out and he goes over the pipe, as after a side of root
function tackWin(){const w=PASS.tacks[G.side-1];if(G.tkS!==G.side){G.tkS=G.side;G.ti=0}const cur=w[G.ti];if(G.u<cur[0])G.u=cur[0];
 if(G.ph!=='weld'||G.u<cur[1])return;G.tacks=(G.tacks||0)+1;arcOff();
 if(G.ti<w.length-1){G.ti++;G.u=w[G.ti][0];G.ph='strike';if(TH())RUNROD.lift();G.phT=0;G.nod=0;{if(PASS.name!=='tack')G.rodMax=Math.max(G.rodMax||ROD_(),(G.rodT||0)+3);/* no restrike on a sliver of rod: it lit for 4 frames and needed changing */const mx=PASS.name==='tack'?6:Math.min(G.rodMax-(G.rodT||0),(w[G.ti][1]-G.u)*PASS.rods*ROD_());G.nx=rodStance(G.side,G.u,mx);G.bend=rodBend(G.nx,G.side,G.u,mx);G.nxS=0;G.nxT=0;G.nodFirst=PASS.name!=='tack'}/* the no-tack bays and the finishing root: a stance for what's left of this piece or this rod, not a 6 s tack, and the rod bent for it (he ran out of reach at 5 and 7 o'clock) */}
 else{G.tkSideDone=G.side===1;G.rodCalled=false;stop(G.side===2?'final':null)}}
function runPass(cfg){G.off=0;window.RUNROD&&RUNROD.reset();PASS=Object.assign({feather:false,clamp:false,call:false,hump:false,heat:1,rods:2.5},cfg);PASS.rods=(cfg.rods||2.5)*(window.PIPE_K||1);/* a smaller pipe takes less rod, at the same hand speed */griff=crewG();
 Object.assign(G,{top:0,jab:true,cold:false,ph:'rod',side:1,u:0,rodN:0,t:0,stopT:0,rodLen:0,first:true,held:false,grab:false,handed:false,stubOut:false,caught:false,want:cfg.want||(window.AMPS?AMPS.amps:130),
  stops:[],faults:[],repairs:[],rodFaults:{},clampOff:true,tkS:null,ti:0,tacks:0,tkSideDone:false,called:true,callDone:true,call:null,callAt:null,notice:null,cool:0,leaving:false,rodCalled:false,swapped:false,offT:0,fly:null,
  crater:null,stopSide:null,stopU:null,phT:0,waitR:4,feather:null,handsOff:false});
 for(const s of[1,2])setBead(s,0,0);PLAY.tool=TOOL;$('camb').style.display='none';G.gm=PLAY.welder();G.solo=OWN;if(G.gm){gmStart();return}helperTo('hands');griffTo(1,'idle');
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove (or click the can, then his glove)')}
function leave(){G.leaving=true;G.lt=0;GR.visible=HELD.visible=false;for(const m of[CAN])m.visible=true;cue.style.display='none'}
// ---------- the arc
/* the rod's done with the last 3 mm of the side to go: it washes in on what's left of it. Nobody burns a fresh rod on that */
function washIn(){if(!TH()||PASS.name==='tack'||G.u>=1||G.u<.99||G.top>=G.u)return;lay(G.side,G.u,1,G.off);G.u=1}
function thumbOn(dt){const r=RUNROD.weld(dt);if(r){if(r.u>(G.top||0))lay(G.side,Math.max(G.u,G.top||0),r.u,r.off);G.u=r.u;G.off=r.off;if(RUNROD.RR.blown){blowOut();return false}if(RUNROD.RR.snapped){stickOut();return false}if(RUNROD.RR.stuck&&arcOn)arcOff();return true}if(RUNROD.RR.endRod){RUNROD.RR.endRod=false;washIn();G.rodCalled=false;stop(G.side===2&&beadU()>=1?'final':null);return false}arcOff();G.ph='lift';G.phT=0;return false}
/* a blow-through (Shad: "grind out, fix it"): the hole opens at the tip, the arc's out; your helper knocks the stub out and grinds the spot back
   (the feather, about 6 s, over the last inch of bead), then you strike on the taper with a fresh rod. It costs time, not an X-ray spot: G.repairs. */
let HOLE=null;
function holeAt(side,u){if(!HOLE){HOLE=new THREE.Group();const d=new THREE.Mesh(new THREE.CircleGeometry(.0042,20),new THREE.MeshBasicMaterial({color:0x050302})),
  r=new THREE.Mesh(new THREE.RingGeometry(.0042,.0068,24),new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,depthWrite:false}));d.renderOrder=r.renderOrder=3;HOLE.add(d,r);HOLE.userData.rim=r;scene.add(HOLE)}
 const ph=phAt(side,u),n=toWD(V(Math.sin(ph),Math.cos(ph),0));HOLE.position.copy(toW(onPipe(ph,PR+.0009)));HOLE.lookAt(HOLE.position.clone().add(n));HOLE.visible=true;HOLE.userData.t=0}
function holeStep(dt){if(LUMP&&LUMP.visible){LUMP.userData.t+=dt;LUMP.material.emissiveIntensity=1.6*Math.exp(-LUMP.userData.t/1.6)}if(!HOLE||!HOLE.visible)return;const r=HOLE.userData.rim;HOLE.userData.t+=dt;r.material.opacity=Math.max(0,1-HOLE.userData.t/2.5);r.visible=r.material.opacity>0}
/* the rod froze to the weld and you snapped it off: the bit it left gets ground out, then a fresh rod and you tie back in */
/* an arc strike off the groove (play/runrod.js arcStrike): a burnt spot on the pipe about 9 mm across, glassy dark in the middle with a blue and straw
   heat ring, where it happened. They stay till the joint's done (G.strikes goes with the root's result) */
let ASTX=null;const ASM=[];
function strikeMark(u,off){if(!ASTX){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(34,32,30,1)');g.addColorStop(.16,'rgba(52,50,48,1)');g.addColorStop(.3,'rgba(70,78,112,.92)');g.addColorStop(.5,'rgba(150,118,70,.55)');g.addColorStop(.75,'rgba(120,100,70,.18)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,r=4+Math.random()*12;x.fillStyle=`rgba(30,28,26,${.4+Math.random()*.4})`;x.beginPath();x.arc(32+Math.cos(a)*r,32+Math.sin(a)*r,1+Math.random()*2.2,0,Math.PI*2);x.fill()}
  ASTX=new T.CanvasTexture(c);ASTX.colorSpace=T.SRGBColorSpace}
 const ph=phAt(G.side,u),r=PR+.0003,p=toW(V(Math.sin(ph)*r,PY+Math.cos(ph)*r,off)),q=toW(V(Math.sin(ph)*(r+.01),PY+Math.cos(ph)*(r+.01),off)),
  m=new T.Mesh(new T.PlaneGeometry(.009,.009),new T.MeshStandardMaterial({map:ASTX,transparent:true,depthWrite:false,roughness:.45,metalness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 {const d=p.clone().sub(q).normalize(),rc=new T.Raycaster(q.clone(),d,0,.03);rc.camera=cam;let h=null;try{h=rc.intersectObjects(scene.children,true).find(x=>x.object.visible&&x.object.isMesh&&x.object.name!=='arcStrike')}catch(e){}if(h)p.copy(h.point).addScaledVector(d,-.0002)}/* right on the steel you see: the buffed band sits a touch proud of the pipe's nominal size */
 m.name='arcStrike';m.position.copy(p);m.lookAt(q);m.rotation.z+=Math.random()*6.28;scene.add(m);ASM.push(m)}
const strikeClear=()=>{for(const m of ASM){scene.remove(m);m.geometry.dispose();m.material.dispose()}ASM.length=0;G.strikes=[]};
let LUMP=null;const isStuck=()=>!!(window.RUNROD&&RUNROD.RR.stuck);
function stickOut(){const b=RUNROD.RR.snapped;RUNROD.RR.snapped=null;const u0=Math.max(RUNROD.RR.strikeU||0,G.u-.018);G.repairs.push({clock:b.clock,side:G.side,kind:'stick'});
 if(!LUMP){LUMP=new THREE.Mesh(new THREE.CylinderGeometry(.0013,.0021,.0075,9,3),new THREE.MeshStandardMaterial({color:0x2a2420,roughness:.8,metalness:.4,emissive:0xff3a08}));const P=LUMP.geometry.attributes.position;for(let i=0;i<P.count;i++)P.setX(i,P.getX(i)*(.75+.5*Math.random()));LUMP.geometry.computeVertexNormals();scene.add(LUMP)}
 const ph=phAt(G.side,G.u),n=toWD(V(Math.sin(ph),Math.cos(ph),0));LUMP.position.copy(toW(onPipe(ph,PR+.0012)));LUMP.quaternion.setFromUnitVectors(V(0,1,0),n.add(V(.2,.1,.25)).normalize());LUMP.visible=true;LUMP.userData.t=0;
 G.top=0;G.repair={u0,u1:G.u,stick:true};if(window.BEADLOG)BEADLOG.wipe(G.side,u0,G.u);arcOff();stop();const pm=phAt(G.side,(u0+G.u)/2);G.crater=toW(onPipe(pm,PR+.001));G.stopPh=pm}
function blowOut(){const b=RUNROD.RR.blown;RUNROD.RR.blown=null;const u0=Math.max(RUNROD.RR.strikeU||0,G.u-.03);/* back to sound bead, never behind where this arc started */
 G.repairs.push({clock:b.clock,side:G.side});holeAt(G.side,G.u);G.repair={u0,u1:G.u};if(window.BEADLOG)BEADLOG.wipe(G.side,u0,G.u);/* ground out: what goes back in is what counts */arcOff();stop();
 const pm=phAt(G.side,(u0+G.u)/2);G.crater=toW(onPipe(pm,PR+.001));G.stopPh=pm}/* the grinder works the whole spot */
// the arc's warm light on Griff's hood and clothes (no new light: a little warm glow on his hood shell and his clothes while it burns)
let warmK=0;function warm(k){if(!griff||!k&&!warmK)return;warmK=k;const hs=griff.hoodG&&griff.hoodG.children[0],hm=hs&&hs.children[0]&&hs.children[0].material,bm=griff.body&&griff.body.material;
 if(hm&&hm.emissive)hm.emissive.setRGB(.045*k,.022*k,.009*k)/* a black hood takes the light as a shine, not a copper glow */;if(bm&&bm.emissive)bm.emissive.setRGB(.07*k,.03*k,.009*k)}
let arcOn=false;function arcOff(){arcOn=false;CORE.visible=HAZE.visible=CRATER.visible=false;ARCL.intensity=0;warm(0);window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('arc_6010.mp3',false)}
/* never weld a bad gap (Shad 12 Dec: "in real life a welder would never weld pipe with a gap that big"): any root-pass strike across a gap
   outside 1/16 to 3/32 inch (with a little measuring slack) is a bug, and every test fails on the console error */
function gapGuard(){if(!['root','tack','bays'].includes(PASS.name))return;const g=PLAY.gapSeen&&PLAY.gapSeen();if(!g)return;const lo=Math.min(...g),hi=Math.max(...g);
 if(lo<1||hi>2.9)console.error(`gap at the strike out of 1/16-3/32: ${lo}-${hi} mm (${PASS.name}, side ${G.side}, u ${G.u.toFixed(2)})`)}
function strike(){gapGuard();arcOn=true;G.flash=.25;shot('arc_strike.mp3',92,arcPoint(V()))}
// a one-off sound (the strike) through the site's mixer
const SB={};function shot(file,db,pos){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running'||!L.master)return;
 if(!SB[file]){SB[file]='loading';fetch('parts/snd/'+file).then(r=>r.arrayBuffer()).then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>{SB[file]=b;shot(file,db,pos)}).catch(()=>{});return}
 if(SB[file]==='loading')return;const s=c.createBufferSource(),g=c.createGain(),p=c.createPanner();s.buffer=SB[file];g.gain.value=Math.pow(10,(db-100)/20);p.refDistance=1;
 if(p.positionX){p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z}s.connect(g);g.connect(p);p.connect(L.master);s.start()}
// ---------- the amps call: Griff wants it up or down 2; you turn it at the welder (the panel pops); he notices if you got it wrong
function ampsCall(ask){G.call={ask,t:0,n:(G.call?G.call.n:0)+1};PLAY.say(`Griff: ${ask>0?'Up':'Down'} ${Math.abs(ask)}!`,3);wbtn(`${ask>0?'Up':'Down'} ${Math.abs(ask)} at the welder`,()=>openCall())}
function openCall(){const c=G.call;if(!c||!window.AMPS)return;wbtn(null);G.want+=0;AMPS.open('call',{ask:c.ask},r=>{G.call=null;
 const over=Math.sign(r.turned)===Math.sign(r.asked)&&Math.abs(r.turned)>Math.abs(r.asked),short=!over&&r.turned!==r.asked;
 G.notice={t:rnd(3,5),over,short,turned:r.turned,asked:r.asked}})}
function noticed(){const n=G.notice;G.notice=null;if(!n)return;
 if(n.over){G.overs=(G.overs||0)+1;PLAY.say(`Griff: I said ${n.asked>0?'up':'down'} TWO. Not ${Math.abs(n.turned)}. Hurry up fuck, fix it.`,4.5);window.DYLAN&&DYLAN.strike('amps');
  if(G.calls<3){G.calls++;G.callAt=G.t+2.5;G.nextAsk=n.asked-n.turned>0?Math.min(4,n.asked-n.turned):Math.max(-4,n.asked-n.turned)}}
 else if(n.short){PLAY.say(`Griff: That's not ${Math.abs(n.asked)}. ${n.asked>0?'Up':'Down'} ${Math.abs(n.asked-n.turned)}, I said!`,3.5);if(G.calls<3){G.calls++;G.callAt=G.t+2;G.nextAsk=n.asked-n.turned}}
 else PLAY.say("Griff: That's it. Dialed.",2.5)}
// ---------- every frame
const _a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0),_e=V(0,0,0);
function step(dt,t){if(!built)return;WDT=dt||.05;griff=crewG();WT+=dt;for(let i=TM.length-1;i>=0;i--)if(WT>=TM[i][0]){const f=TM[i][1];TM.splice(i,1);f()}stepSparks(dt);stepDust(dt);stepSmoke(dt,t);stepClouds(dt,t);stepClampOff(dt);holeStep(dt);hood(dt);griffHood(dt);if(CB&&CB.visible&&CB.userData.f<1){const f=CB.userData.f=Math.min(1,CB.userData.f+dt/.35);CB.position.y=.003+.42*(1-f*f);CB.rotation.x=.5*(1-f)}
 // Griff walks up to the joint once the amps are set; he waits there crouched until you come help
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'&&griff&&!G.walked&&!PLAY.welder()){G.walked=true;const s=1;griff.setMode('idle');griff.go([[s*1.0,.5],[s*.6,s*.28]],-s*Math.PI/2);G.walkWait=true}
 if(G.walkWait&&griff&&!griff.busy()){G.walkWait=false;if(G.ph==='idle'){griff.setMode(STN[G.st||'stand'].mode);griff.lookAt(V(0,PY,0))}}
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'){CAN.visible=true;placeCan(1);G.nag=(G.nag??12)-dt;if(G.nag<=0&&!PLAY.tool&&!PLAY.welder()){G.nag=28;PLAY.say(pick(["Griff: I'm hooded up and waiting. Get over here with a rod.","Griff: Rod pail's by the joint. Come hand me a rod."]),5)}}
 if(G.fly){G.fly.f+=dt/.55;const f=Math.min(1,G.fly.f),b=V(sideSign()*1.15,.2,-.55);STUB.visible=true;STUB.position.lerpVectors(G.fly.p,b,f);STUB.position.y+=Math.sin(f*Math.PI)*.18;STUB.rotation.set(f*9,f*4,0);if(f>=1){G.fly=null;STUB.visible=false}}
 if(G.cool>0){G.cool=Math.max(0,G.cool-dt/8)}
 if(G.ph==='idle'||G.ph==='done'&&!G.leaving){arcOff();if(G.ph==='done'&&PASS.beads[0].mesh.visible&&G.cool>0)setBead(G.side,1,0);return}
 if(G.leaving){G.lt+=dt;if(G.lt>.1){G.leaving=false;PLAY.tool=null;if(PLAY.me)PLAY.me.root.visible=true;/* left mid-crossing: your body was out of sight over the steel */$('camb').style.display='';STING.visible=RODM.visible=false;if(griff){griff.reach('r',null);griff.reach('l',null);griff.gazeAt&&griff.gazeAt(null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);griff.setMode('idle');griff.lookAt(null);if(G.gm)gmLeave();else griff.go([[1.15,.9]],2.5)}}return}
 G.t+=dt;G.phT=(G.phT||0)+dt;const s=sideSign();STING.visible=true;BUCKET.visible=true;BUCKET.position.set(s*1.15,0,-s*.55);placeCan(s);
 if(window.MYROD)MYROD.step(dt,t);if(G.gm&&!G.solo)crewHelps(dt);else if(G.bot!=null)bot(dt);
 if(PASS.tacks&&(G.ph==='strike'||G.ph==='weld'))tackWin();
 const ph=phAt(G.side,G.u);
 // ---- welding
 if(G.ph==='strike'&&G.nx&&griff){poseChange();G.phT=0}/* he strikes once he's set in the new stance */
 else if(G.ph==='strike'){G.bendA=G.bend||0;const thOK=!TH()||RUNROD.strike(dt);G.thT=TH()&&thOK?(G.thT||0)+dt:0;/* how long your rod's been down, waiting on his body */
  /* kneeling he's sat back out from under with his hood up: he nods it down there, then leans in to the joint; the strike waits for that */
  if(griff&&(STN[G.st||'stand'].back||G.nodFirst)&&griff.hood){/* or after a jump to the next piece: hood down before he leans in beside the pipe (leaning in hood up at 3 o'clock it went into the pipe) */if(!G.nod&&G.phT>.3&&!G.nx){G.nod=1;G.leanIn=true;griff.hood(0,{nod:1})}else G.leanIn=G.nod&&Math.abs(griff.drv.leanT-griff.drv.lean)>.06}/* the nod's own frame counts as leaning in: the lean's target only moves when the stance runs */else G.leanIn=false;poseWeld(arcPoint(_a),ph);if(griff){griff.lookAt(_a);griff.gazeAt&&griff.gazeAt(_a)}/* eyes on the joint before it lights */if(thOK&&G.phT>(G.nodFirst?1.2:.7)/* after a jump his glove's still landing on the pipe */&&(!griff||!griff.ready||(griff.ready('r')&&(SMG.err??0)<.004&&griff.drv.hands.r.s.distanceTo(griff.drv.hands.r.t)<.005&&(!griff.drv.hands.l.on||griff.drv.hands.l.w>.95&&griff.drv.hands.l.s&&griff.drv.hands.l.s.distanceTo(griff.drv.hands.l.t)<.02))||G.thT>.8/* you're running it: kneeling by 6 o'clock his hand can hang a hair short for good, and your thumb shouldn't wait on it */||G.phT>(STN[G.st||'stand'].back&&3.5))){/* he strikes once the rod's at the joint and he's set (kneeling the nod and the lean in come first: 3.5 s at most) */
  if(griff&&griff.hood&&((griff.hoodA??0)>.05||G.leanIn)&&G.thT<1.5){if(!G.nod){G.nod=1;griff.hood(0,{nod:1})}}/* a nod throws the hood down, then the rod touches */
  else{G.nod=0;G.nodFirst=false;strike();G.ph='weld';G.phT=0;const am=window.AMPS?AMPS.amps:G.want;if(G.rodN===1&&Math.abs(am-G.want)>2)later(1.5,()=>PLAY.say(G.gm?`Helper: ${am}? That's ${am<G.want?'cold':'hot'} for a ${PASS===ROOTP?'root':PASS.name==='tack'?'tack':'hot pass'}, Griff.`:`Griff: That's not ${G.want}. ${am<G.want?'Freezing up':'Way too hot'}. Whatever, I'm running it.`,4))}}}
 else if(G.ph==='weld'&&TH()&&!thumbOn(dt)){/* you lifted: the arc's out ('lift') */}
 else if(G.ph==='lift'){G.bendA=G.bend||0;poseWeld(arcPoint(_a),ph);if(griff){griff.lookAt(_a);griff.gazeAt&&griff.gazeAt(_a)}setBead(G.side,beadU(),Math.max(0,1-G.phT/3));/* the crater cools */if(!TH()||RUNROD.strike(dt)){strike();G.ph='weld';G.phT=0}}
 else if(G.ph==='weld'){if(!isStuck())G.rodT+=dt;if(PASS.name!=='tack')G.rodLen=.33-.275*clamp(G.rodT/(G.rodMax||ROD_()),0,1);/* it burns down to a stub in your stinger */G.bendA=G.bend||0;if(!TH())G.u=Math.min(1,G.u+dt/(PASS.rods*ROD_()));const ap=arcPoint(_a);poseWeld(ap,phAt(G.side,G.u));/* this frame's clock, not last frame's */
  if(griff){griff.lookAt(ap);griff.gazeAt&&griff.gazeAt(ap)}
  if(!G.rodCalled&&G.rodT>G.rodMax-5&&G.u<.97){G.rodCalled=true;if(MINE()||G.gm&&window.MYROD&&G.first===false&&MYROD.on())PLAY.say(RUNROD.jabLine(),2.5);else if(!G.solo)PLAY.say(pick(["Griff: Rod!","Griff: Rod, bud!","Griff: Gimme a rod!"]),2.5)}
  // amps: once a root he calls a change; wrong amps for a while on a rod is a fault at that clock
  if(!G.called){G.called=true;G.callU=rnd(.45,.75);G.callSide=Math.random()<.5?1:2}
  if(PASS.call&&!G.callDone&&G.side===G.callSide&&G.u>=G.callU&&!G.call&&G.rodT>2&&G.rodT<G.rodMax-7){G.callDone=true;G.calls=1;const ask=Math.random()<.5?2:-2;G.want+=ask;ampsCall(ask)}
  if(G.callAt!=null&&G.t>=G.callAt&&!G.call){G.callAt=null;const ask=G.nextAsk||2;G.nextAsk=null;ampsCall(ask)}
  if(G.call&&!(window.AMPS&&AMPS.on())){G.call.t+=dt;if(G.call.t>10&&!G.call.y1){G.call.y1=1;PLAY.say(`Griff: ${G.call.ask>0?'UP':'DOWN'} ${Math.abs(G.call.ask)}! Are you deaf?!`,3)}if(G.call.t>24){const a=G.call.ask;G.call=null;wbtn(null);G.faults.push({clock:clockOf(ph),kind:a>0?'lof':'bt',why:'amps call missed'});PLAY.say("Griff: Forget it. I'll run it like this.",3)}}
  if(G.notice&&!(window.AMPS&&AMPS.on())){G.notice.t-=dt;if(G.notice.t<=0)noticed()}
  const off=(window.AMPS?AMPS.amps:130)-G.want,key=G.side+':'+G.rodN;G.offT=Math.abs(off)>=3&&!TH()?(G.offT||0)+dt:0;/* your own thumb: the amps show in the keyhole (runrod.js), not as a fault of their own */
  if(G.offT>4&&!G.rodFaults[key]){G.rodFaults[key]=1;G.faults.push({clock:clockOf(ph),kind:off>0?'bt':'lof',why:`${off>0?'+':''}${off} A`});if(!G.call&&!G.solo)PLAY.say(off>0?"Griff: I'm blowing through! Too hot!":"Griff: It's freezing up! Too cold!",3)}
  // the clamp: the button comes up only when Griff calls for it at half (Shad 11 Dec: offered from a third of the way, every tap was "too early")
  if(!G.call)wbtn(null);
  if(G.rodT>=G.rodMax)washIn();if(G.u>=1){G.rodCalled=false;stop(G.side===2?'final':null)}else if(G.rodT>=G.rodMax){G.rodCalled=false;stop()}
  // the arc itself: light, core, haze, sparks, the hot tail, the sound
  if(arcOn){const fl=Math.random(),k=(.62+.16*Math.sin(t*37)*Math.sin(t*13.1)+.4*fl*fl+(fl>.94?.45:0))*(1+G.flash*4);/* a stick arc crackles: hard, uneven, with pops */G.flash=Math.max(0,G.flash-dt);toWD(_n.set(Math.sin(ph),Math.cos(ph),0));
   ARCL.position.copy(ap).addScaledVector(_n,G.gm&&!G.lens?.11:.06);ARCL.intensity=(window.LOW_GFX?5.5:7.5)*(G.gm&&!G.lens?.3:1)*k*Math.sqrt(PASS.heat);ARCL.color.setRGB(.78,.87,1);/* blue-white on the pipe and the joint */CORE.visible=HAZE.visible=true;CORE.position.copy(ap).addScaledVector(_n,.004);HAZE.position.copy(CORE.position);
   const gl=G.gm&&G.lens,hb=1+11*HOOD,hz=gl?1:1+3*HOOD;/* through the hood the arc still burns white (Griff's hood is right over it: a small haze, or it fills the lens) */const cm=!!(window.LOOK&&LOOK.n);/* the comic look paints every glow over .1 as a flat yellow and white burst: there the haze is kept small and dim, a thin yellow ring round the white */
   CORE.scale.setScalar((gl&&cm?.5:1)*(.02+.016*k));CORE.material.color.setRGB(20*k*hb,25*k*hb,36*k*hb);HAZE.scale.setScalar(cm?(gl?.05+.03*k:.07+.04*k):gl?.1+.05*k:.16+.12*k);if(cm)HAZE.material.color.setRGB(.35*k,.45*k,.6*k);else HAZE.material.color.setRGB(1.2*k*hz,1.7*k*hz,3.4*k*hz);/* Shad's photos: a small blue-white arc with a blue bloom, not a big yellow glow */
    CRATER.visible=!cm;CRATER.position.copy(ap).addScaledVector(_n,.002);CRATER.scale.setScalar(.024+.01*k);CRATER.material.color.setRGB(3.2*k,1.25*k,.22*k);/* the puddle's orange under it */
   {const ns=dt*(window.LOW_GFX?70:130)*Math.min(1.4,PASS.heat)*(.6+.5*k),nn=Math.floor(ns)+(Math.random()<ns%1?1:0);if(nn)emit(ap,_e.copy(_n).multiplyScalar(.65).add(_c.set(0,-.25,-.2)),.85,2.4*Math.sqrt(PASS.heat),nn)}/* a steady spray, whatever the frame rate */
    if(Math.random()<dt*(window.LOW_GFX?9:16))puff(ap);if(cm&&!gl&&Math.random()<dt*3.2)cloud(ap);
   if(griff&&griff.lens)griff.lens.emissiveIntensity=.35*k;warm(k);
   window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('arc_6010.mp3',!(G.gm&&window.ARCSND),1,94,ap);/* your own arc: play/arcsound.js, set from hood.js */engine(true)}
  setBead(G.side,beadU(),1+6*HOOD)}/* through your hood the hot tail is about all you see */
 else{if(griff&&griff.lens)griff.lens.emissiveIntensity=0;warm(0);engine(false)}
 if(G.side===2&&G.ph!=='switch')setBead(1,1,0);
 // ---- a stop: catch the stub, feather the crater, hand a rod
 if(G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod'||G.ph==='clamp'){
  setBead(G.stopSide||G.side,G.stopU??G.u,G.cool*.8);
  poseChange();
  if(G.stubOut)G.stubTip.copy(RODM.position);
  if(griff){{const lk=G.ph==='feather'?G.crater:G.gm?hHead():cam.position;griff.lookAt(lk);griff.gazeAt&&griff.gazeAt(lk)}/* the rod change: at whoever's helping, you or the crew hand */if(G.ph==='feather'!==!!G.handsOff){G.handsOff=G.ph==='feather';freeHand()}}// he sits back while you feather; his free hand stays where it was
  CRATER.visible=G.cool>.02&&!!G.crater;if(CRATER.visible){CRATER.position.copy(G.crater);CRATER.material.color.setRGB(3*G.cool,1.1*G.cool*G.cool,.2*G.cool);CRATER.scale.setScalar(.03+.02*G.cool)}
  if((G.ph==='stub'||G.ph==='final')&&!G.caught){if(G.phT>7){PLAY.say("Griff: I'll knock my own stub out then.",2.5);catchStub()}}
  if(G.ph==='final'&&G.caught&&G.phT>.8&&!G.fly)finish();
  if(G.ph==='feather'){if(!G.gm||G.solo||GH.grind||MINE())stepFeather(dt,t);else GR.visible=false}
  if(G.ph==='rod'&&G.gm){/* the crew hand's carrying it: crewHelps */}
  else if(G.ph==='rod'){if(G.held){HELD.visible=true;const gl=GLOVE();if(!G.drag&&G.hp)G.hp.lerp(gl,0);_a.copy(G.hp||CANM());_b.copy(gl).sub(_a);const L=_b.length();if(L>1e-4)_b.multiplyScalar(1/L);
    HELD.position.copy(_a).addScaledVector(_b,-.3);HELD.quaternion.setFromUnitVectors(Y1,_b);handTo(_a)}else HELD.visible=false;
   G.waitR=(G.waitR??4)-dt;if(G.waitR<=0&&!G.first){G.waitR=4.5;PLAY.say(pick(["Griff: ROD!","Griff: Rod. Now.","Griff: I'm standing here with a stub, bud!"]),2)}}
  else HELD.visible=false}
 else{CRATER.visible=false;HELD.visible=false;G.waitR=4}
 if(G.ph==='rod'&&G.handed)HELD.visible=false;
 // ---- the clamp, then Griff goes round to the far side
 
 if(G.ph==='clamp'){poseChange();if(!G.clampOff)wbtn('Knock the clamp off',knockClamp);else wbtn(null);if(G.phT-G.yell>7){G.yell=G.phT;PLAY.say(pick(["Griff: CLAMP! Get it off, I'm waiting!","Griff: Pull the clamp! Hurry up fuck!"]),3)}}
 if(G.ph==='switch'){wbtn(null);fade.style.opacity=0;switchFrame(dt)}
 // ---- cues on screen
 if(G.ph!=='weld'&&G.ph!=='clamp')wbtn(null);
 stepCue(t)}
function handTo(p){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,p);P.root.updateMatrixWorld(true)}
function engine(on){const L=window.SITE_SOUND&&SITE_SOUND.live,n=L&&L.nodes&&L.nodes.welder;if(!n||!L.ctx)return;n.s.playbackRate.setTargetAtTime(on?1:.72,L.ctx.currentTime,on?.25:.6)}
const PAIL=[.62,1.0];/* the pail on the snow: out from the pipe on your side, along it the way the stub bucket is */
function bail(k){if(CAN.userData.bail)CAN.userData.bail.rotation.x=-.85*(1-k)}/* 1 up (carried), 0 leaning over to one side while it sits */
function placeCan(s){CAN.position.set(s*PAIL[0],0,-s*PAIL[1]);CAN.rotation.set(0,s>0?0:Math.PI,0);bail(0);CAN.visible=true}
// feathering: the grinder's thin wheel rides the groove on the stop, rocking a little with your finger
function stepFeather(dt,t){const ph=G.stopPh,s=sideSign();GR.visible=true;
 const rock=Math.sin(G.fa*1.0)*.012,phr=ph+(MINE()?MYROD.rub():rock)/PR;_n.set(Math.sin(phr),Math.cos(phr),0);const dc=toW(onPipe(phr,PR-.004+(GR.userData.discR||.06),_a));
 const ax=toWD(_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s*.5).addScaledVector(_n,.85).normalize()).clone(),ay=(G.gm&&crewH())?(()=>{const rn=G.gm?crewH():griff,g=V(rn.root.position.x-G.crater.x,0,rn.root.position.z-G.crater.z),a=toWD(_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s*.5).addScaledVector(_n,.85).normalize());return g.addScaledVector(a,-a.dot(g)).normalize()})():toWD(V(0,0,-1))/* toward whoever holds it: you, or Griff feathering your stop */,az=V().crossVectors(ax,ay);GR.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax,ay,az));GR.position.set(0,0,0);GR.updateMatrixWorld(true);
 const off=GR.localToWorld(V(0,-.072,0));GR.position.copy(dc).sub(off);GR.updateMatrixWorld(true);
 const spin=MINE()?MYROD.M.pid!=null:G.pid!=null||G.bot!=null||((G.gm)&&GH.grind);if(GR.userData.disc)GR.userData.disc.rotation.y+=dt*(spin?60:4);
 if(spin){emit(G.crater,toWD(_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s).add(_c.set(0,-.3,-.35))),.35,4,Math.round(dt*500));G.cool=Math.max(G.cool,.35)}
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',MINE()||spin,MINE()?1.12-.30*MYROD.load(dt):1.06,spin?94:86,G.crater);/* yours bogs down when you lean on it, and winds back up */
 // your hands on the grinder
 const P=PLAY.me,F=PLAY.bodyFx;const rn=G.gm&&!MINE()?crewH():null;if(rn&&GR.userData.grips){const u=GR.userData;rn.reach('r',GR.localToWorld(u.grips.rear.c.clone()));rn.reach('l',GR.localToWorld((u.grips.side||u.grips.rear).c.clone()))}
 else if(!G.gm&&P&&F&&GR.userData.grips){const u=GR.userData,B=P.bones,gr=GR.localToWorld(u.grips.rear.c.clone()),gl=u.grips.side?GR.localToWorld(u.grips.side.c.clone()):gr;
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,gr);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,gl);P.root.updateMatrixWorld(true)}
 const n=Math.min(3,Math.floor(G.fa/TAU));if(!G.gm)tipSay((TOUCH?'Circle your finger round the stop':'Drag the mouse round the stop')+` · ${n} of 3`);
 if(MINE()){if(G.fa>=MYROD.need())featherDone()}else if(G.fa>=(G.repair?9:3)*TAU)featherDone();else if(G.phT>(G.repair?14:8.5)){if(!G.gm)PLAY.say("Griff: Leave it! Gimme a rod!",2.5);featherDone()}}
// the camera: beside Griff watching the arc, or down on your hands for the helper moments
const _cp=V(0,0,0),_cl=V(0,0,0),_cq=new THREE.Quaternion(),LO=new THREE.PerspectiveCamera();
function fit(pts,back,fov,m=1.08,near=.32){const c=V(0,0,0);for(const p of pts)c.add(p);c.multiplyScalar(1/pts.length);let r=.05;for(const p of pts)r=Math.max(r,p.distanceTo(c));
 const asp=innerWidth/innerHeight,vh=fov*Math.PI/180,hh=2*Math.atan(Math.tan(vh/2)*asp),d=r/Math.sin(Math.min(vh,hh)/2)*m;_cp.copy(c).addScaledVector(back,Math.max(near,d));_cl.copy(c)}
// the helper moments: look from the first of these directions whose sight lines to the stub, glove and can clear Griff's head and body
// (he works both sides of the joint, so no one direction always does: audit hiccup 2026-12-11, his hood hid the stub). Chosen once per
// moment so the view doesn't hop about.
const FDIRS=[[.7,.4,.8,0],[.5,.75,.6,0],[.9,.25,.45,.2],[.3,.9,.35,-.2]];/* feather views: out from the pipe, up, toward your end, sideways */
const DIRS=[[.45,.62,-.7],[.12,.8,-.6],[.7,.38,-.62],[-.3,.66,-.7],[0,1,-.12]]/* Shad 11 Dec: the old first pick looked from behind Griff, through his arms */,_o1=V(0,0,0),_o2=V(0,0,0);
function blocked(eye,pts){if(!griff||!griff.bones)return false;const B=griff.bones,ob=[[B.Head,.16],[B.spine_03,.24],[B.pelvis,.22],[B.upperarm_r,.09],[B.lowerarm_r,.08],[B.upperarm_l,.09],[B.lowerarm_l,.08],[B.hand_l,.08]];
 for(const[b,r]of ob){if(b&&b.getWorldPosition(_o1).distanceTo(eye)<r+.12)return true}/* the camera itself inside him */
 for(const q of pts)for(const[b,r]of ob){if(!b)continue;b.getWorldPosition(_o1);const d=_o2.copy(q).sub(eye),L=d.length();if(L<1e-4)continue;d.multiplyScalar(1/L);
  const k=Math.max(0,Math.min(L,_o1.clone().sub(eye).dot(d)));if(_o1.distanceTo(eye.clone().addScaledVector(d,k))<r&&k<L-.05)return true}return false}
function clearDir(pts,s,P,zs=1){const key=G.ph+':'+G.rodN+':'+G.side+':'+zs;if(G.dirKey===key&&G.dirPick)return G.dirPick;/* zs -1: from your side of the joint (you're the welder) */
 let pick=DIRS[0];for(const D of DIRS){_e.set(s*D[0],D[1],zs*s*D[2]).normalize();fit(pts,_e,P?70:50,P?1.45:1.2,P?.62:.45);if(!blocked(_cp.clone(),pts)){pick=D;break}}
 G.dirKey=key;G.dirPick=pick;G.cut=true;return pick}
function rootCam(dt,t){const s=sideSign(),P=portrait();let fov=P?72:50,hands=false;
 if(G.ph==='feather'&&G.crater){hands=true;fov=P?50:38;_n.set(Math.sin(G.stopPh),Math.cos(G.stopPh),0);const D=P?1.05:.9/* back far enough that your forearms stay low in the view */,k0=G.side+':'+G.rodN+':'+G.stopU,key=k0+(G.phT>.8?':up':'');
  if(G.fKey!==key){G.cut=!G.fKey||!G.fKey.startsWith(k0);G.fKey=key;const was=G.fDir;G.fDir=null;/* picked again once Griff has stood up *//* Shad 11 Dec: the camera sat inside Griff's arm; now it looks at the stop from your end of the joint */
   for(const[a,b,c,x]of FDIRS){toWD(_e.copy(_n).multiplyScalar(a).add(_c.set(s*x,b,-s*c)).normalize());const eye=G.crater.clone().addScaledVector(_e,D);eye.y=Math.max(eye.y,.26);
    if(!blocked(eye,[G.crater])){G.fDir=_e.clone();break}}
   if(!G.fDir)G.fDir=was||toWD(_e.copy(_n).multiplyScalar(.7).add(_c.set(0,.4,-s*.8)).normalize()).clone()}
  _cl.copy(G.crater);_cp.copy(G.crater).addScaledVector(G.fDir,D);_cp.y=Math.max(_cp.y,.26)}
 else if(G.ph==='stub'||G.ph==='final'||G.ph==='rod'){hands=true;fov=P?70:50;const pts=[GLOVE(),RODM.visible?RODM.position.clone():_j.clone()];if(G.ph==='rod')pts.push(CANM());const B=G.camB||clearDir(pts,s,P);fit(pts,toWD(_e.set(s*B[0],B[1],s*B[2]).normalize()),fov,G.camM||(P?1.45:1.2),G.camN||(P?.62:.45))}// from across the joint and above: the stub, can and glove show against the snow, clear of Griff's arm (audit finding 16)
 else if(G.ph==='switch'&&G.swC)swCamFrame(_cp,_cl);
 else{_cp.set(s*(P?.7:.55),P?1.4:1.1,-s*(P?1.45:1.15));/* the same view on both sides: side 2 is side 1 turned half round the joint */_cl.set(s*.12,PY+(P?-.05:.02),s*.02);if(G.ph==='weld')_cl.lerp(arcPoint(_a),.3)}
 if(_cp.y<.22)_cp.y=.22;
 const k=1-Math.exp(-dt*(G.cut?30:3.2));G.cut=false;cam.position.lerp(_cp,k);LO.position.copy(cam.position);LO.lookAt(_cl);cam.quaternion.slerp(LO.quaternion,k);
 if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 G.handsV=hands;if(G.ph==='switch'&&G.swC)swMe();else if(!G.solo)helperAt(_cp,_cl);S.headHidden=true;TOOL.crouch=true}
// ---------- the hood lens (HOOD) and the crew hand's state in Griff mode (GH)
let HOOD=0,hoodEl=null;const GH={a:null,t:0,t2:0,ts:0,grind:false,got:false,sat:false,at:false};
const _gs=V(0,0,0);
// a rod change is on: the stub out, the stop being feathered, a rod coming
const chg=()=>G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod'||G.ph==='clamp';
function gGrindSpot(){const c=G.crater,s=sideSign(),lo=c.y<PY-.08;return[s*Math.max(lo?.48:.36,s*c.x+(lo?.36:.25)),-s*(c.y>PY+.02?.5:.62)]}/* a high stop: the grinder's motor sticks up, he stands bent over it; low, he gets down on his hunkers *//* in line with the grinder, which points back at him along the pipe */
function gCanSpot(){const s=sideSign();return[s*.32,-s*.8]}
const canTop=()=>CAN.position.clone().add(_gs.set(0,.355,0));
// ---------- Griff mode (the welder role, Shad 12 Dec: "you should be able to switch to Griff and weld"). You're Griff: for a pass the
// weld moves his body the way it does when you're his helper (stances, hood nod, over the pipe), the camera rides over his shoulder (the
// eye button: through his hood), and the crew hand (the helper, run by the game) brings rods butt first, knocks stubs out, feathers
// the stops and carries the can and bucket round when you change sides.
const crewH=()=>(window.CREW_S&&CREW_S.byId&&CREW_S.byId.helper)||null;
function hHead(){const H=crewH();return H&&H.bones&&H.bones.Head?H.bones.Head.getWorldPosition(V(0,0,0)):cam.position.clone()}
function gmStart(){G.callDone=true;G.called=true;G.cut=true;G.lens=true;/* Shad 12 Dec: start through the hood; the eye button flips to over the shoulder */G.hs=null;G.gcKey=null;GH.a=null;GH.grind=false;GH.got=false;GH.t=0;G.walked=true;
 const H=crewH();if(H&&H.drv){H.reach('r',null);H.reach('l',null);H.drop&&H.drop(0);H.lean&&H.lean(0);H.setMode('idle')}
 if(griff&&griff.me){/* the weld moves him now; you get him back when it's done */griff.me=false;if(window.__ME_U)__ME_U.meCut.value=0;griff.bones.Head.scale.setScalar(1);const p=griff.root.position;griff.place(p.x,p.z,griff.root.rotation.y)}
 griffTo(1,'idle');$('camb').style.display='';tipSay(G.solo?rodTip():null)}
function gmLeave(){G.lens=false;const g=griff;if(g&&!g.me){bareView(g,false);g.bones.Head.scale.setScalar(1);g.hood&&g.hood(1);const p=g.root.position,sx=Math.sign(p.x)||1;S.x=sx*Math.max(1.5,Math.abs(p.x));S.z=Math.max(-.9,Math.min(.9,p.z));S.yaw=Math.atan2(S.x,S.z);S.pitch=-.3;g.me=true}/* he stands back off the pipe facing the joint: stood where he welded, your helper crouched in your face to grind */
 const H=crewH();if(H&&H.drv){H.reach('r',null);H.reach('l',null);H.drop&&H.drop(0);H.lean&&H.lean(0);H.setMode('idle');H.lookAt(null);H.gazeAt&&H.gazeAt(null)}HELD.visible=false}
function crewHelps(dt){const H=crewH();if(!H||!H.drv)return;const ph=G.ph,s=sideSign();GH.t+=dt;const to=a=>GH.a!==a&&(GH.a=a,GH.t=0,true);
 const free=()=>!H.busy(),go=(x,z,ry)=>{const p=H.root.position;if(Math.hypot(p.x-x,p.z-z)>.05)H.go([[x,z]],ry);else H.drv.ry=ry},look=v=>{H.lookAt(v);H.gazeAt&&H.gazeAt(v)};
 /* where he stands to reach a point by Griff's stinger: a step toward his own end of the joint, clear of the pipe, facing it */
 const near=p=>{const x=s*Math.max(.5,s*p.x+.12),z=p.z-s*.45;return[x,z,Math.atan2(p.x-x,p.z-z)]};
 if(ph==='switch'||G.hs!=null&&G.hs<5){hSwitch(H,dt,to,s,look);return}
 if(ph==='strike'||ph==='weld'||ph==='lift'||MINE()){if(to('watch')){GH.grind=false;GH.got=false;H.reach('r',null);H.reach('l',null);H.drop&&H.drop(0);H.lean&&H.lean(0);H.setMode('idle');const x=s*.75,z=-s*1.0;go(x,z,Math.atan2(s*.1-x,-z))}
  look(arcPoint(_a));return}
 if((ph==='stub'||ph==='final')&&G.stubOut&&!G.caught){if(to('stub')){const[x,z,ry]=near(G.stubTip);go(x,z,ry);H.setMode('idle')}
  look(G.stubTip);if(free()&&GH.t>.3){H.lean&&H.lean(G.stubTip.y<.75?.3:0);H.reach('r',G.stubTip);if(GH.t>1.0){H.reach('r',null);H.lean&&H.lean(0);catchStub()}}return}
 if(ph==='feather'){if(to('feather')){GH.grind=false;GH.sat=false;const[x,z]=gGrindSpot();go(x,z,Math.atan2(G.crater.x-x,G.crater.z-z));H.setMode('idle');H.reach('r',null);H.reach('l',null)}
  look(G.crater);
  if(!GH.sat&&free()&&GH.t>.3){GH.sat=true;GH.ts=GH.t;const hi=G.crater.y>PY+.02,lo=G.crater.y<PY-.08;H.setMode(hi?'idle':'crouch');H.drop&&H.drop(0);H.lean&&H.lean(hi?.35:lo?0:.15)}
  if(GH.sat&&!GH.grind&&GH.t-GH.ts>.5)GH.grind=true;
  if(GH.grind)G.fa+=TAU*1.5*dt;return}
 if(ph==='rod'&&!G.handed){const c=canTop(),jw=G.jaw;
  if(to('rod')){GH.grind=false;GH.got=false;GH.at=false;GH.went=false;H.reach('l',null);H.reach('r',null);H.drop&&H.drop(0);H.lean&&H.lean(0);H.setMode('idle')}
  if(!GH.went){if(GH.t<.45)return;GH.went=true;const[x,z]=gCanSpot();go(x,z,Math.atan2(c.x-x,c.z-z))}
  if(!GH.got){look(c);if(free()&&GH.t>.3){if(!GH.at){GH.at=true;GH.ts=GH.t;H.drop&&H.drop(.36);H.lean&&H.lean(.3)}H.reach('r',c);/* down to the pail: bent knees, not a folded back */
    if(GH.t-GH.ts>1.1){GH.got=true;GH.at=false;GH.t2=0;H.lean&&H.lean(0);H.drop&&H.drop(0);const[x,z,ry]=near(jw);go(x,z,ry)}}return}/* a rod out of the pail */
  const hp=H.bones.hand_r.getWorldPosition(_a);HELD.visible=true;_b.copy(jw).sub(hp);const L=_b.length();if(L>1e-4)_b.multiplyScalar(1/L);/* butt first, to Griff's stinger */
  HELD.position.copy(hp).addScaledVector(_b,-.3);HELD.quaternion.setFromUnitVectors(Y1,_b);look(jw);
  if(!free()){H.reach('r',null);return}H.lean&&H.lean(jw.y<.75?.3:0);H.reach('r',jw);GH.t2+=dt;
  if(GH.t2>.7){HELD.visible=false;H.reach('r',null);H.lean&&H.lean(0);handRod()}return}}
// the side change: he takes the pail and the bucket, goes along his side past the far end of the grinder rack, climbs over there once
// Griff's across (on the grinder side of the joint, like Griff, but clear of the rack: Griff goes over between it and the joint), and
// walks to his spot on the new side
function hSwitch(H,dt,to,s,look){
 if(to('switch')){G.hS0=s;G.hs=0;H.reach('r',null);H.reach('l',null);H.drop&&H.drop(0);H.lean&&H.lean(0);H.setMode('idle');const x=s*.62,z=-s*.7;H.go([[x,z]],Math.atan2(s*.03-x,-s*.62-z))}
 const s0=G.hS0,ZC=2.0/* well past the rack's far end (1.41): he leans toward it as he climbs (at 1.75 he looked to be against it) */,x0=s0*SWX;
 if(G.hs===0){if(!H.busy()&&GH.t>.5){G.hs=1;H.go([[s0*1.0,-s0*.4],[s0*1.0,s0*1.05],[x0,ZC]],ZC>0?Math.PI:0)}}
 else if(G.hs===1){if(!H.busy()&&G.sw>=3){const e=H.drv.ry-H.root.rotation.y;if(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.06){H.over({x0,x1:-x0,z:ZC,back:Math.sign(ZC),T:3.6});G.hs=2}}}
 else if(G.hs===2){if(!H.overing()){G.hs=3;G.hT=0}}
 else if(G.hs===3){G.hT+=dt;if(G.hT>.4){G.hs=4;const x=-s0*.75,z=s0*1.0;H.go([[x,z]],Math.atan2(-s0*.1-x,-z))}}
 else if(G.hs===4&&!H.busy())G.hs=5;
 if(G.hs>=1&&G.hs<5){/* low at his sides */const r=H.bones.hand_r.getWorldPosition(_o1),l=H.bones.hand_l.getWorldPosition(_o2);CAN.visible=true;CAN.position.set(r.x,r.y-.44,r.z);CAN.rotation.set(0,H.root.rotation.y+Math.PI/2,0);bail(1);/* by the bail, at his side */const ry=H.root.rotation.y;BUCKET.position.set(l.x+Math.cos(ry)*.07,Math.max(0,l.y-.28),l.z-Math.sin(ry)*.07)}/* the stub bucket a touch out from his left hand, clear of his leg */
 if(griff&&griff.bones)look(griff.bones.spine_03.getWorldPosition(_tp))}
// his camera: over his shoulder at the arc (Shad's photos), wider for a rod change, one high shot for the side change; the eye button
// puts you in his hood. The shoulder is picked once a rod, the first whose sight line to the arc clears his head, arms and the pipe.
const _ge=V(0,0,0),GCAM=[[.75,.8,-1.0],[.75,.8,1.0],[.2,1.0,-1.15],[.2,1.0,1.15],[1.3,1.1,0],[.6,0,-1.2],[.6,0,1.2]];/* from the arc: back (behind him), up, right (m). Rear quarters first, like Shad's photos; level with it for the bottom *//* back, up, right (m) from his head */
function eyeAt(o,c,fx,fz,rx,rz,out){return out.set(c.x-fx*o[0]+rx*o[2],c.y+o[1],c.z-fz*o[0]+rz*o[2])}
const gcOk=(e,ap)=>e.y>=.26&&!blocked(e,[ap])&&!pipeHit(e,ap);
function pipeHit(a,b){for(let i=1;i<10;i++){_o2.lerpVectors(a,b,i/10);if(_o2.distanceTo(b)>.03&&(toL(_o2),Math.hypot(_o2.x,_o2.y-PY)<PR-.004&&(JFI||Math.abs(_o2.z)<.15)))return true}return false}
function hMid(){const H=crewH(),j=G.jaw||_j;if(!H||!H.bones)return j.clone();return H.bones.spine_03.getWorldPosition(V(0,0,0)).lerp(j,.6)}
/* the view while your thumb runs the rod (play/runrod.js): the puddle runs down the screen and the view rolls slowly round the pipe with it, the way your
   head would (one still view can't see a whole rod on an 8-inch pipe: the end of it was over the curve). It depends only on where the puddle is, so a still
   thumb is a still puddle, and the same bit of thumb is the same bit of travel all the way down (runrod.js line() reads your thumb through rollAt too). Out from the pipe over the middle of the stretch in view, off to Griff's side of the joint (his stinger glove sits right over the
   joint: from his own eyes it hid the puddle), turned so the way you're welding goes down the screen. Close through the hood, wider over the shoulder. */
const rodCam=()=>TH()&&(window.MODE==='weld'&&!!G.lens&&!SOLO()&&G.ph==='rod'/* weld mode: waiting on a rod your eyes stay on the joint, not on whoever's walking past */||HOOD>.5&&!!G.tc&&G.ph!=='switch'||G.ph==='strike'||WELDING()||!!G.repair&&G.ph==='stub'||!SOLO()&&!!G.lens&&!!G.tc&&(G.ph==='stub'||G.ph==='feather'||G.ph==='rod')&&!!G.stopSide);/* between rods your eyes stay on the bead while it cools *//* after a blow-through the view holds on the hole while your stub comes out */
let FITC=null;const viewKey=lens=>G.side+':'+G.rodN+':'+(G.ti||0)+':'+(lens?1:0)+':'+innerWidth+'x'+innerHeight/* turn the phone and it's framed again */;
/* is the view set up for the rod in your hand yet? For a frame or two after a rod change or the side swap it's still the last one's, and a ring drawn then is in the wrong place */
const framed=()=>G.tcKey===viewKey(true)||G.tcKey===viewKey(false);
function rodView(lens,P){const key=viewKey(lens);if(G.tcKey!==key){G.tcKey=key;G.cut=true;
 /* the stretch this rod will cover, crater A to the rod's end B, fitted between T and E down the screen: clear of the job card up top, and at the bottom there's room under the tip for your thumb (RUNROD.GAP) and the phone's own bar */
 const gp=window.RUNROD?RUNROD.ROOM:110,/* the same framing with a mouse: the picture doesn't jump when you switch */T=.24,E=Math.min(.81,1-(gp+(P?62:34))/innerHeight);
 const rod=((G.rodMax||ROD_())-(G.rodT||0))/(PASS.rods*ROD_()),quick=['root','hot','fill','cap'].includes(PASS.name)?(PLAY.level&&PLAY.level()==='journeyman'?1.4:1.6):1/* as far as this rod goes at the quick end of the green */;
 const s0=G.u-(MINE()&&G.u>.06?.035/SPAN_M():0)/* your own restart: room above the crater to strike an inch back */,end=Math.min(1,G.u+Math.max(.06,rod*quick)),left=Math.min(.5,end-s0)/* what's in view at once: no more than half a side */;G.roll={s0,end,left};
 const A=onPipe(phAt(G.side,s0),PR,V()),B=onPipe(phAt(G.side,s0+left),PR,V()),
  M=A.clone().add(B).multiplyScalar(.5),dn=B.clone().sub(A),L=Math.max(.03,dn.length()),n=V(M.x,M.y-PY,0).normalize(),zs=griff?Math.sign(griff.root.position.z)||1:1,fv=P?58:42,tn=Math.tan(fv*Math.PI/360);
 dn.normalize();
 {let d=Math.max(.18,Math.min(.6,L/(2*(E-T)*tn))),c=-(T+E-1);const set=()=>{const q=d*(lens?1:1.25),X=M.clone().addScaledVector(dn,c*d*tn);
  const p=X.clone().addScaledVector(n,q).add(V(0,0,zs*q*(lens?.1:.45))),up=dn.clone().negate();G.tj={p:p.clone(),l:X.clone(),up:up.clone()};G.tc={p:toW(p),l:toW(X),up:toWD(up),fov:fv}};set();
 /* then see where the joint really lands: the pipe curves away at the ends of a long rod and bows past B. Back off and slide till it's all between T and E */
 if(lens)for(let k=0;k<4;k++){const C=FITC||(FITC=new THREE.PerspectiveCamera(58,1,.05,50));C.fov=fv;C.aspect=cam.aspect;C.position.copy(G.tc.p);C.up.copy(G.tc.up);C.lookAt(G.tc.l);C.updateProjectionMatrix();C.updateMatrixWorld(true);C.matrixWorldInverse.copy(C.matrixWorld).invert();
  let lo=9,hi=-9;for(let i=0;i<=10;i++){const y=(1-toW(onPipe(phAt(G.side,s0+left*i/10),PR,V())).project(C).y)/2;lo=Math.min(lo,y);hi=Math.max(hi,y)}
  const big=(hi-lo)/(E-T),mid=(hi+lo)/2-(T+E)/2;if(big<1.01&&hi<E+.004&&lo>T-.02)break;c+=mid*2;if(big>1)d=Math.min(.75,d*big);set()}}
 G.roll.fov0=G.tc.fov;
 RVC.fov=G.tc.fov;RVC.aspect=cam.aspect;RVC.position.copy(G.tc.p);RVC.up.copy(G.tc.up);RVC.lookAt(G.tc.l);RVC.updateProjectionMatrix();RVC.updateMatrixWorld(true);RVC.matrixWorldInverse.copy(RVC.matrixWorld).invert();
 /* how far down the screen each bit of the stretch in view lands (0 to 1): the curve bunches up the ends, and the roll takes that back out */
 const ys=[];for(let i=0;i<=24;i++)ys.push(-toW(onPipe(phAt(G.side,s0+left*i/24),PR,V())).project(RVC).y);G.roll.f=ys.map(y=>(y-ys[0])/((ys[24]-ys[0])||1));
 /* a rod that runs into the bottom (Shad's playtest, 18 Dec night: "when the weld gets to the bottom of the pipe the angle gets weird"): rolling on round
    with the puddle put your eye under the pipe a hand off the snow, staring straight up, with the rod pointing at your eye so its angle couldn't be seen.
    So from 4 o'clock to half past your eye eases over to where a welder's head is for the bottom: kneeling on his own side, low beside the pipe and a little
    along it from the joint, looking up and in (KNEEL). It still depends only on where the puddle is (camAt, kneelAim), and your thumb's line is drawn
    through the same cameras (lineCam, runrod.js line()) */
 if(end>uAt(4)+.02){const ss=G.side===1?1:-1;G.roll.kn={p:V(ss*KNEEL[0],PY-PR-KNEEL[1],zs*KNEEL[2]),u0:uAt(4),u1:uAt(4.5)}}}
 const o=camAt(G.u);toW(G.tc.p.copy(o.p));toW(G.tc.l.copy(o.l));toWD(G.tc.up.copy(o.up));G.tc.fov=o.fov;
 _cp.copy(G.tc.p);_cl.copy(G.tc.l)}
/* how far round the pipe (radians) the view has rolled with the puddle at u. Past the quick end of the green the puddle only creeps lower and the view does the rest */
const RVC=new THREE.PerspectiveCamera(58,1,.05,50);
function rollAt(u){const r=G.roll;if(!r||u<=r.s0)return 0;const q=u<r.end||r.end>=1?(u-r.s0)/Math.max(.01,r.end-r.s0):1+.06*(u-r.end)/(1-r.end),f=r.f;let w=q;
 if(q<1){let i=1;while(i<24&&f[i]<q)i++;w=(i-1+(q-f[i-1])/Math.max(1e-4,f[i]-f[i-1]))/24}return phAt(G.side,u-r.left*w)-phAt(G.side,r.s0)}
const uAt=h=>(h*Math.PI/6+A0)/SPAN;/* how far along a side the clock hour h is */
const KNEEL=[.24,.08,.24];/* the kneeling eye: out on his side of the pipe, below its bottom, and along it from the joint (m). Further along shows the joint more side on, so the rod's lean reads (it was .30,.12,.14: the rod came straight up at you) *//* how far along a side the clock hour h is */
/* the kneeling view (Shad, 19 Dec rework): your eye eased toward KNEEL by w, then turned and zoomed so the puddle sits where the rolling view has it, the
   joint runs the same way through it on screen, and a millimetre across the gap is as wide. So your thumb's line stays the rolling view's own: down the
   screen, the same pace all the way, clear of the remote, and the weave still swings across the screen as far as your thumb. Only the look changes: from
   low beside the pipe, not from under it staring up. (The first version, 18 Dec night, framed the rest of the rod across the screen from 4 o'clock: there
   the weave swung up and down at your thumb, the line ran into the amps remote, and the thumb's pace changed nearly five times over: check_feel) */
const _ka=V(0,0,0),_kb=V(0,0,0),_kc=V(0,0,0),_kP=V(0,0,0),_kT=V(0,0,0),_kq=V(0,0,0),_kf=V(0,0,0),_kr=V(0,0,0),_ku=V(0,0,0),_kd=V(0,0,0),_k2=V(0,0,0),_kv=V(0,0,0),_kw=V(0,0,0),_kR=V(0,0,0),_kU=V(0,0,0),_kB=V(0,0,0);
const jp=(u,out)=>{const ph=phAt(G.side,u);return out.set(Math.sin(ph)*(PR+.0005),PY+Math.cos(ph)*(PR+.0005),0)};/* the joint at u, as runrod.js jointPt has it */
/* where q lands on screen (-1 to 1, up is +) through a camera at E with right r, up v, forward f and half-view tangents tx, ty */
function prj(q,E,r,v,f,tx,ty){_kq.copy(q).sub(E);const z=Math.max(1e-4,_kq.dot(f));return[_kq.dot(r)/(z*tx),_kq.dot(v)/(z*ty)]}
function kneelAim(u,o,K,w){const asp=cam.aspect,f0=_kf.copy(o.l).sub(o.p).normalize(),v0=_ku.copy(o.up).addScaledVector(f0,-o.up.dot(f0)).normalize(),r0=_kr.copy(f0).cross(v0);
 let ty=Math.tan(o.fov*Math.PI/360);const P=jp(u,_kP),T=jp(u+.002,_kT).sub(P).normalize(),tx0=ty*asp,
  s=prj(P,o.p,r0,v0,f0,tx0,ty),t1=prj(_kd.copy(P).addScaledVector(T,.001),o.p,r0,v0,f0,tx0,ty),c1=prj(_kd.copy(P).setZ(P.z+.001),o.p,r0,v0,f0,tx0,ty),
  gx=t1[0]-s[0],gy=t1[1]-s[1],gl=Math.hypot(gx,gy)||1e-6,want=Math.hypot(c1[0]-s[0],c1[1]-s[1]);
 /* the rolling view: the puddle at s, the joint running gx,gy through it, want = a millimetre across. Now the eye moves */
 const E=o.p.lerp(K.p,w),dist=E.distanceTo(P),a=_ka.copy(P).sub(E).normalize(),b=_kb.copy(T).addScaledVector(a,-T.dot(a)).normalize(),c=_kc.copy(a).cross(b);
 for(let i=0;i<4;i++){const tx=ty*asp,ds=_kd.set(s[0]*tx,s[1]*ty,-1).normalize(),d2=_k2.set((s[0]+gx/gl*.05)*tx,(s[1]+gy/gl*.05)*ty,-1).normalize(),
   bv=_kv.copy(d2).addScaledVector(ds,-d2.dot(ds)).normalize(),cv=_kw.copy(ds).cross(bv);
   /* the turn that takes the camera's ray to the puddle (ds) onto the real one (a), and the joint's way on screen (bv) onto the real joint (b) */
   _kR.set(0,0,0).addScaledVector(a,ds.x).addScaledVector(b,bv.x).addScaledVector(c,cv.x);_kU.set(0,0,0).addScaledVector(a,ds.y).addScaledVector(b,bv.y).addScaledVector(c,cv.y);
   _kB.set(0,0,0).addScaledVector(a,ds.z).addScaledVector(b,bv.z).addScaledVector(c,cv.z);if(i===3)break;
   /* and zoom till a millimetre across the gap is as wide as in the rolling view */const f=_kq.copy(_kB).negate().clone(),q0=prj(P,E,_kR,_kU,f,tx,ty),q1=prj(_k2.copy(P).setZ(P.z+.001),E,_kR,_kU,f,tx,ty);
   ty=Math.min(1,Math.max(.18,ty*Math.hypot(q1[0]-q0[0],q1[1]-q0[1])/Math.max(1e-6,want)))}
 o.l.copy(E).addScaledVector(_kB,-dist);o.up.copy(_kU);o.fov=Math.atan(ty)*360/Math.PI;return o}
/* your eye when the puddle's at u (joint space): rolled round with it, then from 4 to half past eased over to the kneeling eye, still showing the puddle where the rolling one would (roll only: just the rolling one) */
const _ca={p:V(0,0,0),l:V(0,0,0),up:V(0,0,0),fov:58};
function camAt(u,o=_ca,roll){const r=G.roll,j=G.tj,a=rollAt(u);spin(o.p.copy(j.p),a,PY);spin(o.l.copy(j.l),a,PY);spin(o.up.copy(j.up),a,0);o.fov=r.fov0||G.tc.fov;
 const k=!roll&&r.kn;if(k&&u>k.u0){let w=Math.min(1,(u-k.u0)/(k.u1-k.u0));w=w*w*(3-2*w);kneelAim(u,o,k,w)}return o}
/* the camera you'll have when the puddle gets to u, for runrod.js line(): each bit of the joint goes where it'll be on screen then */
let LC=null;const _lp=V(0,0,0),_ll=V(0,0,0),_lu=V(0,0,0);
function lineCam(u){if(!(G.tj&&G.roll&&framed()))return null;const o=camAt(u);if(!LC)LC=new THREE.PerspectiveCamera(58,1,.05,50);LC.fov=o.fov;LC.aspect=cam.aspect;LC.position.copy(toW(_lp.copy(o.p)));LC.up.copy(toWD(_lu.copy(o.up)));LC.lookAt(toW(_ll.copy(o.l)));LC.updateProjectionMatrix();LC.updateMatrixWorld(true);LC.matrixWorldInverse.copy(LC.matrixWorld).invert();return LC}
function spin(v,a,y0){const x=v.x,y=v.y-y0,c=Math.cos(a),s=Math.sin(a);v.x=x*c+y*s;v.y=y0-x*s+y*c;return v}
// stepped back: the welder, the arc and the pipe all in it. The first spot with a clear line to the arc, kept for the rod
const WCAM=[[-.55,.5,1],[.55,.5,1],[.9,.35,.55],[-.9,.35,.55],[.6,.1,1],[.6,.05,-1],[.9,.3,-.6],[1,.1,.2],[.7,-.1,.8],[.5,-.2,1],[.5,-.2,-1],[1,.6,0]];/* x: out on his side of the pipe; y up; z: along the pipe, away from him */
const segNear=(q,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(q.x-a.x-dx*t,q.z-a.z-dz*t)};/* how near someone stands to the sight line, on the ground */
const WT_=V(0,0,0);function wideView(P,hd,ap,setFov){const key=G.side+':'+G.rodN+':'+(G.ti||0),fv=P?52:40,ss=sideSign(),zs=griff?Math.sign(griff.root.position.z)||1:1,at=o=>{WT_.copy(ap).lerp(hd,.45);const d=P?1.75:1.5;_ge.set(o[0]*ss,o[1],-o[2]*zs).normalize();return V(0,0,0).copy(WT_).addScaledVector(_ge,d)};
 if(G.wdKey!==key||G.wdOK===false&&(G.wdT=(G.wdT||0)+1)>30){G.wdKey=key;G.wdT=0;G.cut=true;G.wdOK=false;G.wd=WCAM[0];const nr=toWD(V(Math.sin(phAt(G.side,G.u)),Math.cos(phAt(G.side,G.u)),0));/* the arc's own side of the pipe, and not standing in anybody */
  const pp=(window.CREW_S?CREW_S.people:[]).filter(p=>p.root!==griff.root&&p.root.visible).map(p=>p.root.position),ok=o=>{const e=at(o);return _c.copy(e).sub(ap).normalize().dot(nr)>.22&&!pp.some(q=>Math.hypot(q.x-e.x,q.z-e.z)<.7||segNear(q,e,ap)<.34)&&gcOk(e,ap)};
  for(const o of WCAM)if(ok(o)){G.wd=o;G.wdOK=true;break}}
 _cp.copy(at(G.wd));_cp.y=Math.max(.35,_cp.y);_cl.copy(WT_);setFov(fv)}
// where your thumb reads from while you're stepped back: the hood view this rod would have
let VC=null;function thumbView(P){if(!VC)VC=new T.PerspectiveCamera(58,1,.05,50);VC.fov=G.tc.fov;VC.aspect=cam.aspect;VC.position.copy(G.tc.p);VC.up.copy(G.tc.up);VC.lookAt(G.tc.l);VC.updateProjectionMatrix();VC.updateMatrixWorld(true);VC.matrixWorldInverse.copy(VC.matrixWorld).invert();G.vcOn=true}
const thumbCam=()=>G.vcOn&&VC&&!G.lens?VC:cam;
// your body and everything you're wearing, out of the close view of the rod (layers, so whatever shows or hides a piece of gear still works);
// the stinger too: on a full rod over the top of the pipe it's 9 cm from your eyes and fills the screen. The rod stays
const _lzq=new THREE.Vector4(),_lzm=new THREE.Matrix4();function bareView(g,on){if(G.bare===on||!g)return;G.bare=on;const f=o=>{if(o===RODM||o===RODB)return;if(o.isMesh||o.isLine)on?o.layers.disable(0):o.layers.enable(0);for(const c of o.children)f(c)};f(g.root);f(STING)}
function gmCam(dt,t){const g=griff,P=portrait();if(!g||!g.bones||SOLO()&&!rodCam()){rootCam(dt,t);return}
 let fov=P?60:44;G.vcOn=false;if(G.ph==='strike'&&TH()&&!G.lens)G.lens=true;/* you can't strike from over there: hood back down */const sw=G.ph==='switch',lens=!!G.lens&&!sw,hd=g.bones.Head.getWorldPosition(_tp).clone(),a=g.root.rotation.y,fx=Math.sin(a),fz=Math.cos(a),rx=-Math.cos(a),rz=Math.sin(a);
 g.bones.Head.scale.setScalar(lens?.001:1);/* inside his hood his own head's out of the way */
 bareView(g,lens&&rodCam());/* close on the rod: bent over the top of the pipe his chest was between you and the joint */
 const ap=chg()?(G.ph==='feather'&&G.crater?G.crater.clone():hMid()):arcPoint(V(0,0,0));
 if(sw){/* from high over the helper's end, looking past the joint to where they both go over */const s0=G.hS0||1;fov=P?72:52;_cp.set(s0*1.7,2.4,-s0*.7);g.bones.spine_03.getWorldPosition(_cl);_cl.lerp(_c.set(0,.7,s0*1.3),.5)}
 else if(rodCam()&&(lens||G.ph==='strike')){rodView(true,P);fov=G.tc.fov}/* you run the rod: the view holds still for each rod */
 else if(rodCam()){rodView(true,P);thumbView(P);wideView(P,hd,ap,s=>{fov=s})}/* the eye button: step back and have a look at yourself. Your thumb still reads off the hood view, so nothing moves on you */
 else if(lens){_cp.copy(hd).addScaledVector(_e.set(fx,0,fz),.1);_cp.y+=.03;_cl.copy(ap);fov=P?58:42}
 else{const w=G.ph==='strike'||WELDING(),key=(w?'w:':'c:')+G.side+':'+G.rodN+':'+(G.ti||0);
  /* picked at each strike; looked at again twice a second, and changed only when he's moved into the way (it doesn't hop about) */
  if(w){G.gcT=(G.gcT||0)+dt;if(G.gcKey!==key||G.gcT>.5&&!gcOk(eyeAt(G.gcPick||GCAM[0],ap,fx,fz,rx,rz,_ge),ap)){if(G.gcKey!==key)G.cut=true;G.gcKey=key;G.gcPick=GCAM[0];for(const o of GCAM)if(gcOk(eyeAt(o,ap,fx,fz,rx,rz,_ge),ap)){G.gcPick=o;break}}if(G.gcT>.5)G.gcT=0;
   eyeAt(G.gcPick||GCAM[0],ap,fx,fz,rx,rz,_cp);_cl.copy(ap).lerp(hd,.4)}/* his hood and the arc both in it */
  else{/* a rod change: from out beside the pair of them, his stinger, the helper and Griff all in it */const H=crewH(),s=sideSign(),pts=[ap,hd.clone()];if(H&&H.bones)pts.push(H.bones.Head.getWorldPosition(V(0,0,0)));fov=P?66:48;fit(pts,_e.set(s*.85,.5,s*.3).normalize(),fov,P?1.2:1.1,.9)}}
 {const lo=rodCam()&&(lens||G.ph==='strike')?.1/* close in under the pipe: your thumb is read through this view (RVC), so it can't be lifted off its spot */:.26;if(_cp.y<lo)_cp.y=lo}
 const k=1-Math.exp(-dt*(G.cut?30:sw?2:lens?12:4));G.cut=false;cam.position.lerp(_cp,k);LO.position.copy(cam.position);const tu=G.tc&&rodCam()&&(lens||G.ph==='strike');if(tu)LO.up.copy(G.tc.up);LO.lookAt(_cl);if(tu)LO.up.set(0,1,0);cam.quaternion.slerp(LO.quaternion,k);
 if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 {const hm=window.HOOD,up=lens&&!sw&&rodCam()&&!arcOn&&G.ph!=='strike'&&!!(hm&&hm.K&&hm.on)&&!hm.on();if(up||G.lz){cam.updateProjectionMatrix();G.lz=false}
  if(up){/* the hood's up between rods: the same picture as through the lens (magnified about the crater the way hood.js does it), in daylight. It was a jump to a wide view of the ground and the trees past the pipe, which at the bottom read as a garbled strip (bottom of the pipe try 2) */
   const z=P?hm.K.zoom:hm.K.zoomL;cam.updateMatrixWorld();_lzq.set(ap.x,ap.y,ap.z,1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);const nx=_lzq.x/_lzq.w,ny=_lzq.y/_lzq.w;
   _lzm.set(z,0,0,nx*(1-z),0,z,0,ny*(1-z),0,0,1,0,0,0,0,1);cam.projectionMatrix.premultiply(_lzm);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();G.lz=true}
  {const f=scene.fog;if(f&&f.isFogExp2){if(up){if(G.fogD==null)G.fogD=f.density;f.density+=(Math.max(G.fogD,.09)-f.density)*Math.min(1,dt*6)}else if(G.fogD!=null){f.density=G.fogD;G.fogD=null}}}/* your eyes are on the crater a hand's width away: everything past a few metres goes soft (haze for the blur of what you're not focused on), not a row of sharp, flickering little trees past the pipe */}
 const p=g.root.position;S.x=p.x;S.z=p.z;S.yaw=a-Math.PI;TOOL.crouch=true}
// Griff's hood (Shad's Q5): up whenever the arc's off, a nod drops it just before he strikes (the strike phase), back up half a second
// after the arc breaks (he looks at the crater first). In the welder role he's the helper: hood up
function griffHood(dt){if(!griff||!griff.hood)return;if(G.ph==='idle'||G.ph==='done'||G.leaving){G.nod=0;griff.hood(1);return}
 if(G.ph!=='strike')G.nod=0;/* a nod left over from a strike that never happened can't hold the next one up */
 if(arcOn){G.gOff=0;griff.hood(0);return}G.gOff=(G.gOff??9)+dt;if(G.ph==='strike'&&G.nod)return;
 const bk=STN[G.st||'stand'].back;if(bk?G.gOff>.25&&(Math.abs(griff.drv.leanT-griff.drv.lean)<.25||G.gOff>.55):G.gOff>.45)griff.hood(1)}/* kneeling: once he's sat back out from under, or by .55 s (a stance change on top of sitting back takes longer) */
// the hood: down as you strike (the screen drops to a dark green lens; the arc, the puddle and the hot bead still burn through), up a second after the arc breaks
function hood(dt){const own=TH()&&window.NOD&&NOD.own(),down=(G.gm&&G.lens&&G.ph!=='switch')&&G.ph!=='idle'&&G.ph!=='done'&&!G.leaving&&(own?NOD.down/* you nod it yourself (play/nod.js) */:arcOn||isStuck()||G.ph==='strike'&&!TH());G.hoodT=down?0:(G.hoodT??9)+dt;const ht=G.hoodT<(!G.lens||own?.05/* the eye button: a quick look from outside; or you lifted it yourself */:MINE()&&!down?.4:1)?1:0;/* your own rod change: a look at the glow, then the hood's up so you can see your hands */
 HOOD+=(ht-HOOD)*(1-Math.exp(-dt*(ht?18:7)));if(HOOD<.003)HOOD=0;if(HOOD&&typeof fin!=='undefined'&&fin)fin.uniforms.exp.value*=1-.95*HOOD;if(G.gm&&!G.lens&&arcOn&&typeof fin!=='undefined'&&fin)fin.uniforms.exp.value*=.62;/* looking at an arc from outside: your eyes stop down */
 if(hoodEl){const o=HOOD?HOOD.toFixed(3):'0';if(hoodEl._o!==o){hoodEl._o=o;hoodEl.style.opacity=o}}}
// the ring on what to tap, the hint at the top, the action button
function stepCue(t){let v=null;if(G.gm){cue.style.display='none';return}
 if((G.ph==='stub'||G.ph==='final')&&G.stubOut&&G.phT>.4)v=G.stubTip;
 else if(G.ph==='feather')v=G.crater;
 else if(G.ph==='rod'&&!G.handed)v=G.held?GLOVE():CANM();
 if(v&&!(window.AMPS&&AMPS.on())){const[x,y,ok]=scr(v);cue.style.display=ok?'block':'none';cue.style.left=x+'px';cue.style.top=y+'px';const sc=G.ph==='feather'?2.2:1+.12*Math.sin(t*6);cue.style.transform=`scale(${sc})`;
  cue.style.borderColor=G.ph==='feather'?'rgba(255,177,59,.9)':'#4ee27a'}else cue.style.display='none'}
function tipSay(s){if(!tip)return;if(!s){tip.style.display='none';return}tip.style.display='block';if(tip._t!==s){tip._t=s;tip.textContent=s}}
let wbFn=null;function wbtn(label,fn){if(!wb)return;if(!label||(window.AMPS&&AMPS.on())){wb.style.display='none';wbFn=null;return}wb.style.display='block';wbFn=fn;if(wb.textContent!==label)wb.textContent=label}
const pick=a=>a[Math.floor(Math.random()*a.length)];
let WT=0;const TM=[],later=(s,fn)=>TM.push([WT+s,fn]);// game-time timers (the tests step the world faster than real time)
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#wbtn{position:fixed;z-index:4;display:none;right:max(22px,calc(env(safe-area-inset-right) + 14px));bottom:max(40px,calc(env(safe-area-inset-bottom) + 30px));padding:14px 20px;min-height:50px;border:0;border-radius:14px;
 background:linear-gradient(180deg,#ffb13b,#ff7a12);color:#170800;font:900 19px "Avenir Next Condensed","Bahnschrift Condensed","Arial Narrow",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 4px 0 #8a3a06,0 8px 24px rgba(255,120,30,.45)}
#wcue{position:fixed;z-index:3;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #4ee27a;display:none;pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,.5)}
#wtip{position:fixed;z-index:3;display:none;pointer-events:none;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 4px);max-width:min(380px,40vw);text-align:right;padding:6px 12px;border-radius:12px;background:rgba(10,12,16,.66);color:#f2efe8;font:700 14px/1.3 system-ui,sans-serif}
#wfade{position:fixed;inset:0;z-index:3;background:#05070a;opacity:0;pointer-events:none}
#whood{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;mix-blend-mode:multiply;background:radial-gradient(ellipse 85% 66% at 50% 50%,#c8ffd2 0%,#a2e6ad 55%,#3a6640 100%)}
@media (orientation:portrait){#wtip{top:calc(max(10px,env(safe-area-inset-top)) + 130px);max-width:80vw}#wbtn{right:50%;transform:translateX(50%)}}`;document.head.appendChild(css);
 wb=document.createElement('button');wb.id='wbtn';document.body.appendChild(wb);wb.addEventListener('click',e=>{e.stopPropagation();if(wbFn)wbFn()});
 for(const ev of['pointerdown','pointerup'])wb.addEventListener(ev,e=>e.stopPropagation());
 cue=document.createElement('div');cue.id='wcue';document.body.appendChild(cue);tip=document.createElement('div');tip.id='wtip';document.body.appendChild(tip);
 fade=document.createElement('div');fade.id='wfade';document.body.appendChild(fade);hoodEl=document.createElement('div');hoodEl.id='whood';document.body.appendChild(hoodEl)});
// ---------- the stand-in helper: bot(1) does every helper moment quickly and right; bot(0) is slow, sloppy and pulls the clamp early
function bot(dt){const good=!!G.bot;G.botT+=dt;const ph=G.ph;
 if(ph==='rod'&&!G.handed){if(G.phT>(good?.9:(G.first?1:7))){if(!G.held){G.held=true;G.hp=CANM()}else handRod()}return}
 if((ph==='stub'||ph==='final')&&G.stubOut&&!G.caught){if(G.phT>(good?.8:4.5))catchStub();return}
 if(ph==='feather'){const rate=good?TAU*2.4:(G.fa<TAU?TAU*1.2:0);G.fa+=rate*dt;return}
 if(ph==='weld'){if(G.call&&!AMPS.on()&&G.call.t>(good?.8:3))openCall();if(!good&&!G.clampOff&&overall()>.38)knockClamp();return}
 if(ph==='clamp'&&G.phT>(good?1:9))knockClamp()}
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('weld',e)}};
window.WELD={strikeMark,catchStub,handRod,shot,get glowBits(){return[CRATER].concat(GLOW_.map(g=>g))},get spans(){return{A0,SPAN}},G,upNext,BEAD,GLOW:GLOW_,N,M:7,A0,SPAN,RB:()=>RB,H0,W0,phAt,clockOf,setBead,GR:()=>GR,ARCL:()=>ARCL,emit,dust,CORE:()=>CORE,
 beadGeo,beadMat:()=>BMAT,runPass,onPipe,toW,toWD,toL,toLD,jf,setFrame,frameOn:()=>!JFI,pass:()=>PASS,ROOTP,get ROD(){return ROD_()},arcOn:()=>arcOn,arcPoint,later,TH,thumbCam,framed,rollCam:()=>G.tj&&G.roll&&framed()?RVC:null,rollAt,camAt,lineCam,hole:()=>HOLE};
window.__W={sting:()=>STING,can:()=>CAN,bucket:()=>BUCKET,G,GH,STN,HT,HTT,HTB,spotOf,SMG,fh:(a,z,m)=>{FHA=a;FHZ=z;if(m!=null)AUTOM=m},put:(n,side,u)=>{/* tests: Griff in a stance at a spot on the weld */G.side=side;G.u=u;G.st=n;G.bend=G.bendA=rodBend(n,side,u,0);G.nx=null;G.ph='weld';const sp=spotOf(n,side);griff.place(sp.x,sp.z,sp.ry);griff.setMode(STN[n].mode);griff.drv.fade=1;cardboard(n==='kneel'?sp:null);freeHand();SMG.on=false},enter,hood:()=>HOOD,gh:()=>GH,finish,knockClamp,catchStub,handRod,stop,
 spots:()=>({stub:G.stubTip?scr(G.stubTip):null,can:scr(CANM()),glove:scr(GLOVE()),crater:G.crater?scr(G.crater):null}),// screen points, for the hand-play test
 bot:m=>{G.bot=m;if(window.AMPS)AMPS.A.bot=m;if(window.__W.grind)__W.grind.bot(m);for(const k of['__RG','__HP','__BR'])if(window[k])window[k].bot(m)},amps:window.AMPS,jobs:(window.__W&&__W.jobs)||{}};
})();
