'use strict';
// play/runrod.js: you run the rod with your thumb (the welder role, you're Griff; Shad 12 Dec: "a welding simulator... you run the rod with your
// finger, if you're too slow or don't use technique you'll blow the root"). First built 11 Dec ("drag along the joint", "puddle + small meter").
// Put your thumb on the ring to strike (the hood nods down first); drag your thumb down the joint and the rod follows, its tip a
// thumb's width ahead of your thumb so the puddle stays in sight. Lift to break the arc; thumb back on your crater to carry on.
// The keyhole (k) is the heat going into the root: your amps against what the pass wants, and your speed against Griff's own pace.
//  0.75 to 1.3 is green (a keyhole about the size of the rod). Slow, or stopped, it grows and blows through (bt); too fast it shrinks
//  and won't burn in (lof); off the centre of the gap you're up on one bevel (lof, wandered). One fault per kind per clock hour, written
//  to WELD.G.faults like Griff's, so the root grind, the end screen and Dylan read your root the same way they read his.
// Across the gap a thumb can't hold a millimetre (about 1.4 px on a phone), so 1 mm off centre is 8 px of thumb (2 mm, the limit, is 16 px).
// The rod burns down as you run (about 15 s a rod); your helper hands you the next one (play/weld.js crewHelps). The welder bot drives the
// same touches (good, slow, fast, wander, late), for the tests. Settings > Welding: Apprentice (wider windows, the meter, your helper calls it)
// or Journeyman (real tolerances, no meter, no calls: read the puddle).
(function(){
const PLAY=window.PLAY,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const LEAD=56/* px: the tip runs this far ahead of your thumb along the joint */,PXMM=8/* px of thumb per mm off centre */,OFFMAX=.006,WANDER=.002,TIE=.008/* m */,COLD=6/* s */,REACH=70/* px */;
const RR={settled:false,setT:0,pid:null,down:false,tx:0,ty:0,downT:0,k:1,v:0,off:0,hot:0,cold:0,wan:0,said:{},line:[],liftT:0,bot:null,b:{t:0,u:0,lifted:false},nagT:3,lastU:0};
let W=null,G=null,PUD=null,KEY=null,meter=null,mk=null,ring=null,lane=null,built=false;
const _p=V(0,0,0),_q=V(0,0,0),_a=V(0,0,0),_n=V(0,0,0);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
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
function jointPt(u,out){const ph=W.phAt(G.side,u);return out.set(Math.sin(ph)*(PR+.0005),PY+Math.cos(ph)*(PR+.0005),0)}
// the joint on screen, from behind the crater to the end of the side: points with their u, and which way a millimetre across the gap goes
// Behind the crater it carries straight on back the way you're dragging: over the top of the pipe the real joint runs away from you and
// bunches up on screen, where a thumb a little to one side would read as pulled back (the rod stalls and blows through).
function line(){const L=RR.line;L.length=0;const u0=G.u,u1=Math.min(1.02,G.u+.7),n=56;
 for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;jointPt(u,_q);const[x,y,ok]=scr(_q);if(!ok)continue;_q.z=.001;const[x2,y2]=scr(_q);L.push({u,x,y,ax:x2-x,ay:y2-y})}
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
// walk along the line by px (forward from a point found by nearest(), or back from u)
function ahead(b,px){const L=RR.line;let i=b.i,t=b.t,left=px;
 while(i<L.length-1){const a=L[i],c=L[i+1],seg=Math.hypot(c.x-a.x,c.y-a.y)||1e-6,rest=seg*(1-t);if(rest>=left)return a.u+(c.u-a.u)*(t+left/seg);left-=rest;i++;t=0}
 return L.length?L[L.length-1].u:G.u}
function atU(u){const L=RR.line;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(u>=a.u&&u<=b.u){const t=(u-a.u)/((b.u-a.u)||1);return{i,t,u,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,ax:a.ax+(b.ax-a.ax)*t,ay:a.ay+(b.ay-a.ay)*t}}}return null}
function back(u,px){const L=RR.line,p=atU(u);if(!p)return null;let i=p.i,x=p.x,y=p.y,uc=p.u,left=px;
 while(i>=0){const a=L[i],seg=Math.hypot(x-a.x,y-a.y);if(seg>=left){const k=left/(seg||1);return{x:x+(a.x-x)*k,y:y+(a.y-y)*k,ax:a.ax,ay:a.ay,u:uc+(a.u-uc)*k}}left-=seg;x=a.x;y=a.y;uc=a.u;i--}
 const a=L[0];return a?{x:a.x,y:a.y,ax:a.ax,ay:a.ay,u:a.u}:null}
// ---------- the touch (play/weld.js hands it every pointer event while you're on the stinger)
function ptr(type,e){if(type==='lost'){RR.pid=null;RR.down=false;return}
 if(type==='down'){if(RR.pid!=null||!on())return;line();const b=nearest(e.clientX,e.clientY);if(!b||b.d>Math.max(REACH,innerWidth*.12))return;/* on (or near) the joint */
  RR.pid=e.pointerId;RR.down=true;RR.tx=e.clientX;RR.ty=e.clientY;RR.downT=0;return}
 if(e.pointerId!==RR.pid)return;
 if(type==='move'){RR.tx=e.clientX;RR.ty=e.clientY}
 if(type==='up'){RR.pid=null;RR.down=false}}
// weld.js, every frame of 'strike' (a fresh rod) and 'lift' (you broke the arc): true when the rod touches down
function strike(dt){bot(dt);if(G.ph==='lift')RR.liftT+=dt;
 if(!RR.down||!RR.settled){RR.downT=0;return false}RR.downT+=dt;/* only once the view's still: your thumb has to mean the same spot on the joint */if(RR.downT<.15)return false;/* the hood nods down, then the rod touches */
 line();const b=nearest(RR.tx,RR.ty);if(!b)return false;RR.tu=b.u;
 const gap=(ahead(b,LEAD)-G.u)*SPM(),clk=W.clockOf(W.phAt(G.side,G.u));
 if(G.u>.001&&gap>TIE)fault('tie',clk,'struck ahead of the crater');
 else if(G.ph==='lift'&&RR.liftT>COLD)fault('tie',clk,'crater went cold','c');
 RR.k=.9;RR.v=v0();RR.off=clampO(b.off);RR.hot=RR.cold=RR.wan=0;RR.liftT=0;RR.lastU=G.u;RR.strikeU=G.u;WV.hist.length=0;WV.t=0;WV.short=[0,0];return true}
const clampO=o=>Math.max(-OFFMAX,Math.min(OFFMAX,o));
// weld.js, every frame of the arc: {u (the tip along the side), off (metres off the centre of the gap)}, or null when you've lifted
function weld(dt){bot(dt);if(!RR.down)return null;if(!(dt>0))return{u:G.u,off:RR.off};
 line();const b=nearest(RR.tx,RR.ty,RR.tu!=null?[RR.tu-.05,RR.tu+.15]:null),V0=v0();let u=G.u;
 if(b){RR.tu=b.u;const tgt=ahead(b,LEAD);u=Math.min(1,G.u+Math.max(0,Math.min(tgt-G.u,2.6*V0*dt)));/* forward only, and no faster than a rod can melt */RR.off+=(clampO(b.off)-RR.off)*(1-Math.exp(-dt/(WEAVE()?.03:.15)))}
 RR.v+=((u-G.u)/dt-RR.v)*(1-Math.exp(-dt/.25));heat(dt,u);
 if(WEAVE()){const c=weave(dt,u);return{u,off:c+RR.off}}return{u,off:RR.off}}
// ---------- the weave: the last second of your swing shapes the bead at the tip; a wall it doesn't reach for a while is a fault
const WV={hist:[],t:0,short:[0,0]};
function weave(dt,u){const FC=window.FILLCAP,name=pass().name;if(!FC)return 0;const i=Math.max(0,Math.min(W.N,Math.round(u*W.N))),D=FC.dims(name,G.side,i),pw=PW[name];
 WV.t+=dt;WV.hist.push([WV.t,RR.off]);while(WV.hist.length>2&&WV.hist[0][0]<WV.t-1.2)WV.hist.shift();let mx=-1,mn=1;for(const h of WV.hist){if(h[1]>mx)mx=h[1];if(h[1]<mn)mn=h[1]}
 const half=Math.max(pw,(mx-mn)/2+pw),h=Math.max(.3,Math.min(1.9,Math.pow(RR.k,.8)));RR.reach=[D.hw-(mx+pw),D.hw-(pw-mn)];/* how short of each wall, m (minus: past it) */
 FC.upTo(name,G.side,i,{w:half/D.hw,h,off:(mx+mn)/2});
 if(WV.t>1.2){const c=W.clockOf(W.phAt(G.side,u)),tol=TOL();for(let s=0;s<2;s++){WV.short[s]=RR.reach[s]>tol?WV.short[s]+dt:0;
  if(WV.short[s]>.8)fault(name==='fill'?'lap':'uc',c,name==='fill'?'cold lap: the weave didn\'t reach the wall':'undercut: the weave fell short of the edge',s?'n':'p')}}
 return D.c}
// ---------- the keyhole
function heat(dt,u){const A=window.AMPS?AMPS.amps:G.want,ar=Math.pow(Math.max(.5,A/(G.want||A)),1.5),kt=Math.min(3,ar/Math.max(.25,RR.v/v0()));
 RR.k+=(kt-RR.k)*(1-Math.exp(-dt/.45));const c=W.clockOf(W.phAt(G.side,u));
 const w=WIN(),RG=window.__RG,thin=pass().name==='hot'&&RG&&RG.thinAt&&RG.thinAt(W.phAt(G.side,u))?1:0;/* the hot pass over a spot the grind left thin: it goes through quicker, keep moving */
 const bt=w.bt*(thin?.82:1),btT=w.btT*(thin?.6:1);RR.thin=thin;RR.hot=RR.k>bt?RR.hot+dt:0;RR.cold=RR.k<w.cold?RR.cold+dt:0;RR.wan=Math.abs(RR.off)>w.wan?RR.wan+dt:0;
 if(RR.hot>btT&&WEAVE()){RR.hot=0;fault(pass().name==='fill'?'high':'crown',c,pass().name==='fill'?'too slow: the fill sagged high':'too slow: the crown\'s too tall')}
 else if(RR.hot>btT){if(active()){/* the hole's open: weld.js stops you, your helper grinds it out, you weld the repair (Shad: "grind out, fix it") */RR.hot=0;RR.blown={u,clock:c};PLAY.say(pick(LINES.bt),3);RR.nagT=4.5}else fault('bt',c,'too slow, blew through')}
 if(RR.cold>w.coldT){if(WEAVE())fault('low',c,'too fast: underfilled');else fault('lof',c,'too fast, it didn\'t burn in',pass().name==='hot'?'h':'')}
 if(RR.wan>w.wanT&&!WEAVE())fault('lof',c,'wandered onto the bevel','w');
 RR.nagT-=dt;if(RR.nagT<=0&&!JM()){const k=RR.k;let l=null;if(k>w.hi)l=pick(["Helper: Little faster, Griff.","Helper: Pick 'er up a bit."]);else if(k<w.lo)l=pick(["Helper: Slow down a hair.","Helper: Easy. Let 'er burn in."]);else if(WEAVE()&&RR.reach&&Math.max(...RR.reach)>TOL()*.6)l=pick(["Helper: Wider, Griff. Wall to wall.","Helper: Get out to your edges."]);else if(!WEAVE()&&Math.abs(RR.off)>w.wan*.7)l="Helper: Stay in the gap, Griff.";
  if(l){PLAY.say(l,2.2);RR.nagT=4.5}else RR.nagT=.5}}
const LINES={bt:["Helper: You blew through, Griff! Hold up, I'll grind it out.","Helper: Too slow! She fell through. Let me grind that out."],lof:["Helper: Way too fast. It's sitting on top.","Helper: That's not burning in, Griff."],
 lofh:["Helper: Too fast, Griff. You're leaving slag in the tracks.","Helper: Slow down, that's not digging in."],
 high:["Helper: Too slow, Griff, she's piling up.","Helper: Move it, that fill's sagging."],crown:["Helper: Crown's getting tall. Move it."],low:["Helper: Too fast, you're starving it.","Helper: Slow down, it's coming out low."],
 lap:["Helper: Get out to the wall, Griff! That's a cold lap."],uc:["Helper: Hit your edges or you'll undercut it.","Helper: Wider on the cap, Griff."],
 lofw:["Helper: You're up on the bevel, Griff.","Helper: Centre of the gap!"],tie:["Helper: Cold tie-in. Start on your crater."],tiec:["Helper: That crater went cold on you."]};
function fault(kind,clock,why,tag=''){const key=kind+tag+':'+clock;if(RR.said[key])return;RR.said[key]=1;G.faults.push({clock,kind,why});PLAY.say(pick(LINES[kind+tag]||LINES[kind]),3);RR.nagT=4.5}
// ---------- the welder bot (tests): the same touches a thumb makes. good / slow / fast / wander (3.5 mm off) / late (lifts mid-rod, comes back cold)
function bot(dt){let m=RR.bot||(G.bot!=null?(G.bot?'good':'slow'):null);if(!m||m==='off')return;if((m==='slow'||m==='lazy')&&G.repairs&&G.repairs.length)m='good';/* it learns from the repair *//* 'off': the tests hold the bot (pictures of the ring) */const B=RR.b,ph=G.ph;
 const F={good:1,slow:.45,lazy:.6,fast:2.3,wander:1,late:1,short:1}[m]||1;let OFF=m==='wander'?3.5*pxmm():0;
 if(WEAVE()&&m!=='wander'&&window.FILLCAP){B.tw=(B.tw||0)+dt;const n=pass().name,D=FILLCAP.dims(n,G.side,Math.max(0,Math.min(W.N,Math.round(G.u*W.N))));
  OFF=(m==='short'?.5:1.08)*Math.max(0,D.hw-PW[n])*1000*pxmm()*Math.sin(Math.PI*2*1.6*B.tw)}/* a zigzag at 1.6 a second */
 const fake=(type,x,y)=>ptr(type,{clientX:x,clientY:y,pointerId:77}),sx=p=>{if(!OFF)return[p.x,p.y];/* off the gap square to the joint on screen, OFF across it (a sideways push along the camera's z would slide along the joint too) */
  const a=atU(p.u-.004)||p,c=atU(p.u+.004)||p;let tx=c.x-a.x,ty=c.y-a.y;const tl=Math.hypot(tx,ty)||1,al=Math.hypot(p.ax,p.ay)||1;tx/=tl;ty/=tl;let nx=-ty,ny=tx,d=(nx*p.ax+ny*p.ay)/al;
  if(d<0){nx=-nx;ny=-ny;d=-d}const D=WEAVE()?OFF:Math.min(OFF*1.5,OFF/Math.max(.3,d));/* where the gap's across runs nearly along the joint on screen (the top of the pipe in the hot pass view), a full push would land the thumb on another stretch of the joint */return[p.x+nx*D,p.y+ny*D]};
 if(ph==='strike'||ph==='lift'){B.t+=dt;if(RR.pid==null&&RR.settled&&B.t>(m==='late'&&ph==='lift'?COLD+1.5:.5)){line();const p=back(G.u,LEAD);if(p){B.u=G.u;fake('down',...sx(p))}}return}/* B.u: where the bot wants the tip (it watches the puddle, like you) */
 if(ph==='weld'&&RR.pid===77){B.t=0;line();B.u=Math.min(1.02,B.u+F*v0()*dt);const p=back(B.u,LEAD);if(p)fake('move',...sx(p));if(m==='late'&&!B.lifted&&G.rodT>5){B.lifted=true;fake('up',0,0)}}}
// ---------- what you see: the puddle and its keyhole under the hood, the meter, the ring where to strike
function vTex(){return canvasTex(64,64,(d,w,h)=>{d.clearRect(0,0,w,h);d.fillStyle='rgba(20,8,2,.95)';d.beginPath();d.moveTo(w*.5,h*.92);d.lineTo(w*.12,h*.12);d.lineTo(w*.5,h*.4);d.lineTo(w*.88,h*.12);d.closePath();d.fill()})}
function build(){W=window.WELD;G=W&&W.G;if(!G)return;
 PUD=glowSprite([40,15,3],.012,V(0,PY+PR,0));PUD.visible=false;PUD.renderOrder=4;
 KEY=new THREE.Sprite(new THREE.SpriteMaterial({map:vTex(),transparent:true,depthWrite:false,fog:false}));KEY.scale.setScalar(.006);KEY.visible=false;KEY.renderOrder=5;scene.add(KEY);
 built=true;STEPS.push(step)}
function step(dt){if(!built)return;const show=on();
 if(dt>0&&G){/* still enough when the crater holds its place on screen (through the hood the camera rides his head: it never stops, but the joint barely moves on screen) */
  const[x,y]=scr(W.arcPoint(_a)),mv=RR.sx==null?1e9:Math.hypot(x-RR.sx,y-RR.sy)/dt;RR.sx=x;RR.sy=y;RR.setT=mv<60?RR.setT+dt:0;RR.settled=RR.setT>.15}
 if(RR.pid===77&&!show)ptr('up',{pointerId:77});
 meter.style.display=show&&!JM()?'block':'none';/* the journeyman reads the puddle */
 const ar=W.arcOn&&W.arcOn()&&active();PUD.visible=KEY.visible=!!ar;
 if(ar){const ap=W.arcPoint(_a),ph=W.phAt(G.side,G.u),s=G.side===1?1:-1;_n.set(Math.sin(ph),Math.cos(ph),0);
  PUD.position.copy(ap).addScaledVector(_n,.0015);const k=Math.max(.3,Math.min(2.2,RR.k)),fl=.85+.15*Math.sin(performance.now()*.03);PUD.scale.setScalar((.006+.006*k)*fl);PUD.material.color.setRGB(40*fl,15*fl,3);
  const tv=_q.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(s);KEY.position.copy(ap).addScaledVector(_n,.003).addScaledVector(tv,.002+.002*k);KEY.scale.setScalar(.0025+.003*k);
  const[x1,y1]=scr(ap),[x2,y2]=scr(_p.copy(ap).add(tv));KEY.material.rotation=Math.atan2(-(y2-y1),x2-x1)-Math.PI/2/* the V's point leads, the way you're running */}
 if(show){const w=WIN(),f=Math.max(0,Math.min(1,RR.k/2));mk.style.bottom=(f*100).toFixed(1)+'%';mk.style.background=RR.k>w.bt||RR.k<w.cold?'#ff4a3a':RR.k>w.hi||RR.k<w.lo?'#ffd23a':'#fff'}
 // the ring: where to put your thumb so the rod strikes on the crater
 let rv=null;if(show&&RR.settled&&(G.ph==='strike'||G.ph==='lift')&&!RR.down&&(!JM()||G.ph==='strike'&&G.rodT<.05)){line();rv=back(G.u,LEAD)}
 let lanes=null;if(show&&WEAVE()&&!JM()&&G.ph==='weld'&&window.FILLCAP){line();const n=pass().name,D=FILLCAP.dims(n,G.side,Math.max(0,Math.min(W.N,Math.round(G.u*W.N)))),A=Math.max(0,D.hw-PW[n])*1000*PXW,b=back(G.u,LEAD);
  if(b){const ub=b.u,pts=RR.line.filter(p=>p.u>ub-.05&&p.u<ub+.05);if(pts.length>1)lanes=[1,-1].map(sg=>pts.map((p,j)=>{const a=pts[Math.max(0,j-1)],c=pts[Math.min(pts.length-1,j+1)];let nx=-(c.y-a.y),ny=c.x-a.x;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
   return(p.x+nx*A*sg).toFixed(1)+','+(p.y+ny*A*sg).toFixed(1)}).join(' '))}}
 if(lanes){lane.style.display='block';lane.firstChild.setAttribute('points',lanes[0]);lane.lastChild.setAttribute('points',lanes[1])}else lane.style.display='none';
 if(rv){ring.style.display='block';ring.style.left=rv.x+'px';ring.style.top=rv.y+'px';ring.style.transform=`scale(${1+.12*Math.sin(performance.now()*.006)})`}else ring.style.display='none'}
// the job card while your thumb runs it (play/ui.js for the root, play/hotpass.js for the hot pass)
function card(){if(!active())return;const ph=G.ph,jm=JM();
 return{strike:'Thumb on the green ring, then drag it down the joint. Not too slow, not too fast.',lift:'Arc\'s out. Thumb back on your crater, quick.',
  weld:WEAVE()?(pass().name==='fill'?'Zigzag your thumb wall to wall as you go down.':'Zigzag out past both edges as you go down.')+(jm?'':' Keep the meter green.'):
   (jm?'Read the puddle.':'Keep the meter green.')+(RR.thin?' Thin here: keep moving!':' Lift your thumb to stop.'),
  stub:G.repair?'You blew through. Your helper\'s knocking your stub out.':undefined,feather:G.repair?'Your helper\'s grinding out the hole. Fresh rod next.':undefined}[ph]}
function reset(){RR.tu=null;WV.hist.length=0;WV.t=0;WV.short=[0,0];RR.reach=null;RR.blown=null;RR.strikeU=0;RR.said={};RR.k=1;RR.v=0;RR.off=0;RR.hot=RR.cold=RR.wan=0;RR.liftT=0;RR.pid=null;RR.down=false;RR.b={t:0,u:0,lifted:false};RR.nagT=3}
// a rod change or a jump to the next piece: your thumb has to come up and go down again on the ring
function lift(){RR.tu=null;RR.pid=null;RR.down=false;RR.b.t=0}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#rrM{position:fixed;z-index:4;left:max(12px,calc(env(safe-area-inset-left) + 6px));top:50%;transform:translateY(-50%);width:16px;height:min(26vh,150px);display:none;pointer-events:none}
#rrM .bar{position:absolute;inset:0;border-radius:8px;border:2px solid rgba(255,255,255,.6);background:linear-gradient(to top,#3a7bd5 0%,#3a7bd5 27%,#3ad07a 37.5%,#3ad07a 65%,#ff8a2a 75%,#ff3a2a 100%);opacity:.9}
#rrM .mk{position:absolute;left:-6px;right:-6px;height:5px;margin-bottom:-2px;background:#fff;border-radius:3px;box-shadow:0 0 6px #000}
#rrM .t{position:absolute;left:50%;transform:translateX(-50%);font:800 10px/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 1px 2px #000;white-space:nowrap}
#rrL{position:fixed;inset:0;width:100vw;height:100vh;z-index:3;display:none;pointer-events:none}
#rrL polyline{fill:none;stroke:rgba(78,226,122,.75);stroke-width:3;stroke-dasharray:6 7;stroke-linecap:round}
#rrR{position:fixed;z-index:3;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:3px solid #4ee27a;display:none;pointer-events:none;box-shadow:0 0 10px rgba(78,226,122,.6)}`;
 document.head.appendChild(css);
 meter=document.createElement('div');meter.id='rrM';meter.innerHTML='<div class="bar"></div><div class="mk"></div><div class="t" style="top:-15px">HOT</div><div class="t" style="bottom:-15px">COLD</div>';document.body.appendChild(meter);mk=meter.querySelector('.mk');
 ring=document.createElement('div');ring.id='rrR';document.body.appendChild(ring);
 lane=document.createElementNS('http://www.w3.org/2000/svg','svg');lane.id='rrL';lane.innerHTML='<polyline/><polyline/>';document.body.appendChild(lane)});
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('runrod',e)}};
window.RUNROD={RR,WV,ptr,strike,weld,reset,lift,active,WIN,card,bot:m=>{RR.bot=m;RR.b={t:0,u:0,lifted:false}},LEAD,PXMM,
 spots:()=>{if(!G)return null;line();const r=back(G.u,LEAD),ap=W.arcPoint(V(0,0,0)),[ax,ay]=scr(ap);return{ring:r?[r.x,r.y]:null,tip:[ax,ay],line:RR.line.map(p=>[+p.x.toFixed(1),+p.y.toFixed(1),+p.u.toFixed(4)])}}};
})();
