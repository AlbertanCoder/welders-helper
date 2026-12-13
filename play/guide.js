'use strict';
// play/guide.js: the one "next step" guide (audit 2026-12-11, findings 4 and 24). For the job you're on it shows, all agreeing:
//  - an orange arrow over the thing itself (the pipe end, the clamps on their skid, the welder on the truck, the joint);
//  - an orange ring on the snow where you stand to get the orange button (it goes away once the button's up);
//  - a pointer at the edge of the screen, with the thing's name, whenever the arrow is off screen or behind you.
// It hides while a job is in your hands, a panel is open or a menu is up. The jobs' own arrows are switched off (buff, fitup, welder).
// Spots match each job's own button rule in PLAY.ACTS, so standing in the ring always brings the button up.
// window.GUIDE = {now()} -> {job, label, arrow:{x,y,z}, stand:{x,z}} for the job you're on (tests read it; the pointer carries data-x/z).
(function(){
const PLAY=window.PLAY,S=PLAY.state,V=(x,y,z)=>new THREE.Vector3(x,y,z);
let built=false,ARW=null,RING=null,PTR=null,PTXT=null;
const JOINT_STAND={x:.85,z:-.55};
const END={arrow:()=>V(0,PY+.5,-.2),stand:JOINT_STAND,label:'Pipe end'};
const JOINT={arrow:()=>V(0,PY+.55,0),stand:JOINT_STAND,label:'The joint'};
function welder(){const k=window.AMPS&&AMPS.knob&&AMPS.knob(),st=window.AMPS&&AMPS.stand();return{arrow:()=>k?k.clone().add(V(0,.5,0)):V(7.9,1.6,-2.6),stand:st||{x:7.9,z:-1.75},label:'Welder'}}
// the job you're on: the first one in the order that isn't done
function current(){for(const n of PLAY.JOBS||[]){if(PLAY.job[n])continue;return n}return null}
function spot(n){const F=window.__F;
 if(n==='thaw'||n==='buff'||n==='land')return END;
 if(n==='unclamp'&&F&&F.G.carry&&!PLAY.welder())return{arrow:()=>V(1.05,.75,1.85),stand:{x:1.05,z:1.3},label:'The skid'};// carrying it back
 if(n==='hang'){if(F&&!F.G.carry&&!F.G.placed)return{arrow:()=>V(1.05,.75,1.85),stand:{x:1.05,z:1.3},label:'Clamps'};return{...JOINT,stand:{x:.85,z:.35},label:'The joint',arrow:()=>V(0,PY+.55,0)}}
 if(n==='lineup')return{arrow:()=>V(0,PY+.6,.25),stand:{x:2.1,z:1.0},label:'The joint'};
 if(n==='fit'||n==='hilo'||n==='preheat')return{...JOINT,stand:{x:.85,z:.35}};
 if(n==='check')return{...JOINT,stand:{x:.85,z:.35}};
 if(n==='amps')return welder();
 if(n==='hot'&&window.__HP&&__HP.H.ph==='amps')return welder();
 if((n==='fill'||n==='cap')&&window.__FC&&__FC.JS[n].ph==='amps')return welder();
 if((n==='rootgrind'||n==='brush1'||n==='brush2'||n==='buffcap'||n==='unclamp')&&PLAY.welder&&PLAY.welder())return null;
 if(n==='mark'&&!(PLAY.welder&&PLAY.welder()))return null;// the helper role: Griff walks over and marks it himself// the welder role: your helper's job, nowhere for you to go
 if(n==='tack'||n==='bays'||n==='unclamp'||n==='root'||n==='rootgrind'||n==='hot'||n==='brush1'||n==='fill'||n==='brush2'||n==='cap'||n==='buffcap'||n==='mark')return JOINT;
 return null}
function build(){const T=THREE,mat=new T.MeshBasicMaterial({color:0xff8a2a,fog:false,transparent:true,opacity:.9,depthWrite:false});
 ARW=new T.Mesh(new T.ConeGeometry(.07,.16,16),mat);ARW.rotation.x=Math.PI;ARW.visible=false;ARW.renderOrder=5;scene.add(ARW);
 const rg=new T.RingGeometry(.26,.34,40);rg.rotateX(-Math.PI/2);RING=new T.Mesh(rg,mat);RING.position.y=.03;RING.visible=false;RING.renderOrder=5;scene.add(RING);
 PTR=document.createElement('div');PTR.id='guidePtr';PTR.setAttribute('data-guide','1');PTR.innerHTML='<i></i><span></span>';document.body.appendChild(PTR);PTXT=PTR.querySelector('span');
 const css=document.createElement('style');css.textContent=`
#guidePtr{position:fixed;z-index:4;left:0;top:0;display:none;pointer-events:none;transform:translate(-50%,-50%);text-align:center}
#guidePtr i{display:block;margin:0 auto;width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-bottom:26px solid #ff8a2a;filter:drop-shadow(0 2px 4px rgba(0,0,0,.8))}
#guidePtr span{display:inline-block;margin-top:4px;font:800 13px var(--ui-font,system-ui);letter-spacing:.06em;text-transform:uppercase;color:#fff1c9;background:rgba(11,18,38,.85);border:1px solid #ff8a2a;border-radius:6px;padding:2px 8px;white-space:nowrap}`;
 document.head.appendChild(css);built=true;STEPS.push(step)}
const _p=new THREE.Vector3();
function hideAll(){ARW.visible=false;RING.visible=false;PTR.style.display='none'}
function step(dt,t){if(!built)return;const n=current(),sp=n&&spot(n);
 const busy=!!PLAY.tool||!!(window.AMPS&&AMPS.on())||(window.UI&&UI.screen)||PLAY.paused||PLAY.job.runOff||(document.getElementById('endcard')||{}).style?.display==='flex';
 if(!sp||busy){hideAll();GUIDE.cur=null;return}
 const a=sp.arrow();GUIDE.cur={job:n,label:sp.label,arrow:{x:a.x,y:a.y,z:a.z},stand:sp.stand};
 const act=document.getElementById('act'),btn=act&&act.style.display!=='none'&&!/Step over/.test(act.textContent);
 // once the button's up you're there: the arrow goes (it would loom over your head)
 ARW.visible=!btn;ARW.position.set(a.x,a.y+.05*Math.sin(t*3),a.z);ARW.rotation.y+=dt*1.5;
 RING.visible=!btn;if(RING.visible){RING.position.x=sp.stand.x;RING.position.z=sp.stand.z;const k=1+.08*Math.sin(t*4);RING.scale.set(k,1,k)}
 // the edge pointer: when the arrow is off screen or behind you
 _p.copy(a).project(cam);const behind=_p.z>1,off=behind||Math.abs(_p.x)>.82||Math.abs(_p.y)>.82;
 if(!off||btn){PTR.style.display='none';return}
 let x=_p.x,y=_p.y;if(behind){x=-x;y=-y;if(Math.abs(x)<.05&&Math.abs(y)<.05)y=-1}
 const W=innerWidth,H=innerHeight,cx=W/2,cy=H/2,dx=x*W/2,dy=-y*H/2,L=Math.hypot(dx,dy)||1;
 // kept clear of the job card at the top and the button/stick at the bottom
 const left=40,right=W-40,top=Math.min(H*.3,150),bot=H-(H>W?230:150);let k=1e9;
 if(dx>0)k=Math.min(k,(right-cx)/dx);if(dx<0)k=Math.min(k,(left-cx)/dx);if(dy>0)k=Math.min(k,(bot-cy)/dy);if(dy<0)k=Math.min(k,(top-cy)/dy);
 const px=cx+dx*k,py=cy+dy*k,ang=Math.atan2(dy,dx)+Math.PI/2;
 PTR.style.display='block';PTR.style.left=px+'px';PTR.style.top=py+'px';PTR.querySelector('i').style.transform=`rotate(${ang}rad)`;
 if(PTXT.textContent!==sp.label)PTXT.textContent=sp.label;PTR.dataset.x=a.x.toFixed(2);PTR.dataset.z=a.z.toFixed(2)}
const st0=PLAY.start;PLAY.start=function(){st0();try{build()}catch(e){console.error('guide',e)}};
window.GUIDE={now:()=>GUIDE.cur,current,spot,cur:null};
})();
