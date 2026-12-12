'use strict';
// parts/gear.js: the line-up gear (Shad 12 Dec), built in code to real sizes for the game's 12" pipe (PR in scene.js). Modelled on the
// common blue hand lever cage clamp and its wedges; no maker's name or logo anywhere (the game's rule).
//  GEAR.cage('tack'|'notack'): two flat steel rings 140 mm apart that straddle the joint, 8 pads round the inside of each, six cross plates
//    (flat on the tack clamp; arched over the joint on the no-tack, so the root can run all the way round under them), split at 12 and 6,
//    hinged at 6 on one big pin, carry handles at 3 and 9, and a toggle at 12: a short link with round pins and a roller, on a long round-bar
//    lever. set(open, lever): open 0 closed .. 1 swung wide on the pin; lever 0 up (loose) .. 1 pulled down past centre (locked: pads on the pipe).
//    Frame: origin on the pipe's axis at the joint, z along the pipe, y up; clock angle a from 12 toward +x (3 o'clock = +x).
//  GEAR.spacingWedge(), hiloWedge(), jackWedge(): the point at the origin, driven toward -y (length along +y), thickness along z, width along x.
//    jackWedge() is the odd one: a jack screw standing radially (+y out from the pipe) on a bracket that hooks round a ring on its +z side;
//    its foot presses the pipe at the origin. pose(ext, ang) runs the foot ext metres in and turns the T-handle (userData.hub up the screw).
//  GEAR.drillHammer(), chipHammer(), ballPeen(): head centre at the origin, head along x (the striking end at +x), handle down -y.
//    userData.grip = how far down the handle (m) the hand goes.
// Everything is made once while loading (play/fitup.js calls these inside PLAY.start), so the warm-up builds its shaders.
window.GEAR=(function(){
const T=THREE,PI=Math.PI,TAU=PI*2,HP=PI/2;
// ---------- sizes (metres)
const PAD_H=.014,PAD_W=.025,PAD_D=.022,RING_W=.045,RING_T=.012,ZR=.07;// pads 1" x 9/16" tall; rings 1-3/4" x 1/2" flat bar, 140 mm apart
const PL_W=.03,PL_T=.008,PL_Z=ZR+RING_T/2+.006,ARCH=.045;// cross plates 1-1/4" x 5/16"; arch 1-3/4" over the joint
const PIN_R=.0125,TOG_A=.13,CRANK=.02,LEVER_L=.6,LEVER_R=.0125;
// the rest hang off the pipe's radius (PR, from scene.js, which loads after this file): worked out on first use
let RI,RO,HINGE_R,TOG_R,LINK;function init(){if(RI)return;RI=PR+PAD_H+.0005;RO=RI+RING_W;HINGE_R=RO+.016;TOG_R=RO+.032;LINK=2*Math.sin(TOG_A)*TOG_R+CRANK*Math.cos(6*PI/180)}
const PADS=[...Array(8)].map((_,i)=>PI/8+i*PI/4),PLATES=[1,3,5,7,9,11].map(c=>c*PI/6);
// ---------- textures: worn blue paint (bare steel on the edges and in chips, rust in the chips, spatter, grime), hickory, scuffed steel
function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}}
// draws the same wear twice: once in colour (pal 'c'), once as roughness (green) and metalness (blue) for the same spots
function wear(edges,seed,spat){const W=256,H=256;
 const paint=(g,c)=>{const R=rng(seed),C=c?{p:'#2457a6',p2:'#1d4a92',s:'#a3a7ab',s2:'#7e8287',r:'#7b3f1d',r2:'#a0582a',gr:'rgba(28,22,16,',sp:'#3b3a38',sh:'#c9c6c0'}:
   {p:'rgb(0,140,0)',p2:'rgb(0,150,0)',s:'rgb(0,95,255)',s2:'rgb(0,110,240)',r:'rgb(0,235,50)',r2:'rgb(0,225,60)',gr:'rgba(0,255,0,',sp:'rgb(0,170,200)',sh:'rgb(0,80,255)'};
  g.fillStyle=C.p;g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){g.fillStyle=C.p2;g.globalAlpha=.25+R()*.35;g.beginPath();g.ellipse(R()*W,R()*H,8+R()*30,4+R()*14,R()*PI,0,TAU);g.fill()}g.globalAlpha=1;
  const chip=(x,y,s)=>{g.fillStyle=R()<.5?C.s:C.s2;g.beginPath();const n=6+(R()*5|0);for(let k=0;k<n;k++){const a=k/n*TAU,r=s*(.45+R()*.7);g[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r*.7)}g.closePath();g.fill();
   if(R()<.55){g.fillStyle=R()<.5?C.r:C.r2;g.globalAlpha=.6+R()*.4;g.beginPath();g.ellipse(x+(R()-.5)*s*.4,y+(R()-.5)*s*.3,s*(.2+R()*.35),s*(.15+R()*.25),R()*PI,0,TAU);g.fill();g.globalAlpha=1}};
  // chips all over, then worn edges (a band of bare steel, ragged on its inner side, with rust where the paint lifts)
  for(let i=0;i<26;i++)chip(R()*W,R()*H,3+R()*9);
  const edge=(horiz,at)=>{for(let k=0;k<70;k++){const t=R()*(horiz?W:H),d=R()*R()*30;const x=horiz?t:(at?W-d:d),y=horiz?(at?H-d:d):t;chip(x,y,3+R()*7)}
   g.fillStyle=C.s;if(horiz)g.fillRect(0,at?H-5:0,W,5);else g.fillRect(at?W-5:0,0,5,H)};
  if(edges.includes('t'))edge(true,0);if(edges.includes('b'))edge(true,1);if(edges.includes('l'))edge(false,0);if(edges.includes('r'))edge(false,1);
  // grime: dark, soft, heavier low down; then rust streaks running from a few chips
  for(let i=0;i<40;i++){const x=R()*W,y=R()*H,gr=g.createRadialGradient(x,y,0,x,y,10+R()*40);gr.addColorStop(0,C.gr+(.18+R()*.2)+')');gr.addColorStop(1,C.gr+'0)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
  for(let i=0;i<8;i++){const x=R()*W,y=R()*H,l=10+R()*40;g.fillStyle=C.r;g.globalAlpha=.25+R()*.3;g.fillRect(x,y,1.5+R()*2,l);g.globalAlpha=1}
  // weld spatter: little round beads with a bright top
  for(let i=0;i<(spat?90:14);i++){const x=R()*W,y=R()*H,r=.8+R()*2.2;g.fillStyle=C.sp;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle=C.sh;g.beginPath();g.arc(x-r*.3,y-r*.3,r*.35,0,TAU);g.fill()}};
 const map=canvasTex(W,H,g=>paint(g,1)),orm=canvasTex(W,H,g=>paint(g,0),false);
 for(const t of[map,orm]){t.wrapS=t.wrapT=T.RepeatWrapping}return{map,orm}}
const mats={};
function M(n){if(mats[n])return mats[n];let m;
 if(n==='band'||n==='tile'||n==='plain'||n==='spat'){const w=wear(n==='band'||n==='spat'?'tb':n==='tile'?'tblr':'',{band:11,tile:23,plain:37,spat:51}[n],n==='spat');
  m=new T.MeshStandardMaterial({color:0xffffff,map:w.map,roughnessMap:w.orm,metalnessMap:w.orm,roughness:1,metalness:1})}
 else if(n==='steel')m=new T.MeshStandardMaterial({color:0xa9aeb3,roughness:.38,metalness:.92});// pins, roller, the bright worn grip end
 else if(n==='forged'){// dark forged steel, scuffed: hammer heads, wedges
  m=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.85,map:canvasTex(128,128,g=>{const R=rng(5);g.fillStyle='#4a4c4f';g.fillRect(0,0,128,128);
   for(let i=0;i<220;i++){const v=R()<.5?40+R()*30:110+R()*70;g.strokeStyle=`rgba(${v|0},${v|0},${v+4|0},${.25+R()*.5})`;g.lineWidth=.5+R();g.beginPath();const x=R()*128,y=R()*128,a=R()*PI,l=3+R()*16;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
   for(let i=0;i<30;i++){g.fillStyle=`rgba(110,60,30,${.15+R()*.25})`;g.beginPath();g.arc(R()*128,R()*128,1+R()*4,0,TAU);g.fill()}})})}
 else if(n==='face')m=new T.MeshStandardMaterial({color:0xc4c8cc,roughness:.3,metalness:.95});// struck faces and points, peened bright
 else if(n==='hickory'){m=new T.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:0,map:canvasTex(64,256,g=>{const R=rng(9);
   const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#5a4330');gr.addColorStop(.12,'#b48a5a');gr.addColorStop(.6,'#c99d68');gr.addColorStop(.85,'#8f6b45');gr.addColorStop(1,'#6e5137');g.fillStyle=gr;g.fillRect(0,0,64,256);// grimy at the head (v=1 is the top), dark and polished at the grip
   for(let i=0;i<34;i++){g.strokeStyle=`rgba(${80+R()*40|0},${52+R()*24|0},${30+R()*14|0},${.25+R()*.35})`;g.lineWidth=.6+R()*1.4;const x=R()*64;g.beginPath();g.moveTo(x,0);for(let y=0;y<=256;y+=16)g.lineTo(x+Math.sin(y*.05+i)*2,y);g.stroke()}
   for(let i=0;i<40;i++){g.fillStyle=`rgba(30,22,14,${.15+R()*.3})`;g.fillRect(R()*64,R()*256,1+R()*5,1)}})})}// dings and cuts
 else if(n==='glass')m=new T.MeshStandardMaterial({color:0xc8a12a,roughness:.5,metalness:.05});// fibreglass handle, dull yellow
 else if(n==='grip')m=new T.MeshStandardMaterial({color:0x1b1c1d,roughness:.85,metalness:0});
 mats[n]=m;return m}
// ---------- geometry: non-indexed triangles with position, normal and uv, so every piece merges with every other
function Geo(){const P=[],N=[],U=[];return{P,N,U,
 quad(a,b,c,d,na,nb,nc,nd,ua,ub,uc,ud){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],fn=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  if(fn[0]*(na[0]+nc[0])+fn[1]*(na[1]+nc[1])+fn[2]*(na[2]+nc[2])<0){[b,d]=[d,b];[nb,nd]=[nd,nb];[ub,ud]=[ud,ub]}
  for(const[p,n,u]of[[a,na,ua],[b,nb,ub],[c,nc,uc],[a,na,ua],[c,nc,uc],[d,nd,ud]]){P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);U.push(u[0],u[1])}},
 done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g}}}
const NI=g=>g.index?g.toNonIndexed():g,merge=a=>T.BufferGeometryUtils.mergeBufferGeometries(a.map(NI));
const TL=.06;// one repeat of the paint texture along a long face (m)
// a flat ring sector: radius r0..r1, z0..z1, clock a0..a1 (rectangular section), uv along the arc
function ringSector(r0,r1,z0,z1,a0,a1,n){const g=Geo(),pt=(r,a,z)=>[Math.sin(a)*r,Math.cos(a)*r,z],rd=a=>[Math.sin(a),Math.cos(a),0],L=a=>a*(r0+r1)/2/TL;
 for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,ua=L(a),ub=L(b);
  g.quad(pt(r1,a,z0),pt(r1,b,z0),pt(r1,b,z1),pt(r1,a,z1),rd(a),rd(b),rd(b),rd(a),[ua,0],[ub,0],[ub,1],[ua,1]);// outer
  const ia=rd(a).map(v=>-v),ib=rd(b).map(v=>-v);g.quad(pt(r0,a,z1),pt(r0,b,z1),pt(r0,b,z0),pt(r0,a,z0),ia,ib,ib,ia,[ua,0],[ub,0],[ub,1],[ua,1]);// inner
  g.quad(pt(r0,a,z1),pt(r1,a,z1),pt(r1,b,z1),pt(r0,b,z1),[0,0,1],[0,0,1],[0,0,1],[0,0,1],[ua,0],[ua,1],[ub,1],[ub,0]);// front (+z)
  g.quad(pt(r0,b,z0),pt(r1,b,z0),pt(r1,a,z0),pt(r0,a,z0),[0,0,-1],[0,0,-1],[0,0,-1],[0,0,-1],[ub,0],[ub,1],[ua,1],[ua,0])}// back
 const dir=Math.sign(a1-a0);for(const[a,s]of[[a0,-dir],[a1,dir]]){const t=[Math.cos(a)*s,-Math.sin(a)*s,0];g.quad(pt(r0,a,z0),pt(r1,a,z0),pt(r1,a,z1),pt(r0,a,z1),t,t,t,t,[0,0],[1,0],[1,1],[0,1])}
 return g.done()}
// a strap swept along a path in the plane through the axis at clock a: path [[r,z],...]; w across (tangential), th thick (in the plane)
function strap(path,w,th,a){const g=Geo(),rd=[Math.sin(a),Math.cos(a),0],tg=[Math.cos(a),-Math.sin(a),0],P=(r,z,s)=>[rd[0]*r+tg[0]*s,rd[1]*r+tg[1]*s,z];
 const nrm=[],len=[0];for(let i=0;i<path.length;i++){const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)],dr=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dr,dz);nrm.push([-dz/l,dr/l]);// in-plane normal (r,z), pointing out
  if(i)len.push(len[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))}
 const N3=(n,s)=>[rd[0]*n[0]*s,rd[1]*n[0]*s,n[1]*s];
 for(let i=0;i+1<path.length;i++){const A=path[i],B=path[i+1],na=nrm[i],nb=nrm[i+1],ua=len[i]/TL,ub=len[i+1]/TL,h=th/2,hw=w/2;
  const o=(p,n,s,t)=>P(p[0]+n[0]*h*s,p[1]+n[1]*h*s,t*hw);
  g.quad(o(A,na,1,-1),o(B,nb,1,-1),o(B,nb,1,1),o(A,na,1,1),N3(na,1),N3(nb,1),N3(nb,1),N3(na,1),[ua,0],[ub,0],[ub,1],[ua,1]);// top
  g.quad(o(A,na,-1,1),o(B,nb,-1,1),o(B,nb,-1,-1),o(A,na,-1,-1),N3(na,-1),N3(nb,-1),N3(nb,-1),N3(na,-1),[ua,0],[ub,0],[ub,1],[ua,1]);// underside
  const tp=tg,tn=tg.map(v=>-v);
  g.quad(o(A,na,-1,1),o(A,na,1,1),o(B,nb,1,1),o(B,nb,-1,1),tp,tp,tp,tp,[ua,0],[ua,1],[ub,1],[ub,0]);
  g.quad(o(B,nb,-1,-1),o(B,nb,1,-1),o(A,na,1,-1),o(A,na,-1,-1),tn,tn,tn,tn,[ub,0],[ub,1],[ua,1],[ua,0])}
 for(const[i,j]of[[0,1],[path.length-1,path.length-2]]){const p=path[i],q=path[j],n=nrm[i],h=th/2,hw=w/2,l=Math.hypot(p[0]-q[0],p[1]-q[1])||1,e=N3([(p[0]-q[0])/l,(p[1]-q[1])/l],1);// end caps face out along the path
  const o=(sn,t)=>P(p[0]+n[0]*h*sn,p[1]+n[1]*h*sn,t*hw);g.quad(o(-1,-1),o(1,-1),o(1,1),o(-1,1),e,e,e,e,[0,0],[1,0],[1,1],[0,1])}
 return g.done()}
// a box placed at clock a: radial r0..r1, tangential half-width hw (centred on the clock line, plus an offset along the tangent), z0..z1
function block(r0,r1,hw,z0,z1,a,off=0){const g=new T.BoxGeometry(hw*2,r1-r0,z1-z0);g.translate(off,(r0+r1)/2,(z0+z1)/2);g.rotateZ(-a);return g}
// a lathe along +x from [x, radius] points
function latheX(pts,seg=16){const g=new T.LatheGeometry(pts.map(([x,r])=>new T.Vector2(Math.max(r,1e-4),x)),seg);g.rotateZ(-HP);return g}
const mesh=(g,m)=>{const o=new T.Mesh(g,typeof m==='string'?M(m):m);o.castShadow=o.receiveShadow=true;return o};
// ---------- the cage clamp
function cage(kind){init();const notack=kind==='notack',root=new T.Group();root.name='cage-'+(notack?'notack':'tack');
 const half=s=>{// s = 1: the right half (12 round through 3 to 6), -1: the left half (through 9)
  const pivot=new T.Group();pivot.position.set(0,-HINGE_R,0);const body=new T.Group();body.position.set(0,HINGE_R,0);pivot.add(body);
  const gap=.0015/RO,a0=s>0?gap:-gap,a1=s>0?PI-gap:-PI+gap,band=[],tile=[],spat=[];
  for(const zc of[-ZR,ZR]){const z0=zc-RING_T/2,z1=zc+RING_T/2;band.push(ringSector(RI,RO,z0,z1,a0,a1,40));
   for(const a of PADS){if(a>PI)continue;const pa=s>0?a:-a;/* the four on this half's side */tile.push(block(PR+.0005,RI+.004,PAD_W/2,zc-PAD_D/2,zc+PAD_D/2,pa))}}
  // the cross plates: flat (tack) or arched over the joint (no-tack); the arch rises from the rings and is highest over the bevels
  for(const c of PLATES){const a=c<PI?c:c-TAU;if(Math.sign(a)!==s)continue;const path=[];
   for(let i=0;i<=24;i++){const z=-PL_Z+2*PL_Z*i/24,k=Math.abs(z)<ZR?Math.cos(HP*z/ZR)**2:0;path.push([RO+PL_T/2+(notack?ARCH*k:0),z])}
   spat.push(strap(path,PL_W,PL_T,a))}
  // end plates at the split (12 and 6 sides) tie the rings; at 12 they carry the toggle's cheeks, at 6 the hinge's ears
  const ae=s*TOG_A;tile.push(block(RO,RO+PL_T,PL_W/2,-PL_Z,PL_Z,ae));
  for(const z of[-.024,.024])tile.push(block(RO+PL_T,TOG_R+.016,.016,z-.004,z+.004,ae));
  tile.push(block(RO-.004,RO+PL_T,PL_W/2,-PL_Z,PL_Z,s*(PI-.1)));
  for(const zc of[-ZR,ZR]){const zo=zc+(s>0?1:-1)*Math.sign(zc)*RING_T;tile.push(block(RO-.02,HINGE_R+.022,.018,zo-RING_T/2,zo+RING_T/2,s*PI,-s*.01))}/* hinge ears round the pin: the right half's outside the rings, the left's inside */
  // a U-shaped carry handle at 3 (right) or 9 (left), welded to the cross plate there
  {const a=s*HP,hz=.046,r0=RO+PL_T+(notack?ARCH*Math.cos(HP*hz/ZR)**2:0);/* its legs stand on the plate (on the arch's shoulders on the no-tack) */const pts=[[r0-.004,-hz],[r0+.05,-hz],[r0+.075,-hz*.6],[r0+.08,0],[r0+.075,hz*.6],[r0+.05,hz],[r0-.004,hz]].map(([r,z])=>new T.Vector3(Math.sin(a)*r,Math.cos(a)*r,z));
   tile.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),28,.008,8,false))}
  body.add(mesh(merge(band),'band'),mesh(merge(tile),'tile'),mesh(merge(spat),'spat'));
  root.add(pivot);return{pivot,body}};
 const R=half(1),L=half(-1);
 // the hinge pin at 6 (it stays with the frame; the halves turn on it), with its heads
 root.add(mesh(merge([new T.CylinderGeometry(PIN_R,PIN_R,.2,16).rotateX(HP).translate(0,-HINGE_R,0),new T.CylinderGeometry(PIN_R*1.5,PIN_R*1.5,.01,16).rotateX(HP).translate(0,-HINGE_R,.105),
  new T.CylinderGeometry(PIN_R*1.5,PIN_R*1.5,.01,16).rotateX(HP).translate(0,-HINGE_R,-.105)]),'steel'));
 // the toggle: the lever turns on a pin in the right half's cheeks (A); its short crank (K) carries the link, whose far end (B) has the roller
 // and sits in the left half's cheeks. Pulling the lever down swings K past the line A-B: the halves draw in, then it snaps over centre.
 const A0=new T.Vector3(Math.sin(TOG_A)*TOG_R,Math.cos(TOG_A)*TOG_R,0),B0=new T.Vector3(-A0.x,A0.y,0);
 const lever=new T.Group();lever.position.copy(A0);R.body.add(lever);// the body frame is the clamp's frame while the half is shut
 const bar=mesh(merge([new T.CylinderGeometry(LEVER_R,LEVER_R,LEVER_L-.15,12).rotateZ(-HP).translate((LEVER_L-.15)/2,0,0),
  new T.CylinderGeometry(.016,.016,.016,16).rotateX(HP),new T.BoxGeometry(CRANK+.012,.014,.016).translate(CRANK/2,0,0).rotateZ(9*PI/180)]),'plain');lever.add(bar);/* boss and the short crank */
 const grip=mesh(merge([new T.CylinderGeometry(LEVER_R,LEVER_R*1.05,.15,12).rotateZ(-HP).translate(LEVER_L-.075,0,0),new T.CylinderGeometry(.006,.006,.058,10).rotateX(HP)]),'steel');lever.add(grip);// worn bright where hands go; the pivot pin
 const link=new T.Group();root.add(link);
 link.add(mesh(merge([new T.BoxGeometry(1,.014,.005).translate(.5,0,.011),new T.BoxGeometry(1,.014,.005).translate(.5,0,-.011)]),'steel'));
 const pinK=mesh(new T.CylinderGeometry(.006,.006,.032,10).rotateX(HP),'steel'),roller=mesh(new T.CylinderGeometry(.015,.015,.018,18).rotateX(HP),'face');link.add(pinK);
 const rollG=new T.Group();root.add(rollG);rollG.add(roller,mesh(new T.CylinderGeometry(.006,.006,.058,10).rotateX(HP),'steel'));
 // set(open, lever): the halves' swing on the pin, and the lever (the halves stand off a few mm until it's locked)
 const st={open:0,lever:1};const _a=new T.Vector3(),_b=new T.Vector3(),_k=new T.Vector3();
 const sep=th=>{const kx=CRANK*Math.cos(th),ky=CRANK*Math.sin(th);return Math.sqrt(LINK*LINK-ky*ky)-kx};// A-B spread for crank angle th (0 = K away from B: tightest)
 const barDir=l=>(95-(95+15)*l)*PI/180,KOFF=9*PI/180;// lever up 95 deg (open) .. down -15 deg (locked); the crank sits 9 deg round from the bar
 function set(open,lev){st.open=open;st.lever=lev;const bd=barDir(lev),th=bd+KOFF,loose=(sep(th)-sep(-6*PI/180))/2;
  const hingeArm=HINGE_R+TOG_R,rot=open*.62+Math.max(0,loose)/hingeArm;R.pivot.rotation.z=-rot;L.pivot.rotation.z=rot;
  lever.rotation.z=bd;// the lever rides on the right half (which is turned -rot)
  root.updateMatrixWorld(true);_a.copy(A0);R.body.localToWorld(_a);root.worldToLocal(_a);_b.copy(B0);L.body.localToWorld(_b);root.worldToLocal(_b);
  _k.set(CRANK*Math.cos(th-rot),CRANK*Math.sin(th-rot),0).add(_a);
  link.position.copy(_k);const d=_b.clone().sub(_k);link.rotation.set(0,0,Math.atan2(d.y,d.x));link.children[0].scale.x=d.length();rollG.position.copy(_b)}
 set(0,1);
 // where things are, in the clamp's frame: the handles' tops, the lever's grip end, the pin, the toggle
 function spots(){root.updateMatrixWorld(true);const w=(o,v)=>root.worldToLocal(o.localToWorld(v.clone()));
  const hr=r=>{const a=r*HP,rr=RO+PL_T+(notack?ARCH*Math.cos(HP*.046/ZR)**2:0)+.08;return new T.Vector3(Math.sin(a)*rr,Math.cos(a)*rr,0)};
  return{handleR:w(R.body,hr(1)),handleL:w(L.body,hr(-1)),leverEnd:w(lever,new T.Vector3(LEVER_L-.05,0,0)),leverPivot:w(lever,new T.Vector3()),hinge:new T.Vector3(0,-HINGE_R,0),toggle:_b.clone(),crank:_k.clone()}}
 // the pad faces of one ring (z = -ZR or +ZR) in the clamp's frame: for the fit check
 function padFaces(zc){root.updateMatrixWorld(true);return PADS.filter(a=>a<PI).flatMap(a=>[[1,a],[-1,-a]]).map(([s,a])=>{const b=s>0?R.body:L.body;return root.worldToLocal(b.localToWorld(new T.Vector3(Math.sin(a)*(PR+.0005),Math.cos(a)*(PR+.0005),zc)))})}
 return{root,set,state:st,spots,padFaces,lever,halves:{R,L},kind:notack?'notack':'tack'}}
// ---------- wedges (bare forged steel; the struck heads peened over and bright)
function extrudeXZ(shape,depth){const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);// shape in (y length, z thickness); extruded along x (width)
 g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)));return g}
function spacingWedge(){const g=new T.Group(),L=.15,H=.003;// 6 x 1-1/2 x 1/4", tapering to a thin edge
 const s=new T.Shape();s.moveTo(0,-.00025);s.lineTo(L*.7,-H);s.lineTo(L,-H);s.lineTo(L,H);s.lineTo(L*.7,H);s.lineTo(0,.00025);s.closePath();
 g.add(mesh(extrudeXZ(s,.038),'forged'));
 const head=mesh(new T.SphereGeometry(.02,16,8),'face');head.scale.set(1,.28,.42);head.position.y=L;g.add(head);// mushroomed from the hammer
 g.userData={len:L,kind:'spacing'};return g}
function hiloWedge(){const g=new T.Group(),W=.032;// stepped: thin nose, then three steps; the flat side (-z) slides on the pipe
 const s=new T.Shape(),st=[[0,.001],[.03,.004],[.032,.007],[.06,.0075],[.062,.0105],[.09,.011],[.092,.0145],[.125,.015],[.127,.017],[.135,.017]];
 s.moveTo(0,0);for(const[y,t]of st)s.lineTo(y,t);s.lineTo(.135,0);s.closePath();const geo=extrudeXZ(s,W);g.add(mesh(geo,'forged'));
 const head=mesh(new T.BoxGeometry(W*1.12,.008,.02).translate(0,.139,.0085),'face');g.add(head);
 g.userData={len:.143,kind:'hilo'};return g}
function jackWedge(){const g=new T.Group();// a jack screw on a hook bracket: the bracket hooks round one ring (the ring lies on its +z side, 10..22 mm
 // out, 14.5..59.5 mm off the pipe), the screw stands radially (+y out from the pipe) beside it and its foot presses the pipe at the origin
 const yoke=mesh(merge([new T.BoxGeometry(.032,.022,.03).translate(0,.079,.003),new T.BoxGeometry(.032,.008,.044).translate(0,.072,.01),
  new T.BoxGeometry(.032,.064,.006).translate(0,.04,.025),new T.BoxGeometry(.032,.005,.018).translate(0,.0115,.019)]),'tile');g.add(yoke);
 const screw=new T.Group();g.add(screw);// the screw, its foot and the T-handle run in and out together
 const thr=[];for(let i=0;i<=40;i++){const y=.008+i*.0025;thr.push([y,i%2?.0062:.0074])}// 5/8" thread in profile
 screw.add(mesh(latheX(thr,12).rotateZ(HP),'steel'));
 screw.add(mesh(merge([new T.BoxGeometry(.03,.008,.019).translate(0,.004,-.0015),new T.CylinderGeometry(.0065,.0065,.13,10).rotateZ(HP).translate(0,.11,0),
  new T.SphereGeometry(.009,10,6).translate(.065,.11,0),new T.SphereGeometry(.009,10,6).translate(-.065,.11,0),new T.CylinderGeometry(.01,.01,.014,12).translate(0,.104,0)]),'forged'));
 // pose(ext, ang): the foot ext metres in past the bracket's zero (the pipe surface), the handle turned ang radians
 g.pose=(ext,ang)=>{screw.position.y=-ext;screw.rotation.y=ang};const PITCH=.00254;let ang=0;g.turn=a=>{ang+=a;g.pose(ang/TAU*PITCH,ang)};
 g.userData={len:.12,kind:'jack',hub:.11,arm:.06};return g}
// ---------- hammers
function handle(len,r0,r1,m,oval=.78){const g=latheX([[0,r1*.95],[.004,r1*1.12],[.03,r1*1.1],[.07,r1],[len*.7,(r0+r1)/2],[len,r0]],14);g.rotateZ(HP);g.translate(0,-len,0);g.scale(1,1,oval);
 // uv: the hickory texture runs along the handle (v = 1 at the head)
 const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setY(i,(p.getY(i)+len)/len);return mesh(g,m)}
function drillHammer(){const g=new T.Group();// 4 lb hand drilling hammer: octagonal head 5-1/2" long, 1-3/4" across, chamfered faces; 10-1/2" hickory handle
 const hd=latheX([[-.07,.0005],[-.07,.016],[-.066,.0225],[.066,.0225],[.07,.016],[.07,.0005]],8);hd.rotateX(PI/8);g.add(mesh(hd,'forged'));
 for(const x of[-.0702,.0702]){const f=mesh(new T.CylinderGeometry(.0165,.0165,.002,8).rotateZ(HP).rotateX(PI/8),'face');f.position.x=x;g.add(f)}
 g.add(handle(.27,.0135,.016,'hickory'));g.userData={grip:.24,kind:'drill',face:new T.Vector3(.071,0,0)};return g}
function chipHammer(){const g=new T.Group();// chipping hammer: a pointed tip one end, a chisel the other, a fibreglass handle with a rubber grip
 g.add(mesh(new T.BoxGeometry(.024,.022,.02),'forged'));
 const pt=new T.ConeGeometry(.0095,.08,4).rotateZ(HP).rotateX(PI/4).translate(-.052,0,0);g.add(mesh(pt,'forged'));
 const s=new T.Shape();s.moveTo(.012,-.011);s.lineTo(.08,-.0012);s.lineTo(.08,.0012);s.lineTo(.012,.011);s.closePath();// the chisel: tapers in y to a cutting edge across z
 const cg=new T.ExtrudeGeometry(s,{depth:.018,bevelEnabled:false});cg.translate(0,0,-.009);g.add(mesh(cg,'forged'));
 g.add(mesh(new T.BoxGeometry(.003,.003,.0185).translate(.0805,0,0),'face'));g.add(mesh(new T.ConeGeometry(.0035,.012,4).rotateZ(HP).rotateX(PI/4).translate(-.088,0,0),'face'));
 g.add(handle(.23,.0105,.011,'glass',1));const gp=mesh(new T.CylinderGeometry(.0135,.014,.11,12).translate(0,-.17,0),'grip');g.add(gp);
 g.userData={grip:.19,kind:'chip',face:new T.Vector3(.081,0,0),point:new T.Vector3(-.094,0,0)};return g}
function ballPeen(){const g=new T.Group();// 16 oz ball-peen: flat face at +x, the ball at -x, hickory handle 13"
 g.add(mesh(latheX([[-.056,0],[-.054,.006],[-.049,.0095],[-.044,.011],[-.036,.0105],[-.029,.008],[-.016,.0105],[.016,.0125],[.03,.0095],[.042,.011],[.049,.0135],[.054,.0135],[.056,.0125],[.0562,0]],18),'forged'));
 g.add(mesh(new T.SphereGeometry(.0112,14,8,0,TAU,0,HP).rotateZ(HP).translate(-.044,0,0),'face'));
 g.add(mesh(new T.CylinderGeometry(.0128,.0128,.0015,18).rotateZ(HP).translate(.0565,0,0),'face'));
 g.add(handle(.33,.0115,.014,'hickory'));g.userData={grip:.29,kind:'peen',face:new T.Vector3(.057,0,0)};return g}
return{cage,spacingWedge,hiloWedge,jackWedge,drillHammer,chipHammer,ballPeen,M,
 get dims(){init();return{PAD_H,PAD_W,PAD_D,RING_W,RING_T,ZR,RI,RO,PL_Z,ARCH,HINGE_R,TOG_R,LEVER_L,LINK,PADS,PLATES}}}})();
