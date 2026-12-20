'use strict';
// play/beadlog.js: the weld remembers what your hand did, every 3 or 4 mm, and everything you see later comes out of that: the bead, the inside
// of the pipe (play/lookin.js), the slag you've got to grind out, and the X-ray film. So they always agree.
//  pen  mm the bead stands proud inside (about 1 is good; minus: sucked back or not through)      ip  0..1 the root edges never melted through
//  lf   0..1 a side that never tied in, [minus z side, plus z side]    uc  mm of groove burnt along each toe    tr  how deep the slag sits in the tracks
//  hb,wd,rp  how high and wide it built for how fast you went (1 good), and the look of it: + ropey, - heaped (look(), every pass)
//  drip 0..1 an icicle hanging inside                                  w   how wide it went in against a good one
(function(){
const PLAY=window.PLAY,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),S=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let N=0,L=null;const K=['pen','ip','lf0','lf1','uc0','uc1','tr','drip','w','por','air','v','amp','err','hb','wd','rp','set'];
// travel speed (v: 1 is the right pace) into how the metal lies. Fast: skinny, cold, ropey, sitting on top. Slow: wide and heaped. The puddle, the cooled
// bead, the cutaway, the film and the sound all come through here
function look(v){v=cl(v??1,.1,6);const rope=S(v,1.3,2.1),heap=S(1/v,1.25,2.1);return{rope,heap,wd:1-.36*rope+.32*heap,hb:1-.12*rope+.75*heap,rp:rope-heap}}
function fresh(){P2={};const W=window.WELD;N=W.N+1;L=[0,1].map(()=>{const o={};for(const k of K)o[k]=new Float32Array(N);return o});return L}
// one bit of root, from u0 to u1: e how hard it dug in (1 good), bal which bevel took the heat, lng a long arc, c hours from 12, over: push against what it wants
function add(side,u0,u1,q){if(!L)fresh();const o=L[side-1],W=window.WELD,a=cl(Math.round(u0*(N-1)),0,N-1),b=cl(Math.round(u1*(N-1)),0,N-1),r=calc(q);
 for(let i=a;i<=b;i++){const f=o.set[i]?.6:1;for(const k in r)o[k][i]+=(r[k]-o[k][i])*f;o.set[i]=1}
 paint(side,a,b)}
// what that makes: the record above and the live cutaway (play/cutaway.js) both read it
function calc(q){const lk=look(q.v),bot=S(q.c,4.6,5.4),e=q.e,ab=Math.abs(q.bal);let pen=1.1+(e>1?(e-1)*2.1:(e-1)*3.9)-1.2*q.lng-bot*(1.5*Math.max(0,-q.over-.1)+.6*q.lng)+(1-bot)*.25*Math.max(0,q.over);
 const ip=S(.62-e+.35*q.lng*(e<1?1:0),0,.14),cold=S(ab,.62,.95),u=.75*S(ab,.5,1)+.55*q.lng+.35*S(e,1.45,1.9),tr=cl(.75+.55*u+.6*S(.8-e,0,.35)+.35*Math.max(0,q.err||0),.4,1.7);
 return{pen:cl(pen,-1.8,3.6),ip,lf0:q.bal>0?cold:0,lf1:q.bal<0?cold:0,uc0:q.bal<0?u:.55*q.lng,uc1:q.bal>0?u:.55*q.lng,tr,w:cl(.75+.3*e+.25*q.lng-.22*lk.rope+.25*lk.heap,.5,1.7),hb:lk.hb,wd:lk.wd,rp:lk.rp,por:S(q.air||0,.5,.8),air:q.air||0,v:q.v??1,amp:q.amp??1,err:q.err||0}}
// the passes over the root (hot, fill, cap), the same every few mm: e how hard it bit, lng a long arc, s0 s1 how short of each wall it fell (mm; minus z, plus z), h how high it built
const PK=['e','lng','air','v','amp','err','s0','s1','h','off','wd','rp','dp','set'];let P2={};
function put(name,side,u0,u1,q){const W=window.WELD,n=W.N+1,p=P2[name]=P2[name]||[0,1].map(()=>{const o={};for(const k of PK)o[k]=new Float32Array(n);return o}),o=p[side-1],a=cl(Math.round(u0*(n-1)),0,n-1),b=cl(Math.round(u1*(n-1)),0,n-1);
 for(let i=a;i<=b;i++){const f=o.set[i]?.5:1;for(const k of PK)if(k!=='set')o[k][i]+=((q[k]||0)-o[k][i])*f;o.set[i]=1}}
function rec(name,ph){const p=P2[name];if(!p)return null;const W=window.WELD,A=W.spans,t=Math.atan2(Math.sin(ph),Math.cos(ph));let out=null;for(const s of[1,2]){let u=s===1?(t+A.A0)/A.SPAN:(A.A0-t)/A.SPAN;if(u<0||u>1)u=s===1?(t+2*Math.PI+A.A0)/A.SPAN:(A.A0-t+2*Math.PI)/A.SPAN;if(u<0||u>1)continue;
  const i=Math.round(u*W.N),o=p[s-1];if(o.set[i]){out={};for(const k of PK)out[k]=o[k][i]}}return out}
// how the outside of a later pass lies at sample i, for its ribbon (play/fillcap.js shape, play/hotpass.js shape). dp: a drip froze there
function form(name,side,i){const p=P2[name],o=p&&p[side-1];if(!o||!o.set[i])return null;const d=o.dp[i];return{w:o.wd[i]*(1+.22*d),h:o.h[i]*(1+.8*d),off:o.off[i]/1000,rp:o.rp[i]*(1-d)}}
// it let go: a lump froze just behind the puddle
function drop(name,side,u){const p=P2[name],o=p&&p[side-1];if(!o)return[0,-1];const n=o.set.length,i=cl(Math.round(u*(n-1)),0,n-1),a=Math.max(0,i-6);for(let j=a;j<i;j++)if(o.set[j])o.dp[j]=Math.max(o.dp[j],1-Math.abs(j-i+3)/3.5);return[a,i]}
// the root's ribbon (weld.js lay): how wide it lies there. Down in the V the walls hide its edges, so skinny has to pull in further to show
function wide(side,i){const o=L&&L[side-1];if(!o||!o.set[i])return 1;const w=o.wd[i];return w<1?1-1.55*(1-w):w}
function drip(side,u){if(!L)return;const i=cl(Math.round(u*(N-1)),0,N-1);for(let j=-2;j<=2;j++)if(L[side-1].drip[i+j]!=null)L[side-1].drip[i+j]=Math.max(L[side-1].drip[i+j],1-Math.abs(j)/3);paint(side,Math.max(0,i-2),i)}
// ground out: it's a fresh start there
function wipe(side,u0,u1){for(const n in P2){const o=P2[n][side-1],m=o.set.length;o.set.fill(0,cl(Math.round(u0*(m-1)),0,m-1),cl(Math.round(u1*(m-1)),0,m-1)+1)}if(!L)return;const a=cl(Math.round(u0*(N-1)),0,N-1),b=cl(Math.round(u1*(N-1)),0,N-1);for(const k of K)L[side-1][k].fill(0,a,b+1)}
// the bead itself, outside: as wide as it went in, slag dark in its toes, a groove where it undercut
function paint(side,a,b){const W=window.WELD,B=W.BEAD[side-1],o=L[side-1],C=B.g.attributes.color,P=B.g.attributes.position,M=W.M;
 for(let i=a;i<=b;i++){const t=o.tr[i],w=o.w[i],ph=W.phAt(side,i/(N-1)),j=Math.sin(i*12.9898+side)*43758.5453,n=j-Math.floor(j);for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,s=k<3?0:1,uc=o['uc'+s][i],toe=k<2||k>M-3;
   const v=toe?cl(.24-.16*t-.04*uc,.02,.3):.5*(.86+.28*n)*(1-.10*Math.max(0,t-.8));C.setXYZ(i*M+k,v,v*.97,v*.93);
   const r=W.RB()+W.H0*(.9+.2*n)*(1+.55*((o.hb[i]||1)-1)+.5*o.drip[i])*Math.pow(Math.sin(th),1+.35*Math.max(0,o.rp[i]))-(toe?.0005*uc:0);P.setX(i*M+k,Math.sin(ph)*r);P.setY(i*M+k,PY+Math.cos(ph)*r)}}
 C.needsUpdate=P.needsUpdate=true}
// read it at any angle round the pipe (ph, 12 o'clock is 0): the two halves overlap a little at 12 and 6, where the later one counts
function at(k,ph){if(!L)return 0;const W=window.WELD,A=W.spans,t=Math.atan2(Math.sin(ph),Math.cos(ph));const r=s=>{const u=s===1?(t+A.A0)/A.SPAN:(A.A0-t)/A.SPAN,v=u<0||u>1?(s===1?(t+2*Math.PI+A.A0)/A.SPAN:(A.A0-t+2*Math.PI)/A.SPAN):u;if(v<0||v>1)return null;const i=Math.round(v*(N-1));return L[s-1].set[i]?L[s-1][k][i]:null};
 const b=r(2),a=r(1);return b!=null&&a!=null?(k==='pen'?(Math.abs(a-1)>Math.abs(b-1)?b:a):Math.min(a,b)):b!=null?b:a!=null?a:(k==='pen'?1:0)}
// what the film finds in the root: stretches long enough to read, with how long they are and the clock they're at
const FL=[['ip',q=>q.ip>.5,12,'lof','not burned through'],['lf0',q=>q.lf0>.5,14,'lof','one side never tied in'],['lf1',q=>q.lf1>.5,14,'lof','one side never tied in'],['sb',q=>q.pen<-.35&&q.ip<=.5,16,'sb','sucked back inside'],['xp',q=>q.pen>2.9,16,'xp','too much hanging inside']];
function faults(){if(!L)return[];const W=window.WELD,mm=W.spans.SPAN*PR*1000/(N-1),out=[];for(let s=0;s<2;s++){const o=L[s];for(const[id,f,min,kind,why]of FL){let n0=-1;for(let i=0;i<=N;i++){const y=i<N&&o.set[i]&&f({ip:o.ip[i],lf0:o.lf0[i],lf1:o.lf1[i],pen:o.pen[i]});if(y&&n0<0)n0=i;
    if(!y&&n0>=0){const len=(i-n0)*mm;if(len>=min)out.push({clock:W.clockOf(W.phAt(s+1,(n0+i-1)/2/(N-1))),kind,why,mm:Math.round(len),log:1});n0=-1}}}}return out}
window.BEADLOG={fresh,add,calc,look,form,drop,wide,put,rec,get passes(){return P2},drip,wipe,at,faults,paint,get L(){return L},clear(){L=null},K};
})();
