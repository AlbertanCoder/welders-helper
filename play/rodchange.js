'use strict';
// play/rodchange.js: you change your own rods on the root (Shad's plan, 15 Dec). Each step is one thumb move, in the order a welder does it:
//  1 a little jab as you stop, so there's a keyhole to start from (a quick flick down the joint as you lift, in the rod's last few seconds).
//    Let the rod run right out instead and there's no hole: the grinder has more to do
//  2 flick the stub out of the stinger   3 squeeze the stinger and hold it out: your helper slaps a rod in bare end first, let go to clamp   4 rub the grinder over the stop
//  5 strike an inch back on the bead, run up it to warm it, drop into the keyhole (play/runrod.js: rush it and it's a cold tie-in)
// The view stays on your bead the whole time. Your glove, the stinger and the rod are drawn close to your eyes, over it. The test player (a bot)
// still gets the helper's rod changes (play/weld.js crewHelps).
(function(){
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0),Z=V(0,0,1),TAU=Math.PI*2;
const M={pid:null,x:0,y:0,x0:0,y0:0,t0:0,tr:[],fly:null,hold:false,rx:0,ry:0,click:0,out:0,n:0,times:[]};let W=null,G=null,VM=null,ring=null;
const on=()=>{W=window.WELD;G=W&&W.G;return!!(G&&G.gm&&!G.first&&G.bot==null&&W.pass()===W.ROOTP&&window.RUNROD&&(RUNROD.RR.bot==null||RUNROD.RR.bot==='off')&&!window.NO_OWN_RODS)};
const busy=()=>on()&&(G.ph==='stub'||G.ph==='final'||G.ph==='rod'||G.ph==='feather');
const SLAP=["Helper: Rod.","Helper: Here.","Helper: Got 'er.","Helper: Fresh one."];
const need=()=>(G.repair?6:G.jab?2.6:4.2)*TAU;
const jaw=()=>innerWidth<innerHeight?[innerWidth*.66,innerHeight*.66]:[innerWidth*.70,innerHeight*.62];
const rest=()=>innerWidth<innerHeight?[innerWidth*.24,innerHeight*.84]:[innerWidth*.26,innerHeight*.80];
const scr=v=>{const p=v.clone().project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]};
function snd(file,db,r){const f=window.WELD&&WELD.shot;f&&f(file,db,G.crater||cam.position,r)}
function tick(db=86,f=2600){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running')return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='square';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.35,t+.05);g.gain.setValueAtTime(Math.pow(10,(db-100)/20)*.12,t);g.gain.exponentialRampToValueAtTime(1e-4,t+.07);o.connect(g);g.connect(L.master);o.start(t);o.stop(t+.08)}
function ptr(type,e){if(type==='lost'){M.pid=null;M.hold=false;return}const now=G.t;
 if(type==='down'){if(M.pid!=null)return;M.pid=e.pointerId;M.x=M.x0=e.clientX;M.y=M.y0=e.clientY;M.t0=now;M.tr=[[now,M.x,M.y]];
  if(G.ph==='rod'&&!G.handed){M.hold=true;M.ht=0}return}/* anywhere: you squeeze the lever and hold the stinger out for him */
 if(e.pointerId!==M.pid)return;
 if(type==='move'){const d=Math.hypot(e.clientX-M.x,e.clientY-M.y);M.x=e.clientX;M.y=e.clientY;M.tr.push([now,M.x,M.y]);while(M.tr.length>2&&M.tr[0][0]<now-.3)M.tr.shift();
  if((G.ph==='stub'||G.ph==='final')&&G.stubOut){const a=M.tr[0],dx=M.x-a[1],dy=M.y-a[2];if(Math.hypot(dx,dy)>70)flick(dx,dy)}
  else if(G.ph==='feather'){const[cx,cy]=scr(G.crater);if(Math.hypot(M.x-cx,M.y-cy)<110)G.fa+=Math.min(40,d)/34}
  return}
 if(type==='up'){M.pid=null;M.hold=false}}
function flick(dx,dy){const l=Math.hypot(dx,dy)||1;M.fly={x:dx/l,y:dy/l,t:0};tick(88,1900);W.catchStub()}
function step(dt,t){demo(dt);learn();if(!on()){if(VM)VM.visible=false;if(ring)ring.style.display='none';return}if(!VM)build();const ph=G.ph,b=busy();if(!b){M.pid=null;M.hold=false;M.sl=null}/* a thumb still down when the grinding's done: its lift goes to the strike, not here */M.out+=((b&&ph!=='feather'?1:0)-M.out)*(1-Math.exp(-dt*9));
 if(M.ph!==ph){if(ph==='stub'||ph==='final')M.T0=G.t;if(M.ph==='feather'&&ph!=='feather'&&M.T0!=null)M.times.push(+(G.t-M.T0).toFixed(1));M.ph=ph;M.hold=false;const r=rest();M.rx=r[0]-innerWidth*.5;M.ry=r[1]+60}
 if(ph==='rod'&&!G.handed){const j=jaw();if(M.hold){M.ht=(M.ht||0)+dt;if(M.ht>.25&&!M.sl&&G.phT>.15){M.sl={t:0,in:false};PLAY.say(SLAP[(M.sn=(M.sn||0)+1)%SLAP.length],1.4)}}
  if(M.sl){const s=M.sl;s.t+=dt;const q=Math.min(1,s.t/.3),e=q*q*(3-2*q);M.rx=innerWidth*1.08+(j[0]-innerWidth*1.08)*e;M.ry=innerHeight*.30+(j[1]+6-innerHeight*.30)*e;if(q>=1&&!s.in){s.in=true;M.click=.2;tick(90,3200)}/* the slap: bare end first into the open jaws */
   if(!M.hold){if(s.in){M.click=.35;tick(84,2400);W.handRod()}M.sl=null}}}/* you let go: clamped on it. Let go before it's in and he pulls it back */
 M.click=Math.max(0,M.click-dt);draw(dt,ph);cue(ph)}
// a point on the glass: screen px, and how far from your eyes
const at=(x,y,d,o)=>(o||V(0,0,0)).set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d).add(cam.position);
function build(){VM=new T.Group();VM.name='your hands';scene.add(VM);const sm=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),add=(g,m,p)=>{const o=new T.Mesh(g,m);o.castShadow=false;o.frustumCulled=false;(p||VM).add(o);return o};
 const lit=(m,k)=>{m.emissive=m.color.clone();m.emissiveIntensity=k;return m};/* in the shade of your own body, but not black */
 const S=VM.S=new T.Group();VM.add(S);/* +Z runs back along the handle from the jaws, -X faces you */const blk=lit(sm(0x2a2b2e,.55,.05),.10),br=lit(sm(0x9a6f3a,.36,.8),.10),lea=lit(sm(0xffffff,.95,0),0),sew=lit(sm(0x6b4b28,.95,0),.15),dk=lit(sm(0x3a2a18,.7,.4),.05);
 {/* worn hide: blotchy tan, soot and burn specks, a grain you can just see */const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),R=Math.random;x.fillStyle='#8f6d47';x.fillRect(0,0,256,256);
  for(let i=0;i<90;i++){const r=10+R()*38,a=R()*256,b=R()*256,g=x.createRadialGradient(a,b,0,a,b,r),d=R()<.6;g.addColorStop(0,d?'rgba(52,36,22,.22)':'rgba(190,150,104,.20)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(a-r,b-r,2*r,2*r)}
  for(let i=0;i<5200;i++){x.fillStyle=R()<.5?'rgba(40,26,14,.16)':'rgba(214,178,132,.13)';x.fillRect(R()*256,R()*256,1+R()*1.6,1+R()*1.2)}for(let i=0;i<46;i++){x.fillStyle='rgba(18,12,8,.75)';x.beginPath();x.arc(R()*256,R()*256,.7+R()*1.9,0,7);x.fill()}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;lea.map=t;lea.bumpMap=t;lea.bumpScale=.0006;lea.emissive.set(0xffffff);lea.emissiveMap=t;lea.emissiveIntensity=.10}
 // tong jaws: flat bronze, a wedge at the nose, teeth across where the rod sits
 const jaw1=up=>{const j=new T.Group();S.add(j);const b=add(new T.BoxGeometry(.0105,.0048,.050),br,j);b.position.set(0,.0046*up,.014);const n=add(new T.CylinderGeometry(.0030,.0060,.012,4,1),br,j);n.rotation.set(-Math.PI/2,Math.PI/4,0);n.scale.set(1.2,1,.55);n.position.set(0,.0046*up,-.0165);for(let i=0;i<5;i++){const t=add(new T.BoxGeometry(.0108,.0009,.0013),dk,j);t.position.set(0,.0071*up,-.006+i*.0052)}return j};VM.j1=jaw1(1);VM.j2=jaw1(-1);
 const hp=[[.0001,.036],[.0135,.036],[.0150,.040],[.0150,.046],[.0118,.050],[.0115,.062],[.0128,.090],[.0132,.130],[.0122,.168],[.0135,.176],[.0001,.178]].map(q=>new T.Vector2(q[0],q[1]));const h=add(new T.LatheGeometry(hp,26),blk,S);h.rotation.x=Math.PI/2;
 VM.lev=new T.Group();S.add(VM.lev);VM.lev.position.set(0,.010,.040);{const l=add(new T.BoxGeometry(.0095,.0042,.058),blk,VM.lev);l.position.set(0,.008,.026);l.rotation.x=-.12}
 // the cable out of the back
 const cb=add(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,0,.174),V(.004,-.004,.22),V(.02,-.03,.28),V(.05,-.09,.33)]),18,.0075,10),blk,S);
 // your glove, a right hand round the handle: the back of it and the knuckles toward you, the fingers curling under, your thumb along the top
 for(let i=0;i<4;i++){const z=.078+i*.0215,f=add(new T.TorusGeometry(.0215,.0104-.0006*Math.abs(i-1.4),12,22,3.5),lea,S);f.position.set(0,0,z);f.rotation.z=1.25;f.scale.set(1.06,1,1.05);const k=add(new T.SphereGeometry(.0122,12,10),lea,S);k.position.set(-.0205,.0125,z);k.scale.set(1,1.05,.92)}
 const bk=add(new T.SphereGeometry(.036,22,16),lea,S);bk.scale.set(.62,.74,1.22);bk.position.set(-.023,.030,.114);bk.rotation.z=.35;
 const th=add(new T.CapsuleGeometry(.0112,.040,8,14),lea,S);th.position.set(-.005,.0285,.070);th.rotation.set(1.42,0,.10);const tb=add(new T.SphereGeometry(.0165,14,12),lea,S);tb.position.set(-.010,.032,.096);
 const w0=V(-.026,.036,.140),w1=V(-.075,.050,.250),cf=add(new T.CylinderGeometry(.043,.029,.115,22,1,true),lea,S);lea.side=T.DoubleSide;cf.position.copy(w0).lerp(w1,.5);cf.quaternion.setFromUnitVectors(Y,w1.clone().sub(w0).normalize());
 for(const q of[.18,.88]){const r=add(new T.TorusGeometry(.0295+q*.0135,.0011,6,26),sew,S);r.position.copy(w0).lerp(w1,q*.98);r.quaternion.setFromUnitVectors(Z,w1.clone().sub(w0).normalize())}
 const flux=lit(sm(0x8d8172,.95,0),.12),core=lit(sm(0xb9bcc0,.34,.9),.08),ash=sm(0x2b2420,.9,0);ash.emissive=new T.Color(0xff4208);VM.ash=ash;
 VM.stub=new T.Group();VM.add(VM.stub);{const a=add(new T.CylinderGeometry(.0021,.0021,.026,10),core,VM.stub);a.position.y=.013;const b=add(new T.CylinderGeometry(.0030,.0030,.026,12),flux,VM.stub);b.position.y=.039;const c=add(new T.CylinderGeometry(.0031,.0026,.009,12),ash,VM.stub);c.position.y=.0555}
 VM.rod=new T.Group();VM.add(VM.rod);{const a=add(new T.CylinderGeometry(.0021,.0021,.030,10),core,VM.rod);a.position.y=.015;const b=add(new T.CylinderGeometry(.0030,.0030,.32,12),flux,VM.rod);b.position.y=.19}
 ring=document.createElement('div');ring.id='rcR';ring.style.cssText='position:fixed;z-index:3;width:66px;height:66px;margin:-33px 0 0 -33px;border-radius:50%;border:3px solid #4ee27a;box-shadow:0 0 14px rgba(78,226,122,.55);pointer-events:none;display:none';document.body.appendChild(ring)}
const _a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0),_q=new T.Quaternion(),D=.17;
function draw(dt,ph){const k=M.out;VM.visible=k>.02||!!M.fly;if(!VM.visible)return;const t=G.t,j=jaw(),dr=(1-k)*innerHeight*.55,sx=Math.sin(t*1.3)*3+Math.sin(t*2.9)*1.5,sy=Math.sin(t*1.7)*3,S=VM.S,sc=.46;
 S.scale.setScalar(sc);at(j[0]+sx+dr*.4,j[1]+sy+dr,D,_a);S.position.copy(_a);at(j[0]+innerWidth*.42+sx,j[1]+innerHeight*.30+sy+dr*1.2,D*.86,_b);_c.copy(_b).sub(_a).normalize();const up=V(0,0,0).setFromMatrixColumn(cam.matrixWorld,1),x=V(0,0,0).crossVectors(up,_c).normalize(),y=V(0,0,0).crossVectors(_c,x);S.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,_c));
 const open=ph==='rod'&&!G.handed&&M.hold?1:M.fly&&M.fly.t<.2?1:0;VM.o=(VM.o||0)+(open-(VM.o||0))*(1-Math.exp(-dt*18));VM.j1.position.y=.0048*VM.o;VM.j1.rotation.x=.11*VM.o;VM.j2.position.y=-.0012*VM.o;VM.lev.rotation.x=.13*VM.o;
 // the stub, pointing at your crater, red at its end
 VM.ash.emissiveIntensity=2.2*Math.exp(-Math.max(0,t-(M.T0||t))/2.5);const st=VM.stub;st.scale.setScalar(sc);
 if(M.fly){M.fly.t+=dt;const f=M.fly,q=f.t;at(j[0]+f.x*q*1900,j[1]+f.y*q*1900+q*q*900,D*(1+q*.8),st.position);st.rotateX(dt*17);st.visible=true;if(q>.55)M.fly=null}
 else if((ph==='stub'||ph==='final')&&G.stubOut){st.visible=true;const c=G.crater?scr(G.crater):[0,0];st.position.copy(_a);at(j[0]+(c[0]-j[0])*.4,j[1]+(c[1]-j[1])*.4+dr,D*1.12,_b);st.quaternion.setFromUnitVectors(Y,_b.sub(_a).normalize())}else st.visible=false;
 // the fresh rod: its bare end leads, the rest runs off the bottom of the view; in the jaws it points at the joint
 const r=VM.rod;r.scale.setScalar(sc);r.visible=ph==='rod'&&!!M.sl||G.handed&&M.click>0;if(r.visible){if(ph==='rod'&&!G.handed){at(M.rx,M.ry,D,_b);r.position.copy(_b);at(M.rx+innerWidth*.42,M.ry-innerHeight*.12,D*.9,_c);/* he's beside you: the rod comes from his side, bare end first, the rest trailing up to his hand where you can see it */r.quaternion.setFromUnitVectors(Y,_c.sub(_b).normalize())}
  else{r.position.copy(_a);at(j[0]-innerWidth*.4,j[1]-innerHeight*.24,D*1.25,_c);_q.setFromUnitVectors(Y,_c.sub(_a).normalize());r.quaternion.slerp(_q,1-Math.exp(-dt*14))}}}
function cue(ph){let p=null;if(M.pid==null&&!(window.PLAY.level&&PLAY.level()==='journeyman')){if((ph==='stub'||ph==='final')&&G.stubOut&&G.phT>.3)p=jaw();else if(ph==='rod'&&!G.handed&&G.phT>.3&&!M.hold)p=jaw();else if(ph==='feather'&&G.crater)p=scr(G.crater)}
 if(p){ring.style.display='block';ring.style.left=p[0]+'px';ring.style.top=p[1]+'px';ring.style.transform=`scale(${1+.1*Math.sin(G.t*6)})`}else ring.style.display='none'}
// the grinder: how hard you're leaning on it (0..1, from how fast you rub), and where the wheel is along the joint (metres, under your thumb)
let ld=0,fa0=0,rb=0;function load(dt){const r=dt>0?Math.max(0,G.fa-fa0)/dt/(TAU*1.5):0;fa0=G.fa;ld+=((M.pid!=null?Math.min(1,.35+.65*Math.min(1,r)):0)-ld)*(1-Math.exp(-dt*6));return ld}
function rub(){let w=0;if(M.pid!=null&&G.crater){const c=scr(G.crater);w=Math.max(-1,Math.min(1,(M.y-c[1])/70))*.010}rb+=(w-rb)*.25;return rb}
// ---------- Griff shows you first: he runs the first few inches of the root and says what to watch, then it's yours. One tap skips him
const DM={on:false,done:false,t:0,i:0};const SAY=[[.2,"Griff: Watch me first. See that hole leading the rod? That's your keyhole.",3],[3.3,"Griff: Bit bigger than the rod. Keep 'er right there.",2.6],[6.1,"Griff: Drag it tight. Hear it hiss down in the pipe? That's burning in.",3]];
const canDemo=()=>{W=window.WELD;G=W&&W.G;const R=window.RUNROD&&RUNROD.RR;return!!(G&&R&&!DM.done&&G.gm&&!G.solo&&G.bot==null&&R.bot==null&&W.pass()===W.ROOTP&&RUNROD.active()&&!window.NO_DEMO)};
function demo(dt){if(DM.done)return;if(!DM.on){if(!canDemo()||G.ph!=='strike'||G.side!==1||G.u>.02||!RUNROD.RR.settled||RUNROD.RR.pid!=null)return;DM.on=true;DM.t=0;DM.i=0;RUNROD.bot('good')}
 if(G.ph==='weld'){DM.t+=dt;while(DM.i<SAY.length&&DM.t>=SAY[DM.i][0]){PLAY.say(SAY[DM.i][1],SAY[DM.i][2]);DM.i++}RUNROD.RR.nagT=4;if(DM.t>9.4)handOver(false)}else if(G.ph!=='strike')handOver(true)}
// one new thing per rod (Apprentice, with lessons on): a second and a half into each rod you change yourself, Griff gives you one thing to watch
const LEARN=["Griff: This rod, just watch the keyhole. Same size the whole way, a hair bigger than the rod.","Griff: Listen to it this time. Hissing down inside the pipe, you're burning in. Goes quiet and crackly, you're riding on top.",
 "Griff: Watch your angle this rod. Drag it. Don't stand it up on me.","Griff: Watch both walls this rod. Wet edges both sides of the hole, that's you tied in.","Griff: Keep that arc tight this rod. Hold it long and she won't burn in.",
 "Griff: Feel your speed this rod. Keyhole grows, go quicker. Shrinks, slow down.","Griff: Watch the rod burn off this time. It gets shorter, so your hand comes in with it."];
function learn(){if(!on()||DM.on||G.solo||G.ph!=='weld'||G.phT<1.5||!W.arcOn()||M.lrn===G.rodN||!(PLAY.lessons&&PLAY.lessons())||PLAY.level&&PLAY.level()==='journeyman')return;M.lrn=G.rodN;const i=M.li||0;if(i>=LEARN.length)return;
 M.li=i+1;PLAY.say(LEARN[i],4);const R=RUNROD.RR;R.nagT=Math.max(R.nagT||0,4.5);R.holdT=G.t+4}/* his other lines wait while you take it in */
function handOver(skip){DM.on=false;DM.done=true;RUNROD.bot(null);RUNROD.lift();RUNROD.RR.liftT=-20;/* his crater stays good while you get your thumb down */PLAY.say(skip?"Griff: Alright, alright. Show me. On the ring.":"Griff: Your turn, bud. I'm on the remote, holler for heat.",3)}
function demoTap(type){if(!DM.on)return false;if(type==='down')handOver(true);return true}
function card(){if(DM.on)return'Griff\'s showing you. Tap to skip.';const n=Math.min(100,Math.round(G.fa/need()*100));return{stub:G.repair?(G.repair.stick?'Rod\'s toast. Flick it out of the stinger.':'You blew through. Flick the stub out.'):'Flick the stub out of the stinger.',final:'That\'s the root. Flick the stub out.',
 rod:M.sl&&M.sl.in?'Let go: that clamps it.':M.hold?'Hold it out. He\'s got one.':'Press and hold: squeeze the stinger and hold it out for a rod.',feather:(G.repair?'Grind it out: rub back and forth over it. ':'Feather the stop: rub back and forth over it. ')+n+'%'}[G.ph]}
window.MYROD={load,rub,DM,demoTap,demoing:()=>DM.on,on,busy,ptr,step,card,need,M,jaw,get vm(){return VM}};
})();
