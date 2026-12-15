'use strict';
// parts/tools.js: the hand tools, built in code to real sizes (research/tools_body_ref.md). No brands, no logos.
// Each tool is a Group in its own frame, with userData.grips: the handles a hand can take (see parts/hands.js), in tool space:
//   {c:[x,y,z] centre, ax:[x,y,z] knuckle row index-to-pinky, up:[x,y,z] from the handle's axis toward the palm, r: radius}
window.TOOLS=(function(){
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const mats={};
function M(name){if(mats[name])return mats[name];const T=THREE;let m;
 const noise=(w,h,f)=>canvasTex(w,h,f);
 if(name==='shell'){// glass-filled nylon motor housing: matte charcoal, a little dust in the low spots
  m=new T.MeshStandardMaterial({color:0x2a2d31,roughness:.62,metalness:.05,map:noise(256,64,(d,w,h)=>{d.fillStyle='#fff';d.fillRect(0,0,w,h);for(let i=0;i<900;i++){d.fillStyle=`rgba(${120+Math.random()*60|0},${110+Math.random()*50|0},${95+Math.random()*40|0},${Math.random()*.25})`;d.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1)}})})}
 else if(name==='rubber')m=new T.MeshStandardMaterial({color:0x141516,roughness:.9,metalness:0});
 else if(name==='alu'){// cast aluminium gear head: dull, grey-black with grinding dust
  m=new T.MeshStandardMaterial({color:0x8a8f94,roughness:.5,metalness:.8,map:noise(128,128,(d,w,h)=>{d.fillStyle='#d8d8d8';d.fillRect(0,0,w,h);for(let i=0;i<1400;i++){const g=60+Math.random()*120|0;d.fillStyle=`rgba(${g},${g-4},${g-10},${Math.random()*.4})`;d.fillRect(Math.random()*w,Math.random()*h,2,2)}})})}
 else if(name==='steel')m=new T.MeshStandardMaterial({color:0xb5bac0,roughness:.35,metalness:.95});
 else if(name==='guard'){// stamped steel guard: paint long gone, worn to bare steel, spatter crust on the inside edge
  m=new T.MeshStandardMaterial({color:0x8d9094,roughness:.55,metalness:.85,side:T.DoubleSide,map:noise(256,64,(d,w,h)=>{const gr=d.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#cfcfcf');gr.addColorStop(1,'#7a7066');d.fillStyle=gr;d.fillRect(0,0,w,h);
   for(let i=0;i<500;i++){d.fillStyle=`rgba(40,32,26,${.2+Math.random()*.5})`;d.beginPath();d.arc(Math.random()*w,h*(.5+.5*Math.random()),.6+Math.random()*1.8,0,7);d.fill()}})})}
 else if(name==='vents'){m=new T.MeshStandardMaterial({roughness:.65,metalness:.05,map:noise(256,32,(d,w,h)=>{d.fillStyle='#2a2d31';d.fillRect(0,0,w,h);d.fillStyle='#050505';for(let i=0;i<24;i++)d.fillRect(3+i*10.6,6,5,h-12)})})}
 else if(name==='band')m=new T.MeshStandardMaterial({color:0x6b6f73,roughness:.5,metalness:.2});
 else if(name==='paddle')m=new T.MeshStandardMaterial({color:0x1c1d1f,roughness:.7});
 else if(name==='lock')m=new T.MeshStandardMaterial({color:0x8c2a22,roughness:.6});// the flip lock-off: a red tab
 else if(name==='flaps'){m=new T.MeshStandardMaterial({roughness:.92,map:noise(512,512,(d)=>{d.fillStyle='#22201d';d.fillRect(0,0,512,512);d.translate(256,256);
   for(let i=0;i<56;i++){d.save();d.rotate(i/56*2*PI);d.fillStyle=`hsl(${16+Math.random()*10},${38+Math.random()*12}%,${24+Math.random()*10}%)`;d.fillRect(70,-16,186,30);d.fillStyle='rgba(0,0,0,.45)';d.fillRect(70,12,186,4);d.fillStyle='rgba(255,230,200,.08)';d.fillRect(70,-16,186,3);d.restore()}
   d.fillStyle='#3a3a3a';d.beginPath();d.arc(0,0,64,0,7);d.fill();d.fillStyle='#777b80';d.beginPath();d.arc(0,0,40,0,7);d.fill();d.fillStyle='#222';d.beginPath();d.arc(0,0,16,0,7);d.fill()})})}
 else if(name==='flapEdge')m=new T.MeshStandardMaterial({color:0x5a3a26,roughness:.95});
 else if(name==='wheelLabel')m=new T.MeshStandardMaterial({color:0xa8741f,roughness:.9});
 else if(name==='wheel'){m=new T.MeshStandardMaterial({color:0x6a6662,roughness:.95,map:noise(256,256,(d)=>{d.fillStyle='#3b3c3d';d.fillRect(0,0,256,256);for(let i=0;i<3000;i++){const g=40+Math.random()*50|0;d.fillStyle=`rgb(${g},${g},${g})`;d.fillRect(Math.random()*256,Math.random()*256,1,1)}
   d.fillStyle='#d9d4c4';d.beginPath();d.arc(128,128,46,0,7);d.fill();d.fillStyle='#2a2a2a';d.font='bold 11px sans-serif';d.textAlign='center';d.fillText('7 x 1/8 x 7/8',128,112);d.fillText('PIPELINE',128,150);d.fillStyle='#888';d.beginPath();d.arc(128,128,14,0,7);d.fill()})})}
 else if(name==='wire')m=new T.MeshStandardMaterial({color:0x9ea3a8,roughness:.35,metalness:.9});
 else if(name==='cord')m=new T.MeshStandardMaterial({color:0x1a1b1c,roughness:.75});
 mats[name]=m;return m}
const mesh=(geo,m,p,r,s)=>{const o=new THREE.Mesh(geo,typeof m==='string'?M(m):m);if(p)o.position.copy(p);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;o.receiveShadow=true;return o};
// a lathe along +x from a profile of [x, radius] points
function latheX(pts,seg=28){const g=new THREE.LatheGeometry(pts.map(([x,r])=>new THREE.Vector2(r,x)),seg);g.rotateZ(-PI/2);return g}

// ---------------- the 7" grinder (180 mm): frame x along the motor toward the back handle, y up the spindle (the disc is on -y), z out to the left side handle
function grinder(o={}){const T=THREE,g=new T.Group();g.name='grinder';
 // gear head: a cast block, rounded nose over the spindle, ribs on top, the spindle-lock button, bosses for the side handle (left, right, top)
 const sh=new T.Shape();const R=.03;sh.moveTo(-.035+R,-.03);sh.lineTo(.062,-.03);sh.lineTo(.062,.04);sh.lineTo(.0,.047);sh.quadraticCurveTo(-.035,.047,-.035,.012);sh.lineTo(-.035,-.03+.004);sh.quadraticCurveTo(-.035,-.03,-.035+R,-.03);
 const hg=new T.ExtrudeGeometry(sh,{depth:.062,bevelEnabled:true,bevelThickness:.009,bevelSize:.008,bevelSegments:3,curveSegments:10});hg.translate(0,0,-.031);
 g.add(mesh(hg,'alu'));
 for(let i=0;i<4;i++)g.add(mesh(new T.BoxGeometry(.004,.006,.07),'alu',V(.004+i*.013,.049,0)));
 g.add(mesh(new T.CylinderGeometry(.008,.009,.008,14),'rubber',V(-.012,.054,0)));// spindle lock
 for(const[p,r]of[[V(0,.004,.043),[PI/2,0,0]],[V(0,.004,-.043),[PI/2,0,0]],[V(.012,.058,0),[0,0,0]]])g.add(mesh(new T.CylinderGeometry(.009,.01,.008,12),'alu',p,r));
 // spindle neck and the guard collar clamped round it
 g.add(mesh(new T.CylinderGeometry(.024,.026,.022,24),'alu',V(0,-.04,0)));
 const guard=new T.Group();guard.position.set(0,-.052,0);g.add(guard);
 guard.add(mesh(new T.CylinderGeometry(.03,.03,.014,24,1,true),'guard',V(0,0,0)));
 guard.add(mesh(new T.BoxGeometry(.016,.01,.012),'guard',V(.034,0,0)));guard.add(mesh(new T.CylinderGeometry(.003,.003,.02,8),'steel',V(.034,0,0),[PI/2,0,0]));
 // type 27 half guard, 190 mm, on the side toward you (+x), its lip 28 mm deep
 guard.add(mesh(new T.RingGeometry(.03,.096,48,1,-PI/2,PI),'guard',V(0,-.008,0),[-PI/2,0,0]));
 guard.add(mesh(new T.CylinderGeometry(.096,.096,.028,48,1,true,0,PI),'guard',V(0,-.022,0)));
 guard.add(mesh(new T.TorusGeometry(.096,.0022,6,48,PI),'guard',V(0,-.036,0),[PI/2,0,-PI/2]));
 guard.rotation.y=o.guard??0;
 // motor barrel 76 mm, air slots near the head and at the tail, a grey band
 g.add(mesh(latheX([[.058,0],[.058,.034],[.066,.037],[.11,.038],[.29,.036],[.3,.034],[.318,.026],[.33,.022],[.33,0]]),'shell'));
 g.add(mesh(new T.CylinderGeometry(.0385,.0385,.03,28,1,true),'vents',V(.085,0,0),[0,0,PI/2]));
 g.add(mesh(new T.CylinderGeometry(.0365,.0365,.02,28,1,true),'vents',V(.282,0,0),[0,0,PI/2]));
 g.add(mesh(new T.CylinderGeometry(.0386,.0386,.012,28,1,true),'band',V(.2,0,0),[0,0,PI/2]));
 // rear handle: a rubber stick in line with the motor, 120 mm, grip rings
 g.add(mesh(latheX([[.33,0],[.33,.022],[.34,.021],[.43,.02],[.445,.022],[.452,.018],[.452,0]]),'rubber'));
 for(let i=0;i<6;i++)g.add(mesh(new T.TorusGeometry(.0205,.0012,5,20),'rubber',V(.35+i*.014,0,0),[0,PI/2,0]));
 // paddle trigger under the handle, hinged at the front; the red flip lock-off at its front end
 const pad=new T.Group();pad.position.set(.338,-.019,0);g.add(pad);
 const pg=new T.BoxGeometry(.09,.007,.022);pg.translate(.045,-.004,0);pad.add(mesh(pg,'paddle'));
 pad.add(mesh(new T.BoxGeometry(.012,.006,.012),'lock',V(.004,-.009,0),[0,0,.5]));
 const squeeze=t=>{pad.rotation.z=.16*(1-t)};squeeze(0);
 // strain relief: a stiff ribbed sleeve out of the tail, then the cord
 for(let i=0;i<9;i++)g.add(mesh(new T.CylinderGeometry(.0125-i*.0007,.0125-i*.0007,.009,14),'rubber',V(.458+i*.012,0,0),[0,0,PI/2]));
 const cordPts=o.cord||[V(.56,0,0),V(.64,-.01,0),V(.72,-.08,.03),V(.78,-.25,.08),V(.8,-.55,.1)];
 const cord=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cordPts),40,.0048,8),'cord');g.add(cord);
 // side handle: a threaded stud into a boss, then a 125 mm rubber handle with a flared end
 const side=new T.Group();g.add(side);
 side.add(mesh(new T.CylinderGeometry(.005,.005,.02,10),'steel',V(0,.01,0)));
 side.add(mesh(new T.LatheGeometry([[0,.02],[.013,.02],[.017,.03],[.016,.09],[.018,.125],[.022,.135],[.02,.142],[0,.142]].map(([r,y])=>new T.Vector2(r,y)),24),'rubber'));
 for(let i=0;i<5;i++)side.add(mesh(new T.TorusGeometry(.0168,.0011,5,20),'rubber',V(0,.045+i*.016,0),[PI/2,0,0]));
 const setSide=s=>{side.visible=s!=='none';if(s==='left'){side.position.set(0,.004,.047);side.rotation.set(PI/2,0,0)}else if(s==='right'){side.position.set(0,.004,-.047);side.rotation.set(-PI/2,0,0)}else{side.position.set(.012,.062,0);side.rotation.set(0,0,0)}
  g.updateMatrixWorld(true);const c=side.localToWorld(V(0,.085,0)),a=side.localToWorld(V(0,.12,0)).sub(side.localToWorld(V(0,.05,0))).normalize();
  g.userData.grips.side={c:g.worldToLocal(c.clone()),ax:a.transformDirection(new T.Matrix4().copy(g.matrixWorld).invert()),r:.0175,up:V(1,0,0)};g.userData.sideMount=s};
 // the disc: flap disc (type 27), 1/8" pipeline grinding wheel, or a 4" knotted stringer wheel / cup brush
 const disc=new T.Group();disc.position.set(0,-.06,0);g.add(disc);
 disc.add(mesh(new T.CylinderGeometry(.0175,.0175,.009,6),'steel',V(0,-.004,0)));// the flange nut
 const discs={};
 {const d=new T.Group();// flap disc: 178 mm, dished centre, the shingled flap pack showing on the edge
  /* one material a piece: the comic look (looks.js) leaves out anything with a list of them, and the disc was gone */d.add(mesh(new T.CylinderGeometry(.089,.089,.004,56),'flapEdge',V(0,-.015,0)));{const fg=new T.RingGeometry(.034,.0885,56,1);fg.rotateX(Math.PI/2);d.add(mesh(fg,'flaps',V(0,-.0172,0)))}d.add(mesh(new T.CylinderGeometry(.0165,.0165,.006,6),'steel',V(0,-.018,0)));
  d.add(mesh(new T.CylinderGeometry(.089,.086,.012,56,1,true),'flapEdge',V(0,-.008,0)));
  d.add(mesh(new T.CylinderGeometry(.034,.034,.008,32),'flapEdge',V(0,-.004,0)));discs.flap=d}
 {const d=new T.Group();/* 1/8 wheel: black grit, a paper label round the middle, the nut proud of it on the open face */d.add(mesh(new T.CylinderGeometry(.089,.089,.0032,64),'wheel',V(0,-.012,0)));d.add(mesh(new T.CylinderGeometry(.045,.045,.0007,48),'wheelLabel',V(0,-.0138,0)));d.add(mesh(new T.CylinderGeometry(.0225,.0225,.0016,32),'steel',V(0,-.0146,0)));d.add(mesh(new T.CylinderGeometry(.0165,.0165,.007,6),'steel',V(0,-.018,0)));discs.wheel=d}
 {const d=new T.Group();// knotted stringer wheel: 102 mm, 6 mm face, twisted knots 22 mm out of a steel hub
  d.add(mesh(new T.CylinderGeometry(.029,.029,.012,28),'steel',V(0,-.016,0)));
  const n=40,kg=new T.CylinderGeometry(.0018,.0011,.022,5);kg.translate(0,.011,0);const km=new T.InstancedMesh(kg,M('wire'),n),m4=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<n;i++){const a=i/n*2*PI;q.setFromUnitVectors(V(0,1,0),V(Math.cos(a),(Math.random()-.5)*.08,Math.sin(a)).normalize());m4.compose(V(Math.cos(a)*.029,-.016+(i%2?.0015:-.0015),Math.sin(a)*.029),q,V(1,1,1));km.setMatrixAt(i,m4)}
  km.castShadow=true;d.add(km);discs.wire=d}
 {const d=new T.Group();// knotted cup brush: 100 mm, knots pointing down out of a cup
  d.add(mesh(new T.CylinderGeometry(.045,.035,.022,28),'steel',V(0,-.02,0)));
  const n=36,kg=new T.CylinderGeometry(.002,.0013,.028,5);kg.translate(0,-.014,0);const km=new T.InstancedMesh(kg,M('wire'),n),m4=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<n;i++){const a=i/n*2*PI;q.setFromUnitVectors(V(0,-1,0),V(Math.cos(a)*.18,-1,Math.sin(a)*.18).normalize());m4.compose(V(Math.cos(a)*.042,-.03,Math.sin(a)*.042),q,V(1,1,1));km.setMatrixAt(i,m4)}
  km.castShadow=true;d.add(km);discs.cup=d}
 for(const k in discs){discs[k].visible=false;disc.add(discs[k])}
 const setDisc=k=>{for(const n in discs)discs[n].visible=n===k;g.userData.discKind=k;g.userData.discR=(k==='wire'?.051:k==='cup'?.05:.089)*(g.userData.k||1)};
 g.userData={disc,discs,guard,paddle:pad,squeeze,setDisc,setSide,cord,
  grips:{rear:{c:V(.392,0,0),ax:V(1,0,0),up:V(0,1,0),r:.021}}};
 // size 4.5: the small grinder (115 mm guard, ~300 mm long) the helper buffs with; the same build at 0.68 scale, so the cup is ~70 mm
 g.userData.k=o.size===4.5?.68:1;g.scale.setScalar(g.userData.k);g.userData.size=o.size||7;
 setDisc(o.disc||'flap');setSide(o.side||'left');
 return g}
return{grinder,M,latheX}})();
