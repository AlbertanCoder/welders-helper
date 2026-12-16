'use strict';
// parts/truck.js: Griff's rig rebuilt with sculpted panels. Red 2016-style one-ton crew-cab dually, no badges.
// Same local frame and placement as the old rig(): x forward (nose at +x), y up, z across (+z = passenger side).
// Rear axle x=1.42, front axle x=5.77. Body panels are lofted cross-sections and swept arcs with smooth normals;
// wheels are lathed. Paint, plastic and rubber get a shader for road grime, salt crust and snow on top faces.
PARTS.rig=function(){
 const g=new T.Group(),k=new Kit(),TX='parts/tex/';
 const FA=5.77,RA=1.42,WR=.405;// axles, tyre radius
 const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 // ---------- textures and materials
 const tx=(n,rep,srgb)=>{const t=TL.load(TX+n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=T.sRGBEncoding;return t};
 // world-space grime: mud and salt crust up the lower panels (higher behind the wheels and at the back), snow on up-facing faces
 const NOISE='float tkH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nfloat tkN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(tkH(i),tkH(i+vec3(1,0,0)),f.x),mix(tkH(i+vec3(0,1,0)),tkH(i+vec3(1,1,0)),f.x),f.y),mix(mix(tkH(i+vec3(0,0,1)),tkH(i+vec3(1,0,1)),f.x),mix(tkH(i+vec3(0,1,1)),tkH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
 // fake local lights in the truck's own frame (no real light cost): tail lamps on the tailgate and bumper, the plate lamp,
 // and headlight bounce off the lit snow in front so the grille and bumper read from the front
 const FAKE=[[-.08,1.15,-.93,1.5,.05,.03,14],[-.08,1.15,.93,1.5,.05,.03,14],[-.2,.69,0,.9,.85,.72,45],[8.3,.3,0,.2,.21,.25,.22],[7.4,1.25,0,.06,.06,.07,1.2],[-2.6,.15,-.3,.3,.28,.25,.09]];// last: the snow behind, lit by the rack work light, bouncing back onto the tailgate
 const FAKEGL='vec3 tkFake(vec3 p,vec3 n){vec3 c=vec3(0.),d;float l2;\n'+FAKE.map(f=>` d=vec3(${f.slice(0,3).map(v=>v.toFixed(3)).join(',')})-p;l2=dot(d,d);c+=vec3(${f.slice(3,6).map(v=>v.toFixed(3)).join(',')})*max(0.,(dot(n,d*inversesqrt(l2))+.3)/1.3)/(1.+l2*${f[6].toFixed(2)});`).join('\n')+'\n return c;}\n';
 function fx(m,o){o=Object.assign({dirt:1,top:1.0,snow:1,salt:1,mud:[.11,.095,.08],vary:0,chip:0,soot:null,glow:1,tint:null},o);
  m.onBeforeCompile=sh=>{if(o.chip)sh.uniforms.tkChip={value:CHIP};sh.uniforms.tkNight=NIGHT;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 tkW,tkL,tkWN,tkLN;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntkL=transformed;tkLN=objectNormal;tkW=(modelMatrix*vec4(transformed,1.)).xyz;tkWN=normalize(mat3(modelMatrix)*objectNormal);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 tkW,tkL,tkWN,tkLN;\nuniform float tkNight;\n'+(o.chip?'uniform sampler2D tkChip;\n':'')+NOISE+FAKEGL)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 ${o.tint?`diffuseColor.rgb=diffuseColor.r*vec3(${o.tint.join(',')});`:''}
 float n1=tkN(tkW*vec3(1.5,3.,1.5)),st=tkN(tkW*vec3(30.,3.,30.)),n2=tkN(tkW*vec3(7.,10.,7.)),fine=tkN(tkW*95.);
 vec3 tkn=normalize(tkLN);
 ${o.vary?`// paint that has lived outside: broad fade and tone drift, sun-dulled tops, water-spot gloss changes (world space, so nothing repeats)
 float pv=tkN(tkW*.55+3.1),pv2=tkN(tkW*2.7+8.);
 diffuseColor.rgb*=1.+${o.vary.toFixed(2)}*((pv-.5)*.28+(pv2-.5)*.1);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.45,1.4)+.004,${o.vary.toFixed(2)}*.55*clamp(tkWN.y,0.,1.)*smoothstep(.3,.8,pv2));
 roughnessFactor*=1.+${o.vary.toFixed(2)}*(tkN(tkW*4.1)-.5)*.7;`:''}
 ${o.chip?`// stone chips and scuffs: the CC0 chip pattern at two scales and angles, picked and masked by world-space noise
 vec3 an=abs(tkn);vec2 cu=an.x>an.y&&an.x>an.z?tkL.zy:an.y>an.z?tkL.xz:tkL.xy;
 float ca=texture2D(tkChip,cu*.47).${o.chipCh||'r'},cb=texture2D(tkChip,vec2(cu.y,-cu.x)*.79+.31).${o.chipCh||'r'};
 float chp=mix(ca,cb,smoothstep(.42,.58,tkN(tkW*1.9+11.)))*smoothstep(.52,.8,tkN(tkW*2.3+1.7)*.7+tkN(tkW*8.)*.3+.22*(1.-smoothstep(.7,1.5,tkW.y)))*${o.chip.toFixed(2)};
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.24,.23,.22),vec3(.13,.07,.045),smoothstep(.45,.75,n2))*(.75+.5*fine),chp);roughnessFactor=mix(roughnessFactor,.7,chp);`:''}
 ${o.soot?`float so=exp(-dot(tkL-vec3(${o.soot.join(',')}),tkL-vec3(${o.soot.join(',')}))/.035);diffuseColor.rgb*=1.-.85*so;roughnessFactor=mix(roughnessFactor,.95,so);`:''}
 float spray=.3*exp(-pow((tkL.x-${(RA-.75).toFixed(2)})/.45,2.))+.2*exp(-pow((tkL.x-${(FA-.7).toFixed(2)})/.4,2.))+.42*smoothstep(.3,-.08,tkL.x)*(.5+.9*st);
 float dirt=smoothstep(${o.top.toFixed(2)}+spray,${(o.top-.75).toFixed(2)}+spray*.6,tkW.y+(n1-.5)*.2+(st-.5)*.22)*${o.dirt.toFixed(2)};
 dirt*=1.-.7*smoothstep(5.7,6.6,tkL.x);// the front end stays cleaner (it gets wiped, and it's what you see first)
 vec3 mud=vec3(${o.mud.join(',')})*(.75+.4*n2);
 float salt=(smoothstep(.25,1.,dirt)*.55+.45*smoothstep(.5,.85,st*.75+fine*.35)*dirt)*${o.salt.toFixed(2)};
 diffuseColor.rgb=mix(diffuseColor.rgb,mud,dirt*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.415,.4)*(.85+.25*fine),clamp(salt,0.,1.)*.62);
 roughnessFactor=mix(roughnessFactor,.9,max(dirt,salt));
 float snw=smoothstep(.72,.9,tkWN.y+(n2-.5)*.35+(n1-.5)*.2)*smoothstep(.95,1.25,tkW.y)*(1.-.75*smoothstep(4.45,4.75,tkL.x)*(1.-smoothstep(.45,.75,abs(tkL.z)))*smoothstep(4.6,5.2,tkL.x))*${o.snow.toFixed(2)};
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9)*(.9+.1*fine),snw);roughnessFactor=mix(roughnessFactor,.8,snw);`)
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-max(dirt,snw);\n#endif\n').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(dirt,snw);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=tkFake(tkL,tkn)*tkNight*diffuseColor.rgb*(1.-.5*metalnessFactor)*${o.glow.toFixed(2)};`)};
  m.customProgramCacheKey=()=>'tk4'+JSON.stringify(o);return m}
 const CHIP=tx('truck_chip.jpg',1),NIGHT={value:window.SHIFT==='day'?0:1},DAY=window.SHIFT==='day';
 // reflections for the chrome, glass and paint: a small sky drawn in the page. The scene's own night sky is nearly black, so chrome read as
 // black plastic on phones; this one has a lit band of snow and a few site lights on the horizon, so chrome and the paint's edges catch light.
 const ENV=canvasTex(512,256,(d,w,h)=>{const gr=d.createLinearGradient(0,0,0,h);
  for(const[t,c]of DAY?[[0,'#6f7c90'],[.4,'#aeb8c6'],[.49,'#e4e8ee'],[.52,'#f2f3f4'],[.6,'#c8ccd2'],[1,'#8e9298']]:[[0,'#030408'],[.4,'#0a0d14'],[.475,'#2a2926'],[.495,'#e8dcc4'],[.51,'#b8b0a2'],[.53,'#6e6c6a'],[.7,'#55565a'],[1,'#2c2d30']])gr.addColorStop(t,c);
  d.fillStyle=gr;d.fillRect(0,0,w,h);
  if(DAY){/* a winter day to reflect: blue overhead, a bright band low down, a dark spruce line, snow with the truck's own shadow under it (it was a blank pale sky: chrome read as white plastic, glass as grey card) */
   const g=d.createLinearGradient(0,0,0,h);for(const[t,c]of[[0,'#27456f'],[.22,'#4a73a6'],[.38,'#a9c3dd'],[.455,'#eef3f8'],[.5,'#f4f5f6'],[.515,'#b9c1cf'],[.62,'#8b94a6'],[.8,'#3c414b'],[1,'#17191d']])g.addColorStop(t,c);d.fillStyle=g;d.fillRect(0,0,w,h);
   let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;d.fillStyle='#10150f';for(let x=-6;x<w+6;x+=5+r()*7){const th=h*(.07+r()*.13)*(.7+.3*Math.sin(x*.021+1)),b=3.5+r()*3.5;d.beginPath();d.moveTo(x-b,h*.502);d.lineTo(x-b*.45,h*.5-th*.55);d.lineTo(x,h*.5-th);d.lineTo(x+b*.45,h*.5-th*.55);d.lineTo(x+b,h*.502);d.fill()}d.fillRect(0,h*.462,w,h*.042);
   const sg=d.createRadialGradient(w*.62,h*.3,0,w*.62,h*.3,34);sg.addColorStop(0,'#fff');sg.addColorStop(.25,'rgba(255,246,226,.9)');sg.addColorStop(1,'rgba(255,240,214,0)');d.fillStyle=sg;d.fillRect(w*.5,0,w*.25,h*.48);return}
  for(const[u,v,r,a]of[[.06,.48,22,1],[.2,.47,14,1],[.31,.465,18,1],[.45,.48,10,1],[.55,.475,30,1],[.7,.47,14,1],[.8,.48,10,1],[.92,.47,22,1],[.4,.2,70,.1],[.85,.25,50,.08]]){const g=d.createRadialGradient(u*w,v*h,0,u*w,v*h,r);g.addColorStop(0,`rgba(255,236,200,${a})`);g.addColorStop(1,'rgba(255,236,200,0)');d.fillStyle=g;d.fillRect(u*w-r,v*h-r,2*r,2*r)}});
 ENV.mapping=T.EquirectangularReflectionMapping;
 M.tk_paint=fx(new T.MeshPhysicalMaterial({envMap:ENV,map:tx('truck_paint_diff.jpg',1,true),roughnessMap:tx('truck_paint_rough.jpg',1),normalMap:tx('truck_paint_nor.jpg',1),normalScale:new T.Vector2(.12,.12),roughness:.9,metalness:.25,clearcoat:.75,clearcoatRoughness:.16}),{vary:1,chip:.45,chipCh:'g'});
 // the welder: engine-drive blue (the red paint texture turned blue in the shader), flatter, older and much more beaten up than the truck
 M.tk_weld=fx(new T.MeshStandardMaterial({map:tx('truck_paint_diff.jpg',1.3,true),roughnessMap:tx('truck_paint_rough.jpg',1.3),roughness:1.6,metalness:.15,normalMap:tx('truck_plastic_nor.jpg',2),normalScale:new T.Vector2(.6,.6)}),{vary:1.4,chip:1,top:1.3,dirt:.55,salt:.35,mud:[.13,.11,.09],soot:[1.56,2.16,-.73],tint:[.05,.19,.82]});
 M.tk_dia=fx(new T.MeshStandardMaterial({color:0xb4b8bd,metalness:.85,roughness:1,roughnessMap:tx('truck_diamond_rough.jpg',3.4),normalMap:tx('truck_diamond_nor.jpg',3.4),normalScale:new T.Vector2(1.4,1.4)}),{top:.9,dirt:.5,mud:[.2,.18,.16],vary:.6});
 M.tk_lead=fx(new T.MeshStandardMaterial({color:0x0f0f10,roughness:.5,normalMap:tx('truck_rubber_nor.jpg',6),normalScale:new T.Vector2(.5,.5)}),{top:1.05,dirt:.5,snow:.7,mud:[.16,.14,.12]});
 M.tk_brass=new T.MeshStandardMaterial({color:0xc08a4a,roughness:.38,metalness:1});
 M.tk_glow_green=new T.MeshBasicMaterial({color:new T.Color(.5,2.6,.7)});
 // small things on the deck share one material: colours come from a palette strip, each part's UVs point at its colour
 const PAL=['#d9d9d2','#1f4f96','#e0aa10','#4f5236','#3a3c3f','#9a9ea3','#1f1d1b','#b01a14','#18191a','#a7a9a6','#e8c21c','#ff6a10','#2f6b34','#e8e6dc','#7a4a22','#c9c3b4'];
 const palT=canvasTex(16,1,d=>PAL.forEach((c,i)=>{d.fillStyle=c;d.fillRect(i,0,1,1)}));palT.magFilter=palT.minFilter=T.NearestFilter;palT.generateMipmaps=false;
 M.tk_misc=fx(new T.MeshStandardMaterial({map:palT,roughness:.55,metalness:.05}),{top:.95,dirt:.45,vary:.5,mud:[.2,.18,.15]});
 const pal=(geo,i)=>{geo=geo.index?geo.toNonIndexed():geo;const n=geo.attributes.position.count,uv=new Float32Array(n*2);for(let j=0;j<n;j++){uv[j*2]=(i+.5)/16;uv[j*2+1]=.5}geo.setAttribute('uv',new T.BufferAttribute(uv,2));return geo};
 // red and white reflective tape (it catches any light, so it glows a little on its own)
 const tapeT=canvasTex(64,4,d=>{d.fillStyle='#c4121a';d.fillRect(0,0,64,4);d.fillStyle='#e9e9e4';d.fillRect(0,0,25,4)});tapeT.wrapS=T.RepeatWrapping;tapeT.repeat.set(2.57,1);
 M.tk_tape=fx(new T.MeshStandardMaterial({map:tapeT,emissive:0xffffff,emissiveMap:tapeT,emissiveIntensity:.32,roughness:.35}),{top:.9,dirt:.5,snow:0});
 M.tk_trim=fx(new T.MeshStandardMaterial({color:0x2a2c2f,roughness:.55,metalness:.1,normalMap:tx('truck_plastic_nor.jpg',2),normalScale:new T.Vector2(.5,.5)}),{mud:[.16,.14,.12]});
 M.tk_steel=fx(new T.MeshStandardMaterial({color:0x1a1b1d,roughness:.45,metalness:.6,normalMap:tx('truck_plastic_nor.jpg',2)}),{mud:[.16,.14,.12],top:.95});// ranch bumper, frame, rack
 M.tk_chrome=fx(new T.MeshStandardMaterial({envMap:ENV,color:0xe2e6ea,roughness:.1,metalness:1,roughnessMap:tx('truck_metal_rough.jpg',2)}),{top:.8,dirt:.5,snow:.5,mud:[.2,.18,.16]});
 M.tk_rim=fx(new T.MeshStandardMaterial({envMap:ENV,side:T.DoubleSide,color:0xd6dade,roughness:.16,metalness:1,normalMap:tx('truck_metal_nor.jpg',1),normalScale:new T.Vector2(.4,.4)}),{top:.75,dirt:.7,mud:[.18,.16,.14]});
 M.tk_tire=fx(new T.MeshStandardMaterial({color:0x161616,roughness:.88,normalMap:tx('truck_rubber_nor.jpg',3),normalScale:new T.Vector2(.8,.8)}),{top:.85,mud:[.13,.115,.1],salt:.55,snow:0});
 M.tk_dark=new T.MeshStandardMaterial({color:0x0b0b0c,roughness:.9,side:T.DoubleSide});// wheel wells, under the truck
 M.tk_frit=new T.MeshStandardMaterial({color:0x08090a,roughness:.6,side:T.DoubleSide});
 M.tk_glass=new T.MeshPhysicalMaterial({envMap:ENV,color:0x020304,roughness:.03,metalness:0,reflectivity:.85,clearcoat:1,clearcoatRoughness:.05,side:T.DoubleSide});
 // winter glass: the dark cab behind it with the seat backs, frost creeping up from the rubber, road film, a wiped patch on the windshield
 M.tk_glass.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gP,gN;').replace('#include <begin_vertex>','#include <begin_vertex>\ngP=transformed;gN=objectNormal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 gP,gN;\n'+NOISE).replace('#include <output_fragment>',`{vec3 an=abs(normalize(gN));float front=smoothstep(.45,.75,an.x),n=tkN(gP*9.),f=tkN(gP*46.),hy=gP.y-1.36;
   float seat=0.;for(int i=0;i<2;i++){float c=i==0?3.42:2.62;seat=max(seat,smoothstep(.17,.13,abs(gP.x-c+hy*.22))*smoothstep(.40,.34,hy));}seat=max(seat,smoothstep(.10,.075,abs(abs(gP.z)-.42))*smoothstep(.42,.36,hy)*front);
   float film=.5+.5*tkN(vec3(gP.x*5.,gP.y*2.,gP.z*5.)),depth=mix(.30,.75,smoothstep(.0,.5,hy));
   outgoingLight*=mix(depth,depth*.45,seat*(1.-.3*front))*film;
   float frost=smoothstep(.17,.0,hy+(n-.5)*.16)*(.35+.65*f);float w=front*smoothstep(.2,.5,tkN(gP*3.)+hy*.4)*.18;
   outgoingLight=mix(outgoingLight,vec3(.50,.55,.62)*mix(.12,1.,1.-tkNight),clamp(frost*.8+w*f,0.,1.));}
  #include <output_fragment>`).replace('void main() {','uniform float tkNight;\nvoid main() {');sh.uniforms.tkNight=NIGHT};M.tk_glass.customProgramCacheKey=()=>'tkglass1';
 M.tk_glow_head=new T.MeshBasicMaterial({color:new T.Color(3.4,3.4,3.7)});M.tk_glow_drl=new T.MeshBasicMaterial({color:new T.Color(2.4,2.5,2.8)});
 M.tk_glow_amber=new T.MeshBasicMaterial({color:new T.Color(3,1.25,.08)});M.tk_glow_tail=new T.MeshBasicMaterial({color:new T.Color(2.6,.07,.04)});
 M.tk_lens=new T.MeshPhysicalMaterial({envMap:ENV,color:0xa4aab2,roughness:.05,metalness:.9,clearcoat:1});// chrome reflector behind clear lens
 M.tk_hlens=new T.MeshStandardMaterial({envMap:ENV,color:0xb8bec6,roughness:.12,metalness:.85,emissive:0xffffff});// headlamp reflector
 M.tk_snow=new T.MeshStandardMaterial({color:0xdde3ec,roughness:.92,map:tex('snow_soft',[1,1],true)});
 // grille insert: fine chrome wire mesh on black (Platinum), square cells about 2.4 cm
 M.tk_grille=new T.MeshStandardMaterial({envMap:ENV,color:0xffffff,roughness:.28,metalness:1,map:canvasTex(128,128,(d,w,h)=>{d.fillStyle='#050506';d.fillRect(0,0,w,h);d.strokeStyle='#e4e7ea';d.lineWidth=3.2;
  for(let i=-8;i<=16;i++){d.beginPath();d.moveTo(i*16,0);d.lineTo(i*16+h,h);d.stroke();d.beginPath();d.moveTo(i*16,h);d.lineTo(i*16+h,0);d.stroke()}})});
 M.tk_grille.map.wrapS=M.tk_grille.map.wrapT=T.RepeatWrapping;M.tk_grille.map.repeat.set(6.1,6.1);fx(M.tk_grille,{dirt:.25,snow:0,salt:.25});
 // ---------- geometry helpers
 // per-triangle box projection UVs (metres), so the paint chips and normal maps sit right on any shape
 function bu(geo,s=1){geo=geo.index?geo.toNonIndexed():geo;const P=geo.attributes.position,n=P.count,uv=new Float32Array(n*2),a=V(0,0,0),b=V(0,0,0),c=V(0,0,0);
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);const fn=b.clone().sub(a).cross(c.clone().sub(a));const ax=Math.abs(fn.x),ay=Math.abs(fn.y),az=Math.abs(fn.z);
   for(let j=0;j<3;j++){const x=P.getX(i+j),y=P.getY(i+j),z=P.getZ(i+j);let u,v;if(ax>=ay&&ax>=az){u=z;v=y}else if(ay>=az){u=x;v=z}else{u=x;v=y}uv[(i+j)*2]=u*s;uv[(i+j)*2+1]=v*s}}
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));return geo}
 // loft: rings of equal length -> smooth indexed surface; caps fan to each end ring's centre; flips itself so normals face away from 'mid'
 function loft(rings,caps=[true,true],mid){const pos=[],idx=[],n=rings[0].length;for(const r of rings)for(const p of r)pos.push(p.x,p.y,p.z);
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d)}
  const cap=(r,flip)=>{const c=V(0,0,0);r.forEach(p=>c.add(p));c.multiplyScalar(1/r.length);const ci=pos.length/3,b0=ci+1;pos.push(c.x,c.y,c.z);for(const p of r)pos.push(p.x,p.y,p.z);for(let j=0;j<n-1;j++)flip?idx.push(ci,b0+j+1,b0+j):idx.push(ci,b0+j,b0+j+1)};
  if(caps[0])cap(rings[0],false);if(caps[1])cap(rings[rings.length-1],true);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  if(mid){const P=geo.attributes.position,N=geo.attributes.normal;let s=0;for(let i=0;i<P.count;i++)s+=(P.getX(i)-mid.x)*N.getX(i)+(P.getY(i)-mid.y)*N.getY(i)+(P.getZ(i)-mid.z)*N.getZ(i);
   if(s<0){for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}geo.setIndex(idx);geo.computeVertexNormals()}}
  return geo}
 // smooth an extrusion: weld vertices and recompute normals (bevels become round instead of faceted)
 function smooth(geo){geo.deleteAttribute('normal');geo.deleteAttribute('uv');geo=T.BufferGeometryUtils.mergeVertices(geo,1e-4);geo.computeVertexNormals();return geo}
 function ext(pts,depth,bev=.02,seg=2,steps=1,curve=4){const s=pts instanceof T.Shape?pts:new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));
  const geo=new T.ExtrudeGeometry(s,{depth,steps,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:seg,curveSegments:curve});geo.translate(0,0,-depth/2);return smooth(geo)}
 // a rounded-rectangle shape (centre cx,cy, size w,h, corner radius r)
 function rrect(cx,cy,w,h,r){const s=new T.Shape(),x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2;s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.quadraticCurveTo(x1,y0,x1,y0+r);s.lineTo(x1,y1-r);s.quadraticCurveTo(x1,y1,x1-r,y1);s.lineTo(x0+r,y1);s.quadraticCurveTo(x0,y1,x0,y1-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);return s}
 // sweep a profile [(r,z)] round an arc about (cx,cy) in the x-y plane; z mirrored by sd
 function sweep(cx,cy,a0,a1,na,prof,sd,caps=[true,true]){const rings=[];for(let i=0;i<=na;i++){const a=lerp(a0,a1,i/na),c=Math.cos(a),s=Math.sin(a);rings.push(prof.map(([r,z])=>V(cx+c*r,cy+s*r,sd*z)))}
  return loft(rings,caps,V(cx,cy,0))}
 const add=(mat,geo,pos,rot,scl)=>k.add(mat,bu(geo,.85),pos,rot,scl);
 // ---------- cab and front end: one lofted skin from the back of the cab to the nose. 2011-16 Super Duty: tall flat hood that rolls over
 // tight onto a near-vertical front, squared-off front corners in plan, a low raised centre panel on the hood as wide as the grille
 const gN=new T.Group(),kN=new Kit();g.add(gN);// close-up detail, only drawn within about 15 m (see the LOD step at the end)
 const addN=(mat,geo,pos,rot,scl)=>kN.add(mat,bu(geo,.85),pos,rot,scl);
 const archY=(x,ax,R,cy,base)=>{const d=x-ax;return Math.abs(d)<R?Math.max(base,cy+Math.sqrt(R*R-d*d)):base};
 const yb=x=>{let b=lerp(.5,.56,sm(4.9,5.15,x));b=lerp(b,.64,sm(6.45,6.7,x));return archY(x,FA,.535,.43,b)};
 const yt=x=>x<4.45?1.405:x<6.62?lerp(1.395,1.37,sm(4.45,6.62,x)):1.37-Math.pow((x-6.62)/.12,2)*.045;// beltline, then the hood edge
 const ww=x=>{let w=x<6.5?(x<4.5?1.0:lerp(1.0,.99,sm(4.5,5.0,x))):.99-Math.pow((x-6.5)/.24,2)*.065;if(x<2.82)w-=Math.pow((2.82-x)/.09,2)*.035;return w};
 const plat=x=>sm(4.62,4.85,x)*(1-sm(6.52,6.66,x));
 function bodyRing(x){const w=ww(x),b=yb(x),t=yt(x),rt=.07,pts=[];
  const side=(sd)=>{const s=[];for(let i=0;i<=7;i++){const y=lerp(b,t-rt,i/7);s.push(V(x,y,sd*(w-.035*Math.pow(1-sm(b,b+.22,y),2)+.006*Math.exp(-Math.pow((y-1.12)/.05,2)))))}return s};
  const L=side(-1),Rr=side(1).reverse();pts.push(...L);
  for(let i=1;i<=4;i++){const a=i/5*Math.PI/2;pts.push(V(x,t-rt+Math.sin(a)*rt,-(w-rt+Math.cos(a)*rt)))}
  for(let i=0;i<=26;i++){const z=lerp(-(w-rt),w-rt,i/26),u=Math.abs(z)/w;pts.push(V(x,t+.015*(1-u*u)*sm(4.45,4.62,x)+.013*plat(x)*(1-sm(.57,.61,Math.abs(z))),z))}
  for(let i=4;i>=1;i--){const a=i/5*Math.PI/2;pts.push(V(x,t-rt+Math.sin(a)*rt,(w-rt+Math.cos(a)*rt)))}
  pts.push(...Rr);return pts}
 {const xs=[];for(let x=2.72;x<6.74;){xs.push(x);x+=x>6.55?.02:Math.abs(x-FA)<.62?.05:x>6.4||x<2.86?.03:.09}xs.push(6.74);
  add('tk_paint',loft(xs.map(bodyRing),[true,true],V(4.7,1,0)))}
 // greenhouse: side profile extruded across, rounded by the bevel, tumblehome and roof crown bent in afterwards
 const TH=y=>1-.075*clamp((y-1.4)/.6,0,1);
 const warp=(geo)=>{const P=geo.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i),z=P.getZ(i);P.setZ(i,z*TH(y));if(y>1.9)P.setY(i,y+.028*(1-Math.pow(z/1.0,2))*sm(1.9,1.97,y))}geo.computeVertexNormals();return geo};
 const GS=new T.Shape();GS.moveTo(2.80,1.36);GS.lineTo(2.80,1.86);GS.quadraticCurveTo(2.80,1.945,2.9,1.945);GS.lineTo(3.56,1.945);GS.quadraticCurveTo(3.66,1.945,3.71,1.905);GS.lineTo(4.47,1.36);GS.lineTo(2.80,1.36);
 const GD=1.86;add('tk_paint',warp(ext(GS,GD,.06,4,5,10)));
 // windshield line (outer surface): from roof corner to cowl, offset outward by the bevel
 const wsA=V(3.71,1.905,0),wsB=V(4.47,1.36,0),wsN=V(wsA.y-wsB.y,wsB.x-wsA.x,0).normalize();
 function glassOn(sh,place,frame=.018){// a flat shape placed in 3D by place(u,v)->V, with a black frit border behind it
  for(const [mat,off,grow] of [['tk_frit',0,frame],['tk_glass',.0025,0]]){const geo=new T.ShapeGeometry(sh(grow),6),P=geo.attributes.position;
   for(let i=0;i<P.count;i++){const p=place(P.getX(i),P.getY(i),off);P.setXYZ(i,p.x,p.y,p.z)}geo.computeVertexNormals();add(mat,warp(geo))}}
 {const wsL=wsA.distanceTo(wsB),dir=wsB.clone().sub(wsA).normalize(),halfZ=GD/2+.02;// windshield
  glassOn(gr=>rrect(wsL/2,0,wsL-.05+gr*2,halfZ*2-.08+gr*2,.06),(u,v,o)=>wsA.clone().addScaledVector(dir,u).addScaledVector(wsN,.062+o).setZ(v));
  for(const sd of[-1,1]){const z=sd*(GD/2+.062);// side glass: front door, rear door; rear window
   const fw=gr=>{const s=new T.Shape();s.moveTo(3.27-gr,1.44-gr);s.lineTo(4.36+gr,1.44-gr);s.lineTo(3.70+gr*.6,1.9+gr);s.quadraticCurveTo(3.66,1.915+gr,3.6,1.915+gr);s.lineTo(3.27-gr,1.915+gr);s.lineTo(3.27-gr,1.44-gr);return s};
   const rw=gr=>{const s=new T.Shape();s.moveTo(2.9-gr,1.44-gr);s.lineTo(3.17+gr,1.44-gr);s.lineTo(3.17+gr,1.915+gr);s.lineTo(2.97,1.915+gr);s.quadraticCurveTo(2.9-gr,1.915+gr,2.9-gr,1.84);s.lineTo(2.9-gr,1.44-gr);return s};
   glassOn(fw,(u,v,o)=>V(u,v,z+sd*o));glassOn(rw,(u,v,o)=>V(u,v,z+sd*o));
   // the Super Duty's dropped front window line: the glass steps down under the mirror
   const dip=gr=>{const s=new T.Shape();s.moveTo(3.96-gr,1.43+gr);s.lineTo(4.45+gr,1.43+gr);s.lineTo(4.45+gr,1.315-gr);s.lineTo(4.2-gr,1.315-gr);s.lineTo(3.96-gr,1.43+gr);return s};
   glassOn(dip,(u,v,o)=>V(u,v,sd*(1.006+o)),.014)}
  glassOn(gr=>rrect(0,1.66,1.5+gr*2,.4+gr*2,.07),(u,v,o)=>V(2.80-.062-o,v,u))}
 // B-pillar black applique, door seams, chrome handles, beltline trim
 for(const sd of[-1,1]){const z=sd*(1.0+.004);
  add('tk_trim',new T.BoxGeometry(.09,.47,.006),V(3.22,1.68,sd*(GD/2+.062)*TH(1.68)+sd*.003));
  for(const [x0,y0,x1,y1] of[[4.47,.56,4.47,1.40],[3.225,.52,3.225,1.40],[2.84,.52,2.84,1.40],[2.84,.52,4.47,.52]]){add('tk_dark',new T.BoxGeometry(Math.max(.006,x1-x0),Math.max(.006,y1-y0),.004),V((x0+x1)/2,(y0+y1)/2,z+sd*(x0===x1?.004:-.03)))}
  for(const x of[4.02,3.10]){add('tk_chrome',ext(rrect(0,0,.2,.045,.02),.03,.008,2),V(x,1.31,sd*1.012));add('tk_dark',new T.BoxGeometry(.16,.03,.004),V(x,1.31,sd*1.0))}
  add('tk_chrome',new T.BoxGeometry(1.66,.016,.02),V(3.63,1.428,sd*.997));// chrome beltline strip (Platinum)
  // hood-to-fender shut line and the cowl
  {const pts=[];for(let x=4.6;x<=6.6;x+=.1)pts.push(V(x,yt(x)+.015*(1-Math.pow(.86/ww(x),2))+.002,sd*.86));add('tk_dark',new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.004,4))}
  // fender vent behind the front wheel: a slim black one (the big chrome one read as a white slab stuck on the side)
  {const s=new T.Shape();s.moveTo(5.08,1.0);s.lineTo(5.33,1.0);s.lineTo(5.36,1.075);s.lineTo(5.11,1.075);s.lineTo(5.08,1.0);
   add('tk_trim',ext(s,.01,.004,2),V(0,0,sd*(ww(5.2)+.002)));
   for(let i=0;i<3;i++)addN('tk_dark',new T.BoxGeometry(.22,.009,.004),V(5.205+i*.013,1.017+i*.021,sd*(ww(5.2)+.009)))}}
 add('tk_trim',new T.BoxGeometry(.06,.035,1.7),V(4.53,1.405,0));
 // ---------- front: 2011-16 Super Duty Platinum. Huge chrome grille (heavy surround, two thick bars, fine chrome mesh), tall stacked
 // headlamps with chrome reflectors and amber parking and side lamps, chrome bumper with a black lower valance and fogs. No badges.
 const FX=6.74,R90=[0,Math.PI/2,0];
 const fsh=pts=>new T.Shape(pts.map(p=>new T.Vector2(-p[0],p[1])));// points as [z,y]; a quarter turn about y puts shape x on world -z
 {const GY=1.06;
  const fr=rrect(0,GY,1.12,.5,.05);fr.holes.push(rrect(0,GY,1.02,.42,.03));add('tk_chrome',ext(fr,.04,.034,5),V(FX+.02,0,0),R90);// round-section surround so it catches light
  for(const y of[1.14,.98])add('tk_chrome',ext(rrect(0,y,.98,.03,.012),.05,.03,5),V(FX+.035,0,0),R90);
  add('tk_grille',new T.PlaneGeometry(1.02,.42),V(FX+.012,GY,0),R90);
  for(const sd of[-1,1]){// headlamp: chrome housing (its bevel is the bezel), chrome reflector face, two stacked lamps, amber parking lamp
   const lp=[[.595,.835],[.595,1.305],[.875,1.305],[.918,1.265],[.918,1.0],[.865,.94],[.69,.835]].map(p=>[sd*p[0],p[1]]);
   add('tk_chrome',ext(fsh(lp),.03,.012,2),V(FX-.003,0,0),R90);
   add('tk_hlens',new T.ShapeGeometry(fsh(lp)),V(FX+.026,0,0),R90);// reflector lit by its own bulbs at night
   for(const[z,y,r]of[[.745,1.18,.075],[.72,.985,.06]]){add('tk_glow_head',new T.CircleGeometry(r*.42,14),V(FX+.03,y,sd*z),R90);
    addN('tk_chrome',new T.TorusGeometry(r,.008,5,22),V(FX+.03,y,sd*z),R90);addN('tk_trim',new T.CircleGeometry(r*.55,14),V(FX+.028,y,sd*z),R90)}
   add('tk_glow_amber',new T.ShapeGeometry(fsh([[.83,1.03],[.905,1.03],[.905,1.15],[.83,1.15]].map(p=>[sd*p[0],p[1]]))),V(FX+.029,0,0),R90);
   add('tk_glow_amber',new T.PlaneGeometry(.1,.09),V(FX-.07,1.1,sd*(ww(FX-.07)+.004)),[0,sd>0?0:Math.PI,0]);// side marker on the fender
   // fender arch lip in body colour
   add('tk_paint',sweep(FA,.43,.12,Math.PI-.12,22,[[.535,.93],[.535,1.0],[.55,1.012],[.585,1.012],[.62,ww(FA)-.004]],sd))}
  // chrome bumper: a flat top step, a tall face with a crease, rolled under; the ends sweep back round the corners to the wheel openings.
  // Black lower valance under it with an air slot; round fogs in the chrome; tow hooks
  const bp=[[-.03,.80],[.17,.80],[.212,.787],[.236,.73],[.24,.64],[.23,.54],[.205,.50],[-.03,.50],[-.03,.80]];
  const vp=[[-.05,.50],[.205,.50],[.19,.41],[.145,.335],[-.05,.335],[-.05,.50]];
  add('tk_chrome',ext(bp.slice(0,-1).map(([x,y])=>[FX+x,y]),1.4,.012,2,1,6));
  add('tk_trim',ext(vp.slice(0,-1).map(([x,y])=>[FX+x,y]),1.4,.01,2,1,6));
  for(const sd of[-1,1])for(const[mat,pr]of[['tk_chrome',bp],['tk_trim',vp]]){const rings=[],xc=FX-.08,zc=sd*.7;
   for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;rings.push(pr.map(([d,y])=>V(xc+(.05+d+.03)*Math.cos(a),y,zc+sd*(.05+d+.03)*Math.sin(a))))}
   for(const back of[.12,.24])rings.push(pr.map(([d,y])=>V(xc-back,y,zc+sd*(.08+d))));
   add(mat,loft(rings,[false,true],V(xc,.6,zc)))}
  add('tk_dark',new T.BoxGeometry(.01,.05,.9),V(FX+.198,.445,0));
  for(const sd of[-1,1]){add('tk_glow_drl',new T.CircleGeometry(.036,14),V(FX+.257,.6,sd*.55),R90);
   addN('tk_trim',ext(rrect(0,0,.16,.1,.045),.02,.006,2),V(FX+.236,.6,sd*.55),R90);
   addN('tk_trim',new T.TorusGeometry(.04,.012,6,10,Math.PI),V(FX+.12,.35,sd*.38),[0,Math.PI/2,Math.PI])}
  // block heater cord hanging out of the grille
  addN('tk_trim',new T.TubeGeometry(new T.CatmullRomCurve3([V(FX+.02,.88,.25),V(FX+.14,.86,.28),V(FX+.25,.8,.3),V(FX+.27,.6,.33),V(FX+.24,.4,.34)]),12,.008,5));
  addN('tk_dark',new T.BoxGeometry(.04,.06,.04),V(FX+.24,.37,.34))}
 // ---------- pickup box with dually fenders, tailgate, tail lamps, step bumper
 {const BX0=.04,BX1=2.66,BW=.985;
  for(const sd of[-1,1]){const ra=arc(RA,.43,.56,Math.PI,0,14);
   add('tk_paint',ext([[BX0,.62],...ra.map(p=>[p[0],Math.max(p[1],.62)]).filter(p=>p[0]>BX0&&p[0]<BX1),[BX1,.62],[BX1,1.36],[BX0+.01,1.36]],.03,.03,3),V(0,0,sd*(BW-.03)));
   add('tk_trim',new T.CylinderGeometry(.034,.034,BX1-BX0+.02,10),V((BX0+BX1)/2,1.4,sd*(BW-.025)),[0,0,Math.PI/2],V(1,1,1.4));// plastic rail cap
   // the dually fender: a swept bulge round the rear duals, out past the box side
   add('tk_paint',sweep(RA,.43,.06,Math.PI-.06,24,[[.555,BW-.06],[.555,1.14],[.56,1.19],[.585,1.222],[.63,1.236],[.69,1.228],[.75,1.2],[.8,1.14],[.83,1.06],[.845,BW-.005],[.85,BW-.04]],sd));
   add('tk_dark',new T.CylinderGeometry(.56,.56,.52,20,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),V(RA,.43,sd*.86));
   add('tk_dark',new T.CylinderGeometry(.53,.53,.36,18,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),V(FA,.43,sd*.8));
   // dually fender clearance lamps: amber ahead of the wheels, red behind
   add('tk_glow_amber',new T.BoxGeometry(.08,.035,.03),V(RA+.64,.76,sd*1.225),[0,0,-.5]);add('tk_glow_tail',new T.BoxGeometry(.08,.035,.03),V(RA-.64,.76,sd*1.225),[0,0,.5]);
   // tail lamp: tall lens set into the box corner, lit
   const tl=new T.Shape();tl.moveTo(0,0);tl.lineTo(.08,0);tl.lineTo(.08,.38);tl.quadraticCurveTo(.08,.42,.04,.42);tl.lineTo(0,.42);
   add('tk_trim',ext(tl,.06,.008,2),V(BX0-.03,.96,sd*(BW-.05)));
   // LED tail lamp: lit red upper, clear reverse lens with a chrome cup, lit red lower, a black divider
   add('tk_glow_tail',new T.PlaneGeometry(.05,.17),V(BX0-.042,1.27,sd*(BW-.05)),[0,-Math.PI/2,0]);
   add('tk_lens',new T.PlaneGeometry(.052,.085),V(BX0-.042,1.12,sd*(BW-.05)),[0,-Math.PI/2,0]);
   add('tk_glow_tail',new T.PlaneGeometry(.05,.07),V(BX0-.042,1.02,sd*(BW-.05)),[0,-Math.PI/2,0]);
   for(const y of[1.175,1.068])add('tk_trim',new T.BoxGeometry(.006,.012,.06),V(BX0-.044,y,sd*(BW-.05)));
   // mud flaps behind both axles
   add('tk_trim',new T.BoxGeometry(.012,.4,.36),V(RA-.62,.36,sd*1.0));add('tk_trim',new T.BoxGeometry(.012,.3,.2),V(FA-.6,.4,sd*.88))}
  // tailgate: outer skin, a raised stamped frame round a recessed centre, handle bezel with the camera over it,
  // reflective tape along the bottom, a seam and the black top cap
  add('tk_paint',ext(rrect(0,1.01,2*BW-.24,.7,.05),.06,.02,3),V(BX0,0,0),[0,Math.PI/2,0]);
  {const fr=rrect(0,1.0,2*BW-.36,.6,.05);fr.holes.push(rrect(0,.985,2*BW-.62,.34,.06));add('tk_paint',ext(fr,.014,.007,3),V(BX0-.035,0,0),[0,Math.PI/2,0])}
  add('tk_trim',ext(rrect(0,0,.26,.075,.03),.018,.006,2),V(BX0-.052,1.27,0),[0,Math.PI/2,0]);
  add('tk_dark',ext(rrect(0,0,.2,.035,.016),.01,.003,1),V(BX0-.06,1.262,0),[0,Math.PI/2,0]);
  add('tk_trim',ext(rrect(0,0,.06,.028,.01),.02,.005,1),V(BX0-.055,1.322,0),[0,Math.PI/2,0]);add('tk_glass',new T.CircleGeometry(.007,10),V(BX0-.067,1.322,0),[0,-Math.PI/2,0]);
  add('tk_tape',new T.BoxGeometry(.004,.045,2*BW-.4),V(BX0-.052,.735,0));
  for(const sd of[-1,1])add('tk_tape',new T.BoxGeometry(.004,.035,.3),V(-.224,.555,sd*.62));
  add('tk_trim',ext(rrect(0,0,2*BW-.22,.04,.018),.08,.01,2),V(BX0,1.375,0),[0,Math.PI/2,0]);// tailgate top cap
  add('tk_dark',new T.BoxGeometry(.004,.006,2*BW-.3),V(BX0-.052,.69,0));
  // bed-side tie-down tracks along the inside of the box rails, stake-pocket caps
  for(const sd of[-1,1]){add('tk_steel',new T.BoxGeometry(2.2,.045,.012),V(1.25,1.3,sd*(BW-.065)));
   for(const x of[.2,2.45])add('tk_trim',new T.BoxGeometry(.09,.012,.05),V(x,1.43,sd*(BW-.025)))}
  add('tk_paint',new T.BoxGeometry(.05,.74,2*BW-.08),V(BX1-.02,1.0,0));// front wall
  add('tk_dark',new T.BoxGeometry(BX1-BX0-.06,.03,2*BW-.08),V((BX0+BX1)/2,.96,0));// bed floor
  // step bumper: chrome with black step pads, plate, hitch receiver
  add('tk_chrome',ext([[0,.02],[.14,0],[.18,.05],[.18,.17],[.14,.2],[0,.2]],1.96,.03,3),V(-.19,.42,0));
  for(const sd of[-1,1])add('tk_trim',new T.BoxGeometry(.16,.012,.5),V(-.1,.645,sd*.6));
  add('tk_steel',new T.BoxGeometry(.3,.07,.07),V(-.25,.44,0));add('tk_steel',new T.TorusGeometry(.03,.01,6,12),V(-.42,.44,0));
  const plate=new T.MeshStandardMaterial({roughness:.5,map:canvasTex(256,128,(d,w,h)=>{d.fillStyle='#e8e6dc';d.fillRect(0,0,w,h);d.fillStyle='#b01818';d.font='bold 74px Arial,sans-serif';d.textAlign='center';d.fillText('CTR-5521',w/2,96);d.font='bold 16px Arial';d.fillText('WILD ROSE COUNTRY',w/2,122)})});
  M.tk_plate=fx(plate,{top:.75});add('tk_plate',new T.PlaneGeometry(.3,.15),V(-.226,.52,0),[0,-Math.PI/2,0])}
 // ---------- under the truck: frame rails, axles, diff, fuel tank, exhaust; chrome running boards with black step pads (Platinum)
 for(const sd of[-1,1]){add('tk_steel',new T.BoxGeometry(6.6,.18,.08),V(3.35,.5,sd*.46));
  add('tk_chrome',ext(rrect(0,0,2.25,.07,.03),.15,.015,2),V(3.95,.43,sd*1.07));add('tk_trim',ext(rrect(0,0,2.1,.012,.005),.1,.004,1),V(3.95,.472,sd*1.07));
  for(const x of[3.1,4.6])add('tk_steel',new T.BoxGeometry(.06,.06,.5),V(x,.45,sd*.82))}
 add('tk_steel',new T.CylinderGeometry(.065,.065,1.9,10),V(RA,.43,0),[Math.PI/2,0,0]);add('tk_steel',new T.SphereGeometry(.17,12,8),V(RA,.4,.05),null,V(1,1,.8));
 add('tk_steel',new T.CylinderGeometry(.06,.06,1.6,10),V(FA,.43,0),[Math.PI/2,0,0]);add('tk_steel',new T.SphereGeometry(.15,12,8),V(FA,.4,-.1),null,V(1,1,.8));
 add('tk_steel',new T.BoxGeometry(.8,.3,.5),V(2.3,.5,-.65));add('tk_dark',new T.BoxGeometry(6,.05,1.4),V(3.6,.62,0));
 add('tk_steel',new T.CylinderGeometry(.045,.045,1.2,8),V(.6,.36,.55),[0,0,Math.PI/2]);
 // ---------- wheels: lathed LT tyres with lugs on the shoulders; polished forged dually wheels with hand holes: the fronts pushed out into
 // a cone with a big chrome hub cap, the rear outers deep-dished with a hub extension and chrome cap
 const tyreP=[[.215,-.105],[.24,-.112],[.29,-.12],[.34,-.12],[.375,-.114],[.395,-.1],[.404,-.08],[.407,-.03],[.407,.03],[.404,.08],[.395,.1],[.375,.114],[.34,.12],[.29,.12],[.24,.112],[.215,.105]].map(p=>new T.Vector2(p[0],p[1]));
 const tyreG=new T.LatheGeometry(tyreP,24);tyreG.rotateX(Math.PI/2);
 const lugs=(()=>{const L=[],N=18;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;for(const s of[-1,1]){const b=new T.BoxGeometry(.075,.028,.055);b.translate(0,WR-.004,s*(.07+(i%2)*.012));const m4=new T.Matrix4().makeRotationZ(a+(s>0?0:Math.PI/N));b.applyMatrix4(m4);L.push(b.toNonIndexed())}}
  return T.BufferGeometryUtils.mergeBufferGeometries(L)})();
 const latheZ=(pts,seg)=>{const geo=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg);geo.rotateX(Math.PI/2);return geo};
 const rimFront=latheZ([[.001,.222],[.04,.221],[.06,.212],[.072,.19],[.076,.165],[.09,.152],[.15,.122],[.19,.102],[.205,.1],[.214,.112],[.222,.106],[.218,.06]],24);
 const rimRear=latheZ([[.001,.165],[.04,.164],[.055,.155],[.062,.135],[.066,.11],[.07,.078],[.1,.058],[.16,.064],[.195,.085],[.212,.112],[.222,.105],[.218,.07]],24);
 const rimIn=latheZ([[.001,-.05],[.215,-.05],[.22,-.11]],20);
 // hand holes: dark ovals laid on the wheel face (tilted to the front cone)
 const holes=(r,h,tilt)=>{const L=[];for(let i=0;i<8;i++){const c=new T.CircleGeometry(.024,10);c.scale(1.5,1,1);c.rotateY(tilt);c.translate(r,0,h);c.rotateZ(i/8*Math.PI*2+.39);L.push(c.toNonIndexed())}return T.BufferGeometryUtils.mergeBufferGeometries(L)};
 const holeF=holes(.128,.14,.46),holeR=holes(.13,.066,.1);
 function wheel(x,zc,sd,kind){const s=sd>0?1:-1,rot=[0,s>0?0:Math.PI,0];
  add('tk_tire',tyreG.clone(),V(x,WR,zc),rot);if(kind!=='in')add('tk_tire',lugs.clone(),V(x,WR,zc),rot);
  if(kind==='in'){add('tk_dark',rimIn.clone(),V(x,WR,zc),rot);return}
  add('tk_rim',(kind==='front'?rimFront:rimRear).clone(),V(x,WR,zc),rot);
  add('tk_dark',(kind==='front'?holeF:holeR).clone(),V(x,WR,zc),rot);
  add('tk_dark',new T.CylinderGeometry(.205,.205,.01,24),V(x,WR,zc+s*.04),[Math.PI/2,0,0]);
  if(kind!=='front')for(let i=0;i<8;i++){const a=i/8*Math.PI*2;addN('tk_chrome',new T.CylinderGeometry(.012,.012,.03,6),V(x+Math.cos(a)*.086,WR+Math.sin(a)*.086,zc+s*.07),[Math.PI/2,0,0])}}
 for(const sd of[-1,1]){wheel(FA,sd*.865,sd,'front');wheel(RA,sd*.775,sd,'in');wheel(RA,sd*1.035,sd,'rear')}
 // ---------- tow mirrors (chrome caps, big upper glass, convex lower glass, amber signal), roof clearance lights, snow
 for(const sd of[-1,1]){add('tk_trim',ext(rrect(0,0,.24,.11,.04),.05,.012,2),V(4.33,1.39,sd*1.01));
  for(const y of[1.42,1.68])add('tk_chrome',new T.CylinderGeometry(.017,.017,.3,10),V(4.3,y,sd*1.16),[Math.PI/2,0,0]);
  add('tk_chrome',ext(rrect(0,0,.25,.45,.05),.1,.02,3),V(4.27,1.56,sd*1.32),R90);
  add('tk_trim',ext(rrect(0,0,.25,.45,.05),.03,.006,2),V(4.2,1.56,sd*1.32),R90);// black back frame round the glass
  add('tk_glass',new T.PlaneGeometry(.215,.27),V(4.175,1.65,sd*1.32),[0,-Math.PI/2,0]);
  add('tk_glass',new T.PlaneGeometry(.215,.12),V(4.178,1.43,sd*1.32),[-.12,-Math.PI/2,0]);
  add('tk_glow_amber',new T.PlaneGeometry(.16,.022),V(4.345,1.74,sd*1.32),R90);
  addN('tk_trim',new T.BoxGeometry(.03,.012,.22),V(4.18,1.505,sd*1.32))}
 for(let i=-2;i<=2;i++){add('tk_glow_amber',new T.BoxGeometry(.05,.025,.075),V(3.6,2.012+.028*(1-Math.pow(i*.17,2)),i*.17))}
 add('tk_glow_tail',new T.BoxGeometry(.03,.03,.24),V(2.77,1.98,0));
 add('tk_snow',new T.SphereGeometry(1,20,6,0,Math.PI*2,0,Math.PI/2),V(3.22,2.01,0),null,V(.4,.075,.86));
 add('tk_snow',new T.SphereGeometry(1,16,5,0,Math.PI*2,0,Math.PI/2),V(4.62,1.41,0),null,V(.12,.03,.8));
 // ---------- headache rack: square-tube posts with rounded bends, expanded-metal mesh, two work lights, amber strobe
 {const P3=(x,y,z)=>V(x,y,z);const rx=2.53;
  const fr=new T.CatmullRomCurve3([P3(rx,1.38,-.96),P3(rx,2.08,-.96),P3(rx,2.17,-.9),P3(rx,2.19,-.6),P3(rx,2.19,.6),P3(rx,2.17,.9),P3(rx,2.08,.96),P3(rx,1.38,.96)],false,'centripetal');
  add('tk_steel',new T.TubeGeometry(fr,32,.032,6));add('tk_steel',new T.BoxGeometry(.05,.05,1.9),V(rx,1.75,0));
  for(const z of[-.32,.32])add('tk_steel',new T.BoxGeometry(.04,.8,.04),V(rx,1.78,z));
  k.box('mesh',rx-.01,rx+.01,1.4,2.15,-.94,.94);
  for(const z of[-.45,.45]){add('tk_steel',ext(rrect(0,0,.2,.15,.03),.1,.015,2),V(2.47,2.29,z),[0,Math.PI/2,0]);k.add('tk_glow_head',new T.PlaneGeometry(.17,.12),V(2.405,2.29,z),[0,-Math.PI/2,0])}
  k.cylY('black',.07,.06,2.53,2.23,0,12).cylY('tk_glow_amber',.06,.12,2.53,2.32,0,12)}
 // ---------- the welder: pipeliner-style engine drive along the driver's side on a low steel stand. Tall narrow hood with a rounded roof,
 // two louvred doors a side, radiator louvres at the cab end, lifting eye, fuel cap, pre-cleaner, upright stack with a rain flap. The panel
 // sits recessed under a visor at the tailgate end: gauges, hour meter, key, big current knob, range switch, remote socket, 120 V, weld studs.
 const ZC=-.595,WW=.56,HW=WW/2,X0=.25,PX=.31,X1=1.85,BASE=1.135,Y0=BASE+.07,Y1=Y0+.95,PF=PX-.013;
 const py=r=>Y0+r,pz=d=>ZC+d;// panel rows (height above the hood bottom) and columns (+ = toward the truck's centre)
 const prof=(w,h,rt,rb)=>{const s=new T.Shape(),a=-w/2,b=w/2;s.moveTo(a+rb,0);s.lineTo(b-rb,0);s.quadraticCurveTo(b,0,b,rb);s.lineTo(b,h-rt);s.quadraticCurveTo(b,h,b-rt,h);s.lineTo(a+rt,h);s.quadraticCurveTo(a,h,a,h-rt);s.lineTo(a,rb);s.quadraticCurveTo(a,0,a+rb,0);return s};
 const cx=(mat,r,len,x,y,z,seg=12,rOut)=>add(mat,new T.CylinderGeometry(r,rOut??r,len,seg),V(x,y,z),[0,0,-Math.PI/2]);// axis along x, rOut at the outer (-x) end
 const pm=(i,geo,pos,rot,scl)=>k.add('tk_misc',pal(geo,i),pos,rot,scl);
 const pcx=(i,r,len,x,y,z,seg=12,rOut)=>pm(i,new T.CylinderGeometry(r,rOut??r,len,seg),V(x,y,z),[0,0,-Math.PI/2]);
 const cable=(pts,r=.014,n=40)=>add('tk_lead',new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),n,r,5));
 // stand: two cross beams bolted to the bed, skid rails on top
 for(const x of[X0+.1,X1-.12])add('tk_steel',new T.BoxGeometry(.08,BASE-.975,WW+.1),V(x,(BASE+.975)/2,ZC));
 for(const dz of[-.24,.24])add('tk_steel',new T.BoxGeometry(X1-X0+.02,.07,.07),V((X0+X1)/2,BASE+.035,ZC+dz));
 for(const x of[X0+.06,(X0+X1)/2,X1-.06])add('tk_steel',new T.BoxGeometry(.05,.05,WW-.1),V(x,BASE+.035,ZC));
 // hood, panel surround with the visor over it
 add('tk_weld',ext(prof(WW,Y1-Y0,.12,.015),X1-PX,.012,2,1,6),V((PX+X1)/2,Y0,ZC),[0,Math.PI/2,0]);
 {const s=prof(WW,Y1-Y0,.12,.015);s.holes.push(rrect(0,.46,.49,.84,.03));add('tk_weld',ext(s,PX-X0,.01,2,1,6),V((X0+PX)/2,Y0,ZC),[0,Math.PI/2,0])}
 add('tk_weld',ext(rrect(0,0,.15,.014,.006),WW+.03,.005,1),V(X0-.055,Y1-.03,ZC),[0,0,.3]);
 // side doors: proud panels on a dark gap, pressed louvres over slots, latch, hinges
 const doorZ=sd=>ZC+sd*(HW+.012+.017);
 for(const sd of[-1,1]){const zs=ZC+sd*(HW+.012);
  for(const[xa,xb]of[[.4,1.08],[1.14,1.79]]){const xm=(xa+xb)/2,w=xb-xa;
   add('tk_dark',new T.BoxGeometry(w+.014,.775,.004),V(xm,py(.45),zs+sd*.002));
   add('tk_weld',ext(rrect(0,0,w,.76,.05),.01,.004,1,1,4),V(xm,py(.45),zs+sd*.008));
   for(let i=0;i<8;i++){const y=py(.27+i*.043);add('tk_dark',new T.BoxGeometry(w-.16,.024,.002),V(xm,y,zs+sd*.0175));add('tk_weld',new T.BoxGeometry(w-.16,.03,.006),V(xm,y+.006,zs+sd*.02),[-sd*.6,0,0])}
   add('tk_trim',ext(rrect(0,0,.1,.034,.014),.012,.004,1),V(xb-.08,py(.16),zs+sd*.022));cx('tk_chrome',.008,.01,xb-.13,py(.16),zs+sd*.022,8);
   for(const r of[.14,.74])add('tk_steel',new T.CylinderGeometry(.009,.009,.06,8),V(xa+.008,py(r),zs+sd*.02))}}
 // radiator end: dark opening with angled louvre slats
 add('tk_dark',new T.PlaneGeometry(.42,.62),V(X1+.014,py(.47),ZC),[0,Math.PI/2,0]);
 for(let i=0;i<9;i++)add('tk_weld',new T.BoxGeometry(.012,.62,.022),V(X1+.02,py(.47),ZC-.19+i*.0475),[0,.7,0]);
 // roof: lifting eye, fuel cap with a neck ring, pre-cleaner, stack with base flange, soot inside and a hinged rain flap
 add('tk_steel',new T.TorusGeometry(.045,.012,6,14),V(1.02,Y1+.035,ZC));add('tk_steel',new T.BoxGeometry(.13,.024,.05),V(1.02,Y1+.012,ZC));
 add('tk_trim',new T.CylinderGeometry(.044,.048,.032,16),V(.6,Y1+.03,ZC+.1));add('tk_chrome',new T.TorusGeometry(.05,.006,4,16),V(.6,Y1+.013,ZC+.1),[Math.PI/2,0,0]);
 add('tk_trim',new T.CylinderGeometry(.038,.04,.15,12),V(1.32,Y1+.075,ZC+.12));add('tk_trim',new T.SphereGeometry(.068,12,5,0,Math.PI*2,0,Math.PI/2),V(1.32,Y1+.148,ZC+.12),null,V(1,.6,1));
 const SX=1.56,SZ=ZC-.12,ST=Y1+.46,FA_=.55;
 add('tk_steel',new T.CylinderGeometry(.06,.068,.03,14),V(SX,Y1+.015,SZ));add('tk_steel',new T.CylinderGeometry(.033,.036,.46,12),V(SX,Y1+.23,SZ));
 add('tk_frit',new T.CircleGeometry(.03,12),V(SX,ST+.002,SZ),[-Math.PI/2,0,0]);
 add('tk_steel',new T.CylinderGeometry(.043,.043,.005,14),V(SX+.043-.043*Math.cos(FA_),ST+.043*Math.sin(FA_)+.004,SZ),[0,0,-FA_]);
 add('tk_steel',new T.CylinderGeometry(.006,.006,.03,6),V(SX+.04,ST,SZ),[Math.PI/2,0,0]);
 // control panel: painted face (canvas) with real bezels, glass, knobs and studs on it
 k.add('tk_wpanel',new T.PlaneGeometry(.49,.84),V(PF,py(.46),ZC),[0,-Math.PI/2,0]);
 for(const d of[-.165,-.065,.035]){add('tk_chrome',new T.TorusGeometry(.034,.0055,4,14),V(PF-.004,py(.79),pz(d)),[0,Math.PI/2,0]);add('tk_glass',new T.CircleGeometry(.032,16),V(PF-.006,py(.79),pz(d)),[0,-Math.PI/2,0])}
 {const s=rrect(0,0,.09,.045,.006);s.holes.push(rrect(0,0,.072,.03,.003));add('tk_trim',ext(s,.012,.002,1),V(PF-.006,py(.79),pz(.15)),[0,Math.PI/2,0])}
 cx('tk_chrome',.018,.014,PF-.007,py(.67),pz(-.17),14);add('tk_steel',new T.BoxGeometry(.006,.034,.024),V(PF-.03,py(.67),pz(-.17)),[.35,0,0]);pm(11,new T.BoxGeometry(.004,.05,.032),V(PF-.034,py(.62),pz(-.162)),[.15,0,0]);
 cx('tk_trim',.015,.018,PF-.009,py(.67),pz(-.085),12);pcx(7,.012,.008,PF-.021,py(.67),pz(-.085),12);
 cx('tk_chrome',.012,.012,PF-.006,py(.67),pz(0),8);add('tk_chrome',new T.CylinderGeometry(.003,.0045,.036,6),V(PF-.028,py(.677),pz(0)),[0,0,1.2]);
 add('tk_glow_green',new T.CircleGeometry(.009,10),V(PF-.004,py(.67),pz(.07)),[0,-Math.PI/2,0]);add('tk_chrome',new T.TorusGeometry(.011,.003,4,12),V(PF-.004,py(.67),pz(.07)),[0,Math.PI/2,0]);
 cx('tk_trim',.009,.04,PF-.02,py(.67),pz(.155),8);pcx(7,.02,.016,PF-.045,py(.67),pz(.155),12);
 // current control: fluted knob on a skirt with a pointer; range switch: pointer knob
 const kA=-2.36+(125-40)/260*4.72,kB=-1.4+1*.7;
 cx('tk_trim',.058,.012,PF-.006,py(.47),pz(-.105),24,.062);cx('tk_trim',.04,.045,PF-.034,py(.47),pz(-.105),18,.036);cx('tk_chrome',.02,.004,PF-.058,py(.47),pz(-.105),14);
 pm(13,new T.BoxGeometry(.004,.03,.006),V(PF-.013,py(.47)+Math.cos(kA)*.045,pz(-.105)+Math.sin(kA)*.045),[kA,0,0]);
 cx('tk_trim',.03,.02,PF-.01,py(.47),pz(.13),14);add('tk_trim',new T.BoxGeometry(.03,.09,.024),V(PF-.032,py(.47),pz(.13)),[kB,0,0]);
 pm(13,new T.BoxGeometry(.004,.026,.005),V(PF-.048,py(.47)+Math.cos(kB)*.028,pz(.13)+Math.sin(kB)*.028),[kB,0,0]);
 // remote socket with its cap on a chain, duplex 120 V with flip covers (the rod oven is plugged in)
 cx('tk_trim',.026,.022,PF-.011,py(.3),pz(-.14),14);add('tk_chrome',new T.TorusGeometry(.026,.004,4,14),V(PF-.022,py(.3),pz(-.14)),[0,Math.PI/2,0]);pcx(8,.028,.012,PF-.016,py(.24),pz(-.115),14);
 add('tk_trim',ext(rrect(0,0,.1,.13,.01),.012,.003,1),V(PF-.006,py(.3),pz(.12)),[0,Math.PI/2,0]);
 add('tk_trim',new T.BoxGeometry(.006,.05,.075),V(PF-.016,py(.33),pz(.12)));add('tk_trim',new T.BoxGeometry(.05,.006,.075),V(PF-.04,py(.268),pz(.12)),[0,0,-.4]);
 pm(8,new T.BoxGeometry(.035,.032,.042),V(PF-.03,py(.265),pz(.12)));
 // weld studs: insulator boss (red +, black -), brass stud and nut, crimped lug, boot, cable down to the bed and over to its reel's swivel hub
 for(const[d,c,reel]of[[-.17,7,.75],[-.06,8,1.55]]){const y=py(.17),z=pz(d);
  pcx(c,.032,.022,PF-.011,y,z,16,.028);cx('tk_brass',.008,.06,PF-.04,y,z,8);cx('tk_brass',.017,.012,PF-.058,y,z,6);
  add('tk_brass',new T.BoxGeometry(.005,.055,.028),V(PF-.046,y-.025,z));add('tk_brass',new T.CylinderGeometry(.011,.011,.04,10),V(PF-.046,y-.07,z));
  pm(c,new T.CylinderGeometry(.016,.019,.06,10),V(PF-.046,y-.118,z));
  const y0=y-.148;cable([[PF-.046,y0+.01,z],[PF-.05,y0-.05,z],[.2,1.05,z+.02],[.17,.995,z+.1],[.23,.992,-.27],[reel-.35,.992,-.27],[reel-.1,.992,-.05],[reel-.04,1.0,.17],[reel-.01,1.2,.235],[reel,1.4,.245]],.014,36)}
 // a tie-down chain at each inner corner of the stand, hooked to a D-ring on the bed
 const link=new T.TorusGeometry(.017,.0045,4,6);link.scale(1.45,1,1);
 for(const[a,b]of[[[X0+.1,1.1,ZC+.33],[.55,.99,-.13]],[[X1-.12,1.1,ZC+.33],[1.47,.99,-.12]]]){const A=V(...a),B=V(...b),dv=B.clone().sub(A),n=Math.round(dv.length()/.036),q0=new T.Quaternion().setFromUnitVectors(V(1,0,0),dv.clone().normalize());
  for(let i=0;i<n;i++){const q=new T.Quaternion().setFromAxisAngle(dv.clone().normalize(),i%2*Math.PI/2).multiply(q0),gl=link.clone().toNonIndexed();gl.applyMatrix4(new T.Matrix4().compose(A.clone().lerp(B,(i+.5)/n),q,V(1,1,1)));add('tk_steel',gl)}
  add('tk_steel',new T.TorusGeometry(.022,.005,4,10,Math.PI),V(...b),[0,Math.PI/2,0])}
 // ---------- two lead reels on the passenger side: lightened red flanges, wound black lead, A-frame stands, crank, swivel hub
 const RZ=.5,flange=(()=>{const s=new T.Shape();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2;i?s.lineTo(Math.cos(a)*.4,Math.sin(a)*.4):s.moveTo(.4,0)}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3,h=new T.Path();h.absarc(Math.cos(a)*.235,Math.sin(a)*.235,.075,0,Math.PI*2,true);s.holes.push(h)}
  const gg=new T.ExtrudeGeometry(s,{depth:.01,bevelEnabled:false,curveSegments:5});gg.translate(0,0,-.005);return gg})();
 for(const x of[.75,1.55]){const y=1.42;
  for(const d of[-.17,.17])pm(7,flange.clone(),V(x,y,RZ+d),[0,0,x]);// reel flanges stay red
  add('tk_lead',new T.CylinderGeometry(.272,.272,.33,24,1,true),V(x,y,RZ),[Math.PI/2,0,0]);
  for(let i=0;i<7;i++)add('tk_lead',new T.TorusGeometry(.283+(i*5%3)*.004,.02,4,20),V(x,y,RZ-.144+i*.048),[0,0,i*.7]);
  add('tk_steel',new T.CylinderGeometry(.03,.03,.58,8),V(x,y,RZ),[Math.PI/2,0,0]);
  for(const d of[-.215,.215]){for(const sx of[-1,1])add('tk_steel',new T.BoxGeometry(.04,.47,.035),V(x+sx*.1,1.205,RZ+d),[0,0,sx*.445]);add('tk_steel',new T.BoxGeometry(.5,.03,.045),V(x,.99,RZ+d))}
  add('tk_steel',new T.BoxGeometry(.035,.17,.02),V(x,y-.075,RZ+.255));pm(8,new T.CylinderGeometry(.014,.014,.08,8),V(x,y-.15,RZ+.3),[Math.PI/2,0,0]);
  add('tk_brass',new T.CylinderGeometry(.04,.04,.05,12),V(x,y,RZ-.255),[Math.PI/2,0,0]);add('tk_steel',new T.BoxGeometry(.05,.08,.03),V(x,y-.065,RZ-.255))}
 // ---------- deck gear: grinder post at the back corner (two 9 in grinders hanging, buggy whip clamped on top), rod oven by the panel,
 // cooler, a tin of rod, yellow diesel jerry can, diamond-plate crossover box behind the cab
 add('tk_steel',new T.BoxGeometry(.045,.68,.045),V(.11,1.73,.9));add('tk_steel',new T.BoxGeometry(.03,.03,.12),V(.11,1.88,.85));add('tk_steel',new T.BoxGeometry(.36,.03,.03),V(.28,1.88,.79));
 for(const x of[.22,.4])add('tk_steel',new T.TorusGeometry(.02,.006,4,8,Math.PI),V(x,1.852,.79),[0,0,Math.PI]);
 function grinder(o,ry){const m=new T.Matrix4().makeTranslation(o.x,o.y,o.z).multiply(new T.Matrix4().makeRotationY(Math.PI+ry)).multiply(new T.Matrix4().makeRotationX(-Math.PI/2));
  const put=(mat,i,geo,p,r)=>{geo=geo.index?geo.toNonIndexed():geo;geo.applyMatrix4(new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]))),V(1,1,1))).applyMatrix4(m);k.add(mat,i==null?bu(geo,.85):pal(geo,i))};
  put('tk_misc',4,new T.CylinderGeometry(.036,.041,.24,12),V(-.15,0,0),[0,0,Math.PI/2]);put('tk_misc',4,new T.CylinderGeometry(.026,.036,.05,10),V(-.295,0,0),[0,0,Math.PI/2]);
  put('tk_misc',8,new T.CylinderGeometry(.008,.014,.07,6),V(-.35,0,0),[0,0,Math.PI/2]);put('tk_misc',8,new T.BoxGeometry(.15,.012,.03),V(-.14,-.043,0));
  put('tk_misc',5,new T.BoxGeometry(.085,.075,.08),V(.03,0,0));put('tk_misc',5,new T.CylinderGeometry(.014,.014,.03,8),V(.03,-.05,0));
  put('tk_misc',6,new T.CylinderGeometry(.114,.114,.005,18),V(.03,-.07,0));put('tk_steel',null,new T.CylinderGeometry(.122,.122,.035,12,1,false,Math.PI,Math.PI),V(.03,-.06,0));
  put('tk_misc',8,new T.CylinderGeometry(.017,.015,.13,8),V(.03,0,.1),[Math.PI/2,0,0]);
  const cp=[[-.38,0,0],[-.44,0,-.06],[-.43,.01,-.18],[-.33,.02,-.26],[-.24,.01,-.2],[-.3,0,-.12],[-.42,-.01,-.2],[-.46,0,-.3]].map(p=>V(...p).applyMatrix4(m));
  k.add('tk_lead',new T.TubeGeometry(new T.CatmullRomCurve3(cp),26,.0065,4))}
 grinder(V(.22,1.685,.77),Math.PI/2);grinder(V(.4,1.685,.77),Math.PI/2-.08);
 k.rod('black',V(.11,2.05,.93),V(.11,3.9,.93),.014).add('flag',new T.PlaneGeometry(.3,.2),V(.26,3.72,.93));
 pm(3,new T.CylinderGeometry(.085,.085,.34,16),V(.16,1.145,-.12));pm(4,new T.CylinderGeometry(.09,.09,.04,16),V(.16,1.335,-.12));
 pm(13,new T.CylinderGeometry(.0865,.0865,.1,16,1,true),V(.16,1.19,-.12));pm(8,new T.TorusGeometry(.05,.008,4,10,Math.PI),V(.16,1.355,-.12),[0,Math.PI/2,0]);
 cable([[.23,1.1,-.16],[.25,1.0,-.24],[.21,1.05,-.36],[.22,1.3,-.46],[PF-.05,py(.265),pz(.12)]],.006,30);
 pm(0,ext(rrect(0,0,.3,.33,.04),.34,.012,2),V(.57,1.152,.12));pm(1,ext(rrect(0,0,.32,.05,.02),.36,.008,2),V(.57,1.335,.12));
 for(const d of[-.19,.19])add('tk_trim',new T.BoxGeometry(.12,.025,.02),V(.57,1.24,.12+d));
 pm(9,new T.CylinderGeometry(.085,.085,.36,14),V(1.12,1.06,-.12),[0,0,Math.PI/2]);pm(13,new T.CylinderGeometry(.087,.087,.18,14,1,true),V(1.12,1.06,-.12),[0,0,Math.PI/2]);
 pm(2,ext(rrect(0,0,.34,.44,.035),.16,.012,2),V(1.77,1.207,-.155));
 for(const dx of[-.09,0,.09])pm(2,new T.BoxGeometry(.025,.05,.03),V(1.77+dx,1.44,-.155));pm(2,new T.BoxGeometry(.22,.02,.03),V(1.77,1.465,-.155));
 pm(8,new T.CylinderGeometry(.025,.025,.05,10),V(1.62,1.43,-.155),[0,0,.6]);
 for(const sd of[-1,1])for(const a of[-.95,.95])pm(2,new T.BoxGeometry(.42,.024,.006),V(1.77,1.2,-.155+sd*.093),[0,0,a]);
 {const xa=2.03,xb=2.5,s=new T.Shape();s.moveTo(xa,1.45);s.lineTo(xb,1.45);s.lineTo(xb,1.86);s.lineTo(xa+.09,1.86);s.lineTo(xa,1.77);s.lineTo(xa,1.45);
  add('tk_dia',ext(s,1.9,.012,2,1,1));add('tk_dia',new T.BoxGeometry(xb-xa-.06,.47,1.4),V((xa+xb)/2+.02,1.215,0));
  add('tk_dark',new T.BoxGeometry(xb-xa-.04,.006,.008),V((xa+xb)/2+.03,1.874,0));add('tk_dark',new T.BoxGeometry(.006,.008,1.86),V(xa-.011,1.765,0));
  add('tk_steel',new T.BoxGeometry(.025,.016,1.88),V(xb-.01,1.876,0));
  for(const z of[-.5,.5]){cx('tk_chrome',.018,.014,xa-.012,1.62,z,12);add('tk_frit',new T.PlaneGeometry(.004,.016),V(xa-.0195,1.62,z),[0,-Math.PI/2,0])}}
 // ---------- welder paint: panel face and decals drawn in the page (no brand names)
 const S=1224.5,Q=(dd,r)=>[(dd+.245)*S,(.88-r)*S];
 M.tk_wpanel=new T.MeshStandardMaterial({roughness:.62,metalness:.15,map:canvasTex(600,1028,(d,w,h)=>{
  const R=Math.random;d.fillStyle='#262829';d.fillRect(0,0,w,h);
  for(let i=0;i<6000;i++){d.fillStyle=`rgba(${R()<.5?'255,255,255':'0,0,0'},${R()*.05})`;d.fillRect(R()*w,R()*h,2,2)}
  const T_=(t,x,y,sz,c='#e9e6dd')=>{d.fillStyle=c;d.font=`bold ${sz}px Arial,Helvetica,sans-serif`;d.textAlign='center';d.fillText(t,x,y)};
  const L_=(x0,y0,x1,y1,c,lw)=>{d.strokeStyle=c;d.lineWidth=lw;d.beginPath();d.moveTo(x0,y0);d.lineTo(x1,y1);d.stroke()};
  d.strokeStyle='rgba(233,230,221,.75)';d.lineWidth=3;d.strokeRect(30,26,w-60,.31*S);d.strokeRect(30,.37*S,w-60,.36*S);
  for(const[x,y]of[[16,16],[w-16,16],[16,h-16],[w-16,h-16]]){d.fillStyle='#8a8a86';d.beginPath();d.arc(x,y,8,0,7);d.fill();L_(x-5,y-2,x+5,y+2,'#2a2a2a',2)}
  for(const[dd,lab,v]of[[-.165,'OIL',.62],[-.065,'WATER',.5],[.035,'VOLTS',.66]]){const[x,y]=Q(dd,.79),r=.032*S;
   d.fillStyle='#ebe8dc';d.beginPath();d.arc(x,y,r,0,7);d.fill();
   for(let i=0;i<=10;i++){const a=-2.35+i*.47;L_(x+Math.sin(a)*r*.72,y-Math.cos(a)*r*.72,x+Math.sin(a)*r*.93,y-Math.cos(a)*r*.93,lab==='WATER'&&i>7?'#c41010':'#151515',i%5?2:4)}
   const a=-2.35+v*4.7;L_(x,y,x+Math.sin(a)*r*.8,y-Math.cos(a)*r*.8,'#d0180e',4);d.fillStyle='#111';d.beginPath();d.arc(x,y,6,0,7);d.fill();T_(lab,x,y+r+26,19)}
  {const[x,y]=Q(.15,.79);d.fillStyle='#0a0a0a';d.fillRect(x-44,y-18,88,36);T_('0827',x-8,y+11,28,'#f1efe6');d.fillStyle='#f1efe6';d.fillRect(x+20,y-15,20,30);T_('4',x+30,y+11,28,'#111');T_('HOURS',x,y+52,17)}
  {const[x,y]=Q(-.17,.67);T_('OFF ON START',x,y-30,14);T_('ENGINE',x,y+44,15)}
  {const[x,y]=Q(-.085,.67);T_('GLOW',x,y+44,15)}
  {const[x,y]=Q(0,.67);T_('HIGH',x,y-30,14);T_('AUTO IDLE',x,y+44,14)}
  {const[x,y]=Q(.155,.67);T_('STOP',x,y+44,15)}
  {const[x,y]=Q(-.105,.47),r0=.066*S,r1=.088*S;T_('CURRENT CONTROL',x+10,y-r1-44,20);
   for(let i=0;i<=26;i++){const a=-2.36+i/26*4.72,big=i%2===0;L_(x+Math.sin(a)*r0,y-Math.cos(a)*r0,x+Math.sin(a)*(big?r1:r1-10),y-Math.cos(a)*(big?r1:r1-10),'#e9e6dd',big?4:2)}
   for(const v of[40,100,160,220,300]){const a=-2.36+(v-40)/260*4.72;T_(''+v,x+Math.sin(a)*(r1+24),y-Math.cos(a)*(r1+24)+7,18)}
   T_('AMPS',x,y+r1+30,16);const a=-2.36+(125-40)/260*4.72;d.fillStyle='#f2d21a';d.beginPath();d.moveTo(x+Math.sin(a)*(r1+2),y-Math.cos(a)*(r1+2));d.lineTo(x+Math.sin(a-.08)*(r1+16),y-Math.cos(a-.08)*(r1+16));d.lineTo(x+Math.sin(a+.08)*(r1+16),y-Math.cos(a+.08)*(r1+16));d.fill();
   const gr=d.createRadialGradient(x,y,r0*.55,x,y,r0*.95);gr.addColorStop(0,'rgba(0,0,0,.65)');gr.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=gr;d.beginPath();d.arc(x,y,r0,0,7);d.fill()}
  {const[x,y]=Q(.13,.47),r=.05*S;T_('RANGE',x,y-r-58,20);['70-110','90-140','120-180','160-240','220-300'].forEach((t,i)=>{const a=-1.4+i*.7;L_(x+Math.sin(a)*r*.8,y-Math.cos(a)*r*.8,x+Math.sin(a)*r*1.05,y-Math.cos(a)*r*1.05,'#e9e6dd',4);T_(t,x+Math.sin(a)*(r+34),y-Math.cos(a)*(r+34)+6,14)})}
  {const[x,y]=Q(-.14,.3);T_('REMOTE',x,y+56,16)}{const[x,y]=Q(.12,.3);T_('120 V AC',x,y-.08*S,16)}
  {const[x,y]=Q(-.17,.17);T_('ELECTRODE',x,y-.05*S,14);T_('+',x-.05*S,y+12,34)}{const[x,y]=Q(-.06,.17);T_('WORK',x,y-.05*S,14);T_('\u2212',x+.05*S,y+12,34)}
  {const[x,y]=Q(.135,.12);d.fillStyle='#efc21a';d.fillRect(x-68,y-40,136,80);d.fillStyle='#111';d.fillRect(x-68,y-40,136,20);T_('WARNING',x,y-25,15,'#efc21a');
   d.beginPath();d.moveTo(x-48,y+32);d.lineTo(x-28,y-6);d.lineTo(x-8,y+32);d.closePath();d.fill();for(let i=0;i<5;i++)d.fillRect(x+2,y-8+i*9,56-(i%2)*14,4)}
  for(let i=0;i<40;i++){const[x,y]=Q(-.2+R()*.4,.2+R()*.55);d.fillStyle=`rgba(150,140,125,${R()*.08})`;d.beginPath();d.ellipse(x,y,6+R()*16,4+R()*8,R()*3,0,7);d.fill()}
  for(let i=0;i<70;i++){const x=R()*w,y=R()*h;L_(x,y,x+(R()-.5)*90,y+(R()-.5)*25,`rgba(210,205,195,${R()*.12})`,R()*2)}
  const gg=d.createLinearGradient(0,h*.55,0,h);gg.addColorStop(0,'rgba(55,42,30,0)');gg.addColorStop(1,'rgba(55,42,30,.55)');d.fillStyle=gg;d.fillRect(0,0,w,h)})});
 const DEC=canvasTex(1024,512,(d,w,h)=>{d.clearRect(0,0,w,h);const rr=(x,y,ww,hh,r)=>{d.beginPath();d.moveTo(x+r,y);d.arcTo(x+ww,y,x+ww,y+hh,r);d.arcTo(x+ww,y+hh,x,y+hh,r);d.arcTo(x,y+hh,x,y,r);d.arcTo(x,y,x+ww,y,r);d.closePath()};
  d.textAlign='center';d.fillStyle='rgba(14,14,14,.95)';rr(8,10,1008,80,14);d.fill();d.fillStyle='#ece9e0';d.font='italic 900 54px Arial Black,Arial,sans-serif';d.fillText('DC WELDER \u00b7 300 A',512,70);
  d.fillStyle='#f0c21a';d.fillRect(4,124,372,252);d.fillStyle='#111';d.fillRect(4,124,372,54);d.fillStyle='#f0c21a';d.font='bold 40px Arial';d.fillText('\u26a0 WARNING',190,165);
  d.fillStyle='#111';for(let i=0;i<3;i++){const x=20+i*120;d.strokeStyle='#111';d.lineWidth=5;d.strokeRect(x,192,100,100)}for(let i=0;i<6;i++)d.fillRect(20,306+i*11,340-(i%3)*60,5);
  d.fillStyle='#121212';rr(400,124,300,92,8);d.fill();d.fillStyle='#f0c21a';d.font='bold 34px Arial';d.fillText('DIESEL FUEL',550,165);d.font='bold 26px Arial';d.fillText('ONLY',550,200);
  d.fillStyle='#eeeee8';rr(400,236,300,140,10);d.fill();d.fillStyle='#111';d.font='900 86px Arial Black,Arial';d.fillText('TG-07',550,340);d.font='bold 20px Arial';d.fillText('TOP GUNN WELDING',550,268);
  d.fillStyle='#1f7a34';d.beginPath();d.arc(860,262,128,0,7);d.fill();d.fillStyle='#f2f2ea';d.fillRect(830,170,60,150);d.fillRect(785,215,150,60);d.font='bold 26px Arial';d.fillText('SAFETY FIRST',860,365);
  d.fillStyle='#f2d41e';d.font='italic 700 96px "Segoe Print","Comic Sans MS",cursive';d.fillText('GRIFF',300,490)});
 M.tk_decal=fx(new T.MeshStandardMaterial({map:DEC,transparent:true,roughness:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),{top:1.3,dirt:.5,snow:0,salt:.3,chip:.6});
 const dec=(px0,py0,px1,py1,w,pos,rot)=>{const g2=new T.PlaneGeometry(w,w*(py1-py0)/(px1-px0)),uv=g2.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(px0+uv.getX(i)*(px1-px0))/1024,1-(py1-uv.getY(i)*(py1-py0))/512);k.add('tk_decal',g2,pos,rot)};
 for(const sd of[-1,1]){const z=doorZ(sd)+sd*.0015,r=[0,sd>0?0:Math.PI,0];
  dec(0,0,1024,100,.6,V(.74,py(.15),z),r);dec(0,400,600,512,.28,V(sd>0?1.46:.74,py(.71),z),r)}
 dec(0,120,380,380,.15,V(1.32,py(.16),doorZ(1)+.0015));dec(400,236,700,376,.12,V(1.64,py(.17),doorZ(1)+.0015));dec(720,130,1000,400,.09,V(.52,py(.71),doorZ(1)+.0015));
 dec(400,124,700,216,.11,V(.6,Y1+.0135,ZC-.04),[-Math.PI/2,0,-Math.PI/2]);
 // TOP GUNN on the front doors
 const door=new T.MeshStandardMaterial({map:(window.TOPGUNN?TOPGUNN.tex(512):canvasTex(512,160,(d,w,h)=>{d.clearRect(0,0,w,h);d.fillStyle='rgba(245,245,240,.95)';d.font='italic 900 80px Arial Black,Arial,sans-serif';d.textAlign='center';d.fillText('TOP GUNN',w/2,96);d.font='700 40px Arial,sans-serif';d.fillText('WELDING LTD.',w/2,146)})),transparent:true,roughness:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 for(const sd of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(.7,window.TOPGUNN?.28:.23),door);p.position.set(3.86,1.0,sd*1.011);if(sd<0)p.rotation.y=Math.PI;g.add(p)}
 k.build(g);kN.build(gN);
 // the rig sits on the travel lane, nose down the line, a few metres off the joint
 const RP=(QS.get('rig')||'8.6,-2.6,93').split(',').map(Number);g.position.set(RP[0],0,RP[1]);g.rotation.y=RP[2]*Math.PI/180;scene.add(g);g.updateMatrixWorld(true);RIG=g;
 const W=(x,y,z)=>V(x,y,z).applyMatrix4(g.matrixWorld),LOW=!!window.LOW_GFX;
 // lights: rack work lights (one spot, no shadow) over the box and the snow behind; strobe; headlights pushing into the fog
 const wl=new T.SpotLight(0xfff0d8,70,26,.75,.55,2);wl.position.copy(W(2.38,2.3,0));wl.target.position.copy(W(-4,0,-.4));scene.add(wl,wl.target);
 const SPR=[];for(const z of[-.45,.45])SPR.push(glowSprite([2.6,2.4,2.1],.6,W(2.38,2.29,z)));
 const strS=glowSprite([6,3,.5],1.3,W(2.53,2.34,0)),strL=new T.PointLight(0xffa020,0,18,2);strL.position.copy(W(2.53,2.6,0));if(!LOW)scene.add(strL);// light graphics: the strobe glows but doesn't light the snow
 STROBE_S=strS;STROBE_L=strL;SPR.push(strS);
 // headlamp flares kept small and pushed out past the lamp faces, so the grille still reads from the front; tail lamp flares
 for(const sd of[-1,1]){SPR.push(glowSprite([1.5,1.5,1.65],.3,W(6.84,1.155,sd*.745)),glowSprite([1.1,.1,.07],.4,W(-.07,1.24,sd*.92)))}
 // fill so the body shape reads at night (soft, no shadow). Light graphics keep this one light (made here, at build, so every shader is
 // built with it), set higher and to the driver's side where you walk, so the rig isn't a black lump on a phone
 const FILL_I=LOW?16:6,fill=new T.PointLight(0xffd6b0,FILL_I,LOW?12:7,2);fill.position.copy(LOW?W(3.3,3.2,-2.7):W(1.6,2.6,-1.6));scene.add(fill);
 const hl=new T.SpotLight(0xe8eeff,60,40,.42,.5,2);hl.position.copy(W(6.9,1.1,0));hl.target.position.copy(W(30,0,.4));if(!LOW)scene.add(hl,hl.target);
 const BEAMS=[beam(W(6.9,1.15,-.8),W(22,-.2,-1.5),.12,2.2,[.10,.10,.12]),beam(W(6.9,1.15,.8),W(22,-.2,1.5),.12,2.2,[.10,.10,.12])];
 // day shift (window.SHIFT==='day', read now and watched every frame): lamps, strobe, work light and fill off, lamp lenses dull,
 // no fake lamp glow on the paint. The scene's step still flashes STROBE_S/STROBE_L, so in the day they point at stand-ins.
 M.tk_hlens.emissiveIntensity=0;const HLENS=[.34,.35,.4];
 const LAMPS=[['tk_glow_head',[3.4,3.4,3.7],[.5,.51,.54]],['tk_glow_drl',[2.4,2.5,2.8],[1.4,1.45,1.6]],['tk_glow_amber',[3,1.25,.08],[.5,.27,.06]],['tk_glow_tail',[2.6,.07,.04],[.32,.03,.03]]];
 const offS={material:{color:new T.Color()}},offL={intensity:0};let dayNow=null;
 function setShift(){const day=window.SHIFT==='day';if(day===dayNow)return;dayNow=day;NIGHT.value=day?0:1;
  for(const[n,on,off]of LAMPS)M[n].color.setRGB(...(day?off:on));M.tk_hlens.emissive.setRGB(...(day?[0,0,0]:HLENS));M.tk_hlens.emissiveIntensity=1;
  wl.intensity=day?0:70;hl.intensity=day?0:60;fill.intensity=day?0:FILL_I;strL.intensity=0;
  for(const s of SPR)s.visible=!day;for(const b of BEAMS)b.visible=!day;STROBE_S=day?offS:strS;STROBE_L=day?offL:strL}
 setShift();
 // reflection strength (the scene sets every material's after the build, so set ours on the first frame), and the level of detail:
 // the close-up front, mirror, vent and wheel bits only draw within about 15 m of the truck
 const ENVI={tk_chrome:1.25,tk_rim:1.25,tk_lens:1.2,tk_hlens:1.2,tk_grille:1.3,tk_glass:1,tk_paint:DAY?.3:.85},LODP=W(4.6,1,0);let first=true;
 STEPS.push(()=>{if(first){first=false;for(const n in ENVI)M[n].envMapIntensity=ENVI[n]}setShift();
  const d=cam.position.distanceTo(LODP);gN.visible=gN.visible?d<16:d<14});
 // exhaust vapour off the welder stack
 RIG_STACK=W(SX,ST+.05,SZ);const vm=softSprite('rgba(220,224,232,.6)','rgba(220,224,232,0)');
 for(let i=0;i<14;i++){const s=new T.Sprite(new T.SpriteMaterial({map:vm,transparent:true,depthWrite:false,opacity:0,color:0xb8bcc4}));s.userData={l:i/14*3.5};scene.add(s);VAPOUR.push(s)}
 // leads: off the reels, over the tailgate, across the snow to the hoarding; ground lead to the pipe
 // each lead comes off the bottom of its drum, along the bed, up over the tailgate cap, down the tailgate and bumper, then away on the snow
 const lm=M.tk_lead,drape=(x,z)=>[[x,1.13,z],[x-.3,.996,z],[.2,.996,z+.01],[.11,1.12,z+.01],[.085,1.37,z+.02],[.03,1.44,z+.02],[-.04,1.425,z+.025],[-.072,1.28,z+.03],[-.078,.95,z+.035],[-.1,.74,z+.04],[-.19,.676,z+.05],[-.26,.664,z+.06],[-.32,.55,z+.07],[-.42,.25,z+.08]].map(p=>W(...p));
 /* slack: between two points on the snow the lead wanders the way it fell; coil: a couple of loose turns dropped behind the truck */
 const slack=(pts,sd)=>{const o=[];for(let i=0;i<pts.length;i++){o.push(pts[i]);const a=pts[i],b=pts[i+1];if(!b||a.y>.06||b.y>.06)continue;const d=b.clone().sub(a),L=d.length();if(L<.9)continue;const n=Math.max(2,Math.round(L/.62)),nx=-d.z/L,nz=d.x/L;
   for(let k=1;k<n;k++){const u=k/n,w=Math.sin(Math.PI*u)*(.13*Math.sin(k*1.9+sd)+.08*Math.sin(k*3.7+sd*2.3))*Math.min(1,L/2.5);o.push(V(a.x+d.x*u+nx*w,.022+.006*Math.sin(k*2.1+sd),a.z+d.z*u+nz*w))}}return o};
 const coil=(c,r,n,a0)=>{const o=[];for(let i=0;i<=n*9;i++){const a=a0+i/9*Math.PI*2,q=r*(1+.10*Math.sin(i*1.3)+.05*Math.sin(i*2.9));o.push(V(c.x+Math.cos(a)*q,.022+.0021*i,c.z+Math.sin(a)*q*.86))}return o};
 const lead=(pts,sd)=>{pts=slack(pts,sd||1);const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'centripetal'),Math.min(420,pts.length*9),.0125,7),lm);m.castShadow=true;scene.add(m)};
 lead([...drape(.75,.42),W(-.7,.03,.6),...coil(W(-1.25,0,.35),.34,2,-.4),V(6.2,.03,-.2),V(3.5,.03,1.2),V(1.9,.03,.6),V(1.0,.3,.6)],1.4);
 lead([...drape(1.55,.6),W(-.8,.03,.85),V(6.6,.03,-1.4),V(4.2,.03,-1.6),V(1.8,.03,-2.3),V(.6,.04,-1.9),...(window.MODE==='weld'?[V(PR+.2,PY-.36,-1.74),V(PR+.13,PY-.12,-1.755),V(PR*.913+.085,PY+PR*.41-.05,-1.79),V(PR*.913+.062,PY+PR*.41-.016,-1.826)]:[V(.18,PY,-1.85)])],4.2);
 // diesel exhaust off the truck's own tailpipe (it idles all shift), passenger side behind the rear wheels
 const TP=W(.0,.36,.62),tv=[];for(let i=0;i<10;i++){const s=new T.Sprite(new T.SpriteMaterial({map:vm,transparent:true,depthWrite:false,opacity:0,color:0xa8acb4}));s.userData={l:i/10*3};scene.add(s);tv.push(s)}
 const back=W(-1,0,0).sub(W(0,0,0));
 STEPS.push((dt)=>{for(const s of tv){const u=s.userData;u.l+=dt;if(u.l>3)u.l-=3;const f=u.l/3;s.position.copy(TP).addScaledVector(back,f*1.4).add(V(Math.sin(u.l*1.7)*.1,f*.5,f*.3));s.scale.setScalar(.12+f*1.2);s.material.opacity=.3*Math.sin(f*Math.PI)}});
};
