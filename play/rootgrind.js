'use strict';
// play/rootgrind.js: Step 12, grind the root, and the wire-brush after the hot pass (job 'brush1').
// Grind (Shad 10 Dec: the helper grinds it; the hot pass goes in within five minutes of the root). The 4.5" grinder with a 1/8" pipeline
// wheel on edge in the groove: put your finger on the root and drag it along, the wheel rides the groove after it and the view follows.
// The root as Griff left it (play/weld.js's ribbons): two dark slag lines along its toes all round (the wagon tracks) and a hump at every
// start, stop and tie-in (PLAY.job.root.stops, plus 12 and 6). Grinding opens the tracks and takes the humps down until the root is a
// bright shallow U (Lincoln: grind just enough to open the tracks). Sitting on a clean spot keeps grinding: it goes paper thin (it turns
// blue) and the hot pass will blow through there. The ring bottom left is the whole joint: grey tracks, amber humps, green clean, red thin.
// The five-minute clock runs from the root's last rod to the hot pass's first strike (game time); Griff hurries you at four minutes.
// PLAY.job.rootgrind = {tracksLeft:[clocks], humpsLeft:[clocks], thin:[clocks], time, line}
// Brush (Step 14's brushing, after the hot pass): the same grinder with the knotted wire wheel. The hot pass is under dark grey slag
// that pops off in chips to bright metal (a crackle) where the wheel runs. Slag left gets buried in the fill.
// PLAY.job.brush1 = {slagLeft:[clocks], time, line}. After it, an honest "up next" card (fill passes aren't built yet).
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const NB=96,LIMIT=300,HURRY=240,HW=2,W_MAX=9;// bins round the joint (about 11 mm each on 12"); the wheel's bite either side in bins; fastest it follows (rad/s: keeps up with a quick thumb)
const RATE=.62,THIN_DWELL=.5,THIN_MOVE=.04,BRUSH=1.1;// per second right under the wheel: grind, thinning when you sit on clean metal, slag off
const TOUCH=matchMedia('(pointer:coarse)').matches;
const G={on:false,mode:'grind',dir:1,glide:0,ph:.3,target:.3,phc:.3,c:0,w:0,spin:0,touch:false,pid:null,lx:0,ly:0,touched:false,t:0,tb:0,pct:0,
 tr:new Float32Array(NB),cr:new Float32Array(NB),hu:new Float32Array(NB),th:new Float32Array(NB),sl:new Float32Array(NB),
 dirty:false,lastPaint:-1,warnT:0,doneT:0,result:null,bres:null,bot:null,botOn:false,b:null,clock:0,clockOn:false,hurried:false,lated:false,said:false};
let built=false,GR=null,CHIPS=null,panel=null,pctx=null,ptxt=null,cue=null,UV0=[],doneLabel='Done';
const binOf=ph=>((Math.floor(((ph/TAU)%1+1)%1*NB))%NB+NB)%NB,phOfBin=k=>(k+.5)/NB*TAU;
const clockOf=ph=>window.WELD?WELD.clockOf(((ph%TAU)+TAU)%TAU):12;
// a bin array read smoothly at any angle
function at(A,ph){const f=((ph/TAU)%1+1)%1*NB-.5,k=Math.floor(f),a=f-k;return A[(k+NB)%NB]*(1-a)+A[(k+1)%NB]*a}
const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
const clocksWhere=(A,f)=>{const s=new Set();for(let k=0;k<NB;k++)if(f(A[k],k))s.add(clockOf(phOfBin(k)));return[...s].sort((a,b)=>a-b)};
const fmt=s=>{const a=Math.abs(Math.round(s));return Math.floor(a/60)+':'+String(a%60).padStart(2,'0')};
const pick=a=>a[Math.floor(Math.random()*a.length)];
// ---------- the root as Griff left it: tracks all round, a hump at each stop and at the tie-ins at 12 and 6
function seedRoot(){const r=PLAY.job.root||{};G.tr.fill(1);G.cr.fill(1);G.th.fill(0);G.hu.fill(0);
 let humps=(r.stops||[]).map(s=>s.ph!=null?s.ph:s.clock/12*TAU);
 if(!humps.length)humps=[.9,2.2,-1.0,-2.3];// started here (?at=): stops where a root's rods usually run out
 humps.push(0,Math.PI);
 for(const h of humps)for(let k=0;k<NB;k++){let d=Math.abs(phOfBin(k)-((h%TAU)+TAU)%TAU);d=Math.min(d,TAU-d);G.hu[k]=Math.min(1,G.hu[k]+Math.exp(-Math.pow(d/.075,2)))}
 if(window.BEADLOG&&BEADLOG.L)for(let k=0;k<NB;k++){const p=phOfBin(k),t=BEADLOG.at('tr',p);if(t>0)G.tr[k]=t;/* the slag's as deep as your hand left it: off to one side, cold or undercut, and it's in there good */G.cr[k]=Math.max(.6,Math.min(1.3,BEADLOG.at('hb',p)||1))}
 G.dirty=true}
// the root's ribbons, reshaped and repainted from the bins: the crown comes down to a shallow U, the toes turn from slag to bright, a
// thin spot sinks and goes blue. Ground metal loses the bead's ripples (its uv parks on one bright spot of the ripple texture).
// The root as you see it from the top: its face sits about 1 mm down the V (higher than life, so the tracks show), toe to toe across it (so the toes, and the tracks in
// them, meet the bevel walls in view), crowned before the grind and a shallow U after it; starts and stops stand up in lumps.
const WV=.0017,RF=.001;// (RF: how far the root's toes sit below the pipe's outside)
function paintRoot(){const W=window.WELD;if(!W)return;const M=7,rb=PR-RF;
 for(let s=0;s<2;s++){const B=W.BEAD[s],P=B.g.attributes.position,C=B.g.attributes.color,U=B.g.attributes.uv,U0=UV0[s];
  for(let i=0;i<=W.N;i++){const ph=W.phAt(s+1,i/W.N),tr=Math.min(1,at(G.tr,ph)),cr=at(G.cr,ph),hu=at(G.hu,ph),tn=at(G.th,ph);
   const hgt=.0008*(-.12+1.12*cr)+.0024*hu-.001*Math.min(tn,1.4),sn=Math.sin(ph),cs=Math.cos(ph);
   for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=rb+hgt*Math.sin(th),o=i*M+k,trk=k===1||k===M-2,edge=k===0||k===M-1;
    P.setXYZ(o,sn*r,PY+cs*r,-WV*Math.cos(th));// toe to toe across the root gap, so the toes (and the tracks in them) meet the bevel walls in view
    // the tracks sit in the toes (k 1 and 5, where the bead meets the wall): dark slag lines until the wheel opens them
    const mid=k===2||k===M-3;let v=trk||edge?.01+.95*(1-tr):mid?.3+.65*(1-Math.max(tr,cr*.6)):.5+.46*(1-cr);if(hu>.15&&cr>.3)v*=.8;v=Math.pow(v,2.2);// tracks fill toe to mid-flank, a dark line each side of a grey crown (colours are linear, hence the power)// k 2 and 4 are where the bead shows past the bevels
    let R=v,Gc=v*.975,Bc=v*.95;if(tn>.35){const q=Math.min(1,(tn-.35)/.65);R+=(.38-R)*q;Gc+=(.33-Gc)*q;Bc+=(.78-Bc)*q}
    C.setXYZ(o,R,Gc,Bc);U.setXY(o,0,.5)}}
  P.needsUpdate=C.needsUpdate=U.needsUpdate=true;B.g.computeVertexNormals()}}
function paintSlag(){if(window.HOT)HOT.paint(ph=>at(G.sl,ph))}
// ---------- build at start: the grinder (both discs are in it), the slag chips, the panel
const CN=window.LOW_GFX?90:180,CP=new Float32Array(CN*3),CC=new Float32Array(CN*3),CH=[];let chI=0;const CLP=new Float32Array(CN*6),CLC=new Float32Array(CN*8);let CHL=null;/* flying chips: the streak each leaves over a frame (step 9b) */
// The next joint (scene.js NEXTJ) came with a square end under its cutback band, so the groove was half a V and the root hid under the
// band. Give its end the same 30 degree bevel and land the string's end has (play/buff.js), and stop the band short of it.
// (Hook for scene.js to take over: build NEXTJ's end this way.)
function bevelNext(){const J=window.NEXTJ,z0=window.NEXTJ_Z0;if(!J||z0==null||J.userData.bevelled)return;const WT=.00635,LAND=.0016,BEV=(WT-LAND)*Math.tan(Math.PI/6),PRi=PR-WT;
 const b1=J.children.find(o=>o.isMesh&&Math.abs(o.position.z-(z0-.05))<.002);if(!b1)return;J.userData.bevelled=true;
 const len=.1-BEV-.0004;b1.scale.z=len/.1;b1.position.z=z0-.1+len/2;
 const g=new THREE.LatheGeometry([[PRi,.012],[PRi,0],[PRi+LAND,0],[PR,BEV],[PR+.0006,BEV+.0004]].map(p=>new THREE.Vector2(p[0],p[1])),96);g.rotateX(-Math.PI/2);
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xc2c5c9,roughness:.7,metalness:1,side:THREE.DoubleSide})/* (step 9b try 2) ground steel is a metal: at .3 it took the low sun as matte white and drew the far groove wall as a blown-out white line beside the bead */);m.position.set(0,PY,z0);
 if(window.LOOK&&LOOK.bevelN)m.material.lookN=LOOK.bevelN(THREE.DoubleSide);if(window.LOOK&&LOOK.steel)LOOK.steel(m.material);/* its bevel and land never fall into shadow: freshly ground steel *//* the comic look draws this bevel's edges faint, as on the string's end (play/buff.js) */m.castShadow=m.receiveShadow=true;J.add(m)}
function build(){const W=window.WELD;if(!W||!W.BEAD.length)return;try{bevelNext()}catch(e){console.error('next joint bevel',e)}
 GR=window.TOOLS?TOOLS.grinder({size:4.5,disc:'wheel',side:'left'}):new THREE.Group();GR.visible=false;scene.add(GR);
 for(const B of W.BEAD)UV0.push(Float32Array.from(B.g.attributes.uv.array));
 // slag chips: small dark flakes that pop off the hot pass and bounce on the snow
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(CP,3));g.setAttribute('color',new THREE.BufferAttribute(CC,3));
 CHIPS=new THREE.Points(g,new THREE.PointsMaterial({size:window.LOW_GFX?.0024:.0016,vertexColors:true,sizeAttenuation:true,map:flake(),alphaTest:.5}));CHIPS.frustumCulled=false;CHIPS.visible=false;scene.add(CHIPS);/* landed bits only, their real size (0.5 to 2 mm; it was 4.2) */
 CHL=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(CLP,3)).setAttribute('color',new THREE.BufferAttribute(CLC,4)),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));CHL.frustumCulled=false;CHL.visible=false;scene.add(CHL);
 for(let i=0;i<CN;i++){CH.push({p:V(0,-9,0),q:V(0,-9,0),v:V(0,0,0),life:1,max:0,k:0,s:0});CP[i*3+1]=-9}
 G.sl.fill(1);if(PLAY.job.root){G.seeded=true;seedRoot()}// otherwise the root isn't welded yet: seeded from its stops once it's in
 if(PLAY.before('rootgrind')){G.tr.fill(0);G.cr.fill(0);G.hu.fill(0);PLAY.job.rootgrind={skipped:true,tracksLeft:[],humpsLeft:[],thin:[],time:0,line:''};G.result=PLAY.job.rootgrind}
 if(PLAY.before('brush1')){G.sl.fill(0);PLAY.job.brush1={skipped:true,slagLeft:[],time:0,line:''};G.bres=PLAY.job.brush1}
 if(G.seeded)paintRoot();paintSlag();
 built=true;STEPS.push(step)}
// the chip points are drawn through this (squares read as pixels):
// a slag flake: one irregular outline for all of them, cut sharp with alphaTest
let FLK=null;function flake(){if(FLK)return FLK;return FLK=canvasTex(32,32,(d,w,h)=>{d.fillStyle='#fff';d.beginPath();for(let i=0;i<9;i++){const a=i/9*Math.PI*2,r=w*(.28+.17*Math.abs(Math.sin(i*2.3+1)));d[i?'lineTo':'moveTo'](w/2+Math.cos(a)*r,h/2+Math.sin(a)*r*.8)}d.fill()})}
// (step 9b, 20 Dec) the wheel's rim runs 45 to 59 m/s (a 4 in wheel at 8,500 to 11,000 rpm), and slag bits leave it at 8 to 30 m/s (they were
// drawn at 0.6 to 1.8, hanging in the air): 0.5 to 2 mm across, slowing by the air's drag (0.5 rho Cd A / m, a flake a quarter as thick as
// it's wide: k = 0.00096 / size per m) and falling
function chip(p,dir){const c=CH[chI=(chI+1)%CN];c.p.copy(p);c.q.copy(p);c.v.copy(dir).add(V(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).multiplyScalar(.9)).normalize().multiplyScalar(rnd(8,30));c.life=0;c.max=rnd(.5,1.2);c.s=rnd(.0005,.002);c.k=.00096/c.s;
 /* slag: mostly dark glassy grey-black flakes, about one in five catching the light */const gl=Math.random()<.2,v=gl?rnd(.22,.38):rnd(.025,.075);CC[chI*3]=v*(gl?1:.92);CC[chI*3+1]=v*(gl?1:.95);CC[chI*3+2]=v*(gl?1.05:1.08)}
// a flying bit is drawn as the streak it leaves over the frame (where it was to where it is), each spot on it covered for only the share of
// the frame the bit sat there (its size over the streak's length): at these speeds a dark flake is a faint line or nothing, as on video
// (the real frame: duGtsZ8ScaY at 0:20, a stringer wheel on a pipe weld, shows no flakes in the air). Landed bits are crisp specks.
function stepChips(dt){let any=false,anyL=false;for(let i=0;i<CN;i++){const c=CH[i],o=i*6,q=i*8;if(c.life>=c.max){if(CP[i*3+1]>-8){CP[i*3+1]=-9;any=true}if(CLC[q+3]||CLC[q+7]){CLC[q+3]=CLC[q+7]=0;anyL=true}continue}any=true;
  c.life+=dt;c.q.copy(c.p);const sp=c.v.length();if(sp>0){c.v.multiplyScalar(1/(1+c.k*sp*dt));c.v.y-=9.8*dt}c.p.addScaledVector(c.v,dt);if(c.p.y<.01){c.p.y=.01;c.v.set(0,0,0)}
  const L=c.p.distanceTo(c.q);
  if(L>c.s){CP[i*3+1]=-9;CLP[o]=c.q.x;CLP[o+1]=c.q.y;CLP[o+2]=c.q.z;CLP[o+3]=c.p.x;CLP[o+4]=c.p.y;CLP[o+5]=c.p.z;const a=Math.min(1,c.s/L);for(const e of[0,4]){CLC[q+e]=CC[i*3];CLC[q+e+1]=CC[i*3+1];CLC[q+e+2]=CC[i*3+2];CLC[q+e+3]=a}anyL=true}
  else{CP[i*3]=c.p.x;CP[i*3+1]=c.p.y;CP[i*3+2]=c.p.z;if(CLC[q+3]||CLC[q+7]){CLC[q+3]=CLC[q+7]=0;anyL=true}}}
 if(any){CHIPS.geometry.attributes.position.needsUpdate=true;CHIPS.geometry.attributes.color.needsUpdate=true}CHIPS.visible=any;
 if(anyL){CHL.geometry.attributes.position.needsUpdate=true;CHL.geometry.attributes.color.needsUpdate=true}CHL.visible=any}
// the crackle of slag letting go: short ticks of filtered noise (Web Audio, no file)
let NZ=null;function crackle(){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running')return;
 if(!NZ){NZ=c.createBuffer(1,c.sampleRate*.05|0,c.sampleRate);const d=NZ.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.15))}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=NZ;s.playbackRate.value=rnd(.7,1.4);f.type='bandpass';f.frequency.value=rnd(2200,5200);f.Q.value=1.2;
 g.gain.value=Math.pow(10,(rnd(74,84)-100)/20);s.connect(f);f.connect(g);g.connect(L.master||c.destination);s.start()}
// ---------- the jobs: walk up to the joint once the root's in (then once the hot pass is in)
const atJoint=()=>Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6;
const wantGrind=()=>built&&PLAY.ready('rootgrind')&&!PLAY.job.rootgrind,wantBrush=()=>built&&PLAY.ready('brush1')&&!PLAY.job.brush1;
PLAY.ACTS.unshift({label:'Grind the root',can:()=>!crewRole()&&wantGrind()&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>enter('grind')});
PLAY.ACTS.unshift({label:'Wire-brush the hot pass',can:()=>!crewRole()&&wantBrush()&&!PLAY.tool&&!S.busy&&atJoint(),run:()=>enter('brush')});
function enter(mode){if(G.on)return;G.sgT=null;RO.x=RO.z=0;RO.sd=0;/* pick your side afresh (mySide) */G.mode=mode;G.on=true;G.dir=1;G.glide=0;G.touched=false;G.touch=false;G.pid=null;G.doneT=0;G.warnT=0;G.c=0;G.spin=0;
 g0.p.copy(cam.position);g0.q.copy(cam.quaternion);G.target=G.ph;G.phc=G.ph;
 GR.userData.setDisc&&GR.userData.setDisc(mode==='brush'?'wire':'wheel');GR.visible=true;PLAY.tool=TOOL;
 $('camb').style.display='none';$('tback').style.display='block';const d=$('tdone');doneLabel=d.textContent;d.textContent='Done';d.style.display='none';
 if(mode==='grind'&&!G.said){G.said=true;PLAY.say("Griff: Open up them tracks and knock my starts and stops down. Don't go through it.",5)}
 if(mode==='brush'&&!G.bsaid){G.bsaid=true;PLAY.say("Griff: Wire wheel. Get all that slag off, toes too.",4)}}
function leave(){if(G.dir<0)return;G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent=doneLabel;showPanel(false);if(cue)cue.style.display='none'}
function finish(){if(G.mode==='brush')return finishBrush();if(PLAY.job.rootgrind)return;
 const tracksLeft=clocksWhere(G.tr,v=>v>.3),humpsLeft=clocksWhere(G.hu,v=>v>.35),thin=clocksWhere(G.th,v=>v>=1);let line;
 if(!tracksLeft.length&&!humpsLeft.length&&!thin.length)line=pick(["Griff: That's a nice U. Tracks are open all round.","Griff: Now that's a root I can hot pass. Good."]);
 else{const b=[];if(tracksLeft.length)b.push(`tracks still in at ${list(tracksLeft)}`);if(humpsLeft.length)b.push(`a lump left at ${list(humpsLeft)}`);if(thin.length)b.push(`you near went through at ${list(thin)}, I'll blow through there`);
  line=`Griff: ${b.join(', ').replace(/^./,c=>c.toUpperCase())}.`+(tracksLeft.length?' That\'s slag on the film if I don\'t burn it out.':'')}
 const r={tracksLeft,humpsLeft,thin,time:Math.round(G.t),clock:Math.round(G.clock),line};G.result=r;PLAY.job.rootgrind=r;leave();later(.7,()=>PLAY.say(r.line,6))}
function finishBrush(){if(PLAY.job.brush1)return;const slagLeft=clocksWhere(G.sl,v=>v>.35);
 const line=slagLeft.length?`Griff: Slag still on at ${list(slagLeft)}. That gets buried in my fill and the X-ray finds it.`:pick(["Griff: Clean as a whistle. Fills next.","Griff: That's bright all round. Good. Fills next."]);
 const r={slagLeft,time:Math.round(G.tb),line};G.bres=r;PLAY.job.brush1=r;leave();later(.7,()=>PLAY.say(r.line,6));later(7.5,()=>{if(!(window.__W&&__W.jobs&&__W.jobs.fill))upNext()})}
let WT=0;const TM=[],later=(s,fn)=>TM.push([WT+s,fn]);// game-time timers (the tests step the world faster than real time)
// the end of what's built: an honest card in weld.js's upNext style (the same #endcard element and classes)
function upNext(){let e=$('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const rg=PLAY.job.rootgrind||{},h=PLAY.job.hot||{},b=PLAY.job.brush1||{},row=(a,v)=>`<div class="uiRow"><span>${a}</span><b>${v}</b></div>`,cl=a=>a&&a.length?a.join(', '):'';
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Hot pass is in</div><div class="uiPanel">
  ${PLAY.job.fitup?row('Fit-up',PLAY.job.fitup.card):''}
  ${rg.skipped?'':row('Root ground',(rg.tracksLeft&&rg.tracksLeft.length?'tracks left at '+cl(rg.tracksLeft):'tracks open')+(rg.thin&&rg.thin.length?' · thin at '+cl(rg.thin):'')+(rg.time!=null?` · ${rg.time} s`:''))}
  ${h.skipped?'':row('Hot pass',(h.startedAt!=null?`struck at ${fmt(h.startedAt)}${h.late?' (late)':''}`:'')+(h.amps!=null?` · ${h.amps} A`:'')+` · ${h.faults&&h.faults.length?h.faults.length+' spot'+(h.faults.length>1?'s':'')+' for the X-ray':'clean'}`)}
  ${row('Brushed',b.slagLeft&&b.slagLeft.length?'slag left at '+cl(b.slagLeft):'bright all round')}
  <div style="margin-top:10px;color:#aab3c5;font-size:14px">Up next: the fill passes. Griff wants about 160 to 180, a slight weave, and you brush between every one. That part's still being built.</div></div>
  <button id="endagain" class="uiB main">Play again</button><button id="endstay" class="uiB">Keep looking around</button></div>`;
 e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'}}
// ---------- the view: close on the wheel, out from the pipe, a little ahead along the groove and over the gap on the disc's open face (the
// grinder's body, your hands and arms are behind the disc, on your side); it slides round after the wheel
const LO=new THREE.PerspectiveCamera(),g0={p:V(0,0,0),q:new THREE.Quaternion()},g1={p:V(0,0,0),q:new THREE.Quaternion()},CPT=V(0,0,0);
const _a=V(0,0,0),_b=V(0,0,0),_e=V(0,0,0),_n=V(0,0,0),_t=V(0,0,0),_z=V(0,0,0),_l=V(0,0,0),_p=V(0,0,0),_m=new THREE.Matrix4();
const portrait=()=>innerWidth/innerHeight<1,ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
const CAMK={p:{n:.68,t:.34,z:.48,lt:.05,ln:-.05},l:{n:.56,t:.3,z:.4,lt:.03,ln:.07}};/* Shad 11 Dec (photo of a view full of grinder): well back, ahead of the wheel and off to one side, so the whole joint shows with the grinder small on it and the root running into the wheel */// back along the groove: the root runs up the screen into the wheel, which stays up out of the middle (audit finding 15)// eye off the bead (out, along the groove, across the joint) and where it looks
function frame(){const P=portrait(),ph=G.phc,s=Math.sin(ph),c=Math.cos(ph);CPT.set(s*PR,PY+c*PR,0);_n.set(s,c,0);_t.set(c,-s,0);
 // bent over the joint, about 27 cm off the bead and looking down about 40 degrees at the wheel: the pipe's curve, both pipe ends, the
 // grinder in your gloves and the bead running away round the pipe. You look from the wheel's open face (the gear head, the motor and your
 // hands are on the far side of it); the view turns with the pipe. The root itself is only 4 mm wide, so the close-up (lens()) shows it.
 const K=G.camK&&G.camK[P?'p':'l']||CAMK[P?'p':'l'];_l.copy(CPT).addScaledVector(_t,K.lt).addScaledVector(_n,K.ln);
 g1.p.copy(CPT).addScaledVector(_n,K.n).addScaledVector(_t,K.t).add(_z.set(0,0,K.z));
 LO.position.copy(g1.p);LO.up.copy(_n);LO.lookAt(_l);g1.q.copy(LO.quaternion)}
// ---------- the close-up: a second, narrow camera square over the root just ahead of the wheel, drawn into a framed box after the main
// picture (same lights and materials, nothing new; only what's in its narrow view is drawn, and no shadow update)
const LC=new THREE.PerspectiveCamera(22,1,.005,2),LZ={want:false,busy:false,el:null};let R0=null;
// The close-up looks along the groove at the root 3 cm ahead of the wheel, from 3.5 cm off and 45 degrees down, nearly square to the joint
// (or a bevel hides the root): the wheel stands at the top, the bead runs up into it. Straight down would be looking through the wheel.
function lensCam(){const ph=G.ph,p2=ph+.03/PR,s=Math.sin(p2),c=Math.cos(p2);_l.set(s*(PR-.0022),PY+c*(PR-.0022),0);
 LC.position.copy(_l).add(_p.set(s,c,0).multiplyScalar(.024)).add(_e.set(c,-s,0).multiplyScalar(.024)).add(_z.set(0,0,.0025));LC.up.set(s,c,0);LC.lookAt(_l);LC.updateMatrixWorld()}
function lens(){LZ.want=false;const el=LZ.el;if(!el||!G.on)return;const r=el.getBoundingClientRect(),H=R.domElement.clientHeight,W=R.domElement.clientWidth;if(r.width<8)return;
 LZ.busy=true;const ac=R.autoClear,su=R.shadowMap.autoUpdate,tm=R.toneMapping,ex=R.toneMappingExposure;
 try{R.autoClear=false;R.shadowMap.autoUpdate=false;if(tm===THREE.NoToneMapping){R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.6*((typeof fin!=='undefined'&&fin&&fin.uniforms&&fin.uniforms.exp.value)||1)}
  const x=r.left+2,y=H-r.bottom+2,w=r.width-4,h=r.height-4;R.setScissorTest(true);R.setScissor(x,y,w,h);R.setViewport(x,y,w,h);R.clear(true,true,false);
  if(window.GEYE&&G.mode==='grind'){const e=GEYE.draw(w/h,G,at),oe=R.outputEncoding,t2=R.toneMapping;R.outputEncoding=THREE.LinearEncoding;R.toneMapping=THREE.NoToneMapping;try{R0(e.S,e.C)}finally{R.outputEncoding=oe;R.toneMapping=t2}}/* down in the groove (play/grindeye.js) */else{LC.aspect=w/h;LC.updateProjectionMatrix();lensCam();R0(scene,LC)}}
 catch(e){console.error('close-up',e)}
 finally{R.setScissorTest(false);R.setViewport(0,0,W,H);R.setScissor(0,0,W,H);R.autoClear=ac;R.shadowMap.autoUpdate=su;R.toneMapping=tm;R.toneMappingExposure=ex;LZ.busy=false}}
// what the close-up can see, all the way round the joint: the loading screen builds their plain-look shaders when the game is in comic (scene.js)
window.LENS_OBJS=()=>{const F=new THREE.Frustum(),M=new THREE.Matrix4(),out=new Set(),ph0=G.ph;LC.aspect=1.5;LC.updateProjectionMatrix();scene.updateMatrixWorld(true);
 try{for(let i=0;i<16;i++){G.ph=i/16*Math.PI*2;lensCam();F.setFromProjectionMatrix(M.multiplyMatrices(LC.projectionMatrix,LC.matrixWorldInverse));
  scene.traverse(o=>{if(!o.material||out.has(o))return;if(o.isSprite||o.isPoints||o.isLine||!o.geometry||!o.frustumCulled||F.intersectsObject(o))out.add(o)})}}finally{G.ph=ph0}return[...out]};
function lensHook(){if(R0||typeof R==='undefined')return;R0=R.render.bind(R);R.render=function(sc,c){R0(sc,c);if(LZ.want&&!LZ.busy&&R.getRenderTarget()===null)lens()}}
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
// your finger drags the wheel along the groove: finger travel along the root's line on screen moves the wheel the same distance
function drag(dx,dy){const s=Math.sin(G.ph),c=Math.cos(G.ph);_a.set(s*PR,PY+c*PR,0);const[x0,y0]=scr(_a);_a.addScaledVector(_t.set(c,-s,0),.01);const[x1,y1]=scr(_a);
 const tx=x1-x0,ty=y1-y0,L2=tx*tx+ty*ty;if(L2<1)return;G.target+=Math.max(-6,Math.min(6,(dx*tx+dy*ty)/L2))*.01/PR}
const TOOL={body:true,crouch:true,
 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}
  if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.lx=e.clientX;G.ly=e.clientY;G.touch=true;G.target=G.ph;return}
  if(e.pointerId!==G.pid)return;if(type==='move'){drag(e.clientX-G.lx,e.clientY-G.ly);G.lx=e.clientX;G.ly=e.clientY}if(type==='up'){G.pid=null;G.touch=false}},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);G.phc+=(G.ph-G.phc)*(1-Math.exp(-dt*14));frame();// (the view keeps close to the wheel, or the wheel drives into it)
  cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fz=lerp(P?78:62,P?58:48,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  // your body kneels on your side of the joint, behind the grinder's back handle, facing the wheel
  if(G.dir>0&&GR.userData.grips){const g=GR.localToWorld(GR.userData.grips.rear.c.clone()),sd=G.sg<0?-1:1,lo=Math.max(0,Math.min(1,(.72-g.y)/.3));let x=sd*Math.max(.45-.07*lo,sd*g.x*1.15),z=g.z-.42+.14*lo;/* on your side (mySide); in closer as the back handle goes down under the pipe (at the bottom your hands stopped 13 to 15 cm short of the handles) */
   const ro=reachIn(dt,sd);x+=ro.x;z+=ro.z;if(sd*x<.3)x=sd*.3;/* (never nearer the pipe than 30 cm) */
   S.x=x;S.z=z;S.yaw=Math.atan2(-(CPT.x-x),-(CPT.z-z));S.pitch=-.3}
  S.headHidden=true;// (the view is across the joint from your own head)
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;GR.visible=false;setFade(1);$('camb').style.display='';window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false)}}};
// ---------- hands on the grinder (as play/land.js), your arm see-through when it's between your eyes and the wheel
function worldGrip(o,h){return{c:o.localToWorld(h.c.clone()),ax:h.ax.clone().transformDirection(o.matrixWorld),up:h.up.clone().transformDirection(o.matrixWorld),r:h.r*(o.scale.x||1)}}
function setFade(f){const M=window.__B&&__B.G.mats;if(!M)return;const o=f<.99?f:1;for(const m of M)m.opacity=o}
const _sa=V(0,0,0),_sb=V(0,0,0),_so=V(0,0,0);
function segHits(a,b,c,r){_sa.copy(a).project(cam);_sb.copy(b).project(cam);const asp=innerWidth/innerHeight;_sa.x*=asp;_sb.x*=asp;const dx=_sb.x-_sa.x,dy=_sb.y-_sa.y,l=dx*dx+dy*dy||1e-6,k=clamp(((c.x-_sa.x)*dx+(c.y-_sa.y)*dy)/l,0,1);return Math.hypot(_sa.x+dx*k-c.x,_sa.y+dy*k-c.y)<r}
function hands(dt,cp){const P=PLAY.me,F=PLAY.bodyFx,gp=GR.userData.grips;if(!P||!F||!gp||!gp.rear)return;const B=P.bones;
 const r=worldGrip(GR,gp.rear),l=gp.side?worldGrip(GR,gp.side):r;
 if(window.HANDS){HANDS.grip(P,'r',r);HANDS.grip(P,'l',l)}else{F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,r.c);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,l.c)}P.root.updateMatrixWorld(true);
 _so.copy(cp).project(cam);const asp=innerWidth/innerHeight;_so.x*=asp;let hit=false;
 for(const sd of['r','l']){const u=F.wp(B['upperarm_'+sd]),e=F.wp(B['lowerarm_'+sd]),h=F.wp(B['hand_'+sd]);if(segHits(u,e,_so,.25)||segHits(e,h,_so,.25)){hit=true;break}}
 const want=hit&&G.dir>0?.3:1;G.fade=(G.fade??1)+(want-(G.fade??1))*(1-Math.exp(-dt*10));setFade(G.fade)}
// ---------- the grinder on edge in the groove at angle ph: the wheel's rim down in the root, the motor back along the groove and out
/* which side of the pipe you grind from (ROADMAP Chapter 0 step 6, floating arms): the half the wheel is on, changed only once it's
   well into the other one (the bot and your thumb run a little past 12 and 6), eased over a fifth of a second. The motor sticks out
   toward you on your side and a little up, the way your helper holds it (a bit further your way than his). It used to trail back along the groove: on the left half that
   hung it straight down under the pipe at the bottom, the back handle 25 cm out of your reach, at 2 o'clock the side handle sat across
   the top of the pipe (left hand 11 cm off it), and your body jumped sides partway down each half where the back handle crossed over */
/* PLAN 5b: if a handle's out of reach from your spot, you shuffle in toward it, and ease back out once both hands have room (ROADMAP
   Chapter 0 step 6). Kneeling just past 12 on your right half, the side handle stands up over the top of the pipe, 60 cm from your left
   shoulder (your left palm stopped 16 cm short of it), and just past 6 the back handle hangs under the far side of the pipe (your right
   palm 13 cm short). REACH: shoulder to the handle's middle, m, a little short of a straight arm. Mirrored across when you change sides */
const RO={x:0,z:0,sd:0},REACH=.46,_ra=V(0,0,0);
function reachIn(dt,sd){const P=PLAY.me,g=grips();if(!P||!P.bones||!P.bones.upperarm_l||!g)return RO;if(RO.sd&&RO.sd!==sd)RO.x=-RO.x;RO.sd=sd;
 let nx=0,nz=0,need=false,slack=9;
 for(const sh of['r','l']){const gp=sh==='r'?g.r:g.l,s=P.bones['upperarm_'+sh].getWorldPosition(_ra),dx=gp.x-s.x,dy=gp.y-s.y,dz=gp.z-s.z,d=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),ex=d-REACH;slack=Math.min(slack,-ex);
  if(ex>0&&h>.05){const k=Math.min(.25,ex*d/h)/h;nx+=dx*k;nz+=dz*k;need=true}}
 if(need){const f=1-Math.exp(-dt*8);RO.x+=nx*f;RO.z+=nz*f}else if(slack>.03){const r=1-Math.exp(-dt*1.5);RO.x-=RO.x*r;RO.z-=RO.z*r}
 const l=Math.hypot(RO.x,RO.z);if(l>.3){RO.x*=.3/l;RO.z*=.3/l}return RO}
function mySide(dt){const s=Math.sin(G.ph);if(G.sgT==null)G.sgT=G.sg=s<-.05?-1:1;else if(s*G.sgT<-.25)G.sgT=-G.sgT;G.sg+=(G.sgT-G.sg)*(1-Math.exp(-(dt||0)*5))}
function pose(dt){const ph=G.ph,s=Math.sin(ph),c=Math.cos(ph),brush=G.mode==='brush';_n.set(s,c,0);_t.set(c,-s,0);
 const dr=(GR.userData.discR||.06),lift=(1-G.c)*.008,dc=_a.set(s,c,0).multiplyScalar(PR-(brush?.001:.0035)+dr+lift).add(_b.set(0,PY,0));
 mySide(dt);const ax=_e.copy(_n).add(_p.set(G.cw?G.cw.s*.6:G.sg/* yours leans harder your way: past 6 at .6 it pointed down under the pipe, the back handle 28 cm out of reach */,.25,0)).normalize().clone(),ay=V(0,0,-1),az=V().crossVectors(ax,ay);
 GR.quaternion.setFromRotationMatrix(_m.makeBasis(ax,ay,az));GR.position.set(0,0,0);GR.updateMatrixWorld(true);
 const off=GR.localToWorld(V(0,brush?-.076:-.072,0));GR.position.copy(dc).sub(off);if(G.c>.6)GR.position.add(_p.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.0006));GR.updateMatrixWorld(true);
 if(GR.userData.disc)GR.userData.disc.rotation.y+=dt*70*G.spin;if(GR.userData.squeeze)GR.userData.squeeze(G.spin);{const dk=GR.userData.discs&&GR.userData.discs[GR.userData.discKind];if(dk&&dk.userData.spin)dk.userData.spin(G.spin)}/* (the wire wheel blurs at speed) */GR.updateMatrixWorld(true);
 return _l.set(s*PR,PY+c*PR,0)}
// ---------- the welder role (Shad 12 Dec: you're Griff all game, a crew hand does the helper's work): your helper grinds the root and
// wire-brushes the hot pass on his own. Nothing goes into your hands. He takes the half of the joint on his side, 12 down to 6, back and
// forth till it's clean, steps over the pipe and does the other half. His wheel wears the same bins the same way your thumb would.
// your own weld, your own grinding (Shad 15 Dec: "you do all welding, grinding and brushing"): the crew hand only does it when a bot's welding
const OWNG=()=>window.MODE==='weld'/* weld mode: you always grind your own */||!!(window.RUNROD&&(RUNROD.RR.bot==null||RUNROD.RR.bot==='off')&&window.WELD&&WELD.G.bot==null&&!window.NO_OWN_RODS);
const crewRole=()=>!!(PLAY.welder&&PLAY.welder())&&!OWNG(),CRW=()=>window.CREWHAND&&CREWHAND.on()?CREWHAND:null;
const EDGE=.15,HALF_MAX=60,wr=a=>Math.atan2(Math.sin(a),Math.cos(a));/* how far past 12 and 6 he runs into the other half (rad); most he spends on a half (s) */
const inHalf=(ph,s)=>{const u=wr(ph)*s;return u>=-EDGE||u<=-Math.PI+EDGE};
const binClean=k=>G.mode==='brush'?G.sl[k]<.1:G.tr[k]<.08&&G.cr[k]<.08&&G.hu[k]<.05;
function halfClean(s){for(let k=0;k<NB;k++)if(inHalf(phOfBin(k),s)&&!binClean(k))return false;return true}
const _gp=V(0,0,0),_gs=V(0,0,0),_bx=V(0,0,0),_by=V(0,0,0),_bz=V(0,0,0),_gq=new THREE.Quaternion();
function grips(){const g=GR.userData.grips;if(!g||!g.rear)return null;GR.localToWorld(_gp.copy(g.rear.c));GR.localToWorld(_gs.copy((g.side||g.rear).c));return{r:_gp,l:_gs}}
// where he crouches or stands: behind the grinder's back handle, out from the pipe on his side, facing the wheel
function spotFor(cp){const g=grips(),s=G.cw.s;const x=s*Math.max(.45,s*(g?g.r.x:cp.x)*1.15),z=(g?g.r.z:cp.z)-.42;return{x,z,ry:Math.atan2(cp.x-x,cp.z-z),low:(g?g.r.y:cp.y)<.9}}
function crewStart(mode){G.mode=mode;G.dir=1;G.c=0;G.spin=0;G.w=0;G.botOn=false;G.doneT=0;GR.userData.setDisc&&GR.userData.setDisc(mode==='brush'?'wire':'wheel');GR.visible=true;
 const c=CRW(),H=c&&c.H();G.cw={s:H?(Math.sign(H.root.position.x)||1):1,st:'wait',t:0,halves:0,dir:1,ht:0,work:false,drive:false};
 if(c)c.job(mode==='brush'?'brush1':'rootgrind',mode==='brush'?"Your helper's brushing the hot pass.":"Your helper's grinding the root.",()=>G.pct);
 PLAY.say(mode==='brush'?pick(["Helper: Wire wheel. I got 'er, Griff.","Helper: I'll knock the slag off. Set your amps."]):pick(["Helper: I got the root. Go have a dart, Griff.","Helper: Grinding 'er now. Hot pass in five, eh."]),3.5)}
function crewFrame(dt){const w=G.cw,c=CRW(),H=c&&c.H();w.t+=dt;
 if(w.st==='wait'){carry(H,dt);if(w.t>1.2){w.st='go';w.t=0}return}
 if(w.st==='go'){const q0=GR.quaternion.clone(),p0=GR.position.clone();G.ph=G.target=w.s*(-.1);G.phc=G.ph;const cp=pose(0).clone(),sp=spotFor(cp);GR.quaternion.copy(q0);GR.position.copy(p0);if(c)c.to(sp.x,sp.z,sp.ry);w.st='walk';w.t=0;w.cq=w.halves?.6:0;carry(H,0);return}
 if(w.st==='walk'){carry(H,dt);if(!c||c.there()&&w.t>.3){w.st='settle';w.t=0;w.work=true;w.ht=0;w.c0={p:GR.position.clone(),q:GR.quaternion.clone()}}return}
 if(w.st==='settle'&&w.t>.9){w.st='work';w.t=0;w.drive=true}
 if(w.st==='work'){w.ht+=dt;if(halfClean(w.s)||w.ht>HALF_MAX){w.st='lift';w.t=0;w.drive=false}}
 if(w.st==='lift'&&w.t>.7){w.halves++;w.work=false;G.c=G.spin=0;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);if(w.halves<2&&!(G.pct>=1)){w.s=-w.s;w.st='go'}else crewDone();return}
 G.botOn=w.drive;if(w.drive){const k=binOf(G.ph),brush=G.mode==='brush',work=brush?G.sl[k]:Math.max(G.tr[k],G.cr[k],G.hu[k]),u=G.ph*w.s;
  if(u>Math.PI+EDGE)w.dir=-1;else if(u<-EDGE)w.dir=1;G.target=G.ph+w.s*w.dir*dt*(work>.05?(!brush&&G.hu[k]>.2?.35:.7):1.6)}}
// his body and hands on the grinder while it's on the pipe (after pose() has put it there)
function crewBody(dt,cp){const c=CRW(),H=c&&c.H();if(!H)return;const w=G.cw,sp=spotFor(cp),p=H.root.position,f=1-Math.exp(-dt*3);
 if(!w.placed){w.placed=true;w.bx=p.x;w.bz=p.z}w.bx+=(sp.x-w.bx)*f;w.bz+=(sp.z-w.bz)*f;H.place(w.bx,w.bz,Math.atan2(cp.x-w.bx,cp.z-w.bz));
 H.setMode(sp.low?'crouch':'idle');H.lean&&H.lean(sp.low?.12:.35);handOn(w);const g=grips();if(g){const gp=GR.userData.grips,gs=gp.side||gp.rear;H.reach('r',g.r,{tight:true,v:4,k:10,dir:_bx.copy(gp.rear.ax).transformDirection(GR.matrixWorld).negate(),r:gp.rear.r});H.reach('l',g.l,{tight:true,v:4,k:10,dir:_by.copy(gs.ax).transformDirection(GR.matrixWorld).negate(),r:gs.r})}
 /* a tool grip on each handle (dir: pinky to index, the grips' ax run the other way), locked to it: the grinder leads and his hands keep up. As plain holds they
    were capped at .6 m/s and trailed it 50 cm as he set it on the pipe */c.look(cp)}
/* ROADMAP Chapter 0 step 6 (floating arms): the grinder used to jump from his hand onto the pipe the moment he got to his spot, his hands
   catching up 60 to 70 cm behind it over half a second. Now, settling in (.9 s), his left hand comes onto the side handle (.3 s) and the
   grinder goes from where it hung onto the pipe (.6 s); lifting off at the end of a half, it comes up off the pipe, his hands on it all the way */
function handOn(w){if(w.st==='settle'&&w.c0){const e=ease(Math.max(0,Math.min(1,(w.t-.3)/.6)));if(e<1){_gq.copy(w.c0.q).slerp(GR.quaternion,e);GR.position.lerpVectors(w.c0.p,GR.position,e);GR.quaternion.copy(_gq);GR.updateMatrixWorld(true)}}
 else if(w.st==='lift'){const e=ease(Math.min(1,w.t/.7));GR.position.addScaledVector(_p.set(Math.sin(G.ph),Math.cos(G.ph),0),.07*e);GR.position.y+=.05*e;GR.updateMatrixWorld(true)}}
// walking with it: the grinder hangs from his right hand by the back handle, nose down and forward (turning into that over .6 s after it comes off the pipe)
function carry(H,dt){if(!H||!GR.userData.grips){GR.visible=false;return}const w=G.cw;w.placed=false;GR.visible=true;H.root.updateMatrixWorld(true);const hp=H.bones.hand_r.getWorldPosition(_gp),ry=H.root.rotation.y;
 _bx.set(-Math.sin(ry),.55,-Math.cos(ry)).normalize();_by.set(0,1,0).addScaledVector(_bx,-_bx.y).normalize();_bz.crossVectors(_bx,_by);
 _gq.setFromRotationMatrix(_m.makeBasis(_bx,_by,_bz));if(w.cq>0){w.cq-=dt||0;GR.quaternion.slerp(_gq,1-Math.exp(-(dt||0)*8))}else GR.quaternion.copy(_gq);
 GR.position.copy(hp).sub(_p.copy(GR.userData.grips.rear.c).applyQuaternion(GR.quaternion));GR.updateMatrixWorld(true)}
// both halves done (or his time's up): what he says, the result as your own grind would give it, and back to his spot
function crewDone(){const c=CRW(),H=c&&c.H(),brush=G.mode==='brush';G.cw=null;G.botOn=false;G.c=0;G.spin=0;GR.visible=false;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);
 if(H){H.reach('r',null);H.reach('l',null);H.lean&&H.lean(0);H.setMode('idle');H.lookAt(null);c.done(brush?'brush1':'rootgrind');c.to(.8,-1.05,Math.atan2(.1-.8,1.05))}
 if(brush){const slagLeft=clocksWhere(G.sl,v=>v>.35),line=slagLeft.length?`Helper: Couldn't get it all at ${list(slagLeft)}, Griff. Fuck. That'll be in your fill.`:pick(["Helper: Slag's off. Bright all round, Griff.","Helper: Brushed. Clean as a whistle."]);
  const r={slagLeft,time:Math.round(G.tb),line,by:'helper'};G.bres=r;PLAY.job.brush1=r;later(.7,()=>PLAY.say(r.line,5));later(7.5,()=>{if(!(window.__W&&__W.jobs&&__W.jobs.fill))upNext()});return}
 const tracksLeft=clocksWhere(G.tr,v=>v>.3),humpsLeft=clocksWhere(G.hu,v=>v>.35),thin=clocksWhere(G.th,v=>v>=1);
 const line=tracksLeft.length||humpsLeft.length?`Helper: Ran out of time. Still a bit at ${list([...tracksLeft,...humpsLeft])}. Burn it out, Griff.`:thin.length?`Helper: Got 'er thin at ${list(thin)}. Easy on your hot pass there.`:pick(["Helper: Tracks are open all round. She's ready for your hot pass.","Helper: Root's ground. Nice U all round. Burn 'er in, Griff."]);
 const r={tracksLeft,humpsLeft,thin,time:Math.round(G.t),clock:Math.round(G.clock),line,by:'helper'};G.result=r;PLAY.job.rootgrind=r;later(.7,()=>PLAY.say(r.line,5))}
// ---------- every frame
// your headlamp: the welder's arc light (play/weld.js) stands in for it while you grind or brush, since no new light can be made after loading.
// Without it the bottom of the pipe is black at night. It shines in from 45 degrees off your side, so the shiny metal doesn't glare back.
let lampOn=false;function lamp(){const L=window.WELD&&WELD.ARCL();if(!L)return;const want=(G.on||!!(G.cw&&G.cw.work))&&!(WELD.arcOn&&WELD.arcOn());
 if(want){if(!lampOn){lampOn=true;L.color.setRGB(1,.96,.9)}L.position.copy(CPT).add(_p.set(CPT.x,CPT.y-PY,0).multiplyScalar(1.1)).add(_e.set(0,0,.18));L.intensity=(window.LOW_GFX?.35:.3)*(G.cw?1:ease(G.glide))}
 else if(lampOn){lampOn=false;L.intensity=0;L.color.setHex(0xd6e6ff)}}
function step(dt,t){if(!built)return;WT+=dt;for(let i=TM.length-1;i>=0;i--)if(WT>=TM[i][0]){const f=TM[i][1];TM.splice(i,1);f()}
 // the five-minute clock: from the root's last rod (or the start, when the game starts at the grind) to the hot pass's first strike
 if(!G.clockGo&&PLAY.job.root&&!PLAY.job.hot){G.clockGo=G.clockOn=true}// (started at the grind or the hot pass: from the start)
 if(G.clockOn){if(window.__HP&&__HP.struck()||PLAY.job.hot)G.clockOn=false;else{G.clock+=dt;
  if(G.clock>HURRY&&!G.hurried){G.hurried=true;PLAY.say(crewRole()?(PLAY.job.rootgrind?"Helper: Four minutes, Griff. Hot pass, let's fuckin' go.":"Helper: Fuck, four minutes. Almost there."):"Griff: Hurry up fuck, hot pass.",4)}
  if(G.clock>LIMIT&&!G.lated){G.lated=true;PLAY.say(crewRole()?"Helper: That's five minutes. Root's cooling off on us.":"Griff: That's five minutes. Root's cooling off on us.",4);window.DYLAN&&DYLAN.strike('slow')}}}
 stepChips(dt);if(!G.seeded&&PLAY.job.root){G.seeded=true;seedRoot()}
 // the stand-in helper starts its own job when it comes up
 if(crewRole()){if(!G.cw&&!G.on){if(wantGrind())crewStart('grind');else if(wantBrush())crewStart('brush')}}
 else if(G.bot!=null&&!G.on&&!PLAY.tool){if(wantGrind())enter('grind');else if(wantBrush())enter('brush')}
 if(G.dirty&&t-G.lastPaint>.08){G.dirty=false;G.lastPaint=t;if(G.mode==='brush')paintSlag();else paintRoot()}
 lamp();if(G.cw){crewFrame(dt);if(!G.cw||!G.cw.work)return}else if(!G.on)return;const cw=!!G.cw;LZ.want=!cw&&G.dir>0&&G.glide>.5;
 const live=cw||G.dir>0&&G.glide>=1,brush=G.mode==='brush';if(live&&(!cw||G.cw.drive)){if(brush)G.tb+=dt;else G.t+=dt}
 if(cw){}/* crewFrame drives the wheel */else if(G.bot!=null&&live)bot(dt);else G.botOn=false;
 // the wheel chases your finger along the groove, with weight
 const press=(G.touch||G.botOn)&&live,d=Math.max(-.3,Math.min(.3,G.target-G.ph));// no lead to run on after your thumb stops (audit: it ran on up to 1.8 s)
 G.target=G.ph+d;const st=press?Math.max(-W_MAX*dt,Math.min(W_MAX*dt,d)):0;G.ph+=st;
 G.w+=(Math.abs(st)/Math.max(dt,1e-4)-G.w)*(1-Math.exp(-dt*8));
 G.c+=((press?1:0)-G.c)*(1-Math.exp(-dt*(press?9:6)));G.spin+=((press?1:0)-G.spin)*(1-Math.exp(-dt*(press?6:1.5)));
 if(cw){CPT.set(Math.sin(G.ph)*PR,PY+Math.cos(G.ph)*PR,0);G.phc=G.ph}/* (the headlamp aims at his wheel) */
 const cp=pose(dt).clone();if(cw)crewBody(dt,cp);else hands(dt,cp);
 const k0=binOf(G.ph),on=G.c>.6&&live,eff=1-.65*Math.max(0,Math.min(1,(G.w-1.5)/1)),s=Math.sin(G.ph),c=Math.cos(G.ph);// too fast and the wheel only skims
 _n.set(s,c,0);_t.set(c,-s,0);let thinHere=0,dirtyHere=0;
 if(on){for(let j=-HW;j<=HW;j++){const k=((k0+j)%NB+NB)%NB,wg=1-Math.pow(Math.abs(j)/(HW+1),2),a=dt*wg*eff*G.c;
   if(brush){if(G.sl[k]>0){const was=G.sl[k];G.sl[k]=Math.max(0,G.sl[k]-a*BRUSH);if(was>.05&&Math.random()<dt*(window.LOW_GFX?60:110)*wg)chip(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.8).add(_z.set(0,.3,-.5)));
     if(Math.random()<dt*22*wg*was)crackle();G.dirty=true}dirtyHere=Math.max(dirtyHere,G.sl[k])}
   else{const clean=G.tr[k]<.08&&G.cr[k]<.08&&G.hu[k]<.05;
    if(!clean){G.tr[k]=Math.max(0,G.tr[k]-a*RATE*1.1);G.cr[k]=Math.max(0,G.cr[k]-a*RATE);G.hu[k]=Math.max(0,G.hu[k]-a*RATE*.55)}
    else G.th[k]+=dt*wg*(G.w<.15?THIN_DWELL:THIN_MOVE);
    G.dirty=true;dirtyHere=Math.max(dirtyHere,Math.max(G.tr[k],G.cr[k],G.hu[k]));thinHere=Math.max(thinHere,G.th[k])}}
  // sparks: a tight orange fan off the wheel (the wire wheel throws a few), back along its spin
  window.WELD&&WELD.emit(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.35).add(_z.set(0,-.2,-.45)),brush?.65:.3,brush?3.4:5.5,Math.round(dt*(brush?30:(window.LOW_GFX?420:800))+(brush?Math.random()-.5:0)),brush?.14:0);/* the wire wheel's: fine, short and quick to die; a few a second (step 9b try 2: duGtsZ8ScaY 0:20, one thin spark in view; 210 a second read as a grinding disc) */
  if(brush&&window.WELD)if(dirtyHere>.03&&WELD.dust)WELD.dust(cp,_e.copy(_t).multiplyScalar(-1).addScaledVector(_n,.5),Math.floor(dt*(window.LOW_GFX?140:300)*Math.min(1,dirtyHere*2)+Math.random()));/* slag dust, as long as there's slag under the wheel */
  if(!brush&&thinHere>.55&&!cw){G.warnT-=dt;if(G.warnT<=0){G.warnT=5;PLAY.say(`Griff: Easy! You're going through at ${clockOf(G.ph)}!`,3)}}}
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',G.spin>.05&&G.dir>0,(brush?1.0:1.16)-.14*G.c,on?95:86,cp);
 // the ring at the wheel: green on work still to do, white when it's clean, amber then red if you sit on clean metal
 if(cue&&!cw){const show=live&&(G.touch||G.c>.1);cue.style.display=show?'block':'none';
  if(show){const[x,y]=scr(cp);cue.style.left=x+'px';cue.style.top=y+'px';cue.style.borderColor=thinHere>=1?'#ff3b2f':thinHere>.4?'#ffb020':dirtyHere>.05?'#4ee27a':'rgba(255,255,255,.85)'}}
 // how far along: clean bins; Done shows near the end (or after a while); clean all round and you lift off: finished
 let n=0;for(let k=0;k<NB;k++)if(brush?G.sl[k]<.1:(G.tr[k]<.08&&G.cr[k]<.08&&G.hu[k]<.05))n++;G.pct=n/NB;
 if(cw)return;
 showPanel(live);if(live)drawPanel();
 if(live){$('tdone').style.display=G.pct>.85||(brush?G.tb:G.t)>40?'block':'none';
  if(G.pct>=1&&!G.touch&&(G.touched||G.bot!=null)&&!G.botOn){G.doneT+=dt;if(G.doneT>.9){G.doneT=0;finish()}}else G.doneT=0}}
// ---------- the ring: the whole joint as the view sees it (12 at the top, 3 o'clock on the right)
function showPanel(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none';if(LZ.el)LZ.el.style.display=on?'block':'none'}}
function drawPanel(){const c=pctx,W=256,C=W/2,brush=G.mode==='brush';c.clearRect(0,0,W,W);
 for(let k=0;k<NB;k++){const a0=phOfBin(k)-Math.PI/NB-Math.PI/2,a1=a0+TAU/NB;let col;
  if(brush)col=G.sl[k]>.1?(G.sl[k]>.6?'#5d6168':'#8f8a7a'):'#4ee27a';
  else col=G.th[k]>=1?'#ff3b2f':G.th[k]>.4?'#ffb020':G.hu[k]>.05&&G.hu[k]>=G.tr[k]-.2?'#ff9a3b':G.tr[k]>.08||G.cr[k]>.08?'#5d6168':'#4ee27a';
  c.strokeStyle=col;c.lineWidth=26;c.beginPath();c.arc(C,C,86,a0,a1+.004);c.stroke()}
 const a=G.ph-Math.PI/2;c.fillStyle='#fff';c.beginPath();c.arc(C+Math.cos(a)*86,C+Math.sin(a)*86,11,0,7);c.fill();
 const RG=window.HOT,left=LIMIT-G.clock,clockOn=!brush&&(G.clockOn||G.clock>0);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f3efe6';c.font='900 34px system-ui,sans-serif';
 if(clockOn){c.fillStyle=left<0?'#ff6a5a':left<60?'#ffb13b':'#f3efe6';c.fillText((left<0?'+':'')+fmt(left),C,C-10);c.font='700 17px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText(left<0?'hot pass late':'to the hot pass',C,C+20)}
 else{c.fillText(Math.floor(G.pct*100)+'%',C,C-10);c.font='700 17px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText(brush?'slag off':'ground',C,C+20)}
 const txt=brush?(G.pct>=1?'Bright all round. Lift off.':'Grey is slag. Run the wire wheel over it.'):(G.pct>=1?'Open all round. Lift off.':'Grey: tracks. Orange: humps. Red: too thin.');if(ptxt._t!==txt){ptxt._t=txt;ptxt.textContent=txt}void RG}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#rgpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#rgpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35)}
#rgpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
#rglens{position:fixed;z-index:3;display:none;pointer-events:none;right:max(14px,calc(env(safe-area-inset-right) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px));width:170px;height:170px;border:2px solid rgba(255,177,59,.8);border-radius:14px;box-shadow:0 0 0 3px rgba(11,18,38,.7)}
#rglens .t{position:absolute;left:8px;top:6px;font:900 11px var(--ui-font,system-ui),sans-serif;letter-spacing:.08em;color:#f2efe8;text-shadow:0 1px 2px #000;text-transform:uppercase}
@media (orientation:portrait){#rglens{width:190px;height:190px;right:50%;margin-right:-95px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 96px)}}
@media (orientation:portrait){#rgpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#rgpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='rgpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 LZ.el=document.createElement('div');LZ.el.id='rglens';LZ.el.innerHTML='<div class="t">Close up</div>';document.body.appendChild(LZ.el);lensHook();
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');cue=$('cue');
 // Done and Back belong to whichever job is in your hands: take them first while this one is (buff.js listens on them too)
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();finish()}},true);
 $('tback').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();leave()}},true)});
// ---------- the stand-in helper: bot(1) sweeps round steadily, slowing over the humps, never parking; lifts off when it's clean.
// bot(0) races round once (the wheel skims, tracks left), parks on one spot till it's thin, and calls it done.
function bot(dt){const good=!!G.bot,b=G.b||(G.b={t:0,dir:1,start:G.ph,park:0});b.t+=dt;G.botOn=true;const k=binOf(G.ph),brush=G.mode==='brush';
 if(good){if(G.pct>=1){G.botOn=false;return}const work=brush?G.sl[k]:Math.max(G.tr[k],G.cr[k],G.hu[k]);G.target=G.ph+b.dir*dt*(work>.05?(G.hu[k]>.2&&!brush?.35:.7):1.6)}
 else{if(b.t<5){G.target=G.ph+dt*2.6}else if(b.t<8.5){G.target=G.ph}else{G.botOn=false;if(b.t>9.5){G.b=null;finish()}}}}
// ---------- hooks: the shared clock, thin spots for the hot pass, the job card, tests
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('root grind',e)}};
const W_=window.__W=window.__W||{};W_.jobs=W_.jobs||{};
const tap=()=>TOUCH?'Tap the orange button.':'Press E.',clk=()=>{const l=LIMIT-G.clock;return G.clockOn?(l>=0?` Hot pass in ${fmt(l)}.`:` Hot pass late by ${fmt(l)}!`):''};
W_.jobs.rootgrind={get title(){return crewRole()?'Helper grinds the root':'Grind the root'},done:'Root ground',on:()=>wantGrind(),
 hint:()=>crewRole()?"Your helper's grinding the root."+clk():(G.on&&G.mode==='grind'?(TOUCH?'Put your finger on the root and drag it along.':'Drag along the root.')+' Open the grey tracks, flatten the humps.':PLAY._bl==='Grind the root'?tap():'Back to the joint. Grab the grinder.')+clk(),
 bar:()=>(G.on||G.cw)&&G.mode==='grind'?G.pct:Math.max(0,1-G.clock/LIMIT),get walk(){return crewRole()?'':'Back to the joint. Grab the grinder.'}};
W_.jobs.brush1={get title(){return crewRole()?'Helper brushes the hot pass':'Wire-brush the hot pass'},done:'Hot pass brushed',on:()=>wantBrush(),
 hint:()=>crewRole()?"Your helper's brushing the hot pass.":G.on&&G.mode==='brush'?(TOUCH?'Drag the wire wheel along the bead':'Drag along the bead')+' till the grey slag is gone all round.':PLAY._bl==='Wire-brush the hot pass'?tap():'Back to the joint. Wire wheel on the grinder.',
 bar:()=>(G.on||G.cw)&&G.mode==='brush'?G.pct:null,get walk(){return crewRole()?'':'Back to the joint. Wire wheel on the grinder.'}};
window.__RG={G,LC,enter,leave,finish,upNext,live:true,LIMIT,clock:()=>G.clock,
 thinAt:ph=>G.th[binOf(ph)]>=1?clockOf(ph):0,
 bot:m=>{G.bot=m;G.b=null;if(m==null){if(!G.cw)G.botOn=false}else if(!crewRole()&&!G.on&&!PLAY.tool){if(wantGrind())enter('grind');else if(wantBrush())enter('brush')}},
 fill:(k,v)=>{G[k].fill(v);G.dirty=true}};
window.__BR={bot:m=>window.__RG.bot(m)};
})();
