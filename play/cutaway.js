'use strict';
// play/cutaway.js: see inside the bead (Shad 15 Dec: "an option to see inside the bead (a cutaway showing penetration and fusion)"; his pick: both).
//  - while you weld: a small cut straight through the joint at your arc, that you turn on and off (the Inside button). It's live: your speed, amps, rod
//    angle and arc length shape it as you go.
//  - after each pass: the whole joint cut open full screen, etched the way a weld test coupon is so the fusion lines show. Drag to go round the pipe.
// Everything in it comes from the weld record (play/beadlog.js) and the grinder's and brush's leftovers, the same as the X-ray. Nothing's canned.
// All sizes in mm: x across the joint from the middle of the gap, d down from the outside of the pipe. Pass thicknesses are typical for a 1/4 inch wall.
(function(){
const PLAY=window.PLAY,TAU=Math.PI*2,WT=6.35,DEEP=4.75,TB=Math.tan(Math.PI/6),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const PASS=['root','hot','fill','cap'],NAME={root:'Root',hot:'Hot pass',fill:'Fill',cap:'Cap'},TOP={root:3.2,hot:2.0,fill:.65,cap:0},CR={hot:.35,fill:.4,cap:1.25};
const W=()=>window.WELD,B=()=>window.BEADLOG,job=n=>PLAY.job[n];
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const gap=ph=>{const F=window.__F;let g=F&&F.gapAt?F.gapAt(ph):1.6;return g>.2&&g<6?g:1.6};
const hwAt=(g,d)=>g/2+Math.max(0,DEEP-d)*TB;
const bin=(a,ph)=>{if(!a)return 0;const n=a.length;return a[((Math.floor(((ph/TAU)%1+1)%1*n))%n+n)%n]};
// ---------- what's in there at one spot round the pipe
function rootAt(ph){const b=B();if(!b)return null;const j=job('root');
 if(!b.L||!b.at('set',ph))return j?{pen:1.1,ip:0,lf:[0,0],uc:[0,0],tr:0,w:1,por:0,drip:0}:null;const k=n=>b.at(n,ph)||0;
 return{pen:k('pen'),ip:k('ip'),lf:[k('lf0'),k('lf1')],uc:[k('uc0'),k('uc1')],tr:k('tr'),w:k('w'),hb:k('hb'),por:k('por'),drip:k('drip'),v:k('v'),amp:k('amp'),air:k('air'),err:k('err')}}
const upAt=(n,ph)=>{const r=B()&&B().rec(n,ph);return r||(job(n)?{e:1,lng:0,s0:0,s1:0,h:1,off:0}:null)};
// the layers, bottom up. live: {name,q}: the pass you're on now, as it is at the arc this moment
function section(ph,live){const g=gap(ph),RG=window.__RG&&__RG.G,SL=window.__BC&&__BC.SL,L=[],ground=!!job('rootgrind'),upto=live?PASS.indexOf(live.name):4;
 for(let i=0;i<PASS.length&&i<=upto;i++){const n=PASS[i],hot=live&&i===upto,q=hot?live.q:n==='root'?rootAt(ph):upAt(n,ph);if(!q)break;const lay={n,hot,q,top:TOP[n]};
  if(n==='root'){const gr=ground||hot===false&&RG&&RG.on&&RG.mode==='grind';lay.top=gr?3.5:3.2;lay.cr=gr?-.25:.55*(q.hb||1);lay.bot=WT+(q.ip>.5?-1.5:q.pen);lay.f=[0,1].map(s=>q.lf[s]>.5?0:cl(.45+.3*q.pen,.12,1.2));lay.s=[0,0];
   /* slag down the toes: what you left, less what the wheel took */const left=RG&&RG.seeded&&job('root')?bin(RG.tr,ph):q.tr;lay.slag=hot?0:ground?(left>.3?left:0):left*.8}
  else{const e=cl(q.e,.2,2);lay.s=[q.s0||0,q.s1||0];lay.f=lay.s.map(s=>s>.35?0:cl(.15+.6*e-.35*(q.lng||0),.08,1.3));lay.dig=cl(.2+.85*e-.6*(q.lng||0),.05,2);lay.cr=CR[n]*cl(q.h||1,.2,1.9);lay.top=TOP[n]+(n==='cap'?0:(1-cl(q.h||1,.3,1.5))*.6);
   lay.over=n==='cap';lay.nar=n==='hot'?cl(1-(q.wd||1),0,.4)*2.2:1.05*cl(q.rp||0,0,1);/* run too fast it's skinny: the walls show beside it */q.por=cl(((q.air||0)-.5)/.3,0,1);const sl=n==='hot'?RG&&RG.sl:SL&&SL[n],v=hot?0:bin(sl,ph);lay.crust=v>.35?v:0}
  L.push(lay)}
 return{ph,g,L}}
// what a welder would say is wrong there, worst first. The numbers match the film's (play/beadlog.js, play/runrod.js)
function wrong(S){const o=[],sides=(a,b,f)=>{if(a&&b)o.push(f('either side','both sides'));else if(a||b)o.push(f(`the ${a?'left':'right'} side`,`the ${a?'left':'right'}`))};
 for(const l of S.L.slice().reverse()){const q=l.q,nm=NAME[l.n].toLowerCase(),i=S.L.indexOf(l);
  if(l.n==='root'){if(q.ip>.5)o.push("Didn't burn through to the inside");else{sides(q.lf[0]>.5,q.lf[1]>.5,s=>`The root never tied into ${s}`);if(q.pen<-.35)o.push('The root sucked back inside');if(q.pen>2.9)o.push('Too much root hanging inside')}if(q.drip>.5)o.push('A drip inside');if(l.slag&&job('rootgrind'))o.push('Slag left in the wagon tracks')}
  else{if(l.n==='hot'&&q.e<.5)o.push("The hot pass is just sitting on top");sides(l.s[0]>TOL[l.n],l.s[1]>TOL[l.n],(s,t)=>l.n==='cap'?`Undercut on ${t}`:`The ${nm} never tied into ${s}`);if(l.n!=='hot'&&q.h<.6)o.push(`The ${nm} is low, you moved too fast`);if(l.crust&&i<S.L.length-1)o.push(`Slag trapped on top of the ${nm}`)}
  if(q.por>.5)o.push(`Gas pockets in the ${nm}`)}return o}
const TOL={hot:.35,get fill(){return PLAY.level&&PLAY.level()==='journeyman'?.5:1},get cap(){return this.fill}};
// ---------- drawing it: a polished, acid-etched slice. c: 2d context, transparent under it; s: px per mm; x0,y0: the middle of the gap at the pipe's outside
const SHORT=.35;
function ends(S,l){const g=S.g,a=hwAt(g,l.top)+(l.over?1.3:0),e=[0,1].map(k=>a-(l.s[k]||0)-(l.nar||0)+(l.over?0:l.f[k]*.5));/* never thinner than the puddle */if(e[0]+e[1]<3){const k=l.s[0]>l.s[1]?0:1;e[k]=3-e[1-k]}return e}
function topLine(S,l,n=22){const e=ends(S,l),p=[];for(let i=0;i<=n;i++){const t=i/n*2-1;p.push([mix(-e[0],e[1],i/n),l.top-l.cr*Math.pow(Math.max(0,1-t*t),l.n==='cap'?.6:.75)])}return p}
function poly(S,l,below){const g=S.g,p=topLine(S,l),R=[],m=8;
 if(l.n==='root'){const w=(1.75+.35*(l.q.w-.75)+.25*Math.max(0,l.q.pen)),ip=l.q.ip>.5;for(let i=1;i<=m;i++){const d=mix(l.top,ip?l.bot:WT,i/m);R.push(d)}
  const b=ip?g/2:Math.max(w,g/2+.15),n=16,sd=(d,s)=>{const t=cl((d-(WT-1.3))/1.3,0,1),a=hwAt(g,d)+l.f[s]*(.95+.12*Math.sin(d*2.1+s));return ip?a:mix(a,Math.max(b,g/2+l.f[s]*.5),t*t*(l.f[s]>0?1:0))};for(const d of R)p.push([sd(d,1),d]);
  for(let i=0;i<=n;i++){const v=1-i/n*2,h=Math.pow(Math.max(0,1-v*v),l.q.pen>0?.62:.8);p.push([v*b,(ip?l.bot:WT)+(ip?.3*h:l.q.pen*h+(l.q.drip>.3?2.6*l.q.drip*Math.exp(-v*v*7):0))])}
  for(const d of R.slice().reverse())p.push([-sd(d,0),d])}
 else{const bt=below.top,e=ends(S,l),ov=(d,k)=>l.over?Math.max(0,e[k]-hwAt(g,d)-l.f[k]*.9)*Math.pow(1-cl((d-l.top)/.9,0,1),2):0;
  const side=k=>{const r=[],sh=l.s[k]>SHORT&&(!l.over||e[k]<hwAt(g,0)+.1);for(let i=1;i<=m;i++){const t=i/m,d=mix(l.top,bt,t);if(sh)/* rolled over, not melted in */r.push([Math.min(hwAt(g,bt)+.2,e[k]+.22*Math.sin(t*Math.PI)-.15*t),d]);else r.push([hwAt(g,d)+l.f[k]*Math.sin(Math.min(1,t+.35)*Math.PI*.62)+ov(d,k),d])}return r};
  const r1=side(1),r0=side(0);p.push(...r1);const a=r1[m-1][0],z=-r0[m-1][0];for(let i=1;i<14;i++){const t=i/14;p.push([mix(a,z,t),bt+Math.max(l.dig,.12+Math.max(0,-below.cr))*Math.sin(t*Math.PI)])}p.push(...r0.reverse().map(q=>[-q[0],q[1]]))}
 return p}
function paint(c,S,s,x0,y0,o={}){const X=x=>x0+x*s,Y=d=>y0+d*s,wide=o.wide||14,path=p=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.closePath()},big=s>14;
 c.save();c.lineJoin='round';
 // the pipe, both sides of the bevel, ground and polished
 for(const k of[-1,1]){const g=S.g/2;path([[k*g,WT],[k*g,DEEP],[k*(g+DEEP*TB),0],[k*wide,0],[k*wide,WT]]);const G=c.createLinearGradient(0,Y(0),0,Y(WT));G.addColorStop(0,'#8d9299');G.addColorStop(.5,'#9ba0a6');G.addColorStop(1,'#858a91');c.fillStyle=G;c.fill()}
 c.globalCompositeOperation='source-atop';if(big){c.globalAlpha=.07;c.strokeStyle='#1b1d20';c.lineWidth=.6;c.beginPath();for(let i=0;i<70;i++){const y=Y(rnd(i)*WT),x=X((rnd(i+90)-.5)*2*wide),w=(2+6*rnd(i+200))*s;c.moveTo(x,y);c.lineTo(x+w,y+.4)}c.stroke();c.globalAlpha=1}
 // each pass: the steel it cooked either side, then the metal itself
 S.L.forEach((l,i)=>{const p=poly(S,l,S.L[i-1]);l._p=p;
  c.globalCompositeOperation='source-atop';const nb=big?14:7;for(let b=0;b<nb;b++){const w=mix(3.9,.5,b/(nb-1));path(p);c.lineWidth=w*s;c.strokeStyle=l.hot?`rgba(255,${Math.round(mix(80,165,b/nb))},30,${1.1/nb})`:`rgba(50,54,62,${.62/nb})`;c.stroke()}if(!l.hot&&big){/* where the heat stopped: a fine line, the way etching brings it up */path(p);c.lineWidth=3.95*s;c.save();c.globalAlpha=.05;c.strokeStyle='#101216';c.stroke();c.restore()}
  c.globalCompositeOperation='source-over';path(p);
  if(l.hot){const t=topLine(S,l),cx=X((t[0][0]+t[t.length-1][0])/2),cy=Y(l.top-l.cr*.5),G=c.createRadialGradient(cx,cy,0,cx,cy,5*s);G.addColorStop(0,'#fffbe6');G.addColorStop(.3,'#ffe28a');G.addColorStop(.62,'#ff9a2c');G.addColorStop(1,'#d8480e');c.fillStyle=G;c.fill()}
  else{const G=c.createLinearGradient(0,Y(l.top-1),0,Y(l.top+3));G.addColorStop(0,'#c9ccd0');G.addColorStop(1,'#aeb2b8');c.fillStyle=G;c.fill();
   c.save();path(p);c.clip();/* the grain, grown in from the walls toward the middle of the top */if(big){const n=p.length*3;c.lineWidth=Math.max(.6,s*.035);for(let k=0;k<n;k++){const a=p[Math.floor(k/3)],b=p[(Math.floor(k/3)+1)%p.length],t=(k%3)/3,x=mix(a[0],b[0],t),d=mix(a[1],b[1],t),tx=(rnd(k+i*50)-.5)*.8,td=l.top-l.cr*.6,u=.45+.45*rnd(k+i*77);c.strokeStyle=k%2?'rgba(60,64,72,.22)':'rgba(255,255,255,.2)';c.beginPath();c.moveTo(X(x),Y(d));c.quadraticCurveTo(X(mix(x,tx,u*.5)),Y(mix(d,td,u*.3)),X(mix(x,tx,u)),Y(mix(d,td,u)));c.stroke()}}c.restore();
   path(p);c.lineWidth=Math.max(1,s*.07);c.strokeStyle='rgba(38,41,47,.75)';c.stroke()}});
 // what's wrong in there: black lines where it never tied in, slag, gas pockets
 S.L.forEach((l,i)=>{const last=i===S.L.length-1,q=l.q,bt=l.n==='root'?(q.ip>.5?l.bot:WT):S.L[i-1].top;
  const carve=(x,d,rx,ry,a)=>{/* melted out and never filled back in */c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.beginPath();c.ellipse(X(x),Y(d),rx*s,ry*s,a,0,TAU);c.fill();c.globalCompositeOperation='source-over'};
  const line=(a,b,w)=>{c.beginPath();c.moveTo(X(a[0]),Y(a[1]));c.lineTo(X(b[0]),Y(b[1]));c.lineWidth=Math.max(1.6,w*s);c.lineCap='round';c.strokeStyle='#050506';c.stroke()};
  if(l.n==='root'){for(const k of[0,1])if(q.lf[k]>.5){const g=k?1:-1;line([g*hwAt(S.g,l.top+.1),l.top+.1],[g*hwAt(S.g,DEEP),DEEP],.13);line([g*hwAt(S.g,DEEP),DEEP],[g*S.g/2,WT-.1],.13)}
   for(const k of[0,1])if(q.uc[k]>.35&&last&&!l.hot){const g=k?1:-1,x=g*(hwAt(S.g,l.top)+.1);carve(x,l.top-.1,.28,.5*q.uc[k],g*.5)}}
  else if(l.over)for(const k of[0,1]){const e=ends(S,l)[k];if(l.s[k]>TOL[l.n]&&e>=hwAt(S.g,0)+.1)carve((k?1:-1)*(e+.25),0,.4,.45,0)}
  const blob=(x,d,r,k)=>{c.beginPath();for(let a=0;a<=9;a++){const t=a/9*TAU,m=r*(.75+.5*rnd(k+(a%9)));a?c.lineTo(X(x+Math.cos(t)*m*1.5),Y(d+Math.sin(t)*m)):c.moveTo(X(x+m*1.5),Y(d))}c.fillStyle='#17110c';c.fill();c.lineWidth=Math.max(.8,.05*s);c.strokeStyle='rgba(98,66,38,.9)';c.stroke()};
  if(l.slag>.1)for(const k of[-1,1])blob(k*(hwAt(S.g,l.top)-.3),l.top-.05,.13+.2*l.slag,k*7+30);
  if(l.crust&&!last)for(const k of[-.7,.1,.75])blob(k*hwAt(S.g,l.top),l.top-l.cr*.35,.1+.12*l.crust,k*40+60);
  if(l.crust&&last){const t=topLine(S,l);c.beginPath();t.forEach((q,k)=>k?c.lineTo(X(q[0]),Y(q[1]-.1)):c.moveTo(X(q[0]),Y(q[1]-.1)));c.lineWidth=.32*s;c.lineCap='round';c.strokeStyle='#1c1a1b';c.stroke()}
  if(q.por>.35)for(let k=0;k<3+q.por*5;k++){const r=.1+.17*rnd(k+i*9),d=mix(l.top+.25,Math.min(bt,WT)-.1,rnd(k+i*13+4)),x=(rnd(k+i*17+8)-.5)*1.4*hwAt(S.g,d);c.fillStyle=l.hot?'#7a2a08':'#0b0c0e';c.beginPath();c.arc(X(x),Y(d),r*s,0,TAU);c.fill();if(!l.hot){c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.7;c.beginPath();c.arc(X(x),Y(d),r*s,.4,2);c.stroke()}}});
 c.restore()}
// ---------- live, at the arc
let ui=null,lc=null,btn=null,cap=null,want=false,lt=0,SM=null,cost=0;try{want=localStorage.getItem('wh_cut')==='1'}catch(e){}
const sm=(a,b,k)=>{for(const n in b)if(Array.isArray(b[n]))b[n]=b[n].map((v,i)=>a[n]?mix(a[n][i],v,k):v);else if(typeof b[n]==='number'&&typeof a[n]==='number')b[n]=mix(a[n],b[n],k);return b};
function liveQ(name){const r=RUNROD.RR,G=W().G;if(name==='root'){const x=B().calc({e:r.k*RUNROD.dig(),bal:r.bal||0,lng:r.lng||0,air:r.air||0,c:Math.abs(W().phAt(G.side,G.u))*6/Math.PI,over:0,err:0,v:r.pace});
  return{pen:x.pen+(r.kh>2?(r.kh-2)*1.6:0),ip:x.ip,lf:[x.lf0,x.lf1],uc:[0,0],tr:0,w:x.w,hb:x.hb,por:x.por,drip:r.sag||0}}
 const v=name!=='hot'&&r.wv;return{e:r.k,lng:r.lng||0,air:r.air||0,s0:v?v.s0:Math.max(0,r.bal-.62)*2.2,s1:v?v.s1:Math.max(0,-r.bal-.62)*2.2,h:(v?v.h:Math.pow(Math.max(.1,r.k),.8))*(1+.35*(r.sag||0)),off:0,wd:name==='hot'?1-.36*r.rope+.32*r.wet:1,rp:r.rope-r.wet}}
const welding=()=>{const w=W();return!!(w&&w.G.gm&&PLAY.tool&&PASS.includes(w.pass().name)&&['strike','lift','weld'].includes(w.G.ph)&&window.RUNROD&&RUNROD.active())};
function word(q,n){if(q.por>.5)return['Long arc: gas','#ff8a6a'];if(n==='root'){if(q.ip>.5)return['Not burning in','#ff8a6a'];if(q.lf[0]>.5||q.lf[1]>.5)return['One side cold','#ff8a6a'];if(q.pen>2.9)return['Too deep','#ff8a6a'];if(q.pen<.1)return['Shallow','#ffd27a'];return['Burning in','#8fe6a6']}
 if(q.s0>TOL[n]||q.s1>TOL[n])return['Short of the wall','#ff8a6a'];if(q.e<.6)return['Shallow','#ffd27a'];if(q.e>1.6)return['Too deep','#ff8a6a'];return['Burning in','#8fe6a6']}
function live(dt){const on_=welding()&&!on,k=on_?(want?2:1):0;if(ui._k!==k){ui._k=k;ui.style.display=k?'block':'none';ui.classList.toggle('open',k===2);btn.textContent='Inside';SM=null;lt=0}
 if(k!==2)return;lt-=dt;if(lt>0)return;lt=1/15;const t0=performance.now(),G=W().G,n=W().pass().name,arc=W().arcOn(),C=lc.getContext('2d'),w=lc.width,h=lc.height,s=w/12.5;C.clearRect(0,0,w,h);
 const ph=W().phAt(G.side,G.u);let q=null;if(arc){q=liveQ(n);SM=SM&&SM.n===n?{n,q:sm(SM.q,q,.4)}:{n,q};q=SM.q}else SM=null;
 const S=section(ph,arc?{name:n,q}:{name:n,q:null});paint(C,S,s,w/2,h*.36,{wide:6.4});
 if(arc){const l=S.L[S.L.length-1],x=w/2+cl((window.RUNROD.RR.off||0)*1000,-4,4)*s,y=h*.36+(l?(l.top-l.cr):3)*s,g=C.createRadialGradient(x,y,0,x,y,2.6*s);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.35,'rgba(190,220,255,.5)');g.addColorStop(1,'rgba(150,190,255,0)');C.fillStyle=g;C.fillRect(0,0,w,h);const a=(.5+2.2*(q.lng||0))*s;C.fillStyle='#b9aea0';C.fillRect(x-1.75*s,0,3.5*s,Math.max(0,y-a));C.fillStyle='#6b6f75';C.fillRect(x-1.2*s,0,2.4*s,Math.max(0,y-a+.1*s));
  const jm=PLAY.level&&PLAY.level()==='journeyman',m=jm?['','']:word(q,n);if(cap._t!==m[0]){cap._t=m[0];cap.textContent=m[0];cap.style.color=m[1]}}else if(cap._t!==''){cap._t='';cap.textContent=''}
 cost=mix(cost,performance.now()-t0,.1)}
// ---------- the full look
let el=null,fc=null,rc=null,lab=null,txt=null,fl=null,title=null,on=false,ph=.8,tp=.8,pid=null,px=0,py=0,ring=false,key='',marks=null,wait=0;const seen={};
const clock=p=>{const c=Math.round((((p/TAU)*12)%12+12)%12);return c||12};
function open(n){if(on||!el||PLAY.tool)return false;on=true;ph=tp=.8;key='';title.textContent=n?`Inside: ${NAME[n].toLowerCase()}`:'Inside the weld';fl.style.display=window.LOOKIN&&LOOKIN.ready()?'':'none';const last=PASS.filter(k=>job(k)).pop();fl.parentNode.classList.toggle('two',fl.style.display==='');
 const les=el.querySelector('.l');les.textContent=n&&window.LESSONS&&PLAY.lessons&&PLAY.lessons()?LESSONS.why(n):'';
 /* on Apprentice the ring shows where to look */marks=null;if(!(PLAY.level&&PLAY.level()==='journeyman')){marks=[];for(let i=0;i<96;i++){const p=i/96*TAU;marks.push(wrong(section(p)).length>0)}/* the film wants about half an inch of it before it counts */marks=marks.map((m,i)=>m&&(marks[(i+1)%96]||marks[(i+95)%96]));/* and it opens on the worst of it */let best=0,at=-1;for(let i=0;i<96;i++){let n=0;while(n<96&&marks[(i+n)%96])n++;if(n>best){best=n;at=i}}if(at>=0&&best<96)ph=tp=(at+best/2)/96*TAU}
 el.style.display='block';document.body.classList.add('cton');size();draw();return!!last}
function close(){if(!on)return;on=false;pid=null;el.style.display='none';document.body.classList.remove('cton')}
function size(){const d=Math.min(2.5,devicePixelRatio||1);for(const c of[fc,rc]){const r=c.getBoundingClientRect();c.width=Math.round(r.width*d);c.height=Math.round(r.height*d)}key=''}
function draw(){const k=ph.toFixed(3)+fc.width;if(k===key)return;key=k;const S=section(ph),C=fc.getContext('2d'),w=fc.width,h=fc.height,s=Math.min(w/15.5,h/13.5),y0=h*.5-WT*s*.42;C.clearRect(0,0,w,h);paint(C,S,s,w/2,y0,{wide:w/s/2+1});
 // the names, out on the pipe beside each pass
 const f=Math.max(11,s*.62);C.font=`800 ${f}px system-ui,sans-serif`;C.textBaseline='middle';S.L.forEach((l,i)=>{const b=l.n==='root'?WT-.7:S.L[i-1].top,d=(l.top+b)/2-(l.n==='cap'?.35:0),x=w/2+(hwAt(S.g,d)-.5)*s,y=y0+d*s,lx=w-C.measureText(NAME[l.n]).width-.5*s,ly=y0+[5.5,3.75,2.05,.55][PASS.indexOf(l.n)]*s;C.strokeStyle='rgba(20,22,26,.8)';C.lineWidth=Math.max(1,s*.05);C.beginPath();C.moveTo(x,y);C.lineTo(lx-.25*s,ly);C.stroke();C.fillStyle='#14161a';C.beginPath();C.arc(x,y,s*.11,0,TAU);C.fill();C.fillText(NAME[l.n],lx,ly)});
 C.fillStyle='rgba(242,239,232,.55)';C.font=`600 ${f*.9}px system-ui,sans-serif`;C.textAlign='center';C.fillText('outside of the pipe',w/2,y0-2.2*s);C.fillText('inside',w/2,y0+(WT+2.9)*s);C.textAlign='left';
 // the ring: where you are round the pipe
 const r=rc.getContext('2d'),R=rc.width/2,a=p=>p-Math.PI/2;r.clearRect(0,0,rc.width,rc.height);r.lineCap='butt';r.lineWidth=R*.16;for(let i=0;i<96;i++){r.beginPath();r.arc(R,R,R*.74,a(i/96*TAU),a((i+1.08)/96*TAU));r.strokeStyle=marks&&marks[i]?'#ff7a5c':'#8b9097';r.stroke()}
 r.beginPath();r.arc(R+Math.sin(ph)*R*.74,R-Math.cos(ph)*R*.74,R*.15,0,TAU);r.fillStyle='#ffb13b';r.fill();r.lineWidth=R*.04;r.strokeStyle='#170800';r.stroke();r.fillStyle='#f2efe8';r.font=`800 ${R*.3}px system-ui,sans-serif`;r.textAlign='center';r.textBaseline='middle';r.fillText(clock(ph),R,R*.94);r.font=`600 ${R*.17}px system-ui,sans-serif`;r.fillText("o'clock",R,R*1.2);
 const jm=PLAY.level&&PLAY.level()==='journeyman',bad=wrong(S),ls=S.L[S.L.length-1];txt.innerHTML='';if(!S.L.length)txt.textContent='';else if(jm)txt.textContent='';else if(bad.length)for(const b of bad.slice(0,2)){const d=document.createElement('div');d.textContent=b;d.style.color='#ffab96';txt.appendChild(d)}
 else{txt.textContent=ls.n==='root'?'Burned through, tied in both sides':'Tied in both sides and into the pass below';txt.style.color='#a9ecb9'}}
function build(){const css=document.createElement('style');css.textContent=`body.cton>:not(#ctE):not(canvas):not(:has(canvas)){visibility:hidden!important}
#ctL{position:fixed;z-index:4;right:max(12px,calc(env(safe-area-inset-right) + 8px));bottom:max(26px,calc(env(safe-area-inset-bottom) + 18px));display:none;touch-action:none;user-select:none;-webkit-user-select:none}
#ctL button{display:block;margin-left:auto;height:38px;padding:0 14px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:rgba(14,16,18,.7);color:#f2efe8;font:800 13px/1 system-ui,sans-serif}#ctL.open button{display:none}#ctL .p{display:none;position:relative;width:140px;border-radius:16px;border:2px solid rgba(255,255,255,.28);background:#101216;overflow:hidden}
#ctL.open .p{display:block}#ctL .p:after{content:'\\00d7';position:absolute;right:7px;top:2px;font:800 18px/1 system-ui,sans-serif;color:rgba(242,239,232,.75)}#ctL canvas{display:block;width:136px;height:121px}#ctL .w{height:20px;text-align:center;font:800 12px/16px system-ui,sans-serif}
#ctE{position:fixed;inset:0;z-index:30;display:none;touch-action:none;background:radial-gradient(ellipse at 50% 38%,#24272d 0%,#0d0e11 75%);color:#f2efe8;user-select:none;-webkit-user-select:none}
#ctE .t{position:absolute;left:0;right:0;top:max(18px,env(safe-area-inset-top));text-align:center;font:800 22px/1.2 system-ui,sans-serif}#ctE .l{position:absolute;left:22px;right:22px;top:calc(max(18px,env(safe-area-inset-top)) + 36px);text-align:center;font:600 16px/1.35 system-ui,sans-serif;color:#ffd9a0}#ctE .f{position:absolute;left:0;top:15%;width:100%;height:41%}
#ctE .x{position:absolute;left:20px;right:20px;top:57.5%;min-height:44px;text-align:center;font:700 17px/1.3 system-ui,sans-serif}#ctE .r{position:absolute;left:50%;top:64.5%;transform:translateX(-50%);width:min(40vw,18vh);height:min(40vw,18vh)}
#ctE .h{position:absolute;left:0;right:0;top:84%;text-align:center;font:600 14px/1.3 system-ui,sans-serif;color:rgba(242,239,232,.65)}#ctE .b{position:absolute;left:0;right:0;bottom:max(20px,env(safe-area-inset-bottom));display:flex;gap:12px;justify-content:center}
#ctE button{height:50px;padding:0 26px;border:0;border-radius:14px;font:800 16px/1 system-ui,sans-serif;background:#ffb13b;color:#170800}#ctE button.fl{background:rgba(14,16,18,.85);color:#f2efe8;border:2px solid rgba(255,177,59,.8)}
@media (orientation:landscape){#ctE .t{right:38%}#ctE .l{right:40%}#ctE .f{top:24%;width:62%;height:70%}#ctE .x{left:62%;top:16%;right:14px}#ctE .r{left:80%;top:34%;width:30vh;height:30vh}#ctE .h{left:60%;top:68%}#ctE .b{left:60%}}`;document.head.appendChild(css);
 ui=document.createElement('div');ui.id='ctL';ui.innerHTML='<div class="p"><canvas></canvas><div class="w"></div></div><button>Inside</button>';document.body.appendChild(ui);lc=ui.querySelector('canvas');lc.width=288;lc.height=256;cap=ui.querySelector('.w');btn=ui.querySelector('button');
 const tog=e=>{e.preventDefault();e.stopPropagation();want=!want;try{localStorage.setItem('wh_cut',want?'1':'0')}catch(_){}ui._k=-1};ui.addEventListener('pointerdown',tog);for(const k of['pointermove','pointerup','pointercancel','click'])ui.addEventListener(k,e=>e.stopPropagation());
 el=document.createElement('div');el.id='ctE';el.innerHTML='<div class="t"></div><div class="l"></div><canvas class="f"></canvas><div class="x"></div><canvas class="r"></canvas><div class="h">Drag to go round the pipe</div><div class="b"><button class="fl">Flashlight</button><button class="dn">Done</button></div>';document.body.appendChild(el);
 const $=q=>el.querySelector(q);title=$('.t');fc=$('.f');rc=$('.r');txt=$('.x');fl=$('.fl');
 const turn=e=>{const r=rc.getBoundingClientRect(),a=Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2));let d=a-tp;d=Math.atan2(Math.sin(d),Math.cos(d));tp+=d};
 el.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target.tagName==='BUTTON')return;pid=e.pointerId;px=e.clientX;py=e.clientY;ring=e.target===rc;if(ring)turn(e);try{el.setPointerCapture(pid)}catch(_){}});
 el.addEventListener('pointermove',e=>{e.stopPropagation();if(e.pointerId!==pid)return;if(ring)turn(e);else tp+=((e.clientX-px)/innerWidth+(e.clientY-py)/innerHeight)*Math.PI;px=e.clientX;py=e.clientY});
 for(const k of['pointerup','pointercancel'])el.addEventListener(k,e=>{e.stopPropagation();if(e.pointerId===pid)pid=null});
 $('.dn').addEventListener('click',e=>{e.stopPropagation();close()});fl.addEventListener('click',e=>{e.stopPropagation();close();LOOKIN.open()});addEventListener('resize',()=>on&&size());STEPS.push(step)}
// weld mode: it opens by itself once a pass is in (Shad: "a quick look after each pass"), never for a bot
const bot=()=>{const r=window.RUNROD&&RUNROD.RR.bot;return r!=null&&r!=='off'&&!window.CUT_AUTO};
function step(dt){dt=dt||0;live(dt);if(on){const d=tp-ph;ph+=d*(1-Math.exp(-dt*12));if(Math.abs(tp-ph)<.0005)ph=tp;draw();return}
 if(window.MODE!=='weld'||bot())return;const n=PASS.find(k=>job(k)&&!job(k).skipped&&!seen[k]);if(!n){wait=0;return}
 if(PLAY.tool||PLAY.state.busy||PLAY.paused||window.AMPS&&AMPS.on()||window.LOOKIN&&LOOKIN.on()){wait=0;return}wait+=dt;if(wait>1.6){seen[n]=true;wait=0;open(n)}}
const st=PLAY.start;PLAY.start=function(){st();try{build()}catch(e){console.error('cutaway',e)}};
window.CUTAWAY={geo:{WT,DEEP,hwAt,ends},at:(n,p)=>{const l=section(p).L.find(x=>x.n===n);return l?{q:l.q,s:l.s,slag:l.slag}:null},TOL,on:()=>on,ph:()=>ph,open,close,section,wrong,go:p=>{ph=tp=p;key=''},set:v=>{want=!!v;if(ui)ui._k=-1},cost:()=>cost,seen};
})();
