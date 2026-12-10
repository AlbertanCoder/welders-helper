'use strict';
// parts/logo.js: Griff's Top Gunn Welding sticker (from Shad's photo of the hood), redrawn from shapes: navy wings with a white
// outline, a white and red stripes each side, TOP GUNN, a spaced-out WELDING, five stars. The phone number is left off on purpose.
// LOGO_SVG(cls) gives page markup; drawLogo(ctx,w,h) paints it onto a canvas (for 3D textures). Same drawing as the old game's (index.html).
window.TOPGUNN=(()=>{const xl=y=>4+1.224*(y-6),bar=(y,h,x1)=>{const a=xl(y)+9,b=xl(y+h)+9;return[`M${a.toFixed(1)} ${y}H${x1}L${x1-2} ${y+h}H${b.toFixed(1)}Z`,`M${(400-a).toFixed(1)} ${y}H${400-x1}L${402-x1} ${y+h}H${(400-b).toFixed(1)}Z`]};
 const star=(cx,cy,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;d+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1)}return d+'Z'};
 const L={shape:'M4 6H396L276 104V146Q276 152 270 152H130Q124 152 124 146V104Z',white:bar(12,8,128),red:[...bar(27,8,125),...bar(41,8,122),...bar(55,8,119),...bar(86,7,128)],
  stars:[[158,129,4.5],[179,129,6.5],[200,128,8.5],[221,129,6.5],[242,129,4.5]].map(a=>star(...a))};
 const FONT="Impact,'Haettenschweiler','Arial Narrow Bold','Arial Narrow',sans-serif";
 L.svg=cls=>{const P=(d,f)=>`<path d="${d}" fill="${f}"/>`,W='WELDING'.split('').map((c,i)=>`<text x="${(146+i*18).toFixed(0)}" y="110" text-anchor="middle">${c}</text>`).join('');
  return `<svg class="${cls||''}" viewBox="0 0 400 160" role="img" aria-label="Top Gunn Welding"><path d="${L.shape}" fill="#1c1f45" stroke="#e6eaef" stroke-width="4" stroke-linejoin="round"/>${L.white.map(d=>P(d,'#fff')).join('')}${L.red.map(d=>P(d,'#d8262c')).join('')}
<text x="200" y="77" text-anchor="middle" fill="#fff" font-family="${FONT}" font-size="64" textLength="146" lengthAdjust="spacingAndGlyphs">TOP GUNN</text>
<g fill="#fff" font-family="${FONT}" font-size="25">${W}</g>${L.stars.map(d=>P(d,'#fff')).join('')}</svg>`};
 L.draw=(x,w,h)=>{x.save();x.scale(w/400,h/160);x.lineJoin='round';
  const sh=new Path2D(L.shape);x.fillStyle='#1c1f45';x.fill(sh);x.strokeStyle='#e6eaef';x.lineWidth=5;x.stroke(sh);
  x.fillStyle='#fff';L.white.forEach(d=>x.fill(new Path2D(d)));x.fillStyle='#d8262c';L.red.forEach(d=>x.fill(new Path2D(d)));x.fillStyle='#fff';L.stars.forEach(d=>x.fill(new Path2D(d)));
  x.textAlign='center';x.textBaseline='alphabetic';x.font=`64px ${FONT}`;const m=x.measureText('TOP GUNN').width||1;x.save();x.translate(200,77);x.scale(146/m,1);x.fillText('TOP GUNN',0,0);x.restore();
  x.font=`25px ${FONT}`;'WELDING'.split('').forEach((c,i)=>x.fillText(c,146+i*18,110));x.restore()};
 // a canvas texture of the sticker (redrawn once fonts are ready, so Impact is used where the phone has it)
 L.tex=(W=512)=>{const H=Math.round(W*.4),c=document.createElement('canvas');c.width=W;c.height=H;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  const paint=()=>{const x=c.getContext('2d');x.clearRect(0,0,W,H);L.draw(x,W,H);t.needsUpdate=true};paint();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);return t};
 return L})();
