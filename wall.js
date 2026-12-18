'use strict';

const wallURL = 'https://peterkuo.github.io/webScrollingText/#wall=';
function encodeWall(value) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

function decodeWall(code) {
  if (typeof code !== 'string' || code.length > 20000) throw Error('Invalid code');
  const bytes = Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function validWall(s) {
  const range = (v,min,max) => Number.isFinite(v) && v>=min && v<=max;
  return !!s && typeof s.text==='string' && !!s.text.trim() && s.text.length<=300 &&
    Number.isInteger(s.color) && range(s.color,0,7) && range(s.size,25,100) && range(s.speed,25,175) &&
    ['left','right','still'].includes(s.direction) &&
    [s.blink,s.border,s.led,s.rtl].every(v=>typeof v==='boolean') &&
    range(s.epoch,1,1e14) && range(s.units,.1,700) && range(s.ink,.1,4) && range(s.gap,0,60) &&
    Array.isArray(s.panels) && range(s.panels.length,2,5) && s.panels.every(p=>
      Array.isArray(p) && p.length===2 && range(p[0],30,600) && range(p[1],25,450) && p[0]>=p[1]) &&
    Number.isInteger(s.host) && range(s.host,0,s.panels.length-1);
}

// Ten logical units per mm. Clip the same stage at each screen's physical center.
function panelView(s,index,time) {
  const widths = s.panels.map(p=>p[0]*10);
  const start = n => widths.slice(0,n).reduce((a,b)=>a+b,0) + n*s.gap*10;
  return {
    x:start(index), width:start(widths.length)-s.gap*10, height:Math.min(...s.panels.map(p=>p[1]))*10,
    panelWidth:widths[index], panelHeight:s.panels[index][1]*10, units:s.units, ink:s.ink, time
  };
}

function drawCode(canvas,data) {
  const qr = qrcode(0,'M');
  qr.addData(data,'Byte');
  qr.make();
  const n = qr.getModuleCount();
  canvas.width = canvas.height = (n+8)*6;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#000';
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    if (qr.isDark(y,x)) ctx.fillRect((x+4)*6,(y+4)*6,6,6);
  }
}

if (typeof module!=='undefined') module.exports = {encodeWall,decodeWall,validWall,panelView};
