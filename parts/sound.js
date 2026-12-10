'use strict';
// parts/sound.js: the site's sound (real recordings, CC0 / CC-BY, see parts/snd/CREDITS.txt), and a slow first-person walk for the clip.
// Live page: nothing plays until the first tap (iPhone needs a user gesture). Each machine is a looped recording on a PannerNode at
// its place on the site; the listener rides the camera. The arc follows the scene's own cycle (arcOn=(t%9)<7.2, same as step()),
// the welder engine on the truck revs up on each strike and drops back to idle after the arc goes out, boots squeak when the camera walks.
// ?walk=T0 : the camera walks from the truck past the crew to the hoarding door, starting at scene time T0 (concepts/site/clip.py uses it).
// window.SITE_SOUND.spec() hands the same sources, levels and timing to clip.py, so the clip's offline mix and the live page agree.
(function(){
const Q=new URLSearchParams(location.search),SND='parts/snd/';
const WALK0=Q.has('walk')?+(Q.get('walk')||0):null;
const ARC_P=9,ARC_ON=7.2;// the arc cycle in step(): on for 7.2 s, 1.8 s to change rods
const REV={up:.7,hold:.5,down:1.3,idle:.72,high:1};// engine speed (playback rate): rev up on strike, auto-idle shortly after the arc goes out
const STEP_LEN=.62;// metres per step in winter boots on packed snow

// ---------- the walk: truck door, round past the crew at the sling, up the lane, into the hoarding door, look in at Griff
const PATH=[[6.2,-4.8],[5.3,-7.2],[3.6,-9.9],[2.9,-8.6],[3.1,-5.5],[3.55,-2.8],[3.65,-.6],[2.75,1.2]];
const W_START=.5,W_END=17.4,ACC=1.3;// walking from 0.8 s to 16.6 s of the clip, then standing in the doorway
const LOOKS=[// [walk time, look-at point]: the crew at the sling, the spotter, ahead up the lane, the door, Griff at the joint
 [0,[2.4,1.3,-12.5]],[3,[2.0,1.3,-11.5]],[5.5,[1.55,1.5,-8.2]],[8.2,[3.0,1.35,-1.0]],[12,[2.0,1.2,1.0]],[15.2,[-.5,.85,-.15]],[99,[-.5,.85,-.15]]];
function cr(p0,p1,p2,p3,u){const u2=u*u,u3=u2*u;return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u2+(-p0+3*p1-3*p2+p3)*u3)}
const PTS=(()=>{const out=[],P=PATH,n=P.length;for(let i=0;i<n-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n-1,i+2)];
 for(let k=0;k<40;k++){const u=k/40;out.push([cr(a[0],b[0],c[0],d[0],u),cr(a[1],b[1],c[1],d[1],u)])}}out.push(P[n-1].slice());
 let s=0;out[0][2]=0;for(let i=1;i<out.length;i++){s+=Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]);out[i][2]=s}return out})();
const LEN=PTS[PTS.length-1][2],VMAX=LEN/(W_END-W_START-ACC);
function distAt(w){const T=W_END-W_START,x=w-W_START;if(x<=0)return 0;if(x>=T)return LEN;// trapezoid speed: ease in, steady, ease out
 if(x<ACC)return VMAX*x*x/(2*ACC);if(x>T-ACC){const y=T-x;return LEN-VMAX*y*y/(2*ACC)}return VMAX*(x-ACC/2)}
function at(s){let lo=0,hi=PTS.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(PTS[m][2]<s)lo=m;else hi=m}const a=PTS[lo],b=PTS[hi],f=(s-a[2])/Math.max(1e-6,b[2]-a[2]);
 return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,b[0]-a[0],b[1]-a[1]]}
const sstep=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function walkSample(w){const s=distAt(w),p=at(s),v=(distAt(w+.02)-distAt(w-.02))/.04,gait=Math.min(1,v/VMAX);
 const ph=s/STEP_LEN,fl=Math.hypot(p[2],p[3])||1,rx=-p[3]/fl,rz=p[2]/fl;// right of the walking direction
 const bob=-.032*gait*(1-Math.cos(2*Math.PI*ph))/2+.004*Math.sin(w*1.9)*(1-gait);// dip at each heel strike; breathing when standing
 const sway=.018*gait*Math.sin(Math.PI*ph);
 let i=0;while(i<LOOKS.length-2&&LOOKS[i+1][0]<=w)i++;const[a,la]=LOOKS[i],[b,lb]=LOOKS[i+1],f=sstep((w-a)/(b-a));
 const look=[0,1,2].map(k=>la[k]+(lb[k]-la[k])*f);look[0]+=sway*.6*rx;look[2]+=sway*.6*rz;look[1]+=bob*.4;
 return{p:[p[0]+sway*rx,1.66+bob,p[1]+sway*rz],look,s,v}}
const STEPS_AT=(()=>{const out=[];let n=1;for(let w=0;w<W_END+.5;w+=.002){if(distAt(w)>=n*STEP_LEN){out.push(+w.toFixed(3));n++}}out.push(W_END+.12);return out})();// heel strikes, plus the closing step
const _d=new THREE.Vector3();
function walkCam(t){const r=walkSample(t-WALK0);cam.position.set(...r.p);cam.lookAt(...r.look);
 // eyes adjusting: stop down as you come up to the lit doorway and look in
 cam.getWorldDirection(_d);const dx=1.45-r.p[0],dz=.65-r.p[2],dd=Math.hypot(dx,dz)||1,face=sstep(((_d.x*dx+_d.z*dz)/dd-.5)/.4);
 if(typeof fin!=='undefined'&&fin)fin.uniforms.exp.value=1-.42*sstep((4.5-dd)/3)*face}
if(WALK0!=null){// move the camera before the crew step (they turn their heads to look at it): ride on the snow step, which runs right after camFor()
 const prev=PARTS.stepSnow;PARTS.stepSnow=function(dt,t){walkCam(t);return(prev||stepSnow)(dt,t)}}

// ---------- the sources: where they are, how loud (dB at 1 m), what they play
function src(){const rg=(x,y,z)=>RIG?RIG.localToWorld(V(x,y,z)).toArray():[8,1.4,-3.5];
 return{
 arc:{file:'arc_6010.mp3',pos:[-.05,.8,0],db:96,loop:1,tarp:1},// 6010 root at the joint, inside the hoarding
 strike:{file:'arc_strike.mp3',pos:[-.05,.8,0],db:95,tarp:1},
 welder:{file:'welder_engine.mp3',pos:rg(1.1,1.5,-.6),db:89,loop:1,rev:1},// engine-drive welder in the truck box
 truck:{file:'truck_idle.mp3',pos:rg(6.0,.9,0),db:78,loop:1},// the one-ton idling all shift
 genset:{file:'genset.mp3',pos:[-6.4,1,-5],db:86,loop:1},// light tower diesel
 sideboom:{file:'sideboom_idle.mp3',pos:[-3.9,1.6,-8.3],db:86,loop:1,rate:.86},
 grinder:{file:'grinder.mp3',pos:[-1,1,-31],db:101,every:[24,9],far:1},// the hot pass crew down the line, now and then
 beeper:{file:'backup_beeper.mp3',pos:[6,2,-95],db:104,every:[31,5],far:1},
 radio:{file:'radio.mp3',pos:[2.3,1.35,-1.5],db:68,every:[27,2]},// on the helper's chest
 wind:{file:'wind.mp3',db:62,loop:1,bed:1},
 boots:{file:'boots.mp3',db:72,bed:1,grains:1}}}
const ARC_OFF_DB=-7,ARC_LP=[4000,9000];// through the tarp walls (the door side is open)
function arcOpen(p){// 0..1: how much of a straight line from the arc to you goes out through the rolled-up door (side wall x=1.45, z -0.3..1.6)
 if(p[0]<=1.45)return 1;const A=[-.05,.8,0],zc=A[2]+(p[2]-A[2])*(1.45-A[0])/(p[0]-A[0]);return sstep((zc+.3)/.35)*sstep((1.6-zc)/.35)}
function arcState(t){if(window.ARC_OFF)return{on:false,since:9};const c=t%ARC_P;return{on:c<ARC_ON,since:c<ARC_ON?c:c-ARC_ON}}
function rpm(t){// welder engine speed at scene time t: high from just after a strike, down to idle after the arc goes out
 if(window.ARC_OFF)return REV.idle;const c=t%ARC_P;if(c<ARC_ON)return REV.idle+(REV.high-REV.idle)*sstep(c/REV.up);
 const x=c-ARC_ON-REV.hold;return x<0?REV.high:REV.high-(REV.high-REV.idle)*sstep(x/REV.down)}
window.SITE_SOUND={spec:()=>({src:src(),arcP:ARC_P,arcOn:ARC_ON,rev:REV,arcOffDb:ARC_OFF_DB,arcLp:ARC_LP,stepLen:STEP_LEN,
 walk:WALK0==null?null:{T0:WALK0,steps:STEPS_AT,end:W_END,len:LEN}}),rpm,walkSample,arcOpen};

// ---------- live mix (WebAudio). Nothing runs in capture mode.
if(Q.has('cap'))return;
const L={ctx:null,buf:{},nodes:{},last:null,arc:false,travel:0,next:{}};window.SITE_SOUND.live=L;
const dbg=db=>Math.pow(10,(db-100)/20);
function unlock(){if(L.ctx){if(L.ctx.state!=='running')L.ctx.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const c=L.ctx=new AC();c.resume();
 const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0);// iOS: play something inside the gesture
 const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;comp.attack.value=.004;comp.release.value=.25;
 L.master=c.createGain();L.master.gain.value=12*(L.vol==null?1:L.vol);L.master.connect(comp);comp.connect(c.destination);
 const S=src();L.S=S;hint&&hint.remove();
 // the looping beds first (what you hear right away), the one-off sounds a few seconds later so they don't compete with play starting
 const get=([k,o])=>fetch(SND+o.file).then(r=>r.arrayBuffer()).then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>{L.buf[k]=b;if(o.loop)loop(k,o)}).catch(e=>console.warn('sound',k,e));
 const all=Object.entries(S);all.filter(e=>e[1].loop).forEach(get);setTimeout(()=>all.filter(e=>!e[1].loop).forEach(get),4000)}
function chain(o){const c=L.ctx,g=c.createGain();g.gain.value=o.loop&&!o.bed?dbg(o.db):1;let out=g;
 if(o.tarp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=ARC_LP[0];g.connect(f);out=f;o.lp=f}
 if(o.far){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=3500;out.connect(f);out=f}
 if(o.bed){out.connect(L.master)}else{const p=c.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=1;p.rolloffFactor=1;p.maxDistance=1e4;
  if(p.positionX){p.positionX.value=o.pos[0];p.positionY.value=o.pos[1];p.positionZ.value=o.pos[2]}else p.setPosition(...o.pos);out.connect(p);p.connect(L.master)}
 return g}
function loop(k,o){const c=L.ctx,s=c.createBufferSource();s.buffer=L.buf[k];s.loop=true;s.playbackRate.value=o.rate||1;const g=chain(o);s.connect(g);
 s.start(0,Math.random()*L.buf[k].duration);L.nodes[k]={s,g,o};if(k==='arc')g.gain.value=0;if(k==='wind')g.gain.value=dbg(o.db)}
function shot(k,rate=1,db){const b=L.buf[k];if(!b)return;const o=L.S[k],c=L.ctx,s=c.createBufferSource();s.buffer=b;s.playbackRate.value=rate;const g=chain(o);
 g.gain.value=dbg(db??o.db);s.connect(g);s.start(0);return{s,g}}
// a tool in your hands (play page): one looped recording you start, stop, and bend (rate = motor speed, level in dB at 1 m)
window.SITE_SOUND.tool=function(file,on,rate=1,db=90,pos){const c=L.ctx;if(!c||c.state!=='running')return;let n=L.nodes['tool:'+file];
 if(!n){const k='tool:'+file;if(!L.buf[k]){if(!L.want)L.want={};if(!L.want[k]){L.want[k]=1;fetch(SND+file).then(r=>r.arrayBuffer()).then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>L.buf[k]=b).catch(e=>console.warn('sound',k,e))}return}
  const s=c.createBufferSource(),g=c.createGain(),p=c.createPanner();s.buffer=L.buf[k];s.loop=true;g.gain.value=0;p.panningModel='equalpower';p.refDistance=1;
  s.connect(g);g.connect(p);p.connect(L.master);s.start(0);n=L.nodes[k]={s,g,p}}
 const now=c.currentTime;if(pos){if(n.p.positionX){n.p.positionX.value=pos.x;n.p.positionY.value=pos.y;n.p.positionZ.value=pos.z}else n.p.setPosition(pos.x,pos.y,pos.z)}
 n.s.playbackRate.setTargetAtTime(rate,now,.08);n.g.gain.setTargetAtTime(on?dbg(db):0,now,on?.04:.12)};
function grain(t){// one boot squeak: the boot file is several single steps, 0.6 s apart
 const b=L.buf.boots;if(!b)return;const n=Math.max(1,Math.floor(b.duration/.6)),i=Math.floor(Math.random()*n),c=L.ctx,s=c.createBufferSource(),g=c.createGain();
 s.buffer=b;s.playbackRate.value=.94+Math.random()*.12;g.gain.value=dbg(L.S.boots.db+(Math.random()*4-2));s.connect(g);g.connect(L.master);s.start(0,i*.6,.55)}
// a small "tap for sound" note; it goes away once sound starts
let hint=null;
addEventListener('DOMContentLoaded',()=>{if(window.PLAY)return;// the game's Play button is the tap that starts the sound
 hint=document.createElement('div');hint.textContent='Tap for sound';
 hint.style.cssText=(window.PLAY?'position:fixed;z-index:4;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top));':'position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));')+'font:600 12px system-ui,sans-serif;color:rgba(242,239,232,.7);background:rgba(12,14,18,.55);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:7px 11px;pointer-events:none';
 document.body.appendChild(hint)});
for(const ev of['touchend','click','pointerdown','keydown'])addEventListener(ev,unlock,{passive:true});
SITE_SOUND.setVol=v=>{L.vol=v;if(L.master)L.master.gain.value=12*v};// the settings menu's sound switch
const fw=new THREE.Vector3(),up=new THREE.Vector3();
STEPS.push((dt,t)=>{const c=L.ctx;if(!c||c.state!=='running'||!L.S)return;const now=c.currentTime,lis=c.listener,p=cam.position;
 cam.getWorldDirection(fw);up.set(0,1,0).applyQuaternion(cam.quaternion);
 if(lis.positionX){lis.positionX.setTargetAtTime(p.x,now,.02);lis.positionY.setTargetAtTime(p.y,now,.02);lis.positionZ.setTargetAtTime(p.z,now,.02);
  lis.forwardX.value=fw.x;lis.forwardY.value=fw.y;lis.forwardZ.value=fw.z;lis.upX.value=up.x;lis.upY.value=up.y;lis.upZ.value=up.z}
 else{lis.setPosition(p.x,p.y,p.z);lis.setOrientation(fw.x,fw.y,fw.z,up.x,up.y,up.z)}
 // the arc: crackle while it burns, a snap on each strike; muffled by the tarps unless you're at the door
 const a=arcState(t),open=window.SHACK?arcOpen(p.toArray()):1,// out in the open (no shack) nothing muffles it
 N=L.nodes,thru=ARC_OFF_DB*(1-open),lpf=ARC_LP[0]+(ARC_LP[1]-ARC_LP[0])*open;
 if(N.arc){const o=N.arc.o,lvl=a.on?dbg(o.db+thru):0;N.arc.g.gain.setTargetAtTime(lvl,now,a.on?.015:.05);o.lp.frequency.setTargetAtTime(lpf,now,.1)}
 if(a.on&&!L.arc){const sh=shot('strike',1,L.S.strike.db+thru);if(sh&&L.S.strike.lp)L.S.strike.lp.frequency.value=lpf}
 L.arc=a.on;
 // the welder engine follows the arc: rate and a little more level when it's revved
 if(N.welder){const r=rpm(t);N.welder.s.playbackRate.setTargetAtTime(r,now,.12);N.welder.g.gain.setTargetAtTime(dbg(N.welder.o.db+(r-REV.idle)/(REV.high-REV.idle)*4-3),now,.12)}
 // wind gusts
 if(N.wind)N.wind.g.gain.setTargetAtTime(dbg(N.wind.o.db+4*Math.sin(t*.23)+2.5*Math.sin(t*.61+1)),now,.4);
 // now-and-then sounds: grinder down the line, a backup beeper far off, the helper's radio
 for(const k of['grinder','beeper','radio']){const o=L.S[k];if(L.next[k]==null)L.next[k]=t+o.every[0]*(.3+Math.random()*.7);
  if(t>=L.next[k]){shot(k);L.next[k]=t+o.every[0]*(.7+Math.random()*.6)}}
 // boots: a squeak every step's worth of camera travel (a view switch is a jump, not a walk)
 const fp=window.PLAY&&PLAY.feet?PLAY.feet():p;
 if(L.last){const d=Math.hypot(fp.x-L.last.x,fp.z-L.last.z);if(d<.5){L.travel+=d;if(L.travel>=STEP_LEN){L.travel-=STEP_LEN;grain(t)}}else L.travel=0}
 L.last=(L.last||new THREE.Vector3()).copy(fp)});
})();
