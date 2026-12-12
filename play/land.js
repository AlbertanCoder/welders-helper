'use strict';
// play/land.js: Step 3, putting the land on and filing the burr. The buffed end comes with hardly any land: thin all round (0.3 to 1.2 mm),
// a knife edge in a couple of spots, maybe one spot already a penny, and a burr or three rolled over on the inside edge.
// Shad, 10 Dec: you hold the 4.5" grinder's 1/4" wheel FLAT ON THE END of the pipe (the root face, square to the pipe) and grind till there's
// a penny of flat land all round. Grinding the end back against the 30 degree bevel makes the land WIDER; go too long and it's too fat, and
// that can't be taken back. Your finger on the rim puts the wheel there, the same as buffing. A close-up shows the bevel from the side at the
// wheel: the land in mm against a penny (1.6 mm; good 0.8 to 2.4). Then a half-round file: short strokes along the inside edge over each burr.
// Result: PLAY.job.land = {byClock, thin, thick, burrs, line, time, seed}. For the root later (Part B): thin = a knife edge left (burn-through
// risk), thick = ground too fat (lack of penetration risk).
(function(){
const PLAY=window.PLAY,S=PLAY.state,Q=new URLSearchParams(location.search),$=id=>document.getElementById(id);
const WT=.00635,WTMM=6.35,TAN30=Math.tan(30*Math.PI/180),LAND=.0016,BEV=(WT-LAND)*TAN30,CUT=.11;
const PENNY=1.6,LO=.8,HI=2.4;// mm: a penny land, and the good range (1/16" give or take 1/32")
const EW=1024,EH=256,ROW={bore:[0,.30],face:[.30,.40],cut:[.40,1]},NB=180,FACE0=ROW.face[0]*EH,FACEH=(ROW.face[1]-ROW.face[0])*EH;
const RATE=1.4,HW=4,W_MAX=14;// mm a second of land grown right under the wheel; the wheel's bite round the rim in bins (~45 mm); fastest it follows you (rad/s)
const STANCE={x:.55,z:-.42,yaw:Math.atan2(-.55,.42)-Math.PI};// kneeling where you buffed
const G={on:false,dir:1,glide:0,phase:'grind',ph:0,target:0,phc:0,c:0,w:0,spin:0,touch:false,pid:null,sx:0,sy:0,touched:false,
 land:new Float32Array(NB),burrs:[],t:0,result:null,bot:null,botPress:false,st:{dir:0,len:0,back:0,hit:-1,rasped:false},warnT:0,evenT:0,doneT:0,
 toldEven:false,toldBurrs:false,dirty:true,lastComp:-1,seed:0,max:0,started:false};
let T=THREE,END=null,GR=null,FILE=null,BURR=[],SPARKS=null,FILL=null,BUFF=undefined,PANEL=null,PCTX=null,PTXT=null,MARKS=[],cue=null,built=false,doneLabel='Done';
const C={};const cnv=()=>{const c=document.createElement('canvas');c.width=EW;c.height=EH;return c};
const rowPx=r=>r*EH;
// ---------- seedable dice: ?seed=N gives the same end every time (tests); otherwise a new one each game
let sd=Q.has('seed')?(+Q.get('seed')>>>0):((Math.random()*4294967296)>>>0);const seed0=sd;
function rng(){sd=(sd+0x6D2B79F5)>>>0;let t=sd;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
// angle round the end (0 = 12 o'clock, + toward +x, your 9 o'clock looking at the end) <-> texture u, bin, clock: the same as buff.js
const uOf=ph=>(((Math.PI-ph)/(2*Math.PI))%1+1)%1;
const binOf=ph=>Math.floor(uOf(ph)*NB)%NB;
const phOfBin=k=>Math.PI-(k+.5)/NB*2*Math.PI;
const clockOf=ph=>{const c=Math.round((((-ph/(2*Math.PI))*12)%12+12)%12);return c===0?12:c};
function wrapA(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}
const list=a=>a.slice(0,3).join(', ').replace(/, ([^,]*)$/,' and $1')+" o'clock";/* audit 2: short captions: "2, 3 and 7 o'clock" */
// ---------- the end as it comes to you: thin all round with a wobble, two knife edges, maybe one spot already a penny, burrs on the inside edge
function deal(s){sd=G.seed=(s==null?seed0:s)>>>0;
 const p1=rng()*6.283,p2=rng()*6.283,fat=rng()*6.283,hasPenny=rng()<.7,thin=[];
 for(let i=0;i<80&&thin.length<2;i++){const a=rng()*6.283;if(Math.abs(wrapA(a-fat))>1.4&&thin.every(b=>Math.abs(wrapA(a-b))>1.4))thin.push(a)}
 const dip=thin.map(()=>.03+rng()*.1),top=1.5+rng()*.15;
 for(let k=0;k<NB;k++){const a=phOfBin(k);let v=.75+.3*Math.sin(a+p1)+.15*Math.sin(2*a+p2);
  if(hasPenny)v+=(top-v)*Math.exp(-Math.pow(wrapA(a-fat)/.3,2));thin.forEach((b,i)=>{v+=(dip[i]-v)*Math.exp(-Math.pow(wrapA(a-b)/.2,2))});G.land[k]=Math.max(.02,v)}
 G.burrs=[];const nb=rng()<.5?2:3;for(let i=0;i<80&&G.burrs.length<nb;i++){const a=rng()*6.283;if(G.burrs.every(b=>Math.abs(wrapA(a-b.ph))>1.0))G.burrs.push({ph:a,need:rng()<.5?3:4,n:0})}
 G.fat=clockOf(fat);G.thin0=thin.map(clockOf);G.phase='grind';G.t=0;G.result=null;G.toldEven=G.toldBurrs=false;G.ph=G.target=G.phc=wrapA(fat+1.6);G.dirty=true;placeBurrs()}
// started past this job (?at=<later job>): the end as Griff would leave it, a penny all round and no burr
function finishedLook(){for(let k=0;k<NB;k++){const a=phOfBin(k);G.land[k]=1.6+.08*Math.sin(3*a+1)}for(const b of G.burrs)b.n=b.need;G.phase='file';G.dirty=true;placeBurrs()}
// ---------- the pipe end: the same lathe as buff.js, drawn a hair in front of it so this copy (which carries the land) wins
function endUV(r,a){const PRi=PR-WT;
 if(r<PRi+.0002)return lerp(ROW.bore[0],ROW.bore[1],1-clamp(a/.3,0,1));
 if(a<=BEV+1e-4&&r<PR-1e-4)return lerp(ROW.face[0],ROW.face[1],clamp((r-PRi)/WT,0,1));
 return lerp(ROW.cut[0],ROW.cut[1],clamp(a/CUT,0,1))}
function endGeo(){const PRi=PR-WT,P2=PR+.0004;
 const pts=[[PRi,.3],[PRi,.15],[PRi,.05],[PRi,0],[PRi+LAND,0],[PR,BEV],[P2,BEV+.01],[P2,.04],[P2,CUT]].map(p=>new T.Vector2(p[0],p[1]));
 const g=new T.LatheGeometry(pts,128),P=g.attributes.position,U=g.attributes.uv;
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);U.setXY(i,U.getX(i),1-endUV(Math.hypot(x,z),y))}
 g.computeVertexNormals();g.rotateX(Math.PI/2);return g}
// buff.js's own end canvas (and its roughness one): the buffed look underneath; found once, by its size, on the lathe at the end
function buffCanvases(){if(BUFF!==undefined)return BUFF;BUFF=null;
 scene.traverse(o=>{if(!BUFF&&o!==END&&o.isMesh&&o.geometry&&o.geometry.type==='LatheGeometry'&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===EW&&o.material.map.image.height===EH)
  BUFF={end:o.material.map.image,rm:o.material.roughnessMap&&o.material.roughnessMap.image}});return BUFF}
// a stand-in if buff.js isn't there: grey scale on the cutback, bright steel on the face
function paintBase(){const d=C.base.getContext('2d');d.fillStyle='#4a4d52';d.fillRect(0,0,EW,EH);d.fillStyle='#1d1814';d.fillRect(0,0,EW,FACE0);
 d.fillStyle='#cfd3d7';d.fillRect(0,FACE0,EW,FACEH+.23*(EH-FACE0-FACEH));
 for(let i=0;i<2500;i++){const v=rnd(150,236)|0;d.strokeStyle=`rgba(${v},${v+3},${v+8},${rnd(.2,.6)})`;d.lineWidth=rnd(.5,1.3);const x=rnd(0,EW),y=rnd(FACE0,EH*.6);d.beginPath();d.moveTo(x,y);d.lineTo(x+rnd(8,40),y);d.stroke()}}
// the ground land: bright, with fine scratches across it from the wheel
function paintLandTex(){const d=C.landT.getContext('2d');d.fillStyle='#eceef0';d.fillRect(0,0,EW,EH);
 for(let i=0;i<3000;i++){const v=rnd(170,255)|0,x=rnd(0,EW),y=rnd(FACE0-2,FACE0+FACEH*.55);d.strokeStyle=`rgba(${v},${v},${v+4},${rnd(.3,.8)})`;d.lineWidth=rnd(.6,1.4);d.beginPath();d.moveTo(x,y);d.lineTo(x+rnd(-3,3),y+rnd(3,9));d.stroke()}}
const landAt=x=>{const f=x/EW*NB-.5,k=Math.floor(f),a=f-k;return G.land[(k+NB)%NB]*(1-a)+G.land[(k+1)%NB]*a};
function compose(){const B=buffCanvases(),e=C.end.getContext('2d'),r=C.rm.getContext('2d');
 e.globalCompositeOperation='source-over';e.drawImage(B?B.end:C.base,0,0);if(B&&B.rm)r.drawImage(B.rm,0,0);else{r.fillStyle='rgb(0,110,170)';r.fillRect(0,0,EW,EH)}
 // the land: a bright flat ring from the bore edge out, a dark corner line where it meets the darker bevel. Drawn twice its real width:
 // 1.6 mm on a 12" end is a pixel or two on a phone; doubled, a fat spot fills the face and a knife edge is a hairline (the close-up has the true mm)
 const edge=[];for(let x=0;x<=EW;x+=4)edge.push([x,FACE0+FACEH*clamp(2*landAt(x)/WTMM,0,1)]);
 e.save();e.beginPath();e.moveTo(0,FACE0-1);for(const[x,y]of edge)e.lineTo(x,y);e.lineTo(EW,FACE0-1);e.closePath();e.clip();e.drawImage(C.landT,0,0);e.restore();
 r.save();r.beginPath();r.moveTo(0,FACE0-1);for(const[x,y]of edge)r.lineTo(x,y);r.lineTo(EW,FACE0-1);r.closePath();r.fillStyle='rgb(0,70,220)';r.fill();r.restore();
 e.save();e.globalCompositeOperation='multiply';e.fillStyle='#6a7078';e.beginPath();e.moveTo(0,FACE0+FACEH+1);for(const[x,y]of edge)e.lineTo(x,y);e.lineTo(EW,FACE0+FACEH+1);e.closePath();e.fill();e.restore();
 e.lineWidth=1.6;e.strokeStyle='rgba(24,26,30,.9)';e.beginPath();edge.forEach(([x,y],i)=>i?e.lineTo(x,y+.8):e.moveTo(x,y+.8));e.stroke();
 e.lineWidth=1;e.strokeStyle='rgba(255,255,255,.9)';e.beginPath();edge.forEach(([x,y],i)=>i?e.lineTo(x,y-.6):e.moveTo(x,y-.6));e.stroke();
 // burrs: a ragged rolled lip on the inside edge, shrinking as you file
 for(const b of G.burrs){const left=1-b.n/b.need;if(left<=0)continue;const x=uOf(b.ph)*EW;
  for(const ox of[-EW,0,EW])for(let i=0;i<14;i++){const xx=x+ox+rnd(-13,13)*left,h=rnd(2,7)*left;e.fillStyle=i%2?'rgba(245,246,248,.95)':'rgba(40,36,32,.85)';e.fillRect(xx,FACE0-h,rnd(1.5,3.5),h)}}
 END.material.map.needsUpdate=true;END.material.roughnessMap.needsUpdate=true}
// ---------- sparks off the wheel, grey filings off the file
const SN=window.LOW_GFX?220:420,SP=new Float32Array(SN*6),SC=new Float32Array(SN*6),SPK=[];let spI=0;
function sparks(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(SP,3));g.setAttribute('color',new T.BufferAttribute(SC,3));
 SPARKS=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPARKS.frustumCulled=false;scene.add(SPARKS);
 for(let i=0;i<SN;i++)SPK.push({p:new T.Vector3(),v:new T.Vector3(),life:1,max:0,b:0,kind:0})}
const _r=new T.Vector3();
function emit(p,dir,spread,speed,n,kind=0){for(let k=0;k<n;k++){const s=SPK[spI=(spI+1)%SN];s.p.copy(p);s.v.copy(dir).add(_r.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize().multiplyScalar(speed*rnd(.5,1.2));s.life=0;s.max=kind?rnd(.3,.6):rnd(.25,.7);s.b=0;s.kind=kind}}
function stepSparks(dt){if(!SPARKS)return;for(let i=0;i<SN;i++){const s=SPK[i],o=i*6;if(s.life>=s.max){SP.fill(0,o,o+6);SC.fill(0,o,o+6);continue}
  s.life+=dt;s.v.y-=9.8*dt;s.v.multiplyScalar(1-.6*dt);s.p.addScaledVector(s.v,dt);if(s.p.y<.01&&s.v.y<0){if(s.b)s.life=s.max;s.p.y=.01;s.v.y*=-.25;s.v.x*=.5;s.v.z*=.5;s.b=1}
  const k=1-s.life/s.max,sp=s.v.length()||1,len=s.kind?.004:.025+sp*.02;SP[o]=s.p.x;SP[o+1]=s.p.y;SP[o+2]=s.p.z;SP[o+3]=s.p.x-s.v.x/sp*len;SP[o+4]=s.p.y-s.v.y/sp*len;SP[o+5]=s.p.z-s.v.z/sp*len;
  if(s.kind){const g=.28*k;SC[o]=SC[o+1]=SC[o+2]=SC[o+3]=SC[o+4]=SC[o+5]=g}
  else{const h=k*1.6;SC[o]=7*h;SC[o+1]=(2.2+3*k)*h;SC[o+2]=(.5+2.2*k*k)*h;SC[o+3]=2.2*h;SC[o+4]=.6*h;SC[o+5]=.08*h}}
 SPARKS.geometry.attributes.position.needsUpdate=true;SPARKS.geometry.attributes.color.needsUpdate=true}
// ---------- the half-round file: 200 mm blade, x from the point (-x) to the handle (+x), the flat face on -y (on the steel), the belly on +y
function handFile(){const g=new T.Group();
 const teeth=canvasTex(256,32,(d,w,h)=>{d.fillStyle='#6a6e73';d.fillRect(0,0,w,h);d.lineWidth=1;for(let x=-h;x<w+h;x+=3){d.strokeStyle='rgba(18,20,24,.75)';d.beginPath();d.moveTo(x,0);d.lineTo(x+h*.6,h);d.stroke()}
  for(let x=0;x<w+h;x+=4){d.strokeStyle='rgba(210,214,220,.3)';d.beginPath();d.moveTo(x,0);d.lineTo(x-h*.45,h);d.stroke()}});
 const stl=new T.MeshStandardMaterial({map:teeth,color:0xc4c8cc,roughness:.45,metalness:.85}),hm=new T.MeshStandardMaterial({color:0x7a1e18,roughness:.55}),fe=new T.MeshStandardMaterial({color:0xa9adb2,roughness:.3,metalness:.95});
 const bg=new T.BoxGeometry(.2,.005,.02,10,1,6),P=bg.attributes.position;
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),t=(x+.1)/.2,w=lerp(.45,1,Math.min(1,t*1.3));const zz=z*w,belly=1-Math.pow(zz/(.01*w),2);P.setXYZ(i,x,y>0?.0005+.0035*belly*w:-.0015,zz)}
 bg.computeVertexNormals();const blade=new T.Mesh(bg,stl);g.add(blade);
 const tang=new T.Mesh(new T.BoxGeometry(.035,.004,.007),fe);tang.position.x=.115;g.add(tang);
 const handle=new T.Mesh(TOOLS.latheX([[.12,0],[.12,.009],[.128,.011],[.15,.014],[.2,.015],[.225,.013],[.235,.008],[.237,0]],18),hm);g.add(handle);
 const fer=new T.Mesh(TOOLS.latheX([[.118,0],[.118,.01],[.13,.011],[.13,0]],18),fe);g.add(fer);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 g.userData.grip={c:new T.Vector3(.18,0,0),ax:new T.Vector3(1,0,0),up:new T.Vector3(0,1,0),r:.014};
 g.userData.tip={c:new T.Vector3(-.075,.004,0),ax:new T.Vector3(0,0,1),up:new T.Vector3(0,1,0),r:.006};
 g.visible=false;scene.add(g);return g}
// a burr: a ragged sliver of steel rolled over the inside edge
function burrMesh(m){const g=new T.BoxGeometry(.022,.0016,.0018,6,1,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),e=1-Math.pow(Math.abs(x)/.011,2);P.setY(i,P.getY(i)*e+rnd(-.0004,.0004)*e);P.setZ(i,P.getZ(i)*e)}
 g.computeVertexNormals();const o=new T.Mesh(g,m);o.visible=false;scene.add(o);return o}
function placeBurrs(){if(!built)return;const PRi=PR-WT;BURR.forEach((o,i)=>{const b=G.burrs[i],left=b?1-b.n/b.need:0;o.visible=!!b&&left>0&&END.visible;if(!b)return;
 o.position.set(Math.sin(b.ph)*(PRi-.0007),PY+Math.cos(b.ph)*(PRi-.0007),-.0006);o.rotation.set(0,0,-b.ph);o.scale.set(.4+.6*left,left,left)})}
// ---------- build, before the loading warm-up so every material is compiled up front
let KG=1,WHEEL_Y=.0736;
function build(){T=THREE;for(const k of['base','end','rm','landT'])C[k]=cnv();paintBase();paintLandTex();
 const et=new T.CanvasTexture(C.end);et.encoding=T.sRGBEncoding;et.anisotropy=window.LOW_GFX?1:4;et.wrapS=T.RepeatWrapping;const rt=new T.CanvasTexture(C.rm);rt.wrapS=T.RepeatWrapping;
 END=new T.Mesh(endGeo(),new T.MeshStandardMaterial({side:T.DoubleSide,map:et,roughnessMap:rt,metalnessMap:rt,roughness:1,metalness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 END.position.set(0,PY,0);END.receiveShadow=true;END.visible=false;scene.add(END);
 // the 4.5" grinder with a 1/4" grinding wheel (tools.js builds the 7" one; size 4.5 scales it down; older tools.js: scale it here)
 GR=TOOLS.grinder({size:4.5,disc:'wheel',side:'right'});const u=GR.userData;KG=u.size===4.5?(u.k||.68):.64;if(u.size!==4.5)GR.scale.setScalar(KG);
 const wm=u.discs.wheel.children[0],ws=(.00635/KG)/.0032;wm.scale.y=ws;WHEEL_Y=.06+.012+.0016*ws;// a 1/4" wheel is twice the 1/8" pipeline wheel
 GR.visible=false;scene.add(GR);FILE=handFile();
 const bm=new T.MeshStandardMaterial({color:0xd8dce0,roughness:.3,metalness:.95});for(let i=0;i<3;i++)BURR.push(burrMesh(bm));
 sparks();built=true;
 scene.traverse(o=>{if(!FILL&&o.isPointLight&&o.color.getHex()===0xfff0dc&&Math.abs(o.distance-2.2)<.01)FILL=o});// buff.js's work light on the bevel (no new light)
 deal(Q.has('seed')?seed0:null);if(PLAY.before('land')){finishedLook();PLAY.job.land=Object.assign(judge(),{skipped:true,line:''})}}
const st0=PLAY.start;PLAY.start=function(){build();st0();BUFF=undefined;STEPS.push(stepLand)};// after buff.js's steps, so its work light is ours while we grind
// ---------- the job
PLAY.ACTS.unshift({label:()=>G.phase==='file'?'File the burr':'Put the land on',
 can:()=>built&&PLAY.ready('land')&&!PLAY.job.land&&!(PLAY.job.buff&&PLAY.job.buff.wantTouch)&&!PLAY.tool&&!S.busy&&S.x>.25&&S.x<1.4&&S.z>-1.5&&S.z<.6,run:()=>enter()});
const LO_CAM=new THREE.PerspectiveCamera(),LK=new THREE.Vector3(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const portrait=()=>innerWidth/innerHeight<1;
function enter(){if(!built||PLAY.tool)return;G.on=true;G.dir=1;G.glide=0;G.touched=false;G.touch=false;G.pid=null;g0.p.copy(cam.position);g0.q.copy(cam.quaternion);G.phc=G.ph;
 PLAY.tool=TOOL;S.x=STANCE.x;S.z=STANCE.z;S.yaw=STANCE.yaw;S.pitch=-.5;GR.visible=G.phase==='grind';FILE.visible=G.phase==='file';G.dirty=true;
 $('camb').style.display='none';$('tback').style.display='block';const d=$('tdone');doneLabel=d.textContent;d.textContent=G.phase==='file'?'Done':'File the burr';d.style.display='none';
 const h=$('hint');if(h){h.textContent=matchMedia('(pointer:fine)').matches?'Drag round the pipe end: the wheel follows':'Slide your finger round the rim: the wheel follows';h.style.opacity=1;setTimeout(()=>h.style.opacity=0,4000)}
 if(!G.started){G.started=true;setTimeout(()=>PLAY.say("Griff: Wheel flat on the end, square. Bring those knife edges up to a penny all round. Don't go fat.",6),600)}
 else if(G.phase==='file')PLAY.say("Griff: Burrs are on the inside edge, by the orange rings. Three, four strokes each.",5)}
function leave(){G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent=doneLabel;if(cue)cue.style.display='none';showPanel(false);showMarks(false)}
function startFile(){if(G.phase==='file')return;G.phase='file';G.evenT=0;GR.visible=false;FILE.visible=true;G.st.dir=0;
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);if(cue)cue.style.display='none';$('tdone').textContent='Done';
 PLAY.say("Griff: Now the file. Burrs are on the inside edge, by the orange rings. Three, four strokes each.",5)}
function judge(){const per=Array.from({length:12},()=>[]);for(let k=0;k<NB;k++)per[clockOf(phOfBin(k))%12].push(G.land[k]);
 const byClock=per.map(a=>{const mn=Math.min(...a),mx=Math.max(...a),av=a.reduce((s,v)=>s+v,0)/a.length;return+(mn<LO?mn:mx>HI?mx:av).toFixed(1)});
 const thin=[],thick=[];per.forEach((a,i)=>{if(Math.min(...a)<LO)thin.push(i||12);if(Math.max(...a)>HI)thick.push(i||12)});thin.sort((a,b)=>a-b);thick.sort((a,b)=>a-b);
 const left=G.burrs.filter(b=>b.n<b.need),bc=left.map(b=>clockOf(b.ph)).sort((a,b)=>a-b);
 let line;if(!thin.length&&!thick.length)line=left.length?`Griff: Land's good, but you left the burr on at ${list(bc)}. That hangs up my root. File it next time.`:"Griff: Penny land all round. That's how I like it.";
 else if(thin.length)line=`Griff: Knife edge at ${list(thin)}. That'll burn through.`+(thick.length?` Fat at ${list(thick)}.`:'')+(left.length?` Burr at ${list(bc)}.`:'');
 else line=`Griff: Too fat at ${list(thick)}. I won't get through that.`+(left.length?` Burr's still on at ${list(bc)}.`:'');
 return{byClock,thin,thick,burrs:left.length,line,time:Math.round(G.t),seed:G.seed}}
function finish(){if(G.result)return;const r=judge();G.result=r;PLAY.job.land=r;G.bot=null;leave();setTimeout(()=>PLAY.say(r.line,6),900);if((r.thin.length||r.thick.length)&&window.DYLAN)DYLAN.strike('land')}
// ---------- the tool: camera, finger, wheel, file
const _e=new THREE.Vector3(),_f=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Vector3(),_n=new THREE.Vector3(),_u=new THREE.Vector3(),_x=new THREE.Vector3(),_z=new THREE.Vector3(),
 _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_cr=new THREE.Vector3(),_cu=new THREE.Vector3(),cp=new THREE.Vector3(),rad=new THREE.Vector3(),tng=new THREE.Vector3();
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
function screenDir(dx,dy){_cr.set(1,0,0).applyQuaternion(cam.quaternion);_cu.set(0,1,0).applyQuaternion(cam.quaternion);return Math.atan2(_cr.x*dx+_cu.x*dy,_cr.y*dx+_cu.y*dy)}
// the view sits close on the rim, a little outside it, and slides round after the wheel so the land is big enough to read. The wheel goes
// where your finger points on the pipe end (the line from your eye through your finger, met with the end face): the disc under your finger.
const RAY=new THREE.Raycaster(),_v2=new THREE.Vector2();
function ctrlAngle(){_v2.set(G.sx/innerWidth*2-1,1-G.sy/innerHeight*2);RAY.setFromCamera(_v2,cam);const o=RAY.ray.origin,d=RAY.ray.direction;if(Math.abs(d.z)<1e-4)return null;
 const k=-o.z/d.z;if(k<=0)return null;const x=o.x+d.x*k,y=o.y+d.y*k-PY;if(Math.hypot(x,y)<.03)return null;return Math.atan2(x,y)}
// the whole pipe end in view, held still, so your thumb can follow the rim all the way round (audit: the close sliding view put most of the
// rim off screen and moved under your thumb). The gauge in the corner reads the land.
function frame(){const P=portrait(),fov=P?54:38,vh=fov*Math.PI/360,hh=Math.atan(Math.tan(vh)*innerWidth/innerHeight),D=PR*1.22/Math.tan(Math.min(vh,hh));LK.set(0,PY,0);
 _e.set(.1,.2,-1).normalize();g1.p.copy(LK).addScaledVector(_e,D);LO_CAM.position.copy(g1.p);LO_CAM.lookAt(LK);g1.q.copy(LO_CAM.quaternion)}
const _ba={x:0,z:0,yaw:0};let baSide=1;
function bodyAt(){const T0=FILE&&FILE.visible?FILE:GR&&GR.visible?GR:null;if(!T0)return null;const gx=T0.position.x;if(Math.abs(gx)>.06)baSide=Math.sign(gx);
 _ba.x=baSide*(PR+.5);_ba.z=T0.position.z-.42;_ba.yaw=Math.atan2(T0.position.x-_ba.x,T0.position.z-_ba.z);return _ba}
const TOOL={body:true,bodyAt,
 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}
  if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;G.touch=true;const a=ctrlAngle();if(a!=null){G.target=a;if(G.phase==='grind')G.ph=a}return}
  if(e.pointerId!==G.pid)return;G.sx=e.clientX;G.sy=e.clientY;if(type==='up'){G.pid=null;G.touch=false}},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);
  if(G.dir>0){S.x=STANCE.x;S.z=STANCE.z;S.yaw=STANCE.yaw}
  frame();cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fz=lerp(P?78:62,P?54:38,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;GR.visible=FILE.visible=false;setFade(1);$('camb').style.display='';window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false)}}};
// the rasp: a burst of filtered noise chopped by the file's teeth (Web Audio, no file to load)
let NZ=null;function rasp(on){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running')return;
 if(!NZ){NZ=c.createBuffer(1,c.sampleRate*.5|0,c.sampleRate);const d=NZ.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),env=c.createGain(),tooth=c.createGain(),lfo=c.createOscillator(),lg=c.createGain(),now=c.currentTime,dur=.3,v=Math.pow(10,((on?80:72)-100)/20);
 s.buffer=NZ;f.type='bandpass';f.frequency.value=2400+Math.random()*900;f.Q.value=.8;
 env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(v,now+.03);env.gain.setValueAtTime(v,now+dur-.07);env.gain.linearRampToValueAtTime(0,now+dur);
 tooth.gain.value=.6;lfo.type='square';lfo.frequency.value=60+Math.random()*40;lg.gain.value=.4;lfo.connect(lg);lg.connect(tooth.gain);
 s.connect(f);f.connect(env);env.connect(tooth);tooth.connect(L.master||c.destination);s.start(now);s.stop(now+dur+.02);lfo.start(now);lfo.stop(now+dur+.02)}
function bodyPt(){const P=PLAY.me,F=PLAY.bodyFx;return P&&F?F.wp(P.bones.spine_03):cam.position.clone()}
function worldGrip(o,h){return{c:o.localToWorld(h.c.clone()),ax:h.ax.clone().transformDirection(o.matrixWorld),up:h.up.clone().transformDirection(o.matrixWorld),r:h.r*(o.scale.x||1)}}
// l: a handle to grip, or a point to lay the hand on (bracing on the pipe while you file)
function hands(r,l,dt){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;
 if(window.HANDS)HANDS.grip(P,'r',r);else F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,r.c);
 if(l.isVector3)F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,l);else if(window.HANDS)HANDS.grip(P,'l',l);else F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,l.c);
 P.root.updateMatrixWorld(true);seeThrough(P,B,dt)}
// your arm between your eyes and the end goes see-through (buff.js made the body's see-through-capable materials; only their opacity changes)
const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_so=new THREE.Vector3();
const _ci=new THREE.Vector3(),_cj=new THREE.Vector3();
/* audit 2: only the part of an arm in front of the camera counts (a shoulder behind the camera projects to nonsense) */
function clipNear(a,b){_ci.copy(a).applyMatrix4(cam.matrixWorldInverse);_cj.copy(b).applyMatrix4(cam.matrixWorldInverse);const n=-.08;
 if(_ci.z>n&&_cj.z>n)return null;if(_ci.z>n)return[a.clone().lerp(b,(n-_ci.z)/(_cj.z-_ci.z)),b];if(_cj.z>n)return[a,b.clone().lerp(a,(n-_cj.z)/(_ci.z-_cj.z))];return[a,b]}
function segHits(a,b,c,r){const cl=clipNear(a,b);if(!cl)return false;a=cl[0];b=cl[1];_sa.copy(a).project(cam);_sb.copy(b).project(cam);const asp=innerWidth/innerHeight;_sa.x*=asp;_sb.x*=asp;const dx=_sb.x-_sa.x,dy=_sb.y-_sa.y,l=dx*dx+dy*dy||1e-6,k=clamp(((c.x-_sa.x)*dx+(c.y-_sa.y)*dy)/l,0,1);return Math.hypot(_sa.x+dx*k-c.x,_sa.y+dy*k-c.y)<r}
function setFade(f){if(window.__B&&!__B.G.mats&&__B.fadeMats&&PLAY.me)__B.fadeMats(PLAY.me);const M=window.__B&&__B.G.mats;if(!M)return;/* audit 2: works even if buff never ran (a 'continue from job 3') */const o=f<.99?f:1;for(const m of M)m.opacity=o}
function seeThrough(P,B,dt){const F=PLAY.bodyFx;_so.set(0,PY,0).project(cam);const asp=innerWidth/innerHeight;_so.x*=asp;const rr=_sb.set(PR,PY,0).project(cam),r=Math.hypot(rr.x*asp-_so.x,rr.y-_so.y)*.95;
 let hit=false;for(const sd of['r','l']){const u=F.wp(B['upperarm_'+sd]),e=F.wp(B['lowerarm_'+sd]),h=F.wp(B['hand_'+sd]);if(segHits(u,e,_so,r)||segHits(e,h,_so,r)||h.distanceTo(cam.position)<.56){hit=true;break}}/* audit 2: a hand right up at your eyes (the file, held sideways) goes see-through too */
 const want=hit&&G.dir>0?.3:1;G.fade=(G.fade??1)+(want-(G.fade??1))*(1-Math.exp(-dt*10));setFade(G.fade)}
function grind(dt,t,live){const PRi=PR-WT,k0=binOf(G.ph),Lmm=G.land[k0],L=Lmm/1000;
 G.spin+=(((G.touch||G.bot)&&live?1:0)-G.spin)*(1-Math.exp(-dt*(G.touch||G.bot?6:1.5)));
 // the wheel lies flat on the end face, square to the pipe, its centre out past the rim so its edge covers the whole wall: n off the steel (toward you)
 rad.set(Math.sin(G.ph),Math.cos(G.ph),0);tng.set(Math.cos(G.ph),-Math.sin(G.ph),0);_n.set(0,0,-1);
 cp.set(rad.x*(PRi+L/2),PY+rad.y*(PRi+L/2),0);
 const dr=(GR.userData.discR||.06)-.02;_c.set(rad.x*(PR+dr),PY+rad.y*(PR+dr),0);
 // the motor runs back toward you and out from the rim, so it doesn't lie across the face you're watching
 _s.copy(bodyPt()).sub(cp);_s.z=0;_s.normalize();_x.copy(_s).multiplyScalar(.3).addScaledVector(rad,1).normalize();/* audit 2: handle out from the rim, your forearm at the edge of view */_z.crossVectors(_x,_n).normalize();
 _m.makeBasis(_x,_n,_z);GR.quaternion.setFromRotationMatrix(_m);GR.position.copy(_c).addScaledVector(_n,WHEEL_Y*KG+.0003+lerp(.012,0,G.c));
 if(G.c>.6)GR.position.add(_p.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.0008));
 GR.userData.disc.rotation.y+=dt*70*G.spin;if(GR.userData.squeeze)GR.userData.squeeze(G.spin);GR.updateMatrixWorld(true);
 const gp=GR.userData.grips;if(gp&&gp.rear&&gp.side)hands(worldGrip(GR,gp.rear),worldGrip(GR,gp.side),dt);
 // grinding the end back against the bevel widens the land under the wheel; sitting still digs in faster
 if(G.c>.6&&live){const gouge=G.w<.2?1.3:1;
  for(let j=-HW;j<=HW;j++){const k=((k0+j)%NB+NB)%NB,wg=1-Math.pow(Math.abs(j)/(HW+1),2);G.land[k]=Math.min(WTMM,G.land[k]+dt*RATE*wg*gouge*G.c)}G.dirty=true;
  if(G.land[k0]>2.2){G.warnT-=dt;if(G.warnT<=0){G.warnT=5;PLAY.say(`Griff: Easy! That's plenty at ${clockOf(G.ph)} o'clock. Lift off before it's fat.`,3)}}
  emit(cp.clone().addScaledVector(_n,.003),tng.clone().multiplyScalar(-1).addScaledVector(rad,.4).add(_p.set(0,-.25,-.45)),.35,6.5,Math.round(dt*(window.LOW_GFX?500:1000)))}
 if(window.SITE_SOUND&&SITE_SOUND.tool)SITE_SOUND.tool('grinder.mp3',G.spin>.05&&G.dir>0,1.14-.16*G.c,G.c>.6?96:86,cp);
 // the ring at the wheel: green in the good range, amber still fat, red thin
 if(cue){const show=live&&(G.touch||G.c>.1);cue.style.display=show?'block':'none';
  if(show){_p.copy(cp).project(cam);cue.style.left=((_p.x+1)/2*innerWidth)+'px';cue.style.top=((1-_p.y)/2*innerHeight)+'px';cue.style.borderColor=Lmm<LO?'#ff3b2f':Lmm>HI?'#ffb13b':'#4ee27a'}}
 let mn=99,mk=0;for(let k=0;k<NB;k++)if(G.land[k]<mn){mn=G.land[k];mk=k}G.min=mn;G.minClock=clockOf(phOfBin(mk));const even=mn>=LO;// no knife edge left anywhere
 if(live){$('tdone').style.display=even||G.t>25?'block':'none';
  if(even&&!G.toldEven){G.toldEven=true;PLAY.say("Griff: No knife edge left. Lift off and grab the file for that burr.",4)}
  // even and you've lifted off: on to the file
  if(even&&!G.touch&&G.touched&&!G.bot){G.evenT+=dt;if(G.evenT>1.2)startFile()}else G.evenT=0}}
const burrUnder=ph=>G.burrs.findIndex(b=>b.n<b.need&&Math.abs(wrapA(ph-b.ph))<.09);
function endStroke(){const st=G.st;if(st.len>=.1&&st.hit>=0){const b=G.burrs[st.hit];if(b.n<b.need){b.n++;G.dirty=true;placeBurrs();
  if(b.n>=b.need){const left=G.burrs.filter(x=>x.n<x.need).length;PLAY.say(left?`Griff: That one's off. ${left} to go.`:"Griff: That's got it. Hit Done.",3)}}}
 st.dir=0;st.len=0;st.back=0;st.hit=-1;st.rasped=false}
function file(dt,t,live,mv){const PRi=PR-WT;
 rad.set(Math.sin(G.ph),Math.cos(G.ph),0);tng.set(Math.cos(G.ph),-Math.sin(G.ph),0);
 // the file's flat lies on the inside corner at 45 degrees
 cp.set(rad.x*PRi,PY+rad.y*PRi,0);_n.copy(rad).multiplyScalar(-1).add(_z.set(0,0,-1)).normalize();
 // the blade crosses the corner with the handle out toward you, so your glove on it is in front of the end (and within reach on the far side)
 _s.copy(bodyPt()).sub(cp);_s.z=0;_s.normalize();_x.copy(_s).multiplyScalar(.6).add(_z.set(0,0,-.8)).normalize();
 _n.addScaledVector(_x,-_n.dot(_x)).normalize();_z.crossVectors(_x,_n).normalize();
 _m.makeBasis(_x,_n,_z);FILE.quaternion.setFromRotationMatrix(_m);FILE.position.copy(cp).addScaledVector(_x,.03).addScaledVector(_n,.0022+lerp(.01,0,G.c));FILE.updateMatrixWorld(true);
 // left hand braced on top of the pipe on your side, so your arm doesn't cross the end you're watching
 const pb=Math.PI/2;hands(worldGrip(FILE,FILE.userData.grip),_p.set(Math.sin(pb)*(PR+.04),PY+Math.cos(pb)*(PR+.04)+.03,.12).clone(),dt);
 // strokes: each run along the rim (a reversal or lifting off ends it) that crosses a burr takes a bit more of it
 const st=G.st;
 if(G.c>.5&&live&&Math.abs(mv)>1e-6){const s=Math.sign(mv);if(!st.dir){st.dir=s;st.len=0;st.back=0}
  if(s===st.dir){st.len+=Math.abs(mv);st.back=0}else{st.back+=Math.abs(mv);if(st.back>.035){const b=st.back;endStroke();st.dir=s;st.len=b}}
  const bi=G.burrs.findIndex(b=>b.n<b.need&&Math.abs(wrapA(b.ph-(G.ph-mv/2)))<Math.abs(mv)/2+.09);if(bi>=0)st.hit=bi;
  if(!st.rasped&&st.len>.03){st.rasped=true;rasp(st.hit>=0)}
  if(st.hit>=0&&Math.random()<dt*30)emit(cp,_p.set(0,-1,-.3),.6,.6,2,1)}
 else if(G.c<=.5&&st.dir)endStroke();
 const left=G.burrs.filter(b=>b.n<b.need).length;
 if(live){$('tdone').style.display='block';
  if(!left&&!G.touch&&G.touched&&!G.bot){G.doneT+=dt;if(G.doneT>1)finish()}else G.doneT=0}}
// ---------- the close-up: the bevel cut through at the wheel, side on; and a small ring of the land all round
function showPanel(on){if(PANEL&&PANEL._on!==on){PANEL._on=on;PANEL.style.display=on?'flex':'none'}}
const colOf=v=>v<LO?'#ff3b2f':v>HI?'#ffb13b':'#4ee27a';
function drawPanel(){const c=PCTX,W=256;c.clearRect(0,0,W,W);const filing=G.phase==='file',Lmm=G.land[binOf(G.ph)];
 const s=20,x0=96,yb=212,yo=yb-WTMM*s,ly=yb-Lmm*s,bx=x0+(WTMM-Lmm)*TAN30*s,col=colOf(Lmm);
 const gr=c.createLinearGradient(0,yo,0,yb);gr.addColorStop(0,'#99a0a7');gr.addColorStop(1,'#646b72');c.fillStyle=gr;
 c.beginPath();c.moveTo(x0,yb);c.lineTo(x0,ly);c.lineTo(bx,yo);c.lineTo(W,yo);c.lineTo(W,yb);c.closePath();c.fill();
 c.fillStyle='rgba(230,234,240,.55)';c.font='700 15px system-ui,sans-serif';c.textAlign='right';c.textBaseline='alphabetic';c.fillText('bore',W-8,yb+20);c.fillText('outside',W-8,yo-6);
 // a penny: the mark the land should sit at
 const py=yb-PENNY*s;c.setLineDash([6,4]);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=2;c.beginPath();c.moveTo(x0-40,py);c.lineTo(x0+26,py);c.stroke();c.setLineDash([]);
 c.fillStyle='rgba(255,255,255,.85)';c.font='700 16px system-ui,sans-serif';c.textAlign='right';c.fillText('penny',x0-44,py+5);
 c.strokeStyle=col;c.lineWidth=8;c.beginPath();c.moveTo(x0,yb+1);c.lineTo(x0,ly);c.stroke();
 c.fillStyle=col;c.textAlign='left';c.textBaseline='alphabetic';c.font='900 52px system-ui,sans-serif';const nt=Lmm.toFixed(1);c.fillText(nt,12,58);const nw=c.measureText(nt).width;c.font='800 22px system-ui,sans-serif';c.fillText('mm',18+nw,58);
 if(!filing){// the wheel, flat on the end, square to the pipe
  const gx=x0-13+(1-G.c)*-10;c.fillStyle='#3b3c3e';c.fillRect(gx,yo-34,12,yb-yo+58);c.fillStyle='#6d6f72';c.fillRect(gx,yo-34,3,yb-yo+58);
  if(G.c>.6){c.fillStyle='#ffd27a';for(let i=0;i<12;i++)c.fillRect(x0-rnd(16,70),yb+rnd(4,40),3,2)}}
 else{// the burr on the inside corner and the file across it
  const b=G.burrs[burrUnder(G.ph)],left=b?1-b.n/b.need:0;
  if(left>0){c.fillStyle='#e8ebee';c.beginPath();c.moveTo(x0+10,yb);c.lineTo(x0-10*left,yb+16*left);c.lineTo(x0-2,yb);c.closePath();c.fill()}
  c.save();c.translate(x0-9,yb+9);c.rotate(-Math.PI/4);c.fillStyle='#4f5357';c.fillRect(-70,-6,140,12);c.fillStyle='#9a9ea3';c.fillRect(-70,-6,140,3);c.restore()}
 // the ring: the land all the way round, as you look at the end
 const R0=28,cx=214,cy=40;c.lineWidth=8;for(let k=0;k<NB;k+=2){const a=-Math.PI/2-phOfBin(k);c.strokeStyle=colOf(G.land[k]);c.beginPath();c.arc(cx,cy,R0,a-.04,a+.04);c.stroke()}
 if(filing)for(const b of G.burrs)if(b.n<b.need){const a=-Math.PI/2-b.ph;c.fillStyle='#ff8a2a';c.beginPath();c.arc(cx+Math.cos(a)*(R0-9),cy+Math.sin(a)*(R0-9),4.5,0,7);c.fill()}
 {const a=-Math.PI/2-G.ph;c.fillStyle='#fff';c.beginPath();c.arc(cx+Math.cos(a)*R0,cy+Math.sin(a)*R0,6,0,7);c.fill()}
 const left=G.burrs.filter(b=>b.n<b.need),bi=burrUnder(G.ph);let txt;
 if(filing)txt=bi>=0?`Burr at ${clockOf(G.burrs[bi].ph)}: ${G.burrs[bi].n} of ${G.burrs[bi].need} strokes`:left.length?`Burrs left: ${left.length} (orange)`:'Burrs off. Tap Done';
 else txt=Lmm>2.2&&G.c>.5?'Plenty! Lift off':G.min<LO?`Knife edge at ${G.minClock} o'clock`:'Penny all round';
 if(PTXT._t!==txt){PTXT._t=txt;PTXT.textContent=txt}}
// the orange rings over each burr on the inside edge, while you file
function showMarks(on){const PRi=PR-WT;MARKS.forEach((m,i)=>{const b=G.burrs[i],v=on&&b&&b.n<b.need;if(m._v!==v){m._v=v;m.style.display=v?'block':'none'}
 if(v){_p.set(Math.sin(b.ph)*PRi,PY+Math.cos(b.ph)*PRi,0).project(cam);m.style.left=((_p.x+1)/2*innerWidth)+'px';m.style.top=((1-_p.y)/2*innerHeight)+'px'}})}
addEventListener('DOMContentLoaded',()=>{cue=$('cue');
 const css=document.createElement('style');css.textContent=`
#ldpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#ldpanel canvas{width:156px;height:156px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(78,226,122,.35)}
#ldpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
.lmark{position:fixed;z-index:2;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #ff8a2a;display:none;pointer-events:none;box-shadow:0 0 6px rgba(0,0,0,.6)}
@media (orientation:portrait){#ldpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#ldpanel canvas{width:128px;height:128px}}`;document.head.appendChild(css);
 PANEL=document.createElement('div');PANEL.id='ldpanel';PANEL.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(PANEL);
 PCTX=PANEL.querySelector('canvas').getContext('2d');PTXT=PANEL.querySelector('.d');
 for(let i=0;i<3;i++){const m=document.createElement('div');m.className='lmark';document.body.appendChild(m);MARKS.push(m)}
 // Done / File the burr and Back are shared buttons: while this job is in your hands they're ours (buff.js would finish its own job)
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();if(G.phase==='grind')startFile();else finish()}},true);
 $('tback').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();leave()}},true)});
// once the bevel's buffed, Griff tells you what's next (once)
let nagT=9;function nudge(dt){if(G.started||PLAY.job.land||!PLAY.ready('land')||PLAY.tool||nagT<0)return;nagT-=dt;if(nagT<=0){nagT=-1;PLAY.say("Griff: Now put a land on her. Penny thick all round, then file the burr off the inside.",6)}}
// ---------- every frame
function stepLand(dt,t){stepSparks(dt);
 // this copy of the end shows once the bevel's buffed; if you go back to buffing, buff.js's own shows again
 const B=window.__B&&__B.G,show=G.on||(!!PLAY.job.buff&&!(B&&B.on));if(END.visible!==show){END.visible=show;G.dirty=true;placeBurrs()}
 if(show&&!G.on&&t-G.lastComp>1)G.dirty=true;// buff.js paints its end once its pictures load: pick that up
 if(show&&G.dirty&&t-G.lastComp>.1){compose();G.lastComp=t;G.dirty=false}
 nudge(dt);
 if(!G.on)return;
 const live=G.dir>0&&G.glide>=1;if(live)G.t+=dt;if(FILL)FILL.intensity=3.5;
 if(G.bot&&live)botStep(dt);
 if(G.touch&&live){const a=ctrlAngle();if(a!=null)G.target=a}
 const d=wrapA(G.target-G.ph),mx=(G.phase==='file'?5:W_MAX)*dt,mv=(G.touch||G.bot)&&live?clamp(d,-mx,mx):0;G.ph=wrapA(G.ph+mv);G.w+=(Math.abs(mv)/Math.max(dt,1e-4)-G.w)*(1-Math.exp(-dt*8));
 const press=live&&(G.bot?G.botPress:G.touch);G.c+=((press?1:0)-G.c)*(1-Math.exp(-dt*(press?9:6)));
 if(G.phase==='grind')grind(dt,t,live);else file(dt,t,live,mv);
 showPanel(live);if(live&&PCTX)drawPanel();showMarks(live&&G.phase==='file')}
// ---------- a stand-in helper for the tests. Good: brings every thin spot up to about a penny and nothing past it, files every burr.
// Bad: leaves the worst knife edge alone, sits on the far side till it's fat, and leaves a burr on.
function botStep(dt){const B=G.bot;
 if(G.phase==='grind'){
  if(B.leave==null){let lo=99;for(let k=0;k<NB;k++)if(G.land[k]<lo){lo=G.land[k];B.leave=k}}
  const skip=(k,w=15)=>!B.good&&Math.abs(((k-B.leave+NB*1.5)%NB)-NB/2)<w;// (the check reaches a wheel's width past where it stops grinding)
  if(B.over!=null){G.target=phOfBin(B.over);G.botPress=Math.abs(wrapA(G.target-G.ph))<.03;if(G.land[B.over]>3){G.botPress=false;startFile()}return}
  let lo=99;for(let k=0;k<NB;k++)if(!skip(k,15+HW)&&G.land[k]<lo)lo=G.land[k];
  if(lo>=1.0){G.botPress=false;if(B.good)startFile();else B.over=(B.leave+NB/2)%NB;return}
  // steady laps round the rim: slow and on the steel over thin land, lifted and quick over a penny (or the knife edge it leaves)
  const k0=binOf(G.ph),Lk=G.land[k0],thin=!skip(k0)&&Lk<1.25;G.botPress=thin;G.target=wrapA(G.ph+(Lk<1?.5:thin?1.2:5)*dt);return}
 const todo=G.burrs.filter(b=>b.n<b.need);if(!todo.length||(!B.good&&todo.length===1)){G.botPress=false;finish();return}
 const b=todo[0];B.sw=B.sw||1;const tg=wrapA(b.ph+B.sw*.12),dd=wrapA(tg-G.ph);if(Math.abs(dd)<.01)B.sw*=-1;G.target=wrapA(G.ph+clamp(dd,-1.2*dt,1.2*dt));G.botPress=Math.abs(wrapA(b.ph-G.ph))<.3}
// test hooks
window.__LD={G,enter,leave,finish,startFile,judge,deal:s=>{deal(s);G.dirty=true},bot:m=>{G.bot={good:!!m};if(!G.on)enter()},
 compose:()=>compose(),parts:()=>({END,GR,FILE,BURR}),clockOf,phOfBin,binOf};
})();
