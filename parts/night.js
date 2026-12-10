'use strict';
// parts/night.js: the night itself. Navy overcast sky with a far spruce line, the ground (snow, rutted travel lane, trampled snow,
// the open ditch and the spoil pile), falling snow that only shows in the lights, light shafts, low ice fog, snow on the pipe and skids.
// Everything here runs at call time, after the main script has made T, scene, M and the helpers.
(function(){
const NT='parts/tex/';
const SKY={hor:[.040,.048,.074],zen:[.018,.023,.042],fogD:.028};// linear colours; the film curve crushes these to a deep navy
// day shift (window.SHIFT, read through scene.js's DAY): a clear, cold morning. Hazy blue-white low down, deep blue overhead, thin haze, the low sun's glow
const DSKY={hor:[.50,.60,.74],zen:[.10,.22,.52],fogD:+(new URLSearchParams(location.search).get('dfog')||.0095),sun:[1.,.78,.52]};
let NL=null;
function nt(n,srgb){NL=NL||new THREE.TextureLoader();const t=NL.load(NT+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=THREE.sRGBEncoding;return t}
const mix=(a,b,t)=>a+(b-a)*t,sat=v=>Math.max(0,Math.min(1,v)),sstep=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
function h2(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,z){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return mix(mix(h2(xi,zi),h2(xi+1,zi),u),mix(h2(xi,zi+1),h2(xi+1,zi+1),u),v)}
function fbm(x,z,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,z);x=x*2.03+1.7;z=z*2.03+9.2;a*=.5}return s/(1-Math.pow(.5,o))}// 0..1
const GN=`float nh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(nh3(i),nh3(i+vec3(1,0,0)),f.x),mix(nh3(i+vec3(0,1,0)),nh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(nh3(i+vec3(0,0,1)),nh3(i+vec3(1,0,1)),f.x),mix(nh3(i+vec3(0,1,1)),nh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float nfbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*nn3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s*1.07;}
`;
// ---------- fill: the site lights bouncing off the low overcast and the ice fog, only on the ground, spoil and trees (cheap, no real lights)
const SKYFILL=new THREE.Color(.022,.027,.042),FILL_N=7,FILL={P:[],C:[]};for(let i=0;i<FILL_N;i++){FILL.P.push(new THREE.Vector4(0,-99,0,1));FILL.C.push(new THREE.Color(0,0,0))}
function setFill(i,x,y,z,r,rgb){FILL.P[i].set(x,y,z,r);FILL.C[i].setRGB(...rgb)}
// patch a standard material: world position and normal varyings, fill light, optional sparkle and snow/trample/dirt blend
function nightPatch(m,o={}){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
 sh.uniforms.fillP={value:FILL.P};sh.uniforms.skyC={value:SKYFILL};sh.uniforms.fillC={value:FILL.C};
 if(o.blend){sh.uniforms.tTr={value:o.blend.tr};sh.uniforms.tDirt={value:o.blend.dirt}}
 let vs=sh.vertexShader,fs=sh.fragmentShader;
 vs=vs.replace('#include <common>','#include <common>\nvarying vec3 nWP,nWN;'+(o.blend?'attribute vec3 aMix;varying vec3 vMix;':''))
  .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;\n#endif\nnWP=(modelMatrix*wp).xyz;nWN=normalize(mat3(modelMatrix)*wn);}'+(o.blend?'vMix=aMix;':''));
 fs=fs.replace('#include <common>','#include <common>\nvarying vec3 nWP,nWN;uniform vec4 fillP['+FILL_N+'];uniform vec3 fillC['+FILL_N+'];uniform vec3 skyC;\n'+GN+(o.blend?'varying vec3 vMix;uniform sampler2D tTr,tDirt;':''));
 if(o.blend)fs=fs.replace('#include <map_fragment>',`{vec3 sn=texture2D(map,vUv).rgb;vec3 tr=texture2D(tTr,vUv*2.7).rgb*vec3(.92,.94,1.);vec3 dt=texture2D(tDirt,vUv*2.3).rgb;
   float br=nn3(nWP*vec3(.7,.7,.7));vec3 c=mix(sn,tr,clamp(vMix.y*(.8+.5*br),0.,1.));c=mix(c,dt*vec3(1.05,.95,.85),vMix.x);c=mix(c,c*vec3(.55,.56,.6),vMix.z);diffuseColor.rgb*=c;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.28,vMix.z);');
 fs=fs.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  {vec3 fi=vec3(0.);for(int i=0;i<${FILL_N};i++){vec3 d=fillP[i].xyz-nWP;float r=length(d)+.001;fi+=fillC[i]*(.35+.65*max(dot(nWN,d/r),0.))/(1.+r*r/(fillP[i].w*fillP[i].w));}
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(fi+skyC*(.45+.55*max(nWN.y,0.)));}`);
 if(o.sparkle)fs=fs.replace('#include <output_fragment>',`{vec3 sc=floor(nWP*75.);float s1=nh3(sc);float s2=nh3(sc+floor(normalize(nWP-cameraPosition)*30.));
   float sp=step(.988,s1)*step(.45,s2)*smoothstep(.04,.35,dot(outgoingLight,vec3(.3,.6,.1)))*(1.-${o.blend?'max(vMix.x,vMix.z)':'0.'})*smoothstep(.4,.9,nWN.y);outgoingLight+=outgoingLight*sp*7.;}
  #include <output_fragment>`);
 sh.vertexShader=vs;sh.fragmentShader=fs};
 const pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(pk?pk():'')+'|night'+(o.blend?'b':'')+(o.sparkle?'s':'');m.needsUpdate=true;return m}
// snow lying on top of things: up-facing faces go white, with a hot zone round the joint where it has melted off
function snowTop(m,amt=1){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 sWP,sWN;')
  .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;\n#endif\nsWP=(modelMatrix*wp).xyz;sWN=normalize(mat3(modelMatrix)*wn);}');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 sWP,sWN;\nfloat sh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
  .replace('#include <color_fragment>',`#include <color_fragment>
  float snw=smoothstep(.6,.95,sWN.y-.25+.5*sh3(floor(sWP*vec3(9.,9.,2.3))))*${amt.toFixed(2)}*smoothstep(2.2,3.5,length(sWP.xz));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.86),snw);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,snw);')};
 const pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(pk?pk():'')+'|snowtop';m.needsUpdate=true}

// ---------- sky: navy overcast, slow cloud texture, the site's glow on the cloud base low down, far spruce tops poking out of the ice fog
PARTS.oldSky=function(){
 if(DAY)SKYFILL.setRGB(.11,.13,.17);// by day the open sky fills the shade
 const SK=DAY?DSKY:SKY,hor=new T.Color(...SK.hor);scene.fog=new T.FogExp2(hor.clone(),SK.fogD);scene.background=hor.clone();
 if(DAY){// reflections and ambient by day: blue sky above, bright snow below, the sun's warm patch low in the south-east
  const sk=new T.Scene(),g=new T.SphereGeometry(10,32,16),P=g.attributes.position,col=new Float32Array(P.count*3),c=new T.Color(),z=new T.Color(...DSKY.zen),h=new T.Color(...DSKY.hor),sn=new T.Color(.62,.67,.76);
  for(let i=0;i<P.count;i++){const y=P.getY(i)/10,x=P.getX(i)/10,zz=P.getZ(i)/10;if(y>=0)c.copy(h).lerp(z,Math.pow(y,.6));else c.copy(h).lerp(sn,Math.min(1,-y*5));
   const sd=Math.max(0,x*SUN_D.x+y*SUN_D.y+zz*SUN_D.z);c.r+=Math.pow(sd,12)*1.6;c.g+=Math.pow(sd,12)*1.2;c.b+=Math.pow(sd,12)*.8;col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));sk.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  scene.environment=new T.PMREMGenerator(R).fromScene(sk,.04).texture}
 else{// reflections and ambient: kept close to the old one (other parts were tuned on it), a touch bluer
  const sk=new T.Scene(),g=new T.SphereGeometry(10,32,16),P=g.attributes.position,col=new Float32Array(P.count*3),c=new T.Color();
  for(let i=0;i<P.count;i++){const y=P.getY(i)/10,x=P.getX(i)/10,z=P.getZ(i)/10;c.setRGB(.02,.027,.048).lerp(new T.Color(.1,.088,.078),Math.max(0,1-Math.abs(y)*4)*.8);if(y<0)c.setRGB(.06,.062,.072);
   const tw=Math.max(0,-x*.7-z*.2+y*.6);c.r+=Math.pow(tw,30)*6;c.g+=Math.pow(tw,30)*5.6;c.b+=Math.pow(tw,30)*4.8;col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));sk.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  scene.environment=new T.PMREMGenerator(R).fromScene(sk,.04).texture}
 const zen=new T.Color(...SK.zen),def=window.LOW_GFX?{LITE:1}:{};if(DAY)def.DAY=1;
 const m=new T.ShaderMaterial({uniforms:{hor:{value:hor},zen:{value:zen},warm:{value:new T.Color(.05,.036,.022)},time:{value:0},sunD:{value:SUN_D},sunC:{value:new T.Color(...DSKY.sun)}},depthWrite:false,side:T.BackSide,defines:def,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:GN+`uniform vec3 hor,zen,warm,sunD,sunC;uniform float time;varying vec3 vD;
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
   #ifdef DAY
   {vec3 cd=mix(hor,zen,pow(smoothstep(0.,.8,y),.65));float sd=max(dot(d,sunD),0.);
   cd+=sunC*(smoothstep(.99965,.99985,sd)*30.+pow(sd,90.)*.9+pow(sd,8.)*.22*(1.-y));// the disc, its glare, the warm haze round it
   gl_FragColor=vec4(cd,1.);return;}
   #endif
   vec3 c=mix(hor,zen,pow(smoothstep(0.,.9,y),.55));
   vec2 q=d.xz/(y+.08)*1.1;
   #ifdef LITE
   float cl=.5,cl2=.5;
   #else
   float cl=nfbm(vec3(q*.9+vec2(time*.004,0.),time*.003));float cl2=nn3(vec3(q*3.3,1.));
   #endif
   c*=mix(1.,.72+.62*cl+.12*cl2,smoothstep(.02,.25,y));
   float down=smoothstep(.2,1.,-d.z);// toward the rest of the spread
   c+=warm*pow(1.-y,7.)*(.5+1.1*down)*(.8+.4*cl);
   gl_FragColor=vec4(c,1.);}`});
 const dome=new T.Mesh(new T.SphereGeometry(300,48,24),m);dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);
 STEPS.push((dt,t)=>{m.uniforms.time.value=t});
 // far spruce line on a ring: the tops stand out of the ice fog against the overcast
 for(let x=-10;x<2048+10;x+=srnd(3,9)){srnd(0,1);srnd(0,1)}// keep the shared layout generator where the old ring left it
 const ring=canvasTex(2048,128,(g,W,H)=>{g.clearRect(0,0,W,H);let sd=777;const r=(a,b)=>{sd=(sd*16807)%2147483647;return a+(sd/2147483647)*(b-a)};g.fillStyle='#fff';
  for(let x=-10;x<W+10;x+=r(1.5,5)){const h=r(.3,.98)*H*.85,w=h*r(.08,.16),top=H-h,cl=r(0,1)<.6;g.fillRect(x-.5,top-2,1,h+2);
   for(let yy=top+1;yy<H;yy+=r(1.2,2.6)){const t=(yy-top)/h;let hw=w*Math.pow(t,.8)*r(.35,1.15);if(cl&&t<.12)hw=Math.max(hw,w*.35);if(cl&&t>.12&&t<.28)hw*=.5;g.fillRect(x-hw*r(.5,1),yy,hw*r(1.3,2),r(1,1.8))}}
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.55,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.9)');g.globalCompositeOperation='destination-out';g.fillStyle=gr;g.fillRect(0,0,W,H)},false);
 ring.wrapS=T.RepeatWrapping;ring.repeat.set(5,1);
 const rm=new T.Mesh(new T.CylinderGeometry(230,230,26,64,1,true),new T.MeshBasicMaterial({map:ring,color:DAY?new T.Color(.2,.25,.3):hor.clone().multiplyScalar(.5),transparent:true,depthWrite:false,fog:false,side:T.BackSide}));
 rm.position.y=8;rm.renderOrder=-9;rm.frustumCulled=false;scene.add(rm)};

// ---------- ground: one merged mesh: bush floor, spoil pile, open ditch, work strip by the pipe, rutted travel lane, plowed windrows, far side
const LANE=[4.5,13.5],DITCH=[-9.7,-7.9],Z0=-95,Z1=38,GAP=[-3.6,3.6];// GAP: the stretch where the snow fence is down so you can see into the ditch
function rutW(z){return Math.sin(z*.045)*.22+Math.sin(z*.13+1)*.06}
function windrow(x,z){// plowed snow banks each side of the lane: soft wind-rounded ridges, steep plow face toward the lane, long lee tail outward
 const xr=13.85+(fbm(z*.04,2.2,2)-.5)*.8,Hr=.3+.85*Math.pow(fbm(z*.11,4.1,3),1.4),xl=4.15+(fbm(z*.05,8.3,2)-.5)*.3,Hl=.22+.16*fbm(z*.08,6.6,2);
 const r=x<xr?Math.pow(sstep(xr-1.05,xr-.1,x),1.3):sstep(xr+2.8,xr+.15,x);
 const l=x>xl?sstep(xl+.9,xl+.1,x):sstep(xl-1.1,xl,x),lgap=sstep(2.5,5.5,Math.abs(z+.5));// broken where the leads and the crew cross
 const sw=(fbm(x*.7,z*.35,3)-.5)*.18+(fbm(x*2.1,z*1.6,3)-.5)*.14*sstep(xr-1.2,xr-.3,x)*sstep(xr+.6,xr,x);// wind-carved swells, plowed chunks on the face
 return Math.max(0,r*(Hr+sw))+Math.max(0,l*(Hl+sw*.4))*lgap}
function laneH(x,z){// travel lane: two pairs of dually ruts, packed snow between, slush ridges
 const w=rutW(z);let y=0,dirt=0,ice=0;
 for(const rc of[6.0,7.75,9.45,11.2]){const d=Math.abs(x-(rc+w)),r=sstep(.42,.12,d);y-=r*.075;dirt=Math.max(dirt,r*.5);ice=Math.max(ice,sstep(.3,.05,d)*(.35+.65*fbm(x*3,z*.6,2)));
  y+=sstep(.6,.42,d)*sstep(.2,.42,d)*.03}
 const wr=windrow(x,z),bank=sstep(.02,.2,wr);
 y=y*(1-bank)+wr+(fbm(x*2.2,z*2.2,3)-.5)*.02*sstep(LANE[0],LANE[0]+.3,x)*sstep(LANE[1],LANE[1]-.3,x);
 return[y,(dirt+.08)*(1-bank),.55*(1-bank),ice*(1-bank)]}
function outerH(x,z){// past the right windrow: soft drifts out to the bush, lower in the lee of the trees
 const wr=windrow(x,z),d=(fbm(x*.18,z*.12,3)-.4)*.35*sstep(15.5,18,x);
 return[wr+Math.max(d,-.05),0,0,0]}
function spoilH(x,z){// spoil: frozen clay ridge ~2.3 m high, lumpy, mostly snowed over, fresh clay showing on the steep ditch side
 const xc=-12.6+(fbm(z*.03,3.1,2)-.5)*1.2,hw=2.7+(fbm(z*.05,7.7,2)-.5)*.8,H=2.2+(fbm(z*.04,1.3,3)-.5)*.9;
 const u=(x-xc)/hw;let y=u*u<1?H*Math.pow(1-u*u,1.1):0;
 y+=(fbm(x*.9,z*.9,4)-.5)*.6*sstep(0,.4,y)+(fbm(x*3,z*3,2)-.5)*(.08+.22*sstep(xc,DITCH[0]-.6,x))*sstep(0,.2,y);// slumps; frozen clods on the dug face toward the ditch
 y=Math.max(y,0)*sstep(DITCH[0],DITCH[0]-.5,x);
 const edge=sstep(DITCH[0]+.05,DITCH[0]-.7,x);
 return[y,Math.max(.25*(1-edge)+.1,0),0,0]}
function workH(x,z){// work strip between the ditch and the lane: trampled round the joint and the tower, dirt spilled off the ditch lip
 let tr=0;for(const[cx,cz,r]of[[1.6,.3,5.5],[4.6,.6,3.2],[1.4,-8.8,3.6],[-2.2,-9.2,3.4],[-5.6,-4.8,3],[3.2,-4.2,3.5],[-6.2,0,2.6]]){const d=Math.hypot(x-cx,z-cz)/r;tr=Math.max(tr,sstep(1,.35,d+(fbm(x*.9,z*.9,2)-.5)*.5))}
 tr=Math.max(tr,sstep(1.3,.4,Math.abs(x-(-3.4+Math.sin(z*.2)*.3)))*.55);
 tr=Math.max(tr,sstep(.9,.2,Math.abs(x))*.45);
 const dl=sstep(-6.8,DITCH[1]+.05,x)*(1-.5*fbm(x*1.5,z*.7,3));
 const wr=windrow(x,z);
 return[(fbm(x*2,z*2,3)-.5)*.03*sstep(DITCH[1],DITCH[1]+.4,x)*sstep(LANE[0],LANE[0]-.3,x)+wr,sat(dl*.8*(.5+.6*fbm(x*2,z*.8,3))),tr*(1-sstep(.05,.25,wr)),0]}
function gridGeo(nx,nz,fn){const P=[],U=[],A=[],I=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const r=fn(i/nx,j/nz);P.push(r[0],r[1],r[2]);U.push(r[3],r[4]);A.push(r[5],r[6],r[7])}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;I.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('aMix',new T.Float32BufferAttribute(A,3));g.setIndex(I);g.computeVertexNormals();return g}
const TILE=4.44;
function strip(x0,x1,nx,z0,z1,nz,hf){return gridGeo(nx,nz,(u,v)=>{const x=mix(x0,x1,u),z=mix(z0,z1,v),r=hf?hf(x,z):[0,0,0,0];return[x,r[0],z,x/TILE,-z/TILE,r[1],r[2],r[3]]})}
function ditchGeo(){// cross-section from the spoil lip down the frozen wall, across a drifted floor, up the near wall; walls wander and slough a little
 // [x from DITCH[0], y, dirt, trample]: snow lip, clay walls with frost, snow drifted along the floor and banked against the near (lee) wall
 const prof=[[0,0,.3,0],[.1,-.04,.45,0],[.2,-.2,.95,0],[.33,-.7,1,0],[.44,-1.25,1,0],[.55,-1.6,.85,0],[.68,-1.76,.15,0],[.92,-1.8,0,.15],[1.12,-1.7,0,0],[1.26,-1.4,.15,0],[1.36,-.95,.9,0],[1.45,-.48,1,0],[1.55,-.14,.8,0],[1.66,-.03,.35,0],[1.8,0,.15,0]];
 const nz=Math.round((Z1-Z0)/.4),L=[0];for(let i=1;i<prof.length;i++)L.push(L[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));
 return gridGeo(prof.length-1,nz,(u,v)=>{const i=Math.round(u*(prof.length-1)),p=prof[i],z=mix(Z0,Z1,v),edge=i===0||i===prof.length-1;
  const j=edge?0:(fbm(z*.7,i*3.1,3)-.5)*.2,jy=edge?0:(fbm(z*1.3,i*1.7,2)-.5)*.08;
  const wall=p[2]>.8,frost=wall?sstep(.45,.75,fbm(z*.9,i*2.3+p[1]*3,3))*.55:0;// frost and snow stuck in the clay
  return[DITCH[0]+p[0]+j,p[1]+jy,z,L[i]/TILE*1.6,-z/TILE,p[2]*(1-frost),p[3],wall?.25:0]})}
// ---------- ground shader extras: boot prints where it's trampled, tire tread in the ruts, wind ripples on clean snow, all as a bump the lights catch
const GBUMP=`float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bootD(vec2 p,float amt){float d=0.;
 for(int L=0;L<3;L++){float fl=float(L),a=fl*1.13;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=R*p/.5+fl*7.31;vec2 c=floor(q),f=fract(q)-.5;
  float h=gh(c+fl*13.1);if(h<amt*(L==0?.9:.55)){float an=(gh(c+3.7)-.5)*1.4+(gh(c+5.1)>.5?3.1416:0.)+a+1.57;vec2 o=vec2(gh(c+1.3),gh(c+2.9))-.5;f-=o*.3;
   vec2 u=mat2(cos(an),-sin(an),sin(an),cos(an))*f*.5;
   float e=min(length((u-vec2(.04,0.))/vec2(.125,.058)),length((u+vec2(.105,0.))/vec2(.052,.048)));
   float k=smoothstep(1.,.4,e);float lug=smoothstep(.3,.5,abs(fract(u.x*26.)-.5))*smoothstep(.2,.45,abs(fract(u.y*17.+step(.5,fract(u.x*13.))*.5)-.5));
   d=max(d,k*(.9+.1*lug)*(1.-.3*fl));}}
 return d;}
float treadD(vec3 wp){float w=sin(wp.z*.045)*.22+sin(wp.z*.13+1.)*.06,b=0.;
 for(int i=0;i<4;i++){float rc=i==0?6.:i==1?7.75:i==2?9.45:11.2;float dx=wp.x-(rc+w),ad=abs(dx);
  float inR=smoothstep(.2,.12,ad);float v=fract((wp.z+ad*1.2)/.12+(dx>0.?.5:0.));float lug=smoothstep(.3,.42,v)*smoothstep(.82,.7,v);
  float sipe=smoothstep(.025,.0,abs(ad-.045));b=max(b,inR*max(lug,sipe*.7));}
 return b;}
vec3 nBump(vec3 sp,vec3 sn,float h){vec3 dx=dFdx(sp),dy=dFdy(sp);vec3 r1=cross(dy,sn),r2=cross(sn,dx);float det=dot(dx,r1);
 vec2 dh=vec2(dFdx(h),dFdy(h));vec3 gr=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*sn-gr);}
`;
function groundPatch(m){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);let fs=sh.fragmentShader;
 fs=fs.replace('#include <common>','#include <common>\n'+GBUMP+'float gBD,gTR;')
  .replace('#include <color_fragment>',`#include <color_fragment>
  {float bf=smoothstep(26.,5.,length(cameraPosition-nWP));float inLane=step(${LANE[0].toFixed(2)},nWP.x)*step(nWP.x,${LANE[1].toFixed(2)});
   gBD=bootD(nWP.xz,clamp(vMix.y*1.15-.1,0.,1.)*(1.-.85*inLane))*bf;gTR=inLane*treadD(nWP)*smoothstep(.3,.7,nn3(nWP*vec3(1.6,1.,.6)))*bf*(1.-vMix.z*.4);
   diffuseColor.rgb*=1.-.07*gBD-.08*gTR;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.9,.95,1.08),gBD);}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float cl=(1.-vMix.x)*(1.-vMix.y);float bf=smoothstep(30.,6.,length(cameraPosition-nWP));
   float rip=sin(dot(nWP.xz,vec2(.83,.55))*9.+nn3(nWP*vec3(.9,0.,.9))*8.)*.5+.5;rip=rip*rip;
   float hh=-gBD*.016-gTR*.01+rip*.0035*cl*bf;normal=nBump(-vViewPosition,normal,hh);}`)
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
  {float oc=1.-.88*smoothstep(-.2,-1.6,nWP.y);reflectedLight.indirectDiffuse*=oc;reflectedLight.directDiffuse*=mix(1.,oc,.6);}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  {float snw=(1.-vMix.x)*(1.-.4*vMix.y);reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.7,.88,1.4),snw);}`);
 sh.fragmentShader=fs};
 const pk=m.customProgramCacheKey.bind(m);m.customProgramCacheKey=()=>pk()+'|gbump';m.needsUpdate=true;return m}

// ---------- black and white spruce: painted cards (three crossed planes, two-sided), one instanced draw for the whole bush wall
const SPR_V=4;// atlas cells: 0,1 black spruce (narrow, ragged, club top), 2,3 white spruce (fuller, layered)
function spruceAtlas(){const CW=window.LOW_GFX?256:512,CH=window.LOW_GFX?512:1024;
 return canvasTex(CW*SPR_V,CH,(g,W,H)=>{g.clearRect(0,0,W,H);let sd=4271;const r=(a,b)=>{sd=(sd*16807)%2147483647;return a+(sd/2147483647)*(b-a)};
  const needle=(k)=>`rgb(${(14+k*10+r(0,8))|0},${(21+k*11+r(0,9))|0},${(18+k*8+r(0,7))|0})`;
  const snowC=()=>{const v=r(0,1);return`rgb(${(196+v*40)|0},${(206+v*38)|0},${(222+v*30)|0})`};
  for(let v=0;v<SPR_V;v++){const ox=v*CW,cx=ox+CW/2,black=v<2,top=r(6,22),base=CH-2,cb=top+(base-top)*(black?r(.8,.88):r(.86,.92)),hm=CW*(black?(v?.16:.19):(v===2?.4:.36));
   // trunk, with dead twigs on the bare lower part
   g.strokeStyle='#17130f';g.lineCap='round';for(let y=base;y>top+12;y-=8){const t=(y-top)/(base-top);g.lineWidth=1.2+t*5;g.beginPath();g.moveTo(cx+Math.sin(y*.05)*1.2,y);g.lineTo(cx+Math.sin((y-8)*.05)*1.2,y-8);g.stroke()}
   g.lineWidth=1.3;for(let y=cb;y<base-30;y+=r(5,12)){const s=r(0,1)<.5?-1:1,l=r(10,black?40:30);g.strokeStyle=`rgba(${(34+r(0,14))|0},${(30+r(0,10))|0},${(26+r(0,8))|0},.9)`;g.beginPath();g.moveTo(cx,y);g.lineTo(cx+s*l,y+l*r(.1,.5));g.stroke()}
   // boughs from the bottom of the crown up: later (higher) boughs hang over the snow on the ones below
   for(let y=cb;y>top+4;y-=black?r(4,8):r(5,9)){const t=(y-top)/(cb-top);
    let hw=hm*Math.pow(t,black?.85:.72)*(black?r(.5,1.05):r(.82,1.08));
    if(black&&t<.14)hw=Math.max(hw,hm*r(.3,.5));// the club of cones and dense growth at a black spruce top
    if(black&&t>.14&&t<.3)hw*=r(.45,.8);
    for(const side of[-1,1]){if(r(0,1)<(black?.2:.06))continue;
     const L=hw*r(.7,1.1),th=(black?r(5,9):r(8,13))*(.55+.6*t),dr=black?r(.3,.6):r(.18,.36),up=r(-.04,.12),n=Math.max(4,(L/3)|0),pts=[];
     for(let k=0;k<=n;k++){const s=k/n;pts.push([cx+side*s*L,y-up*s*L+dr*s*s*L,s])}
     for(const[x,yy,s]of pts){const tk=th*(1-.55*s);for(let q=0;q<2;q++){g.fillStyle=needle(s*.6+r(0,.4));g.beginPath();g.ellipse(x+r(-2,2),yy+r(-tk*.35,tk*.35),tk*r(.45,.8),tk*r(.25,.45),side*r(.1,.6),0,7);g.fill()}
      if(black&&r(0,1)<.25){g.strokeStyle=needle(.3);g.lineWidth=1.2;g.beginPath();g.moveTo(x,yy);g.lineTo(x+r(-2,2),yy+tk*r(.6,1.4));g.stroke()}}// short drooping twigs
     // the top of the bough catches a little more light than the hanging underside
     for(const[x,yy,s]of pts)if(r(0,1)<.5){const tk=th*(1-.55*s);g.fillStyle=needle(.9+r(0,.6));g.beginPath();g.ellipse(x+r(-2,2),yy-tk*.3,tk*r(.35,.6),tk*.14,side*(.1+dr*s),0,7);g.fill()}
     // snow lying along the top of the bough in a lumpy run, with a shaded underside, on some boughs only
     if(r(0,1)<(black?.5:.65)){const s0=r(0,.35),s1=Math.min(1,s0+r(.2,.75)),lump=r(.6,1.2);
      for(const[x,yy,s]of pts){if(s<s0||s>s1||r(0,1)<.12)continue;const tk=th*(1-.55*s),f=Math.sin(Math.PI*(s-s0)/(s1-s0+.001)),w=L/n*r(.9,1.5),h=tk*(.18+.22*f)*lump*r(.7,1.2),an=Math.atan2(2*dr*s*L,L)*side,sy=yy-tk*.32;
       g.fillStyle=`rgb(${(84+r(0,26))|0},${(96+r(0,26))|0},${(120+r(0,24))|0})`;g.beginPath();g.ellipse(x,sy+h*.45,w,h*.75,an,0,7);g.fill();
       g.fillStyle=snowC();g.beginPath();g.ellipse(x,sy-h*.1,w*.9,h*.65,an,0,7);g.fill()}}
     if(r(0,1)<.15){const[x,yy]=pts[n],tk=th*.45;g.fillStyle=snowC();g.beginPath();g.ellipse(x,yy-tk*.3,tk*.5,tk*.3,0,0,7);g.fill()}}}// a clump on the tip
   g.fillStyle=needle(.2);g.beginPath();g.ellipse(cx,top+4,2,7,0,0,7);g.fill();// leader
   if(black){g.fillStyle=snowC();g.beginPath();g.ellipse(cx,top+12,4,2.5,0,0,7);g.fill()}}},true)}
function spruceGeo(){const P=[],N=[],U=[],I=[];
 for(let k=0;k<3;k++){const a=k*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a),b=P.length/3;
  for(const[u,y]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(dx*u*.25,y,dz*u*.25);const nx=dx*u,ny=.55+.25*y,nz=dz*u,l=Math.hypot(nx,ny,nz);N.push(nx/l,ny/l,nz/l);U.push((u+1)/2,y)}
  I.push(b,b+1,b+2,b,b+2,b+3,b,b+2,b+1,b,b+3,b+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g}
function oldTreeRng(){let n=0;for(const side of[-1,1])for(let z=Z1+10;z>-210;z-=srnd(1.3,2.4))for(let row=0;row<4;row++){if(n>=1100)break;for(let k=0;k<7;k++)srnd(0,1);n++}}
function spruceWall(){const s0=seed;seed=90731;const tr=spruceWall_();seed=s0;oldTreeRng();return tr}
function spruceWall_(){const atlas=spruceAtlas(),geo=spruceGeo(),MAX=window.LOW_GFX?1200:2600,aV=new Float32Array(MAX);
 const m=new T.MeshStandardMaterial({map:atlas,alphaTest:.5,roughness:.92,color:0xffffff});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aVar;').replace('#include <uv_vertex>','#include <uv_vertex>\nvUv.x=(vUv.x+aVar)/'+SPR_V+'.;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec2 tx=vUv*vec2(${SPR_V*512}.,1024.);float mip=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+mip*.3;}`)};
 m.customProgramCacheKey=()=>'spruce';nightPatch(m);
 const trees=new T.InstancedMesh(geo,m,MAX),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();let n=0;
 for(const side of[-1,1])for(let z=Z1+14;z>-215;z-=srnd(.8,1.6)){
  const edge=side<0?-16.8+(fbm(z*.06,1.3,3)-.5)*2.4:16.3+(fbm(z*.06,5.7,3)-.5)*2.2;
  for(let row=0;row<7;row++){if(n>=MAX)break;if(srnd(0,1)<.18+row*.03)continue;
   const x=edge+side*(row*srnd(1.5,2.6)+srnd(-.5,.7)),zz=z+srnd(-.7,.7),young=row===0&&srnd(0,1)<.35,black=srnd(0,1)<.68;
   const v=black?(srnd(0,1)<.6?0:1):(srnd(0,1)<.5?2:3),Hh=young?srnd(1.2,3.6):black?srnd(6,13):srnd(11,21),w=Hh*srnd(.85,1.15)*(young?1.2:1);
   e.set(srnd(-.04,.04),srnd(0,6.28),srnd(-.04,.04));q.setFromEuler(e);
   const y0=(side>0?outerH(x,zz)[0]:0)-.15;m4.compose(V(x,y0,zz),q,V(w,Hh,w));trees.setMatrixAt(n,m4);
   const k=srnd(.6,1.1)*(1-row*.085);trees.setColorAt(n,c.setRGB(k,k*srnd(.97,1.03),k));aV[n++]=v}}
 trees.count=n;geo.setAttribute('aVar',new T.InstancedBufferAttribute(aV,1));trees.receiveShadow=false;// no shadow lookups across the whole bush wall (phones)
 window.SPRUCE_N=n;trees.frustumCulled=false;scene.add(trees);return trees}

// ---------- a ladder down into the open ditch at the gap in the fence: yellow fibreglass rails, snow on the rungs
function ditchLadder(z){const mat=new T.MeshStandardMaterial({color:0xd29a14,roughness:.55,metalness:0}),gs=[],a=V(DITCH[0]+.95,-1.78,z),b=V(DITCH[1]+.05,1.05,z+.15),d=b.clone().sub(a),L=d.length(),dir=d.clone().normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir);
 for(const s of[-.22,.22]){const g=new T.BoxGeometry(.035,L,.075);g.applyMatrix4(new T.Matrix4().compose(a.clone().addScaledVector(d,.5).add(V(0,0,s)),q,V(1,1,1)));gs.push(g)}
 for(let t=.3;t<L-.1;t+=.3){const g=new T.CylinderGeometry(.016,.016,.44,6);g.rotateX(Math.PI/2);g.translate(a.x+dir.x*t,a.y+dir.y*t,a.z+dir.z*t);gs.push(g)}
 const lm=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(gs.map(g=>g.index?g.toNonIndexed():g).map(g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g})),mat);
 lm.castShadow=true;lm.receiveShadow=true;snowTop(mat,1);nightPatch(mat);scene.add(lm)}

PARTS.ground=function(){
 // (the snow's own colour picture is never shown, snow_soft replaces it, so it isn't downloaded)
 const sn=new T.MeshStandardMaterial({roughness:1,color:0xd0d8e6,map:tex('snow_soft',[1,1],true)});if(!window.LOW_GFX){sn.normalMap=tex('snow_02_nor',[1,1]);sn.roughnessMap=tex('snow_02_rough',[1,1]);sn.normalScale.set(.55,.55)}
 const dirt=nt('night_dirt',true),trm=nt('night_trample',true);
 nightPatch(sn,{blend:{tr:trm,dirt},sparkle:!window.LOW_GFX});if(!window.LOW_GFX)groundPatch(sn);M.nightGround=sn;
 const gs=[
  strip(-60,-16,22,Z0,Z1,40),
  strip(-16,DITCH[0],30,Z0,Z1,Math.round((Z1-Z0)/.45),spoilH),
  ditchGeo(),
  strip(DITCH[1],LANE[0],50,Z0,Z1,Math.round((Z1-Z0)/.5),workH),
  strip(LANE[0],LANE[1],60,Z0,Z1,Math.round((Z1-Z0)/.4),laneH),
  strip(LANE[1],19,30,Z0,Z1,Math.round((Z1-Z0)/.5),outerH),
  strip(19,60,14,Z0,Z1,40,outerH),
  strip(-260,260,10,-330,Z0,10),strip(-260,-60,6,Z0,Z1,6),strip(60,260,6,Z0,Z1,6),strip(-260,260,10,Z1,160,6)];
 {const sg=gs[1],P=sg.attributes.position,N=sg.attributes.normal,A=sg.attributes.aMix;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(y<.05)continue;
  const sn_=sstep(.42,.7,N.getY(i)+(fbm(x*1.6,z*1.6,3)-.5)*.45),fresh=sstep(DITCH[0]-1.6,DITCH[0]-.2,x)*.5;const face=sstep(.12,.4,N.getX(i))*(1-sstep(.55,.72,fbm(x*1.3,z*1.3,3))*sstep(.55,.85,N.getY(i)));// the dug face toward the ditch is bare frozen clay, snow caught on its ledges
  A.setX(i,Math.max(A.getX(i),(1-sn_)*.95,fresh*(1-sn_*.6),face*.92))}}
 const g=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(gs),sn);g.receiveShadow=true;scene.add(g);
 spruceWall();ditchLadder(.5)};

// ---------- falling snow: one instanced draw, moved on the GPU, lit only by the real lamps in the scene, streaked, soft when close
let FLAKES=null;const NL_=8;
PARTS.snow=function(){const N=+(QS.get('flakes')||(window.LOW_GFX?2500:9000)),q=new T.InstancedBufferGeometry();
 q.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));q.setIndex([0,1,2,0,2,3]);
 const s=new Float32Array(N*4);for(let i=0;i<N*4;i++)s[i]=Math.random();q.setAttribute('aSeed',new T.InstancedBufferAttribute(s,4));q.instanceCount=N;
 const lp=[],ld=[],lc=[],lk=[];for(let i=0;i<NL_;i++){lp.push(V(0,-99,0));ld.push(V(0,1,0));lc.push(V(0,0,0));lk.push(V(-2,-1.9,0))}
 const m=new T.ShaderMaterial({uniforms:{uTime:{value:0},uBox:{value:V(30,11,38)},uRes:{value:new T.Vector2(1280,720)},uShut:{value:+(QS.get('shut')||.022)},uFocus:{value:2.6},uK:{value:+(QS.get('fk')||1.1)},uFar:{value:30},lP:{value:lp},lD:{value:ld},lC:{value:lc},lK:{value:lk}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`uniform float uTime,uShut,uFocus,uK,uFar;uniform vec3 uBox;uniform vec2 uRes;uniform vec3 lP[${NL_}],lD[${NL_}],lC[${NL_}],lK[${NL_}];
  attribute vec4 aSeed;varying vec2 vQ;varying float vHL,vW;varying vec3 vCol;
  void main(){float r=aSeed.w;
   vec3 vel=vec3(.35+.25*sin(uTime*.37+r*20.),-(.5+.55*r),.1*cos(uTime*.29+r*17.));
   vec3 p=aSeed.xyz*uBox+vel*uTime+vec3(sin(uTime*1.7+r*40.),0.,cos(uTime*1.3+r*31.))*.12;
   vec3 fwd=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
   vec3 o=vec3(cameraPosition.x+fwd.x*uBox.z*.32-uBox.x*.5,0.,cameraPosition.z+fwd.z*uBox.z*.32-uBox.z*.5);
   p=mod(p-o,uBox)+o;
   vec3 L=vec3(0.);vec3 toCam=normalize(cameraPosition-p);
   for(int i=0;i<${NL_};i++){vec3 d=p-lP[i];float dd=dot(d,d);vec3 dn=d*inversesqrt(dd+1e-4);float sp=smoothstep(lK[i].x,lK[i].y,dot(dn,lD[i]));
    float rf=lK[i].z>0.?pow(clamp(1.-pow(sqrt(dd)/lK[i].z,4.),0.,1.),2.):1.;float ph=.5+1.2*pow(max(dot(dn,toCam),0.),8.);L+=lC[i]*sp*rf*ph/(dd+.4);}
   vec4 c0=projectionMatrix*viewMatrix*vec4(p,1.),c1=projectionMatrix*viewMatrix*vec4(p-vel*uShut,1.);
   if(c0.w<.12||c1.w<.12){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec2 h=uRes*.5,s0=c0.xy/c0.w*h,s1=c1.xy/c1.w*h;float dist=c0.w;
   float pxm=h.y*projectionMatrix[1][1]/dist,rad=.005*pxm;
   float coc=dist<uFocus?(uFocus/dist-1.)*2.2:(1.-uFocus/dist)*.9;coc=min(coc,5.);
   float w=max(rad+coc,1.1);vec2 ax=s0-s1;float l0=length(ax);vec2 dir=l0>.001?ax/l0:vec2(0.,1.),nrm=vec2(-dir.y,dir.x);float len=min(l0,w*1.6+1.);
   vec2 sp=(s0+s1)*.5+dir*position.y*(len*.5+w)+nrm*position.x*w;
   gl_Position=vec4(sp/h*c0.w,c0.z,c0.w);
   vQ=vec2(position.y*(len*.5+w),position.x*w);vHL=len*.5;vW=w;
   float fade=(1.-smoothstep(uFar*.25,uFar*.75,dist))*smoothstep(1.,2.6,dist)*mix(1.,.22,smoothstep(4.,14.,dist));// far flakes melt into the beams and the fog
   vCol=L*uK*fade*min(1.,(rad*rad*3.+.08)/(w*(len+w)))*vec3(.95,.97,1.);}`,
  fragmentShader:`varying vec2 vQ;varying float vHL,vW;varying vec3 vCol;
  void main(){float da=max(abs(vQ.x)-vHL,0.);float d=length(vec2(da,vQ.y))/vW;float a=1.-smoothstep(0.,1.,d);gl_FragColor=vec4(vCol*a*a*1.5,1.);}`});
 FLAKES=new T.Mesh(q,m);FLAKES.frustumCulled=false;FLAKES.renderOrder=5;scene.add(FLAKES);dayOff(FLAKES)};// a clear morning: no snow falling
let LIGHTS=[];
function gatherLights(){const L=[];scene.traverse(o=>{if((o.isSpotLight||o.isPointLight)&&o.visible)L.push(o)});
 L.sort((a,b)=>(b.intensity+(b===window.STROBE_L?40:0))-(a.intensity+(a===window.STROBE_L?40:0)));LIGHTS=L.slice(0,NL_)}
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_rs=new THREE.Vector2();
function lightUniforms(u,i,l){l.getWorldPosition(_a);u.lP.value[i].copy(_a);
 if(l.isSpotLight){l.target.getWorldPosition(_b);u.lD.value[i].copy(_b).sub(_a).normalize();u.lK.value[i].set(Math.cos(l.angle),Math.cos(l.angle*(1-l.penumbra))+.0001,l.distance)}
 else{u.lD.value[i].set(0,1,0);u.lK.value[i].set(-2,-1.9,l.distance)}
 u.lC.value[i].set(l.color.r,l.color.g,l.color.b).multiplyScalar(l.intensity*(l.isSpotLight?1:.25))}// point lights here sit inside tarps or on cabs: most of their light is blocked
PARTS.stepSnow=function(dt,t){if(!FLAKES)return;const u=FLAKES.material.uniforms;u.uTime.value=t;R.getDrawingBufferSize(_rs);if(comp&&comp.renderTarget1)_rs.set(comp.renderTarget1.width,comp.renderTarget1.height);u.uRes.value.copy(_rs);
 for(let i=0;i<LIGHTS.length;i++)lightUniforms(u,i,LIGHTS[i])};

// ---------- light shafts in the snow: soft additive cones, brighter at the lamp, drifting snow texture, faded at the ground and near the eye
function shaft(from,to,r0,r1,rgb,o={}){const L=from.distanceTo(to),g=new T.CylinderGeometry(r0,r1,L,28,10,true);g.translate(0,-L/2,0);
 const m=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(...rgb)},L:{value:L},time:{value:0},gnd:{value:o.gnd??1.2}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'varying float t;varying vec3 vN,vV,vW;uniform float L;void main(){t=-position.y/L;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vV=normalize(-mv.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}',
  fragmentShader:GN+`varying float t;varying vec3 vN,vV,vW;uniform vec3 c;uniform float time,gnd;
  void main(){float e=abs(dot(vN,vV));float a=pow(1.-t,1.25)*pow(e,2.2)/(.25+t*2.);
   float n=nfbm(vW*vec3(1.4,.45,1.4)+vec3(0.,time*.9,time*.15));float s=nn3(vW*vec3(9.,1.6,9.)+vec3(0.,time*2.6,0.));
   a*=(.55+.75*n)*(.8+.5*s*s);
   a*=smoothstep(0.,gnd,vW.y)*smoothstep(.8,4.5,length(cameraPosition-vW));
   gl_FragColor=vec4(c*a,1.);}`});
 const b=new T.Mesh(g,m);b.position.copy(from);b.quaternion.setFromUnitVectors(V(0,-1,0),to.clone().sub(from).normalize());b.frustumCulled=false;b.renderOrder=4;scene.add(b);dayOff(b);
 STEPS.push((dt,t)=>{m.uniforms.time.value=t});return b}

// ---------- low ice fog: one instanced draw of soft billboards along the right-of-way, lit by whatever lamp is near
function iceFog(){const N=window.LOW_GFX?26:78,q=new T.InstancedBufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));q.setIndex([0,1,2,0,2,3]);
 const B=new Float32Array(N*4),C=new Float32Array(N*4),fc=scene.fog.color,glow=[...LIGHTS.map(l=>{const p=l.getWorldPosition(V(0,0,0));const s=l.isSpotLight?l.target.getWorldPosition(V(0,0,0)):p.clone();
   return{p:p.clone().lerp(s,.5),c:l.color.clone().multiplyScalar(Math.min(l.intensity,600)*.0009)}}),
  ...(DAY?[]:[{p:V(-3,3,-31),c:new T.Color(.5,.47,.42)},{p:V(-3,3,-59),c:new T.Color(.45,.42,.37)},{p:V(0,1.5,-64),c:new T.Color(.5,.2,.06)},{p:V(-3,3,-113),c:new T.Color(.3,.28,.25)},{p:V(0,1.5,-118),c:new T.Color(.35,.14,.04)}])];
 const tmp=new T.Color();
 for(let i=0;i<N;i++){const z=mix(26,-120,Math.pow(i/N,1.25))+srnd(-3,3),x=srnd(-15,15),w=srnd(7,15);B.set([x,srnd(-.25,-.05),z,w],i*4);
  tmp.copy(fc).multiplyScalar(DAY?1.1:1.35);for(const gl of glow){const d2=gl.p.distanceToSquared(V(x,1,z));tmp.r+=gl.c.r*8/(d2+8);tmp.g+=gl.c.g*8/(d2+8);tmp.b+=gl.c.b*8/(d2+8)}
  C.set([tmp.r,tmp.g,tmp.b,srnd(.16,.3)*(DAY?.45:1)],i*4)}// by day a thin ground haze
 q.setAttribute('aB',new T.InstancedBufferAttribute(B,4));q.setAttribute('aC',new T.InstancedBufferAttribute(C,4));q.instanceCount=N;
 const m=new T.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,defines:window.LOW_GFX?{LITE:1}:{},
  vertexShader:'attribute vec4 aB,aC;varying vec2 vUv,vO;varying vec4 vC;varying float vF;void main(){vUv=position.xy+vec2(.5,0.);vec4 mv=viewMatrix*vec4(aB.xyz,1.);mv.xy+=position.xy*vec2(aB.w,aB.w*.22);vC=aC;vO=aB.xz*.071;vF=smoothstep(1.5,9.,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:GN+`uniform float time;varying vec2 vUv,vO;varying vec4 vC;varying float vF;
  void main(){
   #ifdef LITE
   float n=.25+.5*nn3(vec3(vUv*vec2(3.,1.2)+vO+vec2(time*.02,0.),time*.03+vO.x));
   #else
   float n=nfbm(vec3(vUv*vec2(3.,1.2)+vO+vec2(time*.02,0.),time*.03+vO.x));
   #endif
   float u=abs(vUv.x*2.-1.);
   float m=pow(max(1.-u*u,0.),1.6)*smoothstep(0.,.3,vUv.y)*(1.-smoothstep(.25,1.,vUv.y));
   gl_FragColor=vec4(vC.rgb,vC.a*m*smoothstep(.2,.75,n)*vF);}`});
 const f=new T.Mesh(q,m);f.frustumCulled=false;f.renderOrder=3;scene.add(f);STEPS.push((dt,t)=>{m.uniforms.time.value=t})}

// ---------- the snow fence is down along the gap (tied off at two posts) so the open ditch shows from the joint
function fenceGap(){scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,pa=g.parameters;
 if(pa&&pa.width===150&&Math.abs(pa.height-1.15)<.01){o.updateMatrixWorld(true);const P=g.attributes.position,inv=o.matrixWorld.clone().invert(),v=V(0,0,0);
  const inG=[],I=g.index.array,keep=[];for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);inG.push(v.z>GAP[0]&&v.z<GAP[1])}
  for(let f=0;f<I.length;f+=3)if(!(inG[I[f]]&&inG[I[f+1]]&&inG[I[f+2]]))keep.push(I[f],I[f+1],I[f+2]);// faces wholly in the gap go
  for(let i=0;i<P.count;i++)if(inG[i]){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);v.z=v.z-GAP[0]<GAP[1]-v.z?GAP[0]:GAP[1];v.applyMatrix4(inv);P.setXYZ(i,v.x,v.y,v.z)}// the cut ends tied to the posts
  g.setIndex(keep);P.needsUpdate=true;g.computeBoundingSphere()}
 else if(o.material===M.post){const P=g.attributes.position;let ch=0;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);if(x>-7.6&&x<-7.2&&z>GAP[0]+.2&&z<GAP[1]-.2){P.setY(i,-4);ch=1}}if(ch){P.needsUpdate=true;g.computeBoundingSphere()}}})}

// ---------- after everything is built
PARTS.night=function(){
 gatherLights();
 // fill: the overcast over each lit spot throws a faint light on the snow, spoil and trees nearby
 let tw=null;for(const l of LIGHTS)if(l.isSpotLight&&l.castShadow&&(!tw||l.intensity>tw.intensity))tw=l;
 const twp=tw?tw.getWorldPosition(V(0,0,0)):V(-6.3,7,-4.6);
 if(!DAY){setFill(0,twp.x,twp.y+1,twp.z,9,[.3,.29,.27]);// tower spill behind and to the sides, onto the spoil and the ditch
 setFill(1,-5.5,6,-31,9,[.35,.33,.3]);setFill(2,-5.8,6,-59,9,[.3,.28,.25]);setFill(3,-5.8,6,-113,9,[.22,.2,.18]);
 setFill(6,-6.6,2.4,-.4,4.2,[.075,.066,.056]);// spill from the hoarding and the tower onto the ditch lip at the fence gap
 setFill(4,0,2.5,-64,5,[.12,.05,.015]);setFill(5,2,2.2,-1,4,[.012,.007,.003])}// by day the lamps are off: no glow off the cloud
 // light shafts: the tower gets one broad cone over its four lamps, other spot lamps get one each unless they already have one
 const have=[];scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.isShaderMaterial&&o.material.uniforms&&o.material.uniforms.L&&o.material.uniforms.c)have.push(o.position.clone())});
 for(const l of LIGHTS){if(!l.isSpotLight)continue;const p=l.getWorldPosition(V(0,0,0)),tg=l.target.getWorldPosition(V(0,0,0)),dir=tg.clone().sub(p).normalize(),len=Math.min(p.distanceTo(tg)*1.15,l.distance||30,30);
  const end=p.clone().addScaledVector(dir,len),r1=len*Math.tan(l.angle)*.8;
  if(l===tw)shaft(p,end,.75,r1,[.075,.072,.066].map(v=>v*+(QS.get('tb')||2.2)),{gnd:2.2});
  else if(!have.some(h=>h.distanceTo(p)<1.4))shaft(p,end,.12,r1,[.045,.044,.042].map(v=>v*Math.min(1.6,l.intensity/80)),{gnd:.8})}
 iceFog();
 fenceGap();
 // snow on what's been lying out: the strung pipe, skids, bags, caps, fence posts, the tower trailer
 for(const k of['coat','timber','bag','cap','post','tower'])if(M[k])snowTop(M[k],k==='coat'?.9:1);
};
})();
