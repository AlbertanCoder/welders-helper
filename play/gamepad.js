'use strict';
// play/gamepad.js: a controller (PLAN Stage 1, PC controls: "Controller: one stick for each hand"). Any pad the browser sees, in its standard layout:
//  left stick      your rod hand: moves the rod tip on screen; a small ring shows where. Leave it alone at the strike and it drifts onto the green ring
//  right trigger   the rod on the pipe: hold it to weld, let go to stop. Wiggle the left stick as you press to scratch the arc in
//  right stick     your wrist: up stands the rod up, down lays it down (W and S); right pushes in, left pulls a long arc (A and D)
//  bumpers         amps on the remote: right bumper up, left down, by your step; X changes the step
//  A               nod your hood down or lift it (Space); on the title, Play
//  D-pad up, down  lean in and back (E and Q)          Start   pause (Escape)
// The wrist and hood go through the same keys a keyboard uses, so Griff hands over and the hood behaves exactly the same.
(function(){
const DZ=.18,SPD=560,ID=88;let cx=innerWidth/2,cy=innerHeight/2,down=false,tool=null,prevB=[],held={},lastMove=-1e9,seen=false,el=null;
const pads=()=>{try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(p=>p&&p.connected)}catch(e){return[]}};
const ax=v=>Math.abs(v)<DZ?0:Math.sign(v)*((Math.abs(v)-DZ)/(1-DZ))**2;/* a dead zone, then fine near the middle and quick at the edge */
const key=(code,on)=>{if(!!held[code]===on)return;held[code]=on;dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true}))};
const tap=code=>{key(code,true);key(code,false)};
const ev=()=>({pointerId:ID,pointerType:'mouse',clientX:cx,clientY:cy,button:0,buttons:down?1:0,isPrimary:true,target:document.body,preventDefault(){},stopPropagation(){}});
function press(on){const t=window.PLAY&&PLAY.tool;if(on&&!down&&t){down=true;tool=t;t.ptr('down',ev())}else if(!on&&down){down=false;if(tool)tool.ptr('up',ev());tool=null}}
function cursor(show){if(!el){el=document.createElement('div');el.id='gpC';el.style.cssText='position:fixed;z-index:6;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid rgba(255,255,255,.85);box-shadow:0 0 6px #000;pointer-events:none;display:none';document.body.appendChild(el)}
 el.style.display=show?'block':'none';if(show){el.style.left=cx+'px';el.style.top=cy+'px';el.style.borderColor=down?'#ffb347':'rgba(255,255,255,.85)'}}
const onTitle=()=>{const t=document.getElementById('uiTitle');return!!(window.UI&&UI.screen==='title'&&t&&t.style.display!=='none')};
const snap=p=>p.buttons.map((b,i)=>!!(b&&(b.pressed||b.value>.5)));
// every frame of the game
function step(dt){const p=pads()[0];if(!p){if(seen){press(false);for(const k in held)key(k,false);cursor(false);seen=false}return}seen=true;if(onTitle())return;
 const now=snap(p),B=i=>now[i],E=i=>now[i]&&!prevB[i];
 const lx=ax(p.axes[0]||0),ly=ax(p.axes[1]||0),rx=ax(p.axes[2]||0),ry=ax(p.axes[3]||0),t=dt>0?Math.min(dt,.1):0;
 if(lx||ly){cx=Math.max(0,Math.min(innerWidth,cx+lx*SPD*t));cy=Math.max(0,Math.min(innerHeight,cy+ly*SPD*t));lastMove=performance.now()}
 else{const r=document.getElementById('rrR');if(!down&&r&&r.style.display==='block'&&performance.now()-lastMove>800){const k=1-Math.exp(-t*8);cx+=(parseFloat(r.style.left)-cx)*k;cy+=(parseFloat(r.style.top)-cy)*k}}/* hands off the stick at the strike: the ring comes to you */
 if(down&&tool&&(lx||ly))tool.ptr('move',ev());
 press(B(7));
 key('KeyW',ry<-.35);key('KeyS',ry>.35);key('KeyA',rx>.35);key('KeyD',rx<-.35);key('KeyE',B(12));key('KeyQ',B(13));
 if(E(0))tap('Space');if(E(9))tap('Escape');
 const rb=document.getElementById('rrA');if(rb&&rb.style.display!=='none'){const bt=rb.querySelectorAll(':scope>button'),hit=b=>b&&b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));if(E(5))hit(bt[0]);if(E(4))hit(bt[2]);if(E(2))hit(bt[1])}
 prevB=now;cursor(!!(window.PLAY&&PLAY.tool))}
// the title isn't in the game's frames: A plays from it
(function title(){const p=pads()[0];if(p&&onTitle()){const now=snap(p);if(now[0]&&!prevB[0]){const b=document.querySelector('#uiTitle .uiB.main');b&&b.click()}prevB=now;cursor(false)}requestAnimationFrame(title)})();
addEventListener('gamepadconnected',()=>{window.PLAY&&PLAY.say&&PLAY.say('Controller on. Left stick moves the rod, right trigger welds, right stick is your wrist, A nods your hood.',5)});
if(window.STEPS)STEPS.push(step);
window.GPAD={step,get cx(){return cx},get cy(){return cy},get down(){return down}};
})();
