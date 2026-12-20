// play/nod.js: your head and hood. You nod your own hood down before you strike (PLAN, Head and hood: "Forget, and you flash yourself and see spots for a few seconds").
// Space on a PC, the HOOD button on a phone; the same again lifts it while the arc's out. Strike with it up: a white flash, your hood drops by
// reflex a moment later, and purple-green spots float where the arc was for about four seconds. Griff lets you know.
// Bots, the demo and the tests (?manual without &nod=1) nod by themselves, as before. NOD.force=true makes the bot strike as if it were you.
(function(){'use strict';
const Q=new URLSearchParams(location.search),MAN=Q.has('manual')&&Q.get('nod')!=='1',PC=!!(window.matchMedia&&matchMedia('(pointer:fine)').matches);
const LIVE=['strike','lift','weld'];
let bt=null,fl=null,sp=null,offT=0,sx=0,sy=0,hinted=0,hintRod=-1,shown='';
const N=window.NOD={down:false,flashes:0,ft:-1,force:false,
 own(){const r=window.RUNROD,W=window.WELD,w=window.__W;if(MAN||!r||!r.active||!r.active()||!w||!w.G.gm)return false;if(N.force)return true;
  const m=r.RR&&r.RR.bot||(w.G.bot!=null?(w.G.bot?'good':'slow'):null);if(m&&m!=='off')return false;if(window.MYROD&&MYROD.demoing&&MYROD.demoing())return false;return true},
 can(){const w=window.__W;return N.own()&&LIVE.includes(w.G.ph)&&!WELD.arcOn()},/* not while the arc's lit: you'd flash yourself */
 set(d){N.down=d},
 toggle(){if(N.can())N.set(!N.down)}};
function build(){const css=document.createElement('style');css.textContent=`
#ndB{position:fixed;z-index:4;left:calc(max(12px,calc(env(safe-area-inset-left) + 8px)) + 128px);bottom:max(26px,calc(env(safe-area-inset-bottom) + 18px));min-width:88px;height:58px;padding:0 10px;border-radius:16px;border:2px solid rgba(255,255,255,.3);background:rgba(14,16,18,.66);color:#f2efe8;font:800 11px/1.15 system-ui,sans-serif;letter-spacing:.04em;display:none;touch-action:none;user-select:none;-webkit-user-select:none}
#ndB.down{background:rgba(30,60,40,.75);border-color:rgba(120,220,140,.55)}
#ndB.ask{animation:ndP 1s ease-in-out infinite}@keyframes ndP{50%{border-color:rgba(255,190,90,.95);box-shadow:0 0 14px rgba(255,170,60,.5)}}
#ndF,#ndS{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;display:none}
#ndF{background:#fffdf6}
#ndS{mix-blend-mode:screen}`;document.head.appendChild(css);
 bt=document.createElement('button');bt.id='ndB';bt.setAttribute('aria-label','Nod your hood down');document.body.appendChild(bt);
 const stop=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()};
 bt.addEventListener('pointerdown',e=>{stop(e);N.toggle()});for(const k of['pointerup','pointermove','click','contextmenu'])bt.addEventListener(k,e=>e.stopPropagation());bt.addEventListener('touchstart',stop,{passive:false});
 fl=document.createElement('div');fl.id='ndF';sp=document.createElement('div');sp.id='ndS';document.body.appendChild(sp);document.body.appendChild(fl)}
addEventListener('keydown',e=>{if(e.code!=='Space'||!N.own())return;e.preventDefault();if(!e.repeat)N.toggle()});
const FLASH=["Griff: Hood down before you strike, bud. Enjoy the spots.","Griff: Ya flashed yourself. Nod 'er down first, eh.","Griff: Holy shit, hood down! You'll be seein' purple all day."];
function step(dt){if(!bt)return;dt=dt||0;const w=window.__W;if(!w||!w.G)return;const G=w.G,own=N.own(),arc=WELD.arcOn();
 if(!own||!LIVE.includes(G.ph)){offT+=dt;if(N.down&&(offT>.4||!own))N.set(false)}else offT=0;/* rod's done: a look at the glow, then your hood's up to see your hands */
 if(own&&arc&&!N.down&&N.ft<0){N.ft=0;N.flashes++;const r=window.RUNROD&&RUNROD.RR;sx=r&&r.tx!=null?r.tx:innerWidth/2;sy=r&&r.ty!=null?r.ty:innerHeight/2;/* you struck with it up */
  if(window.PLAY&&PLAY.say)PLAY.say(FLASH[(N.flashes-1)%FLASH.length],3.4)}
 if(N.ft>=0){N.ft+=dt;if(N.ft>.3&&!N.down)N.set(true);/* the reflex: it's down a moment later */
  const f=N.ft<.3?.92:.92*Math.exp(-(N.ft-.3)*6);fl.style.display=f>.01?'block':'none';fl.style.opacity=f.toFixed(3);
  const s=N.ft<.25?0:Math.min(1,(N.ft-.25)/.3)*Math.exp(-Math.max(0,N.ft-.8)/1.4),k=1+.1*Math.sin(N.ft*3.1),r=Math.round(Math.min(innerWidth,innerHeight)*.16*k);
  sp.style.display=s>.01?'block':'none';sp.style.opacity=(s*.85).toFixed(3);
  sp.style.background=`radial-gradient(circle ${r}px at ${(sx+6*Math.sin(N.ft*.9)).toFixed(0)}px ${(sy-4*N.ft).toFixed(0)}px,rgba(255,240,255,.95) 0%,rgba(200,120,255,.8) 22%,rgba(120,70,220,.45) 48%,rgba(70,230,150,.22) 70%,transparent 100%),radial-gradient(circle ${Math.round(r*.45)}px at ${(sx+r*.9).toFixed(0)}px ${(sy+r*.35).toFixed(0)}px,rgba(170,110,255,.5),transparent)`;
  if(N.ft>5){N.ft=-1;fl.style.display=sp.style.display='none'}}
 /* the button, and on Apprentice a nudge from Griff if you're sat at the strike with it up */
 const vis=own&&(G.ph==='strike'||G.ph==='lift')&&!arc,lab=(N.down?'LIFT HOOD':'NOD HOOD<br>DOWN')+(PC?'<br>SPACE':''),k=vis+lab;
 if(k!==shown){shown=k;bt.style.display=vis?'block':'none';bt.innerHTML=lab;bt.classList.toggle('down',N.down)}
 const ask=vis&&!N.down&&G.ph==='strike'&&(G.phT||0)>1.6;bt.classList.toggle('ask',ask);
 if(ask&&hinted<2&&hintRod!==G.rodN&&window.PLAY&&PLAY.level&&PLAY.level()==='apprentice'){hintRod=G.rodN;hinted++;PLAY.say("Griff: Nod 'er down, then strike.",2.6)}}
/* lean in and back (PLAN answer 31): E leans in, Q leans back, held, shown on screen (on a PC only). The hood's picture grows or shrinks about the
   rod tip, so the tip stays under your thumb or mouse. Closer shows the puddle bigger; back shows more of the joint. Kept for the next rod. */
const LEAN=window.LEAN={z:1,t:1,k:0,MIN:.72,MAX:1.45};let lb=null,lshown='';
const lv=()=>{const r=window.RUNROD,w=window.__W;return!!(r&&r.active&&r.active()&&w&&w.G.gm&&window.PLAY&&PLAY.tool&&LIVE.includes(w.G.ph))};
addEventListener('keydown',e=>{if(e.code!=='KeyE'&&e.code!=='KeyQ'||!lv())return;e.preventDefault();LEAN.k=e.code==='KeyE'?1:-1});
addEventListener('keyup',e=>{if(e.code==='KeyE'&&LEAN.k>0||e.code==='KeyQ'&&LEAN.k<0)LEAN.k=0});addEventListener('blur',()=>{LEAN.k=0});
function lbuild(){if(!PC)return;/* a phone has no spare thumb for it while you weld, and the buttons sat where your thumb runs the rod at 6 o'clock (check_feel) */const css=document.createElement('style');css.textContent=`
#lnB{position:fixed;z-index:4;left:calc(max(12px,calc(env(safe-area-inset-left) + 8px)) + 128px);bottom:calc(max(26px,calc(env(safe-area-inset-bottom) + 18px)) + 66px);display:none;gap:6px;touch-action:none;user-select:none;-webkit-user-select:none}
#lnB button{min-width:41px;height:34px;padding:0 8px;border-radius:12px;border:2px solid rgba(255,255,255,.28);background:rgba(14,16,18,.62);color:#f2efe8;font:800 10px/1 system-ui,sans-serif;letter-spacing:.04em}
#lnB button.on{border-color:rgba(255,190,90,.9)}`;document.head.appendChild(css);
 lb=document.createElement('div');lb.id='lnB';lb.innerHTML='<button data-k="1">LEAN IN · E</button><button data-k="-1">BACK · Q</button>';document.body.appendChild(lb);
 for(const b of lb.querySelectorAll('button')){const k=+b.dataset.k;b.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();LEAN.k=k;try{b.setPointerCapture(e.pointerId)}catch(_){}});
  for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,e=>{e.stopPropagation();if(LEAN.k===k)LEAN.k=0});for(const t of['click','pointermove','contextmenu'])b.addEventListener(t,e=>e.stopPropagation());b.addEventListener('touchstart',e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()},{passive:false})}}
function lstep(dt){dt=dt||0;const on=lv();if(!on)LEAN.k=0;if(LEAN.k)LEAN.t=Math.min(LEAN.MAX,Math.max(LEAN.MIN,LEAN.t*Math.exp(LEAN.k*.9*dt)));/* held: about 2.5 times over in a second */
 LEAN.z+=(LEAN.t-LEAN.z)*(1-Math.exp(-dt*8));if(!lb)return;const vis=on&&!!(window.HOOD&&HOOD.on&&HOOD.on()),k=vis+'/'+LEAN.k;if(k!==lshown){lshown=k;lb.style.display=vis?'flex':'none';for(const b of lb.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.k===LEAN.k)}}
addEventListener('DOMContentLoaded',()=>{build();lbuild()});const st=PLAY.start;PLAY.start=function(){st();STEPS.push(step);STEPS.push(lstep)};
})();
