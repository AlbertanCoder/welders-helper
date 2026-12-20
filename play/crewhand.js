// The crew hand (Shad 12 Dec, the welder role: "you're Griff all game; a crew hand does the helper's work"). When you're Griff the helper
// is run by the game. His jobs (fix a fit-up you send back, pull the clamp, grind the root, wire-brush the hot pass) share this file: who he
// is, walking him to a spot (over the pipe when it's on the other side, the way Griff goes over), and the line on your job card.
(function(){const PLAY=window.PLAY;if(!PLAY)return;
const H=()=>(window.CREW_S&&CREW_S.byId&&CREW_S.byId.helper)||null;
const on=()=>!!(PLAY.welder&&PLAY.welder()&&H()&&H().drv);
const ZC=2.0,XO=.44;// he goes over the pipe on the grinder side, well past the far end of the grinder rack (STAND.ZS; it ends 1.41 along), the same spot as at the side change (weld.js hSwitch)
const W={plan:null,job:null,line:'',bar:null};
// walk to (x,z), facing ry; across the pipe he walks to his crossing, climbs over and walks on from the far side
function to(x,z,ry){const P=H();if(!P||!P.drv)return;const p=P.root.position,sx=Math.sign(p.x)||1;
 P.reach('r',null);P.reach('l',null);P.drop&&P.drop(0);P.lean&&P.lean(0);P.setMode('idle');
 if(!(Math.sign(x)!==sx&&Math.abs(x)>.3&&Math.abs(p.x)>.3)){W.plan=null;if(Math.hypot(p.x-x,p.z-z)>.05)P.go([[x,z]],ry);else P.drv.ry=ry;return}
 W.plan={st:0,x,z,ry,sx,t:0};P.go([[sx*.95,Math.min(p.z,ZC-.7)],[sx*.95,ZC-.6],[sx*XO,ZC]],Math.PI)}
function stepWalk(dt){const P=H(),w=W.plan;if(!P||!w)return;w.t+=dt;
 if(w.st===0&&!P.busy()){const e=P.drv.ry-P.root.rotation.y;if(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.08||w.t>6){P.over({x0:w.sx*XO,x1:-w.sx*XO,z:ZC,back:1,T:3.6});w.st=1}}
 else if(w.st===1&&!P.overing()){w.st=2;w.t=0}
 else if(w.st===2&&w.t>.4){w.st=3;P.go([[-w.sx*.95,ZC-.6],[w.x,w.z]],w.ry)}
 else if(w.st===3&&!P.busy())W.plan=null}
const there=()=>{const P=H();return!!P&&!W.plan&&!P.busy()};
const look=v=>{const P=H();if(!P)return;P.lookAt(v);P.gazeAt&&P.gazeAt(v)};
// what he's on, for the job card ("Your helper's grinding the root") and its bar
function job(name,line,bar){W.job=name;W.line=line||'';W.bar=bar||null}
function done(name){if(W.job===name){W.job=null;W.line='';W.bar=null}}
STEPS.push(dt=>{if(on())stepWalk(dt)});
window.CREWHAND={H,on,to,there,look,job,done,get line(){return W.line},get bar(){return W.bar?W.bar():null},get busyWith(){return W.job},W};
})();
