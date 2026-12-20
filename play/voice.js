// play/voice.js: calling your amps out loud (Shad, 16 Dec 2026). So far only the words: what a phone hears, turned into amps. The phone test page
// (phonetest/index.html) uses it first; the game hears you through play/listen.js (18 Dec), where a bare up or down is the remote's step.
//   "down" 5   "down down" 10   "up five" exactly 5   "down two" or "down to" exactly 2   "down five down five" 10   "town" is a down misheard
//   "down to 95" (90 or more) is where to set it, not how far
(function(){
const ONES={zero:0,one:1,won:1,two:2,three:3,tree:3,four:4,for:4,five:5,fives:5,six:6,seven:7,eight:8,ate:8,nine:9,ten:10,tens:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19},
 TENS={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90},
 DOWN=['down','downs','town','dawn','gown','doun','don','drown'],UP=['up','ups','upp','app','hup','op','yup'],SKIP=['a','an','by','another','about','maybe'];
const words=t=>String(t||'').toLowerCase().replace(/downtown/g,'down down').replace(/(up|down)(?=(up|down))/g,'$1 ').replace(/([a-z])(\d)/g,'$1 $2').replace(/(\d)([a-z])/g,'$1 $2').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
// a number starting at i: [value, how many words], or null
function num(w,i){const a=w[i];if(a==null)return null;if(/^\d+$/.test(a))return[+a,1];
 if((a==='one'||a==='a')&&w[i+1]==='hundred'||a==='hundred'){const k=a==='hundred'?1:2;let j=i+k;if(w[j]==='and')j++;const r=num(w,j);return r&&r[0]<100?[100+r[0],j-i+r[1]]:[100,k]}
 if(a in TENS){const b=ONES[w[i+1]];return b>0&&b<10?[TENS[a]+b,2]:[TENS[a],1]}
 if(a in ONES){if(ONES[a]===1&&w[i+1]in TENS){const r=num(w,i+1);return[100+r[0],1+r[1]]}/* "one twenty" */return[ONES[a],1]}return null}
// {d: amps up or down, set: a number to go to (or null), calls: each one as heard}
function parse(t,step){const w=words(t),calls=[],by=step||5;let d=0,set=null;/* step: what a bare up or down is worth, the remote's step (2, 5 or 10; 5 when not given) */
 for(let i=0;i<w.length;i++){const s=DOWN.includes(w[i])?-1:UP.includes(w[i])?1:0;if(!s)continue;let j=i+1;while(SKIP.includes(w[j])&&num(w,j+1))j++;let n=null;
  if(w[j]==='to'||w[j]==='too'){n=num(w,j+1);if(n)j++;else n=[2,1]}/* "down to" is "down two" */else n=num(w,j);
  if(n&&n[0]>=90){set=n[0];d=0;calls.push((s<0?'down to ':'up to ')+n[0]);i=j+n[1]-1;continue}
  if(n&&n[0]>0){d+=s*n[0];calls.push((s<0?'down ':'up ')+n[0]);i=j+n[1]-1}else{d+=s*by;calls.push((s<0?'down ':'up ')+by)}}
 return{d,set,calls}}
const V={words,parse};if(typeof module!=='undefined'&&module.exports)module.exports=V;else window.VOICE=V;
})();
