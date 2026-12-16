'use strict';
// play/weldcard.js: the end of the shift (Shad 12 Dec: "a pass-by-pass report, then the X-ray"). Once the weld's marked: one line per pass
// (root, hot pass, fill, cap) from PLAY.job.<pass>.faults and .repairs, how the cap looks, then the X-ray: every flaw buried in the weld
// that nobody fixed (lack of fusion, a burn-through, slag, a cold tie-in or lap, a crack, slag a brush left on). None: it shoots good.
// One or two spots: a repair at those clocks. Three or more: cut the whole joint out. Then Dylan's word. A blow-through your helper
// ground out and you re-welded costs time only, never an X-ray spot (Shad's pick).
(function(){
const PLAY=window.PLAY;
const XR={lof:'lack of fusion',por:'porosity',bt:'burn-through',slag:'slag',tie:'cold tie-in',lap:'cold lap',crack:'crack',drip:'a drip inside',sb:'sucked back inside',xp:'too much inside',hilo:'hi-lo'};
const LOOKS={uc:'undercut',crown:'crown too high',low:'underfilled',high:'sagged high'};
const PASSES=[['root','Root'],['hot','Hot pass'],['fill','Fill'],['cap','Cap']];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clk=a=>new Set(a).size>10?'nearly all the way round':[...new Set(a)].sort((x,y)=>x-y).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
const at=a=>new Set(a).size>10?clk(a):'at '+clk(a);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// a pass's line: clean, or what went wrong and where, and the blow-throughs that were ground out and fixed
function passLine(j){if(!j)return null;if(j.skipped)return'done before you got here';const by={};
 for(const x of j.faults||[]){const n=XR[x.kind]||LOOKS[x.kind]||x.kind;(by[n]=by[n]||[]).push(x.clock)}
 const bits=Object.keys(by).map(n=>`${n} ${at(by[n])}`),rq=k=>(j.repairs||[]).filter(r=>(r.kind||'bt')===k).map(r=>r.clock),rp=rq('bt'),rs=rq('stick');
 if(rp.length)bits.push(`${rp.length} blow-through${rp.length>1?'s':''} ground out and fixed (${clk(rp)})`);
 if(rs.length)bits.push(`${rs.length} stuck rod${rs.length>1?'s':''} ground out and fixed (${clk(rs)})`);
 return bits.length?bits.join('; '):'clean'}
// the X-ray: clock -> what's buried there
function xray(){const at={},add=(c,w)=>{(at[c]=at[c]||new Set()).add(w)};
 for(const[p]of PASSES){const j=PLAY.job[p];if(j&&!j.skipped)for(const x of j.faults||[])if(XR[x.kind])add(x.clock,XR[x.kind])}
 for(const b of['brush1','brush2']){const j=PLAY.job[b];if(j&&!j.skipped)for(const c of j.slagLeft||[])add(c,'slag')}
 return at}
function verdict(){const at=xray(),n=Object.keys(at).length;return{n,at,kind:n===0?'good':n<3?'repair':'cutout'}}
function looks(){const c=PLAY.job.cap,bc=PLAY.job.buffcap,bits=[];
 if(c&&!c.skipped)for(const k of['uc','crown','low']){const a=(c.faults||[]).filter(x=>x.kind===k).map(x=>x.clock);if(a.length)bits.push(`${LOOKS[k]} ${at(a)}`)}
 if(bc&&!bc.skipped&&(bc.slagLeft||[]).length)bits.push(`crust left on at ${clk(bc.slagLeft)}`);
 return bits.length?bits.join('; '):'a stack of dimes, buffed bright'}
const DY={good:["Shot good. …Don't let it go to your head. Next joint!","Clean film? Huh. Must be a full moon. Next joint, let's go!"],
 repair:["A repair. On MY spread. Cut it out at {c} and do it right!","Repair at {c}? That's another X-ray shot I'm paying for!"],
 cutout:["Cut it out. The whole fucking joint. Somebody get the bevel machine!","That's not a weld, that's a crime scene! Cut it out!"]};
function show(){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const v=verdict(),mk=PLAY.job.mark,row=(a,b,cls)=>`<div class="uiRow"><span>${a}</span><b style="text-align:right;font-weight:700${cls?';color:'+cls:''}">${b}</b></div>`;
 const head={good:['Accepted','#7ee2a0','It shoots good.'],repair:['Repair','#ffd23a',`Cut out and re-weld at ${clk(Object.keys(v.at).map(Number))}.`],cutout:['Cut out','#ff6a5a','Three or more spots: the whole joint gets cut out.']}[v.kind];
 const spots=Object.keys(v.at).map(Number).sort((a,b)=>a-b).map(c=>row(c+" o'clock",[...v.at[c]].join(', '),'#ffb3a8')).join('');
 const dy=pick(DY[v.kind]).replace('{c}',clk(Object.keys(v.at).map(Number)));
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Weld's done${mk&&mk.text?` · ${esc(mk.text)}`:''}</div>
  <div class="uiPanel" style="max-height:62vh;overflow:auto">
  <div class="uiH" id="wcX" style="font-size:20px;margin:0 0 4px">X-ray: <span style="color:${head[1]}">${head[0]}</span></div>
  <div style="color:#d6dcea;font-size:15px;margin-bottom:4px">${head[2]}</div><div id="wcFilm" role="button" aria-label="Look at the film up close"></div><div style="text-align:center;color:#aeb6c6;font-size:13px;margin:5px 0 8px">Tap the film to look closer</div>
  ${PASSES.map(([p,n])=>{const l=passLine(PLAY.job[p]);return l?row(n,esc(l),l==='clean'?'#7ee2a0':''):''}).join('')}
  ${row('The cap',esc(looks()))}${spots}
  <div id="wcDy" style="margin-top:12px;color:#ffd9a0;font-style:italic">Dylan: ${esc(dy)}</div></div>
  <button id="endagain" class="uiB main">Play again</button><button id="endstay" class="uiB">Keep looking around</button></div>`;
 e.style.display='flex';try{FILM.reset();FILM.put(e.querySelector('#wcFilm'))}catch(x){console.error('film',x)}e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'};
 W.shown=v.kind}
// once the weld's marked (not a ?at= start past it): the card a few seconds later, game time (the tests run the world faster)
const W={t:null,shown:null};
function step(dt){if(W.shown||!PLAY.job.mark||PLAY.job.mark.skipped)return;if(W.t==null)W.t=0;W.t+=dt;if(W.t>6)show()}
const st0=PLAY.start;PLAY.start=function(){st0();STEPS.push(step)};
window.__WC={XR,W,show,verdict,passLine,looks};
})();
