'use strict';
// play/runrod.js: you run the rod with your thumb (the welder role, you're Griff; Shad 12 Dec: "a welding simulator... you run the rod with your
// finger, if you're too slow or don't use technique you'll blow the root"). First built 11 Dec ("drag along the joint", "puddle + small meter").
// Put your thumb on the ring to strike (the hood nods down first); drag your thumb down and the rod follows, its tip
// straight above your thumb on the screen (GAP) so your hand never covers the puddle, anywhere round the pipe (Shad 16 Dec). Lift to break the arc; thumb back on your crater to carry on.
// The keyhole (k) is the heat going into the root: your amps against what the pass wants, and your speed against Griff's own pace.
//  0.75 to 1.3 is green (a keyhole about the size of the rod). Slow, or stopped, it grows and blows through (bt); too fast it shrinks
//  and won't burn in (lof); off the centre of the gap you're up on one bevel (lof, wandered). One fault per kind per clock hour, written
//  to WELD.G.faults like Griff's, so the root grind, the end screen and Dylan read your root the same way they read his.
// Across the gap a thumb can't hold a millimetre (about 1.4 px on a phone), so 1 mm off centre is 8 px of thumb (2 mm, the limit, is 16 px).
// The root's keyhole is a real size (RR.kh, mm radius): it follows the heat, and once you're too hot it runs away, opening until it lets go at BLOW.
// You have about a second to save it: speed up, or call Down 5. Up and Down (the buttons while the arc's on) go to the amps remote, a moment later, by 2, 5 or 10 (the button between them):
// the real Griff goes by twos, lots of welders go by fives (Shad 15 Dec).
// The rod burns down as you run (WELD.ROD s a rod); your helper hands you the next one (play/weld.js crewHelps). The welder bot drives the
// same touches (good, slow, fast, wander, late), for the tests. Settings > Welding: Apprentice (wider windows, the meter, your helper calls it)
// or Journeyman (real tolerances, no meter, no calls: read the puddle).
(function(){
const PLAY=window.PLAY,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ROOM=()=>Math.min(110,innerHeight*.24),GAP=()=>PT==='mouse'?0:ROOM()/* px: the tip sits this far straight above your thumb; with a mouse it's right at the pointer, nothing to hide it (PLAN, PC controls). Change it here: play/weld.js rodView keeps the thumb on the screen with it */,PXMM=10.7/* px of thumb per mm off centre: goes with the hood's zoom (HOOD.K.zoom 4) */,OFFMAX=.006,WANDER=.002,TIE=.008/* m */,COLD=6/* s */,REACH=70/* px */;
const KHB=4.6/* mm: the keyhole lets go */,KHW=3.05/* and this is where it's plainly opening up */;
const RR={tr:[],jab:false,endRod:false,warm:1,run:0,bot6:0,ahead:0,pace:1,rope:0,wet:0/* travel speed: 1 right, and how ropey or heaped the puddle's gone */,sag:0,drips:0,told:{},lag:0,bal:0,lng:0,climb:false,stk:0,chill:0,stuck:null,snapped:null,sticks:0,kh:null,danger:0,saves:0,opened:false,settled:false,setT:0,pid:null,down:false,tx:0,ty:0,downT:0,k:1,v:0,off:0,hot:0,cold:0,wan:0,said:{},line:[],liftT:0,bot:null,b:{t:0,u:0,lifted:false},nagT:3,lastU:0};
let W=null,G=null,PUD=null,KEY=null,meter=null,mk=null,ring=null,lane=null,built=false;
const _p=V(0,0,0),_q=V(0,0,0),_a=V(0,0,0),_n=V(0,0,0);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function scr(v,C){_p.copy(v).project(C||(W&&W.thumbCam?W.thumbCam():cam));return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
const PAD=()=>pass().name!=='tack'&&window.RODPAD||null;/* your second thumb: rod angle and arc length, on every pass */
const pass=()=>W.pass(),v0=()=>1/(pass().rods*W.ROD),SPM=()=>W.SPAN*PR;// Griff's pace in sides a second; metres in a side
const PASSES=['root','tack','bays','hot','fill','cap'];// the passes your thumb runs
// the fill and cap (Shad: "weave it yourself", zigzag side to side): your thumb swings across the joint as you drag down. How far it swings
// sets the bead's width (FILLCAP.shape), your pace its height. Short of a wall: a cold lap (fill) or undercut (cap); slow piles it up
// (fill sags high, the cap's crown too tall), fast starves it (underfilled). No blow-through: there's the root and hot pass under it.
const WEAVE=()=>{const n=W&&pass().name;return n==='fill'||n==='cap'},PXW=12/* px of thumb per mm across when you weave: bigger, so a thumb's zigzag fits */,
 PW={fill:.001,cap:.0012}/* the puddle's own half-width, m: a still rod already wets this much */,TOL=()=>JM()?.0005:.001/* short of a wall by more than this */;
const pxmm=()=>WEAVE()?PXW:PXMM;
const active=()=>!!(W&&G&&G.gm&&PASSES.includes(pass().name));
const on=()=>!!(active()&&PLAY.tool&&(G.ph==='strike'||G.ph==='lift'||G.ph==='weld'));
const JM=()=>!!(PLAY.level&&PLAY.level()==='journeyman');
// the windows: keyhole green lo..hi; past bt for btT s blows through, under cold for coldT s won't burn in; off centre past wan for wanT s is on the bevel
const WIN=()=>JM()?{lo:.75,hi:1.3,bt:1.5,btT:.8,cold:.55,coldT:1,wan:.002,wanT:.6}:{lo:.6,hi:1.5,bt:1.75,btT:1.1,cold:.5,coldT:1.4,wan:.003,wanT:.9};
const _jw=V(0,0,0);function jointPt(u,out,roll){/* in the joint's own space: W.toW takes it to the screen */const ph=W.phAt(G.side,u)-(roll||0);return out.set(Math.sin(ph)*(PR+.0005),PY+Math.cos(ph)*(PR+.0005),0)}
// the joint on screen, from behind the crater to the end of the side: points with their u, and which way a millimetre across the gap goes
// Behind the crater it carries straight on back the way you're dragging: over the top of the pipe the real joint runs away from you and
// bunches up on screen, where a thumb a little to one side would read as pulled back (the rod stalls and blows through).
// The view rolls round the pipe with the puddle, and from 4 to half past eases over to the kneeling view (play/weld.js rodView, camAt), so each point is
// drawn through the camera you'll have when the puddle gets there (W.lineCam): it's where the tip will be on screen then.
function line(){const L=RR.line,LC=!!(W.lineCam&&W.lineCam(G.u));L.length=0;const u0=G.u-RUNBACK()/* a restart: the real joint from where you'll strike, an inch back on the bead */,u1=Math.min(1.02,G.u+.7),n=56;
 for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n,C=LC?W.lineCam(u):null;jointPt(u,_q,0);const[x,y,ok]=scr(W.toW(_jw.copy(_q)),C);if(!ok)continue;_q.z=.001;const[x2,y2]=scr(W.toW(_q),C);L.push({u,x,y,ax:x2-x,ay:y2-y})}
 if(L.length<2)return;const a=L[0];let k=1;while(k<L.length-1&&Math.hypot(L[k].x-a.x,L[k].y-a.y)<24)k++;
 const c=L[k],dx=a.x-c.x,dy=a.y-c.y,dl=Math.hypot(dx,dy)||1,du=(c.u-a.u)/dl,bk=[];
 for(let j=12;j>=1;j--){const s=j*14;bk.push({u:a.u-du*s,x:a.x+dx/dl*s,y:a.y+dy/dl*s,ax:a.ax,ay:a.ay})}L.unshift(...bk)}
// your thumb to the joint: the nearest point on the line, and how far off it across the gap (metres, through PXMM)
// win [lo, hi]: only the stretch of joint (in u) your thumb was on a moment ago: where the joint curves back on screen (a phone on its side,
// the end of a rod) a thumb swung out to the side would otherwise land nearer a far stretch of it
function nearest(x,y,win){const L=RR.line;let best=null;
 for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(win&&(b.u<win[0]||a.u>win[1]))continue;const dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy||1;let t=((x-a.x)*dx+(y-a.y)*dy)/l2;t=Math.max(0,Math.min(1,t));
  const px=a.x+dx*t,py=a.y+dy*t,d=Math.hypot(x-px,y-py);if(!best||d<best.d)best={i,t,d,px,py,u:a.u+(b.u-a.u)*t,ax:a.ax+(b.ax-a.ax)*t,ay:a.ay+(b.ay-a.ay)*t}}
 if(!best)return null;const al=Math.hypot(best.ax,best.ay)||1;/* across the gap, on screen */best.off=((x-best.px)*best.ax+(y-best.py)*best.ay)/al/pxmm()*.001;
 if(WEAVE()){const a=L[best.i],c=L[best.i+1];let nx=-(c.y-a.y),ny=c.x-a.x;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;if(nx*best.ax+ny*best.ay<0){nx=-nx;ny=-ny}
  best.off=((x-best.px)*nx+(y-best.py)*ny)/PXW*.001}/* the weave: square to the joint as you see it, so the swing that reaches the walls is the same all round the pipe */
 return best}
// the line at u, and px back along it from there
function atU(u){const L=RR.line;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(u>=a.u&&u<=b.u){const t=(u-a.u)/((b.u-a.u)||1);return{i,t,u,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,ax:a.ax+(b.ax-a.ax)*t,ay:a.ay+(b.ay-a.ay)*t}}}return null}
// where your thumb goes to put the tip at u: straight below it
function thumbAt(u){const p=atU(u)||back(u,0);return p&&{...p,y:p.y+GAP()}}
const tipAt=(x,y,win)=>nearest(x,y-GAP(),win);/* and where the tip goes for a thumb at x, y */
function back(u,px){const L=RR.line,p=atU(u);if(!p)return null;let i=p.i,x=p.x,y=p.y,uc=p.u,left=px;
 while(i>=0){const a=L[i],seg=Math.hypot(x-a.x,y-a.y);if(seg>=left){const k=left/(seg||1);return{x:x+(a.x-x)*k,y:y+(a.y-y)*k,ax:a.ax,ay:a.ay,u:uc+(a.u-uc)*k}}left-=seg;x=a.x;y=a.y;uc=a.u;i--}
 const a=L[0];return a?{x:a.x,y:a.y,ax:a.ax,ay:a.ay,u:a.u}:null}
// ---------- the touch (play/weld.js hands it every pointer event while you're on the stinger)
let PT=window.matchMedia&&matchMedia('(pointer:fine)').matches?'mouse':'touch';/* a mouse, or a thumb: the last press decides, so a laptop with a touch screen works both ways */
function ptr(type,e){if(e&&e.pointerId!==77&&window.MYROD&&MYROD.demoTap(type))return;if(type==='lost'){RR.pid=null;RR.down=false;return}
 if(type==='down'){if(RR.pid!=null||!on())return;if(e&&e.pointerId!==77&&(e.pointerType==='mouse'||e.pointerType==='touch'||e.pointerType==='pen')&&(e.pointerType==='mouse')!==(PT==='mouse')){PT=e.pointerType==='mouse'?'mouse':'touch';line()}line();const b=tipAt(e.clientX,e.clientY);if(!b||b.d>Math.max(REACH,innerWidth*.12))return;/* on (or near) the spot under the crater */
  RR.pid=e.pointerId;RR.down=true;RR.tx=e.clientX;RR.ty=e.clientY;RR.downT=0;RR.sc={t:0,x:e.clientX,y:e.clientY,d:0,told:false};RR.scOK=null;return}/* the scratch counts from where you pressed */
 if(e.pointerId!==RR.pid)return;
 if(type==='move'){RR.tx=e.clientX;RR.ty=e.clientY;if(RR.sc)RR.sc.d=Math.max(RR.sc.d,Math.hypot(RR.tx-RR.sc.x,RR.ty-RR.sc.y));RR.tr.push([G.t,RR.tx,RR.ty]);if(RR.tr.length>12)RR.tr.shift()}
 if(type==='up'){RR.pid=null;RR.down=false;if(G.ph==='weld'&&window.MYROD&&MYROD.on()&&G.rodMax-G.rodT<5){/* the end of the rod: you're done with it. Snapped out with a jab? */const a=RR.tr.find(q=>q[0]>G.t-.2)||RR.tr[0];RR.jab=!!a&&Math.hypot(RR.tx-a[1],RR.ty-a[2])>26;RR.endRod=true}}}
// weld.js, every frame of 'strike' (a fresh rod) and 'lift' (you broke the arc): true when the rod touches down
function strike(dt){bot(dt);if(G.ph==='lift')RR.liftT+=dt;
 if(!RR.down){RR.downT=0;RR.sc=RR.scOK=null;return false}if(!RR.settled){RR.downT=0;return false}/* a scratch you made while the view was still moving still counts */RR.downT+=dt;/* only once the view's still: your thumb has to mean the same spot on the joint */if(RR.downT<.15)return false;/* the hood nods down, then the rod touches */
 const sp=scratched(dt);if(!sp)return false;
 line();const b=tipAt(sp.x,sp.y);if(!b)return false;RR.tu=b.u;if(!sp.as&&Math.abs(b.off)>ASTRIKE){sp.as=true;arcStrike(b)}/* it lights where the rod touched down, not at the end of the scratch: a few px of thumb can be a lot of joint where it runs away from you */
 const back1=RUNBACK(),su=b.u,gap=(su-G.u)*SPM(),clk=W.clockOf(W.phAt(G.side,G.u));
 if(G.u>.001&&gap>TIE)fault('tie',clk,'struck ahead of the crater');
 else if(G.ph==='lift'&&RR.liftT>COLD&&!G.top)fault('tie',clk,'crater went cold','c');
 if(G.top>G.u){/* already on the bead, or you broke the arc on the way up it: carry on warming it */}else{G.top=0;RR.warm=1}if(back1&&!G.top){G.top=G.u;G.u=Math.max(0,Math.min(G.u,Math.max(G.u-back1*1.6,su)));RR.warm=0}
 RR.k=.9;RR.v=v0();RR.pace=1;RR.rope=RR.wet=0;WV.li=null;RR.off=RR.lag=clampO(b.off);RR.bal=RR.lng=RR.air=RR.gas=0;RR.climb=false;RR.hot=RR.cold=RR.wan=0;RR.kh=KEYED()?1.4:0;RR.danger=0;RR.opened=false;RR.liftT=0;RR.logU=null;RR.lastU=G.u;RR.strikeU=G.top||G.u;WV.hist.length=0;WV.t=0;WV.short=[0,0];return true}
/* striking (PLAN, Striking): the rod's on the steel, and the arc lights when you scratch it along like a match, a couple of mm (SCRATCH px of thumb).
   Sit still on it and it sticks: STICKT seconds, longer on Apprentice, and Griff tells you once. Wiggle it side to side or yank it to snap it free, then
   scratch again. Back on the crater within 2 s of lifting, the rod's still hot and it lights on the touch. RR.sticks counts these with the others. */
const SCRATCH=14,STICKT=()=>JM()?.7:1.4;
/* off the groove: the groove's top is about 3.7 mm each side of the gap (30 degree bevel, 1/4 inch wall), and the cap laps about 1.6 mm past that.
   Strike further out and the arc burns a spot on the pipe that nothing covers: an arc strike, ground out and checked before the inspector passes it. */
const ASTRIKE=.0053;
function arcStrike(b){const clk=W.clockOf(W.phAt(G.side,b.u));(G.strikes||(G.strikes=[])).push({clock:clk,u:b.u,off:b.off,pass:pass().name,side:G.side});W.strikeMark&&W.strikeMark(b.u,b.off);
 if(!JM()){PLAY.say(pick(LINES.astrike),3);RR.nagT=3.5;RR.holdT=G.t+2.5}}/* nobody tells a journeyman; and his other lines wait so you hear it (struck off the groove, the puddle climbs that side straight away) */
function scratched(dt){if(G.ph==='lift'&&RR.liftT<2)return{x:RR.tx,y:RR.ty};if(RR.scOK)return RR.scOK;/* scratched: it stays lit while weld.js waits on your body's nod */
 if(RR.sst){const s=RR.sst;s.t+=dt;if(s.dir!==1&&RR.tx>s.lo+22){s.dir=1;s.w++;s.hi=RR.tx}if(s.dir!==-1&&RR.tx<s.hi-22){s.dir=-1;s.w++;s.lo=RR.tx}if(s.dir===1)s.hi=Math.max(s.hi,RR.tx);if(s.dir===-1)s.lo=Math.min(s.lo,RR.tx);
  if(s.t>.3&&(s.w>=4||s.y-RR.ty>85)){RR.sst=null;RR.sc=null;RR.downT=0;PLAY.say(pick(LINES.sfree),2.2)}return false}/* wiggled free: touch and scratch again */
 const c=RR.sc||(RR.sc={t:0,x:RR.tx,y:RR.ty,d:0,told:false});c.t+=dt;c.d=Math.max(c.d,Math.hypot(RR.tx-c.x,RR.ty-c.y));if(c.d>=SCRATCH){RR.sc=null;return RR.scOK={x:c.x,y:c.y}}
 if(!JM()&&!c.told&&c.t>.45&&!RR.told.scr){c.told=RR.told.scr=true;PLAY.say("Griff: Scratch it like a match, bud.",2.2)}
 if(c.t>STICKT()){RR.sc=null;RR.sticks++;RR.sst={t:0,w:0,dir:0,hi:RR.tx,lo:RR.tx,x0:RR.tx,y:RR.ty};PLAY.say(pick(LINES.stuck),2.2);try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}return false}
/* a restart on the root (not after you just lifted): how far back of the crater to strike, as a piece of the side: an inch */
const INCH=.0254,RUNBACK=()=>pass()===W.ROOTP&&G.ph==='strike'&&G.u>.06&&G.stops.length?INCH/SPM():0;
// a quick flick down the joint as you lift, near the end of the rod: that jab leaves the keyhole open for the next one
const jabbed=()=>{const j=!!RR.jab||RR.kh>2.3;RR.jab=false;return j};
const clampO=o=>Math.max(-OFFMAX,Math.min(OFFMAX,o));
// weld.js, every frame of the arc: {u (the tip along the side), off (metres off the centre of the gap)}, or null when you've lifted
function weld(dt){bot(dt);if(RR.stuck){stuck(dt);return{u:G.u,off:RR.off}}if(!RR.down)return null;if(!(dt>0))return{u:G.u,off:RR.off};
 line();const b=tipAt(RR.tx,RR.ty,RR.tu!=null?[RR.tu-.05,RR.tu+.15]:null),V0=v0();let u=G.u;
 if(b){RR.tu=b.u;u=Math.min(1,G.u+Math.max(0,Math.min(b.u-G.u,2.6*V0*dt)));/* forward only, and no faster than a rod can melt */RR.off+=(clampO(b.off)-RR.off)*(1-Math.exp(-dt/(WEAVE()?.03:.07)))}
 RR.v+=((u-G.u)/dt-RR.v)*(1-Math.exp(-dt/.25));pace(dt,G.top&&u<G.top);follow(dt);if(G.top&&u<G.top){/* on the bead: warming it. The arc's not down in the gap here, so it's bright and loud */RR.warm=Math.min(1,RR.warm+dt/(G.cold?3.2:2.4));RR.lng=Math.max(RR.lng,.55);RR.k=1;RR.kh=1.2;return{u,off:RR.off}}if(G.top){const w=RR.warm,c=W.clockOf(W.phAt(G.side,u));G.top=0;if(w<(JM()?.8:.6))fault('tie',c,'rushed the tie-in','r');else if(!JM()){PLAY.say(pick(LINES.tied),1.6);RR.nagT=3}}heat(dt,u);
 if(WEAVE()){const c=weave(dt,u);return{u,off:c+RR.off}}
 if(!KEYED())logPass(pass().name,u);
 if(KEYED()&&window.BEADLOG&&!RR.stuck){const p=PAD()||{};BEADLOG.add(G.side,RR.logU!=null&&RR.logU<u&&u-RR.logU<.05?RR.logU:u,u,{air:RR.air||0,v:RR.v/v0(),amp:AMP()/wantAt(hrs(u)),e:RR.k*(p.dig||1),bal:RR.bal,lng:RR.lng,c:Math.abs(W.phAt(G.side,u))*6/Math.PI,over:p.over||0,err:p.err||0});RR.logU=u}
 return{u,off:RR.off}}
// how fast you're going, as the puddle shows it (play/beadlog.js look()): a moment behind your hand, and not while you run up over old bead
function pace(dt,up){RR.pace=up?1:RR.v/v0();if(!window.BEADLOG)return;const q=BEADLOG.look(RR.pace),k=1-Math.exp(-dt/.3);RR.rope+=(q.rope-RR.rope)*k;RR.wet+=(q.heap-RR.wet)*k}
// the hot pass, fill and cap go in the record too (play/beadlog.js)
function logPass(n,u){if(!window.BEADLOG||RR.stuck||!['hot','fill','cap'].includes(n))return;const amp=AMP()/wantAt(hrs(u)),v=RR.v/v0(),er=PAD()?PAD().err:0;const q=RR.wv&&WEAVE()?{...RR.wv,s0:RR.wv.s0+(n==='cap'?1.5*(RR.air||0):0),s1:RR.wv.s1+(n==='cap'?1.5*(RR.air||0):0)/* a long arc on the cap eats the edges */}:{/* off to one side, it's the other wall that's left cold */s0:Math.max(0,RR.bal-.62)*2.2,s1:Math.max(0,-RR.bal-.62)*2.2,h:Math.max(.3,Math.min(1.9,Math.pow(RR.k,.8))),off:RR.off*1000,wd:1-.36*RR.rope+.32*RR.wet};q.rp=RR.rope-RR.wet;
 BEADLOG.put(n,G.side,RR.logU!=null&&RR.logU<u&&u-RR.logU<.05?RR.logU:u,u,{e:RR.k,lng:RR.lng,air:RR.air||0,v,amp,err:er,...q});RR.logU=u;lie(n,u)}
// and the bead you see is shaped from it, up to the puddle
function lie(n,u){const X=n==='hot'?window.HOT&&HOT.shape:window.FILLCAP&&((s,i,o)=>FILLCAP.shape(n,s,i,o));if(!X)return;const i=Math.max(0,Math.min(W.N,Math.round(u*W.N))),a=WV.li!=null&&WV.li<=i?WV.li:i;for(let j=a;j<=i;j++){const o=BEADLOG.form(n,G.side,j);if(o)X(G.side,j,o)}WV.li=i}
// ---------- the root's a drag with small moves (Shad, 15 Dec): the puddle goes where your hand goes, a moment behind it. Off to one side, that
// bevel takes the heat (RR.bal, -1..1 across the gap) and the other one's left cold; come back and it evens out. Get ahead of it and the arc
// pulls long (RR.lng, 0..1): brighter, harsher, and not down in the gap any more.
function follow(dt){RR.lag+=(RR.off-RR.lag)*(1-Math.exp(-dt/.38));const w=WIN().wan,b=WEAVE()?0:Math.max(-1,Math.min(1,RR.lag/w));RR.bal=b;
 RR.lng+=(Math.max(0,Math.min(1,(RR.v/v0()-1.4)/.9),PAD()?-PAD().push*1.1:0)-RR.lng)*(1-Math.exp(-dt/.14));
 /* held off it with your second thumb: that lets air in. Moving too fast doesn't, it just won't burn in */RR.air=(RR.air||0)+((PAD()?Math.max(0,Math.min(1,-PAD().push*1.1)):0)-(RR.air||0))*(1-Math.exp(-dt/.2));
 if(Math.abs(b)>.62&&!RR.climb){RR.climb=true;if(!JM()&&!(G.t<(RR.holdT||0))){PLAY.say(pick(LINES.climb),1.8);RR.nagT=3}}else if(Math.abs(b)<.3)RR.climb=false}
// ---------- the weave: the last second of your swing shapes the bead at the tip; a wall it doesn't reach for a while is a fault
const WV={hist:[],t:0,short:[0,0]};
function weave(dt,u){const FC=window.FILLCAP,name=pass().name;if(!FC)return 0;const i=Math.max(0,Math.min(W.N,Math.round(u*W.N))),D=FC.dims(name,G.side,i),pw=PW[name]*(1+.6*RR.wet)/* slow and it spreads. Too fast only makes it low and ropey: it isn't a short weave as well */;
 WV.t+=dt;WV.hist.push([WV.t,RR.off]);while(WV.hist.length>2&&WV.hist[0][0]<WV.t-1.2)WV.hist.shift();let mx=-1,mn=1;for(const h of WV.hist){if(h[1]>mx)mx=h[1];if(h[1]<mn)mn=h[1]}
 const half=Math.max(pw,(mx-mn)/2+pw),h=Math.max(.3,Math.min(1.9,Math.pow(RR.k,.8)));RR.reach=[D.hw-(mx+pw),D.hw-(pw-mn)];/* how short of each wall, m (minus: past it) */const sw=WV.t>1.2?1000:0;/* the first second of a rod you haven't swung across yet */RR.wv={s0:Math.max(0,RR.reach[1])*sw,s1:Math.max(0,RR.reach[0])*sw,h,off:(mx+mn)*500,wd:half/D.hw*(1-.30*RR.rope)};logPass(name,u);
 if(WV.t>1.2){const c=W.clockOf(W.phAt(G.side,u)),tol=TOL();for(let s=0;s<2;s++){WV.short[s]=RR.reach[s]>tol?WV.short[s]+dt:0;
  if(WV.short[s]>.8)fault(name==='fill'?'lap':'uc',c,name==='fill'?'cold lap: the weave didn\'t reach the wall':'undercut: the weave fell short of the edge',s?'n':'p')}}
 return D.c}
// ---------- the keyhole
// the bottom runs hotter (Shad): from about 4:30 to 6 the same amps want to fall out, so the right amps there are about 10 under the pass's own setting,
// and back up again at the top of the second side. Everything that asks "is it hot or cold" asks wantAt. c: hours from 12, 0 at the top, 6 underneath
const DROP=10,hrs=u=>Math.abs(W.phAt(G.side,u))*6/Math.PI,LOW=c=>{const t=Math.max(0,Math.min(1,(c-4.2)/.5));return t*t*(3-2*t)},wantAt=c=>(G.want||130)-DROP*LOW(c),AMP=()=>window.AMPS?AMPS.amps:G.want;
/* 0 to 1: how much of that 10 you're still carrying underneath */const overAt=c=>LOW(c)*Math.max(0,Math.min(1,(AMP()-wantAt(c))/DROP));
/* the Apprentice's heads-up, about 4 o'clock on the way down and again up top on the second side */
function callIt(c){if(JM()||!window.AMPS)return;const w=G.want,A=AMPS.amps+CALL.q.reduce((s,q)=>s+q.d,0),k=c>3.75&&c<5?'down':c<1.2&&G.side===2?'up':'';if(!k||RR.told[k+G.side])return;if(k==='down'?A>w-DROP+3:A<w-5){RR.told[k+G.side]=1;PLAY.say(pick(LINES[k]).replace('#',k==='down'?w-DROP:w),2.8);RR.nagT=3.5}}
function heat(dt,u){const hc=hrs(u),A=AMP(),wA=wantAt(hc),ar=Math.pow(Math.max(.5,A/wA),2.2+(A>wA?2*LOW(hc):0)),kt=Math.min(3,ar/Math.max(.25,RR.v/v0())*(1+(KEYED()&&JM()?.12*RR.run:0)));if(PAD())PAD().step(dt,hc,KEYED());callIt(hc);place(dt,u);
 /* past the root there's no keyhole to dig: angle and arc length go straight into how hot it runs */RR.k+=(kt*(!KEYED()&&PAD()?PAD().dig:1)-RR.k)*(1-Math.exp(-dt/.45));cold(dt,A/wantAt(hc+.7)/* called down a little early is fine */);if(RR.stuck)return;const c=W.clockOf(W.phAt(G.side,u));
 const w=WIN(),RG=window.__RG,thin=pass().name==='hot'&&RG&&RG.thinAt&&RG.thinAt(W.phAt(G.side,u))?1:0;/* the hot pass over a spot the grind left thin: it goes through quicker, keep moving */
 const root=KEYED(),cl=Math.abs(Math.sin(W.phAt(G.side,u)));keyhole(dt,w,root,cl);
 const bt=w.bt*(thin?.82:1),btT=w.btT*(thin?.6:1);RR.thin=thin;RR.hot=root?(RR.kh>=KHB?btT+1:0):RR.k>bt?RR.hot+dt:0;RR.cold=RR.k<w.cold?RR.cold+dt:0;RR.wan=Math.abs(RR.off)>w.wan?RR.wan+dt:0;
 if(RR.hot>btT&&WEAVE()){RR.hot=0;fault(pass().name==='fill'?'high':'crown',c,pass().name==='fill'?'too slow: the fill sagged high':'too slow: the crown\'s too tall')}
 else if(RR.hot>btT){if(active()){/* the hole's open: weld.js stops you, your helper grinds it out, you weld the repair (Shad: "grind out, fix it") */RR.hot=0;RR.blown={u,clock:c};PLAY.say(pick(LINES.bt),3);RR.nagT=4.5}else fault('bt',c,'too slow, blew through')}
 if(RR.cold>w.coldT){if(WEAVE())fault('low',c,'too fast: underfilled');else fault('lof',c,A/wA<.94?'too cold, it didn\'t burn in':'too fast, it didn\'t burn in',pass().name==='hot'?'h':'')}
 /* held off it too long: air gets in, and that's gas pockets in the bead */RR.gas=RR.air>.7&&!G.top?(RR.gas||0)+dt:0;if(RR.gas>.7)fault('por',c,'long arc, gas pockets');
 if(RR.wan>w.wanT&&!WEAVE())fault('lof',c,'wandered onto the bevel','w');
 RR.nagT-=dt;if(RR.nagT<=0&&!JM()){const k=RR.k;let l=null;if(k>w.hi)l=pick(["Helper: Little faster, Griff.","Helper: Pick 'er up a bit."]);else if(k<w.lo)l=pick(["Helper: Slow down a hair.","Helper: Easy. Let 'er burn in."]);else if(WEAVE()&&RR.reach&&Math.max(...RR.reach)>TOL()*.6)l=pick(["Helper: Wider, Griff. Wall to wall.","Helper: Get out to your edges."]);else if(!WEAVE()&&Math.abs(RR.off)>w.wan*.7)l="Helper: Stay in the gap, Griff.";
  if(l){PLAY.say(l,2.2);RR.nagT=4.5}else RR.nagT=.5}}
const LINES={tied:["Griff: There. Right in the keyhole.","Griff: Nice tie-in."],tier:["Griff: Too quick. You gotta warm 'er up before you drop in.","Griff: That tie-in's cold. Run up on it next time."],jab:["Griff: Rod's about done. Jab 'er and snap out.","Griff: Short rod. Little jab and out."],side:["Griff: Here's where she runs on you. Keep 'er moving.","Griff: Side now. She'll want to run. Stay ahead of it."],bottom:["Griff: Bottom now. Stay tight, don't let 'er sag."],down:["Griff: Bottom's coming, she'll run hot. Call 'er down to #.","Griff: Getting underneath. Take 'er down to # before she sags."],up:["Griff: Back up top. Bring 'er up to #.","Griff: You're cold for the top. Call 'er back up to #."],highb:["Griff: Too hot under there, she dripped. Call 'er down."],crownb:["Griff: Too hot under there, she dripped. Call 'er down."],sag:["Griff: She's sagging! Move!","Griff: She's gonna drip! Go!"],drip:["Griff: There's a drip. You cooked the bottom.","Griff: She dripped on you. Little quicker down there."],climb:["Griff: Puddle's climbing on you. Back to the middle.","Griff: You're heating one side. Come back over."],freeze:["Griff: She's freezing up! Bring 'er up!","Griff: You're too cold, she's gonna stick!"],stuck:["Griff: You're stuck! Wiggle it!","Griff: Stuck 'er! Twist it off!"],snap:["Griff: There. Grind that out and tie back in.","Griff: She's off. Clean that out, then back in."],astrike:["Griff: That's off the bevel, bud. Arc strike. Inspector finds those.","Griff: In the groove! That's an arc strike, it's gotta get ground out."],sfree:["Griff: There. Now scratch it, don't poke it.","Griff: Off. Strike it like you mean it."],left:["Griff: Let go of it! Rod's cooked. Grind it out."],open:["Griff: Keyhole's opening! Move!","Griff: She's opening up on you! Speed up!","Griff: Big keyhole. Go, go!"],saved:["Griff: There you go. Saved 'er.","Griff: Nice save, bud."],bt:["Helper: You blew through, Griff! Hold up, I'll grind it out.","Helper: Too slow! She fell through. Let me grind that out."],por:["Helper: Long arc, Griff. She's full of gas there. Get in tight.","Helper: You're holding off it. That's gonna be porosity."],lof:["Helper: Way too fast. It's sitting on top.","Helper: That's not burning in, Griff."],
 lofh:["Helper: Too fast, Griff. You're leaving slag in the tracks.","Helper: Slow down, that's not digging in."],
 high:["Helper: Too slow, Griff, she's piling up.","Helper: Move it, that fill's sagging."],crown:["Helper: Crown's getting tall. Move it."],highd:["Helper: She dripped on you, Griff. Too slow.","Helper: There it goes. Pick 'er up a bit."],crownd:["Helper: She dripped. Gonna have to buff that.","Helper: There's a grape on your cap, Griff. Little quicker."],low:["Helper: Too fast, you're starving it.","Helper: Slow down, it's coming out low."],
 lap:["Helper: Get out to the wall, Griff! That's a cold lap."],uc:["Helper: Hit your edges or you'll undercut it.","Helper: Wider on the cap, Griff."],
 lofw:["Helper: You're up on the bevel, Griff.","Helper: Centre of the gap!"],tie:["Helper: Cold tie-in. Start on your crater."],tiec:["Helper: That crater went cold on you."]};
// ---------- too cold and the rod freezes to the weld (Shad 15 Dec: "the welding rod gets stuck to the weld and then you have to pull it out, grind it
// out again, then tie in your root and continue"). Amps well under what the pass wants: the arc stutters and dies down first (RR.chill), and you
// can save it by bringing the amps up. Leave it and it sticks: the arc's out, the rod's glued and heating up red. Wiggle your thumb side to
// side (or yank it) to snap it off; what it leaves in the weld gets ground out (weld.js stickOut) and you tie back in.
function cold(dt,r){const cd=Math.max(0,(.935-r)/.07);RR.chill+=(Math.min(1,cd*.9+(RR.k<.5?.35:0))-RR.chill)*(1-Math.exp(-dt*3));RR.stk=Math.max(0,RR.stk+dt*(cd>0?cd*.5*(JM()?1.4:1)*(1+.9*Math.max(0,PAD()?PAD().over||0:0))/* shoving a cold rod in freezes it quicker */:-.8));
 if(RR.stk>.4&&!RR.froze){RR.froze=true;if(!JM()){PLAY.say(pick(LINES.freeze),1.8);RR.nagT=3}}if(RR.stk<.1)RR.froze=false;
 if(RR.stk>=1){RR.stk=0;RR.froze=false;RR.sticks++;RR.stuck={t:0,w:0,dir:0,hi:RR.tx,lo:RR.tx,y:RR.ty,yt:0};PLAY.say(pick(LINES.stuck),2.2);try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}}
function stuck(dt){const s=RR.stuck;s.t+=dt;if(s.dir!==1&&RR.tx>s.lo+22){s.dir=1;s.w++;s.hi=RR.tx}if(s.dir!==-1&&RR.tx<s.hi-22){s.dir=-1;s.w++;s.lo=RR.tx}if(s.dir===1)s.hi=Math.max(s.hi,RR.tx);if(s.dir===-1)s.lo=Math.min(s.lo,RR.tx);
 s.yt+=dt;if(s.yt>.3){s.yt=0;s.y=RR.ty}const yank=s.y-RR.ty>85;s.pull=Math.min(1,s.w/5);
 if(s.t>.4&&(s.w>=5||yank)||s.t>7){RR.snapped={u:G.u,clock:W.clockOf(W.phAt(G.side,G.u)),late:s.t>7};RR.stuck=null;PLAY.say(pick(s.t>7?LINES.left:LINES.snap),2.6)}}
// ---------- the root's keyhole, mm radius: about 2 at the right heat. Under the limit it settles to what the heat gives it; over it the edges melt back
// faster than you fill them and it opens by itself, quicker on the side of the pipe (2 to 4 o'clock), where the puddle's running away from you
// where you are on the pipe (root): the top holds still; from about 2 to 4 o'clock the puddle wants to run down ahead of you (RR.ahead: you see it
// go past the rod, the keyhole opens quicker, and a journeyman has to carry a bit more speed); past 5 it hangs, and if it's too hot it sags and drips
const bump=(x,a,b,c,d)=>{const s=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};return s((x-a)/(b-a))*(1-s((x-c)/(d-c)))};
// the passes over the root: go too slow and the puddle heaps up, runs past the rod, sags and lets go. Flat on top it only piles up; down the side and
// underneath it drips. The hot pass burns through on the side before it ever sags, so it only drips underneath
function heavy(dt,u){const n=pass().name,c=Math.abs(W.phAt(G.side,u))*6/Math.PI,s=(a,b)=>{const t=Math.max(0,Math.min(1,(c-a)/(b-a)));return t*t*(3-2*t)},ov=overAt(c),lim=WIN().bt-(JM()?.3:.5)*ov,g=n==='hot'?(RR.thin?0:(RR.k>WIN().bt?2:1.2)*s(4.4,4.9)):.8*s(.7,1.8)+.2*s(4.4,5.2);
 RR.run=RR.bot6=0;RR.ahead+=(.9*RR.wet*bump(c,1,2,4.4,5.2)-RR.ahead)*(1-Math.exp(-dt*3));RR.sag=Math.max(0,Math.min(1,RR.sag+dt*(RR.k>lim&&g>.05?g*(.55+(RR.k-lim)*1.2):-.9)));
 if(RR.sag>.45&&!RR.told.sag){RR.told.sag=1;if(!JM()){PLAY.say(pick(LINES.sag),1.6);RR.nagT=2.5}}else if(RR.sag<.1)RR.told.sag=0;
 if(RR.sag>=1){RR.sag=0;RR.drips++;if(n==='hot')RR.hot=0;if(window.BEADLOG){const[a,b]=BEADLOG.drop(n,G.side,u);WV.li=a;lie(n,b/W.N)}fault(n==='cap'?'crown':'high',W.clockOf(W.phAt(G.side,u)),ov>.5&&RR.pace>.8?'too hot on the bottom: it sagged and dripped':'too slow: it sagged and dripped',ov>.5&&RR.pace>.8?'b':'d')}}
function place(dt,u){if(!KEYED()){if(['hot','fill','cap'].includes(pass().name))heavy(dt,u);else RR.run=RR.bot6=RR.ahead=RR.sag=0;return}const c=Math.abs(W.phAt(G.side,u))*6/Math.PI;/* hours from 12 */RR.run=bump(c,1.5,2.3,3.9,4.7);RR.bot6=bump(c,4.6,5.3,9,10);
 // the puddle is a pool of liquid steel with weight (play/puddle.js): how far it runs ahead of you down the side, how much of it hangs underneath
 // and when a drop lets go all come from its size against surface tension and which way gravity pulls it there. It was a timer over a heat limit
 const let_go=PUDDLE.step(dt,{k:JM()?RR.k:1+(RR.k-1)*.6/* an apprentice's pool feels a bit over half the extra heat: the same physics, with help */,amps:AMP()/wantAt(c),clock:c,err:PAD()?PAD().err:0});RR.ahead+=(PUDDLE.P.aheadT-RR.ahead)*(1-Math.exp(-dt*3));RR.sag=PUDDLE.P.sag;
 for(const[k,v]of[['side',RR.run],['bottom',RR.bot6]])if(v>.4&&!RR.told[k+G.side]){RR.told[k+G.side]=1;if(!JM()){PLAY.say(pick(LINES[k]),2.4);RR.nagT=3.5}}
 if(RR.sag>.45&&!RR.told.sag){RR.told.sag=1;if(!JM()){PLAY.say(pick(LINES.sag),1.6);RR.nagT=2.5}}else if(RR.sag<.1)RR.told.sag=0;
 if(let_go){RR.sag=0;RR.drips++;window.BEADLOG&&BEADLOG.drip(G.side,u);fault('drip',W.clockOf(W.phAt(G.side,u)),'too hot on the bottom, it dripped')}}
const KEYED=()=>['root','bays'].includes(pass().name);
function keyhole(dt,w,root,side){if(!root){RR.kh=0;RR.danger=0;return}if(!RR.kh)RR.kh=1.4;const ke=RR.k*(PAD()?PAD().dig:1)/* how hard it digs: heat, angle and push */,run=ke-w.bt,eq=.8+1.2*Math.min(ke,w.bt);
 if(run>0)RR.kh=Math.min(KHB,RR.kh+dt*(.75+.9*run)*(1+.12*side+.3*RR.run));else RR.kh+=(eq-RR.kh)*(1-Math.exp(-dt*(RR.kh>eq?3.2:2.2)));
 RR.danger=Math.max(0,Math.min(1,(RR.kh-KHW)/(KHB-KHW)));
 if(!RR.opened&&RR.kh>KHW&&run>0){RR.opened=true;if(!JM()){PLAY.say(pick(LINES.open),1.6);RR.nagT=2.5}}
 else if(RR.opened&&RR.kh<KHW-.1&&run<=0){RR.opened=false;RR.saves++;if(!JM()){PLAY.say(pick(LINES.saved),2);RR.nagT=4}}}
// ---------- live amps: you call it, Griff turns the remote
const STEPSZ=[2,5,10],CALL={q:[],el:null,by:2};try{const v=+localStorage.getItem('wh_ampstep');if(STEPSZ.includes(v))CALL.by=v}catch(e){}
function showBy(){const el=CALL.el;if(!el)return;const b=el.children;b[0].innerHTML=`<b>▲</b>Up ${CALL.by}`;b[1].textContent=`by ${CALL.by}`;b[2].innerHTML=`<b>▼</b>Down ${CALL.by}`;
 b[0].setAttribute('aria-label',`Up ${CALL.by} amps`);b[1].setAttribute('aria-label',`Amps go by ${CALL.by}. Tap to change`);b[2].setAttribute('aria-label',`Down ${CALL.by} amps`)}
function nextBy(){CALL.by=STEPSZ[(STEPSZ.indexOf(CALL.by)+1)%STEPSZ.length];try{localStorage.setItem('wh_ampstep',CALL.by)}catch(e){}showBy()}
// a few quick taps the same way are one call: three taps by twos is "Up 6!"
function callAmps(d){if(!window.AMPS||!on())return;const t=AMPS.amps+CALL.q.reduce((s,c)=>s+c.d,0)+d;if(t<90||t>220)return;let c=CALL.q[CALL.q.length-1];if(c&&c.d*d>0){c.d+=d;c.t=.7}else CALL.q.push(c={d,t:.7});
 PLAY.say(`You: ${c.d>0?'Up':'Down'} ${Math.abs(c.d)}!`,1.2)}
function stepCalls(dt){if(!CALL.q.length)return;const c=CALL.q[0];c.t-=dt;if(c.t>0)return;CALL.q.shift();AMPS.amps=AMPS.amps+c.d;RR.calls=(RR.calls||0)+1;PLAY.say(`Griff: ${c.d>0?'Up':'Down'} ${Math.abs(c.d)}. ${AMPS.amps}.`,1.8)}
function fault(kind,clock,why,tag=''){const key=kind+tag+':'+clock;if(RR.said[key])return;RR.said[key]=1;G.faults.push({clock,kind,why});if(JM())return;/* nobody tells a journeyman: look at it */PLAY.say(pick(LINES[kind+tag]||LINES[kind]),3);RR.nagT=4.5}
// ---------- the welder bot (tests): the same touches a thumb makes. good / slow / fast / wander (3.5 mm off) / late (lifts mid-rod, comes back cold)
function bot(dt){let m=RR.bot||(G.bot!=null?(G.bot?'good':'slow'):null);if(!m||m==='off')return;if((m==='slow'||m==='lazy')&&G.repairs&&G.repairs.length)m='good';/* it learns from the repair *//* 'off': the tests hold the bot (pictures of the ring) */const B=RR.b,ph=G.ph;
 if(m==='save'){const R=RR;if(G.u>.25&&G.u<.9&&!B.sv)B.sv=1;if(B.sv===1&&R.opened)B.sv=2;if(B.sv===2&&R.saves)B.sv=3}
 const F={cold:1,save:B.sv===1?.4:B.sv===2?1.7:1,good:1,slow:.45,lazy:.6,quick:1.5,fast:2.3,wander:1,late:1,short:1}[m]||1;let OFF=m==='wander'?3.5*pxmm():0;
 if(WEAVE()&&m!=='wander'&&window.FILLCAP){B.tw=(B.tw||0)+dt;const n=pass().name,D=FILLCAP.dims(n,G.side,Math.max(0,Math.min(W.N,Math.round(G.u*W.N))));
  OFF=(m==='short'?.5:1.08)*Math.max(0,D.hw-PW[n])*1000*pxmm()*Math.sin(Math.PI*2*1.6*B.tw)}/* a zigzag at 1.6 a second */
 const fake=(type,x,y)=>ptr(type,{clientX:x,clientY:y,pointerId:77}),sx=p=>{if(!OFF)return[p.x,p.y];/* off the gap square to the joint on screen, OFF across it (a sideways push along the camera's z would slide along the joint too) */
  const a=atU(p.u-.004)||p,c=atU(p.u+.004)||p;let tx=c.x-a.x,ty=c.y-a.y;const tl=Math.hypot(tx,ty)||1,al=Math.hypot(p.ax,p.ay)||1;tx/=tl;ty/=tl;let nx=-ty,ny=tx,d=(nx*p.ax+ny*p.ay)/al;
  if(d<0){nx=-nx;ny=-ny;d=-d}const D=WEAVE()?OFF:Math.min(OFF*1.5,OFF/Math.max(.3,d));/* where the gap's across runs nearly along the joint on screen (the top of the pipe in the hot pass view), a full push would land the thumb on another stretch of the joint */return[p.x+nx*D,p.y+ny*D]};
 if((ph==='strike'||ph==='lift')&&RR.pid===77&&RR.sc&&m!=='poke'){B.sc=(B.sc||0)+1;ptr('move',{clientX:RR.sc.x+(B.sc%2?20:0),clientY:RR.sc.y,pointerId:77});return}/* a scratch ('poke': holds still and sticks, for the tests) */
 if(m==='poke'&&RR.pid===77&&(ph==='strike'||ph==='lift')){if(RR.sst){B.wg=(B.wg||0)+dt;if(B.wg>1.1)ptr('move',{clientX:RR.sst.x0+(Math.sin(B.wg*20)>0?34:-34),clientY:RR.ty,pointerId:77})}else if(B.wg){B.wg=0;RR.bot='good'}return}/* 'poke' sits still till it sticks, wiggles it free, then strikes like 'good' */
 if(ph==='strike'||ph==='lift'){B.t+=dt;if(RR.pid==null&&RR.settled&&B.t>(m==='late'&&ph==='lift'?COLD+1.5:.5)){line();const rb=RUNBACK(),p=thumbAt(G.u-rb);if(p){B.u=G.u-rb;fake('down',...sx(p))}}return}/* B.u: where the bot wants the tip (it watches the puddle, like you) */
 if(ph==='weld'&&RR.pid===77){B.t=0;if(RR.stuck){B.wg=(B.wg||0)+dt;if(B.wg>1.1)ptr('move',{clientX:RR.tx+(Math.sin(B.wg*20)>0?34:-34),clientY:RR.ty,pointerId:77});return}if(m==='cold'&&window.AMPS){if(!B.cd&&G.u>.22){B.cd=1;AMPS.amps=112}if(B.cd===1&&RR.sticks){B.cd=2;AMPS.amps=G.want}}if(m!=='hotstay'&&m!=='hotgo'&&window.AMPS&&!CALL.q.length&&B.cd!==1){const c=hrs(G.u),A=AMPS.amps;if(c>4&&Math.abs(A-G.want)<3)callAmps(-DROP);else if(c<3.5&&m!=='noup'&&Math.abs(A-G.want+DROP)<3)callAmps(DROP)}/* it calls the bottom down and the top back up, like a good hand */line();B.u=Math.min(1.02,B.u+(m==='hotgo'&&overAt(hrs(G.u))>.2?1.35:F)*v0()*dt);const p=thumbAt(B.u);if(p)fake('move',...sx(p));if(m==='late'&&!B.lifted&&G.rodT>5){B.lifted=true;fake('up',0,0)}}}
// ---------- what you see: the puddle and its keyhole under the hood, the meter, the ring where to strike
function vTex(){return canvasTex(64,64,(d,w,h)=>{d.clearRect(0,0,w,h);d.fillStyle='rgba(20,8,2,.95)';d.beginPath();d.moveTo(w*.5,h*.92);d.lineTo(w*.12,h*.12);d.lineTo(w*.5,h*.4);d.lineTo(w*.88,h*.12);d.closePath();d.fill()})}
function build(){W=window.WELD;G=W&&W.G;if(!G)return;
 PUD=glowSprite([40,15,3],.012,V(0,PY+PR,0));PUD.visible=false;PUD.renderOrder=4;
 KEY=new THREE.Sprite(new THREE.SpriteMaterial({map:vTex(),transparent:true,depthWrite:false,fog:false}));KEY.scale.setScalar(.006);KEY.visible=false;KEY.renderOrder=5;scene.add(KEY);
 built=true;STEPS.push(step)}
function step(dt){if(!built)return;const show=on();stepCalls(dt||0);if(CALL.el){const s=show&&G.ph==='weld'?'flex':'none';if(CALL.el._s!==s){CALL.el._s=s;CALL.el.style.display=s==='flex'?'grid':s}
  const am=Math.round(window.AMPS?AMPS.amps:G.want);if(CALL.rd&&CALL.rd._a!==am){CALL.rd._a=am;CALL.rd.textContent=String(am).padStart(3,'0')}}/* the readout shows what the machine's at: it moves when the helper turns it */
 if(dt>0&&G){/* still enough when the crater holds its place on screen (through the hood the camera rides his head: it never stops, but the joint barely moves on screen) */
  const[x,y]=scr(W.arcPoint(_a)),mv=RR.sx==null?1e9:Math.hypot(x-RR.sx,y-RR.sy)/dt;RR.sx=x;RR.sy=y;RR.setT=mv<60&&(!W.framed||W.framed())?RR.setT+dt:0;RR.settled=RR.setT>.15}
 if(RR.pid===77&&!show)ptr('up',{pointerId:77});
 meter.style.display=show&&!JM()?'block':'none';/* the journeyman reads the puddle */
 const ar=W.arcOn&&W.arcOn()&&active();PUD.visible=KEY.visible=!!ar;
 if(ar){const ap=W.arcPoint(_a),ph=W.phAt(G.side,G.u),s=G.side===1?1:-1;W.toWD(_n.set(Math.sin(ph),Math.cos(ph),0));
  PUD.position.copy(ap).addScaledVector(_n,.0015);const k=Math.max(.3,Math.min(2.2,RR.k)),fl=.85+.15*Math.sin(performance.now()*.03);PUD.scale.setScalar((.006+.006*k)*fl);PUD.material.color.setRGB(40*fl,15*fl,3);
  const tv=W.toWD(_q.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(s));KEY.position.copy(ap).addScaledVector(_n,.003).addScaledVector(tv,.002+.002*k);KEY.scale.setScalar(.0025+.003*k);
  const[x1,y1]=scr(ap),[x2,y2]=scr(_p.copy(ap).add(tv));KEY.material.rotation=Math.atan2(-(y2-y1),x2-x1)-Math.PI/2/* the V's point leads, the way you're running */}
 if(show){const w=WIN(),f=Math.max(0,Math.min(1,RR.k*(KEYED()&&PAD()?PAD().dig:1)/2));mk.style.left=(f*100).toFixed(1)+'%';mk.style.background=RR.k>w.bt||RR.k<w.cold?'#ff4a3a':RR.k>w.hi||RR.k<w.lo?'#ffd23a':'#fff'}
 // the ring: where to put your thumb so the rod strikes on the crater
 let rv=null;if(show&&RR.settled&&(G.ph==='strike'||G.ph==='lift')&&!RR.down&&(!JM()||G.ph==='strike'&&G.rodT<.05||G.ph==='lift'&&RR.liftT<-1/* Griff just handed it to you */)){line();const rb=RUNBACK();rv=thumbAt(G.u-rb)}
 let lanes=null;if(show&&WEAVE()&&!JM()&&G.ph==='weld'&&window.FILLCAP){line();const n=pass().name,D=FILLCAP.dims(n,G.side,Math.max(0,Math.min(W.N,Math.round(G.u*W.N)))),A=Math.max(0,D.hw-PW[n])*1000*PXW,b=thumbAt(G.u);
  if(b){const ub=b.u,g=GAP(),pts=RR.line.filter(p=>p.u>ub-.05&&p.u<ub+.05);if(pts.length>1)lanes=[1,-1].map(sg=>pts.map((p,j)=>{const a=pts[Math.max(0,j-1)],c=pts[Math.min(pts.length-1,j+1)];let nx=-(c.y-a.y),ny=c.x-a.x;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
   return(p.x+nx*A*sg).toFixed(1)+','+(p.y+g+ny*A*sg).toFixed(1)}).join(' '))}}
 if(lanes){lane.style.display='block';lane.firstChild.setAttribute('points',lanes[0]);lane.lastChild.setAttribute('points',lanes[1])}else lane.style.display='none';
 if(rv){ring.style.display='block';ring.style.left=rv.x+'px';ring.style.top=rv.y+'px';ring.style.transform=`scale(${1+.12*Math.sin(performance.now()*.006)})`}else ring.style.display='none'}
// the job card while your thumb runs it (play/ui.js for the root, play/hotpass.js for the hot pass)
function card(){if(window.MYROD&&(MYROD.busy()||MYROD.demoing()))return MYROD.card();if(!active())return;if(G.ph==='strike'&&RUNBACK())return'Strike an inch back, on your bead. Run up to warm it, then drop in the hole.';if(G.ph==='weld'&&window.MYROD&&MYROD.on()&&G.rodMax-G.rodT<5)return'Rod\'s about done. Flick down the joint and lift to leave a keyhole.';const M=PT==='mouse';/* the words match what you're holding: a mouse on a PC, your thumb on a phone */if(RR.stuck)return`Rod's stuck! Wiggle ${M?'the mouse':'your thumb'} side to side to snap it off.`;const ph=G.ph,jm=JM();
 return{strike:(M?'Press on the green ring, scratch to strike, then drag down the joint.':'Thumb on the green ring, scratch to strike, then drag it down the joint.')+' Not too slow, not too fast.',lift:M?'Arc\'s out. Back on your crater, quick.':'Arc\'s out. Thumb back on your crater, quick.',
  weld:WEAVE()?(pass().name==='fill'?`Zigzag ${M?'the mouse':'your thumb'} wall to wall as you go down.`:'Zigzag out past both edges as you go down.')+(jm?'':' Keep the meter green.'):
   (jm?'Read the puddle.':'Keep the meter green.')+(RR.thin?' Thin here: keep moving!':M?' Let go of the button to stop.':' Lift your thumb to stop.'),
  stub:G.repair?(G.repair.stick?'Rod stuck. Griff\'s getting you a fresh one.':'You blew through. Griff\'s knocking your stub out.'):undefined,feather:G.repair?(G.repair.stick?'Griff\'s grinding out what the rod left. Then tie back in.':'Griff\'s grinding out the hole. Fresh rod next.'):undefined}[ph]}
function reset(){window.RODPAD&&RODPAD.reset();RR.logU=null;RR.pace=1;RR.rope=RR.wet=0;WV.li=null;RR.run=RR.bot6=RR.ahead=RR.sag=RR.drips=0;RR.told={};window.PUDDLE&&PUDDLE.reset();RR.lag=RR.bal=RR.lng=RR.air=RR.gas=0;RR.climb=false;RR.stk=RR.chill=RR.sticks=0;RR.stuck=RR.snapped=RR.sst=RR.sc=RR.scOK=null;RR.froze=false;RR.kh=null;RR.danger=0;RR.saves=0;RR.opened=false;CALL.q.length=0;RR.tu=null;WV.hist.length=0;WV.t=0;WV.short=[0,0];RR.reach=null;RR.blown=null;RR.strikeU=0;RR.said={};RR.k=1;RR.v=0;RR.off=0;RR.hot=RR.cold=RR.wan=0;RR.liftT=0;RR.pid=null;RR.down=false;RR.b={t:0,u:0,lifted:false};RR.nagT=3}
// a rod change or a jump to the next piece: your thumb has to come up and go down again on the ring
function lift(){RR.tu=null;RR.pid=null;RR.down=false;RR.b.t=0;RR.sc=RR.scOK=null}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#rrM{grid-column:1/-1;position:relative;height:8px;margin:2px 2px 14px;display:none;pointer-events:none}
#rrM .bar{position:absolute;inset:0;border-radius:4px;background:linear-gradient(to right,#3a7bd5 0%,#3a7bd5 27%,#3ad07a 37.5%,#3ad07a 65%,#ff8a2a 75%,#ff3a2a 100%);opacity:.9;box-shadow:inset 0 0 0 1px rgba(0,0,0,.5)}
#rrM .mk{position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:#fff;border-radius:2px;box-shadow:0 0 6px #000}
#rrM .t{position:absolute;top:auto!important;bottom:-13px!important;font:700 9px/1 system-ui,sans-serif;letter-spacing:.08em;color:#c9ced4;white-space:nowrap}#rrM .t:nth-child(3){right:0}#rrM .t:nth-child(4){left:0}
#rrL{position:fixed;inset:0;width:100vw;height:100vh;z-index:3;display:none;pointer-events:none}
#rrL polyline{fill:none;stroke:rgba(78,226,122,.75);stroke-width:3;stroke-dasharray:6 7;stroke-linecap:round}
#rrA{position:fixed;z-index:4;right:max(14px,calc(env(safe-area-inset-right) + 10px));bottom:calc(max(26px,calc(env(safe-area-inset-bottom) + 18px)) + 50px);display:none;grid-template-columns:1fr 1fr;gap:8px;width:clamp(118px,9vw,156px);padding:10px;border-radius:16px;background:linear-gradient(160deg,#3a3f46,#1c1f24);box-shadow:0 8px 24px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.18);transform:rotate(-4deg);transform-origin:bottom right}
#rrA .rd{order:0;grid-column:1/-1;background:#120606;border-radius:6px;padding:2px 8px;text-align:right;box-shadow:inset 0 0 10px #000;font:700 clamp(26px,2.2vw,38px)/1.15 Consolas,'Courier New',monospace;color:#ff3b2a;text-shadow:0 0 10px rgba(255,59,42,.6);letter-spacing:.06em}
#rrA>button:nth-child(1){order:1}#rrA>button:nth-child(3){order:2}#rrA>button.by{order:3;grid-column:1/-1}#rrA>#rrM{order:4;width:auto;opacity:1}
@media (max-width:600px){#rrA{grid-template-columns:1fr;width:80px;padding:7px;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 10px));right:auto;bottom:calc(max(26px,calc(env(safe-area-inset-bottom) + 18px)) + 172px);transform:rotate(2deg);transform-origin:bottom left}#rrA .rd{font-size:21px;padding:1px 5px}#rrA button{height:46px}#rrA button.by{height:26px}}/* upright phone: on the LEFT edge (19 Dec): through the lens the rod comes in from the right and your welding thumb from the lower right, so on the right the remote sat on the rod and under your thumb (the judge, bottom of the pipe try 1); above the rod pad and its switch (rodpad.js, bottom left when you run it yourself); one narrow column, clear of a thumb running the fill and cap (check_feel) */#rrA#rrA>button{background:#4a515a;border:0;color:#f2efe8}#rrA#rrA>button.by{background:#2a2e34;border:1px dashed rgba(255,255,255,.3)}#rrA>#rrM .bar{border:0}/* the hood's dimming of loose buttons doesn't reach the remote: it's in your hand, below the lens */
#rrA button{width:100%;height:52px;border:0;border-radius:9px;background:#4a515a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.4);color:#f2efe8;font:700 12px/1.1 system-ui,sans-serif;touch-action:none}#rrA button b{display:block;font-size:17px;line-height:1.1}#rrA button.by{height:28px;font-size:12px;background:#2a2e34;border:1px dashed rgba(255,255,255,.3)}#rrA button:active{background:#ff8a2a;color:#170800}
@media (orientation:landscape) and (max-height:520px){#rrA{left:max(14px,calc(env(safe-area-inset-left) + 10px));right:auto;top:max(62px,calc(env(safe-area-inset-top) + 52px));bottom:auto;transform:rotate(2deg);transform-origin:top left;padding:7px;gap:5px}#rrA .rd{font-size:22px}#rrA button{height:38px}#rrA button.by{height:22px}}/* a phone on its side: top left, small enough to clear the rod pad's switch below it; on the right the rod ran under it in a third of the looks (check_feel, 19 Dec) */
#rrR{position:fixed;z-index:3;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:3px solid #4ee27a;display:none;pointer-events:none;box-shadow:0 0 10px rgba(78,226,122,.6)}`;
 document.head.appendChild(css);
 meter=document.createElement('div');meter.id='rrM';meter.innerHTML='<div class="bar"></div><div class="mk"></div><div class="t" style="top:-15px">HOT</div><div class="t" style="bottom:-15px">COLD</div>';document.body.appendChild(meter);mk=meter.querySelector('.mk');
 ring=document.createElement('div');ring.id='rrR';document.body.appendChild(ring);
 {const a=CALL.el=document.createElement('div');a.id='rrA';for(const f of[()=>callAmps(CALL.by),nextBy,()=>callAmps(-CALL.by)]){const b=document.createElement('button');for(const ev of['pointerup','pointermove','click'])b.addEventListener(ev,e=>e.stopPropagation());b.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();f()});a.appendChild(b)}a.children[1].className='by';CALL.rd=document.createElement('div');CALL.rd.className='rd';a.appendChild(CALL.rd);a.appendChild(meter);showBy();document.body.appendChild(a)}
 lane=document.createElementNS('http://www.w3.org/2000/svg','svg');lane.id='rrL';lane.innerHTML='<polyline/><polyline/>';document.body.appendChild(lane)});
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('runrod',e)}};
window.RUNROD={get by(){return CALL.by}/* the remote's step: a bare spoken up or down (play/listen.js) */,wantAt,overAt,hrs,jabbed,dig:()=>KEYED()&&PAD()?PAD().dig||1:1,jabLine:()=>pick(LINES.jab),RR,WV,callAmps,KHB,KHW,ptr,strike,weld,reset,lift,active,WIN,card,bot:m=>{RR.bot=m;RR.b={t:0,u:0,lifted:false}},get GAP(){return GAP()},get ROOM(){return ROOM()},thumbAt,PXMM,
 spots:()=>{if(!G)return null;line();const r=thumbAt(G.u),ap=W.arcPoint(V(0,0,0)),[ax,ay]=scr(ap);return{ring:r?[r.x,r.y]:null,tip:[ax,ay],line:RR.line.map(p=>[+p.x.toFixed(1),+p.y.toFixed(1),+p.u.toFixed(4)])}}};
})();
