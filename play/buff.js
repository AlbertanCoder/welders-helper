'use strict';
// play/buff.js: Step 2, buffing the bevel. The welded string's end sits open inside the hoarding; you walk up, tap "Buff the bevel",
// and your view drops to your hands on a 4.5" grinder with a knotted cup brush. Your right thumb is the tool: circle it round the pipe end and
// the disc rides the rim after it (with some weight, so flicks lag). Where the disc has been, rust, mill scale and frost come off to
// bright steel. Stay on one clean spot and it heats up, turns straw then blue, and rounds the land: Griff will notice.
// The pipe end, its paint and the grinder come from concepts/fp/index.html (paintEnd, composeEnd, scrub, grinder, gauntlet, sparks).
(function(){
const PLAY=window.PLAY,Q=new URLSearchParams(location.search);
// the job starts with the string's end open: no arc yet, the next joint held back on the sideboom, Griff waiting outside the door
window.ARC_OFF=true;window.NEXT_DZ=-1.8;window.OPEN_END=true;window.GRIFF_WAIT={at:[2.55,2.35],ry:-2.57};
PLAY.expIn=.7;
const WT=.00635,LAND=.0016,BEV=(WT-LAND)*Math.tan(30*Math.PI/180),CUT=.11;
const EW=1024,EH=256,ROW={bore:[0,.30],face:[.30,.40],cut:[.40,1]},NB=180;
const RATE=5.2,W_MAX=22,HW=6;// clean per second under the cup; fastest the grinder follows your thumb (rad/s); disc half-width in bins
const G={on:false,ph:.6,target:.6,c:0,w:0,touch:false,pid:null,sx:0,sy:0,clean:new Float32Array(NB),heat:new Float32Array(NB),flats:[],warned:false,
 t:0,glide:0,dir:1,done:false,result:null,spin:0,lastComp:0,dirtyAt:0};
let T=THREE,endMesh,GR,SLR,SLL,SPARKS,SPARKL,FILL,ARROW,PCT=null,ready=false;const LKS={value:0};
const rowPx=r=>r*EH;
// ---------- the pipe end: bore, land, 30 degree bevel, bare cutback, wearing a canvas we buff clean in real time
function endUV(r,a){const PRi=PR-WT;
 if(r<PRi+.0002)return lerp(ROW.bore[0],ROW.bore[1],1-clamp(a/.3,0,1));
 if(a<=BEV+1e-4&&r<PR-1e-4)return lerp(ROW.face[0],ROW.face[1],clamp((r-PRi)/WT,0,1));
 return lerp(ROW.cut[0],ROW.cut[1],clamp(a/CUT,0,1))}
function endGeo(){const PRi=PR-WT,P2=PR+.0004;
 const pts=[[PRi,.3],[PRi,.15],[PRi,.05],[PRi,0],[PRi+LAND,0],[PR,BEV],[P2,BEV+.01],[P2,.04],[P2,CUT]].map(p=>new T.Vector2(p[0],p[1]));
 const g=new T.LatheGeometry(pts,128),P=g.attributes.position,U=g.attributes.uv;
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);U.setXY(i,U.getX(i),1-endUV(Math.hypot(x,z),y))}
 g.computeVertexNormals();g.rotateX(Math.PI/2);return g}// lathe axis y -> +z: the end face at z=0, the pipe running on up +z
const C={};function cnv(){const c=document.createElement('canvas');c.width=EW;c.height=EH;return c}
const IMG={};function loadImg(n){return new Promise(res=>{const i=new Image();i.onload=()=>res(IMG[n]=i);i.onerror=()=>res(null);i.src=A+n+'.jpg'})}
function paintEnd(){const d=C.dirty.getContext('2d');d.globalCompositeOperation='source-over';d.globalAlpha=1;
 if(IMG.rust_coarse_01_diff)d.drawImage(IMG.rust_coarse_01_diff,0,0,EW,EW);else{d.fillStyle='#6b4a33';d.fillRect(0,0,EW,EH)}
 d.globalCompositeOperation='multiply';d.fillStyle='#6f737a';d.fillRect(0,0,EW,EH);d.globalCompositeOperation='source-over';
 if(IMG.rusty_metal_02_diff){d.globalAlpha=.85;d.drawImage(IMG.rusty_metal_02_diff,0,0,512,512,0,rowPx(ROW.face[0])-20,EW,rowPx(.62)-rowPx(ROW.face[0]));d.globalAlpha=1}
 // dark mill scale on the cutback, rust bleeding on the bevel, a black bore
 d.globalCompositeOperation='multiply';const gm=d.createLinearGradient(0,rowPx(ROW.cut[0]),0,EH);gm.addColorStop(0,'#9a6e48');gm.addColorStop(.25,'#4a4d52');gm.addColorStop(1,'#3b3e43');d.fillStyle=gm;d.fillRect(0,rowPx(ROW.cut[0]),EW,EH);
 d.fillStyle='#2a1f18';d.fillRect(0,0,EW,rowPx(ROW.bore[1])+2);d.globalCompositeOperation='source-over';
 // frost blotches: gone (the frost is torched off first now, play/thaw.js)
 if(!window.__T)for(let i=0;i<140;i++){const x=rnd(0,EW),y=rnd(rowPx(ROW.face[0])-8,rowPx(.62)),r=rnd(3,13);const gr=d.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(236,242,248,.7)');gr.addColorStop(.6,'rgba(220,230,240,.35)');gr.addColorStop(1,'rgba(220,230,240,0)');d.fillStyle=gr;d.beginPath();d.ellipse(x,y,r*1.6,r*.7,0,0,7);d.fill()}
 // clean layer: freshly ground steel, fine scratches round the pipe; the buffed band only reaches about 25 mm onto the cutback
 const c=C.clean.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,EW,EH);c.drawImage(C.dirty,0,0);c.fillStyle='#d2d6da';c.fillRect(0,rowPx(ROW.face[0]),EW,EH-rowPx(ROW.face[0]));
 for(let i=0;i<5200;i++){const y=rnd(rowPx(ROW.face[0]),EH),x=rnd(0,EW),l=rnd(8,46),v=rnd(150,236)|0;c.strokeStyle=`rgba(${v},${v+3},${v+8},${rnd(.25,.7)})`;c.lineWidth=rnd(.5,1.4);c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+rnd(-1.5,1.5));c.stroke()}
 const cut=rowPx(ROW.cut[0])+(rowPx(ROW.cut[1])-rowPx(ROW.cut[0]))*.23,gf=c.createLinearGradient(0,cut-10,0,cut+8);gf.addColorStop(0,'rgba(0,0,0,0)');gf.addColorStop(1,'rgba(0,0,0,1)');
 c.globalCompositeOperation='destination-out';c.fillStyle=gf;c.fillRect(0,cut-10,EW,EH);c.globalCompositeOperation='destination-over';c.drawImage(C.dirty,0,0);c.globalCompositeOperation='source-over';
 C.heat.getContext('2d').clearRect(0,0,EW,EH);composeEnd()}
// how clean each pixel looks comes straight from the clean bins, through a pitting pattern: rust in the pits hangs on longest,
// so a half-done spot looks patchy and only a fully buffed one is bright all over (what you see is what Griff judges)
let NOISE=null,MASKD=null;const Y0=Math.floor(rowPx(.26)),Y1=Math.ceil(rowPx(.68)),sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function makeNoise(){const c=cnv(),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,EW,EH);
 for(let i=0;i<900;i++){const x=rnd(0,EW),y=rnd(Y0,Y1),r=rnd(4,26),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r*1.8,r*.6,0,0,7);g.fill()}
 const d=g.getImageData(0,0,EW,EH).data;NOISE=new Float32Array(EW*EH);for(let i=0;i<EW*EH;i++)NOISE[i]=Math.min(1,1-d[i*4]/255+Math.random()*.15);MASKD=C.mask.getContext('2d').createImageData(EW,EH)}
function buildMask(){const d=MASKD.data,cl=G.clean;for(let y=Y0;y<Y1;y++){const rv=y/EH,rw=sm((rv-.265)/.03)*sm((.675-rv)/.03);if(rw<=0)continue;
  for(let x=0;x<EW;x++){const f=x/EW*NB-.5,k=Math.floor(f),a=f-k,c=cl[(k+NB)%NB]*(1-a)+cl[(k+1)%NB]*a,i=(y*EW+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=255*rw*clamp((c-NOISE[y*EW+x]*.75)/.25,0,1)}}
 C.mask.getContext('2d').putImageData(MASKD,0,0)}
function composeEnd(){buildMask();const eg=C.end.getContext('2d'),tg=C.tmp.getContext('2d'),rg=C.rm.getContext('2d'),mg=C.tmp2.getContext('2d');
 eg.globalCompositeOperation='source-over';eg.drawImage(C.dirty,0,0);
 tg.globalCompositeOperation='source-over';tg.clearRect(0,0,EW,EH);tg.drawImage(C.clean,0,0);tg.globalCompositeOperation='destination-in';tg.drawImage(C.mask,0,0);eg.drawImage(C.tmp,0,0);
 eg.drawImage(C.heat,0,0);// temper colours where you stayed too long
 // roughness (green) and metalness (blue): dirty = rough and dull, clean = smoother and metallic
 rg.fillStyle='rgb(0,235,70)';rg.fillRect(0,0,EW,EH);mg.globalCompositeOperation='source-over';mg.clearRect(0,0,EW,EH);mg.fillStyle='rgb(0,70,150)';mg.fillRect(0,0,EW,EH);mg.globalCompositeOperation='destination-in';mg.drawImage(C.mask,0,0);rg.drawImage(C.tmp2,0,0);
 endMesh.material.map.needsUpdate=true;endMesh.material.roughnessMap.needsUpdate=true}
// angle round the pipe end (0 = 12 o'clock, + toward +x, which is your 9 o'clock looking at the end) -> canvas u, bin, clock
const uOf=ph=>(((Math.PI-ph)/(2*Math.PI))%1+1)%1;
const clockOf=ph=>{const c=Math.round((((-ph/(2*Math.PI))*12)%12+12)%12);return c===0?12:c};
const phOfBin=k=>Math.PI-(k+.5)/NB*2*Math.PI;
function wrapA(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}
// ---------- sparks: streaks, white-hot to orange, bounce once off the snow
const SN=420,SP=new Float32Array(SN*6),SC=new Float32Array(SN*6),SPK=[];let spI=0;
function sparks(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(SP,3));g.setAttribute('color',new T.BufferAttribute(SC,3));
 SPARKS=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPARKS.frustumCulled=false;scene.add(SPARKS);
 for(let i=0;i<SN;i++)SPK.push({p:new T.Vector3(),v:new T.Vector3(),life:1,max:0,hot:1,b:0})}
const _r=new T.Vector3();
function emit(p,dir,spread,speed,n){for(let k=0;k<n;k++){const s=SPK[spI=(spI+1)%SN];s.p.copy(p);s.v.copy(dir).add(_r.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize().multiplyScalar(speed*rnd(.5,1.2));s.life=0;s.max=rnd(.25,.75);s.hot=1;s.b=0}}
function stepSparks(dt){for(let i=0;i<SN;i++){const s=SPK[i],o=i*6;if(s.life>=s.max){SP.fill(0,o,o+6);SC.fill(0,o,o+6);continue}
  s.life+=dt;s.v.y-=9.8*dt;s.v.multiplyScalar(1-.6*dt);s.p.addScaledVector(s.v,dt);if(s.p.y<.01&&s.v.y<0){if(s.b)s.life=s.max;s.p.y=.01;s.v.y*=-.25;s.v.x*=.5;s.v.z*=.5;s.b=1}
  const k=1-s.life/s.max,sp=s.v.length()||1,len=.025+sp*.02;SP[o]=s.p.x;SP[o+1]=s.p.y;SP[o+2]=s.p.z;SP[o+3]=s.p.x-s.v.x/sp*len;SP[o+4]=s.p.y-s.v.y/sp*len;SP[o+5]=s.p.z-s.v.z/sp*len;
  const h=s.hot*k*1.6;SC[o]=7*h;SC[o+1]=(2.2+3*k)*h;SC[o+2]=(.5+2.2*k*k)*h;SC[o+3]=2.2*h;SC[o+4]=.6*h;SC[o+5]=.08*h}
 SPARKS.geometry.attributes.position.needsUpdate=true;SPARKS.geometry.attributes.color.needsUpdate=true}
// ---------- your hands: tan leather gauntlets on the 4.5" grinder, navy coverall sleeves with reflective tape
let LEATHER,SLEEVE,TAPE;
function gauntlet(s){const g=new T.Group();
 const cuff=new T.Mesh(new T.LatheGeometry([[.05,0],[.054,.04],[.062,.09],[.068,.14],[.069,.145]].map(p=>new T.Vector2(p[0],p[1])),24),LEATHER);cuff.rotation.z=Math.PI/2*s;cuff.position.x=-.04*s;g.add(cuff);
 const palm=new T.Mesh(new T.CapsuleGeometry(.042,.045,6,16),LEATHER);palm.rotation.z=Math.PI/2;palm.scale.set(1,1,.74);palm.position.x=.02*s;g.add(palm);
 for(let f=0;f<4;f++){const fg=new T.Mesh(new T.CapsuleGeometry(.0118,.03,4,10),LEATHER);fg.scale.set(1,1,.85);fg.position.set((.012+f*.0215)*s-.02*s,.036-Math.abs(f-1.5)*.003,.012);fg.rotation.x=1.7;g.add(fg)}
 const th=new T.Mesh(new T.CapsuleGeometry(.014,.04,4,10),LEATHER);th.position.set(0,-.012,.045);th.rotation.set(.3,0,-.9*s);g.add(th);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function sleeve(){const g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.058,.068,1,18,1,true),SLEEVE);m.position.y=.5;g.add(m);
 const t=new T.Mesh(new T.CylinderGeometry(.0595,.062,.05,18,1,true),TAPE);t.position.y=.32;g.add(t);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
const UP=new T.Vector3(0,1,0),_a=new T.Vector3(),_b=new T.Vector3();
function aimArm(sl,from,x){const e=cam.localToWorld(new T.Vector3(x*2.6,-.8,.1));_b.copy(e).sub(from);if(_b.length()>.15)e.copy(from).addScaledVector(_b.normalize(),.15);// just the forearm: the rest runs out of view
 sl.position.copy(from);_a.copy(e).sub(from);const L=_a.length();sl.scale.set(1,L,1);sl.quaternion.setFromUnitVectors(UP,_a.normalize())}
function grinder(){const g=new T.Group();// a 7" angle grinder: frame x along the motor toward the back handle, y up the spindle (disc on -y), z out the side handle
 const shell=new T.MeshStandardMaterial({color:0x2b2f33,roughness:.55,metalness:.1}),rub=new T.MeshStandardMaterial({color:0x131415,roughness:.92}),
  alu=new T.MeshStandardMaterial({color:0x8d9399,roughness:.42,metalness:.85}),stl=new T.MeshStandardMaterial({color:0xb8bdc2,roughness:.3,metalness:.95});
 const vents=canvasTex(128,32,(d,w,h)=>{d.fillStyle='#2b2f33';d.fillRect(0,0,w,h);d.fillStyle='#08090a';for(let i=0;i<12;i++)d.fillRect(4+i*10,5,5,h-10)});
 const ventM=new T.MeshStandardMaterial({map:vents,roughness:.6});
 const add=(geo,mat,f)=>{const m=new T.Mesh(geo,mat);f&&f(m);g.add(m);return m};
 const along=(m,x)=>{m.rotation.z=Math.PI/2;m.position.x=x};
 // gear head: a cast aluminium box, rounded, with the spindle lock button on top
 add(new T.CapsuleGeometry(.036,.035,6,16),alu,m=>{m.rotation.x=Math.PI/2;m.scale.set(1.15,1,1)});
 add(new T.CylinderGeometry(.009,.009,.012,12),rub,m=>{m.position.set(-.01,.04,0)});
 add(new T.CylinderGeometry(.022,.026,.03,20),alu,m=>{m.position.y=-.045});
 // motor: tapered housing with air slots near the head, then the back handle in rubber with the paddle trigger under it
 add(new T.CylinderGeometry(.037,.04,.05,24),ventM,m=>along(m,.06));
 add(new T.CylinderGeometry(.04,.042,.16,24),shell,m=>along(m,.165));
 add(new T.CylinderGeometry(.042,.033,.03,24),shell,m=>along(m,.26));
 add(new T.CylinderGeometry(.029,.031,.15,20),rub,m=>along(m,.35));
 add(new T.BoxGeometry(.11,.016,.024),rub,m=>{m.position.set(.33,-.034,0)});
 add(new T.CylinderGeometry(.016,.012,.06,12),rub,m=>along(m,.45));
 const cord=new T.CatmullRomCurve3([[.47,0,0],[.56,-.02,0],[.64,-.12,.04],[.7,-.32,.1],[.72,-.6,.12]].map(a=>new T.Vector3(...a)));
 g.add(new T.Mesh(new T.TubeGeometry(cord,24,.0055,6),rub));
 // side handle, screwed into the gear head
 add(new T.CylinderGeometry(.006,.006,.03,8),stl,m=>{m.rotation.x=Math.PI/2;m.position.z=.045});
 add(new T.CylinderGeometry(.017,.019,.11,16),rub,m=>{m.rotation.x=Math.PI/2;m.position.z=.115});
 for(let i=0;i<4;i++)add(new T.TorusGeometry(.0185,.002,6,16),rub,m=>{m.position.z=.08+i*.022});
 // guard: a half shroud with a lip, on the side toward you
 add(new T.CylinderGeometry(.1,.1,.03,40,1,true,Math.PI*.5,Math.PI),stl,m=>{m.position.y=-.072});
 add(new T.RingGeometry(.03,.1,40,1,Math.PI*.5,Math.PI),stl,m=>{m.rotation.x=-Math.PI/2;m.position.y=-.057;m.material=stl});
 // flap disc: zirconia flaps fanned round a fibreglass back, a steel nut in the middle
 const dt=canvasTex(256,256,(d)=>{d.fillStyle='#2b2a28';d.fillRect(0,0,256,256);
  for(let i=0;i<40;i++){d.save();d.translate(128,128);d.rotate(i/40*Math.PI*2);d.fillStyle=`hsl(${rnd(18,30)},${rnd(30,45)}%,${rnd(26,40)}%)`;d.fillRect(28,-6,100,13);d.fillStyle='rgba(0,0,0,.35)';d.fillRect(28,5,100,2);d.restore()}
  d.fillStyle='#777';d.beginPath();d.arc(128,128,22,0,7);d.fill();d.fillStyle='#333';d.beginPath();d.arc(128,128,10,0,7);d.fill()});
 const disc=new T.Mesh(new T.CylinderGeometry(.089,.089,.008,48),[new T.MeshStandardMaterial({color:0x3a332b,roughness:.9}),new T.MeshStandardMaterial({map:dt,roughness:.85}),new T.MeshStandardMaterial({color:0x22201e,roughness:.9})]);
 disc.position.y=-.09;g.add(disc);g.userData.disc=disc;
 add(new T.CylinderGeometry(.014,.014,.008,6),stl,m=>{m.position.y=-.097});
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 g.userData.gripR=new T.Vector3(.35,.0,0);g.userData.gripL=new T.Vector3(0,0,.12);// where your hands go
 return g}
// ---------- build, once the site is up
function build(){T=THREE;TC.set(.12+Math.sin(G.ph)*.36,PY+.3+Math.cos(G.ph)*.45,-.58);TL.set(0,PY-.02,.03);
 for(const k of['dirty','clean','mask','heat','end','rm','tmp','tmp2'])C[k]=cnv();
 const et=new T.CanvasTexture(C.end);et.encoding=T.sRGBEncoding;et.anisotropy=4;et.wrapS=T.RepeatWrapping;const rt=new T.CanvasTexture(C.rm);rt.wrapS=T.RepeatWrapping;
 endMesh=new T.Mesh(endGeo(),new T.MeshStandardMaterial({side:T.DoubleSide,map:et,roughnessMap:rt,metalnessMap:rt,roughness:1,metalness:1,envMapIntensity:1}));
 endMesh.position.set(0,PY,0);endMesh.castShadow=endMesh.receiveShadow=true;scene.add(endMesh);
 /* the comic look reads every texture from a tiny mip level (parts/looks.js). On this end that mixes the black bore, the bevel and the
    buffed band into one colour. For the helper's close-up jobs on the open end (buff, land) that's what shows the rust coming off: the whole
    mouth of the pipe turns from rusty to bright. Once the next joint's lined up it made the freshly ground end a dull dark and the V between
    the two ends read as an open slot (Shad, 12 Dec). From the line-up on (LKS) it reads a level that keeps the bands apart and still loses the
    fine scratches: the bevel bright steel, the bore black. Its normals pass draws the bevel's lines faint (LOOK.bevelN). */
 {const em=endMesh.material;em.onBeforeCompile=sh=>{sh.uniforms.lkS=LKS;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float lkS;').replace('#include <map_fragment>',
   '#ifdef LOOK_FLAT\n{float lkb=mix(7.,2.5,lkS);\n#if __VERSION__>=300\ndiffuseColor*=texture(map,vUv,lkb);\n#else\ndiffuseColor*=texture2D(map,vUv,lkb);\n#endif\n}\n#else\n#include <map_fragment>\n#endif')};
  em.customProgramCacheKey=()=>'buffEnd';if(window.LOOK&&LOOK.bevelN)em.lookN=LOOK.bevelN(T.DoubleSide);
  if(window.LOOK&&LOOK.steel)LOOK.steel(em,LKS)}/* from the line-up on, the bevel and land never fall into shadow: freshly ground steel (parts/looks.js) */
 // the bore: the line pipe's coat is one-sided, so looking into the open end you'd see straight through it; line it, darkening into the pipe
 const bg=new T.CylinderGeometry(PR-WT-.0003,PR-WT-.0003,3,40,1,true);bg.rotateX(Math.PI/2);bg.translate(0,0,1.75);
 const bt=canvasTex(8,256,(d,w,h)=>{const gr=d.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000');gr.addColorStop(.85,'#1b1612');gr.addColorStop(1,'#3a2e24');d.fillStyle=gr;d.fillRect(0,0,w,h)});
 const bore=new T.Mesh(bg,new T.MeshStandardMaterial({map:bt,color:0x6a6a6a,roughness:.95,side:T.BackSide}));bore.position.set(0,PY,0);scene.add(bore);
 const cap=new T.Mesh(new T.CircleGeometry(PR-WT,32),new T.MeshBasicMaterial({color:0}));cap.position.set(0,PY,3.2);cap.rotation.y=Math.PI;scene.add(cap);
 LEATHER=pbr('brown_leather',[1.5,1.5],{color:0xe2c08a,roughness:1});SLEEVE=pbr('denim_fabric_03',[2,3],{color:0x34466a,roughness:1});TAPE=new T.MeshStandardMaterial({color:0xd8dde2,roughness:.3,metalness:.55});
 // Shad 10 Dec: the helper buffs with a 4.5" grinder and a knotted cup brush (the shared model in parts/tools.js), not a 7" flap disc
 GR=window.TOOLS?TOOLS.grinder({size:4.5,disc:'cup',side:'left'}):grinder();if(window.TOOLS){const u=GR.userData;u.gripR=u.grips.rear.c.clone();u.gripL=u.grips.side.c.clone();u.reach=.08}
 SLR=sleeve();SLL=sleeve();scene.add(GR,SLR,SLL);GR.visible=SLR.visible=SLL.visible=false;
 SPARKL=new T.PointLight(0xffa050,0,2.5,2);if(!window.LOW_GFX)scene.add(SPARKL);sparks();
 FILL=new T.PointLight(0xfff0dc,0,2.2,2);FILL.position.set(.3,PY+.25,-.75);scene.add(FILL);// a work light on the bevel while you buff, so bright steel reads as bright
 ARROW=new T.Mesh(new T.ConeGeometry(.07,.16,16),new T.MeshBasicMaterial({color:0xff8a2a,fog:false}));ARROW.rotation.x=Math.PI;ARROW.position.set(0,PY+.5,-.2);scene.add(ARROW);// 'the job is here' until you start it
 makeNoise();Promise.all(['rust_coarse_01_diff','rusty_metal_02_diff'].map(loadImg)).then(()=>{paintEnd();ready=true});
 STEPS.push(stepBuff);STEPS.push(guide)}
// until the first buff: an arrow over the open end, and Griff calls you over now and then
let nagT=14;function guide(dt,t){FILL.intensity=G.on?3.5:0;
 // how bright the end is, on screen while you buff
 if(!PCT){PCT=document.createElement('div');PCT.style.cssText='position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:4;pointer-events:none;padding:5px 12px;border-radius:12px;background:rgba(10,12,16,.62);color:#f2efe8;font:700 15px system-ui,sans-serif;display:none';document.body.appendChild(PCT)}
 const showP=G.on&&G.dir>0&&G.glide>=1&&!(window.UI&&UI.on);// the job card's bar shows it otherwise
PCT.style.display=showP?'block':'none';if(showP){const v=Math.floor((G.pct||0)*100);if(PCT._v!==v){PCT._v=v;PCT.textContent=`Bright steel: ${v}%`;PCT.style.color=v>=98?'#7cf29a':'#f2efe8'}}
const first=false;ARROW.visible=false;// play/guide.js points the way now
 if(ARROW.visible){ARROW.position.y=PY+.5+.05*Math.sin(t*3);ARROW.rotation.y+=dt*1.5}
 if(first&&PLAY._bl!=='Buff the bevel'){nagT-=dt;if(nagT<=0){nagT=20;PLAY.say(S.x>-.5&&S.x<1.5&&S.z>-1.6&&S.z<1.6?"Griff: Round to the open end of the pipe, by the orange arrow. Stand there and grab the grinder.":"Griff: Over here, buddy. The open end of the pipe, by the orange arrow.",6)}}else nagT=Math.max(nagT,8)}
const st0=PLAY.start;PLAY.start=function(){build();fadeMats(PLAY.me);st0();
 if(PLAY.before('buff')){G.clean.fill(1);try{composeEnd()}catch(e){}G.result=PLAY.job.buff={clean:100,misses:[],flats:[],skipped:true,line:''};return}// ?at= a later job: already bright
 if(!window.__T)setTimeout(()=>PLAY.say('Griff: Buff that end before the joint comes in. Bright steel, an inch back.',7),900)};// (with the frost job in, the thaw gives the first line)
// ---------- the job: walk up, buff, Griff looks it over
const $=id=>document.getElementById(id);
const S=PLAY.state;
PLAY.ACTS.push({label:()=>G.result?'Touch it up':'Buff the bevel',can:()=>ready&&PLAY.ready('buff')&&!PLAY.job.land&&(!G.result||G.result.wantTouch)&&!PLAY.tool&&!S.busy&&S.x>.25&&S.x<1.4&&S.z>-1.5&&S.z<.6,run:()=>enter()});
// where your eyes go when you're on the tool: crouched at the end, a little above and to the right of the pipe
// where you crouch: off the +x side of the end, facing it, a little back so your hands reach right round
const STANCE={x:.55,z:-.42,yaw:Math.atan2(-.55,.42)-Math.PI};
const LO=new THREE.PerspectiveCamera(),TC=new THREE.Vector3(),TL=new THREE.Vector3(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:TC,q:new THREE.Quaternion()};
function enter(){if(G.result){if(G.result.misses.length||G.result.flats.length)touchUp();else reset()}G.touched=false;G.on=true;G.dir=1;G.glide=0;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);
 const o=new THREE.PerspectiveCamera();o.position.copy(TC);o.lookAt(TL);g1.q.copy(o.quaternion);// a camera looks down its -z
 PLAY.tool=TOOL;G.side=1;G.bz=STANCE.z;G.bx=STANCE.x;S.x=STANCE.x;S.z=STANCE.z;S.yaw=STANCE.yaw;S.pitch=-.5;G.eye=null;
 GR.visible=true;SLR.visible=SLL.visible=!!Q.has('sleeves');$('camb').style.display='none';$('tdone').style.display='none';$('tback').style.display='block';
 const h=$('hint');if(h){h.textContent=matchMedia('(pointer:fine)').matches?'Drag the mouse round the pipe end':'Put your finger on the pipe end and slide it round the rim';h.style.opacity=1;setTimeout(()=>h.style.opacity=0,4000)}}
function leave(){G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tdone').style.display='none';$('tback').style.display='none';cue.style.display='none'}
function finish(){leave();const r=judge();r.tries=((PLAY.job.buff&&PLAY.job.buff.tries)||0)+1;r.wantTouch=!!(r.misses&&(r.misses.length||r.flats.length))&&r.tries<2;G.result=r;PLAY.job.buff=r;setTimeout(()=>PLAY.say(r.line,8),900)}
function reset(){G.clean.fill(0);G.heat.fill(0);G.flats=[];G.warned=false;G.toldLift=false;G.result=null;G.t=0;paintEnd()}
// after a miss you go back and touch up what's left; a rounded land Griff files flat himself (he'll grumble), so you start that attempt clean of it
function touchUp(){G.heat.fill(0);G.flats=[];G.warned=false;G.toldLift=false;G.result=null}
// when your own arm comes between your eyes and the steel, it goes see-through so you can still watch the disc work
const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_so=new THREE.Vector3();
const _ci=new THREE.Vector3(),_cj=new THREE.Vector3();
/* audit 2: only the part of an arm in front of the camera counts (a shoulder behind the camera projects to nonsense) */
function clipNear(a,b){_ci.copy(a).applyMatrix4(cam.matrixWorldInverse);_cj.copy(b).applyMatrix4(cam.matrixWorldInverse);const n=-.08;
 if(_ci.z>n&&_cj.z>n)return null;if(_ci.z>n)return[a.clone().lerp(b,(n-_ci.z)/(_cj.z-_ci.z)),b];if(_cj.z>n)return[a,b.clone().lerp(a,(n-_cj.z)/(_ci.z-_cj.z))];return[a,b]}
function segHits(a,b,c,r){const cl=clipNear(a,b);if(!cl)return false;a=cl[0];b=cl[1];_sa.copy(a).project(cam);_sb.copy(b).project(cam);const asp=innerWidth/innerHeight;_sa.x*=asp;_sb.x*=asp;const dx=_sb.x-_sa.x,dy=_sb.y-_sa.y,l=dx*dx+dy*dy||1e-6,k=clamp(((c.x-_sa.x)*dx+(c.y-_sa.y)*dy)/l,0,1);return Math.hypot(_sa.x+dx*k-c.x,_sa.y+dy*k-c.y)<r}
function fadeMats(P){if(G.mats||!P)return;G.mats=[];P.root.traverse(o=>{if(o.isMesh){const cl=m=>{const c=m.clone();c.transparent=true;c.onBeforeCompile=m.onBeforeCompile;if(m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)c.customProgramCacheKey=m.customProgramCacheKey;c.userData=m.userData;return c};o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material);for(const m of[].concat(o.material))G.mats.push(m)}})}
function seeThrough(P,B,dt){const F=PLAY.bodyFx;fadeMats(P);
 _so.set(0,PY,0).project(cam);const asp=innerWidth/innerHeight;_so.x*=asp;const rr=_sb.set(PR,PY,0).project(cam);const r=Math.hypot(rr.x*asp-_so.x,rr.y-_so.y)*.95;
 let hit=false;for(const sd of['r','l']){const u=F.wp(B['upperarm_'+sd]),e=F.wp(B['lowerarm_'+sd]),h=F.wp(B['hand_'+sd]);if(segHits(u,e,_so,r)||segHits(e,h,_so,r)||h.distanceTo(cam.position)<.56){hit=true;break}}/* audit 2: a hand right up at your eyes (the file, held sideways) goes see-through too */
 const want=hit&&G.dir>0?.28:1;G.fade=(G.fade??1)+(want-(G.fade??1))*(1-Math.exp(-dt*10));setFade(G.fade)}
// the copies are see-through-capable from the start and only their opacity changes: switching 'transparent' on and off rebuilt the
// body's shaders every time your arm crossed the end (frames of up to 2 s on a slow processor)
function setFade(f){if(!G.mats)return;const o=f<.99?f:1;for(const m of G.mats)m.opacity=o}
function judge(){let s=0;for(const v of G.clean)s+=Math.min(1,v);const pct=s/NB,miss=new Set();for(let k=0;k<NB;k++)if(G.clean[k]<.6)miss.add(clockOf(phOfBin(k)));
 const misses=[...miss].sort((a,b)=>a-b),flats=[...new Set(G.flats)],list=a=>a.slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
 let line;if(!misses.length&&!flats.length)line="Griff: That's bright all the way round and the land's still square. Good.";
 else if(flats.length&&!misses.length)line=`Griff: Easy on it. You rounded my land at ${list(flats)}. I'll file that flat. Tap Touch it up and go round once more, keep it moving.`;
 else if(misses.length&&!flats.length)line=`Griff: Missed some at ${list(misses)}. Scale left in there shows up as porosity on the X-ray. Tap Touch it up and go round again.`;
 else line=`Griff: Missed ${list(misses)} and rounded the land at ${list(flats)}. Tap Touch it up, keep the disc moving.`;
 return{clean:Math.round(pct*100),misses,flats,time:Math.round(G.t),line}}
// ---------- the tool: camera, thumb, grinder, steel
const _e=new THREE.Vector3(),_f=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Vector3(),_n=new THREE.Vector3(),_h=new THREE.Vector3(),_z=new THREE.Vector3(),_m=new THREE.Matrix4(),_p=new THREE.Vector3(),_cr=new THREE.Vector3(),_cu=new THREE.Vector3();
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
let cue=null;addEventListener('DOMContentLoaded',()=>{cue=$('cue');$('tdone').addEventListener('click',e=>{e.stopPropagation();finish()});$('tback').addEventListener('click',e=>{e.stopPropagation();leave()})});
function thumbAngle(){// where your thumb points round the pipe end on screen -> angle round the pipe
 _p.set(0,PY,0).project(cam);const cx=(_p.x+1)/2*innerWidth,cy=(1-_p.y)/2*innerHeight,dx=G.sx-cx,dy=cy-G.sy;if(Math.hypot(dx,dy)<16)return null;return screenDir(dx,dy)}
function screenDir(dx,dy){_cr.set(1,0,0).applyQuaternion(cam.quaternion);_cu.set(0,1,0).applyQuaternion(cam.quaternion);return Math.atan2(_cr.x*dx+_cu.x*dy,_cr.y*dx+_cu.y*dy)}
// A thumb on the pipe end steers the disc to where it points. Anywhere else (a right thumb resting at the side of a phone) it turns the
// disc round the rim as far as its own circling turns. Checked every move: the pipe swings into view as you kneel, so where it sits
// on screen when the thumb lands is not where it ends up.
// (Shad 10 Dec, on his phone: buffing "forever" and "it doesn't seem like it's even helping": a thumb circling at the side only ever
// pointed one way from the pipe's middle, so the disc sat on one spot, 17 % clean and overheating.)
const _q=new THREE.Vector3();
function nearEnd(){if(innerWidth<innerHeight)return false;// held upright the end fills the screen: circling anywhere (tracing the rim is circling too)
 _p.set(0,PY,0).project(cam);const cx=(_p.x+1)/2*innerWidth,cy=(1-_p.y)/2*innerHeight;let rr=0;
 for(const q of[[PR,PY],[0,PY+PR]]){_q.set(q[0],q[1],0).project(cam);rr=Math.max(rr,Math.hypot((_q.x+1)/2*innerWidth-cx,(1-_q.y)/2*innerHeight-cy))}
 return Math.hypot(G.sx-cx,G.sy-cy)<Math.max(50,(innerWidth<innerHeight?1:1.3)*rr)}// held upright the end fills the screen: only right on it
function circleStep(){const dx=G.sx-G.rx,dy=G.ry-G.sy;if(Math.hypot(dx,dy)<6)return;const h=screenDir(dx,dy);G.rx=G.sx;G.ry=G.sy;
 if(G.rh!=null){const dh=wrapA(h-G.rh);if(Math.abs(dh)<1.3)G.target=wrapA(G.ph+clamp(wrapA(G.target-G.ph)+dh,-1.5,1.5))}G.rh=h}
const TOOL={
 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;G.touch=true;
   G.rx=G.sx;G.ry=G.sy;G.rh=null;G.target=G.ph;{const a=thumbAngle();if(a!=null){G.ph=G.target=a}}return}
  if(e.pointerId!==G.pid)return;G.sx=e.clientX;G.sy=e.clientY;if(type==='up'){G.pid=null;G.touch=false}},
 body:true,
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);
  // your eyes, crouched at the end: steady (smoothed head bob), looking at the pipe end; your body shifts a little toward the far side when you reach
  // you kneel off the near (+x) side of the end and lean a little toward wherever the disc is
  const P=PLAY.me;if(G.dir>0){const tx=STANCE.x+.08*Math.sin(G.ph);G.bx+=(tx-G.bx)*(1-Math.exp(-dt*2));G.bz=STANCE.z;S.x=G.bx;S.z=G.bz;S.yaw=Math.atan2(-G.bx,-G.bz)-Math.PI}
  // over your shoulder: behind and above your left shoulder, zoomed in on the pipe end; you see your own arms on the grinder
  const fw=_f.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw)),lf=_s.set(-fw.z,0,fw.x);_e.set(.03,.98,-1.0);// out in front of the end, a little above: your body kneels off to the left
  if(!G.eye)G.eye=_e.clone();G.eye.lerp(_e,1-Math.exp(-dt*4));TC.copy(G.eye);
  const fb=innerWidth/innerHeight<1?78:62,fz=lerp(fb,innerWidth/innerHeight<1?52:38,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  LO.position.copy(TC);LO.lookAt(.01,PY-.03,.03);g1.q.copy(LO.quaternion);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;setFade(1);GR.visible=SLR.visible=SLL.visible=false;SPARKL.intensity=0;FILL.intensity=0;$('camb').style.display='';
   window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false)}}};
function stepBuff(dt,t){LKS.value=PLAY.job.lineup?1:0;if(SPARKS)stepSparks(dt);if(!G.on)return;
 if(G.dir>0&&G.glide>=1)G.t+=dt;
 // the grinder chases your thumb round the rim, with weight
 // Shad 10 Dec: "it doesn't follow my finger so well": he chose the disc right under his finger. Wherever your finger is, the disc sits
 // on the rim at that angle from the pipe's middle, and slides round with it (the circling-anywhere mode is gone).
 if(G.touch){const a=thumbAngle();if(a!=null)G.target=a}
 const d=wrapA(G.target-G.ph),mx=W_MAX*dt,stepA=G.touch?clamp(d,-mx,mx):0;G.ph=wrapA(G.ph+stepA);G.w+=(Math.abs(stepA)/Math.max(dt,1e-4)-G.w)*(1-Math.exp(-dt*8));
 G.c+=((G.touch&&G.dir>0?1:0)-G.c)*(1-Math.exp(-dt*(G.touch?9:6)));G.spin+=((G.touch?1:0)-G.spin)*(1-Math.exp(-dt*(G.touch?6:1.5)));
 const on=G.c>.6;
 // pose: disc tipped onto the bevel at angle ph, motor back toward you, a little chatter when it bites
 const rad=_n.set(Math.sin(G.ph),Math.cos(G.ph),0).clone(),rp=new THREE.Vector3(rad.x*PR,PY+rad.y*PR,0);
 _n.set(0,0,-1).addScaledVector(rad,1).normalize();
 _c.copy(rp).addScaledVector(rad,.055).addScaledVector(_n,lerp(.04,.006,G.c));
 // the motor points back toward your shoulders (but not across the face of the pipe) and a little out from the rim
 // the motor runs round the rim toward your side and a little out: on the far side the handle comes up over the top, so your arm reaches over, not across the face
 const P=PLAY.me;_s.copy(P?PLAY.bodyFx.wp(P.bones.spine_03):cam.position).sub(rp);const t1=_p.set(Math.cos(G.ph),-Math.sin(G.ph),0),k=clamp(t1.dot(_s)/.12,-1,1);
 _h.copy(t1).multiplyScalar(k*.45).addScaledVector(rad,1).add(_f.set(0,0,-.06));/* audit 2: the motor sticks out from the rim (your hands at the rim's edge), not back at your face */
 _h.addScaledVector(_n,-_h.dot(_n)).normalize();_z.crossVectors(_h,_n).normalize();
 _m.makeBasis(_h,_n,_z);GR.quaternion.setFromRotationMatrix(_m);GR.position.copy(_c).addScaledVector(_n,GR.userData.reach||.09);// the cup's knot tips (or the flap disc face) on the steel
 if(on)GR.position.add(_p.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.0012));
 GR.userData.disc.rotation.y+=dt*60*G.spin;
 GR.updateMatrixWorld(true);
 // your arms: hands onto the back handle and the side handle, fingers wrapped round them
 if(P&&PLAY.bodyFx){const F=PLAY.bodyFx,B=P.bones,gr=GR.localToWorld(GR.userData.gripR.clone()),gl=GR.localToWorld(GR.userData.gripL.clone());
  const ax=_p.set(1,0,0).applyQuaternion(GR.quaternion).clone(),ay=_p.set(0,1,0).applyQuaternion(GR.quaternion).clone(),az=_p.set(0,0,1).applyQuaternion(GR.quaternion).clone();
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,gr.clone().addScaledVector(ay,.035).addScaledVector(az,-.01));F.rotTo(B.hand_r,F.wp(B.middle_01_r).sub(F.wp(B.hand_r)),ay.clone().multiplyScalar(-.6).addScaledVector(az,1));
  F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,gl.clone().addScaledVector(ay,.03).addScaledVector(ax,-.01));F.rotTo(B.hand_l,F.wp(B.middle_01_l).sub(F.wp(B.hand_l)),ay.clone().multiplyScalar(-.6).addScaledVector(ax,1));
  P.root.updateMatrixWorld(true);seeThrough(P,B,dt)}
 else{aimArm(SLR,GR.userData.R?GR.userData.R.localToWorld(_p.set(-.17,0,0)).clone():GR.position,.26)}
 // the steel: clean where the disc rides, heat where it sits on bright metal
 const u=uOf(G.ph),k0=Math.floor(u*NB);let dirtyHere=0,hot=0;
 if(on&&ready){const allBright=G.pct>.98,eff=1-.6*clamp((G.w-2.2)/1.2,0,1),dwell=G.w<.15?1:.12;// only really sitting still heats it; moving steadily never will
  for(let j=-HW;j<=HW;j++){const k=((k0+j)%NB+NB)%NB,wg=1-Math.pow(Math.abs(j)/(HW+1),2);
   if(G.clean[k]<1){G.clean[k]=Math.min(1.2,G.clean[k]+dt*RATE*eff*wg);dirtyHere=Math.max(dirtyHere,1-G.clean[k])}
   else if(!allBright)G.heat[k]+=dt*.5*dwell*wg;hot=Math.max(hot,G.heat[k])}
  const x=u*EW;
  if(hot>.55){const hk=C.heat.getContext('2d'),a=Math.min(.5,dt*1.2*(hot-.5));hk.fillStyle=hot>1?`rgba(70,90,170,${a})`:`rgba(196,150,70,${a})`;for(const ox of[-EW,0,EW]){hk.beginPath();hk.ellipse(x+ox,rowPx(.36),EW*.02,rowPx(.07),0,0,7);hk.fill()}}
  if(hot>.6&&!G.warned){G.warned=true;PLAY.say('Griff: Keep it moving or you\'ll round the land!',3)}
  if(hot>1){const c=clockOf(G.ph);if(!G.flats.includes(c))G.flats.push(c)}
  if(t-G.lastComp>.1){composeEnd();G.lastComp=t}
  // sparks leave the contact along the disc's spin, outward and down
  const tan=_z.crossVectors(_n,rad).normalize();emit(rp.clone().addScaledVector(_n,.004),tan.clone().multiplyScalar(-1).addScaledVector(rad,.35).add(_p.set(0,-.25,-.4)),.4,6,Math.round(dt*1100));
  SPARKL.intensity=.5+Math.random()*.4;SPARKL.position.copy(rp).addScaledVector(rad,.14).addScaledVector(_n,.12)}
 else SPARKL.intensity=0;
 for(let k=0;k<NB;k++)if(G.heat[k]>0)G.heat[k]=Math.max(0,G.heat[k]-dt*.12);
 // sound: the motor sags when the disc bites
 if(window.SITE_SOUND&&SITE_SOUND.tool)SITE_SOUND.tool('grinder.mp3',G.spin>.05&&G.dir>0,1.06-.16*G.c,on?94:86,rp);
 // the cue at the disc: green on dirty steel, white when it's bright, amber then red if you sit on it
 if(cue){const show=G.dir>0&&G.glide>=1&&(G.touch||G.c>.1);cue.style.display=show?'block':'none';
  if(show){_p.copy(rp).project(cam);cue.style.left=((_p.x+1)/2*innerWidth)+'px';cue.style.top=((1-_p.y)/2*innerHeight)+'px';
   cue.style.borderColor=hot>1?'#ff3b2f':hot>.55?'#ffb020':dirtyHere>.05?'#4ee27a':'rgba(255,255,255,.8)'}}
 // done when it's bright all round (or you say so)
 let s=0;for(const v of G.clean)s+=Math.min(1,v);G.pct=s/NB;
 if(G.dir>0&&G.glide>=1){$('tdone').style.display=G.pct>.9?'block':'none';if(G.pct>.98&&G.touch&&!G.toldLift){G.toldLift=true;PLAY.say("Griff: That's bright all round. Lift off.",3)}if(G.pct>.98&&!G.touch&&G.touched){G.doneT=(G.doneT||0)+dt;if(G.doneT>.9){G.doneT=0;finish()}}else G.doneT=0}}
// test hooks
window.__B={G,enter,finish,leave,reset,uOf,clockOf,fadeMats:P=>fadeMats(P),ready:()=>ready,hands:v=>{GR.visible=v;SPARKS.visible=v},
 fill:v=>{G.clean.fill(v);composeEnd()},
 uvAt:ph=>{const p=new THREE.Vector3(Math.sin(ph)*(PR-.002),PY+Math.cos(ph)*(PR-.002),.002),rc=new THREE.Raycaster(cam.position.clone(),p.sub(cam.position).normalize());const h=rc.intersectObject(endMesh)[0];return h?h.uv.x:null}};
})();
