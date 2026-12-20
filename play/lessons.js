'use strict';
// play/lessons.js: one quick line after each pass: why it went the way it did (Shad 15 Dec: "more of an educational welding game", but "you don't want
// somebody to feel like they're in school", and "we can even have that turn on and off": Settings, Lessons). Two short sentences at most: what happened and
// the fix, said the way a welder would. It reads the weld record: how fast, how hot, how long an arc and what angle, right where it went wrong.
// Facts from research/welding_books_study.md (Lincoln's pressure pipeline guide and the crew's own videos).
// LESSONS.why('root'|'hot'|'fill'|'cap') -> the line.
(function(){
const PLAY=window.PLAY,TAU=Math.PI*2,N=96,avg=(a,k)=>a.reduce((s,x)=>s+(x.q[k]??(k==='v'||k==='amp'?1:0)),0)/(a.length||1),said={};
const pick=(k,a)=>{const i=(said[k]=(said[k]??-1)+1)%a.length;return a[i]};
// what your hand was doing in those spots, the biggest thing first
function cause(a){const v=avg(a,'v'),amp=avg(a,'amp'),air=avg(a,'air'),err=avg(a,'err');if(air>.45)return'arc';if(amp<.93)return'cold';if(v>1.3)return'fast';if(err>.45)return'laid';if(amp>1.08)return'hot';if(v<.75)return'slow';return''}
const THIN={arc:'Long arc, so the heat never got down in there. Keep the rod right in tight.',cold:'Not enough amps to burn in. Bring it up two and try again.',fast:"Too fast. The arc never sat long enough to melt the sides. Slow down.",laid:'Rod was laid over too far. Stand it up and the arc digs.'};
const L={
 root:{bt:"Too slow or too hot, so the keyhole opened up and fell through. When it opens, speed up.",
  ip:c=>({...THIN,fast:"Too fast, that's why it didn't go through. Slow down till you see a little keyhole behind the rod."})[c]||"No keyhole, no penetration. Push the rod in and slow down till you see one.",
  lf:"You were on one side of the gap, so the other side stayed cold. Keep the rod in the middle, touching both.",por:'Long arc lets air in, and air makes gas pockets. Drag the rod, keep it touching.',
  sb:"It sucked back inside. Underneath, push the rod in harder to hold the metal up.",xp:"Too much hanging inside. Ease off the push, or move a bit quicker.",drip:'Too hot underneath, so it dripped. Call it down about 10 before the bottom, or speed up.',tie:"A stop went in cold. Start back on the bead and run up into the keyhole.",
  good:["That little keyhole did it. You see it, you know it's going through.","Steady speed, tight arc, right in the middle. That's a root.","Rod length burned, about the same length of weld. That's the right speed."]},
 hot:{bt:"The root's thin, and you sat on it. On the hot pass, keep it moving.",ip:c=>({...THIN,fast:"Too fast. The hot pass is there to burn out the slag lines beside the root. Give it time."})[c]||"It's sitting on top. The hot pass has to dig, so run it hotter than the root.",
  lf:"You favoured one side. The slag's still sitting down the other one.",high:"Too hot underneath, so it sagged and dripped. Call it down about 10, and keep it moving.",por:'Long arc, so air got in. Same as the root: keep it tight.',tie:'A stop went in cold. Start back on the bead and run up into it.',
  good:["Hot and quick. That burns out the slag the grinder missed.","It melted the root's top and both sides. That's the whole job of a hot pass."]},
 fill:{bt:'Sat too long in one spot. Keep the puddle moving.',ip:c=>({...THIN,fast:"Too fast, so it came out low. Slow down and let it fill."})[c]||"It came out low. Slow down and let it fill.",
  lf:"The weave didn't reach the wall, so it just rolled over cold. Touch both sides, every swing.",high:"Too slow, so it piled up. Little quicker.",por:'Long arc lets air in. Keep it short, even when you weave.',tie:'A stop went in cold. Start back on the bead and run up into it.',
  good:["Wall to wall, every swing. That's what ties it in.","Just under flush. Leave the edges showing and your cap has a line to follow."]},
 cap:{bt:'Sat too long in one spot. Keep the puddle moving.',ip:c=>({...THIN,fast:"Too fast, so the cap's low. Slow down and let it build."})[c]||"The cap's low. Slow down and let it build.",
  lf:c=>c==='arc'?"Long arc ate the edges and didn't fill them back in. That's undercut. Keep it short.":"Didn't get out past the edge. That leaves undercut. Hold a hair longer on each side.",high:"Too slow, so it's too tall. Little quicker.",por:'Long arc lets air in. Keep it short, even when you weave.',tie:'A stop went in cold. Start back on the bead and run up into it.',
  good:["Little pause on each edge. That's how you keep undercut out.","Just past both edges and not too tall. That's a cap."]}};
function why(n){const A=window.CUTAWAY,j=PLAY.job[n],D=L[n];if(!A||!j||!D||j.skipped)return'';const S=[];for(let i=0;i<N;i++){const x=A.at(n,(i+.5)/N*TAU);if(x)S.push(x)}
 const k=j.faults||[],has=t=>k.some(f=>f.kind===t),T=A.TOL[n],big=f=>{const a=S.filter(f);return a.length>=2?a:null},fx=(t,a)=>typeof D[t]==='function'?D[t](cause(a||S)):D[t],root=n==='root';
 const bad={bt:(j.repairs||[]).some(r=>(r.kind||'bt')==='bt')||has('bt')?S:null,
  ip:big(root?x=>x.q.ip>.5:n==='hot'?x=>x.q.e<.5:x=>x.q.h<.6),lf:big(root?x=>x.q.ip<=.5&&(x.q.lf[0]>.5||x.q.lf[1]>.5):x=>x.s[0]>T||x.s[1]>T),por:big(x=>x.q.por>.5),
  sb:root&&has('sb')?S:null,xp:root&&has('xp')?S:null,drip:has('drip')?S:null,high:has('high')||has('crown')?S:null,tie:has('tie')?S:null};
 /* one thing only: the one there's the most of, a blow-through before anything */
 if(bad.bt&&D.bt)return D.bt;let b=null;for(const t of['ip','lf','por'])if(bad[t]&&(!b||bad[t].length>bad[b].length))b=t;if(b)return fx(b,bad[b]);
 for(const t of['sb','xp','drip','high','tie'])if(bad[t]&&D[t])return t==='high'&&k.some(f=>/too hot/.test(f.why))?'Too hot underneath, so it sagged and dripped. Call it down about 10 before the bottom.':fx(t);
 return k.length?'':pick(n,D.good)}
window.LESSONS={why,cause};
})();
