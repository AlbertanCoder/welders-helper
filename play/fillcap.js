'use strict';
// play/fillcap.js: the fill and cap beads (Shad, 12 Dec: "run the root/bead, hot pass, fill and cap" with your finger). Only how they
// look: the thumb code shapes them point by point as you run them, the width from your weave and the height from your travel speed.
//  Fill: down in the V on top of the hot pass, toe to toe across the bevel walls at its depth (its toes tuck 0.3 mm into the walls).
//  Cap: 1.5 mm past each bevel edge (about 10.5 mm wide), a 1 mm crown (flat-topped), ripples that arc back from the puddle the way a downhill cap
//  freezes. A short weave leaves the walls (fill: cold lap) or the bevel edges (cap: undercut) showing; slow builds it high, fast leaves
//  it low (underfilled: on the fill the hot pass shows through, the cap sits under the pipe).
// Both follow the real groove: the string's end face is at z 0 and the new joint's at minus the gap (play/fitup.js jointVis), so the V's
// centre sits half a gap off z 0 and moves a little round the pipe with the fit-up. (The root and hot pass ribbons sit on z 0, higher than
// life so their tracks show; the hot pass's crown is level with the pipe, so the fill sits just proud of it to cover it.)
// One ribbon a side, as the root's and the hot pass's (weld.js beadGeo, 7 points across), so WELD.runPass grows them the same way.
// window.FILLCAP:
//  beads(name)  -> {beads:[side1,side2], glows:[side1,side2]} for WELD.runPass({name, beads, glows}); reshapes both to a good pass first
//  shape(name, side, i, {w, h, off})  point i (0..WELD.N) of a side. w: width, 1 = wall to wall (fill) or 1.5 mm past the edges (cap);
//          rp: + ropey (fast), - heaped (slow); h: height, 1 = right, about 1.6 slow (high), 0.3 fast (low); off: metres across, + towards the string's end (z +)
//  upTo(name, side, i, o)  shape every point from the last one shaped on that side up to i (call it each frame as the pass goes)
//  dims(name, side, i)  the groove there: {c centre z, hw half-width wall to wall at the bead's toes, rb toe radius, h height} (metres)
//  paint(name, slag(ph))  0 brushed bright .. 1 slag crust, by angle round the pipe; reset(name)  hidden, good shape, crusted
//  show(name, {weave, speed, slag})  a finished pass round the whole joint, for pictures (?show=fill|cap&weave=short|good|wide&speed=slow|good|fast)
(function(){
const PLAY=window.PLAY,Q=new URLSearchParams(location.search);
const WT=.00635,LAND=.0016,TB=Math.tan(30*Math.PI/180),DEEP=WT-LAND;// the bevel (play/buff.js): 1/4 inch wall, 1/16 land, 30 degrees
// base: how far the toes sit under the pipe's outside; crown: the bead's height over its toes (fill) or over the pipe (cap);
// over: past the wall at the toes (fill, hidden in the steel) or past the bevel edge (cap); rip: ripple spacing along the joint
const P={fill:{base:.0008,crown:.0012,over:.0003,rip:.0034,chev:.8,pw:.8},cap:{base:.0005,crown:.0010,over:.0015,rip:.0022,chev:1.6,pw:.55}};
const K={},M=7;let built=false,SEED=null,pending=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gapM=ph=>{const F=window.__F;let g=F&&F.gapAt?F.gapAt(ph):1.6;if(!(g>.2&&g<6))g=1.6;return g/1000};
function dims(name,side,i){const W=window.WELD,p=P[name],ph=W.phAt(side,i/W.N),g=gapM(ph);
 const hw=name==='fill'?g/2+(DEEP-p.base)*TB+p.over:g/2+DEEP*TB+p.over;
 return{c:-g/2,hw,rb:PR-p.base,h:name==='fill'?p.crown:p.base+p.crown,ph}}
// one point across: the crown fuller than a half-ellipse (sin^pw: the cap flatter on top, wetting in at its toes), the ripples' middles lag behind their edges, so each one points back up the joint the way the puddle's tail froze (chev)
function shape(name,side,i,o={}){const W=window.WELD,k=K[name];if(!k)return;const B=k.B[side-1],p=P[name],D=dims(name,side,i);
 const fw=clamp(o.w??1,.3,1.6),fh=clamp(o.h??1,.15,2.2),c=D.c+(o.off||0),hw=D.hw*fw,h=D.h*fh,sn=Math.sin(D.ph),cs=Math.cos(D.ph);
 const Pp=B.g.attributes.position,U=B.g.attributes.uv,ds=W.SPAN*PR/W.N;
 // ripples: closer when you're slow, wider when you're quick; each point carries on from the one before it so they don't jump
 const prev=i>0&&k.u[side-1][i-1]!=null?k.u[side-1][i-1]:i*ds/p.rip,u0=i>0?prev+ds/(p.rip*clamp(Math.sqrt(1/fh),.75,1.4)):0;k.u[side-1][i]=u0;
 for(let j=0;j<M;j++){const th=j/(M-1)*Math.PI,s=Math.pow(Math.sin(th),p.pw+(o.rp>0?.55*o.rp:.15*(o.rp||0))),r=D.rb+h*s,z=c-hw*Math.cos(th),q=Math.cos(th),ix=i*M+j;
  Pp.setXYZ(ix,sn*r,PY+cs*r,z);U.setXY(ix,u0-p.chev*(1+1.1*Math.max(0,o.rp||0))*q*q,j/(M-1))}
 Pp.needsUpdate=U.needsUpdate=true;k.last[side-1]=i;k.dirty=true}
function upTo(name,side,i,o){const k=K[name];if(!k)return;const W=window.WELD,a=Math.max(0,(k.last[side-1]??-1)+1),b=Math.min(W.N,i);for(let n=a;n<=b;n++)shape(name,side,n,o)}
function paint(name,slag){const W=window.WELD,k=K[name];if(!k)return;
 for(let s=0;s<2;s++){const C=k.B[s].g.attributes.color;
  for(let i=0;i<=W.N;i++){const sl=clamp(slag(W.phAt(s+1,i/W.N)),0,1);
   for(let j=0;j<M;j++){const o=i*M+j,toe=j<1||j>M-2,cr=.035+.06*SEED[o%SEED.length]+(toe?0:.015),br=toe?.55:name==='cap'?.9:.86,v=cr+(br-cr)*(1-sl);
    C.setXYZ(o,v*(sl>.5?.96:1),v*(sl>.5?.97:.99),v*(sl>.5?1.03:.97))}}C.needsUpdate=true}}
function good(name){const W=window.WELD;for(const s of[1,2]){K[name].last[s-1]=-1;for(let i=0;i<=W.N;i++)shape(name,s,i)}normals(name)}
function normals(name){const k=K[name];if(!k)return;for(const B of k.B)B.g.computeVertexNormals();k.dirty=false}
function reset(name){for(const n of name?[name]:Object.keys(K)){const k=K[n];good(n);paint(n,()=>1);for(const B of k.B){B.mesh.visible=false;B.g.setDrawRange(0,0);B.gg.setDrawRange(0,0)}for(const L of k.L)L.visible=false}}
function beads(name){const k=K[name];if(!k)return null;good(name);return{beads:k.B,glows:k.L}}
// a finished pass round the whole joint: weave short (doesn't reach the walls), good, wide; speed slow (high), good, fast (low)
function show(name,o={}){const W=window.WELD,k=K[name];if(!k)return;const wv={short:.7,good:1,wide:1.3}[o.weave||'good']??1,sp={slow:1.6,good:1,fast:.3}[o.speed||'good']??1;
 for(const s of[1,2]){k.last[s-1]=-1;for(let i=0;i<=W.N;i++){const n=Math.sin(i*.37+s)*.5+Math.sin(i*1.13+2*s)*.5;// a hand's wobble
   shape(name,s,i,{w:wv*(1+.035*n),h:sp*(1+.06*n),off:(o.off||0)+.00012*n})}}
 normals(name);paint(name,()=>o.slag??0);for(const B of k.B){B.mesh.visible=true;B.g.setDrawRange(0,W.N*36)}}
function build(){const W=window.WELD;if(!W||!W.beadMat()||built)return;const gm=W.GLOW[0].material;
 for(const name of['fill','cap']){const p=P[name],k=K[name]={B:[],L:[],u:[[],[]],last:[-1,-1],dirty:false};
  for(const s of[1,2]){const B=W.beadGeo(s,{r:PR-p.base,h:p.crown,w:.003});B.mesh=new THREE.Mesh(B.g,W.beadMat());B.mesh.visible=false;B.mesh.renderOrder=1;WELD.jf().add(B.mesh);
   const L=new THREE.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;WELD.jf().add(L);k.B.push(B);k.L.push(L)}}
 SEED=new Float32Array(K.fill.B[0].g.attributes.position.count);for(let i=0;i<SEED.length;i++)SEED[i]=Math.random();
 built=true;reset();STEPS.push(step);
 for(const n of['fill','cap'])if(PLAY.before(n)){JS[n].ph='done';JS[n].skip=true;PLAY.job[n]={skipped:true,faults:[],repairs:[],line:''}}
 const sh=Q.get('show');if(sh==='fill'||sh==='cap')pending={name:sh,o:{weave:Q.get('weave')||'good',speed:Q.get('speed')||'good'}}}
// once a frame: normals after the thumb code's shape() calls; a ?show= pass waits for the first frame (the fit-up sets the gap after this file's build)
function step(dt){jobs(dt||0);if(pending){const p=pending;pending=null;if(p.name==='cap')show('fill');show(p.name,p.o)}for(const n in K)if(K[n].dirty)normals(n)}
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('fillcap',e)}};
// ---------- the jobs (Shad 12 Dec: "run the root/bead, hot pass, fill and cap"): after the hot pass is brushed, the fill; after the fill is
// brushed, the cap. Each: dial the amps on the truck, then run it at the joint. In the welder role you run them with your thumb and weave
// them yourself (play/runrod.js); in the helper role Griff runs them, an even weave, and you hand rods. Each comes out under slag
// (paint 1) for the brush (brush2) or the buff (buffcap).
// PLAY.job.fill / PLAY.job.cap = {faults:[{clock,kind,why}], repairs, amps, rods, time, line}. kinds: lap / uc (the weave short of a wall),
// high / crown (too slow), low (too fast), tie (a cold restart).
const S=PLAY.state,W_=window.__W=window.__W||{};W_.jobs=W_.jobs||{};
const JB={fill:{want:165,rods:2,heat:1.3,prev:'hot',brush:'brush1',nm:'Fill'},cap:{want:150,rods:2.4,heat:1.2,prev:'fill',brush:'brush2',nm:'Cap'}};
const JS={fill:{ph:'idle',amps:null,bot:null,nag:0,said:0,res:null,skip:false},cap:{ph:'idle',amps:null,bot:null,nag:0,said:0,res:null,skip:false}};
const pick=a=>a[Math.floor(Math.random()*a.length)],up1=t=>t.replace(/^./,c=>c.toUpperCase());
const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
const near=(x,z,r)=>Math.hypot(S.x-x,S.z-z)<r,atJoint=()=>Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6;
const RUN_L={fill:()=>PLAY.welder()?'Run the fill':'Help Griff on the fill',cap:()=>PLAY.welder()?'Run the cap':'Help Griff on the cap'};
const TOUCHY=()=>matchMedia('(pointer:coarse)').matches;
// the one before it is done: the hot pass (or the fill) brushed, or just run if that brush job isn't in this build
const prevDone=n=>{const b=JB[n].brush;return!!(PLAY.job[b]||(!(W_.jobs[b])&&PLAY.job[JB[n].prev]))};
for(const n of['fill','cap']){
 PLAY.ACTS.unshift({label:`Set the amps: ${JB[n].want}`,can:()=>built&&JS[n].ph==='amps'&&!PLAY.tool&&!S.busy&&window.AMPS&&near(AMPS.stand().x,AMPS.stand().z,1.5),run:()=>amps(n)});
 PLAY.ACTS.unshift({label:RUN_L[n],can:()=>built&&JS[n].ph==='ready'&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>start(n)})}
function amps(n){const J=JS[n],want=JB[n].want;if(!window.AMPS||AMPS.on())return;AMPS.open('set',{want,pass:n==='fill'?'fill pass':'cap pass'},r=>{J.amps=r;AMPS.A.need=false;J.ph='ready';J.nag=12;
 setTimeout(()=>PLAY.say(PLAY.welder()?(Math.abs(r.off)<=2?`Helper: ${r.set}. Dialled, Griff. Rod can's ready.`:`Helper: ${r.set}? ${JB[n].nm} wants ${want}, Griff. Your call.`)
  :Math.abs(r.off)<=2?`Griff: ${r.set}. Dialed. Rod can, let's go.`:`Griff: ${r.set}? I said ${want}. …Whatever. Rod can.`,5),700)})}
function start(n){const J=JS[n],W=window.WELD;if(J.ph!=='ready'||!W)return;J.ph='weld';const k=beads(n);K[n].last=[-1,-1];paint(n,()=>1);/* the crust forms right behind the puddle */
 W.runPass({name:n,beads:k.beads,glows:k.glows,rods:JB[n].rods,heat:JB[n].heat,want:JB[n].want,done:r=>end(n,r)});if(J.bot!=null)W.G.bot=J.bot;
 PLAY.say(pick(W.G.gm?(n==='fill'?["Helper: Fill. Weave 'er wall to wall, Griff.","Helper: Can's full. Fill 'er up."]:["Helper: Cap. Make it pretty, Griff.","Helper: Last one. Stack of dimes."])
  :(n==='fill'?["Griff: Fill pass. Rod.","Griff: Let's fill 'er. Rod, butt first."]:["Griff: Cap. Rod.","Griff: Cap pass. Keep 'em coming."])),4)}
function end(n,r){const J=JS[n],f=r.faults.map(x=>({clock:x.clock,kind:x.kind,why:x.why})),rep=(r.repairs||[]).filter(x=>x.kind!=='stick').map(x=>x.clock),of=k=>f.filter(x=>x.kind===k).map(x=>x.clock),bits=[];
 if(n==='fill'){if(of('lap').length)bits.push(`cold lap at ${list(of('lap'))}`);if(of('high').length)bits.push(`she's sagging high at ${list(of('high'))}`);if(of('low').length)bits.push(`low at ${list(of('low'))}, the cap has to make that up`)}
 else{if(of('uc').length)bits.push(`undercut at ${list(of('uc'))}`);if(of('crown').length)bits.push(`crown's too tall at ${list(of('crown'))}`);if(of('low').length)bits.push(`underfilled at ${list(of('low'))}`)}
 if(of('tie').length)bits.push(`stops went cold at ${list(of('tie'))}`);if(rep.length)bits.push(`had to grind out a blow-through at ${list(rep)}`);
 const nm=JB[n].nm,nx=n==='fill'?'brush':'buff';
 const line=PLAY.welder()?(bits.length?`Helper: ${nm}'s in, Griff. ${up1(bits.join(', '))}. I'll ${nx} it.`:pick(n==='fill'?["Helper: Fill's in. Fuckin' dialled, Griff. I'll brush it.","Helper: Nice fill. Wire wheel time."]:["Helper: Cap's in. Stack of dimes, Griff.","Helper: That cap's fuckin' dialled. I'll buff it."]))
  :bits.length?`Griff: ${nm}'s in. ${up1(bits.join(', '))}. ${up1(nx)} it.`:pick(n==='fill'?["Griff: Fill's in. Brush it.","Griff: Fill's dialed. Wire wheel."]:["Griff: Cap's in. Stack of dimes. Buff it.","Griff: There's your cap. Fucking dialed."]);
 const res={faults:f,repairs:r.repairs||[],amps:J.amps?J.amps.set:null,rods:r.stops.length,time:r.time,line};J.res=res;J.ph='done';PLAY.job[n]=res;paint(n,()=>1);PLAY.say(line,7)}
// every frame: on when the one before is done; the nags; the stand-in helper (tests); Griff's own even weave in the helper role
function jobs(dt){const W=window.WELD;if(!W)return;
 for(const n of['fill','cap']){const J=JS[n];if(J.skip){J.skip=false;show(n);paint(n,()=>PLAY.before(n==='fill'?'brush2':'buffcap')?0:1)}if(J.ph==='done')continue;
  if(J.ph==='idle'){if(!prevDone(n))continue;J.ph='amps';J.nag=2.5;J.said=0;if(window.AMPS)AMPS.A.need=true}
  if(J.ph==='amps'&&!window.WELDSIM&&!(window.AMPS&&AMPS.on())&&!PLAY.tool){J.nag-=dt;if(J.nag<=0){J.nag=24;PLAY.say(PLAY.welder()?`Helper: ${JB[n].want} on your truck for the ${n}, Griff.`:`Griff: The welder. ${JB[n].want} for the ${n}.`,5)}}
  if(J.ph==='ready'&&!PLAY.tool){J.nag-=dt;if(J.nag<=0){J.nag=20;PLAY.say(PLAY.welder()?`Helper: ${JB[n].nm}'s yours, Griff. Get on the stinger.`:"Griff: I'm hooded up. Get over here with a rod.",4)}}
  if(J.bot!=null&&!PLAY.tool){if(J.ph==='amps'&&window.AMPS){AMPS.A.bot=J.bot;amps(n)}else if(J.ph==='ready')start(n)}
  if(J.ph==='weld'&&W.pass().name===n&&!(W.TH&&W.TH())&&(W.G.ph==='weld'||W.G.ph==='strike')){/* Griff weaves it himself: wall to wall, a hand's wobble, the amps you set */
   const G=W.G,i=Math.max(0,Math.min(W.N,Math.round(G.u*W.N))),a=J.amps?Math.max(.5,Math.min(1.6,Math.pow(J.amps.set/JB[n].want,1.5))):1,wb=Math.sin(i*.37+G.side)*.5+Math.sin(i*1.13+2*G.side)*.5;
   upTo(n,G.side,i,{w:1+.035*wb,h:a*(1+.06*wb),off:.00012*wb})}}}
W_.jobs.fill={get title(){return PLAY.welder()?'Run the fill':'Fill pass'},done:'Fill in',on:()=>['amps','ready','weld'].includes(JS.fill.ph),hint:()=>hint('fill'),bar:()=>bar('fill'),get walk(){return PLAY.welder()?'Walk to the welder on your truck.':'Walk to the welder on Griff\'s truck.'}};
W_.jobs.cap={get title(){return PLAY.welder()?'Run the cap':'Cap pass'},done:'Cap in',on:()=>['amps','ready','weld'].includes(JS.cap.ph),hint:()=>hint('cap'),bar:()=>bar('cap'),get walk(){return PLAY.welder()?'Walk to the welder on your truck.':'Walk to the welder on Griff\'s truck.'}};
function hint(n){const J=JS[n],want=JB[n].want;
 if(window.WELDSIM&&J.ph!=='weld')return J.ph==='amps'?`${JB[n].nm} next. 8010 rods, remote to ${want} amps.`:`${JB[n].nm}. Hood down.`;
 if(J.ph==='amps')return PLAY._bl===`Set the amps: ${want}`?(TOUCHY()?'Tap the orange button.':'Press E.'):`Walk to the welder on ${PLAY.welder()?'your':'Griff\'s'} truck: ${want} amps.`;
 if(J.ph==='ready')return PLAY._bl===RUN_L[n]()?(TOUCHY()?'Tap the orange button.':'Press E.'):PLAY.welder()?`Back to the joint. Your ${n}.`:'Back to the joint. Griff\'s ready to strike.';
 const W=window.WELD;if(W&&W.G.gm)return(window.RUNROD&&RUNROD.card())||({rod:'Your helper\'s bringing you a rod.',strike:'Hood down.',stub:'Your helper\'s knocking your stub out.',final:'Your helper\'s knocking your stub out.',switch:'Over to the far side.'})[W.G.ph]||'Watch your puddle.';
 return({stub:'Catch his hot stub. Tap it.',final:'Catch his hot stub. Tap it.',rod:'Hand him a rod, butt first: drag it from the can to his glove.',switch:'Over to the other side.'})[W&&W.G.ph]||'Watch his weave. Be ready when he calls "Rod!"'}
function bar(n){const W=window.WELD;if(JS[n].ph==='weld'&&W&&W.pass().name===n){const G=W.G;return G.side===1?G.u/2:.5+G.u/2}return null}
window.__FC={JS,JB,start,amps,end,bot:(n,m)=>{JS[n].bot=m;if(JS[n].ph==='weld'&&window.WELD&&WELD.pass().name===n)WELD.G.bot=m}};
window.FILLCAP={beads,shape,upTo,dims,paint,reset,show,P,K};
})();
