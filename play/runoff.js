'use strict';
// play/runoff.js: Dylan's third strike. He runs you off the job (Shad 10 Dec: "a completely unhinged maniac that fires people for the
// smallest thing"); the screen goes dark with a RUN OFF stamp and his last word, then it's the next morning and your phone buzzes:
// "You coming in or what?" You head back out and carry on where you were. A running gag, not a game over. Dylan is a real person:
// clean workplace comedy only. Called by window.DYLAN.strike (play/crew_jobs.js) at 3 strikes as PLAY.runOff(reason).
(function(){
const PLAY=window.PLAY;
const LAST=["And don't come back! …Until tomorrow.","Go sit in your car. No. Go HOME.","You're done. Pack it up. I'm serious this time.",
 "Get off my right-of-way!","I've fired better hands than you for breathing too loud."];
let box=null,n=0;
addEventListener('DOMContentLoaded',()=>{const css=document.createElement('style');css.textContent=`
#runoff{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(4,6,14,.92);padding:16px;
 font-family:var(--ui-font,system-ui),sans-serif;color:var(--ink,#f3efe6);text-align:center}
#runoff .stamp{display:inline-block;transform:rotate(-8deg);border:6px solid #e5322b;color:#e5322b;border-radius:10px;padding:2px 18px;
 font:900 clamp(44px,12vh,86px)/1 var(--ui-font,system-ui);letter-spacing:.06em;text-shadow:0 0 18px rgba(229,50,43,.45);animation:roIn .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes roIn{from{transform:rotate(-8deg) scale(2.2);opacity:0}to{transform:rotate(-8deg) scale(1);opacity:1}}
#runoff .who{margin:18px 0 4px;color:var(--amber,#ffb13b);font-weight:900;letter-spacing:.2em;text-transform:uppercase;font-size:13px}
#runoff .line{font-size:clamp(18px,3.4vh,24px);font-weight:800;max-width:520px;margin:0 auto}
#runoff .why{margin-top:8px;color:#9aa3ad;font-size:14px}
#runoff .phone{display:none;margin:0 auto;width:min(320px,86vw);border-radius:22px;background:#131c38;border:1px solid rgba(255,177,59,.3);padding:14px 16px;text-align:left;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#runoff .phone .t{font-size:12px;color:#9aa3ad;letter-spacing:.08em}
#runoff .phone .m{margin-top:8px;background:#263257;border-radius:14px 14px 14px 4px;padding:9px 12px;font-size:17px;font-weight:700}
#runoff .uiB{max-width:340px;margin:16px auto 0}`;document.head.appendChild(css);
 box=document.createElement('div');box.id='runoff';document.body.appendChild(box)});
function btn(t,f){const b=document.createElement('button');b.className='uiB main';b.textContent=t;b.addEventListener('click',e=>{e.stopPropagation();f()});return b}
PLAY.runOff=function(reason){if(!box||box.style.display==='flex')return;n++;PLAY.paused=true;const bk=document.getElementById('tback');if(PLAY.tool&&bk&&bk.style.display!=='none')bk.click();// out of whatever job you were on
 box.innerHTML=`<div><div class="stamp">RUN OFF</div><div class="who">Dylan</div><div class="line">"${LAST[(n-1)%LAST.length]}"</div>${reason?`<div class="why">Strike three: ${reason}</div>`:''}</div>`;
 box.style.display='flex';
 setTimeout(()=>{box.innerHTML='';const w=document.createElement('div');
  w.innerHTML=`<div class="phone"><div class="t">5:40 AM · DYLAN</div><div class="m">You coming in or what?</div>${n>1?'<div class="m">And bring coffee.</div>':''}</div>`;
  w.firstChild.style.display='block';w.appendChild(btn('Head back out',()=>{box.style.display='none';PLAY.paused=false;PLAY.strikes=0;
   setTimeout(()=>PLAY.say("Dylan: There you are. Where've you been? Get on that joint.",5),700)}));box.appendChild(w)},3200)};
})();
