'use strict';
// play/rodpad.js: your second thumb on the rod (Shad 15 Dec: "factors in like your rod positioning, if you should push the rod in more").
// A small pad, bottom left, with a little picture of the rod drawn the way you see it through the hood (PLAN.md Stage 1, Angle).
// Slide down to lay the rod down (more drag: it holds the puddle back and digs less), up to stand it up (it digs in, and down the side
// the puddle runs out ahead). Slide left to shove the rod in, right to ease off to a long arc.
// The tilt stays where you leave it, like your wrist. The push springs back when you let go.
// Apprentice: Griff has your wrist and you watch him work the pad inside a green zone, the good angle give or take 6 degrees; tap the pad
// to take it over (PLAN.md, Shad's decisions, Angle). Journeyman: it's yours, with no green zone.
//  RODPAD.ang  degrees laid down from straight in     RODPAD.push  -1 long arc .. 0 easy .. 1 shoved in
//  RODPAD.ideal(c), .need(c)  what the weld wants at c hours from 12 (about 12 over the top, 23 down the side, 8 underneath with a good push)
//  RODPAD.err  how far off the angle is, -1 too stood up .. 1 too laid down     RODPAD.dig  how hard the arc digs against a good one (1)
(function(){
const PLAY=window.PLAY,S=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* welders on film: rod at the centre of the pipe with 10 to 15 degrees of drag, more down the side so the arc holds the puddle up */const ideal=c=>12+11*S(c,.6,2.2)*(1-S(c,3.8,5.2))-4*S(c,4.6,5.6),need=c=>P.key===false?0:.35*S(c,4.5,5.4);/* only the root wants shoving in underneath */
let el=null,rod=null,gz=null,jt=null,sw=null,pid=null,x0=0,y0=0,a0=0,mine=false;try{mine=localStorage.getItem('wh_rodpad')==='1'}catch(e){}
const jm=()=>!!(PLAY.level&&PLAY.level()==='journeyman');
const P=window.RODPAD={ang:12,push:0,err:0,dig:1,ideal,need,c:0,
 // yours to run? Only the passes done so far, only with your own thumb on it (the bots get Griff's wrist)
 yours(){const r=window.RUNROD&&RUNROD.RR;if(P.force!=null)return P.force;return!!(r&&(r.bot==null||r.bot==='off')&&window.WELD&&WELD.G.bot==null&&(mine||jm()))},
 take(v){mine=!!v;try{localStorage.setItem('wh_rodpad',v?'1':'0')}catch(e){}},
 set(ang,push){P.ang=cl(ang,-20,55);P.push=cl(push,-1,1)},
 reset(){P.key=true;P.ang=ideal(0);P.push=0;P.err=0;P.dig=1;P.pv=0},
 // every frame of the arc (runrod.js): where you are round the pipe, hours from 12
 step(dt,c,key){P.c=c;P.key=key!==false;if(!P.yours()){const k=1-Math.exp(-dt*3);P.ang+=(ideal(c)-P.ang)*k;P.push+=(need(c)-P.push)*k;P.err=0;P.dig=1;P.over=0;return}
  if(pid==null&&P.force==null)P.push*=Math.exp(-dt*5);const d=P.ang-ideal(c),e=Math.abs(d)<6?0:(d-6*Math.sign(d))/18;P.err+=(cl(e,-1.3,1.3)-P.err)*(1-Math.exp(-dt*6));
  P.over=P.push-need(c);P.dig=cl(1+.62*Math.max(0,P.over-.12)-.40*Math.max(0,-P.over-.12)-.36*P.err,.45,1.7)},
 // screen angles, degrees (0 right, 90 up), from the hood view: the rod, the way you're travelling, the green zone's two edges.
 // Without the hood (it's up, or not built), a fair stand-in measured at 12 o'clock on a wide screen: 47 stood straight in, 18 laid down 34
 scr(){const H=window.HOOD&&HOOD.H,f=a=>47-.85*a;return H&&isFinite(H.sa)&&HOOD.on&&HOOD.on()?{sa:H.sa,ta:H.ta,gz:H.gz}:{sa:f(P.ang),ta:90,gz:[f(ideal(P.c)-6),f(ideal(P.c)+6)]}},
 get held(){return pid!=null},
 // the green fan behind the rod in the hood: Apprentice only, while the pad is up, unless the guides are switched off (RODPAD.guide=false)
 guide:true,zone(){return ON&&!jm()&&P.guide!==false}};
function build(){const css=document.createElement('style');css.textContent=`
#rdP{position:fixed;z-index:4;left:max(12px,calc(env(safe-area-inset-left) + 8px));bottom:max(26px,calc(env(safe-area-inset-bottom) + 18px));width:118px;height:118px;border-radius:22px;border:2px solid rgba(255,255,255,.28);background:rgba(14,16,18,.55);display:none;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#rdP i{position:absolute;font:800 10px/1.05 system-ui,sans-serif;font-style:normal;letter-spacing:.04em;color:rgba(242,239,232,.75);pointer-events:none;white-space:nowrap;text-align:center}
#rdP .gz,#rdP .jt,#rdP .pd,#rdP .rod{position:absolute;left:50%;top:50%;pointer-events:none}
#rdP .gz{width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;display:none}
#rdP .jt{width:120px;height:3px;margin:-1.5px 0 0 -60px;border-radius:2px;background:rgba(255,160,70,.5)}
#rdP .pd{width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#ffb25a;box-shadow:0 0 6px #ff9a3c}
#rdP .rod{width:48px;height:7px;margin-top:-3.5px;transform-origin:0 50%;border-radius:1px 3px 3px 1px;background:linear-gradient(#8d8a80,#5a564e)}
#rdP.griff{opacity:.78;border-style:dashed}
#rdS{position:fixed;z-index:4;left:max(12px,calc(env(safe-area-inset-left) + 8px));bottom:calc(max(26px,calc(env(safe-area-inset-bottom) + 18px)) + 126px);height:34px;padding:0 12px;border-radius:12px;border:2px dashed rgba(255,255,255,.3);background:rgba(14,16,18,.7);color:#f2efe8;font:800 12px/1 system-ui,sans-serif;display:none;touch-action:none}`;document.head.appendChild(css);
 el=document.createElement('div');el.id='rdP';el.setAttribute('role','group');el.setAttribute('aria-label','Rod angle and push');
 el.innerHTML='<div class="gz"></div><div class="jt"></div><div class="pd"></div><i style="left:50%;top:6px;transform:translateX(-50%)">STAND UP</i><i style="left:50%;bottom:5px;transform:translateX(-50%)">LAY DOWN</i><i style="left:5px;top:50%;transform:translateY(-50%)">PUSH<br>IN</i><i style="right:5px;top:64%;transform:translateY(-50%)">LONG<br>ARC</i><div class="rod"></div>';
 if(matchMedia&&matchMedia('(pointer:fine)').matches){for(const i of el.querySelectorAll('i'))i.textContent=i.textContent.replace(/^STAND UP$/,'STAND UP · W').replace(/^LAY DOWN$/,'LAY DOWN · S');const ii=el.querySelectorAll('i');ii[2].innerHTML='PUSH<br>IN · A';ii[3].innerHTML='LONG<br>ARC · D'}/* the key letters only where there are keys: a phone's pad says just what it does *//* on a PC the keys are on the pad, laid out like it: W and S the angle (the wheel does the same), A pushes in, D pulls a long arc */
 document.body.appendChild(el);rod=el.querySelector('.rod');gz=el.querySelector('.gz');jt=el.querySelector('.jt');
 const stop=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()};
 el.addEventListener('pointerdown',e=>{stop(e);if(pid!=null)return;if(!P.yours()&&!jm()&&P.force==null){P.take(true);PLAY.say("Griff: She's all yours. Lay 'er down on the sides, push in on the bottom.",2.6)}
  pid=e.pointerId;try{el.setPointerCapture(pid)}catch(_){}x0=e.clientX;y0=e.clientY;a0=P.ang});
 el.addEventListener('pointermove',e=>{e.stopPropagation();if(e.pointerId!==pid||!P.yours())return;P.set(a0+(e.clientY-y0)*.55,(x0-e.clientX)/46)});
 const up=e=>{e.stopPropagation();if(e.pointerId===pid)pid=null};for(const k of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,up);
 for(const k of['click','contextmenu','touchstart'])el.addEventListener(k,stop,{passive:false});
 sw=document.createElement('button');sw.id='rdS';for(const ev of['pointerup','pointermove'])sw.addEventListener(ev,e=>e.stopPropagation());sw.addEventListener('click',e=>e.stopPropagation());
 sw.addEventListener('pointerdown',e=>{stop(e);P.take(!mine);PLAY.say(mine?"Griff: She's all yours. Lay 'er down on the sides, push in on the bottom.":"Griff: I got your wrist. Just run 'er.",2.6)});document.body.appendChild(sw)}
let shown=null,ON=false;function ui(dt){if(!el)return;if(kd&&ON&&P.yours()){kt+=dt||0;if(kt>.3)P.set(P.ang+kd*18*(dt||0),P.push)}/* W or S held: after a moment it keeps going, 18 degrees a second */if(ON&&P.yours()&&pid==null&&(pk||pkOn)){const t=pk;P.set(P.ang,P.push+(t-P.push)*(1-Math.exp(-(dt||0)*14)));if(!pk&&Math.abs(P.push)<.02){P.set(P.ang,0);pkOn=false}}/* A or D held: all the way in or out in about a fifth of a second; let go and it eases back */const r=window.RUNROD,W=window.WELD,on=ON=!!(r&&r.active()&&W.G.gm&&PLAY.tool&&['strike','lift','weld'].includes(W.G.ph)&&!(window.MYROD&&(MYROD.busy()||MYROD.demoing()))&&W.pass().name!=='tack'),y=P.yours(),j=jm(),me=on&&(r.RR.bot==null||r.RR.bot==='off'),vis=on&&(y||me&&!j),k=on?(y?2:1)+(j?4:0)+(me?8:0):0;
 if(k!==shown){shown=k;el.style.display=vis?'block':'none';el.classList.toggle('griff',!y);gz.style.display=j?'none':'block';sw.style.display=me&&!j?'block':'none';sw.textContent=y?"Griff's wrist":'Run the angle yourself';if(!on)pid=null}
 if(vis){const s=P.scr(),gap=P.push<0?-P.push*13:-P.push*7;rod.style.transform=`rotate(${(-s.sa).toFixed(1)}deg) translateX(${(5+gap).toFixed(1)}px)`;jt.style.transform=`rotate(${(-s.ta).toFixed(1)}deg)`;
  if(!j){const a=90-Math.max(s.gz[0],s.gz[1]),w=Math.abs(s.gz[0]-s.gz[1]);gz.style.background=`conic-gradient(from ${a.toFixed(1)}deg,rgba(90,220,120,.38) 0deg ${w.toFixed(1)}deg,transparent ${w.toFixed(1)}deg)`}
  el.style.borderColor=P.push>.15?'rgba(255,150,60,.85)':P.push<-.15?'rgba(120,190,255,.85)':'rgba(255,255,255,.28)'}}
addEventListener('DOMContentLoaded',build);const st=PLAY.start;PLAY.start=function(){st();P.reset();STEPS.push(ui)};
// PC (PLAN answer 54): while you strike or weld, the mouse wheel and W and S set the angle. A notch is 2 degrees; roll it toward you (or S) to lay
// the rod down, away (or W) to stand it up. A trackpad's many small scrolls add up the same way, at most 3 notches at once, so it can't race.
// Not while the machine's dial is open: there the wheel turns the amps (welder.js). On Apprentice it takes the angle over from Griff, like tapping the pad.
let acc=0,kd=0,kt=0;const live=()=>ON&&!(window.AMPS&&AMPS.on&&AMPS.on());
function nudge(d){if(!P.yours()){if(jm()||P.force!=null||!(window.RUNROD&&(RUNROD.RR.bot==null||RUNROD.RR.bot==='off')))return;P.take(true);PLAY.say("Griff: She's all yours. Lay 'er down on the sides, push in on the bottom.",2.6)}if(P.yours())P.set(P.ang+d,P.push)}
addEventListener('wheel',e=>{if(!live())return;e.preventDefault();acc+=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);const n=Math.trunc(acc/100);if(!n)return;acc-=n*100;nudge(2*Math.max(-3,Math.min(3,n)))},{passive:false});
addEventListener('keydown',e=>{if(e.code!=='KeyW'&&e.code!=='KeyS'||!live())return;e.preventDefault();if(e.repeat)return;kd=e.code==='KeyS'?1:-1;kt=0;nudge(2*kd);if(!P.yours())kd=0});
addEventListener('keyup',e=>{if(e.code==='KeyW'&&kd<0||e.code==='KeyS'&&kd>0)kd=0;if(e.code==='KeyA'&&pk>0||e.code==='KeyD'&&pk<0)pk=0});addEventListener('blur',()=>{kd=0;pk=0});
/* A pushes in, D pulls a long arc, held (not Ctrl: Ctrl with W closes the browser tab) */let pk=0,pkOn=false;
addEventListener('keydown',e=>{if(e.code!=='KeyA'&&e.code!=='KeyD'||!live())return;e.preventDefault();if(e.repeat)return;nudge(0);if(!P.yours())return;pk=e.code==='KeyA'?1:-1;pkOn=true});
})();
