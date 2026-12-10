'use strict';
// parts/hands.js: real grips. A tool says where each handle is (a short cylinder: centre, axis running index-to-pinky, radius, and which
// side the palm goes); HANDS.grip(P,'r',handle) turns the hand so the palm sits on the handle with the knuckle row along it, reaches the arm
// there, then closes each finger and the thumb until they touch the handle instead of passing through it.
// Finger bend axes are read from the baked helper grip (the same skeleton for everyone), so the fingers bend the way that rig bends.
window.HANDS=(function(){
const T=()=>THREE,FING=['index','middle','ring','pinky'],JOINT=['01','02','03'];
// how far each joint may bend (radians): base, middle, tip. Gauntlets stop a fist from closing all the way.
const MAXF=[1.45,1.6,1.05],MAXT=[.55,.7,.9];
const cache=new WeakMap();
function rig(P){let R=cache.get(P);if(R)return R;const T3=T(),B=P.bones;R={sides:{}};
 const gq={};for(const[b,q]of P.grip||[])gq[b.name]=q;
 for(const sd of['l','r']){const H=B['hand_'+sd];if(!H)continue;const S={rest:{},axis:{}};
  const all=[...FING,'thumb'];for(const f of all)for(const j of JOINT){const b=B[`${f}_${j}_${sd}`];if(!b)continue;S.rest[b.name]=b.quaternion.clone();
   const q=gq[b.name];let ax=new T3.Vector3(0,0,1);if(q){const s=Math.sqrt(Math.max(0,1-q.w*q.w));if(s>1e-4)ax.set(q.x/s,q.y/s,q.z/s);if(q.w<0)ax.negate()}S.axis[b.name]=ax}
  // the hand's own frame, in hand-bone space: f = wrist to middle knuckle, s = index knuckle to pinky knuckle, n = the way the fingers close (palm side)
  const p=n=>B[`${n}_${sd}`].position.clone(),f0=p('middle_01').normalize(),s0=p('pinky_01').sub(p('index_01'));s0.addScaledVector(f0,-s0.dot(f0)).normalize();
  const m1=B['middle_01_'+sd],m2=B['middle_02_'+sd],q1=gq[m1.name]||new T3.Quaternion();
  const d=m2.position.clone().applyQuaternion(q1).sub(m2.position).applyQuaternion(m1.quaternion);// how the second joint moves as the finger closes, in hand space
  const n0=d.addScaledVector(f0,-d.dot(f0)).addScaledVector(s0,-d.dot(s0)).normalize().negate();// (measured on the bench: this rig's baked curl runs the other way)
  S.f0=f0;S.s0=s0;S.n0=n0;S.k=Math.sign(new T3.Vector3().crossVectors(s0,n0).dot(f0))||1;
  S.palm=p('middle_01').multiplyScalar(.55).addScaledVector(n0,.022/(B['hand_'+sd].getWorldScale(new T3.Vector3()).x||1));
  R.sides[sd]=S}
 cache.set(P,R);return R}
const _v=()=>new (T().Vector3)(),_m=()=>new (T().Matrix4)(),_q=()=>new (T().Quaternion)();
// where a handle is in the world: {c, ax (index-to-pinky), r, up (from the axis toward the palm)}
function frameFor(S,h){const s=h.ax.clone().normalize(),n=h.up.clone().addScaledVector(s,-h.up.dot(s)).normalize().negate(),f=_v().crossVectors(s,n).multiplyScalar(S.k);
 const A=_m().makeBasis(S.f0,S.s0,S.n0),Bm=_m().makeBasis(f,s,n);return _q().setFromRotationMatrix(Bm.multiply(A.transpose()))}// world = B * A^-1
// put the hand on the handle (arm reaches), returns the hand's world quaternion
function place(P,sd,h,reach=true){const F=PLAY.bodyFx||window.CREW_FX,R=rig(P),S=R.sides[sd],B=P.bones,H=B['hand_'+sd];
 const qw=frameFor(S,h),sc=H.getWorldScale(_v()).x,off=S.palm.clone().multiplyScalar(sc).applyQuaternion(qw);
 const tgt=h.c.clone().addScaledVector(h.up.clone().normalize(),h.r+(h.gap??.004)).sub(off);
 if(reach)F.ik2(B['upperarm_'+sd],B['lowerarm_'+sd],H,tgt);F.setWorldQ(H,qw);
 // spread the wrist twist into the forearm so the wrist doesn't wring like a towel
 P.root.updateMatrixWorld(true);return qw}
// close the fingers and thumb round the handle until they touch it (h.r + glove thickness), each finger on its own
function close(P,sd,h,o={}){const R=rig(P),S=R.sides[sd],B=P.bones,th=o.thick??.012,A=h.ax.clone().normalize(),C=h.c,r=h.r+th;
 const dist=p=>{const d=p.clone().sub(C);return d.addScaledVector(A,-d.dot(A)).length()};
 const set=(f,t,mx)=>{for(let j=0;j<3;j++){const b=B[`${f}_${JOINT[j]}_${sd}`];if(!b)continue;b.quaternion.copy(S.rest[b.name]).multiply(_q().setFromAxisAngle(S.axis[b.name],t*mx[j]))}};
 const pts=f=>[`${f}_02_${sd}`,`${f}_03_${sd}`,`${f}_04_leaf_${sd}`].map(n=>B[n]).filter(Boolean);
 const fingers=o.fingers||[...FING,'thumb'],res={};
 for(const f of fingers){const mx=f==='thumb'?MAXT:MAXF,base=B[`${f}_01_${sd}`];if(!base)continue;
  if(o.open&&o.open[f]!=null){set(f,o.open[f],mx);base.updateMatrixWorld(true);res[f]=o.open[f];continue}// a finger told where to sit (e.g. off the trigger)
  let lo=0,hi=1;const P0=pts(f),inside=()=>{base.updateMatrixWorld(true);for(const b of P0)if(dist(b.getWorldPosition(_v()))<r)return true;return false};
  set(f,1,mx);if(!inside()){res[f]=1;continue}// closes all the way without touching (handle smaller than a fist)
  for(let i=0;i<9;i++){const m=(lo+hi)/2;set(f,m,mx);if(inside())hi=m;else lo=m}
  set(f,lo,mx);base.updateMatrixWorld(true);res[f]=lo}
 return res}
// one call: hand onto the handle, fingers closed on it
function grip(P,sd,h,o={}){place(P,sd,h,o.reach!==false);return close(P,sd,h,o)}
// how far each fingertip ends up from the handle surface (for the test): negative = inside
function check(P,sd,h,o={}){const B=P.bones,A=h.ax.clone().normalize(),out={};for(const f of[...FING,'thumb']){const b=B[`${f}_04_leaf_${sd}`]||B[`${f}_03_${sd}`];if(!b)continue;
 const d=b.getWorldPosition(_v()).sub(h.c);out[f]=+(d.addScaledVector(A,-d.dot(A)).length()-h.r-(o.thick??.012)).toFixed(4)}return out}
return{rig,place,close,grip,check,frameFor}})();
