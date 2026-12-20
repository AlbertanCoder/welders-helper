'use strict';
// play/ui.js: the game's menus and on-screen display. Title screen (Play / How to play / Settings), a pause button and pause menu,
// the job tracker (what to do next), "job complete" banners, Griff's captions with a name tag, the ghost walk stick on phones,
// and settings kept on this device (sound, look speed, camera, frame rate). Loaded after play/play.js; not used by the tests (?manual)
// or the tool bench (?bench), which go straight into the world.
(function(){
const Q=new URLSearchParams(location.search);if((Q.has('manual')&&!Q.has('ui'))||Q.has('bench')){window.UI={on:false};return}// ?manual&ui=1: tests that play it with the menus on
const PLAY=window.PLAY,TOUCH=matchMedia('(pointer:coarse)').matches;
const UI=window.UI={on:true,screen:'title'};
// ---------- settings, kept on this device
const SET=Object.assign({sound:true,look:1,third:false,fps:false},(()=>{try{return JSON.parse(localStorage.getItem('wh-settings')||'{}')}catch(e){return{}}})());
const GAPS={'1/16':1.6,'3/32':2.4};// the root gap you set it to, in mm (no 1/8: Shad, 12 Dec, nobody welds a gap like that; a saved 1/8 reads as 1/16)
PLAY.level=()=>{const q=new URLSearchParams(location.search).get('level');return q==='journeyman'||q==='apprentice'?q:SET.level==='journeyman'?'journeyman':'apprentice'};/* Settings > Welding; ?level= for tests */
PLAY.gapMM=()=>GAPS[SET.gap]||1.6;PLAY.gapName=()=>(GAPS[SET.gap]?SET.gap:'1/16')+'"';
PLAY.voice=()=>SET.voice===true?true:SET.voice===false?false:null;PLAY.setVoice=v=>{SET.voice=!!v;save()};/* Settings > Call amps out loud (play/listen.js): null until the card before your first weld asks */PLAY.lessons=()=>SET.lessons!==false;PLAY.shade=()=>[9,10,11,12,13].includes(+SET.shade)?+SET.shade:10;PLAY.beta=()=>SET.beta===true||/[?&]beta=1/.test(location.search);/* Settings > Beta (Shad, 20 Dec): the lab's welding engine drives the root's puddle (play/puddle.js); off by default, ?beta=1 too *//* Settings > Lens shade *//* Settings > Lessons */
function save(){try{localStorage.setItem('wh-settings',JSON.stringify(SET))}catch(e){}}
function apply(){PLAY.lookMul=SET.look;document.body.classList.toggle('comic',!!(window.LOOK&&LOOK.n));if(window.SITE_SOUND&&SITE_SOUND.setVol)SITE_SOUND.setVol(SET.sound?1:0);
 const S=PLAY.state;if(S&&S.fp===SET.third&&PLAY.flipCam)PLAY.flipCam();document.body.classList.toggle('showfps',SET.fps)}
// ---------- little icons (drawn, no image files)
const I={
 pause:'<svg viewBox="0 0 24 24" width="22" height="22"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
 cam:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 back:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>',
 sun:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
 moon:'<svg viewBox="0 0 24 24" width="16" height="16"><path d="M15.5 3.2a8.6 8.6 0 1 0 5.3 13.6A7 7 0 0 1 15.5 3.2z" fill="currentColor"/></svg>',
 check:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3"><path d="M4 12.5l5 5L20 6.5"/></svg>'};
// ---------- the pieces
const css=document.createElement('style');css.textContent=`
:root{--ui-font:"Avenir Next Condensed","Bahnschrift Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif;--navy:#0b1226;--navy2:#131c38;--hot:#ff8a1e;--amber:#ffb13b;--ink:#f3efe6}
.ui{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink)}
#uiTitle,#uiPause,#endcard{position:fixed;inset:0;z-index:7;display:none;align-items:center;justify-content:center;
 background:radial-gradient(ellipse at 50% 115%,rgba(255,120,20,.28),rgba(255,120,20,0) 55%),linear-gradient(180deg,rgba(6,11,28,.55),rgba(6,11,28,.92));
 -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.uiCard{width:min(440px,92vw);max-height:calc(100vh - 32px);overflow:auto;text-align:center}
.uiLogo{font:900 clamp(34px,8.5vh,64px)/.92 var(--ui-font);letter-spacing:.02em;text-transform:uppercase;font-style:italic;
 background:linear-gradient(180deg,#fff1c9 0%,#ffb13b 38%,#ff7a12 70%,#c2410a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
 filter:drop-shadow(0 3px 0 rgba(0,0,0,.55)) drop-shadow(0 0 22px rgba(255,120,30,.45))}
.uiStripe{height:6px;margin:10px auto 6px;width:min(320px,70vw);border-radius:3px;background:repeating-linear-gradient(135deg,#ffb13b 0 14px,#0b1226 14px 24px);box-shadow:0 0 14px rgba(255,140,40,.4)}
.uiTGw{margin:-8px 0 clamp(8px,2.5vh,18px)}.uiTG{display:block;margin:0 auto;width:clamp(120px,30vh,190px);height:auto;filter:drop-shadow(0 3px 8px rgba(0,0,0,.5))}
.uiShift{display:inline-flex;gap:2px;padding:2px;margin:0 auto clamp(4px,1.6vh,22px);border:2px solid rgba(255,177,59,.35);border-radius:999px;background:rgba(11,18,38,.82)}
.uiShift button{display:flex;align-items:center;gap:6px;min-height:32px;padding:3px 14px;border:0;border-radius:999px;background:transparent;color:#ffcf8a;font:800 13px var(--ui-font);letter-spacing:.16em;text-transform:uppercase;cursor:pointer}
.uiShift button.on{background:linear-gradient(180deg,#ffb13b,#ff7a12);color:#170800;box-shadow:0 2px 0 #8a3a06}
.uiShift+.uiTGw{margin-top:0}
.uiSub{margin:4px 0 clamp(12px,4vh,26px);color:#ffcf8a;font:800 13px var(--ui-font);letter-spacing:.24em;text-transform:uppercase}
.uiH{font:900 28px var(--ui-font);text-transform:uppercase;letter-spacing:.04em;margin:0 0 12px;color:#ffd9a0}
.uiB{display:block;width:100%;margin:8px 0;padding:12px 16px;min-height:50px;border-radius:12px;border:2px solid rgba(255,177,59,.28);background:linear-gradient(180deg,rgba(19,28,56,.94),rgba(11,18,38,.94));
 color:var(--ink);font:800 19px var(--ui-font);letter-spacing:.06em;text-transform:uppercase;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.45)}
.uiB.main{background:linear-gradient(180deg,#ffb13b,#ff7a12);color:#170800;border:0;font-size:23px;box-shadow:0 4px 0 #8a3a06,0 8px 26px rgba(255,120,30,.45)}
.uiB:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.45)}
.uiPanel{background:linear-gradient(180deg,rgba(19,28,56,.96),rgba(11,18,38,.96));border:1px solid rgba(255,177,59,.22);border-radius:16px;padding:16px 18px;text-align:left}
.uiPanel.bad{border-color:rgba(255,80,60,.6)}
.uiRow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.07);font-weight:600}
.uiRow:last-of-type{border-bottom:0}
.uiTog{min-width:74px;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:var(--ink);font:800 15px var(--ui-font);letter-spacing:.06em;text-transform:uppercase}
.uiTog.on{background:var(--hot);color:#170800;border-color:var(--hot)}
.uiSeg{display:flex;gap:6px}.uiSeg .uiTog{min-width:0;padding:8px 10px;font-size:13px;letter-spacing:.04em}
.uiRow input[type=range]{width:150px;accent-color:var(--hot)}
.uiCols{display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:14px;line-height:1.45}
.uiCols b,.uiJobs b{color:var(--amber)}.uiCols h4,.uiJobs h4{margin:0 0 6px;font:800 14px var(--ui-font);letter-spacing:.14em;text-transform:uppercase;color:#9fb0d6}
@media (max-width:520px){.uiCols{grid-template-columns:1fr}}
.uiIcon{position:fixed;z-index:4;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:rgba(11,18,38,.72);border:2px solid rgba(255,177,59,.35);color:var(--ink);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:0;cursor:pointer}
#uiPauseB{top:max(10px,env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left))}
#uiJob{position:fixed;z-index:3;top:max(10px,env(safe-area-inset-top));left:calc(max(12px,env(safe-area-inset-left)) + 56px);max-width:min(330px,calc(100vw - 190px));pointer-events:none;
 background:linear-gradient(180deg,rgba(19,28,56,.86),rgba(11,18,38,.86));border:1px solid rgba(255,177,59,.25);border-left:4px solid var(--hot);border-radius:10px;padding:6px 12px 7px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#uiJob .k{font:900 12px var(--ui-font);letter-spacing:.18em;text-transform:uppercase;color:var(--amber)}
#uiJob .t{font:900 19px/1.05 var(--ui-font);text-transform:uppercase;letter-spacing:.02em;margin-top:1px}
#uiJob .s{font:600 12px/1.3 system-ui,sans-serif;color:#c6cfe2;margin-top:3px}
#uiJob .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:6px;overflow:hidden;display:none}
#uiJob .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--hot),#ffe2a8);transition:width .25s}
#uiJob.done{border-left-color:#4ee27a}#uiJob.done .k{color:#7cf29a}
/* info panels never take a touch meant for the work under them (audit: the clamp panel swallowed hammer swipes) */
#fpanel,#fpanel *,#fchip,#lpanel,#lpanel *,#tpanel,#tpanel *,#ldpanel,#ldpanel *,#hpanel,#hpanel *,#rgpanel,#rgpanel *,#rglens,#wtip,#wcue,#hring,#guidePtr,#say,#uiBanner{pointer-events:none!important}
#uiBanner{position:fixed;z-index:6;left:50%;top:50%;transform:translate(-50%,-50%) scale(.85);opacity:0;pointer-events:none;text-align:center;transition:opacity .35s,transform .35s}
#uiBanner.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
#uiBanner.top{top:calc(env(safe-area-inset-top,0px) + 118px)}#uiBanner.top.show{transform:translate(-50%,0) scale(.7)}#uiBanner.top:not(.show){transform:translate(-50%,0) scale(.6)}
#uiBanner .k{display:inline-flex;align-items:center;gap:8px;font:900 15px var(--ui-font);letter-spacing:.2em;color:#04140a;background:#4ee27a;border-radius:6px;padding:5px 14px;transform:skewX(-8deg)}
#uiBanner .t{font:900 italic clamp(30px,7vh,48px)/1 var(--ui-font);text-transform:uppercase;margin-top:8px;color:#fff1c9;text-shadow:0 3px 0 #000,0 0 24px rgba(255,140,40,.6)}
#uiBanner .s{font:800 17px var(--ui-font);letter-spacing:.08em;text-transform:uppercase;color:#ffd9a0;margin-top:6px;text-shadow:0 2px 8px rgba(0,0,0,.9)}
#uiGhost{position:fixed;z-index:1;pointer-events:none;left:calc(max(20px,env(safe-area-inset-left)) + 70px);bottom:calc(max(20px,env(safe-area-inset-bottom)) + 70px);width:110px;height:110px;margin:0 0 -55px -55px;border-radius:50%;border:2px dashed rgba(255,177,59,.35);display:none;align-items:center;justify-content:center;font:900 13px var(--ui-font);letter-spacing:.2em;color:rgba(255,210,150,.55)}
#say{background:linear-gradient(180deg,rgba(19,28,56,.9),rgba(11,18,38,.9))!important;border:1px solid rgba(255,177,59,.25);border-radius:10px!important}
#say .who{display:inline-block;margin-right:8px;padding:1px 8px;border-radius:4px;background:var(--hot);color:#170800;font:900 13px/19px var(--ui-font);letter-spacing:.14em;vertical-align:1px;transform:skewX(-8deg)}
body.injob #say{bottom:max(16px,calc(env(safe-area-inset-bottom) + 8px));max-width:44vw}
/* look B, on the gear (Shad's answer 58): the crew's words are subtitles, no box. Phone: the top while you weld, clear of your thumb. PC: along the bottom */
#say#say{background:none!important;border:0!important;box-shadow:none!important;color:#f2efe8!important;font:500 clamp(16px,calc(.9vw + 6px),24px)/1.35 system-ui,sans-serif!important;width:max-content;text-shadow:0 1px 2px #000,0 0 6px #000,0 0 14px rgba(0,0,0,.8)!important;padding:4px 10px!important;max-width:min(760px,84vw)!important}
#say#say .who{display:inline!important;background:none!important;padding:0!important;margin-right:8px!important;color:#ffb347!important;font:700 .78em/1 var(--ui-font)!important;letter-spacing:.16em!important;transform:none!important;vertical-align:1px!important}
body.injob #say#say{max-width:min(760px,84vw)!important}
@media (pointer:fine){body.hooddown #say#say{top:auto!important;bottom:max(44px,calc(env(safe-area-inset-bottom) + 36px))!important}}
/* look B part 4: the title is the live jobsite, not blurred, the name big along the bottom, the menu a strip of words under it */
#uiTitle.home{align-items:flex-end!important;justify-content:flex-start!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:linear-gradient(180deg,rgba(4,6,10,0) 28%,rgba(4,6,10,.5) 55%,rgba(4,6,10,.92))!important}
#uiTitle.home .uiCard{width:auto;max-width:min(1200px,94vw);max-height:none;text-align:left;display:flex;flex-wrap:wrap;align-items:center;gap:6px 34px;padding:0 clamp(6px,3vw,70px) clamp(8px,5vh,60px);overflow:visible}
#uiTitle.home .uiCard::after{content:'';flex-basis:100%;height:0;order:3}
#uiTitle.home .uiLogo{order:0;flex-basis:100%;font:700 clamp(46px,10vh,108px)/.9 "Bahnschrift Condensed","Avenir Next Condensed",var(--ui-font);font-style:normal;letter-spacing:.02em;background:none;-webkit-background-clip:border-box;background-clip:border-box;color:#f1ede4;filter:drop-shadow(0 4px 16px rgba(0,0,0,.7));margin-bottom:clamp(6px,2vh,18px)}
#uiTitle.home .uiStripe{display:none}
#uiTitle.home .uiSub{order:1;flex-basis:100%;margin:0 0 6px;text-align:left;color:#d8d2c4}
#uiTitle.home .uiB{order:2;display:inline-block;width:auto;margin:0;min-height:0;padding:8px 0 6px;border:0;border-bottom:3px solid transparent;border-radius:0;background:none;box-shadow:none;color:#e6e2d8;font:700 clamp(18px,1.6vw,27px)/1 var(--ui-font);letter-spacing:.14em;text-shadow:0 2px 8px #000}
#uiTitle.home .uiB.main{color:#fff;border-bottom-color:#ff9a2e;background:none;box-shadow:none;font-size:clamp(20px,1.8vw,30px)}
#uiTitle.home .uiB:hover{color:#ffb347}
#uiTitle.home .uiShift,#uiTitle.home .uiTGw{order:4;margin:clamp(8px,2vh,16px) 0 0}
#uiTitle.home .uiTG{width:clamp(60px,9vh,86px)}
@media (max-width:600px){#uiTitle.home .uiCard{flex-direction:column;align-items:flex-start;gap:4px;padding-bottom:max(14px,env(safe-area-inset-bottom))}#uiTitle.home .uiCard::after{display:none}#uiTitle.home .uiLogo{font-size:clamp(46px,14vw,64px)}#uiTitle.home .uiB{padding:7px 0 5px;font-size:20px}#uiTitle.home .uiB.main{font-size:23px}#uiTitle.home .uiShift,#uiTitle.home .uiTGw{margin-top:6px}#uiTitle.home .uiTGw{align-self:flex-end;margin-top:-50px}#uiTitle.home .uiTG{width:64px}}/* the crew badge sits beside the role switch, not off the bottom of the screen */
@font-face{font-family:"Soapstone";src:url(parts/fonts/Caveat-600.woff2) format("woff2");font-display:swap}
/* look B part 3: the job's written in soapstone, the way a welder marks his pipe: no card, no box */
#uiJob#uiJob{background:none!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding:2px 4px!important}
#uiJob#uiJob .k{font:600 18px/1 "Soapstone",var(--ui-font)!important;letter-spacing:.02em!important;text-transform:none!important;color:#d9d4c8!important;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6)}
#uiJob#uiJob .t{font:600 clamp(28px,2.4vw,40px)/1 "Soapstone",var(--ui-font)!important;text-transform:none!important;letter-spacing:.01em!important;color:#f1ede4!important;text-shadow:0 0 1px rgba(255,255,255,.45),0 1px 3px #000,0 0 12px rgba(0,0,0,.65);transform:rotate(-1.5deg);transform-origin:left center;margin:1px 0 2px!important}
body:not(.hooddown) #uiJob#uiJob .s{color:#e6e9ee!important;text-shadow:0 1px 2px #000,0 0 8px #000;font-size:13px!important}
#uiJob#uiJob.done .k{color:#7cf29a!important}
#act{border-radius:14px!important;font:900 20px var(--ui-font)!important;letter-spacing:.06em;text-transform:uppercase;background:linear-gradient(180deg,#ffb13b,#ff7a12)!important;color:#170800!important;box-shadow:0 4px 0 #8a3a06,0 8px 24px rgba(255,120,30,.45);animation:uiPulse 1.6s ease-in-out infinite}
@keyframes uiPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.15)}}
#tdone{border-radius:12px!important;font:900 18px var(--ui-font)!important;letter-spacing:.06em;text-transform:uppercase;right:auto!important;bottom:auto!important;left:max(12px,env(safe-area-inset-left))!important;top:calc(max(10px,env(safe-area-inset-top)) + 96px)!important}
#tback{font:900 16px var(--ui-font)!important;letter-spacing:.06em;text-transform:uppercase;background:rgba(11,18,38,.78)!important;border:2px solid rgba(255,177,59,.35)!important}
#camb{width:46px;height:46px;padding:0!important;display:grid;place-items:center;border-radius:50%!important;background:rgba(11,18,38,.72)!important;border:2px solid rgba(255,177,59,.35)!important}
#fps{display:none;top:calc(max(10px,env(safe-area-inset-top)) + 52px)!important}
body.showfps #fps{display:block}
/* ---------- Comic book art style (Settings, Art style; body.comic, set from parts/looks.js's choice): titles and buttons in comic
   lettering (Bangers, SIL Open Font License, parts/fonts), cream panels in black ink, a yellow caption box for the job card, speech
   balloons for the crew, the end card as a page of panels. Every sentence stays in the plain font at its usual size. */
@font-face{font-family:"Bangers";src:url(parts/fonts/Bangers-Regular.woff2) format("woff2");font-display:swap}
body.comic{--ui-font:"Bangers","Avenir Next Condensed","Bahnschrift Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif;--ink2:#15120d}
body.comic .ui,body.comic #say,body.comic #uiJob,body.comic #act,body.comic #tdone,body.comic #tback{font-synthesis:none}
body.comic #uiTitle,body.comic #uiPause,body.comic #endcard{background:radial-gradient(circle,rgba(0,0,0,.3) 1.3px,transparent 1.9px) 0 0/8px 8px,linear-gradient(180deg,rgba(10,14,34,.5),rgba(10,14,34,.84));-webkit-backdrop-filter:none;backdrop-filter:none}
body.comic .uiLogo{position:relative;z-index:0;display:inline-block;margin:clamp(14px,4vh,34px) 0 clamp(8px,2vh,16px);padding:.12em .3em 0;font:400 clamp(44px,10vh,76px)/.92 var(--ui-font);font-style:normal;letter-spacing:.04em;
 background:none;-webkit-background-clip:border-box;background-clip:border-box;color:#ffe14d;filter:none;transform:rotate(-3deg);text-shadow:3px 0px 0 #000,-3px 0px 0 #000,0px 3px 0 #000,0px -3px 0 #000,3px 3px 0 #000,-3px -3px 0 #000,3px -3px 0 #000,-3px 3px 0 #000,6px 6px 0 #000}
body.comic .uiLogo::before{content:"";position:absolute;inset:-38% -16%;z-index:-1;clip-path:polygon(100.0% 50.0%,86.3% 57.2%,96.2% 69.1%,80.8% 70.6%,85.4% 85.4%,70.6% 80.8%,69.1% 96.2%,57.2% 86.3%,50.0% 100.0%,42.8% 86.3%,30.9% 96.2%,29.4% 80.8%,14.6% 85.4%,19.2% 70.6%,3.8% 69.1%,13.7% 57.2%,0.0% 50.0%,13.7% 42.8%,3.8% 30.9%,19.2% 29.4%,14.6% 14.6%,29.4% 19.2%,30.9% 3.8%,42.8% 13.7%,50.0% 0.0%,57.2% 13.7%,69.1% 3.8%,70.6% 19.2%,85.4% 14.6%,80.8% 29.4%,96.2% 30.9%,86.3% 42.8%);
 background:radial-gradient(circle,rgba(0,0,0,.26) 1.6px,transparent 2.1px) 0 0/7px 7px,radial-gradient(circle,#ffb13b 0 32%,#e8382b 72%)}
body.comic .uiSub{color:#ffe14d;font-weight:400;font-size:17px;letter-spacing:.12em;text-shadow:2px 0px 0 #000,-2px 0px 0 #000,0px 2px 0 #000,0px -2px 0 #000,2px 2px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000}
body.comic .uiH{font-weight:400;font-size:34px;letter-spacing:.05em;color:#ffe14d;text-shadow:2px 0px 0 #000,-2px 0px 0 #000,0px 2px 0 #000,0px -2px 0 #000,2px 2px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000,4px 4px 0 #000}
body.comic .uiB{border:3px solid #000;border-radius:6px;background:#fffdf3;color:var(--ink2);font:400 23px var(--ui-font);letter-spacing:.07em;box-shadow:4px 4px 0 #000}
body.comic .uiB.main{background:#ffd23f;color:var(--ink2);border:3px solid #000;font-size:28px;box-shadow:5px 5px 0 #000}
body.comic .uiB:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #000}
body.comic .uiPanel{background:#fffdf3;color:var(--ink2);border:3px solid #000;border-radius:4px;box-shadow:5px 5px 0 #000}
body.comic .uiPanel.bad{border-color:#c1121f;box-shadow:5px 5px 0 #c1121f}
body.comic .uiRow{border-bottom:2px solid rgba(0,0,0,.12)}
body.comic .uiPanel [style*="color"]{color:#3d3a33!important}body.comic .uiPanel b[style*="color"]{color:#b3400a!important}body.comic .uiPanel span[style*="#ff9a8a"]{color:#c1121f!important;font-weight:700}
body.comic .uiTog{background:#fff;color:var(--ink2);border:2px solid #000;font-weight:400;font-size:17px;letter-spacing:.08em}body.comic .uiSeg .uiTog{font-size:15px}
body.comic .uiTog.on{background:#ff8a1e;color:#000;border-color:#000}
body.comic .uiCols b,body.comic .uiJobs b{color:#b3400a}body.comic .uiCols h4,body.comic .uiJobs h4,body.comic .uiPanel h4{font-family:var(--ui-font);font-weight:400;font-size:18px!important;letter-spacing:.08em;color:#1d2f6f!important}
body.comic .uiShift{border:3px solid #000;background:#fffdf3;box-shadow:3px 3px 0 #000}body.comic .uiShift button{color:#000;font-weight:400;font-size:16px;letter-spacing:.1em}
body.comic .uiShift button.on{background:#ffd23f;color:#000;box-shadow:inset 0 0 0 2px #000}
body.comic .uiIcon,body.comic #camb{background:#fffdf3!important;color:#000;border:3px solid #000!important;box-shadow:3px 3px 0 #000;-webkit-backdrop-filter:none;backdrop-filter:none}
body.comic #uiJob{background:#ffe14d;border:3px solid #000;border-radius:3px;box-shadow:4px 4px 0 #000;-webkit-backdrop-filter:none;backdrop-filter:none;padding:5px 11px 7px}
body.comic #uiJob .k{color:#b3261e;font-weight:400;font-size:14px;letter-spacing:.12em}body.comic #uiJob .t{font-weight:400;font-size:23px;letter-spacing:.04em;color:#000}
body.comic #uiJob .s{color:#1c1a14;font-weight:600}body.comic #uiJob .bar{background:rgba(0,0,0,.18)}body.comic #uiJob .bar i{background:#e8382b}
body.comic #uiJob.done{background:#b9f2c4}body.comic #uiJob.done .k{color:#0b6b2a}
body.comic #uiBanner .k{font-weight:400;font-size:17px;letter-spacing:.12em;border:2px solid #000;box-shadow:3px 3px 0 #000}
body.comic #uiBanner .t{font-weight:400;font-style:normal;letter-spacing:.04em;color:#ffe14d;text-shadow:3px 0px 0 #000,-3px 0px 0 #000,0px 3px 0 #000,0px -3px 0 #000,3px 3px 0 #000,-3px -3px 0 #000,3px -3px 0 #000,-3px 3px 0 #000,6px 6px 0 #000}
body.comic #uiBanner .s{font-weight:400;font-size:20px;color:#fff;text-shadow:2px 0px 0 #000,-2px 0px 0 #000,0px 2px 0 #000,0px -2px 0 #000,2px 2px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000}
body.comic #say{background:#fff!important;color:var(--ink2);border:3px solid #000;border-radius:20px!important;box-shadow:3px 3px 0 rgba(0,0,0,.85);font-weight:600}
body.comic #say::before,body.comic #say::after{content:"";position:absolute;width:0;height:0;border-style:solid;border-color:#000 transparent transparent transparent}
body.comic #say::before{left:28px;bottom:-11px;border-width:11px 12px 0 0}body.comic #say::after{left:31px;bottom:-5px;border-width:7px 7px 0 0;border-color:#fff transparent transparent transparent}
body.comic #say .who{background:#000;color:#ffe14d;font-weight:400;font-size:15px;letter-spacing:.1em}
body.comic #act{font:400 25px var(--ui-font)!important;letter-spacing:.06em;border:3px solid #000!important;border-radius:8px!important;background:#ffd23f!important;color:#000!important;box-shadow:5px 5px 0 #000!important}
body.comic #tdone{font:400 21px var(--ui-font)!important;border:3px solid #000!important;box-shadow:4px 4px 0 #000!important}
body.comic #tback{font:400 19px var(--ui-font)!important;background:#fffdf3!important;color:#000!important;border:3px solid #000!important;box-shadow:3px 3px 0 #000}
/* the end card: a page of panels, one per result, the "up next" note as a caption box */
body.comic #endcard .uiCard{width:min(620px,94vw)}
@media (max-height:500px){body.comic .uiLogo{margin:4px 0 8px}}
body.comic #endcard .uiPanel:not(.bad){display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;background:transparent;border:0;box-shadow:none;padding:4px 6px 10px}
body.comic #endcard .uiPanel:not(.bad)>.uiRow{display:block;background:#fffdf3;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:8px 10px}
body.comic #endcard .uiPanel:not(.bad)>.uiRow span{display:block;font:400 19px var(--ui-font);letter-spacing:.06em;color:#b3261e}
body.comic #endcard .uiPanel:not(.bad)>.uiRow b{display:block;font-weight:700;color:var(--ink2);margin-top:2px}
body.comic #endcard .uiPanel:not(.bad)>div:not(.uiRow){grid-column:1/-1;background:#ffe14d;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:8px 10px;margin-top:2px!important;color:var(--ink2)!important}
@media (orientation:portrait){#uiJob{box-sizing:border-box;max-width:calc(100vw - 204px)}
 #say{bottom:max(124px,calc(env(safe-area-inset-bottom) + 114px))}
 body.injob #say{bottom:auto;top:calc(max(10px,env(safe-area-inset-top)) + 290px);max-width:84vw}
 #tdone{top:calc(max(10px,env(safe-area-inset-top)) + 124px)!important}#act{left:50%!important;right:auto!important;transform:translateX(-50%)}
 #uiGhost{left:calc(max(20px,env(safe-area-inset-left)) + 64px)}}
`;document.head.appendChild(css);
const el=(tag,id,html,cls)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(html!=null)e.innerHTML=html;document.body.appendChild(e);return e};
const btn=(label,fn,cls)=>{const b=document.createElement('button');b.className='uiB'+(cls?' '+cls:'');b.innerHTML=label;b.addEventListener('click',e=>{e.stopPropagation();fn()});return b};
let title,pause,job,banner,ghost,pauseB;
// ---------- screens
function card(box,nodes){box.innerHTML='';box.classList.remove('home');const c=document.createElement('div');c.className='uiCard';for(const n of nodes)c.appendChild(n);box.appendChild(c);return c}
const div=(html,cls)=>{const d=document.createElement('div');if(cls)d.className=cls;d.innerHTML=html;return d};
function showTitle(){UI.screen='title';PLAY.paused=!!PLAY._started;title.style.display='flex';pause.style.display='none';
 const started=!!PLAY._started;
 const sim=window.MODE==='weld',go=m=>{SET.mode=m;save();const u=new URL(location.href);for(const k of['mode','role','at','pipe'])u.searchParams.delete(k);title.querySelector('.uiCard').style.opacity=.5;location.replace(u.href)};/* the pipe and the crew are built while it loads */
 if(sim){card(title,[div("Welder's<br>Helper",'uiLogo'),div('','uiStripe'),div('8-inch pipe: root, hot pass, fill and cap','uiSub'),shiftPick(),btn(started?'Continue':'Start welding',play,'main'),btn('Crew day',()=>go('crew')),btn('How to play',()=>howTo(title,showTitle)),btn('Settings',()=>settings(title,showTitle))]);title.classList.add('home');return}
 card(title,[div("Welder's<br>Helper",'uiLogo'),div('','uiStripe'),shiftPick(),rolePick(),...(window.TOPGUNN?[div(TOPGUNN.svg('uiTG'),'uiTGw')]:[]),
  btn(started?'Continue':'Play',play,'main'),btn('Just weld: 8-inch',()=>go('weld')),btn('How to play',()=>howTo(title,showTitle)),btn('Settings',()=>settings(title,showTitle))]);title.classList.add('home')}/* look B: the live jobsite with a strip menu */
// day or night shift: the lights are built for one or the other while loading, so picking the other one restarts the game
function shiftPick(){const w=div('','uiShift'),cur=window.SHIFT==='day'?'day':'night';
 for(const[v,label,ic]of[['day','Day shift',I.sun],['night','Night shift',I.moon]]){const b=document.createElement('button');b.className=v===cur?'on':'';b.innerHTML=ic+label;b.setAttribute('aria-pressed',v===cur);
  b.addEventListener('click',e=>{e.stopPropagation();if(v===cur)return;SET.shift=v;save();const u=new URL(location.href);if(u.searchParams.has('shift')){u.searchParams.set('shift',v);location.replace(u.href)}else location.reload()});w.appendChild(b)}
 return w}
// helper or welder on the welding jobs: no restart needed, it only changes who holds the stinger from the root on
function rolePick(){const w=div('','uiShift uiRole'),cur=PLAY.role;
 for(const[v,label]of[['helper','Helper'],['welder','Welder']]){const b=document.createElement('button');b.className=v===cur?'on':'';b.textContent=label;b.setAttribute('aria-pressed',v===cur);
  b.addEventListener('click',e=>{e.stopPropagation();if(v===PLAY.role)return;PLAY.role=v;SET.role=v;save();let u=location.href;try{const q=new URL(location.href);if(q.searchParams.has('role')){q.searchParams.set('role',v);u=q.href}}catch(e){}
   /* the two bodies (Griff or the helper under your thumb) and every job's done-before-you-got-there state are set up while the game loads: load it again in the new role */
   w.textContent=v==='welder'?'Loading Griff…':'Loading the helper…';location.replace(u)});w.appendChild(b)}
 return w}
function play(){title.style.display='none';UI.screen=null;PLAY.paused=false;if(!PLAY._started){PLAY._started=true;
  if(PLAY.griffStart&&window.AMPS&&AMPS.stand()){const st=AMPS.stand();PLAY.state.x=st.x+.35;PLAY.state.z=st.z+1.1;PLAY.state.yaw=Math.atan2(PLAY.state.x,PLAY.state.z)}/* Griff starts by his truck, the joint ahead */const q=UI.held||[];UI.held=null;let d=400;for(const h of q.slice(0,2)){setTimeout(()=>PLAY.say(h[0],h[1]),d);d+=h[1]*1000}}}
function showPause(){if(UI.screen)return;UI.screen='pause';PLAY.paused=true;pause.style.display='flex';
 card(pause,[div('Paused','uiH'),btn('Resume',resume,'main'),btn('How to play',()=>howTo(pause,back)),btn('Settings',()=>settings(pause,back)),
  btn('Restart the shift',()=>location.reload()),btn('Quit to title',()=>{pause.style.display='none';showTitle()})]);function back(){UI.screen=null;showPause()}}
function resume(){pause.style.display='none';UI.screen=null;PLAY.paused=false}
function howTo(box,done){card(box,[div('How to play','uiH'),(()=>{const p=div(`<div class="uiCols">
 <div><h4>Phone</h4><b>Left thumb</b>: walk<br><b>Right thumb</b>: look around<br><b>Orange button</b>: do the job in front of you<br><b>Eye button</b>: first or third person</div>
 <div><h4>Computer</h4><b>W A S D</b> or arrows: walk<br><b>Drag the mouse</b>: look<br><b>E</b> or <b>Space</b>: do the job<br><b>C</b>: camera &nbsp; <b>Esc</b>: back / pause</div></div>
 <div style="margin-top:14px;font-size:14px;line-height:1.5;color:#d7dde2"><h4 style="margin:0 0 6px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#b9c0c7">The jobs</h4>
 Each job happens at the joint: walk there, tap the orange button, and the view drops to your hands. The card at the top says what's next.<br>
 <b style="color:#ffb070">1. Dry the frost off.</b> Finger on the pipe end, slide it round: the torch follows. Frost goes wet, then dry.<br>
 <b style="color:#ffb070">2. Buff the bevel.</b> 4.5" grinder with a knotted cup: slide your finger round the rim till it's bright an inch back.<br>
 <b style="color:#ffb070">3. Put the land on.</b> Grind flat on the end till there's a penny land all round, then swipe the file over each burr inside.<br>
 <b style="color:#ffb070">4. Signal the joint in.</b> Hold the arrows to talk the sideboom in: up, down, swing left or right, the middle stops it. Stop early, let it settle.<br>
 <b style="color:#ffb070">5. Set the clamp.</b> Two on the skid: flat bars is the tack clamp, humped bars the no-tack. Pick one, tap the joint to set it over.<br>
 <b style="color:#ffb070">6. Lock it, set the gap.</b> Pull the lever down past centre till it snaps. Spacing wedge in the tight spot: 4 lb hammer to drive it, ball-peen to trim. Check all round with a rod stub, then knock the wedge out.<br>
 <b style="color:#ffb070">7. Take out the hi-lo.</b> Hi-lo wedge or jack screw on the high side, or tap the pipe end into line with the 4 lb hammer. Hit soft: a hard one goes past.<br>
 <b style="color:#ffb070">8. Preheat.</b> Sweep the torch round both sides till the ring is green all round (no red), then tap Temp stick.<br>
 <b style="color:#ffb070">9. Tacks and the clamp.</b> Tack clamp: four tacks, then knock the hi-lo gear out, lever up, clamp back on the skid. No-tack: it stays on for the whole root and comes off after.<br>
 <span style="color:#ff9a8a">Never stand under the hanging joint.</span></div>`,'uiPanel');return p})(),btn('Back',done)])}
function settings(box,done){const rows=div('','uiPanel');
 const tog=(label,key,after)=>{const r=div(`<span>${label}</span>`,'uiRow'),b=document.createElement('button');b.className='uiTog';const paint=()=>{b.classList.toggle('on',!!SET[key]);b.textContent=SET[key]?'On':'Off'};paint();
  b.addEventListener('click',e=>{e.stopPropagation();SET[key]=!SET[key];paint();save();apply();after&&after()});r.appendChild(b);rows.appendChild(r)};
 tog('Sound','sound');
 const r=div('<span>Look speed</span>','uiRow'),sl=document.createElement('input');sl.type='range';sl.min='.4';sl.max='2';sl.step='.1';sl.value=SET.look;
 sl.addEventListener('input',()=>{SET.look=+sl.value;save();apply()});sl.addEventListener('pointerdown',e=>e.stopPropagation());r.appendChild(sl);rows.appendChild(r);
 tog('Third-person camera','third');tog('Show frame rate','fps');
 {// art style: Realistic (the default) or Comic book; switches straight away (parts/looks.js), saved as wh-settings.style
  const r=div('<span>Art style</span>','uiRow'),w=div('','uiSeg'),bs=[];
  const paint=()=>{const now=window.LOOK&&LOOK.n?'comic':'real';for(const b of bs){b.classList.toggle('on',b.dataset.k===now)}};
  for(const[k,t]of[['comic','Comic book'],['real','Realistic']]){const b=document.createElement('button');b.className='uiTog';b.textContent=t;b.dataset.k=k;bs.push(b);w.appendChild(b);
   b.addEventListener('click',e=>{e.stopPropagation();SET.style=k;save();if(window.LOOK)LOOK.set(k==='comic'?1:0);apply();paint()})}
  paint();r.appendChild(w);rows.appendChild(r)}
 {// welding (Shad 12 Dec): Apprentice (wider windows, the HOT/COLD meter, your helper calls it) or Journeyman (real tolerances, read the puddle)
  const r=div('<span>Welding<br><small style="font-weight:500;color:#9aa3ad">Journeyman: real tolerances, no meter.</small></span>','uiRow'),w=div('','uiSeg'),bs=[];
  const paint=()=>{for(const b of bs)b.classList.toggle('on',b.dataset.k===PLAY.level())};
  for(const[k,t]of[['apprentice','Apprentice'],['journeyman','Journeyman']]){const b=document.createElement('button');b.className='uiTog';b.textContent=t;b.dataset.k=k;bs.push(b);w.appendChild(b);
   b.addEventListener('click',e=>{e.stopPropagation();SET.level=k;save();paint()})}
  paint();r.appendChild(w);rows.appendChild(r)}
 {// lens shade (PLAN answer 32; 13 added 20 Dec, Shad): 9 to 13, read by play/hood.js every frame
  const r=div('<span>Lens shade<br><small style="font-weight:500;color:#9aa3ad">Lighter: more pipe and glare. Darker: the puddle and drop show better.</small></span>','uiRow'),w=div('','uiSeg'),bs=[];
  const paint=()=>{for(const b of bs)b.classList.toggle('on',+b.dataset.k===PLAY.shade())};
  for(const k of[9,10,11,12,13]){const b=document.createElement('button');b.className='uiTog';b.textContent=k;b.dataset.k=k;bs.push(b);w.appendChild(b);
   b.addEventListener('click',e=>{e.stopPropagation();SET.shade=k;save();paint()})}
  paint();r.appendChild(w);rows.appendChild(r)}
 {// calling your amps out loud (PLAN answers 55 and 56, play/listen.js): turning it on asks for the mic right away (this tap is the browser's permission moment)
  const r=div('<span>Call amps out loud<br><small style="font-weight:500;color:#9aa3ad">Say up, down, down two while you weld. Listens only while the arc is on; nothing leaves this device.</small></span>','uiRow'),b=document.createElement('button');b.className='uiTog';b.id='uiVoice';const paint=()=>{b.classList.toggle('on',PLAY.voice()===true);b.textContent=PLAY.voice()===true?'On':'Off'};
  b.addEventListener('click',e=>{e.stopPropagation();const v=PLAY.voice()!==true;PLAY.setVoice(v);if(v&&window.LISTEN)LISTEN.ask();paint()});paint();r.appendChild(b);rows.appendChild(r)}
 {// lessons (Shad 15 Dec: "we can even have that turn on and off"): one quick line after each pass on why it went the way it did (play/lessons.js)
  const r=div('<span>Lessons<br><small style="font-weight:500;color:#9aa3ad">One quick line after each pass: why it went right or wrong.</small></span>','uiRow'),b=document.createElement('button');b.className='uiTog';b.id='uiLes';const paint=()=>{b.classList.toggle('on',PLAY.lessons());b.textContent=PLAY.lessons()?'On':'Off'};
  b.addEventListener('click',e=>{e.stopPropagation();SET.lessons=!PLAY.lessons();save();paint()});paint();r.appendChild(b);rows.appendChild(r)}
 {// Beta (Shad, 20 Dec): the lab's welding engine drives the root's puddle (play/puddle.js betaStep); not done, will have bugs. Off by default
  const r=div('<span>Beta (not done, will have bugs or errors)<br><small style="font-weight:500;color:#9aa3ad">The new puddle engine from the lab runs the root\'s puddle. Off: the old puddle.</small></span>','uiRow'),b=document.createElement('button');b.className='uiTog';b.id='uiBeta';const paint=()=>{b.classList.toggle('on',PLAY.beta());b.textContent=PLAY.beta()?'On':'Off'};
  b.addEventListener('click',e=>{e.stopPropagation();SET.beta=!PLAY.beta();save();paint()});paint();r.appendChild(b);rows.appendChild(r)}
 {// graphics: light (phones) or the full look; changing it restarts the page
  const r=div('<span>High graphics<br><small style="font-weight:500;color:#9aa3ad">Glow, shadows, the whole crew. Restarts the game.</small></span>','uiRow'),b=document.createElement('button');b.className='uiTog';
  const hi=window.GFX!=='low';b.classList.toggle('on',hi);b.textContent=hi?'On':'Off';
  b.addEventListener('click',e=>{e.stopPropagation();SET.gfx=hi?'low':'high';save();location.reload()});r.appendChild(b);rows.appendChild(r)}
 {// root gap: what Kurt and Griff call a good gap (play/fitup.js reads PLAY.gapMM()); saved as wh-settings.gap
  const r=div('<span>Root gap</span>','uiRow'),w=div('','uiSeg'),bs=[];const paint=()=>{for(const b of bs)b.classList.toggle('on',b.dataset.k===(GAPS[SET.gap]?SET.gap:'1/16'))};
  for(const k of Object.keys(GAPS)){const b=document.createElement('button');b.className='uiTog';b.textContent=k+'"';b.dataset.k=k;bs.push(b);w.appendChild(b);
   b.addEventListener('click',e=>{e.stopPropagation();SET.gap=k;save();paint()})}
  paint();r.appendChild(w);rows.appendChild(r)}
 card(box,[div('Settings','uiH'),rows,btn('Back',done)])}
// ---------- the job tracker: what to do next, from where the game is. The order is PLAY.JOBS (play/play.js); a job only counts
// once its file is loaded (has:), so the card says "Job N of M" for what's actually playable today.
const TAP=()=>TOUCH?'Tap the orange button.':'Press E.',RIM=()=>TOUCH?'Slide your finger round the rim. ':'Drag the mouse round. ';
const st_=(o,k)=>o&&o.G&&o.G[k];
const JOBDEF={
 thaw:{t:'Dry the frost off',has:()=>!!window.__T,on:()=>st_(window.__T,'on'),s:()=>RIM()+'Torch it till it\'s dry all round.',bar:()=>__T.G.pct,walk:'Walk to the open pipe end with the torch. Follow the orange arrow.',ban:r=>`${r.time??''}${r.time!=null?' s · ':''}dry all round`},
 buff:{t:'Buff the bevel',has:()=>!!window.__B,on:()=>st_(window.__B,'on'),s:()=>RIM()+'Slow and steady.'+(__B.G.pct>.9?' Tap Done when it\'s bright.':''),bar:()=>__B.G.pct,walk:'Walk to the open pipe end. Follow the orange arrow.',
  ban:r=>r.clean==null||(r.misses&&(r.misses.length||r.flats.length))?null:`${r.clean}% bright · ${r.time} s`,redo:r=>r.wantTouch?'Touch up the bevel':null},
 land:{t:'Put the land on',has:()=>!!window.__LD,on:()=>st_(window.__LD,'on'),s:()=>__LD.G.phase==='file'||__LD.G.file?(TOUCH?'Swipe along the inside edge over each burr.':'Drag along the inside edge over each burr.'):RIM()+'Grind it flat to a penny land all round.',bar:()=>__LD.G.pct,walk:'Back to the open pipe end.',ban:r=>`${r.thin&&r.thin.length?'thin at '+r.thin.join(', '):'penny land all round'}`},
 hang:{t:'Set the clamp',has:()=>!!window.__F,on:()=>__F.status&&__F.status().job==='hang',s:()=>__F.status().hint,bar:()=>__F.status().bar,walk:'The clamps are on the skid by the joint.',ban:r=>`${r.kind==='notack'?'no-tack':'tack'} clamp on${r.tries>1?' · '+r.tries+' tries':''}`},
 lineup:{t:'Signal the joint in',has:()=>!!window.__L,on:()=>st_(window.__L,'on'),s:()=>TOUCH?'Hold the arrows to signal. Stop early, let it settle.':'W A S D or arrows to signal, Space stops. Stop early, let it settle.',walk:'Stand by the joint, out of the boom\'s way.',
  ban:r=>`${r.time} s · ${r.bumps?r.bumps+' bang'+(r.bumps>1?'s':''):'no bangs'}`},
 fit:{t:'Lock it, set the gap',has:()=>!!window.__F,on:()=>__F.status&&__F.status().job==='fit',s:()=>__F.status().hint,bar:()=>__F.status().bar,walk:'Back to the clamp.',ban:r=>`${PLAY.gapName?PLAY.gapName():'1/16"'} gap${r.hard?' · '+r.hard+' hard blow'+(r.hard>1?'s':''):''}`},
 hilo:{t:'Take out the hi-lo',has:()=>!!window.__F,on:()=>__F.status&&__F.status().job==='hilo',s:()=>__F.status().hint,bar:()=>__F.status().bar,walk:'Back to the clamp.',ban:r=>`worst hi-lo ${r.worst!=null?(+r.worst).toFixed(1)+' mm':'ok'}`},
 unclamp:{get t(){return PLAY.welder()?'Helper pulls the clamp':'Pull the clamp'},has:()=>!!window.__F,on:()=>{const g=__F.G;return __F.CP.on||g.job==='unclamp'&&(g.on||g.carry)&&!PLAY.job.unclamp},s:()=>__F.CP.on?'Your helper\'s pulling the clamp.':__F.status().hint,bar:()=>__F.CP.on?(window.CREWHAND?CREWHAND.bar:null):__F.status().bar,get walk(){return PLAY.welder()?'Your helper\'s pulling the clamp.':'Back to the clamp.'},ban:r=>r.kind==='notack'?'no-tack clamp off, back on the skid':'clamp off, back on the skid'},
 preheat:{t:'Preheat the joint',has:()=>!!window.__H,on:()=>st_(window.__H,'on'),s:()=>(TOUCH?'Slide your finger round the clock ring. ':'Drag the mouse round the clock ring. ')+'Get it green all the way round.',bar:()=>__H.G.pct,walk:'Back to the joint.',
  ban:r=>`${r.time} s · ${r.overheats?r.overheats+' hot spot'+(r.overheats>1?'s':''):'nice and even'}`}};
JOBDEF.amps={get t(){return PLAY.welder()?'Set your amps':'Set Griff\'s amps'},has:()=>!!window.AMPS,on:()=>AMPS.on(),s:()=>(TOUCH?'Drag the dial':'Drag the dial or use the arrows')+' to '+(PLAY.welder()?'the number for the root.':'Griff\'s number.'),get walk(){return PLAY.welder()?'Walk to the welder on your truck.':'Walk to the welder on Griff\'s truck.'},ban:r=>`set at ${r.set} amps`};
JOBDEF.check={t:'Check the fit-up',has:()=>!!window.__F&&PLAY.JOBS.includes('check'),on:()=>!!(__F.CK.fix||__F.G.on&&__F.G.job==='check'),
 s:()=>__F.CK.fix?'Your helper\'s fixing it. Have a coffee.':__F.status().hint,bar:()=>__F.CK.fix?(window.CREWHAND?CREWHAND.bar:null):__F.CK.seen.filter(Boolean).length/12,
 walk:'Walk up to the joint and check his fit-up.',ban:r=>r.ok?(r.wasted?'good, sent back for nothing':r.sentBack?'fixed, then good':'gap and hi-lo good'):'passed with spots out'};
JOBDEF.tack={get t(){return PLAY.welder()?'Tack it':'Help Griff tack it'},has:()=>!!window.__TK,on:()=>__TK.on(),s:()=>JOBDEF.root.s(),walk:'Back to the joint. Griff\'s ready to tack.',
 ban:r=>`${r.tacks||4} tacks`+(r.faults&&r.faults.length?` · ugly at ${[...new Set(r.faults.map(f=>f.clock))].slice(0,2).join(', ')} o'clock`:', all good')};
JOBDEF.bays={get t(){return PLAY.welder()?'Root between the bars':'Help Griff root the bays'},has:()=>!!window.__TK&&PLAY.JOBS.includes('bays'),on:()=>__TK.on(),s:()=>JOBDEF.root.s(),walk:'Back to the joint. Root goes in between the clamp bars first.',
 ban:r=>`${r.bays||4} bays rooted`+(r.faults&&r.faults.length?` · rough at ${[...new Set(r.faults.map(f=>f.clock))].slice(0,2).join(', ')} o'clock`:', all good')};
JOBDEF.root={get t(){return PLAY.welder()?'Run the root':'Help Griff on the root'},has:()=>!!window.__W,on:()=>{const p=__W.G.ph;return p!=='idle'&&p!=='done'},
 s:()=>__W.G.gm?((window.RUNROD&&RUNROD.card()))||({rod:'Griff\'s bringing you a rod.',strike:'Hood down.',stub:'Griff\'s knocking your stub out.',final:'Griff\'s knocking your stub out.',feather:'Griff\'s feathering your stop.',switch:'Over to the far side.'}[__W.G.ph]||'Watch your puddle. The eye button flips to over your shoulder.'):({stub:'Catch his hot stub when he holds it out. Tap it.',final:'Catch his hot stub when he holds it out. Tap it.',rod:'Hand him a rod, butt first: drag it from the can to his glove.',feather:(TOUCH?'Circle your finger':'Drag round')+' on the stop to feather it.',clamp:'Halfway: knock the clamp off. Tap it.',switch:'Over to the other side.'})[__W.G.ph]||'Watch the puddle. Be ready when he calls "Rod!"',
 walk:'Back to the joint. Griff\'s ready to strike.',ban:r=>r.faults&&r.faults.length?`${r.faults.length} spot${r.faults.length>1?'s':''} for the X-ray to find`:'clean root, both sides'};
for(const n of['rootgrind','hot','brush1','fill','brush2','cap','buffcap','mark'])JOBDEF[n]={t:n,has:()=>!!(window.__W&&__W.jobs&&__W.jobs[n]),on:()=>__W.jobs[n].on(),s:()=>__W.jobs[n].hint(),bar:()=>__W.jobs[n].bar&&__W.jobs[n].bar(),walk:'',ban:r=>r.line?'':''};
const SPOTS=(a,ok,bad)=>a&&a.length?`${bad} at ${a.slice(0,4).join(', ')} o'clock`:ok;
JOBDEF.rootgrind.ban=r=>SPOTS([...(r.tracksLeft||[]),...(r.humpsLeft||[])],(r.thin&&r.thin.length?'ground thin at '+r.thin.join(', '):'tracks open, stops down'),'left');
JOBDEF.hot.ban=r=>(r.late?'late start · ':'')+SPOTS(r.faults&&r.faults.map(f=>f.clock),'clean hot pass','trouble');
JOBDEF.brush1.ban=r=>SPOTS(r.slagLeft,'slag off all round','slag left');
for(const n of['fill','cap'])JOBDEF[n].ban=r=>SPOTS(r.faults&&r.faults.map(f=>f.clock),`clean ${n}`,'trouble')+(r.repairs&&r.repairs.length?` · ${r.repairs.length} fixed`:'');
JOBDEF.brush2.ban=r=>SPOTS(r.slagLeft,'slag off all round','slag left');JOBDEF.buffcap.ban=r=>SPOTS(r.slagLeft,'bright all round','crust left');JOBDEF.mark.ban=r=>r.text||'marked';

// the welding jobs describe themselves (play/weld.js: __W.jobs[name]={title,on(),hint(),bar(),walk}); fill in titles as they load
function jdef(n){const d=JOBDEF[n];if(window.__W&&__W.jobs&&__W.jobs[n]){const w=__W.jobs[n];d.t=w.title||d.t;d.walk=w.walk||d.walk}return d}
function tracker(){const list=(PLAY.JOBS||[]).filter(n=>JOBDEF[n]&&JOBDEF[n].has()&&(!window.WELDSIM||WELDSIM.SEQ.includes(n))),cur=PLAY._bl;
 let k,t,s,bar=null,done=false;const idx=list.findIndex(n=>!PLAY.job[n]);
 if(idx<0){k='Shift done';t='Weld\'s marked';s='The X-ray crew shoots it tonight.';done=true}
 else{const n=list[idx],d=jdef(n);k=`Job ${idx+1} of ${list.length}`;t=d.t;
  let on=false;try{on=!!d.on()}catch(e){}
  if(on){try{s=d.s()}catch(e){s=''}try{const b=d.bar&&d.bar();bar=b==null||isNaN(b)?null:b}catch(e){}}
  else if(window.WELDSIM)s=WELDSIM.next(n);
  else s=cur&&cur!=='Step over the pipe'?TAP():((d.walk||'')+(/arrow/i.test(d.walk||'')?'':' Follow the orange arrow.')).trim();
  const prev=list[idx-1]&&PLAY.job[list[idx-1]],redo=list[idx-1]&&JOBDEF[list[idx-1]].redo;// a job Griff wants touched up still shows first
  if(prev&&redo&&redo(prev)&&!on){t=redo(prev);k=`Job ${idx} of ${list.length}`;s=cur&&/Touch|Buff/.test(cur)?TAP():'Griff found spots. Back to the open pipe end.'}}
 if(job._k!==k+t+s){job._k=k+t+s;job.querySelector('.k').textContent=k;job.querySelector('.t').textContent=t;job.querySelector('.s').textContent=s;job.classList.toggle('done',done)}
 const bb=job.querySelector('.bar');bb.style.display=bar==null?'none':'block';if(bar!=null)bb.firstChild.style.width=Math.round(Math.min(1,bar)*100)+'%'}
// ---------- "job complete" banners
let banT=null;const seen={};
function bannerShow(t,s){banner.style.display='';banner.innerHTML=`<div class="k">${I.check} JOB COMPLETE</div><div class="t">${t}</div><div class="s">${s}</div>`;const busy=(PLAY.JOBS||[]).some(n=>{const d=JOBDEF[n];try{return d&&d.has()&&d.on()}catch(e){return false}});banner.classList.toggle('top',true);banner.classList.add('show');clearTimeout(banT);banT=setTimeout(()=>banner.classList.remove('show'),busy?1800:2400)}
const DONE_T={amps:'Amps set',root:'Root in',rootgrind:'Root ground',hot:'Hot pass in',brush1:'Slag off',thaw:'Frost off',buff:'Bevel buffed',land:'Land on',hang:'Clamp on',lineup:'Joint lined up',fit:'Locked and gapped',hilo:'Hi-lo out',preheat:'Joint preheated',tack:'Tacked',unclamp:'Clamp off',check:'Fit-up checked',bays:'Bays rooted'};
function watchJobs(){for(const n of PLAY.JOBS||[]){const r=PLAY.job[n];if(!r||r===seen[n])continue;seen[n]=r;if(r.skipped||!JOBDEF[n])continue;
 let sub=null;try{sub=JOBDEF[n].ban(r)}catch(e){}if(sub===null)continue;bannerShow(DONE_T[n]||(window.__W&&__W.jobs&&__W.jobs[n]&&__W.jobs[n].done)||jdef(n).t,sub||'')}}
// ---------- Griff's captions get a name tag
let sayAt=0,lastTool=null;const say0=PLAY.say;
// you're always Griff's helper, learning to weld (Shad, 15 Dec): on the stinger it's Griff beside you who does the talking, and you're never called Griff
const voice=t=>PLAY.welder&&PLAY.welder()&&/^Helper: /.test(t)?t.replace(/^Helper: /,'Griff: ').replace(/on your truck, Griff/,'on my truck').replace(/(,) Griff(?=[.,!?])/g,'$1 bud'):t;
PLAY.say=function(text,secs=4){text=voice(text);if(UI.screen==='title'&&!PLAY._started){(UI.held=UI.held||[]).push([text,secs]);return}
 say0(text,secs);sayAt=performance.now();const e=document.getElementById('say'),m=/^(.*?)\b(Griff|Dylan|Operator):\s*(.*)$/.exec(text);if(e&&m){e.textContent='';if(m[1])e.appendChild(document.createTextNode(m[1]));
  const w=document.createElement('span');w.className='who';w.textContent=m[2].toUpperCase();e.appendChild(w);e.appendChild(document.createTextNode(m[3]))}};
// ---------- build, and keep it in step every frame
addEventListener('DOMContentLoaded',()=>{
 title=el('div','uiTitle',null,'ui');pause=el('div','uiPause',null,'ui');
 for(const box of[title,pause])for(const ev of['pointerdown','pointerup','touchstart'])box.addEventListener(ev,e=>e.stopPropagation());
 pauseB=el('button','uiPauseB',I.pause,'uiIcon ui');pauseB.setAttribute('aria-label','Pause');pauseB.addEventListener('click',e=>{e.stopPropagation();showPause()});
 job=el('div','uiJob','<div class="k"></div><div class="t"></div><div class="s"></div><div class="bar"><i></i></div>','ui');
 banner=el('div','uiBanner','','ui');ghost=el('div','uiGhost','MOVE','ui');
 const cb=document.getElementById('camb');if(cb){cb.innerHTML=I.cam;cb.setAttribute('aria-label','Camera')}
 const tb=document.getElementById('tback');if(tb)tb.innerHTML='<span style="display:inline-flex;align-items:center;gap:4px">'+I.back+'Back</span>';
 const h=document.getElementById('hint');if(h&&!h.dataset.job)h.style.display='none';// the tracker says what to do now
 addEventListener('keydown',e=>{if(UI.screen&&e.code!=='Escape'&&e.code!=='KeyP'){e.stopImmediatePropagation();return}if(e.code==='Escape'||e.code==='KeyP'){const tbk=document.getElementById('tback');if(e.code==='Escape'&&tbk&&tbk.style.display==='block')return;
  if(UI.screen==='pause')resume();else if(!UI.screen)showPause()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!UI.screen&&PLAY._started)showPause()});
 apply();showTitle()});
const st0=PLAY.start;PLAY.start=function(){st0();apply();setTimeout(()=>STEPS.push(placeSay),0)};// placed last in each frame, after every job has shown or hidden its buttons
// one message strip (audit findings 17-19): the caption always sits just above whatever's at the bottom of the screen (the orange button,
// Griff's weld button, the signal pad, the amps panel), never over the middle of the work; a caption from before a job opened clears
const LOW=['tstrip','act','wbtn','sigpad','apanel','fchip','fpanel','ldpanel','hpanel','rglens','rgpanel','bcpanel','tpanel','tdone','hint','rdP','rdS','ndB','ctL']/* the angle pad, the hood button and Inside too: a subtitle sits clear of them */;
const RIGHT=['fpanel','ldpanel','lpanel','hpanel','rgpanel','tpanel','bpanel','wtip'];
function placeSay(){
 /* audit 2 (sideways, buff: a two-line card ran into Done): the Done button sits just under the card, whatever the card's height */
 {const td=document.getElementById('tdone');if(td&&job&&td.style.display!=='none'){const jb=job.getBoundingClientRect().bottom;if(jb>0)td.style.setProperty('top',Math.round(jb+10)+'px','important')}}
 if(job&&innerHeight>innerWidth){const jb=job.getBoundingClientRect().bottom;// held upright, the job panels sit just under the card, whatever its height
  for(const id of RIGHT){const b=document.getElementById(id);if(b&&b.style.display!=='none'&&jb>0)b.style.top=Math.round(jb+10)+'px'}}
 const e=document.getElementById('say');if(!e)return;let top=innerHeight;const w=Math.min(560,innerWidth*.84);let x0=(innerWidth-w)/2,x1=x0+w;
 /* audit 2 (sideways): slide the caption into the gap between panels hugging the bottom-left and bottom-right edges (the gap meter, the
    orange button) rather than lifting it over the work; it's only lifted if it doesn't fit between them */
 if(innerWidth>innerHeight){const w0=e.getBoundingClientRect().width;let L=0,Rr=innerWidth,sh=0;
  if(w0>40){for(const id of LOW){const b=document.getElementById(id);if(!b||b.style.display==='none')continue;const cs=getComputedStyle(b);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)continue;
    const r=b.getBoundingClientRect();if(r.width<2||r.bottom<innerHeight*.5)continue;if(r.left<innerWidth*.25)L=Math.max(L,r.right);else if(r.right>innerWidth*.75)Rr=Math.min(Rr,r.left)}
   const c0=innerWidth/2;let c=c0;if(c-w0/2<L+12)c=L+12+w0/2;if(c+w0/2>Rr-12)c=Rr-12-w0/2;if(c-w0/2>=L+12&&c+w0/2<=Rr-12)sh=Math.round(c-c0)}
  e.style.marginLeft=sh?sh+'px':''}else if(e.style.marginLeft)e.style.marginLeft='';
 {const er=e.getBoundingClientRect();if(er.width>40){x0=er.left-10;x1=er.right+10}}/* audit 2 (sideways frost): test against the caption's real width, so a panel at the edge doesn't lift it over the work */
 for(const id of LOW){const b=document.getElementById(id);if(!b||b.style.display==='none')continue;const cs=getComputedStyle(b);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)continue;
  const r=b.getBoundingClientRect();if(r.width>2&&r.top>innerHeight*.35&&r.right>x0&&r.left<x1)top=Math.min(top,r.top)}
 e.style.top='auto';e.style.bottom=top<innerHeight?(innerHeight-top+10)+'px':'max(16px,calc(env(safe-area-inset-bottom) + 8px))';
 if(PLAY.tool!==lastTool){if(PLAY.tool&&performance.now()-sayAt>600)e.style.opacity=0;lastTool=PLAY.tool}}
STEPS.push(()=>{if(!job)return;tracker();watchJobs();
 const B=window.__B&&__B.G,L=window.__L&&__L.G,inJob=!!PLAY.tool;document.body.classList.toggle('injob',inJob);
 /* audit 2: the last job's banner goes the moment the next job's view opens, so it never sits over that job's panels or the work */
 if(inJob&&!UI.wasInJob&&banner.classList.contains('show')){clearTimeout(banT);banner.classList.remove('show');banner.style.display='none'}UI.wasInJob=inJob;/* gone at once, no fade over the new job */job.style.display=UI.screen?'none':'block';pauseB.style.display=UI.screen?'none':'grid';
 ghost.style.display=TOUCH&&!inJob&&!UI.screen&&!(document.getElementById('ring').style.display==='block')?'flex':'none';
 const h=document.getElementById('hint');if(h)h.style.display=h.dataset.job?'block':'none'});
// ---------- the tool strip (line-up gear, Shad 12 Dec): six pictures along the bottom while you work at the joint; tap one to hold it.
// Any of them can be picked, so the wrong one can be too (play/fitup.js decides what it does). PLAY.strip.show(sel, onPick, keys?), .hide(), .sel
const STRIP=[['spacing','Spacing wedge'],['hilo','Hi-lo wedge'],['jack','Jack screw'],['drill','4 lb hammer'],['peen','Ball-peen'],['chip','Chipping hammer']];
function toolIcon(k){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),S='#2c2f33',F='#c9cdd1',W='#b0844f',B='#2457a6',ln=(w,col)=>{g.lineWidth=w;g.strokeStyle=col;g.lineCap='round';g.lineJoin='round'};
 const poly=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fillStyle=fill;g.fill();ln(3,'#0d0f12');g.stroke()};
 g.translate(48,48);
 if(k==='drill'){g.rotate(-.5);poly([[-5,-6],[5,-6],[6,40],[-6,40]],W);poly([[-30,-24],[30,-24],[34,-18],[34,-2],[30,4],[-30,4],[-34,-2],[-34,-18]],S);poly([[30,-22],[35,-17],[35,-3],[30,2]],F)}
 else if(k==='peen'){g.rotate(-.5);poly([[-4,-6],[4,-6],[5,42],[-5,42]],W);poly([[-26,-17],[-14,-14],[18,-17],[28,-20],[30,-12],[30,-2],[28,6],[18,3],[-14,0],[-26,3]],S);g.beginPath();g.arc(-28,-7,9,0,7);g.fillStyle=F;g.fill();ln(3,'#0d0f12');g.stroke()}
 else if(k==='chip'){g.rotate(-.5);poly([[-4,-4],[4,-4],[4,22],[-4,22]],'#c8a12a');poly([[-6,20],[6,20],[6,44],[-6,44]],'#1b1c1d');poly([[-40,-10],[-8,-15],[8,-15],[38,-12],[38,-8],[8,-3],[-8,-3]],S)}
 else if(k==='spacing'){g.rotate(.35);poly([[-1,40],[-7,-12],[-7,-36],[7,-36],[7,-12],[1,40]],S);g.beginPath();g.ellipse(0,-37,11,5,0,0,7);g.fillStyle=F;g.fill();ln(3,'#0d0f12');g.stroke()}
 else if(k==='hilo'){g.rotate(.35);poly([[-2,40],[-4,26],[-8,24],[-8,8],[-12,6],[-12,-10],[-16,-12],[-16,-34],[8,-34],[8,40]],S);poly([[-17,-40],[9,-40],[9,-34],[-17,-34]],F)}
 else if(k==='jack'){poly([[-36,-34],[36,-34],[36,-26],[-36,-26]],S);poly([[-5,-26],[5,-26],[5,14],[-5,14]],F);poly([[-14,-6],[14,-6],[14,8],[-14,8]],B);poly([[-8,14],[8,14],[3,42],[-3,42]],S)}
 return c}
const strip=document.createElement('div');strip.id='tstrip';const sCss=document.createElement('style');sCss.textContent=`
#tstrip{position:fixed;z-index:6;display:none;gap:5px;left:50%;transform:translateX(-50%);bottom:max(8px,calc(env(safe-area-inset-bottom) + 4px));touch-action:none}
#tstrip button{width:62px;padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;border-radius:12px;background:rgba(11,18,38,.8);border:2px solid rgba(255,177,59,.35);color:#f2efe8;
 font:800 10px/1.05 system-ui,sans-serif;letter-spacing:.01em;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
#tstrip button canvas{width:44px;height:44px;pointer-events:none}#tstrip button span{pointer-events:none;min-height:21px;display:flex;align-items:center}
#tstrip button.on{background:linear-gradient(180deg,#ffb13b,#ff7a12);border-color:#fff;color:#170800}
#tstrip button.off{opacity:.35}
body.comic #tstrip button{background:#fffdf3;border:3px solid #000;border-radius:8px;color:#000;box-shadow:3px 3px 0 #000}
body.comic #tstrip button.on{background:#ffd23f;border-color:#000}
@media (orientation:portrait){#tstrip button{width:min(60px,15vw)}body.strip-on #fchip{bottom:max(108px,calc(env(safe-area-inset-bottom) + 98px))!important}}
@media (orientation:landscape){#tstrip{left:auto;transform:none;right:max(12px,env(safe-area-inset-right))}}`;/* sideways: bottom right, clear of the gauge ring bottom left (the crew's line lifts over it: LOW in the caption placer) */document.head.appendChild(sCss);
const sBtn={};for(const[k,label]of STRIP){const b=document.createElement('button');b.dataset.k=k;b.appendChild(toolIcon(k));const t=document.createElement('span');t.textContent=label;b.appendChild(t);
 b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();if(b.classList.contains('off'))return;PLAY.strip.set(k,true)});sBtn[k]=b;strip.appendChild(b)}
document.body.appendChild(strip);
PLAY.strip={sel:null,cb:null,on:false,
 show(sel,onPick,keys){this.cb=onPick||null;this.on=true;strip.style.display='flex';document.body.classList.add('strip-on');for(const[k]of STRIP)sBtn[k].classList.toggle('off',!!keys&&!keys.includes(k));this.set(sel||null,false)},
 hide(){this.on=false;this.cb=null;strip.style.display='none';document.body.classList.remove('strip-on')},
 set(k,user){this.sel=k;for(const[n]of STRIP)sBtn[n].classList.toggle('on',n===k);if(user&&this.cb)this.cb(k);if(user&&window.SITE_SOUND&&SITE_SOUND.click)try{SITE_SOUND.click()}catch(e){}},
 spot(k){const b=sBtn[k];if(!b)return null;const r=b.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}};
})();
