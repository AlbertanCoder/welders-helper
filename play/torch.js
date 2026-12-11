'use strict';
// play/torch.js: the propane tiger torch you hold, shared by the frost dry-off (play/thaw.js) and the preheat (play/preheat.js).
// One torch is built for both jobs (they never run at once): bell on a bent neck, a 0.9 m wand with a rubber grip, squeeze lever and brass
// valve, the hose (laid in the world, back to the bottle), the flame sprites and, on high graphics, the flame's light. Everything is made
// while the site builds (the light at brightness 0) so no shader changes once you're playing.
// TORCH.pose() also works your body: the torch is a fixed length, so the body stands back from the flame (chest about a metre off it)
// and goes from a standing lean (top of the pipe) to a half squat (your side) to one knee down (the bottom). Research: research_notes/
// Worker body movement/torch.md.
// TORCH.bins() is the heat model: the pipe split into clock-position bins that warm under the flame and cool when it moves on.
(function(){
const TORCH=window.TORCH={};
let rig=null,HOSE=null,LEN=null,GRIP=null;const FLAME=[];let FLL=null;
const V3=()=>new THREE.Vector3();
const _a=V3(),_hh=V3(),_p=V3(),_t=V3(),_h=V3(),_f=V3(),_l=V3(),_u=V3(),_n=V3(),_w=V3(),_y=V3(),_z=V3(),_bp=V3(),_ax=V3(),_m=new THREE.Matrix4();
const BEND=30*Math.PI/180,NECK=.09,GR_R=.78,GR_L=.39,VALVE=.9;// the bell's bent neck; along the wand from the neck: right hand, left hand, valve end
const BOTTLE=new THREE.Vector3(1.85,1.03,-.9);// your bottle by the joint (scene.js kit)
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
TORCH.build=function(){if(rig)return rig;const T=THREE,g=new T.Group(),st=new T.MeshStandardMaterial({color:0x9ea3a8,roughness:.4,metalness:.9});
 const BU=T.BufferGeometryUtils,merge=a=>{try{const m=BU&&BU.mergeBufferGeometries(a.map(q=>q.index?q.toNonIndexed():q));if(m)return m}catch(e){}return a[0]};
 const cylX=(r0,r1,l,seg,x,y=0)=>{const c=new T.CylinderGeometry(r0,r1,l,seg);c.rotateZ(-Math.PI/2);c.translate(x,y,0);return c};// along +x, r0 at the +x end
 const bell=new T.Mesh(new T.CylinderGeometry(.04,.03,.16,20,1,true),new T.MeshStandardMaterial({color:0x4b3a2c,roughness:.5,metalness:.8,side:T.DoubleSide}));bell.rotation.z=Math.PI/2;bell.position.x=-.05;g.add(bell);
 // the wand hangs off the neck, bent BEND from the bell's line: the bell can aim up under the pipe while the wand stays near level
 const wg=new T.Group();wg.position.x=NECK;wg.rotation.z=BEND;g.add(wg);wg.updateMatrix();
 const neck=cylX(.013,.013,.07,10,.06);neck.applyMatrix4(wg.matrix.clone().invert());// the neck tube sits in the bell's frame
 const wand=new T.Mesh(merge([cylX(.011,.011,VALVE,10,VALVE/2),neck,new T.SphereGeometry(.014,10,8)]),st);wg.add(wand);
 const lev=new T.BoxGeometry(.15,.012,.022);lev.rotateZ(.1);lev.translate(.73,-.03,0);
 const grip=new T.Mesh(merge([cylX(.017,.017,.22,12,.73),lev]),new T.MeshStandardMaterial({color:0x1d1b1a,roughness:.85}));wg.add(grip);// rubber grip and the squeeze lever under it
 const kn=new T.CylinderGeometry(.013,.013,.03,10);kn.translate(.875,.03,0);
 const valve=new T.Mesh(merge([cylX(.021,.021,.05,12,.875),kn,cylX(.008,.008,.04,8,.915)]),new T.MeshStandardMaterial({color:0xb08a30,roughness:.4,metalness:.9}));wg.add(valve);// valve body, its knob, the hose barb
 HOSE=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(),new T.Vector3(.3,-.5,0),new T.Vector3(1,-.9,0)]),24,.01,6),new T.MeshStandardMaterial({color:0x1a1a1a,roughness:.6}));
 HOSE.frustumCulled=false;HOSE.visible=false;scene.add(HOSE);// in the world, not on the torch: it lies on the snow back to the bottle
 const fm=softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)');
 for(let i=0;i<(window.LOW_GFX?22:44);i++){const s=new T.Sprite(new T.SpriteMaterial({map:fm,depthWrite:false,blending:T.AdditiveBlending,fog:false,transparent:true}));s.userData={l:Math.random()};g.add(s);FLAME.push(s)}
 if(!window.LOW_GFX){FLL=new T.PointLight(0xff9a40,0,4,2);FLL.position.x=-.3;g.add(FLL)}// a light changes every shader, so it's made now and only its brightness changes
 g.visible=false;scene.add(g);rig={g,flame:FLAME,light:FLL,wg};TORCH.g=g;return rig};
TORCH.show=function(v){if(rig){rig.g.visible=v;HOSE.visible=v}if(v)ST.init=false;else{if(FLL)FLL.intensity=0;TORCH.sound(false)}};
// ---------- where you are: ST.R the spot you stand on, ST.yaw the way you face, ST.k how far down you are (0 standing, .5 half squat,
// 1 one knee down). Kept from frame to frame so the body moves like a body, not like the flame.
const ST={init:false,R:V3(),yaw:0,k:0};TORCH.st=ST;
const fwOf=(y,o)=>o.set(-Math.sin(y),0,-Math.cos(y)),lfOf=(f,o)=>o.set(f.z,0,-f.x);// facing yaw: forward, and your left
// where the right hand holds the handle, from the spot you stand on: right of the belly standing, hip height squatting, by the knee kneeling
const handY=k=>k<.5?lerp(1.0,.74,k*2):lerp(.74,.5,(k-.5)*2),handF=k=>lerp(.3,.36,k),HAND_R=.2;
// a rotated toward b by ang, in the plane they share (bent downward if they're in line)
function rotToward(a,b,ang,out){_ax.crossVectors(a,b);if(_ax.lengthSq()<1e-8){_ax.set(0,1,0).cross(a);if(_ax.lengthSq()<1e-8)_ax.set(1,0,0);_ax.negate()}_ax.normalize();return out.copy(a).applyAxisAngle(_ax,ang)}
// the camera's spot for the jobs: behind your left shoulder, at your eye height, so your own body stays to the right of the joint
TORCH.camAt=function(o,eye){const R=ST.init?ST.R:o.root0,yaw=ST.init?ST.yaw:o.yaw0,k=ST.init?ST.k:(o.kneel||0),fw=fwOf(yaw,V3()),lf=lfOf(fw,V3());
 return eye.copy(R).addScaledVector(fw,-(o.back??.45)).addScaledVector(lf,o.side??.34).setY((R.y||0)+lerp(1.6,1.12,k)+(o.up||0))};
// ---------- the torch on the pipe, built from your hands out: the flame hits `aim` (rad = the pipe's outward line there). The bell's line
// is a mix of "back toward your right hand" and rad (or o.want), held off the steel by o.limit; the wand leaves the neck bent BEND from it
// toward the hand, and your right hand takes the handle where that puts it: the body moves to the torch, the hands don't slide along it.
// o.stand: how far off the steel the bell sits; o.kneel: 0..1 (see ST.k); o.lean: extra forward lean; o.face: what the body faces
// (o.lat: a step to your left (+) or right (-) of it, o.faceMix: how much the flame pulls you along with it, .5);
// o.root0/o.yaw0: where you stand on the first frame; o.keep(R): keep that spot clear of the pipe; o.wrap {c,r,z,ph0,ph1}: the flame
// curls round the pipe from ph0 to ph1 (past where your bell can go); o.flame, o.light: flame size and light brightness (1 = preheat's).
// Returns {bell, dirX (the bell's line, back toward you), dirW (the wand's)}.
TORCH.pose=function(aim,rad,lit,dt,o={}){if(!rig)return null;const g=rig.g,P=PLAY.me,F=PLAY.bodyFx,S=PLAY.state;dt=Math.min(dt,.1);
 if(!ST.init){ST.init=true;ST.R.copy(o.root0||_a.set(S.x,0,S.z));ST.R.y=S.y||0;ST.k=o.kneel||0;ST.yaw=o.yaw0??S.yaw;dt=0}
 ST.k+=((o.kneel||0)-ST.k)*(1-Math.exp(-dt/.4));const k=ST.k,ry=ST.R.y;
 // face the way the job says (o.yaw0), turned a little toward the flame
 const y0=o.yaw0??ST.yaw,yw=y0+clamp(wrapA(Math.atan2(-(aim.x-ST.R.x),-(aim.z-ST.R.z))-y0),-.25,.25);ST.yaw+=dt?wrapA(yw-ST.yaw)*(1-Math.exp(-dt*3)):wrapA(yw-ST.yaw);
 const fw=fwOf(ST.yaw,_f),lf=lfOf(fw,_l),hf=handF(k),h=_hh.copy(fw).multiplyScalar(hf).addScaledVector(lf,-HAND_R);h.y=handY(k);
 // where to stand: straight back (along the way you face) from between the flame and the joint, as far as puts the grip in your right
 // hand; the bell's line and the wand's are worked out with it (a few rounds, each one settles the next)
 const fc=o.face||aim,Q=_y.set(lerp(aim.x,fc.x,o.faceMix??.5),ry,lerp(aim.z,fc.z,o.faceMix??.5)).addScaledVector(lf,o.lat||0);
 const stand=o.stand??.22,Rg=_z.copy(ST.R),dB0=_t,dB=_bp;dB.set(0,0,0);
 for(let i=0;i<3;i++){const Hn=_h.copy(Rg).add(h);
  dB0.copy(o.want||_p.copy(Hn).sub(aim).normalize().lerp(rad,.35)).normalize();if(o.limit)o.limit(dB0,aim,stand);if(!i)dB.copy(dB0);
  _n.copy(aim).addScaledVector(dB,stand+NECK);_w.copy(Hn).sub(_n).normalize();rotToward(_w,dB0,BEND,dB);if(o.limit)o.limit(dB,aim,stand);
  _n.copy(aim).addScaledVector(dB,stand+NECK);const D=_a.copy(Q).add(h).sub(_n),b=D.dot(fw),disc=b*b-D.lengthSq()+GR_R*GR_R;
  Rg.copy(Q).addScaledVector(fw,-(disc>0?b+Math.sqrt(disc):b));Rg.y=ry}
 // the body goes there smoothly, but never so far behind that your hand can't reach the grip
 if(dt>0){ST.R.lerp(Rg,1-Math.exp(-dt*6));const dx=Rg.x-ST.R.x,dz=Rg.z-ST.R.z,d=Math.hypot(dx,dz);if(d>.12){ST.R.x+=dx*(1-.12/d);ST.R.z+=dz*(1-.12/d)}}else ST.R.copy(Rg);
 if(o.keep)o.keep(ST.R);S.x=ST.R.x;S.z=ST.R.z;S.yaw=ST.yaw;
 // the torch itself, from where the body ended up
 const Hn=_h.copy(ST.R).add(h),bell=aim.clone().addScaledVector(dB,stand),N=aim.clone().addScaledVector(dB,stand+NECK);_w.copy(Hn).sub(N).normalize();
 const dW=rotToward(dB,_w,BEND,V3()),yb=_y.copy(dW).addScaledVector(dB,-dW.dot(dB)).normalize(),zb=_z.crossVectors(dB,yb);
 _m.makeBasis(dB,yb,zb);g.quaternion.setFromRotationMatrix(_m);g.position.copy(bell);g.updateMatrixWorld(true);
 const gR=N.clone().addScaledVector(dW,GR_R),gL=N.clone().addScaledVector(dW,GR_L);
 // flame: blue cone at the bell, orange roar licking the pipe (and curling round it past where the bell can go)
 const fs=o.flame??1,wr=lit&&o.wrap;
 for(const s of FLAME){const u=s.userData;u.l+=dt*(2.2+Math.random());if(u.l>1)u.l-=1;const kk=u.l,sp=kk>.55?(kk-.55)*.5:0;
  s.visible=lit;if(!lit)continue;
  s.position.set((-.07-Math.min(kk,.75)*.24)*fs,(Math.random()-.5)*.02*(1+kk*5)+(Math.random()-.5)*sp*.6,(Math.random()-.5)*.02*(1+kk*5)+(Math.random()-.5)*sp*2);
  if(wr&&kk>.3){const q=Math.min(1,(kk-.3)/.5),ph=lerp(wr.ph0,wr.ph1,q),rr=wr.r+.03+.02*q;
   _p.set(wr.c.x+Math.sin(ph)*rr,wr.c.y+Math.cos(ph)*rr,wr.z+(Math.random()-.5)*.08*q);g.worldToLocal(_p);s.position.lerp(_p,Math.min(1,(kk-.3)*5))}
  const blue=clamp(1-kk*3,0,1);s.material.color.setRGB(lerp(7,1.5,blue)*(1-kk*.6),lerp(2.6,2.4,blue)*(1-kk*.7),lerp(.4,7,blue)*(1-kk*.8));s.scale.setScalar((.04+kk*.2)*fs*(wr&&kk>.3?.8:1));s.material.opacity=(1-kk)*.85}
 if(FLL)FLL.intensity=lit?(5+Math.random()*2)*(o.light??1):0;
 if(P&&F)body(P,F,aim,gR,gL,dW,o);
 hose(N,dW,fw,lf,dt);
 return{bell,dirX:dB.clone(),dirW:dW}};
// ---------- your body, over the walk/idle pose the crew code just gave it (it runs before the jobs' steps each frame)
const _q=new THREE.Quaternion();
function ik2p(F,a,b,c,target,pole){const A=F.wp(a),Bp=F.wp(b),C=F.wp(c),la=A.distanceTo(Bp),lb=Bp.distanceTo(C);
 const at=target.clone().sub(A),d=Math.max(.05,Math.min(at.length(),(la+lb)*.999)),dir=at.normalize();
 const pl=pole.clone().addScaledVector(dir,-pole.dot(dir));if(pl.lengthSq()<1e-8)return;pl.normalize();
 const an=Math.acos(clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1)),knee=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(pl,Math.sin(an)*la);
 F.rotTo(a,Bp.clone().sub(A),knee.sub(A));const B2=F.wp(b);F.rotTo(b,F.wp(c).sub(B2),target.clone().sub(B2))}
function body(P,F,aim,gR,gL,dW,o){const B=P.bones,S=PLAY.state,k=ST.k,up=_u.set(0,1,0);
 P.root.position.copy(ST.R);P.root.rotation.set(0,ST.yaw+Math.PI,0);P.root.updateMatrixWorld(true);
 const fw=fwOf(ST.yaw,V3()),lf=lfOf(fw,V3()),R=ST.R,ry=R.y;
 if(!LEN)LEN={th:F.wp(B.thigh_r).distanceTo(F.wp(B.calf_r)),ca:F.wp(B.calf_r).distanceTo(F.wp(B.foot_r))};
 if(!GRIP&&P.grip)GRIP=P.grip.map(([b,q])=>[b,new THREE.Quaternion().slerp(q,.5)]);// the idle's half curl, closed the rest of the way round the wand
 // the idle pose's feet: where they stand and how they lie flat
 const fL=F.wp(B.foot_l),fR=F.wp(B.foot_r),qL=F.wq(B.foot_l),qR=F.wq(B.foot_r),loc=v=>[v.clone().sub(R).dot(lf),v.y-ry,v.clone().sub(R).dot(fw)];
 const iL=loc(fL),iR=loc(fR),hip0=F.wp(B.thigh_r).y-ry;
 // hips: down into the squat (and back a little), down onto one knee (the right one, the handle side) with the hips over it
 const s1=Math.min(1,k*2),s2=Math.max(0,k*2-1),dropK=Math.max(.3,hip0-(.05+LEN.th*.95));
 const drop=lerp(0,.24,s1)+s2*(dropK-.24),back=-.08*s1+.1*s2;
 const pel=F.wp(B.pelvis).addScaledVector(up,-drop).addScaledVector(fw,back).addScaledVector(lf,.03*s2);B.pelvis.position.copy(B.pelvis.parent.worldToLocal(pel));B.pelvis.updateMatrixWorld(true);
 // feet: standing as the idle has them, spread for the squat; kneeling, the left foot planted forward and the right knee on the snow, foot behind
 const at=(x,y,z)=>R.clone().addScaledVector(lf,x).addScaledVector(fw,z).setY(ry+y);
 const tL=at(lerp(lerp(iL[0],.19,s1),.17,s2),iL[1],lerp(lerp(iL[2],.12,s1),.44,s2));
 const tR=at(lerp(lerp(iR[0],-.19,s1),-.14,s2),lerp(iR[1],.08,s2),lerp(lerp(iR[2],-.04,s1),-LEN.ca+.02,s2));
 const pole=fw.clone().addScaledVector(up,.1);
 ik2p(F,B.thigh_l,B.calf_l,B.foot_l,tL,pole.clone().addScaledVector(lf,.25));F.setWorldQ(B.foot_l,qL);
 ik2p(F,B.thigh_r,B.calf_r,B.foot_r,tR,pole.clone().addScaledVector(lf,-.2));if(s2<1)F.setWorldQ(B.foot_r,qR.slerp(F.wq(B.foot_r),s2));
 // spine: lean in over the work (more in the squat), turn toward the flame (about 25° either way), more lean reaching over the top
 const lean=lerp(lerp(.22,.4,s1),.16,s2)+(o.lean||0),ch=F.wp(B.spine_03),tx=aim.x-ch.x,tz=aim.z-ch.z,tl=Math.hypot(tx,tz)||1;
 const tw=clamp(Math.atan2(fw.z*tx-fw.x*tz,fw.x*tx+fw.z*tz),-.45,.45);
 for(const[b,f]of[[B.spine_01,.4],[B.spine_02,.35],[B.spine_03,.25]]){F.rotW(b,lf,lean*f);F.rotW(b,up,tw*f)}
 // arms: right hand on the grip by the valve, left hand 40 cm up the wand; elbows down and out, wrists just back of the wand so it
 // runs through the fists
 for(const[sd,gp,po]of[['r',gR,up.clone().negate().addScaledVector(lf,-.7).addScaledVector(fw,-.25)],['l',gL,up.clone().negate().addScaledVector(lf,.7).addScaledVector(fw,-.1)]]){
  const ua=B['upperarm_'+sd],la=B['lowerarm_'+sd],h=B['hand_'+sd],sh=F.wp(ua),wr=gp.clone().addScaledVector(sh.sub(gp).normalize(),.075).addScaledVector(up,sd==='l'?-.02:.01);
  ik2p(F,ua,la,h,wr,po);const mid=B['middle_01_'+sd];if(mid){const hp=F.wp(h);F.rotTo(h,F.wp(mid).sub(hp),gp.clone().addScaledVector(dW,sd==='r'?.02:-.02).sub(hp))}}
 if(GRIP)for(const[b,q]of GRIP)b.quaternion.multiply(q);
 // head: on the flame, but turned a little off the wand's line
 const hs=P.sock&&P.sock.Head;if(hs&&B.neck_01){const eye=F.wp(hs),want=aim.clone().sub(eye).normalize().applyAxisAngle(up,.17),fwd=()=>new THREE.Vector3(0,0,1).applyQuaternion(F.wq(hs));
  F.rotTo(B.neck_01,fwd(),want.clone(),.4);F.rotTo(B.Head,fwd(),want.clone(),.85)}
 P.root.updateMatrixWorld(true)}
// ---------- the hose, laid in the world: off the valve, down to the snow behind your right heel, along the snow to the bottle
let hoseN=0;
function hose(N,dW,fw,lf,dt){if(!HOSE||(hoseN++%3&&dt>0))return;const v=N.clone().addScaledVector(dW,VALVE+.02),R=ST.R;
 const heel=R.clone().addScaledVector(fw,-.35).addScaledVector(lf,-.25).setY(.03),bt=BOTTLE.distanceTo(R)<4?BOTTLE:R.clone().addScaledVector(fw,-2.2).setY(.03),fb=bt.clone().lerp(heel,.25).setY(.03);
 const c=new THREE.CatmullRomCurve3([v,v.clone().addScaledVector(dW,.12).add(_p.set(0,-.22,0)),heel.clone().lerp(v,.3).setY(Math.max(.05,v.y*.25)),heel,fb,bt===BOTTLE?bt.clone().add(_p.set(.05,-.4,.12)):bt,bt]);
 const ng=new THREE.TubeGeometry(c,24,.01,6);HOSE.geometry.dispose();HOSE.geometry=ng}
// the jet roar
TORCH.sound=function(on,at){if(window.SITE_SOUND&&SITE_SOUND.tool)SITE_SOUND.tool('wind.mp3',!!on,1.9,on?88:80,at)};
// ---------- the heat model: NB bins round the pipe (bin 0 starts at 12 o'clock, turning toward +x). Under the flame each bin within
// SPREAD radians warms at HEAT per second times a bell-shaped weight; o.rate(h) can shape that (a cap, say). Bins cool at COOL per second,
// twice as fast above HOT. each(k,wg) is called for every bin the flame touches, for a job's own per-bin state.
TORCH.bins=function(o){const NB=o.NB||48,heat=new Float32Array(NB),w=Math.ceil(o.SPREAD/(2*Math.PI)*NB),MAX=o.MAX??1.8,HOT=o.HOT??9;
 const binOf=ph=>((Math.floor(((ph/(2*Math.PI))%1+1)%1*NB))%NB+NB)%NB,phOfBin=k=>(k+.5)/NB*2*Math.PI;
 return{NB,heat,w,binOf,phOfBin,
  warm(dt,ph,each,gain=1){const k0=binOf(ph);let hot=0;
   for(let j=-w;j<=w;j++){const k=((k0+j)%NB+NB)%NB,wg=Math.exp(-Math.pow(j/(w*.6),2))*gain;
    heat[k]=Math.min(MAX,heat[k]+dt*(o.rate?o.rate(heat[k]):o.HEAT)*wg);if(each)each(k,wg);hot=Math.max(hot,heat[k])}return hot},
  cool(dt){for(let k=0;k<NB;k++)if(heat[k]>0)heat[k]=Math.max(0,heat[k]-dt*(o.coolOf?o.coolOf(heat[k]):o.COOL*(heat[k]>HOT?2:1)))},
  coldest(){let lo=1e9,k0=0;for(let k=0;k<NB;k++)if(heat[k]<lo){lo=heat[k];k0=k}return{k:k0,h:lo}},
  // heat someone else adds (a crew member's torch): never pushes a bin past cap
  add(k,amt,cap){k=((k%NB)+NB)%NB;if(heat[k]<cap)heat[k]=Math.min(cap,heat[k]+amt)},
  // and heat written straight into the bins between our own frames is held to the same cap: mark() after our step, guard() before the next
  mark(){if(!this.prev)this.prev=new Float32Array(NB);this.prev.set(heat)},
  guard(cap){const p=this.prev;if(!p)return;for(let k=0;k<NB;k++)if(heat[k]>p[k])heat[k]=Math.max(p[k],Math.min(heat[k],cap))}}};
})();
