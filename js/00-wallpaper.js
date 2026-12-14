'use strict';

// One clock for both renderers. Media time remains authoritative for karaoke.
function wallpaperFPS(eco, idle, music, canvas, hostCap) {
  const target = idle && !music ? (eco ? 20 : 30) : (eco || canvas ? 30 : 60);
  return Math.min(hostCap || 60, target);
}

const wallpaper = (() => {
  let eco = false, paused = false, hostCap = 60, lastInput = performance.now();
  let deadline = 0, previousRate = 0, idle = false;
  try { eco = localStorage.getItem('knr.eco') === '1'; } catch {}
  const checkbox = document.getElementById('ecoMode');
  function setEco(on) {
    eco = checkbox.checked = Boolean(on);
    try { localStorage.setItem('knr.eco', eco ? '1' : '0'); } catch {}
    window.dispatchEvent(new Event('resize'));
  }
  checkbox.checked = eco;
  checkbox.onchange = () => setEco(checkbox.checked);

  function wake() {
    lastInput = performance.now();
    if (idle) document.body.classList.remove('wallpaper-idle');
    idle = false;
  }
  for (const name of ['pointermove','pointerdown','keydown','wheel','focusin']) {
    window.addEventListener(name, wake, {capture:true, passive:true});
  }
  document.addEventListener('visibilitychange', wake);

  function due(now, music, canvas = false) {
    if (paused || document.hidden) return false;
    if (!idle && now - lastInput > 4800 &&
        !document.querySelector('.we-hub.open,.np-card.open,.drawer.open,.playback-panel details[open],button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible,:active:is(button,input,select)')) {
      idle = true;
      document.body.classList.add('wallpaper-idle');
    }
    const rate = wallpaperFPS(eco, idle, music, canvas, hostCap);
    const interval = 1000 / rate;
    if (rate !== previousRate || now - deadline > interval) deadline = now;
    previousRate = rate;
    if (now + .6 < deadline) return false;
    deadline += interval;
    return true;
  }
  return {due, setEco, get eco(){return eco;},
    pause(value){paused = Boolean(value); wake();},
    cap(value){if (Number.isFinite(value) && value > 0) hostCap = value;}
  };
})();

// Smooth envelopes with separate attack and release to avoid a flash on pause.
function stepWindowLight(state, dt, bass, mid, high) {
  const follow = (a, b, attack) => a + (Math.min(1, Math.max(0,b))-a) *
    -Math.expm1(-Math.min(.1,dt) * (b > a ? attack : 3.2));
  state.low = follow(state.low,bass,12);
  state.wind = follow(state.wind,mid,4);
  state.glint = follow(state.glint,high,18);
  return state;
}
const windowLight = {low:0, wind:0, glint:0};

// Draw on the back plane. A soft reflected strip crosses the window, broken by mullions.
function windowReflection(ctx, width, height, scene, t, pan, light, strength) {
  if (strength <= .001) return;
  const room = !scene;
  const x = room ? .69 : scene === 'center' ? .255 : .21;
  const rgb = scene === 'left' ? '255,210,158' : scene === 'center' ? '198,184,255' : '151,221,255';
  const sweep = .044*Math.sin(t*.37) + .022*pan;
  ctx.save();
  ctx.scale(width,height);
  ctx.beginPath();
  for (let i=-1; i<=1; i++) ctx.rect(x+i*.135-.062,0,.124,.59);
  ctx.clip();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=Math.min(1,strength*(.52+.25*Math.sin(t*.52)+.32*light.glint));
  ctx.translate(x+sweep,.05);
  ctx.transform(1,0,room?-.41:.36,1,0,0);
  const g=ctx.createLinearGradient(-.19,0,.19,0);
  for (const [pos,a] of [[0,0],[.28,.07],[.31,.02],[.42,.04],[.51,.31],[.54,.08],[.58,.16],[.72,.025],[1,0]])
    g.addColorStop(pos,'rgba('+rgb+','+a+')');
  ctx.fillStyle=g;
  ctx.fillRect(-.19,-.05,.38,.66);
  const glow=ctx.createRadialGradient(0,0,0,0,0,.32+light.low*.12);
  glow.addColorStop(0,'rgba('+rgb+','+(.24+light.low*.32)+')');
  glow.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=glow;
  ctx.fillRect(-.45,-.05,.9,.52);
  ctx.restore();
}

// Sample letter shapes once, in a small CPU canvas. Seeking backwards replays the
// same particles at the same positions without retaining any previous frames.
const lyricDust = (() => {
  const mask=document.createElement('canvas');
  mask.width=128;
  mask.height=32;
  const ink=mask.getContext('2d',{willReadFrequently:true});
  const samples=new Map();
  function outline(font,text) {
    const key=font+'|'+text;
    if (samples.has(key)) return samples.get(key);
    ink.clearRect(0,0,128,32);
    ink.font=font;
    ink.textBaseline='middle';
    const metrics=ink.measureText(text);
    ink.save();
    ink.scale(126/Math.max(1,metrics.width),26/Math.max(1,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent));
    ink.fillText(text,0,metrics.actualBoundingBoxAscent);
    ink.restore();
    const data=ink.getImageData(0,0,128,32).data;
    const points=[];
    for(let i=0;i<4096 && points.length<56;i++){
      const j=(i*1543)%4096;
      if(data[4*j+3]>144) points.push([(j%128)/126,(Math.floor(j/128)-13)/32]);
    }
    if(samples.size>=64) samples.delete(samples.keys().next().value);
    samples.set(key,points);
    return points;
  }
  return (ctx,text,width,height,line,time,tint,gain) => {
    const duration=Math.min(.38,(line.end-line.start)*.32);
    if(duration<=0 || time<=line.end-duration || time>=line.end || gain<=0) return;
    const p=1-(line.end-time)/duration;
    const points=outline(ctx.font,text);
    ctx.save();
    ctx.fillStyle=tint;
    ctx.globalAlpha*=Math.sin(Math.PI*p)*Math.min(1,gain);
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i];
      const k=p*p*(.25+(i%9)*.11);
      const r=height*(.009+.003*(i%5))*(1-.55*p);
      ctx.fillRect(x*width+k*height*(.28+Math.cos(i*13.7)*.4),(y-k)*height,r,r);
    }
    ctx.restore();
    ctx.globalAlpha*=1-.85*p*p;
  };
})();

function faceSafeY(x,y,halfW,halfH,width,height,ceiling,floor,slot) {
  // Faces on layers nearer than the lyric already occlude the text naturally.
  const faces=[[.24,.45],[.75,.43],[.51,.34]];
  let top=Infinity, bottom=-Infinity;
  for(let i=0;i<slot;i++){
    const [u,v]=faces[i];
    if(Math.abs(x-u*width)>halfW+.11*width) continue;
    top=Math.min(top,(v-.15)*height);
    bottom=Math.max(bottom,(v+.15)*height);
  }
  if(y+halfH<=top || y-halfH>=bottom) return y;
  const above=top-halfH, below=bottom+halfH;
  if(above>=ceiling+halfH && y-above<below-y) return above;
  return Math.min(floor-halfH,below);
}
