'use strict';
// parts/sideboom.js: the line-up sideboom (pipelayer), replacing sideboom() in index.html.
// A dozer-based tractor: elevated-sprocket tracks with grousered shoes packed with snow, engine hood and grille at the front,
// cab with its light on at the rear, tapered lattice A-frame boom hinged on the left track frame (pipe side), slab counterweight
// on a fold-out frame on the right, winch drums and gantry at the rear, reeved boom-hoist and load lines, hook block, nylon sling.
// Faded yellow paint (CC0 painted metal, chipped) mapped in world space so merged parts never stretch, grime low down, snow on top.
// Local frame: x along the tracks with the FRONT at -x, y up, +z toward the pipe (the operator's left, where the boom is).
PARTS.sideboom=function(){
 const g=new T.Group(),k=new Kit(),TL2=new T.TextureLoader(),PI=Math.PI;
 const ld=(n,srgb)=>{const t=TL2.load('parts/tex/sideboom_'+n+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=T.sRGBEncoding;return t};
 const snowT=ld('snow_diff',true),paintD=ld('paint_diff',true),paintR=ld('paint_rough'),steelD=ld('steel_diff',true),steelR=ld('steel_rough');
 let sd=11;const r=(a,b)=>{sd=(sd*16807)%2147483647;return a+(sd/2147483647)*(b-a)};
 // world-space (triplanar) texture, grime low down, snow on surfaces facing up. Per-material numbers go in uniforms so one program serves all.
 function tri(o,map,rough,S,gr,sn,em=0){const m=new T.MeshStandardMaterial(Object.assign({map,roughnessMap:rough},o));
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tE:{value:em},tS:{value:S},tG:{value:gr},tN:{value:sn},tSnow:{value:snowT}});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTP,vTN;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvTP=(modelMatrix*vec4(transformed,1.)).xyz;vTN=normalize(mat3(modelMatrix)*objectNormal);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vTP,vTN;uniform float tS,tG,tN,tE;uniform sampler2D tSnow;
vec4 trip(sampler2D s,vec3 p,vec3 w){return texture2D(s,p.zy)*w.x+texture2D(s,p.xz)*w.y+texture2D(s,p.xy)*w.z;}`)
    .replace('#include <map_fragment>',`vec3 tw=pow(abs(vTN),vec3(4.));tw/=dot(tw,vec3(1.));vec3 tp=vTP*tS;
diffuseColor*=trip(map,tp,tw);vec4 sc=texture2D(tSnow,vTP.xz*.6);
float gr=smoothstep(1.25,.2,vTP.y)*tG*(.75+.5*sc.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.088,.075),gr*.8);
float sn=smoothstep(.6,.92,vTN.y)*tN;sn=clamp(sn*smoothstep(.25,.75,sc.r*1.15),0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.86)*(.75+.35*sc.rgb),sn);totalEmissiveRadiance+=diffuseColor.rgb*tE;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*trip(roughnessMap,tp,tw).g;roughnessFactor=mix(roughnessFactor,.95,max(gr*.8,sn));')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(sn,gr*.6);')};
  return m}
 M.sb_paint=tri({color:0xf2dfb0,roughness:1,metalness:.3},paintD,paintR,.6,1,1,.03);
 M.sb_paint2=tri({color:0xd8c290,roughness:1,metalness:.3},paintD,paintR,.6,1,1,.03);
 M.sb_hood=tri({color:0xf2dfb0,roughness:1,metalness:.3},paintD,paintR,.6,1,.12,.03);// the hood is warm: little snow sticks
 M.sb_steel=tri({color:0x9a9188,roughness:1,metalness:.6},steelD,steelR,1.3,.5,1);
 M.sb_snow=tri({color:0xf4f7fc,roughness:1,metalness:0},snowT,paintR,.25,0,0);
 M.sb_glass=new T.MeshStandardMaterial({color:0x1c2733,roughness:.06,metalness:.4,transparent:true,opacity:.42,depthWrite:false});
 M.sb_cabin=new T.MeshBasicMaterial({color:DAY?new T.Color(.05,.05,.055):new T.Color(.55,.36,.17)});// cab interior lit by the dome light
 M.sb_lamp=new T.MeshBasicMaterial({color:DAY?new T.Color(.5,.52,.55):new T.Color(8,7.6,6.8)});
 M.sb_amber=new T.MeshBasicMaterial({color:DAY?new T.Color(.45,.2,.03):new T.Color(2.2,1,.12)});
 M.sb_rubber=new T.MeshStandardMaterial({color:0x111214,roughness:.7,metalness:.1});
 M.sb_chrome=new T.MeshStandardMaterial({color:0xc9ced3,roughness:.2,metalness:1});
 M.sb_haz=new T.MeshStandardMaterial({roughness:.6,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(256,256,(d,w,h)=>{
  d.fillStyle='#c9a03a';d.fillRect(0,0,w,h);d.fillStyle='#141414';for(let i=-4;i<8;i+=2){d.beginPath();d.moveTo(i*w/4,0);d.lineTo((i+1)*w/4,0);d.lineTo((i+1)*w/4-h,h);d.lineTo(i*w/4-h,h);d.fill()}
  for(let i=0;i<500;i++){d.fillStyle=`rgba(${r(60,120)|0},${r(55,100)|0},${r(45,80)|0},${r(.2,.7)})`;d.fillRect(r(0,w),r(0,h),r(1,7),r(1,4))}})});
 M.sb_num=new T.MeshStandardMaterial({roughness:.55,metalness:.1,transparent:true,alphaTest:.4,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(512,256,(d,w,h)=>{
  d.clearRect(0,0,w,h);d.fillStyle='#ecebe4';d.font='bold 210px Arial Black, Arial, sans-serif';d.textAlign='center';d.textBaseline='middle';d.fillText('31',w/2,h/2+8);
  d.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){d.fillStyle=`rgba(0,0,0,${r(.3,1)})`;d.fillRect(r(0,w),r(0,h),r(1,10),r(1,3))}})});
 M.sb_plate=new T.MeshStandardMaterial({roughness:.5,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(256,128,(d,w,h)=>{d.fillStyle='#17181a';d.fillRect(0,0,w,h);d.strokeStyle='#d8d6cc';d.lineWidth=5;d.strokeRect(8,8,w-16,h-16);
  d.fillStyle='#efede6';d.font='bold 92px Arial Black, Arial, sans-serif';d.textAlign='center';d.textBaseline='middle';d.fillText('31',w/2,h/2+5);for(let i=0;i<160;i++){d.fillStyle=`rgba(90,80,60,${r(.2,.6)})`;d.fillRect(r(0,w),r(0,h),r(1,5),r(1,3))}})});
 M.sb_sling=new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide,map:canvasTex(64,256,(d,w,h)=>{d.fillStyle='#3b74d0';d.fillRect(0,0,w,h);
  d.fillStyle='rgba(255,255,255,.07)';for(let y=0;y<h;y+=3)d.fillRect(0,y,w,1);d.fillStyle='#1d3c74';d.fillRect(0,0,w,5);d.fillRect(0,h-5,w,5);d.fillRect(0,h/2-2,w,4)})});
 M.sb_sling.map.wrapS=M.sb_sling.map.wrapT=T.RepeatWrapping;
 const add=(m,geo,p,rot)=>k.add(m,geo,p||V(0,0,0),rot);
 // ---------------- tracks: elevated sprocket, front and rear idlers, shoes with grousers, links, rollers, packed snow
 const SH=.088,FI=[-1.8,SH+.38,.38],RI=[1.62,SH+.32,.32],SP=[1.02,1.03,.42];// circles on the chain pitch line: x, y, r
 const loop=(()=>{let pts=[];for(const c of[FI,RI,SP])for(let i=0;i<48;i++){const a=i/48*2*PI;pts.push([c[0]+Math.cos(a)*c[2],c[1]+Math.sin(a)*c[2]])}
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  lo.pop();up.pop();return lo.concat(up)})();// convex hull, counter-clockwise
 const segL=[];let LEN=0;for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segL.push(l);LEN+=l}
 const at=s=>{s=((s%LEN)+LEN)%LEN;for(let i=0;i<loop.length;i++){if(s<=segL[i]){const a=loop[i],b=loop[(i+1)%loop.length],f=s/segL[i];return{x:lerp(a[0],b[0],f),y:lerp(a[1],b[1],f),tx:(b[0]-a[0])/segL[i],ty:(b[1]-a[1])/segL[i]}}s-=segL[i]}};
 const NS=Math.round(LEN/.2),shoe=extrudeSide([[-.096,0],[.096,0],[.096,.032],[.024,.04],[.014,SH],[-.014,SH],[-.024,.04],[-.096,.032]],.56,0);
 const linkG=new T.BoxGeometry(.19,.085,.055),snowChunk=new T.BoxGeometry(.06,.045,1);
 const place=(geo,p,zc,off,sc)=>{const q=geo.clone(),m4=new T.Matrix4().makeBasis(V(p.tx,p.ty,0),V(p.ty,-p.tx,0),V(0,0,-1));m4.setPosition(p.x+p.ty*off,p.y-p.tx*off,zc);if(sc)q.scale(1,1,sc);q.applyMatrix4(m4);return q};
 const lumpG=(()=>{let q=new T.IcosahedronGeometry(1,1);q.deleteAttribute('normal');q.deleteAttribute('uv');q=T.BufferGeometryUtils.mergeVertices(q);const P=q.attributes.position;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=1+.18*Math.sin(x*5.1+y*3.7)*Math.cos(z*4.3-x*2.1);P.setXYZ(i,x*n,y*n,z*n)}q.computeVertexNormals();return q})();
 const lumpS=(x,y,z,sx,sy,sz,ry=0)=>k.add('sb_snow',lumpG.clone(),V(x,y,z),[0,ry,0],V(sx,sy,sz));
 for(const zc of[-1,1]){
  for(let i=0;i<NS;i++){const p=at(i*LEN/NS);k.add('sb_steel',place(shoe,p,zc,0));
   for(const dz of[-.17,.17])k.add('dark',place(linkG,p,zc+dz,-.045));
   if(p.tx<.3&&r(0,1)<.75)k.add('sb_snow',place(snowChunk,at(i*LEN/NS+.06),zc+r(-.08,.08),.055,r(.25,.5)));// packed snow between grousers (not on the ground run)
  }
  // track (roller) frame, rollers, idlers, sprocket, final drive
  add('sb_paint',extrudeSide([[-1.86,.43],[-1.52,.33],[1.32,.33],[1.62,.35],[1.62,.5],[1.28,.68],[-1.42,.68],[-1.86,.57]],.34,.025),V(0,0,zc));
  add('sb_paint',extrudeSide([[-1.4,.62],[1.2,.62],[1.2,.7],[-1.4,.7]],.46,.01),V(0,0,zc));// top flange
  for(const x of[-1.28,-.82,-.38,.06,.5,.94])k.cylZ('sb_steel',.1,.36,x,.278,zc,12).cylZ('sb_steel',.125,.04,x,.278,zc-.215,12).cylZ('sb_steel',.125,.04,x,.278,zc+.215,12);
  k.cylZ('sb_steel',.09,.3,-.35,1.07,zc,12).box('sb_paint',-.42,-.28,.66,.98,zc-.06,zc+.06);// carrier roller and its post
  for(const c of[FI,RI]){const rr=c[2]-.085;k.cylZ('sb_steel',rr,.4,c[0],c[1],zc,22).cylZ('sb_steel',rr+.03,.07,c[0],c[1],zc,22).cylZ('dark',rr*.55,.46,c[0],c[1],zc,14)}
  {const pts=[],NT=11;for(let i=0;i<NT;i++){const a=i/NT*2*PI,d=2*PI/NT;for(const[f,rr]of[[-.32,.33],[-.13,.44],[.13,.44],[.32,.33]])pts.push([Math.cos(a+f*d)*rr,Math.sin(a+f*d)*rr])}
   const holes=[];for(let i=0;i<6;i++){const a=i/6*2*PI+.3;holes.push(arc(Math.cos(a)*.21,Math.sin(a)*.21,.055,0,-2*PI,10).slice(0,-1))}
   add('sb_steel',extrudeSide(pts,.11,.012,holes),V(SP[0],SP[1],zc));k.cylZ('dark',.13,.3,SP[0],SP[1],zc,14);
   k.cylZ('sb_paint',.34,.22,SP[0],SP[1],zc-Math.sign(zc)*.3,20).cylZ('sb_paint',.24,.1,SP[0],SP[1],zc-Math.sign(zc)*.18,16)}// final drive housing
  // packed snow: on the frame, in the loop, piled at the front of the idler and pushed up beside the shoes on the ground
  for(let i=0;i<7;i++)lumpS(lerp(-1.3,1.1,i/6)+r(-.1,.1),.72,zc+r(-.08,.08),r(.18,.32),r(.05,.09),r(.15,.22),r(0,3));
  for(let i=0;i<5;i++)lumpS(lerp(-1.1,.8,i/4),.4,zc+r(-.12,.12),r(.15,.22),r(.06,.1),.2,r(0,3));
  lumpS(-2.12,0,zc,.2,.07,.36);lumpS(1.92,.02,zc,.2,.08,.36);
  for(let i=0;i<8;i++)for(const s of[-1,1])lumpS(lerp(-1.95,1.75,i/7)+r(-.1,.1),-.01,zc+s*r(.3,.34),r(.25,.4),r(.04,.07),r(.1,.16),r(-.2,.2))}
 // ---------------- body: main case, fenders, engine hood and grille, front bumper
 add('sb_paint',extrudeSide([[-2.12,.58],[-2.12,1.02],[.3,1.02],[.3,1.56],[1.7,1.56],[1.78,1.4],[1.78,.72],[1.5,.48],[-1.85,.46]],1.34,.03));
 for(const zc of[-1,1])add('sb_paint',extrudeSide([[-.62,1.42],[-.5,1.56],[1.8,1.56],[1.8,1.6],[-.52,1.6],[-.66,1.44]],.62,.012),V(0,0,zc));// fender walkways
 {// hood: rounded shoulders, sides tucked in toward the top, top falling a little toward the radiator guard
  const hs=[[-.52,0],[.52,0],[.52,.6],[.5,.72],...arc(.32,.78,.18,.3,PI/2,4),...arc(-.32,.78,.18,PI/2,PI-.3,4),[-.5,.72],[-.52,.6]];
  const hg=extrudeSide(hs,2.4,.025);hg.rotateY(PI/2);hg.translate(-.89,1.2,0);const P=hg.attributes.position;
  for(let j=0;j<P.count;j++){const x=P.getX(j),f=clamp((x+2.1)/2.4,0,1);P.setY(j,1.2+(P.getY(j)-1.2)*(.9+.1*f))}add('sb_hood',hg)}
 // radiator grille: frame with an opening, louvre bars, black core
 {const o=[[-.58,1.1],[.58,1.1],[.58,1.9],...arc(.44,1.98,.14,-.5,PI/2,4),...arc(-.44,1.98,.14,PI/2,PI+.5,4),[-.58,1.9]];
  add('sb_paint',extrudeSide(o,.14,.025,[[[-.43,1.26],[-.43,1.96],[.43,1.96],[.43,1.26]]]),V(-2.16,0,0),[0,PI/2,0]);
  k.cylZ('sb_paint',.06,.05,-2.16,2.16,0,10);k.add('sb_paint',new T.TorusGeometry(.06,.018,6,10),V(-2.16,2.2,0))}// radiator guard with lifting eye
 k.box('dark',-2.05,.3,1.0,1.24,-.5,.5).box('grille',-2.15,-2.11,1.26,1.96,-.43,.43);for(let i=0;i<10;i++){const y=1.3+i*.068;k.add('sb_hood',new T.BoxGeometry(.012,.06,.86),V(-2.19,y,0),[0,0,.6])}
 k.add('sb_paint',new T.BoxGeometry(.025,.7,.02),V(-2.225,1.61,0));
 // engine side doors with louvres (both sides)
 for(const s of[-1,1]){k.box('dark',-1.75,-.95,1.5,1.85,s*.545-.012,s*.545+.003*s);for(let i=0;i<6;i++)k.add('sb_hood',new T.BoxGeometry(.78,.022,.04),V(-1.35,1.53+i*.056,s*.55),[s*.6,0,0])}
 add('sb_paint',extrudeSide([[0,0],[.16,0],[.2,.06],[.2,.4],[.04,.44],[0,.44]],1.36,.03),V(-2.34,.5,0));// heavy front bumper
 k.add('sb_haz',new T.PlaneGeometry(1.2,.3),V(-2.375,.72,0),[0,-PI/2,0]);
 // headlights on the radiator guard
 for(const z of[-.36,.36]){k.box('dark',-2.2,-2.14,2.12,2.2,z-.02,z+.02);k.add('sb_lamp',new T.CircleGeometry(.055,10),V(-2.302,2.24,z),[0,-PI/2,0]);k.add('dark',new T.CylinderGeometry(.07,.07,.1,10),V(-2.25,2.24,z),[0,0,PI/2])}
 // exhaust stack with a bent rain tube, air precleaner bowl
 k.cylY('dark',.07,.86,-1.25,2.55,-.26,10).add('dark',new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-1.25,2.96,-.26),V(-1.25,3.1,-.26),V(-1.12,3.12,-.26)),6,.07,10),V(0,0,0));
 k.cylY('dark',.1,.14,-1.25,2.2,-.26,10).cylY('sb_hood',.05,.3,-.45,2.32,.28,10).cylY('dark',.11,.2,-.45,2.55,.28,12,.13).cylY('dark',.13,.04,-.45,2.67,.28,12);
 // ---------------- cab (rear), with ROPS posts, glass, lit interior, roof lights and the beacon
 const C0=.34,C1=1.72,CW=.74,CY0=1.6,CY1=3.0;
 for(const x of[C0,C1])for(const z of[-CW,CW])k.box('sb_paint',x-.05,x+.05,CY0,CY1,z-.05,z+.05);
 for(const z of[-CW,CW])k.box('sb_paint',1.02,1.07,CY0,CY1,z-.035,z+.035).box('sb_paint',C0,C1,1.92,1.97,z-.04,z+.04);
 k.box('sb_paint',C0,C1,CY0,1.93,-CW-.02,-CW+.02).box('sb_paint',C0,C1,CY0,1.93,CW-.02,CW+.02).box('sb_paint',C1-.02,C1+.02,CY0,2.05,-CW,CW).box('sb_paint',C0-.02,C0+.02,CY0,2.18,-CW,CW).box('sb_paint',C1-.03,C1+.03,2.92,2.98,-CW,CW);
 {const s=new T.Shape(),x0=C0-.12,x1=C1+.1,z0=-CW-.12,z1=CW+.12,rr=.08;s.moveTo(x0+rr,z0);s.lineTo(x1-rr,z0);s.quadraticCurveTo(x1,z0,x1,z0+rr);s.lineTo(x1,z1-rr);s.quadraticCurveTo(x1,z1,x1-rr,z1);s.lineTo(x0+rr,z1);s.quadraticCurveTo(x0,z1,x0,z1-rr);s.lineTo(x0,z0+rr);s.quadraticCurveTo(x0,z0,x0+rr,z0);
  const roof=new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:3});roof.rotateX(PI/2);roof.translate(0,CY1+.1,0);add('sb_paint',roof)}
 k.box('sb_glass',C0-.01,C0+.01,2.18,2.94,-CW+.05,CW-.05).box('sb_glass',C1-.01,C1+.01,2.05,2.94,-CW+.05,CW-.05);
 for(const z of[-CW,CW])k.box('sb_glass',C0+.05,C1-.05,1.97,2.94,z-.01,z+.01);
 // interior: lit roof liner and back wall, seat, levers, the operator's console
 k.box('sb_cabin',C0+.05,C1-.05,2.9,2.93,-CW+.05,CW-.05).box('sb_cabin',C1-.06,C1-.04,1.65,2.9,-CW+.05,CW-.05).box('sb_cabin',C0+.05,C1-.05,1.6,1.64,-CW+.05,CW-.05);
 k.box('dark',1.05,1.55,1.64,2.05,-.28,.28).box('dark',1.42,1.56,2.05,2.6,-.27,.27).box('dark',.5,.8,1.64,2.25,-.6,-.35).box('dark',.38,.55,1.64,2.28,-.55,.55);
 for(const[x,z]of[[.78,-.4],[.84,-.48],[.78,.35],[.86,.45]])k.rod('black',V(x,1.95,z),V(x+.08,2.35,z),.014,5);
 k.box('sb_lamp',1.0,1.12,2.88,2.9,-.06,.06);
 k.box('black',1.14,1.4,2.04,2.52,-.19,.19).add('black',new T.SphereGeometry(.1,8,6),V(1.22,2.66,0)).add('gauge',new T.SphereGeometry(.125,10,5,0,2*PI,0,PI/2),V(1.22,2.7,0),[0,0,.15]);// operator, white hard hat
 for(const z of[-CW-.06,CW+.06])k.rod('sb_paint',V(C0-.06,1.78,z),V(C0-.06,2.7,z),.018,6).rod('sb_paint',V(C1+.06,1.7,z),V(C1+.06,2.6,z),.018,6);// grab handles
 for(const[a,b,c]of[[V(.2,1.45,-.7),V(.05,1.8,-.9),V(0,1.72,-.82)],[V(-.1,1.45,-.7),V(-.2,1.75,-.95),V(0,1.72,-.8)]])k.add('black',new T.TubeGeometry(new T.QuadraticBezierCurve3(a,b,c),8,.016,5));// hoses to the counterweight ram
 // roof gear: work lights, beacon, antenna
 const LAMPS=[[C0-.02,3.2,.58,-1],[C0-.02,3.2,-.58,-1],[C1+.02,3.2,.58,1],[C1+.02,3.2,-.58,1],[.6,3.2,CW+.05,0]];
 for(const[x,y,z,d]of LAMPS){const ry=d?(d<0?-PI/2:PI/2):0;k.add('dark',new T.BoxGeometry(.2,.15,.1),V(x,y,z),[0,ry,0]);k.add('sb_lamp',new T.PlaneGeometry(.16,.11),V(x+(d?d*.051:0),y,z+(d?0:.051)),[0,d?(d<0?-PI/2:PI/2):0,0]);k.box('dark',x-.015,x+.015,3.1,y-.07,z-.015,z+.015)}
 k.cylY('dark',.08,.05,1.45,3.17,-.5,12).add('sb_amber',new T.SphereGeometry(.07,10,6,0,2*PI,0,PI/2),V(1.45,3.19,-.5)).rod('black',V(1.6,3.17,.5),V(1.6,4.2,.5),.006,4);
 // ---------------- counterweight on its fold-out frame (right side, -z)
 const CZ=-1.72,CD=.44;
 for(let i=0;i<6;i++){const y0=.56+i*.235,h=.19,Lh=[.78,.92,1.02,1.08,1.08,1.08][i],dz=i%2?.025:0;
  add(i%2?'sb_paint2':'sb_paint',extrudeSide([[-Lh,0],[Lh,0],[Lh+.05,.05],[Lh+.05,h-.05],[Lh,h],[-Lh,h],[-Lh-.05,h-.05],[-Lh-.05,.05]],CD-dz*2,.03),V(0,y0,CZ));
  k.box('black',-Lh+.1,Lh-.1,y0+h+.01,y0+.235-.01,CZ-CD/2+.06,CZ+CD/2-.06);
  for(const s of[-1,1])k.add('sb_haz',new T.PlaneGeometry(CD-dz*2,h-.1),V(s*(Lh+.083),y0+h/2,CZ),[0,s*PI/2,0])}
 for(const x of[-.7,.7]){k.rod('sb_steel',V(x,.5,CZ-CD/2-.05),V(x,2.0,CZ-CD/2-.05),.035,8).cylY('dark',.06,.05,x,.52,CZ-CD/2-.03,6).cylY('dark',.06,.05,x,1.98,CZ-CD/2-.03,6)}
 k.box('sb_paint',-1.0,1.0,1.94,2.06,CZ-.28,CZ+.28);
 for(const x of[-.72,.72]){add('sb_paint',extrudeSide([[0,0],[.75,.32],[.75,.48],[0,.18]],.1,.02),V(x,1.58,-.82),[0,PI/2,0])}
 k.rod('dark',V(0,1.68,-.78),V(0,1.95,-1.25),.07,10).rod('sb_chrome',V(0,1.95,-1.25),V(0,2.02,-1.5),.035,8);
 k.add('sb_num',new T.PlaneGeometry(1.5,.75),V(0,1.25,CZ-CD/2-.036),[0,PI,0]);
 for(const s of[-1,1])k.add('sb_plate',new T.PlaneGeometry(.56,.28),V(-.42,1.7,s*.553),[0,s<0?PI:0,0]);
 // ---------------- rear: winch drums in their housing, gantry with the lower boom block
 add('sb_paint',extrudeSide([[1.76,.75],[2.25,.78],[2.3,.85],[2.3,1.7],[2.2,1.75],[1.76,1.75]],1.2,.03));
 k.cylZ('dark',.2,.95,2.02,1.62,0,18).cylZ('sb_steel',.27,.05,2.02,1.62,-.5,18).cylZ('sb_steel',.27,.05,2.02,1.62,.5,18);
 k.add('sb_haz',new T.PlaneGeometry(1.1,.4),V(2.32,1.05,0),[0,PI/2,0]);
 const GT=V(1.95,3.55,-.78);
 k.rod('sb_paint',V(1.9,1.75,-.25),GT,.06,8).rod('sb_paint',V(1.9,1.6,-1.25),GT,.06,8).rod('sb_paint',V(2.25,1.75,-.75),GT,.05,8);
 k.box('sb_paint',GT.x-.14,GT.x+.14,GT.y-.12,GT.y+.18,GT.z-.12,GT.z+.12).cylZ('dark',.13,.18,GT.x,GT.y+.06,GT.z,14);
 // ---------------- boom: tapered lattice A-frame hinged low on the left track frame
 const H=+QS.get('boomh')||5.6,R=3.9,TIP=V(0,H,R),APX=V(0,H-.28,R-.26),F0=V(-1.22,.8,1.42),F1=V(1.22,.8,1.42);
 for(const f of[F0,F1]){add('sb_paint',extrudeSide([[-.3,0],[.3,0],[.14,.42],[-.14,.42]],.2,.015),V(f.x,.5,1.25));k.add('sb_paint',new T.CylinderGeometry(.12,.12,.32,14),f.clone(),[0,0,PI/2]).add('dark',new T.CylinderGeometry(.05,.05,.5,8),f.clone(),[0,0,PI/2])}
 const nA=F1.clone().sub(F0).cross(APX.clone().sub(F0)).normalize();
 const chord=(f,s,sgn)=>{const d=lerp(.36,.12,s);return f.clone().lerp(APX,s).add(nA.clone().multiplyScalar(sgn*d/2))};
 const NB=10;
 for(const f of[F0,F1]){for(const sg of[-1,1])k.rod('sb_paint',chord(f,0,sg),chord(f,1,sg),.062,8);
  for(let i=0;i<NB;i++){const s0=i/NB,s1=(i+1)/NB;k.rod('sb_paint',chord(f,s0,i%2?1:-1),chord(f,s1,i%2?-1:1),.024,5)}}
 for(let i=1;i<9;i++){const s=i/10;for(const sg of[-1,1])k.rod('sb_paint',chord(F0,s,sg),chord(F1,s,sg),.03,6);
  if(i<8){const s2=(i+1)/10;k.rod('sb_paint',chord(F0,s,1),chord(F1,s2,1),.022,5);k.rod('sb_paint',chord(F1,s,-1),chord(F0,s2,-1),.022,5)}}
 // boom head: cheek plates round the tip sheaves
 const head=[[R-.62,H-.72],[R-.4,H-.76],...arc(R-.02,H,.21,-.9,2.5,8)];
 for(const x of[-.2,.2])add('sb_paint',extrudeSide(head.map(p=>[p[0],p[1]]),.035,.01),V(x,0,0),[0,-PI/2,0]);
 for(const x of[-.12,-.04,.04,.12])k.add('dark',new T.CylinderGeometry(.19,.19,.05,16),V(x,H,R-.02),[0,0,PI/2]);
 k.add('sb_steel',new T.CylinderGeometry(.045,.045,.5,8),V(0,H,R-.02),[0,0,PI/2]);
 // boom light, aimed down at the hook
 const BL=chord(F1,.42,1).add(V(-.15,0,.12));k.add('dark',new T.BoxGeometry(.18,.14,.1),BL,[.9,0,0]);
 // ---------------- wire rope: boom hoist (5 parts, tip to gantry), load line from the drum, 4 parts down to the hook block
 for(let i=0;i<5;i++){const dx=(i-2)*.035;k.rod('cable',V(dx,H+.05,R-.1),GT.clone().add(V(dx,.1,0)),.011,4)}
 k.rod('cable',V(2.02,1.82,-.2),GT.clone().add(V(0,0,.1)),.011,4).rod('cable',V(2.02,1.82,.2),GT.clone().add(V(.05,0,.12)),.011,4).rod('cable',GT.clone().add(V(.12,.12,0)),V(.12,H+.1,R-.12),.011,4);
 const hookY=PY+1.25,BC=hookY+.45,LIVE=!!window.LOAD_LIVE,kh=LIVE?new Kit():k,addh=(m,geo,p,rot)=>kh.add(m,geo,p||V(0,0,0),rot),LLS=[];
 for(const[i,dx]of[-.09,-.03,.03,.09].entries()){const dz=i%2?-.15:.15,a=V(dx,H-.02,R+dz-.02),b=V(dx,BC+.06,R+dz*.9+.02);if(LIVE)LLS.push([a,b]);else k.rod('cable',a,b,.011,4)}
 // hook block: cheek plates, sheaves, crosshead, swivel, forged hook
 const blk=[[-.14,-.17],[.14,-.17],...arc(0,.03,.19,-.6,PI+.6,12)];
 for(const x of[-.15,.15])addh('sb_paint',extrudeSide(blk.map(p=>[p[0]+R,p[1]+BC]),.03,.01),V(x,0,0),[0,-PI/2,0]);
 for(const x of[-.09,-.03,.03,.09])kh.add('dark',new T.CylinderGeometry(.16,.16,.045,14),V(x,BC+.05,R+.02),[0,0,PI/2]);
 kh.add('sb_steel',new T.CylinderGeometry(.05,.05,.38,8),V(0,BC+.05,R),[0,0,PI/2]).box('sb_steel',-.16,.16,BC-.26,BC-.18,R-.1,R+.1).cylY('sb_steel',.05,.1,0,BC-.3,R,10);
 const HR=.07,HT=.026,hc=V(0,hookY-.03,R);
 const hookPts=[V(0,BC-.3,R),V(0,hookY+.07,R),V(-.045,hookY+.0,R)];for(let i=0;i<=12;i++){const a=PI+i/12*(PI+.45);hookPts.push(V(Math.cos(a)*HR,hc.y+Math.sin(a)*HR,R))}
 kh.add('sb_steel',new T.TubeGeometry(new T.CatmullRomCurve3(hookPts),24,HT,8),V(0,0,0));
 kh.add('sb_steel',new T.SphereGeometry(HT*1.1,8,6),hookPts[hookPts.length-1]);
 kh.add('sb_paint',new T.BoxGeometry(.012,.12,.03),V(.05,hookY+.04,R),[0,0,-.5]);// safety latch
 k.build(g);
 const SBS=QS.get('sbs')==='near'?1:-1;g.position.set(SBS*R,0,SZ);g.rotation.y=-SBS*PI/2;scene.add(g);g.updateMatrixWorld(true);
 const W=p=>g.localToWorld(p.clone());
 // ---------------- the nylon sling: over the hook, down both sides of the joint and under it (built as a flat ribbon in world space)
 {const hb=W(V(0,hc.y-HR,R)),RR=HT+.008,PR2=PR+.008,pts=[];
  for(let i=0;i<=6;i++){const a=PI*.92-i/6*PI*.84;pts.push(V(hb.x+Math.cos(a)*RR,hb.y+Math.sin(a)*RR,hb.z))}
  pts.push(V(hb.x+.06,hb.y-.25,hb.z));for(let i=0;i<=14;i++){const a=-i/14*PI;pts.push(V(Math.cos(a)*PR2,PY+Math.sin(a)*PR2,hb.z))}pts.push(V(hb.x-.06,hb.y-.25,hb.z));
  const c=new T.CatmullRomCurve3(pts,true,'centripetal'),N=140,pos=[],uv=[],idx=[],w=.06,th=.006;
  for(let i=0;i<=N;i++){const u=i/N,p=c.getPointAt(u%1),t=c.getTangentAt(u%1),n=V(-t.y,t.x,0).normalize();
   for(const[a,b]of[[1,1],[1,-1],[-1,-1],[-1,1]]){const q=p.clone().addScaledVector(n,a*th).add(V(0,0,b*w));pos.push(q.x,q.y,q.z);uv.push(b>0?1:0,u*30)}}
  for(let i=0;i<N;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4,c2=a+4,d=b+4;idx.push(a,c2,b,b,c2,d)}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pos,3));sg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));sg.setIndex(idx);sg.computeVertexNormals();
  const sm=new T.Mesh(sg,M.sb_sling);sm.castShadow=true;sm.receiveShadow=true;scene.add(sm)
  if(LIVE){// the load: hook block, sling and the joint hang together from the hook; it moves (boom, hoist) and swings about the hook
   const hl=V(0,hookY-.03,R),LP=new T.Group(),LI=new T.Group();LP.position.copy(hl);LI.position.copy(hl).negate();LP.add(LI);g.add(LP);kh.build(LI);g.updateMatrixWorld(true);LI.attach(sm);if(window.NEXTJ)LI.attach(NEXTJ);
   const lg=new T.CylinderGeometry(.011,.011,1,4);lg.translate(0,.5,0);const LL=LLS.map(()=>{const m=new T.Mesh(lg,M.cable);m.castShadow=true;g.add(m);return m});
   const rest=W(hl),axL=V(0,0,1).applyQuaternion(g.quaternion.clone().invert()),_d=V(0,0,0),_b=V(0,0,0);
   window.SB_LOAD={x:0,y:0,th:0,rest,set(dx,dy,th){this.x=dx;this.y=dy;this.th=th;LP.position.copy(g.worldToLocal(rest.clone().add(V(dx,dy,0))));LP.quaternion.setFromAxisAngle(axL,th);LP.updateMatrixWorld(true);
    LL.forEach((m,i)=>{const[a,b]=LLS[i];_b.copy(b).sub(hl).applyQuaternion(LP.quaternion).add(LP.position);_d.copy(_b).sub(a);m.position.copy(a);m.scale.set(1,_d.length(),1);m.quaternion.setFromUnitVectors(V(0,1,0),_d.normalize())})},
    hook(){return LP.getWorldPosition(V(0,0,0))}};window.SB_LOAD.set(0,0,0)}}
 {let n=0;g.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});window.SB_TRIS=Math.round(n)}// for the render script
 // ---------------- lights: lamp glows, the beacon, a work light on the sling, the cab glow
 // by day (scene.js DAY) the work lamps, beacon and cab glow are off: dayOff hides their glows, cones and pools, the spot is built at zero
 for(const[x,y,z,d]of LAMPS)dayOff(glowSprite([2.2,2.05,1.8],.28,W(V(x+(d?d*.07:0),y,z+(d?0:.07)))));
 dayOff(glowSprite([2.2,2.05,1.8],.26,W(BL.clone().add(V(0,-.06,.06)))));
 for(const z of[-.36,.36])dayOff(glowSprite([1.6,1.5,1.3],.25,W(V(-2.33,2.24,z))));
 dayOff(glowSprite([.5,.32,.14],1.3,W(V(1.05,2.6,0))));
 // light shafts in the falling snow from the boom-side lamp and the two front roof lamps, and the pools they throw on the snow
 dayOff(beam(W(V(.6,3.2,CW+.12)),V(0,PY,SZ),.08,1.2,[.07,.066,.06]));
 for(const z of[-.58,.58])dayOff(beam(W(V(C0-.08,3.2,z)),W(V(-6.5,0,z*1.6)),.08,1.6,[.05,.047,.042]));
 {const a2=W(V(-4.2,0,0)),b2=W(V(0,0,R-.4));dayOff(pool(a2.x,a2.z,2.4,[.09,.085,.075]));dayOff(pool(b2.x,b2.z,1.6,[.07,.066,.06]))}
 k.add;glowSprite([.3,2.6,.5],.22,W(V(C0-.04,2.95,CW+.04)));// green safety light on the cab corner: shack interlock is made
 BEACON=dayOff(glowSprite([5,2.2,.3],.7,W(V(1.45,3.24,-.5))));
 const sl=new T.SpotLight(0xfff0d8,DAY?0:170,30,.7,.6,2);sl.position.copy(W(V(.6,3.25,CW+.1)));sl.target.position.set(0,PY+.4,SZ);scene.add(sl,sl.target);
 // ---------------- exhaust: a low plume that drifts off the stack and catches the light
 {const st=W(V(-1.1,3.14,-.26)),tx=softSprite('rgba(220,225,232,.55)','rgba(220,225,232,0)'),P=[];
  for(let i=0;i<7;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0,color:0x4a4e55}));s.userData.l=i/7*4;scene.add(s);P.push(s)}
  STEPS.push((dt)=>{for(const s of P){const u=s.userData;u.l=(u.l+dt)%4;const f=u.l/4;s.position.copy(st).add(V(f*1.6+Math.sin(u.l*1.7)*.1,f*1.1,f*.6));s.scale.setScalar(.2+f*1.8);s.material.opacity=.16*Math.sin(f*PI)*(1-f*.4)}})}
};
