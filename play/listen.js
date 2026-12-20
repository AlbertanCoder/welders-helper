// play/listen.js: call your amps out loud while you weld (ROADMAP Chapter 0 step 3; PLAN answers 55 and 56).
// The phone test page's word listener (TensorFlow's speech commands, run in the page: no voice leaves the device) hears up, down, two and five.
// play/voice.js turns them into amps, and they go in the same queue as the remote's buttons (RUNROD.callAmps), so your helper says it back and
// turns the machine. A bare "up" or "down" is your step on the remote (2, 5 or 10).
// The mic is on only while the arc is (and 3 s after it breaks, so a call made right at a rod's end still lands).
// One card before your first weld asks: Use my voice, or Skip. Settings > Call amps out loud changes it later.
// If the mic is refused or the listener won't load, the buttons carry on and your helper says so once.
// Tests: ?voice=1 turns it on with no card (tests/check_voice.py plays spoken calls through a pretend mic); ?manual=1 never shows the card
// unless ?voicecard=1 (which shows it even with a bot running the rod).
// The listener comes off the internet the first time (about 7 MB, then the browser keeps it). Chapter 16 bundles it with the Windows app.
(function(){
const LIB=['https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.21.0/dist/tf.min.js','https://cdn.jsdelivr.net/npm/@tensorflow-models/speech-commands@0.5.4/dist/speech-commands.min.js'],
 OURS=new Set(['up','down','two','five']),QS=location.search,FORCE=/[?&]voice=1/.test(QS),CARDT=/[?&]voicecard=1/.test(QS),TEST=/[?&]manual=1/.test(QS)&&!CARDT,HOLD=3;
// iPhone (Safari) only lets sound input run if it was started from a tap. The listener makes its own when the arc lights, which is no tap
// (your thumb's been down since before the strike), so Safari kept it paused and it heard nothing. So: one sound input of ours, made and woken on
// your taps (start, the card, the remote, any touch), and handed to the listener in place of a new one; the listener's close() keeps it.
// The listener was trained on sound at 44.1 kHz. A phone makes it at its own rate (often 48 kHz), so the browser never resamples the mic
// (a known trouble spot on iPhones), and each frame's spectrum is laid back onto 44.1 kHz's frequencies before the listener reads it: without
// that, at 48 kHz every pitch read about 9% off and "up five, down down, up" came through as "up, up" (tests/check_voice.py --phone --rate=48000).
// A computer asks for 44.1 kHz itself, as before. ?voicerate=48000 forces a rate, for that test.
const AC0=window.AudioContext||window.webkitAudioContext,PH=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches),RATE=+((QS.match(/[?&]voicerate=(\d+)/)||[])[1]||(PH?0:44100));let SH=null;
function remap(C){const mk=C.createAnalyser.bind(C);C.createAnalyser=()=>{const a=mk();if(Math.abs(C.sampleRate-44100)<1)return a;const get=a.getFloatFrequencyData.bind(a);let t=null;
  a.getFloatFrequencyData=o=>{if(!t||t.length!==a.frequencyBinCount)t=new Float32Array(a.frequencyBinCount);get(t);const r=44100/C.sampleRate,n=t.length-1;
   for(let i=0;i<o.length;i++){const x=i*r,j=Math.floor(x),f=x-j;o[i]=j<n?t[j]+(t[j+1]-t[j])*f:t[n]}};return a}}
function wake(){if(!AC0)return null;if(!SH||SH.state==='closed'){try{SH=RATE?new AC0({sampleRate:RATE}):new AC0()}catch(e){try{SH=new AC0()}catch(e2){SH=null;return null}}SH.close=()=>Promise.resolve();remap(SH)}
 if(SH.state!=='running'&&SH.resume)SH.resume().catch(()=>{});return SH}
for(const ev of['touchstart','touchend','pointerdown','click','keydown'])addEventListener(ev,()=>{if(L.on())wake()},{capture:true,passive:true});
let REC=null,LB=null,loading=null,RUN=null,MISS=0,LD=-9,TL=0,W=[],timer=0,offT=0,told=false,asked=false,cardEl=null,pausedByCard=false;
const L=window.LISTEN={state:'off',err:'',log:[],heard:[],fr:[],
 on:()=>FORCE||!!(window.PLAY&&PLAY.voice&&PLAY.voice()===true),
 // from a tap (the card, Settings): the browser's mic question comes up now, and the listener starts downloading
 ask(){if(L.state==='failed'){L.state='off';told=false}wake();/* a tap: the moment Safari lets the sound input run */
  if(window.isSecureContext===false){fail({name:'Insecure'});return}/* phones only give a page the mic over https (tests/serve_phone.py prints that address) */
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){fail({name:'NoMic'});return}
  navigator.mediaDevices.getUserMedia({audio:true}).then(s=>{s.getTracks().forEach(t=>t.stop());ready().catch(fail)}).catch(fail)}};
const load=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=()=>no(new Error('could not download '+u.split('/').pop()));document.head.append(e)});
function ready(){if(REC)return Promise.resolve();if(!loading)loading=(async()=>{if(!window.speechCommands)for(const u of LIB)await load(u);const r=speechCommands.create('BROWSER_FFT');await r.ensureModelLoaded();LB=r.wordLabels();REC=r})().catch(e=>{loading=null;throw e});return loading}
function fail(e){L.state='failed';const n=e&&e.name;L.err=n==='Insecure'?'needs the https address':n==='NotAllowedError'||n==='SecurityError'?'mic not allowed':n==='NotFoundError'||n==='NoMic'?'no mic':String(e&&e.message||e);
 if(n==='Insecure')secure();
 if(!told){told=true;window.PLAY&&PLAY.say&&PLAY.say(n==='Insecure'?"Griff: Can't hear you on this address. Use the https one, or hit the buttons.":"Griff: Can't hear you. Hit the buttons, I'll turn it.",3)}}
// on a plain http address (the home server's first port) a tap takes you to the same page on its https port, the next one up (tests/serve_phone.py)
function secure(){if(document.getElementById('lsSec'))return;const u='https://'+location.hostname+(location.port?':'+(+location.port+1):'')+location.pathname+location.search+location.hash;
 const c=document.createElement('a');c.id='lsSec';c.href=u;c.textContent='\ud83c\udfa4 Voice needs the secure address. Tap to open it';
 c.style.cssText='position:fixed;z-index:26;left:50%;top:calc(env(safe-area-inset-top) + 104px);transform:translateX(-50%);width:max-content;max-width:86vw;padding:10px 14px;border-radius:12px;background:rgba(14,16,18,.92);border:2px solid #ffb35a;color:#ffd9a8;font:800 14px/1.3 system-ui,sans-serif;text-align:center;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.45)';
 {const r=(document.getElementById('rrA')||{getBoundingClientRect:()=>({})}).getBoundingClientRect();if(r.height){/* just under the remote, clear of Griff's caption and the weld */c.style.left=Math.round(r.left)+'px';c.style.top=Math.round(r.bottom+10)+'px';c.style.transform='none';c.style.maxWidth='min(64vw,260px)';c.style.textAlign='left'}}
 for(const ev of['pointerdown','pointerup','pointermove','touchstart'])c.addEventListener(ev,e=>e.stopPropagation(),{passive:true});document.body.appendChild(c);setTimeout(()=>c.remove(),15000)}
async function start(){if(L.state!=='off')return;if(window.isSecureContext===false){fail({name:'Insecure'});return}L.state='starting';
 try{await ready();if(L.state!=='starting')return;
  const sh=wake(),kA=window.AudioContext,kW=window.webkitAudioContext;if(sh){const F=function(){return sh};window.AudioContext=F;if(kW)window.webkitAudioContext=F}
  try{await REC.listen(async r=>frame(r.scores),{probabilityThreshold:0,overlapFactor:.875,suppressionTimeMillis:0,invokeCallbackOnNoiseAndUnknown:true,audioTrackConstraints:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}finally{window.AudioContext=kA;if(kW)window.webkitAudioContext=kW}if(sh&&sh.state!=='running')sh.resume().catch(()=>{});L.rate=sh?sh.sampleRate:0;
  TL=performance.now();if(L.state==='starting')L.state='listening';else{try{REC.stopListening()}catch(e){}}}
 catch(e){fail(e)}}
function stop(){if(L.state==='starting'){L.state='off';return}if(L.state!=='listening')return;L.state='off';try{REC.stopListening()}catch(e){}RUN=null;MISS=0}
// every eighth of a second the listener scores its last second of sound. A word shows as a run of the same word about 0.85 s long, and each time
// it's said again straight after, the run grows about 0.55 s: so "down, down" is one run of about 1.4 s, counted as two. Its first 2 s after
// starting are left out: the mic waking up reads as a word (tests/check_voice.py: a made-up "up" 1.7 s in; the phone test page uses 1.2 s). Same rule as the phone test page (tuned with tests/check_listener.py).
function frame(sc){let b=0;for(let i=1;i<sc.length;i++)if(sc[i]>sc[b])b=i;let w=LB[b];const p=sc[b],t=performance.now();L.fr.push([Math.round(t-TL),w,Math.round(p*100)]);if(L.fr.length>600)L.fr.shift();/* the last 75 s of what it heard, for tuning */
 if(t-TL<2000)return;if(w==='down'&&p>=.5)LD=t;if(w==='go'&&t-LD<400)w='down';/* it hears 'down' and 'go' turn about */
 const ww=OURS.has(w)&&p>=.5?w:null;
 if(RUN&&ww===RUN.w){RUN.t1=t;RUN.n++;RUN.pk=Math.max(RUN.pk,p);MISS=0;return}
 if(RUN&&!ww&&MISS<1){MISS++;return}
 if(RUN){const r=RUN,d=(r.t1-r.t0)/1000+.12,k=r.w==='up'||r.w==='down'?Math.max(1,1+Math.round((d-.85)/.55)):1;RUN=null;if(r.n>=2&&r.pk>=.8)for(let i=0;i<k;i++)word(r.w)}
 MISS=0;if(ww)RUN={w:ww,t0:t,t1:t,n:1,pk:p}}
// 0.9 s with no new word and the call is done (the listener itself is about a second behind your voice)
function word(w){W.push(w);L.heard.push(w);if(L.heard.length>40)L.heard.shift();clearTimeout(timer);timer=setTimeout(take,900)}
function take(){const ws=W.join(' ');W=[];if(!window.VOICE||!window.RUNROD||!window.AMPS)return;const q=VOICE.parse(ws,RUNROD.by||5);if(!q.calls.length)return;
 const d=q.set!=null?q.set-Math.round(AMPS.amps):q.d;L.log.push({heard:ws,d,t:Math.round(performance.now())});if(d){RUNROD.callAmps(d);L.last={t:performance.now(),txt:'You: '+(d>0?'up ':'down ')+Math.abs(d)}}}
// on the remote, under its meter: a red dot while it listens, with the last call it heard beside it for 3.5 s, or why it can't hear you
function badge(){const a=document.getElementById('rrA');if(!a)return;let b=a.querySelector('.vc');if(!L.on()){if(b)b.textContent='';return}if(!b){b=document.createElement('div');b.className='vc';b.style.cssText='order:5;grid-column:1/-1;font:800 13px/1.25 system-ui,sans-serif;color:#cfd6dc;text-align:center;min-height:17px;white-space:normal;overflow:hidden;padding:3px 2px;border-radius:7px;background:rgba(0,0,0,.38)';a.appendChild(b)}
 /* the red dot stays on the whole time the mic is; the call you made sits beside it till your helper's had time to turn it (judge, 19 Dec: the call alone hid the dot) */
 const lc=L.last&&performance.now()-L.last.t<3500?L.last.txt:null,on=L.state==='listening',
  t=on?'\u25cf '+(lc||'Listening'):L.state==='starting'?'Mic\u2026':L.state==='failed'?(L.err==='needs the https address'?'Mic: use https':L.err==='mic not allowed'?'Mic: not allowed':L.err==='no mic'?'No mic':'Mic off'):(lc||'');
 if(b.textContent!==t){if(on){b.innerHTML='<span style="color:#ff4b3a;font-size:17px;vertical-align:-2px">\u25cf</span> ';const s=document.createElement('span');s.textContent=lc||'Listening';s.style.color=lc?'#ffb35a':'#ff8a7a';b.appendChild(s)}else{b.textContent=t;b.style.color=t.startsWith('You')?'#ffb35a':'#cfd6dc'}}}
// the card before your first weld (answer 56): one tap allows it, Skip keeps the buttons; the world holds still while it's up
function card(){if(cardEl)return;asked=true;const c=cardEl=document.createElement('div');c.id='lsCard';
 c.style.cssText='position:fixed;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,86vw);padding:18px 18px 14px;border-radius:16px;background:rgba(14,16,18,.92);border:2px solid rgba(255,255,255,.22);color:#f2efe8;font:500 15px/1.35 system-ui,sans-serif;text-align:left;box-shadow:0 8px 30px rgba(0,0,0,.5)';
 c.innerHTML='<div style="font:800 19px/1.2 system-ui,sans-serif;margin-bottom:8px">Call your amps out loud?</div><div>Say "up", "down" or "down two" while you weld, and your helper turns the machine.</div><div style="margin-top:8px;color:#b9c0c8;font-size:13px">The game listens only while the arc is on. Nothing you say leaves this device. You can change it in Settings.</div><div style="display:flex;gap:10px;margin-top:14px"><button id="lsYes" style="flex:1.3;padding:11px 8px;border-radius:10px;border:0;background:#ffb25a;color:#141210;font:800 15px system-ui,sans-serif">Use my voice</button><button id="lsNo" style="flex:1;padding:11px 8px;border-radius:10px;border:2px solid rgba(255,255,255,.3);background:transparent;color:#f2efe8;font:700 15px system-ui,sans-serif">Skip</button></div>';
 document.body.appendChild(c);if(window.PLAY&&!PLAY.paused){PLAY.paused=true;pausedByCard=true}
 const close=()=>{c.remove();cardEl=null;if(pausedByCard&&window.PLAY){PLAY.paused=false;pausedByCard=false}};
 for(const ev of['pointerdown','pointerup','pointermove','click'])c.addEventListener(ev,e=>e.stopPropagation());
 c.querySelector('#lsYes').addEventListener('click',()=>{PLAY.setVoice&&PLAY.setVoice(true);L.ask();close()});
 c.querySelector('#lsNo').addEventListener('click',()=>{PLAY.setVoice&&PLAY.setVoice(false);close()})}
L.card=card;
setInterval(()=>{if(!window.PLAY||!window.RUNROD||!window.WELD)return;const mine=RUNROD.active&&RUNROD.active();
 if(!asked&&!TEST&&!FORCE&&mine&&!(window.MYROD&&MYROD.demoing&&MYROD.demoing())/* not while Griff shows you the first inches */&&PLAY.voice&&PLAY.voice()==null&&!PLAY.paused&&(CARDT||!(RUNROD.RR&&RUNROD.RR.bot&&RUNROD.RR.bot!=='off')))card();
 badge();if(L.on()&&mine&&!PLAY.paused&&WELD.arcOn()){offT=0;start()}else if(L.state==='listening'||L.state==='starting'){offT+=.2;if(offT>=HOLD||PLAY.paused||!L.on())stop()}},200);
})();
