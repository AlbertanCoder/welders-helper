'use strict';
// parts/looks.js: the game's Comic book look (Shad's pick, 12 Dec, from the three rounds of drawn-look concepts; the other nine are in
// git history before pose fix step 7, commit cd71124). It draws from a clean, cel-shaded base, not over the realistic frame:
//  - a flat-colour pass: every object in its own colour (its photo texture blurred away, its clothing colours kept), plus how much light
//    reaches it (sun, shade, the arc, work lights), stored with it; the sun's shadow map is drawn in this pass;
//  - a normals and depth pass, for the outlines;
//  - a glow pass: the arc, its haze, sparks and light glare, depth-tested against the scene.
// A full-screen pass then smooths the flat colours (keeping their edges), cuts the light into a lit, a shadow and a deep tone with halftone
// dots, draws thick black outlines, a flat sky, and the arc as a flat yellow and white burst. In comic, scene.js draws only this (one draw
// a frame, not the realistic frame and then this). Settings' Art style picks Realistic (the default since 15 Dec 2026: Shad wanted the site to match the weld) or Comic book, saved as
// wh-settings.style ('comic' or 'real'); ?look=0 or ?look=1 overrides for tests. ?boil=8 redraws the line wobble 8 times a second.
// window.LOOK.set(1|0) switches it live; LOOK.ls is the light scale.
(function(){
const QS=new URLSearchParams(location.search),saved=(()=>{try{return JSON.parse(localStorage.getItem('wh-settings')||'{}').style}catch(e){return null}})();
const L={n:QS.has('look')?(+QS.get('look')?1:0):saved==='comic'?1:0,boil:+(QS.get('boil')||0),ls:+(QS.get('ls')||.3)};
let rtA=null,rtN=null,rtG=null,quad=null,qs=null,qc=null,W=0,H=0;
const FS=`uniform sampler2D tA,tN,tD,tG;uniform vec2 res;uniform float dp,time,look,cn,cf,boil,ls,nt,lq;varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float tb(){return boil>0.?floor(time*boil):0.;}
vec2 wob(vec2 p,float a){float s=tb()*17.31;return p+a*(vec2(vn(p*.045+s),vn(p*.045+s+31.7))-.5);}
vec3 A(vec2 px){return texture2D(tA,px/res).rgb;}
float Dr(vec2 px){return texture2D(tD,px/res).r;}
float lin(float d){return cn*cf/(cf-d*(cf-cn));}
/* the flat colours, smoothed inside each colour area (an edge-keeping blur: neighbours of a different colour don't count), as display values */
vec3 flat_(vec2 px){vec3 c0=A(px),s=c0;float w=1.;for(int i=0;i<14;i++){if(lq>.5&&i>=6)break;float a=float(i)*2.39996,r=1.2+float(i)*.42;vec3 c=A(px+vec2(cos(a),sin(a))*r);vec3 d=c-c0;float k=exp(-dot(d,d)*80.);s+=c*k;w+=k;}
 return pow(max(s/w,vec3(0.)),vec3(.4545));}
/* the light reaching a spot, 0 (dark) to 1 (full sun), from the flat-colour pass's light term */
float light(vec2 px){vec2 uv=px/res,o=vec2(1.,0.)/res;float l=(texture2D(tA,uv).a*2.+texture2D(tA,uv+o).a+texture2D(tA,uv-o).a)*.5;return 1.-exp(-l*ls);}
/* outlines: where the surface turns (normals), where one thing stands in front of another (depth), and where one flat colour meets another;
   fainter with distance, the way a hand drawing loses detail toward the horizon */
float lkBv;/* under 1 where the line touches a pipe end's bevel (its normals pass writes .5 there): the line inside the groove is drawn lighter */
float edge(vec2 px,float w){vec2 uv=px/res;vec4 t0=texture2D(tN,uv);vec3 n0=t0.rgb;lkBv=t0.a;float d0=lin(texture2D(tD,uv).r);vec3 a0=sqrt(max(A(px),vec3(0.)));float en=0.,ed=0.,ec=0.;
 for(int i=0;i<8;i++){if(lq>.5&&mod(float(i),2.)>.5)continue;float a=float(i)*.7854;vec2 o=vec2(cos(a),sin(a))*w;vec4 tn=texture2D(tN,(px+o)/res);en=max(en,length(tn.rgb-n0));lkBv=min(lkBv,tn.a);float d=lin(Dr(px+o));ed=max(ed,abs(d-d0)/max(min(d,d0),.05));
  ec=max(ec,length(sqrt(max(A(px+o),vec3(0.)))-a0));}
 float near=1.-.85*smoothstep(14.,70.,d0);
 return clamp(max(max(smoothstep(.35,.75,en)*near,smoothstep(.04,.12,ed)*(.35+.65*near)),smoothstep(.2,.38,ec)*.85*near),0.,1.);}
vec3 sat(vec3 c,float k){float l=lum(c);return clamp(mix(vec3(l),c,k),0.,1.);}
void main(){vec2 px=gl_FragCoord.xy/dp,pw=wob(px,2.2);vec3 al=flat_(px);float Ln=light(px),d0=lin(Dr(px)),far=smoothstep(20.,95.,d0),
 sky=step(.99999,Dr(px)),gnd=1.-sky,sh=(1.-smoothstep(.34,.42,Ln))*gnd,deep=(1.-smoothstep(.14,.2,Ln))*gnd,vy=px.y/res.y;
 vec3 gl=texture2D(tG,px/res).rgb;float gv=clamp(max(gl.r,max(gl.g,gl.b)),0.,1.),gring=smoothstep(.1,.15,gv)-smoothstep(.17,.24,gv);vec3 col;
 {/* comic book: each colour flat in a lit, a shadow and a deep tone, halftone dots in the shadows, thick black outlines, a flat sky
   with dots at the top; the arc as a flat yellow and white burst */
  vec3 k=sat(al,1.3)*(1.-.36*sh-.2*deep);/* night shift: what the work lights and the arc don't reach goes dark blue, then navy */
  k*=mix(vec3(1.),mix(vec3(.42,.48,.72),vec3(.16,.19,.34),deep),sh*nt);vec2 q=mat2(.707,-.707,.707,.707)*px/5.;float dt=length(fract(q)-.5),r=sqrt(sh*.55+deep*.3)*.5;
  col=mix(k,k*.45,(1.-smoothstep(r-.06,r+.06,dt))*sh);
  vec3 sk=mix(mix(vec3(.55,.8,.98),vec3(.3,.58,.92),vy),mix(vec3(.09,.11,.22),vec3(.03,.04,.11),vy),nt);float r2=.42*smoothstep(.55,1.,vy);sk=mix(sk,sk*.78,(1.-smoothstep(r2-.06,r2+.06,dt))*step(.01,r2));
  col=mix(col,sk,sky);col=mix(col,mix(sk,col,.4),far*gnd);col=mix(col,vec3(0.),smoothstep(.16,.4,edge(pw,1.9))*(1.-.5*far)*mix(.35,1.,step(.75,lkBv)));
  /* the beads' ripples in thin ink (L.beadInk: their normals pass writes 1 - .2 x ink in alpha); not where a bevel's .5 is near (lkBv),
     where a reading part way between the two could pass for ink */
  col=mix(col,vec3(.06,.05,.045),clamp((1.-texture2D(tN,pw/res).a)*5.,0.,1.)*step(.76,lkBv)*(1.-far));
  col=mix(col,vec3(1.,.82,.1),smoothstep(.1,.14,gv));col=mix(col,vec3(1.,1.,.88),smoothstep(.42,.5,gv));col=mix(col,vec3(0.),gring);}
 gl_FragColor=vec4(col,1.);}`;
function build(){const T=THREE;
 qs=new T.Scene();qc=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{tA:{value:null},tN:{value:null},tD:{value:null},tG:{value:null},res:{value:new T.Vector2()},dp:{value:1},time:{value:0},look:{value:L.n},cn:{value:.1},cf:{value:100},boil:{value:L.boil},ls:{value:L.ls},nt:{value:0},lq:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false}));qs.add(quad)}
function size(){const T=THREE,v=R.getDrawingBufferSize(new T.Vector2()),sc=L.lvl?2/3:1,tw=Math.round(v.x*sc),th=Math.round(v.y*sc);if(tw===W&&th===H)return;W=tw;H=th;
 if(rtA)rtA.dispose();rtA=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType});/* half float: the light term goes past 1 in full sun */
 if(rtG){rtG.depthTexture=null;rtG.dispose()}if(rtN){rtN.depthTexture.dispose();rtN.dispose()}
 rtN=new T.WebGLRenderTarget(W,H);rtN.depthTexture=new T.DepthTexture(W,H);rtN.depthTexture.type=T.UnsignedIntType;
 rtG=new T.WebGLRenderTarget(W,H);rtG.depthTexture=rtN.depthTexture;/* the glow pass tests against the normals pass's depth: the arc stays behind his hood */
 const d=R.getPixelRatio();quad.material.uniforms.dp.value=d;quad.material.uniforms.res.value.set(v.x/d,v.y/d)/* the screen's size: the passes may be smaller */}
// the flat-colour pass: each material's own colour (its texture read from a small mip level, so the photo detail is gone; vertex colours,
// snow tops and the crew's painted-in clothing kept) with the light reaching it, from the material's own lighting with shine and bumps off
/* every texture the material reads (its own and any its custom code adds: the ground's mud, the crew's cloth weave) is read from a small mip
   level; textures without mip levels (shadow maps) aren't changed by that */
const P0=THREE.Material.prototype.onBeforeCompile,BLUR='#if __VERSION__>=300\n#undef texture2D\n#define texture2D(s,u) texture(s,u,LKB)\n#endif\n';
function aMat(m){const T=THREE;if(m._lookA)return m._lookA;const c=m.clone(),ob=m.onBeforeCompile,custom=!!ob&&ob!==P0,k=custom&&m.customProgramCacheKey?m.customProgramCacheKey():'',bias=m.alphaTest>0?'1.0':'7.0';
 if('metalness'in c)c.metalness=0;if('roughness'in c)c.roughness=1;if('envMapIntensity'in c)c.envMapIntensity=.6;
 if(!custom){for(const p of['normalMap','bumpMap','roughnessMap','metalnessMap','displacementMap','clearcoatNormalMap'])if(p in c)c[p]=null}
 c.transparent=false;c.blending=T.NormalBlending;c.depthWrite=true;c.opacity=1;
 c.onBeforeCompile=(sh,r)=>{if(custom)ob.call(c,sh,r);let f=BLUR.replace('LKB',bias)+'#define LOOK_FLAT\nfloat lkLit=0.;\n'+sh.fragmentShader;/* lkLit: the least light a material says it has here (L.steel) *//* LOOK_FLAT: materials can draw simpler here (crew.js knit frost) */
  const lit=f.includes('reflectedLight.directDiffuse');
  f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\n'+(lit?
   'float lkA=max(dot(diffuseColor.rgb,vec3(.299,.587,.114)),.02);float lkL=max(dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.299,.587,.114))*3.14159/lkA,lkLit);gl_FragColor=vec4(diffuseColor.rgb,lkL*.5);':
   'gl_FragColor=vec4(diffuseColor.rgb,.5);'));
  sh.fragmentShader=f};
 c.customProgramCacheKey=()=>k+'|lookA'+bias;m._lookA=c;return c}
// the normals pass: plain normal colours; cut-out cards (spruce, the safety fence) keep their cut-out shape, so a tree draws as a tree
const NM={},NRM='gl_FragColor=vec4(normalize(normal)*.5+.5,1.);',FLAT='gl_FragColor=vec4(.5,.5,1.,1.);';
function nMat(m){const T=THREE;if(m.lookN)return m.lookN;/* a material can bring its own (the pipe ends' bevels: L.bevelN) */if(m.alphaTest>0&&(m.map||m.alphaMap)){if(!m._lookN){const c=m.clone(),ob=m.onBeforeCompile,k=m.customProgramCacheKey?m.customProgramCacheKey():'',lit=m.isMeshStandardMaterial||m.isMeshPhongMaterial;
   c.onBeforeCompile=(sh,r)=>{if(ob)ob.call(c,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n'+(lit?NRM:FLAT))};c.customProgramCacheKey=()=>k+'|lookN';m._lookN=c}return m._lookN}
 return NM[m.side]||(NM[m.side]=new T.MeshNormalMaterial({side:m.side}))}
/* the pipe ends' bevels (Shad, 12 Dec: "welder never weld with that much gap"): the joint is real size, 7.6 mm across the V and about
   1.5 mm at the root, but every turn of the surface drew a heavy black line, four of them in a groove a thumb wide, so the V read as an open
   slot. For the pipe ends' bevel materials (m.lookN), the normals pass: the bevel faces lean halfway out to the pipe's own outward direction,
   so the lines at the bevel's edges go faint; and the bevel and the land (between the bore and the outside of the pipe) write .5 where every
   other surface writes 1, so any line that touches them is drawn lighter (lkBv in the outlines). The root gap stays dark: it's the black bore
   seen through it. */
L.bevelN=side=>{const T=THREE,k='bev'+side;if(NM[k])return NM[k];const m=new T.MeshNormalMaterial({side}),r0=PR-.00635;
 m.onBeforeCompile=sh=>{sh.uniforms.lkPY={value:PY};sh.uniforms.lkR={value:new T.Vector4(r0+.0008,r0+.0016,r0+.0002,PR-.0001)};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lkW;').replace('#include <project_vertex>','#include <project_vertex>\nlkW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <packing>','#include <packing>\n#undef OPAQUE\nvarying vec3 lkW;uniform float lkPY;uniform vec4 lkR;float lkF=1.;').replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n{vec2 rp=lkW.xy-vec2(0.,lkPY);float rr=length(rp);vec3 rad=normalize((viewMatrix*vec4(rp/max(rr,1e-5),0.,0.)).xyz);normal=normalize(mix(normal,rad,.55*smoothstep(lkR.x,lkR.y,rr)));lkF=rr>lkR.z&&rr<lkR.w?.5:1.;}')
   .replace('gl_FragColor = vec4( packNormalToRGB( normal ), opacity );','gl_FragColor=vec4(packNormalToRGB(normal),lkF);')};
 m.customProgramCacheKey=()=>'lookBevN';return NM[k]=m};
/* freshly ground steel (Shad, 12 Dec: before the strike, with the hood still clear, the V between the bevels read as a dark hatched band, a
   big gap): a pipe end's bevel and land, the faces between its bore and its outside (the mesh's own distance from the pipe's axis, in its
   x and y), never fall into shadow. In the comic look they draw lit: no shadow tone, no halftone dots. In the realistic look they keep at
   least part of their own colour, the sky and the lights a fresh grind catches. Only the root gap between them stays dark: you see the black
   bore through it. gate: a {value} that switches it on (the string's end waits for the line-up; its buff close-up looks as it did). */
const STEEL={get value(){return window.SHIFT==='night'?.8:.9}};/* read as it draws: the shift can change on the title card */
L.steel=(m,gate)=>{const T=THREE,ob=m.onBeforeCompile,own=!!ob&&ob!==P0,k0=m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):()=>'',g=gate||{value:1};
 m.onBeforeCompile=(sh,r)=>{if(own)ob.call(m,sh,r);sh.uniforms.lkSteel=STEEL;sh.uniforms.lkSteelOn=g;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float lkRad;').replace('#include <begin_vertex>','#include <begin_vertex>\nlkRad=length(position.xy);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float lkRad;uniform float lkSteel,lkSteelOn;')
   .replace('#include <dithering_fragment>','#ifdef LOOK_FLAT\nlkLit=2.4*lkSteelOn*step('+(PR-.00625)+',lkRad)*step(lkRad,'+(PR-.0001)+');\n#endif\n#include <dithering_fragment>')
   .replace('#include <output_fragment>','#ifndef LOOK_FLAT\noutgoingLight=max(outgoingLight,diffuseColor.rgb*lkSteel*lkSteelOn*step('+(PR-.00625)+',lkRad)*step(lkRad,'+(PR-.0001)+'));\n#endif\n#include <output_fragment>')};
 m.customProgramCacheKey=()=>k0()+'|steel'};
/* the beads' ripples in ink (Shad, 12 Dec: the comic look's blur took the ripples off the beads, so the fill and cap read as plain grey
   bands). For a bead's material (m.lookN, set in play/fillcap.js): the normals pass draws its normals as before and writes, in alpha, a thin
   line at each dark trough of the ripple texture (uv.x half a step past each whole number, so the lines space out the way the ripples do:
   closer where a fill or cap was run slow), as 1 - .2 x ink (.8 to 1: over .75, so the outlines' lkBv rule doesn't take it for a bevel);
   the full-screen pass draws it in ink. Each line arcs back from the way the bead was run, its middle lagging behind its ends (cos^2 across,
   as play/fillcap.js shapes its ripples): baked, the arc the bead's own uv already carries at its 7 points across (the fill's and cap's
   chev; the root's and hot pass's uv runs straight across, 0), which is taken out and drawn smooth; curve, how much more to add (ripples).
   The lines taper off short of the toes. As the bead gets small on screen a hand drawing draws fewer lines: every ripple while they're 9
   points apart or more, then every 2nd, 4th, 8th (the odd ones fading out between), then none. One shader for every bead. */
const INK={dp:{value:1}};
L.beadInk=(curve,baked)=>{const T=THREE,m=new T.MeshNormalMaterial(),u={lkC:{value:curve||0},lkB:{value:baked||0},lkDp:INK.dp};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 lkU;').replace('#include <begin_vertex>','#include <begin_vertex>\nlkU=uv;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <packing>','#include <packing>\n#undef OPAQUE\nvarying vec2 lkU;uniform float lkC,lkB,lkDp;')
   .replace('gl_FragColor = vec4( packNormalToRGB( normal ), opacity );',`float ink=0.;
#if __VERSION__>=300
 {float q=cos(3.14159*lkU.y),j=floor(lkU.y*6.),c0=cos(.5236*j),c1=cos(.5236*(j+1.)),a=lkU.x+lkB*mix(c0*c0,c1*c1,lkU.y*6.-j),u=a-(lkB+lkC)*q*q,
   fw=max(length(vec2(dFdx(u),dFdy(u))),1e-5),s=max(0.,log2(length(vec2(dFdx(a),dFdy(a)))*lkDp*9.)),/* how many lines: from the ripples' spacing along the bead */
   n=exp2(floor(s)),f=fract(s),e=1.-q*q,hw=.55*lkDp*(.45+.55*e),
   w0=(u-.5)/n,w1=w0*.5,d0=abs(w0-floor(w0+.5))*n/fw,d1=abs(w1-floor(w1+.5))*2.*n/fw;
  ink=max(1.-smoothstep(hw,hw+1.,d1),(1.-smoothstep(hw,hw+1.,d0))*(1.-f))*smoothstep(.04,.4,e)*(1.-smoothstep(2.5,3.5,s));}
#endif
gl_FragColor=vec4(packNormalToRGB(normal),1.-.2*ink);`)};
 m.customProgramCacheKey=()=>'lookInkN';return m};
const hid=[],swp=[],glo=[],GL=7;
// Slow phones: if the comic look runs under 24 frames a second for about 6 s, it steps down by itself, only ever down, once per level:
// 1, the drawing passes at two-thirds size with 6-tap colour smoothing and 4-tap outlines; 2, no cast shadows (the shadow map is drawn
// once more, empty, and then not again, so no shader has to be rebuilt). ?slow=1 steps down every 6 s whatever the rate (to test it), ?slow=0 turns
// the watcher off; test pages stepped by hand (?manual=1) have it off unless ?slow is given.
L.lvl=0;const SLOW=QS.has('slow')?+QS.get('slow'):QS.has('manual')?0:-1;let wT=0,wN=0,wBad=0;
L.step=()=>{if(L.lvl>=2)return;L.lvl++;if(L.lvl===2){scene.traverse(o=>{if(o.castShadow&&!o.isLight)o.castShadow=false})/* not the lights: that rebuilds every shader */;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true}
 console.log('comic look stepped down to level '+L.lvl)};
/* frames counted over each 3 s, two slow counts in a row to step (one hitch doesn't); a gap over 4 s (a hidden tab, loading) starts again */
function watch(){const now=performance.now();if(!SLOW||L.lvl>=2)return;if(document.hidden||window.WARMING||now-wL>4000){wT=now;wN=0;wL=now;return}wL=now;wN++;
 if(now-wT>=3000){wBad=SLOW>0||wN/((now-wT)/1000)<24?wBad+1:0;if(wBad>=2){wBad=0;L.step()}wT=now;wN=0}}
let wL=0;
L.apply=function(t){if(!L.n)return;watch();if(!quad)build();size();const T=THREE,u=quad.material.uniforms;
 // no sprites, glows, snow or mostly see-through bits in the solid passes (they'd draw as hard squares); things drawn see-through but
 // mostly solid (your body has fade-able materials) count as solid. In the job views your body is cut down
 // to your gloves (crew.js meCut): the flat-colour pass keeps that cut, the normals pass can't, so your body sits out of the normals pass there
 const me=window.PLAY&&PLAY.me&&PLAY.me.root,meOff=!!(me&&me.visible&&window.__ME_U&&__ME_U.meCut.value>0);
 hid.length=0;swp.length=0;glo.length=0;scene.traverse(o=>{if(!o.visible)return;const m=o.material;if(!m)return;
  if(o.isSprite||o.isPoints||o.isLine||Array.isArray(m)||(m.transparent&&m.opacity<.5)||m.blending===T.AdditiveBlending||m.isShaderMaterial||m.depthWrite===false||m.colorWrite===false){o.visible=false;hid.push(o);if(!Array.isArray(m)&&m.blending===T.AdditiveBlending)glo.push(o);return}
  if(o.isMesh)swp.push(o,m)});
 const bg=scene.background,fog=scene.fog,tm=R.toneMapping,au=R.shadowMap.autoUpdate,cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha(),ac=R.autoClear;
 scene.background=null;scene.fog=null;R.toneMapping=T.NoToneMapping;
 for(let i=0;i<swp.length;i+=2)swp[i].material=aMat(swp[i+1]);R.setRenderTarget(rtA);R.setClearColor(0x000000,0);R.clear();R.render(scene,cam);R.shadowMap.autoUpdate=false;/* the shadow map is drawn once, in the first pass */if(meOff)me.visible=false;
 for(let i=0;i<swp.length;i+=2)swp[i].material=nMat(swp[i+1]);R.setRenderTarget(rtN);R.setClearColor(0x8080ff,1);R.clear();R.render(scene,cam);
 for(let i=0;i<swp.length;i+=2)swp[i].material=swp[i+1];
 // the glow pass: only the additive things, on their own layer, depth-tested against the solid scene, onto black
 const lm=cam.layers.mask;R.autoClear=false;for(const o of glo){o.visible=true;o.layers.enable(GL)}cam.layers.set(GL);
 R.setRenderTarget(rtG);R.setClearColor(0x000000,1);R.clear(true,false,false);R.render(scene,cam);cam.layers.mask=lm;for(const o of glo)o.layers.disable(GL);
 R.setClearColor(cc,ca);scene.background=bg;scene.fog=fog;R.toneMapping=tm;R.shadowMap.autoUpdate=au;for(const o of hid)o.visible=true;if(meOff)me.visible=true;R.setRenderTarget(null);
 INK.dp.value=R.getPixelRatio()*(L.lvl?2/3:1);/* the drawing passes' pixels per screen point, for the ink's width */u.tA.value=rtA.texture;u.tN.value=rtN.texture;u.tD.value=rtN.depthTexture;u.tG.value=rtG.texture;u.time.value=t||0;u.look.value=L.n;u.boil.value=L.boil;u.ls.value=L.ls;u.nt.value=window.SHIFT==='night'?1:0;u.lq.value=L.lvl?1:0;u.cn.value=cam.near;u.cf.value=cam.far;
 R.render(qs,qc);R.autoClear=ac};
L.set=n=>{L.n=n};
// the comic materials an object draws with (flat colour, normals), for the loading screen to build ahead (scene.js warmUp); none for the
// things the passes leave out or draw as they are (sprites, lines, glow, see-through effects)
L.warm=o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||m.blending===THREE.AdditiveBlending||m.isShaderMaterial||m.depthWrite===false||m.colorWrite===false)return[];return[aMat(m),nMat(m)]};
/* build one object's shaders the way the passes draw it: into a target (linear colour) with no film curve and no fog; built any other way they
   came out as different shaders and were built again in play */
let wrt=null;
L.compile=(o,cam)=>{const m0=o.material;if(!m0)return;const vs=L.warm(o);if(!vs.length)vs.push(m0);if(!wrt)wrt=new THREE.WebGLRenderTarget(1,1);
 const fog=scene.fog,rt=R.getRenderTarget(),tm=R.toneMapping;scene.fog=null;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(wrt);try{for(const v of vs){o.material=v;R.compile(scene,cam)}}finally{o.material=m0;scene.fog=fog;R.toneMapping=tm;R.setRenderTarget(rt)}};
window.LOOK=L;
})();
