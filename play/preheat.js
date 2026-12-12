'use strict';
// play/preheat.js: Step 4, clamp-up and preheat. Once the joint is lined up Griff's clamp goes on (the gap closes to a land's width), then
// you take the tiger torch and bring the joint up to temperature: circle your thumb (or drag the mouse round) to sweep the flame round
// the pipe. Frost on the coating melts back where the steel warms. The ring on screen shows the heat at every clock position: blue cold,
// amber getting there, green at temperature, red too hot (sitting in one spot). When it's green all the way round, tap Temp stick:
// the 250 °F stick is touched at 12, 3, 6 and 9 and melts where the steel is hot enough (chalky where it isn't). All four melt and the
// joint is ready for the root. The sweat (Shad 10 Dec): below about 50 °C the flame's own water condenses on the cold steel, a dark wet
// patch a hand-width round the flame on both pipes; as the steel passes 50 °C it dries back from the flame outward.
// The torch, its flame and the heat bins are shared with the frost dry-off (play/torch.js).
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id);
const NB=48,GOOD=.8,HOT=1.4,HEAT=.42,COOL=.02,SPREAD=.55,W_MAX=6,TEMP=h=>Math.round(12+h*136.25);// heat 0.8 ≈ 121 °C (250 °F)
// past heat 1.0 (148 °C) the flame only adds 0.4 of its heat: a steady sweep levels out about 121–160 °C, and only parking on one spot
// for a few seconds gets it to HOT (1.4, about 203 °C: CNRL's never-over-200 rule). The crew's heat is held to GOOD+0.1 (CREW_CAP).
const HB=TORCH.bins({NB,HEAT,COOL,SPREAD,HOT,MAX:1.8,rate:h=>h>=1?HEAT*.4:HEAT}),CREW_CAP=GOOD+.1;
const G={on:false,dir:1,glide:0,ph:0,target:0,touch:false,pid:null,sx:0,sy:0,heat:HB.heat,t:0,overs:0,warnT:0,result:null,ready:false,stick:null,touched:false};
let T=THREE,FROST=null,CLAMP=null,STICK=null,panel=null,pctx=null,ptxt=null,built=false,doneLabel='Done';
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_p=new THREE.Vector3(),_h=new THREE.Vector3(),_cr=new THREE.Vector3(),_cu=new THREE.Vector3();
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const binOf=ph=>((Math.floor(((ph/(2*Math.PI))%1+1)%1*NB))%NB+NB)%NB;// ph: 0 = top (12 o'clock), turning toward +x (3 o'clock seen from +z)
const phOfBin=k=>(k+.5)/NB*2*Math.PI;
const clockOf=ph=>{const c=Math.round(((ph/(2*Math.PI))*12%12+12)%12);return c===0?12:c};
// ---------- the pieces: frost, the sweat, clamp, temp stick (the torch is play/torch.js)
function frost(){const c=document.createElement('canvas');c.width=512;c.height=128;FROST={c,g:c.getContext('2d'),t:new T.CanvasTexture(c),last:-1};
 FROST.t.encoding=T.sRGBEncoding;FROST.t.wrapS=T.RepeatWrapping;FROST.meshes=[];
 for(const s of[-1,1]){const m=new T.Mesh(new T.CylinderGeometry(PR+.0025,PR+.0025,.3,64,1,true),new T.MeshStandardMaterial({map:FROST.t,transparent:true,roughness:.9,depthWrite:false}));
  m.rotation.x=Math.PI/2;if(s<0)m.scale.y=-1;m.position.set(0,PY,s*(.02+.15));m.visible=false;scene.add(m);FROST.meshes.push(m)}paintFrost()}// the far one mirrored: canvas bottom is at the gap on both
// white rime on the coating; each clock position melts back as it warms (round the tipped cylinder, u=0 sits at 6 o'clock: ph = pi - 2 pi u)
function paintFrost(){const{g,c}=FROST;g.clearRect(0,0,c.width,c.height);const n=window.LOW_GFX?2200:5000;
 for(let i=0;i<n;i++){const x=Math.random()*512,y=Math.random()*128;const ph=Math.PI-(x/512)*2*Math.PI,k=binOf(ph),h=G.heat[k];if(Math.random()<clamp(h/GOOD,0,1))continue;
  if(.02+(1-y/128)*.3<SW.m[k]*.15+.012)continue;// gone where the flame's wet patch has been
  g.fillStyle=`rgba(${225+Math.random()*25|0},${235+Math.random()*17|0},255,${(.3+Math.random()*.45)*(1-clamp(h/GOOD,0,1)*.7)})`;g.fillRect(x,y,1+Math.random()*2.5,1+Math.random()*2.5)}
 FROST.t.needsUpdate=true}
// the sweat: per bin, how far the wet patch reaches back from the gap (w, 0..1 of a hand-width) and how far it has dried back from the
// flame (d). One canvas wraps both pipes, each mesh with its v running away from the gap (the far one is mirrored along its length).
const H50=(50-12)/136.25,SWL=.16,SWW=256,SWH=48,WET=3,DRYR=1.6;
const SW={w:new Float32Array(NB),d:new Float32Array(NB),m:new Float32Array(NB),meshes:[],last:-1,any:false,jit:null};
function sweat(){const c=document.createElement('canvas');c.width=SWW;c.height=SWH;SW.c=c;SW.g=c.getContext('2d');SW.img=SW.g.createImageData(SWW,SWH);
 SW.t=new T.CanvasTexture(c);SW.t.encoding=T.sRGBEncoding;SW.t.wrapS=T.RepeatWrapping;
 SW.jit=new Float32Array(SWW*SWH);for(let i=0;i<SW.jit.length;i++)SW.jit[i]=(Math.random()-.5)*.12+.05*Math.sin(i%SWW*.21+((i/SWW)|0)*.9);// a ragged edge, not a ruler line
 SW.bead=new Uint8Array(SWW*SWH);for(let i=0;i<SW.bead.length;i++)SW.bead[i]=Math.random()<.035?1:0;// beads of water that catch the light
 const mat=new T.MeshStandardMaterial({map:SW.t,transparent:true,roughness:.3,metalness:0,envMapIntensity:.25,depthWrite:false});// dark and glossy: water on steel (the sheen is painted in, so the sky doesn't wash it out)
 for(const s of[-1,1]){const m=new T.Mesh(new T.CylinderGeometry(PR+.0032,PR+.0032,SWL,64,1,true),mat);m.rotation.x=Math.PI/2;if(s<0)m.scale.y=-1;
  m.position.set(0,PY,s*(.004+SWL/2));m.renderOrder=2;m.visible=false;scene.add(m);SW.meshes.push(m)}paintSweat()}
// the wet is drawn dark with a sky sheen along the top of the pipe and bright beads, so it reads as wet even where no light hits it
function paintSweat(){const d=SW.img.data,W=SWW,H=SWH,bw=SW.w,bd=SW.d;
 for(let x=0;x<W;x++){const ph=Math.PI-(x+.5)/W*2*Math.PI,sh=Math.pow(clamp(Math.cos(ph)*1.3-.3,0,1),2)*.55,f=((ph/(2*Math.PI))%1+1)%1*NB-.5,k=Math.floor(f),a=f-k,k0=(k+NB)%NB,k1=(k+1)%NB,w=bw[k0]*(1-a)+bw[k1]*a,dd=bd[k0]*(1-a)+bd[k1]*a;
  for(let y=0;y<H;y++){const i=y*W+x,zn=(1-(y+.5)/H)*SWL/.15+SW.jit[i],o=i*4;// zn: distance back from the gap, 1 = 15 cm (the flame sweeps 7 cm either side)
   const al=w<=0?0:clamp((w-zn)/.12,0,1)*clamp((zn-dd*1.15)/.08+(dd<=0?1:0),0,1);
   if(SW.bead[i]){d[o]=150;d[o+1]=160;d[o+2]=176;d[o+3]=al*230}else{d[o]=lerp(12,110,sh);d[o+1]=lerp(14,122,sh);d[o+2]=lerp(17,140,sh);d[o+3]=al*200}}}
 SW.g.putImageData(SW.img,0,0);SW.t.needsUpdate=true}
// as the steel passes 50 °C its patch dries back from the flame outward; once dry the bin is clean until it's below 50 under the flame again
function stepSweat(dt,t){let any=false;
 for(let k=0;k<NB;k++){if(SW.w[k]<=0)continue;any=true;if(SW.w[k]>SW.m[k])SW.m[k]=SW.w[k];
  if(G.heat[k]>=H50){SW.d[k]+=dt*DRYR*(.45+clamp((G.heat[k]-H50)/.15,0,1));if(SW.d[k]>=SW.w[k]+.2){SW.w[k]=0;SW.d[k]=0}}}
 if(any!==SW.any){SW.any=any;for(const m of SW.meshes)m.visible=any;if(!any)paintSweat()}
 if(any&&t-SW.last>.12){SW.last=t;paintSweat()}}
function clampTool(){const g=new T.Group(),m=new T.MeshStandardMaterial({color:0x3b3f44,roughness:.55,metalness:.7}),red=new T.MeshStandardMaterial({color:0xa3271c,roughness:.6,metalness:.3});
 for(const z of[-.1,.1]){const r=new T.Mesh(new T.TorusGeometry(PR+.03,.012,8,48),red);r.position.z=z;g.add(r)}
 for(let i=0;i<8;i++){const a=i/8*2*Math.PI+.2,b=new T.Mesh(new T.BoxGeometry(.018,.014,.24),m);b.position.set(Math.sin(a)*(PR+.035),Math.cos(a)*(PR+.035),0);b.rotation.z=-a;g.add(b)}
 const scr=new T.Mesh(new T.CylinderGeometry(.008,.008,.16,8),m);scr.position.set(0,PR+.09,.1);g.add(scr);
 const bar=new T.Mesh(new T.CylinderGeometry(.007,.007,.22,8),m);bar.rotation.z=Math.PI/2;bar.position.set(0,PR+.17,.1);g.add(bar);
 g.position.set(0,PY,0);g.visible=false;scene.add(g);return g}
function stick(){const g=new T.Group();const c=new T.Mesh(new T.CylinderGeometry(.007,.007,.13,8),new T.MeshStandardMaterial({color:0xe9e4d2,roughness:.8}));c.position.y=.065;g.add(c);
 const tip=new T.Mesh(new T.SphereGeometry(.008,8,6),new T.MeshStandardMaterial({color:0x3a8f4a,roughness:.3,emissive:0x000000}));g.add(tip);g.userData.tip=tip;g.visible=false;scene.add(g);return g}
function build(){T=THREE;TORCH.build();frost();sweat();CLAMP=clampTool();STICK=stick();built=true}
// ---------- clamp-up: a few seconds after the joint's lined up, the clamp goes on and the gap closes
let clampT=null;
// You hang, crank and gap the clamp yourself now (play/fitup.js, its own clamp model): it calls this once the gap's checked and the wedge
// is out. Until then the timed call below just waits; the joint already sits where your hi-lo and gap put it.
function clampUp(){if(PLAY.job.clamp||(PLAY.JOBS&&PLAY.JOBS.includes('hilo')&&!PLAY.job.hilo))return;for(const m of FROST.meshes)m.visible=true;
 PLAY.job.clamp=true;const ln="Griff: Clamp's on, gap's good. Grab the torch, bring her up to 250. All the way round.";
 if(window.CREW_JOBS&&CREW_JOBS.clampUp)CREW_JOBS.clampUp(ln);else PLAY.say(ln,7)}// the crew's spacer gets his word in first (play/crew_jobs.js)
// ---------- the job
PLAY.ACTS.unshift({label:()=>'Preheat the joint',can:()=>built&&!!PLAY.job.clamp&&!PLAY.job.preheat&&!PLAY.tool&&!S.busy&&S.x>.2&&S.x<2.6&&S.z>-1.3&&S.z<1.6,run:()=>enter()});// anywhere on your side of the joint, including where you stood to signal (2.1, 1.0)
// you stand back from the joint on the near side, the gap in front of you and to your left; the torch's length sets how far
// (play/torch.js moves you). The camera rides behind your left shoulder, so your own body stays right of the joint.
const STANCE={x:1.15,z:-.4};
const LO=new THREE.PerspectiveCamera(),g0={p:new THREE.Vector3(),q:new THREE.Quaternion()},g1={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const portrait=()=>innerWidth/innerHeight<1;
const BODY={root0:new THREE.Vector3(STANCE.x,0,STANCE.z),yaw0:Math.PI/2,lat:-.35,// facing the pipe square, a step to the right of the gap: the wand comes in at an angle and the flame washes along the pipe
 face:new THREE.Vector3(),// (the joint, a touch past the gap: set on enter, scene.js loads after this)
 keep:R=>{if(R.x<.85)R.x=.85;const bx=R.x-1.85,bz=R.z+.9,bd=Math.hypot(bx,bz);if(bd<.5){R.x=1.85+bx/bd*.5;R.z=-.9+bz/bd*.5}},// off the pipe, and not in the bottle
 limit:(d,aim,stand)=>{const r=_cr.set(aim.x,aim.y-PY,0).normalize(),dn=d.dot(r);if(dn<.25)d.addScaledVector(r,.25-dn).normalize();// the bell stays outside the steel
  if(d.y>.94)d.y=.94;if(d.y<-.94)d.y=-.94;if(aim.y+d.y*stand<.12)d.y=(.12-aim.y)/stand;d.normalize()}};// never straight up or down, never in the snow
// the camera behind your left shoulder, out to the side and up enough that the line to the joint clears your body (held upright: higher and
// further back, looking down past your shoulder)
const CAMP={l:{side:.95,back:.6,up:.4,fov:34},p:{side:.7,back:.85,up:.75,fov:50}};
const _ce=new THREE.Vector3(),_cl=new THREE.Vector3();
function frame(dt){const P=portrait();BODY.kneel=kneelOf(G.bph);TORCH.camAt(Object.assign(BODY,CAMP[P?'p':'l']),_ce);
 _cl.set(0,PY-(P?.07:.03),.0);if(G.aim)_cl.lerp(G.aim,.3);
 if(!G.camI||dt==null){G.camI=true;G.ce=_ce.clone();G.cl=_cl.clone()}else{const f=1-Math.exp(-dt*3);G.ce.lerp(_ce,f);G.cl.lerp(_cl,f)}
 LO.position.copy(G.ce);LO.lookAt(G.cl);g1.p.copy(G.ce);g1.q.copy(LO.quaternion)}
// the clock zones, by where your own bell is: standing and leaning over for 10:30 to 2, a half squat for 2 to 4, one knee down for 4 to 7:30
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const kneelOf=ph=>.5*sm((ph-.85)/.4)+.5*sm((ph-1.95)/.4);
// your bell goes from 10:30 over the top, round your side, to 7:30 underneath. Past that the flame curls round the pipe to where your thumb
// is (on 12" pipe a tiger torch's flame does), and the bell waits at the side it came from till your thumb comes back round.
const LIM0=-Math.PI/4,LIM1=Math.PI*1.25;
function bellStep(dt){const u=LIM0+(((G.ph-LIM0)%(2*Math.PI))+2*Math.PI)%(2*Math.PI),inR=u<=LIM1;if(G.bph==null)G.bph=inR?u:(u-LIM1<LIM0+2*Math.PI-u?LIM1:LIM0);
 const want=inR?u:(Math.abs(G.bph-LIM1)<Math.abs(G.bph-LIM0)?LIM1:LIM0),mx=9*dt;G.bph+=clamp(want-G.bph,-mx,mx);
 G.wrap=!inR&&Math.abs(G.bph-want)<.05?{ph0:G.bph,ph1:want===LIM1?u:u-2*Math.PI}:null}
function enter(){G.on=true;G.dir=1;G.glide=0;G.touched=false;G.bph=null;G.aim=null;G.camI=false;BODY.face.set(0,PY,.1);G.s0={x:S.x,z:S.z,yaw:S.yaw,pitch:S.pitch};g0.p.copy(cam.position);g0.q.copy(cam.quaternion);bellStep(0);frame();
 PLAY.tool=TOOL;S.x=STANCE.x;S.z=STANCE.z;S.yaw=BODY.yaw0;S.pitch=-.3;TORCH.show(true);
 $('camb').style.display='none';$('tback').style.display='block';const d=$('tdone');doneLabel=d.textContent;d.textContent='Temp stick';d.style.display='none';
 if(!G.t)PLAY.say('Griff: Keep it moving. Both sides of the gap, a hand-width back.',4)}
function leave(){drawRing(false);G.rcFix=null;G.dir=-1;G.glide=1;G.touch=false;G.pid=null;$('tback').style.display='none';const d=$('tdone');d.style.display='none';d.textContent=doneLabel;showPanel(false)}
function finish(){const r={time:Math.round(G.t),overheats:G.overs};r.line=r.overheats?`Griff: She's up to temp. You cooked it in ${r.overheats>1?'a couple of spots':'one spot'}, though. Keep that flame moving.`:"Griff: Stick melted at all four. That's 250 all the way round. Hand me a rod.";
 G.result=r;PLAY.job.preheat=r;leave();setTimeout(()=>PLAY.say(r.line,7),700);G.endT=6}
// the 250 °F temp stick: touched at 12, 3, 6 and 9; it melts (tip goes shiny green) where the steel is hot enough, and only leaves a
// dry chalky mark where it isn't. The read-out under the ring says which, spot by spot.
function tempStick(){if(G.stick)return;G.stick={i:0,t:0,cold:[],said:[]};$('tdone').style.display='none'}
function stepStick(dt){const s=G.stick;if(!s)return;s.t+=dt;const spots=[0,Math.PI/2,Math.PI,Math.PI*1.5],ph=spots[s.i];
 const rad=_a.set(Math.sin(ph),Math.cos(ph),0);STICK.visible=true;STICK.position.set(rad.x*(PR+.002),PY+rad.y*(PR+.002),.06);STICK.quaternion.setFromUnitVectors(_b.set(0,1,0),rad);
 const h=G.heat[binOf(ph)],melt=h>=GOOD;STICK.userData.tip.material.emissive.setHex(melt&&s.t>.35?0x1d6b2a:0x000000);
 if(s.t>.8){if(!melt)s.cold.push(clockOf(ph));s.i++;s.t=0;
  if(s.said.length<s.i)s.said.push(`${clockOf(ph)} o'clock: ${melt?'250 °F stick melts':'chalky'}`);
  if(s.i>=4){STICK.visible=false;G.stick=null;G.stickSaid=s.said;
   if(s.cold.length){const l=s.cold.map(c=>c+" o'clock").join(' and ');PLAY.say(`Griff: Stick won't melt at ${l}. More heat there.`,5)}else finish()}}}
// the heat ring: each clock position, as seen from where you stand
function showPanel(on){if(panel&&panel._on!==on){panel._on=on;panel.style.display=on?'flex':'none'}}
// the clock ring round the joint, on screen: the same clock as the panel (12 at the top, running clockwise). Put your thumb on it and
// the flame goes to that o'clock; the white dot sits under your thumb. Seen side-on the joint itself is a thin sliver, too thin to
// trace (audit 2026-12-11: the old circling count was 68 px off the thumb).
let ring=null,rctx=null;const RS=2;
function ringGeo(){const v=_rg.set(0,PY,0).project(cam),W=innerWidth,H=innerHeight,up=H>W;let r=Math.round(Math.min(W,H)*.33);
 const bot=up?150:118;let cx=Math.min(W-r-16,Math.max(r+16,(v.x+1)/2*W)),cy=Math.max(r+30,Math.min(H-r-bot,Math.max(r+120,(1-v.y)/2*H)));
 // audit 2 (computer, sideways): the ring and its handle stay clear of the job card: move it down if there's room, else right, else shrink it
 const jb=document.getElementById('uiJob'),jr=jb&&jb.getBoundingClientRect(),pad=28;
 if(jr&&jr.width&&cy-r-pad<jr.bottom&&cx-r-pad<jr.right){
  if(jr.bottom+r+pad<=H-r-bot)cy=jr.bottom+r+pad;
  else if(jr.right+r+pad<=W-r-16&&jr.right+r+pad-cx<=r*.35)cx=jr.right+r+pad;/* only a nudge: the ring belongs round the joint */
  else{r=Math.max(70,Math.round(Math.min(r,(H-bot-jr.bottom-pad)/2)));cy=jr.bottom+pad+r}}
 return{x:cx,y:cy,r}}
const _rg=new THREE.Vector3();
function drawRing(on){if(!ring)return;if(!on){if(ring.style.display!=='none')ring.style.display='none';return}
 const jbNow=(()=>{const j=document.getElementById('uiJob');return j?j.getBoundingClientRect().bottom:0})();
 if(!G.rcFix||G.rcFix.W!==innerWidth||G.rcFix.H!==innerHeight||(!G.touch&&jbNow>G.rcFix.jb+2))G.rcFix=Object.assign(ringGeo(),{W:innerWidth,H:innerHeight,jb:jbNow});/* audit 2: re-fit if the card grows (its job text arrives a frame late), only before you touch it */// pinned for the job: a dial that wanders slides out from under your thumb
 const g=G.rc=G.rcFix,S2=(g.r+22)*2;if(ring.width!==S2*RS){ring.width=ring.height=S2*RS;ring.style.width=ring.style.height=S2+'px'}
 ring.style.display='block';ring.style.left=(g.x-S2/2)+'px';ring.style.top=(g.y-S2/2)+'px';
 const c=rctx,C=S2/2;c.setTransform(RS,0,0,RS,0,0);c.clearRect(0,0,S2,S2);
 c.lineWidth=7;for(let k=0;k<NB;k++){const h=G.heat[k],a0=phOfBin(k)-Math.PI/NB,a1=a0+2*Math.PI/NB;
  c.strokeStyle=h>HOT?'rgba(255,59,47,.85)':h>=GOOD?'rgba(78,226,122,.85)':h>.45?'rgba(255,177,59,.8)':'rgba(90,140,255,.7)';c.beginPath();c.arc(C,C,g.r,-Math.PI/2+a0,-Math.PI/2+a1);c.stroke()}
 c.fillStyle='rgba(243,239,230,.9)';c.font='800 13px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
 for(const[n,a]of[[12,0],[3,Math.PI/2],[6,Math.PI],[9,Math.PI*1.5]])c.fillText(n,C+Math.sin(a)*(g.r-17),C-Math.cos(a)*(g.r-17));
 const a=-Math.PI/2+G.ph;c.fillStyle='#fff';c.strokeStyle='#ff8a2a';c.lineWidth=3;c.beginPath();c.arc(C+Math.cos(a)*g.r,C+Math.sin(a)*g.r,13,0,7);c.fill();c.stroke()}
function thumbAim(){const g=G.rc||ringGeo(),dx=G.sx-g.x,dy=G.sy-g.y;if(Math.hypot(dx,dy)<14)return;G.target=G.ph+wrapA(Math.atan2(dx,-dy)-G.ph)}
function drawPanel(){const c=pctx,W=256,C=W/2;c.clearRect(0,0,W,W);const sx=1;// seen from where you stand (the +z side), the clock runs clockwise
 for(let k=0;k<NB;k++){const h=G.heat[k],a0=phOfBin(k)-Math.PI/NB,a1=a0+2*Math.PI/NB;
  c.strokeStyle=h>HOT?'#ff3b2f':h>=GOOD?'#4ee27a':h>.45?'#ffb13b':'#5a8cff';c.lineWidth=26;c.beginPath();
  c.arc(C,C,86,-Math.PI/2+sx*a0,-Math.PI/2+sx*a1,sx<0);c.stroke()}
 const a=-Math.PI/2+sx*G.ph;c.fillStyle='#fff';c.beginPath();c.arc(C+Math.cos(a)*86,C+Math.sin(a)*86,11,0,7);c.fill();
 c.fillStyle='#f3efe6';c.font='900 30px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';let lo=9,k0=0;for(let k=0;k<NB;k++)if(G.heat[k]<lo){lo=G.heat[k];k0=k}
 c.fillText(TEMP(G.heat[binOf(G.ph)])+'°',C,C-12);c.font='700 18px system-ui,sans-serif';c.fillStyle='#c6cfe2';c.fillText('under the flame',C,C+18)}
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#hpanel{position:fixed;z-index:3;display:none;pointer-events:none;flex-direction:column;align-items:center;gap:6px;left:max(14px,calc(env(safe-area-inset-left) + 8px));bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
#hring{position:fixed;z-index:2;display:none;pointer-events:none}
#hpanel canvas{width:128px;height:128px;border-radius:16px;background:rgba(11,18,38,.78);border:1px solid rgba(255,177,59,.35)}
#hpanel .d{font:900 13px var(--ui-font,system-ui),sans-serif;letter-spacing:.04em;color:#f2efe8;background:rgba(11,18,38,.78);border-radius:10px;padding:4px 9px;text-align:center;max-width:180px}
@media (orientation:portrait){#hpanel{left:auto;bottom:auto;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px)}#hpanel canvas{width:104px;height:104px}}`;document.head.appendChild(css);
 panel=document.createElement('div');panel.id='hpanel';panel.innerHTML='<canvas width="256" height="256"></canvas><div class="d"></div>';document.body.appendChild(panel);
 pctx=panel.querySelector('canvas').getContext('2d');ptxt=panel.querySelector('.d');
 ring=document.createElement('canvas');ring.id='hring';document.body.appendChild(ring);rctx=ring.getContext('2d');
 $('tdone').addEventListener('click',e=>{if(G.on&&PLAY.tool===TOOL){e.stopPropagation();e.stopImmediatePropagation();tempStick()}},true);
 $('tback').addEventListener('click',()=>{if(G.on&&PLAY.tool===TOOL)leave()})});
// ---------- thumb: circling turns the flame round the pipe (the same feel as buffing); the mouse: drag round
function circleStep(){const dx=G.sx-G.rx,dy=G.ry-G.sy;if(Math.hypot(dx,dy)<6)return;G.rx=G.sx;G.ry=G.sy;const h=Math.atan2(dx,dy);
 if(G.rh!=null){const dh=wrapA(h-G.rh);if(Math.abs(dh)<1.3)G.target=G.ph+clamp(G.target-G.ph+dh,-1.5,1.5)}G.rh=h}
const ease=f=>f<.5?2*f*f:1-2*(1-f)*(1-f);
const TOOL={body:true,crouch:false,// your own body poses itself round the torch (play/torch.js)
 ptr(type,e){if(type==='lost'){G.pid=null;G.touch=false;return}
  if(type==='down'){G.touched=true;if(G.pid!=null||G.dir<0)return;G.pid=e.pointerId;G.sx=G.rx=e.clientX;G.sy=G.ry=e.clientY;G.rh=null;G.touch=true;G.target=G.ph;thumbAim();G.ph=wrapA(G.target);G.target=G.ph;return}// a fresh touch puts the flame right there
  if(e.pointerId!==G.pid)return;G.sx=e.clientX;G.sy=e.clientY;if(type==='up'){G.pid=null;G.touch=false}else thumbAim()},
 cam(dt){G.glide=clamp(G.glide+G.dir*dt/.7,0,1);const f=ease(G.glide);if(G.dir>0)frame(dt);cam.position.lerpVectors(g0.p,g1.p,f);cam.quaternion.copy(g0.q).slerp(g1.q,f);
  const P=portrait(),fb=P?78:62,fz=lerp(fb,CAMP[P?'p':'l'].fov,f);if(Math.abs(cam.fov-fz)>.01){cam.fov=fz;cam.updateProjectionMatrix()}
  if(G.dir<0&&G.glide<=0){PLAY.tool=null;G.on=false;TORCH.show(false);$('camb').style.display='';if(G.s0)Object.assign(S,G.s0)}}};// back where you were standing, where the camera's gone back to
// ---------- every frame
function stepPreheat(dt,t){if(!built)return;
 if(!PLAY.job.clamp&&PLAY.job.lineup&&!PLAY.job.runOff){clampT=(clampT??4)-dt;if(clampT<=0)clampUp()}
 HB.cool(dt);stepSweat(dt,t);
 if(FROST.meshes[0].visible&&t-FROST.last>.25){FROST.last=t;paintFrost()}
 if(G.endT>0){G.endT-=dt;if(G.endT<=0&&PLAY.endCard&&!window.__W)PLAY.endCard()}// with the welding loaded the shift carries on
 if(!G.on){return}
 const live=G.dir>0&&G.glide>=1;if(live)G.t+=dt;showPanel(live);drawRing(live&&!G.stick);if(G.bot&&live)bot(dt);
 // the flame chases your thumb round the pipe
 const d=G.target-G.ph,mx=W_MAX*dt;G.ph+=G.touch||G.bot?clamp(d,-mx,mx):0;G.ph=wrapA(G.ph);G.target=G.ph+wrapA(G.target-G.ph);
 const lit=live;
 // where the flame hits: the pipe at angle ph, swept a hand-width either side of the gap
 // (your bell goes only so far round; play/torch.js works the wand and your body from there)
 bellStep(dt);const zs=.07*Math.sin(t*4.5),rad=_a.set(Math.sin(G.bph),Math.cos(G.bph),0).clone(),aim=new THREE.Vector3(rad.x*PR,PY+rad.y*PR,zs);G.aim=aim;
 BODY.kneel=kneelOf(G.bph);BODY.lean=G.bph<0?.3*sm(-G.bph/.6):0;BODY.wrap=G.wrap&&{c:_cu.set(0,PY,0),r:PR,z:zs,ph0:G.wrap.ph0,ph1:G.wrap.ph1};
 TORCH.pose(aim,rad,lit,dt,BODY);
 // the steel warms under the flame (both sides of the gap get it as the flame sweeps); where it's still under 50 °C the flame's water
 // condenses on it: the wet patch grows a hand-width round the flame
 if(lit){const hot=HB.warm(dt,G.ph,(k,wg)=>{if(G.heat[k]<H50){SW.w[k]=Math.min(1,SW.w[k]+dt*WET*wg);SW.d[k]=Math.max(0,SW.d[k]-dt*WET*wg)}});
  G.warnT-=dt;if(hot>HOT&&G.warnT<=0){G.overs++;G.warnT=6;PLAY.say(`Griff: Too hot at ${clockOf(G.ph)}! Keep that torch moving.`,3);window.DYLAN&&DYLAN.strike('overheat')}}
 TORCH.sound(lit,aim);
 // the ring and the read-out; Temp stick shows once it's green all the way round
 if(live&&pctx){drawPanel();let lo=9,k0=0,n=0;for(let k=0;k<NB;k++){if(G.heat[k]<lo){lo=G.heat[k];k0=k}if(G.heat[k]>=GOOD)n++}
  const all=n===NB,sk=G.stick,txt=sk?(sk.said.length?sk.said[sk.said.length-1]:'250 °F stick at 12…'):all?'Up to temp all round. Tap Temp stick.':`Coldest: ${clockOf(phOfBin(k0))} o'clock, ${TEMP(lo)}°`;if(ptxt._t!==txt){ptxt._t=txt;ptxt.textContent=txt}
  G.pct=n/NB;$('tdone').style.display=all&&!G.stick?'block':'none';if(all&&!G.toldReady){G.toldReady=true;PLAY.say("Griff: Looks about there. Stick it.",3)}}
 stepStick(dt)}
// ---------- a stand-in helper for the tests: circles steadily, and taps the temp stick once it's up to temp
function bot(dt){G.target=G.ph+1.1*dt*6;if(G.pct>=1&&!G.stick&&!G.result)tempStick()}
// heat the crew wrote into the bins since our last frame is held to CREW_CAP before we step, then we note where we left it
const st0=PLAY.start;PLAY.start=function(){build();st0();
 if(PLAY.before('preheat')){PLAY.job.clamp=true;G.result=PLAY.job.preheat={time:0,overheats:0,skipped:true,line:''}}// ?at= a later job: it's up to temp
STEPS.push((dt,t)=>{HB.guard(CREW_CAP);stepPreheat(dt,t);HB.mark()})};
window.__H={ring:()=>G.rc,G,camp:CAMP,enter,leave,finish,tempStick,clampUp,clamp:()=>CLAMP,bot:m=>{G.bot=m},TEMP,GOOD,NB,HOT,CREW_CAP,sweat:SW,
 addHeat:(k,amt,cap)=>HB.add(k,amt,Math.min(cap??CREW_CAP,CREW_CAP))};// for the crew: add heat to bin k, never past GOOD+0.1
})();
