'use strict';

// Size the visible ink, not the font's em box. The width guard keeps a
// complete character legible in portrait. Still mode must fit the whole line.
function layout(width, height, units, percent, still, presenting, inkHeight = 1) {
  const preview = width * .89 / Math.max(3, Math.min(units, 8));
  const available = presenting ? height : Math.max(40, height - Math.min(88, height * .42));
  const heightLimit = available * .94 / Math.max(.58, inkHeight);
  const limit = presenting ? Math.min(heightLimit, width * .94) : Math.min(heightLimit, preview);
  const font = Math.min(limit, still ? width * .93 / units : Infinity) * percent / 100;
  const length = units * font;
  const gap = Math.min(width * .55, Math.max(font * 1.2, width * .24));
  return {font, length, repeat:Math.max(width, length + gap)};
}

function startPosition(width, length, direction) {
  if (direction === 'still' || length <= width * .94) return (width - length) / 2;
  return direction === 'left' ? width * .06 : width * .94 - length;
}

function advance(x, distance, direction, width, length, repeat) {
  if (direction === 'still') return x;
  x += direction === 'left' ? -distance : distance;
  if (x < -length) x += repeat;
  if (x > width) x -= repeat;
  return x;
}

// A slow dip in brightness keeps the letters readable throughout the cycle.
function brightness(seconds) {
  return .66 + .34 * Math.cos(seconds * 2 * Math.PI / 1.6);
}

// Fixed bulbs, with three soft tails traveling clockwise. Space each side
// independently so each corner has exactly one bulb on any aspect ratio.
function borderLights(width, height) {
  const radius = Math.max(1.7, Math.min(width, height) * .009);
  const inset = radius * 2.5;
  const w = width - 2 * inset, h = height - 2 * inset;
  const nx = Math.max(1, Math.round(w / (radius * 3.8)));
  const ny = Math.max(1, Math.round(h / (radius * 3.8)));
  const bulbs = [];
  for (let i=0; i<nx; i++) bulbs.push([inset + w*i/nx, inset]);
  for (let i=0; i<ny; i++) bulbs.push([width-inset, inset + h*i/ny]);
  for (let i=0; i<nx; i++) bulbs.push([width-inset - w*i/nx, height-inset]);
  for (let i=0; i<ny; i++) bulbs.push([inset, height-inset - h*i/ny]);
  return {radius, bulbs, margin:Math.ceil(radius * 4.8)};
}

function createSign(canvas) {
  const ctx = canvas.getContext('2d');
  const sample = document.createElement('canvas');
  const pen = sample.getContext('2d', {willReadFrequently:true});
  const type = size => 'bold ' + size + 'px Arial, system-ui, sans-serif';
  let state, width, height, font, length, repeat, offset, last, frame, baseline;
  let view, sprite, rim, elapsed = 0;

  // Store lit positions only. Measure the actual rows that survive sampling
  // so the low-resolution mask and the full-size type have the same bounds.
  function dots(inkHeight) {
    const dense = /[\u3000-\u9fff\uac00-\ud7af]/u.test(state.text);
    const rows = Math.min(dense ? 44 : 32, Math.floor(font / 1.85));
    if (rows < 12) return;
    const cols = Math.ceil(length / font * rows) + 4;
    if (cols > 16000) return;
    sample.width = cols;
    sample.height = rows * 2;
    pen.font = type(rows);
    pen.textAlign = 'center';
    pen.direction = state.rtl ? 'rtl' : 'ltr';
    if (view) {
      pen.translate(cols/2,0);
      pen.scale(view.stretch[0],1);
      pen.translate(-cols/2,0);
    }
    pen.fillText(state.text, cols / 2, rows + baseline * rows / font, view ? 100000 : cols - 3);
    const pixels = pen.getImageData(0, 0, cols, rows * 2).data;
    let top = rows*2, bottom = -1;
    const lights = [];
    for (let x=0; x<cols; x++) {
      const column = [];
      for (let y=0; y<rows*2; y++) {
        if (pixels[(y * cols + x) * 4 + 3] <= 95) continue;
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        column.push(y);
      }
      lights.push(column);
    }
    if (bottom < top) return;
    const pitch = font / rows;
    const stepY = inkHeight * font / (bottom - top + 1);
    for (const column of lights) {
      for (let i=0; i<column.length; i++) column[i] = (column[i] - (bottom + top)/2) * stepY;
    }
    return {lights, pitch, radius:Math.min(pitch,stepY) * .44};
  }

  function paint(x) {
    const mid = x + length / 2;
    if (!sprite) {
      if (view) {
        ctx.save();
        ctx.translate(mid,height/2);
        ctx.scale(...view.stretch);
        ctx.fillText(state.text,0,baseline);
        ctx.restore();
      } else ctx.fillText(state.text, mid, height / 2 + baseline, length);
      return;
    }
    const {lights, pitch, radius} = sprite;
    const origin = mid - (lights.length - 1) * pitch / 2;
    ctx.beginPath();
    for (let i=Math.max(0,Math.floor(-origin/pitch)); i<lights.length; i++) {
      const px = origin + i * pitch;
      if (px > width + pitch) break;
      for (const dy of lights[i]) {
        ctx.moveTo(px + radius, height / 2 + dy);
        ctx.arc(px, height / 2 + dy, radius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  function drawBorder() {
    const {radius, bulbs} = rim;
    ctx.save();
    for (let i=0; i<bulbs.length; i++) {
      const [x,y] = bulbs[i];
      const phase = (3 + elapsed / 2 - i * 3 / bulbs.length) % 1;
      const glow = Math.exp(-phase * 5);
      ctx.globalAlpha = .22 + .78 * glow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      if (glow > .2) {
        ctx.globalAlpha = .22 * glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 1.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw() {
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    if (!state.text) return;
    ctx.save();
    if (view) {
      ctx.beginPath();
      ctx.rect(0,0,view.width,view.height);
      ctx.clip();
    }
    if (rim) {
      drawBorder();
      ctx.translate(rim.margin, rim.margin);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
    }
    if (!state.presenting) ctx.translate(0, -Math.round(Math.min(12, height * .05)));
    if (state.blink) ctx.globalAlpha = brightness(elapsed);
    paint(offset);
    if (offset + repeat < width) paint(offset + repeat);
    if (offset - repeat + length > 0) paint(offset - repeat);
    ctx.restore();
  }

  function tick(time) {
    if (view) {
      position();
      draw();
      frame = requestAnimationFrame(tick);
      return;
    }
    const seconds = last ? Math.min(100, time - last) / 1000 : 0;
    last = time;
    elapsed += seconds;
    const distance = Math.min(font * 1.45, width * .5) * state.speed * seconds;
    offset = advance(offset, distance, state.direction, width, length, repeat);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function play(running, speed) {
    cancelAnimationFrame(frame);
    last = 0;
    if (!state) return;
    state.speed = speed;
    if (running && state.text && !document.hidden && (state.direction !== 'still' || state.blink || rim)) {
      frame = requestAnimationFrame(tick);
    } else if (state.blink) {
      elapsed = 0;
      draw();
    }
  }

  // All panels use the host's type metrics and the same absolute timeline.
  function position() {
    elapsed = view.time() / 1000;
    offset = startPosition(width, length, state.direction);
    if (state.direction === 'still') return;
    const distance = Math.min(font * 1.45, width * .5) * state.speed * elapsed;
    offset += (state.direction === 'left' ? -distance : distance) % repeat;
    offset = (offset % repeat + repeat) % repeat;
    if (offset > width) offset -= repeat;
  }

  function render(options) {
    const prevState = state;
    const prevOffset = offset;
    const prevElapsed = elapsed;
    const prevRepeat = repeat;
    const preserve = !!options.preserve && !!prevState && !options.view && !prevState.view && !options.presenting && !prevState.presenting;
    state = options;
    elapsed = preserve ? prevElapsed : 0;
    view = state.view;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const w = view?.width || cw, h = view?.height || ch;
    const scale = Math.min(devicePixelRatio || 1, 3, 4096/cw, 4096/ch);
    canvas.width = Math.round(cw * scale);
    canvas.height = Math.round(ch * scale);
    ctx.scale(scale, scale);
    if (view) {
      const factor = Math.min(cw / view.panelWidth, ch / view.panelHeight);
      ctx.translate(cw/2, ch/2);
      ctx.scale(factor,factor);
      ctx.translate(-view.x-view.panelWidth/2,-view.height/2);
    }
    rim = state.border && w > 32 && h > 32 ? borderLights(w,h) : null;
    width = w - 2 * (rim?.margin || 0);
    height = h - 2 * (rim?.margin || 0);
    ctx.font = type(100);
    ctx.direction = state.rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    const m = ctx.measureText(state.text || 'A');
    const units = view?.units || Math.max(.1, m.width / 100);
    const localInk = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100 || 1;
    const inkHeight = view?.ink || localInk;
    const still = state.direction === 'still';
    ({font, length, repeat} = layout(width, height, units, state.size, still, state.presenting, inkHeight));
    baseline = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * font / 200;
    if (view) {
      // Match the host's aspect ratio even with different fallback fonts.
      const ratio = units * 100 / (m.width || 100);
      view.stretch = [ratio, inkHeight / localInk];
    }
    if (preserve && prevState.direction === state.direction && !still && Number.isFinite(prevOffset) && prevRepeat > 0) {
      let next = prevOffset;
      if (repeat > 0) {
        while (next < -length) next += repeat;
        while (next > width) next -= repeat;
      }
      offset = next;
    } else {
      offset = startPosition(width, length, state.direction);
    }
    ctx.font = type(font);
    ctx.fillStyle = state.color;
    sprite = state.led && state.text && dots(inkHeight);
    const pitch = sprite ? sprite.pitch : 0;
    canvas.style.setProperty('--pitch', pitch + 'px');
    canvas.classList.toggle('matrix', !!pitch);
    if (view) position();
    draw();
    play(state.running, state.speed);
  }

  return {render,play};
}

if (typeof module !== 'undefined') module.exports = {layout,startPosition,advance,brightness,borderLights};
