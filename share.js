'use strict';

const shareBaseURL = 'https://peterkuo.github.io/scrolling-text/#s=';

function encodeShare(state) {
  const payload = {
    t: state.text,
    c: state.color,
    s: state.size,
    v: state.speed,
    d: state.direction,
    l: !!state.led,
    b: !!state.blink,
    r: !!state.border
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeShare(code) {
  if (typeof code !== 'string' || !code || code.length > 4000) throw Error('Invalid share code');
  const norm = code.replaceAll('-', '+').replaceAll('_', '/');
  const raw = atob(norm);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw Error('Invalid share payload');
  }
  if (!validShare(data)) throw Error('Invalid share payload');
  return {
    text: data.t,
    color: data.c,
    size: data.s,
    speed: data.v,
    direction: data.d,
    led: data.l,
    blink: data.b,
    border: data.r
  };
}

function validShare(s) {
  const range = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  return !!s && typeof s.t === 'string' && !!s.t.trim() && s.t.length <= 300 &&
    Number.isInteger(s.c) && range(s.c, 0, 7) &&
    Number.isInteger(s.s) && range(s.s, 25, 100) &&
    Number.isInteger(s.v) && range(s.v, 25, 175) &&
    ['left', 'right', 'still'].includes(s.d) &&
    [s.l, s.b, s.r].every(v => typeof v === 'boolean');
}

function drawQR(canvas, data) {
  const qr = qrcode(0, 'M');
  qr.addData(data, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const cell = Math.max(4, Math.floor(320 / (n + 8)));
  canvas.width = canvas.height = (n + 8) * cell;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#131412';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (qr.isDark(y, x)) ctx.fillRect((x + 4) * cell, (y + 4) * cell, cell, cell);
    }
  }
}

if (typeof module !== 'undefined') module.exports = { shareBaseURL, encodeShare, decodeShare, validShare };
