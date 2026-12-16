'use strict';
// play/film.js: the X-ray film of your own weld (Shad's plan: "a real picture of the film"). Not a canned picture: the steel you put in is worked out
// from the same record as the cutaway (play/cutaway.js section(), play/beadlog.js), all the way round, and the film is shaded by how much steel the
// X-ray had to get through. More metal comes out lighter (the bead, the root hanging inside), less comes out darker: a gap that never melted is a
// straight dark line, gas is round dark dots, slag is ragged dark patches, a suck-back is a soft dark band. Wires and lead numbers like a real one.
// A fault the judge counted that leaves no shape in the record (a cold tie-in, a crack, a burn-through) is drawn where it was counted, so the film and
// the verdict (play/weldcard.js) always agree.
//  FILM.make() -> {films:[3 canvases], marks:[{clock,kind,s}], seen}    FILM.put(box)  the little light box on the end card    FILM.open() the close look
(function(){
const PLAY=window.PLAY,TAU=Math.PI*2,PX=5,WIDE=44,H=WIDE*PX,NF=3,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)},ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>rnd(a*1.37+b*57.31);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
const clockAt=ph=>Math.round((((ph/TAU)*12)%12+12)%12)||12;
// what each one looks like on film, and what puts it there
const SAY={lof:['Not fused','A straight dark line. The steel there never melted together.'],por:['Gas pockets','Round dark dots. Air got into the puddle, usually from a long arc.'],bt:['Burn-through','A dark blob. The root fell out of the hole.'],slag:['Slag','Ragged dark patches. Slag that got welded over instead of cleaned off.'],
 tie:['Cold tie-in','A dark crescent across the bead, where one rod stopped and the next never melted in.'],lap:['Cold lap','A dark line down one side. The weave never reached the wall.'],crack:['Crack','A thin jagged line. The worst one there is.'],drip:['Drip inside','A bright spot. Extra metal hanging inside the pipe.'],
 sb:['Sucked back','A soft dark band down the middle. The root pulled up into the pipe.'],xp:['Too much inside','A bright stripe down the middle. Too much root hanging in there.'],hilo:['Hi-lo','One side lighter than the other. The pipe ends never lined up.']};
// ---------- mm of steel the X-ray goes through, against the bare pipe wall: one profile across the joint at one spot round it
const ROWS=H,xOf=j=>(j+.5)/PX-WIDE/2;
function profile(ph,i,hit){const A=window.CUTAWAY,G=A.geo,S=A.section(ph),out=new Float32Array(ROWS),g=S.g,hw=G.hwAt(g,0),n=S.L.length;if(!n)return out;
 const top=S.L[n-1],e=G.ends(S,top),root=S.L[0],q=root.q,ip=q.ip>.5,b=Math.max(1.75+.35*(q.w-.75)+.25*Math.max(0,q.pen)+.5*(ns(i*.17,21)-.5),g/2+.15),eat=[0,1].map(k=>.5*(ns(i*.31,60+k*9)-.35)),lump=.8+.45*ns(i*.13,33),wob=.35*(ns(i*.11,3)-.5),c=clockAt(ph),T=A.TOL;
 const line=(x0,w,d)=>{for(let j=Math.max(0,(x0-w*2+WIDE/2)*PX|0);j<Math.min(ROWS,(x0+w*2+WIDE/2)*PX);j++){const t=(xOf(j)-x0)/w;out[j]-=d*Math.exp(-t*t*1.6)}};
 for(let j=0;j<ROWS;j++){const x=xOf(j),k=x<0?0:1,a=Math.abs(x);let v=0;
  if(a<e[k]){const t=x<0?x/e[0]:x/e[1];v+=top.cr*Math.pow(1-t*t,top.n==='cap'?.6:.75)-top.top}else if(a<hw)v-=Math.min((hw-a)/.577,Math.max(.4,top.top+.5));
  const y=x/b;if(ip){if(a<g/2+.1-eat[k])v-=(G.WT-root.bot)*lump}else if(Math.abs(y)<1){const h=1-y*y;v+=q.pen*lump*Math.pow(h,q.pen>0?.62:.8)+(q.drip>.3?2.6*q.drip*Math.exp(-y*y*7):0)}out[j]=v}
 if(ip)hit('lof',c,i,0);else for(const k of[0,1])if(q.lf[k]>.5){const x=(k?1:-1)*(g/2+.25);line(x,.22,1.5);hit('lof',c,i,x)}
 if(!ip&&q.pen<-.35)hit('sb',c,i,0);if(q.pen>2.9)hit('xp',c,i,0);if(q.drip>.5)hit('drip',c,i,0);
 S.L.forEach((l,z)=>{const last=z===n-1,w=G.hwAt(g,l.top);
  if(l.slag>.1&&!last)for(const k of[-1,1]){const m=ns(i*.23+k*40,z);if(m>.34){line(k*(w-.3)+wob,.34+.2*m,(.7+1.5*Math.min(1,l.slag))*Math.min(1,(m-.34)*4));hit('slag',c,i,k*w)}}
  if(l.crust&&!last)for(let j=0;j<ROWS;j++){const x=xOf(j);if(Math.abs(x)<w){const m=ns(i*.30+z*31,x*.75+9);if(m>.56)out[j]-=Math.min(1.9,(m-.56)*9)*l.crust}}if(l.crust&&!last)hit('slag',c,i,0);
  if(l.n!=='root')for(const k of[0,1])if(l.s[k]>T[l.n]){if(l.n==='cap')line((k?1:-1)*(Math.min(e[k],hw)+.25),.35,1.1);else{const x=(k?1:-1)*(w-.1);line(x,.3,1.25);hit(l.n==='fill'?'lap':'lof',c,i,x)}}
  if(l.q.por>.35&&i%3===0)hit.dot(i,l,z,w,c)});
 return out}
// ---------- the whole way round, unrolled: s is mm from 12 o'clock
function make(){const C=TAU*PR*1000,N=Math.ceil(C),faults=judged(),tr={},dots=[],hit=(kind,c,i,x)=>{const k=kind+c,t=tr[k]=tr[k]||{kind,clock:c,n:0,s:0,x:0,c0:null};if(t.c0==null)t.c0=i;const d=i-t.c0>N/2?i-N:i;t.n++;t.s+=d;t.x+=x};
 hit.dot=(i,l,z,w,c)=>{const m=1+(rnd(i*3+z)*3*l.q.por|0);for(let k=0;k<m;k++)dots.push([i+rnd(i+k*7)*3,(rnd(i*5+k*11+z)-.5)*1.5*w,.32+.42*rnd(i*9+k*3+z)]);hit('por',c,i,0)};
 const P=[];for(let i=0;i<N;i++)P.push(profile((i+.5)/N*TAU,i,hit));
 // counted by the judge, no shape in the record: put it where it was counted
 const add=[],marks=[];for(const f of faults){const t=tr[f.kind+f.clock];if(t&&t.n>2){marks.push({clock:f.clock,kind:f.kind,s:((t.s/t.n)%C+C)%C,x:t.x/t.n,len:t.n});continue}const s=((f.clock%12)/12*C+(rnd(f.clock*7+f.kind.length)-.5)*18+C)%C;add.push({...f,s});marks.push({clock:f.clock,kind:f.kind,s,x:0,len:12,put:true})}
 const W=Math.round(C/NF*PX),films=[];for(let f=0;f<NF;f++){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true}),I=x.createImageData(W,H),D=I.data,E=extra(W,f,C,add,dots);
  for(let u=0;u<W;u++){const s=f*C/NF+u/PX,a=cl(s/C*N-.5,0,N-1),i0=a|0,i1=(i0+1)%N,t=a-i0,A=P[i0],B=P[i1],dn=s<C/2?1:-1,swell=.26*(ns(s*.09,5)-.5);
   for(let j=0;j<H;j++){const y=xOf(j),v=A[j]*(1-t)+B[j]*t,in_=Math.abs(y)<5.6&&v>.05;let m=v+E[j*W+u]+swell*(in_?1:.2);
    if(in_)m+=.085*Math.sin((s+dn*y*y*.085)*3.7+1.6*ns(s*.35,y*.3));/* the ripples, arced back the way it ran */
    const gr=(Math.random()+Math.random()-1)*8.5,L=cl(66+31*m+(m>2.6?(m-2.6)*-14:0)+gr,6,246),o=(j*W+u)*4;D[o]=L*.91;D[o+1]=L*.97;D[o+2]=Math.min(255,L*1.06);D[o+3]=255}}
  x.putImageData(I,0,0);lead(x,f,C,W);films.push(c)}
 return{films,marks,C,traced:tr}}
// shapes drawn in mm of steel, so they sit in the film and not on top of it
function extra(W,f,C,add,dots){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true}),Y=y=>(y+WIDE/2)*PX,out=new Float32Array(W*H);x.fillStyle='#808080';x.fillRect(0,0,W,H);
 const at=s=>{let d=s-f*C/NF;if(d>C/2)d-=C;if(d<-C/2)d+=C;return d*PX},dark=a=>`rgba(0,0,0,${a})`,lite=a=>`rgba(255,255,255,${a})`;x.lineCap='round';x.lineJoin='round';
 for(const[s,y,r]of dots){x.fillStyle=dark(.62);x.beginPath();x.arc(at(s),Y(y),r*PX,0,TAU);x.fill()}
 for(const a of add){const u=at(a.s);if(u<-60||u>W+60)continue;const R=k=>rnd(a.s+k*3.3),path=(pts,w,st)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(u+p[0]*PX,Y(p[1])):x.moveTo(u+p[0]*PX,Y(p[1])));x.lineWidth=w*PX;x.strokeStyle=st;x.stroke()};
  if(a.kind==='crack'){const p=[];for(let i=0;i<=16;i++)p.push([i-8,(R(i)-.5)*1.1]);path(p,.22,dark(.85))}
  else if(a.kind==='tie'){const p=[];for(let i=0;i<=10;i++){const t=i/5-1;p.push([1.6*t*t,t*2.6])}path(p,1.1,dark(.28));path(p,.45,dark(.6))}
  else if(a.kind==='bt'){for(const[r,st]of[[3.6,lite(.3)],[2.7,dark(.45)],[1.8,dark(.6)]]){x.fillStyle=st;x.beginPath();for(let i=0;i<=14;i++){const t=i/14*TAU,m=r*(.82+.36*R(i%14));x.lineTo(u+Math.cos(t)*m*1.2*PX,Y(Math.sin(t)*m))}x.fill()}}
  else if(a.kind==='por'){for(let i=0;i<9;i++){x.fillStyle=dark(.62);x.beginPath();x.arc(u+(R(i)-.5)*14*PX,Y((R(i+20)-.5)*6),(.3+.45*R(i+40))*PX,0,TAU);x.fill()}}
  else if(a.kind==='slag'){for(let i=0;i<4;i++)path([[i*3.4-7,-2+R(i)*4],[i*3.4-5+R(i+9)*1.5,-2+R(i)*4+.4]],.6+.6*R(i+5),dark(.6))}
  else if(a.kind==='drip'||a.kind==='xp'){x.fillStyle=lite(a.kind==='xp'?.4:.75);x.beginPath();x.ellipse(u,Y(0),(a.kind==='xp'?8:1.7)*PX,1.5*PX,0,0,TAU);x.fill()}
  else if(a.kind==='sb'){x.fillStyle=dark(.35);x.beginPath();x.ellipse(u,Y(0),9*PX,1.2*PX,0,0,TAU);x.fill()}
  else if(a.kind==='hilo'){x.fillStyle=dark(.22);x.fillRect(u-14*PX,Y(.6),28*PX,H);path([[-14,.6],[14,.6]],.3,dark(.4))}
  else{const y=a.kind==='lap'?3.2:.9;path([[-7,y],[7,y+.1]],.45,dark(.7))}}
 // soften a touch, then grey to mm
 const c2=document.createElement('canvas');c2.width=W;c2.height=H;const z=c2.getContext('2d',{willReadFrequently:true});z.drawImage(c,0,0);z.globalAlpha=.25;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])z.drawImage(c,a,b);
 const d=z.getImageData(0,0,W,H).data;for(let i=0;i<out.length;i++)out[i]=(d[i*4]-128)/128*2.3;return out}
// lead letters, the clock numbers and the wires: lead stops the X-ray, so they come out clear
function lead(x,f,C,W){x.save();x.fillStyle='rgba(232,240,248,.93)';x.strokeStyle='rgba(232,240,248,.9)';x.textBaseline='middle';x.textAlign='center';x.shadowColor='rgba(232,240,248,.6)';x.shadowBlur=2;
 for(let k=0;k<=12;k++){const u=(k/12*C-f*C/NF)*PX;if(u<-30||u>W+30)continue;x.font='800 25px "Arial Narrow",system-ui,sans-serif';x.fillText(String(k%12||12),cl(u,20,W-20),22);x.beginPath();x.moveTo(u,38);x.lineTo(u-5,47);x.lineTo(u+5,47);x.fill()}
 x.font='800 20px "Arial Narrow",system-ui,sans-serif';x.textAlign='left';x.fillText(`TOP GUNN   ${window.PIPE||12} IN   .250   FILM ${f+1}`,W*.30,H-20);
 // six wires across the weld, thick to thin: if you can see the thin ones, it's a good picture
 x.shadowBlur=0;for(let i=0;i<6;i++){x.globalAlpha=.62-.085*i;x.lineWidth=Math.max(.8,3-.42*i);x.beginPath();x.moveTo(W*.80+i*21,H*.24);x.lineTo(W*.80+i*21,H*.80);x.stroke()}x.restore()}
// everything the verdict counts, one entry per clock and kind
function judged(){const X=window.__WC.XR,out=[],had={};const add=(clock,kind)=>{const k=kind+clock;if(!had[k]){had[k]=1;out.push({clock,kind})}};
 for(const p of['root','hot','fill','cap']){const j=PLAY.job[p];if(j&&!j.skipped)for(const f of j.faults||[])if(X[f.kind])add(f.clock,f.kind)}for(const b of['brush1','brush2']){const j=PLAY.job[b];if(j&&!j.skipped)for(const c of j.slagLeft||[])add(c,'slag')}return out}
let F=null;const get=()=>F||(F=make());
// the marks: yellow grease pencil, the way the film reader circles one
function pencil(x,m,u,k,txt){const rx=Math.max(8,cl(m.len*.5,0,16)+4)*PX*k,ry=7*PX*k,y=(WIDE/2+cl(m.x||0,-4,4))*PX*k;x.save();x.strokeStyle='#ffd23a';x.lineWidth=Math.max(1.5,2.6*k);x.lineCap='round';x.beginPath();for(let i=0;i<=30;i++){const t=i/30*TAU*1.06-.5,r=1+.05*Math.sin(t*3+m.s);const X=u+Math.cos(t)*rx*r,Y=y+Math.sin(t)*ry*(1+.04*Math.cos(t*2+m.s));i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke();
 if(txt){x.font=`800 ${Math.max(13,17*k)}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='top';x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.75)';x.strokeText(SAY[m.kind][0],u,y+ry+4);x.fillStyle='#ffd23a';x.fillText(SAY[m.kind][0],u,y+ry+4)}x.restore()}
const jm=()=>!!(PLAY.level&&PLAY.level()==='journeyman');
// ---------- on the end card: three films on a light box
function put(box){const d=get(),c=document.createElement('canvas'),w=Math.round(Math.min(900,(box.clientWidth||330)*Math.min(2.5,devicePixelRatio||1))),k=w/d.films[0].width,h=Math.round(H*k),gap=Math.round(w*.014);c.width=w;c.height=h*NF+gap*(NF-1);const x=c.getContext('2d');x.fillStyle='#eef4f7';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
 d.films.forEach((f,i)=>x.drawImage(f,0,i*(h+gap),w,h));if(!jm())for(const m of d.marks){const f=Math.min(NF-1,m.s/(d.C/NF)|0);x.save();x.translate(0,f*(h+gap));pencil(x,m,(m.s-f*d.C/NF)*PX*k,k);x.restore()}
 c.style.cssText='display:block;width:100%;border-radius:4px;pointer-events:none';box.innerHTML='';box.style.cssText+=';background:#eef4f7;padding:5px;border-radius:9px;grid-column:1/-1;box-shadow:0 0 26px rgba(214,236,255,.35);cursor:zoom-in;touch-action:manipulation';box.appendChild(c);box.onclick=open}
// ---------- the close look: one film wide across the light box, drag to go round
let el=null,cv=null,nm=null,tx=null,bt=null,on=false,s=0,ts=0,pid=null,px=0,show=true,raf=0;
function build(){const st=document.createElement('style');st.textContent=`#flE{position:fixed;inset:0;z-index:60;display:none;background:#07090b;color:#f2efe8;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}
#flE .t{position:absolute;left:0;right:0;top:max(20px,env(safe-area-inset-top));text-align:center;font:800 22px/1.2 system-ui,sans-serif}#flE canvas{position:absolute;left:0;top:14%;width:100%;height:46%}
#flE .n{position:absolute;left:18px;right:18px;top:63%;text-align:center;font:800 20px/1.25 system-ui,sans-serif}#flE .x{position:absolute;left:24px;right:24px;top:calc(63% + 32px);text-align:center;font:500 16px/1.4 system-ui,sans-serif;color:#d6dcea}
#flE .h{position:absolute;left:0;right:0;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 62px);text-align:center;font:600 14px/1.3 system-ui,sans-serif;color:rgba(242,239,232,.6)}#flE .b{position:absolute;left:0;right:0;bottom:max(20px,env(safe-area-inset-bottom));display:flex;gap:12px;justify-content:center}
#flE button{height:50px;padding:0 24px;border:0;border-radius:14px;font:800 16px/1 system-ui,sans-serif;background:#ffb13b;color:#170800}#flE button.m{background:rgba(14,16,18,.85);color:#f2efe8;border:2px solid rgba(255,177,59,.8)}
@media (orientation:landscape){#flE .t{font-size:17px;top:8px}#flE canvas{top:11%;height:50%}#flE .h{display:none}}`;document.head.appendChild(st);
 el=document.createElement('div');el.id='flE';el.innerHTML='<div class="t">Your X-ray film</div><canvas></canvas><div class="n"></div><div class="x"></div><div class="h">Drag to go round the pipe</div><div class="b"><button class="m"></button><button class="d">Done</button></div>';document.body.appendChild(el);const $=q=>el.querySelector(q);cv=$('canvas');nm=$('.n');tx=$('.x');bt=$('.m');
 el.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target.tagName==='BUTTON'||pid!=null)return;pid=e.pointerId;px=e.clientX;try{el.setPointerCapture(pid)}catch(_){}});el.addEventListener('pointermove',e=>{e.stopPropagation();if(e.pointerId!==pid)return;ts-=(e.clientX-px)/zoom();px=e.clientX});
 for(const k of['pointerup','pointercancel'])el.addEventListener(k,e=>{e.stopPropagation();if(e.pointerId===pid)pid=null});$('.d').onclick=e=>{e.stopPropagation();close()};bt.onclick=e=>{e.stopPropagation();show=!show;draw()};addEventListener('resize',()=>on&&draw())}
const zoom=()=>cv.getBoundingClientRect().height/WIDE;/* css px per mm */
function open(){if(!el)build();const d=get();show=!jm();on=true;pid=null;const m=d.marks[0];s=ts=m?m.s:d.C/24;el.style.display='block';draw();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function close(){on=false;el.style.display='none';cancelAnimationFrame(raf)}
function loop(){if(!on)return;if(Math.abs(ts-s)>.02){s+=(ts-s)*.28;draw()}raf=requestAnimationFrame(loop)}
function draw(){const d=get(),r=cv.getBoundingClientRect(),q=Math.min(2.5,devicePixelRatio||1),w=Math.round(r.width*q),h=Math.round(r.height*q);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const x=cv.getContext('2d'),k=h/H,mm=w/(PX*k);x.imageSmoothingQuality='high';x.fillStyle='#eef4f7';x.fillRect(0,0,w,h);const pos=((s%d.C)+d.C)%d.C,u0=w/2-pos*PX*k,FW=d.C/NF*PX*k;
 for(let t=-1;t<=1;t++)for(let f=0;f<NF;f++){const u=u0+t*d.C*PX*k+f*FW;if(u<w&&u+FW>0)x.drawImage(d.films[f],u+2,0,FW-4,h)}
 let near=null,bd=mm*.36;for(const m of d.marks){let g=m.s-pos;g-=Math.round(g/d.C)*d.C;if(show&&Math.abs(g)<mm)pencil(x,m,w/2+g*PX*k,k,true);if(Math.abs(g)<bd){bd=Math.abs(g);near=m}}
 const les=!PLAY.lessons||PLAY.lessons();bt.textContent=show?'Hide the marks':'Show the marks';bt.style.display=d.marks.length?'':'none';
 nm.textContent=show&&near?`${SAY[near.kind][0]} at ${near.clock} o'clock`:`${clockAt(pos/d.C*TAU)} o'clock`;nm.style.color=show&&near?'#ffd23a':'#f2efe8';tx.textContent=!les?'':show&&near?SAY[near.kind][1]:d.marks.length&&!show?'See if you can find it before you show the marks.':"The light stripe is your weld. More steel stops more of the X-ray, so it comes out lighter. Flaws come out dark."}
window.FILM={make:()=>(F=make()),get,put,open,close,judged,SAY,on:()=>on,go:v=>{s=ts=v;draw()},reset(){F=null}};
})();
