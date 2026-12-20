'use strict';
// play/hotpass.js: Step 13, the hot pass (Lincoln: start it within five minutes of the root, 160 to 200 A). Once the root's ground,
// Griff calls "Bring me up to 180 for the hot pass": walk to the welder and dial it (play/welder.js's panel). Then he runs it himself
// through the root's routine (play/weld.js WELD.runPass): hood down, a second, wider bead over the ground root, both sides top down,
// hotter and faster (about 1.6 rods a side), sparks heavier. You're on rods only: catch his stub, hand him a rod butt first. No feathering.
// What it costs: wagon tracks left by the grind trap slag (slag inclusion at that clock), spots ground thin blow through, the amps
// off by 3 or more for a while trap slag (too cold) or blow through (too hot), a slow rod change leaves a cold stop, and a strike past
// the five-minute clock (play/rootgrind.js keeps it) logs crack risk in the root.
// The pass comes out under a dark grey slag crust (paint()); play/rootgrind.js's wire-brush job takes it off.
// PLAY.job.hot = {faults:[{clock,kind,why}], late, startedAt (s after the root), amps, time, line}. kinds: slag, bt, tie, crack.
// Loaded before play/rootgrind.js (its brush paints these ribbons at start).
(function(){
const PLAY=window.PLAY,S=PLAY.state,TAU=Math.PI*2,WANT=170,LIMIT=300;
const H={ph:'idle',struck:false,hotAt:null,amps:null,bot:null,nag:0,said:0,thin:{},res:null};
let built=false;const HB=[],HG=[];let SEED=null;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
// ---------- the hot pass bead: one ribbon a side like the root's, wider and fuller, sitting in the ground U
// the hot pass's own look (ROADMAP Chapter 0 step 7): finer ripples than the root's (one every 2.75 mm, not 5.5), softer, with the wire
// wheel's fine scratches running along the bead; a touch rougher, so the low sun doesn't light each ripple up like a bulb
let HMAT=null;function hotMat(){if(HMAT)return HMAT;const m=window.WELD.beadMat().clone();
 /* (step 9b try 2, 20 Dec) brushed steel is a metal: it has no matte colour of its own, it shows what it reflects (the sky, the snow,
    the sun's glint on each ripple's crest), so a brushed bead reads silver-grey under any light. At metalness .25 three quarters of it
    was matte and took the low sun's warm colour: the bead read brown (the judge's "striped brown band"). Steel's reflectance is about
    0.56 (F0), so its colour comes back to full and the metalness to 1; satin from the wire, roughness .5.
    The ripples (7Q3MDgSZWyc 3:48, a cleaned hot pass in its groove; duGtsZ8ScaY 0:22): irregular, each a low dome between creases,
    2 to 3.5 mm apart, bowed back toward the toes, the crests brushed bright, the creases dark (the wire doesn't reach them).
    Both textures span RU of the bead's uv units (5.5 mm each; the bump map takes the colour map's repeat in this three), so the
    pattern repeats every 44 mm, not every ripple. */
 const RU=8,L=RU*5.5,xs=[];{let x=0;const g=[];while(x<L){const d=2.1*(.76+.48*Math.random());g.push(d);x+=d}const k=L/x;let c=0;for(const d of g){xs.push({x:c,h:.55+.45*Math.random(),b:.7+.6*Math.random()});c+=d*k}}
 const lump=[...Array(6)].map(()=>[Math.random()*TAU,Math.random()*TAU]);
 // height 0..1 at mm x along the bead, v 0..1 across it
 const H=(x,v)=>{const a=2*v-1,bow=(1-a*a);let best=null;for(let i=0;i<xs.length;i++){const p=xs[i],q=xs[(i+1)%xs.length],x0=p.x+p.b*bow,x1=(i+1<xs.length?q.x:q.x+L)+q.b*bow;
   for(const o of[-L,0,L]){const f=(x-x0-o)/(x1-x0);if(f>=0&&f<1){best={f,h:p.h};break}}if(best)break}
  const f=best?best.f:.5,dome=Math.pow(Math.sin(Math.PI*Math.pow(f,.8)),1.2)*(best?best.h:.7);/* try 3: smooth shallow waves, no hard crease (try 2's sin^.55 stood near vertical at each crease and read as black gaps) */
  const lo=.5+.25*Math.sin(x/L*TAU*2+lump[0][0]+a*1.3)+.15*Math.sin(x/L*TAU*5+lump[1][0]+a*2.1);return Math.max(0,Math.min(1,.6*dome+.4*lo))};
 const W2=512,H2=32,HT=new Float32Array(W2*H2);for(let y=0;y<H2;y++)for(let x=0;x<W2;x++)HT[y*W2+x]=H(x/W2*L,(y+.5)/H2);
 const t=canvasTex(W2,H2,(d,w,h)=>{const im=d.createImageData(w,h),D=im.data,row=[];for(let y=0;y<h;y++)row.push(Math.random());
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const hh=HT[y*w+x],v=Math.round(Math.min(255,(160+45*Math.pow(hh,1.2))*(1+.16*(row[y]-.5))+10*(Math.random()-.5))),o=(y*w+x)*4;D[o]=v;D[o+1]=v+1;D[o+2]=v+3;D[o+3]=255}
  d.putImageData(im,0,0)});
 const bt=canvasTex(W2,H2,(d,w,h)=>{const im=d.createImageData(w,h),D=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.round(255*HT[y*w+x]),o=(y*w+x)*4;D[o]=D[o+1]=D[o+2]=v;D[o+3]=255}d.putImageData(im,0,0)},false);
 for(const q of[t,bt]){q.wrapS=THREE.RepeatWrapping;q.repeat.set(1/RU,1)}
 m.map=t;m.bumpMap=bt;m.bumpScale=.0002;m.roughness=.75;/* (try 4) satin: wire-brushed steel scatters the low sun's glint over a broad lobe, so it reads matte silver-grey, not a gold shine */m.metalness=1;
 /* (try 3) real hot pass ripples are a tenth or two of a millimetre deep (bumpScale is the full height in metres here: 0.2 mm, the ripples
    about 0.12 of it); and the slag crust is glass poured over them, so no ripples show through it: the bump fades out by the crust's dark
    vertex colour (paint(): crust about .03, clean steel .5 to .9) */
 {const ob=m.onBeforeCompile,k0=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(sh,r)=>{if(ob)ob.call(m,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()','dHdxy_fwd()*smoothstep(.1,.4,vColor.r)'))};
  m.customProgramCacheKey=()=>k0()+'|hotbump'}
 /* the comic look's ink: whatever the shared bead material is given (play/capjobs.js ink() sets it after this is made) */Object.defineProperty(m,'lookN',{get:()=>window.WELD.beadMat().lookN,configurable:true});return HMAT=m}
function build(){const W=window.WELD;if(!W||!W.beadMat())return;const RB=W.RB(),gm=W.GLOW[0].material;
 for(const s of[1,2]){const B=W.beadGeo(s,{r:PR-.0012,h:.0013,w:.0026});B.mesh=new THREE.Mesh(B.g,hotMat());B.mesh.visible=false;WELD.jf().add(B.mesh);
  const L=new THREE.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;WELD.jf().add(L);HB.push(B);HG.push(L)}
 SEED=new Float32Array(HB[0].g.attributes.position.count);for(let i=0;i<SEED.length;i++)SEED[i]=Math.random();
 paint(()=>1);
 if(PLAY.before('hot')){for(const B of HB){B.mesh.visible=true;B.g.setDrawRange(0,W.N*36)}H.ph='done';PLAY.job.hot={skipped:true,faults:[],late:false,line:''}}
 built=true;STEPS.push(step)}
// one point along it, from the record (play/beadlog.js form()): w width, h height (1 a good pace), rp ropey
function shape(side,i,o){const W=window.WELD,B=HB[side-1];if(!B)return;const P=B.g.attributes.position,M=7,ph=W.phAt(side,i/W.N),sn=Math.sin(ph),cs=Math.cos(ph),w=.0026*Math.max(.4,Math.min(1.6,o.w)),h=.0013*Math.max(.3,Math.min(2.2,o.h)),e=1+.5*Math.max(0,o.rp||0);
 for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=PR-.0012+h*Math.pow(Math.sin(th),e);P.setXYZ(i*M+k,sn*r,PY+cs*r,-w*Math.cos(th))}P.needsUpdate=true;H.bent=true}
// slag(ph) 0..1: the crust left at that angle round the pipe (ROADMAP Chapter 0 step 7). Crust is dark glassy grey-black, a touch cool.
// It doesn't fade off: the shell cracks off the middle and shoulders of the bead the first time the wheel goes over it, each spot at
// its own point (TH: smooth patches 1 to 3 cm, a little grain), so the edge at the wheel is chipped and patchy; it clings at the toes
// (CL) as a dark line until the spot counts as clean. Under it, bright steel in fine lines along the bead (the wheel's scratches
// run the way it turns), the toes a shade darker and cooler.
const LINES=[.5,.8,.9,.74,.88,.79,.5],CL=[[.42,.36],[.9,.3],[.99,.25],[.99,.25],[.99,.25],[.9,.3],[.42,.36]],/* clean below a-b*TH: the middle and shoulders on the first pass, the toes by .08 (the game counts a spot clean under .1) */sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};let TH=null;
function thresholds(){const W=window.WELD,M=7;TH=[0,1].map(()=>{const t=new Float32Array((W.N+1)*M);for(let k=0;k<M;k++){const a=Math.random()*9,b=Math.random()*9;
 for(let i=0;i<=W.N;i++)t[i*M+k]=Math.max(.06,Math.min(.94,.5+.36*(.6*Math.sin(i*.45+a+k*.7)+.4*Math.sin(i*.9+b))+.1*(Math.random()-.5)))}return t})}
function paint(slag){const W=window.WELD,M=7;if(!TH)thresholds();
 for(let s=0;s<2;s++){const C=HB[s].g.attributes.color;
  for(let i=0;i<=W.N;i++){const sl=Math.max(0,Math.min(1,slag(W.phAt(s+1,i/W.N))));
   for(let k=0;k<M;k++){const o=i*M+k,toe=k<1||k>M-2,cr=.018+.03*SEED[o]+(toe?0:.008),st=(toe?.5:LINES[k])+.06*(SEED[o]-.5),e=sl<=0?1:sl>=1?0:sm((CL[k][0]-CL[k][1]*TH[s][o]-sl)/.08+.5),v=cr+(st-cr)*e;
    C.setXYZ(o,v*(e<.5?.92:toe?.93:.99),v*(e<.5?.95:toe?.96:.995),v*(e<.5?1.08:toe?1.06:.98))}}C.needsUpdate=true}}
// ---------- the job: the amps, then Griff runs it
const near=(x,z,r)=>Math.hypot(S.x-x,S.z-z)<r;
const atJoint=()=>Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6;
PLAY.ACTS.unshift({label:`Set the amps: ${WANT}`,can:()=>built&&H.ph==='amps'&&!PLAY.tool&&!S.busy&&window.AMPS&&near(AMPS.stand().x,AMPS.stand().z,1.5),run:()=>amps()});
const HOT_L=()=>PLAY.welder()?'Run the hot pass':'Help Griff on the hot pass';
PLAY.ACTS.unshift({label:HOT_L,can:()=>built&&H.ph==='ready'&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>start()});
function amps(){if(!window.AMPS||AMPS.on())return;AMPS.open('set',{want:WANT,pass:'hot pass'},r=>{H.amps=r;AMPS.A.need=false;H.ph='ready';H.nag=12;
 setTimeout(()=>PLAY.say(PLAY.welder()?(Math.abs(r.off)<=2?`Helper: ${r.set}. Dialled, Griff. Rod can's ready.`:`Helper: ${r.set}? Hot pass wants ${WANT}, Griff. Your funeral.`):Math.abs(r.off)<=2?`Griff: ${r.set}. Dialed. Rod can, let's go.`:`Griff: ${r.set}? I said ${WANT}. …Whatever. Rod can, let's go.`,5),700)})}
function start(){if(H.ph!=='ready')return;H.ph='weld';H.thin={};const W=window.WELD;for(const s of[1,2])for(let i=0;i<=W.N;i++)shape(s,i,{w:1,h:1});
 W.runPass({name:'hot',beads:HB,glows:HG,rods:1.6,heat:1.7,want:WANT,done:end});if(H.bot!=null)W.G.bot=H.bot;
 PLAY.say(pick(W.G.gm?["Helper: Hot pass. Rods are warm, Griff.","Helper: Can's full. Burn 'er in."]:["Griff: Hot pass. Hood's down. Rod.","Griff: Let's burn 'er in. Rod, butt first."]),4)}
function end(r){const RG=PLAY.job.rootgrind||{},f=[];
 for(const c of RG.tracksLeft||[])f.push({clock:c,kind:'slag',why:'wagon tracks left'});
 const TH=window.WELD&&WELD.TH&&WELD.TH();/* your thumb ran it: a thin spot only went through if you dragged on it, and that's a repair */
 if(!TH)for(const c of RG.thin||[])f.push({clock:c,kind:'bt',why:'ground thin'});
 for(const x of r.faults)f.push({clock:x.clock,kind:x.kind==='lof'?'slag':x.kind,why:x.kind==='lof'?'too cold: '+x.why:x.why});
 const late=H.hotAt!=null&&H.hotAt>LIMIT;if(late)f.push({clock:6,kind:'crack',why:'hot pass late'});// the bottom carries the most strain
 const of=k=>f.filter(x=>x.kind===k).map(x=>x.clock),bits=[];
 if(of('slag').length)bits.push(`slag's trapped at ${list(of('slag'))}`);if(of('bt').length)bits.push(`blew through at ${list(of('bt'))}`);const rep=(r.repairs||[]).filter(x=>x.kind!=='stick').map(x=>x.clock);if(rep.length)bits.push(`had to grind out a blow-through at ${list(rep)}`);
 if(of('high').length)bits.push(`she dripped at ${list(of('high'))}`);if(of('tie').length)bits.push(`stops went cold at ${list(of('tie'))}`);if(late)bits.push('and that root sat too long, it can crack');
 const line=PLAY.welder()?(bits.length?`Helper: That's in, Griff. ${bits.join(', ').replace(/^./,c=>c.toUpperCase())}. I'll brush it.`:pick(["Helper: Hot pass is in. Fuckin' dialled, Griff. I'll brush it.","Helper: That's in clean. Wire wheel time."])):/* the welder role: you're Griff, your helper says it */
  bits.length?`Griff: Hot pass is in. ${bits.join(', ').replace(/^./,c=>c.toUpperCase())}. Brush it.`:pick(["Griff: Hot pass is in. Burned 'er in clean. Brush it.","Griff: That's in. Fucking dialed. Wire wheel, brush it."]);
 const res={faults:f,repairs:r.repairs||[],late,startedAt:H.hotAt!=null?Math.round(H.hotAt):null,amps:H.amps?H.amps.set:null,rods:r.stops.length,time:r.time,line};H.res=res;H.ph='done';
 PLAY.job.hot=res;PLAY.say(line,7)}
// ---------- every frame: Griff calls for the amps and nags; once he strikes, the clock stops; the arc over a thin spot blows through
function step(dt){if(H.bent){H.bent=false;for(const B of HB)B.g.computeVertexNormals()}if(!built||H.ph==='done')return;const W=window.WELD,RG=window.__RG;
 if(H.ph==='idle'){if(!(PLAY.job.root&&PLAY.job.rootgrind))return;H.ph='amps';H.nag=2.5;H.said=0;if(window.AMPS)AMPS.A.need=true}
 if(H.ph==='amps'&&!window.WELDSIM&&!(window.AMPS&&AMPS.on())&&!PLAY.tool){H.nag-=dt;if(H.nag<=0){H.nag=24;PLAY.say(PLAY.welder()?(H.said++?`Helper: Welder's on your truck, Griff. ${WANT} for the hot pass.`:`Helper: Bring yourself up to ${WANT} for the hot pass, Griff.`):H.said++?`Griff: The welder. ${WANT}. Hot pass, let's go.`:`Griff: Bring me up to ${WANT} for the hot pass.`,5)}}
 if(H.ph==='ready'&&!PLAY.tool){H.nag-=dt;if(H.nag<=0){H.nag=20;PLAY.say(PLAY.welder()?"Helper: Hot pass is yours, Griff. Get on the stinger.":"Griff: I'm hooded up. Get over here with a rod.",4)}}
 // the stand-in helper (tests): sets the amps, then helps on the pass (weld.js's own bot does the rods)
 if(H.bot!=null&&!PLAY.tool){if(H.ph==='amps'&&window.AMPS){AMPS.A.bot=H.bot;amps()}else if(H.ph==='ready')start()}
 if(H.ph!=='weld')return;const G=W.G;
 if(!H.struck&&G.ph==='weld'){H.struck=true;H.hotAt=RG?RG.clock():0;
  if(H.hotAt>LIMIT){PLAY.say(W.G.gm?"Helper: That's way past five minutes, Griff. Root's sat there cooling.":"Griff: That's way past five minutes. Root's sat there cooling. Fuck.",4);window.DYLAN&&DYLAN.strike('slow')}}
 // a spot ground paper thin: the hot pass blows through it (Griff hollers, a burst out the back)
 if(G.ph==='weld'&&RG&&RG.thinAt&&!(W.TH&&W.TH())){const ph=W.phAt(G.side,G.u),c=RG.thinAt(ph);if(c&&!H.thin[c]){H.thin[c]=1;PLAY.say(`Griff: Fuck! It's thin at ${c}, I'm blowing through!`,3);
  const p=W.arcPoint(new THREE.Vector3());W.emit(p,W.toWD(new THREE.Vector3(Math.sin(ph),Math.cos(ph),-.3)),1,3,40)}}}
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('hot pass',e)}};
// the job card (play/ui.js) and the test hooks
const fmt=s=>{const a=Math.abs(Math.round(s));return Math.floor(a/60)+':'+String(a%60).padStart(2,'0')};
const W_=window.__W=window.__W||{};W_.jobs=W_.jobs||{};
W_.jobs.hot={get title(){return PLAY.welder()?'Run the hot pass':'Hot pass'},done:'Hot pass in',on:()=>H.ph==='amps'||H.ph==='ready'||H.ph==='weld',
 hint:()=>{const RG=window.__RG,left=RG?LIMIT-RG.clock():0,clk=H.struck?'':left>=0?` Hot pass in ${fmt(left)}.`:` Late by ${fmt(left)}!`;
  if(window.WELDSIM&&H.ph!=='weld')return(H.ph==='amps'?`Hot pass next. Remote to ${WANT} amps.`:'Hot pass. Hood down.')+clk;
  if(H.ph==='amps')return(PLAY._bl===`Set the amps: ${WANT}`?(matchMedia('(pointer:coarse)').matches?'Tap the orange button.':'Press E.'):`Walk to the welder on ${PLAY.welder()?'your':'Griff\'s'} truck: ${WANT} amps.`)+clk;
  if(H.ph==='ready')return(PLAY._bl===HOT_L()?(matchMedia('(pointer:coarse)').matches?'Tap the orange button.':'Press E.'):PLAY.welder()?'Back to the joint. Your hot pass.':'Back to the joint. Griff\'s ready to strike.')+clk;
  if(window.WELD&&WELD.G.gm)return(window.RUNROD&&RUNROD.card())||({rod:'Your helper\'s bringing you a rod.',strike:'Hood down.',stub:'Your helper\'s knocking your stub out.',final:'Your helper\'s knocking your stub out.',switch:'Over to the far side.',done:'Hot pass is in.'})[WELD.G.ph]||'Watch your puddle. The eye button flips to over your shoulder.';
  return({stub:'Catch his hot stub. Tap it.',final:'Catch his hot stub. Tap it.',rod:'Hand him a rod, butt first: drag it from the can to his glove.',switch:'Over to the other side.',done:'Hot pass is in.'})[window.WELD&&WELD.G.ph]||'Watch the puddle. Be ready when he calls "Rod!"'},
 bar:()=>{if(H.ph==='weld'&&window.WELD){const G=WELD.G;return G.side===1?G.u/2:.5+G.u/2}const RG=window.__RG;return RG?Math.max(0,1-RG.clock()/LIMIT):null},get walk(){return PLAY.welder()?'Walk to the welder on your truck.':'Walk to the welder on Griff\'s truck.'}};
window.HOT={shape,beads:HB,glows:HG,paint,H,WANT,LIMIT};
window.__HP={H,start,amps,end,struck:()=>H.struck,bot:m=>{H.bot=m;if(H.ph==='weld'&&window.WELD)WELD.G.bot=m}};
})();
