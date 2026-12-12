'use strict';
// play/bench.js: the tool bench (play.html?bench). A plain lit studio away from the site, everything else hidden, one tool at a time:
//  Tool   - the tool on its own, turn it with your thumb (drag), pinch or wheel to zoom
//  Held   - your helper standing, gauntlets on, both hands gripping it (parts/hands.js closes the fingers on the handles)
// Buttons along the top pick the view and the disc; the notes say what the tool is meant to be, so Shad can rate it against that.
(function(){
const Q=new URLSearchParams(location.search);if(!Q.has('bench'))return;
const PLAY=window.PLAY,S=PLAY.state,HOME=new THREE.Vector3(30,0,30);
window.HOARD_OPEN_BACK=false;
const B={view:Q.get('view')||'held',tool:null,disc:Q.get('disc')||'flap',yaw:.6,pitch:.25,dist:.9,tgt:new THREE.Vector3(),ptrs:new Map(),ready:false,squeeze:0};
const NOTES={
 grinder:`<b>7" grinder</b> (180 mm), built to size: 480 mm long, 76 mm motor, cast aluminium gear head with the spindle lock, 190 mm half guard worn to bare steel,
 rubber back handle in line with the motor, <b>paddle trigger</b> underneath with the red flip lock-off, ribbed cord sleeve, 125 mm side handle (left, right or top).
 Discs: flap disc, 1/8" pipeline wheel, 4" knotted stringer wheel, knotted cup brush. <b>Held:</b> right hand over the back handle, fingers on the paddle; left fist on the side handle.`};
const DISCS=[['flap','Flap disc'],['wheel','Pipeline wheel'],['wire','Stringer wheel'],['cup','Cup brush']];
// ---------- the studio: a grey floor, a turntable, soft key and fill light
let studio=null;
function build(){const T=THREE;studio=new T.Group();studio.position.copy(HOME);scene.add(studio);
 const floor=new T.Mesh(new T.CircleGeometry(6,64),new T.MeshStandardMaterial({color:0x6b6e72,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;studio.add(floor);
 const stand=new T.Mesh(new T.CylinderGeometry(.22,.24,.9,40),new T.MeshStandardMaterial({color:0x3a3d42,roughness:.7}));stand.position.set(0,.45,0);stand.castShadow=stand.receiveShadow=true;studio.add(stand);B.stand=stand;
 studio.add(new T.HemisphereLight(0xdfe6ee,0x4a4540,1.1));
 const key=new T.DirectionalLight(0xfff3e4,2.4);key.position.set(2.2,3.4,2.6);key.target.position.set(0,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:.5,far:8});key.shadow.bias=-.0004;studio.add(key,key.target);
 const fill=new T.DirectionalLight(0xcfe0ff,.9);fill.position.set(-2.5,1.8,1);studio.add(fill);
 const rim=new T.DirectionalLight(0xffffff,1.2);rim.position.set(-.5,2.5,-3);studio.add(rim);
 // everything else on the site goes dark and out of the way
 for(const o of scene.children)if(o!==studio&&!(PLAY.me&&o===PLAY.me.root))o.visible=false;
 scene.fog=null;scene.background=new T.Color(0x9aa0a6);
 B.tool=TOOLS.grinder({disc:B.disc,side:'left'});studio.add(B.tool);
 ui();setView(B.view);B.ready=true}
// ---------- buttons and notes
let bar=null,notes=null;
function ui(){bar=document.createElement('div');bar.style.cssText='position:fixed;z-index:4;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:96vw';
 const b=(t,f,id)=>{const e=document.createElement('button');e.className='btn';e.style.position='static';e.textContent=t;if(id)e.dataset.k=id;e.onclick=ev=>{ev.stopPropagation();f()};bar.appendChild(e);return e};
 b('Tool',()=>setView('tool'),'v:tool');b('Held',()=>setView('held'),'v:held');
 for(const[k,n]of DISCS)b(n,()=>{B.disc=k;B.tool.userData.setDisc(k);mark()},'d:'+k);
 b('Notes',()=>{notes.style.display=notes.style.display==='none'?'block':'none'});
 document.body.appendChild(bar);
 notes=document.createElement('div');notes.style.cssText='position:fixed;z-index:4;left:max(10px,env(safe-area-inset-left));bottom:10px;max-width:min(520px,70vw);font:13px/1.4 system-ui,sans-serif;color:#f2efe8;background:rgba(12,14,18,.72);border-radius:12px;padding:10px 12px;pointer-events:none';
 notes.innerHTML=NOTES.grinder;document.body.appendChild(notes);
 for(const id of['act','camb','hint','say','tback','tdone','cue'])if(document.getElementById(id))document.getElementById(id).style.display='none';
 mark()}
function mark(){for(const e of bar.children){const k=e.dataset.k;if(!k)continue;const on=k==='v:'+B.view||k==='d:'+B.disc;e.style.background=on?'rgba(255,138,42,.92)':'';e.style.color=on?'#1a0d02':''}}
function setView(v){B.view=v;const P=PLAY.me;if(P)P.root.visible=v!=='tool';B.stand.visible=v==='tool';
 if(v==='tool'){B.dist=.75;B.pitch=.35;B.yaw=.7}else{B.dist=.6;B.pitch=.3;B.yaw=.3}mark()}
// ---------- the bench takes over the camera and your thumbs, like a job does
const TOOL={body:true,wholeBody:true,crouch:false,
 ptr(type,e){const P=B.ptrs;if(type==='down')P.set(e.pointerId,[e.clientX,e.clientY]);else if(type==='up'){P.delete(e.pointerId);B.pinch=null;return}
  if(type!=='move'||!P.has(e.pointerId))return;const[px,py]=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size>=2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(B.pinch)B.dist=clamp(B.dist*B.pinch/d,.25,2.5);B.pinch=d;return}
  B.yaw-=(e.clientX-px)*.008;B.pitch=clamp(B.pitch+(e.clientY-py)*.006,-.6,1.2)},
 cam(dt){const T=THREE;S.headHidden=false;if(typeof fin!=='undefined'&&fin)fin.uniforms.exp.value=1;
  cam.position.set(B.tgt.x+Math.sin(B.yaw)*Math.cos(B.pitch)*B.dist,B.tgt.y+Math.sin(B.pitch)*B.dist,B.tgt.z+Math.cos(B.yaw)*Math.cos(B.pitch)*B.dist);cam.lookAt(B.tgt);
  const fz=innerWidth/innerHeight<1?60:42;if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}}};
addEventListener('wheel',e=>{if(PLAY.tool===TOOL)B.dist=clamp(B.dist*(1+Math.sign(e.deltaY)*.1),.25,2.5)},{passive:true});
// ---------- every frame, after your body's pose: put the tool where the view wants it and the hands on it
const _m=new THREE.Matrix4(),_x=new THREE.Vector3(),_y=new THREE.Vector3(),_z=new THREE.Vector3();
function step(dt,t){if(!B.ready)return;const G=B.tool,P=PLAY.me;for(const o of scene.children)if(o.visible&&o!==studio&&!(P&&o===P.root))o.visible=false;
 S.x=HOME.x;S.z=HOME.z;S.yaw=Math.PI;// you stand in the middle of the studio, facing the camera side (+z)
 if(B.view==='tool'){G.position.set(0,1.02,0);G.rotation.set(0,t*.25,0);B.tgt.copy(HOME).add(_x.set(.15,1.0,0));G.userData.squeeze(0)}
 else{// held in front of you at belt height, disc down, back handle toward your right hand, side handle to your left
  _x.set(-.82,-.08,-.56).normalize();_y.set(0,1,0);_z.crossVectors(_x,_y).normalize();_y.crossVectors(_z,_x).normalize();
  _m.makeBasis(_x,_y,_z);G.quaternion.setFromRotationMatrix(_m);G.position.set(.17,1.0,.36);
  B.tgt.copy(HOME).add(_x.set(0,1.02,.25));
  if(P&&window.HANDS){studio.updateMatrixWorld(true);const g=G.userData.grips,w=h=>({c:G.localToWorld(h.c.clone()),ax:h.ax.clone().transformDirection(G.matrixWorld),up:h.up.clone().transformDirection(G.matrixWorld),r:h.r});
   const rr=w(g.rear),ss=w(g.side);B.squeeze+=((Math.sin(t*.8)>-.3?1:0)-B.squeeze)*(1-Math.exp(-dt*8));G.userData.squeeze(B.squeeze);
   HANDS.grip(P,'r',rr);HANDS.grip(P,'l',ss);B.last={r:rr,l:ss}}}
 G.userData.disc.rotation.y+=dt*(B.view==='held'?40*B.squeeze:0)}
const st0=PLAY.start;PLAY.start=function(){st0();S.x=HOME.x;S.z=HOME.z;build();PLAY.tool=TOOL;STEPS.push(step)};
window.__BENCH={B,setView,check:()=>B.last&&PLAY.me?{r:HANDS.check(PLAY.me,'r',B.last.r),l:HANDS.check(PLAY.me,'l',B.last.l)}:null};
})();
