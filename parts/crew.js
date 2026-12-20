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
const ME_GRIFF=()=>!!(window.PLAY&&PLAY.welder&&PLAY.welder());// who's under your thumb: Griff in the welder role, the helper otherwise
const WHO=WHO_.concat(window.PLAY?JOB_:[]).filter(w=>!(window.PLAY&&w.id==='spotter')&&!(window.LOW_GFX&&/^(walker|talk1|talk2|rusty|tanner)$/.test(w.id)))
 .map(w=>w.id==='griff'&&window.GRIFF_WAIT?Object.assign({},w,{pose:null,clip:'Idle_Loop',t0:.9,at:GRIFF_WAIT.at,ry:GRIFF_WAIT.ry,look:'helper',job:1}):w)
 /* the welder role (Shad 12 Dec): you're Griff, and the helper's a crew hand the game runs, waiting by the joint he's prepped */
 .map(w=>w.id==='helper'&&ME_GRIFF()?Object.assign({},w,{pose:null,clip:'Idle_Loop',t0:.4,at:[.8,-1.05],ry:Math.atan2(.1-.8,1.05),look:null,job:1})/* on his own side of the joint, by the rod can: Griff's spot is the other side */:w);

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
 m.customProgramCacheKey=()=>'crew-v5';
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
    float leaT=clamp(1.+(dot(tri(tLeaD,vB,vBN,4.),vec3(.333))-.304)*3.6,.72,1.26),leaL=leaT;/* split leather, not fur (the grain was pushed three times too hard) */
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
     diffuseColor.rgb*=1.-.6*kG*gCr;// creases across the finger joints
     {float ax=abs(vB.x),fg=ss(.765,.80,ax),sd=abs(vBN.z);// between the fingers it's dark, with a raised seam down each side; three darts run back over the hand; the wrist bunches
      float gap=fg*ss(.55,.98,sd),seam=fg*exp(-pow((sd-.62)/.07,2.)),back=ss(.2,.7,vBN.y)*(1.-fg)*ss(.69,.715,ax);
      float dz=abs(fract((vB.z+.2)/.0225)-.5)*.0225,dart=back*exp(-pow(dz/.0011,2.)),wr=kG*(1.-ss(.70,.735,ax))*ss(.35,.8,sin(ax*720.+vn(vB*55.)*5.)*.5+.5);
      diffuseColor.rgb*=1.-kG*clamp(gap*.62+seam*.3+dart*.45+wr*.3,0.,.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.46,.43),kG*ss(.42,.78,vn(vB*38.)*.65+vn(vB*140.)*.35)*.6);}// grease and soot worked into the leather
     diffuseColor.rgb*=1.-kL*ss(.80,.88,vn(vB*210.))*ss(.45,.6,vn(vB*31.))*step(-.2,vBN.z)*.6;// spatter burns on the leathers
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
  else if(/hand|index|middle|ring|pinky|thumb/.test(n)){c=glv;p=(/hand/.test(n)?.0056:.0026)*(w.gauntlet?1.15:1);gl=1;/* thinner on the fingers: fatter, they ran together into a mitten */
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
    #ifndef LOOK_FLAT
    float damp=smoothstep(.82,1.,vFr);diffuseColor.rgb*=1.-.45*damp;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.87)*(.85+.3*nz),frost*.9);
    #endif
    /* (comic, LOOK_FLAT from parts/looks.js: no frost ring. Flattened, the ice crust and damp centre drew as a white ring round a dark open mouth, a caricature face; Shad 12 Dec) */`)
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
 if(w.head==='hood'){glasses(hg);pipelinerHood(P,w,hg);return}/* safety glasses under the hood, like every pipeliner */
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
// the shell off photos of real pipeliner hoods (15 Dec): up over the crown of the toque, back to the pivots, in a little at the lens, then scooped out round the chin
const HY=[.236,.228,.2,.16,.112,.062,.01,-.045,-.092,-.118],HZ=[-.03,.07,.122,.149,.159,.164,.176,.184,.168,.13],HW=[.001,.062,.103,.123,.129,.125,.117,.109,.095,.074],HB=[-.048,-.046,-.045,-.03,-.012,.004,.018,.034,.055,.072];
function hoodPt(s,v,off=0){const y=cr(v,HY),zf=cr(v,HZ),W=cr(v,HW),zb=cr(v,HB),th=s*Math.PI/2,c=Math.cos(th);
 let x=W*Math.sin(th),z=zb+(zf-zb)*Math.pow(Math.max(c,0),.62)+.003*Math.max(0,1-Math.abs(s)*3)*ss(.62,.8,v);// a soft ridge down the chin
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
// its finish: black fibreglass, dulled by weather, pale scratches, spatter burnt on round the lens and chin, rubbed grey at the edges
function hoodTex(){return canvasTex(512,512,(g,W,H)=>{g.fillStyle='#1b1a1a';g.fillRect(0,0,W,H);const r=Math.random;
 for(let i=0;i<5200;i++){const l=r()*13,a=r()*6.3,x=r()*W,y=r()*H;g.strokeStyle=r()<.5?`rgba(255,250,240,${r()*.03})`:`rgba(0,0,0,${r()*.12})`;g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}/* the glass strands under the paint */
 for(let i=0;i<44;i++){const x=r()*W,y=r()*H,R=24+r()*80,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,r()<.6?`rgba(120,110,98,${.03+r()*.08})`:`rgba(0,0,0,${.1+r()*.2})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}/* dust and soot */
 g.lineCap='round';for(let i=0;i<150;i++){const x=r()*W,y=r()*H,a=(r()-.5)*1.1+(r()<.25?1.5:0),l=5+r()*38;g.strokeStyle=`rgba(205,198,186,${.06+r()*.24})`;g.lineWidth=.5+r()*.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5+r()*4,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 for(let i=0;i<360;i++){const x=W*(.5+(r()+r()-1)*.42),y=H*(.42+r()*.5),q=.5+r()*1.7;g.fillStyle=r()<.6?`rgba(74,62,52,${.5+r()*.5})`:`rgba(150,140,128,${.3+r()*.4})`;g.beginPath();g.arc(x,y,q,0,7);g.fill()}/* spatter */
 for(let i=0;i<520;i++){const e=r()<.6,x=e?(r()<.5?r()*r()*3.5:W-r()*r()*3.5):r()*W,y=e?r()*H:H-r()*r()*14;g.fillStyle=`rgba(${128+r()*50|0},${120+r()*45|0},${106+r()*40|0},${.15+r()*.35})`;g.beginPath();g.ellipse(x,y,e?.2+r()*.5:.6+r()*1.6,.5+r()*2,0,0,7);g.fill()}})}
function pipelinerHood(P,w,hg){
 // toque (knit cap) on the balaclava, headgear band round it, crown strap over the top
 // (Shad 12 Dec: the toque sat over his eyes, so no skin showed and in the comic look his whole face read as dark skin; it now sits at the
 // brow, above the balaclava's eye opening, which spans .073 to .127 here)
 const cap=addM(new T.SphereGeometry(.112,26,12,0,Math.PI*2,0,Math.PI*.5),knitMat(w.cap,false,[6,2]),0,.128,-.012,hg);cap.scale.set(1,.85,1.12);
 const cuffG=new T.CylinderGeometry(.115,.114,.036,28,1,true);addM(cuffG,knitMat(w.cap,false,[6,1]),0,.146,-.012,hg).scale.set(1,1,1.11);
 const bm=std(0x161616,{roughness:.55});const band=addM(new T.TorusGeometry(.116,.006,6,36),bm,0,.128,-.008,hg);band.rotation.x=Math.PI/2;band.scale.set(1,1.11,1);
 const crown=addM(new T.TorusGeometry(.117,.005,6,24,Math.PI),bm,0,.12,.01,hg);crown.scale.set(1,.8,1);
 // the pivots: a big ridged knob each side, outside the shell, and the tightener at the back of the band
 const kp=[];for(let a=0;a<=48;a++){const r=.0165+(a%4<2?.0012:0),q=a/48*Math.PI*2;kp.push(new T.Vector2(Math.cos(q)*r,Math.sin(q)*r))}const kg=new T.ExtrudeGeometry(new T.Shape(kp),{depth:.011,bevelEnabled:true,bevelThickness:.002,bevelSize:.0015,bevelSegments:2}),km=std(0x1b1b1c,{roughness:.5,metalness:.05});
 for(const sd of[-1,1]){const k=addM(kg,km,sd*.132,.118,.018,hg);k.rotation.y=sd*Math.PI/2;const c=addM(new T.CylinderGeometry(.0062,.0062,.0018,14),std(0x9a9c9f,{roughness:.35,metalness:.8}),sd*.146,.118,.018,hg);c.rotation.z=Math.PI/2}
 const rk=addM(new T.CylinderGeometry(.017,.017,.014,20),km,0,.122,-.142,hg);rk.rotation.x=Math.PI/2;
 // the shell of the hood with its scuffed finish, on a hinge at the headgear's side knobs (P.hood: up when the arc's off, nodded down to strike)
 const hp=new T.Group();hp.position.set(0,.118,.018);hg.add(hp);const hs=new T.Group();hs.position.set(0,-.118,-.018);hp.add(hs);P.hoodG=hp;P.hoodA=1;P.hoodWant=1;
 const hm=new T.MeshStandardMaterial({color:0xffffff,map:hoodTex(),normalMap:S.tex.hoodN,normalScale:new T.Vector2(.16,.16),roughness:.4,metalness:.03,side:T.DoubleSide,envMapIntensity:1.05});
 const hood=new T.Mesh(patch(-1,1,0,1,0,40,34),hm);hood.castShadow=true;hs.add(hood);
 // the lens box: a moulded holder for a 2 x 4-1/4 lens that stands out from the shell, a flip front hinged on top with its tension knob
 const LB=new T.Group();LB.position.set(0,.094,.139);LB.rotation.x=-.06;hs.add(LB);const rr4=(w,h,r,o)=>{const a=w/2-r,b=h/2-r,P=Math.PI;o.absarc(a,b,r,0,P/2);o.absarc(-a,b,r,P/2,P);o.absarc(-a,-b,r,P,P*1.5);o.absarc(a,-b,r,P*1.5,P*2);o.closePath();return o};
 const lp=new T.MeshStandardMaterial({color:0x1a1a1b,roughness:.56,metalness:.04}),frame=(w,h,iw,ih,d,z,r=.006)=>{const o=rr4(w,h,r,new T.Shape());o.holes.push(rr4(iw,ih,.003,new T.Path()));return addM(new T.ExtrudeGeometry(o,{depth:d-.003,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelOffset:-.0015,bevelSegments:2,curveSegments:5}),lp,0,0,z,LB)};
 frame(.13,.07,.106,.05,.034,0);frame(.126,.066,.102,.045,.006,.0365,.005);
 addM(new T.CylinderGeometry(.0042,.0042,.122,12),lp,0,.0345,.036,LB).rotation.z=Math.PI/2;for(const sd of[-1,1]){const k=addM(new T.CylinderGeometry(.0068,.0068,.009,14),lp,sd*.0655,.0345,.036,LB);k.rotation.z=Math.PI/2}addM(new T.BoxGeometry(.03,.006,.006),lp,0,-.0345,.041,LB);
 const lt=canvasTex(64,32,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const gr=g.createRadialGradient(W*.42,H*.55,0,W*.42,H*.55,H*.5);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#9fe0b0');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)});
 const lensM=new T.MeshStandardMaterial({color:0x0a1610,roughness:.04,metalness:.85,emissive:0x40ff90,emissiveMap:lt,emissiveIntensity:0,envMapIntensity:2.2});
 {const l=new T.Mesh(new T.PlaneGeometry(.107,.05),lensM);l.position.z=.034;LB.add(l)}P.lens=lensM;
 // stickers: a flag on his left cheek, hazard stripe on the right, a round one up top
 if(window.TOPGUNN){const m=new T.Mesh(patch(-.4,.4,.2,.345,.0011,14,8),new T.MeshStandardMaterial({map:TOPGUNN.tex(256),color:0xd8d8d8,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2}));hs.add(m)}// Top Gunn, from Shad's photo of the real hood
 for(const[k,s0,s1,v0,v1]of[['leaf',.45,.71,.6,.69],['stripe',-.72,-.42,.74,.79],...(window.TOPGUNN?[]:[['round',-.12,.12,.12,.26]])]){
  const m=new T.Mesh(patch(s0,s1,v0,v1,.0009,8,6),new T.MeshStandardMaterial({map:stickerTex(k),transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-2}));hs.add(m)}
 // the bottom edge rolled, then the leather bib hanging back to the collar
 const edge=new T.CatmullRomCurve3(Array.from({length:17},(_,i)=>hoodPt(-1+i/8,1,0)));addM(new T.TubeGeometry(edge,40,.003,5),hm,0,0,0,hs);
 for(const sd of[-1,1])addM(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:20},(_,i)=>hoodPt(sd,i/19,0))),44,.0021,5),hm,0,0,0,hs);
 const bibPt=(s,v)=>{const a=hoodPt(s,.955,-.002),k=v*v;return new T.Vector3(a.x*(1+.1*v),a.y-.12*v-.01*Math.sin(s*9)*v,a.z-.06*k-.004*Math.sin(s*14+v*3))};
 const lm=new T.MeshStandardMaterial({color:0x6a4a2c,map:S.tex.leaD,normalMap:S.tex.leaN,roughness:.75,side:T.DoubleSide});
 const bib=new T.Mesh(patch(-1,1,0,1,0,24,6,(s,v)=>bibPt(s,v)),lm);bib.castShadow=true;hs.add(bib);
 /* hood up: the leather bib bunches up against the shell's edge instead of sticking out stiff */
 P.bibF=k=>{const g=bib.geometry,ps=g.attributes.position,l=1-.75*k;let n=0;for(let j=0;j<=6;j++)for(let i=0;i<=24;i++){const q=bibPt(-1+2*i/24,j/6*l);ps.setXYZ(n++,q.x,q.y,q.z)}ps.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()};P.bibF(1)}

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
const ARM_OUT=.45,SHRUG=.3,ARM_TW=1.48;
/* where the elbow should head while the hand is still on its way: the comfortable spot (upper arm rolled under 72 deg, elbow 10 cm
   clear of his belly and chest) nearest the hint, worked out for where the hand is going, not where it is (the window can close to 20 deg
   as the hand arrives, too late for the elbow to get round to it) */
function destPole(P,ub,lb,hb,dest,hint,h,now){const B=P.bones,A=wp(ub).add(h&&h.shO||new T.Vector3()),/* where the shoulder will be once lifted (last frame's lift) */E0=wp(lb),la=wp(ub).distanceTo(E0),l2=E0.distanceTo(wp(hb)),ch=wp(B.spine_03),pl=wp(B.pelvis),hd=wp(P.sock&&P.sock.Head||B.Head);
 /* fine for a hand at H: the elbow spot p (round the shoulder-to-hand line) leaves the upper arm rolled under 85 deg, the elbow clear of his body and the forearm clear of his face */
 /* how far an elbow spot is from fine (0 = fine): roll past the limit (rad), plus 10x the cm short of each gap (12 cm: at 9.5 it sat on the edge and dipped inside as the hand landed) */
 const cost=(H0,TW=ARM_TW,BD=.12)=>{const dir=H0.clone().sub(A);let dl=dir.length();if(dl<1e-4)return null;dir.normalize();dl=Math.min(dl,(la+l2)*.985);const an=Math.acos(clampN((la*la+dl*dl-l2*l2)/(2*la*dl),-1,1)),H=A.clone().addScaledVector(dir,dl),fl=Math.min(.16,hd.distanceTo(H)-.01);
  return p=>{const q=p.clone();q.addScaledVector(dir,-q.dot(dir));if(q.lengthSq()<1e-6)return 9;q.normalize();const E2=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(q,Math.sin(an)*la),u2=E2.clone().sub(A).normalize();
   return Math.max(0,Math.abs(armTwist(ub,u2,new T.Vector3().crossVectors(u2,H.clone().sub(E2))))-TW)+10*Math.max(0,BD-segD(E2,pl,ch))+10*Math.max(0,fl-segD(hd,E2,H))}},
  fit=H0=>{const c=cost(H0);return c&&(p=>c(p)<=0)};/* (no nearer his face than the hand itself is) */
 const fD=fit(now&&now.distanceTo(dest)>(h&&h.arm?.4:.25)?now:dest)/* a forearm hold lines up from 40 cm: the arm's straighter there, its elbow on a smaller circle that passes clear of his belly */,fN=now?fit(now):null,/* the destination only counts on the final approach (25 cm: lining up for it from further off swung the elbow through rolls that weren't fine on the way; inside 12 cm it was too late, the way round boxed in) */ax=(now||dest).clone().sub(A).normalize(),p0=(h&&h.pole?h.pole:hint).clone();/* searched from where the elbow is: from the hint it flipped side to side */p0.addScaledVector(ax,-p0.dot(ax));if(!fD||p0.lengthSq()<1e-6)return hint;p0.normalize();
 /* the elbow only travels through spots that are fine now (each way round, up to the first that isn't, and a step short of it: the edge
    of the fine spots moves as the hand does). Of those that also suit where the hand is going, the one nearest the hint (his elbow out to
    the side and down): nearest to where it was, it stayed folded across his chest whenever it had once gone there. Else it stays put, fine,
    until the way opens. Only if where it is isn't fine now does it look everywhere */
 const cN=now?cost(now):null,c0=cN?cN(p0):0,here=c0<=0,hn=hint.clone();hn.addScaledVector(ax,-hn.dot(ax));const hl=hn.lengthSq()>1e-6;if(hl)hn.normalize();
 const at=k=>p0.clone().applyAxisAngle(ax,k*Math.PI/24),cand=[[0,p0,c0]];
 /* each way round, through fine spots only (a step short of the first that isn't); if where it is isn't fine, through spots no worse
    than here: dropping the rule there sent it the short way through his own belly */
 for(const sg of[1,-1]){const run=[];for(let j=1;j<=24;j++){const p=at(sg*j),cp=cN?cN(p):0;if(cp<=0||!here&&cp<=c0+1e-3){run.push([sg*j,p,cp]);continue}if(here)run.pop();break}cand.push(...run)}
 let best=null,bd=9,bk=0;const dh=p=>hl?p.angleTo(hn):0;for(const[k,p,cp]of cand){if(cp>0||!fD(p))continue;const d=dh(p)+Math.abs(k)*1e-3;if(d<bd){bd=d;best=p;bk=k}}
 if(best&&here&&fD(p0)&&dh(p0)<=bd+.15){best=p0;bk=0}/* close enough already: no creeping */
 let alt=here?p0:null,ak=99;if(!alt)for(const[k,p,cp]of cand)if(cp<=0&&Math.abs(k)<ak){alt=p;ak=Math.abs(k)}
 /* no comfortable way to a spot that suits where the hand's going: one inside the hard limits (95 deg roll, 9 cm), briefly through the
    band between, rather than boxed in at full roll once the hand lands */
 if(!best&&now){const cH=cost(now,1.658,.09);if(cH&&cH(p0)<=0)for(const sg of[1,-1])for(let j=1;j<=24;j++){const p=at(sg*j);if(cH(p)>0)break;if(fD(p)&&(!best||j<Math.abs(bk))){best=p;bk=sg*j;break}}}
 if(h){h.dpk=best?bk*7.5:alt?'now':'none';h.dsoft=0}if(best)return best;
 /* boxed in (kneeling at 3:40 with the hand on the wrist, the good side is cut off by his body one way and a past-limit roll the other):
    the quickest swing to the nearest good spot, started as soon as it's seen (inside 25 cm, the arm still bent with room to pass). A quick swing past his belly beats seconds held at a 100 deg roll */
 if(now){let q=null,qk=99;for(let k=-24;k<=24;k++){const p=at(k);if(fD(p)&&Math.abs(k)<qk){q=p;qk=Math.abs(k)}}if(q){if(h){h.dpk='swing'+qk*7.5;h.esc=1}return q}}
 if(alt)return alt;
 /* nothing fine within reach: the least bad spot it can get to without passing anything worse (or stay) */
 let lo=p0,lc=c0,lk=0;for(const[k,p,cp]of cand)if(cp<lc-1e-4||Math.abs(cp-lc)<=1e-4&&Math.abs(k)<Math.abs(lk)){lc=cp;lo=p;lk=k}if(h){h.dpk='down'+lk;h.dsoft=1}return lo}
const EH_F=.6,EH_O=.7,EH_D=.4;/* a free hand's elbow hint: forward, out to the side, down */
const segD=(p,a,b)=>{const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(ab)/(ab.lengthSq()||1)));return a.clone().addScaledVector(ab,t).distanceTo(p)};
// how far the upper arm is turned on its own axis (radians, signed), measured from the arm hanging at the side with the elbow crease
// forward (the way a shoulder's turning range is defined): u = upper arm direction, n = the bend's hinge (u x forearm)
function armTwist(a,u,n){const d=a.userData,cq=wq(d.chest),up=d.cUp.clone().applyQuaternion(cq),fw=d.cFw.clone().applyQuaternion(cq),uN=up.negate(),h=new T.Vector3().crossVectors(uN,fw);
 /* measured from hanging at the side (the hinge carried down -> arm). That breaks down as the arm nears overhead in his chest's frame
    (bent over at the hips, reaching forward, it gets there): within 37 deg of it a 5 deg move swung it 200 deg. So from 53 deg in it blends
    to the turn from the arm raised forward (carried forward -> arm), which is sound there; the two agree for an arm straight forward */
 const m=n.clone().addScaledVector(u,-n.dot(u));if(m.lengthSq()<1e-8)return 0;const c=-u.dot(uN),wF=Math.max(0,Math.min(1,(c-.6)/.25)),wf=wF*wF*(3-2*wF);
 const tw=(from)=>{if(u.dot(from)<-.999)return null;const r=h.clone().applyQuaternion(Q().setFromUnitVectors(from,u));r.addScaledVector(u,-r.dot(u));if(r.lengthSq()<1e-8)return null;return Math.atan2(u.dot(new T.Vector3().crossVectors(r,m)),r.dot(m))};
 const tD=wf<1?tw(uN):null,tF=wf>0?tw(fw):null;if(tD==null)return tF??0;if(tF==null)return tD;let dd=tF-tD;dd=Math.atan2(Math.sin(dd),Math.cos(dd));return tD+dd*wf}
let _tB=null;function ik2(a,b,c,target,elbow,st){_tB=null;const arm=/^upperarm/.test(a.name);
 if(arm&&!(st&&st.ns)&&a.parent&&/^clavicle/.test(a.parent.name)){const cl=a.parent,A0=wp(a),la0=A0.distanceTo(wp(b))+wp(b).distanceTo(wp(c)),r=target.distanceTo(A0)/la0;
  if(r>.86){const Cp=wp(cl),f0=A0.clone().sub(Cp),t0=target.clone().sub(Cp),ang=f0.angleTo(t0);
   /* a target behind the collarbone's line (across the chest) makes this turn's axis flip about: the shrug fades out there */
   const fb=Math.max(0,Math.min(1,(2.97-ang)/.35))*(st&&st.w!=null?sm(Math.min(1,st.w)):1);/* faded in and out with the hold: all at once, taking hold swung the whole arm 11 cm in a frame */if(ang>1e-3&&fb>0)rotTo(cl,f0,t0,Math.min(1,fb*SHRUG*Math.min(1,(r-.86)/.14)/ang))}}
 const A=wp(a),Bp=wp(b),C=wp(c),la=A.distanceTo(Bp),lb=Bp.distanceTo(C);
 // a real elbow stops folding at about 145 deg (a knee, kneeling, about 160): a target closer than that is left just out of reach;
 // and an arm never locks dead straight (a soft bend of ~20 deg stays; the lean makes up the last centimetre)
 const at=target.clone().sub(A),mf=arm?2.53:2.8,d=Math.max(Math.min(at.length(),(la+lb)*(arm?.985:.999)),Math.sqrt(la*la+lb*lb-2*la*lb*Math.cos(Math.PI-mf))),dir=at.normalize();
 target=A.clone().addScaledVector(dir,d);
 let pole=!arm&&elbow?elbow.clone():Bp.clone().sub(A);
 if(arm){const sp=a.parent&&a.parent.parent?wp(a.parent.parent):null,out=sp?A.clone().sub(sp):new T.Vector3();out.y=0;
  const p2=elbow?elbow.clone():new T.Vector3(0,-1,0).addScaledVector(out.lengthSq()>1e-8?out.normalize():out,ARM_OUT);
  p2.addScaledVector(dir,-p2.dot(dir));if(p2.lengthSq()>1e-4)pole=p2}
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-8)return;pole.normalize();
 const an=Math.acos(Math.max(-1,Math.min(1,(la*la+d*d-lb*lb)/(2*la*d))));
 // a shoulder turns the upper arm only so far (about 85 deg in or out from hanging at the side): if this elbow spot would need more,
 // swing the elbow round the shoulder-to-hand line, nearest first, until it doesn't
 if(arm&&a.userData.cUp&&an>.004){const tryP=p=>{const E=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(p,Math.sin(an)*la),u=E.clone().sub(A).normalize();
   /* an elbow spot inside his own belly or chest (within 11 cm of the pelvis-to-chest line) counts as too far as well */
   return Math.abs(armTwist(a,u,new T.Vector3().crossVectors(u,target.clone().sub(E))))+(st&&(st.arm||!st.dir)&&segD(E,pl0,ch0)<.095?9:0)};
  const ch0=wp(a.userData.chest),pl0=a.userData.pelvis?wp(a.userData.pelvis):ch0.clone().add(new T.Vector3(0,-.45,0));
  _tB=p=>segD(A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(p,Math.sin(an)*la),pl0,ch0);/* the elbow's gap from his body at a spot */
  /* holding his other forearm (often at full stretch, where the elbow spot mostly sets how far the upper arm rolls) it looks for
     a comfortable roll first, under 60 deg, before settling for anything under the limit */
  /* the preferred spot if it's fine; if not, the elbow stays where it is if that's fine, else goes to the nearest fine spot from where it
     is now (searching from the preferred spot instead swung it up to 2 rad at a time, through his own belly) */
  const fh=st&&(st.arm||!st.dir),v0=tryP(pole);
  if(fh&&st.dsoft){st.dsoft=0}/* the look-ahead's downhill step stands */
  else if(!fh){if(v0>ARM_TW){let best=pole,bv=1e9;for(const k of[1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,8,-8,10,-10,12]){const p=pole.clone().applyAxisAngle(dir,k*.26),v=tryP(p);if(v<=ARM_TW){best=p;break}if(v<bv){bv=v;best=p}}pole=best}}/* a tool grip (the stinger): as it was in step 2 */
  else if(v0>ARM_TW){const lim=ARM_TW;let base=pole,vb=v0;if(st.pole){const c=st.pole.clone();c.addScaledVector(dir,-c.dot(dir));if(c.lengthSq()>1e-4){c.normalize();const vc=tryP(c);if(vc<=lim||vc<vb){base=c;vb=vc}}}
   if(vb<=lim)pole=base;else{let best=base,bv=vb;for(let i=1;i<48;i++){const k=(i%2?1:-1)*Math.ceil(i/2),p=base.clone().applyAxisAngle(dir,k*.13),v=tryP(p);/* 7.5 deg steps: a fine window can be 10 deg wide */if(v<=lim){best=p;bv=-1;break}if(v<bv){bv=v;best=p}}pole=best}}}
 // with a state (a hand the driver holds on a target), the elbow turns round the shoulder-to-hand line at most POLE_W rad/s: the
 // shoulder-twist search above can pick a new side in one frame, and the forearm used to flip up to 35 cm (pose check, 2026-12-11)
 if(st&&!st.pole){const c0=Bp.clone().sub(A);c0.addScaledVector(dir,-c0.dot(dir));if(c0.lengthSq()>1e-6)st.pole=c0.normalize()}/* taking hold: the elbow starts where it is and turns from there (it jumped 12 cm to the chosen spot) */
 if(st&&!(st.arm||!st.dir)){if(st.pole){const ang=st.pole.angleTo(pole),mx=POLE_W*(st.dt||.033);if(ang>mx){const p3=st.pole.clone().lerp(pole,mx/ang);p3.addScaledVector(dir,-p3.dot(dir));if(p3.lengthSq()>1e-8)pole=p3.normalize()}}st.pole=pole.clone()}/* the stinger hand: as in step 2 */
 else if(st){if(st.pole){const c=st.pole.clone();c.addScaledVector(dir,-c.dot(dir));if(c.lengthSq()>1e-6){c.normalize();const ang=Math.atan2(dir.dot(new T.Vector3().crossVectors(c,pole)),c.dot(pole)),mx=Math.min(st.arm?4.2:POLE_W,.75/Math.max(.05,Math.sin(an)*la))*(st.dt||.033);/* the elbow itself moves .75 m/s at most: a bent arm's elbow is on a wide circle, and at a fixed 4.2-5 rad/s it covered 6 cm in a long frame */if(Math.abs(ang)>mx)pole=c.clone().applyAxisAngle(dir,Math.sign(ang)*mx);
   /* never through his own body: the look-ahead plans the way before the shoulder lifts (over 86% reach), so the real elbow came off
      its forecast and cut 3 cm from his belly. Walked again here in 3.75 deg steps on the real arm: clear, it stops short of the first
      spot in him; already in him (the hand landing), it only moves the way that opens the gap (the planned way went 6 cm to 3 first) */
   if(_tB){const b0=_tB(c),tot=Math.atan2(dir.dot(new T.Vector3().crossVectors(c,pole)),c.dot(pole));
    if(b0>=.095&&!st.esc){const n=Math.max(1,Math.ceil(Math.abs(tot)/.065));let last=c;for(let i=1;i<=n;i++){const q=c.clone().applyAxisAngle(dir,tot*i/n);if(_tB(q)<.095)break;last=q}pole=last}
    else if(Math.abs(tot)>1e-4&&!st.esc){const q2=c.clone().applyAxisAngle(dir,-Math.sign(tot)*mx),b1=_tB(pole),b2=_tB(q2);pole=b1>=b0-.002?pole:b2>b0?q2:c}}}}if(st)st.esc=0;st.pole=pole.clone()}/* turned round the shoulder-to-hand line at POLE_W, not blended across (which crawled over big angles) */
 const knee=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(pole,Math.sin(an)*la);
 rotTo(a,Bp.clone().sub(A),knee.clone().sub(A));
 // a real elbow or knee only folds one way: turn the upper arm (thigh) on its own axis until its built-in hinge (see hinges()) lies
 // square to the bend, so the forearm (shin) folds the way the joint does, never sideways or backwards against the crease
 const hg=a.userData.hinge;if(hg){const ax=knee.clone().sub(A).normalize(),want=new T.Vector3().crossVectors(ax,target.clone().sub(knee));
  if(want.lengthSq()>1e-6){const hw=hg.clone().applyQuaternion(wq(a));hw.addScaledVector(ax,-hw.dot(ax));want.addScaledVector(ax,-want.dot(ax));
   if(hw.lengthSq()>1e-8&&want.lengthSq()>1e-8){const tw=Math.atan2(ax.dot(new T.Vector3().crossVectors(hw,want)),hw.dot(want));setWorldQ(a,Q().setFromAxisAngle(ax,tw).multiply(wq(a)))}}}
 const B2=wp(b);rotTo(b,wp(c).sub(B2),target.clone().sub(B2))}
// each arm's and leg's hinge, from the rig's own rest pose (its bind pose): elbows fold the forearm forward, knees fold the shin back.
// Stored on the upper arm / thigh bone in its own frame, for ik2's twist.
function hinges(P){const sk=P.body&&P.body.skeleton;if(!sk)return;const bq={},bp={};
 sk.bones.forEach((b,i)=>{const p=new T.Vector3(),q=Q(),s=new T.Vector3();new T.Matrix4().copy(sk.boneInverses[i]).invert().decompose(p,q,s);bq[b.name]=q;bp[b.name]=p});
 if(!bp.Head||!bp.pelvis||!bp.ball_l||!bp.foot_l)return;const up=bp.Head.clone().sub(bp.pelvis).normalize(),fw=bp.ball_l.clone().sub(bp.foot_l);if(bp.ball_r&&bp.foot_r)fw.add(bp.ball_r.clone().sub(bp.foot_r));fw.addScaledVector(up,-fw.dot(up)).normalize();
 for(const[a,b,f]of[['upperarm_l','lowerarm_l',1],['upperarm_r','lowerarm_r',1],['thigh_l','calf_l',-1],['thigh_r','calf_r',-1]]){if(!bp[a]||!bp[b]||!P.bones[a])continue;
  const u=bp[b].clone().sub(bp[a]).normalize(),ud=P.bones[a].userData;ud.hinge=new T.Vector3().crossVectors(u,fw.clone().multiplyScalar(f)).normalize().applyQuaternion(bq[a].clone().invert());
  if(f>0&&bq.spine_03){const ci=bq.spine_03.clone().invert();ud.chest=P.bones.spine_03;ud.pelvis=P.bones.pelvis;ud.cUp=up.clone().applyQuaternion(ci);ud.cFw=fw.clone().applyQuaternion(ci)}}
 if(bq.spine_03){const ci=bq.spine_03.clone().invert();P.faceN=fw.clone().applyQuaternion(ci);P.upN=up.clone().applyQuaternion(ci)}}

// ---------- gloves: cuffs on the wrists (built in the hand socket, aimed up the forearm), leather with a seam and grime toward the end
function cuffs(P,w){const bg=P.body.geometry,BP=bg.attributes.position,BNm=bg.attributes.normal,PF=bg.attributes.puff,BN=P.body.skeleton.bones,v=new T.Vector3();
 for(const sd of['l','r']){const sock=P.sock['lowerarm_'+sd],hw=wp(P.bones['hand_'+sd]),wr0=sock.worldToLocal(hw.clone()),dir=wr0.clone().negate().normalize();
 const G=w.gauntlet,L=G?.18:.065,NS=24,NT=6,q=Q().setFromUnitVectors(new T.Vector3(0,1,0),dir),ex=new T.Vector3(1,0,0).applyQuaternion(q),ez=new T.Vector3(0,0,1).applyQuaternion(q);
 // measure the padded sleeve under the cuff (bind pose), so the cuff fits over it whatever the arm's size
 const R=new Float32Array((NT+1)*NS).fill(.03),ai=BN.findIndex(b=>b.name==='lowerarm_'+sd),hi=BN.findIndex(b=>b.name==='hand_'+sd);
 for(let i=0;i<BP.count;i++){if(P.dom[i]!==ai&&P.dom[i]!==hi)continue;v.fromBufferAttribute(BP,i).addScaledVector(new T.Vector3().fromBufferAttribute(BNm,i),PF.getX(i)).sub(hw);
  const t=v.dot(dir)+.012;if(t<-.005||t>L+.01)continue;const rv=v.clone().addScaledVector(dir,-v.dot(dir)),an=Math.atan2(rv.dot(ex),rv.dot(ez)),r=rv.length();
  const ti=Math.max(0,Math.min(NT,Math.round(t/L*NT))),si=((Math.round((an/(2*Math.PI)+.5)*NS)%NS)+NS)%NS;for(const dt of[-1,0,1])for(const ds of[-1,0,1]){const tt=ti+dt,s2=(si+ds+NS)%NS;if(tt<0||tt>NT)continue;const k=tt*NS+s2;R[k]=Math.max(R[k],r)}}
 for(let n=0;n<3;n++)for(let t=0;t<=NT;t++){const o=R.slice(t*NS,t*NS+NS);for(let k=0;k<NS;k++)R[t*NS+k]=Math.max(o[k]*.96,(o[(k+NS-1)%NS]+2*o[k]+o[(k+1)%NS])/4)}/* a round cuff, not a lumpy box */
 const geo=new T.CylinderGeometry(1,1,L,NS,NT,true),a=geo.attributes.position;
 for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j),an=Math.atan2(x,z),f=(y+L/2)/L,ti=Math.round(f*NT),si=((Math.round((an/(2*Math.PI)+.5)*NS)%NS)+NS)%NS;
  let r=R[ti*NS+si]*1.04+.004+(G?.016:.004)*f*f;r*=1+(G?.035:.02)*Math.sin(an*5+f*7)*Math.sin(f*Math.PI);r*=1-.17*Math.pow(1-Math.min(1,f/.3),2);/* drawn in where it's sewn to the hand */a.setXYZ(j,x*r,y,z*r)}
 geo.translate(0,L/2-.012,0);geo.computeVertexNormals();
 const m=new T.MeshStandardMaterial({color:w.cuff||w.glove,map:S.tex.glDs,normalMap:S.tex.glN,normalScale:new T.Vector2(.8,.8),roughness:.72,side:T.DoubleSide});
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=clamp(1.+(dot(texture2D(map,vUv).rgb,vec3(.333))-.323)*4.,.65,1.3);').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=1.-.35*smoothstep(.55,1.,vUv.y)*(.6+.4*sin(vUv.x*40.))-.4*(1.-smoothstep(0.,.035,abs(vUv.y-.10)))-.45*(1.-smoothstep(0.,.02,abs(vUv.y-.93)))*step(.25,fract(vUv.x*46.));')};
 const c=new T.Mesh(geo,m);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);c.position.copy(wr0);c.castShadow=true;sock.add(c)}}

// ---------- one person
function charAxis(P,x,y,z){return new T.Vector3(x,y,z).applyQuaternion(P.root.quaternion)}
async function makePerson(gltf,w,i){
 const root=T.SkeletonUtils.clone(gltf.scene),P={w,i,root,bones:{},sock:{},uTape:{value:.2},uVest:{value:0},uLP:{value:[0,1,2,3].map(()=>new T.Vector3())},uLC:{value:[0,1,2,3].map(()=>new T.Vector3())},
  ph:rr(0,6.28),br:rr(3.4,4.4),sw:rr(6,9),look:new T.Vector3(0,0,1),lookW:new T.Vector3(0,0,1),nextLook:rr(.5,2.5),E:0,nextPuff:rr(0,2)};
 root.traverse(o=>{if(o.isBone)P.bones[o.name]=o});root.updateMatrixWorld(true);
 for(const n of['Head','hand_r','hand_l','lowerarm_r','lowerarm_l']){const b=P.bones[n],s=new T.Object3D();s.quaternion.copy(wq(b).invert());b.add(s);P.sock[n]=s}
 root.updateMatrixWorld(true);
 dress(root,w,P);hinges(P);headgear(P,w);cuffs(P,w);mergeByMat(P.hg);for(const c of P.hg.children)if(c.isGroup)mergeByMat(c);
 root.scale.setScalar(w.scale||.96);scene.add(root);
 const pose=w.pose&&S.poses[w.pose];P.pose=pose;
 const clipName=pose?pose.clip:(w.clip||'Idle_Loop');P.act=sampler(P,S.clips[clipName]);P.t0=pose?pose.t:(w.t0||0);P.dur=S.clips[clipName].duration;
 if(pose){// offsets copied from the pose library: clip at its time, then per-bone turns
  P.off=Object.entries(pose.offsets).map(([n,q])=>[P.bones[n],new T.Quaternion(...q)]).filter(e=>e[0]);P.pel=new T.Vector3(...pose.pelvisLocal)}
 else{// gloved hands at rest: half the curled grip from the pose library, so fingers and thumb sit loosely closed
  const hw=S.poses.helper_wait_watch.offsets;P.curl=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],Q().slerp(new T.Quaternion(...q),.55)]).filter(e=>e[0]);
  /* the crew's empty hands: loose, each finger a little different (they stood about in clenched fists) */P.loose=P.curl.map(([b,q],k)=>[b,q.clone().invert(),/thumb/.test(b.name)?.35:.62+.12*Math.sin(k*2.3+i)])}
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
   if(window.TOOLS&&TOOLS.stinger)addM(TOOLS.stinger(),std(0xffffff,{vertexColors:true,roughness:.55,metalness:.3}),0,0,.23,g);else{
   addM(new T.BoxGeometry(.03,.026,.06),std(0xb8733f,{roughness:.35,metalness:.9}),0,0,.245,g);
   addM(new T.CylinderGeometry(.019,.021,.15,12),std(0x1b1c1e,{roughness:.6}),0,0,.35,g).rotation.x=Math.PI/2}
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
  ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,ht);setWorldQ(B.hand_r,q.multiply(hq));P._stHt=ht;
  if(g.localToWorld(new T.Vector3()).distanceTo(target)<.002)break}
 // a long reach with the stinger leans him in from the hips next frame, instead of locking the arm straight (anatomy check)
 if(P._stHt){const s0=wp(B.upperarm_r),L=s0.distanceTo(wp(B.lowerarm_r))+wp(B.lowerarm_r).distanceTo(wp(B.hand_r));P.stR=clampN((P._stHt.distanceTo(s0)/L-.85)*2.2,0,.45)}}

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
function setupJob(P){const c=S.clips,hand=()=>({t:new T.Vector3(),s:null,on:0,w:0,dir:null,flat:null,arm:null,r:0,pole:null,fa:null,dt:.033});
 P.A={idle:sampler(P,c.Idle_Loop),walk:sampler(P,c.Walk_Loop),crouch:sampler(P,c.Crouch_Idle_Loop),talk:sampler(P,c.Idle_Talking_Loop)};P.A.sit=P.A.crouch;P.A.kneel=P.A.crouch;
 P.cd={idle:c.Idle_Loop.duration,walk:c.Walk_Loop.duration,crouch:c.Crouch_Idle_Loop.duration,talk:c.Idle_Talking_Loop.duration};P.cd.sit=P.cd.crouch;P.cd.kneel=P.cd.crouch;
 P.wsp=walkSpeed(P)*(P.w.scale||.96);
 const D=P.drv={path:[],ry:P.root.rotation.y,mode:P.w.mode||'idle',old:null,fade:1,wg:0,wt:rr(0,1),bt:{},moving:false,hands:{r:hand(),l:hand()},look:null,sitAt:null,sitFix:false,repin:false,spd:0};
 P.go=(pts,ry,o)=>{D.path=pts.map(q=>new T.Vector3(q[0],0,q[1]));if(ry!=null)D.ry=ry;D.strafe=!!(o&&o.strafe)};// strafe: short steps sideways, still facing ry
 /* over a pipe lying along z at x=0 (Shad's Q6, no fade): o={x0,x1,z,back,T}: from x0 to x1 at z, side-on to it; see overFrame.
    P.overing() while it runs */
 P.over=o=>{D.path=[];D.wg=0;D.repin=true;D.ov=Object.assign({t:0,T:3},o)};P.overing=()=>!!D.ov;
 P.place=(x,z,ry)=>{P.root.position.set(x,0,z);P.root.rotation.y=ry;D.ry=ry;D.path=[];D.wg=0;D.repin=true;D.sitFix=false};
 P.setMode=(m,ft)=>{if(m!==D.mode){D.old=D.mode;D.mode=m;D.fade=0;D.fadeT=ft||.6;D.sitFix=false}};/* ft: how long the change blends, s */
 P.reach=(sd,v,o)=>{const h=D.hands[sd];h.k=o&&o.k||0;h.v=o&&o.v||0;h.tight=!!(o&&o.tight);/* o.tight: the target's already smoothed (a stinger he's carrying): track it at the speed cap, no extra easing to lag behind *//* o.k: how fast the hand takes hold or lets go (per s, default 5); o.v: glide speed, m/s */if(v){h.t.copy(v);h.on=1;h.bone=null;h.dir=o&&o.dir?(h.dir||new T.Vector3()).copy(o.dir).normalize():null;h.flat=o&&o.flat?(h.flat||new T.Vector3()).copy(o.flat).normalize():null;h.r=o&&o.r||0;h.arm=null}else if(o&&o.arm){h.on=1;h.arm=o.arm;h.f=o.f;h.flat=null;h.r=.015;/* palm onto the sleeve (at .025 it sat 3.5 cm off kneeling) */h.bone=null;if(!h.dir)h.dir=new T.Vector3();armHold(P,sd,h)}else if(o&&o.bone){/* o.bone: rest flat on that bone's joint (a knee: 'calf_l'), lifted o.up m, following it */h.on=1;h.arm=null;h.dir=null;h.r=0;h.bone=o.bone;h.bone2=o.to||null;h.bf=o.f||0;h.bup=o.up||.06;h.flat=(h.flat||new T.Vector3()).set(0,1,0);boneRest(P,h)}else{h.on=0;h.dir=null;h.flat=null;h.arm=null;h.bone=null}};/* o.arm: 'r' = hold that forearm just behind the wrist *//* o.dir: a grip on a handle running that way (pinky to index) */
 P.lookAt=v=>{D.look=v?v.clone():null;P.nextLook=0};P.gazeAt=v=>{if(v){D.gaze=(D.gaze||new T.Vector3()).copy(v)}else{D.gaze=null;D.gw=null}};
 P.sitAt=v=>{D.sitAt=v.clone();D.sitFix=false};
 P.hood=(up,o)=>{P.hoodWant=up?1:0;if(!up&&o&&o.nod&&P.nodT==null&&(P.hoodA??1)>.5)P.nodT=0};/* hood up (1) or down (0); {nod:1} nods it down */
 P.lean=a=>{D.leanT=a};P.twist=sd=>{/* tests: the upper arm's turn on its own axis now (deg), and the best any elbow spot could do for this hand */const B=P.bones,ub=B['upperarm_'+sd],A=wp(ub),E=wp(B['lowerarm_'+sd]),H=wp(B['hand_'+sd]),u=E.clone().sub(A).normalize(),now=armTwist(ub,u,new T.Vector3().crossVectors(u,H.clone().sub(E)));
 const dir=H.clone().sub(A),dl=dir.length();dir.normalize();const la=A.distanceTo(E),lb=E.distanceTo(H),an=Math.acos(Math.max(-1,Math.min(1,(la*la+dl*dl-lb*lb)/(2*la*dl))));let best=1e9,bk=0;const p0=new T.Vector3(0,-1,0);p0.addScaledVector(dir,-p0.dot(dir)).normalize();
 for(let k=0;k<36;k++){const p=p0.clone().applyAxisAngle(dir,k*Math.PI/18),E2=A.clone().addScaledVector(dir,Math.cos(an)*la).addScaledVector(p,Math.sin(an)*la),u2=E2.clone().sub(A).normalize(),v=Math.abs(armTwist(ub,u2,new T.Vector3().crossVectors(u2,H.clone().sub(E2))));if(v<best){best=v;bk=k}const sdv=A.clone().sub(wp(B.spine_03)),eo=E2.clone().sub(A);sdv.y=0;eo.y=0;(P._tl||(P._tl=[]))[k]=[k*10,Math.round(v*57.3),Math.round(segD(E2,wp(B.pelvis),wp(B.spine_03))*100),eo.length()>.06?+eo.normalize().dot(sdv.normalize()).toFixed(1):'-',Math.round(segD(wp(P.sock&&P.sock.Head||B.Head),E2,H)*100)]}
 return{now:Math.round(now*57.3),best:Math.round(best*57.3),bestAt:bk*10,reach:+(dl/(la+lb)).toFixed(2),body:Math.round(segD(E,wp(B.pelvis),wp(B.spine_03))*100)}};P.ready=sd=>{const h=D.hands[sd];return h.on&&h.w>.95&&(h.err??1)<.02&&(h.perr??0)<.008&&(D.lset??0)<.05};/* that hand on its hold and the body settled */P.autoMax=a=>{D.autoMaxF=a};D.lean=0;D.leanT=0;P.drop=a=>{D.dropT=a};D.drop=0;D.dropT=0;// drop: sink the hips (a deeper squat; the pinned feet bend the knees)// bend forward at the waist (pushing on a pipe)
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
 if(D.fade<1&&D.old){sample(A[D.old],D.bt[D.old],1);D.fade=Math.min(1,D.fade+dt/(D.fadeT||.6));sample(A[md],D.bt[md],sm(D.fade))}else sample(A[md],D.bt[md],1);
 if(D.wg>0){D.wt=(D.wt+(moved>0?moved/P.wsp:dt*.7))%P.cd.walk;sample(A.walk,D.wt,D.wg)}
 if(P.curl)for(const[b,q]of P.curl)b.quaternion.multiply(q);
 loosen(P,D.hands.l.on||D.hands.r.on||md!=='idle'?0:1);{const fr=!D.hands.l.on&&!D.hands.r.on&&D.hands.l.w<.02&&D.hands.r.w<.02&&md==='idle'&&!P.stinger&&D.fade>=1?1:0;/* eases in and out, so letting go mid-step never jerks him */P.sk=(P.sk||0)+clampN(fr-(P.sk||0),-dt*2.2,dt*1.4);if(P.sk>.01&&D.wg>.01)stroll(P,sm(P.sk)*sm(D.wg))}
 r.updateMatrixWorld(true);
 if(md==='sit'&&D.sitAt&&!D.sitFix&&D.fade>=1){r.position.add(D.sitAt.clone().sub(wp(P.sock.Head)));r.updateMatrixWorld(true);D.sitFix=true}
 // stopped (and settled into the stance): pin the feet where they are now
 const mv=D.wg>.01||D.path.length>0;/* a stance change on the spot keeps the feet planted (the hips dropped while they were free: feet in the snow) */if((D.moving&&!mv)||D.repin){D.repin=false;for(const f of P.feet||[]){f.p=wp(f.ft);f.q=wq(f.ft)}}D.moving=mv
 if(D.ov)overFrame(P,dt)}
/* the crossing: his feet are planted targets moved along arcs over the steel (the leg solver bends the knees), the root carries his hips
   across and a little up (sat on the pipe for a moment), he leans onto his hands; his left hand on the top here, his right is on the
   stinger, which the weld lays on the pipe under it */
function overFrame(P,dt){const D=P.drv,o=D.ov,r=P.root;
 /* side-on to the pipe, facing along it (his swinging leg goes back away from the joint, o.back = +1/-1 along z); the leg on the pipe's
    side goes first, swung back and up over the top like getting on a bike, he sits across it a moment, then the other leg the same way */
 if(!o.f0){o.X=Math.sign(o.x1-o.x0);o.ry=o.back>0?Math.PI:0;o.near=-Math.cos(o.ry)*o.X>0?1:0;/* 0 his left on the pipe's side, 1 his right */
  o.f0=P.feet.map(f=>f.p.clone());o.q0=P.feet.map(f=>f.q.clone());o.f1=o.f0.map(p=>new T.Vector3(p.x+o.x1-o.x0,p.y,p.z));o.top=(typeof PY!=='undefined'?PY+PR:.82)}
 o.t+=dt;const c=Math.min(1,o.t/o.T),bz=o.back,x=o.x0*(1-ss(.1,.36,c))+o.x1*ss(.55,.9,c);
 /* his hips: over the middle of the pipe while the first leg goes over (it comes down the far side with him sat astride, legs either
    side of the steel, not across it), then on over as the second leg follows; up a little while they're over the top */
 r.position.set(x,(o.up??.1)*sm(Math.max(0,Math.min(1,(.3-Math.abs(x))/.15))),o.z);r.rotation.y=o.ry;D.ry=o.ry;
 r.updateMatrixWorld(true);
 /* each leg a pendulum from his hip, swung back long and straight to just over hip height (any bend drops the knee into the steel: a
    leg swung back points its knee down), carried across over the top, and down on the far side; eased out of and into its planted spot */
 const swing=(i,a,b)=>{const e=ss(a,b,c),f=P.feet[i],sn=Math.sin(Math.PI*e),ex=ss(.3,.72,e),th=1.5*sn/* up to 86 deg: the boot clears the top of an 8-inch pipe by about 15 cm (at 98 deg it was kicked out higher than his hip, like a dive) */,hp=wp(f.th),L=.82;
  const pend=new T.Vector3(o.f0[i].x+(o.f1[i].x-o.f0[i].x)*ex,hp.y-L*Math.cos(th),hp.z+bz*L*Math.sin(th));
  f.p.copy(e<.5?o.f0[i]:o.f1[i]).lerp(pend,sm(Math.min(1,2*sn)));f.q.copy(o.q0[i]);f.pole=e>0&&e<1?new T.Vector3(0,-.3,-bz):null;return sn};
 const b1=swing(o.near,.04,.46),b2=swing(1-o.near,.52,.94);
 P.lean(.12+.3*Math.max(b1,b2));/* he tips forward as each leg goes up behind him (at .57 rad he lay along the pipe, head out over whatever was ahead of him) */
 /* the hand on the pipe's side on the top, a little ahead of him, till he's over (the other hand keeps what it has) */
 const nh=o.near?'r':'l';if(c<.84){P.reach(nh,new T.Vector3(0,o.top+.012,o.z-bz*.2),{flat:new T.Vector3(0,1,0),k:5,v:1.2});o.hand=1}else if(o.hand){o.hand=0;P.reach(nh,null,{k:5})}/* let go while the second leg lands, so it's back at his side before he turns to walk (later, it was pulled across his belly) */
 r.updateMatrixWorld(true);
 if(c>=1){D.ov=null;r.position.y=0;D.repin=true;P.lean(0);for(const f of P.feet)f.pole=null}}
// a hand to a point (eased on and off): the pipe, a clamp, a lever, the torch wand
// eyes on the work (audit 2, Shad: "he should always be looking at the weld"): after the body and arms are posed, the upper
// chest, neck and head turn the face straight at P.drv.gaze, within what a neck can do measured from the chest (not the feet),
// so bent over the top he looks down at the puddle and under the pipe he tips his head right back to look up at it
const _gz=new THREE.Vector3(),_gc=new THREE.Quaternion(),_gq=new THREE.Quaternion(),_gq2=new THREE.Quaternion();
const _ep=new THREE.Vector3(),_eq=new THREE.Quaternion(),_es=new THREE.Vector3(),eyeW=P=>{P.sock.Head.matrixWorld.decompose(_ep,_eq,_es);return new T.Vector3(0,.07,.09).applyQuaternion(_eq).add(_ep)};/* his eyes, whatever the head's scale (the welder role through the hood shrinks it out of the lens: there localToWorld put his eyes at the base of his skull and his face aimed from there sat up to 10 deg off its full-size line: the hood trim learned the wrong lean from it, his hood 19 cm off the arc at 7 o'clock) */
/* looking up from under a bowed body (kneeling at the bottom of the pipe, 18 Dec night) a neck alone can't tip back far enough, and his hood
   faced the snow: he arches his upper back first, up to P.archMax rad (none unless a job sets it: weld.js's parked DUCK pose uses .6), eased in and out. D.archT is set by gaze() from how far past .8 rad the
   neck would have to tip; with no gaze it eases back to nothing */
function arch(P){const D=P.drv,B=P.bones,dt=P.dtl||.033,t=D.gaze?(D.archT||0):0;D.arch=(D.arch||0)+capV((t-(D.arch||0))*(1-Math.exp(-dt*4)),.5*dt);
 if(D.arch>.002&&B.spine_02&&B.spine_03){const ax=charAxis(P,1,0,0);rotW(B.spine_02,ax,-D.arch*.45);rotW(B.spine_03,ax,-D.arch*.55);P.root.updateMatrixWorld(true)}}
function gaze(P){const D=P.drv,B=P.bones;arch(P);const eye=eyeW(P);
 _gz.copy(D.gaze).sub(eye);if(_gz.lengthSq()<1e-4)return;_gz.normalize();
 // clamp in the chest's frame: up to ~70 deg up, ~80 down, ~75 each side
 _gc.copy(wq(B.spine_03));const l=_gz.clone().applyQuaternion(_gc.clone().invert());
 const fw=new T.Vector3(0,0,1).applyQuaternion(wq(P.sock.Head)).applyQuaternion(_gc.clone().invert());// the chest-frame axes the face uses
 let yaw=Math.atan2(l.x,l.z),pit=Math.asin(Math.max(-1,Math.min(1,l.y)));
 const fN=P.faceN||fw,y0=Math.atan2(fN.x,fN.z),p0=Math.asin(Math.max(-1,Math.min(1,fN.y)));
 D.archT=clampN((D.arch||0)+pit-p0-.8,0,P.archMax??0);
 // a neck turns about 75 deg each way, bends the chin down about 70 and tips back about 60, measured from looking straight ahead
 const dy=Math.max(-1.15,Math.min(1.15,wrapA(yaw-y0))),dp=Math.max(-1.1,Math.min(P.neckUp??.95,pit-p0));/* P.neckUp: weld.js's parked DUCK pose takes 1 rad, just inside the neck limit's 1.05 */
 const want=new T.Vector3(Math.sin(y0+dy)*Math.cos(p0+dp),Math.sin(p0+dp),Math.cos(y0+dy)*Math.cos(p0+dp)).applyQuaternion(_gc);
 /* eased, and capped at 2.5 rad/s: a new thing to look at turns his head, it doesn't whip it round */
 if(!D.gw)D.gw=want.clone();else{const dt=P.dtl||.033,ang=D.gw.angleTo(want);if(ang>1e-4){const st=Math.min(ang*(1-Math.exp(-dt*8)),2.5*dt);_gq.setFromUnitVectors(D.gw,want);_gq2.identity().slerp(_gq,st/ang);D.gw.applyQuaternion(_gq2).normalize()}}
 const fwd=()=>new T.Vector3(0,0,1).applyQuaternion(wq(P.sock.Head));
 rotTo(B.spine_03,fwd(),D.gw.clone(),.15);rotTo(B.neck_01,fwd(),D.gw.clone(),.5);rotTo(B.Head,fwd(),D.gw.clone(),1);
 // turning the head moved the eyes: one more small correction from where they are now (head only, at most ~20 deg)
 const e2=eyeW(P),d2=D.gaze.clone().sub(e2).normalize(),f2=fwd(),a2=f2.angleTo(d2);
 if(a2>.01)rotTo(B.Head,f2,d2,Math.min(1,.12/a2))}
function leanFrame(P){const D=P.drv,B=P.bones,k=1-Math.exp(-(P.dtl||.033)*3);/* pose fix: 5/s straightened him up in a lurch at every stop */
 // a person bends over a pipe at the hips with a fairly flat back, not by curling the spine (anatomy check: the back curled up to
 // ~75 deg past standing and the head sank under the shoulders)
 const bend=a=>{if(Math.abs(a)>.005){const ax=charAxis(P,1,0,0);rotW(B.pelvis,ax,a*.5);rotW(B.thigh_l,ax,-a*.5);rotW(B.thigh_r,ax,-a*.5);rotW(B.spine_01,ax,a*.3);rotW(B.spine_02,ax,a*.2);P.root.updateMatrixWorld(true)}};
 D.lean+=capV((D.leanT-D.lean)*k,.9*(P.dtl||.033));bend(D.lean);/* eased, and never faster than .9 rad/s */
 // a far reach leans the body in further (audit 2: arms were locking straight): up to ~0.45 rad more, toward a target in front, measured
 // from where the job's own lean has already put the shoulder (pose fix: measured from upright, it bent him double over every weld)
 let want=0;const fw=charAxis(P,0,0,1);for(const sd of['r','l']){const h=D.hands[sd];if(!h.on)continue;const u=B['upperarm_'+sd],s0=wp(u),L=s0.distanceTo(wp(B['lowerarm_'+sd]))+wp(B['lowerarm_'+sd]).distanceTo(wp(B['hand_'+sd])),to=h.t.clone().sub(s0);
  if(to.dot(fw)>0)want=Math.max(want,clampN((to.length()/L-.85)*2.2,0,.45))}
 if(P.stinger&&P.stR)want=Math.max(want,P.stR);
 want=Math.min(want,D.autoMaxF??.45);D.autoMaxF=null;/* a job can hold it lower this frame (crouched or kneeling, the clip is already bent over) */
 D.autoL=(D.autoL||0)+capV((want-(D.autoL||0))*k,.9*(P.dtl||.033));bend(D.autoL);D.lset=Math.abs(want-D.autoL)+Math.abs(D.leanT-D.lean)}
// last word on the head (anatomy check): whatever turned it (idle looks, the gaze, the animation), the head stays inside what a neck
// can do measured from the chest: turn 72 deg each way, chin down 69, tip back 60, tilt 31
const _nq=new THREE.Quaternion(),_nm=new THREE.Matrix4();
// the hood on its hinge: drops in .18 s (the nod throws it), lifts in .3 s; up, it rides forward and up off his toque the way the
// headgear's ratchet holds it. The nod: his head pitches forward and back in .32 s as the hood drops
const HOOD_UP=1.28,HOOD_LY=.05,HOOD_LZ=.012;
function hoodFrame(P){const dt=P.dtl||.033;
 if(P.hoodG){let a=P.hoodA??1;const w=P.hoodWant??1;a+=Math.max(-dt/.18,Math.min(dt/.3,w-a));P.hoodA=a;const e=sm(a);
  P.hoodG.rotation.x=-e*HOOD_UP;P.hoodG.position.set(0,.118+e*HOOD_LY,.018+e*HOOD_LZ);if(P.bibF&&Math.abs(e-(P._bibE??-1))>.03){P._bibE=e;P.bibF(e)}}
 if(P.nodT!=null){P.nodT+=dt;const t=P.nodT/.32;if(t>=1)P.nodT=null;else if(P.bones.Head){rotW(P.bones.Head,charAxis(P,1,0,0),.3*Math.sin(Math.PI*t));P.root.updateMatrixWorld(true)}}}
function neckLimit(P){const B=P.bones;if(!P.faceN||!P.upN||!B.Head||!B.spine_03||!P.sock.Head)return;const cq=wq(B.spine_03),ci=cq.clone().invert(),sq=wq(P.sock.Head);
 const f=new T.Vector3(0,0,1).applyQuaternion(sq).applyQuaternion(ci),u=new T.Vector3(0,1,0).applyQuaternion(sq).applyQuaternion(ci),fN=P.faceN,uN=P.upN,rN=new T.Vector3().crossVectors(uN,fN).normalize();
 const yaw=Math.atan2(f.dot(rN),f.dot(fN)),pit=Math.asin(clampN(f.dot(uN),-1,1)),y2=clampN(yaw,-1.25,1.25),p2=clampN(pit,-1.2,1.05),moved=y2!==yaw||p2!==pit;
 const f2=moved?fN.clone().multiplyScalar(Math.cos(y2)*Math.cos(p2)).addScaledVector(rN,Math.sin(y2)*Math.cos(p2)).addScaledVector(uN,Math.sin(p2)).normalize():f.clone();
 const u0=uN.clone().addScaledVector(f2,-uN.dot(f2));if(u0.lengthSq()<1e-6)return;u0.normalize();
 const uc=u.clone().addScaledVector(f2,-u.dot(f2));if(uc.lengthSq()<1e-8)return;uc.normalize();
 const roll=Math.atan2(f2.dot(new T.Vector3().crossVectors(u0,uc)),u0.dot(uc)),r2=clampN(roll,-.55,.55);if(!moved&&r2===roll)return;
 const u2=u0.applyAxisAngle(f2,r2);_nm.makeBasis(new T.Vector3().crossVectors(u2,f2),u2,f2);_nq.setFromRotationMatrix(_nm);
 setWorldQ(B.Head,cq.multiply(_nq).multiply(P.sock.Head.quaternion.clone().invert()))}
// the hands a job holds on targets. A new target is glided to (at most HAND_V m/s), never jumped to. A grip (reach with o.dir) puts the
// palm on the handle, not the wrist: the handle runs across the palm, index side toward o.dir, the fingers square to it, and the hand
// turns to match, at most WRIST_MAX off the forearm's own line (no backwards, twisted or broken-looking wrists).
const HAND_V=1.0,POLE_W=3,WRIST_MAX=.96,GRIP_F=.06,GRIP_N=.025;
function gripFrame(sd,K,fa){const F=fa.clone().addScaledVector(K,-fa.dot(K));if(F.lengthSq()<1e-6)F.set(0,-1,0).addScaledVector(K,-K.y);F.normalize();
 return{F,N:(sd==='r'?new T.Vector3().crossVectors(K,F):new T.Vector3().crossVectors(F,K)).normalize()}}/* the palm side (this rig: fingers and thumb curl toward K x F on the right hand) */
function gripHand(P,sd,K,ref,Fx){const B=P.bones,hb=B['hand_'+sd],m=B['middle_01_'+sd],ix=B['index_01_'+sd],pk=B['pinky_01_'+sd];if(!m||!ix||!pk)return;
 const qh=wq(hb),qi=qh.clone().invert(),H=wp(hb),Fl=wp(m).sub(H).applyQuaternion(qi).normalize(),Kl=wp(ix).sub(wp(pk)).applyQuaternion(qi);Kl.addScaledVector(Fl,-Kl.dot(Fl));if(Kl.lengthSq()<1e-8)return;Kl.normalize();
 const fa=H.clone().sub(wp(B['lowerarm_'+sd])).normalize(),fp=fa.clone().addScaledVector(K,-fa.dot(K)),F=Fx||gripFrame(sd,K,fp.lengthSq()>.25?fa:ref).F,K2=K.clone().addScaledVector(F,-K.dot(F)).normalize();
 const ml=new T.Matrix4().makeBasis(Fl,Kl,new T.Vector3().crossVectors(Fl,Kl)),mw=new T.Matrix4().makeBasis(F,K2,new T.Vector3().crossVectors(F,K2));
 const qd=Q().setFromRotationMatrix(mw).multiply(Q().setFromRotationMatrix(ml).invert()),a=qh.angleTo(qd);if(a>WRIST_MAX)qd.copy(qh).slerp(qd,WRIST_MAX/a);setWorldQ(hb,qd)}
// one knee down (pose fix, Shad's Q3: "one knee down on a piece of cardboard for the bottom"): the hips at about knee-to-hip height, the right
// thigh down to a knee on the ground (P.kneelY: the cardboard's top) a little ahead of the hip, the shin back along the ground, toes dug in
const KNEEL_HIP=.4,capV=(v,m)=>Math.max(-m,Math.min(m,v));
function kneelLeg(P,k){const B=P.bones,f=P.feet&&P.feet[1];if(!f||!B.thigh_r||!B.calf_r||!B.foot_r)return;const H=wp(B.thigh_r),C=wp(B.calf_r),Ft=wp(B.foot_r),Lt=H.distanceTo(C),Ls=C.distanceTo(Ft);
 const fw=charAxis(P,0,0,1).setY(0).normalize(),up=new T.Vector3(0,1,0),ky=(P.kneelY??.012)+.035,b=Math.min(Lt*.98,H.y-ky),a=Math.sqrt(Math.max(0,Lt*Lt-b*b));
 const K=new T.Vector3(H.x,ky,H.z).addScaledVector(fw,a),be=Math.asin(Math.min(.9,.035/Ls)),Fw=K.clone().addScaledVector(fw,-Math.cos(be)*Ls).addScaledVector(up,Math.sin(be)*Ls);
 ik2(B.thigh_r,B.calf_r,B.foot_r,f.p.clone().lerp(Fw,k));
 /* the foot: toes down into the ground behind him, the heel up */const ax=charAxis(P,1,0,0),q0=wq(B.foot_r),tryQ=a=>{setWorldQ(B.foot_r,Q().setFromAxisAngle(ax,a).multiply(q0));return B.ball_r?wp(B.ball_r).y:0};
 const y1=tryQ(1.05*k),y2=tryQ(-1.05*k);if(y1<y2)tryQ(1.05*k)}
// holding the other forearm: wherever along it this shoulder can reach, wrist end first
/* resting on a spot along a bone (o.to, o.f: that far toward the next joint), lifted h.bup */
function boneRest(P,h){const a=wp(P.bones[h.bone]);if(h.bone2&&P.bones[h.bone2])a.lerp(wp(P.bones[h.bone2]),h.bf);h.t.copy(a);h.t.y+=h.bup}
function armHold(P,sd,h){const B=P.bones,w2=wp(B['hand_'+h.arm]),e2=wp(B['lowerarm_'+h.arm]),f=h.f??.22;/* h.f (reach's o.f): kneeling .12, right behind his wrist, leaves his elbow room off his belly; squatting .22 keeps it off his face *//* just behind his wrist (Shad: 'holds his right wrist'): further up the forearm his own hand sat against his belly and the elbow had nowhere comfortable to go (pose fix, step 3) */h.dir.copy(w2).sub(e2).normalize();h.t.copy(w2).lerp(e2,f);
 /* out at full stretch (rod changes, the strike) the hold stops at the edge of his reach, alongside, not dragging his shoulder out */
 const so=wp(B['upperarm_'+sd]),la=so.distanceTo(wp(B['lowerarm_'+sd]))+wp(B['lowerarm_'+sd]).distanceTo(wp(B['hand_'+sd])),dd=h.t.distanceTo(so);if(dd>1.15*la)h.t.sub(so).multiplyScalar(1.15*la/dd).add(so)}
function handsFrame(P){const D=P.drv,B=P.bones,dt=P.dtl||.033,k=1-Math.exp(-dt*5);
 {const rp=P.root.position;if(D.lastRP&&D.lastRP.distanceTo(rp)>.3)for(const sd of['r','l']){const h=D.hands[sd];h.s=null;h.wp=null;h.pole=null;h.finL=null}(D.lastRP||(D.lastRP=new T.Vector3())).copy(rp)}/* put somewhere new (the side change): the hands start afresh there, not gliding over from the old side through the pipe */
 for(const sd of['r','l']){const h=D.hands[sd];if(h.arm&&h.on)armHold(P,sd,h);/* the other arm is solved already this frame */else if(h.bone&&h.on&&P.bones[h.bone])boneRest(P,h);h.w+=((h.on?1:0)-h.w)*(h.k?1-Math.exp(-dt*h.k):k);if(h.w<.01&&(!h.finL||P.root.localToWorld(h.finL.clone()).distanceTo(wp(B['hand_'+sd]))<.015)){relax(P,sd);h.s=null;h.o=null;h.pole=null;h.fa=null;h.finL=null;continue}if(h.w<.01)h.w=.01;/* let go only once the capped hand has caught up with the animation's */
  if(!h.s)h.s=h.t.clone();else{
   /* a free hand changing hold (pipe, thigh, wrist) goes round in front of him, not straight across his belly, where the elbow had
      nowhere to go (pose fix, step 3): a new spot over 15 cm off sets a waypoint 12 cm out from his body, halfway */
   if(!h.dir||h.arm){const jump=h.tp?h.tp.distanceTo(h.t):0;if(jump>.1&&h.s.distanceTo(h.t)>.15&&B.spine_03&&B.pelvis){const m=h.s.clone().add(h.t).multiplyScalar(.5),ch=wp(B.spine_03),pl=wp(B.pelvis),ab=ch.clone().sub(pl),t0=clampN(m.clone().sub(pl).dot(ab)/(ab.lengthSq()||1),0,1),o=m.clone().sub(pl.clone().addScaledVector(ab,t0));o.y=0;if(o.lengthSq()>1e-6)h.wp=m.addScaledVector(o.normalize(),.12);
    /* and round his head: kneeling bent right over, the way from the pipe to his stinger wrist went past his face */
    const hd=wp(P.sock&&P.sock.Head||B.Head);if(h.wp)for(let it=0;it<4;it++){const d=Math.min(segD(hd,h.s,h.wp),segD(hd,h.wp,h.t));if(d>=.22)break;const c=h.wp.clone().sub(hd);if(c.lengthSq()<1e-6)c.set(0,-1,0);h.wp.addScaledVector(c.normalize(),.24-d)}
    /* and round the pipe: kneeling, from the brace on its side to his wrist under it, the hand went through it */
    if(h.wp&&typeof PR!=='undefined')for(let it=0;it<4;it++){let md=9;for(let i=0;i<=16;i++){const q=i<=8?h.s.clone().lerp(h.wp,i/8):h.wp.clone().lerp(h.t,(i-8)/8);md=Math.min(md,Math.hypot(q.x,q.y-PY))}if(md>=PR+.05)break;const r=new T.Vector3(h.wp.x,h.wp.y-PY,0);if(r.lengthSq()<1e-6)r.set(1,0,0);h.wp.addScaledVector(r.normalize(),PR+.07-md)}}
    (h.tp||(h.tp=new T.Vector3())).copy(h.t)}
   /* holding his other forearm: the hand waits for the elbow. Coming in, the hand's own move pushed the elbow 5 cm into his belly before it could swing clear (its walk only guards the swing): within 12 cm of his body the hand slows, nearly stopping at 8.5 */let vf=1;{const u0=B['upperarm_'+sd].userData;if(h.arm&&u0&&u0.chest){const ch=wp(u0.chest),g=segD(wp(B['lowerarm_'+sd]),u0.pelvis?wp(u0.pelvis):ch,ch);vf=Math.max(.1,Math.min(1,(g-.085)/.035))}}const goal=h.wp||h.t,dv=goal.clone().sub(h.s),l=dv.length(),mv=Math.min(h.tight?l:l*(1-Math.exp(-dt*14)),(h.v||HAND_V)*vf*dt);if(h.wp){if(l<.03)h.wp=null;if(l>1e-6)h.s.addScaledVector(dv,Math.min(l,(h.v||HAND_V)*vf*dt)/l)}else if(l>1e-6)h.s.addScaledVector(dv,mv/l)}
  const ub=B['upperarm_'+sd],lb=B['lowerarm_'+sd],hb=B['hand_'+sd];let tg=h.s;h.dt=dt;
  let ref=null,K=h.dir,Fx=null;if(h.dir){ref=h.s.clone().sub(wp(ub)).normalize();/* the shoulder-to-handle line: steady, unlike last frame's forearm */const g=gripFrame(sd,h.dir,ref);tg=h.s.clone().addScaledVector(g.F,-GRIP_F).addScaledVector(g.N,-(h.r||GRIP_N))}
  else if(h.flat){/* flat on a surface: palm down on it, fingers pointing on along it away from the shoulder, the wrist just above */const n=h.flat,f=h.s.clone().sub(wp(ub));f.addScaledVector(n,-f.dot(n));if(f.lengthSq()<1e-6)f.copy(charAxis(P,0,0,1));Fx=f.normalize();
   const Np=n.clone().negate();K=sd==='r'?new T.Vector3().crossVectors(Fx,Np):new T.Vector3().crossVectors(Np,Fx);tg=h.s.clone().addScaledVector(Fx,-.045).addScaledVector(n,.03)}
  {/* the wrist's offset from the palm point glides too (a flat hand and a grip sit the wrist differently: switching jumped it 10 cm) */const off=tg.clone().sub(h.s);if(!h.o)h.o=off;else{const dv=off.sub(h.o),l=dv.length(),mv=Math.min(l*(1-Math.exp(-dt*14)),.5*(h.v||HAND_V)*dt);if(l>1e-6)h.o.addScaledVector(dv,mv/l)}tg=h.s.clone().add(h.o)}
  /* holding his other forearm: the elbow goes forward and out (toward his knee in a squat), not down at his side, where the hand
     across and below it would need the shoulder turned past what it turns */
  let eh=null;if((h.arm||!h.dir)&&ub.userData.cFw){/* every hold but a tool grip (the stinger) */const cq=wq(B.spine_03),fw=ub.userData.cFw.clone().applyQuaternion(cq),up=ub.userData.cUp.clone().applyQuaternion(cq),out=wp(ub).sub(wp(B.spine_03));out.addScaledVector(up,-out.dot(up));if(out.lengthSq()>1e-6){out.normalize();eh=fw.multiplyScalar(EH_F).addScaledVector(out,EH_O).addScaledVector(up,-EH_D)}}
  let tgN=wp(hb).lerp(tg,sm(h.w));
  /* taking hold and letting go blend the animation's hand into the hold by a weight: far apart (50 cm) that moved the hand 1.3 m/s. The
     final target is speed-capped too, measured on his body (so a walk or a shift of stance carries it along) */
  {const R=P.root;R.updateMatrixWorld();if(h.finL){const pv=R.localToWorld(h.finL.clone()),dv=tgN.clone().sub(pv),l=dv.length(),mx=(h.dir&&!h.arm?2:.6)*dt;if(l>mx)tgN=pv.addScaledVector(dv,mx/l)}
   (h.finL||(h.finL=new T.Vector3())).copy(R.worldToLocal(tgN.clone()))}/* kept in his own frame: carried with him when he turns round, not just when he moves */if(!h.on&&!h.dir){eh=wp(lb).sub(wp(ub));h.dsoft=0}/* letting go: the elbow eases back to where the animation has it (it snapped 10 cm as the hand was let go) */else if(eh)eh=destPole(P,ub,lb,hb,h.o?h.t.clone().add(h.o):h.t,eh,h,tgN);
  const sh0=wp(ub);ik2(ub,lb,hb,tgN,eh,h);h.shO=(h.shO||new T.Vector3()).copy(wp(ub)).sub(sh0);/* how far the solve lifted his shoulder: the look-ahead plans from there next frame */h.err=h.s.distanceTo(h.t)+wp(hb).distanceTo(tg)*h.w;h.fa=wp(hb).sub(wp(lb)).normalize();
  if(K&&h.w>.5)gripHand(P,sd,K,ref||h.fa,Fx);
  if(h.dir&&!h.arm&&h.w>.95&&B['middle_01_'+sd]){/* (the stinger grip only: on the wrist hold it moved the hand off the spot the elbow was chosen for) *//* palm check: the palm, not the wrist, belongs on the handle (or the forearm it holds): move the wrist by however far the palm
     landed off its spot and solve once more, the elbow's side held where it is */const pm=wp(hb).add(wp(B['middle_01_'+sd])).multiplyScalar(.5).sub(h.s),al=pm.dot(h.dir);pm.addScaledVector(h.dir,-al);
   const pl=pm.length(),want=h.r?.04:.025,corr=h.dir.clone().multiplyScalar(-al);if(pl>1e-4)corr.addScaledVector(pm,-(pl-want)/pl);
   if(corr.lengthSq()>.01)corr.setLength(.1);/* the correction glides too (.5 m/s), or a big one swings the elbow in a frame */if(!h.cv)h.cv=new T.Vector3();{const dv=corr.sub(h.cv),l=dv.length(),mv=Math.min(l,.3*dt);if(l>1e-6)h.cv.addScaledVector(dv,mv/l);h.perr=l-mv}
   if(h.cv.lengthSq()>1e-6){const dt0=h.dt;h.dt=1e-6;h.ns=1;ik2(ub,lb,hb,wp(hb).add(h.cv),null,h);h.dt=dt0;h.ns=0;gripHand(P,sd,K,ref||h.fa,Fx)}}
  else{h.perr=0;if(h.cv)h.cv.multiplyScalar(Math.exp(-dt*4))}}}

// ---------- the walker: walks a long loop up the lane and back (no turning on the spot), at the clip's own stride so his feet plant
function walkFrame(P,dt,t){P.ws+=dt*P.sp;const u=(P.ws/P.plen)%1,pos=P.path.getPointAt(u),tg=P.path.getTangentAt(u);
 P.root.position.copy(pos);P.root.rotation.y=Math.atan2(tg.x,tg.z);
 sample(P.act,(P.ws/P.sp)%P.dur,1);if(P.curl)for(const[b,q]of P.curl)b.quaternion.multiply(q);loosen(P,1);
 // lean a touch into the bends
 const tg2=P.path.getTangentAt((u+.01)%1),turn=Math.atan2(tg.x*tg2.z-tg.z*tg2.x,tg.x*tg2.x+tg.z*tg2.z)/(P.plen*.01);
 P.root.rotation.z=0;P.root.updateMatrixWorld(true);rotW(P.bones.pelvis,charAxis(P,0,0,1),-Math.max(-.12,Math.min(.12,turn*.18)));stroll(P,1);P.walking=true}

// empty hands fall open (k eases in and out, so a hand that takes hold of something closes first)
function loosen(P,k){if(!P.loose||P.me)return;if(P.bones.hand_r.children.length>(P.kids?P.kids[1]:99)||P.bones.hand_l.children.length>(P.kids?P.kids[0]:99))k=0;P.lk=(P.lk??k)+(k-(P.lk??k))*(1-Math.exp(-(P.dtl||.033)*6));if(P.lk<.01)return;
 for(const[b,q,a]of P.loose)b.quaternion.multiply(_lq.identity().slerp(q,a*P.lk))}
const _lq=new THREE.Quaternion();
// loosens the walk clip's march: the arms hang and swing from the shoulder instead of pumping with the elbows bent, the shoulders turn against the
// hips, and everyone carries himself a bit differently (k: how much he's walking)
function stroll(P,k){if(!(k>.02))return;const B=P.bones,g=P.gait||(P.gait={len:rr(.955,.985),dn:rr(.2,.36),hip:rr(.04,.08),hunch:rr(-.01,.07),out:rr(.02,.05)});P.root.updateMatrixWorld(true);
 const up=new T.Vector3(0,1,0),fw=charAxis(P,0,0,1),ax=charAxis(P,1,0,0),sp=wp(B.foot_l).sub(wp(B.foot_r)).dot(fw)*.9;/* which leg's ahead, about -.5 to .5 */
 rotW(B.pelvis,up,clampN(-sp,-.5,.5)*g.hip*2*k);rotW(B.spine_02,up,clampN(sp,-.5,.5)*g.hip*3.2*k);rotW(B.spine_03,ax,g.hunch*k);P.root.updateMatrixWorld(true);
 for(const sd of['l','r']){const u=B['upperarm_'+sd],l=B['lowerarm_'+sd],h=B['hand_'+sd],q=wq(h),a=wp(u),e=wp(l),c=wp(h),L=a.distanceTo(e)+e.distanceTo(c),d=c.clone().sub(a),n=d.length();d.multiplyScalar(1/n);
  const s=sd==='l'?1:-1,sw=d.dot(fw),t=d.clone().addScaledVector(up,-1.15).normalize();t.addScaledVector(fw,sw*g.dn-.03).addScaledVector(ax,s*g.out).normalize();
  const tg=a.clone().addScaledVector(t,n+(L*g.len-n)*.95);ik2(u,l,h,c.lerp(tg,k),fw.clone().negate().addScaledVector(ax,s*.25));
  const q2=wq(h),q3=q2.clone().slerp(q,.25);setWorldQ(h,q3)}
 P.root.updateMatrixWorld(true)}
// ---------- cold-day habits while a man stands with nothing to do: hands on his hips, rubbing his gloves together, hands warming in front of him, a tug at
// his hat, stamping his feet. Never with something in his hands, never while the job has him (a hand on a hold, walking, crouched, crossing the pipe)
const HABITS=['hang','hips','rub','hang','clasp','stomp','hat','hang'];
function habitFree(P){const D=P.drv;if(P.me||P.w.loop||P.pose||P.w.signal||P.w.clip==='Idle_Talking_Loop')return false;if(P.kids==null)P.kids=['l','r'].map(s=>P.bones['hand_'+s].children.length);
 for(const[i,s]of['l','r'].entries())if(P.bones['hand_'+s].children.length>P.kids[i])return false;
 return!D||(D.mode==='idle'&&D.fade>=1&&!D.moving&&!D.ov&&!D.path.length&&!D.hands.l.on&&!D.hands.r.on&&D.hands.l.w<.02&&D.hands.r.w<.02&&Math.abs(D.lean||0)<.03&&Math.abs(D.drop||0)<.01)}
function habit(P,t){const dt=P.dtl||.033,H=P.hab||(P.hab={k:Math.floor(rr(0,HABITS.length)),n:t+rr(2,7),w:0,l:null,r:null,t0:t});if(!habitFree(P)){H.w=Math.max(0,H.w-dt*2.5);if(!(H.w>0)){H.l=H.r=null;return}}else H.w=Math.min(1,H.w+dt*1.2);
 if(H.force){const k=HABITS.indexOf(H.force);if(k!==H.k){H.k=k;H.t0=t}H.n=t+3}/* tests pick one */
 if(t>H.n){let k;do k=Math.floor(rr(0,HABITS.length));while(HABITS[k]===HABITS[H.k]);H.k=k;H.t0=t;H.n=t+({hat:2.6,stomp:4.2,rub:5}[HABITS[k]]||rr(6,13))}
 const B=P.bones,name=HABITS[H.k],up=new T.Vector3(0,1,0),fw=charAxis(P,0,0,1),ax=charAxis(P,1,0,0),at=(b,x,y,z)=>wp(B[b]).addScaledVector(ax,x).addScaledVector(up,y).addScaledVector(fw,z),e=t-H.t0,kw=sm(H.w);
 for(const sd of['l','r']){const s=sd==='l'?1:-1,u=B['upperarm_'+sd],l=B['lowerarm_'+sd],h=B['hand_'+sd],a=wp(u),c=wp(h),L=a.distanceTo(wp(l))+wp(l).distanceTo(c);let g=null,pole=fw.clone().multiplyScalar(-1).addScaledVector(ax,s*.35);
  if(name==='hips'){g=at('pelvis',s*.215,.10,.035);pole=ax.clone().multiplyScalar(s).addScaledVector(fw,-.35)}
  else if(name==='rub'){const q=Math.sin(t*7+P.ph)*.028;g=at('spine_03',s*.052,-.13+q*s,.33);pole=ax.clone().multiplyScalar(s*.8).addScaledVector(up,-1)}
  else if(name==='clasp'){g=at('pelvis',s*.065,.07+(s>0?.02:0),.27);pole=ax.clone().multiplyScalar(s).addScaledVector(up,-.5)}
  else if(name==='hat'&&sd==='r'){g=at('Head',-.17,.13,.12);pole=ax.clone().multiplyScalar(-1).addScaledVector(up,-.6)}
  if(!g){/* arms hanging: a soft bend, a little out from his sides, swaying with his weight */const sway=Math.sin(t*2*Math.PI/P.sw+P.ph)*.02;g=a.clone().addScaledVector(up,-L*.965).addScaledVector(ax,s*(.075+.015*Math.sin(P.ph*3))).addScaledVector(fw,.055+sway*s+.03*Math.sin(P.ph*5+s))}
  const o=H[sd]||(H[sd]=P.root.worldToLocal(c.clone())),gl=P.root.worldToLocal(g),st=gl.sub(o),m=st.length(),mx=Math.min(1,(1-Math.exp(-dt*4.5)),m>1e-5?.9*dt/m*1.0:1);o.addScaledVector(st,mx);
  const q0=wq(h);ik2(u,l,h,c.lerp(P.root.localToWorld(o.clone()),kw),pole);setWorldQ(h,wq(h).slerp(q0,name==='hips'||name==='hang'?.15:0))}
 H.stomp=name==='stomp'&&H.w>.9?e:null}
// how far each foot is off the ground while he stamps the cold out (0 left, 1 right)
function stompUp(P,i){const e=P.hab&&P.hab.stomp;if(e==null||e<.5||e>3.9)return 0;const c=((e-.5)/.85),k=c%1;return(Math.floor(c)%2===i)?.075*Math.sin(Math.PI*Math.min(1,k*1.5)):0}

// ---------- life on top of the base: weight shift with the feet pinned, breathing, cold shoulders, signals, head turns
// a hanging arm keeps a soft bend (audit 2: the idle clip hangs them dead straight): the hand comes up and forward a few cm
function relax(P,sd){const B=P.bones,u=B['upperarm_'+sd],l=B['lowerarm_'+sd],h=B['hand_'+sd];if(!u||!l||!h)return;
 const s=wp(u),e=wp(l),c=wp(h);if(e.clone().sub(s).angleTo(c.clone().sub(e))>.3)return;
 ik2(u,l,h,c.addScaledVector(charAxis(P,0,0,1),.05).add(new T.Vector3(0,.04,0)))}
function lifeFrame(P,t){const DB=DBG();if(DB.includes('nolife'))return;const B=P.bones,w=P.w,crouch=P.pose&&/crouch|brace/.test(P.w.pose);
 const ax=charAxis(P,1,0,0),az=charAxis(P,0,0,1);
 const still=!w.loop&&!(P.drv&&(P.drv.moving||P.drv.mode==='sit'));
 if(still&&!DB.includes('nosway')&&!(P.drv&&P.drv.ov)){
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
 if(P.drv){const D=P.drv;D.drop+=capV((D.dropT-D.drop)*(1-Math.exp(-(P.dtl||.033)*3)),.3*(P.dtl||.033));if(Math.abs(D.drop)>.002){const pel=B.pelvis,wpl=wp(pel);wpl.y-=D.drop;/* negative: stands him up out of the clip's squat (a half squat) */pel.position.copy(pel.parent.worldToLocal(wpl));pel.updateMatrixWorld(true)}}
 if(P.drv){const D=P.drv;D.kw=(D.kw||0)+capV((D.mode==='kneel'?1:0)-(D.kw||0),.65*(P.dtl||.033));/* a steady 1.5 s down onto the knee (smoothed at both ends below), not a drop */if(D.kw<.002)D.kw=0;
  if(D.kw){const pel=B.pelvis,w=wp(pel),ex=Math.max(0,w.y-KNEEL_HIP)*sm(D.kw);if(ex>.002){w.y-=ex;pel.position.copy(pel.parent.worldToLocal(w));pel.updateMatrixWorld(true)}}}
 if(P.drv)leanFrame(P);
 if(still&&!DB.includes('noik'))for(const[i,f]of P.feet.entries()){const u=stompUp(P,i);ik2(f.th,f.ca,f.ft,u?f.p.clone().add(new T.Vector3(0,u,0)):f.p,f.pole);setWorldQ(f.ft,f.q)}
 if(P.drv&&P.drv.kw&&still)kneelLeg(P,sm(P.drv.kw));
 if(P.drv&&P.drv.gaze)gaze(P);else if(P.drv&&P.drv.arch)arch(P);/* pose fix: the chest turns to the work first, then the arms are solved from where the shoulders are (solved before, the chest's turn carried the hands 2-5 cm off what they held) */
 habit(P,t);if(P.drv)handsFrame(P);else if(!P.w.loop&&!P.pose&&!P.me&&!(P.hab&&P.hab.w>0)){relax(P,'l');relax(P,'r')}
 neckLimit(P);hoodFrame(P);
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
 if(window.PLAY){const me=ME_GRIFF()?S.byId.griff:S.byId.helper;if(me)setupMe(me)}
 gatherLights();window.CREW_S=S;window.CREW_DBG=()=>S.people.map(P=>P.w.id+' E='+P.E.toFixed(2)+' tape='+P.uTape.value.toFixed(2)+(P.walkV?' walkV='+P.walkV.toFixed(2):'')+(P.shellLoop!=null?' rim='+P.shellLoop:'')).join(' | ')};
// ---------- you (play mode): the helper's body walks where you steer it; idle and walk clips blended by speed; head hidden in first person
function setupMe(P){P.me=true;P.pose=null;P.off=null;
 for(const sd of['l','r'])for(const c of[...P.bones['hand_'+sd].children])if(c.isGroup)c.removeFromParent();// the crew pose's own tool (an old grinder) goes: your jobs hand you the real ones
P.walkA=sampler(P,S.clips.Walk_Loop);P.idleA=sampler(P,S.clips.Idle_Loop);
 P.wdur=S.clips.Walk_Loop.duration;P.idur=S.clips.Idle_Loop.duration;P.wsp=walkSpeed(P)*(P.w.scale||.96);P.wt=0;P.it=rr(0,3);
 const hw=S.poses.helper_wait_watch.offsets;P.curl=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],Q().slerp(new T.Quaternion(...q),.55)]).filter(e=>e[0]);
 P.crouchA=sampler(P,S.clips.Crouch_Idle_Loop);P.cdur=S.clips.Crouch_Idle_Loop.duration;P.ct=rr(0,2);
 P.grip=Object.entries(hw).filter(([n])=>/(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).map(([n,q])=>[P.bones[n],new T.Quaternion(...q)]).filter(e=>e[0]);// a full grip, for tool handles
 PLAY.me=P;PLAY.bodyFx={ik2,rotTo,setWorldQ,rotW,wp,wq,charAxis,gripFrame,gripHand,GRIP_F,GRIP_N};
 P.meCutOn=true;meCutMats(P)/* here, not on your first step: the loading screen then builds their shaders (in comic they were built on the walk into the hoarding, a hitch) */}
// hands and forearms only (audit 2, Shad: "your own arms in job views: hands and forearms only"): in a job view your body draws only
// what's within a forearm of your wrists; the shoulders and upper arms, which a wide (sideways) view used to show as a big sleeve, aren't drawn
const ME_U=window.__ME_U={meHL:{value:new THREE.Vector3()},meHR:{value:new THREE.Vector3()},meCut:{value:0}};
function meCutMats(P){const swap=new Map();P.root.traverse(o=>{if(!o.isMesh)return;
 const wrap=m=>{if(!m||m.userData.meCut)return m;const c=m.clone(),ob=m.onBeforeCompile,ck=m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  c.onBeforeCompile=(sh,r)=>{if(ob)ob.call(c,sh,r);Object.assign(sh.uniforms,ME_U);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMeW;').replace('#include <project_vertex>','#include <project_vertex>\nvMeW=(modelMatrix*vec4(transformed,1.0)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMeW;uniform vec3 meHL;uniform vec3 meHR;uniform float meCut;')
    .replace('void main() {','void main() {\n if(meCut>0.0){float dd=min(distance(vMeW,meHL),distance(vMeW,meHR));if(dd>meCut)discard;}')};
  c.customProgramCacheKey=()=>(ck?ck():'')+'|meCut';c.userData=Object.assign({},m.userData,{meCut:1});swap.set(m,c);return c};
 o.material=Array.isArray(o.material)?o.material.map(wrap):wrap(o.material);
 const ob2=o.onBeforeRender;o.onBeforeRender=function(){if(ob2)ob2.apply(this,arguments);P.bones.hand_l.getWorldPosition(ME_U.meHL.value);P.bones.hand_r.getWorldPosition(ME_U.meHR.value)}});
 // the buff job's see-through copies, if it already made them, are now these
 const M=window.__B&&__B.G&&__B.G.mats;if(M)for(let i=0;i<M.length;i++)if(swap.has(M[i]))M[i]=swap.get(M[i])}
function meFrame(P,dt){if(!P.meCutOn){P.meCutOn=true;meCutMats(P)}
 ME_U.meCut.value=PLAY.tool&&PLAY.tool.body&&!PLAY.tool.wholeBody?(PLAY.tool.meCut||.3):0;const m=PLAY.state;P.root.position.set(m.x,m.y,m.z);P.root.rotation.set(0,m.yaw+Math.PI,0);
 const tl=PLAY.tool&&PLAY.tool.body&&PLAY.tool.crouch!==false;// a job that puts you down on your hunkers, hands on a tool
 if(tl){P.ct=(P.ct+dt)%P.cdur;sample(P.crouchA,P.ct,1);for(const[b,q]of P.grip)b.quaternion.multiply(q)}
 else{P.it=(P.it+dt)%P.idur;sample(P.idleA,P.it,1);const g=Math.min(1,m.speed/1.1);P.wt=(P.wt+dt*Math.max(m.speed,.0001)/P.wsp*(g>0?1:0))%P.wdur;if(g>.01)sample(P.walkA,P.wt,g);
 for(const[b,q]of P.curl)b.quaternion.multiply(q)}
 // first-person jobs (audit 2): your body kneels right behind the camera, facing where you look, so your forearms come into view
 // from the lower corners onto the tool's handles, instead of reaching in from wherever you were standing
 // a job can stand you where the work is (audit 2: the helper steps round to the side he's grinding, so his arms don't cross the pipe end)
 const ba=PLAY.tool&&PLAY.tool.bodyAt&&PLAY.tool.bodyAt();if(ba){P.root.position.set(ba.x,P.root.position.y,ba.z);P.root.rotation.y=ba.yaw}
 const fp=PLAY.tool&&PLAY.tool.fpBody,fk=fp?Math.max(0,Math.min(1,PLAY.tool.fpK??1)):0;/* fpK: part way between the job's spot and behind the camera (a glide, not a jump, as you step in or back) */
 if(fp){const d=cam.getWorldDirection(new T.Vector3()),y0=P.root.rotation.y,y1=Math.atan2(d.x,d.z),dy=Math.atan2(Math.sin(y1-y0),Math.cos(y1-y0));P.root.rotation.y=y0+dy*fk;P.root.updateMatrixWorld(true);
  const want=cam.localToWorld(new T.Vector3(0,-.1,-.1));P.root.position.addScaledVector(want.sub(wp(P.bones.Head)),fk)}/* head just under and ahead of the eye: shoulders below the view, arms long enough to reach the work */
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
