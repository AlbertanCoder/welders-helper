'use strict';
// play/grindeye.js: your eye right down in the groove while you grind your root (the framed close-up in play/rootgrind.js). Its own small scene, real
// looking like the hood's, because the slag you miss is the slag on the film: black glass down both toes till the wheel's been there, the crown with its
// ripples, the humps at your stops, bright scratched steel where you've ground, and straw to blue where you've sat too long and it's going thin.
//  GEYE.draw(aspect, G, at): G is the grind's state, at(bins, ph) reads its bins
(function(){
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),NR=116,NB=17,M=NB+6,HALF=.022,WT=.00635,BH=.00178,TOP=.00355,DP=.0033;let S=null,C=null,U=null,g=null,wheel=null,glow=null,spk=null,SP=null,t0=0;
const NZ=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;
function build(){S=new T.Scene();C=new T.PerspectiveCamera(26,1,.004,.5);U={uE:{value:V(0,0,0)},uL:{value:V(0,0,0)},uA:{value:V(0,0,0)},uG:{value:0},uT:{value:0}};
 const n=NR*M,ix=[];for(let i=0;i<NR-1;i++)for(let k=0;k<M-1;k++){const a=i*M+k;ix.push(a,a+1,a+M,a+1,a+M+1,a+M)}g=new T.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2],['aQ',4]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*s),s));g.setIndex(ix);
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`attribute vec4 aQ;varying vec3 vP,vN;varying vec2 vU;varying vec4 vQ;void main(){vP=position;vN=normal;vU=uv;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`precision highp float;varying vec3 vP,vN;varying vec2 vU;varying vec4 vQ;uniform vec3 uE,uL,uA;uniform float uG,uT;${NZ}
 void main(){float x=vU.x,z=vU.y,a=abs(z),tr=clamp(vQ.x,0.,1.6),cr=clamp(vQ.y,0.,1.),th=vQ.w;vec3 N=normalize(vN);if(dot(N,uE-vP)<0.)N=-N;vec3 E=normalize(uE-vP),L=normalize(uL-vP),b;float gl,pw=30.;
  float scr=ns(vec2(x*.9,z*46.))*.55+ns(vec2(x*.35,z*19.+4.))*.45;/* the wheel's scratches run along the joint */
  if(a>${(TOP*1000).toFixed(2)}){b=mix(vec3(.17,.165,.16),vec3(.34,.34,.335),smoothstep(7.,4.,a+1.5*fb(vec2(x*.8,z))))*(.75+.5*fb(vec2(x*2.2,z*2.2)));gl=.12;}
  else if(a>${(BH*1000).toFixed(2)}){float f=(a-${(BH*1000).toFixed(2)})/${((TOP-BH)*1000).toFixed(2)};b=vec3(.44,.445,.45)*(.72+.5*scr);b=mix(b,vec3(.20,.22,.31),smoothstep(.75,.15,f+.4*(fb(vec2(x*.5,z*3.))-.5))*.45);b=mix(b,vec3(.36,.29,.17),smoothstep(.25,.0,abs(f-.72))*.35);gl=.30;
   float sl=smoothstep(.42,.0,f+(fb(vec2(x*1.7,z*2.))-.5)*.5)*clamp(tr,0.,1.);b=mix(b,vec3(.028,.022,.018),sl);gl=mix(gl,.5,sl);}
  else{float v=a/${(BH*1000).toFixed(2)},rp=sin((x*1.25+v*v*1.5+fb(vec2(x*.3,z*1.2))*2.8)*6.283/1.35),lu=fb(vec2(x*1.1,z*1.7)),gd=1.-max(clamp(tr,0.,1.)*smoothstep(.45,.75,v),cr*(1.-smoothstep(.5,.85,v)));gd=smoothstep(.15,.85,gd+(lu-.5)*.35);
   vec3 tg=normalize(cross(N,vec3(0.,0.,1.)));vec3 raw=mix(vec3(.15,.15,.155),vec3(.27,.265,.26),lu);float fl=smoothstep(.60,.68,fb(vec2(x*.8+20.,z*1.5)))*cr;raw=mix(raw,vec3(.03,.024,.02),fl*.85);N=normalize(N+tg*rp*.26*(1.-gd)+vec3(lu-.5)*.4*(1.-gd));
   // slag in the tracks: black glass, ragged, wider where it's deep
   float w=.30+.16*tr,ed=(1.-v)-w*.5+(fb(vec2(x*1.4,z>0.?3.:11.))-.5)*.34,sl=smoothstep(.12,-.06,ed)*smoothstep(.03,.22,tr+(ns(vec2(x*2.3,z*5.))-.5)*.25);
   vec3 gr=vec3(.60,.605,.61)*(.62+.62*scr);gr=mix(gr,vec3(.55,.43,.22),smoothstep(.18,.45,th)*.8);gr=mix(gr,vec3(.20,.235,.36),smoothstep(.45,.95,th));
   b=mix(raw,gr,gd);gl=mix(.22,.55,gd);b=mix(b,vec3(.017,.013,.011),sl);gl=mix(gl,.95,sl);pw=mix(mix(22.,34.,gd),70.,sl);N=normalize(N+vec3(fb(vec2(x*3.,z*3.))-.5)*.5*sl);}
  float d=max(0.,dot(N,L)),s=pow(max(0.,dot(N,normalize(L+E))),pw)*gl,amb=.34+.16*N.y;vec3 c=b*(d*1.15+amb)+vec3(1.,.98,.94)*s;
  vec3 G=uA-vP;float g2=dot(G,G);c+=b*vec3(1.,.55,.18)*uG*2.2*pow(9.e-6/(g2+9.e-6),1.);c+=vec3(1.,.34,.06)*uG*.9*pow(1.6e-6/(g2+1.6e-6),2.);
  gl_FragColor=vec4(pow(1.-exp(-c*.85),vec3(.4545)),1.);}`}));m.frustumCulled=false;S.add(m);
 const wg=new T.CylinderGeometry(.0572,.0572,.0030,96,1,false);wg.rotateX(Math.PI/2);wheel=new T.Mesh(wg,new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vO,vP;void main(){vO=position;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`precision highp float;varying vec3 vO,vP;uniform vec3 uA;uniform float uG,uT;${NZ}void main(){float a=atan(vO.y,vO.x),r=length(vO.xy),rim=step(.0565,r);float n=ns(vec2(a*(uG>.05?9.:160.)+uT*(uG>.05?60.:0.),vO.z*2600.))*.6+.4*ns(vec2(r*2400.,a*3.));vec3 c=mix(vec3(.055,.05,.048),vec3(.115,.10,.09),n)*(rim>.5?1.5:1.);float g2=dot(uA-vP,uA-vP);c+=vec3(1.,.5,.15)*uG*1.6*pow(5.e-6/(g2+5.e-6),1.2);gl_FragColor=vec4(pow(1.-exp(-c*.85),vec3(.4545)),1.);}`}));S.add(wheel);
 const n2=44;SP=[];for(let i=0;i<n2;i++)SP.push({l:1,m:0,p:V(0,0,0),v:V(0,0,0)});const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(n2*6),3));sg.setAttribute('color',new T.BufferAttribute(new Float32Array(n2*6),3));spk=new T.LineSegments(sg,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));spk.frustumCulled=false;S.add(spk)}
const _n=V(0,0,0),_t=V(0,0,0),_p=V(0,0,0);
function shape(phc,G,at){const P=g.attributes.position,A=g.attributes.uv,Q=g.attributes.aQ,nz=(q,s)=>{const j=Math.floor(q),f=q-j,u=f*f*(3-2*f),h=a=>{const x=Math.sin(a*127.1+s*31.7)*43758.5453;return x-Math.floor(x)-.5};return h(j)*(1-u)+h(j+1)*u};
 for(let i=0;i<NR;i++){const ph=phc+(i/(NR-1)*2-1)*HALF/PR,s=Math.sin(ph),c=Math.cos(ph),x=ph*PR*1000,tr=at(G.tr,ph),cr=at(G.cr,ph),hu=at(G.hu,ph),th=at(G.th,ph),w1=.0003*nz(x*.35,1),w2=.0003*nz(x*.35,2);
  for(let k=0;k<M;k++){let z,r;if(k<3||k>=M-3){const sd=k<3?-1:1,q=k<3?k:M-1-k;z=sd*[.0095,TOP,BH][q]+(q===1?.00008*nz(x*.9,3+sd):0);r=PR-[0,0,DP][q]}
   else{const v=(k-3)/(NB-1)*2-1,a=Math.abs(v),dip=Math.exp(-Math.pow((a-.84)/.13,2));z=v*BH+(v<0?w1:w2)*a;const raw=.0010*cr*Math.pow(Math.max(0,1-v*v),.6)+.0019*Math.min(1,hu)*(1-v*v),gd=1-Math.max(0,Math.min(1,tr));r=PR-DP+raw-.0004*dip*(1-.35*gd)-.00055*gd*(1-v*v*.6)-.0009*Math.min(1.3,th)*(1-v*v)}
   const o=i*M+k;P.setXYZ(o,s*r,PY+c*r,z);A.setXY(o,x,z*1000);Q.setXYZW(o,tr,cr,hu,th)}}
 P.needsUpdate=A.needsUpdate=Q.needsUpdate=true;g.computeVertexNormals()}
function draw(asp,G,at){if(!S)build();const now=performance.now()/1000,dt=Math.min(.05,Math.max(.001,now-t0));t0=now;const on=G.c>.6&&G.spin>.3?1:0,phc=G.ph+.0125/PR;shape(phc,G,at);_n.set(Math.sin(phc),Math.cos(phc),0);_t.set(Math.cos(phc),-Math.sin(phc),0);
 C.aspect=asp;C.fov=2*Math.atan(.104/Math.min(1,asp))*180/Math.PI;C.updateProjectionMatrix();_p.copy(_n).multiplyScalar(PR-DP+.001).add(V(0,PY,0));C.position.copy(_p).addScaledVector(_n,.050).addScaledVector(_t,.046);C.position.z+=.024;/* off to the side and ahead, or the wheel's in your way; steep enough to see over the bevel */C.up.copy(_t).multiplyScalar(-1).addScaledVector(_n,.2);C.lookAt(_p);C.updateMatrixWorld();
 U.uE.value.copy(C.position);U.uL.value.copy(_p).addScaledVector(_n,.05).addScaledVector(_t,.022);U.uL.value.z+=.034;U.uT.value=now%100;U.uG.value+=((on?.75+.35*Math.random():0)-U.uG.value)*.5;
 const s=Math.sin(G.ph),c=Math.cos(G.ph),lift=(1-G.c)*.009;wheel.position.set(s*(PR-DP+.0002+.0572+lift),PY+c*(PR-DP+.0002+.0572+lift),0);wheel.rotation.set(0,0,0);U.uA.value.set(s*(PR-DP+.0006),PY+c*(PR-DP+.0006),0).addScaledVector(_t,.0012);
 const X=spk.geometry.attributes.position,K=spk.geometry.attributes.color;for(let i=0;i<SP.length;i++){const q=SP[i];if(q.l>=q.m){if(on&&Math.random()<.5){q.p.copy(U.uA.value);q.v.copy(_t).multiplyScalar(.5+Math.random()*1.1).addScaledVector(_n,.10+Math.random()*.5);q.v.z=(Math.random()-.5)*.3;q.l=0;q.m=.02+Math.random()*.05}}q.l+=dt;q.p.addScaledVector(q.v,dt);const b=q.l<q.m?1-q.l/q.m:0;X.setXYZ(i*2,q.p.x,q.p.y,q.p.z);X.setXYZ(i*2+1,q.p.x-q.v.x*.005,q.p.y-q.v.y*.005,q.p.z-q.v.z*.005);K.setXYZ(i*2,b,.75*b,.4*b);K.setXYZ(i*2+1,.6*b,.2*b,.02*b)}X.needsUpdate=K.needsUpdate=true;
 return{S,C}}
window.GEYE={draw};
})();
