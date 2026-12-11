'use strict';
// play/torch.js: the propane tiger torch you hold, shared by the frost dry-off (play/thaw.js) and the preheat (play/preheat.js).
// One torch is built for both jobs (they never run at once): wand, bell, valve, hose, the flame sprites and, on high graphics, the flame's
// light. Everything is made while the site builds (the light at brightness 0) so no shader changes once you're playing.
// TORCH.bins() is the heat model: the pipe split into clock-position bins that warm under the flame and cool when it moves on.
(function(){
const TORCH=window.TORCH={};
let rig=null;const FLAME=[];let FLL=null;
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_p=new THREE.Vector3();
TORCH.build=function(){if(rig)return rig;const T=THREE,g=new T.Group(),st=new T.MeshStandardMaterial({color:0x9ea3a8,roughness:.4,metalness:.9});
 const wand=new T.Mesh(new T.CylinderGeometry(.011,.011,.9,12),st);wand.rotation.z=Math.PI/2;wand.position.x=.45;g.add(wand);
 const bell=new T.Mesh(new T.CylinderGeometry(.04,.03,.16,20,1,true),new T.MeshStandardMaterial({color:0x4b3a2c,roughness:.5,metalness:.8,side:T.DoubleSide}));bell.rotation.z=Math.PI/2;bell.position.x=-.05;g.add(bell);
 const valve=new T.Mesh(new T.CylinderGeometry(.022,.022,.08,12),new T.MeshStandardMaterial({color:0xb08a30,roughness:.4,metalness:.9}));valve.rotation.z=Math.PI/2;valve.position.x=.86;g.add(valve);
 const hose=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.9,0,0),new T.Vector3(1.05,-.2,.05),new T.Vector3(1.15,-.6,.2),new T.Vector3(1.25,-1.3,.3)]),20,.01,8),new T.MeshStandardMaterial({color:0x1a1a1a,roughness:.6}));g.add(hose);
 const fm=softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)');
 for(let i=0;i<(window.LOW_GFX?22:44);i++){const s=new T.Sprite(new T.SpriteMaterial({map:fm,depthWrite:false,blending:T.AdditiveBlending,fog:false,transparent:true}));s.userData={l:Math.random()};g.add(s);FLAME.push(s)}
 if(!window.LOW_GFX){FLL=new T.PointLight(0xff9a40,0,4,2);FLL.position.x=-.3;g.add(FLL)}// a light changes every shader, so it's made now and only its brightness changes
 g.visible=false;scene.add(g);rig={g,flame:FLAME,light:FLL};TORCH.g=g;return rig};
TORCH.show=function(v){if(rig)rig.g.visible=v;if(!v){if(FLL)FLL.intensity=0;TORCH.sound(false)}};
// the torch on the pipe: the flame hits `aim` (rad = the pipe's outward line there), the bell stands off along dirX, which leans toward
// where you are; your hands slide along the wand. o.stand: how far off the steel the bell sits; o.out: how square to the pipe it points;
// o.dir: a direction of your own instead; o.flame, o.light: flame size and light brightness (1 = preheat's). Returns {bell, dirX}.
TORCH.pose=function(aim,rad,lit,dt,o={}){if(!rig)return null;const g=rig.g;
 const P=PLAY.me,F=PLAY.bodyFx,body=P&&F?F.wp(P.bones.spine_03).clone():cam.position.clone();
 let dirX;if(o.dir)dirX=o.dir.clone().normalize();else{const toBody=_b.copy(body).sub(aim).normalize();dirX=rad.clone().multiplyScalar(o.out??1.2).add(toBody).normalize()}
 const bell=aim.clone().addScaledVector(dirX,o.stand??.24);g.position.copy(bell);g.quaternion.setFromUnitVectors(_p.set(1,0,0),dirX);g.updateMatrixWorld(true);
 // flame: blue cone at the bell, orange roar licking the pipe
 const fs=o.flame??1;
 for(const s of FLAME){const u=s.userData;u.l+=dt*(2.2+Math.random());if(u.l>1)u.l-=1;const k=u.l,sp=k>.55?(k-.55)*.5:0;
  s.visible=lit;s.position.set((-.07-Math.min(k,.75)*.24)*fs,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*.6,(Math.random()-.5)*.02*(1+k*5)+(Math.random()-.5)*sp*2);
  const blue=clamp(1-k*3,0,1);s.material.color.setRGB(lerp(7,1.5,blue)*(1-k*.6),lerp(2.6,2.4,blue)*(1-k*.7),lerp(.4,7,blue)*(1-k*.8));s.scale.setScalar((.04+k*.2)*fs);s.material.opacity=(1-k)*.85}
 if(FLL)FLL.intensity=lit?(5+Math.random()*2)*(o.light??1):0;
 // your hands on the wand: right hand at the valve end of your reach, left hand further down
 if(P&&F){const B=P.bones,reach=clamp(body.distanceTo(bell)-.3,.3,.84);
  const hr=bell.clone().addScaledVector(dirX,reach),hl=bell.clone().addScaledVector(dirX,Math.max(.12,reach-.32));
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,hr);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,hl);P.root.updateMatrixWorld(true)}
 return{bell,dirX}};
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
