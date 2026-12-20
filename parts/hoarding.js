'use strict';
// parts/hoarding.js: the orange-tarp hoarding over the joint, rebuilt as loose cloth.
// Galvanised pipe frame; poly tarps tied to it with bungees, sagging and bagging between the posts, wrinkled from the truck, rippling in the wind
// (vertex shader). Light from inside comes through the cloth: a warm fill from the work light, and the arc's blue-white hot spot that flickers,
// with the pipe and Griff throwing shadows on the cloth (worked out per pixel from where the arc is) and the frame, hems and tape showing as dark
// lines. Snow crusted on the lower edges, drifted against the skirt, sandbags and timbers holding the skirt down, a heater with its duct going in.
// Textures (CC0, ambientCG / Poly Haven, see _assets_src/tex2): parts/tex/hoard_*.
 /* Shad 11 Dec: "that propane bottle doesn't even look like a propane bottle". A 100 lb cylinder as used for the preheat torch: white steel
    shell with rounded (elliptical) heads, a foot ring it stands on, a collar round the valve with two hand holes, the brass valve and its
    handwheel, a regulator on the outlet facing the joint (the torch hose, play/torch.js, ends there), a PROPANE label and the red
    flammable-gas diamond. About 1.1 m tall and 0.37 m across; the valve sits where the hose ends (1.85, 1.03, -0.9). */
// the rod pail (ROADMAP Chapter 0 step 4, the same as the one by the joint in play/weld.js): a steel pail, the rods standing butt up
function rodPail(k,x,z){k.add('rodcan',new T.CylinderGeometry(.125,.1,.25,24,1,true),V(x,.125,z)).cylY('dark',.1,.01,x,.005,z,24);
 for(let i=0;i<18;i++){const a=i*2.4,r=.014+.08*Math.sqrt((i+.5)/18),cx=Math.cos(a)*r,cz=Math.sin(a)*r,b=V(x+cx*.6,.012,z+cz*.6),t=V(x+cx*1.1,.368,z+cz*1.1),m=b.clone().lerp(t,.896);k.rod('rodflux',b,m,.0028,5).rod('rodcan',m,t,.002,5)}
 return k}
function propaneKit(k,x,z){propaneMats();const fa=Math.atan2(-x,-z),ox=Math.sin(fa),oz=Math.cos(fa)/* facing the joint */,R=.185,y0=.07,y1=.93,LA=(a,b)=>{const pts=[];/* the shell's outline: bottom head, straight side, top head */
   for(let i=0;i<=8;i++){const t=i/8*Math.PI/2;pts.push(new T.Vector2(Math.max(.001,R*Math.sin(t)),y0+.07-.07*Math.cos(t)))}
   for(let i=0;i<=8;i++){const t=i/8*Math.PI/2;pts.push(new T.Vector2(Math.max(.001,R*Math.cos(t)),y1+.07*Math.sin(t)))}return pts};
  k.add('bottle',new T.LatheGeometry(LA(),20),V(x,0,z));
  k.add('bottleFoot',new T.CylinderGeometry(.168,.172,.085,20,1,true),V(x,.0425,z));/* foot ring, scuffed and muddy */
  k.add('bottle',new T.CylinderGeometry(.122,.122,.075,18,1,true),V(x,.99,z));/* collar: the solid lower band */
  for(const a0 of[.35,.35+Math.PI])k.add('bottle',new T.CylinderGeometry(.122,.122,.07,8,1,true,a0,Math.PI-.7),V(x,1.06,z));/* the upper band, split by the two hand holes */
  k.add('bottle',new T.TorusGeometry(.122,.007,5,20),V(x,1.095,z),[Math.PI/2,0,0]);/* rolled top edge of the collar */
  k.cylY('valve',.022,.075,x,1.03,z,10).cylY('valve',.012,.03,x,1.08,z,8);/* valve body and stem */
  k.add('dark',new T.TorusGeometry(.03,.006,5,14),V(x,1.095,z),[Math.PI/2,0,0]).rod('dark',V(x-.03,1.095,z),V(x+.03,1.095,z),.004,4).rod('dark',V(x,1.095,z-.03),V(x,1.095,z+.03),.004,4);/* handwheel */
  k.rod('valve',V(x,1.03,z),V(x+ox*.07,1.03,z+oz*.07),.009,8).cylY('dark',.03,.05,x+ox*.1,1.03,z+oz*.1,12);/* outlet fitting and the regulator toward the joint */
  k.add('propLabel',new T.CylinderGeometry(R+.002,R+.002,.3,16,1,true,fa-.8,1.6),V(x,.6,z));/* label on the side facing the joint */
}
function propaneMats(){if(M.propLabel)return;{const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.fillStyle='#e9e7e1';g.fillRect(0,0,256,256);
  g.fillStyle='#c4231c';g.font='bold 46px sans-serif';g.textAlign='center';g.fillText('PROPANE',128,60);g.font='bold 18px sans-serif';g.fillText('FLAMMABLE GAS',128,86);
  g.save();g.translate(128,168);g.rotate(Math.PI/4);g.fillStyle='#c4231c';g.fillRect(-50,-50,100,100);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(-44,-44,88,88);g.restore();
  g.fillStyle='#fff';g.beginPath();g.moveTo(128,128);g.bezierCurveTo(150,155,146,180,128,196);g.bezierCurveTo(110,180,106,160,128,128);g.fill();g.font='bold 16px sans-serif';g.fillText('2',128,226);
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;M.propLabel=new T.MeshStandardMaterial({map:tx,roughness:.6})}
 M.bottleFoot=new T.MeshStandardMaterial({color:0x6d675e,roughness:.85,metalness:.2,side:T.DoubleSide});M.bottle.color.setHex(0xe4e3de);M.bottle.roughness=.55;M.bottle.metalness=.1;M.bottle.side=T.DoubleSide;}
PARTS.hoarding=function(){
 const X=1.45,Z=1.6,H=2.3,D0=-.3,TOP=H+.03,GIRT=1.15,RT='parts/tex/';
 const ld=(n,rep,srgb)=>{const t=TL.load(RT+n+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1]);t.anisotropy=(window.LOW_GFX?1:4);if(srgb)t.encoding=T.sRGBEncoding;return t};
 let sd=11;const r=(a,b)=>{sd=(sd*16807)%2147483647;return a+(sd/2147483647)*(b-a)};
 const fr=x=>x-Math.floor(x),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},UP=V(0,1,0);
 // Shad 10 Dec: most joints are welded out in the open, no shack. The shack is only built with ?shack=1 (play/play.js sets window.SHACK);
 // in the open the same light (HOARD_L) becomes the work light on a stand beside the joint, so both builds have the same number of lights.
 if(window.SHACK){HOARD_L=new T.PointLight(0xff9a50,30,14,2);HOARD_L.position.set(.5,.9,.2);scene.add(HOARD_L)}// made first so step() never trips if anything below fails
 else HOARD_L=stand();
 ARC_SPR=[glowSprite([20,20,24],.1,V(-.04,PY+.16,0)),glowSprite([1.6,1.9,3],1.3,V(-.04,PY+.16,0))];
 M.hsnow=M.snowcap||new T.MeshStandardMaterial({color:0xaab2bd,roughness:.95,map:tex('snow_soft',[2,2],true)});
 if(window.SHACK){try{build()}catch(e){console.error('hoarding',e)}}
 else{// in the open: just the propane bottle, the rod can and the bucket of stubs beside the joint
  const pk=new Kit();propaneKit(pk,1.85,-.9);rodPail(pk,1.0,2.05).cylY('bucket',.15,.36,1.25,.18,2.15,14,.17);pk.build(scene)}
 // ---------- the work light on a stand: a tripod with a telescoping mast and two LED heads, aimed down at the joint (+x side, clear of the
 // work at the joint and of the sideboom on -x). Its one spot light is on at night and built at zero by day (scene.js DAY), never added later.
 function stand(){const P=V(3.1,0,-2.1),top=2.75,k=new Kit(),aim=V(0,PY,0);
  for(let i=0;i<3;i++){const a=i*2.094+.4;k.rod('dark',V(P.x+Math.cos(a)*.48,.0,P.z+Math.sin(a)*.48),V(P.x,1.15,P.z),.018,5);k.rod('dark',V(P.x+Math.cos(a)*.2,.62,P.z+Math.sin(a)*.2),V(P.x,.9,P.z),.01,4)}
  k.cylY('mast',.03,1.2,P.x,.9+.6,P.z,8).cylY('mast',.022,top-2.0+.15,P.x,2.0+(top-2.0)/2,P.z,8).cylY('dark',.045,.12,P.x,2.05,P.z,8);// two mast sections and the clamp
  const dir=aim.clone().sub(V(P.x,top,P.z)).normalize(),yaw=Math.atan2(dir.x,dir.z),pitch=Math.asin(-dir.y),side=V(Math.cos(yaw),0,-Math.sin(yaw));
  k.rod('dark',V(P.x,top,P.z).addScaledVector(side,-.34),V(P.x,top,P.z).addScaledVector(side,.34),.016,5);// crossbar
  const heads=[];for(const s of[-.24,.24]){const c=V(P.x,top+.02,P.z).addScaledVector(side,s);heads.push(c.clone().addScaledVector(dir,.07));
   const rot=[pitch,yaw,0,'YXZ'];k.add('yellow',new T.BoxGeometry(.3,.22,.08),c,rot).add('dark',new T.BoxGeometry(.26,.04,.12),c.clone().addScaledVector(dir,-.06),rot).add('lamp',new T.PlaneGeometry(.26,.18),c.clone().addScaledVector(dir,.041),rot)}// head, cooling fins, lens
  k.build(scene);
  for(const h of heads){dayOff(glowSprite([3.2,3.0,2.7],.45,h));dayOff(glowSprite([.5,.48,.44],2.6,h));if(typeof glare==='function')glare([.9,.86,.8],4.5,h)}
  const L=new T.SpotLight(0xfff2e0,DAY?0:+(QS.get('flood')||110),18,.72,.65,2);L.position.copy(V(P.x,top,P.z).addScaledVector(dir,.1));L.target.position.copy(aim);scene.add(L,L.target);
  L.userData.flood=true;return L}
 function build(){
 const U={time:{value:0},grA:{value:V(-.5,.6,-.1)},grB:{value:V(-.36,.98,-.08)}};

 // ---------- the light map for the cloth: one atlas, a rect per panel. R*2 = how much light gets through (hems, tape, frame shadows), (G-R)*2 = light leaking through tears
 const AT=document.createElement('canvas');AT.width=AT.height=1024;const ag=AT.getContext('2d');ag.fillStyle='rgb(128,128,128)';ag.fillRect(0,0,1024,1024);
 const occT=new T.CanvasTexture(AT);occT.anisotropy=(window.LOW_GFX?1:4);

 // ---------- cloth panels
 const geos=[],ORANGE=[.745,.13,.012];
 function finish(g,col,pin,auv,shd){const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){const v=r(.95,1.03)*(shd?shd[i]:1);c.set([col[0]*v,col[1]*v,col[2]*v],i*3)}
  g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('pin',new T.BufferAttribute(pin||new Float32Array(n),1));if(!auv){auv=new Float32Array(n*2)}g.setAttribute('auv',new T.BufferAttribute(auv,2));geos.push(g);return g}
 // a wall: grid over (u along the wall, height). Returns a function giving the cloth's world position at (u,y) so ties and bags can sit on it.
 function wall(o){const g0=geos.length;const sk=o.skirt??.32,L=o.L,nu=Math.ceil(L/.045),nv=Math.ceil((TOP+sk)/.05),rc=o.rect,ph=o.ph;
  const s=L/Math.max(2,Math.round(L/.42));o.s=s;// tie spacing along the top hem
  const folds=[[.17,.01],[.29,.02],[.47,.032],[.8,.036],[1.4,.028]].map(([l,a])=>[l*r(.85,1.15),a*r(.7,1.3),r(0,6.3),r(-.4,.4)]);
  function bayAt(u){let i=0;while(i<o.posts.length-2&&u>o.posts[i+1])i++;const a=o.posts[i],b=o.posts[i+1];return Math.sin(Math.PI*clamp((u-a)/(b-a),0,1))}
  function disp(u,yr){const yy=clamp(yr,0,TOP),bay=bayAt(u),dTop=Math.exp(-(TOP-yy)/.28),dBot=Math.exp(-Math.max(0,yy-.05)/.3);
   const tf=fr(u/s),scal=Math.pow(Math.sin(Math.PI*tf),1.3);
   let y=yr-.055*scal*Math.exp(-(TOP-yy)/.45);// the hem droops between the bungees; the cloth below follows it down
   // hanging folds: a few wavelengths, meandering a little with height; strongest under the ties and where the cloth bunches at the bottom
   let f=0;for(const[l,a,p,lean]of folds){const um=u+lean*(TOP-yy)*.12+.035*Math.sin(yy*2.1+p)+.015*Math.sin(yy*5.7+ph);f+=a*Math.sin(6.2832*um/l+p)}
   f*=(.32+.9*dTop+1.1*dBot+.25*Math.sin(u*1.9+ph))*(.35+.65*Math.sqrt(bay));
   const pull=Math.sin(6.2832*u/s+1.57)*.012*dTop;// pull creases fanning down from each grommet
   let n=f+pull+.03*scal*dTop;
   n+=(.012*Math.sin(u*7.1+yy*4.3+ph)*Math.sin(u*2.3-yy*5.1+ph*1.7)+.008*Math.sin(u*13.-yy*9.+ph*3.))*(.4+.6*bay);
   for(const[cu,sg]of[[0,1],[L,-1]]){const dc=Math.hypot(u-cu,TOP-yy);n+=.016*Math.sin((sg*(u-cu)*.7+(TOP-yy)*.7)*6.2832/.11+ph)*Math.exp(-dc/.32)}
   const vy=clamp((yy-.1)/(TOP-.1),0,1);
   if(o.press>0)n+=o.press*.13*bay*Math.pow(Math.sin(Math.PI*vy),.7)*(1.25-vy*.6);// bagging out between the posts, lowest part fullest
   else{const g1=yy<GIRT?(yy-.1)/(GIRT-.1):(yy-GIRT)/(TOP-GIRT);n+=o.press*.075*bay*Math.sin(Math.PI*clamp(g1,0,1))}// wind pressing it onto the frame
   if(Math.abs(yy-GIRT)<.07||Math.abs(yy-H)<.05||bay<.12)n=Math.max(n,.014);// never through the frame
   let pin=Math.pow(bay,.7)*Math.pow(Math.sin(Math.PI*clamp((yy-.28)/(TOP-.33),0,1)),.8);
   if(o.hole){const d=Math.hypot(u-o.hole.u,yy-o.hole.y);n+=.03*Math.exp(-(((d-o.hole.r)/.09)**2));pin*=sm(o.hole.r,o.hole.r+.5,d)}
   if(yr<.07){const s2=.07-yr;y=.02+.025*Math.abs(Math.sin(u*9.3+ph))*Math.min(1,s2*9);n=n+s2*1.05+.03*Math.sin(u*6.1+ph);pin=0}// the skirt turns out onto the ground
   if(o.duct){const du=Math.abs(u-o.duct.u),rd=o.duct.r,yp=(du<rd?rd+Math.sqrt(rd*rd-du*du):rd*(1-sm(rd,rd+.32,du)))+.012;
    if(y<yp){y=yp;n=Math.max(n,.02)+(du<rd?.04:0)}pin*=sm(.1,.6,du)}
   if(o.free&&u<.12)pin=Math.max(pin,(.12-u)*4*sm(.2,1.2,yy));// the free edge at the door jamb flaps
   return[y,n,pin]}
  o.at=(u,yr,dn=0)=>{const[y,n]=disp(u,yr);return o.o.clone().addScaledVector(o.U,u).addScaledVector(o.N,n+dn).setY(y)};
  const cnt=(nu+1)*(nv+1),P=new Float32Array(cnt*3),UV=new Float32Array(cnt*2),AU=new Float32Array(cnt*2),PIN=new Float32Array(cnt);
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const k=j*(nu+1)+i,u=i/nu*L,yr=-sk+j/nv*(TOP+sk),[y,n,pin]=disp(u,yr);
   const p=o.o.clone().addScaledVector(o.U,u).addScaledVector(o.N,n);P.set([p.x,y,p.z],k*3);PIN[k]=pin;
   UV.set([u*.55+ph,yr*.55],k*2);AU.set([(rc[0]+u/L*rc[2])/1024,1-(rc[1]+(1-j/nv)*rc[3])/1024],k*2)}
  const idx=[];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;
   if(o.hole){const uc=(i+.5)/nu*L,yc=-sk+(j+.5)/nv*(TOP+sk);if(Math.hypot(uc-o.hole.u,yc-o.hole.y)<o.hole.r)continue}
   idx.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(UV,2));g.setIndex(idx);g.computeVertexNormals();
  const SH=new Float32Array(cnt);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu*L,yr=-sk+j/nv*(TOP+sk),e=.012,a=disp(u-e,yr)[1],b=disp(u+e,yr)[1],c0=disp(u,yr)[1],slope=(b-a)/(2*e),curv=(a+b-2*c0)/(e*e);
   SH[j*(nu+1)+i]=clamp(1-Math.min(.5,Math.abs(slope)*.9)-clamp(-curv*.012,0,.3)+clamp(curv*.006,0,.12),.3,1.12)}
  finish(g,o.col||ORANGE,PIN,AU,SH);
  // its light map: hems, frame lines, grommets, seams, tape, tears
  const cx=u=>rc[0]+u/L*rc[2],cy=yr=>rc[1]+(1-(yr+sk)/(TOP+sk))*rc[3],pu=rc[2]/L,pv=rc[3]/(TOP+sk);
  ag.save();ag.beginPath();ag.rect(rc[0],rc[1],rc[2],rc[3]);ag.clip();
  const band=(u0,u1,y0,y1,v,bl)=>{ag.filter=`blur(${bl||0}px)`;ag.fillStyle=`rgb(${v},${v},${v})`;ag.fillRect(cx(u0),cy(y1),(u1-u0)*pu,(y1-y0)*pv)};
  band(0,L,TOP-.045,TOP+.1,70,1);band(-.1,.03,-sk,TOP,70,1);band(L-.03,L+.1,-sk,TOP,70,1);// hems (double layer)
  for(const u of o.posts)band(u-.03,u+.03,-.1,TOP,o.press<0?14:22,2.5);// posts right behind the cloth
  band(-.1,L+.1,H-.03,H+.03,18,2);// top rail
  const gl=o.girt??[0,L];band(gl[0],gl[1],GIRT-.028,GIRT+.028,o.press<0?18:55,o.press<0?2.5:6);// girt: sharp where the cloth is pressed onto it
  if(o.seam!=null){band(o.seam-.14,o.seam+.14,-.1,TOP,92,3);band(o.seam+.12,o.seam+.15,-.1,TOP,40,1)}// two tarps overlapping on a post
  ag.filter='blur(1px)';ag.fillStyle='rgb(10,10,10)';for(let u=0;u<=L+.01;u+=s){ag.beginPath();ag.arc(cx(clamp(u,.025,L-.025)),cy(TOP-.025),Math.max(2,.014*pu),0,7);ag.fill()}
  for(const t of o.tape||[]){ag.save();ag.filter='blur(.6px)';ag.translate(cx(t[0]),cy(t[1]));ag.rotate(t[4]||0);ag.fillStyle='rgb(26,26,26)';ag.fillRect(-t[2]*pu/2,-t[3]*pv/2,t[2]*pu,t[3]*pv);ag.restore()}
  if(o.hole){ag.filter='blur(2px)';ag.strokeStyle='rgb(30,30,30)';ag.lineWidth=.05*pu;ag.beginPath();ag.ellipse(cx(o.hole.u),cy(o.hole.y),(o.hole.r+.035)*pu,(o.hole.r+.035)*pv,0,0,7);ag.stroke()}
  ag.globalCompositeOperation='lighter';ag.filter='blur(1.5px)';ag.fillStyle='rgb(0,255,0)';
  for(const t of o.tears||[]){ag.save();ag.translate(cx(t[0]),cy(t[1]));ag.rotate(t[3]);ag.beginPath();ag.ellipse(0,0,t[2]*pu,.006*pv+1,0,0,7);ag.fill();ag.restore()}
  ag.restore();ag.globalCompositeOperation='source-over';ag.filter='none';
  o.gi=[g0,geos.length];return o}
 // walls (front faces point out: U x up = N), posts listed in u
 const PZ=[-X,-.6,.6,X];
 const WZ=wall({o:V(-X-.035,0,Z),U:V(1,0,0),N:V(0,0,1),L:2*X+.07,posts:PZ.map(x=>x+X+.035),press:.75,ph:.3,rect:[0,0,512,440],hole:{u:X+.035,y:PY,r:PR+.035},seam:-.6+X+.035,
  tape:[[2.45,1.62,.22,.05,.3],[2.5,1.55,.05,.2,-.2]],tears:[[.45,1.85,.03,.9]]});
 const WZm=wall({o:V(X+.035,0,-Z),U:V(-1,0,0),N:V(0,0,-1),L:2*X+.07,posts:PZ.map(x=>X+.035-x).reverse(),press:.5,ph:2.1,rect:[512,0,512,440],hole:{u:X+.035,y:PY,r:PR+.035}});
 const WXm=wall({o:V(-X,0,-Z-.035),U:V(0,0,1),N:V(-1,0,0),L:2*Z+.07,posts:[-Z,0,Z].map(z=>z+Z+.035),press:-1,ph:4.2,rect:[0,440,512,440],duct:{u:1.085,r:.16},seam:Z+.035,tears:[[2.6,1.3,.025,.4]]});
 const WX=wall({o:V(X,0,D0+.07),U:V(0,0,-1),N:V(1,0,0),L:D0+.07+Z+.035,posts:[.07,D0+.07+Z],press:.9,ph:5.7,rect:[512,440,320,440],free:1,
  tape:[[.75,.95,.18,.05,-.15]],tears:[[1.05,1.62,.02,2.1]]});
 // roof: white poly tarp over three rafters and a ridge pipe, sagging in each bay, overhanging the walls
 const RH=H+.5,roofAt=[];
 for(const sx of[-1,1]){const E=V(sx*(X+.13),H-.02,0),Rg=V(0,RH+.03,0),dir=Rg.clone().sub(E),nr=V(sx*dir.y,-sx*0+Math.abs(dir.x),0).normalize();
  const nz=64,nt=22,z0=-Z-.13,z1=Z+.13,cnt=(nz+1)*(nt+1),P=new Float32Array(cnt*3),UV=new Float32Array(cnt*2),AU=new Float32Array(cnt*2),PIN=new Float32Array(cnt),SN=new Float32Array(cnt*3);
  const rc=sx<0?[0,880,480,144]:[480,880,480,144],te=.13/(X+.13);
  for(let j=0;j<=nt;j++)for(let i=0;i<=nz;i++){const k=j*(nz+1)+i,t=j/nt,z=lerp(z0,z1,i/nz),inZ=z>-Z&&z<Z,bz=inZ?Math.sin(Math.PI*fr((z+Z)/Z)):0,bt=Math.sin(Math.PI*clamp((t-te)/(1-te),0,1));
   let sag=.085*Math.pow(bz,.9)*Math.pow(bt,.8)+.006*Math.sin(z*13+t*7+sx);
   const p=E.clone().lerp(Rg,t).addScaledVector(nr,-sag);p.z=z;
   if(t<te)p.y-=(te-t)*1.1+.01*Math.sin(z*17);// the overhang flops down over the eave
   if(!inZ)p.y-=(Math.abs(z)-Z)*.6*(1-t*.6);
   P.set([p.x,p.y,p.z],k*3);PIN[k]=.5*bz*bt+(t<te?.6:0);UV.set([z*.55,t*1.6*.55+sx],k*2);AU.set([(rc[0]+(z-z0)/(z1-z0)*rc[2])/1024,1-(rc[1]+(1-t)*rc[3])/1024],k*2);
   // snow lying in the sags, thin on the steep parts and gone over the rafters
   const dep=.018+.11*Math.pow(bz*bt,1.6)*(.75+.35*Math.sin(z*4.1+t*5+sx*2))-.035;SN.set([p.x,p.y+dep+.012,p.z],k*3)}
  const idx=[];for(let j=0;j<nt;j++)for(let i=0;i<nz;i++){const a=j*(nz+1)+i,b=a+1,c=a+nz+1,d=c+1;sx>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(UV,2));g.setIndex(idx);g.computeVertexNormals();finish(g,[.62,.6,.55],PIN,AU);
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(SN,3));sg.setAttribute('uv',new T.BufferAttribute(UV.slice(),2));sg.setIndex(idx);sg.computeVertexNormals();roofAt.push(sg);
  // roof light map: rafters, ridge and eave rail as dark lines
  const cx=z=>rc[0]+(z-z0)/(z1-z0)*rc[2],cy=t=>rc[1]+(1-t)*rc[3];ag.save();ag.beginPath();ag.rect(...rc);ag.clip();ag.filter='blur(2px)';ag.fillStyle='rgb(20,20,20)';
  for(const z of[-Z,0,Z])ag.fillRect(cx(z)-4,rc[1],8,rc[3]);ag.fillRect(rc[0],cy(.97)-2,rc[2],8);ag.fillRect(rc[0],cy(te)-3,rc[2],6);ag.restore();ag.filter='none'}
 // the door flap, rolled up and bungeed under the eave, sagging between the ties, one corner come loose and hanging
 {const pts=[],n=26;for(let i=0;i<=n;i++){const t=i/n,z=lerp(D0-.02,Z+.05,t),sag=.05*Math.abs(Math.sin(Math.PI*(t-.22)/.56))*(t>.22&&t<.78?1:.5);pts.push(V(X+.08+.012*Math.sin(t*9),H-.14-sag,z))}
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.066,12),P=g.attributes.position,N=g.attributes.normal;
  const RS=new Float32Array(P.count);for(let i=0;i<P.count;i++){const j=Math.floor(i/13),a=i%13,z=P.getZ(i),pinch=Math.min(...[D0+.4,Z-.4].map(q=>Math.abs(z-q))),sp=Math.sin(a/12*6.2832+z*21.);
   const w=.008*Math.sin(j*.9+a*.7)+.012*Math.sin(j*.23)+(a<3||a>10?.01:0)+.006*sp-.03*Math.exp(-((pinch/.05)**2));P.setXYZ(i,P.getX(i)+N.getX(i)*w,P.getY(i)+N.getY(i)*w,P.getZ(i)+N.getZ(i)*w);RS[i]=.62+.3*(sp*.5+.5)}
  g.computeVertexNormals();const au=new Float32Array(P.count*2).fill(1000/1024);for(let i=0;i<P.count;i++)au[i*2+1]=1-1000/1024;finish(g,ORANGE,new Float32Array(P.count).fill(.08),au,RS);
  ag.fillStyle='rgb(14,14,14)';ag.fillRect(980,980,44,44);
}
 occT.needsUpdate=true;

 // ---------- the cloth material: standard lighting outside, light from inside added as emission, wind in the vertex shader
 const cloth=new T.MeshStandardMaterial({map:ld('hoard_tarp',[1,1],true),normalMap:ld('hoard_tarp_nor',[1,1]),normalScale:new T.Vector2(.7,.7),roughness:.58,metalness:0,vertexColors:true,side:T.DoubleSide,emissive:0xffffff,emissiveMap:occT});
 cloth.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float pin;attribute vec2 auv;uniform float time;varying vec3 vWP;varying vec3 vWN;varying vec2 vAuv;
float wnd(vec3 p){float g=.55+.45*sin(time*.53)*sin(time*.31+1.);
 return g*(.6*sin(time*1.9+p.x*1.7+p.z*1.3+p.y*.9)+.28*sin(time*3.3-p.x*3.1+p.y*2.3+p.z*2.7)+.12*sin(time*5.9+(p.x+p.z)*5.3-p.y*4.1))*.032;}`)
  .replace('#include <beginnormal_vertex>',`vec3 objectNormal=vec3(normal);float wD=0.;
 if(pin>.001){vec3 Nn=normalize(normal);vec3 Tn=normalize(abs(Nn.y)<.9?cross(vec3(0.,1.,0.),Nn):vec3(1.,0.,0.));vec3 Bn=cross(Nn,Tn);
  float w0=wnd(position);wD=pin*w0;float wt=pin*wnd(position+Tn*.06),wb=pin*wnd(position+Bn*.06);objectNormal=normalize(Nn-Tn*(wt-wD)/.06-Bn*(wb-wD)/.06);}`)
  .replace('#include <begin_vertex>','vec3 transformed=vec3(position)+normal*wD;vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);vAuv=auv;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 grA,grB;varying vec3 vWP;varying vec3 vWN;varying vec2 vAuv;
float segD(vec3 a,vec3 b,vec3 c){vec3 ab=b-a;float t=clamp(dot(c-a,ab)/dot(ab,ab),0.,1.);return length(a+ab*t-c);}
float segD2(vec2 a,vec2 b,vec2 c){vec2 ab=b-a;float t=clamp(dot(c-a,ab)/dot(ab,ab),0.,1.);return length(a+ab*t-c);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
 vec3 tarpCol=diffuseColor.rgb;float nz=texture2D(map,vUv*2.3).r;
 float snowA=smoothstep(.3,.12,vWP.y+(nz-.86)*.9+.06*sin(vWP.x*9.+vWP.z*7.)+.03*sin(vWP.x*31.-vWP.z*23.))*(gl_FrontFacing?1.:.25);
 snowA=max(snowA,smoothstep(.06,.02,vWP.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),snowA);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,snowA);')
  .replace('#include <emissivemap_fragment>',`
 vec4 oc=texture2D(emissiveMap,vAuv);float tr=oc.r*2.;float lk=max(0.,oc.g-oc.r)*2.;
 float k=clamp((emissive.r-2.4)/2.,0.,2.);
 vec3 Nw=normalize(vWN);
 vec3 A=vec3(-.04,.86,0.);vec3 dA=vWP-A;float da=length(dA);
 float sh=smoothstep(.15,.215,segD2(A.xy,vWP.xy,vec2(0.,.66)));// the pipe shades everything below the arc
 sh*=smoothstep(.17,.3,segD(A,vWP,grA))*smoothstep(.09,.15,segD(A,vWP,grB));// Griff's body and head
 float ci=abs(dot(Nw,dA/da));
 vec3 E=vec3(1.,.93,.95)*k*30.*sh*(.3+.7*ci)/(da*da*da*da+.08);
 vec3 Lp=vec3(-.9,2.05,-1.2);vec3 dl=vWP-Lp;float dd=dot(dl,dl);
 E+=vec3(1.,.64,.38)*(.32+2.4*(.35+.65*abs(dot(Nw,normalize(dl))))/(dd*1.4+.35));
 E+=vec3(1.,.55,.3)*.4*smoothstep(1.3,.1,vWP.y);// heater air and the warm floor
 float wf=1.-smoothstep(.2,.6,fwidth(vUv.x*150.));tr*=1.+.22*wf*sin(vUv.x*942.5)*sin(vUv.y*942.5);// the woven scrim shows when backlit, close up
 totalEmissiveRadiance=tarpCol*E*tr*(1.-snowA*.8)+vec3(1.,.55,.25)*max(E.r-2.2,0.)*.12*tr*(1.-snowA)+snowA*E*vec3(.6,.42,.3)*.3*tr+lk*E*vec3(1.,.75,.5)*.5;
 if(!gl_FrontFacing)totalEmissiveRadiance*=.5;`)};
 if(window.HOARD_OPEN_BACK){// the back flap rolled up and tied at the top rail, so a joint can swing in through the end
  geos.splice(WZm.gi[0],WZm.gi[1]-WZm.gi[0]);const rl=new T.Mesh(new T.CylinderGeometry(.11,.11,2*X+.1,16),new T.MeshStandardMaterial({color:0xb2340a,roughness:.7}));rl.rotation.z=Math.PI/2;rl.position.set(0,TOP-.06,-Z-.06);rl.castShadow=true;scene.add(rl)}
 const cg=T.BufferGeometryUtils.mergeBufferGeometries(geos.map(g=>g.index?g:g));
 const cm=new T.Mesh(cg,cloth);cm.castShadow=true;cm.receiveShadow=true;scene.add(cm);
 TARPS=[cloth];
 // snow lying in the roof sags
 const snowM=new T.MeshStandardMaterial({color:0xd0d7e0,roughness:.92,map:M.hsnow.map});
 const rs=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(roofAt),snowM);rs.receiveShadow=true;scene.add(rs);

 // ---------- frame: 1-1/2" galvanised pipe, scaffold clamps at the joints
 M.hgalv=new T.MeshStandardMaterial({map:ld('hoard_galv',[1,4],true),color:0xc9ced2,roughness:.48,metalness:.65});
 const k=new Kit(),pr=.024,pc=(x,z)=>V(x-Math.sign(x)*.028*(Math.abs(x)>=X-.01?1:0),0,z-Math.sign(z)*.028*(Math.abs(z)>=Z-.01?1:0));
 const posts=[[-X,-Z],[X,-Z],[-X,Z],[X,Z],[-.6,Z],[.6,Z],[-.6,-Z],[.6,-Z],[-X,0],[X,D0]];
 for(const[x,z]of posts){const p=pc(x,z);k.cylY('hgalv',pr,H,p.x,H/2,p.z,8);k.box('hgalv',p.x-.06,p.x+.06,0,.01,p.z-.06,p.z+.06)}
 const c=[pc(-X,-Z),pc(X,-Z),pc(X,Z),pc(-X,Z)];for(let i=0;i<4;i++){const a=c[i].clone().setY(H),b=c[(i+1)%4].clone().setY(H);k.rod('hgalv',a,b,pr,8)}
 const gr=(a,b)=>k.rod('hgalv',a.clone().setY(GIRT),b.clone().setY(GIRT),pr,8);gr(c[0],c[1]);gr(c[1],pc(X,D0));gr(c[2],c[3]);gr(c[3],c[0]);
 for(const z of[-Z,0,Z]){const zz=pc(X,z).z,top=V(0,RH,zz);k.rod('hgalv',V(c[0].x,H,zz),top,pr,8);k.rod('hgalv',V(c[1].x,H,zz),top,pr,8)}
 k.rod('hgalv',V(0,RH,c[0].z),V(0,RH,c[2].z),pr,8);
 for(const[x,z]of posts){const p=pc(x,z);for(const y of[H,GIRT])if(y===H||!(x===X&&z>D0))k.box('hgalv',p.x-.03,p.x+.03,y-.04,y+.04,p.z-.03,p.z+.03)}
 k.build(scene);

 // ---------- ties: bungees over the rail at every grommet, rope guys on the corners, brass grommets
 const tie=[],TC=[[.03,.03,.035],[.55,.04,.03],[.04,.12,.5],[.5,.45,.03],[.03,.03,.035],[.1,.35,.08]];
 const vc=(g,cl)=>{g=g.index?g.toNonIndexed():g;for(const a of Object.keys(g.attributes))if(!['position','normal'].includes(a))g.deleteAttribute(a);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(cl,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));tie.push(g)};
 const rodG=(a,b,rr,seg=5)=>{const d=b.clone().sub(a),l=d.length(),g=new T.CylinderGeometry(rr,rr,l,seg,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return g};
 const path=(pts,rr,cl,seg=5)=>{for(let i=0;i<pts.length-1;i++)vc(rodG(pts[i],pts[i+1],rr,seg),cl)};
 const grom=(p,n)=>{const g=new T.TorusGeometry(.011,.0035,4,8);g.lookAt(n);g.translate(p.x,p.y,p.z);vc(g,[.42,.3,.12])};
 for(const w of[WZ,WZm,WXm,WX]){for(let u=0;u<=w.L+.01;u+=w.s){const uu=clamp(u,.025,w.L-.025),gp=w.at(uu,TOP-.025,.006),rail=w.o.clone().addScaledVector(w.U,uu).addScaledVector(w.N,-.03).setY(H);
   grom(gp,w.N);const cl=TC[Math.floor(r(0,TC.length))];path([gp,gp.clone().addScaledVector(w.N,.012).setY(H+.035),rail.clone().setY(H+.032).addScaledVector(w.N,-.015),rail.clone().addScaledVector(w.N,-.03).setY(H-.03)],.0055,cl)}
  for(const ue of[.02,w.L-.02])for(const y of[.45,1.05,1.65]){if(w===WX&&ue<.1)continue;const gp=w.at(ue,y,.006);grom(gp,w.N);const post=gp.clone().addScaledVector(w.N,-.07);path([gp,gp.clone().addScaledVector(w.N,.01).addScaledVector(w.U,ue<.5?-.03:.03),post],.005,TC[Math.floor(r(0,TC.length))])}}
 // the free edge at the door jamb: three bungees to the jamb post
 for(const y of[.4,1.0,1.6]){const gp=WX.at(.02,y,.006);grom(gp,WX.N);path([gp,V(X-.028,y+.02,D0-.03),V(X-.06,y,D0)],.005,TC[1])}
 // bungees round the rolled flap and up to the eave rail
 for(const z of[D0+.4,Z-.4]){const g=new T.TorusGeometry(.095,.006,4,16);g.translate(X+.08,H-.14,z);vc(g,TC[2]);path([V(X+.08,H-.05,z),V(X+.05,H+.03,z),V(X-.03,H+.03,z)],.0055,TC[2])}
 // yellow poly rope guys from the top corners to rebar stakes with orange caps
 for(const[cx,cz,dx,dz]of[[X,Z,.75,.55],[X,-Z,.8,-.5],[-X,Z,-.6,.7]]){const a=V(cx+Math.sign(cx)*.02,H-.02,cz+Math.sign(cz)*.02),b=V(cx+dx,.08,cz+dz),m=a.clone().lerp(b,.5).add(V(0,-.06,0));
  const cu=new T.QuadraticBezierCurve3(a,m,b);path(cu.getPoints(8),.005,[.62,.5,.05],4);vc(rodG(b.clone().setY(-.05),b.clone().setY(.2),.007,5),[.15,.08,.05]);
  const cap=new T.SphereGeometry(.025,8,5,0,6.3,0,1.7);cap.translate(b.x,.2,b.z);vc(cap,[.9,.2,.02])}
 const tm=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(tie),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.1}));tm.castShadow=true;scene.add(tm);

 // ---------- snow drifted against the skirts (deepest on the windward -x side), not across the door
 const snowTop=(m,lo=.5,amt=.9)=>{m.customProgramCacheKey=()=>'hst'+lo+'_'+amt;m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;varying float vNy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;vNy=normalize(mat3(modelMatrix)*normal).y;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;varying float vNy;').replace('#include <color_fragment>','#include <color_fragment>\nfloat sn=smoothstep('+lo+','+(lo+.35)+',vNy+.25*sin(vWq.x*23.+vWq.z*19.)*sin(vWq.z*31.-vWq.x*7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),sn*'+amt+');')}};
 const drifts=[];function driftH(w,u,s){const hm=w.dh*(.72+.22*Math.sin(u*2.3+w.ph)+.1*Math.sin(u*7.7+w.ph*2))*sm(w.d0,w.d0+.35,u)*sm(w.d1,w.d1-.35,u),ww=w.dw*(.85+.2*Math.sin(u*1.7+w.ph));
  return s<0?hm:hm*Math.pow(clamp(1-s/ww,0,1),1.7)+.008*Math.sin(u*19+s*23)}
 WZ.dh=.34;WZ.dw=.75;WZ.d0=-.25;WZ.d1=WZ.L+.25;WZm.dh=.34;WZm.dw=.8;WZm.d0=-.25;WZm.d1=WZm.L+.25;WXm.dh=.42;WXm.dw=1.1;WXm.d0=-.3;WXm.d1=WXm.L+.3;WX.dh=.28;WX.dw=.6;WX.d0=.05;WX.d1=WX.L+.25;
 for(const w of[WZ,WZm,WXm,WX]){const nu=Math.ceil((w.d1-w.d0)/.06),ns=12,P=new Float32Array((nu+1)*(ns+1)*3),UV=new Float32Array((nu+1)*(ns+1)*2),idx=[];
  for(let j=0;j<=ns;j++)for(let i=0;i<=nu;i++){const u=lerp(w.d0,w.d1,i/nu),s=lerp(-.1,w.dw*1.1,j/ns),p=w.o.clone().addScaledVector(w.U,u).addScaledVector(w.N,s);const kk=j*(nu+1)+i;P.set([p.x,driftH(w,u,s)-.025,p.z],kk*3);UV.set([p.x*.5,p.z*.5],kk*2)}
  for(let j=0;j<ns;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(UV,2));g.setIndex(idx);g.computeVertexNormals();drifts.push(g)}
 const dmat=M.hsnow.clone();dmat.emissive=new T.Color(2.4,1.9,1.6);dmat.emissiveMap=occT;
 dmat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDw=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDw;').replace('#include <emissivemap_fragment>',`float k=clamp((emissive.r-2.4)/2.,0.,2.);
   float dw=length(max(abs(vDw.xz)-vec2(${X},${Z}),0.));
   totalEmissiveRadiance=vec3(1.,.58,.32)*(.45+.6*k)*exp(-dw*3.)*smoothstep(.0,.25,vDw.y+.1)*diffuseColor.rgb;`)};
 const dm=new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(drifts),dmat);TARPS.push(dmat);dm.name='hoardDrift';dm.receiveShadow=true;scene.add(dm);
 // trampled snow in the doorway, pushed up into a low lip each side
 // ---------- sandbags and timbers on the skirt
 M.hbag=new T.MeshStandardMaterial({map:ld('hoard_bag',[2,1],true),normalMap:ld('hoard_bag_nor',[2,1]),color:0xb8a98a,roughness:.95});snowTop(M.hbag);
 M.hwood=new T.MeshStandardMaterial({map:ld('hoard_wood',[2,.3],true),normalMap:ld('hoard_wood_nor',[2,.3]),color:0xb09878,roughness:.95});snowTop(M.hwood);
 const bk=new Kit(),bagG=()=>{const g=new T.SphereGeometry(1,12,8),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),f=1+.08*Math.sin(x*5+z*3+sd%7)+.05*Math.sin(z*9);P.setXYZ(i,x*f,(y<0?y*.4:y)*f,z*f*(1-.15*Math.abs(x)))}g.computeVertexNormals();return g};
 const bag=(w,u,s,rot=0)=>{const p=w.o.clone().addScaledVector(w.U,u).addScaledVector(w.N,s);p.y=Math.max(.02,driftH(w,u,s)-.05);bk.add('hbag',bagG(),p,[r(-.1,.1),Math.atan2(w.U.x,w.U.z)+Math.PI/2+rot+r(-.25,.25),r(-.08,.08)],V(.3,.11,.19))};
 for(const u of[.25,.95,2.35,2.85])bag(WZ,u,.22);bag(WZ,1.7,.2,.6);
 for(const u of[.3,1.3,2.4])bag(WZm,u,.25);for(const u of[.5,1.6,2.9])bag(WXm,u,.3);bag(WX,.35,.2);bag(WX,1.28,.2,.3);bag(WX,1.33,.24,-.1);
 const plank=(w,u0,u1,s,yo,w0=.15,t0=.045,tilt=0)=>{const a=w.o.clone().addScaledVector(w.U,u0).addScaledVector(w.N,s),b=w.o.clone().addScaledVector(w.U,u1).addScaledVector(w.N,s+tilt);
  a.y=Math.max(.025,driftH(w,u0,s)-.02)+yo;b.y=Math.max(.025,driftH(w,u1,s)-.02)+yo;const m=a.clone().lerp(b,.5),d=b.clone().sub(a),g=new T.BoxGeometry(w0,t0,d.length());
  g.lookAt(d);g.translate(m.x,m.y,m.z);bk.add('hwood',g)};
 plank(WZ,1.05,2.6,.34,0);plank(WZ,1.2,2.75,.5,.0,.1,.1,.05);plank(WZm,.5,2.3,.4,0);plank(WXm,.3,2.6,.5,.05);
 bk.build(scene);

 // ---------- heater: indirect-fired construction heater on a skid off the windward -x side, a ribbed duct going in under the skirt
 M.hheat=new T.MeshStandardMaterial({color:0xc7901a,roughness:.5,metalness:.35});grime(M.hheat);M.hdark=new T.MeshStandardMaterial({color:0x232528,roughness:.65,metalness:.4});
 M.hduct=new T.MeshStandardMaterial({color:0x1c1d1f,roughness:.5});snowTop(M.hduct,.78,.55);M.hlabel=new T.MeshStandardMaterial({color:0xe9e6de,roughness:.6});
 const hx=-2.65,hz=-.8,hk=new Kit();
 hk.box('hdark',hx-.42,hx+.42,0,.08,hz-.75,hz+.75).box('hdark',hx-.36,hx+.36,.08,.38,hz-.6,hz+.6);// skid and fuel tank
 hk.box('hheat',hx-.36,hx+.36,.38,1.12,hz-.62,hz+.62);hk.box('hdark',hx-.37,hx+.37,1.1,1.14,hz-.63,hz+.63);
 for(let i=0;i<7;i++)hk.box('hdark',hx-.375,hx-.36,.55+i*.06,.575+i*.06,hz+.1,hz+.5);// intake louvres
 hk.box('hdark',hx-.4,hx-.36,.7,.96,hz-.45,hz-.2).box('hlabel',hx-.37,hx-.362,.45,.6,hz-.5,hz-.15).box('hlabel',hx+.362,hx+.37,.5,.65,hz-.45,hz-.1);// control box, warning label
 hk.cylY('hdark',.075,.85,hx-.1,1.55,hz-.4,10).cylY('hdark',.12,.05,hx-.1,1.99,hz-.4,10);// flue and rain cap
 hk.add('hdark',new T.CylinderGeometry(.175,.175,.14,14),V(hx+.42,.72,hz+.2),[0,0,Math.PI/2]);// outlet collar
 hk.add('hsnow',new T.BoxGeometry(.7,.04,1.2),V(hx,1.16,hz),[0,0,.0]);hk.build(scene);
 {const pts=[V(hx+.5,.72,hz+.2),V(hx+.8,.58,hz+.22),V(-1.85,.26,-.62),V(-1.6,.17,-.57),V(-X-.08,.16,-.55),V(-1.15,.17,-.5),V(-.95,.24,-.42)];
  const cu=new T.CatmullRomCurve3(pts),len=cu.getLength(),seg=2*Math.round(len/.06),rs2=12,g=new T.TubeGeometry(cu,seg,.155,rs2),P=g.attributes.position,N=g.attributes.normal;
  for(let i=0;i<P.count;i++){const j=Math.floor(i/(rs2+1)),w=(j%2?.009:-.006)+(P.getY(i)<.15?-.02*(.15-P.getY(i))/.15:0);P.setXYZ(i,P.getX(i)+N.getX(i)*w,P.getY(i)+N.getY(i)*w,P.getZ(i)+N.getZ(i)*w)}
  g.computeVertexNormals();const d=new T.Mesh(g,M.hduct);d.castShadow=d.receiveShadow=true;scene.add(d)}
 const pilot=glowSprite([.4,2.2,.6],.06,V(hx-.41,.9,hz-.38));
 // heater exhaust: a slow plume of vapour off the flue
 const VAP=[],vapT=softSprite('rgba(255,255,255,.9)','rgba(255,255,255,0)','rgba(255,255,255,.35)');
 for(let i=0;i<6;i++){const s=new T.Sprite(new T.SpriteMaterial({map:vapT,color:0xb9c0c8,transparent:true,depthWrite:false,opacity:0}));s.userData.l=i*.75;scene.add(s);VAP.push(s)}

 // ---------- inside: work light on the back rail, the warm light and the arc
 const lk=new Kit();lk.box('hdark',-1.02,-.78,2.08,2.22,-1.3,-1.2);lk.build(scene);
 glowSprite([3,2.6,2],.35,V(-.9,2.12,-1.18));
 // a propane bottle against the wall, a rod can and a bucket of stubs by the door
 const pk=new Kit();propaneKit(pk,1.85,-.9);rodPail(pk,1.0,2.05).cylY('bucket',.15,.36,1.25,.18,2.15,14,.17);pk.build(scene);

 const GH={head:null,next:0};
 STEPS.push((dt,t)=>{U.time.value=t;
  // shadows on the cloth follow whoever is crouched at the joint
  if(!GH.head&&t>GH.next&&!window.PLAY){GH.next=t+2;scene.traverse(o=>{if(GH.head||!o.isBone||!/^head$/i.test(o.name))return;const p=o.getWorldPosition(V(0,0,0));if(Math.hypot(p.x,p.z)<1.1){GH.head=o;let r0=o;while(r0.parent&&r0.parent!==scene)r0=r0.parent;GH.root=r0}})}
  if(GH.head){const h=GH.head.getWorldPosition(V(0,0,0)),b=GH.root.position;U.grB.value.copy(h);U.grA.value.set(lerp(b.x,h.x,.3),lerp(.4,h.y,.45),lerp(b.z,h.z,.3))}
  for(const s of VAP){const u=s.userData;u.l+=dt;if(u.l>4.5)u.l-=4.5;const f=u.l/4.5;s.position.set(hx-.1+f*1.8+Math.sin(u.l*1.7)*.06,2.05+f*1.5,hz-.4+f*.3);s.scale.setScalar(.2+f*1.4);s.material.opacity=.36*Math.sin(f*Math.PI)*(1-f*.4)}})}};
