// The night site: scene, materials, built-in pieces, post, step loop. Shared by index.html (concept stills) and play.html (the playable joint).
'use strict';
// The wider site at night, first person, standing on the right-of-way beside the joint being rooted.
// Textures are CC0 (Poly Haven), reused from ../fp/assets; crew body and clips are CC0 (Quaternius).
// Layout (metres): the line runs along z at x=0. The hoarding sits over the joint at the origin. The welded string runs +z (behind you),
// the next joint runs 0..-12 hanging from the sideboom, strung joints carry on down -z into the fog. You and Griff's rig are on the +x side.
const T=THREE,QS=new URLSearchParams(location.search),CAP=QS.has('cap');
// graphics level: 'low' (phones, by default) draws straight to the screen with no glow pass, no shadows, fewer lights, crew, flakes and trees;
// 'high' is the full look. ?gfx=low|high overrides; the play page's Settings saves the choice (wh-settings.gfx).
const GFX=window.GFX=window.GFX||(()=>{const q=QS.get('gfx');if(q)return q;if(!window.PLAY)return'high';try{const s=JSON.parse(localStorage.getItem('wh-settings')||'{}');if(s.gfx)return s.gfx}catch(e){}
 return matchMedia('(pointer:coarse)').matches?'low':'high'})(),LOW=window.LOW_GFX=GFX==='low';
// the Comic book look (parts/looks.js, play page only) is decided here too: on light graphics it still gets the sun's shadow, smaller and
// cheaper, because its halftone shadow shapes are part of the look (the slow-phone step there can switch it off)
const COMIC0=!!window.PLAY&&(()=>{if(QS.has('look'))return!!+QS.get('look');try{return JSON.parse(localStorage.getItem('wh-settings')||'{}').style==='comic'}catch(e){return false}})();
// day or night shift: the play page sets window.SHIFT from its title card (saved) before anything builds; the stills page is night unless ?shift=day.
// Both shifts build the very same lights (the sun is there at night at zero, the lamps are there by day at zero), so nothing rebuilds shaders later.
const DAY=(window.SHIFT=window.SHIFT||(QS.get('shift')==='day'?'day':'night'))==='day';
const dayOff=o=>{if(DAY&&o)o.visible=false;return o};// lamp glows, light cones and pools on the snow: switched off by day
T.Cache.enabled=true;// the same picture asked for twice is downloaded once
T.ColorManagement.legacyMode=false;
if(CAP)document.body.classList.add('cap');
const A=window.ASSET_A||'../fp/assets/',PLAY=window.PLAY||null;// PLAY: the playable page drives the camera and the loop
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,CAP||LOW?1:1.5));R.physicallyCorrectLights=true;R.shadowMap.enabled=!LOW||COMIC0;R.shadowMap.type=LOW?T.PCFShadowMap:T.PCFSoftShadowMap;
document.body.prepend(R.domElement);
const scene=new T.Scene(),FOG=new T.Color(0x23272f);scene.background=FOG;scene.fog=new T.FogExp2(FOG,+(QS.get('fog')||.03));
const cam=new T.PerspectiveCamera(62,1,.05,400);scene.add(cam);
const PR=window.PIPE===8?.10954:.1619,PY=.66,JL=12,SZ=+(QS.get('sz')||-10);// pipe radius: NPS 8 for the weld, NPS 12 for the crew day (play.html sets PIPE); pipe centre height on the skids, joint length
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let seed=7;const srnd=(a,b)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};// repeatable layout
// ---------- textures and materials
const TL=new T.TextureLoader();
function tex(n,rep,srgb){const t=TL.load(A+n+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1]);t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=T.sRGBEncoding;return t}
function pbr(n,rep,o={}){return new T.MeshStandardMaterial(Object.assign({map:tex(n+'_diff',rep,true),normalMap:tex(n+'_nor',rep),roughnessMap:tex(n+'_rough',rep)},o))}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=(window.LOW_GFX?1:4);return t}
function softSprite(inner,outer,mid){return canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,inner);if(mid)gr.addColorStop(.25,mid);gr.addColorStop(1,outer);g.fillStyle=gr;g.fillRect(0,0,64,64)},false)}
const GLOW=softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)','rgba(255,255,255,.35)');
const HALO=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);for(const[t,a]of[[0,1],[.06,.55],[.15,.25],[.3,.09],[.5,.03],[.75,.008],[1,0]])gr.addColorStop(t,`rgba(255,255,255,${a})`);g.fillStyle=gr;g.fillRect(0,0,128,128)},false);
function glowSprite(rgb,scale,pos,fog=false){/* (by day, a part hides its lamp glows with dayOff) */const s=new T.Sprite(new T.SpriteMaterial({map:scale>=2.5?HALO:GLOW,color:new T.Color(...rgb),depthWrite:false,blending:T.AdditiveBlending,fog}));s.scale.setScalar(scale);s.position.copy(pos);scene.add(s);return s}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const STREAK=canvasTex(256,16,(g,W,H)=>{const gr=g.createLinearGradient(0,0,W,0);for(const[t,a]of[[0,0],[.15,.05],[.35,.22],[.5,1],[.65,.22],[.85,.05],[1,0]])gr.addColorStop(t,`rgba(255,255,255,${a})`);
 g.fillStyle=gr;g.fillRect(0,0,W,H);const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(0,0,0,1)');v.addColorStop(.5,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=v;g.fillRect(0,0,W,H)});
/* a bright lamp's glare: a soft cross of streaks round it (cold air and a windshield, as in Shad's photo of the rig at night) */
function glare(rgb,size,pos){const out=[];for(const r of[0,Math.PI/2,.5]){const m=new T.SpriteMaterial({map:STREAK,color:new T.Color(...rgb).multiplyScalar(r===.5?.35:1),depthWrite:false,blending:T.AdditiveBlending,fog:false,rotation:r});
 const sp=new T.Sprite(m);sp.scale.set(size*(r===.5?.6:1),size*.06,1);sp.position.copy(pos);scene.add(sp);out.push(dayOff(sp))}return out}
const M={};// shared materials, made in boot()
// ---------- kit: build an object from many parts, merged into one mesh per material (few draw calls on phones)
class Kit{constructor(){this.parts={}}
 add(mat,g,pos,rot,scl){const m4=new T.Matrix4().compose(pos||V(0,0,0),new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),scl||V(1,1,1));
  g=g.index?g.toNonIndexed():g;g.applyMatrix4(m4);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));(this.parts[mat]=this.parts[mat]||[]).push(g);return this}
 box(mat,x0,x1,y0,y1,z0,z1,rot){return this.add(mat,new T.BoxGeometry(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)),V((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),rot)}
 cylZ(mat,r,len,x,y,z,seg=18){return this.add(mat,new T.CylinderGeometry(r,r,len,seg),V(x,y,z),[Math.PI/2,0,0])}// axis across (z)
 cylY(mat,r,len,x,y,z,seg=14,r2){return this.add(mat,new T.CylinderGeometry(r2??r,r,len,seg),V(x,y,z))}
 rod(mat,a,b,r,seg=6){const d=b.clone().sub(a),l=d.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());
  const g=new T.CylinderGeometry(r,r,l,seg).toNonIndexed();g.applyMatrix4(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(1,1,1)));return this.add(mat,g)}
 build(parent,shadow=true){for(const[k,list]of Object.entries(this.parts)){const g=T.BufferGeometryUtils.mergeBufferGeometries(list);const m=new T.Mesh(g,M[k]);m.castShadow=shadow&&!/glass|lamp|glow/.test(k);m.receiveShadow=true;parent.add(m)}return parent}}
function extrudeSide(pts,depth,bevel=.03,holes){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));if(holes)for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],p[1]))));
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:10});g.translate(0,0,-depth/2);return g}
function arc(cx,cy,r,a0,a1,n){const p=[];for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p}
// road grime and salt: darker, duller paint low down on vehicles
function grime(m){m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWY=(modelMatrix*vec4(transformed,1.)).y;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gr=smoothstep(1.,.3,vWY);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.1),gr*.7);')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,smoothstep(1.,.3,vWY));')}}
// ---------- the ground: snow, the travel lane with truck ruts, trampled snow round the hoarding, the spoil pile and the tree lines
function ground(){const m=pbr('snow_02',[90,90],{roughness:1,color:0xc4ccd8});m.map=tex('snow_soft',[90,90],true);m.normalScale.set(1.2,1.2);
 const g=new T.Mesh(new T.PlaneGeometry(400,400),m);g.rotation.x=-Math.PI/2;g.position.z=-120;g.receiveShadow=true;scene.add(g);
 // travel lane: two packed ruts, dirty slush, tread marks
 const lane=canvasTex(256,1024,(d,w,h)=>{d.clearRect(0,0,w,h);for(const cx of[64,192]){for(let i=0;i<900;i++){const y=rnd(0,h),x=cx+rnd(-1,1)*rnd(0,30);d.fillStyle=`rgba(${rnd(60,90)|0},${rnd(58,80)|0},${rnd(55,70)|0},${rnd(.05,.2)})`;d.fillRect(x-rnd(2,8),y,rnd(4,16),rnd(2,10))}
   for(let y=0;y<h;y+=9){d.fillStyle='rgba(40,38,36,.16)';d.fillRect(cx-24,y,48,3)}}
  for(let i=0;i<300;i++){d.fillStyle=`rgba(70,64,58,${rnd(.03,.1)})`;d.beginPath();d.arc(rnd(0,w),rnd(0,h),rnd(3,14),0,7);d.fill()}});
 lane.wrapT=T.RepeatWrapping;lane.repeat.set(1,40);
 const ln=new T.Mesh(new T.PlaneGeometry(4,400),new T.MeshStandardMaterial({map:lane,transparent:true,roughness:.85,depthWrite:false}));ln.rotation.x=-Math.PI/2;ln.position.set(8.8,.006,-120);ln.receiveShadow=true;scene.add(ln);
 // trampled snow round the joint: boot prints, grinder dust, slag
 const tr=canvasTex(512,512,(d)=>{for(let i=0;i<2600;i++){const x=256+rnd(-1,1)*rnd(0,240),y=256+rnd(-1,1)*rnd(0,240),r=rnd(1,11);d.fillStyle=`rgba(${rnd(40,70)|0},${rnd(36,60)|0},${rnd(32,50)|0},${rnd(.05,.28)})`;d.beginPath();d.arc(x,y,r,0,7);d.fill()}
  for(let i=0;i<140;i++){d.save();d.translate(rnd(30,480),rnd(30,480));d.rotate(rnd(0,7));d.fillStyle=`rgba(55,52,50,${rnd(.12,.3)})`;d.beginPath();d.ellipse(0,0,5,12,0,0,7);d.fill();d.restore()}
  const gr=d.createRadialGradient(256,256,120,256,256,256);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,1)');d.globalCompositeOperation='destination-out';d.fillStyle=gr;d.fillRect(0,0,512,512)});
 for(const[x,z,s]of[[1.6,0,9],[5,.5,6],[7.5,2,5],[1.5,-9,6],[-2,-9,5]]){const t=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshStandardMaterial({map:tr,transparent:true,roughness:1,depthWrite:false}));t.rotation.x=-Math.PI/2;t.rotation.z=rnd(0,6);t.position.set(x,.008,z);t.receiveShadow=true;scene.add(t)}
 // spoil pile (frozen dirt, snow on top) along the far side, and the black spruce walls of the right-of-way
 const dirt=new T.MeshStandardMaterial({color:0x4a3f35,roughness:1}),k=new Kit(),ks=new Kit();
 for(let z=40;z>-170;z-=2.4){const sx=srnd(1.6,2.3),sy=srnd(.9,1.35),x=-10.5+srnd(-.3,.3),zz=z+srnd(-.5,.5),ry=srnd(-.3,.3);
  k.add('dirt',new T.SphereGeometry(1,12,8),V(x,-.2,zz),[0,ry,0],V(sx,sy*1.1,1.4));ks.add('snowcap',new T.SphereGeometry(1,12,5,0,Math.PI*2,0,Math.PI/3.2),V(x,-.18,zz),[0,ry,0],V(sx*1.03,sy*1.13,1.44))}
 M.dirt=dirt;M.snowcap=new T.MeshStandardMaterial({color:0xaab2bd,roughness:.95,map:tex('snow_soft',[2,2],true)});k.build(scene);ks.build(scene);
 // trees: instanced spruce (tall narrow stacked cones), dark, a little snow on the boughs
 const tg=T.BufferGeometryUtils.mergeBufferGeometries([0,1,2,3].map(i=>{const g=new T.ConeGeometry(1.25-i*.26,2.6-i*.3,7,1).toNonIndexed();g.translate(0,1.4+i*1.55,0);return g}).concat([new T.CylinderGeometry(.12,.15,1.5,5).toNonIndexed().translate(0,.75,0)]));
 const trees=new T.InstancedMesh(tg,new T.MeshStandardMaterial({color:0x1d2620,roughness:1}),900),m4=new T.Matrix4(),q=new T.Quaternion();let n=0;
 for(const side of[-1,1])for(let z=50;z>-200;z-=srnd(1.4,2.6))for(let row=0;row<3;row++){if(n>=900)break;const x=side*(side<0?17:15)+side*row*srnd(2.2,3.6)+srnd(-1,1),s=srnd(.8,1.6);
  q.setFromEuler(new T.Euler(0,srnd(0,6),0));m4.compose(V(x,0,z+srnd(-.8,.8)),q,V(s*srnd(.8,1.1),s*srnd(.9,1.5),s));trees.setMatrixAt(n++,m4)}
 trees.count=n;trees.receiveShadow=true;scene.add(trees)}
// ---------- snow fence: orange plastic mesh on steel T-posts, between the line and the spoil pile
function snowFence(){const t=canvasTex(64,64,(x)=>{x.fillStyle='#fff';for(let y=0;y<64;y+=21)x.fillRect(0,y,64,7);for(let i=0;i<64;i+=16)x.fillRect(i,0,5,64)},true);
 const len=150,x0=-7.4;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(len/.42,1.15/.36);
 const g=new T.PlaneGeometry(len,1.15,120,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i);P.setZ(i,Math.sin(x*1.3)*.06*((((x+75)/2.4)%1)*(1-(((x+75)/2.4)%1))*4))}g.computeVertexNormals();
 const fm=new T.Mesh(g,new T.MeshStandardMaterial({color:0xff5a14,map:t,alphaTest:.35,side:T.DoubleSide,roughness:.7}));fm.rotation.y=Math.PI/2;fm.position.set(x0,.66,-len/2+18);fm.castShadow=true;scene.add(fm);
 const k=new Kit();for(let z=18;z>18-len;z-=2.4){k.box('post',x0-.03,x0+.03,0,1.4,z-.02,z+.02);k.box('post',x0-.05,x0+.05,1.36,1.4,z-.03,z+.03)}k.build(scene)}
// ---------- the line: green FBE joints on timber skids, grey cutbacks, welds, end caps on the strung joints
function theLine(){const joints=[],caps=[];
 for(let z=JL*5;z>0;z-=JL)joints.push({z0:z,z1:z-JL,welded:true});// welded string behind you
 const ND=window.NEXT_DZ||0;joints.push({z0:-.002+ND,z1:-JL+ND,next:true});// the next joint, hanging from the sideboom (the play page can hold it back: NEXT_DZ)
 for(let z=-JL-.6+ND,i=0;z>-170;z-=JL+.6,i++)joints.push({z0:z,z1:z-JL,x:srnd(-.06,.06),strung:true});// strung out ahead, not yet welded
 const cg=new T.CylinderGeometry(PR,PR,JL-.2,40,1,true);cg.rotateX(Math.PI/2);
 const coat=new T.InstancedMesh(cg,M.coat,joints.length),bandG=new T.CylinderGeometry(PR+.0006,PR+.0006,.1,40,1,true);bandG.rotateX(Math.PI/2);
 const band=new T.InstancedMesh(bandG,M.cutback,joints.length*2),m4=new T.Matrix4(),one=V(1,1,1),q=new T.Quaternion();
 joints.forEach((j,i)=>{const x=j.x||0,zc=(j.z0+j.z1)/2;m4.compose(V(x,PY,zc),q,one);coat.setMatrixAt(i,m4);
  m4.compose(V(x,PY,j.z0-.05),q,one);band.setMatrixAt(i*2,m4);m4.compose(V(x,PY,j.z1+.05),q,one);band.setMatrixAt(i*2+1,m4);
  if(j.strung)caps.push(V(x,PY,j.z0+.005),V(x,PY,j.z1-.005))});
 coat.castShadow=coat.receiveShadow=band.castShadow=band.receiveShadow=true;scene.add(coat,band);
 // finished welds on the string: a grey cap with heat tint either side
 const wg=new T.TorusGeometry(PR+.002,.006,6,40),wm=new T.InstancedMesh(wg,M.weld,8);let w=0;for(let z=JL;z<=JL*5;z+=JL){m4.compose(V(0,PY,z),q,one);wm.setMatrixAt(w++,m4)}wm.count=w;scene.add(wm);
 // plastic end caps (tan) on joints that have not been lined up yet
 const capG=new T.CylinderGeometry(PR+.008,PR+.008,.05,24);capG.rotateX(Math.PI/2);const cm=new T.InstancedMesh(capG,M.cap,caps.length);caps.forEach((p,i)=>{m4.compose(p,q,one);cm.setMatrixAt(i,m4)});cm.castShadow=true;scene.add(cm);
 // skids: crossed 4x6 timbers, five layers, a sand bag on top; two stacks per joint about 2 m in from each end
 const stacks=[];for(const j of joints){if(j.next)continue;stacks.push([j.x||0,j.z0-2.1],[j.x||0,j.z1+2.1])}
 const tg=new T.BoxGeometry(1.2,.1,.14),tm=new T.InstancedMesh(tg,M.timber,stacks.length*10),bg=new T.CapsuleGeometry(.11,.3,3,8),bm=new T.InstancedMesh(bg,M.bag,stacks.length),e=new T.Euler();let ti=0;
 stacks.forEach(([x,z],si)=>{for(let l=0;l<5;l++)for(const o of[-.4,.4]){e.set(0,(l%2?0:Math.PI/2)+srnd(-.04,.04),0);q.setFromEuler(e);m4.compose(V(x+(l%2?0:o),.05+l*.1,z+(l%2?o:0)),q,one);tm.setMatrixAt(ti++,m4)}
  e.set(0,0,Math.PI/2);q.setFromEuler(e);m4.compose(V(x,.5+.055,z),q,V(1,1,.55));bm.setMatrixAt(si,m4)});
 q.identity();tm.castShadow=tm.receiveShadow=bm.castShadow=true;scene.add(tm,bm);
 window.LINE={coat,band,joints};// the play page swaps the string's open end for a bevel it can buff
 if(window.LOAD_LIVE){// the play page swings the next joint on the sideboom: take it out of the instances, give it its own meshes
  const i=joints.findIndex(j=>j.next),J=joints[i];m4.makeScale(0,0,0);coat.setMatrixAt(i,m4);band.setMatrixAt(i*2,m4);band.setMatrixAt(i*2+1,m4);coat.instanceMatrix.needsUpdate=band.instanceMatrix.needsUpdate=true;
  const NJ=new T.Group(),c=new T.Mesh(cg,M.coat),b1=new T.Mesh(bandG,M.cutback),b2=new T.Mesh(bandG,M.cutback);c.position.set(0,PY,(J.z0+J.z1)/2);b1.position.set(0,PY,J.z0-.05);b2.position.set(0,PY,J.z1+.05);
  const bore=new T.Mesh(new T.CylinderGeometry(PR-.0064,PR-.0064,.6,32,1,true),new T.MeshStandardMaterial({color:0x2a221c,roughness:.95,side:T.BackSide}));bore.geometry.rotateX(Math.PI/2);bore.position.set(0,PY,J.z0-.3);
  NJ.add(c,b1,b2,bore);NJ.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});scene.add(NJ);window.NEXTJ=NJ;window.NEXTJ_Z0=J.z0}
 if(window.OPEN_END){const i=joints.findIndex(j=>j.z1===0&&j.welded);m4.makeScale(0,0,0);band.setMatrixAt(i*2+1,m4);band.instanceMatrix.needsUpdate=true}}
// ---------- the hoarding: steel frame, orange poly tarps lit from inside, arc flicker coming through, a white roof tarp
function tarpTex(){return canvasTex(1024,512,(g,W,H)=>{g.fillStyle='#cf5418';g.fillRect(0,0,W,H);
 // loose folds: broad soft shading, pull wrinkles running down from the grommets, creases from being folded in the truck, tape patches
 for(let x=0;x<W;x+=2){const v=Math.sin(x*.013+.7)*.5+Math.sin(x*.041+1.3)*.3+Math.sin(x*.11)*.12;g.fillStyle=v>0?`rgba(255,190,140,${v*.1})`:`rgba(60,10,0,${-v*.22})`;g.fillRect(x,0,2,H)}
 for(let i=0;i<70;i++){const x=rnd(0,W),y=rnd(0,H*.4);g.strokeStyle=`rgba(70,15,0,${rnd(.06,.16)})`;g.lineWidth=rnd(2,7);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd(-40,40),y+rnd(40,90),x+rnd(-140,140),y+rnd(90,260));g.stroke()}
 for(const y of[H*.34,H*.67]){g.fillStyle='rgba(60,12,0,.2)';g.fillRect(0,y,W,3);g.fillStyle='rgba(255,200,150,.08)';g.fillRect(0,y+3,W,2)}
 for(const x of[W*.25,W*.5,W*.75]){g.fillStyle='rgba(60,12,0,.16)';g.fillRect(x,0,3,H)}
 g.fillStyle='rgba(120,35,5,.55)';g.fillRect(0,0,W,22);for(let x=30;x<W;x+=96){g.fillStyle='#8f7a45';g.beginPath();g.arc(x,11,7,0,7);g.fill();g.fillStyle='#2a1a10';g.beginPath();g.arc(x,11,3.5,0,7);g.fill()}
 const gd=g.createLinearGradient(0,H*.6,0,H);gd.addColorStop(0,'rgba(60,45,32,0)');gd.addColorStop(1,'rgba(60,45,32,.85)');g.fillStyle=gd;g.fillRect(0,H*.6,W,H*.4);
 for(let i=0;i<700;i++){g.fillStyle=`rgba(${rnd(45,75)|0},${rnd(36,55)|0},28,${rnd(.1,.45)})`;g.beginPath();g.arc(rnd(0,W),H-Math.pow(Math.random(),2)*H*.4,rnd(1,5),0,7);g.fill()}})}
// light coming through: brightest low down near the joint, frame posts and the crew inside throw soft shadows on the cloth
function glowTex(base,o={}){return canvasTex(512,256,(g,W,H)=>{g.drawImage(base.image,0,0,W,H);g.globalCompositeOperation='multiply';
 const u=o.hot??.5,gr=g.createRadialGradient(W*u,H*.75,6,W*u,H*.7,W*.75);gr.addColorStop(0,'#fff');gr.addColorStop(.2,'#d8d8d8');gr.addColorStop(.55,'#707070');gr.addColorStop(1,'#1c1c1c');g.fillStyle=gr;g.fillRect(0,0,W,H);
 const tv=g.createLinearGradient(0,0,0,H);tv.addColorStop(0,'#555');tv.addColorStop(.3,'#bbb');tv.addColorStop(1,'#fff');g.fillStyle=tv;g.fillRect(0,0,W,H);
 g.fillStyle='#000';g.filter='blur(3px)';for(const x of o.posts||[.015,.985])g.fillRect(W*x-4,0,8,H);g.fillRect(0,H*.04,W,6);
 g.filter='blur(9px)';g.fillStyle='rgba(0,0,0,.8)';for(const f of o.figures||[])drawFigure(g,W*f[0],H,f[1],f[2]);
 if(o.hole!=null){g.filter='blur(3px)';g.fillStyle='rgba(0,0,0,.92)';g.beginPath();g.arc(W*o.hole,H*(1-(PY-.14)/2.18),H*.08,0,7);g.fill()}
 g.filter='none';g.globalCompositeOperation='source-over'})}
function drawFigure(g,x,H,s,pose){// a soft body shadow: hard hat, shoulders, torso; pose 'crouch' or 'stand'
 const u=H/2.3*s;g.save();g.translate(x,H);if(pose==='crouch'){g.beginPath();g.ellipse(0,-1.05*u,.26*u,.36*u,.5,0,7);g.fill();g.beginPath();g.ellipse(.2*u,-1.45*u,.15*u,.16*u,0,0,7);g.fill();g.beginPath();g.ellipse(.12*u,-.55*u,.3*u,.3*u,0,0,7);g.fill()}
 else{g.beginPath();g.ellipse(0,-1.2*u,.25*u,.45*u,0,0,7);g.fill();g.fillRect(-.18*u,-.8*u,.36*u,.8*u);g.beginPath();g.ellipse(0,-1.78*u,.14*u,.15*u,0,0,7);g.fill();g.beginPath();g.ellipse(0,-1.87*u,.19*u,.06*u,0,0,7);g.fill()}
 g.restore()}
let TARPS=[],HOARD_L,ARC_SPR=[];
function hoarding(){const base=tarpTex(),X=1.45,Z=1.6,H=2.3,D0=-.3;// D0: the door flap on the side wall facing the travel lane is rolled up from z=D0 to the corner
 const mats=[];const tm=o=>{const m=new T.MeshStandardMaterial({map:base,normalMap:M.weaveN,roughness:.85,side:T.DoubleSide,emissive:0xffffff,emissiveMap:glowTex(base,o),emissiveIntensity:1});mats.push(m);return m};
 function tarp(w,h,pos,ry,mat,sag,ph=0){const g=new T.PlaneGeometry(w,h,28,16),P=g.attributes.position;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),b=1-Math.abs(2*x/w)**2;P.setZ(i,Math.sin(x*2.3+y*1.1+ph)*.035+Math.sin(x*7.3+y*.5+ph)*.014+sag*b*.12*(.5-y/h)+(y<-h*.4?.05*(-y/h-.4)*5*Math.sin(x*5+ph):0))}g.computeVertexNormals();
  const m=new T.Mesh(g,mat);m.position.copy(pos);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
 const hy=H/2+.07,th=H-.14;
 tarp(Z+D0,th,V(X,hy,(D0-Z)/2),Math.PI/2,tm({hot:.1,posts:[.98]}),.5,1);
 tarp(2*Z,th,V(-X,hy,0),-Math.PI/2,tm({hot:.5,figures:[[.55,1,'stand']]}),1,2);
 tarp(2*X,th,V(0,hy,Z),0,tm({hole:.5,figures:[[.3,1.05,'crouch']]}),.6,3);
 tarp(2*X,th,V(0,hy,-Z),Math.PI,tm({hole:.5}),.6,4);
 TARPS=mats;
 // the rolled-up door flap, tied with bungees
 const roll=new T.Mesh(new T.CylinderGeometry(.09,.09,Z-D0,14),mats[0]);roll.rotation.x=Math.PI/2;roll.position.set(X+.06,H-.18,(Z+D0)/2);roll.castShadow=true;scene.add(roll);
 // frame, roof tarp sagging between the rafters, snow on the roof
 const k=new Kit();for(const x of[-X,X])for(const z of[-Z,Z])k.box('frame',x-.025,x+.025,0,H+.05,z-.025,z+.025);
 for(const z of[-Z,Z])k.box('frame',-X,X,H,H+.05,z-.025,z+.025);for(const x of[-X,X])k.box('frame',x-.025,x+.025,H,H+.05,-Z,Z);
 for(const d of[.25,.75]){const z=lerp(D0,Z,d);k.rod('black',V(X+.06,H-.06,z),V(X+.07,H-.28,z),.008,4)}k.build(scene);
 const rg=new T.ConeGeometry(Math.hypot(X,Z)*1.05,.6,4,3,true);rg.rotateY(Math.PI/4);rg.scale(X/Z,1,1);const rp=rg.attributes.position;for(let i=0;i<rp.count;i++){rp.setY(i,rp.getY(i)+Math.sin(rp.getX(i)*4)*.015)}rg.computeVertexNormals();
 const roof=new T.Mesh(rg,new T.MeshStandardMaterial({color:0x6a6e70,roughness:.9,side:T.DoubleSide,emissive:0xffc89a,emissiveIntensity:.05}));roof.position.y=H+.32;roof.castShadow=true;roof.receiveShadow=true;scene.add(roof);
 const sn=new T.Mesh(rg.clone(),M.snowcap);sn.scale.set(1.01,.5,1.01);sn.position.y=H+.47;scene.add(sn);
 // snow shovelled against the skirts to hold the heat in (not across the door)
 const bk=new Kit();const berm=(x0,z0,x1,z1,ox,oz)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.3);for(let i=0;i<=n;i++){const t=i/n;bk.add('snowcap',new T.SphereGeometry(.26,10,6),V(lerp(x0,x1,t)+ox,-.02,lerp(z0,z1,t)+oz),[0,srnd(0,3),0],V(srnd(.9,1.3),srnd(.45,.75),srnd(.8,1.1)))}};
 berm(X,-Z,X,D0,.12,0);berm(-X,-Z,-X,Z,-.12,0);berm(-X,-Z,X,-Z,0,-.12);berm(-X,Z,X,Z,0,.12);bk.build(scene);
 // the arc: a tiny white-blue star at the joint (seen through the door), the warm heater-and-lamp glow, and the flicker
 HOARD_L=new T.PointLight(0xff9a50,30,14,2);HOARD_L.position.set(.5,.9,.2);scene.add(HOARD_L);
 ARC_SPR=[glowSprite([20,20,24],.1,V(-.04,PY+.16,0)),glowSprite([1.6,1.9,3],1.3,V(-.04,PY+.16,0))];
 const lamp=glowSprite([3,2.6,2],.35,V(-.9,2.15,-1.2));// work light hanging off the back rail
 const hk=new Kit();hk.box('heater',-3.2,-2.1,.15,.95,1.2,2.0).box('dark',-3.25,-2.05,.0,.15,1.15,2.05).cylY('dark',.07,.5,-2.3,1.2,1.4);
 const curve=new T.CatmullRomCurve3([V(-2.1,.55,1.6),V(-1.8,.4,1.7),V(-1.55,.25,1.2),V(-1.4,.25,.9)]);hk.add('duct',new T.TubeGeometry(curve,20,.15,10));hk.build(scene);
 // a propane bottle against the wall, a rod can and a bucket of stubs by the door
 const pk=new Kit();pk.cylY('bottle',.19,1.0,1.85,.5,-.9,16).cylY('valve',.09,.14,1.85,1.06,-.9,10).cylY('rodcan',.05,.5,1.0,.25,2.05,10).cylY('bucket',.15,.36,1.25,.18,2.15,14,.17);pk.build(scene)}
// ---------- Griff's rig: red one-ton crew cab dually, pickup box, red engine-drive welder, lead reels, headache rack with work lights and a strobe
let RIG,STROBE_S,STROBE_L,VAPOUR=[],RIG_STACK;
function rig(){const g=new T.Group(),k=new Kit();
 // body: hood and cab as one extruded side profile, front wheel arch cut out; local x forward (front at +x), z across
 const fa=arc(5.77,.42,.52,Math.PI,0,10);
 const cab=[[2.74,.52],...fa.map(p=>[p[0],Math.max(p[1],.52)]),[6.62,.52],[6.70,.64],[6.71,1.22],[6.64,1.31],[4.6,1.36],[4.42,1.41],[3.62,1.98],[2.86,2.0],[2.76,1.97],[2.74,1.45]];
 k.add('paint',extrudeSide(cab,1.98,.035));
 // box sides with the dually fender flares
 const ra=arc(1.42,.42,.56,Math.PI,0,10);
 for(const sd of[-1,1]){const side=[[.04,.62],...ra.map(p=>[p[0],Math.max(p[1],.62)]),[1.98,.62],[2.66,.62],[2.66,1.42],[.04,1.42]];
  k.add('paint',extrudeSide(side,.06,.012),V(0,0,sd*.96));
  k.add('paint',extrudeSide([...arc(1.42,.42,.68,Math.PI*.97,Math.PI*.03,14),...arc(1.42,.42,.56,Math.PI*.03,Math.PI*.97,14)],.24,.02),V(0,0,sd*1.1))}
 k.box('paint',2.6,2.66,.62,1.42,-.96,.96).box('paint',.0,.06,.66,1.40,-.98,.98).box('dark',.0,.07,.62,.66,-.98,.98);// front wall, tailgate
 k.box('bed',.06,2.6,.92,.96,-.94,.94);
 k.box('black',-.012,.0,1.22,1.28,-.12,.12).box('dark',-.008,.0,1.33,1.345,-.95,.95).box('dark',-.008,.0,.8,.81,-.95,.95);
 k.box('plate',-.15,-.14,.5,.62,-.16,.16).box('black',-.32,-.12,.5,.56,-.3,.3);
 for(const sd of[-1,1])k.box('black',.02,2.64,1.42,1.46,sd*.9-.07,sd*.9+.07);
 // frame, bumpers, grille, running boards, mud flaps, hitch
 k.box('black',.4,6.5,.42,.56,-.48,.48).box('chrome',-.14,.04,.42,.62,-1.0,1.0).box('black',-.32,-.12,.44,.52,-.06,.06);
 k.box('chrome',6.70,6.90,.42,.72,-1.02,1.02).box('chrome',6.71,6.77,.78,1.24,-.64,.64).box('grille',6.75,6.79,.82,1.2,-.58,.58);
 for(let i=0;i<4;i++)k.box('chrome',6.77,6.8,.86+i*.095,.88+i*.095,-.58,.58);
 for(const sd of[-1,1]){k.box('black',2.86,5.1,.4,.46,sd>0?.98:-1.18,sd>0?1.18:-.98);k.box('black',.44,.47,.16,.6,sd>0?.84:-1.2,sd>0?1.2:-.84);
  // tow mirrors on arms, door handles, door seams
  k.box('black',4.22,4.36,1.38,1.86,sd*1.33-.05,sd*1.33+.05).box('black',4.27,4.31,1.5,1.54,sd>0?1.0:-1.3,sd>0?1.3:-1.0);
  for(const x of[3.95,3.0])k.box('chrome',x-.08,x,1.33,1.36,sd>0?1.0:-1.04,sd>0?1.04:-1.0);
  for(const x of[4.44,3.2,2.78])k.box('dark',x-.006,x+.006,.6,1.4,sd>0?1.0:-1.032,sd>0?1.032:-1.0)}
 // glass: windshield, side windows, back window
 const glassQ=(a,b,c,d)=>{const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));gg.computeVertexNormals();return gg};
 k.add('glass',glassQ([4.456,1.462,.88],[4.456,1.462,-.88],[3.656,2.027,-.86],[3.656,2.027,.86]));
 for(const sd of[-1,1]){const z=sd*1.031,w=[[4.36,1.43],[3.64,1.95],[3.22,1.95],[3.22,1.43],[3.16,1.43],[3.16,1.95],[2.88,1.93],[2.86,1.43]];
  const qa=glassQ([w[0][0],w[0][1],z],[w[1][0],w[1][1],z],[w[2][0],w[2][1],z],[w[3][0],w[3][1],z]),qb=glassQ([w[4][0],w[4][1],z],[w[5][0],w[5][1],z],[w[6][0],w[6][1],z],[w[7][0],w[7][1],z]);
  k.add('glass',qa).add('glass',qb)}
 k.add('glass',glassQ([2.70,1.5,-.7],[2.70,1.5,.7],[2.70,1.9,.7],[2.70,1.9,-.7]));
 // wheels: singles at the front, duals at the back, polished rims
 for(const sd of[-1,1]){k.cylZ('tire',.41,.27,5.77,.41,sd*.86,22).cylZ('chrome',.26,.02,5.77,.41,sd*1.0,18).cylZ('dark',.08,.03,5.77,.41,sd*1.01,8);
  k.cylZ('tire',.41,.25,1.42,.41,sd*.72,22).cylZ('tire',.41,.25,1.42,.41,sd*.99,22).cylZ('chrome',.27,.03,1.42,.41,sd*1.12,18).cylZ('chrome',.1,.06,1.42,.41,sd*1.15,10)}
 // lights: headlights, amber turn, tail lamps, five amber roof lights
 for(const sd of[-1,1]){k.box('head',6.72,6.76,1.04,1.24,sd>0?.66:-.97,sd>0?.97:-.66).box('amber',6.72,6.76,.9,1.0,sd>0?.7:-.95,sd>0?.95:-.7);
  k.box('tail',-.01,.03,.98,1.38,sd>0?.86:-.97,sd>0?.97:-.86)}
 for(let i=-2;i<=2;i++)k.box('amber',3.58,3.64,1.99,2.03,i*.17-.04,i*.17+.04);
 // snow on the roof and hood, salt grime up the sides comes from the paint texture
 k.box('snow',2.86,3.6,2.0,2.06,-.9,.9).box('snow',4.6,6.55,1.38,1.41,-.86,.86);
 // headache rack: black posts, mesh, two work lights facing back, the amber strobe on top
 for(const z of[-.98,.98])k.box('black',2.5,2.56,.96,2.2,z-.03,z+.03);k.box('black',2.5,2.56,2.14,2.2,-1.0,1.0).box('mesh',2.52,2.54,1.0,2.14,-.95,.95);
 for(const z of[-.45,.45]){k.box('black',2.42,2.6,2.2,2.36,z-.1,z+.1).box('lamp',2.41,2.42,2.22,2.34,z-.085,z+.085)}
 k.cylY('black',.07,.06,2.53,2.23,0,12).cylY('strobe',.06,.12,2.53,2.32,0,12);
 // the welder: red box along the driver's side, louvred doors, panel at the back end, upright exhaust with a rain cap
 const wx0=.22,wx1=1.92,wz0=-.9,wz1=-.3,wy0=.96,wy1=2.02;
 k.box('welder',wx0,wx1,wy0+.08,wy1,wz0,wz1).box('black',wx0+.05,wx1-.05,wy0,wy0+.08,wz0+.05,wz1-.05);
 for(let i=0;i<7;i++)for(const z of[wz0-.004,wz1+.004])k.box('louvre',.5+i*.12,.56+i*.12,1.3,1.82,z-.003,z+.003);
 k.box('panel',wx0-.01,wx0,1.2,1.85,wz0+.06,wz1-.06);for(const[y,z]of[[1.68,-.75],[1.68,-.47],[1.42,-.6]])k.add('gauge',new T.CylinderGeometry(.045,.045,.012,14),V(wx0-.012,y,z),[0,0,Math.PI/2]);
 k.box('pilot',wx0-.016,wx0-.008,1.3,1.33,-.42,-.38);
 k.cylY('black',.045,.55,1.75,wy1+.27,-.75,10).box('black',1.71,1.8,wy1+.54,wy1+.56,-.8,-.7,[0,0,.3]);k.box('dark',.9,1.1,wy1,wy1+.08,-.62,-.58);
 k.box('snow',wx0+.02,wx1-.02,wy1,wy1+.035,wz0+.02,wz1-.02);
 // two lead reels on the passenger side, axles across the truck, black leads wound on, red flanges
 for(const x of[.75,1.55]){const y=1.42;for(const d of[-.17,.17])k.cylZ('reel',.4,.025,x,y,.5+d,26);k.cylZ('lead',.3,.32,x,y,.5,20);k.cylZ('dark',.035,.5,x,y,.5,8);
  for(const d of[-.2,.2])for(const sx of[-1,1])k.box('dark',x-.02,x+.02,.96,1.44,.5+d-.02,.5+d+.02,[0,0,sx*.32])}
 // buggy whip with a flag at the back corner
 k.rod('black',V(.15,1.42,.94),V(.15,3.9,.94),.014).add('flag',new T.PlaneGeometry(.3,.2),V(.3,3.72,.94));
 // TOP GUNN on the front doors
 const door=new T.MeshStandardMaterial({map:(window.TOPGUNN?TOPGUNN.tex(512):canvasTex(512,160,(d,w,h)=>{d.clearRect(0,0,w,h);d.fillStyle='rgba(245,245,240,.95)';d.font='italic 900 92px Arial Black,Arial,sans-serif';d.textAlign='center';d.fillText('TOP GUNN',w/2,96);d.font='700 40px Arial,sans-serif';d.fillText('WELDING LTD.',w/2,146)})),transparent:true,roughness:.4,depthWrite:false});
 for(const sd of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(.7,window.TOPGUNN?.28:.23),door);p.position.set(3.86,1.06,sd*1.034);if(sd<0)p.rotation.y=Math.PI;g.add(p)}
 k.build(g);
 // the rig sits on the travel lane, nose down the line, a few metres off the joint
 const RP=(QS.get('rig')||'8.6,-2.6,93').split(',').map(Number);g.position.set(RP[0],0,RP[1]);g.rotation.y=RP[2]*Math.PI/180;scene.add(g);g.updateMatrixWorld(true);RIG=g;
 const W=(x,y,z)=>V(x,y,z).applyMatrix4(g.matrixWorld);
 // lights: rack work lights (one spot, no shadow) over the box and the snow behind; strobe; headlights pushing into the fog
 const wl=new T.SpotLight(0xfff0d8,70,26,.75,.55,2);wl.position.copy(W(2.38,2.3,0));wl.target.position.copy(W(-4,0,-.4));scene.add(wl,wl.target);
 for(const z of[-.45,.45])glowSprite([2.6,2.4,2.1],.6,W(2.38,2.28,z));
 STROBE_S=glowSprite([6,3,.5],1.3,W(2.53,2.34,0));STROBE_L=new T.PointLight(0xffa020,0,18,2);STROBE_L.position.copy(W(2.53,2.6,0));scene.add(STROBE_L);
 for(const z of[-.82,.82]){glowSprite([3.5,3.5,3.8],1.1,W(6.8,1.14,z));glowSprite([1.4,.15,.1],.55,W(-.03,1.18,z*1.13))}
 const hl=new T.SpotLight(0xe8eeff,60,40,.42,.5,2);hl.position.copy(W(6.9,1.1,0));hl.target.position.copy(W(30,0,.4));scene.add(hl,hl.target);
 beam(W(6.9,1.14,-.82),W(22,-.2,-1.5),.12,2.2,[.10,.10,.12]);beam(W(6.9,1.14,.82),W(22,-.2,1.5),.12,2.2,[.10,.10,.12]);
 // exhaust vapour off the welder stack
 RIG_STACK=W(1.75,2.58,-.75);const vm=softSprite('rgba(220,224,232,.6)','rgba(220,224,232,0)');
 for(let i=0;i<14;i++){const s=new T.Sprite(new T.SpriteMaterial({map:vm,transparent:true,depthWrite:false,opacity:0,color:0xb8bcc4}));s.userData={l:i/14*3.5};scene.add(s);VAPOUR.push(s)}
 // leads: off the reels, over the tailgate, across the snow to the hoarding; ground lead to the pipe
 const a=W(-.02,1.35,.42),b=W(-.02,1.32,.6);const lm=M.lead;
 scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([W(.75,1.12,.42),a,V(a.x-.1,.05,a.z+.6),V(6.2,.03,-.2),V(3.5,.03,1.2),V(1.9,.03,.6),V(1.0,.3,.6)]),60,.018,6),lm));
 scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([W(1.55,1.12,.6),b,V(b.x-.2,.05,b.z+.9),V(6.6,.03,-1.4),V(4.2,.03,-1.6),V(1.8,.03,-2.3),V(.6,.04,-1.9),V(.18,PY,-1.85)]),60,.018,6),lm))}
// light shaft in the ice fog: an additive cone, bright at the lamp, fading along its length and at its edges
function beam(from,to,r0,r1,rgb){const L=from.distanceTo(to),g=new T.CylinderGeometry(r0,r1,L,24,8,true);g.translate(0,-L/2,0);
 const m=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(...rgb)},L:{value:L}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'varying float t;varying vec3 vN,vV;uniform float L;void main(){t=-position.y/L;vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying float t;varying vec3 vN,vV;uniform vec3 c;void main(){float e=abs(dot(vN,vV));float a=pow(1.-t,1.6)*pow(e,1.5);gl_FragColor=vec4(c*a,1.);}'});
 const b=new T.Mesh(g,m);b.position.copy(from);b.quaternion.setFromUnitVectors(V(0,-1,0),to.clone().sub(from).normalize());b.frustumCulled=false;scene.add(b);return b}
// ---------- sideboom: tracks, yellow body, engine hood, cab at the back, counterweight out on its arms, lattice A-frame boom, hook block, nylon sling
function sideboom(){const g=new T.Group(),k=new Kit(),Y=0xe8b00f;
 // local: x along the tracks (front +x), boom on +z (toward the pipe), counterweight on -z
 for(const z of[-1.05,1.05]){k.box('track',-1.9,1.9,.1,.82,z-.32,z+.32);for(const x of[-1.9,1.9])k.cylZ('track',.36,.64,x,.46,z,16);
  for(const x of[-1.2,-.4,.4,1.2])k.cylZ('dark',.2,.66,x,.26,z,10);k.box('yellow',-1.7,1.7,.82,.9,z-.34,z+.34)}
 k.box('yellow',-1.8,1.8,.82,1.55,-.85,.85).box('yellow',-.1,2.05,1.55,2.3,-.6,.6).box('grille',2.04,2.08,1.62,2.24,-.5,.5);
 k.box('yellow',-1.75,-.15,1.55,1.75,-.9,.9).cylY('black',.06,.75,1.2,2.65,-.3,8);
 // cab: posts, roof, glass
 for(const x of[-1.7,-.25])for(const z of[-.72,.72])k.box('yellow',x-.04,x+.04,1.75,3.0,z-.04,z+.04);
 k.box('yellow',-1.78,-.17,2.98,3.06,-.8,.8).box('glass',-1.68,-.27,1.85,2.95,-.7,.7);k.box('snow',-1.76,-.19,3.06,3.11,-.78,.78).box('snow',-.05,2.0,2.3,2.34,-.56,.56);
 // counterweight: slabs on arms, pushed out on the far side
 for(let i=0;i<5;i++)k.box(i%2?'cw2':'yellow',-1.3,1.3,.85+i*.34,1.15+i*.34,-1.95,-1.6);
 for(const x of[-1,1])k.rod('yellow',V(x,1.0,-.85),V(x,1.4,-1.62),.06);
 // boom: two lattice legs from low hinges on the pipe side up to a tip over the pipe, braced
 const H=+QS.get('boomh')||5.6,reach=3.9,tip=V(.0,H,reach),h0=V(-1.35,.95,1.2),h1=V(1.35,.95,1.2);
 for(const h of[h0,h1]){k.rod('yellow',h,tip,.1,8);k.rod('yellow',h.clone().add(V(0,.0,.3)),tip,.07,6)}
 for(let i=1;i<9;i++){const f=i/9,a=h0.clone().lerp(tip,f),b=h1.clone().lerp(tip,f),a2=h0.clone().add(V(0,0,.3)).lerp(tip,f),b2=h1.clone().add(V(0,0,.3)).lerp(tip,f);k.rod('yellow',a,b,.025,5);k.rod('yellow',a,a2,.02,4);k.rod('yellow',b,b2,.02,4);
  if(i<8){const n=h1.clone().lerp(tip,(i+1)/9);k.rod('yellow',a,n,.02,4)}}
 k.box('yellow',-.12,.12,H-.25,H+.12,reach-.15,reach+.15);
 // winch drums and boom hoist lines back to the A-frame mast on the machine
 k.cylZ('black',.18,.6,.5,1.75,-.3,14).cylZ('black',.18,.6,-.2,1.75,-.3,14);
 const mast=V(.1,3.3,-.6);k.rod('yellow',V(-.6,1.6,-.7),mast,.05).rod('yellow',V(.8,1.6,-.7),mast,.05);
 for(const d of[-.04,.04])k.rod('cable',mast.clone().add(V(d,0,0)),tip.clone().add(V(d,.05,0)),.011,4);
 // load lines down to the hook block, then a nylon basket sling round the pipe
 const hookY=PY+1.25,hook=V(0,hookY,reach);for(const d of[-.06,.06])k.rod('cable',tip.clone().add(V(d,-.1,0)),hook.clone().add(V(d,.25,0)),.01,4);
 k.box('yellow',-.16,.16,hookY+.05,hookY+.42,reach-.1,reach+.1).box('black',-.05,.05,hookY-.1,hookY+.05,reach-.03,reach+.03);
 k.build(g);
 const SBS=QS.get('sbs')==='near'?1:-1;g.position.set(SBS*reach,0,SZ);g.rotation.y=-SBS*Math.PI/2;scene.add(g);g.updateMatrixWorld(true);
 // sling: flat strap from the hook, down round the bottom of the pipe and back up (in world space)
 const sz=SZ;
 const strap=(dz)=>{const pts=[V(-.03,hookY-.1,sz+dz),V(-(PR+.012)*.98,PY+.35,sz+dz)];for(let i=0;i<=16;i++){const a=Math.PI+(i/16)*Math.PI;pts.push(V(Math.cos(a)*(PR+.012),PY+Math.sin(a)*(PR+.012),sz+dz))}pts.push(V((PR+.012)*.98,PY+.35,sz+dz),V(.03,hookY-.1,sz+dz));
  const c=new T.CatmullRomCurve3(pts);const sh=new T.Shape();sh.moveTo(-.006,-.045);sh.lineTo(.006,-.045);sh.lineTo(.006,.045);sh.lineTo(-.006,.045);
  const m=new T.Mesh(new T.ExtrudeGeometry(sh,{steps:80,extrudePath:c,bevelEnabled:false}),M.sling);m.castShadow=true;scene.add(m)};
 strap(-.15);strap(.15);
 // two work lights on the cab roof, aimed at the sling
 for(const x of[-.5,.5])glowSprite([2.4,2.2,1.9],.6,g.localToWorld(V(-.3,3.0,x)));
 BEACON=glowSprite([5,2.2,.3],.7,g.localToWorld(V(-1.0,3.2,-.5)));
 const sl=new T.SpotLight(0xfff0d8,160,30,.75,.6,2);sl.position.copy(g.localToWorld(V(-.3,3.1,0)));sl.target.position.set(0,PY,SZ-4);scene.add(sl,sl.target)}
// ---------- light tower: trailer, genset, outriggers, mast, four lamps aimed at the joint; one shadowed spot throws the pool
let TOWER,BEACON;
function lightTower(){const g=new T.Group(),k=new Kit();
 k.box('tower',-.55,.55,.55,1.5,-.75,.75).box('dark',-.6,.6,.38,.55,-.9,.9).box('dark',-.04,.04,.4,.46,.9,2.0);
 for(const x of[-.65,.65])k.cylZ('tire',.28,.18,x,.28,0,12),k.rod('dark',V(x*.9,.5,0),V(x*2.2,.03,0),.04);
 for(const z of[-.85,.85])k.rod('dark',V(0,.5,z),V(0,.03,z*1.8),.04);
 k.cylY('mast',.07,5.4,0,4.1,-.5,10,.055).box('mast',-.95,.95,6.75,6.83,-.54,-.46);
 const lamps=[];for(const[x,y]of[[-.66,7.1],[-.22,7.1],[.22,7.1],[.66,7.1]]){k.add('dark',new T.BoxGeometry(.4,.32,.16),V(x,y,-.62),[-.5,0,0]);k.add('lamp',new T.PlaneGeometry(.33,.25),V(x,y-.04,-.71),[Math.PI-.5,0,0]);lamps.push(V(x,y-.06,-.74))}
 k.rod('mast',V(0,6.8,-.5),V(0,7.1,-.6),.04);
 k.box('snow',-.53,.53,1.5,1.55,-.73,.73);k.build(g);
 g.position.set(-6.4,0,-5);g.lookAt(V(0,0,-2.5));g.rotateY(Math.PI);scene.add(g);g.updateMatrixWorld(true);TOWER=g;
 const lw=lamps.map(p=>p.clone().applyMatrix4(g.matrixWorld));
 for(const p of lw){dayOff(glowSprite([7,6.6,5.8],.85,p));dayOff(glowSprite([1.2,1.1,.95],3.2,p));glare([1.1,1.05,.95],7,p)}
 const c=lw.reduce((a,b)=>a.add(b),V(0,0,0)).multiplyScalar(.25);dayOff(glowSprite([.3,.29,.27],9,c));dayOff(glowSprite([.12,.115,.11],24,c));
 const sp=new T.SpotLight(0xfff0dc,DAY?0:+(QS.get('tower')||2000),50,.62,.55,2);sp.position.copy(c);sp.target.position.set(1.2,0,-1.5);sp.castShadow=!DAY;/* by day the sun throws the shadows */sp.shadow.mapSize.set(1024,1024);sp.shadow.bias=-.0004;sp.shadow.camera.near=2;sp.shadow.camera.far=40;sp.shadow.radius=2;scene.add(sp,sp.target);
 for(const p of lw)dayOff(beam(p,p.clone().lerp(V(1.2,0,-1.5),1.15),.14,3.0,[.085,.08,.075]))}
// ---------- the rest of the spread down the line: other crews' shacks, light towers and trucks glowing through the fog
const POOL=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.55)');gr.addColorStop(.7,'rgba(255,255,255,.15)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)},false);
function pool(x,z,r,rgb,len){const m=new T.Mesh(new T.PlaneGeometry(r*2,len||r*2),new T.MeshBasicMaterial({map:POOL,color:new T.Color(...rgb),blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.02,z);scene.add(m);return m}
function farRig(){if(DAY)return;const G=(...a)=>glowSprite(...a);
 M.rigLit=new T.MeshBasicMaterial({color:new T.Color(.2,.21,.22),fog:false});M.rigBase=new T.MeshBasicMaterial({color:new T.Color(.07,.075,.08),fog:false});M.rigShack=new T.MeshBasicMaterial({color:new T.Color(.07,.16,.05),fog:false});
 const X=-11,Z=112,H=32,k=new Kit();/* straight down the right-of-way past the end of the bush, where nothing hides it */
 for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])k.rod('rigLit',V(X+a*2,6,Z+b*2),V(X+a*.5,H,Z+b*.5),.14,4);/* the derrick's four legs */
 for(let y=9;y<H;y+=3.5){const f=1-(y-6)/(H-6)*.75,w=2*f;k.rod('rigLit',V(X-w,y,Z-w),V(X+w,y,Z-w),.07,3).rod('rigLit',V(X+w,y,Z-w),V(X+w,y,Z+w),.07,3).rod('rigLit',V(X-w,y,Z-w),V(X+w,y+3.5,Z-w*.95),.05,3)}
 k.box('rigLit',X-.8,X+.8,H,H+1.8,Z-.8,Z+.8).box('rigBase',X-5,X+5,0,6,Z-5,Z+5).box('rigShack',X+6,X+14,0,3.2,Z-4,Z+1).box('rigShack',X-15,X-6,0,3.5,Z-2,Z+3).box('rigBase',X+6,X+9,3.2,5,Z-4,Z-1);
 k.build(scene,false);
 for(let y=10;y<H;y+=6)G([2.4,2.3,2.1],1.2,V(X+1.6,y,Z-1.6));G([3,.5,.35],1.1,V(X,H+2.3,Z));/* lights up the derrick, the red beacon on top */
 for(const[a,b,h]of[[-7,-7,10],[7,-6,9],[-6,7,9],[8,6,10],[0,-9,6]]){const q=V(X+a,h,Z+b);G([7,6.8,6],1.6,q);G([1.1,1.06,.96],16,q);glare([2.2,2.1,1.9],24,q)}/* floodlights round the floor */
 for(let i=0;i<5;i++){const q=V(X+24+i*9,9,Z+10-i*3);G([6,5.4,4.2],1.3,q);G([.5,.45,.36],10,q);glare([1.2,1.05,.8],14,q)}/* the lease's light posts */
}
function farCrews(){const G=(...a)=>dayOff(glowSprite(...a)),pool_=(...a)=>dayOff(pool(...a));
 {const k=new Kit(),z=-31;k.cylY('mast',.06,6.4,-5.5,3.2,z,8).box('tower',-6.1,-4.9,.4,1.4,z-.6,z+.6).box('dark',-6.5,-4.5,7.1,7.5,z-.1,z+.1);k.build(scene);
  for(const dx of[-.6,-.2,.2,.6])G([5,4.7,4],.7,V(-5.5+dx,7.2,z+.15));G([.5,.47,.42],6,V(-5.5,7.2,z));pool_(-1.5,z,10,[.3,.28,.25]);pool_(-.5,-26,4.5,[.16,.15,.14],34)}for(const[z,s]of[[-64,1],[-118,.75]]){
  const sh=new T.Mesh(new T.BoxGeometry(2.8,2.3,3.2),DAY?new T.MeshStandardMaterial({color:0xb8460f,roughness:.8}):new T.MeshBasicMaterial({color:new T.Color(3*s,1.1*s,.3*s)}));/* lit from inside at night, plain orange tarp by day */sh.position.set(0,1.15,z);scene.add(sh);
  G([2.2*s,.8*s,.22*s],9,V(0,1.2,z));pool_(-1,z+3,7,[.2*s,.19*s,.17*s],34);pool_(0,z,5,[.22*s,.09*s,.03*s]);
  for(const[x,y]of[[-6,7.5],[-5.5,7.5],[-6,7.9],[-5.5,7.9]])G([5*s,4.7*s,4*s],1.0,V(x,y,z+5));G([.7*s,.65*s,.55*s],14,V(-5.8,7.6,z+5));
  G([3*s,1.4*s,.25*s],1.1,V(5,2.2,z+3));G([2.4*s,2.4*s,2.6*s],1.4,V(4.4,1.0,z-2));G([2.4*s,2.4*s,2.6*s],1.4,V(5.9,1.0,z-2))}
 // a sideboom work light and a pickup idling part way down
 G([2,1.9,1.7],1.0,V(-3.5,3,-34));G([1.2,.12,.08],.7,V(4.6,1.0,-28));G([1.2,.12,.08],.7,V(5.9,1.0,-28))}
// ---------- crew: CC0 bodies in FR coveralls with reflective tape, hard hats
const CREW=[];
function dress(src,c){src.traverse(o=>{if(!o.isSkinnedMesh)return;o.geometry=o.geometry.clone();const g=o.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,BN=o.skeleton.bones;
  if(P.count<3000){o.material=new T.MeshStandardMaterial({color:0x2a2420});return}
  o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),H=bb.max.y-bb.min.y,v=new T.Vector3(),col=new Float32Array(P.count*3);
  const C={cov:new T.Color(c.cov),glv:new T.Color(c.glove||0xb08850),boot:new T.Color(0x1e1c1a),tape:new T.Color(4,4,3.8),skin:new T.Color(1,1,1)};
  for(let i=0;i<P.count;i++){let bi=0,bw=-1;for(let q=0;q<4;q++){const w=SW['get'+'XYZW'[q]](i);if(w>bw){bw=w;bi=SI['get'+'XYZW'[q]](i)}}
   const n=BN[bi].name;v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);const h=(v.y-bb.min.y)/H,ax=Math.abs(v.x);let cc;
   if(/Head|neck/.test(n))cc=c.balaclava?new T.Color(c.balaclava):C.skin;else if(/hand|index|middle|ring|pinky|thumb/.test(n))cc=C.glv;else if(/foot|ball/.test(n)||h<.085)cc=C.boot;
   else{cc=C.cov;if(Math.abs(h-.3)<.014||Math.abs(h-.22)<.014||(Math.abs(h-.66)<.012)||(ax>.2&&Math.abs(h-.62)<.012))cc=C.tape}
   col[i*3]=cc.r;col[i*3+1]=cc.g;col[i*3+2]=cc.b}
  g.setAttribute('color',new T.BufferAttribute(col,3));const bm=o.material;
  o.material=new T.MeshStandardMaterial({map:bm.map,vertexColors:true,roughness:.9,metalness:0});
  o.material.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float puff=1.-step(length(color.rgb-vec3(1.)),.001);transformed+=normalize(objectNormal)*.02*puff;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=max(vColor.rgb-vec3(1.),vec3(0.))*.06;')};// reflective tape catches the light
  o.castShadow=true;o.frustumCulled=false})}
function hardHat(colr){const g=new T.Group(),m=new T.MeshStandardMaterial({color:colr,roughness:.35});
 const d=new T.Mesh(new T.SphereGeometry(.125,20,10,0,Math.PI*2,0,Math.PI/2),m);d.scale.set(1,.85,1.12);g.add(d);
 const b=new T.Mesh(new T.CylinderGeometry(.15,.155,.012,24),m);b.scale.set(1,1,1.2);b.position.set(0,.005,.02);g.add(b);
 const r=new T.Mesh(new T.CylinderGeometry(.127,.127,.06,20,1,true),new T.MeshStandardMaterial({color:0x111111,roughness:.8,side:T.DoubleSide}));r.position.y=-.03;r.scale.set(1,1,1.12);g.add(r);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);return g}
async function crew(){if(!window.CREW_GLB)return;
 const bin=Uint8Array.from(atob(window.CREW_GLB),c=>c.charCodeAt(0)).buffer;
 const[body,anims]=await Promise.all([new Promise((res,rej)=>new T.GLTFLoader().parse(bin,'',res,rej)),new Promise((res,rej)=>new T.GLTFLoader().load(A+'anims.glb',res,undefined,rej))]);
 const clip=n=>anims.animations.find(a=>a.name===n);
 const who=[// x,z, facing (radians, 0 = +z), clip, time, coverall colour, hat
  {p:[2.05,2.75],ry:-2.4,clip:'Idle_Loop',t:.4,cov:0xb8480f,hat:0xf2f2ee},// helper outside the hoarding door, orange coveralls
  {p:[1.4,-8.6],ry:-1.75,clip:'Idle_Talking_Loop',t:1.1,cov:0x1d2a44,hat:0xf2c40f},// spotter at the sling, signalling the sideboom
  {p:[7.35,-.5],ry:Math.PI+.1,clip:'Walk_Loop',t:.35,cov:0x2b3a52,hat:0xf2f2ee},// the hot pass helper walking over to the rig
  {p:[-.55,-.1],ry:Math.PI/2+.25,clip:'Crouch_Idle_Loop',t:.2,cov:0x4a3a28,hat:0x15171a,hood:1}];// Griff crouched at the joint, hood down// Griff walking back from the rig, brown coveralls
 for(const w of who){const m=T.SkeletonUtils.clone(body.scene);dress(m,w);m.scale.setScalar(.95);m.position.set(w.p[0],0,w.p[1]);m.rotation.y=w.ry;scene.add(m);
  const mix=new T.AnimationMixer(m),c=clip(w.clip);if(c)mix.clipAction(c).play();let head=null;m.traverse(o=>{if(o.isBone&&o.name==='Head')head=o});
  CREW.push({m,mix,head,hat:hardHat(w.hat),t:w.t,ry:w.ry})}}
function stepCrew(dt){for(const c of CREW){c.mix.setTime(c.t+=dt*.0);c.m.updateMatrixWorld(true);if(c.head){const p=c.head.getWorldPosition(V(0,0,0));c.hat.position.copy(p).add(V(0,+(QS.get('haty')||.15),0));c.hat.rotation.y=c.ry}}}
// ---------- falling snow and ice fog sparkle near the lights
let SNOW;
function snow(){const N=2600,g=new T.BufferGeometry(),p=new Float32Array(N*3);for(let i=0;i<N;i++){p[i*3]=rnd(-14,14);p[i*3+1]=rnd(0,9);p[i*3+2]=rnd(-24,8)}
 g.setAttribute('position',new T.BufferAttribute(p,3));SNOW=new T.Points(g,new T.PointsMaterial({map:softSprite('rgba(255,255,255,1)','rgba(255,255,255,0)'),size:.05,transparent:true,depthWrite:false,color:0xdfe6f2,opacity:.6}));scene.add(SNOW)}
function stepSnow(dt,t){const p=SNOW.geometry.attributes.position.array;for(let i=0;i<p.length;i+=3){p[i+1]-=dt*(.5+(i%7)*.05);p[i]+=dt*(.25+Math.sin(t*.7+i)*.15);if(p[i+1]<0){p[i+1]=rnd(7,9);p[i]=rnd(-14,14)}if(p[i]>14)p[i]-=28}SNOW.geometry.attributes.position.needsUpdate=true}
// ---------- post: bloom, ACES film curve, cold shadows, grain, vignette (same as the first-person concept)
let comp,bloom,fin;const DAYX=DAY?+(QS.get('dx')||1.2):1;// by day the film is stopped down a touch so the snow keeps its detail
function post(){
 if(LOW){// straight to the screen: the same film curve, done by the renderer; 'fin' keeps the exposure the eyes-adjusting code drives
  R.toneMapping=T.ACESFilmicToneMapping;R.outputEncoding=T.sRGBEncoding;comp=null;bloom=null;fin={uniforms:{exp:{value:+(QS.get('exp')||1)},time:{value:0}}};return}
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});comp=new T.EffectComposer(R,rt);comp.addPass(new T.RenderPass(scene,cam));
 bloom=new T.UnrealBloomPass(new T.Vector2(256,256),+(QS.get('bloom')||(DAY?.22:.8)),.6,DAY?1.6:.9);/* by day only the sun-glint and the arc glow, not the whole snowfield */comp.addPass(bloom);
 fin=new T.ShaderPass({uniforms:{tDiffuse:{value:null},exp:{value:+(QS.get('exp')||1)},time:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float exp,time;varying vec2 vUv;
  vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
  vec3 aces(vec3 c){const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));return clamp(O*fit(I*c),0.,1.);}
  vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*exp*${DAYX.toFixed(3)};
   float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.86,.95,1.12),clamp(1.-l*3.,0.,1.)*.5);
   c=aces(c);c=srgb(c);vec2 d=vUv-.5;c*=1.-dot(d,d)*.85;c+=(h(vUv*vec2(1731.,977.)+fract(time*7.1))-.5)*.035;gl_FragColor=vec4(c,1.);}`});comp.addPass(fin)}
// ---------- views (standing, eye height 1.65 m)
const VIEWS={site:[7.6,1.65,5,-2.2,1.4,-12.6],rig:[5.0,1.65,2.2,8.9,1.25,-4.6],line:[3.9,1.65,.8,-.6,1.2,-30]};
let VIEW=QS.get('view')||'site';const CAMO=QS.get('cam')&&QS.get('cam').split(',').map(Number);
function camFor(t){const c=CAMO||VIEWS[VIEW],sw=Math.sin(t*1.3)*.006;cam.position.set(c[0],c[1]+sw,c[2]);cam.lookAt(c[3],c[4],c[5])}
// ---------- animation: arc flicker through the tarps, strobe, vapour
let simT=0;
function step(dt,draw=true){simT+=dt;const t=simT;if(PLAY)PLAY.cam(dt,t);else camFor(t);P_('stepSnow')(dt,t);P_('stepCrew')(dt);for(const f of STEPS)f(dt,t);
 const fl=.75+.25*Math.sin(t*37)*Math.sin(t*13.1)+(Math.random()-.5)*.35,arcOn=!window.ARC_OFF&&(t%9)<7.2;
 const k=arcOn?fl:0;for(const m of TARPS){if(m.emissiveMap){m.emissive.setRGB(2.4+k*2,1.9+k*1.9,1.6+k*2.1);m.emissiveIntensity=1}}
 if(!HOARD_L.userData.flood){HOARD_L.color.setRGB(1,.6+k*.3,.32+k*.62);HOARD_L.intensity=DAY?0:16+k*46}/* (open air: it's the work light on the stand, set once in parts/hoarding.js) */ARC_SPR[0].material.color.setRGB(30*k,30*k,36*k);ARC_SPR[1].material.color.setRGB(2.2*k,2.6*k,4*k);
 const on=!DAY&&(t*1.6)%1<.18,bo=DAY?0:Math.max(0,Math.sin(t*5.2));BEACON.material.color.setRGB(5*bo+.3,2.2*bo+.12,.3*bo);STROBE_S.material.color.setRGB(...(DAY?[.25,.12,.02]:on?[9,4.2,.6]:[.6,.25,.04]));STROBE_L.intensity=on?60:0;// strobes and beacons off by day
 for(const s of VAPOUR){const u=s.userData;u.l+=dt;if(u.l>3.5)u.l-=3.5;const f=u.l/3.5;s.position.copy(RIG_STACK).add(V(f*1.2+Math.sin(u.l*2)*.08,f*1.3,f*.5));s.scale.setScalar(.15+f*1.5);s.material.opacity=.42*Math.sin(f*Math.PI)*(1-f*.3)}
 fin.uniforms.time.value=t;if(draw){if(window.LOOKIN&&LOOKIN.on())LOOKIN.draw(t);/* the flashlight inside the pipe (play/lookin.js) */else if(window.HOOD&&HOOD.on())HOOD.draw(t);/* inside the hood (play/hood.js) */else if(window.LOOK&&LOOK.n)LOOK.apply(t);/* the Comic book look draws the frame itself (parts/looks.js) */else if(comp)comp.render();else{R.toneMappingExposure=fin.uniforms.exp.value*.6*DAYX*(window.GRADE_EXP||1);R.render(scene,cam)}}}
window.renderAt=t=>{while(simT<t-1/30)step(1/30,false);step(1/30,true);return simT};
function setView(v){VIEW=v;document.querySelectorAll('#views button').forEach(b=>b.classList.toggle('on',b.dataset.v===v))}
// ---------- boot
function oldSky(){
 {// reflections: a night sky made in the page (overcast, a warm lit band low down from the site lights)
  const sk=new T.Scene(),g=new T.SphereGeometry(10,32,16),P=g.attributes.position,col=new Float32Array(P.count*3),c=new T.Color();
  for(let i=0;i<P.count;i++){const y=P.getY(i)/10,x=P.getX(i)/10,z=P.getZ(i)/10;c.setRGB(.02,.025,.04).lerp(new T.Color(.1,.085,.07),Math.max(0,1-Math.abs(y)*4)*.8);if(y<0)c.setRGB(.06,.06,.07);
   const tw=Math.max(0,-x*.7-z*.2+y*.6);c.r+=Math.pow(tw,30)*6;c.g+=Math.pow(tw,30)*5.6;c.b+=Math.pow(tw,30)*4.8;col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));sk.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  scene.environment=new T.PMREMGenerator(R).fromScene(sk,.04).texture}
 // sky dome: darker overhead, ice-fog grey near the horizon
 {const g=new T.SphereGeometry(300,32,16),P=g.attributes.position,col=new Float32Array(P.count*3),c=new T.Color();
  for(let i=0;i<P.count;i++){const y=Math.max(0,P.getY(i)/300);c.copy(FOG).multiplyScalar(1.5).lerp(new T.Color(.012,.013,.017),Math.pow(y,.5));col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));scene.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})))}}
// the sun: low winter sun from the south-east (12 degrees up), warm; it shares the soft-shadow setup of high graphics. At night it's built at zero.
let SUN;const SUN_D=new T.Vector3(.72,Math.tan(12*Math.PI/180),-.6).normalize();
function sun(){SUN=new T.DirectionalLight(0xffdcb0,DAY?+(QS.get('sun')||15):0);const c=V(2,0,-4);SUN.target.position.copy(c);SUN.position.copy(c).addScaledVector(SUN_D,80);
 if(DAY&&(!LOW||COMIC0)){SUN.castShadow=true;const s=SUN.shadow;s.mapSize.setScalar(LOW?1024:2048);Object.assign(s.camera,{left:-24,right:24,top:14,bottom:-10,near:20,far:150});s.camera.updateProjectionMatrix();s.bias=-.0004;s.normalBias=.03}
 scene.add(SUN,SUN.target);window.SUN=SUN}
// Each piece can be replaced by a file in parts/ that sets PARTS.<name> (same name as the built-in function); STEPS gets per-frame functions (dt,t).
const P_=n=>PARTS[n]||{oldSky,ground,snowFence,theLine,hoarding,rig,sideboom,lightTower,farCrews,farRig,snow,crew,stepCrew,stepSnow}[n];
async function boot(){
 P_('oldSky')();
 M.weaveN=tex('denim_fabric_03_nor',[6,4]);
 M.coat=pbr('green_metal_rust',[2,12],{color:0xa9b8a2,roughness:.62,metalness:.05});
 // audit 2: the cutback is plain grey mill scale; 'metal_plate' is diamond tread plate, which read as a truck deck right next to the joint
 M.cutback=new T.MeshStandardMaterial({color:0x7b7f84,roughness:.62,metalness:.6,normalMap:tex('green_metal_rust_nor',[3,.25]),normalScale:new T.Vector2(.35,.35),roughnessMap:tex('green_metal_rust_rough',[3,.25])});
 M.weld=new T.MeshStandardMaterial({color:0x6c6862,roughness:.5,metalness:.7});
 M.cap=new T.MeshStandardMaterial({color:0xc9b98f,roughness:.6});
 M.timber=pbr('plywood',[1,.2],{color:0x9b7a55,roughness:1});M.bag=new T.MeshStandardMaterial({color:0x40392d,roughness:1,normalMap:tex('denim_fabric_03_nor',[1,1])});
 M.post=new T.MeshStandardMaterial({color:0x2d3b2a,roughness:.6,metalness:.5});
 M.frame=new T.MeshStandardMaterial({color:0xd8dcdf,roughness:.5,metalness:.4});
 M.heater=pbr('metal_plate',[1,1],{color:0xd5d8db,roughness:.5,metalness:.5});M.dark=new T.MeshStandardMaterial({color:0x26282b,roughness:.7,metalness:.3});
 M.duct=new T.MeshStandardMaterial({color:0x1b1c1e,roughness:.7});M.bottle=new T.MeshStandardMaterial({color:0xaeb2b6,roughness:.45,metalness:.2});M.valve=new T.MeshStandardMaterial({color:0x9a7a2a,roughness:.4,metalness:.8});
 M.rodcan=new T.MeshStandardMaterial({color:0x6a7076,roughness:.45,metalness:.75,side:T.DoubleSide});M.rodflux=new T.MeshStandardMaterial({color:0xb3a48f,roughness:.85});M.bucket=new T.MeshStandardMaterial({color:0xd9d4c4,roughness:.6});
 M.paint=LOW?new T.MeshStandardMaterial({color:0x9c0f16,roughness:.3,metalness:.15}):new T.MeshPhysicalMaterial({color:0x9c0f16,roughness:.32,metalness:.15,clearcoat:.8,clearcoatRoughness:.15});
 M.bed=new T.MeshStandardMaterial({color:0x3a3a3a,roughness:.9});M.black=new T.MeshStandardMaterial({color:0x141517,roughness:.6,metalness:.3});
 M.chrome=new T.MeshStandardMaterial({color:0xe6eaee,roughness:.12,metalness:1});M.grille=new T.MeshStandardMaterial({color:0x0c0d0e,roughness:.5,metalness:.6});
 M.glass=new T.MeshStandardMaterial({color:0x05070a,roughness:.04,metalness:.6,side:T.DoubleSide});M.tire=new T.MeshStandardMaterial({color:0x121212,roughness:.85});
 M.head=new T.MeshBasicMaterial({color:new T.Color(6,6,6.4)});M.amber=new T.MeshBasicMaterial({color:new T.Color(3,1.3,.1)});M.tail=new T.MeshBasicMaterial({color:new T.Color(2.4,.08,.05)});
 M.snow=new T.MeshStandardMaterial({color:0xdfe5ee,roughness:.9});M.mesh=new T.MeshStandardMaterial({color:0x3a3e43,roughness:.6,metalness:.5,transparent:true,opacity:.55});
 M.lamp=new T.MeshBasicMaterial({color:DAY?new T.Color(.5,.52,.55):new T.Color(8,7.6,6.8),side:T.DoubleSide});M.strobe=new T.MeshBasicMaterial({color:DAY?new T.Color(.45,.2,.03):new T.Color(3,1.4,.15)});// lamp lenses: lit at night, dark glass by day
 M.welder=new T.MeshStandardMaterial({color:0xc4231a,roughness:.55,metalness:.3});
 M.louvre=new T.MeshStandardMaterial({color:0x2a0a08,roughness:.8});M.panel=new T.MeshStandardMaterial({color:0x2c3035,roughness:.6});M.gauge=new T.MeshStandardMaterial({color:0xe8e8e0,roughness:.3});M.pilot=new T.MeshBasicMaterial({color:new T.Color(.6,3,.8)});
 M.reel=new T.MeshStandardMaterial({color:0x8e1a18,roughness:.5,metalness:.4});M.lead=new T.MeshStandardMaterial({color:0x0e0e0e,roughness:.45});
 M.plate=new T.MeshStandardMaterial({color:0xe8e6dc,roughness:.5});M.flag=new T.MeshStandardMaterial({color:0xff5a10,roughness:.8,side:T.DoubleSide,emissive:0xff3a00,emissiveIntensity:.05});
 M.yellow=new T.MeshStandardMaterial({color:0xe0a90c,roughness:.5,metalness:.2});M.cw2=new T.MeshStandardMaterial({color:0xb8890a,roughness:.55,metalness:.2});
 M.track=new T.MeshStandardMaterial({color:0x3a3633,roughness:.85,metalness:.4});M.cable=new T.MeshStandardMaterial({color:0x2b2b2b,roughness:.4,metalness:.8});
 M.sling=new T.MeshStandardMaterial({color:0x8fcf2a,roughness:.75});
 M.tower=new T.MeshStandardMaterial({color:0xdedbd2,roughness:.5,metalness:.2});M.mast=new T.MeshStandardMaterial({color:0x9aa0a6,roughness:.4,metalness:.7});
 for(const m of[M.paint,M.yellow,M.welder,M.cw2,M.tower])grime(m);
 for(const n of['ground','snowFence','theLine','hoarding','rig','sideboom','lightTower','farCrews','farRig','snow'])try{P_(n)()}catch(e){if(n==='farRig')console.error('farRig',e);else throw e}
 if(PARTS.night)PARTS.night();
 scene.add(DAY?new T.HemisphereLight(0xc4d6f2,0xe8ecf2,+(QS.get('hemi')||.6)):new T.HemisphereLight(0x3a4660,0x1c1a18,.08));// by day: blue sky above, light thrown back off the snow below
 sun();
 try{await P_('crew')()}catch(e){console.error('crew',e)}
 scene.traverse(o=>{if(o.isMesh&&o.material){for(const m of[].concat(o.material))if(m.isMeshStandardMaterial)m.envMapIntensity=m===M.paint||m===M.chrome||m===M.glass?1.2:m.userData.knit?.15:.5}});
 post();resize();setView(VIEW);
 document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
 // Build every shader before play (your body, the grinder, sparks included), a few at a time so the loading screen keeps moving: a phone's
 // browser can take a fifth of a second per shader, and building them all in one go looked like a hang. Lights stay as they are.
 async function warmUp(){const rend=[];scene.traverse(o=>{if(o.material)rend.push(o)});
  // R.compile builds shaders for everything scene.traverse hands it (hidden things too) with the scene's lights; hand it one object at a time
  /* in comic most things draw only with their comic materials (parts/looks.js), so those are built instead */const lk=window.LOOK&&LOOK.n&&LOOK.compile;
  let t=performance.now();for(let k=0;k<rend.length;k++){const o=rend[k];scene.traverse=cb=>cb(o);try{if(lk)LOOK.compile(o,cam);else R.compile(scene,cam)}catch(e){}delete scene.traverse;
   if(performance.now()-t>60){if(window.whLoadStep)whLoadStep('Loading the site… getting the picture ready '+Math.round(100*k/rend.length)+'%');await new Promise(r=>setTimeout(r,0));t=performance.now()}}
  /* in comic, the root-grind close-up still draws the plain look (play/rootgrind.js lens): build those shaders too, for what its camera can
     see (window.LENS_OBJS), or they were built mid-job (32 of them) */
  if(lk&&window.LENS_OBJS){for(const o of LENS_OBJS()){scene.traverse=cb=>cb(o);try{R.compile(scene,cam)}catch(e){}delete scene.traverse;
   if(performance.now()-t>60){await new Promise(r=>setTimeout(r,0));t=performance.now()}}}
  /* the weld is drawn in the realistic look whatever the art style (play/hood.js): build that too */
  const hw=window.HOOD&&HOOD.warm&&HOOD.warm();if(hw){for(let k=0;k<hw.objs.length;k++){const o=hw.objs[k];scene.traverse=cb=>cb(o);try{R.compile(scene,cam)}catch(e){}delete scene.traverse;
   if(performance.now()-t>60){if(window.whLoadStep)whLoadStep('Loading the site… getting the weld ready '+Math.round(100*k/hw.objs.length)+'%');await new Promise(r=>setTimeout(r,0));t=performance.now()}}
   hw.done()}
  /* the shadow's own shaders are built the first time it's drawn: draw one frame here, behind the loading screen */
  if(R.shadowMap.enabled){try{if(lk)LOOK.apply(0);else if(comp)comp.render();else R.render(scene,cam)}catch(e){console.warn('shadow warm-up',e)}}}
 // light graphics: no bump (normal) maps, and no clear-coat or sheen, so there are far fewer kinds of shader to build and each one is cheaper.
 // Materials with their own shader code keep everything (it may rely on them).
 function slim(){const done=new Set();scene.traverse(o=>{for(const m of[].concat(o.material||[])){if(done.has(m))continue;done.add(m);
  const custom=m.onBeforeCompile&&m.onBeforeCompile!==T.Material.prototype.onBeforeCompile;if(custom||!m.isMeshStandardMaterial)continue;
  if(m.normalMap||m.bumpMap){m.normalMap=null;m.bumpMap=null;m.needsUpdate=true}if(m.isMeshPhysicalMaterial){m.clearcoat=0;m.sheen=0;m.transmission=0;m.clearcoatNormalMap=null;m.needsUpdate=true}}})}
 if(PLAY){window.WARMING=true;PLAY.start();if(LOW)slim();if(window.whLoadStep)whLoadStep('Loading the site… getting the picture ready');await warmUp();window.WARMING=false}else if(!CAP){try{R.compile(scene,cam)}catch(e){}let last=performance.now();const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
 {const l=document.getElementById('load').style;l.opacity=0;l.pointerEvents='none'}/* it swallowed the first touch while it faded */setTimeout(()=>document.getElementById('load').remove(),700);
 window.ready=true}
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<1?78:62;cam.updateProjectionMatrix();if(comp){comp.setSize(w,h);bloom.resolution.set(w/2,h/2)}}
addEventListener('resize',resize);// iPhone: the size can lag a rotation, so check again once it settles
if(window.visualViewport)visualViewport.addEventListener('resize',resize);addEventListener('orientationchange',()=>{setTimeout(resize,300);setTimeout(resize,800)});
boot().catch(e=>{console.error(e);document.getElementById('load').textContent='Could not load: '+e.message});
