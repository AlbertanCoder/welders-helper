'use strict';
// play/rodpad.js: your second thumb on the rod (Shad 15 Dec: "factors in like your rod positioning, if you should push the rod in more").
// A small pad, bottom left. Slide it side to side to tilt the rod: right lays it down (more drag: it holds the puddle back and digs less), left
// stands it up (it digs in, and down the side the puddle runs out ahead). Push up to shove the rod in, pull down to ease off to a long arc.
// The tilt stays where you leave it, like your wrist. The push springs back when you let go.
// Apprentice: Griff has your wrist and does the angle and push, till you tap the pad's switch. Journeyman: it's yours.
//  RODPAD.ang  degrees laid down from straight in     RODPAD.push  -1 long arc .. 0 easy .. 1 shoved in
//  RODPAD.ideal(c), .need(c)  what the weld wants at c hours from 12 (about 12 over the top, 23 down the side, 8 underneath with a good push)
//  RODPAD.err  how far off the angle is, -1 too stood up .. 1 too laid down     RODPAD.dig  how hard the arc digs against a good one (1)
(function(){
const PLAY=window.PLAY,S=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* welders on film: rod at the centre of the pipe with 10 to 15 degrees of drag, more down the side so the arc holds the puddle up */const ideal=c=>12+11*S(c,.6,2.2)*(1-S(c,3.8,5.2))-4*S(c,4.6,5.6),need=c=>P.key===false?0:.35*S(c,4.5,5.4);/* only the root wants shoving in underneath */
let el=null,nub=null,rod=null,sw=null,pid=null,x0=0,y0=0,a0=0,mine=false,told=0;try{mine=localStorage.getItem('wh_rodpad')==='1'}catch(e){}
const P=window.RODPAD={ang:12,push:0,err:0,dig:1,ideal,need,c:0,
 // yours to run? Only the passes done so far, only with your own thumb on it (the bots get Griff's wrist)
 yours(){const r=window.RUNROD&&RUNROD.RR;if(P.force!=null)return P.force;return!!(r&&(r.bot==null||r.bot==='off')&&window.WELD&&WELD.G.bot==null&&(mine||PLAY.level&&PLAY.level()==='journeyman'))},
 take(v){mine=!!v;try{localStorage.setItem('wh_rodpad',v?'1':'0')}catch(e){}},
 set(ang,push){P.ang=cl(ang,-20,55);P.push=cl(push,-1,1)},
 reset(){P.key=true;P.ang=ideal(0);P.push=0;P.err=0;P.dig=1;P.pv=0},
 // every frame of the arc (runrod.js): where you are round the pipe, hours from 12
 step(dt,c,key){P.c=c;P.key=key!==false;if(!P.yours()){const k=1-Math.exp(-dt*3);P.ang+=(ideal(c)-P.ang)*k;P.push+=(need(c)-P.push)*k;P.err=0;P.dig=1;P.over=0;return}
  if(pid==null&&P.force==null)P.push*=Math.exp(-dt*5);const d=P.ang-ideal(c),e=Math.abs(d)<6?0:(d-6*Math.sign(d))/18;P.err+=(cl(e,-1.3,1.3)-P.err)*(1-Math.exp(-dt*6));
  P.over=P.push-need(c);P.dig=cl(1+.62*Math.max(0,P.over-.12)-.40*Math.max(0,-P.over-.12)-.36*P.err,.45,1.7)},
 get held(){return pid!=null}};
function build(){const css=document.createElement('style');css.textContent=`
#rdP{position:fixed;z-index:4;left:max(12px,calc(env(safe-area-inset-left) + 8px));bottom:max(26px,calc(env(safe-area-inset-bottom) + 18px));width:118px;height:118px;border-radius:22px;border:2px solid rgba(255,255,255,.28);background:rgba(14,16,18,.55);display:none;touch-action:none;user-select:none;-webkit-user-select:none}
#rdP i{position:absolute;font:800 10px/1 system-ui,sans-serif;font-style:normal;letter-spacing:.04em;color:rgba(242,239,232,.75);pointer-events:none;white-space:nowrap}
#rdP .rod{position:absolute;left:50%;bottom:24px;width:7px;height:70px;margin-left:-3.5px;border-radius:3px 3px 1px 1px;background:linear-gradient(#8d8a80,#5a564e);transform-origin:50% 100%;pointer-events:none}
#rdP .jt{position:absolute;left:16px;right:16px;bottom:19px;height:3px;border-radius:2px;background:rgba(255,160,70,.75);pointer-events:none}
#rdS{position:fixed;z-index:4;left:max(12px,calc(env(safe-area-inset-left) + 8px));bottom:calc(max(26px,calc(env(safe-area-inset-bottom) + 18px)) + 126px);height:34px;padding:0 12px;border-radius:12px;border:2px dashed rgba(255,255,255,.3);background:rgba(14,16,18,.7);color:#f2efe8;font:800 12px/1 system-ui,sans-serif;display:none;touch-action:none}`;document.head.appendChild(css);
 el=document.createElement('div');el.id='rdP';el.setAttribute('role','group');el.setAttribute('aria-label','Rod angle and push');el.innerHTML='<i style="left:50%;top:7px;transform:translateX(-50%)">PUSH IN</i><i style="left:50%;bottom:5px;transform:translateX(-50%)">LONG ARC</i><div class="jt"></div><div class="rod"></div>';document.body.appendChild(el);rod=el.querySelector('.rod');
 const stop=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()};
 el.addEventListener('pointerdown',e=>{stop(e);if(pid!=null)return;pid=e.pointerId;try{el.setPointerCapture(pid)}catch(_){}x0=e.clientX;y0=e.clientY;a0=P.ang});
 el.addEventListener('pointermove',e=>{e.stopPropagation();if(e.pointerId!==pid||!P.yours())return;P.set(a0+(e.clientX-x0)*.55,(y0-e.clientY)/46)});
 const up=e=>{e.stopPropagation();if(e.pointerId===pid)pid=null};for(const k of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,up);
 for(const k of['click','contextmenu','touchstart'])el.addEventListener(k,stop,{passive:false});
 sw=document.createElement('button');sw.id='rdS';for(const ev of['pointerup','pointermove'])sw.addEventListener(ev,e=>e.stopPropagation());sw.addEventListener('click',e=>e.stopPropagation());
 sw.addEventListener('pointerdown',e=>{stop(e);P.take(!mine);PLAY.say(mine?"Griff: She's all yours. Lay 'er down on the sides, push in on the bottom.":"Griff: I got your wrist. Just run 'er.",2.6)});document.body.appendChild(sw)}
let shown=null;function ui(){if(!el)return;const r=window.RUNROD,W=window.WELD,on=!!(r&&r.active()&&W.G.gm&&PLAY.tool&&['strike','lift','weld'].includes(W.G.ph)&&!(window.MYROD&&(MYROD.busy()||MYROD.demoing()))&&W.pass().name!=='tack'),y=P.yours(),jm=PLAY.level&&PLAY.level()==='journeyman',me=on&&(r.RR.bot==null||r.RR.bot==='off'),k=on?(y?2:1)+(jm?4:0)+(me?8:0):0;
 if(k!==shown){shown=k;el.style.display=on&&y?'block':'none';sw.style.display=me&&!jm?'block':'none';sw.textContent=y?"Griff's wrist":'Run the angle yourself';if(!on)pid=null}
 if(on&&y){const lift=P.push<0?-P.push*13:-P.push*7;rod.style.transform=`translateY(${(-lift).toFixed(1)}px) rotate(${P.ang.toFixed(1)}deg)`;el.style.borderColor=P.push>.15?'rgba(255,150,60,.85)':P.push<-.15?'rgba(120,190,255,.85)':'rgba(255,255,255,.28)'}}
addEventListener('DOMContentLoaded',build);const st=PLAY.start;PLAY.start=function(){st();P.reset();STEPS.push(ui)};
})();
