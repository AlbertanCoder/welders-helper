'use strict';
// play/stand.js: the setup at the pipe for the weld by itself (Shad 15 Dec: "helpers don't walk to the truck to change heat. A magnetic grinder stand sits on
// the pipe holding 2 to 3 grinders, plugged into a remote that also controls the welder. Ground clamp and stinger"). Modelled on photos of the racks pipe
// welders buy (a notched plate the grinders hang in by the neck, the remote under it, magnets that swivel to fit pipe 3" and up; Shad asked me to look
// them up, 15 Dec) and on an engine drive's remote with plug-ins on it: the grinders live plugged into the remote. Our own shapes, no brands. The dial on the box is the real one: play/welder.js turns it and looks at it (AMPS.place).
//  STAND.take('wheel'|'wire'|'flap'|null)  that grinder's off the rack and in your hands     STAND.root  the group, on top of the pipe at ZS
(function(){
if(window.MODE!=='weld')return;
const PLAY=window.PLAY,ZS=1.08/* along the string from the joint: clear of the rod can, the gloves and where you lean */,PI=Math.PI;
let T=null,root=null,box=null,built=false;const GRN={},V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mats={};function mat(n){if(mats[n])return mats[n];const o={plate:{color:0x17181a,roughness:.42,metalness:.4},tube:{color:0x9c2f1d,roughness:.5,metalness:.35},mag:{color:0xa9adb1,roughness:.38,metalness:.9},box:{color:0x24272b,roughness:.6,metalness:.15},
 bar:{color:0xb9bdc1,roughness:.35,metalness:.9},cord:{color:0x151617,roughness:.75},orange:{color:0xb08a1c,roughness:.6},rub:{color:0x1b1c1e,roughness:.62},cast:{color:0x85898c,roughness:.5,metalness:.55},brass:{color:0xa8843c,roughness:.4,metalness:.85},lead:{color:0x17181a,roughness:.7}}[n];return mats[n]=new T.MeshStandardMaterial(o)}
// many little parts into one mesh a material, so a phone draws the lot in a handful of calls
function bake(src,parent){src.updateMatrixWorld(true);const by=new Map(),inv=new T.Matrix4().copy(src.matrixWorld).invert(),m4=new T.Matrix4();
 (function walk(o){if(!o.visible)return;if(o.isMesh){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(m4.multiplyMatrices(inv,o.matrixWorld));for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
   if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));const k=o.material;by.has(k)||by.set(k,[]);by.get(k).push(g)}for(const c of o.children)walk(c)})(src);
 const out=new T.Group();for(const[m,l]of by){const x=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(l),m);x.castShadow=x.receiveShadow=true;out.add(x)}parent.add(out);return out}
const rod=(g,a,b,r,m)=>{const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),mat(m));o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.add(o);return o};
const bx=(g,w,h,d,p,m,r)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(m));o.position.copy(p);if(r)o.rotation.set(...r);g.add(o);return o};
const tube=(g,pts,r,m,n=40)=>{const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'centripetal'),n,r,6),mat(m));g.add(o);return o};
// ---------- the remote's paint, dial plate and plug-ins, off photos of the ones welders clip to their stand
// worn red enamel: chipped at the edges, greasy where gloves go
function enamel(){return canvasTex(256,256,(d,w,h)=>{const r=Math.random;d.fillStyle='#6e1a15';d.fillRect(0,0,w,h);for(let i=0;i<4200;i++){d.fillStyle=`rgba(${r()<.5?'255,190,170':'30,0,0'},${r()*.09})`;d.beginPath();d.arc(r()*w,r()*h,.6+r()*1.6,0,7);d.fill()}
  for(let i=0;i<30;i++){const x=r()*w,y=r()*h,R=14+r()*44,q=d.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,`rgba(18,12,9,${.12+r()*.22})`);q.addColorStop(1,'rgba(18,12,9,0)');d.fillStyle=q;d.fillRect(x-R,y-R,2*R,2*R)}
  for(let i=0;i<60;i++){const e=r()<.7,x=e?(r()<.5?r()*9:w-r()*9):r()*w,y=r()*h;d.fillStyle=r()<.5?'#3a302b':'#8d8a86';d.beginPath();d.ellipse(x,y,.8+r()*2.6,.8+r()*4,r()*3,0,7);d.fill()}
  d.lineWidth=.8;for(let i=0;i<40;i++){const x=r()*w,y=r()*h,a=r()*6.3,l=5+r()*28;d.strokeStyle=`rgba(225,190,180,${.12+r()*.3})`;d.beginPath();d.moveTo(x,y);d.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);d.stroke()}})}
// the dial plate: fine marks round the outside, big numbers inside them, rubbed and dusty
function dial(){return canvasTex(512,512,(d,w,h)=>{const r=Math.random,c=256;d.fillStyle='#101113';d.fillRect(0,0,w,h);d.strokeStyle='#e6e2d6';d.fillStyle='#ece8dc';d.textAlign='center';d.textBaseline='middle';
  d.lineWidth=3;d.beginPath();d.arc(c,c,240,0,7);d.stroke();for(let a=40;a<=300;a+=5){const t=-2.36+(a-40)/260*4.72,q=a%50===0?196:a%10===0?208:219;d.lineWidth=a%50===0?7:a%10===0?4:2.2;d.beginPath();d.moveTo(c+Math.sin(t)*q,c-Math.cos(t)*q);d.lineTo(c+Math.sin(t)*232,c-Math.cos(t)*232);d.stroke()}
  d.font='800 46px sans-serif';for(const a of[50,100,150,200,250,300]){const t=-2.36+(a-40)/260*4.72;d.fillText(a,c+Math.sin(t)*164,c-Math.cos(t)*166)}d.font='800 34px sans-serif';d.fillText('AMPS',c,c+172);d.font='700 19px sans-serif';d.fillText('OUTPUT CONTROL',c,c+204);
  for(let i=0;i<900;i++){d.fillStyle=`rgba(${150+r()*50|0},${140+r()*40|0},${120+r()*40|0},${r()*.2})`;d.fillRect(r()*w,r()*h,1+r()*3,1+r()*1.5)}for(let i=0;i<26;i++){d.strokeStyle=`rgba(190,185,175,${.08+r()*.22})`;d.lineWidth=1;const x=r()*w,y=r()*h,a=r()*6.3,l=10+r()*50;d.beginPath();d.moveTo(x,y);d.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);d.stroke()}})}
// a rounded steel box, and a moulded plug pushed in with its cord coming out the back
function rbox(g,w,h,dp,r,p,m){const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,PI/2);s.absarc(-a,b,r,PI/2,PI);s.absarc(-a,-b,r,PI,PI*1.5);s.absarc(a,-b,r,PI*1.5,PI*2);const q=Math.min(.003,dp/3),e=new T.ExtrudeGeometry(s,{depth:dp-2*q,bevelEnabled:true,bevelThickness:q,bevelSize:q*.8,bevelOffset:-q*.8,bevelSegments:3,curveSegments:6});e.translate(0,0,q);const o=new T.Mesh(e,typeof m==='string'?mat(m):m);o.position.copy(p);g.add(o);return o}
const lz=(g,pr,p,m,n=20)=>{const e=new T.LatheGeometry(pr.map(([r,z])=>new T.Vector2(r,z)),n);e.rotateX(PI/2);const o=new T.Mesh(e,mat(m));o.position.copy(p);g.add(o);return o};
function plug(g,x,y,m){lz(g,[[0,.0],[.0135,0],[.0142,.002],[.0142,.011],[.0128,.013],[.0128,.016],[.0136,.018],[.0125,.026],[.0085,.031],[.0062,.032],[.0052,.05],[.0042,.051]],V(x,y,.003),m);for(let i=0;i<4;i++)lz(g,[[.005,0],[.0068-i*.0004,.0008],[.0068-i*.0004,.0022],[.005,.003]],V(x,y,.0365+i*.0037),m,14);for(const q of[-1,1])bx(g,.003,.016,.008,V(x+q*.0135,y,.0215),m)}
function build(){T=THREE;root=new T.Group();root.position.set(0,PY+PR,ZS);
 /* the rack, off photos of the ones pipe welders buy: a black plate with round notches in its top edge, on a post, on a foot bar with four magnets that
    swivel to the pipe. The grinders hang by the neck in the notches, head up, handle down; the remote sits on a shelf under the plate and they stay
    plugged into it. It faces the side you weld first (+x) */
 const s=new T.Group(),XP=.03/* the plate */,YN=.4/* the notches */,ZG={wheel:-.27,wire:.07,flap:.25},ZB=-.1/* the remote */,NR=.0215;
 for(const z of[-.2,.2]){for(const k of[-1,1]){const a=k*.058/(PR+.03),g=new T.Group();g.position.set(Math.sin(a)*(PR+.0005),Math.cos(a)*(PR+.0005)-PR,z);g.rotation.z=-a;for(const[r,h,y,m]of[[.024,.012,.006,'mag'],[.0265,.007,.0125,'plate'],[.006,.026,.028,'mag']]){const c=new T.Mesh(new T.CylinderGeometry(r,r,h,24),mat(m));c.position.y=y;g.add(c)}s.add(g);
   bx(s,.006,.05,.05,V(Math.sin(a)*(PR+.045)+k*.014,.05,z),'plate',[0,0,-k*.25])}bx(s,.14,.008,.05,V(0,.072,z),'plate')}
 bx(s,.03,.03,.44,V(0,.085,0),'plate');bx(s,.03,.3,.03,V(0,.24,ZB),'plate');bx(s,.034,.05,.05,V(.012,.35,ZB),'plate');
 {const sh=new T.Shape(),y0=.315,y1=.445,ym=.49,n=[ZG.wheel,ZG.wire,ZG.flap],zl=-.345,zr=.325;sh.moveTo(zl+.02,y0);sh.lineTo(zr-.02,y0);sh.quadraticCurveTo(zr,y0,zr,y0+.02);sh.lineTo(zr-.012,y1-.01);sh.quadraticCurveTo(zr-.015,y1,zr-.03,y1);
  const notch=z=>{sh.lineTo(z+NR+.008,y1);sh.lineTo(z+NR,YN+.004);sh.absarc(z,YN,NR,0,-PI,true);sh.lineTo(z-NR-.008,y1)};notch(n[2]);notch(n[1]);sh.lineTo(ZB+.1,y1);sh.lineTo(ZB+.07,ym);sh.lineTo(ZB-.07,ym);sh.lineTo(ZB-.1,y1);notch(n[0]);sh.lineTo(zl+.02,y1);sh.quadraticCurveTo(zl,y1,zl,y1-.02);sh.lineTo(zl,y0+.02);sh.quadraticCurveTo(zl,y0,zl+.02,y0);
  const h=new T.Path();h.absarc(ZB+.04,.457,.013,-PI/2,PI/2,false);h.absarc(ZB-.04,.457,.013,PI/2,PI*1.5,false);sh.holes.push(h);const g=new T.ExtrudeGeometry(sh,{depth:.005,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0008,bevelSegments:1,curveSegments:12});g.translate(0,0,-.0025);g.rotateY(-PI/2);const m=new T.Mesh(g,mat('plate'));m.position.x=XP;s.add(m)}
 bx(s,.12,.006,.17,V(.075,.102,ZB),'plate');bx(s,.006,.03,.17,V(.134,.115,ZB),'plate');/* the remote's shelf */
 bake(s,root);
 for(const k in ZG){const g=TOOLS.grinder({size:4.5,disc:k,side:k==='wire'?'right':'left',cord:[V(.56,0,0),V(.575,0,0)]}),h=new T.Group(),q=g.userData.k||g.scale.x||1;h.add(g);
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,-1,0),V(1,0,0),V(0,0,1)));g.position.set(XP+.04*q,YN,ZG[k]);GRN[k]={g:bake(h,root)};h.updateMatrixWorld(true);GRN[k].tail=g.localToWorld(V(.57,0,0))}
 // the remote: its face to you, tipped back a little so you read it bent over the pipe
 box=new T.Group();box.rotation.order='YXZ';box.rotation.set(-.16,PI/2,0);box.position.set(.12,.212,ZB);const b=new T.Group(),red=new T.MeshStandardMaterial({map:enamel(),roughness:.48,metalness:.12}),uvk=o=>{const P=o.geometry.attributes.position,U=o.geometry.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,.5+(P.getX(i)+(P.getZ(i)-.072)*.7)/.28,.5+(P.getY(i)+(P.getZ(i)-.072)*.3)/.25)};
 uvk(rbox(b,.15,.2,.075,.007,V(0,0,-.076),red));for(const x of[-1,1]){const o=rbox(b,.092,.21,.0036,.008,V(x*.0745-.0018,0,-.034),'plate');o.rotation.y=PI/2}
 /* a bent-bar handle, the dial's bright rim, a screw in each corner */tube(b,[V(-.056,.094,-.04),V(-.056,.12,-.04),V(-.053,.129,-.04),V(-.044,.133,-.04),V(0,.133,-.04),V(.044,.133,-.04),V(.053,.129,-.04),V(.056,.12,-.04),V(.056,.094,-.04)],.0048,'plate',36);for(const x of[-1,1])lz(b,[[.0048,0],[.0085,0],[.0085,.003],[.0048,.004]],V(x*.056,.1,-.04),'bar').rotation.x=-PI/2;
 lz(b,[[.0595,0],[.0635,0],[.0635,.0016],[.062,.0028],[.0598,.0022]],V(0,.0338,-.0008),'bar',48);for(const x of[-1,1])for(const y of[.091,-.091]){lz(b,[[0,.0022],[.0026,.002],[.0038,.0006],[.0038,0]],V(x*.0655,y,-.0012),'bar',12);bx(b,.0052,.0009,.0006,V(x*.0655,y,.001),'plate',[0,0,.5*x+y*9])}
 /* three weatherproof plug-ins in a cast plate, lids flipped up, all in use */rbox(b,.138,.046,.005,.005,V(0,-.0665,-.002),'cast');
 const PL={wheel:[.045,-.066],wire:[0,-.066],flap:[-.045,-.066]};for(const k in PL){const[x,y]=PL[k];lz(b,[[.0148,0],[.0185,0],[.0185,.003],[.0172,.0042],[.0148,.0036]],V(x,y,.0022),'plate',28);const l=rbox(b,.034,.03,.0034,.012,V(x,y+.021,.004),'plate');l.rotation.x=1.15;bx(b,.02,.0045,.005,V(x,y+.0205,.0045),'bar');plug(b,x,y,k==='wire'?'orange':'rub')}bake(b,box);
 const f=new T.Mesh(new T.CircleGeometry(.0602,48),new T.MeshStandardMaterial({map:dial(),roughness:.5}));f.position.set(0,.0338,.0006);f.receiveShadow=true;box.add(f);root.add(box);scene.add(root);root.updateMatrixWorld(true);
 // cords: each one drops out of its handle, hangs down the side of the pipe in a loop and comes back up to the remote. They're always plugged in
 for(const k in GRN){const t=GRN[k].tail,p=root.worldToLocal(box.localToWorld(V(PL[k][0],PL[k][1],.05))),o=new T.Group(),lo=k==='wheel'?-.2:k==='wire'?-.16:-.26;
  tube(o,[t,t.clone().add(V(.02,-.018,0)),V(PR-.002,-.045,t.z+(p.z-t.z)*.02),V(PR+.03,-.11,t.z+(p.z-t.z)*.05),V(PR+.045,Math.min(lo+.06,-.16),t.z+(p.z-t.z)*.12),V(PR+.06,lo,t.z+(p.z-t.z)*.5),V(PR+.07,lo+.1,t.z+(p.z-t.z)*.92),p.clone().add(V(.024,-.045,0)),p.clone().add(V(.014,-.004,0)),p],.0042,'cord',72);bake(o,GRN[k].g);
  /* off the rack: the same cord, still plugged in, down and along the snow to where you're working */const u=new T.Group(),gy=-(PY+PR)+.012,j=-ZS;tube(u,[p,p.clone().add(V(.014,-.004,0)),p.clone().add(V(.024,-.045,0)),V(PR+.07,-.14,p.z-.03),V(PR+.12,-.45,p.z-.1),V(PR+.2,gy,p.z-.22),V(.46,gy,-.5),V(.42,gy,j+.25),V(.5,gy,j+.02)],.0042,'cord',72);GRN[k].out=bake(u,root);GRN[k].out.visible=false}
 const cg=new T.Group(),W0=p=>root.worldToLocal(p);tube(cg,[root.worldToLocal(box.localToWorld(V(-.02,-.07,-.07))),V(.02,.06,ZB+.03),V(-.06,.05,ZB+.1),V(-PR-.03,-.06,.05),V(-PR-.05,-.3,.1),W0(V(-.3,.04,1.3)),W0(V(-.1,.03,1.6)),W0(V(1.2,.03,1.75)),W0(V(3.4,.03,1.5)),W0(V(6.2,.03,-.1))],.009,'lead',90);bake(cg,root);
 ground();knob();built=true}
// ---------- the ground: a spring clamp biting the string back of the joint, the lead off the truck made up to it (parts/truck.js runs the lead there)
function ground(){const g=new T.Group(),z=-1.85,a=1.15;g.position.set(Math.sin(a)*PR,PY+Math.cos(a)*PR,z);g.rotation.z=-a;const s=new T.Group();
 for(const k of[-1,1]){const sh=new T.Shape();sh.moveTo(.006,.004);sh.quadraticCurveTo(.044,.012,.040,.046);sh.quadraticCurveTo(.037,.066,.012,.074);sh.lineTo(.004,.066);sh.quadraticCurveTo(.026,.056,.027,.040);sh.quadraticCurveTo(.027,.022,.003,.016);sh.lineTo(.006,.004);
   const e=new T.ExtrudeGeometry(sh,{depth:.024,bevelEnabled:true,bevelThickness:.003,bevelSize:.0022,bevelSegments:2,curveSegments:8});e.translate(0,0,-.012);const j=new T.Mesh(e,mat('brass'));if(k<0)j.rotation.y=PI;s.add(j);for(let i=0;i<4;i++)bx(s,.004,.003,.028,V(k*(.008+i*.006),.0085+i*.0016,0),'bar',[0,0,k*.25]);
   /* the arm up to the grip, then the dipped grip */const a=V(k*.010,.070,0),b=V(k*.030,.112,0),c=V(k*.040,.178,0);rod(s,a,b,.0075,'brass');const gr=rod(s,b,c,.0105,'rub');for(let i=0;i<6;i++){const t=new T.Mesh(new T.TorusGeometry(.0108,.0012,5,14),mat('rub'));t.position.copy(b).lerp(c,.1+i*.15);t.quaternion.setFromUnitVectors(V(0,0,1),c.clone().sub(b).normalize());s.add(t)}}
  rod(s,V(0,.070,-.02),V(0,.070,.02),.0055,'bar');for(let i=0;i<6;i++){const t=new T.Mesh(new T.TorusGeometry(.0105,.0016,6,16),mat('cast'));t.position.set(0,.070,-.0125+i*.005);s.add(t)}
  bx(s,.016,.026,.004,V(.040,.048,.016),'bar');const lg=new T.Mesh(new T.CylinderGeometry(.0058,.0058,.008,6),mat('bar'));lg.rotation.x=PI/2;lg.position.set(.040,.050,.02);s.add(lg);bake(s,g);scene.add(g);STAND.ground=g}
// the truck's dial is out of it: the one on the box is yours
function knob(){if(!window.AMPS||!AMPS.place)return;const p=box.localToWorld(V(0,.0338,.001)),q=new T.Quaternion();box.getWorldQuaternion(q);AMPS.place({p,n:V(0,0,1).applyQuaternion(q),s:V(1,0,0).applyQuaternion(q),u:V(0,1,0).applyQuaternion(q),k:.32})}
let out=null;function take(k){if(k===out)return;out=k;for(const n in GRN){GRN[n].g.visible=n!==k;GRN[n].out.visible=n===k}}
function step(){if(!built)return;const R=window.__RG&&__RG.G,B=window.__BC&&__BC.B;take(R&&R.on?(R.mode==='grind'?'wheel':'wire'):B&&B.on?'wire':null)}
window.STAND={take,get root(){return root},get box(){return box},GRN,ZS};
const st0=PLAY.start;PLAY.start=function(){st0();try{build();STEPS.push(step)}catch(e){console.error('stand',e)}};
})();
