'use strict';
// play/weld.js: Step 7 to 9, Griff's root. Griff runs the 6010 root himself, downhill: hood down, he strikes just past 12 on your
// side and drags down to 6 (side 1), then goes round and runs the far side (side 2), tying in at 6 and 12. A rod burns about 30 s.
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
const A0=.07,SPAN=Math.PI+2*A0,N=150,ROD=30,RATE=SPAN/(2.5*ROD);// a side is 12 to 6 plus a tie-in past each; about 2.5 rods a side
let RB=.158;const H0=.0028,W0=.0045;// the root ribbon: its base down in the groove, crown height, half-width across the gap
const G={ph:'idle',side:1,u:0,rodT:0,rodLen:.33,rodN:0,t:0,stopT:0,stops:[],faults:[],clampAt:null,clampLate:0,clampOff:false,
 want:130,calls:0,call:null,callAt:null,notice:null,hot:0,said:{},bot:null,botT:0,cool:0,result:null,amps0:null,rodFaults:{},flash:0};
let T=THREE,built=false,BEAD=[],GLOW_=[],ARCL=null,CORE=null,HAZE=null,CRATER=null,STING=null,RODM=null,STUB=null,HELD=null,CAN=null,BUCKET=null,GR=null,CL=null;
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
 RODM=new T.Mesh(rodG(),mat);HELD=new T.Mesh(rodG(),mat);
 STUB=new T.Mesh(painted([[new T.CylinderGeometry(.0028,.0028,.03,6),0x6a5a4a,MX(0,.015,0)],[new T.CylinderGeometry(.002,.002,.03,6),0x9a9da2,MX(0,.045,0)]]),mat);
 // the rod can: a steel tube lying on top of the pipe, lid open, rod butts showing; the stub bucket on the snow
 const cg=[[new T.CylinderGeometry(.045,.045,.42,14,1,true),0x7d8287,MX(0,0,0,Math.PI/2)],[new T.CircleGeometry(.045,14),0x5d6267,MX(0,0,-.21,0,Math.PI)]];
 for(let i=0;i<7;i++){const a=i/7*TAU;cg.push([new T.CylinderGeometry(.002,.002,.05,5),0x9a9da2,MX(Math.cos(a)*.022,Math.sin(a)*.022,.2,Math.PI/2)])}
 cg.push([new T.CylinderGeometry(.047,.047,.03,14,1,true),0x8a2a22,MX(0,0,.19,Math.PI/2)]);
 CAN=new T.Mesh(painted(cg),mat);CAN.material.side=T.DoubleSide;
 BUCKET=new T.Mesh(painted([[new T.CylinderGeometry(.11,.095,.24,14,1,true),0xd9d4c4,MX(0,.12,0)],[new T.CircleGeometry(.095,14),0x3a332c,MX(0,.03,0,-Math.PI/2)]]),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
 for(const m of[STING,RODM,HELD,STUB,CAN,BUCKET]){m.visible=false;scene.add(m)}}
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
 if(PLAY.before('root'))skip();built=true;STEPS.push(step)}
// started at a later job: the root's in, the clamp's off and lying on the snow
function skip(){for(const s of[1,2])setBead(s,1,0);later(0,()=>clampAway(1));/* fitup.js builds (and hangs its clamp) after this file */G.ph='done';PLAY.job.root={skipped:true,stops:[],clampAt:.5,faults:[],line:''};G.result=PLAY.job.root}
const CL_REST=()=>({p:V(.85,.06,1.2),q:new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2)});
// knocked off: fitup.js puts an un-hung clamp back on its skid; its own tween (G.anim) carries it there
let clT=null;function clampAway(f){if(!CL&&window.__F&&__F.clamp)CL=__F.clamp();if(!CL)return;const F=window.__F&&__F.G;if(F){F.placed=false;F.carry=false;F.anim=f>=1?null:{t:0,dur:1.2,p0:CL.position.clone(),q0:CL.quaternion.clone()};return}const r=CL_REST();if(f>=1){CL.position.copy(r.p);CL.quaternion.copy(r.q);CL.visible=true;return}
 if(!clT)clT={p:CL.position.clone(),q:CL.quaternion.clone(),f:0}}
function stepClampOff(dt){if(!clT||!CL)return;clT.f=Math.min(1,clT.f+dt/1.3);const f=clT.f,r=CL_REST(),e=f<.5?2*f*f:1-2*(1-f)*(1-f);
 CL.position.lerpVectors(clT.p,r.p,e);CL.position.y+=Math.sin(f*Math.PI)*.35;CL.quaternion.copy(clT.q).slerp(r.q,e);if(f>=1)clT=null}
// ---------- the job: walk up to Griff at the joint; you're on the root till it's in
PLAY.ACTS.unshift({label:'Help Griff on the root',can:()=>built&&PLAY.ready('root')&&!PLAY.job.root&&!PLAY.tool&&!S.busy&&Math.abs(S.x)>.2&&Math.abs(S.x)<2.6&&S.z>-2.1&&S.z<1.6,run:()=>enter()});
const crewG=()=>(window.CREW_S&&CREW_S.byId&&CREW_S.byId.griff)||null;// looked up live: the crew can be built (or rebuilt) after this file
function enter(){griff=crewG();G.ph='rod';G.side=1;G.u=0;G.rodN=0;G.t=0;G.stopT=G.t;G.rodLen=0;G.first=true;G.held=false;G.grab=false;G.want=window.AMPS?AMPS.WANT:130;
 G.amps0=window.AMPS?AMPS.amps:130;PLAY.tool=TOOL;$('camb').style.display='none';helperTo('hands');griffTo(1,'idle');
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove (or click the can, then his glove)');
 PLAY.say("Griff: Hood's down. Rod, butt end first. Let's go.",4)}
const TOUCH=matchMedia('(pointer:coarse)').matches;
// where Griff and you are: Griff crouched at the joint on the side he's running, facing it; you beside him
function griffTo(side,mode){if(!griff)return;mode=mode||'idle';G.top=mode==='idle'?true:mode==='crouch'?false:null;G.lnA=0;griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);const s=side===1?1:-1;griff.place(s*.6,s*.28,-s*Math.PI/2)/* his head beside the joint along the pipe, out of the stinger's path */;griff.setMode(mode||'crouch');if(griff.drv)griff.drv.fade=1;/* he's just been moved round to this side: no slow blend from the old stance */griff.reach('l',V(s*.16,PY+PR+.012,s*.26))}
function helperTo(v){const s=sideSign();S.x=s*.75;S.z=-1.0;S.yaw=Math.atan2(S.x-s*.1,S.z);S.pitch=-.3}
// first person: your body kneels just behind the camera, facing where you look (your arms reach into view for the helper moments)
function helperAt(cp,cl){let hx=cl.x-cp.x,hz=cl.z-cp.z;const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;let x=cp.x-hx*.3,z=cp.z-hz*.3;if(Math.abs(x)<.45)x=(x<0?-1:1)*.45;S.x=x;S.z=z;S.yaw=Math.atan2(-hx,-hz);S.pitch=-.3}
// ---------- Griff's stinger: welding (tip on the arc) or held up for a rod change (the stub pointing at you)
const _d=V(0,0,0),_n=V(0,0,0),_tv=V(0,0,0),_j=V(0,0,0),_h=V(0,0,0),_q=new THREE.Quaternion(),Z1=V(0,0,1),Y1=V(0,1,0);
function arcPoint(out){return onPipe(phAt(G.side,G.u),PR+.0005,out)}
function poseWeld(tipP,ph){const s=sideSign();G.phNow=ph;_n.set(Math.sin(ph),Math.cos(ph),0);_tv.set(Math.cos(ph),-Math.sin(ph),0).multiplyScalar(s);
 const low=Math.max(0,-Math.cos(ph));_d.copy(_n).multiplyScalar(.8).addScaledVector(_tv,.32).add(_r.set(s*(.25+.65*low),.4*low,-.12)).normalize();
 const j=placeSting(tipP,_d,G.rodLen);stance(ph,tipP);return j}
/* audit 2: a pipeliner's stance. Over the top of the pipe he stands, knees soft, bent at the hips over the joint, his left hand on the pipe;
   round the side and underneath he drops into a crouch and steadies the stinger with his left hand under his right wrist, elbows in. */
const _lw=V(0,0,0);
function stance(ph,tip){if(!griff||G.handsOff)return;const c=Math.cos(ph),top=G.top?c>.5:c>.66;
 if(top!==G.top){G.top=top;griff.setMode(top?'idle':'crouch');G.lnA=0}
 if(tip&&griff.bones.Head){const hd=griff.bones.Head.getWorldPosition(V(0,0,0)).distanceTo(tip);G.lnA=Math.max(-.5,Math.min(.15,(G.lnA||0)+(hd<.36?-.015:hd>.5?.005:0)))}
 const low=Math.max(0,-c);/* from about 4 o'clock down he sinks lower and leans in, to look at the puddle from beside and below */
 griff.drop&&griff.drop(top?0:.13*Math.min(1,low/.5));
 griff.lean&&griff.lean(Math.max(0,(top?.42:.08+.3*Math.min(1,low/.6))+(G.lnA||0)));
 if(top)griff.reach('l',V(sideSign()*.16,PY+PR+.012,sideSign()*.26));/* standing: flat on the pipe at his own left, not across his body */
 else griff.reach('l',null)}/* crouched: his free arm rests on his knee, clear of his face */
function poseChange(){const s=sideSign();
 if(G.ph==='feather')_h.set(s*.42,1.0,-s*.06);/* he stands back, hood up, stinger down by his right hip while you feather */
 else{const up=G.top!==false;_h.set(s*.4,up?1.02:.8,-s*.1);/* stinger held at his chest for the next rod: standing over the top, crouched further round; same stance as his weld */
  if(griff){griff.lean&&griff.lean(up?.15:0);if(!up)griff.reach('l',null)}}
 _d.set(s*.35,-.3,s).normalize();_j.copy(_h).addScaledVector(_d,-.15);return placeSting(_j.clone().addScaledVector(_d,-G.rodLen),_d,G.rodLen)}
const _sd=V(0,0,0),_w=V(0,0,0);
function stingDir(d){const s=sideSign();_w.set(s,0,-s*.75);if(griff){const lo=Math.max(0,-Math.cos(G.phNow||0));_w.set(griff.root.position.x-_j.x,0,griff.root.position.z-_j.z).normalize().multiplyScalar(1-.65*lo).addScaledVector(V(0,0,-s),.75+.35*lo);_w.y=-.45-.5*lo}
 /* the handle slopes down to his right hand; low on the pipe it swings out to his right and down (underhand), below the line from his eyes to the arc */_w.normalize();
 const a=d.angleTo(_w),k=a>1e-3?Math.min(1,1.15/a):0;_sd.copy(d).lerp(_w,k).normalize();return _sd}// up to ~66 degrees between the rod and the handle, the way pipeliners clamp it
function placeSting(tipP,d,len){_j.copy(tipP).addScaledVector(d,len);const sd=stingDir(d);STING.position.copy(_j);STING.quaternion.setFromUnitVectors(Z1,sd);
 RODM.visible=len>.001&&STING.visible;if(RODM.visible){RODM.position.copy(tipP);RODM.quaternion.setFromUnitVectors(Y1,d);RODM.scale.set(1,len/.355,1)}
 if(griff){_h.copy(_j).addScaledVector(sd,.13);griff.reach('r',_h)}return _j}
// ---------- input: taps on the stub / can / glove, circling on the crater, dragging the rod
const _p=V(0,0,0);
function scr(v){_p.copy(v).project(cam);return[(_p.x+1)/2*innerWidth,(1-_p.y)/2*innerHeight,_p.z<1]}
function near(e,v,r){const[x,y,ok]=scr(v);return ok&&Math.hypot(e.clientX-x,e.clientY-y)<r}
const CANM=()=>CAN.localToWorld(V(0,0,.21)),GLOVE=()=>griff?griff.bones.hand_r.getWorldPosition(V(0,0,0)):_j.clone();
const _ray=new THREE.Raycaster(),_pl=new THREE.Plane();
function fingerAt(e,depthPt){const ndc=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);_ray.setFromCamera(ndc,cam);
 cam.getWorldDirection(_n);_pl.setFromNormalAndCoplanarPoint(_n,depthPt);const o=V(0,0,0);return _ray.ray.intersectPlane(_pl,o)?o:depthPt.clone()}
const TOOL={body:true,crouch:true,ptr(type,e){if(type==='lost'){G.pid=null;G.drag=false;return}const ph=G.ph,R=Math.max(56,innerWidth*.07);
 if(type==='down'){if(G.pid!=null)return;G.pid=e.pointerId;G.sx=e.clientX;G.sy=e.clientY;
  if(ph==='stub'||ph==='final'){if(G.stubOut&&!G.caught&&near(e,G.stubTip,R*1.2))catchStub()}
  else if(ph==='feather'){G.circ={a:null}}
  else if(ph==='rod'&&!G.handed){if(!G.held&&near(e,CANM(),R*1.2)){G.held=true;G.drag=true;G.hp=CANM()}else if(G.held&&near(e,GLOVE(),R*1.3))handRod();else if(G.held){G.drag=true}}
  return}
 if(e.pointerId!==G.pid)return;
 if(type==='move'){if(ph==='feather'){if(!G.circ)G.circ={a:null};circle(e.clientX,e.clientY)}// a thumb still down from the stub counts too
  if(ph==='rod'&&G.drag&&G.held)G.hp=fingerAt(e,GLOVE())}
 if(type==='up'){G.pid=null;if(ph==='rod'&&G.drag&&G.held){G.drag=false;if(near(e,GLOVE(),R*1.4))handRod();else G.hp=CANM()}G.circ=null}},// let go short of his glove: the rod goes back by the can, still yours to tap to his glove
 cam(dt,t){rootCam(dt,t)}};
// circling round the crater on screen: each full turn of your finger round it is one feather pass
function circle(x,y){const[cx,cy]=scr(G.crater);const a=Math.atan2(x-cx,cy-y),c=G.circ;if(Math.hypot(x-cx,y-cy)<10)return;
 if(c.a!=null){let d=a-c.a;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;if(Math.abs(d)<1.2){G.fa+=Math.abs(d);G.wob=(G.wob||0)+d}}c.a=a}
// ---------- the rod change, step by step
function stop(end){const s=sideSign(),ph=phAt(G.side,G.u),cr=onPipe(ph,PR+.001);G.crater=cr;G.stopT=G.t;G.stopPh=ph;G.stopSide=G.side;G.stopU=G.u;G.caught=false;G.stubOut=true;
 G.fa=0;G.handed=false;G.held=false;G.drag=false;G.cool=1;if(PASS.hump)hump(G.side,G.u);G.rodLen=.055;G.ph=end==='final'?'final':'stub';G.phT=0;
 G.stubTip=V(0,0,0);tipSay(TOUCH?'Tap the hot stub to catch it':'Click the hot stub to catch it');arcOff()}
function catchStub(){G.caught=true;G.stubOut=false;G.fly={p:G.stubTip.clone(),f:0};G.rodLen=0;
 G.stubCaughtT=G.t-G.stopT;if(G.ph==='final'){G.phT=0;return}
 later(.45,()=>{if(G.ph!=='stub')return;if(!PASS.feather){G.feather=1;G.ph='rod';G.phT=0;tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove');return}G.ph='feather';G.phT=0;G.fa=0;tipSay(TOUCH?'Circle your finger round the stop to feather it':'Drag the mouse round the stop to feather it')},450)}
function featherDone(){const f=clamp(G.fa/(3*TAU),0,1);G.feather=f;G.ph='rod';G.phT=0;GR.visible=false;window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',false);
 tipSay(TOUCH?'Drag a rod from the can to Griff\'s glove (or tap the can, then his glove)':'Drag a rod from the can to Griff\'s glove')}
function handRod(){if(G.handed)return;G.handed=true;G.held=false;G.drag=false;G.rodLen=.33;G.rodN++;G.rodT=0;G.rodMax=rnd(28,32);tipSay(null);
 if(G.first){G.first=false;G.ph='strike';G.phT=0;return}
 const took=G.t-G.stopT,late=took>12,f=G.feather??0,clock=clockOf(G.stopPh);G.stops.push({clock,feather:+f.toFixed(2),late,secs:+took.toFixed(1),ph:+G.stopPh.toFixed(3)});
 if(late)G.faults.push({clock,kind:'tie',why:'late'});else if(PASS.feather&&f<.67)G.faults.push({clock,kind:'tie',why:'feather'});
 if(late)PLAY.say(pick([`Griff: Took your time. That stop's gone cold at ${clock}.`,"Griff: Hurry up fuck. Stop's cold."]),3.5);
 else if(PASS.feather&&f<.67)PLAY.say(`Griff: You barely touched that stop at ${clock}. Feather it right next time.`,3.5);
 else PLAY.say(pick(["Griff: Good.","Griff: There we go.","Griff: Dialed."]),2);
 G.feather=null;
 if(G.side===1&&G.u>=1){if(G.clampOff||!PASS.clamp)toSide2();else{G.ph='clamp';G.phT=0;G.yell=0;PLAY.say("Griff: That's half. Pull the clamp.",4)}}else{G.ph='strike';G.phT=0}}
function knockClamp(){if(G.clampOff)return;G.clampOff=true;G.clampAt=+overall().toFixed(2);clampAway(0);
 if(G.side===1&&G.u<1){const c=clockOf(phAt(1,G.u));G.faults.push({clock:c,kind:'crack',why:'clamp early'});PLAY.say("Griff: Not yet! I'm not halfway! You'll crack my root pulling that early!",4.5)}
 else{G.clampLate=+G.phT.toFixed(1);PLAY.say(G.phT>8?"Griff: About time. Hurry up fuck.":"Kurt: Clamp's off. Keep 'er lit.",3);later(.9,()=>{if(G.ph==='clamp')toSide2()})}}
function toSide2(){G.ph='switch';G.phT=0;G.swapped=false;PLAY.say("Griff: Other side.",2.5)}
// the end of what's built: an honest card in lineup.js's endCard style (same #endcard element and classes)
function upNext(){let e=document.getElementById('endcard');if(!e){e=document.createElement('div');e.id='endcard';e.className='ui';document.body.appendChild(e)}
 const a=PLAY.job.amps||{},r=PLAY.job.root||{},st=r.stops||[],ties=(r.faults||[]).filter(f=>f.kind==='tie').length,fl=st.length?Math.round(100*st.reduce((s,x)=>s+(x.feather||0),0)/st.length):100;
 e.innerHTML=`<div class="uiCard"><div class="uiLogo" style="font-size:clamp(24px,5vh,38px)">Root's in</div><div class="uiPanel">
  ${a.set!=null?`<div class="uiRow"><span>Set Griff's amps</span><b>${a.set} A${a.off?` · wanted ${a.want}`:' · dialed'}</b></div>`:''}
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
 for(const s of[1,2])setBead(s,0,0);PLAY.tool=TOOL;$('camb').style.display='none';helperTo('hands');griffTo(1,'idle');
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
function step(dt,t){if(!built)return;griff=crewG();WT+=dt;for(let i=TM.length-1;i>=0;i--)if(WT>=TM[i][0]){const f=TM[i][1];TM.splice(i,1);f()}stepSparks(dt);stepClampOff(dt);
 // Griff walks up to the joint once the amps are set; he waits there crouched until you come help
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'&&griff&&!G.walked){G.walked=true;const s=1;griff.setMode('idle');griff.go([[s*1.0,.5],[s*.6,s*.28]],-s*Math.PI/2);G.walkWait=true}
 if(G.walkWait&&griff&&!griff.busy()){G.walkWait=false;if(G.ph==='idle'){griff.setMode('idle');G.top=true;griff.lookAt(V(0,PY,0))}}
 if(PLAY.job.amps&&!PLAY.job.root&&G.ph==='idle'){CAN.visible=true;placeCan(1);G.nag=(G.nag??12)-dt;if(G.nag<=0&&!PLAY.tool){G.nag=28;PLAY.say(pick(["Griff: I'm hooded up and waiting. Get over here with a rod.","Griff: Rod can's on the pipe. Come hand me a rod."]),5)}}
 if(G.fly){G.fly.f+=dt/.55;const f=Math.min(1,G.fly.f),b=V(sideSign()*1.15,.2,-.55);STUB.visible=true;STUB.position.lerpVectors(G.fly.p,b,f);STUB.position.y+=Math.sin(f*Math.PI)*.18;STUB.rotation.set(f*9,f*4,0);if(f>=1){G.fly=null;STUB.visible=false}}
 if(G.cool>0){G.cool=Math.max(0,G.cool-dt/8)}
 if(G.ph==='idle'||G.ph==='done'&&!G.leaving){arcOff();if(G.ph==='done'&&PASS.beads[0].mesh.visible&&G.cool>0)setBead(G.side,1,0);return}
 if(G.leaving){G.lt+=dt;if(G.lt>.1){G.leaving=false;PLAY.tool=null;$('camb').style.display='';STING.visible=RODM.visible=false;if(griff){griff.reach('r',null);griff.reach('l',null);griff.drop&&griff.drop(0);griff.lean&&griff.lean(0);griff.setMode('idle');griff.lookAt(null);griff.go([[1.15,.9]],2.5)}}return}
 G.t+=dt;G.phT=(G.phT||0)+dt;const s=sideSign();STING.visible=true;BUCKET.visible=true;BUCKET.position.set(s*1.15,0,-.55);placeCan(s);
 if(G.bot!=null)bot(dt);
 const ph=phAt(G.side,G.u);
 // ---- welding
 if(G.ph==='strike'){poseWeld(arcPoint(_a),ph);if(G.phT>.7){strike();G.ph='weld';G.phT=0;const am=window.AMPS?AMPS.amps:G.want;if(G.rodN===1&&Math.abs(am-G.want)>2)later(1.5,()=>PLAY.say(`Griff: That's not ${G.want}. ${am<G.want?'Freezing up':'Way too hot'}. Whatever, I'm running it.`,4))}}
 else if(G.ph==='weld'){G.rodT+=dt;G.u=Math.min(1,G.u+dt/(PASS.rods*ROD));const ap=arcPoint(_a);poseWeld(ap,ph);
  if(griff)griff.lookAt(ap);
  if(!G.rodCalled&&G.rodT>G.rodMax-5&&G.u<.97){G.rodCalled=true;PLAY.say(pick(["Griff: Rod!","Griff: Rod, bud!","Griff: Gimme a rod!"]),2.5)}
  // amps: once a root he calls a change; wrong amps for a while on a rod is a fault at that clock
  if(!G.called){G.called=true;G.callU=rnd(.45,.75);G.callSide=Math.random()<.5?1:2}
  if(PASS.call&&!G.callDone&&G.side===G.callSide&&G.u>=G.callU&&!G.call&&G.rodT>2&&G.rodT<G.rodMax-7){G.callDone=true;G.calls=1;const ask=Math.random()<.5?2:-2;G.want+=ask;ampsCall(ask)}
  if(G.callAt!=null&&G.t>=G.callAt&&!G.call){G.callAt=null;const ask=G.nextAsk||2;G.nextAsk=null;ampsCall(ask)}
  if(G.call&&!(window.AMPS&&AMPS.on())){G.call.t+=dt;if(G.call.t>10&&!G.call.y1){G.call.y1=1;PLAY.say(`Griff: ${G.call.ask>0?'UP':'DOWN'} ${Math.abs(G.call.ask)}! Are you deaf?!`,3)}if(G.call.t>24){const a=G.call.ask;G.call=null;wbtn(null);G.faults.push({clock:clockOf(ph),kind:a>0?'lof':'bt',why:'amps call missed'});PLAY.say("Griff: Forget it. I'll run it like this.",3)}}
  if(G.notice&&!(window.AMPS&&AMPS.on())){G.notice.t-=dt;if(G.notice.t<=0)noticed()}
  const off=(window.AMPS?AMPS.amps:130)-G.want,key=G.side+':'+G.rodN;G.offT=Math.abs(off)>=3?(G.offT||0)+dt:0;
  if(G.offT>4&&!G.rodFaults[key]){G.rodFaults[key]=1;G.faults.push({clock:clockOf(ph),kind:off>0?'bt':'lof',why:`${off>0?'+':''}${off} A`});if(!G.call)PLAY.say(off>0?"Griff: I'm blowing through! Too hot!":"Griff: It's freezing up! Too cold!",3)}
  // the clamp: from about a third of the way, you can knock it off (too early cracks the root)
  if(PASS.clamp&&G.side===1&&!G.clampOff&&overall()>.3&&!G.call)wbtn('Knock the clamp off',knockClamp);else if(!G.call&&(G.clampOff||G.side===2))wbtn(null);
  if(G.u>=1){G.rodCalled=false;stop(G.side===2?'final':null)}else if(G.rodT>=G.rodMax){G.rodCalled=false;stop()}
  // the arc itself: light, core, haze, sparks, the hot tail, the sound
  if(arcOn){const k=(.75+.25*Math.sin(t*37)*Math.sin(t*13.1)+(Math.random()-.5)*.35)*(1+G.flash*4);G.flash=Math.max(0,G.flash-dt);_n.set(Math.sin(ph),Math.cos(ph),0);
   ARCL.position.copy(ap).addScaledVector(_n,.06);ARCL.intensity=(window.LOW_GFX?5:7)*k*Math.sqrt(PASS.heat);CORE.visible=HAZE.visible=true;CORE.position.copy(ap).addScaledVector(_n,.004);HAZE.position.copy(CORE.position);
   CORE.scale.setScalar(.035+.025*k);CORE.material.color.setRGB(26*k,26*k,32*k);HAZE.scale.setScalar(.3+.2*k);HAZE.material.color.setRGB(1.6*k,2*k,3.2*k);
   if(Math.random()<.7*Math.min(1.4,PASS.heat))emit(ap,_e.copy(_n).multiplyScalar(.6).add(_c.set(0,-.4,-.25)),.7,2.2*Math.sqrt(PASS.heat),Math.round((1+(Math.random()*3|0))*PASS.heat));
   if(griff&&griff.lens)griff.lens.emissiveIntensity=.35*k;
   window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('arc_6010.mp3',true,1,94,ap);engine(true)}
  setBead(G.side,G.u,1)}
 else{if(griff&&griff.lens)griff.lens.emissiveIntensity=0;engine(false)}
 if(G.side===2&&G.ph!=='switch')setBead(1,1,0);
 // ---- a stop: catch the stub, feather the crater, hand a rod
 if(G.ph==='stub'||G.ph==='final'||G.ph==='feather'||G.ph==='rod'||G.ph==='clamp'){
  setBead(G.stopSide||G.side,G.stopU??G.u,G.cool*.8);
  poseChange();
  if(G.stubOut)G.stubTip.copy(RODM.position);
  if(griff){griff.lookAt(G.ph==='feather'?G.crater:cam.position);if(G.ph==='feather'!==!!G.handsOff){G.handsOff=G.ph==='feather';griff.setMode(G.handsOff||G.top?'idle':'crouch');griff.reach('l',G.handsOff?null:V(sideSign()*.16,PY+PR+.012,sideSign()*.26))}}// hands clear while you feather
  CRATER.visible=G.cool>.02&&!!G.crater;if(CRATER.visible){CRATER.position.copy(G.crater);CRATER.material.color.setRGB(3*G.cool,1.1*G.cool*G.cool,.2*G.cool);CRATER.scale.setScalar(.03+.02*G.cool)}
  if((G.ph==='stub'||G.ph==='final')&&!G.caught){if(G.phT>7){PLAY.say("Griff: I'll knock my own stub out then.",2.5);catchStub()}}
  if(G.ph==='final'&&G.caught&&G.phT>.8&&!G.fly)finish();
  if(G.ph==='feather')stepFeather(dt,t);
  if(G.ph==='rod'){if(G.held){HELD.visible=true;const gl=GLOVE();if(!G.drag&&G.hp)G.hp.lerp(gl,0);_a.copy(G.hp||CANM());_b.copy(gl).sub(_a);const L=_b.length();if(L>1e-4)_b.multiplyScalar(1/L);
    HELD.position.copy(_a).addScaledVector(_b,-.3);HELD.quaternion.setFromUnitVectors(Y1,_b);handTo(_a)}else HELD.visible=false;
   G.waitR=(G.waitR??4)-dt;if(G.waitR<=0&&!G.first){G.waitR=4.5;PLAY.say(pick(["Griff: ROD!","Griff: Rod. Now.","Griff: I'm standing here with a stub, bud!"]),2)}}
  else HELD.visible=false}
 else{CRATER.visible=false;HELD.visible=false;G.waitR=4}
 if(G.ph==='rod'&&G.handed)HELD.visible=false;
 // ---- the clamp, then Griff goes round to the far side
 if(G.ph==='clamp'){poseChange();if(!G.clampOff)wbtn('Knock the clamp off',knockClamp);else wbtn(null);if(G.phT-G.yell>7){G.yell=G.phT;PLAY.say(pick(["Griff: CLAMP! Get it off, I'm waiting!","Griff: Pull the clamp! Hurry up fuck!"]),3)}}
 if(G.ph==='switch'){wbtn(null);const f=G.phT;fade.style.opacity=f<.6?f/.6:f<1.2?1:Math.max(0,1-(f-1.2)/.6);
  if(f>=.6&&!G.swapped){G.swapped=true;G.side=2;G.u=0;G.rodT=0;setBead(1,1,0);griffTo(2,'idle');helperTo('watch');G.ph2=true}
  poseWeld(arcPoint(_a),phAt(G.side,G.u));if(f>=1.8){fade.style.opacity=0;G.ph='strike';G.phT=0}}
 // ---- cues on screen
 if(G.ph!=='weld'&&G.ph!=='clamp')wbtn(null);
 stepCue(t)}
function handTo(p){const P=PLAY.me,F=PLAY.bodyFx;if(!P||!F)return;const B=P.bones;F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,p);P.root.updateMatrixWorld(true)}
function engine(on){const L=window.SITE_SOUND&&SITE_SOUND.live,n=L&&L.nodes&&L.nodes.welder;if(!n||!L.ctx)return;n.s.playbackRate.setTargetAtTime(on?1:.72,L.ctx.currentTime,on?.25:.6)}
function placeCan(s){CAN.position.set(s*.03,PY+PR+.046,-.62);CAN.rotation.set(0,0,0);CAN.visible=true}
// feathering: the grinder's thin wheel rides the groove on the stop, rocking a little with your finger
function stepFeather(dt,t){const ph=G.stopPh,s=sideSign();GR.visible=true;
 const rock=Math.sin(G.fa*1.0)*.012,phr=ph+rock/PR;_n.set(Math.sin(phr),Math.cos(phr),0);const dc=onPipe(phr,PR-.004+(GR.userData.discR||.06),_a);
 const ax=_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s*.5).addScaledVector(_n,.85).normalize().clone(),ay=V(0,0,-1),az=V().crossVectors(ax,ay);GR.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax,ay,az));GR.position.set(0,0,0);GR.updateMatrixWorld(true);
 const off=GR.localToWorld(V(0,-.072,0));GR.position.copy(dc).sub(off);GR.updateMatrixWorld(true);
 const spin=G.pid!=null||G.bot!=null;if(GR.userData.disc)GR.userData.disc.rotation.y+=dt*(spin?60:4);
 if(spin){emit(G.crater,_e.set(Math.cos(phr),-Math.sin(phr),0).multiplyScalar(-s).add(_c.set(0,-.3,-.35)),.35,4,Math.round(dt*500));G.cool=Math.max(G.cool,.35)}
 window.SITE_SOUND&&SITE_SOUND.tool&&SITE_SOUND.tool('grinder.mp3',spin,1.06,spin?94:86,G.crater);
 // your hands on the grinder
 const P=PLAY.me,F=PLAY.bodyFx;if(P&&F&&GR.userData.grips){const u=GR.userData,B=P.bones,gr=GR.localToWorld(u.grips.rear.c.clone()),gl=u.grips.side?GR.localToWorld(u.grips.side.c.clone()):gr;
  F.ik2(B.upperarm_r,B.lowerarm_r,B.hand_r,gr);F.ik2(B.upperarm_l,B.lowerarm_l,B.hand_l,gl);P.root.updateMatrixWorld(true)}
 const n=Math.min(3,Math.floor(G.fa/TAU));tipSay((TOUCH?'Circle your finger round the stop':'Drag the mouse round the stop')+` · ${n} of 3`);
 if(G.fa>=3*TAU)featherDone();else if(G.phT>8.5){PLAY.say("Griff: Leave it! Gimme a rod!",2.5);featherDone()}}
// the camera: beside Griff watching the arc, or down on your hands for the helper moments
const _cp=V(0,0,0),_cl=V(0,0,0),_cq=new THREE.Quaternion(),LO=new THREE.PerspectiveCamera();
function fit(pts,back,fov,m=1.08,near=.32){const c=V(0,0,0);for(const p of pts)c.add(p);c.multiplyScalar(1/pts.length);let r=.05;for(const p of pts)r=Math.max(r,p.distanceTo(c));
 const asp=innerWidth/innerHeight,vh=fov*Math.PI/180,hh=2*Math.atan(Math.tan(vh/2)*asp),d=r/Math.sin(Math.min(vh,hh)/2)*m;_cp.copy(c).addScaledVector(back,Math.max(near,d));_cl.copy(c)}
// the helper moments: look from the first of these directions whose sight lines to the stub, glove and can clear Griff's head and body
// (he works both sides of the joint, so no one direction always does: audit hiccup 2026-12-11, his hood hid the stub). Chosen once per
// moment so the view doesn't hop about.
const DIRS=[[-.4,.7,.6],[.32,.65,-.7],[.4,.7,.6],[-.32,.65,-.7],[0,1,.15]],_o1=V(0,0,0),_o2=V(0,0,0);
function blocked(eye,pts){if(!griff||!griff.bones)return false;const B=griff.bones,ob=[[B.Head,.16],[B.spine_03,.24],[B.pelvis,.22]];
 for(const q of pts)for(const[b,r]of ob){if(!b)continue;b.getWorldPosition(_o1);const d=_o2.copy(q).sub(eye),L=d.length();if(L<1e-4)continue;d.multiplyScalar(1/L);
  const k=Math.max(0,Math.min(L,_o1.clone().sub(eye).dot(d)));if(_o1.distanceTo(eye.clone().addScaledVector(d,k))<r&&k<L-.05)return true}return false}
function clearDir(pts,s,P){const key=G.ph+':'+G.rodN+':'+G.side;if(G.dirKey===key&&G.dirPick)return G.dirPick;
 let pick=DIRS[0];for(const D of DIRS){_e.set(s*D[0],D[1],D[2]).normalize();fit(pts,_e,P?70:50,P?1.45:1.2,P?.62:.45);if(!blocked(_cp.clone(),pts)){pick=D;break}}
 G.dirKey=key;G.dirPick=pick;G.cut=true;return pick}
function rootCam(dt,t){const s=sideSign(),P=portrait();let fov=P?72:50,hands=false;
 if(G.ph==='feather'&&G.crater){hands=true;fov=P?66:44;_n.set(Math.sin(G.stopPh),Math.cos(G.stopPh),0);_cl.copy(G.crater);_cp.copy(G.crater).addScaledVector(_e.set(Math.cos(G.stopPh),-Math.sin(G.stopPh),0).multiplyScalar(s*.35).addScaledVector(_n,.15).add(_c.set(0,.55,-.8)).normalize(),P?.95:.8)}
 else if(G.ph==='stub'||G.ph==='final'||G.ph==='rod'){hands=true;fov=P?70:50;const pts=[GLOVE(),RODM.visible?RODM.position.clone():_j.clone()];if(G.ph==='rod')pts.push(CANM());const B=G.camB||clearDir(pts,s,P);fit(pts,_e.set(s*B[0],B[1],B[2]).normalize(),fov,G.camM||(P?1.45:1.2),G.camN||(P?.62:.45))}// from across the joint and above: the stub, can and glove show against the snow, clear of Griff's arm (audit finding 16)
 else{const s2=G.side===2;_cp.set(s*(s2?(P?.3:.22):(P?.7:.55)),P?1.4:(s2?1.22:1.1),P?-1.45:-1.15);/* side 2 looks over his far shoulder */_cl.set(s*.12,PY+(P?-.05:.02),.02);if(G.ph==='weld')_cl.lerp(arcPoint(_a),.3)}
 if(_cp.y<.22)_cp.y=.22;
 const k=1-Math.exp(-dt*(G.cut?30:3.2));G.cut=false;cam.position.lerp(_cp,k);LO.position.copy(cam.position);LO.lookAt(_cl);cam.quaternion.slerp(LO.quaternion,k);
 if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 G.handsV=hands;helperAt(_cp,_cl);S.headHidden=true;TOOL.crouch=true}
// the ring on what to tap, the hint at the top, the action button
function stepCue(t){let v=null;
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
@media (orientation:portrait){#wtip{top:calc(max(10px,env(safe-area-inset-top)) + 130px);max-width:80vw}#wbtn{right:50%;transform:translateX(50%)}}`;document.head.appendChild(css);
 wb=document.createElement('button');wb.id='wbtn';document.body.appendChild(wb);wb.addEventListener('click',e=>{e.stopPropagation();if(wbFn)wbFn()});
 for(const ev of['pointerdown','pointerup'])wb.addEventListener(ev,e=>e.stopPropagation());
 cue=document.createElement('div');cue.id='wcue';document.body.appendChild(cue);tip=document.createElement('div');tip.id='wtip';document.body.appendChild(tip);
 fade=document.createElement('div');fade.id='wfade';document.body.appendChild(fade)});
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
window.__W={sting:()=>STING,G,enter,finish,knockClamp,catchStub,handRod,stop,
 spots:()=>({stub:G.stubTip?scr(G.stubTip):null,can:scr(CANM()),glove:scr(GLOVE()),crater:G.crater?scr(G.crater):null}),// screen points, for the hand-play test
 bot:m=>{G.bot=m;if(window.AMPS)AMPS.A.bot=m;if(window.__W.grind)__W.grind.bot(m);for(const k of['__RG','__HP','__BR'])if(window[k])window[k].bot(m)},amps:window.AMPS,jobs:(window.__W&&__W.jobs)||{}};
})();
