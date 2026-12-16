'use strict';
// play/hood.js: the view from inside the hood (the real pipeline weld, research/REAL_WELD_PROMPT.md). While the hood's down this draws the
// frame instead of the comic look: a near black lens, with only what the arc lights up (the puddle, the rod tip, a few centimetres of
// bevel), the orange flame, the sparks, and after the arc breaks nothing but the bead fading from red.
// Why it has its own small scene: the comic look (parts/looks.js) flattens every glow into a burst and ignores exposure, so a dark lens
// can't be drawn through it. Every surface here is lit in its own shader by the arc's position, with no scene lights, so nothing gets
// rebuilt mid-weld and a phone draws about a dozen small things instead of the whole right-of-way.
// The picture is the game camera's, magnified ZOOM times about the rod tip. The tip stays exactly where the thumb control (play/runrod.js)
// has it, the steel slides past under it, and 1 mm across the joint comes out near runrod's PXMM, so the rod moves sideways as far as your thumb.
//  HOOD.draw(t) draws a frame; HOOD.on() is it down; HOOD.K the numbers to tune; HOOD.heat the bead's glow by side and sample
(function(){
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WT=.00635,LAND=.0016,GAP=.0016,TB=Math.tan(Math.PI/6),HW=GAP/2+(WT-LAND)*TB;// the joint: 1/4" wall, 1/16 land, 1/16 gap, 30 degree bevels
const K={zoom:3/* times, upright */,zoomL:2.2/* a phone on its side */,lift:1/* how far the steel near the arc is brought up for a phone: 0 a real lens */,glow:1.9/* s for the bead to lose most of its red */};
let built=false,HS=null,HC=null,U=null,M={},HT=null,HD=null,NS=0,last=0,fl=1,flT=0;
const W=()=>window.WELD,RR=()=>window.RUNROD&&RUNROD.RR;
// ---------- shared shader code
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;
const LIT=`uniform vec3 uA,uF,uE;uniform float uI,uFl,uLift;
// the arc lights a centimetre or so hard and then drops to nothing; uLift keeps a trace of the joint ahead for a phone
float fall(float d2){return uI*(5.*pow(2.4e-5/(d2+2.4e-5),1.9)+uLift*.055*pow(2.e-4/(d2+2.e-4),1.5));}
vec3 lit(vec3 P,vec3 N,vec3 base,float gloss){vec3 L=uA-P;float d2=dot(L,L);L/=sqrt(d2);vec3 E=normalize(uE-P);
 float f=fall(d2),nl=max(0.,dot(N,L))*.9+.1,s=pow(max(0.,dot(N,normalize(L+E))),24.)*gloss;
 vec3 c=vec3(.80,1.,.98)*f*(base*nl+s);
 vec3 G=uF-P;float g2=dot(G,G);c+=vec3(1.,.36,.10)*base*uFl*.34*pow(1.1e-4/(g2+1.1e-4),1.6)*(.3+.7*max(0.,dot(N,G/sqrt(g2))));return c;}
vec3 hot(float h){h=clamp(h,0.,1.);return vec3(1.05*pow(h,1.7),.20*pow(h,2.3),.145*pow(h,2.2));}`;
const VS=`varying vec3 vP,vN;varying vec2 vU;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*viewMatrix*p;}`;
const mat=(fs,o={})=>new T.ShaderMaterial(Object.assign({uniforms:U,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 vP,vN;varying vec2 vU;uniform float uT;${NOISE}${LIT}${fs}`},o));
// ---------- the steel: both pipe ends as one ring of cross-sections (outside, bevel, land), uv = along (m), across (m from the gap's middle)
const jag=(i,s,k)=>{const h=a=>{const v=Math.sin(a*127.1+s*31.7+k*7.3)*43758.5453;return v-Math.floor(v)-.5},q=i%480,sm=(p)=>{const a=q/p,j=Math.floor(a),f=a-j,u=f*f*(3-2*f),m=480/p;return h(j%m+p*9)*(1-u)+h((j+1)%m+p*9)*u};return sm(12)*.6+sm(3)*.4};
function steelGeo(far=.06,up=0){const n=480,R0=PR+up,prof=[[-far,0],[-.02,0],[-HW,0],[-HW,0],[-GAP/2,1],[-GAP/2,1],[-GAP/2,2]],R=[R0,R0,R0,R0,PR-WT+LAND,PR-WT+LAND,PR-WT],pos=[],nor=[],uv=[],ix=[];
 const nm=[[1,0],[1,0],[1,0],[Math.sin(Math.PI/6),Math.cos(Math.PI/6)],[Math.sin(Math.PI/6),Math.cos(Math.PI/6)],[0,1],[0,1]];
 for(const s of[1,-1]){const b0=pos.length/3;for(let i=0;i<=n;i++){const a=i/n*TAU,sn=Math.sin(a),cs=Math.cos(a);
   for(let k=0;k<7;k++){const jz=k>3?jag(i,s,1)*.00055:k>1?jag(i,s,2)*.0007:0;pos.push(sn*R[k],PY+cs*R[k],(prof[k][0]+jz)*s);nor.push(sn*nm[k][0],cs*nm[k][0],nm[k][1]*s);uv.push(a*PR,prof[k][0]*s)}}
  for(let i=0;i<n;i++)for(const k of[0,1,3,5]){const a=b0+i*7+k,b=a+1,c=a+7,d=c+1;ix.push(a,b,c,b,d,c)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
const PRE={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};// light that also hides a bit of what's behind it
const quad=()=>new T.PlaneGeometry(1,1);
const SN=window.LOW_GFX?50:80,SPK=[],SP=new Float32Array(SN*6),SS=new Float32Array(SN*2);let spi=0;
function build(){HS=new T.Scene();HC=new T.PerspectiveCamera();HC.matrixAutoUpdate=false;NS=W().N+1;
 HD=new Float32Array(NS*2*4);HT=new T.DataTexture(HD,NS,2,T.RGBAFormat,T.FloatType);HT.magFilter=HT.minFilter=T.NearestFilter;HT.needsUpdate=true;
 U={uA:{value:V(0,0,0)},uF:{value:V(0,0,0)},uE:{value:V(0,0,0)},uI:{value:0},uFl:{value:0},uLift:{value:1},uT:{value:0},uH:{value:HT},uSide:{value:0},uKH:{value:.0012},uPw:{value:1},uPh:{value:0},uPx:{value:0},uBal:{value:0},uRun:{value:0},uSag:{value:0},uCh:{value:0},uRL:{value:.1},uRH:{value:0},uTv:{value:V(0,1,0)},uWv:{value:0}};
 const jf=new T.Group();jf.name='hood joint';HS.add(jf);M.jf=jf;
 // pipe ends: dull scale outside, ground bright on the bevel with the wheel's fine scratches running round the joint
 M.steel=new T.Mesh(steelGeo(),mat(`void main(){float z=abs(vU.y),bev=step(z,${(HW+.00005).toFixed(5)});vec3 N=normalize(vN);
  float sc=ns(vec2(vU.x*900.,vU.y*60000.))*.5+ns(vec2(vU.x*260.,vU.y*21000.))*.5,bl=fb(vec2(vU.x*70.,vU.y*260.));
  float pit=smoothstep(.5,.72,fb(vU*vec2(1500.,1500.)));vec3 b=mix(mix(vec3(.10,.085,.075),vec3(.17,.17,.165),bl)*(1.-.6*pit),vec3(.50,.52,.52)*(.45+.9*sc),max(bev,smoothstep(.016,.0045,z)*.5));N=normalize(N+vec3(ns(vU*1900.)-.5,ns(vU*1900.+9.)-.5,ns(vU*1900.+21.)-.5)*mix(.7,.22,bev));
  vec2 bc=vU*560.,bi=floor(bc),bf=fract(bc)-.5-(vec2(h1(bi+3.),h1(bi+9.))-.5)*.55;float br=.10+.20*h1(bi+5.),bd=length(bf),bb=step(.90-.10*smoothstep(.02,.004,z),h1(bi))*smoothstep(br,br*.8,bd);/* spatter: little balls stuck to the steel */
  N=normalize(mix(N,N*.6+vec3(0.,0.,1.)*bf.y*3.5+normalize(cross(N,vec3(0.,0.,1.)))*bf.x*3.5,bb));b=mix(b,vec3(.17,.16,.15),bb);
  vec3 c=lit(vP,N,b*mix(.50,.62,bev),mix(mix(.03,.22,bev)*(.4+1.2*sc),.7,bb));
  // the corners catch the light further out than the faces: the bevel's top edge, and the hairline down each side of the gap
  float wob=(ns(vec2(vU.x*1400.,vU.y>0.?1.:9.))-.5)*.00016,ed=smoothstep(.00022,.00004,abs(z-${HW.toFixed(5)}+wob))*.5+smoothstep(.00020,.00003,abs(z-${(GAP/2).toFixed(5)}+wob*.6));
  vec3 L=uA-vP;float d2=dot(L,L);c+=vec3(.85,.95,.9)*ed*uI*(.8*pow(5.e-5/(d2+5.e-5),1.7)+uLift*.030*step(z,.0015)*pow(6.e-4/(d2+6.e-4),1.6))*smoothstep(.25,.85,ns(vec2(vU.x*420.,z*9000.)))*1.3;
  gl_FragColor=vec4(c,1.);}`,{side:T.DoubleSide}));jf.add(M.steel);
 // the bead: the game's own ribbons (their shape is the weld you ran), with ripples, dark glassy slag along the toes, and their heat
 // M.bead is the pass you're on, M.under the cold one below it (uUn 1: no heat, brushed, and it runs on ahead of the rod)
 const beads=un=>[1,2].map(s=>{const m=new T.Mesh(W().BEAD[s-1].g,mat(`uniform sampler2D uH;uniform float uSide,uUn,uWv;uniform vec3 uTv;
  void main(){vec3 N=normalize(vN);if(dot(N,uE-vP)<0.)N=-N;float v=vU.y*2.-1.,q=vU.x*4.2+(1.-v*v)*2.1+fb(vU*vec2(1.1,2.2))*3.1,r=sin(q*6.283)*.5+sin(q*2.7+1.)*.25,toe=smoothstep(.5,.97,abs(v)),lump=fb(vU*vec2(5.,7.));float sv=sin(abs(v)*1.5708);if(sv>1.02-.36*fb(vec2(vU.x*1.9,v>0.?3.:17.))*(.45+1.1*ns(vec2(vU.x*.55,v>0.?5.:11.))))discard;
  vec3 cq=vP-uA;float al=dot(cq,uTv);if(uUn<.5&&dot(cq,cq)<4.e-4&&al>-.0010-(.0022+.0052*uWv)*sv*sv+(.0016+.0016*uWv)*(lump-.5))discard;/* a weave freezes at its toes first: the front curves back */
  float hx=clamp(vU.x/${(W().SPAN*PR/.0055).toFixed(4)},0.,1.)*${(NS-1).toFixed(1)},hi=floor(hx),hf=hx-hi;float h=mix(texture2D(uH,vec2((hi+.5)/${NS.toFixed(1)},uSide)).r,texture2D(uH,vec2((min(hi+1.,${(NS-1).toFixed(1)})+.5)/${NS.toFixed(1)},uSide)).r,hf)*(1.-uUn)*(1.-uWv*(.10+.42*sv*sv*sv));
  vec3 tg=normalize(cross(N,vec3(0.,0.,1.)));N=normalize(N+tg*r*(.10+.22*ns(vec2(vU.x*.7,4.)))+vec3(lump-.5)*.5);
  vec3 b=mix(vec3(mix(.10,.30,uUn))*(.5+lump),vec3(mix(.03,.10,uUn)),toe*.8);
  vec3 c=lit(vP,N,b,mix(.5,.9,toe)*(.3+1.1*lump));
  float eg=smoothstep(.0,.16,sv-(.82-.46*fb(vec2(vU.x*1.7,v>0.?2.:13.))*(.4+1.2*ns(vec2(vU.x*.6,v>0.?6.:15.))))),cr=smoothstep(.47,.60,fb(vU*vec2(1.5,2.4)+3.))*(1.-smoothstep(.72,.98,h)*.6);/* slag crusting over it: dark along ragged edges and in patches, the heat showing between and through the ripples */
  h*=(1.-.45*eg)*(1.-.30*cr)*(1.+.14*(lump-.5)+.035*r);c*=1.-.5*eg;c+=hot(h);{float hl=abs(fract(q*.5+.35*lump)-.5)*2.;c+=vec3(.55,.20,.14)*h*h*smoothstep(.10,.0,hl)*smoothstep(.35,.75,ns(vec2(vU.x*1.3,v*3.)))*smoothstep(.45,.9,h);}/* fine bright wrinkles where the slag's skinning over */
  // slag still running: a bright thread down each toe, just behind the puddle
  vec3 L=uA-vP;float d2=dot(L,L);c+=vec3(1.,.82,.7)*uI*smoothstep(.10,.0,abs(abs(v)-.86+.10*(ns(vec2(vU.x*3.,v>0.?2.:7.))-.5)))*2.4*pow(5.e-5/(d2+5.e-5),2.2)*smoothstep(.25,.7,ns(vec2(vU.x*5.-uT*.4,v>0.?1.:5.)));
  gl_FragColor=vec4(c,1.);}`,{side:T.DoubleSide,uniforms:Object.assign({},U,{uSide:{value:s===1?.25:.75},uUn:{value:un}}),vertexShader:'attribute vec2 aH;'+VS.replace('void main(){','float b1(float x){return fract(sin(x*91.7)*43758.5);}float bn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(b1(i),b1(i+1.),f);}void main(){vec3 bp=position;bp.z=bp.z*(.94+.30*(bn(uv.x*.83)-.5)+.16*(bn(uv.x*.31+4.)-.5))+.0007*(bn(uv.x*.47+9.)-.5);').replace('vec4(position,1.)','vec4(bp,1.)').replace(/\buv\b/g,'aH')}));m.frustumCulled=false;jf.add(m);return m});M.bead=beads(0);M.under=beads(1);for(const m of M.under)m.visible=false;
 // the puddle: a white pool filling the groove, swirling, going to dull red at the back. The keyhole is a black bite out of its front edge with
 // a bright melting rim: that edge is what you steer by. uv in mm: x across, y along (+ is the way you're travelling), the rod's tip at 0
 M.pud=new T.Mesh(quad(),mat(`uniform float uKH,uPh,uPx,uCh,uBal,uRun,uSag,uPw;
  void main(){vec2 p=(vU-.5)*vec2(16.,40.);p.x-=uPx*smoothstep(-12.,2.,p.y);p.y-=uRun*2.6*smoothstep(-9.,1.,p.y);p.x*=1.-.18*uSag*(1.+.4*sin(uT*17.));float y=p.y<0.?p.y/uPw:p.y,x=p.x,k=uKH*1000.,y0=3.1+k*.8;
   float n1=fb(vec2(x*.9,y*.5+uT*2.3)),n2=fb(vec2(x*1.4+5.,y*.9+uT*3.1));
   float back=smoothstep(-13.,mix(-4.,-9.,smoothstep(0.,.3,uI)),y+(n1-.5)*2.),w=4.55*uPw*sqrt(clamp(1.-pow(clamp((-1.6-y)/(y<-1.6?11.5:99.),0.,1.),2.4),0.,1.))+(fb(vec2(y*.42+uT*.4,x>0.?3.:21.))-.5)*.5-.9*uCh;w=mix(w,k*.80+.1,smoothstep(y0-k*1.1-1.4,y0+k*.50,y));
   w*=1.+.42*uBal*sign(x)*smoothstep(0.,1.2,abs(x));vec2 hp=vec2((x-uBal*k*.75)*(1.-.22*uBal*sign(x)),(y-y0)*.92-uBal*x*.28);float ka=atan(hp.x,hp.y),kd=length(hp*vec2(1.+.10*sin(uT*1.3),hp.y>0.?.86:1.06))+k*(.12*sin(ka*2.+uT*1.1+1.)+.07*sin(ka*3.-uT*1.7)+.16*(ns(vec2(ka*1.6+9.,uT*1.6))-.5));
   float px=max(fwidth(x),.03),body=smoothstep(px,-px,abs(x)-w)*smoothstep(px,-px,y-(y0+k*.42)),hole=smoothstep(px,-px,kd-k);
   float rim=smoothstep(.42,.02,abs(kd-k-.06))*smoothstep(y0+k*.30,y0-k*.55,y)*(.55+.45*smoothstep(.15,.9,abs(x)/k));
   float a=max(body,max(hole*.97,rim*.9*smoothstep(1.2,.4,kd-k)))*back;a*=smoothstep(.015,.06,uI+uPh);if(a<.01)discard;
   float yb=y-.20*x*x+(n1-.5)*1.5+.5*sin(uT*2.1),wz=smoothstep(-7.6,-5.9,yb),e=abs(x)/max(w,.1);
   vec3 c=hot(uPh*mix(.50,.72,smoothstep(-12.,1.,y))*(1.-.45*smoothstep(.50,.64,fb(vec2(x*.7+11.,y*.5)))*(1.-smoothstep(.1,.4,uI))))*(.8+.9*(n2-.5))*(1.-.45*e*e);
   c+=uI*mix(vec3(0.),vec3(5.6,6.6,6.2)*(.95+.35*n2),wz)*(1.-.3*smoothstep(.75,1.,e))*(1.-.62*smoothstep(.2,.9,-uBal*x/max(w,.1)));
   c+=uI*vec3(1.5,.5,.2)*smoothstep(-10.,-5.,y)*(1.-wz)*n2;float isl=smoothstep(.56,.70,fb(vec2(x*.8+3.,y*.42+uT*.9)+n1*.6))*smoothstep(1.,-3.5,y);c*=1.-.45*isl*(1.-wz*.7);c+=uI*vec3(2.4,1.9,1.5)*smoothstep(.20,.04,abs(yb+9.1+.5*(ns(vec2(x*1.3,uT*.6))-.5)))*smoothstep(.30,.65,ns(vec2(x*.9+uT*.3,2.)));/* the bright hairline round the back where the slag starts *//* slag islands riding back on it */
   c*=smoothstep(.1,.9,body);c+=rim*(1.-hole)*(.35+1.1*ns(vec2(ka*1.9+4.,uT*2.6)))*(vec3(6.,5.4,4.2)*uI+vec3(2.6,1.25,.95)*uPh*(1.-uI)*smoothstep(.2,.95,abs(x)/k));
   float fi=fb(vec2(x*.32+uT*.7,y*.22+uT*3.4));vec3 in_=uI*(vec3(.55,.15,.03)*smoothstep(.42,.80,fi)+vec3(1.1,.5,.16)*smoothstep(.62,.9,fi))*smoothstep(k*1.15,k*.2,kd)*(.35+.65*smoothstep(1.4,2.6,k));
   c=mix(c,in_,hole);gl_FragColor=vec4(c*a,a);}`,Object.assign({side:T.DoubleSide,depthTest:false},PRE)));M.pud.renderOrder=2;HS.add(M.pud);
 // the rod: a dark bar, its flux burnt back to a glowing cup at the tip
 const rg=new T.CylinderGeometry(1,1,1,20,40,true);rg.translate(0,.5,0);{const q=rg.attributes.position,nz=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
  for(let i=0;i<q.count;i++){const j=i%21%20,r=Math.floor(i/21),f=1+(nz(j,r)-.5)*.10;q.setX(i,q.getX(i)*f);q.setZ(i,q.getZ(i)*f)}}/* the flux is rough: a clean edge against the glare looks drawn */
 M.rod=[0,1].map(i=>{const m=new T.Mesh(rg,mat(`uniform float uPh,uRL,uRH;void main(){vec3 N=normalize(vN);float d=length(vP-uA),n=fb(vP.xy*1100.+vP.z*900.),ry=vU.y*uRL;if(${i?'false':'true'}&&ry<.0006+.0006*sin(vU.x*6.283+uT*.35)+.0002*sin(vU.x*18.85+2.))discard;ry*=10.;
  vec3 E=normalize(uE-vP);float edge=pow(1.-abs(dot(N,E)),3.);
  vec3 c=vec3(.004,.005,.005)+vec3(.5,.6,.56)*edge*uI*.07*pow(1.2e-4/(d*d+1.2e-4),1.4)*(.4+n);c+=${i?'0.':'1.'}*(vec3(.10,.016,.004)*(.5+n)*exp(-ry*70.)+vec3(.9,.42,.2)*smoothstep(.017,.008,ry+(n-.5)*.010))*(.8*uI+.3*uPh);float rn=fb(vec2(vU.x*7.,ry*42.)),rf=abs(dot(N,E)),rg=uRH*(.25+.75*smoothstep(.02,.35,ry))*(.75+.5*rn);c+=vec3(.62,.052,.006)*rg*rg*(.25+.75*rf*rf)+vec3(.9,.16,.02)*rg*rg*smoothstep(.60,.72,fb(vec2(vU.x*11.+3.,ry*26.)))*.5*rf;/* heat soaking out through the flux, brighter where it's cracked */gl_FragColor=vec4(c,1.);}`,{depthTest:false,depthWrite:false,transparent:true}));m.frustumCulled=false;m.renderOrder=8-i*.1;HS.add(m);return m});
 stingBuild();
 // seen face on: the arc (a small white hook under the cup), its blue haze with smoke curling in it, and the flame
 const face=`uniform vec2 uSz;uniform vec3 uC,uX,uY;varying vec2 vU;void main(){vU=uv*2.-1.;vec3 p=uC+uX*vU.x*uSz.x+uY*vU.y*uSz.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const bb=(fs,o)=>{const u={uSz:{value:new T.Vector2(.01,.01)},uC:{value:V(0,0,0)},uX:{value:V(1,0,0)},uY:{value:V(0,1,0)},uI:U.uI,uT:U.uT,uFl:U.uFl};
  const m=new T.Mesh(quad(),new T.ShaderMaterial(Object.assign({uniforms:u,vertexShader:face,fragmentShader:`precision highp float;varying vec2 vU;uniform float uI,uT,uFl;${NOISE}${fs}`,transparent:true,depthWrite:false,depthTest:false},o)));m.frustumCulled=false;HS.add(m);return m};
 // smoke lit by the arc: thin teal wisps that curl away, and the faint green the lens gives everything close to it
 M.haze=bb(`void main(){float r=length(vU);if(r>1.)discard;vec2 q=vU*2.4+vec2(0.,-uT*.55);float a=fb(q+3.),b=fb(q*1.6+vec2(a*2.2,-uT*.5));float wsp=pow(1.-abs(2.*fb(q*1.3+vec2(b*2.4,a*1.6))-1.),7.);
  float near=pow(1.-r,2.2);gl_FragColor=vec4((vec3(.004,.011,.010)*near+vec3(.017,.034,.029)*smoothstep(.42,.72,a*.55+b*.45)*pow(1.-r,2.4)*smoothstep(.04,.22,r)*(.7+1.1*fb(vec2(uT*.35,4.))))*uI,0.);}`,PRE);M.haze.renderOrder=4;
 // the flame: burning gas, see-through, rolling up and tearing into holes; white-yellow only where it leaves the arc
 const FLM=`uniform float uK;void main(){float y=vU.y*.5+.5,x=vU.x,t=uT*1.0;
  // a sheet of burning gas: it snakes, swells and pinches as it climbs, tears off in puffs, yellow where it leaves the arc
  float s1=ns(vec2(y*1.7-t*2.6,1.))-.5,s2=ns(vec2(y*3.9-t*4.3,7.))-.5,cx=(s1*.62+s2*.22)*smoothstep(.02,.75,y);
  float w=(.17+.20*smoothstep(.0,.55,y))*(1.+.95*(ns(vec2(y*2.9-t*3.4,13.))-.5)+.5*(ns(vec2(y*6.5-t*5.6,x>cx?19.:31.))-.5));w*=smoothstep(1.,.70,y+.30*(ns(vec2(t*1.7,3.))-.5));
  vec2 q=vec2((x-cx)*2.3,y*2.7-t*3.6);float f1=fb(q+fb(q*1.3+t)*1.3),tear=smoothstep(.16,.34,ns(vec2(x*1.4+cx,y*3.1-t*3.9))+.75*(1.-y)-.10);
  float e=(w-abs(x-cx))/(.045+.13*y),env=clamp(e,0.,1.);env*=env*(3.-2.*env);env*=smoothstep(.0,.05,y)*tear;
  float den=env*(.16+1.25*smoothstep(.30,.72,f1)),core=env*smoothstep(.50,.0,y)*smoothstep(.35,.7,f1+.3*(1.-abs(x-cx)/max(w,.01)));
  vec3 c=vec3(.34,.060,.006)*den*(1.-.45*y)+vec3(.60,.22,.018)*core*core*1.5+vec3(2.0,1.2,.5)*pow(max(0.,1.-y*6.5),2.)*env;
  gl_FragColor=vec4(c*uFl*uK,clamp(den*.14*uK,0.,.2));}`;
 M.flame=bb(FLM,PRE);M.flame.renderOrder=5;M.flame.material.uniforms.uK={value:1};
 M.blow=bb(FLM,PRE);M.blow.renderOrder=5.1;M.blow.material.uniforms.uK={value:0};/* the arc blowing through the gap ahead of the rod */
 {// specks: pinpoints of burning metal and dust drifting out and down, everywhere
 const n=window.LOW_GFX?90:150,q=new Float32Array(n*3),o=new Float32Array(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,z=Math.random()*1.5-.5,m=Math.sqrt(Math.max(0,1-z*z));q[i*3]=Math.cos(a)*m;q[i*3+1]=Math.sin(a)*m;q[i*3+2]=z;o[i]=Math.random()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('aO',new T.BufferAttribute(o,1));
 M.dots=new T.Points(g,new T.ShaderMaterial(Object.assign({uniforms:{uA:U.uA,uT:U.uT,uI:U.uI,uPx:{value:1},uN:{value:_n},uX:{value:V(1,0,0)},uV:{value:V(0,1,0)}},vertexShader:`attribute float aO;uniform vec3 uA,uN,uX,uV;uniform float uT,uPx;varying float vB;
  void main(){float L=.45+aO*1.1,g=uT/L+aO*17.,f=fract(g),k=fract(sin((floor(g)+aO*91.)*78.2)*437.5);float d=(.004+.055*(.3+k)*(1.-exp(-f*2.6)));vec3 dir=normalize(uX*position.x+uV*position.y+uN*position.z);vec3 p=uA+dir*d+vec3(0.,-.045*f*f,0.)+uX*.003*sin(uT*5.+aO*40.);
  vB=(1.-f)*smoothstep(0.,.06,f)*(.25+.75*k*k);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=uPx*(1.3+1.9*k*k*k);}`,
  fragmentShader:`precision mediump float;uniform float uI;varying float vB;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(5.2,4.1,2.7)*vB*smoothstep(.5,.15,r)*(.25+.75*uI),0.);}`},PRE)));M.dots.frustumCulled=false;M.dots.renderOrder=7.2;HS.add(M.dots)}
 M.arc=bb(`void main(){float r=length(vU*vec2(1.,1.15)),n=fb(vU*3.+uT*9.);gl_FragColor=vec4((vec3(9.,10.5,11.)*smoothstep(.34,.08,r*(.8+.5*n))+vec3(.5,.75,.85)*pow(max(0.,1.-r),3.))*uI,0.);}`,PRE);M.arc.renderOrder=6;
 // sparks: thin streaks, each drawn from where it is back to where it was a moment ago
 for(let i=0;i<SN;i++)SPK.push({p:V(0,-9,0),v:V(0,0,0),l:1,m:0});const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(SP,3));sg.setAttribute('aS',new T.BufferAttribute(SS,1));
 M.spk=new T.LineSegments(sg,new T.ShaderMaterial({vertexShader:`attribute float aS;varying float vS;void main(){vS=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`precision mediump float;varying float vS;void main(){if(vS<=0.)discard;gl_FragColor=vec4(mix(vec3(1.6,.45,.10),vec3(5.,3.6,2.2),smoothstep(.35,.9,vS))*vS,0.);}`,...PRE}));
 M.spk.frustumCulled=false;M.spk.renderOrder=7;HS.add(M.spk);lensBuild();
 built=true}
// ---------- your hand. Nobody holds a rod still: the tip wanders side to side and scrapes ahead and back, the rod rocks about it, and its angle
// changes round the pipe (more drag down the sides so the arc holds the puddle up, straight in at the top and bottom). Your thumb leans it too.
const H={bal:0,lng:0,t:0,ph:0,x:0,y:0,up:0,px:0,lx:0,tx:null,lean:0,drag:0,ch:0,rh:0,pop:2,wasStuck:false},vn=(x,s)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f),h=a=>{const v=Math.sin(a*157.31+s*71.7)*43758.5453;return(v-Math.floor(v))*2-1};return h(i)*(1-u)+h(i+1)*u};
function hand(dt,G,arc){if(!(dt>0))return;H.t+=dt;const r=RR()||{},n=W().pass?W().pass().name:'root',wv=n==='fill'||n==='cap',t=H.t,kh=r.kh||1.6;
 H.ph+=dt*TAU*(1.9+.8*vn(t*.6,1));const A=(wv?.12:.20)*(.65+.55*vn(t*.5,2)),wh=n==='hot'?1.5:.32+.9*clamp((kh-2.2)/1.2,0,1);
 const x=A*Math.sin(H.ph)+.17*vn(t*.8,3)+.07*vn(t*9,4),y=wh*(Math.pow(.5+.5*Math.sin(H.ph*.5+.8),2)-.3)+.25*vn(t*1.3,5);H.x=x*.001;H.y=y*.001;H.up=(.45+.45*vn(t*1.1,6)+.2*Math.max(0,y))*.001;const sg=G.side===2?-1:1;H.px=((r.lag||0)*1.35-(r.off||0))*1000*sg*(wv?0:1)+x*.3;H.bal=(r.bal||0)*sg;H.lng=arc?r.lng||0:0;H.up+=.0016*H.lng;if(window.RODPAD&&arc)H.up-=.0004*Math.max(0,RODPAD.push);
 const tx=r.down?r.tx:null;if(tx!=null){if(H.tx==null)H.tx=tx;H.lx+=((tx-H.tx)-H.lx)*(1-Math.exp(-dt*14));H.tx+=(tx-H.tx)*(1-Math.exp(-dt*1.8))}else{H.tx=null;H.lx*=Math.exp(-dt*5)}
 const c=Math.abs(W().phAt(G.side||1,G.u)),th=clamp(H.lx/(r.stuck?90:150),-.55,.55);H.lean=-.085*A/.62*Math.sin(H.ph+.5)+.05*vn(t*.45,7)+th+.20*H.bal;H.drag=(window.RODPAD&&n!=='tack'?.02+RODPAD.ang*.016:.10+.34*Math.pow(Math.sin(clamp(c,0,Math.PI)),1.5))+.10*vn(t*.37,8)+.055*Math.sin(H.ph*.5);
 H.ch+=(((arc&&r.chill)||0)-H.ch)*(1-Math.exp(-dt*6));const sh=clamp((.125-(G.rodLen||0))/.075,0,1)*.62,st=r.stuck?Math.min(1,.15+r.stuck.t*.45):0;H.rh+=(Math.max(arc?sh*sh:0,st)-H.rh)*(1-Math.exp(-dt*(r.stuck?3:1.5)));
 // now and then it spits: a bang, a brighter flash and a shower
 H.pop-=dt;if(arc&&H.pop<=0){H.pop=.5+Math.random()*2.3;const k=.5+Math.random();burst(6+k*9|0,1.25);fl=1.5+.4*k;flT=.05;window.ARCSND&&ARCSND.pop(.5+.5*k);HOOD.pops=(HOOD.pops||0)+1}
 if(H.wasStuck&&!r.stuck&&(r.sticks||0)>0){burst(14,1);window.ARCSND&&ARCSND.snap();HOOD.snaps=(HOOD.snaps||0)+1}H.wasStuck=!!r.stuck;
 if(window.ARCSND&&G.gm)ARCSND.set({on:arc,kh:n==='root'||n==='tack'||n==='bays'?kh:.9,chill:H.ch,stuck:!!r.stuck,lng:H.lng,push:window.RODPAD&&n!=='tack'?.12+.85*Math.max(0,RODPAD.over||0)+.2*Math.max(0,RODPAD.push):.15})}
function burst(n,v){frame(W().G);for(let i=0;i<n;i++){const s=SPK[spi=(spi+1)%SN];s.p.copy(_a);s.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.7).addScaledVector(_n,.8).normalize().multiplyScalar((.3+Math.random()*1.5)*v);s.l=0;s.m=.2+Math.random()*.5}}
let DR=null;const DP={v:0,t:9,n:0};function dropStep(dt,G,arc){const r=RR()||{};if(!DR){DR=new T.Mesh(new T.SphereGeometry(1,14,12),new T.ShaderMaterial({uniforms:{uHt:{value:1}},vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uHt;varying vec3 n;void main(){float f=.45+.55*abs(normalize(n).z);gl_FragColor=vec4(vec3(5.,3.1,1.5)*f*uHt,1.);}',depthTest:false}));DR.renderOrder=7.5;DR.visible=false;DR.frustumCulled=false;HS.add(DR)}
 if((r.drips||0)>DP.n){DP.t=0;DP.v=0;burst(10,.6)}DP.n=r.drips||0;
 if(DP.t<.7){DP.t+=dt;DP.v+=9.8*dt;DR.position.y-=DP.v*dt;DR.material.uniforms.uHt.value=Math.max(.1,1-DP.t*1.2);DR.scale.set(.0017,.0026,.0017);DR.visible=true}
 else if(arc&&r.sag>.2){frame(G);DR.position.copy(_a0).addScaledVector(_n,.0015).addScaledVector(Y,-.0015-.0055*r.sag);const w=.0012+.0013*r.sag;DR.scale.set(w,w*(1+.7*r.sag),w);DR.material.uniforms.uHt.value=1;DR.visible=true}else DR.visible=false}
let ST=null;function stingBuild(){const g=new T.Group(),mk=(geo,col,ro,gl,p,r,s)=>{const m=new T.Mesh(geo,mat(`uniform float uRH;void main(){vec3 N=normalize(vN);float n=fb(vP.xy*${gl>.4?'900.':'420.'}+vP.z*700.);vec3 E=normalize(uE-vP);float rim=pow(1.-abs(dot(N,E)),2.5);vec3 b=${col}*(.45+1.1*n);
  vec3 L=uA-vP;float d2=dot(L,L);vec3 c=b*(max(0.,dot(N,normalize(L)))*.85+.15)*uI*vec3(.8,1.,.95)*1.5*pow(1.1e-3/(d2+1.1e-3),1.25)+vec3(.35,.45,.42)*rim*uI*.10*pow(1.5e-3/(d2+1.5e-3),1.)*(.4+n);c+=b*vec3(1.,.4,.12)*uFl*.10;c+=b*uRH*vec3(.5,.08,.02)*.25;gl_FragColor=vec4(c,1.);}`,{depthTest:true,depthWrite:true,transparent:true}));m.position.set(...p);m.rotation.set(...r);if(s)m.scale.set(...s);m.frustumCulled=false;m.renderOrder=9+ro*.01;g.add(m)};
 const cy=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n,4);
 mk(new T.CylinderGeometry(.0042,.0050,.017,10,3),'vec3(.17,.12,.07)',1,.6,[-.0005,.004,.0050],[0,0,0]);mk(new T.CylinderGeometry(.0042,.0050,.017,10,3),'vec3(.17,.12,.07)',1,.6,[-.0005,.004,-.0050],[0,0,0]);/* the jaws, either side of the rod */
 mk(cy(.0125,.0105,.030),'vec3(.055,.052,.05)',2,.2,[.004,.022,0],[0,0,-.25]);mk(cy(.0135,.0125,.09),'vec3(.05,.047,.045)',2,.2,[.020,.072,0],[0,0,-.35]);
 const lea='vec3(.30,.19,.10)';for(let i=0;i<4;i++)mk(new T.SphereGeometry(1,14,10),lea,3,.1,[.012+i*.0085,.047+i*.0215,.0135],[.1,.2,.9],[.0115,.0215,.0115]);/* your glove, fingers round it */
 mk(new T.SphereGeometry(1,16,12),lea,3,.1,[.040,.078,-.004],[0,0,-.35],[.026,.047,.024]);mk(new T.SphereGeometry(1,14,10),lea,3,.1,[.004,.046,-.004],[.3,0,-.15],[.0105,.024,.0115]);g.visible=false;HS.add(g);ST=g}
// ---------- every game frame, hood up or down: the bead's heat, so a bead you flip the hood down on is as hot as it should be
// the pass you're on and the one under it: each new pass goes over the last
let cur=[],und=null;function layers(w){const p=w.pass(),b=p&&p.name!=='tack'&&p.name!=='bays'&&p.beads&&p.beads.length?p.beads:w.BEAD;if(b===cur)return;und=b===w.BEAD?null:cur.length&&cur!==b?cur:w.BEAD;cur=b;HD.fill(0)}
const _n=V(0,0,0),_tv=V(0,0,0),_a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0),_d=V(0,0,0),_u=V(0,0,0),_rd=V(0,0,0),_x=V(0,0,0),Y=V(0,1,0),Z=V(0,0,1);const _a0=V(0,0,0),_wx=V(0,0,0);let hPh=0,arcT=0;
function step(dt){if(!built){if(!W()||!W().BEAD.length)return;build();try{R.compile(HS,cam)}catch(e){console.error('hood',e)}}realStep();
 shell();const w=W(),G=w.G,arc=w.arcOn();layers(w);const n=Math.round(clamp(G.u,0,1)*w.N),k=Math.exp(-dt/K.glow*1.6);
 for(let i=0;i<NS*2;i++)HD[i*4]*=k;
 if(arc&&G.side){const o=(G.side-1)*NS;for(let i=Math.max(0,n-2);i<=Math.min(w.N,n);i++)HD[(o+i)*4]=1,HD[(o+i)*4+1]=1}
 arcT=arc?arcT+dt:0;hand(dt,G,arc);dropStep(dt,G,arc);hPh=arc?Math.min(1,hPh+dt*4):hPh*Math.exp(-dt/(K.glow*.5));HT.needsUpdate=true;
 // the arc's flicker: a fast shiver, with now and then a drop of metal crossing and dimming it
 flT-=dt;if(flT<=0){flT=.03+Math.random()*.09;fl=Math.random()<.14+.5*H.ch?.4+Math.random()*.2-.28*H.ch:.85+Math.random()*.3}
 last+=dt;
 for(let i=0;i<SN;i++){const s=SPK[i];if(s.l>=s.m){SS[i*2]=SS[i*2+1]=0;continue}s.l+=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);const j=i*6,tl=Math.min(s.l,.007);SP[j]=s.p.x;SP[j+1]=s.p.y;SP[j+2]=s.p.z;SP[j+3]=s.p.x-s.v.x*tl;SP[j+4]=s.p.y-s.v.y*tl;SP[j+5]=s.p.z-s.v.z*tl;SS[i*2]=Math.max(0,1-s.l/s.m);SS[i*2+1]=SS[i*2]*.25}
 if(arc){frame(G);let q=dt*(window.LOW_GFX?12:18)*(1+5*Math.exp(-arcT*5))*(1+2.6*H.lng);while(q>0){if(Math.random()<q){const s=SPK[spi=(spi+1)%SN];s.p.copy(_a);s.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.5).addScaledVector(_n,.8).normalize().multiplyScalar(.25+Math.random()*1.3);s.l=0;s.m=.12+Math.random()*.45}q--}}
 M.spk.geometry.attributes.position.needsUpdate=M.spk.geometry.attributes.aS.needsUpdate=true}
// where the arc is: _a the tip down in the joint, _n out of the pipe, _tv the way you're travelling
function frame(G){const w=W(),ph=w.phAt(G.side||1,G.u);_n.set(Math.sin(ph),Math.cos(ph),0);_tv.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(G.side===2?-1:1);w.toWD(_n);w.toWD(_tv);
 w.arcPoint(_a);_a.addScaledVector(_n,-.0024);_a0.copy(_a);_wx.crossVectors(_tv,_n).normalize();_a.addScaledVector(_wx,H.x).addScaledVector(_tv,H.y)}
const _z2=V(0,0,1),vz2=e=>_z2.set(e[8],e[9],e[10]),wpN=()=>{const n=W().pass?W().pass().name:'root';return n==='root'||n==='bays'||n==='tack'};
const hk=()=>window.__W&&__W.hood?__W.hood():0,on=()=>!!(built&&hk()>.85);
const _m=new T.Matrix4(),_q=new T.Vector4(),_bg=new T.Color();
function draw(t){const w=W(),G=w.G,arc=w.arcOn(),P=innerWidth/innerHeight<1;frame(G);U.uT.value=last;U.uLift.value=K.lift;
 const I=arc?fl*(.86+.2*Math.sin(last*4.3)+.08*Math.sin(last*11.))*(1+1.8*Math.exp(-arcT*7))*(arcT<.45&&Math.sin(arcT*61)>.75?.3:1)*(1-.45*H.ch)*(1+.9*H.lng):0;U.uPx.value=H.px;U.uBal.value=H.bal;{const r=RR()||{};U.uRun.value=r.ahead||0;U.uSag.value=r.sag||0}U.uCh.value=H.ch;U.uRH.value=H.rh;/* it flares and spits as it catches */U.uI.value=I;U.uFl.value=arc?.62+.3*Math.sin(last*13.+2.*Math.sin(last*5.1))*Math.sin(last*7.7)+.25*fl:0;U.uFl.value*=1-.5*H.ch;U.uPh.value=hPh;
 U.uA.value.copy(_a).addScaledVector(_n,.0052);U.uTv.value.copy(_tv);U.uE.value.copy(cam.position);
 // the flame goes up; where up is into the pipe it spills out round it, and it always trails back over the bead a little
 _u.copy(Y);const dn=_u.dot(_n);if(dn<.15)_u.addScaledVector(_n,.15-dn);_u.multiplyScalar(.75).addScaledVector(_tv,-.95).normalize();U.uF.value.copy(_a).addScaledVector(_u,.02).addScaledVector(_n,.008);
 // the puddle and keyhole lie along the joint
 const rr=RR(),k=rr&&rr.kh!=null?Math.max(.1,rr.kh)*.001:.0019;U.uKH.value=k;U.uPw.value=wpN()?.71:1;U.uWv.value=wpN()?0:w.pass().name==='hot'?.3:1;/* Griff: a root puddle's not much bigger than the rod. 6.5 mm, down inside a 7 mm bevel, 5.6 mm rod */
 _x.crossVectors(_tv,_n).normalize();_m.makeBasis(_x,_tv,_n);M.pud.quaternion.setFromRotationMatrix(_m);M.pud.position.copy(_a0).addScaledVector(_n,.0011);M.pud.scale.set(.016,.040,1);M.pud.visible=hPh>.02;
 for(const i of[0,1]){const b=cur[i]||w.BEAD[i],u=und&&und[i];M.bead[i].geometry=b.g;M.bead[i].visible=b.mesh.visible;M.under[i].visible=!!(u&&u.mesh.visible);if(u)M.under[i].geometry=u.g}M.jf.matrixAutoUpdate=false;M.jf.matrix.copy(w.jf().matrixWorld);M.jf.matrixWorldNeedsUpdate=true;
 // the rod, with its bend for the bottom
 _x.setFromMatrixColumn(cam.matrixWorld,0);const len=G.rodLen||0,shr=clamp((.17-len)/.11,0,1),d=_rd.copy(cam.position).sub(_a).normalize().multiplyScalar(.62+.28*shr).addScaledVector(_x,.27+.05*shr+H.lean*(1-.4*shr)).addScaledVector(_tv,(H.drag+.42)*(1-.75*shr)+.006*Math.sin(last*17.)).normalize(),b=Math.min(len,.1),lead=arc||G.ph==='strike'||!!(RR()&&RR().stuck);U.uRL.value=b;for(const r of M.rod)r.visible=lead&&len>.004;
 _b.copy(_a).addScaledVector(_n,(RR()&&RR().stuck?.0002:.0004)+H.up);put(M.rod[0],_b,d,b,.0028);_c.copy(_b).addScaledVector(d,b);if(len-b>.004)put(M.rod[1],_c,d,len-b,.0028);else M.rod[1].visible=false;
 ST.visible=lead&&len>.004&&len<.2;if(ST.visible){ST.position.copy(_b).addScaledVector(d,len-.004);_c.copy(_x).addScaledVector(d,-_x.dot(d)).normalize();_m.makeBasis(_c,d,_d.crossVectors(_c,d));ST.quaternion.setFromRotationMatrix(_m)}
 // the picture: the game's camera, magnified about the tip
 const z=(P?K.zoom:K.zoomL)*(1-.22*shr);cam.updateMatrixWorld();_q.set(_a0.x,_a0.y,_a0.z,1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);const nx=_q.x/_q.w,ny=_q.y/_q.w,sx=(6*vn(last*.55,21)+2.2*vn(last*2.1,22))*2./innerWidth,sy=(7*vn(last*.45,23)+2.5*vn(last*1.8,24)+2.*Math.sin(last*1.6))*2./innerHeight;/* your head's never still either */
 _m.set(z,0,0,nx*(1-z)+sx,0,z,0,ny*(1-z)+sy,0,0,1,0,0,0,0,1);HC.projectionMatrix.multiplyMatrices(_m,cam.projectionMatrix);HC.projectionMatrixInverse.copy(HC.projectionMatrix).invert();HC.matrix.copy(cam.matrixWorld);HC.matrixWorld.copy(cam.matrixWorld);HC.matrixWorldInverse.copy(cam.matrixWorldInverse);
 // things that face you
 const e=cam.matrixWorld.elements;_x.set(e[0],e[1],e[2]);_b.set(e[4],e[5],e[6]);_d.copy(_a).addScaledVector(_n,.002).addScaledVector(_tv,-.0014);
 const az=.0062*(.9+.2*fl)*(1+.7*H.lng);set(M.arc,_d,_x,_b,az,az);set(M.haze,_d,_x,_b,.046,.046);
 const h=.036*(.95+.10*Math.sin(last*3.1)),vz=_c.set(e[8],e[9],e[10]);_u.addScaledVector(vz,-_u.dot(vz)*.85);const ul=_u.length();_u.multiplyScalar(1/Math.max(.001,ul));const hh=h*clamp(ul*1.15,.55,1);
 _b.crossVectors(_u,vz).normalize();_d.addScaledVector(_u,hh*.95);/* the fire's a tell: burning through right, most of it goes inside. Not through, and it all comes back at you */const bk=wpN()&&rr?1.22-.50*clamp(((rr.kh||1.6)-1.15)/.75,0,1):1;H.bk=(H.bk||1)+(bk-(H.bk||1))*.06;_d.addScaledVector(_u,hh*.95*(H.bk-1));set(M.flame,_d,_b,_u,.019*(.6+.4*H.bk),hh*H.bk);M.flame.material.uniforms.uK.value=.45+.62*H.bk;{const k3=clamp(((rr&&rr.kh||1.6)-1.35)/2.2,0,1)*.8+.22,pu=window.RODPAD?Math.max(0,RODPAD.over||0):0,hb=.0035+.0145*k3*(1+.5*pu)*(.85+.3*Math.sin(last*9.+2*Math.sin(last*4.1)));
  const bd=M.blow.material.uniforms;_c.copy(_tv).addScaledVector(_n,.35).normalize();_c.addScaledVector(vz2(e),-_c.dot(_z2)).normalize();_x.crossVectors(_c,_z2).normalize();_d.copy(_a).addScaledVector(_tv,.0032+(rr&&rr.kh||1.6)*.0005).addScaledVector(_c,hb*.95);set(M.blow,_d,_x,_c,.0075+.004*k3,hb);bd.uK.value=(.22+.95*k3)*(wpN()?1:0);_x.set(e[0],e[1],e[2])}
 M.dots.visible=arc;M.dots.material.uniforms.uX.value.set(e[0],e[1],e[2]);M.dots.material.uniforms.uV.value.set(e[4],e[5],e[6]);M.dots.material.uniforms.uPx.value=Math.min(2.2,R.getPixelRatio()*.95);M.arc.visible=M.haze.visible=M.flame.visible=M.blow.visible=arc;
 lens(nx,ny,I)}
// ---------- the lens: the weld is drawn at its real brightness into RT, its glare spread in two small blurs, then seen through the dark glass
let RT=null,B=null,LQ=null,LC=null,LM=null,BM=null,RW=0,RH=0;const _sz=new T.Vector2();
function lensBuild(){const vs='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';LC=new T.Camera();LQ=new T.Mesh(new T.PlaneGeometry(2,2));LQ.frustumCulled=false;
 BM=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:vs,fragmentShader:`precision highp float;varying vec2 vU;uniform sampler2D t;uniform vec2 d;vec3 g(float i){return min(texture2D(t,vU+d*i).rgb,vec3(9.));}
  void main(){gl_FragColor=vec4(g(0.)*.2270+(g(1.385)+g(-1.385))*.3162+(g(3.231)+g(-3.231))*.0703,1.);}`,depthTest:false,depthWrite:false});
 LM=new T.ShaderMaterial({uniforms:{t:{value:null},b1:{value:null},b2:{value:null},uT:U.uT,uI:U.uI,uTip:{value:new T.Vector2()},uAs:{value:1}},vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:`precision highp float;varying vec2 vU;uniform sampler2D t,b1,b2;uniform float uT,uI,uAs;uniform vec2 uTip;${NOISE}
  void main(){vec3 c=texture2D(t,vU).rgb,g1=texture2D(b1,vU).rgb,g2=texture2D(b2,vU).rgb;vec2 fa=(vU-uTip)*vec2(uAs,1.);float fr=length(fa*vec2(1.,.85)),fo=smoothstep(.045,.20,fr+.012*sin(uT*.7));vec3 so=mix(g1,g2,smoothstep(.22,.60,fr)*.35);c=mix(c,so,fo*.92);c+=g1*.11+g2*vec3(.020,.029,.026);
   vec2 a=vec2(uAs,1.),q=(vU-uTip)*a;float r=length(q);
   // what the glass does: a ghost of the arc across from it, and spatter specks that light up when it's near
   vec2 gq=(vU-(vec2(.5)+(vec2(.5)-uTip)*.55))*a;float gr=length(gq);c+=uI*vec3(.0005,.0012,.0010)*smoothstep(.09,.0,gr);
   vec2 sp=vU*a*26.,si=floor(sp),sf=fract(sp)-.5;float sh=h1(si),sd=length(sf-(vec2(h1(si+3.),h1(si+7.))-.5)*.6);c+=uI*step(.93,sh)*smoothstep(.10+.07*h1(si+5.),.02,sd)*vec3(.016,.021,.019)*exp(-r*5.);
   for(int i=0;i<4;i++){float fi=float(i),ph=uT*(.11+.05*fi)+fi*3.7,ep=floor(ph),lf=fract(ph);vec2 o=(vec2(h1(vec2(ep,fi)),h1(vec2(fi,ep+5.)))-.5)*vec2(.95,.75)+vec2(0.,-.06*lf);float bd=length(q-o),br=.035+.04*h1(vec2(ep+2.,fi));c+=uI*vec3(.010,.017,.014)*(smoothstep(br,br*.82,bd)*.7+smoothstep(br*.30,.0,abs(bd-br*.85))*.5)*sin(lf*3.1416)*(.4+h1(vec2(ep,fi+9.)));}
   float smd=fb(vU*a*vec2(3.,2.2)+5.),scr=smoothstep(.985,1.,1.-abs(fract((vU.x*a.x*.9+vU.y*.35+.02*fb(vU*3.))*9.)-.5))*step(.72,ns(vec2(floor((vU.x*a.x*.9+vU.y*.35)*9.)*7.,vU.y*5.)));c+=(g2*.030+g1*.012)*smd*smd+g2*scr*.035;c*=.90+.18*smd;/* a used lens: smears and fine scratches that catch the arc */
   c*=1.-.35*smoothstep(.35,.95,length((vU-.5)*vec2(1.,1.15))*1.25);
   c=1.-exp(-c*1.25);c=pow(max(c,0.),vec3(.4545));c=mix(c,c*vec3(.93,1.02,.98),.6);c+=vec3(.005,.008,.007)+(h1(vU*917.+fract(uT*7.)*31.)-.5)*.016;gl_FragColor=vec4(c,1.);}`})}
function rt(w,h,o){return new T.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),Object.assign({type:T.HalfFloatType,depthBuffer:false},o||{}))}
function pass(m,to){LQ.material=m;R.setRenderTarget(to);R.render(LQ,LC)}
function lens(nx,ny){R.getDrawingBufferSize(_sz);const pr=R.getPixelRatio(),q=Math.min(1,(window.LOW_GFX?1.5:2)/pr),w=Math.round(_sz.x*q),h=Math.round(_sz.y*q);
 if(w!==RW||h!==RH){RW=w;RH=h;if(RT){RT.dispose();B.forEach(b=>b.dispose())}RT=rt(w,h,{depthBuffer:true,samples:window.LOW_GFX?2:4});B=[rt(w/4,h/4),rt(w/4,h/4),rt(w/16,h/16),rt(w/16,h/16)]}
 const ac=R.autoClear,tm=R.toneMapping,ca=R.getClearAlpha(),oe=R.outputEncoding;R.getClearColor(_bg);R.autoClear=true;R.toneMapping=T.NoToneMapping;R.outputEncoding=T.LinearEncoding;R.setClearColor(0x000000,1);
 R.setRenderTarget(RT);R.render(HS,HC);const u=BM.uniforms,bl=(src,x,y,to)=>{u.t.value=src.texture;u.d.value.set(x,y);pass(BM,to)};
 bl(RT,1.6/w,0,B[0]);bl(B[0],0,1.6/h,B[1]);bl(B[1],4/w,0,B[0]);bl(B[0],0,4/h,B[1]);bl(B[1],16/w,0,B[2]);bl(B[2],0,16/h,B[3]);bl(B[3],26/w,0,B[2]);bl(B[2],0,26/h,B[3]);
 const v=LM.uniforms;v.t.value=RT.texture;v.b1.value=B[1].texture;v.b2.value=B[3].texture;v.uTip.value.set(nx*.5+.5,ny*.5+.5);v.uAs.value=w/h;pass(LM,null);
 R.autoClear=ac;R.toneMapping=tm;R.outputEncoding=oe;R.setClearColor(_bg,ca)}
function put(m,p,d,L,r){m.position.copy(p);m.quaternion.setFromUnitVectors(Y,d);m.scale.set(r,Math.max(1e-4,L),r)}
function set(m,c,x,y,sx,sy){const u=m.material.uniforms;u.uC.value.copy(c);u.uX.value.copy(x);u.uY.value.copy(y);u.uSz.value.set(sx,sy)}
// ---------- the hood itself: its black inside swings down over the view with the nod and back up after; the glass is black on the way, and once
// it's down you look through the lens window in it. The arc lights its inner edge.
let SH=null,GL=null;
function shell(){if(!SH){const c=document.createElement('style');c.textContent=`#whood{display:none}
body.hooddown #say.ui,body.hooddown #say,body.comic.hooddown #say{top:max(68px,calc(env(safe-area-inset-top) + 54px))!important;bottom:auto!important;background:none!important;text-shadow:0 1px 3px #000,0 0 8px #000;border:0!important;box-shadow:none!important;color:#b9c4be!important;font-size:14px;font-weight:500;padding:6px 12px;border-radius:8px!important;max-width:78vw}
body.hooddown #say::before,body.hooddown #say::after{display:none!important}body.hooddown #say .who{background:none!important;color:#d8a45c;font-size:14px;padding:0;margin-right:6px}
body.hooddown #uiJob.ui,body.comic.hooddown #uiJob{background:none!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding:2px 0}body.hooddown #uiJob .k,body.hooddown #uiJob .t{display:none!important}body.hooddown #uiJob .s{color:#7f8c86!important;font-size:12px!important;font-weight:500!important;margin:0}
body.hooddown #rrM{opacity:.6;width:10px}body.hooddown #rrM .bar{border-width:1px;border-color:rgba(255,255,255,.3)}
body.hooddown #rrA button{background:rgba(8,11,11,.5);border:1px solid rgba(200,220,210,.22);color:#a9b5af}
body.hooddown .uiIcon,body.hooddown #camb{opacity:.32!important}
#hoodin{position:fixed;inset:0;z-index:1;pointer-events:none;overflow:hidden;display:none}
#hoodin .s{position:absolute;inset:0;background:transparent;will-change:transform}
#hoodin .w{position:absolute;left:9px;right:9px;top:max(58px,calc(env(safe-area-inset-top) + 44px));bottom:max(26px,calc(env(safe-area-inset-bottom) + 12px));border-radius:30px;box-shadow:0 0 0 100vmax #060707,inset 0 0 0 2px #15181a,inset 0 0 26px 8px #030404}
#hoodin .e{position:absolute;inset:-5px;border-radius:34px;border:3px solid #7fd0dc;opacity:0;filter:blur(2px)}
#hoodin .g{position:absolute;inset:0;border-radius:30px;background:#010202}
@media (orientation:landscape){#hoodin .w{left:8%;right:8%;top:10px;bottom:12px}}`;document.head.appendChild(c);
  SH=document.createElement('div');SH.id='hoodin';SH.innerHTML='<div class="s"><div class="w"><div class="g"></div><div class="e"></div></div></div>';document.body.appendChild(SH);GL=SH.querySelector('.g');SH._s=SH.firstChild;SH._e=SH.querySelector('.e')}
 const h=hk(),k=clamp(h/.85,0,1),s=h>.01;if(SH._on!==s){SH._on=s;document.body.classList.toggle('hooddown',s);SH.style.display=s?'block':'none'}if(!s)return;
 const y=-(1-k*k*(3-2*k))*112;SH._s.style.transform=`translateY(${y.toFixed(1)}%) rotate(${(y*.02).toFixed(2)}deg)`;GL.style.display=on()?'none':'block';SH._e.style.opacity=(U.uI.value*.3*(on()?1:0)).toFixed(2)}
// ---------- takes the frame from the comic look while the hood's down
// ---------- the weld is always drawn real (Shad 15 Dec: no jump from a cartoon to the real thing): from stepping up to the joint to stepping
// away the game is in its realistic look, with this joint's own steel and beads; what you had before comes back after.
let RM=null,real=false,was=0;
const GL_=`float q1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float qn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q1(i),q1(i+vec2(1,0)),f.x),mix(q1(i+vec2(0,1)),q1(i+vec2(1,1)),f.x),f.y);}
float qf(vec2 p){return qn(p)*.55+qn(p*2.1+7.)*.3+qn(p*4.3+3.)*.15;}
vec3 qhot(float h){return vec3(2.1*pow(h,2.1),.60*pow(h,3.),.20*pow(h,3.4));}
vec3 qbump(vec3 vp,vec3 N,float h){vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}`;
// a standard material (the sun, the sky and the shadows are the game's) with its colour, shine and bumps worked out per pixel
function skin(key,head,body,o){const{_s:row_,...o_}=o||{},m=new T.MeshStandardMaterial(Object.assign({color:0xffffff,metalness:1,roughness:1},o_));
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uH:{value:HT},uSd:{value:row_||0}});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vJ;varying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvJ=position;vQ=uv;').replace('#include <uv_pars_vertex>','#include <uv_pars_vertex>\n');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vJ;varying vec2 vQ;uniform sampler2D uH;uniform float uSd;${GL_}\n${head}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\nvec3 qc=vec3(.5);float qr=.5,qm=1.,qh=0.;vec3 qe=vec3(0.);${body}\ndiffuseColor.rgb=qc;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(qr,.08,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=qm;')
   .replace('#include <normal_fragment_maps>','normal=qbump(-vViewPosition,normal,qh);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=qe;')};
 m.customProgramCacheKey=()=>'hoodskin'+key;return m}
function realBuild(){const sp=W().spans,NX=(NS-1).toFixed(1),NN=NS.toFixed(1);
 const at=`vec2 heatAt(float u,float row){float x=clamp(u,0.,1.)*${NX},i=floor(x),f=x-i;return mix(texture2D(uH,vec2((i+.5)/${NN},row)).rg,texture2D(uH,vec2((min(i+1.,${NX})+.5)/${NN},row)).rg,f);}`;
 // the pipe ends: bevels ground bright with the wheel's marks running round the pipe, the buffed band, then dull blasted steel. Where it's
 // been welded the heat has turned it straw, brown and blue, with soot and spatter
 const st=skin('steel',at,`
  float z=abs(vJ.z),sd=vJ.z>0.?1.:7.,ph=atan(vJ.x,vJ.y-${PY.toFixed(4)}),rr=length(vec2(vJ.x,vJ.y-${PY.toFixed(4)})),a=ph*${PR.toFixed(4)};
  float uu=vJ.x>=0.?(ph+${sp.A0.toFixed(5)})/${sp.SPAN.toFixed(5)}:(${sp.A0.toFixed(5)}-ph)/${sp.SPAN.toFixed(5)};float ro=vJ.x>=0.?.25:.75;vec2 wh=heatAt(uu,ro);wh.g=(wh.g+heatAt(uu-.008,ro).g+heatAt(uu+.008,ro).g+heatAt(uu-.018,ro).g+heatAt(uu+.018,ro).g+heatAt(uu+.03,ro).g)/6.;wh.g*=.6+.8*qf(vec2(a*45.,sd));
  float bev=1.-smoothstep(${(HW-.0002).toFixed(5)},${(HW+.0001).toFixed(5)},z),wav=qn(vec2(a*55.,sd))*.004,buf=1.-smoothstep(.021,.026,z+wav+.003*qn(vec2(a*300.,z*200.)));
  float fine=qn(vec2(a*110.,vJ.z*14000.))*.5+qn(vec2(a*320.,vJ.z*6100.))*.3+qn(vec2(a*40.,vJ.z*2600.))*.2,arcs=qn(vec2((a+vJ.z*.55+.004*qn(vec2(a*30.,z*60.)))*5200.,z*55.)),bl=qf(vec2(a*60.,vJ.z*85.+sd)),pit=smoothstep(.60,.82,qf(vec2(a*900.,vJ.z*900.)))*smoothstep(.3,.7,qf(vec2(a*52.,vJ.z*61.+sd)));
  vec3 bright=vec3(.56,.555,.54)*(.62+.55*fine),band=vec3(.47,.465,.45)*(.58+.42*arcs+.28*fine)*(.75+.4*bl),dull=vec3(.205,.195,.185)*(.6+.75*bl)*(1.-.22*pit);
  qc=mix(mix(dull,band,buf),bright,bev);qr=mix(mix(.72,.40+.18*arcs,buf),.30+.22*fine,bev);qm=mix(mix(.45,.72,buf),.9,bev);
  qh=mix(mix(pit*-.00010+bl*.00006,arcs*.000016+fine*.000008,buf),fine*.000016,bev);
  float rust=smoothstep(.60,.74,qf(vec2(a*140.,vJ.z*190.+sd*3.)))*(1.-bev)*.30;qc=mix(qc,vec3(.23,.105,.045),rust);qr=mix(qr,.85,rust);
  float e=(z-${HW.toFixed(5)})*1000.+(qf(vec2(a*120.,sd))-.5)*3.,t=min(1.,wh.g);/* mm out from the bevel's edge */
  vec3 tint=mix(vec3(.50,.36,.20),vec3(.33,.20,.22),smoothstep(0.,2.6,e));tint=mix(tint,vec3(.30,.34,.42),smoothstep(1.6,3.4,e));tint=mix(tint,vec3(.60,.52,.38),smoothstep(3.6,6.,e));
  qc=mix(qc,qc*tint*2.1,min(1.,t)*(1.-smoothstep(5.,9.,e))*.7);
  float soot=t*(1.-smoothstep(0.,11.,e+7.*qf(vec2(a*70.,z*90.))))*.42;qc*=1.-soot;qr=mix(qr,.8,soot);
  vec2 sc=vec2(a,vJ.z)*420.,si=floor(sc),sf=fract(sc)-.5;float sh=q1(si+sd),dd=length(sf-(vec2(q1(si+3.),q1(si+9.))-.5)*.6),spt=t*step(.90+.0035*max(0.,e),sh)*smoothstep(.17,.10,dd);
  qc=mix(qc,vec3(.16,.15,.145),spt);qh+=spt*.00022;
  if(rr<${(PR-WT+LAND+.0004).toFixed(5)}&&z<.0026){qc*=.75;}
  qe=qhot(wh.r*.62)*(1.-smoothstep(-3.,1.2,e))*.8;`,{side:T.DoubleSide});
 const g=steelGeo(.104,.0007),sk=new T.Mesh(g,st),inn=new T.Mesh(new T.CylinderGeometry(PR-.0066,PR-.0066,.2,64,1,true),new T.MeshBasicMaterial({color:0x020202,side:T.DoubleSide}));inn.rotation.x=Math.PI/2;inn.position.y=PY;sk.add(inn);/* dark in the pipe: no daylight through the gap */sk.receiveShadow=true;sk.visible=false;sk.name='real joint';W().jf().add(sk);
 // the beads: fine crescents, grey-brown metal under black glassy slag that sits heaviest along the toes; red while they're hot
 const bd=(k,row)=>skin('bead'+(row?'h':''),at,`
  float v=vQ.y*2.-1.;if(sin(abs(v)*1.5708)>1.02-.30*qf(vec2(vQ.x*1.9,v>0.?3.:17.))*(.45+1.1*qn(vec2(vQ.x*.55,v>0.?5.:11.))))discard;float w=qf(vQ*vec2(1.1,2.2)),q=vQ.x*3.4+(1.-v*v)*1.7+w*2.6,r=abs(fract(q)-.5)*2.,lump=qf(vQ*vec2(4.5,6.)),toe=smoothstep(.50,.95,abs(v)+.25*(lump-.5));
  float slag=clamp(toe*.95+smoothstep(.46,.60,qf(vQ*vec2(2.1,3.4)+11.))*.8,0.,1.);
  qc=mix(vec3(.31,.295,.275)*(.6+.5*r)*(.75+.5*lump),vec3(.035,.033,.032)*(.7+.7*lump),slag);qr=mix(.46+.15*lump,.20+.30*lump,slag);qm=mix(.9,.15,slag);
  qh=(1.-r*r)*.00013*(1.-.4*slag)+lump*.00030*slag+lump*.00010;${row?`vec2 wh=heatAt(vQ.x/${(W().SPAN*PR/.0055).toFixed(4)},uSd);float hh=wh.r*(1.-.18*toe+.16*(lump-.5));qe=qhot(hh)*1.15;`:''}`,{side:T.DoubleSide,_s:row});
 RM={sk,mats:[bd(0,.25),bd(1,.75),bd(2,0)],swap:[]}}
// the game's own short end pieces sit up to .7 mm proud of these and their gap is off the bead's centre: out of the picture while you weld
// (layers, so anything that shows or hides them still works)
let ends=null;const _ev=V(0,0,0);
function endPieces(){const out=[],jf=W().jf(),inv=new T.Matrix4().copy(jf.matrixWorld).invert();scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.position)return;for(let q=o;q;q=q.parent)if(q===jf)return;
  const P=o.geometry.attributes.position;if(P.count<60||P.count>6000)return;let a0=0,ok=true;const seen=new Set();for(let i=0;i<P.count&&ok;i++){_ev.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);const r=Math.hypot(_ev.x,_ev.y-PY);if(Math.abs(_ev.z)>.125||r<PR-.0075||r>PR+.0015)ok=false;else seen.add(Math.round(Math.atan2(_ev.x,_ev.y-PY)*4))}
  if(ok&&seen.size>20){out.push(o);return}
  if(!ok&&!o.isInstancedMesh){let n=0;for(let i=0;i<P.count&&n<24;i++){_ev.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);const r=Math.hypot(_ev.x,_ev.y-PY);if(Math.abs(_ev.z)<.10&&r>PR-.0075&&r<PR+.0015)n++}if(n>=24)cutM.push(o)}});return out}
let cutM=[];const CUT={value:new T.Matrix4()};
function cutMat(m){if(m._jcut)return m._jcut;const c=m.clone(),ob=m.onBeforeCompile,k=m.customProgramCacheKey();c.onBeforeCompile=(sh,r)=>{if(ob)ob.call(c,sh,r);sh.uniforms.uCut=CUT;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uCut;varying vec3 vCut;').replace('#include <project_vertex>','#include <project_vertex>\nvCut=(uCut*modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCut;').replace('void main() {',`void main() {\n if(abs(vCut.z)<.1035&&length(vec2(vCut.x,vCut.y-${PY.toFixed(4)}))<${(PR+.0016).toFixed(5)})discard;`)};
 c.customProgramCacheKey=()=>k+'|jcut';return m._jcut=c}
function realOn(){cutM=[];ends=endPieces();CUT.value.copy(W().jf().matrixWorld).invert();for(const o of ends)o.layers.disable(0);const L=window.LOOK;was=L?L.n:0;if(L)L.set(0);document.body.classList.remove('comic');if(!RM)realBuild();RM.sk.visible=true;const w=W(),bm=w.beadMat&&w.beadMat();
 RM.swap.length=0;for(const o of cutM)if(!Array.isArray(o.material)){RM.swap.push([o,o.material]);o.material=cutMat(o.material)}for(let i=0;i<2;i++){const m=w.BEAD[i].mesh;RM.swap.push([m,m.material]);m.material=RM.mats[i]}
 if(bm)scene.traverse(o=>{if(o.isMesh&&o.material===bm){RM.swap.push([o,bm]);o.material=RM.mats[2]}});for(const b of w.glowBits)if(b)b.material.visible=false;real=true}
function realOff(){if(ends)for(const o of ends)o.layers.enable(0);ends=null;for(const[o,m]of RM.swap)o.material=m;RM.swap.length=0;RM.sk.visible=false;for(const b of W().glowBits)if(b)b.material.visible=true;if(window.LOOK)LOOK.set(was);document.body.classList.toggle('comic',!!was);real=false}
function realStep(){const G=W().G,a=!!(G.gm&&!G.leaving&&G.ph!=='idle'&&G.ph!=='done');if(a!==real)a?realOn():realOff()}
const go=()=>STEPS.push((dt)=>step(dt||0));
if(window.ready)go();else{const st0=PLAY.start;PLAY.start=function(){st0();go()}}
// the loading screen: everything the weld needs, built once there, so stepping up to the joint doesn't stop the picture (scene.js warmUp).
// Gives back the things to build, with their realistic materials on; call done() after.
function warm(){if(!built){if(!W()||!W().BEAD.length)return null;build()}if(real)return null;
 {/* one hood picture, everything in it showing: that builds its shaders the way they're really used */const hid=[];HS.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});HC.projectionMatrix.copy(cam.projectionMatrix);HC.matrixWorld.copy(cam.matrixWorld);HC.matrixWorldInverse.copy(cam.matrixWorldInverse);
  const fc=[];HS.traverse(o=>{if(o.isMesh&&o.frustumCulled){fc.push(o);o.frustumCulled=false}});try{lens(0,0)}catch(e){console.error('hood warm',e)}for(const o of hid)o.visible=false;for(const o of fc)o.frustumCulled=true}realOn();const out=[];scene.traverse(o=>{if(!o.material||o.name==='hood joint')return;for(let q=o;q;q=q.parent)if(!q.visible&&q.isSkinnedMesh)return;out.push(o)});return{objs:out,done(){try{const ph=cam.position.clone(),q=cam.quaternion.clone();cam.position.set(.75,PY+.45,.35);cam.lookAt(0,PY,0);cam.updateMatrixWorld();if(R.shadowMap)R.shadowMap.needsUpdate=true;R.render(scene,cam);cam.position.copy(ph);cam.quaternion.copy(q);cam.updateMatrixWorld()}catch(e){}realOff()}}}
window.HOOD={H,warm,draw,on,K,M,step,get real(){return real},get RM(){return RM},get ends(){return ends&&ends.length},get heat(){return HD}};
})();
