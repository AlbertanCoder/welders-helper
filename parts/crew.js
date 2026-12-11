'use strict';
// parts/crew.js: the night crew. Body: CC0 Quaternius base character (window.CREW_GLB). Clips: CC0 Quaternius Universal Animation Library,
// trimmed into parts/crew_clips.json with the baked poses from concepts/poses. Fabric and leather: CC0 ambientCG (parts/tex/crew_*).
// Heads: the mannequin's face is hidden under a knit balaclava, a separate shell built from his own head (smoothed, so no sculpted nose
// or lips show), with a rolled eye opening, frost round the mouth, ruddy skin and brows in the slot and wrap safety glasses.
// Griff: toque, headgear and a fibreglass pipeliner hood with stickers, a dark lens catching the arc and a leather bib.
// Gloves: the hand itself, barely padded so fingers and thumb read, leather grain, wear and dirt, and real cuffs (gauntlets on Griff).
// Coveralls: irregular folds from warped noise, seams, pocket flaps, zip, dirt, frost on top surfaces, tape that flares toward the lamps.
// Life: weight shifts with the feet pinned, breathing, head turns, a spotter giving the hoist signal, a man walking a loop, breath in the cold.
(function(){
const S={people:[],puffs:[],lights:[],tex:{},clips:{},poses:{}};
let seed=11;const rr=(a,b)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ss=(a,b,x)=>sm((x-a)/(b-a));
const DBG=()=>QS.get('crewdbg')||'';

// ---------- the people (site metres: the line runs along z at x=0, joint at z=0; 'ry' 0 faces +z)
// cov: coverall, vest: hi-vis vest or null, hat, head: 'liner' (winter hard-hat liner) | 'toque' | 'hood' (Griff), knit: balaclava colour
// the animation clips are fetched the moment this file loads, so they're ready by the time the scene is built
const CLIPS_P=fetch('parts/crew_clips.json').then(r=>r.json());
const WHO_=[
 {id:'griff',pose:'griff_side_crouch',scale:.95,cov:0x2c303a,lth:0x5e3c22,glove:0x86683f,boot:0x221f1c,knit:0x2e2e31,head:'hood',cap:0x4a4f57,gauntlet:1},
 {id:'helper',pose:'helper_wait_watch',scale:.97,at:[2.3,-1.5],ry:-.75,cov:0x1d2b45,vest:0xff5a0a,hat:0xf1efe6,head:'liner',liner:0x18191d,knit:0x3c4048,glove:0x9c8668,gauntlet:1,look:'helper'},
 {id:'spotter',clip:'Idle_Loop',t0:.2,scale:.98,at:[1.55,-8.2],ry:-1.9,cov:0x2c4127,vest:0xb6ef12,hat:0x2a5bb8,head:'toque',toque:0x9e2020,knit:0x232428,glove:0x2a2a2a,signal:1,look:'spotter'},
 {id:'walker',clip:'Walk_Loop',scale:.96,cov:0x5a3e24,hat:0xd8241c,head:'liner',liner:0x22252b,knit:0x45403a,glove:0xb38c3c,cuff:0x2a4f9a,
  loop:[[4.45,1.5],[4.6,-4],[4.55,-9.3],[5.3,-10.4],[6.25,-9.4],[6.4,-4],[6.2,1.3],[5.35,2.35]]},
 {id:'talk1',clip:'Idle_Talking_Loop',t0:.6,scale:.97,at:[2.7,-12.6],ry:2.6,cov:0xb84a10,hat:0xf1efe6,head:'toque',toque:0x2b2b2b,knit:0x2a2c30,glove:0x353535,look:'talk1'},
 {id:'talk2',clip:'Idle_Loop',t0:1.4,scale:.95,at:[2.25,-13.5],ry:.45,cov:0x1a2233,vest:0xff6a12,hat:0xe8c21a,head:'liner',liner:0x15161a,knit:0x33373e,glove:0xb48a50,look:'talk2'}];
// the line-up crew on the play page (play/crew_jobs.js moves them through each job): mixed hat colours, FR coveralls, hi-vis vests,
// a leather bib on the hot-pass welder. Where they start here is only for the first frame.
const JOB_=[
 {id:'moose',job:1,scale:1.03,at:[-1.5,-3],ry:1.57,cov:0x7a6446,vest:0xff6a12,hat:0xf1efe6,head:'toque',toque:0x2b2b2b,knit:0x2a2c30,glove:0xb48a50},// the stabber
 {id:'kurt',job:1,scale:.96,at:[-1.55,3],ry:2.6,cov:0x22324f,vest:0xb6ef12,hat:0xe8c21a,head:'liner',liner:0x15161a,knit:0x33373e,glove:0x9c8668},// the spacer
 {id:'smitty',job:1,scale:.95,at:[-1.45,2.05],ry:-2.2,cov:0x5a3e24,hat:0xd8241c,head:'toque',toque:0x6a6f78,knit:0x45403a,glove:0x353535,cuff:0x2a4f9a},// the preheater
 {id:'dylan',job:1,scale:.98,at:[-2.4,-6.2],ry:0,cov:0x1b1c20,vest:0xc8f020,hat:0xf6f6f2,head:'liner',liner:0x22252b,knit:0x2e2e31,glove:0x8a6a3a},// the foreman
 {id:'shayne',job:1,mode:'sit',scale:.95,at:[-3.9,-11.2],ry:0,cov:0x3d4a5c,hat:0xf1efe6,head:'toque',toque:0x9e2020,knit:0x232428,glove:0x2a2a2a},// the sideboom operator
 {id:'rusty',job:1,mode:'talk',scale:.97,at:[-.85,12.5],ry:-2.4,cov:0x2b2f38,lth:0x6a4628,hat:0x1d1d1d,head:'liner',liner:0x18191d,knit:0x3c4048,glove:0x86683f,gauntlet:1},// hot pass
 {id:'tanner',job:1,scale:.94,at:[-1.4,11.75],ry:.7,cov:0x1d2b45,vest:0xff5a0a,hat:0x2a5bb8,head:'liner',liner:0x15161a,knit:0x33373e,glove:0xb48a50}];// his helper
// the play page can stand Griff aside (no arc yet): GRIFF_WAIT={at:[x,z],ry}. There you signal the sideboom yourself, so the stills'
// spotter stays home; phones skip the far-off people (each one is about 20 draw calls)
const WHO=WHO_.concat(window.PLAY?JOB_:[]).filter(w=>!(window.PLAY&&w.id==='spotter')&&!(window.LOW_GFX&&/^(walker|talk1|talk2|rusty|tanner)$/.test(w.id)))
 .map(w=>w.id==='griff'&&window.GRIFF_WAIT?Object.assign({},w,{pose:null,clip:'Idle_Loop',t0:.9,at:GRIFF_WAIT.at,ry:GRIFF_WAIT.ry,look:'helper',job:1}):w);

// the eye slot of the balaclava, in head-socket metres (x his left, y up, z forward; origin at the head bone in the bind pose)
const SLOT={y:.1,w:.061,h:.027};
const slotD=(x,y)=>Math.pow(Math.abs(x)/SLOT.w,3)+Math.pow(Math.abs(y-SLOT.y)/SLOT.h,3);

// ---------- material: one shader for every body; colours and the kind of cloth ride on the vertices
const FS_PARS=`uniform sampler2D tSkin,tCanD,tLeaD,tLeaN,tGlD;uniform float uTape,uVest,uHasVest,uLth,uFrost;uniform vec3 uLP[4];uniform vec3 uLC[4];
varying vec4 vKa;varying vec2 vKb,vKc;varying vec3 vB,vBN;varying vec2 vUv0;
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float rib(float u,float s){return -pow(.5-.5*sin(u),s);}
// a crease: a soft valley along a wandering contour of warped noise; s stretches it (high along an axis = rings across that axis)
float crease(vec3 p,vec3 s,float k){vec3 q=p*s;q+=vec3(vn(q*.37+3.1),vn(q*.37+7.7),vn(q*.37+1.3))*1.9;return -pow(max(0.,1.-abs(vn(q)-.5)*k),2.5);}
float folds(vec3 p){float ax=abs(p.x),h=0.;
 if(p.y>1.3&&ax>.2){float el=exp(-pow((ax-.46)/.06,2.)),cf=exp(-pow((ax-.6)/.035,2.)),sh=exp(-pow((ax-.27)/.05,2.));// sleeves (arms out along x)
  h=(1.1*el+1.*cf+.35*sh+.05)*crease(p,vec3(26.,9.,9.),6.)+.35*crease(p+3.,vec3(5.,20.,20.),7.)*(1.-cf);}
 else if(p.y<.98){float kn=exp(-pow((p.y-.53)/.07,2.)),st=exp(-pow((p.y-.2)/.08,2.)),cr=exp(-pow((p.y-.86)/.06,2.))*ss(.13,.04,ax);// legs
  h=(1.*kn+1.25*st+.04)*crease(p,vec3(9.,26.,9.),6.)+.4*crease(p+5.,vec3(22.,4.,22.),7.)*ss(.95,.6,p.y)+.8*cr*crease(p,vec3(20.,20.,8.),6.);}
 else{float wa=exp(-pow((p.y-1.02)/.05,2.)),pit=ss(.1,.18,ax)*ss(1.22,1.38,p.y);// body: waist bunching, pull at the armpits, slack on the back
  h=(wa+.04)*crease(p,vec3(8.,24.,8.),6.)+.8*pit*crease(vec3(ax+p.y,ax-p.y,p.z),vec3(22.,7.,10.),6.)+.3*crease(p+9.,vec3(18.,5.,10.),7.)*ss(1.42,1.1,p.y);}
 return h;}
float ln(float v,float c,float w){float e=max(fwidth(v),1e-5)*1.2;return 1.-smoothstep(w,w+e,abs(v-c));}
float bnd(float v,float a,float b){float e=max(fwidth(v)*.75,.0015);return smoothstep(a-e,a+e,v)*(1.-smoothstep(b-e,b+e,v));}
float tapeAt(vec3 p,float kV){float ax=abs(p.x),t=0.;// silver tape: two bands round each shin and each arm, the vest's hoops and braces, or a chest band and braces on the coverall
 if(p.y<.95&&ax<.26)t=bnd(p.y,.215,.245)+bnd(p.y,.3,.33);
 else if(p.y>1.24&&ax>.2)t=bnd(ax,.335,.365)+bnd(ax,.56,.59);
 else if(uHasVest>.5)t=kV*(bnd(p.y,1.05,1.08)+bnd(p.y,1.13,1.16)+step(1.16,p.y)*bnd(ax,.071,.105));
 else t=bnd(p.y,1.29,1.32)+step(1.32,p.y)*bnd(ax,.073,.107);
 return clamp(t,0.,1.);}
// tailoring: x = stitched seam/edge darkness, y = raised (flaps, storm flap, cuffs)
vec2 tailor(vec3 p,float kV){float ax=abs(p.x),d=0.,h=0.;
 if(p.y<.98){float a=atan(p.z+.036,ax-.114);// round the leg: 0 = outside, + toward the front
  d+=ln(a,0.,.03)*step(.3,p.y)*step(p.y,.56)+ln(abs(a),3.1416,.035)*step(p.y,.84);
  float bx=bnd(p.y,.56,.79)*bnd(a,-.2,1.05),fl=bnd(p.y,.725,.795)*bnd(a,-.24,1.09);// cargo pocket on the outer thigh with its flap
  d+=bx*(1.-bnd(p.y,.565,.785)*bnd(a,-.16,1.01))*.8+ln(p.y,.725,.0016)*bnd(a,-.24,1.09)*1.4;h+=fl+.4*bx;}
 else if(p.y>1.3&&ax>.2){float a=atan(p.z+.065,p.y-1.455);// round the arm: 0 = top, pi = underneath
  d+=ln(abs(a),3.1416,.05)*step(ax,.6)+ln(ax,.215,.0022)*.8+ln(ax,.605,.0022);h+=ss(.605,.615,ax)*.7;}
 else{d+=ln(p.y,1.,.0022)*.7+ln(p.y,1.43,.0022)*step(p.z,0.)*.8;
  float fr=step(0.,p.z)*step(.9,p.y)*step(p.y,1.52);
  if(kV>.5)d+=fr*ln(p.x,0.,.004)*1.2;// the vest's front zip
  else{d+=fr*(ln(p.x,0.,.0025)*1.3+ln(p.x,.024,.0016));h+=fr*bnd(p.x,.0,.024)*.6;// zip under a storm flap
   float cp=step(0.,p.z)*bnd(ax,.05,.155)*bnd(p.y,1.27,1.4),cf=step(0.,p.z)*bnd(ax,.046,.159)*bnd(p.y,1.352,1.405);// chest pockets with flaps
   d+=cp*(1.-bnd(ax,.054,.151)*bnd(p.y,1.274,1.396))*.8+ln(p.y,1.352,.0016)*bnd(ax,.046,.159)*step(0.,p.z)*1.4;h+=cf;}}
 return vec2(clamp(d,0.,1.),h);}
vec3 tri(sampler2D t,vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z+1e-4;return texture2D(t,p.yz*s).rgb*w.x+texture2D(t,p.xz*s).rgb*w.y+texture2D(t,p.xy*s).rgb*w.z;}`;
function crewMat(P){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,normalMap:S.tex.canN,normalScale:new T.Vector2(1,1)});
 m.customProgramCacheKey=()=>'crew-v4';
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tSkin:{value:S.tex.skin},tCanD:{value:S.tex.canD},tLeaD:{value:S.tex.leaD},tLeaN:{value:S.tex.leaN},tGlD:{value:S.tex.glD},
   uTape:P.uTape,uVest:P.uVest,uLP:P.uLP,uLC:P.uLC,uHasVest:{value:P.w.vest!=null?1:0},uFrost:{value:P.w.head==='hood'?0:.32},uLth:{value:P.w.lth!=null?1:0}});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float puff;attribute vec4 ka;attribute vec2 kb,kc;varying vec4 vKa;varying vec2 vKb,vKc;varying vec3 vB,vBN;varying vec2 vUv0;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normalize(normal)*puff;vB=position;vBN=normal;vKa=ka;vKb=kb;vKc=kc;vUv0=uv;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+FS_PARS)
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(vKc.x>.5)discard;// under the balaclava shell
    float kV=vKa.y,kL=vKa.z,kS=vKa.w,kK=vKb.x,kB=vKb.y,kG=min(vKc.y,1.),gCr=max(vKc.y-1.,0.),kC=max(0.,1.-kV-kL-kS-kK-kB-kG);float kT=tapeAt(vB,kV)*(kC+kV);kC*=1.-kT;kV*=1.-kT;
    float fade=ss(26.,4.,length(vViewPosition));
    float fold=folds(vB)*(kC+kV*.6+kL*.75+kB*.3+kK*.2)*fade;vec2 tl=tailor(vB,kV)*(kC+kV+kL*.6)*fade;
    float canL=mix(1.,dot(texture2D(tCanD,vUv).rgb,vec3(.333))/.5,.6);
    float leaT=clamp(1.+(dot(tri(tLeaD,vB,vBN,4.),vec3(.333))-.304)*11.,.4,1.6),leaL=leaT;
    float glL=clamp(1.+(dot(tri(tGlD,vB,vBN,13.),vec3(.333))-.323)*5.,.6,1.35);// finer, softer grain: it's seen close up in your own hands
    vec3 sk=vec3(.52,.29,.2);// skin in the eye slot: wind-reddened over the cheekbones and the bridge of the nose, shadowed in the sockets
    {float ch=exp(-pow(length(vec2(abs(vB.x)-.042,(vB.y-1.672)*1.4))/.02,2.)),br=exp(-pow(length(vec2(vB.x,(vB.y-1.688)*.7))/.011,2.));
     float so=exp(-pow(length(vec2(abs(vB.x)-.033,(vB.y-1.701)*1.4))/.021,2.));
     sk=mix(sk,vec3(.6,.17,.12),.55*ch+.45*br);sk*=(1.-.45*so)*(.8+.4*dot(texture2D(tSkin,vUv0).rgb,vec3(.333)));}
    diffuseColor.rgb=mix(diffuseColor.rgb,sk,kS);
    diffuseColor.rgb*=mix(1.,canL,kC+kV+kK)*mix(1.,leaL,kL+kB*.6)*mix(1.,glL,kG*.85);
    {float gn=vn(vB*vec3(17.,9.,17.))*.6+vn(vB*70.)*.4;// dirt: low legs, knees, forearms, the seat; gloves dirtiest on the palm and fingertips
     float gr=ss(.5,.08,vB.y)*.8+exp(-pow((vB.y-.53)/.06,2.))*step(0.,vB.z)*.7+ss(.52,.66,abs(vB.x))*step(1.3,vB.y)*.45+exp(-pow((vB.y-.9)/.06,2.))*step(vB.z,-.06)*.4;
     gr*=ss(.3,.72,gn)*(kC+kV+kL*.6);
     float gg=kG*(ss(.25,-.6,vBN.y)*.55+ss(.8,.9,abs(vB.x))*.4)*ss(.2,.7,vn(vB*90.));
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+vec3(.03,.024,.017),clamp(gr*.85+gg,0.,1.));
     diffuseColor.rgb*=1.-.55*kG*gCr;// creases across the finger joints
     diffuseColor.rgb*=1.-kL*step(.93,h3(floor(vB*320.)))*step(-.2,vBN.z)*.6;// spatter burns on the leathers
     diffuseColor.rgb*=1.+kG*ss(.5,.9,vBN.y)*ss(.8,.86,abs(vB.x))*.35*ss(.4,.8,vn(vB*120.));}// scuffed knuckles
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.52,.52)*(.9+.1*canL),kT);
    diffuseColor.rgb*=1.-kK*(.3*pow(.5+.5*sin(atan(vB.x,vB.z+.017)*38.),2.)+.15*smoothstep(.3,.9,sin(vB.y*260.)));// knit ribs
    diffuseColor.rgb*=(1.+.55*fold)*(1.-.5*tl.x);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=kC*.93+kK+kV*.78+kT*.32+kL*.62+kB*.42+kS*.5+kG*.7;')
   .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vUv).xyz*2.-1.;vec3 lN=texture2D(tLeaN,vUv*.6).xyz*2.-1.;mapN=mix(mapN,lN,kL+kB*.5);
    mapN.xy*=normalScale*(kC*.9+kV*.5+kK*1.3+kL*1.3+kB*.6+kT*.1);normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);
    {float H=fold*.007+tl.y*.0025+kG*(glL*.0005-gCr*.0012)+kL*leaT*.0006;vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float hx=dFdx(H),hy=dFdy(H);
     vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1)*faceDirection;normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float up=dot(normal,upV);// frost settles on the tops of shoulders, arms and boots
     float fr=ss(.55,.95,up)*ss(.4,.85,vn(vB*260.)*.6+vn(vB*40.)*.4)*(1.-kS)*(1.-kT)*uFrost;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.74),fr);}
    vec3 V=normalize(vViewPosition),fp=-vViewPosition,Rt=vec3(0.);
    for(int i=0;i<4;i++){vec3 d=uLP[i]-fp;float d2=max(dot(d,d),.4);vec3 L=d*inversesqrt(d2);float a=max(dot(L,V),0.);Rt+=uLC[i]*(pow(a,14.)*4.+pow(a,3.)*.25)*(.25+.75*max(dot(normal,L),0.))/d2;}
    totalEmissiveRadiance+=kT*(Rt*.05+uTape*vec3(.85,.88,.9)*pow(max(dot(normal,V),0.),1.5))+diffuseColor.rgb*kV*uVest;`)};
 return m}

// ---------- dress a body: paint regions by bone and height (bind pose, model metres, facing +z, his left is +x)
function dress(root,w,P){let body=null;
 root.traverse(o=>{if(!o.isMesh)return;if(o.name==='Body'){body=o;return}
  if(/Beard/.test(o.name))o.visible=false;else if(/Eyebrows/.test(o.name))o.material=new T.MeshStandardMaterial({color:0x3a2a1e,roughness:.9});o.castShadow=false});
 S.tex.skin=S.tex.skin||body.material.map;P.body=body;
 const g=body.geometry=body.geometry.clone(),Pp=g.attributes.position,N=Pp.count,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,BN=body.skeleton.bones;
 const cloth=new Uint8Array(N),col=new Float32Array(N*3),puff=new Float32Array(N),ka=new Float32Array(N*4),kb=new Float32Array(N*2),kc=new Float32Array(N*2),dom=new Int16Array(N);
 const C=h=>new T.Color(h),cov=C(w.cov),vest=w.vest!=null?C(w.vest):null,lth=w.lth!=null?C(w.lth):null,knit=C(w.knit||0x222222),
  glv=C(w.glove||0x8a6a3a),boot=C(w.boot||0x1c1a18),white=C(0xffffff);
 const hb=wp(P.bones.Head),v=new T.Vector3();
 for(let i=0;i<N;i++){let bi=0,bw=-1;for(let q=0;q<4;q++){const wt=SW['get'+'XYZW'[q]](i);if(wt>bw){bw=wt;bi=SI['get'+'XYZW'[q]](i)}}dom[i]=bi;
  const n=BN[bi].name,x=Pp.getX(i),y=Pp.getY(i),z=Pp.getZ(i),ax=Math.abs(x);let c=cov,p=.026,k=[0,0,0,0,0,0],hide=0,gl=0;// tape vest leather skin knit boot
  const arm=/upperarm|lowerarm/.test(n),torso=/spine|clavicle/.test(n)||(n==='pelvis'&&y>.97);
  if(n==='Head'){v.set(x,y,z).sub(hb);// the shell covers the head; skin shows only round the eyes (a margin under the rim)
   if(v.z>.02&&slotD(v.x*.82,SLOT.y+(v.y-SLOT.y)*.66)<1){c=white;p=0;k=[0,0,0,1,0,0]}else{hide=1;p=0}}
  else if(n==='neck_01'){if(y<1.548)p=.032;else{c=knit;p=.009;k[4]=1}}// the coverall's stand-up collar, the balaclava's neck
  else if(/hand|index|middle|ring|pinky|thumb/.test(n)){c=glv;p=(/hand/.test(n)?.0062:.0042)*(w.gauntlet?1.2:1);gl=1;
   // a crease where two finger bones share the vertex about equally (the knuckles of the glove)
   const ws=[0,1,2,3].map(q=>[SW['get'+'XYZW'[q]](i),BN[SI['get'+'XYZW'[q]](i)].name]).sort((a,b)=>b[0]-a[0]);if(/index|middle|ring|pinky|thumb/.test(ws[1][1])&&ws[1][0]>.05)gl+=Math.max(0,1-Math.abs(ws[0][0]-ws[1][0])*2.2)}
  else if(/foot|ball/.test(n)||(/calf/.test(n)&&y<.17)){c=boot;p=.017+(y<.035?.008:0);k[5]=1}
  else{p=arm?.024:torso?.032:.028;cloth[i]=1;
   if(n.startsWith('lowerarm'))p*=1-.62*ss(w.gauntlet?.5:.63,w.gauntlet?.6:.68,ax);// the sleeve tucks into the glove's cuff
   if(lth&&(torso||arm)){c=lth;p=.03*(n.startsWith('lowerarm')?1-.6*ss(.5,.6,ax):1);k[2]=1}
   else if(vest&&torso&&ax<.19&&y<1.53){c=vest;p=.04;k[1]=1}}
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;puff[i]=p;ka.set(k.slice(0,4),i*4);kb.set(k.slice(4),i*2);kc[i*2]=hide;kc[i*2+1]=gl}
 g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('puff',new T.BufferAttribute(puff,1));g.setAttribute('ka',new T.BufferAttribute(ka,4));g.setAttribute('kb',new T.BufferAttribute(kb,2));g.setAttribute('kc',new T.BufferAttribute(kc,2));
 P.dom=dom;P.headIdx=BN.findIndex(b=>b.name==='Head');smoothBody(g,cloth);
 body.material=crewMat(P);body.castShadow=true;body.receiveShadow=true;body.frustumCulled=false;
 root.traverse(o=>{if(o.isMesh)o.frustumCulled=false})}

// the mannequin is sculpted like a body-builder; under winter coveralls that musculature should be gone. Smooth the cloth
// (Taubin, bind pose, seams welded by position) so the puffed-out coverall hangs as fabric instead of following abs and pecs
function smoothBody(g,cloth){const Pp=g.attributes.position,Nn=g.attributes.normal,N=Pp.count;
 if(!S.smooth){const key=new Map(),uid=new Int32Array(N);let nu=0;
  for(let i=0;i<N;i++){const k=Math.round(Pp.getX(i)*2e4)+'_'+Math.round(Pp.getY(i)*2e4)+'_'+Math.round(Pp.getZ(i)*2e4);let u=key.get(k);if(u==null){u=nu++;key.set(k,u)}uid[i]=u}
  const X=new Float32Array(nu*3),cm=new Float32Array(nu).fill(1),nb=Array.from({length:nu},()=>new Set()),ix=g.index.array;
  for(let i=0;i<N;i++){const u=uid[i];X[u*3]=Pp.getX(i);X[u*3+1]=Pp.getY(i);X[u*3+2]=Pp.getZ(i);cm[u]=Math.min(cm[u],cloth[i])}
  for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=uid[ix[t+e]],b=uid[ix[t+(e+1)%3]];if(a!==b){nb[a].add(b);nb[b].add(a)}}
  const NB=nb.map(x=>[...x]);
  for(let it=0;it<14;it++)for(const lam of[.55,-.58]){const Y=Float32Array.from(X);
   for(let u=0;u<nu;u++){if(!cm[u])continue;const L=NB[u],m=L.length;if(!m)continue;let sx=0,sy=0,sz=0;for(const j of L){sx+=Y[j*3];sy+=Y[j*3+1];sz+=Y[j*3+2]}
    X[u*3]+=lam*(sx/m-Y[u*3]);X[u*3+1]+=lam*(sy/m-Y[u*3+1]);X[u*3+2]+=lam*(sz/m-Y[u*3+2])}}
  const p=new Float32Array(N*3);for(let i=0;i<N;i++){const u=uid[i];p[i*3]=X[u*3];p[i*3+1]=X[u*3+1];p[i*3+2]=X[u*3+2]}
  Pp.array.set(p);g.computeVertexNormals();const n=new Float32Array(nu*3);
  for(let i=0;i<N;i++){const u=uid[i];n[u*3]+=Nn.getX(i);n[u*3+1]+=Nn.getY(i);n[u*3+2]+=Nn.getZ(i)}
  const nn=new Float32Array(N*3);for(let i=0;i<N;i++){const u=uid[i],l=Math.hypot(n[u*3],n[u*3+1],n[u*3+2])||1;nn[i*3]=n[u*3]/l;nn[i*3+1]=n[u*3+1]/l;nn[i*3+2]=n[u*3+2]/l}
  S.smooth={p,n:nn}}
 Pp.array.set(S.smooth.p);g.attributes.normal.array.set(S.smooth.n);Pp.needsUpdate=g.attributes.normal.needsUpdate=true}

// ---------- knit: a stocking-stitch texture (Vs in columns), used for colour and bump; the shell's UVs are wrapped round the head
function knitTex(bump){const key=bump?'knitB':'knit';if(S.tex[key])return S.tex[key];const sd0=seed;seed=4242;
 // 1x1 rib: soft raised columns, each made of small stacked loops; low contrast in colour, deeper in the bump
 const t=canvasTex(256,256,(g,W,H)=>{const im=g.createImageData(W,H),d=im.data,cols=8,rows=12,jit=[];for(let k=0;k<cols*rows;k++)jit.push(rr(-1,1));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const cu=x/W*cols,cv=y/H*rows,fu=cu%1,fv=cv%1,ci=Math.floor(cu),ri=Math.floor(cv);
   const ridge=Math.pow(Math.max(0,Math.cos((fu-.5)*Math.PI)),.8),loop=.75+.25*Math.cos((fv-.5)*Math.PI*2+(fu-.5)*2.2*(ci%2?1:-1));
   let h=ridge*loop+jit[ri*cols+ci]*.05;const fz=(Math.sin(x*1.7+y*.9)*Math.sin(x*.37-y*2.3))*.04;
   const v=bump?Math.max(0,Math.min(1,.42+.32*h)):.84+.1*h+fz;const o=(y*W+x)*4;d[o]=d[o+1]=d[o+2]=v*255;d[o+3]=255}
  g.putImageData(im,0,0)},false);
 t.wrapS=t.wrapT=T.RepeatWrapping;S.tex[key]=t;seed=sd0;return t}
// knit material, with breath frost where the vertex attribute 'fr' says so (ice crust ring, damp dark centre)
function knitMat(colr,frost,rep){const tx=b=>{const t=knitTex(b);if(!rep)return t;const c=t.clone();c.needsUpdate=true;c.repeat.set(rep[0],rep[1]);return c};
 const m=new T.MeshPhysicalMaterial({color:colr,map:tx(),bumpMap:window.LOW_GFX?null:tx(true),bumpScale:.012,roughness:1,sheen:window.LOW_GFX?0:.08,sheenRoughness:.8,
  sheenColor:new T.Color(colr).lerp(new T.Color(0xffffff),.2),side:T.DoubleSide});m.userData.knit=true;
 // (Shad 10 Dec, iPhone: heads "look like chain mail": fine ribs smaller than a pixel through a strong bump map glinted white. Ribs coarser, bump weak, none on phones.)
 m.customProgramCacheKey=()=>'knit'+(frost?1:0);
 if(frost)m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float fr;varying float vFr;varying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFr=fr;vP=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFr;varying vec3 vP;float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float nz=fh(floor(vP*900.))*.5+fh(floor(vP*260.))*.5;float frost=smoothstep(.35,.8,vFr+(nz-.5)*.5)*(1.-smoothstep(.9,1.,vFr)*.75)*.8;
    float damp=smoothstep(.82,1.,vFr);diffuseColor.rgb*=1.-.45*damp;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.87)*(.85+.3*nz),frost*.9);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,frost);')};
 return m}

// ---------- the balaclava shell: the head's own triangles in the head socket, smoothed (no lips, a soft nose), pushed out, eye slot cut
function shell(P,w){const body=P.body,g0=body.geometry,Pp=g0.attributes.position,ix0=g0.index.array,hi=P.headIdx,sock=P.sock.Head,v=new T.Vector3(),pos=[];
 for(let t=0;t<ix0.length;t+=3){const a=ix0[t],b=ix0[t+1],c=ix0[t+2];if(P.dom[a]!==hi||P.dom[b]!==hi||P.dom[c]!==hi)continue;
  for(const k of[a,b,c]){v.fromBufferAttribute(Pp,k).applyMatrix4(body.matrixWorld);sock.worldToLocal(v);pos.push(v.x,v.y,v.z)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g=T.BufferGeometryUtils.mergeVertices(g,1e-4);
 const p=g.attributes.position,n=p.count,ix=g.index.array,X=Float32Array.from(p.array);
 const ek=new Map(),nb=Array.from({length:n},()=>new Set());
 for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=ix[t+e],b=ix[t+(e+1)%3],key=a<b?a+'_'+b:b+'_'+a;ek.set(key,(ek.get(key)||0)+1);nb[a].add(b);nb[b].add(a)}
 const edge=new Uint8Array(n);for(const[k,c]of ek)if(c===1)for(const s of k.split('_'))edge[+s]=1;
 const NB=nb.map(s=>[...s]),wt=new Float32Array(n);
 for(let i=0;i<n;i++){const x=X[i*3],y=X[i*3+1],z=X[i*3+2];wt[i]=edge[i]?0:z>.0?ss(1.,2.2,slotD(x,y)):.55}
 for(let it=0;it<36;it++)for(const lam of[.62,-.64]){const Y=Float32Array.from(X);
  for(let i=0;i<n;i++){if(!wt[i])continue;const L=NB[i];let sx=0,sy=0,sz=0;for(const j of L){sx+=Y[j*3];sy+=Y[j*3+1];sz+=Y[j*3+2]}const k=wt[i]*lam,m=L.length;
   X[i*3]+=k*(sx/m-Y[i*3]);X[i*3+1]+=k*(sy/m-Y[i*3+1]);X[i*3+2]+=k*(sz/m-Y[i*3+2])}}
 p.array.set(X);g.computeVertexNormals();const nr=g.attributes.normal;
 // push out: knit thickness, looser under the chin; a few soft bunches round the jaw and neck
 for(let i=0;i<n;i++){const x=X[i*3],y=X[i*3+1],z=X[i*3+2],th=.0065+.007*ss(.045,-.03,y)+.0015*Math.sin(x*90+y*40)*Math.sin(z*70-y*30)+.003*ss(.04,-.02,y)*Math.max(0,Math.sin(y*150+Math.sin(x*40)*2+z*30));
  p.setXYZ(i,x+nr.getX(i)*th,y+nr.getY(i)*th,z+nr.getZ(i)*th)}
 // cut the eye slot
 const keep=[];for(let t=0;t<ix.length;t+=3){let cx=0,cy=0,cz=0;for(let e=0;e<3;e++){cx+=X[ix[t+e]*3];cy+=X[ix[t+e]*3+1];cz+=X[ix[t+e]*3+2]}cx/=3;cy/=3;cz/=3;
  if(cz>.02&&slotD(cx,cy)<1)continue;keep.push(ix[t],ix[t+1],ix[t+2])}
 g.setIndex(keep);g.computeVertexNormals();
 // the rolled edge of the slot: chain the open edges that sit on the face
 const ec=new Map();for(let t=0;t<keep.length;t+=3)for(let e=0;e<3;e++){const a=keep[t+e],b=keep[t+(e+1)%3],key=a<b?a+'_'+b:b+'_'+a;ec.set(key,(ec.get(key)||0)+1)}
 const adj=new Map();for(const[k,c]of ec){if(c!==1)continue;const[a,b]=k.split('_').map(Number);if(p.getZ(a)<.02||p.getY(a)<.03)continue;(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)}
 let loop=[];if(adj.size){let s=[...adj.keys()][0],prev=-1,cur=s;for(let k=0;k<adj.size+2;k++){loop.push(cur);const nx=(adj.get(cur)||[]).find(q=>q!==prev&&adj.has(q));if(nx==null||nx===s)break;prev=cur;cur=nx}}
 // frost: breath round the mouth, a little up the nose and on the lower rim of the slot
 const fr=new Float32Array(n),M1=new T.Vector3(0,.028,.12),M2=new T.Vector3(0,.068,.125),q=new T.Vector3();
 for(let i=0;i<n;i++){q.fromBufferAttribute(p,i);if(q.z<.03)continue;fr[i]=Math.min(1,Math.max(0,1-q.distanceTo(M1)/.045)*1.25+Math.max(0,1-q.distanceTo(M2)/.03)*.45)}
 g.setAttribute('fr',new T.BufferAttribute(fr,1));
 // wrap UVs round the head (seam at the back), fixed per triangle so the seam doesn't smear
 const gn=g.toNonIndexed(),gp=gn.attributes.position,uv=new Float32Array(gp.count*2);
 for(let i=0;i<gp.count;i++){uv[i*2]=(Math.atan2(gp.getX(i),gp.getZ(i))/(2*Math.PI)+.5)*6;uv[i*2+1]=gp.getY(i)*7}
 for(let t=0;t<gp.count;t+=3){const u=[uv[t*2],uv[t*2+2],uv[t*2+4]];if(Math.max(...u)-Math.min(...u)>7)for(let e=0;e<3;e++)if(u[e]<7)uv[(t+e)*2]+=14}
 gn.setAttribute('uv',new T.BufferAttribute(uv,2));
 const mat=knitMat(w.knit,true),m=new T.Mesh(gn,mat);m.castShadow=true;m.receiveShadow=true;sock.add(m);
 if(loop.length>8){let pts=loop.map(i=>new T.Vector3().fromBufferAttribute(p,i).addScaledVector(new T.Vector3().fromBufferAttribute(g.attributes.normal,i),-.0015));
  for(let it=0;it<6;it++)pts=pts.map((q,k)=>q.clone().multiplyScalar(.5).addScaledVector(pts[(k+1)%pts.length],.25).addScaledVector(pts[(k+pts.length-1)%pts.length],.25));
  const rim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true,'centripetal'),Math.min(120,pts.length*2),.005,7,true),knitMat(w.knit,false,[12,1]));
  rim.material.color.multiplyScalar(1.15);sock.add(rim)}
 P.shellLoop=loop.length}

// ---------- head gear, built in the head socket (his axes: x left, y up, z forward; origin at the head bone, skull top about y .21)
const std=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8},o));
function addM(geo,mat,x,y,z,parent){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function hatTex(colr,stk){return canvasTex(256,128,(g,w,h)=>{g.fillStyle='#'+new T.Color(colr).getHexString();g.fillRect(0,0,w,h);
 // stickers: v=0 at the crown; u wraps round (front is u=.75 with the sphere's default seam)
 for(const s of stk){g.save();g.translate(s[0]*w,s[1]*h);g.rotate(s[2]);g.fillStyle=s[3];if(s[5])g.beginPath(),g.arc(0,0,s[4]*h,0,7),g.fill();else g.fillRect(-s[4]*h,-s[4]*h*.6,s[4]*h*2,s[4]*h*1.2);
  if(s[6]){g.fillStyle=s[6];g.fillRect(-s[4]*h*.6,-s[4]*h*.15,s[4]*h*1.2,s[4]*h*.3);if(s[5])g.fillRect(-s[4]*h*.15,-s[4]*h*.6,s[4]*h*.3,s[4]*h*1.2)}g.restore()}
 for(let i=0;i<220;i++){g.fillStyle=`rgba(${rr(0,1)<.5?'0,0,0':'255,255,255'},${rr(.02,.08)})`;g.fillRect(rr(0,w),rr(0,h),rr(1,6),rr(1,2))}// scuffs
 g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,h*.9,w,h*.1)})}
function hardHat(colr,i){const g=new T.Group();
 const stk=[[.25,.62,.2,'#2e8b3a',.11,1,'#f4f4f4'],[.45,.7,-.3,'#1d1d1d',.1,0,'#e8c21a'],[.62,.55,.1,'#c81e1e',.09,0,'#f4f4f4'],[.9,.66,.4,'#2a4fae',.1,1],[.08,.72,-.2,'#f4f4f4',.08,0,'#c81e1e']].filter((s,j)=>(j+i)%5<3+i%2);
 const m=std(0xffffff,{roughness:.38,map:hatTex(colr,stk)});m.map.encoding=T.sRGBEncoding;
 const d=addM(new T.SphereGeometry(.125,28,12,0,Math.PI*2,0,Math.PI/2),m,0,0,0,g);d.scale.set(.95,.95,1.13);
 const rg=new T.TorusGeometry(.124,.008,6,24,Math.PI*.8);rg.rotateZ(Math.PI*.1);rg.rotateY(Math.PI/2);addM(rg,m,0,0,0,g).scale.set(1,.96,1.13);
 const rim=addM(new T.CylinderGeometry(.128,.132,.012,28),m,0,.003,0,g);rim.scale.set(.97,1,1.15);
 const pk=addM(new T.CylinderGeometry(.12,.125,.01,20,1,false,-Math.PI*.42,Math.PI*.84),m,0,.002,.03,g);pk.scale.set(1,1,1.32);pk.rotation.x=.12;
 addM(new T.CircleGeometry(.118,20),std(0x121212,{roughness:.9,side:T.DoubleSide}),0,-.002,0,g).rotation.x=Math.PI/2;
 if(i%2===0){const st=addM(new T.CylinderGeometry(.1205,.1205,.018,28,1,true),std(0xcfd2d0,{roughness:.3,metalness:.3}),0,.03,0,g);st.scale.set(.95,1,1.13)}// a reflective band
 return g}
// wrap safety glasses: two clear lenses on a cylinder round the face, a brow bar and short arms
function glasses(hg){const R=.094,zc=.036,y0=SLOT.y,bend=(geo,dz)=>{const a=geo.attributes.position;for(let i=0;i<a.count;i++){const s=a.getX(i),th=s/R;a.setXYZ(i,Math.sin(th)*(R+dz),a.getY(i)+y0,zc+Math.cos(th)*(R+dz))}geo.computeVertexNormals();return geo};
 const lens=new T.Shape();lens.moveTo(-.076,.016);lens.quadraticCurveTo(-.078,-.014,-.055,-.021);lens.quadraticCurveTo(-.02,-.024,-.011,-.006);lens.quadraticCurveTo(0,.003,.011,-.006);
 lens.quadraticCurveTo(.02,-.024,.055,-.021);lens.quadraticCurveTo(.078,-.014,.076,.016);lens.quadraticCurveTo(0,.026,-.076,.016);
 const lg=bend(new T.ShapeGeometry(lens,12),.0);
 const lm=new T.MeshPhysicalMaterial({color:0xdfe8f0,roughness:.03,metalness:0,transparent:true,opacity:.16,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:3,side:T.DoubleSide,depthWrite:false});
 const l=new T.Mesh(lg,lm);l.renderOrder=3;hg.add(l);
 const fm=std(0x15161a,{roughness:.45});const bar=new T.Shape();bar.moveTo(-.079,.014);bar.quadraticCurveTo(0,.03,.079,.014);bar.lineTo(.079,.021);bar.quadraticCurveTo(0,.035,-.079,.021);
 hg.add(new T.Mesh(bend(new T.ShapeGeometry(bar,10),.001),fm));
 for(const sd of[-1,1]){const th=.079/R,A=new T.Vector3(sd*Math.sin(th)*R,0,zc+Math.cos(th)*R),B=new T.Vector3(sd*.102,0,-.03),d=B.clone().sub(A);
  const arm=addM(new T.BoxGeometry(.0045,.009,d.length()),fm,(A.x+B.x)/2,y0+.017,(A.z+B.z)/2,hg);arm.rotation.y=Math.atan2(d.x,d.z)}}
function headgear(P,w){const s=P.sock.Head,hg=new T.Group();s.add(hg);P.hg=hg;
 shell(P,w);
 if(w.head==='hood'){pipelinerHood(P,w,hg);return}
 glasses(hg);
 const hat=hardHat(w.hat,P.i);hat.position.set(0,.148,.016);hat.rotation.x=-.06;hg.add(hat);
 if(w.head==='liner'){// winter liner: quilted flaps hanging from the hat round the ears and the back of the neck
  const lm=std(w.liner,{roughness:1,side:T.DoubleSide,normalMap:S.tex.canN});
  const l=addM(new T.CylinderGeometry(.113,.106,.15,26,4,true,Math.PI*.3,Math.PI*1.4),lm,0,.07,-.004,hg);l.scale.set(1,1,1.08);
  const lp=l.geometry.attributes.position;for(let j=0;j<lp.count;j++){const a=Math.atan2(lp.getX(j),lp.getZ(j)),y=lp.getY(j);lp.setY(j,y+(y<0?Math.sin(a*7)*.006:0));const k=1+.03*Math.sin(a*11+y*30)*(.5-y/.15);lp.setX(j,lp.getX(j)*k);lp.setZ(j,lp.getZ(j)*k)}l.geometry.computeVertexNormals();
  const top=addM(new T.SphereGeometry(.112,20,8,0,Math.PI*2,0,Math.PI*.5),lm,0,.15,.01,hg);top.scale.set(1,.5,1.1)}
 else{// toque under the hat: the folded cuff shows below the rim
  const cuff=addM(new T.CylinderGeometry(.108,.104,.04,28,1,true),knitMat(w.toque,false,[6,1]),0,.152,.006,hg);cuff.scale.set(1,1,1.14)}}

// ---------- Griff's pipeliner hood: fibreglass, narrow and deep, a small dark lens, stickers, on a headgear band; leather bib below
function cr(v,k){const n=k.length-1,f=Math.min(n-1e-6,Math.max(0,v*n)),i=Math.floor(f),t=f-i,a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(n,i+2)];// Catmull-Rom through even knots
 return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
const HY=[.205,.17,.12,.07,.02,-.03,-.085],HZ=[.04,.13,.168,.177,.172,.158,.128],HW=[.07,.096,.107,.11,.108,.103,.092],HB=[-.005,0,.01,.015,.018,.025,.035];
function hoodPt(s,v,off=0){const y=cr(v,HY),zf=cr(v,HZ),W=cr(v,HW),zb=cr(v,HB),th=s*Math.PI/2,c=Math.cos(th);
 let x=W*Math.sin(th),z=zb+(zf-zb)*Math.pow(Math.max(c,0),.62)+.007*Math.max(0,1-Math.abs(s)*6)*ss(.08,.22,v);// a crease down the centre
 const nx=x/W,nz=(z-zb)/(zf-zb+1e-6),l=Math.hypot(nx,nz)||1;return new T.Vector3(x+nx/l*off,y,z+nz/l*off)}
function patch(s0,s1,v0,v1,off,ns=10,nv=8,f=hoodPt){const pos=[],uv=[],idx=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=ns;i++){const p=f(s0+(s1-s0)*i/ns,v0+(v1-v0)*j/nv,off);pos.push(p.x,p.y,p.z);uv.push(i/ns,1-j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<ns;i++){const a=j*(ns+1)+i,b=a+1,c=a+ns+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function stickerTex(kind){return canvasTex(128,128,(g,W,H)=>{g.clearRect(0,0,W,H);g.save();g.translate(64,64);
 if(kind==='leaf'){g.fillStyle='#f3f1ea';g.fillRect(-58,-44,116,88);g.fillStyle='#c41a1f';g.fillRect(-58,-44,26,88);g.fillRect(32,-44,26,88);// a maple leaf flag
  g.beginPath();const P=[[0,-30],[6,-18],[13,-21],[10,-4],[22,-12],[20,-4],[28,-2],[18,8],[20,14],[3,12],[3,26],[-3,26],[-3,12],[-20,14],[-18,8],[-28,-2],[-20,-4],[-22,-12],[-10,-4],[-13,-21],[-6,-18]];
  P.forEach((p,i)=>i?g.lineTo(p[0]*.95,p[1]*.95+2):g.moveTo(p[0]*.95,p[1]*.95+2));g.fill()}
 else if(kind==='stripe'){g.fillStyle='#e8c21a';g.fillRect(-60,-22,120,44);g.fillStyle='#151515';for(let x=-90;x<90;x+=22){g.beginPath();g.moveTo(x,-22);g.lineTo(x+11,-22);g.lineTo(x+33,22);g.lineTo(x+22,22);g.fill()}
  g.globalCompositeOperation='destination-in';g.fillRect(-60,-22,120,44)}
 else{g.fillStyle='#2552a8';g.beginPath();g.arc(0,0,56,0,7);g.fill();g.strokeStyle='#f2f2f2';g.lineWidth=6;g.beginPath();g.arc(0,0,48,0,7);g.stroke();// round sticker: a crossed wrench and lightning bolt
  g.fillStyle='#f2f2f2';g.beginPath();g.moveTo(6,-36);g.lineTo(-14,4);g.lineTo(0,4);g.lineTo(-8,36);g.lineTo(16,-6);g.lineTo(2,-6);g.closePath();g.fill()}
 g.restore();g.globalCompositeOperation='source-over';for(let i=0;i<60;i++){g.fillStyle=`rgba(0,0,0,${rr(.05,.25)})`;g.fillRect(rr(0,W),rr(0,H),rr(1,5),1)}})}
function pipelinerHood(P,w,hg){
 // toque (knit cap) on the balaclava, headgear band round it, crown strap over the top
 const cap=addM(new T.SphereGeometry(.112,26,12,0,Math.PI*2,0,Math.PI*.55),knitMat(w.cap,false,[6,2]),0,.095,-.012,hg);cap.scale.set(1,1.02,1.12);
 const cuffG=new T.CylinderGeometry(.115,.113,.045,28,1,true);addM(cuffG,knitMat(w.cap,false,[6,1]),0,.1,-.012,hg).scale.set(1,1,1.11);
 const bm=std(0x161616,{roughness:.55});const band=addM(new T.TorusGeometry(.116,.006,6,36),bm,0,.128,-.008,hg);band.rotation.x=Math.PI/2;band.scale.set(1,1.11,1);
 const crown=addM(new T.TorusGeometry(.117,.005,6,24,Math.PI),bm,0,.12,.01,hg);crown.scale.set(1,.8,1);
 for(const sd of[-1,1]){const k=addM(new T.CylinderGeometry(.016,.018,.014,14),std(0x202020,{roughness:.4,metalness:.2}),sd*.121,.118,.018,hg);k.rotation.z=Math.PI/2}
 // the shell of the hood (flipped down) with its scuffed finish
 const hd=S.tex.hoodD,hm=new T.MeshStandardMaterial({color:0xffffff,map:hd,normalMap:S.tex.hoodN,normalScale:new T.Vector2(.6,.6),roughness:.32,metalness:.05,side:T.DoubleSide,envMapIntensity:1.2});
 const hood=new T.Mesh(patch(-1,1,0,1,0,32,22),hm);hood.castShadow=true;hg.add(hood);
 // lens window: a black gasket and the dark green lens; the arc shows in it as a soft hot spot
 hg.add(new T.Mesh(patch(-.36,.36,.27,.5,.0012,8,4),std(0x0b0b0b,{roughness:.6})));
 const lt=canvasTex(64,32,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const gr=g.createRadialGradient(W*.42,H*.55,0,W*.42,H*.55,H*.5);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#9fe0b0');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)});
 const lensM=new T.MeshStandardMaterial({color:0x0a1610,roughness:.04,metalness:.85,emissive:0x40ff90,emissiveMap:lt,emissiveIntensity:0,envMapIntensity:2.2});
 hg.add(new T.Mesh(patch(-.29,.29,.305,.465,.0022,8,4),lensM));P.lens=lensM;
 // stickers: a flag on his left cheek, hazard stripe on the right, a round one up top
 if(window.TOPGUNN){const m=new T.Mesh(patch(-.46,.46,.1,.265,.0011,12,6),new T.MeshStandardMaterial({map:TOPGUNN.tex(256),color:0xd8d8d8,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2}));hg.add(m)}// Top Gunn, from Shad's photo of the real hood
 for(const[k,s0,s1,v0,v1]of[['leaf',.38,.7,.42,.62],['stripe',-.78,-.42,.6,.72],...(window.TOPGUNN?[]:[['round',-.12,.12,.12,.26]])]){
  const m=new T.Mesh(patch(s0,s1,v0,v1,.0009,6,4),new T.MeshStandardMaterial({map:stickerTex(k),transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-2}));hg.add(m)}
 // the bottom edge rolled, then the leather bib hanging back to the collar
 const edge=new T.CatmullRomCurve3(Array.from({length:17},(_,i)=>hoodPt(-1+i/8,1,0)));addM(new T.TubeGeometry(edge,40,.003,5),hm,0,0,0,hg);
 const bibPt=(s,v)=>{const a=hoodPt(s,1,-.002),k=v*v;return new T.Vector3(a.x*(1-.12*v),a.y-.11*v-.01*Math.sin(s*9)*v,a.z-.06*k-.004*Math.sin(s*14+v*3))};
 const lm=new T.MeshStandardMaterial({color:0x6a4a2c,map:S.tex.leaD,normalMap:S.tex.leaN,roughness:.75,side:T.DoubleSide});
 const bib=new T.Mesh(patch(-1,1,0,1,0,24,6,(s,v)=>bibPt(s,v)),lm);bib.castShadow=true;hg.add(bib)}

// fewer draw calls: pieces in one group that share a material become one mesh (a phone pays per mesh, not per triangle; a crew is
// a dozen people). Hard-hat shell, brim and peak; glasses frame and arms; liner flaps and crown.
function mergeByMat(g){const by=new Map();for(const o of g.children)if(o.isMesh&&!o.material.transparent&&!o.children.length){const a=by.get(o.material)||[];a.push(o);by.set(o.material,a)}
 for(const[m,a]of by){if(a.length<2)continue;try{
  const gs=a.map(o=>{o.updateMatrix();let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(q.attributes))if(!/^(position|normal|uv)$/.test(k))q.deleteAttribute(k);q.applyMatrix4(o.matrix);return q});
  const mg=T.BufferGeometryUtils.mergeBufferGeometries(gs);if(!mg)continue;const mm=new T.Mesh(mg,m);mm.castShadow=a.some(o=>o.castShadow);mm.receiveShadow=a.some(o=>o.receiveShadow);
  for(const o of a){g.remove(o);o.geometry.dispose()}g.add(mm)}catch(e){}}}

// ---------- maths on bones
const Q=()=>new T.Quaternion(),wq=o=>o.getWorldQuaternion(Q()),wp=o=>o.getWorldPosition(new T.Vector3());
function setWorldQ(b,q){b.quaternion.copy(wq(b.parent).invert().multiply(q));b.updateMatrixWorld(true)}
function rotW(b,axis,ang){if(!b||!ang)return;setWorldQ(b,Q().setFromAxisAngle(axis,ang).multiply(wq(b)))}
function rotTo(b,from,to,f=1){const q=Q().setFromUnitVectors(from.normalize(),to.normalize());if(f<1)q.slerp(Q(),1-f);setWorldQ(b,q.multiply(wq(b)))}
// arms (audit 2): the elbow hangs down and a little out from the body, the way a person's does, instead of wherever it was last;
// a far reach brings the shoulder forward (up to ~17 degrees) before the arm goes straight. Legs keep the old knee rule.
const ARM_OUT=.45,SHRUG=.3;
function ik2(a,b,c,target,elbow){const arm=/^upperarm/.test(a.name);
 if(arm&&a.parent&&/^clavicle/.test(a.parent.name)){const cl=a.parent,A0=wp(a),la0=A0.distanceTo(wp(b))+wp(b).distanceTo(wp(c)),r=target.distanceTo(A0)/la0;
  if(r>.86){const Cp=wp(cl),f0=A0.clone().sub(Cp),t0=target.clone().sub(Cp),ang=f0.angleTo(t0);
   if(ang>1e-3)rotTo(cl,f0,t0,Math.min(1,SHRUG*Math.min(1,(r-.86)/.14)/ang))}}
 const A=wp(a),Bp=wp(b),C=wp(c),la=A.distanceTo(Bp),lb=Bp.distanceTo(C);
 const at=target.clone().sub(A),d=Math.min(at.length(),(la+lb)*.999),dir=at.normalize();
 let pole=Bp.clone().sub(A);
 if(arm){const sp=a.parent&&a.parent.parent?wp(a.parent.parent):null,out=sp?A.clone().sub(sp):new T.Vector3();out.y=0;
  const p2=elbow?elbow.clone():new T.Vector3(0,-1,0).addScaledVector(out.lengthSq()>1e-8?out.normalize():out,ARM_OUT);
  p2.addScaledVector(dir,-p2.dot(dir));if(p2.lengthSq()>1e-4)pole=p2}
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-8)return;pole.normalize();
 const an=Math.acos(Math.max(-1,Math.min(1,(la*la+d*d-lb*lb)/(2*la*d))));
 const knee=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(pole,Math.sin(an)*la);
 rotTo(a,Bp.clone().sub(A),knee.sub(A));const B2=wp(b);rotTo(b,wp(c).sub(B2),target.clone().sub(B2))}

// ---------- gloves: cuffs on the wrists (built in the hand socket, aimed up the forearm), leather with a seam and grime toward the end
function cuffs(P,w){const bg=P.body.geometry,BP=bg.attributes.position,BNm=bg.attributes.normal,PF=bg.attributes.puff,BN=P.body.skeleton.bones,v=new T.Vector3();
 for(const sd of['l','r']){const sock=P.sock['lowerarm_'+sd],hw=wp(P.bones['hand_'+sd]),wr0=sock.worldToLocal(hw.clone()),dir=wr0.clone().negate().normalize();
 const G=w.gauntlet,L=G?.18:.065,NS=24,NT=6,q=Q().setFromUnitVectors(new T.Vector3(0,1,0),dir),ex=new T.Vector3(1,0,0).applyQuaternion(q),ez=new T.Vector3(0,0,1).applyQuaternion(q);
 // measure the padded sleeve under the cuff (bind pose), so the cuff fits over it whatever the arm's size
 const R=new Float32Array((NT+1)*NS).fill(.03),ai=BN.findIndex(b=>b.name==='lowerarm_'+sd),hi=BN.findIndex(b=>b.name==='hand_'+sd);
 for(let i=0;i<BP.count;i++){if(P.dom[i]!==ai&&P.dom[i]!==hi)continue;v.fromBufferAttribute(BP,i).addScaledVector(new T.Vector3().fromBufferAttribute(BNm,i),PF.getX(i)).sub(hw);
  const t=v.dot(dir)+.012;if(t<-.005||t>L+.01)continue;const rv=v.clone().addScaledVector(dir,-v.dot(dir)),an=Math.atan2(rv.dot(ex),rv.dot(ez)),r=rv.length();
  const ti=Math.max(0,Math.min(NT,Math.round(t/L*NT))),si=((Math.round((an/(2*Math.PI)+.5)*NS)%NS)+NS)%NS;for(const dt of[-1,0,1])for(const ds of[-1,0,1]){const tt=ti+dt,s2=(si+ds+NS)%NS;if(tt<0||tt>NT)continue;const k=tt*NS+s2;R[k]=Math.max(R[k],r)}}
 const geo=new T.CylinderGeometry(1,1,L,NS,NT,true),a=geo.attributes.position;
 for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j),an=Math.atan2(x,z),f=(y+L/2)/L,ti=Math.round(f*NT),si=((Math.round((an/(2*Math.PI)+.5)*NS)%NS)+NS)%NS;
  let r=R[ti*NS+si]*1.04+.004+(G?.016:.004)*f*f;r*=1+(G?.05:.02)*Math.sin(an*5+f*7)*Math.sin(f*Math.PI);a.setXYZ(j,x*r,y,z*r)}
 geo.translate(0,L/2-.012,0);geo.computeVertexNormals();
 const m=new T.MeshStandardMaterial({color:w.cuff||w.glove,map:S.tex.glDs,normalMap:S.tex.glN,normalScale:new T.Vector2(.8,.8),roughness:.72,side:T.DoubleSide});
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=clamp(1.+(dot(texture2D(map,vUv).rgb,vec3(.333))-.323)*4.,.65,1.3);').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=1.-.35*smoothstep(.55,1.,vUv.y)*(.6+.4*sin(vUv.x*40.))-.25*(1.-smoothstep(0.,.12,abs(vUv.y-.06)));')};
 const c=new T.Mesh(geo,m);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);c.position.copy(wr0);c.castShadow=true;sock.add(c)}}

// ---------- one person
function charAxis(P,x,y,z){return new T.Vector3(x,y,z).applyQuaternion(P.root.quaternion)}
async function makePerson(gltf,w,i){
 const root=T.SkeletonUtils.clone(gltf.scene),P={w,i,root,bones:{},sock:{},uTape:{value:.2},uVest:{value:0},uLP:{value:[0,1,2,3].map(()=>new T.Vector3())},uLC:{value:[0,1,2,3].map(()=>new T.Vector3())},
  ph:rr(0,6.28),br:rr(3.4,4.4),sw:rr(6,9),look:new T.Vector3(0,0,1),lookW:new T.Vector3(0,0,1),nextLook:rr(.5,2.5),E:0,nextPuff:rr(0,2)};
 root.traverse(o=>{if(o.isBone)P.bones[o.name]=o});root.updateMatrixWorld(true);
 for(const n of['Head','hand_r','hand_l','lowerarm_r','lowerarm_l']){const b=P.bones[n],s=new T.Object3D();s.quaternion.copy(wq(b).invert());b.add(s);P.sock[n]=s}
 root.updateMatrixWorld(true);
 dress(root,w,P);headgear(P,w);cuffs(P,w);mergeByMat(P.hg);for(const c of P.hg.children)if(c.isGroup)mergeByMat(c);
 root.scale.setScalar(w.scale||.96);scene.add(root);
 const pose=w.pose&&S.poses[w.pose];P.pose=pose;
 const clipName=pose?pose.clip:(w.clip||'Idle_Loop');P.act=sampler(P,S.clips[clipName]);P.t0=pose?pose.t:(w.t0||0);P.dur=S.clips[clipName].duration;
 if(pose){// offsets copied from the pose library: clip at its time, then per-bone turns
  P.off=Object.entries(pose.offsets).map(([n,q])=>[P.bones[n],new T.Quaternion(...q)]).filter(e=>e[0]);P.pel=new T.Vector3(...pose.pelvisLocal)}
 else{// gloved hands at rest: half the curled grip from the pose library, so fingers and thumb sit loosely closed
  const hw=S.poses.helper_wait_watch.offsets;P.curl=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],Q().slerp(new T.Quaternion(...q),.55)]).filter(e=>e[0])}
 if(w.pose==='griff_side_crouch'||w.pose==='griff_brace_two_hand'){// pose world: pipe along x, Griff's side +z. Site: pipe along z, Griff on the -x side facing the lane
  const p=pose.root.pos;root.position.set(-p[2],0,p[0]);root.rotation.y=(pose.root.yaw-90)*Math.PI/180}
 else if(w.loop){P.idleAct=sampler(P,S.clips.Idle_Loop);P.ws=rr(0,5);P.sp=walkSpeed(P)*(w.scale||.96);
  const pts=(DBG().includes('lineup')?[[2.4,0],[3,-.7],[3.6,0],[3,.7]].map(q=>[q[0],q[1]-3.6+i*1.45]):w.loop).map(q=>new T.Vector3(q[0],0,q[1]));P.path=new T.CatmullRomCurve3(pts,true,'centripetal');P.plen=P.path.getLength()}
 else{root.position.set(w.at[0],0,w.at[1]);root.rotation.y=w.ry}
 if(w.job&&window.PLAY)setupJob(P);
 if(DBG().includes('lineup')&&!w.loop){const z=-3.6+i*1.45;root.position.set(3,0,z);root.rotation.y=Math.PI/2+(i%2?.6:-.6)}
 root.updateMatrixWorld(true);
 // settle the base pose once, then pin the feet where they landed
 if(P.drv)jobFrame(P,0);else baseFrame(P,0);P.feet=['l','r'].map(s=>({th:P.bones['thigh_'+s],ca:P.bones['calf_'+s],ft:P.bones['foot_'+s]})).map(f=>Object.assign(f,{p:wp(f.ft),q:wq(f.ft)}));
 P.lookRest=new T.Vector3(0,0,1).applyQuaternion(wq(P.sock.Head)).applyQuaternion(P.root.quaternion.clone().invert());P.look.copy(P.lookRest);P.lookW.copy(P.lookRest);
 tools(P,w);
 return P}
// how fast the walk clip's planted foot slides back under him (so the walk over the ground matches it and the feet don't skate)
function walkSpeed(P){const c=S.clips.Walk_Loop,act=sampler(P,c),f=P.bones.foot_l,n=72,ys=[],zs=[];
 for(let k=0;k<=n;k++){sample(act,c.duration*k/n*.999,1);P.root.updateMatrixWorld(true);const p=P.root.worldToLocal(wp(f));ys.push(p.y);zs.push(p.z)}
 const ymin=Math.min(...ys),vs=[];for(let k=0;k<n;k++)if(ys[k]<ymin+.012&&ys[k+1]<ymin+.012)vs.push(-(zs[k+1]-zs[k])/(c.duration/n));
 vs.sort((a,b)=>a-b);const v=vs.length?vs[vs.length>>1]:1;P.walkV=v;return v>.3&&v<2.5?v:1}

// tools from the pose library, put in the hand once the pose is set (they then ride on the hand bone)
function tools(P,w){const pose=P.pose;if(!pose)return;
 for(const ts of pose.tools||[]){let g=null,at,x,y,z;
  if(ts.type==='stinger'){g=new T.Group();// rod tip at origin, rod runs +z back to the jaw, handle beyond
   const rod=addM(new T.CylinderGeometry(.0027,.0027,.22,6),std(0xb79a92,{roughness:.85}),0,0,.11,g);rod.rotation.x=Math.PI/2;
   addM(new T.SphereGeometry(.0034,8,6),std(0xff9a40,{emissive:0xffb070,emissiveIntensity:3}),0,0,0,g);// the glowing end of the rod
   addM(new T.BoxGeometry(.03,.026,.06),std(0xb8733f,{roughness:.35,metalness:.9}),0,0,.245,g);
   addM(new T.CylinderGeometry(.019,.021,.15,12),std(0x1b1c1e,{roughness:.6}),0,0,.35,g).rotation.x=Math.PI/2;
   const a=ts.at.clock/12*Math.PI*2,pw=new T.Vector3(0,.78+Math.cos(a)*.162,Math.sin(a)*.162),bw=new T.Vector3(...ts.back);
   at=new T.Vector3(-pw.z,pw.y,pw.x);z=new T.Vector3(-bw.z,bw.y,bw.x).normalize();const y0=new T.Vector3(0,1,0);x=new T.Vector3().crossVectors(y0,z).normalize();y=new T.Vector3().crossVectors(z,x)}
  else if(ts.type==='grinder'){g=new T.Group();// gearhead at origin, spindle +y, body +z, side handle +x
   addM(new T.CylinderGeometry(.089,.089,.006,28),std(0x3a3632,{roughness:.9}),0,-.05,0,g);
   addM(new T.CylinderGeometry(.1,.1,.004,20,1,false,Math.PI*.5,Math.PI),std(0x2b2d30,{metalness:.4,roughness:.5,side:T.DoubleSide}),0,-.035,0,g);
   addM(new T.BoxGeometry(.07,.07,.08),std(0x2a2b2d,{metalness:.5,roughness:.5}),0,0,0,g);
   addM(new T.CylinderGeometry(.042,.038,.3,14),std(0x4a4f55,{roughness:.6}),0,0,.19,g).rotation.x=Math.PI/2;
   addM(new T.CylinderGeometry(.006,.006,.6,5),std(0x111111,{roughness:.6}),0,-.25,.5,g).rotation.x=.9;// the cord
   const b=ts.at.body;at=P.root.position.clone().add(charAxis(P,b[0],b[1],b[2]));y=charAxis(P,...ts.up.char).normalize();z=charAxis(P,...ts.back.char);z.addScaledVector(y,-z.dot(y)).normalize();x=new T.Vector3().crossVectors(y,z)}
  if(!g)continue;g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));g.position.copy(at);scene.add(g);g.updateMatrixWorld(true);P.bones.hand_r.attach(g);
  if(ts.type==='stinger'){P.stinger=g;// the lead: from the handle down to the snow and away under the tarp (re-laid once the tip is on the arc)
   P.layLead=()=>{const e=g.localToWorld(new T.Vector3(0,0,.43)),c=new T.CatmullRomCurve3([e,e.clone().add(new T.Vector3(-.05,-.22,.08)),new T.Vector3(e.x-.25,.04,e.z+.35),new T.Vector3(-1.1,.03,1.0),new T.Vector3(-1.3,.03,1.7)]);
    if(P.lead){P.lead.geometry.dispose();P.lead.geometry=new T.TubeGeometry(c,30,.011,6)}else{P.lead=new T.Mesh(new T.TubeGeometry(c,30,.011,6),std(0x0e0e0e,{roughness:.45}));P.lead.castShadow=true;scene.add(P.lead)}};P.layLead()}}}
// keep the rod's tip in the puddle (the arc sits on top of the joint, parts/hoarding.js): reach the right arm so the tip lands there,
// with the rod tipped up a little so it clears the pipe; the hand keeps its grip
const _arc=new THREE.Vector3();
function onTheArc(P){const g=P.stinger;if(!g)return;const B=P.bones;
 if(typeof ARC_SPR!=='undefined'&&ARC_SPR[0])_arc.copy(ARC_SPR[0].position);else _arc.set(-.04,PY+.16,0);
 const target=_arc.clone().add(new T.Vector3(-.006,.004,0));
 for(let it=0;it<3;it++){const tip=g.localToWorld(new T.Vector3(0,0,0)),hand=wp(B.hand_r),hq=wq(B.hand_r);
  let q=Q();if(it===0){const rd=g.localToWorld(new T.Vector3(0,0,1)).sub(tip).normalize(),want=rd.clone();want.y=Math.max(want.y,.16);q.setFromUnitVectors(rd,want.normalize())}
  const off=tip.clone().sub(hand).applyQuaternion(q),ht=target.clone().sub(off);
  ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,ht);setWorldQ(B.hand_r,q.multiply(hq));
  if(g.localToWorld(new T.Vector3()).distanceTo(target)<.002)break}}

// clips are sampled straight onto the bones every frame (the mixer skips writes when a value hasn't changed, which would let the layers below pile up)
function sampler(P,clip){return clip.tracks.map(tr=>{const[n,prop]=tr.name.split('.'),o=P.bones[n];return o&&{o,q:prop==='quaternion',v:o[prop],ip:tr.createInterpolant()}}).filter(Boolean)}
const _q=new THREE.Quaternion(),_p=new THREE.Vector3();
function sample(list,t,w){if(w<=0)return;for(const s of list){const r=s.ip.evaluate(t);if(s.q){_q.fromArray(r);if(w>=1)s.v.copy(_q);else s.v.slerp(_q,w)}else{_p.fromArray(r);if(w>=1)s.v.copy(_p);else s.v.lerp(_p,w)}}}
// clip + pose offsets (+ a little of the clip's own idle movement around the pose time)
function baseFrame(P,t){const w=P.w;
 if(w.loop)return;
 let ct=P.t0;if(P.pose)ct=P.t0+Math.sin(t*.9+P.ph)*.12;else ct=(P.t0+t)%P.dur;
 sample(P.act,Math.max(0,Math.min(P.dur-.001,ct)),1);
 if(P.pose){P.bones.pelvis.position.copy(P.pel);for(const[b,q]of P.off)b.quaternion.multiply(q)}
 if(P.curl)for(const[b,q]of P.curl)b.quaternion.multiply(q);
 P.root.updateMatrixWorld(true)}

// ---------- the line-up crew (play page): play/crew_jobs.js steers them with P.go / P.place / P.setMode / P.reach / P.lookAt.
// Walking plays the walk clip at its own stride (so the feet plant), easing in and out; standing, crouching or talking, the feet pin
// where they landed. Sitting (the sideboom cab) parks the head at a point and lets the legs hang.
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
function setupJob(P){const c=S.clips,hand=()=>({t:new T.Vector3(),on:0,w:0});
 P.A={idle:sampler(P,c.Idle_Loop),walk:sampler(P,c.Walk_Loop),crouch:sampler(P,c.Crouch_Idle_Loop),talk:sampler(P,c.Idle_Talking_Loop)};P.A.sit=P.A.crouch;
 P.cd={idle:c.Idle_Loop.duration,walk:c.Walk_Loop.duration,crouch:c.Crouch_Idle_Loop.duration,talk:c.Idle_Talking_Loop.duration};P.cd.sit=P.cd.crouch;
 P.wsp=walkSpeed(P)*(P.w.scale||.96);
 const D=P.drv={path:[],ry:P.root.rotation.y,mode:P.w.mode||'idle',old:null,fade:1,wg:0,wt:rr(0,1),bt:{},moving:false,hands:{r:hand(),l:hand()},look:null,sitAt:null,sitFix:false,repin:false,spd:0};
 P.go=(pts,ry,o)=>{D.path=pts.map(q=>new T.Vector3(q[0],0,q[1]));if(ry!=null)D.ry=ry;D.strafe=!!(o&&o.strafe)};// strafe: short steps sideways, still facing ry
 P.place=(x,z,ry)=>{P.root.position.set(x,0,z);P.root.rotation.y=ry;D.ry=ry;D.path=[];D.wg=0;D.repin=true;D.sitFix=false};
 P.setMode=m=>{if(m!==D.mode){D.old=D.mode;D.mode=m;D.fade=0;D.sitFix=false}};
 P.reach=(sd,v)=>{const h=D.hands[sd];if(v){h.t.copy(v);h.on=1}else h.on=0};
 P.lookAt=v=>{D.look=v?v.clone():null;P.nextLook=0};
 P.sitAt=v=>{D.sitAt=v.clone();D.sitFix=false};
 P.lean=a=>{D.leanT=a};D.lean=0;D.leanT=0;P.drop=a=>{D.dropT=a};D.drop=0;D.dropT=0;// drop: sink the hips (a deeper squat; the pinned feet bend the knees)// bend forward at the waist (pushing on a pipe)
 P.busy=()=>D.path.length>0||D.wg>.05}
function jobFrame(P,dt){const D=P.drv,r=P.root;let tw=0,moved=0;
 if(D.path.length){const tg=D.path[0],dx=tg.x-r.position.x,dz=tg.z-r.position.z,d=Math.hypot(dx,dz),last=D.path.length===1;
  if(d<.03){D.path.shift()}
  else{const e=wrapA((D.strafe?D.ry:Math.atan2(dx,dz))-r.rotation.y),sharp=!D.strafe&&Math.abs(e)>1.1;r.rotation.y+=clampN(e,-dt*3.2,dt*3.2);
   tw=last?clampN(d/.35+.25,.3,1):1;if(sharp)tw=Math.min(tw,.45);if(D.strafe)tw*=.6;
   const st=Math.min(d,P.wsp*D.wg*(sharp?.25:1)*dt);r.position.x+=dx/d*st;r.position.z+=dz/d*st;moved=st}}// eases into the stride, slows into the last spot
 if(!D.path.length){const e=wrapA(D.ry-r.rotation.y);if(Math.abs(e)>.015){r.rotation.y+=clampN(e,-dt*2.2,dt*2.2);if(Math.abs(e)>.12)tw=Math.max(tw,.3)}}// turning on the spot shuffles the feet
 D.wg+=(tw-D.wg)*(1-Math.exp(-dt*(tw>D.wg?4:6)));if(!tw&&D.wg<.01)D.wg=0;
 // base stance (cross-faded when it changes), the walk on top by how much he's walking
 const md=D.mode,A=P.A;for(const k of[md,D.old])if(k)D.bt[k]=((D.bt[k]??rr(0,2))+dt)%P.cd[k];
 if(D.fade<1&&D.old){sample(A[D.old],D.bt[D.old],1);D.fade=Math.min(1,D.fade+dt/.6);sample(A[md],D.bt[md],sm(D.fade))}else sample(A[md],D.bt[md],1);
 if(D.wg>0){D.wt=(D.wt+(moved>0?moved/P.wsp:dt*.7))%P.cd.walk;sample(A.walk,D.wt,D.wg)}
 if(P.curl)for(const[b,q]of P.curl)b.quaternion.multiply(q);
 r.updateMatrixWorld(true);
 if(md==='sit'&&D.sitAt&&!D.sitFix&&D.fade>=1){r.position.add(D.sitAt.clone().sub(wp(P.sock.Head)));r.updateMatrixWorld(true);D.sitFix=true}
 // stopped (and settled into the stance): pin the feet where they are now
 const mv=D.wg>.01||D.fade<1||D.path.length>0;if((D.moving&&!mv)||D.repin){D.repin=false;for(const f of P.feet||[]){f.p=wp(f.ft);f.q=wq(f.ft)}}D.moving=mv}
// a hand to a point (eased on and off): the pipe, a clamp, a lever, the torch wand
function handsFrame(P){const D=P.drv,B=P.bones,k=1-Math.exp(-(P.dtl||.033)*5);
 // a far reach leans the body in first (audit 2: arms were locking straight): up to ~0.45 rad more, toward a target in front
 let want=0;const fw=charAxis(P,0,0,1);for(const sd of['r','l']){const h=D.hands[sd];if(!h.on)continue;const u=B['upperarm_'+sd],s0=wp(u),L=s0.distanceTo(wp(B['lowerarm_'+sd]))+wp(B['lowerarm_'+sd]).distanceTo(wp(B['hand_'+sd])),to=h.t.clone().sub(s0);
  if(to.dot(fw)>0)want=Math.max(want,clampN((to.length()/L-.85)*2.2,0,.45))}
 D.autoL=(D.autoL||0)+(want-(D.autoL||0))*k;
 D.lean+=(D.leanT-D.lean)*k;const ln=D.lean+D.autoL;if(Math.abs(ln)>.005){const ax=charAxis(P,1,0,0);rotW(B.spine_01,ax,ln*.55);rotW(B.spine_02,ax,ln*.45)}
 for(const sd of['r','l']){const h=D.hands[sd];h.w+=((h.on?1:0)-h.w)*k;if(h.w<.01){relax(P,sd);continue}
  ik2(B['upperarm_'+sd],B['lowerarm_'+sd],B['hand_'+sd],wp(B['hand_'+sd]).lerp(h.t,sm(h.w)))}}

// ---------- the walker: walks a long loop up the lane and back (no turning on the spot), at the clip's own stride so his feet plant
function walkFrame(P,dt,t){P.ws+=dt*P.sp;const u=(P.ws/P.plen)%1,pos=P.path.getPointAt(u),tg=P.path.getTangentAt(u);
 P.root.position.copy(pos);P.root.rotation.y=Math.atan2(tg.x,tg.z);
 sample(P.act,(P.ws/P.sp)%P.dur,1);if(P.curl)for(const[b,q]of P.curl)b.quaternion.multiply(q);
 // lean a touch into the bends
 const tg2=P.path.getTangentAt((u+.01)%1),turn=Math.atan2(tg.x*tg2.z-tg.z*tg2.x,tg.x*tg2.x+tg.z*tg2.z)/(P.plen*.01);
 P.root.rotation.z=0;P.root.updateMatrixWorld(true);rotW(P.bones.pelvis,charAxis(P,0,0,1),-Math.max(-.12,Math.min(.12,turn*.18)));P.walking=true}

// ---------- life on top of the base: weight shift with the feet pinned, breathing, cold shoulders, signals, head turns
// a hanging arm keeps a soft bend (audit 2: the idle clip hangs them dead straight): the hand comes up and forward a few cm
function relax(P,sd){const B=P.bones,u=B['upperarm_'+sd],l=B['lowerarm_'+sd],h=B['hand_'+sd];if(!u||!l||!h)return;
 const s=wp(u),e=wp(l),c=wp(h);if(e.clone().sub(s).angleTo(c.clone().sub(e))>.3)return;
 ik2(u,l,h,c.addScaledVector(charAxis(P,0,0,1),.05).add(new T.Vector3(0,.04,0)))}
function lifeFrame(P,t){const DB=DBG();if(DB.includes('nolife'))return;const B=P.bones,w=P.w,crouch=P.pose&&/crouch|brace/.test(P.w.pose);
 const ax=charAxis(P,1,0,0),az=charAxis(P,0,0,1);
 const still=!w.loop&&!(P.drv&&(P.drv.moving||P.drv.mode==='sit'));
 if(still&&!DB.includes('nosway')){
  // weight shift: pelvis slides over one foot and back, hips tip, the spine leans back over the feet
  const s=Math.sin(t*2*Math.PI/P.sw+P.ph),s2=Math.sin(t*2*Math.PI/(P.sw*1.7)+P.ph*2);
  const amp=crouch?.012:.028,pel=B.pelvis,wpel=wp(pel).addScaledVector(ax,s*amp).addScaledVector(az,(crouch?.012:.006)*s2).add(new T.Vector3(0,-Math.abs(s)*(crouch?0:.008),0));
  pel.position.copy(pel.parent.worldToLocal(wpel));pel.updateMatrixWorld(true);
  rotW(pel,az,-s*(crouch?.02:.06));rotW(B.spine_01,az,s*(crouch?.02:.05));rotW(B.spine_02,az,s*.02);
  if(crouch)rotW(pel,ax,s2*.02);
 }
 // breathing: chest rises, shoulders lift; hunched against the cold
 const bp=(t/P.br+P.ph/6.283)%1,b=Math.sin(bp*2*Math.PI);P.breath=bp;
 rotW(B.spine_02,ax,-.012*b);rotW(B.spine_03,ax,-.014*b);
 rotW(B.clavicle_l,az,-(.05+.015*b));rotW(B.clavicle_r,az,.05+.015*b);
 if(w.signal)signal(P,t);
 if(!DB.includes('nolook'))look(P,t);
 if(P.drv){const D=P.drv;D.drop+=(D.dropT-D.drop)*(1-Math.exp(-(P.dtl||.033)*4));if(D.drop>.002){const pel=B.pelvis,wpl=wp(pel);wpl.y-=D.drop;pel.position.copy(pel.parent.worldToLocal(wpl));pel.updateMatrixWorld(true)}}
 if(still&&!DB.includes('noik'))for(const f of P.feet){ik2(f.th,f.ca,f.ft,f.p);setWorldQ(f.ft,f.q)}
 if(P.drv)handsFrame(P);else if(!P.w.loop&&!P.pose&&!P.me){relax(P,'l');relax(P,'r')}
 if(P.stinger&&!DB.includes('noarc'))onTheArc(P)}

// spotter: right arm out, forearm up, finger circling (hoist), then arm down, look, repeat
function signal(P,t){const B=P.bones,ph=(t+3)%9,wgt=ph<5.5?sm(ph/.6)*sm((5.5-ph)/.6):0;P.signalling=wgt>.5;if(wgt<=0)return;
 const c=Math.cos(t*5.5),s=Math.sin(t*5.5);
 rotTo(B.upperarm_r,wp(B.lowerarm_r).sub(wp(B.upperarm_r)),charAxis(P,-.9,.32,.3),wgt);
 rotTo(B.lowerarm_r,wp(B.hand_r).sub(wp(B.lowerarm_r)),charAxis(P,.05+.09*c,1,.12+.09*s),wgt);
 rotTo(B.hand_r,wp(B.middle_01_r).sub(wp(B.hand_r)),charAxis(P,.02+.12*c,1,.15+.12*s),wgt);
 for(const[n,q]of P.fist||[])B[n].quaternion.slerp(B[n].quaternion.clone().multiply(q),wgt)}

// head: drifts between things worth looking at; split between neck and head
function lookTargets(P){const w=P.w,cp=cam.position.clone(),j=new T.Vector3(0,.8,0),sb=new T.Vector3(-3.5,3,SZ),pr=S.byId;
 if(P.drv&&P.drv.look)return[[P.drv.look,1]];
 if(P.drv&&!w.look)return[[new T.Vector3(0,PY,0),3],[cp,.5],[new T.Vector3(0,1.2,-6),1],[new T.Vector3(-3.9,2.6,SZ),.5]];
 switch(w.look){case'helper':return[[j,4],[cp,1.2],[new T.Vector3(6,1.4,-2),1],[new T.Vector3(0,1,-8),.8]];
  case'spotter':return[[sb,4],[new T.Vector3(0,1,SZ),2],[cp,.6],[new T.Vector3(0,1,0),.8]];
  case'talk1':return[[wp(pr.talk2.bones.Head),5],[new T.Vector3(0,1.5,0),1],[sb,.6]];
  case'talk2':return[[wp(pr.talk1.bones.Head),5],[cp,.5],[new T.Vector3(0,1,SZ),1]];
  default:return null}}
function look(P,t){const B=P.bones;
 if(t>=P.nextLook){P.nextLook=t+rr(1.8,4.8);const L=lookTargets(P);
  if(P.w.loop){P.lookW.set(rr(-.5,.5),rr(-.25,.05),1).normalize()}
  else if(P.pose&&/crouch|brace/.test(P.w.pose)){P.lookW.copy(P.lookRest).add(new T.Vector3(rr(-.06,.06),rr(-.04,.04),0)).normalize()}// welding: eyes stay on the puddle
  else if(L){let tot=L.reduce((a,e)=>a+e[1],0),r=rr(0,tot),pick=L[0][0];for(const e of L){r-=e[1];if(r<=0){pick=e[0];break}}
   const eye=wp(P.sock.Head);P.lookW.copy(pick).sub(eye).normalize().applyQuaternion(P.root.quaternion.clone().invert());
   const yaw=Math.atan2(P.lookW.x,P.lookW.z),pit=Math.asin(Math.max(-1,Math.min(1,P.lookW.y)));const cy=Math.max(-1.25,Math.min(1.25,yaw)),cpit=Math.max(-.5,Math.min(.4,pit));
   P.lookW.set(Math.sin(cy)*Math.cos(cpit),Math.sin(cpit),Math.cos(cy)*Math.cos(cpit))}}
 P.look.lerp(P.lookW,1-Math.exp(-(P.dtl||.033)*3.2)).normalize();
 const want=P.look.clone().applyQuaternion(P.root.quaternion);
 const fwd=()=>new T.Vector3(0,0,1).applyQuaternion(wq(P.sock.Head));
 rotTo(B.neck_01,fwd(),want.clone(),.4);rotTo(B.Head,fwd(),want.clone(),.85)}

// ---------- breath in the cold: a few soft puffs on each exhale, lit by whatever lamp is near
function puffTex(){return canvasTex(64,64,(g)=>{for(let k=0;k<7;k++){const x=32+rr(-9,9),y=32+rr(-9,9),r=rr(10,20),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)}},false)}
function spawnPuff(P){let s=S.puffs.find(p=>!p.visible);if(!s){s=new T.Sprite(new T.SpriteMaterial({map:S.tex.puff,transparent:true,depthWrite:false,fog:true}));scene.add(s);S.puffs.push(s)}
 const hs=P.sock.Head,pos=hs.localToWorld(new T.Vector3(0,.04,P.w.head==='hood'?.22:.2+(P.walking?.25:0))),fw=new T.Vector3(0,-.15,1).applyQuaternion(wq(hs)).normalize();
 s.visible=true;s.position.copy(pos);s.material.rotation=rr(0,6.28);s.userData={v:fw.multiplyScalar(rr(.22,.34)).add(new T.Vector3(.06,.1,0)),age:0,life:rr(1.6,2.4),E:P.E};}
function stepPuffs(dt){for(const s of S.puffs){if(!s.visible)continue;const u=s.userData;u.age+=dt;const f=u.age/u.life;if(f>=1){s.visible=false;continue}
 s.position.addScaledVector(u.v,dt);u.v.multiplyScalar(1-dt*.9);u.v.y+=dt*.05;s.scale.setScalar(.07+.42*Math.sqrt(f));
 const lv=Math.min(1,.18+u.E*.9);s.material.color.setRGB(.8*lv+.06,.82*lv+.065,.86*lv+.075);s.material.opacity=.6*Math.pow(Math.sin(Math.PI*Math.min(1,f*1.6)),.6)*(1-f)}}

// ---------- light near each man: the four lamps that reach him most drive the tape's retroreflection (in view space, per pixel),
// the overall level the tape's sheen toward the camera, the vest glow and how bright the breath is
function gatherLights(){S.lights=[];scene.traverse(o=>{if(o.isPointLight||o.isSpotLight)S.lights.push(o)})}
function lightAt(P){const c=wp(P.bones.spine_03);let E=0;const L=[];
 for(const l of S.lights){if(!l.visible||l.intensity<=0)continue;const lp=wp(l),d=lp.clone().sub(c),d2=Math.max(d.lengthSq(),.6);if(l.distance&&d2>l.distance*l.distance)continue;
  let k=1;if(l.isSpotLight){const ld=wp(l.target).sub(lp).normalize(),cs=-d.clone().normalize().dot(ld),co=Math.cos(l.angle);k=sm((cs-co)/Math.max(.02,(1-co)*(l.penumbra||.2)))}
  const e=l.intensity*k/d2;E+=e;if(e>0)L.push([e,l,k,lp])}
 L.sort((a,b)=>b[0]-a[0]);
 for(let i=0;i<4;i++){const u=P.uLP.value[i],cc=P.uLC.value[i];if(L[i]){u.copy(L[i][3]).applyMatrix4(cam.matrixWorldInverse);const l=L[i][1];cc.set(l.color.r,l.color.g,l.color.b).multiplyScalar(l.intensity*L[i][2])}else cc.set(0,0,0)}
 P.E=Math.min(1.5,E*.05);P.uTape.value=Math.min(.5,.015+E*.0045);P.uVest.value=Math.min(.35,E*.004)}

// ---------- the part
PARTS.crew=async function(){window.CREW_STAGE='start';if(!window.CREW_GLB)return;
 const TLc=new T.TextureLoader(),ld=(n,srgb)=>{const t=TLc.load('parts/tex/crew_'+n+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=T.sRGBEncoding;return t};
 S.tex.canD=ld('canvas_diff');S.tex.canN=ld('canvas_nor');S.tex.canN.repeat.set(7,7);S.tex.leaD=ld('leather_diff');S.tex.leaN=ld('leather_nor');S.tex.puff=puffTex();
 S.tex.glD=ld('glove_diff');S.tex.glDs=ld('glove_diff');S.tex.glDs.repeat.set(2,1);S.tex.glN=ld('glove_nor');S.tex.glN.repeat.set(2,1);
 S.tex.hoodD=ld('hood_diff',true);S.tex.hoodN=ld('hood_nor');
 const b64=atob(window.CREW_GLB),u8=new Uint8Array(b64.length);for(let i=0;i<b64.length;i++)u8[i]=b64.charCodeAt(i);const bin=u8.buffer;// a plain loop: much quicker on a phone than a callback per byte
 const[gltf,data]=await Promise.all([new Promise((res,rej)=>new T.GLTFLoader().parse(bin,'',res,rej)),CLIPS_P]);
 window.CREW_STAGE='loaded';for(const c of data.clips)S.clips[c.name]=T.AnimationClip.parse(c);S.poses=data.poses;
 S.byId={};for(const[i,w]of WHO.entries()){window.CREW_STAGE='person '+w.id;const P=await makePerson(gltf,w,i);S.people.push(P);S.byId[w.id]=P}
 // the spotter's fist for the hoist signal: the curled grip from the pose library, minus the pointing finger
 const fist=S.poses.helper_wait_watch.offsets;if(S.byId.spotter)S.byId.spotter.fist=Object.entries(fist).filter(([n])=>/_0[123]_r$/.test(n)&&!/index/.test(n)).map(([n,q])=>[n,new T.Quaternion(...q)]);
 if(DBG().includes('lineup')){const l=new T.PointLight(0xfff2e0,60,0,2);l.position.set(6.5,2.6,1.5);scene.add(l)}
 if(window.PLAY&&S.byId.helper)setupMe(S.byId.helper);
 gatherLights();window.CREW_S=S;window.CREW_DBG=()=>S.people.map(P=>P.w.id+' E='+P.E.toFixed(2)+' tape='+P.uTape.value.toFixed(2)+(P.walkV?' walkV='+P.walkV.toFixed(2):'')+(P.shellLoop!=null?' rim='+P.shellLoop:'')).join(' | ')};
// ---------- you (play mode): the helper's body walks where you steer it; idle and walk clips blended by speed; head hidden in first person
function setupMe(P){P.me=true;P.pose=null;P.off=null;
 for(const sd of['l','r'])for(const c of[...P.bones['hand_'+sd].children])if(c.isGroup)c.removeFromParent();// the crew pose's own tool (an old grinder) goes: your jobs hand you the real ones
P.walkA=sampler(P,S.clips.Walk_Loop);P.idleA=sampler(P,S.clips.Idle_Loop);
 P.wdur=S.clips.Walk_Loop.duration;P.idur=S.clips.Idle_Loop.duration;P.wsp=walkSpeed(P)*(P.w.scale||.96);P.wt=0;P.it=rr(0,3);
 const hw=S.poses.helper_wait_watch.offsets;P.curl=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],Q().slerp(new T.Quaternion(...q),.55)]).filter(e=>e[0]);
 P.crouchA=sampler(P,S.clips.Crouch_Idle_Loop);P.cdur=S.clips.Crouch_Idle_Loop.duration;P.ct=rr(0,2);
 P.grip=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],new T.Quaternion(...q)]).filter(e=>e[0]);// a full grip, for tool handles
 PLAY.me=P;PLAY.bodyFx={ik2,rotTo,setWorldQ,rotW,wp,wq,charAxis}}
function meFrame(P,dt){const m=PLAY.state;P.root.position.set(m.x,m.y,m.z);P.root.rotation.set(0,m.yaw+Math.PI,0);
 const tl=PLAY.tool&&PLAY.tool.body&&PLAY.tool.crouch!==false;// a job that puts you down on your hunkers, hands on a tool
 if(tl){P.ct=(P.ct+dt)%P.cdur;sample(P.crouchA,P.ct,1);for(const[b,q]of P.grip)b.quaternion.multiply(q)}
 else{P.it=(P.it+dt)%P.idur;sample(P.idleA,P.it,1);const g=Math.min(1,m.speed/1.1);P.wt=(P.wt+dt*Math.max(m.speed,.0001)/P.wsp*(g>0?1:0))%P.wdur;if(g>.01)sample(P.walkA,P.wt,g);
 for(const[b,q]of P.curl)b.quaternion.multiply(q)}
 // first-person jobs (audit 2): your body kneels right behind the camera, facing where you look, so your forearms come into view
 // from the lower corners onto the tool's handles, instead of reaching in from wherever you were standing
 // a job can stand you where the work is (audit 2: the helper steps round to the side he's grinding, so his arms don't cross the pipe end)
 const ba=PLAY.tool&&PLAY.tool.bodyAt&&PLAY.tool.bodyAt();if(ba){P.root.position.set(ba.x,P.root.position.y,ba.z);P.root.rotation.y=ba.yaw}
 const fp=PLAY.tool&&PLAY.tool.fpBody;
 if(fp){const d=cam.getWorldDirection(new T.Vector3());P.root.rotation.y=Math.atan2(d.x,d.z);P.root.updateMatrixWorld(true);
  const want=cam.localToWorld(new T.Vector3(0,-.1,-.1));P.root.position.add(want.sub(wp(P.bones.Head)))}/* head just under and ahead of the eye: shoulders below the view, arms long enough to reach the work */
 P.bones.Head.scale.setScalar(m.headHidden||fp?.001:1);P.root.updateMatrixWorld(true)}
let simT=0;
PARTS.stepCrew=function(dt){simT+=dt;const t=simT;cam.updateMatrixWorld();
 const arcK=typeof ARC_SPR!=='undefined'&&ARC_SPR[1]?ARC_SPR[1].material.color.b/4:0;
 for(const P of S.people){P.dtl=dt;if(P.me){meFrame(P,dt);lightAt(P);continue}if(P.w.loop)walkFrame(P,dt,t);else if(P.drv)jobFrame(P,dt);else baseFrame(P,t);lifeFrame(P,t);lightAt(P);
  if(P.lens)P.lens.emissiveIntensity=arcK*.3;
  if(P.lead&&!P.leadDone){P.layLead();P.leadDone=true}
  const bp=P.breath;if(P.lastB!=null&&P.lastB<.5&&bp>=.5){P.puffN=3;P.puffT=0}// exhale starts as the chest falls
  if(P.puffN>0){P.puffT-=dt;if(P.puffT<=0){spawnPuff(P);P.puffN--;P.puffT=.14}}P.lastB=bp}
 stepPuffs(dt)};
})();
