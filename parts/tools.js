'use strict';
// parts/tools.js: the hand tools, built in code to real sizes (research/tools_body_ref.md). No brands, no logos.
// Each tool is a Group in its own frame, with userData.grips: the handles a hand can take (see parts/hands.js), in tool space:
//   {c:[x,y,z] centre, ax:[x,y,z] knuckle row index-to-pinky, up:[x,y,z] from the handle's axis toward the palm, r: radius}
window.TOOLS=(function(){
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const mats={};
// the spinning wire wheel's blur (above): a face, drawn round its middle (RingGeometry maps the ring onto the square), steel grey, thick
// and darker where the twisted knots leave the hub (r .54 of the edge), thinning out to a frayed, lighter edge, each wire its own shade
// (fine streaks that shimmer as it turns). And its rim, seen edge on: thickest across the middle of the 7 mm face
let WB=null,WR=null;
function wireBlur(){if(WB)return WB;return WB=canvasTex(512,512,(d,w,h)=>{const im=d.createImageData(w,h),D=im.data,rn=[],AN=720,ra=[],FN=240,fq=[];
 for(let i=0;i<41;i++)rn.push(Math.random());for(let i=0;i<AN;i++)ra.push(Math.random());for(let i=0;i<FN;i++)fq.push(.86+.13*Math.random());
 const fr=i=>{const f=i/AN*FN,j=Math.floor(f)%FN,u=f-Math.floor(f);return fq[j]+(fq[(j+1)%FN]-fq[j])*u*u*(3-2*u)};/* where the wire tips end, smooth round the wheel: no stair steps */
 const rng=r=>{const f=r*40,i=Math.min(39,Math.floor(f)),u=f-i;return rn[i]+(rn[i+1]-rn[i])*u*u*(3-2*u)};/* soft bands, no pixel grain */
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x+.5-w/2,dy=y+.5-h/2,r=Math.hypot(dx,dy)/(w/2),o=(y*w+x)*4,b=rng(Math.min(1,r));
  const ai=Math.floor((Math.atan2(dy,dx)/(2*Math.PI)+.5)*AN)%AN,s=ra[ai]-.5,fe=fr(ai);/* each wire's own brightness and where its tip ends: fine streaks and a frayed edge */
  const out=Math.max(0,Math.min(1,(r-.66)/.3));
  let a=r<.53||r>fe?0:r<.66?.97:.93-.4*out*out,c=(r<.62?.3+.1*b:.42+.2*out+.05*(b-.5))*.55;/* (step 9b try 4) the wires are dark (oxidised, slag-dusted): at speed the wheel reads as a dark grey disc (duGtsZ8ScaY 0:20) */
  a*=1+out*.5*s;c+=out*.16*s;if(r>fe-.09)a*=Math.pow((fe-r)/.09,1.3);
  D[o]=D[o+1]=255*Math.max(0,Math.min(1,c));D[o+2]=Math.max(0,Math.min(255,255*c*1.04));D[o+3]=255*Math.max(0,Math.min(1,a))}
 d.putImageData(im,0,0)})}
function wireRim(){if(WR)return WR;return WR=canvasTex(8,64,(d,w,h)=>{const im=d.createImageData(w,h),D=im.data;
 for(let y=0;y<h;y++){const v=Math.abs(y+.5-h/2)/(h/2),a=Math.max(0,.55*(1-Math.pow(v,1.6))),c=.5+.12*Math.random();for(let x=0;x<w;x++){const o=(y*w+x)*4;D[o]=D[o+1]=255*c;D[o+2]=Math.min(255,255*c*1.04);D[o+3]=255*a}}
 d.putImageData(im,0,0)})}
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

// ---------------- what goes on the spindle (both grinders), in the 7" grinder's units
function discSet(g){const T=THREE;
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
  /* twisted knots, fat where they leave the hub */const n=32,kg=new T.CylinderGeometry(.0034,.0024,.022,7);kg.translate(0,.011,0);const km=new T.InstancedMesh(kg,M('wire'),n),m4=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<n;i++){const a=i/n*2*PI;q.setFromUnitVectors(V(0,1,0),V(Math.cos(a),(Math.random()-.5)*.08,Math.sin(a)).normalize());m4.compose(V(Math.cos(a)*.029,-.016+(i%2?.0015:-.0015),Math.sin(a)*.029),q,V(1,1,1));km.setMatrixAt(i,m4)}
  km.castShadow=true;d.add(km);
  /* spinning at 10,000 rpm the knots are a blur (ROADMAP Chapter 0 step 7; real wheels: a soft see-through steel disc, densest where the
     twisted knots leave the hub, its edge frayed and lighter). Two faces and the rim, one see-through material per wheel; spin(s), 0 to 1,
     swaps the knots for it as the wheel comes up to speed (at 70 rad/s the drawn knots strobed like a turbine standing still) */
  const bm=new T.MeshStandardMaterial({map:wireBlur(),transparent:true,depthWrite:false,side:T.DoubleSide,metalness:.5,roughness:.5,opacity:0});bm.visible=false;
  for(const y of[-.0126,-.0194]){const rg=new T.RingGeometry(.0285,.0525,56,1);rg.rotateX(-PI/2);const m=new T.Mesh(rg,bm);m.position.y=y;m.renderOrder=2;d.add(m)}
  {const cm=new T.MeshStandardMaterial({map:wireRim(),transparent:true,depthWrite:false,side:T.DoubleSide,metalness:.35,roughness:.75,opacity:0});cm.visible=false;
   const m=new T.Mesh(new T.CylinderGeometry(.0505,.0505,.0075,56,1,true),cm);m.position.y=-.016;m.renderOrder=2;d.add(m);bm.rim=cm}
  d.userData.spin=s=>{const o=Math.max(0,Math.min(1,(s-.15)/.5));km.visible=o<.6;bm.opacity=bm.rim.opacity=o;bm.visible=bm.rim.visible=o>.02};
  discs.wire=d}
 {const d=new T.Group();// knotted cup brush: 100 mm, knots pointing down out of a cup
  d.add(mesh(new T.CylinderGeometry(.045,.035,.022,28),'steel',V(0,-.02,0)));
  const n=36,kg=new T.CylinderGeometry(.002,.0013,.028,5);kg.translate(0,-.014,0);const km=new T.InstancedMesh(kg,M('wire'),n),m4=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<n;i++){const a=i/n*2*PI;q.setFromUnitVectors(V(0,-1,0),V(Math.cos(a)*.18,-1,Math.sin(a)*.18).normalize());m4.compose(V(Math.cos(a)*.042,-.03,Math.sin(a)*.042),q,V(1,1,1));km.setMatrixAt(i,m4)}
  km.castShadow=true;d.add(km);discs.cup=d}
 for(const k in discs){discs[k].visible=false;disc.add(discs[k])}
 const setDisc=k=>{for(const n in discs)discs[n].visible=n===k;g.userData.discKind=k;g.userData.discR=(k==='wire'?.051:k==='cup'?.05:.089)*(g.userData.k||1)};
 return{disc,discs,setDisc}}

// ---------------- the 4-1/2" grinder, off photos of the ones welders carry (15 Dec: Shad said they didn't look like real grinders; it was the 7" one
// shrunk). Stubby: a cast gear head with a screwed-down cover and the spindle lock on top, a bright stamped guard on a collar, a coloured nylon body you hold
// right in your hand with a paddle under it, air slots at the tail, a side handle with a big flange. No brand, a worn colour of its own for each.
// Built in metres inside a group scaled up by 1/.68, so everything that holds or spins the old one still lines up.
const PAINT={wheel:0x74290f,wire:0x173f43,flap:0x84600f,cup:0x74290f};
function nylon(col){const k='nylon'+col;if(mats[k])return mats[k];const c=new THREE.Color(col),hex='#'+c.getHexString();
 return mats[k]=new THREE.MeshStandardMaterial({roughness:.52,metalness:0,map:canvasTex(512,256,(d,w,h)=>{d.fillStyle=hex;d.fillRect(0,0,w,h);const r=Math.random;
  for(let i=0;i<2600;i++){const g=r()<.5?0:255;d.fillStyle=`rgba(${g},${g},${g},${r()*.05})`;d.fillRect(r()*w,r()*h,1.5,1.5)}/* moulded grain */
  for(let i=0;i<90;i++){const x=r()*w,y=r()*h,R=8+r()*46,q=d.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,`rgba(24,18,13,${.14+r()*.26})`);q.addColorStop(1,'rgba(28,20,14,0)');d.fillStyle=q;d.fillRect(x-R,y-R,2*R,2*R)}/* glove dirt */
  d.lineCap='round';for(let i=0;i<420;i++){d.fillStyle=`rgba(${r()<.6?'20,17,15':'120,112,104'},${.15+r()*.45})`;d.beginPath();d.arc(r()*w*.45,r()*h,.4+r()*1.3,0,7);d.fill()}/* grinding dust up by the head */
  for(let i=0;i<110;i++){const x=r()*w,y=r()*h,a=r()*6.3,l=3+r()*20;d.strokeStyle=r()<.6?`rgba(255,240,220,${.1+r()*.25})`:`rgba(20,14,10,${.15+r()*.3})`;d.lineWidth=.6+r()*1.2;d.beginPath();d.moveTo(x,y);d.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);d.stroke()}})})}
// a loft along +x: stations [x, half height, half width, squareness 2 round .. 5 boxy]
function loftX(st,seg=36){const pos=[],uv=[],ix=[],x0=st[0][0],L=st[st.length-1][0]-x0;st.forEach(([x,a,b,n])=>{for(let i=0;i<=seg;i++){const t=i/seg*2*PI,c=Math.cos(t),s=Math.sin(t),e=2/n;pos.push(x,a*Math.sign(c)*Math.pow(Math.abs(c),e),b*Math.sign(s)*Math.pow(Math.abs(s),e));uv.push((x-x0)/L,i/seg)}});
 for(let j=0;j<st.length-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;ix.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
// everything in a group that doesn't move, one mesh a material
function fuse(src,dst){src.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(src.matrixWorld).invert(),by=new Map();src.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(g)});
 for(const[m,gs]of by){const g=new THREE.BufferGeometry();for(const[k,n]of[['position',3],['normal',3],['uv',2]]){const a=new Float32Array(gs.reduce((s,x)=>s+x.attributes.position.count*n,0));let o=0;for(const x of gs){if(x.attributes[k])a.set(x.attributes[k].array,o);o+=x.attributes.position.count*n}g.setAttribute(k,new THREE.BufferAttribute(a,n))}
  const e=new THREE.Mesh(g,m);e.castShadow=e.receiveShadow=true;dst.add(e)}}
M.extra={cast:()=>new THREE.MeshStandardMaterial({color:0xa9adb1,roughness:.46,metalness:.72,map:canvasTex(128,128,(d,w,h)=>{d.fillStyle='#d2d2d2';d.fillRect(0,0,w,h);for(let i=0;i<2200;i++){const g=90+Math.random()*130|0;d.fillStyle=`rgba(${g},${g-3},${g-8},${Math.random()*.3})`;d.fillRect(Math.random()*w,Math.random()*h,1.6,1.6)}for(let i=0;i<9;i++){const x=Math.random()*w,y=Math.random()*h,q=d.createRadialGradient(x,y,0,x,y,26);q.addColorStop(0,'rgba(40,30,22,.4)');q.addColorStop(1,'rgba(40,30,22,0)');d.fillStyle=q;d.fillRect(0,0,w,h)}})}),
 zinc:()=>new THREE.MeshStandardMaterial({color:0xc6cace,roughness:.34,metalness:.9,side:THREE.DoubleSide,map:canvasTex(256,64,(d,w,h)=>{d.fillStyle='#dcdcdc';d.fillRect(0,0,w,h);const r=Math.random;for(let i=0;i<240;i++){d.strokeStyle=`rgba(${r()<.5?'255,255,255':'60,60,64'},${r()*.22})`;d.lineWidth=.7;const x=r()*w,y=r()*h;d.beginPath();d.moveTo(x,y);d.lineTo(x+6+r()*26,y+(r()-.5)*4);d.stroke()}for(let i=0;i<150;i++){d.fillStyle=`rgba(38,30,24,${.25+r()*.5})`;d.beginPath();d.arc(r()*w,h*(.45+.55*r()),.5+r()*1.5,0,7);d.fill()}const q=d.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(90,60,30,.35)');q.addColorStop(.25,'rgba(70,70,110,.2)');q.addColorStop(.5,'rgba(0,0,0,0)');d.fillStyle=q;d.fillRect(0,0,w,h)})}),
 slot:()=>new THREE.MeshStandardMaterial({color:0x050506,roughness:1}),screw:()=>new THREE.MeshStandardMaterial({color:0x3a3d41,roughness:.4,metalness:.8}),
 grip:()=>new THREE.MeshStandardMaterial({color:0x17181a,roughness:.82,map:canvasTex(128,128,(d,w,h)=>{d.fillStyle='#fff';d.fillRect(0,0,w,h);d.fillStyle='rgba(0,0,0,.5)';for(let y=0;y<h;y+=8)for(let x=(y/8%2)*4;x<w;x+=8)d.fillRect(x,y,4.6,4.6)})}),
 plate:()=>new THREE.MeshStandardMaterial({roughness:.55,metalness:.1,map:canvasTex(256,96,(d,w,h)=>{d.fillStyle='#141517';d.fillRect(0,0,w,h);d.fillStyle='#dcdcd6';d.font='900 34px sans-serif';d.textBaseline='middle';d.fillText('4-1/2"',14,32);d.font='700 15px sans-serif';d.fillText('11,000 /min',14,62);d.fillText('120 V  9 A',14,81);d.strokeStyle='#c9c9c2';d.lineWidth=2;d.beginPath();d.moveTo(140,14);d.lineTo(140,82);d.stroke();d.font='700 12px sans-serif';d.fillText('WEAR EYE AND',152,30);d.fillText('EAR PROTECTION',152,48);d.fillText('KEEP GUARD ON',152,66);for(let i=0;i<60;i++){d.fillStyle=`rgba(150,140,125,${Math.random()*.35})`;d.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*16,1)}})})};
function small(o={}){const T=THREE,K=.68,g=new T.Group();g.name='grinder';g.userData={k:K};const E=n=>mats['x'+n]||(mats['x'+n]=M.extra[n]()),body=nylon(o.color??PAINT[o.disc]??PAINT.wheel),IN=new T.Group(),B=new T.Group();IN.scale.setScalar(1/K);g.add(IN);
 // gear head, seen from above: round over the spindle, straight back to the motor flange
 const out=(r,w,x1)=>{const s=new T.Shape(),a=Math.asin(Math.min(1,w/r*.96));s.moveTo(x1,-w);s.lineTo(r*.2,-w);s.absarc(0,0,r,-PI/2+.2,PI/2-.2,true);s.lineTo(r*.2,w);s.lineTo(x1,w);s.lineTo(x1,-w);return s},up=(sh,d,b,y)=>{const e=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:16});e.rotateX(-PI/2);e.translate(0,y,0);return e};
 B.add(mesh(up(out(.028,.027,.046),.030,.003,-.016),E('cast')));B.add(mesh(new T.CylinderGeometry(.0262,.0225,.006,28),E('cast'),V(0,-.021,0)));
 for(const z of[-1,1]){B.add(mesh(new T.CylinderGeometry(.0105,.012,.008,18),E('cast'),V(0,.002,z*.0325),[PI/2,0,0]));B.add(mesh(new T.CylinderGeometry(.005,.005,.0085,12),E('slot'),V(0,.002,z*.0328),[PI/2,0,0]));for(const x of[.026,.037])B.add(mesh(new T.BoxGeometry(.003,.026,.004),E('cast'),V(x,-.001,z*.031)))}
 // the cover on top, sloped to the nose: ribs, four screws, the spindle lock button behind it
 const C=new T.Group();C.position.set(.004,.0185,0);C.rotation.z=.10;B.add(C);C.add(mesh(up(out(.0262,.0235,.027),.0035,.0022,0),body));for(let i=0;i<5;i++)C.add(mesh(new T.BoxGeometry(.019,.0016,.0022),body,V(-.002+.002*Math.abs(i-2)*-1,.0062,(i-2)*.0068)));
 for(const[x,z]of[[-.019,0],[.001,-.0215],[.001,.0215],[.0235,-.0195],[.0235,.0195]]){C.add(mesh(new T.CylinderGeometry(.0034,.0034,.0016,14),E('screw'),V(x,.0062,z)));C.add(mesh(new T.CylinderGeometry(.0014,.0014,.0018,6),E('slot'),V(x,.0064,z)))}
 B.add(mesh(new T.BoxGeometry(.011,.009,.017),'rubber',V(.037,.0235,0)));B.add(mesh(new T.BoxGeometry(.003,.0015,.013),E('screw'),V(.037,.0285,0)));
 // motor flange: a square casting with a screw in each corner
 B.add(mesh(loftX([[.041,.0,.0,4],[.041,.0315,.0325,4],[.0435,.0345,.0355,4.4],[.051,.0345,.0355,4.4],[.052,.033,.034,4.4]]),E('cast')));for(const y of[-1,1])for(const z of[-1,1])B.add(mesh(new T.CylinderGeometry(.0034,.0034,.003,10),E('screw'),V(.0405,y*.0245,z*.0255),[0,0,PI/2]));
 // the body: flares at the flange, waists in where you hold it, swells at the tail for the brushes and the fan
 B.add(mesh(loftX([[.0515,.034,.035,4.4],[.054,.0358,.0368,4.2],[.064,.0358,.0366,4],[.078,.0325,.033,3.4],[.1,.0305,.0305,2.9],[.15,.0295,.029,2.7],[.188,.0305,.030,2.8],[.205,.0328,.0325,3.1],[.246,.0332,.033,3.2],[.258,.0305,.0305,3],[.2645,.022,.022,2.6],[.2655,0,0,2.4]],44),body));
 B.add(mesh(loftX([[.1965,.0322,.0318,2.95],[.1965,.0326,.0322,2.95],[.1985,.0328,.0324,3],[.1985,.0318,.0314,3]]),E('slot')));/* where the two halves meet */
 for(const z of[-1,1]){for(let i=0;i<5;i++)B.add(mesh(new T.BoxGeometry(.026,.0026,.003),E('slot'),V(.228,-.0135+i*.0068,z*.0322),[0,0,.16]));B.add(mesh(new T.CylinderGeometry(.0058,.0058,.0024,16),'rubber',V(.212,-.018,z*.0318),[PI/2,0,0]));
  const lb=new T.PlaneGeometry(.066,.0235,8,1);{const P=lb.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,.0007*Math.pow(P.getX(i)/.033,2))}B.add(mesh(lb,E('plate'),V(.132,.004,z*.0301),z<0?[0,PI,0]:null))}
 for(let i=0;i<4;i++)B.add(mesh(new T.BoxGeometry(.018,.0024,.003),E('slot'),V(.232,.0328,(i-1.5)*.0085),[PI/2,0,0]));
 // the cord's strain relief out of the tail
 B.add(mesh(latheX([[.262,0],[.262,.0105],[.272,.0105],[.274,.0088],[.322,.0058],[.326,.0058],[.326,0]],18),'rubber'));for(let i=0;i<7;i++)B.add(mesh(new T.TorusGeometry(.0089-i*.00045,.0011,6,18),'rubber',V(.278+i*.0066,0,0),[0,PI/2,0]));
 B.add(mesh(new T.CylinderGeometry(.0037,.0037,.066,10),'cord',V(.353,0,0),[0,0,PI/2]));
 fuse(B,IN);
 // paddle under the grip, hinged at the front, with its lock-off tab
 const pad=new T.Group();pad.position.set(.094,-.0305,0);IN.add(pad);{const p=new T.Group(),sh=new T.Shape();sh.moveTo(0,.002);sh.lineTo(.104,.002);sh.quadraticCurveTo(.112,-.001,.108,-.006);sh.lineTo(.02,-.0062);sh.quadraticCurveTo(.004,-.006,0,.002);const e=new T.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.002,bevelSize:.001,bevelSegments:2});e.translate(0,0,-.01);p.add(mesh(e,'paddle'));p.add(mesh(new T.BoxGeometry(.014,.0045,.009),'lock',V(.052,-.0085,0),[0,0,-.35]));fuse(p,pad)}
 const squeeze=t=>{pad.rotation.z=-.07*(1-t)};squeeze(0);
 // guard: bright stamped steel, stepped down off a collar clamped round the spindle neck; it covers your side
 const guard=new T.Group();guard.position.set(0,-.0285,0);IN.add(guard);{const p=new T.Group(),z=E('zinc');p.add(mesh(new T.CylinderGeometry(.0208,.0208,.0085,32,1,true),z,V(0,.0005,0)));p.add(mesh(new T.TorusGeometry(.0208,.0009,6,32),z,V(0,.0046,0),[PI/2,0,0]));p.add(mesh(new T.BoxGeometry(.012,.006,.008),z,V(.0245,.001,.006)));p.add(mesh(new T.CylinderGeometry(.002,.002,.015,8),E('screw'),V(.026,.001,.006),[PI/2,0,0]));
  const prof=[[.0205,-.0035],[.030,-.0037],[.034,-.0062],[.0605,-.0062],[.0632,-.0078],[.0635,-.0225],[.0618,-.0236]].map(([r,y])=>new T.Vector2(r,y));p.add(mesh(new T.LatheGeometry(prof,44,-.12,PI+.24),z));fuse(p,guard)}guard.rotation.y=o.guard??0;
 // side handle: a collar, a big flange to keep your hand off the wheel, checkered rubber, a flared end
 const side=new T.Group();g.add(side);{const p=new T.Group(),q=new T.Group();q.scale.setScalar(1/K);side.add(q);const L=a=>new T.LatheGeometry(a.map(([r,y])=>new T.Vector2(r,y)),28);p.add(mesh(new T.CylinderGeometry(.004,.004,.014,10),'steel',V(0,.004,0)));p.add(mesh(L([[0,.006],[.0105,.006],[.0115,.018],[.028,.0195],[.030,.0215],[.028,.024],[.015,.0265],[.0138,.030]]),'rubber'));p.add(mesh(L([[.0138,.030],[.0155,.034],[.0158,.104],[.0150,.110]]),E('grip')));p.add(mesh(L([[.0150,.110],[.0205,.114],[.0215,.118],[.0195,.121],[.012,.121],[.011,.112],[0,.112]]),'rubber'));fuse(p,q)}
 const setSide=s=>{side.visible=s!=='none';if(s==='left'){side.position.set(0,.003,.049);side.rotation.set(PI/2,0,0)}else if(s==='right'){side.position.set(0,.003,-.049);side.rotation.set(-PI/2,0,0)}else{side.position.set(.012,.05,0);side.rotation.set(0,0,0)}
  g.updateMatrixWorld(true);const c=side.localToWorld(V(0,.103,0)),a=side.localToWorld(V(0,.13,0)).sub(side.localToWorld(V(0,.07,0))).normalize();
  g.userData.grips.side={c:g.worldToLocal(c.clone()),ax:a.transformDirection(new T.Matrix4().copy(g.matrixWorld).invert()),r:.0232,up:V(1,0,0)};g.userData.sideMount=s};
 const cord=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(o.cord||[V(.56,0,0),V(.64,-.01,0),V(.72,-.08,.03),V(.78,-.25,.08),V(.8,-.55,.1)]),40,.0055,8),'cord');g.add(cord);
 const{disc,discs,setDisc}=discSet(g);
 g.userData={...g.userData,disc,discs,guard,paddle:pad,squeeze,setDisc,setSide,cord,size:4.5,grips:{rear:{c:V(.232,0,0),ax:V(1,0,0),up:V(0,1,0),r:.0435}}};
 g.scale.setScalar(K);setDisc(o.disc||'wheel');setSide(o.side||'left');return g}

// ---------------- the stinger: a 10 inch tong-style rod holder off photos. Copper jaws with black fibre covers, the squeeze lever on top, a ribbed
// handle, and the heavy lead coming out the back. One geometry, coloured by vertex; origin where the jaws bite the rod, +z back along the handle
function stinger(){const T=THREE,gs=[],MM=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
 const add=(g,hex,m)=>{g=g.index?g.toNonIndexed():g;if(m)g.applyMatrix4(m);const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const k=.88+.24*((Math.sin(Math.floor(i/3)*12.9898)*43758.5453)%1+1)%1;a[i*3]=c.r*k;a[i*3+1]=c.g*k;a[i*3+2]=c.b*k}g.setAttribute('color',new T.BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!/^(position|normal|color)$/.test(k))g.deleteAttribute(k);gs.push(g)};
 const lz=st=>{const g=loftX(st,18);g.rotateY(-PI/2);return g},lt=p=>{const g=latheX(p,18);g.rotateY(-PI/2);return g},CU=0x8f5e34,BK=0x161617,ST=0x86898c;
 for(const q of[1,-1]){const r=q>0?.035:-.06;// the top jaw is part of the body, the bottom one swings: a rod's width apart at the front
  add(lz([[-.013,0,0,4],[-.013,.0036,.0085,4],[-.008,.0048,.0105,4],[.03,.0058,.0112,4],[.056,.0062,.0105,4],[.056,0,0,4]]),CU,MM(0,q*.0078,0,r*.4));
  add(lz([[-.0105,0,0,5],[-.0105,.0032,.0098,5],[-.006,.0046,.0126,5],[.03,.0056,.0136,5],[.058,.006,.0130,5],[.058,0,0,5]]),BK,MM(0,q*.0142,0,r*.4));
  for(let i=0;i<4;i++)add(new T.BoxGeometry(.0218,.0022,.0022),0x3a2a1c,MM(0,q*.0034,-.006+i*.0075))}
 add(new T.CylinderGeometry(.0038,.0038,.031,10),ST,MM(0,-.002,.05,0,0,PI/2));for(let i=0;i<5;i++)add(new T.TorusGeometry(.006,.0011,5,12),ST,MM(0,-.013,.047+i*.0032,.25));
 // lever: up off the hinge and back over the front of the handle
 add(lz([[0,0,0,4],[0,.0032,.0085,4],[.02,.0036,.0095,4],[.044,.0034,.0105,4],[.058,.0030,.0100,3],[.061,0,0,3]]),BK,MM(0,.0165,.034,-.30));add(new T.BoxGeometry(.008,.003,.03),CU,MM(0,.0185,.048,-.30));
 // handle: a heat flange, then ribbed fibre, then the lead
 add(lt([[.052,0],[.052,.0150],[.058,.0165],[.0605,.0212],[.0645,.0212],[.067,.0172],[.186,.0182],[.192,.0204],[.1965,.0200],[.199,.0135],[.212,.0118],[.212,0]]),0x1d1c1b);
 for(let i=0;i<11;i++)add(new T.TorusGeometry(.0176+i*.00008,.0013,5,20),0x232221,MM(0,0,.076+i*.0098));add(new T.CylinderGeometry(.0034,.0034,.037,8),ST,MM(0,0,.181,0,0,PI/2));
 {const c=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,.205),new T.Vector3(0,-.002,.235),new T.Vector3(0,-.014,.272),new T.Vector3(0,-.04,.306)]),14,.0092,9);add(c,0x121213)}
 return T.BufferGeometryUtils.mergeBufferGeometries(gs)}

// ---------------- the 7" grinder (180 mm): frame x along the motor toward the back handle, y up the spindle (the disc is on -y), z out to the left side handle
function grinder(o={}){if(o.size===4.5)return small(o);const T=THREE,g=new T.Group();g.name='grinder';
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
 const{disc,discs,setDisc}=discSet(g);
 g.userData={...g.userData,disc,discs,guard,paddle:pad,squeeze,setDisc,setSide,cord,
  grips:{rear:{c:V(.392,0,0),ax:V(1,0,0),up:V(0,1,0),r:.021}}};
 // size 4.5: the small grinder (115 mm guard, ~300 mm long) the helper buffs with; the same build at 0.68 scale, so the cup is ~70 mm
 g.userData.k=o.size===4.5?.68:1;g.scale.setScalar(g.userData.k);g.userData.size=o.size||7;
 setDisc(o.disc||'flap');setSide(o.side||'left');
 return g}
return{stinger,grinder,M,latheX}})();
