'use strict';
// play/arcsound.js: the sound of your own arc in the pipe, following the weld. Version 7 (Shad 15 Dec on clip 6: "sizzling eggs").
// An arc makes sound when its power changes: metal bridges the rod to the puddle and the arc dies, the bridge lets go and it relights with a
// bang. So this is built from those bangs, needles well under a millisecond long and very uneven, over a thin hiss, with next to nothing
// round 2 kHz. Tuned until it measured like a real 12 inch downhill root (tests/arc_texture.py has the ruler and the numbers): about 85 hard hits a
// second standing 4 times over the background. All made in code, nothing recorded.
// Four arcs are made ahead and blended by what your hand's doing:
//  tight  a good short arc, riding the edges                     push 0..1  shoved in: more shorts, harder and drier, down in the pipe
//  lng    0..1 pulled long: loud, tearing, out in the open       chill 0..1 too cold: it stutters, drops out, duller
//  kh     the keyhole, mm: open, and the arc blows through and roars inside the pipe
//  stuck  the rod's frozen to the weld: no arc, the machine grunting into a dead short
// make(ctx,dest) builds it on any audio context, so the test clips are made with the very same sound: {set(p,t), pop(t,k), snap(t)}
(function(){
function rng(s){return()=>{s=s*16807%2147483647;return s/2147483647}}
const norm=(d,r)=>{let s=0;for(const v of d)s+=v*v;s=r/Math.sqrt(s/d.length||1);for(let i=0;i<d.length;i++)d[i]*=s};
// rate: tries at a hit a second. sp: how uneven. dec: ms a bang's tail lasts. ndl,nw: the needle's height and width. gap,thin: how long the arc's out
// before a bang (ms) and how far the hiss drops. clump: drips coming in bunches. drift,swell: the hand. hole,deep: the quiet spot (Hz, dB). low,lf: body
const BASE={rate:180,sp:.5,dec:.62,hiss:.63,fizz:.28,top:9600,low:.2,lf:330,clump:.39,drift:.1,gap:.7,thin:.15,ndl:1.46,nw:4,swell:.19,hole:2200,deep:5},
 KIND={tight:{},push:{rate:250,sp:.62,gap:1.5,thin:.5,hiss:.42,ndl:1.9,low:.34,lf:260,clump:.5},lng:{rate:85,sp:.75,dec:.9,hiss:1.15,fizz:.55,gap:.5,clump:.75,swell:.35,deep:4,low:.12},cold:{rate:60,sp:.85,gap:5.5,thin:.9,hiss:.4,top:6000,clump:1,swell:.4,dec:.8,low:.3,deep:5}};
function arc(d,sr,r,o){const N=d.length,g=()=>{let a=0;for(let i=0;i<6;i++)a+=r();return(a-3)*1.414},lv=new Float32Array(N).fill(1),lo=new Float32Array(N),T=N/sr;
 let a1=0,a2=0;const S=64,slow=new Float32Array(N/S+2|0),bun=new Float32Array(N/S+2|0),dt=S/sr,f1=Math.round(T*.7)/T*6.283,f2=Math.round(T*1.9)/T*6.283;
 for(let i=0;i<slow.length;i++){a1+=-a1*2.2*dt+g()*Math.sqrt(4.4*dt);a2+=-a2*38*dt+g()*Math.sqrt(76*dt);const w=Math.min(1,(slow.length-1-i)*dt/.25,i*dt/.25);
  slow[i]=Math.exp(o.drift*a1*w)*(1+o.swell*Math.sin(i*dt*f1)*Math.sin(i*dt*f2+1));bun[i]=Math.exp(o.clump*a2*w)}
 const hit=(p,amp,ms,f)=>{const n=ms*.001*sr,L=Math.min(n*9,N)|0,w=6.2832*f/sr,ph=r()*6.28;let ol=0;for(let i=0;i<L;i++){const x=r()*2-1;d[(p+i)%N]+=amp*Math.exp(-i/n)*Math.min(1,i/3+.4)*(x*.45+Math.sin(i*w+ph)*.35+(x-ol)*.45);ol=x}};
 const u=sr/44100;let p=0;while(p<N){const k=p/S|0;p+=Math.max(sr*.0012,-Math.log(1-r()*.9999)/(o.rate*bun[k])*sr)|0;if(p>=N)break;const a=Math.min(2.9,Math.exp(o.sp*g()))*slow[k],gap=o.gap*(.4+r()*r()*2.4)*.001*sr|0;
  for(let i=0;i<gap;i++)lv[(p+i)%N]=1-o.thin;hit(p,a*.2,.1,o.top*.5);const b=(p+gap)%N,w=Math.max(1,Math.round((1+(r()*o.nw|0))*u)),n=a*o.ndl*(r()<.5?-1:1);
  for(let i=0;i<w;i++){d[(b+i)%N]+=n;d[(b+w+i)%N]-=n*.8}hit(b,a,o.dec*(.5+r()*r()*1.9),o.top*(.55+.9*r()));
  const lf=6.283*o.lf*(.6+.8*r());for(let i=0,m=sr*.007|0;i<m;i++){const j=(b+i)%N,t=i/sr;lo[j]+=a*Math.exp(-t/.0016)*Math.sin(lf*t);lv[j]=Math.max(lv[j],1+.6*a*Math.exp(-t/.002))}}
 let l=0,e=1;for(let i=0;i<N;i++){const x=r()*2-1,s=slow[i/S|0];l+=(x-l)*.35;e+=(lv[i]-e)*.12;d[i]+=(x-l)*o.hiss*e*s+lo[i]*o.low+l*o.fizz*e*s}
 const w=6.2832*o.hole/sr,al=Math.sin(w)/1.1,A=Math.pow(10,-o.deep/40),a0=1+al/A,b0=(1+al*A)/a0,b1=-2*Math.cos(w)/a0,b2=(1-al*A)/a0,c2=(1-al/A)/a0;let x1=0,x2=0,y1=0,y2=0;
 for(let i=0;i<N;i++){const x=d[i],y=b0*x+b1*x1+b2*x2-b1*y1-c2*y2;x2=x1;x1=x;y2=y1;y1=y;d[i]=y}norm(d,.12);return d}
// the arc blowing through the hole and roaring down the pipe: rough, low, never steady
function roar(d,sr,r){let a=0,b=0,c=0,m=0,k=0;for(let i=0;i<d.length;i++){const x=r()*2-1;a+=(x-a)*.11;b+=(a-b)*.11;c+=(b-c)*.018;if(--k<=0){k=sr/(14+r()*46)|0;m=.35+r()*1.3}d[i]=(b-c)*(d._e=((d._e||1)+(m-(d._e||1))*.004))}norm(d,.2);return d}
// the pipe: the rings across a 12 inch pipe (about 620, 1030 and 1300 Hz) and the sound running to the open ends and back. Short and dark: it's a tube, not a church
function pipe(d,sr,r){const M=[[620,.07,1],[655,.06,.5],[1030,.05,.45],[1295,.04,.3],[410,.07,.6]];let l=0;for(let i=0;i<d.length;i++){const t=i/sr;let v=0;for(const m of M)v+=m[2]*Math.exp(-t/m[1])*Math.sin(6.283*m[0]*t);l+=((r()*2-1)-l)*.4;d[i]=v*.35+l*Math.exp(-t/.045)*.9}
 for(const[t,g]of[[.035,.45],[.071,.3],[.106,.16]]){const o=t*sr|0;for(let i=d.length-1;i>=o;i--)d[i]+=d[i-o]*g*.5}for(let i=0;i<d.length;i++)d[i]*=1-i/d.length;let s=0;for(const v of d)s+=v*v;s=1/Math.sqrt(s);for(let i=0;i<d.length;i++)d[i]*=s;return d}
const SEED={tight:21,push:33,lng:47,cold:59},LEN={tight:7.3,push:5.9,lng:5.1,cold:6.7};let BK=null;
// made once per sample rate, a piece at a time (bank(sr,true) does the next piece only), so a phone never hitches making it
function bank(sr,one){if(!BK||BK.sr!==sr)BK={sr,q:['tight','push','lng','cold','roar','pipe']};while(BK.q.length){const k=BK.q.shift();
  BK[k]=k==='roar'?roar(new Float32Array(sr*4.3|0),sr,rng(41)):k==='pipe'?pipe(new Float32Array(sr*.35|0),sr,rng(11)):arc(new Float32Array(sr*LEN[k]|0),sr,rng(SEED[k]),Object.assign({},BASE,KIND[k]));if(one)break}return BK}
// TUNE: how much of it you hear close and dry, off the pipe, and as a low push (picked by ear)
const TUNE={dry:1,tube:.75,body:1};
function make(c,dest,_,tune){const U=Object.assign({},TUNE,tune);const B=bank(c.sampleRate),buf=d=>{const b=c.createBuffer(1,d.length,c.sampleRate);b.getChannelData(0).set(d);return b},
  G=(v,to)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},F=(type,f,q,to,gain)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;if(gain!=null)b.gain.value=gain;b.connect(to);return b};
 const play=(b,to,rate=1)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0);return s};
 const out=G(1,dest),lp=F('lowpass',16000,.4,out),dry=G(U.dry,lp),gate=G(0,F('lowshelf',420,.7,dry,6*Math.log2(U.body))),cv=c.createConvolver();cv.normalize=false;cv.buffer=buf(B.pipe);const wet=G(.6*U.tube,out);cv.connect(F('lowpass',2400,.5,wet));const send=G(.3,cv);gate.connect(send);
 const kb={},src={},mix={};for(const k in KIND){kb[k]=buf(B[k]);mix[k]=G(k==='tight'?1:0,gate);src[k]=play(kb[k],mix[k])}
 const rb=buf(B.roar),jet=G(0,G(U.body,out)),jf=F('lowpass',900,.6,jet);play(rb,jf);play(rb,G(.6,jf),.71);
 // after the arc's out: the slag ticking as it cools
 const tail=G(0,out);play(kb.cold,F('highpass',3000,.5,G(.5,tail)),1.2);
 // a dead short: the machine's hum
 const hum=G(0,out),hl=F('lowpass',900,.8,hum);for(const[f,g]of[[120,.10],[240,.07],[361,.035],[121.3,.05]]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(G(g,hl));o.start(0)}
 const r=rng(77),to=(p,v,t,k)=>p.setTargetAtTime(v,t,k),cl=v=>Math.max(0,Math.min(1,v||0));let on=false,drop=0,lt=-1,w1=0;
 const one=(b,t,g0,tau,rate,off)=>{const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.setValueAtTime(g0,t);g.gain.exponentialRampToValueAtTime(.001,t+tau);s.playbackRate.value=rate;s.connect(g);g.connect(out);g.connect(cv);s.start(t,off,tau+.02)};
 return{out,set(p,t){const dt=lt<0?.05:Math.min(.2,t-lt);lt=t;const ch=cl(p.chill),lg=cl(p.lng),pu=cl(p.push)*(1-lg),kh=Math.max(0,Math.min(1.3,((p.kh||1.6)-1.5)/2.4)),a=!!p.on&&!p.stuck;
   if(drop>0)drop-=dt;else if(a&&r()<dt*9*ch*ch)drop=.04+r()*.16;w1+=(-w1*1.8*dt)+(r()-.5)*1.1*Math.sqrt(dt);/* the hand's never still */
   const on1=a&&!(drop>0),br=on1?(1+.5*w1-.2*ch)*(1+.55*lg):a?.06:0;to(gate.gain,br,t,a?.015:.012);
   const kc=Math.sqrt(ch*(1-lg)),kl=Math.sqrt(lg),kp=Math.sqrt(pu*(1-ch)),kt=Math.sqrt(Math.max(0,1-kc*kc-kl*kl-kp*kp));to(mix.cold.gain,kc,t,.06);to(mix.lng.gain,kl,t,.05);to(mix.push.gain,kp,t,.05);to(mix.tight.gain,kt,t,.06);
   for(const k in src)to(src[k].playbackRate,1+.05*w1-.06*ch+.05*lg,t,.1);
   to(tail.gain,a?0:p.stuck?0:on?.22:0,t,on&&!a?.01:.8);on=a;
   to(lp.frequency,15000-7500*ch,t,.08);to(send.gain,(.26+.5*kh+.22*pu)*(1-.75*lg),t,.1);to(jet.gain,on1?(.10+.95*kh*kh+.22*pu)*(1-.8*lg)*(1+.6*w1)*(1-.7*ch):0,t,.05);to(hum.gain,p.stuck?.9:0,t,p.stuck?.03:.05)},
  // a blob of spatter letting go, and the rod breaking loose
  pop(t,k=1){one(kb.push,t,3.2*k,.035,.7+r()*.5,r()*5);one(rb,t,1.2*k,.05,1.6,r()*3)},
  snap(t){one(kb.push,t,5,.05,.6,r()*5);one(rb,t,2.4,.07,1.8,r()*3)}}}
// the arc's level into the game's master (which is 12 at full volume): hard enough to bite, with a soft ceiling so a bang never clips flat and goes dull
function chain(c,master){const h=c.createGain(),w=c.createWaveShaper(),g=c.createGain(),n=2049,v=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*3,a=Math.abs(x);v[i]=Math.sign(x)*(a<.6?a:.6+.33*Math.tanh((a-.6)/.33))}w.curve=v;w.oversample='2x';g.gain.value=1.25/3;h.gain.value=1/12;g.connect(w);w.connect(h);h.connect(master);return g}
// live: made ahead a piece at a time once the phone's let sound start, so your first strike doesn't wait on it
let A=null;function live(){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running')return null;if(!A)A=make(c,chain(c,L.master));return A}
const W_=typeof window==='undefined'?{}:window;if(typeof window!=='undefined'&&!/[?&]cap/.test(location.search)){const tm=setInterval(()=>{const c=window.SITE_SOUND&&SITE_SOUND.live&&SITE_SOUND.live.ctx;if(!c)return;bank(c.sampleRate,true);if(!BK.q.length)clearInterval(tm)},700)}
W_.ARCSND={make,bank,chain,set(p){const a=live();if(a)a.set(p,a.out.context.currentTime)},pop(k){const a=A;if(a)a.pop(a.out.context.currentTime,k)},snap(){const a=A;if(a)a.snap(a.out.context.currentTime)}};
if(typeof module!=='undefined')module.exports=W_.ARCSND;
})();
