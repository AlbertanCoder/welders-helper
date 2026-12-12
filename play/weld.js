'use strict';
// play/weld.js: Step 7 to 9, Griff's root. Griff runs the 6010 root himself, downhill: hood down, he strikes just past 12 on your
// side and drags down to 6 (side 1), then goes round and runs the far side (side 2), tying in at 6 and 12. A rod burns about 15 s (game time; halved 2026-12-11 so the root isn't a 3-minute watch).
// You're his helper, and the root only goes in as well as you help it:
//  - Rod change (2 or 3 a side): he calls "Rod!", breaks the arc and holds the stinger up. Tap the hot stub to catch it (it goes in the
//    stub bucket), feather the crater with the grinder (circle your finger on the stop, three times round), then hand him a fresh rod
//    butt first (drag from the rod can to his glove, or tap the can then his glove). A slow change lets the stop go cold (cold tie-in
//    risk at that clock); a poor feather is logged too.
//  - The clamp: at half the root he says "Pull the clamp": tap to knock it off. Too early (before half) risks cracking the root.
//  - Amps: once during the root he calls "Up 2!" or "Down 2!": turn exactly that much at the welder (play/welder.js).
// You watch from beside him (Griff, the arc and the bead in view); each helper moment drops the view to your hands.
// Rules borrowed from index.html roamRoot; the bead is a ribbon in the groove that grows as he goes (ripples per rod, as index.html beadT).
// PLAY.job.root = {stops:[{clock,feather,late}], clampAt, faults:[{clock,kind,why}], line}. window.WELD shares the bead with the grind.
(function(){
const PLAY=window.PLAY,S=PLAY.state,$=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const A0=.07,SPAN=Math.PI+2*A0,N=150,ROD=15,/* Griff (the real one, 2026-12-11): "taking too long to weld the 12 inch": 30 s a rod made the root ~3 min and the hot pass ~2 */RATE=SPAN/(2.5*ROD);// a side is 12 to 6 plus a tie-in past each; about 2.5 rods a side
let RB=.158;const H0=.0028,W0=.0045;// the root ribbon: its base down in the groove, crown height, half-width across the gap
const G={ph:'idle',side:1,u:0,rodT:0,rodLen:.33,rodN:0,t:0,stopT:0,stops:[],faults:[],clampAt:null,clampLate:0,clampOff:false,
 want:130,calls:0,call:null,callAt:null,notice:null,hot:0,said:{},bot:null,botT:0,cool:0,result:null,amps0:null,rodFaults:{},flash:0,jaw:V(0,0,0),me:false};
let T=THREE,built=false,BEAD=[],GLOW_=[],ARCL=null,CORE=null,HAZE=null,CRATER=null,STING=null,RODM=null,RODB=null,STUB=null,HELD=null,CAN=null,BUCKET=null,GR=null,CL=null;
let griff=null,wb=null,cue=null,tip=null,fade=null,BMAT=null;
// the pass Griff's running. The root by default; WELD.runPass(cfg) runs a later pass (the hot pass: play/hotpass.js) through the same
// routine: its own ribbons, speed (rods a side), heat, and no feathering, clamp or amps call unless it asks for them.
const ROOTP={name:'root',beads:BEAD,glows:GLOW_,rods:2.5,heat:1,feather:true,clamp:true,call:true,hump:true};let PASS=ROOTP;
const portrait=()=>innerWidth/innerHeight<1;
const sideSign=()=>G.side===1?1:-1;
const phAt=(side,u)=>side===1?-A0+u*SPAN:A0-u*SPAN;// side 1 runs 12 -> 3 -> 6 (ph up), side 2 runs 12 -> 9 -> 6 (ph down)
const clockOf=ph=>{const c=Math.round(((ph/TAU)*12%12+12)%12);return c===0?12:c};
const onPipe=(ph,r,out)=>(out||V()).set(Math.sin(ph)*r,PY+Math.cos(ph)*r,0);
const overall=()=>G.side===1?G.u/2:.5+G.u/2;
// ---------- the bead: one ribbon per side, samples along the groove (outer loop) so drawRange grows it as Griff goes
const ripTex=()=>canvasTex(64,16,(d,w,h)=>{for(let x=0;x<w;x++){const k=.5+.5*Math.cos(x/w*TAU),v=Math.round(120+k*90);d.fillStyle=`rgb(${v},${v+3},${v+8})`;d.fillRect(x,0,1,h)}
 d.fillStyle='rgba(30,28,26,.5)';d.fillRect(0,0,w,3);d.fillRect(0,h-3,w,3)});
// o: {r,h,w} for a later pass's ribbon (its base radius, crown, half-width); the root's by default
function beadGeo(side,o={}){const M=7,pos=new Float32Array((N+1)*M*3),col=new Float32Array((N+1)*M*3),uv=new Float32Array((N+1)*M*2),idx=[],rb=o.r??RB,h0=o.h??H0,w0=o.w??W0;
 for(let i=0;i<=N;i++){const ph=phAt(side,i/N);for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=rb+h0*Math.sin(th),z=-w0*Math.cos(th),o=(i*M+k);
   pos[o*3]=Math.sin(ph)*r;pos[o*3+1]=PY+Math.cos(ph)*r;pos[o*3+2]=z;uv[o*2]=i/N*SPAN*PR/.0055;uv[o*2+1]=k/(M-1);
   const toe=k<2||k>M-3,c=toe?.2:.5;col[o*3]=c;col[o*3+1]=c*.97;col[o*3+2]=c*.93}}// dark slag lines along the toes: the wagon tracks
 // side 1 runs the other way round the pipe: wind its triangles the other way so both ribbons face out (side 1 was culled from outside)
 for(let i=0;i<N;i++)for(let k=0;k<M-1;k++){const a=i*M+k,b=a+1,c=a+M,d=c+1;if(side===1)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry(),P=new T.BufferAttribute(pos,3),I=new T.BufferAttribute(new Uint16Array(idx),1);
 g.setAttribute('position',P);g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();g.setDrawRange(0,0);
 const gg=new T.BufferGeometry();gg.setAttribute('position',P);gg.setAttribute('color',new T.BufferAttribute(new Float32Array((N+1)*M*3),3));gg.setIndex(I);gg.setDrawRange(0,0);
 return{g,gg,M,side}}
// how far along a side the bead reaches (0..1), and the hot tail behind the arc (b: 0..1 brightness)
function setBead(side,u,hot){const B=PASS.beads[side-1],L=PASS.glows[side-1],n=Math.round(clamp(u,0,1)*N);B.mesh.visible=n>0;B.g.setDrawRange(0,n*36);
 const tailN=24,i0=Math.max(0,n-tailN),c=B.gg.attributes.color,M=B.M;L.visible=n>0&&hot>.01;B.gg.setDrawRange(i0*36,(n-i0)*36);
 if(L.visible){for(let i=i0;i<=Math.min(N,n);i++){const b=Math.exp(-(n-i)/7)*hot;for(let k=0;k<M;k++){const e=.55+.45*Math.sin(k/(M-1)*Math.PI),o=(i*M+k)*3;c.array[o]=2.6*b*e;c.array[o+1]=.85*b*e*e;c.array[o+2]=.18*b*e*e}}c.needsUpdate=true}}
// a stop leaves a little hump (the crater's lip): the grind takes it down
function hump(side,u){const B=BEAD[side-1],P=B.g.attributes.position,M=B.M,ic=Math.round(u*N);
 for(let i=Math.max(0,ic-4);i<=Math.min(N,ic+2);i++){const w=Math.exp(-Math.pow((i-ic+1)/2.2,2)),ph=phAt(side,i/N);
  for(let k=0;k<M;k++){const th=k/(M-1)*Math.PI,r=RB+(H0+.0016*w)*Math.sin(th);P.setXYZ(i*M+k,Math.sin(ph)*r,PY+Math.cos(ph)*r,P.getZ(i*M+k))}}
 P.needsUpdate=true;B.g.computeVertexNormals()}
// ---------- sparks: streaks, white-hot to orange, bounce once off the snow (as play/buff.js)
const SN=window.LOW_GFX?160:320,SP=new Float32Array(SN*6),SC=new Float32Array(SN*6),SPK=[];let spI=0,SPARKS=null;
function sparks(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(SP,3));g.setAttribute('color',new T.BufferAttribute(SC,3));
 SPARKS=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));SPARKS.frustumCulled=false;scene.add(SPARKS);
 for(let i=0;i<SN;i++)SPK.push({p:V(0,0,0),v:V(0,0,0),life:1,max:0,b:0})}
const _r=V(0,0,0);
function emit(p,dir,spread,speed,n){for(let k=0;k<n;k++){const s=SPK[spI=(spI+1)%SN];s.p.copy(p);s.v.copy(dir).add(_r.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize().multiplyScalar(speed*rnd(.4,1.2));s.life=0;s.max=rnd(.2,.65);s.b=0}}
function stepSparks(dt){let any=false;for(let i=0;i<SN;i++){const s=SPK[i],o=i*6;if(s.life>=s.max){if(SP[o+1]!==0){SP.fill(0,o,o+6);SC.fill(0,o,o+6);any=true}continue}any=true;
  s.life+=dt;s.v.y-=9.8*dt;s.v.multiplyScalar(1-.6*dt);s.p.addScaledVector(s.v,dt);if(s.p.y<.01&&s.v.y<0){if(s.b)s.life=s.max;s.p.y=.01;s.v.y*=-.25;s.v.x*=.5;s.v.z*=.5;s.b=1}
  const k=1-s.life/s.max,sp=s.v.length()||1,len=.02+sp*.018;SP[o]=s.p.x;SP[o+1]=s.p.y;SP[o+2]=s.p.z;SP[o+3]=s.p.x-s.v.x/sp*len;SP[o+4]=s.p.y-s.v.y/sp*len;SP[o+5]=s.p.z-s.v.z/sp*len;
  const h=k*1.6;SC[o]=7*h;SC[o+1]=(2.2+3*k)*h;SC[o+2]=(.5+2.2*k*k)*h;SC[o+3]=2.2*h;SC[o+4]=.6*h;SC[o+5]=.08*h}
 if(any){SPARKS.geometry.attributes.position.needsUpdate=true;SPARKS.geometry.attributes.color.needsUpdate=true}}
// ---------- the kit: stinger (jaw and handle, the rod in it), a stub, the rod in your hand, rod can, stub bucket. One mesh each,
// coloured by vertex so the stinger and the can are one draw call apiece.
function painted(parts){const gs=[];for(const[geo,hex,m]of parts){const g=(geo.index?geo.toNonIndexed():geo);if(m)g.applyMatrix4(m);const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!/^(position|normal|color)$/.test(k))g.deleteAttribute(k);gs.push(g)}
 return T.BufferGeometryUtils.mergeBufferGeometries(gs)}
const MX=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1));
function kit(){const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.35});
 // stinger: origin at the jaw, +z back along the handle
 STING=new T.Mesh(painted([[new T.BoxGeometry(.026,.024,.055),0x8a5a2e,MX(0,0,.02)],[new T.CylinderGeometry(.018,.02,.15,10),0x1b1c1e,MX(0,0,.12,Math.PI/2)],[new T.CylinderGeometry(.011,.011,.12,6),0x111111,MX(0,-.02,.25,Math.PI/2+.4)]]),mat);
 // a 5/32" 6010 rod, 14" long: bare butt (grey steel) then the flux (tan); local +y from the tip (0) to the butt (1)
 const rodG=()=>painted([[new T.CylinderGeometry(.0028,.0028,.32,6),0xc9b49a,MX(0,.16,0)],[new T.CylinderGeometry(.002,.002,.035,6),0x9a9da2,MX(0,.3375,0)]]);
 RODM=new T.Mesh(rodG(),mat);RODB=new T.Mesh(painted([[new T.CylinderGeometry(.0028,.0028,1,6),0xc9b49a,MX(0,.5,0)]]),mat);/* the tip end of a bent rod */HELD=new T.Mesh(rodG(),mat);
 STUB=new T.Mesh(painted([[new T.CylinderGeometry(.0028,.0028,.03,6),0x6a5a4a,MX(0,.015,0)],[new T.CylinderGeometry(.002,.002,.03,6),0x9a9da2,MX(0,.045,0)]]),mat);
 // the rod can: a steel tube lying on top of the pipe, lid open, rod butts showing; the stub bucket on the snow
 const cg=[[new T.CylinderGeometry(.045,.045,.42,14,1,true),0x7d8287,MX(0,0,0,Math.PI/2)],[new T.CircleGeometry(.045,14),0x5d6267,MX(0,0,-.21,0,Math.PI)]];
 for(let i=0;i<7;i++){const a=i/7*TAU;cg.push([new T.CylinderGeometry(.002,.002,.05,5),0x9a9da2,MX(Math.cos(a)*.022,Math.sin(a)*.022,.2,Math.PI/2)])}
 cg.push([new T.CylinderGeometry(.047,.047,.03,14,1,true),0x8a2a22,MX(0,0,.19,Math.PI/2)]);
 CAN=new T.Mesh(painted(cg),mat);CAN.material.side=T.DoubleSide;
 BUCKET=new T.Mesh(painted([[new T.CylinderGeometry(.11,.095,.24,14,1,true),0xd9d4c4,MX(0,.12,0)],[new T.CircleGeometry(.095,14),0x3a332c,MX(0,.03,0,-Math.PI/2)]]),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
 for(const m of[STING,RODM,RODB,HELD,STUB,CAN,BUCKET]){m.visible=false;scene.add(m)}}
// ---------- build at load: every light and material now, so the loading warm-up compiles them (the arc light starts at zero)
function build(){T=THREE;RB=PR-.0034;const rt=ripTex();rt.wrapS=T.RepeatWrapping;
 const bm=BMAT=new T.MeshStandardMaterial({vertexColors:true,map:rt,roughness:.5,metalness:.3}),gm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
 for(const s of[1,2]){const B=beadGeo(s);B.mesh=new T.Mesh(B.g,bm);B.mesh.visible=false;BEAD.push(B);scene.add(B.mesh);const L=new T.Mesh(B.gg,gm);L.visible=false;L.renderOrder=3;GLOW_.push(L);scene.add(L)}
 ARCL=new T.PointLight(0xd6e6ff,0,4.5,2);ARCL.position.set(.3,PY+.3,-.2);scene.add(ARCL);
 CORE=glowSprite([30,30,36],.05,V(0,PY+PR,0));HAZE=glowSprite([2,2.4,3.6],.5,V(0,PY+PR,0));CRATER=glowSprite([3,1,.2],.04,V(0,PY+PR,0));for(const s of[CORE,HAZE,CRATER])s.visible=false;
 sparks();kit();
 GR=window.TOOLS?TOOLS.grinder({size:4.5,disc:'wheel',side:'left'}):new T.Group();GR.visible=false;scene.add(GR);
 CL=window.__F&&__F.clamp&&__F.clamp();// fitup.js's clamp, the one hung on the joint
 griff=window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff;
 mkCB();if(PLAY.before('root'))skip();built=true;STEPS.push(step)}
// started at a later job: the root's in, the clamp's off and lying on the snow
function skip(){for(const s of[1,2])setBead(s,1,0);later(0,()=>clampAway(1));/* fitup.js builds (and hangs its clamp) after this file */G.ph='done';PLAY.job.root={skipped:true,stops:[],clampAt:.5,faults:[],line:''};G.result=PLAY.job.root}
const CL_REST=()=>({p:V(.85,.06,1.2),q:new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2)});
// knocked off: fitup.js puts an un-hung clamp back on its skid; its own tween (G.anim) carries it there
let clT=null;function clampAway(f){if(!CL&&window.__F&&__F.clamp)CL=__F.clamp();if(!CL)return;const F=window.__F&&__F.G;if(F){F.placed=false;F.carry=false;F.anim=f>=1?null:{t:0,dur:1.2,p0:CL.position.clone(),q0:CL.quaternion.clone()};return}const r=CL_REST();if(f>=1){CL.position.copy(r.p);CL.quaternion.copy(r.q);CL.visible=true;return}
 if(!clT)clT={p:CL.position.clone(),q:CL.quaternion.clone(),f:0}}
function stepClampOff(dt){if(!clT||!CL)return;clT.f=Math.min(1,clT.f+dt/1.3);const f=clT.f,r=CL_REST(),e=f<.5?2*f*f:1-2*(1-f)*(1-f);
 CL.position.lerpVectors(clT.p,r.p,e);CL.position.y+=Math.sin(f*Math.PI)*.35;CL.quaternion.copy(clT.q).slerp(r.q,e);if(f>=1)clT=null}
// ---------- the job: walk up to Griff at the joint; you're on the root till it's in
PLAY.ACTS.unshift({label:()=>PLAY.welder()?'Run the root':'Help Griff on the root',can:()=>built&&PLAY.ready('root')&&!PLAY.job.root&&!PLAY.tool&&!S.busy&&Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6,run:()=>enter()});
const crewG=()=>(window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff)||null;// looked up live: the crew can be built (or rebuilt) after this file
function enter(){griff=crewG();G.me=PLAY.welder();G.ph='rod';G.side=1;G.u=0;G.rodN=0;G.t=0;G.stopT=G.t;G.rodLen=0;G.first=true;G.held=false;G.grab=false;G.want=window.AMPS?AMPS.WANT:130;
 G.amps0=window.AMPS?AMPS.amps:130;PLAY.tool=TOOL;$('camb').style.display='none';
 if(G.me){meStart(1);PLAY.say(pick(["Griff: Your root, bud. I'll keep you in rods. Give'r.","Griff: Stinger's yours. I'll run rods. Don't fuck it up."]),4);return}
 helperTo('hands');griffTo(1,'idle');
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove (or click the can, then his glove)');
 PLAY.say("Griff: Hood's down. Rod, butt end first. Let's go.",4)}
const TOUCH=matchMedia('(pointer:coarse)').matches;
// where Griff and you are: Griff crouched at the joint on the side he's running, facing it; you beside him
function griffTo(side){if(!griff)return;SMG.on=false;/* moved bodily: his stinger comes with him */G.lnA=0;griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);
 G.nextMax=rnd(14,16);const n=rodStance(side,side===G.side?G.u:0,G.nextMax),sp=spotOf(n,side);G.st=n;G.nx=null;G.bend=G.bendA=rodBend(n,side,side===G.side?G.u:0,G.nextMax);griff.place(sp.x,sp.z,sp.ry);griff.setMode(STN[n].mode);if(griff.drv)griff.drv.fade=1;/* he's just been moved round to this side: no slow blend from the old stance */
 cardboard(n==='kneel'?sp:null);freeHand()}
function helperTo(v){const s=sideSign();S.x=s*.75;S.z=-s*1.0;/* Shad 11 Dec: on the far side you stood behind his back; now you face him across the joint on both sides */S.yaw=Math.atan2(S.x-s*.1,S.z);S.pitch=-.3}
// first person: your body kneels just behind the camera, facing where you look (your arms reach into view for the helper moments)
function helperAt(cp,cl){let hx=cl.x-cp.x,hz=cl.z-cp.z;const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;let x=cp.x-hx*.3,z=cp.z-hz*.3;if(Math.abs(x)<.45)x=(x<0?-1:1)*.45;S.x=x;S.z=z;S.yaw=Math.atan2(-hx,-hz);S.pitch=-.3}
// ---------- Griff's stinger: welding (tip on the arc) or held up for a rod change (the stub pointing at you)
const _d=V(0,0,0),_n=V(0,0,0),_tv=V(0,0,0),_j=V(0,0,0),_h=V(0,0,0),_q=new THREE.Quaternion(),Z1=V(0,0,1),Y1=V(0,1,0);
function arcPoint(out){return onPipe(phAt(G.side,G.u),PR+.0005,out)}
function poseWeld(tipP,ph){const s=sideSign();G.phNow=ph;_n.set(Math.sin(ph),Math.cos(ph),0);_tv.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(s);
 if(G.me&&G.wv)meRodDir(_d);else{/* drag, all the way round (Shad's Q2): the stinger end leans the way he's travelling and the tip trails, 27 deg over the top and
   down the sides, easing to 10 deg at 6 so the rod points up into the joint from below; a 4 deg lean toward his own side; never a push */
  const e=Math.max(0,Math.min(1,(Math.abs(ph)-2)/(Math.PI-2))),a=(27-17*e*e*(3-2*e))*Math.PI/180;_d.copy(_n).multiplyScalar(Math.cos(a)).addScaledVector(_tv,Math.sin(a)).add(_r.set(0,0,s*.07)).normalize()}
 const j=placeSting(tipP,_d,G.rodLen);if(!G.me)stance(ph,tipP);return j}
/* pose fix step 3 (Shad's Q3, Q4, Q17): one stance a rod, picked when the rod before it stops, from the clock the next rod will run through:
   stand bent at the hips for 11-1 (free hand flat on the pipe), squat on his heels for 2-4, one knee down on a piece of cardboard for 5-6
   (side 2 mirrored; at the sides and bottom his free hand holds his stinger forearm, elbows in). While you deal with the stub he stands,
   shuffles to the next rod's spot and settles into it; nothing changes under the arc. Spots: d out from the pipe's centre, z along it from
   the joint (his right hand toward the joint), yaw turned in toward the joint. */
const STF=1.5;/* seconds to get up or down: quicker reads as a lurch */const STN={stand:{mode:'idle',d:.7,z:.35,yaw:.2,bend:0,drop:.2,lean:.42},/* bend: see rodBend */squat:{mode:'crouch',d:.75,z:.15,yaw:.9,bend:.8,drop:.13,lean:-.35,lean2:.3},kneel:{mode:'kneel',d:.6,z:.15,yaw:.6,bend:1.35,drop:.17,lean:0,lean2:-.12,back:-.45}};/* kneel: sinks .17 and sits up a little toward the bottom (4:25 to 5:30, KR) so he sees up into it and his hood stays off the steel; back: how far he sits back out from under with the arc off, so the hood clears the pipe going up *//* low: in along the pipe and (squatting) turned to the joint, so the stinger's in front of him and his left hand holds that wrist with the elbow bent (at z .30 it was out of reach, the arm locked straight across his chest); squatting a little further back and sat up keeps his hood off the stinger and his hands (from 2 o'clock). Kneeling turned any further, his grip slipped at the very bottom */
/* the stance whose comfortable reach covers the most of where this rod will run (side 2 mirrored onto 12 to 6): standing reaches 12 to
   3:30, squatting 2:30 to 4:45 (sat back off his hands, his stinger hand comes up short past that), kneeling 3:30 to 6 and the tie-in past it; a long rod over the top stands, one that ends at 6 kneels */
const REACH={stand:[0,3.5],squat:[2.5,4.75],kneel:[3.5,6.3]};
const mclk=(side,u)=>{const c=Math.abs(phAt(side,u))/TAU*12;return c};
function rodStance(side,u0,mx){const a=mclk(side,u0),b=mclk(side,Math.min(1,u0+(mx||15)/(PASS.rods*ROD)));let best='stand',bv=-1;
 for(const n of['stand','squat','kneel']){const r=REACH[n],v=Math.min(b,r[1])-Math.max(a,r[0]);if(v>bv+1e-6){bv=v;best=n}}return best}
/* the rod's bend, set when he loads it: the stance's own, or a slight one for a standing rod that will run on past 3 o'clock */
function rodBend(n,side,u0,mx){const e=STN[n].bend;if(e||n!=='stand')return e;let c=((phAt(side,Math.min(1,u0+(mx||15)/(PASS.rods*ROD)))/TAU)*12%12+12)%12;if(c>6)c=12-c;return c>=3?.4:0}
function spotOf(n,side){const s=side===1?1:-1,e=STN[n];return{x:s*e.d,z:s*e.z,ry:-s*Math.PI/2-e.yaw}}
const _lw=V(0,0,0),_ln=V(0,0,0);let FHA=.6,FHZ=.2,AUTOM=.15;/* free hand: angle round from the top toward him, and along the pipe from where he stands */
function bodyAt(fw,rt,y,o){/* a point in his own frame where he stands now: fw ahead, rt to his right */const r=griff.root,a=r.rotation.y;return(o||V(0,0,0)).set(r.position.x+Math.sin(a)*fw-Math.cos(a)*rt,y,r.position.z+Math.cos(a)*fw+Math.sin(a)*rt)}
function freeHand(ph){if(!griff)return;/* Shad's Q4: flat on the pipe over the top, his stinger wrist at the sides and bottom. Taken by stance (it only changes
 between rods): standing (the rods over the top) flat on the pipe; squatting or kneeling, his stinger wrist. Standing, holding that wrist at 1:30
 to 2 his arm had to cross his chest, with no elbow spot clear of his chest, his face and a bad roll (pose fix, step 3) */
 const arc=(G.ph==='weld'||G.ph==='strike'&&!(STN[G.st||'stand'].back&&(!G.nod||G.leanIn)))&&ph!=null;/* kneeling: his hand stays on his thigh until he's nodded and leaned in */if(!arc&&G.nx&&G.nxS<3){griff.reach('l',null,{k:2});return}/* let go a little slower: he's straightening up at the same time *//* getting up and moving over: hand off */
 /* squatting or kneeling: on his stinger wrist from the strike (both hands set before the arc), and between rods resting on his left thigh
    (up in both stances), the way a hand squats. Holding that wrist between rods too, his arm locked straight across under his face */
 if((G.st||'stand')!=='stand'){if(arc)griff.reach('l',null,{arm:'r',k:3,v:.35,f:G.st==='kneel'?.12:.22});
  else griff.reach('l',null,{bone:'thigh_l',to:'calf_l',f:.6,up:.07,k:3,v:.35});return}/* squatting or kneeling: on his left thigh short of the knee (bent over, his head comes down near the knee itself; kneeling he's sat back between rods, and from there it's a short way to his wrist, not round the pipe) */
 const s=sideSign(),a=Math.max(FHA,Math.min(1.35,Math.abs(ph??phAt(G.side,G.u))-.7));/* slid down the pipe a little above the arc: a long hot-pass rod has him standing to 4 o'clock */_ln.set(s*Math.sin(a),Math.cos(a),0);_lw.set(0,PY,griff.root.position.z+s*FHZ).addScaledVector(_ln,PR+.012);griff.reach('l',_lw,{flat:_ln,k:3,v:.35})}/* standing: flat on the pipe at his own left, not across his body */
function stance(ph,tip){if(!griff||G.handsOff)return;const st=G.st||'stand',c=Math.cos(ph),low=Math.max(0,-c);
 G.lnA=0;/* pose fix: the old head back-off nudge built up over every rod (bent over the stinger his head is always near his hand) and pulled him off the handle; the stance spots keep his head clear */
 stanceBody(st,ph);freeHand(ph)}
/* within a rod only the lean and the sink change, slowly: standing, his knees give from 2 o'clock as the arc goes under; squatting he sits up
   to look down at it, then leans in from 4; the reach can add a little more lean (all of it standing) */
const SQH=.2;/* how far a half squat stands him up from the clip's full one */const KR=low=>Math.max(0,Math.min(1,(low-.66)/.3));/* the kneel's sink and sit-up: 4:25 to 5:30 */
function stanceBody(st,ph){const c=Math.cos(ph),low=Math.max(0,-c);
 griff.drop&&griff.drop(st==='stand'?STN.stand.drop*Math.max(0,Math.min(1.6,(.5-c)/.5)):st==='squat'&&c>0?-SQH*Math.min(1,c/.26):STN[st].drop*(st==='kneel'?KR(low):Math.min(1,low/.5)));/* squatting above 3 o'clock he's in a half squat, sinking to the full one by 3 (down on his heels at 2:30 his head was 15 cm over the joint and his hands under his hood) *//* kneeling he sinks from 4:25 to 5:30, with the lean: before that his left elbow needs the room */
 const e=STN[st],out=e.back&&!arcOn&&!G.nod&&!G.me?e.back:0;griff.lean&&griff.lean(out+e.lean+((e.lean2??e.lean)-e.lean)*(st==='kneel'?KR(low):Math.max(0,Math.min(1,(low-.5)/.37))));/* the clip is already bent over him; a negative lean sits him up to look down at the arc, easing to lean2 from 4 to 5 o'clock as it goes under */
 griff.autoMax&&griff.autoMax(st==='stand'?.45:AUTOM)}
/* the next rod's stance: he stands up if he's down, shuffles sideways to its spot, then settles into it (0.9 s) */
function goStance(){if(!griff||!G.nx||G.me)return;const nx=G.nx,sp=spotOf(nx,G.side),D=griff.drv;G.nxT=(G.nxT||0)+WDT;
 if(G.nxS===0){const far=Math.hypot(griff.root.position.x-sp.x,griff.root.position.z-sp.z)>.04,low=D&&D.mode!=='idle'&&nx!=='stand';freeHand();
  if(!far)G.nxS=3;else if(low){/* squat <-> kneel: he shifts over on his heels as he drops the knee, no standing up */G.nxG={x:griff.root.position.x,z:griff.root.position.z,ry:griff.root.rotation.y};G.nxS=4;G.nxT=0;griff.setMode(STN[nx].mode,STF);G.st=nx;if(nx==='kneel')cardboard(sp)}
  else{if(D&&D.mode!=='idle'){griff.setMode('idle',STF);if(G.st==='kneel')cardboard(null)}G.nxS=1;G.nxT=0}}
 if(G.nxS===4){const f=Math.min(1,G.nxT/STF),e=f*f*(3-2*f),g=G.nxG;griff.place(g.x+(sp.x-g.x)*e,g.z+(sp.z-g.z)*e,g.ry+Math.atan2(Math.sin(sp.ry-g.ry),Math.cos(sp.ry-g.ry))*e);if(f>=1){G.nx=null;freeHand()}return}
 if(G.nxS===1&&G.nxT>(D&&D.old&&D.old!=='idle'?STF:0)&&(!D||((D.lean||0)<.22&&Math.abs(D.drop||0)<.04)||G.nxT>1.5)){/* straightened up before he walks */griff.go([[sp.x,sp.z]],sp.ry,{strafe:true});G.nxS=2}
 if(G.nxS===2&&!griff.busy())G.nxS=3;
 if(G.nxS===3){G.st=nx;griff.setMode(STN[nx].mode,STF);if(nx==='kneel')cardboard(sp);G.nxS=5;G.nxT=0}
 if(G.nxS===5&&G.nxT>=STF){G.nx=null;freeHand()}}/* set: the strike can go */
/* the cardboard he kneels on: dropped flat under his right knee, picked up when he gets up off it */
let CB=null;function mkCB(){CB=new T.Mesh(new T.BoxGeometry(.42,.006,.34),new T.MeshStandardMaterial({color:0x9a7b55,roughness:1}));CB.visible=false;CB.receiveShadow=true;CB.userData.f=1;scene.add(CB)}
function cardboard(sp){if(!CB)return;if(!sp||!griff){CB.visible=false;if(griff)griff.kneelY=null;return}const r=griff.root;bodyAt(.14,.1,.003,CB.position);CB.rotation.set(0,r.rotation.y+.15,0);CB.userData.f=0;CB.visible=true;griff.kneelY=.006}
window.__CB=()=>CB&&CB.visible?CB.position.y+.003:null;
function poseChange(){if(G.me)return poseChangeMe();const s=sideSign();goStance();const md=griff&&griff.drv?griff.drv.mode:'idle',up=md==='idle';
 if(G.ph==='feather'){if(griff){if(up)bodyAt(.08,.18,.92,_h);else bodyAt(.3,.08,md==='kneel'?.5:.6,_h);/* low: in front of him, just right of centre, where a rod gets changed (out by his right knee his left arm reached across under his face to keep hold of that wrist) */if(md==='kneel')stanceBody('kneel',phAt(G.side,Math.min(1,G.u)));/* kneeling he stays down, sat back out from under (hood up) */else{griff.lean&&griff.lean(0);griff.drop&&griff.drop(0);griff.autoMax&&griff.autoMax(AUTOM)}}else _h.set(s*.52,.92,s*.1);/* he sits back, hood up, stinger down by his right hip on his own end of the joint while you feather */
  _d.set(0,1,0);_j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
 else{if(griff){bodyAt(up?.2:.32,up?.38:.3,up?1.02:md==='kneel'?.45:.6,_h);if(G.nx&&G.nxS<3){griff.lean&&griff.lean(.15);griff.drop&&griff.drop(0);griff.autoMax&&griff.autoMax(AUTOM)}else stanceBody(G.st||'stand',phAt(G.side,Math.min(1,G.u)))}else _h.set(s*.4,1.02,-s*.1)}/* stinger held at his chest for the next rod, in whatever stance he's in */
 _d.set(s*.35,-.3,s).normalize();_j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
const _sd=V(0,0,0),_w=V(0,0,0);
function stingDir(d){const s=sideSign();_w.set(s,0,-s*.75);if(G.me){if(chg()){const m=meSpot();_w.set(m.x-_j.x,1.0-_j.y,m.z-_j.z)}else if(_rp.lengthSq()>.5){_w.copy(_rp).multiplyScalar(.7).addScaledVector(_cb,.45);_w.y-=.25}else{_w.copy(cam.position).sub(_j);_w.y-=.3}}else if(griff){/* pose fix: the handle lies across his fist, square to the line from his shoulder (a hammer grip: his wrist straight, his arm
   with room to reach), its tail and the lead hanging down and away from his face; the jaws' grooves (straight, 45, 90, 135 deg) let the rod sit how the weld needs it */
  const S=griff.bones.upperarm_r.getWorldPosition(_tp),a=V(0,0,0).copy(_j).sub(S).normalize(),bh=V(S.x-_j.x,0,S.z-_j.z);if(bh.lengthSq()<1e-6)bh.set(s,0,0);bh.normalize();
  /* the tail back toward him and down (thumb up, wrist straight): reaching out level it hangs down, reaching down it points back at him */const pd=bh.multiplyScalar(.75).add(V(0,-.66,0));pd.addScaledVector(a,-pd.dot(a));if(pd.lengthSq()<1e-4)pd.set(0,0,-s);pd.normalize();
  _w.copy(pd)}
 _w.normalize();
 const a=d.angleTo(_w),k=a>1e-3?Math.min(1,(G.me?1.15:2.36)/a):0;/* your view keeps today's 66 deg; Griff's stinger uses the 135 deg groove when he needs it */_sd.copy(d).lerp(_w,k).normalize();return _sd}// up to ~66 degrees between the rod and the handle, the way pipeliners clamp it
const SMG={j:V(0,0,0),d:V(0,0,0),sd:V(0,0,0),on:false},STV=1.0,_tp=V(0,0,0);let WDT=.05;
function turnTo(a,b,k,mx){const an=a.angleTo(b);if(an<1e-5)return;const ax=_tp.crossVectors(a,b);if(ax.lengthSq()<1e-10){a.copy(b);return}a.applyAxisAngle(ax.normalize(),Math.min(an*k,mx))}
/* a bent rod (pose fix: for the bottom a pipeliner puts a bend in his rod): the last BENDL m to the tip still drags into the joint, the rest
   bends out toward his own side by G.bendA rad, so the stinger comes out from under the pipe where he can hold it */
const BENDL=.1,_d2=V(0,0,0),_z1=V(0,0,1);
function placeSting(tipP,d,len){const bent=!G.me&&(G.bendA||0)>.01&&len>BENDL+.02,b=bent?BENDL:0,bend=o=>bent?o.copy(d).applyAxisAngle(_z1,G.bendA*sideSign()):o.copy(d);
 bend(_d2);_j.copy(tipP).addScaledVector(d,b).addScaledVector(_d2,len-b);let sd=stingDir(_d2);
 if(G.me&&G.ph==='strike'&&HOOD<.8&&G.meH&&STING.visible&&_j.distanceTo(G.jaw)>.1){myHands(G.meH,G.meSd);return _j.copy(G.jaw)}/* your stinger goes from the hold to the joint once the hood's down, not a frame before (it jumped 50 cm in plain view) */
 if(!G.me&&griff){/* Griff's stinger: glides to each new spot at STV m/s at most and turns at 5 rad/s at most; under the arc it lags the rod by a millimetre or two */
  if(!SMG.on){SMG.j.copy(_j);SMG.d.copy(d);SMG.sd.copy(sd);SMG.on=true}else{const k=1-Math.exp(-WDT*16),dv=V(0,0,0).copy(_j).sub(SMG.j),l=dv.length(),mv=Math.min(l*k,(G.ph==='weld'?STV:G.ph==='switch'&&G.sw>=1&&G.sw<4?1.1:.45)*WDT);/* to the joint for the strike and between rods it moves slower */
   if(l>1e-6)SMG.j.addScaledVector(dv,mv/l);const tr=(G.ph==='weld'||G.ph==='strike'?5:G.ph==='switch'?4:3)*WDT;turnTo(SMG.d,d,k,tr);turnTo(SMG.sd,sd,k,tr);SMG.err=Math.max(0,l-mv)+.1*(SMG.d.angleTo(d)+SMG.sd.angleTo(sd))}
  _j.copy(SMG.j);d=SMG.d;sd=SMG.sd;bend(_d2);tipP=V(0,0,0).copy(_j).addScaledVector(_d2,b-len).addScaledVector(d,-b)}
 STING.position.copy(_j);STING.quaternion.setFromUnitVectors(Z1,sd);(G.tipD||(G.tipD=V(0,0,0))).copy(d);
 RODM.visible=len>.001&&STING.visible;if(RODM.visible){RODM.position.copy(tipP).addScaledVector(d,b);RODM.quaternion.setFromUnitVectors(Y1,_d2);RODM.scale.set(1,(len-b)/.355,1)}
 RODB.visible=bent&&RODM.visible;if(RODB.visible){RODB.position.copy(tipP);RODB.quaternion.setFromUnitVectors(Y1,d);RODB.scale.set(1,b,1)}
 _h.copy(_j).addScaledVector(sd,.13);G.jaw.copy(_j);if(G.me){myHands(_h,sd);(G.meH||(G.meH=V(0,0,0))).copy(_h);(G.meSd||(G.meSd=V(0,0,0))).copy(sd)}else if(griff)griff.reach('r',_h,{dir:_tp.copy(sd).negate(),v:G.ph==='weld'?1:G.ph==='switch'&&G.sw>=1&&G.sw<4?2:.7,tight:1});/* the handle across his palm, index side toward the jaws */return _j}
// ---------- input: taps on the stub / can / glove, circling on the crater, dragging the rod
const _p=V(0,0,0);
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
function near(e,v,r){const[x,y,ok]=scr(v);return ok&&Math.hypot(e.clientX-x,e.clientY-y)<r}
const CANM=()=>CAN.localToWorld(V(0,0,.21)),GLOVE=()=>griff?griff.bones.hand_r.getWorldPosition(V(0,0,0)):_j.clone();
const _ray=new THREE.Raycaster(),_pl=new THREE.Plane();
function fingerAt(e,depthPt){const ndc=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);_ray.setFromCamera(ndc,cam);
 cam.getWorldDirection(_n);_pl.setFromNormalAndCoplanarPoint(_n,depthPt);const o=V(0,0,0);return _ray.ray.intersectPlane(_pl,o)?o:depthPt.clone()}
const TOOL={body:true,crouch:true,get meCut(){return G.me?.17:.24}/* only your gloves and wrists in the close helper views (and forearms on the stinger) */,get fpBody(){return G.me&&(G.meK??1)>0},get fpK(){return G.meK??1},bodyAt(){return G.me&&(G.meK??1)<1?meSpot():null},/* meK: 1 behind the camera (welding), 0 at your spot by the hold (a rod change): glides between, .35 s */ptr(type,e){if(G.me)return;if(type==='lost'){G.pid=null;G.drag=false;return}const ph=G.ph,R=Math.max(56,innerWidth*.07);
 if(type==='down'){if(G.pid!=null)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;
  if(ph==='stub'||ph==='final'){if(G.stubOut&&!G.caught&&near(e,G.stubTip,R*1.2))catchStub()}
  else if(ph==='feather'){G.circ={a:null}}
  else if(ph==='rod'&&!G.handed){if(!G.held&&near(e,CANM(),R*1.2)){G.held=true;G.drag=true;G.hp=CANM()}else if(G.held&&near(e,GLOVE(),R*1.3))handRod();else if(G.held){G.drag=true}}
  return}
 if(e.pointerId!==G.pid)return;
 if(type==='move'){if(ph==='feather'){if(!G.circ)G.circ={a:null};circle(e.clientX,e.clientY)}// a thumb still down from the stub counts too
  if(ph==='rod'&&G.drag&&G.held)G.hp=fingerAt(e,GLOVE())}
 if(type==='up'){G.pid=null;if(ph==='rod'&&G.drag&&G.held){G.drag=false;if(near(e,GLOVE(),R*1.4))handRod();else G.hp=CANM()}G.circ=null}},// let go short of his glove: the rod goes back by the can, still yours to tap to his glove
 cam(dt,t){if(G.me)meCam(dt);else rootCam(dt,t)}};
// circling round the crater on screen: each full turn of your finger round it is one feather pass
function circle(x,y){const[cx,cy]=scr(G.crater);const a=Math.atan2(x-cx,cy-y),c=G.circ;if(Math.hypot(x-cx,y-cy)<10)return;
 if(c.a!=null){let d=a-c.a;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;if(Math.abs(d)<1.2){G.fa+=Math.abs(d);G.wob=(G.wob||0)+d}}c.a=a}
// ---------- the rod change, step by step
function stop(end){const s=sideSign(),ph=phAt(G.side,G.u),cr=onPipe(ph,PR+.001);G.crater=cr;G.stopT=G.t;G.stopPh=ph;G.stopSide=G.side;G.stopU=G.u;G.caught=false;G.stubOut=true;
 G.fa=0;G.handed=false;G.held=false;G.drag=false;G.cool=1;if(PASS.hump)hump(G.side,G.u);G.rodLen=.055;G.ph=end==='final'?'final':'stub';G.phT=0;
 if(!G.me&&end!=='final'&&G.u<1){G.nextMax=rnd(14,16);const n=rodStance(G.side,G.u,G.nextMax);G.nx=n;G.nxS=0;G.nxT=0}
 G.stubTip=V(0,0,0);tipSay(G.me?null:TOUCH?'Tap the hot stub to catch it':'Click the hot stub to catch it');arcOff()}
function catchStub(){G.caught=true;G.stubOut=false;G.fly={p:G.stubTip.clone(),f:0};G.rodLen=0;
 G.stubCaughtT=G.t-G.stopT;if(G.ph==='final'){G.phT=0;return}
 later(.45,()=>{if(G.ph!=='stub')return;if(!PASS.feather){G.feather=1;G.ph='rod';G.phT=0;if(!G.me)tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove');return}G.ph='feather';G.phT=0;G.fa=0;if(!G.me)tipSay(TOUCH?'Circle your finger round the stop to feather it':'Drag the mouse round the stop to feather it')},450)}
function featherDone(){const f=clamp(G.fa/(3*TAU),0,1);G.feather=f;G.ph='rod';G.phT=0;GR.visible=false;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);
 if(!G.me)tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove')}
function handRod(){if(G.handed)return;G.handed=true;G.held=false;G.drag=false;G.rodLen=.33;G.rodN++;G.rodT=0;G.rodMax=G.nextMax??rnd(14,16);G.nextMax=null;G.bend=G.bendA=!G.me?rodBend(G.nx||G.st||'stand',G.side,G.u,G.rodMax):0;/* the rod comes bent */tipSay(null);
 if(G.first){G.first=false;G.ph='strike';G.phT=0;return}
 const took=G.t-G.stopT,late=!G.me&&took>12/* Griff's own pace on your rods isn't counted against you */,f=G.feather??0,clock=clockOf(G.stopPh);G.stops.push({clock,feather:+f.toFixed(2),late,secs:+took.toFixed(1),ph:+G.stopPh.toFixed(3)});
 if(late)G.faults.push({clock,kind:'tie',why:'late'});else if(PASS.feather&&f<.67)G.faults.push({clock,kind:'tie',why:'feather'});
 if(G.me)PLAY.say(pick(["Griff: Rod's in. Give'r.","Griff: Loaded. Burn 'er in.","Griff: Hot one's in. Go."]),2);
 else if(late)PLAY.say(pick([`Griff: Took your time. That stop's gone cold at ${clock}.`,"Griff: Hurry up fuck. Stop's cold."]),3.5);
 else if(PASS.feather&&f<.67)PLAY.say(`Griff: You barely touched that stop at ${clock}. Feather it right next time.`,3.5);
 else PLAY.say(pick(["Griff: Good.","Griff: There we go.","Griff: Dialed."]),2);
 G.feather=null;
 if(G.side===1&&G.u>=1){if(G.clampOff||!PASS.clamp)toSide2();else{G.ph='clamp';G.phT=0;G.yell=0;PLAY.say(G.me?"Griff: That's half. I'll pull the clamp.":"Griff: That's half. Pull the clamp.",4)}}else{G.ph='strike';G.phT=0}}
function knockClamp(){if(G.clampOff)return;G.clampOff=true;G.clampAt=+overall().toFixed(2);clampAway(0);
 if(G.side===1&&G.u<1){const c=clockOf(phAt(1,G.u));G.faults.push({clock:c,kind:'crack',why:'clamp early'});PLAY.say("Griff: Not yet! I'm not halfway! You'll crack my root pulling that early!",4.5)}
 else{G.clampLate=+G.phT.toFixed(1);PLAY.say(G.phT>8?"Griff: About time. Hurry up fuck.":"Kurt: Clamp's off. Keep 'er lit.",3);later(.9,()=>{if(G.ph==='clamp')toSide2()})}}
function toSide2(){G.ph='switch';G.phT=0;G.swapped=false;G.sw=null;G.swC=null;PLAY.say("Griff: Other side.",2.5)}
/* ---------- the side change (pose fix step 5, Shad's Q6: no fade). Griff stands, walks a metre along the line from his end of the
   joint, climbs over the pipe there (right leg, sat across it a moment, left leg) and walks back to the far side of the joint; you go
   over at your own end carrying the rod can and the stub bucket. All in view, nothing jumps. */
const SWZ=1.0,SWX=.44,sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ss=(a,b,x)=>sm((x-a)/(b-a));
function swapSides(){G.swapped=true;G.side=2;G.u=0;G.rodT=0;setBead(1,1,0);G.ph2=true;
 if(G.me){const x=-.66,z=.6;return{x,z,ry:Math.atan2(-.12-x,-z)}}/* where griffHelp puts him on side 2 */
 G.nextMax=rnd(14,16);const n=rodStance(2,0,G.nextMax);G.st=n;G.nx=null;G.bend=rodBend(n,2,0,G.nextMax);return spotOf(n,2)}
/* your eyes over the pipe at z=zc: along your own side first and over at the far end (helping), or over at once and along the far side (welding) */
function swPath(A,B,zc,along){const sx=Math.sign(A.x)||1,y=A.y,xa=sx*Math.max(Math.abs(A.x)+(G.me?.3:0),.8),/* welder role: a step wide of Griff as you pass him (at .57 m his head filled half the screen) */xb=-sx*Math.max(Math.abs(B.x),.8),over=[V(sx*.42,y+.1,zc),V(0,y+.2,zc),V(-sx*.42,y+.1,zc)];
 const c=new T.CatmullRomCurve3(along?[A.clone(),V(xa,y,(A.z+zc)/2),V(xa,y,zc),...over,B.clone()]:[A.clone(),...over,V(xb,y,zc*.6+B.z*.4),V(xb,y,zc*.25+B.z*.75),B.clone()],false,'centripetal');c.L=c.getLength();return c}
function swCamFrame(cp,cl){const C=G.swC,u=C.u;cp.copy(C.p);
 const g=griff?griff.bones.spine_03.getWorldPosition(_tp):C.l1;/* Griff while he's ahead of you, the way you're going once he's behind you, then the joint from your new spot */
 _e.set(g.x-C.p.x,0,g.z-C.p.z).normalize();const ah=C.t>0?ss(-.17,.5,_e.dot(C.f)):1;_c.copy(C.p).addScaledVector(C.f,2);_c.y=.9;g.lerp(_c,1-ah);
 cl.copy(C.l0).lerp(g,ss(0,1,G.phT)).lerp(C.l1,ss(.65,1,u))}
function swMe(){/* your body under your eyes (no clamp off the pipe), out of sight while you're over the steel */const C=G.swC,f=C.f;S.x=C.p.x-f.x*.3;S.z=C.p.z-f.z*.3;S.yaw=Math.atan2(-f.x,-f.z);
 if(PLAY.me)PLAY.me.root.visible=!(G.swC&&G.swC.t>0&&G.swC.u<1)}
function swCarry(){/* the rod can and the stub bucket: picked up as you set off, carried low at your sides (below the view), set down on your new spot */
 const C=G.swC;if(!C)return;
 if(G.me){/* welding, they're Griff's (at his end): they go over while neither spot is on screen, or once you're there */if(!C.moved&&(C.u>=1||!inView(V(1.15,.15,-.55))&&!inView(V(-1.15,.15,.55))&&!inView(V(.03,PY+PR+.05,-.62))&&!inView(V(-.03,PY+PR+.05,.62))))C.moved=true;
  const s2=C.moved?-1:1;BUCKET.position.set(s2*1.15,0,-s2*.55);CAN.position.set(s2*.03,PY+PR+.046,-s2*.62);return}
 const f=C.f,rx=-f.z,rz=f.x,c=C.p,k1=ss(0,.8,C.t),k2=ss(C.T-1,C.T,C.t);
 const put=(o,p1,p2,side,y)=>{_a.set(c.x-f.x*.15+rx*side*.22,c.y-y,c.z-f.z*.15+rz*side*.22);if(k2>0)o.position.copy(_a).lerp(p2,k2);else o.position.copy(p1).lerp(_a,k1)};
 put(BUCKET,V(1.15,0,-.55),V(-1.15,0,.55),-1,1.15);put(CAN,V(.03,PY+PR+.046,-.62),V(-.03,PY+PR+.046,.62),1,.95)}
const _fr=new T.Frustum(),_pm=new T.Matrix4(),_sph=new T.Sphere();
function inView(p){cam.updateMatrixWorld();_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);_sph.set(p,.3);return _fr.intersectsSphere(_sph)}
function swSting(){/* Griff carries his stinger low in front of him, his elbow bent, the rod forward and up, clear of his legs and the steel */
 const r=griff.root,a=r.rotation.y,fx=Math.sin(a),fz=Math.cos(a);if(G.sw===0)bodyAt(.28,.3,r.position.y+1.0,_h);/* getting up off his knee: in front of his hip where he'll stand (from his low shoulder it pulled him forward under the pipe) */else{const S=griff.bones.upperarm_r.getWorldPosition(_tp),k=G.swUp||0,f=.12+.1*k,o=.14-.08*k;_h.set(S.x+fx*f-fz*o,S.y-.46+.2*k,S.z+fz*f+fx*o)}/* climbing over (k): held up in front of him, or it trailed across the top of the pipe behind him *//* at his side by his hip, the arm hanging near straight (in front of him, the elbow wandered in across his belly) *//* hung from his shoulder, not his feet: bent over to climb, a point fixed to his feet folded his arm back into his side */_d.set(-.8*fx,-.6,-.8*fz).normalize();
 _j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
function switchFrame(dt){const P=portrait();
 if(!griff){if(!G.swapped&&G.phT>.5)swapSides();if(G.phT>1){G.ph='strike';G.phT=0}return}
 const D=griff.drv,s=1;
 if(G.sw==null){G.sw=0;G.swT=0;G.swUp=0;G.swOff=0;G.gz=(G.me?1/* his helping spot over there is at that end */:Math.sign(griff.root.position.z)||1)*SWZ;if(!G.me)window.CREW_JOBS&&CREW_JOBS.side2&&CREW_JOBS.side2()/* helping, your new spot is where Kurt and Smitty stand: they step back to the other end (welding, that other end is yours: they stay put) */;
  griff.reach('l',null,{k:3});griff.lean&&griff.lean(0);griff.drop&&griff.drop(0);if(D.mode!=='idle')griff.setMode('idle',STF);G.swKn=G.st==='kneel';G.swX0=griff.root.position.x;if(G.swKn)cardboard(null);if(!G.me)G.st='stand';
  const A=G.me?V(P?1.05:.95,P?1.6:1.5,P?1.15:1.0):V(P?.7:.55,P?1.4:1.1,-(P?1.45:1.15)),B=G.me?V(-(P?1.05:.95),P?1.6:1.5,-(P?1.15:1.0)):V(-(P?.7:.55),P?1.4:1.1,P?1.45:1.15),zc=B.z+Math.sign(B.z)*.5;/* along your own side to the end your new spot's at, and over well past where he does (the view eases in behind the path and cut the corner past his back) */
  const curve=swPath(A,B,zc,true);G.swC={curve,t:0,u:0,T:curve.L/.9,p:A.clone(),f:V(0,0,1),l0:G.me?V(.32,.8,-.12):V(.12,PY+(P?-.05:.02),.02),l1:G.me?V(.32*-1,.8,.12):V(-.12,PY+(P?-.05:.02),-.02)}}
 G.swT+=dt;const C=G.swC;if(G.me?G.phT>.6:G.sw>=2)C.t+=dt;/* helping, you set off once he's climbing; welding, straight away */
 C.u=sm(Math.min(1,C.t/C.T));C.curve.getPointAt(C.u,C.p);{const tg=C.curve.getTangentAt(Math.min(.999,C.u),_c);tg.y=0;if(C.t>0&&tg.lengthSq()>1e-6)C.f.lerp(tg.normalize(),.2).normalize();else if(C.t<=0)C.f.set(C.l0.x-C.p.x,0,C.l0.z-C.p.z).normalize()}
 G.bendA=(G.bendA||0)+Math.max(-dt*1.2,Math.min(dt*1.2,(G.sw>=3?G.bend||0:0)-(G.bendA||0)));/* the rod's bend eases out for the carry (its side flips over there) and back in for the new side */
 if(G.sw===0&&G.swKn&&!griff.busy())griff.root.position.x=G.swX0+Math.sign(G.swX0)*.22*ss(0,1.2,G.swT);/* he pushes back off the pipe as he gets up: the kneel let go, his body came 17 cm in toward it at pipe height and the raised hood went into the steel */
 if(G.sw===0&&G.swKn)griff.lean((D.kw||0)>.25?STN.kneel.back:0);/* off his knee sat back, hood up and clear of the steel over him; upright once he's off it (straightened at once, he tipped forward still low and the hood dipped under the pipe) */
 if(G.sw===0&&(G.swT>STF+.15&&(D.lean||0)<.22&&Math.abs(D.lean||0)<.22&&Math.abs(D.drop||0)<.04&&(D.kw||0)<.1||G.swT>3)){griff.go([[s*SWX,G.gz]],G.gz>0?Math.PI:0);G.sw=1}/* side-on to the pipe, facing along it toward the joint */
 if(G.sw===1&&!griff.busy()){const e=D.ry-griff.root.rotation.y;if(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.06){griff.over({x0:s*SWX,x1:-s*SWX,z:G.gz,back:Math.sign(G.gz),T:3.6});G.sw=2}}
 if(G.sw===2&&!griff.overing()&&(G.swOff=(G.swOff||0)+dt)>.4){/* a moment on both feet, his hand back at his side, before he turns to walk */const sp=swapSides();G.swSp=sp;G.sw=3;griff.go([[sp.x,sp.z]],sp.ry)}
 if(G.sw===3&&!griff.busy()){G.sw=4;G.swT=0;if(G.me)griff.setMode('idle');else{const n=G.st;griff.setMode(STN[n].mode,STF);if(n==='kneel')cardboard(G.swSp)}}
 {const lk=G.sw<2?V(s*.2,PY+PR,G.gz):G.sw===2?V(-s*.6,.4,G.gz):V(0,PY,0);griff.lookAt(lk);griff.gazeAt&&griff.gazeAt(lk)}/* his eyes on where he's going (let go all at once, his head jumped back) */
 if(G.me){/* your stinger comes with you, low in your right hand, and is back in the hold for the new side as you get there */const f=C.f,cp=C.p;
  _h.set(.42,PY+.3,.12).lerp(_tp.set(cp.x+f.x*.3-f.z*.2,cp.y-.8,cp.z+f.z*.3+f.x*.2),ss(0,1.3,C.t)).lerp(_tp.set(-.42,PY+.3,-.12),ss(.75,1,C.u));const s2=1-2*ss(.3,.75,C.u);/* out of the hold to your side as you set off, into the new side's hold as you get there; its angle turns over on the way */_d.set(_h.x-s2*.52,_h.y-1.2,_h.z+s2*.3).normalize();_j.copy(_h).addScaledVector(_d,-.13);placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
 else if(G.sw>=4)poseChange();else{G.swUp=(G.swUp||0)+Math.max(-dt/.8,Math.min(dt/.8,(G.sw===2||G.sw===1&&!griff.busy()?1:0)-(G.swUp||0)));swSting()}
 swCarry();
 if(G.sw===4&&C.u>=1&&(G.me||G.swT>=STF)){if(!G.me)freeHand();else griffHelp(2);if(PLAY.me)PLAY.me.root.visible=true;G.swC=null;G.ph='strike';G.phT=0}}
// the end of what's built: an honest card in lineup.js's endCard style (same #endcard element and classes)
function upNext(){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const a=PLAY.job.amps||{},r=PLAY.job.root||{},st=r.stops||[],ties=(r.faults||[]).filter(f=>f.kind==='tie').length,fl=st.length?Math.round(100*st.reduce((s,x)=>s+(x.feather||0),0)/st.length):100;
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Root's in</div><div class="uiPanel">
  ${a.set!=null?`<div class="uiRow"><span>${PLAY.welder()?'Your amps':'Set Griff\'s amps'}</span><b>${a.set} A${a.off?` · wanted ${a.want}`:' · dialed'}</b></div>`:''}
  <div class="uiRow"><span>Rod changes</span><b>${st.length} · ${ties?ties+' cold tie-in'+(ties>1?'s':''):'all hot'} · feathered ${fl}%</b></div>
  <div class="uiRow"><span>Clamp off</span><b>${r.clampAt!=null?Math.round(r.clampAt*100)+'% of the root':'-'}${(r.faults||[]).some(f=>f.kind==='crack')?' · too early':''}</b></div>
  ${r.time!=null?`<div class="uiRow"><span>Root time</span><b>${Math.floor(r.time/60)}:${String(Math.round(r.time%60)).padStart(2,'0')}</b></div>`:''}
  <div style="margin-top:10px;color:#aab3c5;font-size:14px">Up next: grind the root before the hot pass catches you (4.5 inch grinder, 1/8 wheel, five minutes). That part's still being built.</div></div>
  <button id="endagain" class="uiB main">Play again</button><button id="endstay" class="uiB">Keep looking around</button></div>`;
 e.style.display='flex';e.querySelector('#endagain').onclick=()=>location.reload();e.querySelector('#endstay').onclick=()=>{e.style.display='none'}}
function finish(){if(PASS!==ROOTP){passEnd();return}G.ph='done';arcOff();tipSay(null);wbtn(null);const f=G.faults,ties=f.filter(x=>x.kind==='tie').map(x=>x.clock),cr=f.some(x=>x.kind==='crack'),hot=f.filter(x=>x.kind==='bt').map(x=>x.clock),cold=f.filter(x=>x.kind==='lof').map(x=>x.clock);
 const list=a=>[...new Set(a)].slice(0,3).map(c=>c+" o'clock").join(', ').replace(/, ([^,]*)$/,' and $1');
 let line;if(!f.length)line="Griff: Root's in. Fucking dialed. Now grind it.";
 else{const bits=[];if(ties.length)bits.push(`stops went cold at ${list(ties)}`);if(cr)bits.push('you pulled my clamp early');if(hot.length)bits.push(`too hot at ${list(hot)}`);if(cold.length)bits.push(`too cold at ${list(cold)}`);
  line=`Griff: Root's in. ${bits.join(', ').replace(/^./,c=>c.toUpperCase())}. X-ray'll tell us. Grind it.`}
 const r={stops:G.stops,clampAt:G.clampAt,clampLate:G.clampLate,faults:G.faults,time:Math.round(G.t),line};G.result=r;
 later(1.2,()=>{PLAY.job.root=r;leave();PLAY.say(r.line,7);later(7,()=>{if(!PLAY.job.rootgrind&&!(window.__RG&&__RG.live))upNext()})})}
// a later pass is done: its job gets the stops and faults (and decides what they mean)
function passEnd(){G.ph='done';arcOff();tipSay(null);wbtn(null);const P_=PASS,r={stops:G.stops,faults:G.faults,time:Math.round(G.t)};later(1.2,()=>{leave();if(P_.done)P_.done(r)})}
// Griff runs a later pass with you on rods (play/hotpass.js): cfg {name, beads:[side1,side2], glows:[..], rods (a side), heat, want (amps), done(result)}.
// The same rod changes as the root; no feathering, clamp or amps call unless cfg turns them on.
function runPass(cfg){PASS=Object.assign({feather:false,clamp:false,call:false,hump:false,heat:1,rods:2.5},cfg);griff=crewG();
 Object.assign(G,{ph:'rod',side:1,u:0,rodN:0,t:0,stopT:0,rodLen:0,first:true,held:false,grab:false,handed:false,stubOut:false,caught:false,want:cfg.want||(window.AMPS?AMPS.amps:130),
  stops:[],faults:[],rodFaults:{},clampOff:true,called:true,callDone:true,call:null,callAt:null,notice:null,cool:0,leaving:false,rodCalled:false,swapped:false,offT:0,fly:null,
  crater:null,stopSide:null,stopU:null,phT:0,waitR:4,feather:null,handsOff:false});
 for(const s of[1,2])setBead(s,0,0);PLAY.tool=TOOL;$('camb').style.display='none';G.me=PLAY.welder();if(G.me){meStart(1);return}helperTo('hands');griffTo(1,'idle');
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove (or click the can, then his glove)')}
function leave(){G.leaving=true;G.lt=0;GR.visible=HELD.visible=false;for(const m of[CAN])m.visible=true;cue.style.display='none'}
// ---------- the arc
let arcOn=false;function arcOff(){arcOn=false;CORE.visible=HAZE.visible=false;ARCL.intensity=0;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('arc_6010.mp3',false)}
function strike(){arcOn=true;G.flash=.25;shot('arc_strike.mp3',92,arcPoint(V()))}
// a one-off sound (the strike) through the site's mixer
const SB={};function shot(file,db,pos){const L=window.SITE_SOUND&&SITE_SOUND.live,c=L&&L.ctx;if(!c||c.state!=='running'||!L.master)return;
 if(!SB[file]){SB[file]='loading';fetch('parts/snd/'+file).then(r=>r.arrayBuffer()).then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>{SB[file]=b;shot(file,db,pos)}).catch(()=>{});return}
 if(SB[file]==='loading')return;const s=c.createBufferSource(),g=c.createGain(),p=c.createPanner();s.buffer=SB[file];g.gain.value=Math.pow(10,(db-100)/20);p.refDistance=1;
 if(p.positionX){p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z}s.connect(g);g.connect(p);p.connect(L.master);s.start()}
// ---------- the amps call: Griff wants it up or down 2; you turn it at the welder (the panel pops); he notices if you got it wrong
function ampsCall(ask){G.call={ask,t:0,n:(G.call?G.call.n:0)+1};PLAY.say(`Griff: ${ask>0?'Up':'Down'} ${Math.abs(ask)}!`,3);wbtn(`${ask>0?'Up':'Down'} ${Math.abs(ask)} at the welder`,()=>openCall())}
function openCall(){const c=G.call;if(!c||!window.AMPS)return;wbtn(null);G.want+=0;AMPS.open('call',{ask:c.ask},r=>{G.call=null;
 const over=Math.sign(r.turned)===Math.sign(r.asked)&&Math.abs(r.turned)>Math.abs(r.asked),short=!over&&r.turned!==r.asked;
 G.notice={t:rnd(3,5),over,short,turned:r.turned,asked:r.asked}})}
function noticed(){const n=G.notice;G.notice=null;if(!n)return;
 if(n.over){G.overs=(G.overs||0)+1;PLAY.say(`Griff: I said ${n.asked>0?'up':'down'} TWO. Not ${Math.abs(n.turned)}. Hurry up fuck, fix it.`,4.5);window.DYLAN&&DYLAN.strike('amps');
  if(G.calls<3){G.calls++;G.callAt=G.t+2.5;G.nextAsk=n.asked-n.turned>0?Math.min(4,n.asked-n.turned):Math.max(-4,n.asked-n.turned)}}
 else if(n.short){PLAY.say(`Griff: That's not ${Math.abs(n.asked)}. ${n.asked>0?'Up':'Down'} ${Math.abs(n.asked-n.turned)}, I said!`,3.5);if(G.calls<3){G.calls++;G.callAt=G.t+2;G.nextAsk=n.asked-n.turned}}
 else PLAY.say("Griff: That's it. Dialed.",2.5)}
// ---------- every frame
const _a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0),_e=V(0,0,0);
function step(dt,t){if(!built)return;WDT=dt||.05;griff=crewG();WT+=dt;for(let i=TM.length-1;i>=0;i--)if(WT>=TM[i][0]){const f=TM[i][1];TM.splice(i,1);f()}stepSparks(dt);stepClampOff(dt);hood(dt);griffHood(dt);if(CB&&CB.visible&&CB.userData.f<1){const f=CB.userData.f=Math.min(1,CB.userData.f+dt/.35);CB.position.y=.003+.42*(1-f*f);CB.rotation.x=.5*(1-f)}
 // Griff walks up to the joint once the amps are set; he waits there crouched until you come help
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'&&griff&&!G.walked){G.walked=true;const s=1;griff.setMode('idle');griff.go([[s*1.0,.5],[s*.6,s*.28]],-s*Math.PI/2);G.walkWait=true}
 if(G.walkWait&&griff&&!griff.busy()){G.walkWait=false;if(G.ph==='idle'){griff.setMode(STN[G.st||'stand'].mode);griff.lookAt(V(0,PY,0))}}
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'){CAN.visible=true;placeCan(1);G.nag=(G.nag??12)-dt;if(G.nag<=0&&!PLAY.tool){G.nag=28;PLAY.say(pick(["Griff: I'm hooded up and waiting. Get over here with a rod.","Griff: Rod can's on the pipe. Come hand me a rod."]),5)}}
 if(G.fly){G.fly.f+=dt/.55;const f=Math.min(1,G.fly.f),b=V(sideSign()*1.15,.2,-.55);STUB.visible=true;STUB.position.lerpVectors(G.fly.p,b,f);STUB.position.y+=Math.sin(f*Math.PI)*.18;STUB.rotation.set(f*9,f*4,0);if(f>=1){G.fly=null;STUB.visible=false}}
 if(G.cool>0){G.cool=Math.max(0,G.cool-dt/8)}
 if(G.ph==='idle'||G.ph==='done'&&!G.leaving){arcOff();if(G.ph==='done'&&PASS.beads[0].mesh.visible&&G.cool>0)setBead(G.side,1,0);return}
 if(G.leaving){G.lt+=dt;if(G.lt>.1){G.leaving=false;PLAY.tool=null;if(PLAY.me)PLAY.me.root.visible=true;/* left mid-crossing: your body was out of sight over the steel */$('camb').style.display='';STING.visible=RODM.visible=false;if(griff){griff.reach('r',null);griff.reach('l',null);griff.gazeAt&&griff.gazeAt(null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);griff.setMode('idle');griff.lookAt(null);griff.go([[1.15,.9]],2.5)}}return}
 G.t+=dt;G.phT=(G.phT||0)+dt;const s=sideSign();STING.visible=true;BUCKET.visible=true;BUCKET.position.set(s*1.15,0,-s*.55);placeCan(s);
 if(G.me)griffHelps(dt);else if(G.bot!=null)bot(dt);
 const ph=phAt(G.side,G.u);
 // ---- welding
 if(G.ph==='strike'&&G.nx&&griff&&!G.me){poseChange();G.phT=0}/* he strikes once he's set in the new stance */
 else if(G.ph==='strike'){G.bendA=G.bend||0;
  /* kneeling he's sat back out from under with his hood up: he nods it down there, then leans in to the joint; the strike waits for that */
  if(griff&&!G.me&&STN[G.st||'stand'].back&&griff.hood){if(!G.nod&&G.phT>.3&&!G.nx){G.nod=1;G.leanIn=true;griff.hood(0,{nod:1})}else G.leanIn=G.nod&&Math.abs(griff.drv.leanT-griff.drv.lean)>.06}/* the nod's own frame counts as leaning in: the lean's target only moves when the stance runs */else G.leanIn=false;poseWeld(arcPoint(_a),ph);if(griff&&!G.me){griff.lookAt(_a);griff.gazeAt&&griff.gazeAt(_a)}/* eyes on the joint before it lights */if(G.phT>.7&&(G.me||!griff||!griff.ready||(griff.ready('r')&&(SMG.err??0)<.004&&griff.drv.hands.r.s.distanceTo(griff.drv.hands.r.t)<.005&&(!griff.drv.hands.l.on||griff.drv.hands.l.w>.95&&griff.drv.hands.l.s&&griff.drv.hands.l.s.distanceTo(griff.drv.hands.l.t)<.02))||G.phT>(STN[G.st||'stand'].back&&!G.me?3.5:2.5))){/* he strikes once the rod's at the joint and he's set (kneeling the nod and the lean in come first: 3.5 s at most) */
  if(griff&&!G.me&&griff.hood&&((griff.hoodA??0)>.05||G.leanIn)){if(!G.nod){G.nod=1;griff.hood(0,{nod:1})}}/* a nod throws the hood down, then the rod touches */
  else{G.nod=0;strike();G.ph='weld';G.phT=0;const am=window.AMPS?AMPS.amps:G.want;if(G.rodN===1&&Math.abs(am-G.want)>2)later(1.5,()=>PLAY.say(G.me?`Griff: ${am}? That's ${am<G.want?'cold':'hot'} for a root, bud. Watch it.`:`Griff: That's not ${G.want}. ${am<G.want?'Freezing up':'Way too hot'}. Whatever, I'm running it.`,4))}}}
 else if(G.ph==='weld'){G.rodT+=dt;G.bendA=G.bend||0;if(G.me)G.rodLen=.055+.275*Math.max(0,1-G.rodT/G.rodMax);/* your rod burns down as you run it */G.u=Math.min(1,G.u+dt/(PASS.rods*ROD));const ap=arcPoint(_a);poseWeld(ap,phAt(G.side,G.u));/* this frame's clock, not last frame's */
  if(griff){griff.lookAt(ap);griff.gazeAt&&griff.gazeAt(ap)}
  if(!G.rodCalled&&G.rodT>G.rodMax-(G.me?3:5)&&G.u<.97){G.rodCalled=true;PLAY.say(pick(G.me?["Griff: Watch your rod.","Griff: Rod's getting short, bud."]:["Griff: Rod!","Griff: Rod, bud!","Griff: Gimme a rod!"]),2.5)}
  // amps: once a root he calls a change; wrong amps for a while on a rod is a fault at that clock
  if(!G.called){G.called=true;G.callU=rnd(.45,.75);G.callSide=Math.random()<.5?1:2}
  if(PASS.call&&!G.callDone&&G.side===G.callSide&&G.u>=G.callU&&!G.call&&G.rodT>2&&G.rodT<G.rodMax-7){G.callDone=true;G.calls=1;const ask=Math.random()<.5?2:-2;G.want+=ask;ampsCall(ask)}
  if(G.callAt!=null&&G.t>=G.callAt&&!G.call){G.callAt=null;const ask=G.nextAsk||2;G.nextAsk=null;ampsCall(ask)}
  if(G.call&&!(window.AMPS&&AMPS.on())){G.call.t+=dt;if(G.call.t>10&&!G.call.y1){G.call.y1=1;PLAY.say(`Griff: ${G.call.ask>0?'UP':'DOWN'} ${Math.abs(G.call.ask)}! Are you deaf?!`,3)}if(G.call.t>24){const a=G.call.ask;G.call=null;wbtn(null);G.faults.push({clock:clockOf(ph),kind:a>0?'lof':'bt',why:'amps call missed'});PLAY.say("Griff: Forget it. I'll run it like this.",3)}}
  if(G.notice&&!(window.AMPS&&AMPS.on())){G.notice.t-=dt;if(G.notice.t<=0)noticed()}
  const off=(window.AMPS?AMPS.amps:130)-G.want,key=G.side+':'+G.rodN;G.offT=Math.abs(off)>=3?(G.offT||0)+dt:0;
  if(G.offT>4&&!G.rodFaults[key]){G.rodFaults[key]=1;G.faults.push({clock:clockOf(ph),kind:off>0?'bt':'lof',why:`${off>0?'+':''}${off} A`});if(!G.call)PLAY.say(G.me?(off>0?"Griff: You're blowing through! Too hot, bud!":"Griff: She's freezing up on you! Too cold!"):off>0?"Griff: I'm blowing through! Too hot!":"Griff: It's freezing up! Too cold!",3)}
  // the clamp: the button comes up only when Griff calls for it at half (Shad 11 Dec: offered from a third of the way, every tap was "too early")
  if(!G.call)wbtn(null);
  if(G.u>=1){G.rodCalled=false;stop(G.side===2?'final':null)}else if(G.rodT>=G.rodMax){G.rodCalled=false;stop()}
  // the arc itself: light, core, haze, sparks, the hot tail, the sound
  if(arcOn){const k=(.75+.25*Math.sin(t*37)*Math.sin(t*13.1)+(Math.random()-.5)*.35)*(1+G.flash*4);G.flash=Math.max(0,G.flash-dt);_n.set(Math.sin(ph),Math.cos(ph),0);
   ARCL.position.copy(ap).addScaledVector(_n,.06);ARCL.intensity=(window.LOW_GFX?5:7)*k*Math.sqrt(PASS.heat);CORE.visible=HAZE.visible=true;CORE.position.copy(ap).addScaledVector(_n,.004);HAZE.position.copy(CORE.position);
   const hb=1+11*HOOD,hz=1+3*HOOD;/* through the hood the arc still burns white */CORE.scale.setScalar(.035+.025*k);CORE.material.color.setRGB(26*k*hb,26*k*hb,32*k*hb);HAZE.scale.setScalar(.3+.2*k);HAZE.material.color.setRGB(1.6*k*hz,2*k*hz,3.2*k*hz);
   if(Math.random()<.7*Math.min(1.4,PASS.heat))emit(ap,_e.copy(_n).multiplyScalar(.6).add(_c.set(0,-.4,-.25)),.7,2.2*Math.sqrt(PASS.heat),Math.round((1+(Math.random()*3|0))*PASS.heat));
   if(griff&&griff.lens)griff.lens.emissiveIntensity=.35*k;
   window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('arc_6010.mp3',true,1,94,ap);engine(true)}
  setBead(G.side,G.u,1+6*HOOD)}/* through your hood the hot tail is about all you see */
 else{if(griff&&griff.lens)griff.lens.emissiveIntensity=0;engine(false)}
 if(G.side===2&&G.ph!=='switch')setBead(1,1,0);
 // ---- a stop: catch the stub, feather the crater, hand a rod
 if(G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod'||G.ph==='clamp'){
  setBead(G.stopSide||G.side,G.stopU??G.u,G.cool*.8);
  poseChange();
  if(G.stubOut)G.stubTip.copy(RODM.position);
  if(griff&&!G.me){griff.lookAt(G.ph==='feather'?G.crater:cam.position);griff.gazeAt&&griff.gazeAt(G.ph==='feather'?G.crater:cam.position);if(G.ph==='feather'!==!!G.handsOff){G.handsOff=G.ph==='feather';freeHand()}}// he sits back while you feather; his free hand stays where it was
  CRATER.visible=G.cool>.02&&!!G.crater;if(CRATER.visible){CRATER.position.copy(G.crater);CRATER.material.color.setRGB(3*G.cool,1.1*G.cool*G.cool,.2*G.cool);CRATER.scale.setScalar(.03+.02*G.cool)}
  if((G.ph==='stub'||G.ph==='final')&&!G.caught){if(G.phT>7){if(!G.me)PLAY.say("Griff: I'll knock my own stub out then.",2.5);catchStub()}}
  if(G.ph==='final'&&G.caught&&G.phT>.8&&!G.fly)finish();
  if(G.ph==='feather'){if(!G.me||GH.grind)stepFeather(dt,t);else GR.visible=false}
  if(G.ph==='rod'&&G.me){/* Griff's carrying it: griffHelps */}
  else if(G.ph==='rod'){if(G.held){HELD.visible=true;const gl=GLOVE();if(!G.drag&&G.hp)G.hp.lerp(gl,0);_a.copy(G.hp||CANM());_b.copy(gl).sub(_a);const L=_b.length();if(L>1e-4)_b.multiplyScalar(1/L);
    HELD.position.copy(_a).addScaledVector(_b,-.3);HELD.quaternion.setFromUnitVectors(Y1,_b);handTo(_a)}else HELD.visible=false;
   G.waitR=(G.waitR??4)-dt;if(G.waitR<=0&&!G.first){G.waitR=4.5;PLAY.say(pick(["Griff: ROD!","Griff: Rod. Now.","Griff: I'm standing here with a stub, bud!"]),2)}}
  else if(!G.me)HELD.visible=false}
 else{CRATER.visible=false;HELD.visible=false;G.waitR=4}
 if(G.ph==='rod'&&G.handed)HELD.visible=false;
 // ---- the clamp, then Griff goes round to the far side
 if(G.ph==='clamp'&&G.me)poseChange();
 else if(G.ph==='clamp'){poseChange();if(!G.clampOff)wbtn('Knock the clamp off',knockClamp);else wbtn(null);if(G.phT-G.yell>7){G.yell=G.phT;PLAY.say(pick(["Griff: CLAMP! Get it off, I'm waiting!","Griff: Pull the clamp! Hurry up fuck!"]),3)}}
 if(G.me)G.meK=(G.meK??1)+Math.max(-dt/.35,Math.min(dt/.35,(chg()||G.ph==='switch'?0:1)-(G.meK??1)));/* changing sides you stand by the hold, as for a rod (hidden while you walk round) */if(G.ph==='switch'){wbtn(null);fade.style.opacity=0;switchFrame(dt)}
 // ---- cues on screen
 if(G.ph!=='weld'&&G.ph!=='clamp')wbtn(null);
 stepCue(t)}
function handTo(p){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,p);P.root.updateMatrixWorld(true)}
function engine(on){const L=window.SITE_SOUND&&SITE_SOUND.live,n=L&&L.nodes&&L.nodes.welder;if(!n||!L.ctx)return;n.s.playbackRate.setTargetAtTime(on?1:.72,L.ctx.currentTime,on?.25:.6)}
function placeCan(s){CAN.position.set(s*.03,PY+PR+.046,-s*.62);CAN.rotation.set(0,0,0);CAN.visible=true}
// feathering: the grinder's thin wheel rides the groove on the stop, rocking a little with your finger
function stepFeather(dt,t){const ph=G.stopPh,s=sideSign();GR.visible=true;
 const rock=Math.sin(G.fa*1.0)*.012,phr=ph+rock/PR;_n.set(Math.sin(phr),Math.cos(phr),0);const dc=onPipe(phr,PR-.004+(GR.userData.discR||.06),_a);
 const ax=_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s*.5).addScaledVector(_n,.85).normalize().clone(),ay=G.me&&griff?(()=>{const g=V(griff.root.position.x-G.crater.x,0,griff.root.position.z-G.crater.z),a=_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s*.5).addScaledVector(_n,.85).normalize();return g.addScaledVector(a,-a.dot(g)).normalize()})():V(0,0,-1)/* toward whoever holds it: you, or Griff feathering your stop */,az=V().crossVectors(ax,ay);GR.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax,ay,az));GR.position.set(0,0,0);GR.updateMatrixWorld(true);
 const off=GR.localToWorld(V(0,-.072,0));GR.position.copy(dc).sub(off);GR.updateMatrixWorld(true);
 const spin=G.pid!=null||G.bot!=null||(G.me&&GH.grind);if(GR.userData.disc)GR.userData.disc.rotation.y+=dt*(spin?60:4);
 if(spin){emit(G.crater,_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s).add(_c.set(0,-.3,-.35)),.35,4,Math.round(dt*500));G.cool=Math.max(G.cool,.35)}
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',spin,1.06,spin?94:86,G.crater);
 // your hands on the grinder
 const P=PLAY.me,F=PLAY.bodyFx;if(G.me&&griff&&GR.userData.grips){const u=GR.userData;griff.reach('r',GR.localToWorld(u.grips.rear.c.clone()));griff.reach('l',GR.localToWorld((u.grips.side||u.grips.rear).c.clone()))}
 else if(P&&F&&GR.userData.grips){const u=GR.userData,B=P.bones,gr=GR.localToWorld(u.grips.rear.c.clone()),gl=u.grips.side?GR.localToWorld(u.grips.side.c.clone()):gr;
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,gr);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,gl);P.root.updateMatrixWorld(true)}
 const n=Math.min(3,Math.floor(G.fa/TAU));if(!G.me)tipSay((TOUCH?'Circle your finger round the stop':'Drag the mouse round the stop')+` · ${n} of 3`);
 if(G.fa>=3*TAU)featherDone();else if(G.phT>8.5){if(!G.me)PLAY.say("Griff: Leave it! Gimme a rod!",2.5);featherDone()}}
// the camera: beside Griff watching the arc, or down on your hands for the helper moments
const _cp=V(0,0,0),_cl=V(0,0,0),_cq=new THREE.Quaternion(),LO=new THREE.PerspectiveCamera();
function fit(pts,back,fov,m=1.08,near=.32){const c=V(0,0,0);for(const p of pts)c.add(p);c.multiplyScalar(1/pts.length);let r=.05;for(const p of pts)r=Math.max(r,p.distanceTo(c));
 const asp=innerWidth/innerHeight,vh=fov*Math.PI/180,hh=2*Math.atan(Math.tan(vh/2)*asp),d=r/Math.sin(Math.min(vh,hh)/2)*m;_cp.copy(c).addScaledVector(back,Math.max(near,d));_cl.copy(c)}
// the helper moments: look from the first of these directions whose sight lines to the stub, glove and can clear Griff's head and body
// (he works both sides of the joint, so no one direction always does: audit hiccup 2026-12-11, his hood hid the stub). Chosen once per
// moment so the view doesn't hop about.
const FDIRS=[[.7,.4,.8,0],[.5,.75,.6,0],[.9,.25,.45,.2],[.3,.9,.35,-.2]];/* feather views: out from the pipe, up, toward your end, sideways */
const DIRS=[[.45,.62,-.7],[.12,.8,-.6],[.7,.38,-.62],[-.3,.66,-.7],[0,1,-.12]]/* Shad 11 Dec: the old first pick looked from behind Griff, through his arms */,_o1=V(0,0,0),_o2=V(0,0,0);
function blocked(eye,pts){if(!griff||!griff.bones)return false;const B=griff.bones,ob=[[B.Head,.16],[B.spine_03,.24],[B.pelvis,.22],[B.upperarm_r,.09],[B.lowerarm_r,.08],[B.upperarm_l,.09],[B.lowerarm_l,.08],[B.hand_l,.08]];
 for(const[b,r]of ob){if(b&&b.getWorldPosition(_o1).distanceTo(eye)<r+.12)return true}/* the camera itself inside him */
 for(const q of pts)for(const[b,r]of ob){if(!b)continue;b.getWorldPosition(_o1);const d=_o2.copy(q).sub(eye),L=d.length();if(L<1e-4)continue;d.multiplyScalar(1/L);
  const k=Math.max(0,Math.min(L,_o1.clone().sub(eye).dot(d)));if(_o1.distanceTo(eye.clone().addScaledVector(d,k))<r&&k<L-.05)return true}return false}
function clearDir(pts,s,P,zs=1){const key=G.ph+':'+G.rodN+':'+G.side+':'+zs;if(G.dirKey===key&&G.dirPick)return G.dirPick;/* zs -1: from your side of the joint (you're the welder) */
 let pick=DIRS[0];for(const D of DIRS){_e.set(s*D[0],D[1],zs*s*D[2]).normalize();fit(pts,_e,P?70:50,P?1.45:1.2,P?.62:.45);if(!blocked(_cp.clone(),pts)){pick=D;break}}
 G.dirKey=key;G.dirPick=pick;G.cut=true;return pick}
function rootCam(dt,t){const s=sideSign(),P=portrait();let fov=P?72:50,hands=false;
 if(G.ph==='feather'&&G.crater){hands=true;fov=P?50:38;_n.set(Math.sin(G.stopPh),Math.cos(G.stopPh),0);const D=P?1.05:.9/* back far enough that your forearms stay low in the view */,k0=G.side+':'+G.rodN+':'+G.stopU,key=k0+(G.phT>.8?':up':'');
  if(G.fKey!==key){G.cut=!G.fKey||!G.fKey.startsWith(k0);G.fKey=key;const was=G.fDir;G.fDir=null;/* picked again once Griff has stood up *//* Shad 11 Dec: the camera sat inside Griff's arm; now it looks at the stop from your end of the joint */
   for(const[a,b,c,x]of FDIRS){_e.copy(_n).multiplyScalar(a).add(_c.set(s*x,b,-s*c)).normalize();const eye=G.crater.clone().addScaledVector(_e,D);eye.y=Math.max(eye.y,.26);
    if(!blocked(eye,[G.crater])){G.fDir=_e.clone();break}}
   if(!G.fDir)G.fDir=was||_e.copy(_n).multiplyScalar(.7).add(_c.set(0,.4,-s*.8)).normalize().clone()}
  _cl.copy(G.crater);_cp.copy(G.crater).addScaledVector(G.fDir,D);_cp.y=Math.max(_cp.y,.26)}
 else if(G.ph==='stub'||G.ph==='final'||G.ph==='rod'){hands=true;fov=P?70:50;const pts=[GLOVE(),RODM.visible?RODM.position.clone():_j.clone()];if(G.ph==='rod')pts.push(CANM());const B=G.camB||clearDir(pts,s,P);fit(pts,_e.set(s*B[0],B[1],s*B[2]).normalize(),fov,G.camM||(P?1.45:1.2),G.camN||(P?.62:.45))}// from across the joint and above: the stub, can and glove show against the snow, clear of Griff's arm (audit finding 16)
 else if(G.ph==='switch'&&G.swC)swCamFrame(_cp,_cl);
 else{_cp.set(s*(P?.7:.55),P?1.4:1.1,-s*(P?1.45:1.15));/* the same view on both sides: side 2 is side 1 turned half round the joint */_cl.set(s*.12,PY+(P?-.05:.02),s*.02);if(G.ph==='weld')_cl.lerp(arcPoint(_a),.3)}
 if(_cp.y<.22)_cp.y=.22;
 const k=1-Math.exp(-dt*(G.cut?30:3.2));G.cut=false;cam.position.lerp(_cp,k);LO.position.copy(cam.position);LO.lookAt(_cl);cam.quaternion.slerp(LO.quaternion,k);
 if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 G.handsV=hands;if(G.ph==='switch'&&G.swC)swMe();else helperAt(_cp,_cl);S.headHidden=true;TOOL.crouch=true}
// ---------- you on the stinger (PLAY.role 'welder', Shad 11 Dec: "you can pick if you want to be a welder or the welder helper").
// You stand where Griff stood; he works your rod changes from across the joint: knocks the stub out, feathers the stop, hands you a
// rod butt first, pulls the clamp at half. One welder's-eye view per rod, picked at the stop, so it holds still while the arc's on.
let HOOD=0,hoodEl=null;const GH={a:null,t:0,t2:0,ts:0,grind:false,got:false,sat:false,at:false};
const _f=V(0,0,0),_rt=V(0,0,0),_u2=V(0,0,0),_lh=V(0,0,0),_gs=V(0,0,0);
function meStart(side){G.callDone=true;G.called=true;G.wvK=null;G.wv=null;G.cut=true;GH.a=null;GH.grind=false;GH.got=false;
 if(griff){griff.reach('r',null);griff.reach('l',null);griff.gazeAt&&griff.gazeAt(null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0)}griffHelp(side,true);tipSay(null)}
// where Griff waits while you run a rod: across the joint from you, a step back, watching your arc
function griffHelp(side,jump){if(!griff)return;const s=side===1?1:-1,x=s*.66,z=-s*.6,ry=Math.atan2(s*.12-x,-z);if(jump)griff.place(x,z,ry);else gGo(x,z,ry);griff.setMode('idle')}
function gGo(x,z,ry){const p=griff.root.position;if(Math.hypot(p.x-x,p.z-z)>.05)griff.go([[x,z]],ry);else griff.drv.ry=ry}
const gAt=()=>griff&&!griff.busy();
// a rod change: you hold the stinger out over your end of the joint, hood up, the stub pointing across at Griff; he takes the stub and
// hands you a rod from across the joint, and feathers the stop from a step along the pipe (clear of your view of it)
const chg=()=>G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod'||G.ph==='clamp';
function holdPt(out){const s=sideSign();return out.set(s*.42,PY+.3,s*.12)}
function meSpot(){const s=G.ph==='switch'&&!G.swapped&&G.swC&&G.swC.t>0?-sideSign():sideSign(),x=s*.5,z=s*.6;/* changing sides: once you've set off, your spot's on the side you're going to (you get there before Griff's over and the sides swap) */return{x,z,yaw:Math.atan2(s*.42-x,s*.12-z)}}
function gHandSpot(){const s=sideSign();return[s*.52,-s*.3]}
function gGrindSpot(){const c=G.crater,s=sideSign(),lo=c.y<PY-.08;return[s*Math.max(lo?.48:.36,s*c.x+(lo?.36:.25)),-s*(c.y>PY+.02?.5:.62)]}/* a high stop: the grinder's motor sticks up, he stands bent over it; low, he gets down on his hunkers *//* in line with the grinder, which points back at him along the pipe */
function gCanSpot(){const s=sideSign();return[s*.32,-s*.8]}
const canTop=()=>CAN.position.clone().add(_gs.set(0,.045,0));
function poseChangeMe(){const s=sideSign();holdPt(_h);_d.set(_h.x-s*.52,_h.y-1.2,_h.z+s*.3).normalize();/* tip -> jaw: from Griff's chest toward you */
 _j.copy(_h).addScaledVector(_d,-.13);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
// your rod in the hood view: square to the way you're running on screen (to the right or below the joint), a little drag, so the
// stinger and your gloves sit beside the joint, never over the arc or the stretch ahead of it
const _rp=V(0,0,0),_cb=V(0,0,0);
function meRodDir(out){const v=G.wv;_f.copy(v.l).sub(v.p).normalize();_rt.crossVectors(_f,Y1).normalize();_u2.crossVectors(_rt,_f);
 _rp.crossVectors(_tv,_f).normalize();if(_rp.dot(_rt)-_rp.dot(_u2)<0)_rp.negate();_cb.copy(_f).negate();
 return out.copy(_n).multiplyScalar(.55).addScaledVector(_rp,.8).addScaledVector(_tv,.15).normalize()}
// your glove on the stinger handle
function myHands(h,sd){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;
 if(F.gripHand&&sd){/* step 6: your glove grips the handle the way Griff's does: the palm on it, fingers round it, the rod side toward the jaws, the wrist within its limit, the elbow down */
  const K=_mk.copy(sd).negate().normalize(),ref=_mr.copy(h).sub(F.wp(B.upperarm_r)).normalize(),g=F.gripFrame('r',K,ref);
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,_mt.copy(h).addScaledVector(g.F,-F.GRIP_F).addScaledVector(g.N,-F.GRIP_N));F.gripHand(P,'r',K,ref,null)}
 else F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,h);P.root.updateMatrixWorld(true)}
const _mk=V(0,0,0),_mr=V(0,0,0),_mt=V(0,0,0);/* one-handed: your left can't reach that far out without crossing your eyes */
function griffHelps(dt){if(!griff)return;const ph=G.ph,s=sideSign();GH.t+=dt;const to=a=>GH.a!==a&&(GH.a=a,GH.t=0,true);
 if(ph==='strike'||ph==='weld'){if(to('watch')){GH.grind=false;GH.got=false;griff.reach('r',null);griff.reach('l',null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);griffHelp(G.side)}
  const ap=arcPoint(_a);griff.lookAt(ap);griff.gazeAt&&griff.gazeAt(ap);return}
 if((ph==='stub'||ph==='final')&&G.stubOut&&!G.caught){if(to('stub')){const[x,z]=gHandSpot();holdPt(_gs);gGo(x,z,Math.atan2(_gs.x-x,_gs.z-z));griff.setMode('idle')}/* he steps up to your stinger */
  griff.lookAt(G.stubTip);griff.gazeAt&&griff.gazeAt(G.stubTip);if(gAt()&&GH.t>.3){griff.reach('r',G.stubTip);if(GH.t>1.0){griff.reach('r',null);catchStub()}}return}
 if(ph==='feather'){if(to('feather')){GH.grind=false;GH.sat=false;const[x,z]=gGrindSpot();gGo(x,z,Math.atan2(G.crater.x-x,G.crater.z-z));griff.setMode('idle');griff.reach('r',null);griff.reach('l',null)}
  griff.lookAt(G.crater);griff.gazeAt&&griff.gazeAt(G.crater);
  if(!GH.sat&&gAt()&&GH.t>.3){GH.sat=true;GH.ts=GH.t;const hi=G.crater.y>PY+.02,lo=G.crater.y<PY-.08;griff.setMode(hi?'idle':'crouch');griff.drop&&griff.drop(0);griff.lean&&griff.lean(hi?.35:lo?0:.15)}/* down on his hunkers once he's there, not on the way */
  if(GH.sat&&!GH.grind&&GH.t-GH.ts>.5)GH.grind=true;
  if(GH.grind)G.fa+=TAU*1.5*dt;return}
 if(ph==='rod'&&!G.handed){const c=canTop(),jw=G.jaw;
  if(to('rod')){GH.grind=false;GH.got=false;GH.at=false;GH.went=false;griff.reach('l',null);griff.reach('r',null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);griff.setMode('idle')}
  if(!GH.went){if(GH.t<.45)return;GH.went=true;const[x,z]=gCanSpot();gGo(x,z,Math.atan2(c.x-x,c.z-z))}/* up off his hunkers first, then walk (walking half-crouched put his feet in the snow) */
  if(!GH.got){griff.lookAt(c);griff.gazeAt&&griff.gazeAt(c);if(gAt()&&GH.t>.3){if(!GH.at){GH.at=true;GH.ts=GH.t;griff.lean&&griff.lean(.2)}griff.reach('r',c);
    if(GH.t-GH.ts>.55){GH.got=true;GH.at=false;GH.t2=0;griff.lean&&griff.lean(0);const[x,z]=gHandSpot();holdPt(_gs);gGo(x,z,Math.atan2(_gs.x-x,_gs.z-z))}}return}/* a rod out of the can */
  const hp=griff.bones.hand_r.getWorldPosition(_a);HELD.visible=true;_b.copy(jw).sub(hp);const L=_b.length();if(L>1e-4)_b.multiplyScalar(1/L);/* butt first: the rod's butt end leads to your stinger */
  HELD.position.copy(hp).addScaledVector(_b,-.3);HELD.quaternion.setFromUnitVectors(Y1,_b);griff.lookAt(jw);griff.gazeAt&&griff.gazeAt(jw);
  if(!gAt()){griff.reach('r',null);return}griff.reach('r',jw);GH.t2+=dt;
  if(GH.t2>.7){HELD.visible=false;griff.reach('r',null);handRod()}return}
 if(ph==='clamp'&&!G.clampOff){if(to('clamp')){gGo(s*.5,-s*.24,Math.atan2(-s*.5,s*.24));griff.setMode('idle')}
  _gs.set(s*.1,PY+PR+.09,-s*.08);griff.lookAt(_gs);griff.gazeAt&&griff.gazeAt(_gs);if(gAt()&&GH.t>.4){griff.reach('l',_gs);if(GH.t>1.6){griff.reach('l',null);knockClamp()}}}}
// the welder's-eye view for a rod: the stretch it'll run (from the crater on, about a rod and a bit) framed from your side of the joint
function weldView(side,u0){const s=side===1?1:-1,P=portrait(),fov=P?64:46,u1=Math.min(1,u0+.5),ua=Math.max(0,u1-.5),pts=[];
 for(let i=0;i<=6;i++)pts.push(onPipe(phAt(side,ua+(u1-ua)*i/6),PR+.003));
 const pm=phAt(side,(ua+u1)/2);_n.set(Math.sin(pm),Math.cos(pm),0);_e.copy(_n).multiplyScalar(.8).add(_c.set(0,.22,s*.62)).normalize();
 fit(pts,_e,fov,P?1.12:1.18,.28);if(_cp.y<.3)_cp.y=.3;return{p:_cp.clone(),l:_cl.clone(),fov}}
function meCam(dt){const s=sideSign(),P=portrait(),c=chg();
 if(!c&&G.ph!=='weld'){const k=G.side*10+G.u;if(G.wvK!==k){G.wvK=k;G.wv=weldView(G.side,Math.min(G.u,.9))}}if(!G.wv)G.wv=weldView(G.side,Math.min(G.u,.9));
 let fov=G.wv.fov,rate=3.2;_cp.copy(G.wv.p);_cl.copy(G.wv.l);
 if(c){fov=P?66:48;_cp.set(s*(P?1.05:.95),P?1.6:1.5,s*(P?1.15:1.0));_cl.set(s*.32,.8,-s*.12)}/* hood up for the change: one steady view from where you stand, your stinger, Griff and the stop all in it */
 if(G.ph==='switch'&&G.swC){fov=P?66:48;swCamFrame(_cp,_cl)}
 if(_cp.y<.26)_cp.y=.26;
 const k=1-Math.exp(-dt*(G.cut?30:rate));G.cut=false;cam.position.lerp(_cp,k);LO.position.copy(cam.position);LO.lookAt(_cl);cam.quaternion.slerp(LO.quaternion,k);
 if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 if(G.ph==='switch'&&G.swC)swMe();else helperAt(cam.position,_cl);S.headHidden=true;TOOL.crouch=true}
// Griff's hood (Shad's Q5): up whenever the arc's off, a nod drops it just before he strikes (the strike phase), back up half a second
// after the arc breaks (he looks at the crater first). In the welder role he's the helper: hood up
function griffHood(dt){if(!griff||!griff.hood)return;if(G.me||G.ph==='idle'||G.ph==='done'||G.leaving){G.nod=0;griff.hood(1);return}
 if(G.ph!=='strike')G.nod=0;/* a nod left over from a strike that never happened can't hold the next one up */
 if(arcOn){G.gOff=0;griff.hood(0);return}G.gOff=(G.gOff??9)+dt;if(G.ph==='strike'&&G.nod)return;
 const bk=STN[G.st||'stand'].back;if(bk?G.gOff>.25&&Math.abs(griff.drv.leanT-griff.drv.lean)<.25:G.gOff>.45)griff.hood(1)}/* kneeling: once he's sat back out from under */
// the hood: down as you strike (the screen drops to a dark green lens; the arc, the puddle and the hot bead still burn through), up a second after the arc breaks
function hood(dt){const down=G.me&&G.ph!=='idle'&&G.ph!=='done'&&!G.leaving&&(arcOn||G.ph==='strike');G.hoodT=down?0:(G.hoodT??9)+dt;const ht=G.hoodT<1?1:0;
 HOOD+=(ht-HOOD)*(1-Math.exp(-dt*(ht?18:7)));if(HOOD<.003)HOOD=0;if(HOOD&&typeof fin!=='undefined'&&fin)fin.uniforms.exp.value*=1-.95*HOOD;
 if(hoodEl){const o=HOOD?HOOD.toFixed(3):'0';if(hoodEl._o!==o){hoodEl._o=o;hoodEl.style.opacity=o}}}
// the ring on what to tap, the hint at the top, the action button
function stepCue(t){let v=null;if(G.me){cue.style.display='none';return}
 if((G.ph==='stub'||G.ph==='final')&&G.stubOut&&G.phT>.4)v=G.stubTip;
 else if(G.ph==='feather')v=G.crater;
 else if(G.ph==='rod'&&!G.handed)v=G.held?GLOVE():CANM();
 if(v&&!(window.AMPS&&AMPS.on())){const[x,y,ok]=scr(v);cue.style.display=ok?'block':'none';cue.style.left=x+'px';cue.style.top=y+'px';const sc=G.ph==='feather'?2.2:1+.12*Math.sin(t*6);cue.style.transform=`scale(${sc})`;
  cue.style.borderColor=G.ph==='feather'?'rgba(255,177,59,.9)':'#4ee27a'}else cue.style.display='none'}
function tipSay(s){if(!tip)return;if(!s){tip.style.display='none';return}tip.style.display='block';if(tip._t!==s){tip._t=s;tip.textContent=s}}
let wbFn=null;function wbtn(label,fn){if(!wb)return;if(!label||(window.AMPS&&AMPS.on())){wb.style.display='none';wbFn=null;return}wb.style.display='block';wbFn=fn;if(wb.textContent!==label)wb.textContent=label}
const pick=a=>a[Math.floor(Math.random()*a.length)];
let WT=0;const TM=[],later=(s,fn)=>TM.push([WT+s,fn]);// game-time timers (the tests step the world faster than real time)
addEventListener('DOMContentLoaded',()=>{
 const css=document.createElement('style');css.textContent=`
#wbtn{position:fixed;z-index:4;display:none;right:max(22px,calc(env(safe-area-inset-right) + 14px));bottom:max(40px,calc(env(safe-area-inset-bottom) + 30px));padding:14px 20px;min-height:50px;border:0;border-radius:14px;
 background:linear-gradient(180deg,#ffb13b,#ff7a12);color:#170800;font:900 19px "Avenir Next Condensed","Bahnschrift Condensed","Arial Narrow",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 4px 0 #8a3a06,0 8px 24px rgba(255,120,30,.45)}
#wcue{position:fixed;z-index:3;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #4ee27a;display:none;pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,.5)}
#wtip{position:fixed;z-index:3;display:none;pointer-events:none;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 4px);max-width:min(380px,40vw);text-align:right;padding:6px 12px;border-radius:12px;background:rgba(10,12,16,.66);color:#f2efe8;font:700 14px/1.3 system-ui,sans-serif}
#wfade{position:fixed;inset:0;z-index:3;background:#05070a;opacity:0;pointer-events:none}
#whood{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;mix-blend-mode:multiply;background:radial-gradient(ellipse 85% 66% at 50% 50%,#c8ffd2 0%,#a2e6ad 55%,#3a6640 100%)}
@media (orientation:portrait){#wtip{top:calc(max(10px,env(safe-area-inset-top)) + 130px);max-width:80vw}#wbtn{right:50%;transform:translateX(50%)}}`;document.head.appendChild(css);
 wb=document.createElement('button');wb.id='wbtn';document.body.appendChild(wb);wb.addEventListener('click',e=>{e.stopPropagation();if(wbFn)wbFn()});
 for(const ev of['pointerdown','pointerup'])wb.addEventListener(ev,e=>e.stopPropagation());
 cue=document.createElement('div');cue.id='wcue';document.body.appendChild(cue);tip=document.createElement('div');tip.id='wtip';document.body.appendChild(tip);
 fade=document.createElement('div');fade.id='wfade';document.body.appendChild(fade);hoodEl=document.createElement('div');hoodEl.id='whood';document.body.appendChild(hoodEl)});
// ---------- the stand-in helper: bot(1) does every helper moment quickly and right; bot(0) is slow, sloppy and pulls the clamp early
function bot(dt){const good=!!G.bot;G.botT+=dt;const ph=G.ph;
 if(ph==='rod'&&!G.handed){if(G.phT>(good?.9:(G.first?1:7))){if(!G.held){G.held=true;G.hp=CANM()}else handRod()}return}
 if((ph==='stub'||ph==='final')&&G.stubOut&&!G.caught){if(G.phT>(good?.8:4.5))catchStub();return}
 if(ph==='feather'){const rate=good?TAU*2.4:(G.fa<TAU?TAU*1.2:0);G.fa+=rate*dt;return}
 if(ph==='weld'){if(G.call&&!AMPS.on()&&G.call.t>(good?.8:3))openCall();if(!good&&!G.clampOff&&overall()>.38)knockClamp();return}
 if(ph==='clamp'&&G.phT>(good?1:9))knockClamp()}
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('weld',e)}};
window.WELD={G,upNext,BEAD,GLOW:GLOW_,N,M:7,A0,SPAN,RB:()=>RB,H0,W0,phAt,clockOf,setBead,GR:()=>GR,ARCL:()=>ARCL,emit,CORE:()=>CORE,
 beadGeo,beadMat:()=>BMAT,runPass,pass:()=>PASS,ROOTP,ROD,arcOn:()=>arcOn,arcPoint,later};
window.__W={sting:()=>STING,can:()=>CAN,bucket:()=>BUCKET,G,STN,spotOf,SMG,fh:(a,z,m)=>{FHA=a;FHZ=z;if(m!=null)AUTOM=m},put:(n,side,u)=>{/* tests: Griff in a stance at a spot on the weld */G.side=side;G.u=u;G.st=n;G.bend=G.bendA=STN[n].bend||(n==='stand'&&u>.5?.4:0);G.nx=null;G.ph='weld';const sp=spotOf(n,side);griff.place(sp.x,sp.z,sp.ry);griff.setMode(STN[n].mode);griff.drv.fade=1;cardboard(n==='kneel'?sp:null);freeHand();SMG.on=false},enter,hood:()=>HOOD,gh:()=>GH,finish,knockClamp,catchStub,handRod,stop,
 spots:()=>({stub:G.stubTip?scr(G.stubTip):null,can:scr(CANM()),glove:scr(GLOVE()),crater:G.crater?scr(G.crater):null}),// screen points, for the hand-play test
 bot:m=>{G.bot=m;if(window.AMPS)AMPS.A.bot=m;if(window.__W.grind)__W.grind.bot(m);for(const k of['__RG','__HP','__BR'])if(window[k])window[k].bot(m)},amps:window.AMPS,jobs:(window.__W&&__W.jobs)||{}};
})();
