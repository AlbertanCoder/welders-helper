'use strict';
// play/thaw.js: Job 1, dry the frost off. A winter morning: the laid pipe's open end (the one you buff, at the joint) has white hoar frost
// on the bevel and on a band about 3" back on the outside, and a little snow lying in the bore. You take the tiger torch (play/torch.js)
// and put your finger on the pipe end: the flame sits under your finger and follows it round the rim (drag the mouse on a computer).
// Under the flame the frost goes to a dark wet patch, then the patch dries from where the flame is outward. Done when it's dry all round.
// It's only a dry-off, held well under preheat (the steel tops out near 50 °C), but park the flame on dry steel and it heat-tints.
// Reports/Pipeline girth weld step by step.md, step 2 (Shad, 10 Dec: torch the frost, then buff).
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id);
const NB=48,SPREAD=.55,W_MAX=7,HEAT=.9,COOL=.03,MELT=1.5,DRY=1.2,DRY0=0,WARM=.45,FULL=1.1,HOTH=.93;
const TEMP=h=>Math.round(-25+h*75);// heat 0 = the steel at -25 °C, 1 = 50 °C, the most this job ever gets it
// the laid end's shape and canvas rows, the same as play/buff.js draws it (bore, then the land and bevel, then the bare cutback)
const WT=.00635,LAND=.0016,BEV=(WT-LAND)*Math.tan(30*Math.PI/180),CUT=.11,EW=512,EH=128;
const G={on:false,dir:1,glide:0,ph:.6,target:.6,c:0,w:0,touch:false,pid:null,sx:0,sy:0,t:0,overs:0,warnT:0,result:null,done:false,pct:0,
 melt:new Float32Array(NB),dry:new Float32Array(NB),burn:new Float32Array(NB),tint:new Float32Array(NB),bot:null,doneT:0};
let HB=null,T=THREE,OV=null,built=false,panel=null,pctx=null,ptxt=null,lastPaint=-1;
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
// ph: 0 = 12 o'clock, turning toward +x; you look at the end from -z, so +x is on your left: clocks are as you see them
const clockOf=ph=>{const c=Math.round((((-ph/(2*Math.PI))*12)%12+12)%12);return c===0?12:c};
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// ---------- the frost layer: a copy of the end's shape over it (pulled forward in depth), wearing its own canvas
function endUV(r,a){const PRi=PR-WT;
 if(r<PRi+.0002)return lerp(0,.3,1-clamp(a/.3,0,1));
 if(a<=BEV+1e-4&&r<PR-1e-4)return lerp(.3,.4,clamp((r-PRi)/WT,0,1));
 return lerp(.4,1,clamp(a/CUT,0,1))}
function endGeo(){const PRi=PR-WT,P2=PR+.0004;
 const pts=[[PRi,.3],[PRi,.15],[PRi,.05],[PRi,0],[PRi+LAND,0],[PR,BEV],[P2,BEV+.01],[P2,.04],[P2,CUT]].map(p=>new T.Vector2(p[0],p[1]));
 const g=new T.LatheGeometry(pts,128),P=g.attributes.position,U=g.attributes.uv;
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);U.setXY(i,U.getX(i),1-endUV(Math.hypot(x,z),y))}
 g.computeVertexNormals();g.rotateX(Math.PI/2);return g}
// per pixel, worked out once: which bins it sits between, how far it is from where the flame plays (zn: the melt and dry fronts
// sweep out from 0 to 1), how much frost it starts with, and whether heat tint shows there (bevel and the first inch outside)
const PX={};
function pixels(){const N=EW*EH;PX.k0=new Uint8Array(EW);PX.k1=new Uint8Array(EW);PX.a=new Float32Array(EW);PX.zn=new Float32Array(N);PX.fr=new Float32Array(N);PX.snow=new Uint8Array(N);PX.tn=new Float32Array(N);PX.sp=new Float32Array(N);
 for(let x=0;x<EW;x++){const ph=Math.PI-(x+.5)/EW*2*Math.PI,f=((ph/(2*Math.PI))%1+1)%1*NB-.5,k=Math.floor(f);PX.k0[x]=(k+NB)%NB;PX.k1[x]=(k+1)%NB;PX.a[x]=f-k}
 // a blotchy pattern so the frost looks like fuzz on mill scale, not paint
 const blot=new Float32Array(N);for(let i=0;i<260;i++){const cx=rnd(0,EW),cy=rnd(0,EH),r=rnd(3,12);for(let y=Math.max(0,cy-r|0);y<Math.min(EH,cy+r);y++)for(let x=cx-r*2|0;x<cx+r*2;x++){const xx=(x+EW)%EW,d=Math.hypot((x-cx)/2,y-cy)/r;if(d<1)blot[y*EW+xx]+=(1-d)*.5}}
 for(let y=0;y<EH;y++){const r=(y+.5)/EH;for(let x=0;x<EW;x++){const i=y*EW+x,ph=Math.PI-(x+.5)/EW*2*Math.PI,j=(Math.random()-.5)*.16,n=Math.random();let zn=1,fr=0,tn=0;
   if(r<.3){const a=.3-r,six=Math.abs(wrapA(ph-Math.PI)),hw=.75*Math.sqrt(Math.max(0,1-a/.15))*(1+.15*Math.sin(x*.3));// the bore: snow drifted in along the bottom
    if(six<hw){fr=1;PX.snow[i]=1}else if(a<.02)fr=.7*(1-a/.02);zn=.4+a/.15*.55}
   else if(r<.42){fr=.95;zn=.32;tn=1}// the land and bevel
   else{const a=(r-.4)/.6*CUT,edge=.075+.008*Math.sin(x*.05)+.006*Math.sin(x*.23+1);fr=sm((edge-a)/.012);zn=Math.abs(a-.02)/.065;tn=sm((.035-a)/.01)}// the outside, 3" back
   PX.zn[i]=clamp(zn+j,0,1.02);PX.fr[i]=fr*(PX.snow[i]?1:clamp(.72+blot[i]*.5+(n-.5)*.3,.45,1));PX.tn[i]=tn;PX.sp[i]=n}}}
function overlay(){const c=document.createElement('canvas');c.width=EW;c.height=EH;const r=document.createElement('canvas');r.width=EW;r.height=EH;
 const ct=new T.CanvasTexture(c);ct.encoding=T.sRGBEncoding;ct.wrapS=T.RepeatWrapping;ct.anisotropy=window.LOW_GFX?1:4;const rt=new T.CanvasTexture(r);rt.wrapS=T.RepeatWrapping;
 const mat=new T.MeshStandardMaterial({map:ct,roughnessMap:rt,roughness:1,metalness:0,envMapIntensity:.4,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 const m=new T.Mesh(endGeo(),mat);m.position.set(0,PY,0);m.renderOrder=2;scene.add(m);
 OV={m,c,r,ct,rt,cg:c.getContext('2d'),rg:r.getContext('2d'),fade:1,last:false};OV.ci=OV.cg.createImageData(EW,EH);OV.ri=OV.rg.createImageData(EW,EH);pixels();paint()}
// frost (white, rough), wet (dark, glossy), dry (nothing: the steel shows through), heat tint where the flame sat on dry steel
function paint(){const cd=OV.ci.data,rd=OV.ri.data,M=G.melt,D=G.dry,TI=G.tint;
 for(let x=0;x<EW;x++){const k0=PX.k0[x],k1=PX.k1[x],a=PX.a[x],m=M[k0]*(1-a)+M[k1]*a,dd=D[k0]*(1-a)+D[k1]*a,ti=TI[k0]*(1-a)+TI[k1]*a;
  for(let y=0;y<EH;y++){const i=y*EW+x,o=i*4,zn=PX.zn[i],fr=PX.fr[i];let R=0,Gc=0,B=0,A=0,ro=255;
   if(fr>0){if(zn>=m){const s=PX.snow[i],v=s?238+PX.sp[i]*14:214+PX.sp[i]*36;R=v;Gc=v+5;B=255;A=fr*(s?250:235);ro=240}// frost, snow in the bore
    else if(zn>=dd){const e=clamp((m-zn)/.05,0,1);if(PX.sp[i]>.988&&e>.5){R=Gc=112;B=124;A=190;ro=8}// beads of water catching the light
     else{R=10+40*(1-e);Gc=12+42*(1-e);B=15+46*(1-e);A=(150+80*e)*Math.min(1,fr+.5);ro=18+70*(1-e)}}// wet: slushy grey at the melt edge, then dark and shiny
    else if(OV.fade>0){const e=clamp((dd-zn)/.1,0,1);R=132;Gc=128;B=122;A=62*e*OV.fade;ro=255}}// dry: dull and pale next to the wet, fading once you're done
   if(ti>.02&&PX.tn[i]>0&&A<60){const b=clamp((ti-.5)*2,0,1);R=lerp(178,70,b);Gc=lerp(138,82,b);B=lerp(62,150,b);A=150*Math.min(1,ti*1.5)*PX.tn[i];ro=110}
   cd[o]=R;cd[o+1]=Gc;cd[o+2]=B;cd[o+3]=A;rd[o]=0;rd[o+1]=ro;rd[o+2]=0;rd[o+3]=255}}
 OV.cg.putImageData(OV.ci,0,0);OV.rg.putImageData(OV.ri,0,0);OV.ct.needsUpdate=OV.rt.needsUpdate=true}
function build(){T=THREE;TORCH.build();HB=TORCH.bins({NB,SPREAD,MAX:1,rate:h=>HEAT*(1.02-h),coolOf:h=>COOL*h});G.heat=HB.heat;overlay();built=true;
 if(PLAY.before('thaw'))skip()}
// the game was started at a later job: the end's already dry
function skip(){G.melt.fill(FULL);G.dry.fill(FULL);G.done=true;OV.m.visible=false;PLAY.job.thaw={skipped:true,time:0,overheats:0,line:''}}
// ---------- the job
PLAY.ACTS.unshift({label:'Dry the frost off',can:()=>built&&PLAY.ready('thaw')&&!PLAY.job.thaw&&!PLAY.tool&&!S.busy&&S.x>.25&&S.x<1.4&&S.z>-1.5&&S.z<.6,run:()=>enter()});// where you stand to buff
// you stand back from the end, square to it and a step to its right (-x), and the torch comes in at the bevel from the front-right; the
// torch's length sets how far back (play/torch.js moves you). The camera rides out past your left shoulder: the end in the middle, your
// arms and the wand coming in from the right.
const STANCE={x:-.25,z:-1.15};
const LO=new THREE.PerspectiveCamera(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const portrait=()=>innerWidth/innerHeight<1;
const BODY={root0:new THREE.Vector3(STANCE.x,0,STANCE.z),yaw0:Math.PI,lat:-.1,face:new THREE.Vector3(),// (the end's middle: set on enter, scene.js loads after this)
 keep:R=>{R.z=Math.min(-.7,R.z);R.x=clamp(R.x,-.9,.9)},// in front of the end, never on it
 limit:(d,aim,stand)=>{if(d.z>-.45){d.z=-.45;const h=Math.hypot(d.x,d.y)||1,s=Math.sqrt(1-.45*.45)/h;d.x*=s;d.y*=s}if(aim.y+d.y*stand<.12)d.y=(.12-aim.y)/stand;d.normalize()}};// the flame plays on the bevel from the front
// the camera out past your left shoulder, a little lower than your eyes, so the end's face shows and your arms and the wand come in
// from the right
const CAMP={l:{side:.85,back:.1,up:-.25,fov:32},p:{side:.6,back:0,up:-.2,fov:52}};
const _ce=new THREE.Vector3(),_cl=new THREE.Vector3();
function frame(dt){const P=portrait();BODY.kneel=kneelOf(G.ph);TORCH.camAt(Object.assign(BODY,CAMP[P?'p':'l']),_ce);
 _cl.set(.02,PY+(P?.17:.01),.03);// upright: the end sits below the captionsif(G.aim)_cl.lerp(G.aim,.2);
 if(!G.camI||dt==null){G.camI=true;G.ce=_ce.clone();G.cl=_cl.clone()}else{const f=1-Math.exp(-dt*3);G.ce.lerp(_ce,f);G.cl.lerp(_cl,f)}
 LO.position.copy(G.ce);LO.lookAt(G.cl);g1.p.copy(G.ce);g1.q.copy(LO.quaternion)}
// standing for the top and the sides; knees bent into a half squat for the bottom of the end
const kneelOf=ph=>.5*sm((-Math.cos(ph)-.2)/.8);
function enter(){G.on=true;G.dir=1;G.glide=0;G.touched=false;G.touch=false;G.pid=null;G.aim=null;G.camI=false;BODY.face.set(0,PY,0);G.s0={x:S.x,z:S.z,yaw:S.yaw,pitch:S.pitch};g0.p.copy(cam.position);g0.q.copy(cam.quaternion);frame();
 PLAY.tool=TOOL;S.x=STANCE.x;S.z=STANCE.z;S.yaw=BODY.yaw0;S.pitch=-.5;TORCH.show(true);
 $('camb').style.display='none';$('tdone').style.display='none';$('tback').style.display='block';
 const h=$('hint');if(h){h.textContent=matchMedia('(pointer:fine)').matches?'Drag the mouse round the pipe end':'Put your finger on the pipe end and slide it round the rim';h.style.opacity=1;setTimeout(()=>h.style.opacity=0,4000)}
 if(!G.t)PLAY.say("Griff: Just dry it off, don't cook it. Keep that torch moving round the end.",5)}
function leave(){G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tback').style.display='none';showPanel(false)}
function finish(){if(G.result)return;const r={time:Math.round(G.t),overheats:G.overs};
 r.line=r.overheats?`Griff: That's dry. You blued it at ${G.hotAt.slice(0,2).map(c=>c+" o'clock").join(' and ')}, though. Keep it moving. Now buff it.`:"Griff: That's dry. Now buff it.";
 G.result=r;G.done=true;PLAY.job.thaw=r;leave();setTimeout(()=>PLAY.say(r.line,6),700)}
// ---------- the read-out: a ring round the clock as you see the end (white frost, blue wet, green dry, red too hot)
function showPanel(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}}
function drawPanel(){const c=pctx,W=256,C=W/2;c.clearRect(0,0,W,W);
 for(let k=0;k<NB;k++){const a0=-Math.PI/2-HB.phOfBin(k)-Math.PI/NB,a1=a0+2*Math.PI/NB;
  c.strokeStyle=G.burn[k]>.5?'#ff3b2f':G.dry[k]>=FULL?'#4ee27a':G.melt[k]>=.5?'#3f7bff':'#e9f1ff';c.lineWidth=26;c.beginPath();c.arc(C,C,86,a0,a1+.01);c.stroke()}
 const a=-Math.PI/2-G.ph;c.fillStyle='#ffb13b';c.beginPath();c.arc(C+Math.cos(a)*86,C+Math.sin(a)*86,11,0,7);c.fill();
 c.fillStyle='#f3efe6';c.font='900 34px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(Math.floor(G.pct*100)+'%',C,C-12);
 c.font='700 18px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText('dry',C,C+18)}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#tpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#tpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(160,200,255,.35)}
#tpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
@media (orientation:portrait){#tpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#tpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='tpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');
 $('tback').addEventListener('click',()=>{if(G.on&&PLAY.tool===TOOL)leave()})});
// ---------- your finger: the flame goes to the point on the rim right under it (the rim is an ellipse on screen, so it's matched
// against the rim's own points rather than a plain angle from the middle)
const _a=new THREE.Vector3(),_c=new THREE.Vector3(),_n=new THREE.Vector3(),_d=new THREE.Vector3(),_e=new THREE.Vector3();
function fingerAngle(){_c.set(0,PY,.02).project(cam);const cx=(_c.x+1)/2*innerWidth,cy=(1-_c.y)/2*innerHeight,dx=G.sx-cx,dy=G.sy-cy;if(Math.hypot(dx,dy)<14)return null;
 const fa=Math.atan2(dy,dx);let best=null,bd=9;for(let i=0;i<72;i++){const ph=i/72*2*Math.PI;_a.set(Math.sin(ph)*PR,PY+Math.cos(ph)*PR,.02).project(cam);
  const d=Math.abs(wrapA(Math.atan2((1-_a.y)/2*innerHeight-cy,(_a.x+1)/2*innerWidth-cx)-fa));if(d<bd){bd=d;best=ph}}return best}
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
const TOOL={body:true,crouch:false,// your own body poses itself round the torch (play/torch.js)

 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}
  if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;G.touch=true;return}
  if(e.pointerId!==G.pid)return;G.sx=e.clientX;G.sy=e.clientY;if(type==='up'){G.pid=null;G.touch=false}},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)frame(dt);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fb=P?78:62,fz=lerp(fb,CAMP[P?'p':'l'].fov,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;TORCH.show(false);$('camb').style.display='';if(G.s0)Object.assign(S,G.s0)}}};// back where you were standing, where the camera's gone back to
// ---------- every frame
function stepThaw(dt,t){if(!built)return;
 HB.cool(dt);
 for(let k=0;k<NB;k++){const f=clamp((G.heat[k]-WARM)/.3,0,1);if(f>0)G.dry[k]=Math.min(G.melt[k],G.dry[k]+dt*DRY0*f);if(G.burn[k]>0)G.burn[k]=Math.max(0,G.burn[k]-dt*.4)}
 if(G.done&&!G.on&&OV.fade>0)OV.fade=Math.max(0,OV.fade-dt/4);// the pale dry look settles back to plain steel after the job
 if(OV.m.visible&&t-lastPaint>(window.LOW_GFX?.15:.1)&&(G.on||!G.done||OV.fade>0||!OV.last)){lastPaint=t;OV.last=G.done&&OV.fade<=0;paint()}
 if(G.done&&!G.on&&OV.m.visible&&OV.last&&!G.overs)OV.m.visible=false;// all dry, nothing left to draw (heat tint stays)
 if(!G.on)return;
 const live=G.dir>0&&G.glide>=1;if(live)G.t+=dt;showPanel(live);if(G.bot!=null&&live)bot(dt);
 // the flame goes to the rim under your finger, with a little weight; lift off and the torch comes back off the steel
 const hold=G.touch||G.bot!=null;if(G.touch){const a=fingerAngle();if(a!=null)G.target=a}
 const d=wrapA(G.target-G.ph),mx=W_MAX*dt,st=hold?clamp(d,-mx,mx):0;G.ph=wrapA(G.ph+st);G.w+=(Math.abs(st)/Math.max(dt,1e-4)-G.w)*(1-Math.exp(-dt*6));
 G.c+=((hold&&live?1:0)-G.c)*(1-Math.exp(-dt*(hold?8:5)));
 const rad=_n.set(Math.sin(G.ph),Math.cos(G.ph),0).clone(),aim=new THREE.Vector3(rad.x*PR,PY+rad.y*PR,.02);G.aim=aim;
 BODY.kneel=kneelOf(G.ph);BODY.stand=lerp(.42,.24,G.c);BODY.flame=.7;BODY.light=.3;// a lazier flame than preheat's, further off till you're on it
 TORCH.pose(aim,rad,live,dt,BODY);
 // the steel under the flame: frost melts at once, the steel warms (never past 50 °C), and once it's warm enough the water dries off
 if(live&&G.c>.05){const dwell=G.w<.3?1:.15;
  HB.warm(dt,G.ph,(k,wg)=>{G.melt[k]=Math.min(FULL,G.melt[k]+dt*MELT*wg);const f=clamp((G.heat[k]-WARM)/.3,0,1);G.dry[k]=Math.min(G.melt[k],G.dry[k]+dt*DRY*wg*f);
   if(G.dry[k]>=FULL&&G.heat[k]>HOTH)G.burn[k]=Math.min(1.3,G.burn[k]+dt*wg*1.4*dwell);if(G.burn[k]>1)G.tint[k]=Math.min(1,G.tint[k]+dt*.4*wg)},G.c);
  let hot=0,hk=0;for(let k=0;k<NB;k++)if(G.burn[k]>hot){hot=G.burn[k];hk=k}// one telling-off per spot you park on
  G.warnT-=dt;if(hot<.5)G.hotNow=false;if(hot>1&&G.warnT<=0&&!G.hotNow){G.hotNow=true;G.overs++;G.warnT=6;const c=clockOf(HB.phOfBin(hk));G.hotAt=G.hotAt||[];if(!G.hotAt.includes(c))G.hotAt.push(c);OV.m.visible=true;
   PLAY.say(`Griff: Whoa, you're bluing it at ${c} o'clock! Keep that torch moving.`,3);window.DYLAN&&DYLAN.strike('overheat')}}
 TORCH.sound(live,aim);
 // the read-out, and done once it's dry all round
 let n=0,lo=9,k0=0,sum=0;for(let k=0;k<NB;k++){if(G.dry[k]>=FULL)n++;sum+=Math.min(1,G.dry[k]/FULL);const s=G.melt[k]+G.dry[k];if(s<lo){lo=s;k0=k}}G.pct=n===NB?1:Math.min(.99,sum/NB);// how much of the frosted steel is dry
 if(live&&pctx){drawPanel();const c=clockOf(HB.phOfBin(k0)),hot=G.burn.some(b=>b>.5);
  const txt=hot?'Too hot! Keep it moving.':n===NB?'Dry all round.':G.melt[k0]<.5?`Frost left at ${c} o'clock`:`Still wet at ${c} o'clock`;if(ptxt._t!==txt){ptxt._t=txt;ptxt.textContent=txt}}
 if(live&&n===NB&&!G.result){G.doneT+=dt;if(G.doneT>.6){paint();finish()}}else G.doneT=0}
// ---------- a stand-in helper for the tests: bot(1) circles steadily round the rim; bot(0) parks the flame on one spot
function bot(dt){if(G.bot)G.target=G.ph+3.2*dt*1.5;else G.target=G.ph}
const st0=PLAY.start;PLAY.start=function(){build();st0();STEPS.push(stepThaw)};
window.__T={G,camp:CAMP,enter,leave,finish,bot:m=>{G.bot=m==null||m===false?null:m?1:0},paint,skip,TEMP,NB,FULL};
})();
