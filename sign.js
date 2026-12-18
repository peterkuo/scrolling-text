'use strict';

// Distances are in CSS pixels. Speed scales with the type so larger screens
// keep roughly the same reading pace. A short sign rests in the center first.
function layout(width, height, units, percent, still, presenting) {
  const available = presenting ? height : Math.max(72, height - 96);
  // Fit a short phrase at the default setting. Keep longer previews legible
  // by showing the leading part rather than shrinking the whole line.
  const preview = width * 1.18 / Math.max(3, Math.min(units, 8));
  const limit = Math.min(available / 1.22, presenting ? width * .62 : preview);
  const font = Math.min(limit * percent / 100, still ? width * .93 / units : Infinity);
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

function createSign(canvas) {
  const ctx = canvas.getContext('2d');
  const sample = document.createElement('canvas');
  const pen = sample.getContext('2d', {willReadFrequently:true});
  const type = size => 'bold ' + size + 'px Arial, system-ui, sans-serif';
  let state, width, height, font, length, repeat, offset, last, frame, baseline;
  let sprite;

  // Rasterize the message only when its content or appearance changes.
  // The small mask keeps long text within mobile canvas size limits.
  function dots() {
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
    pen.fillText(state.text, cols / 2, rows + baseline * rows / font, cols - 3);
    const pixels = pen.getImageData(0, 0, cols, rows * 2).data;
    // Store lit positions, not a screen-sized copy of the whole message.
    const pitch = font / rows;
    const lights = [];
    for (let x=0; x<cols; x++) {
      const column = [];
      for (let y=0; y<rows*2; y++) {
        if (pixels[(y * cols + x) * 4 + 3] > 95) column.push((y + .5 - rows) * pitch);
      }
      lights.push(column);
    }
    return {lights, pitch};
  }

  function paint(x) {
    const mid = x + length / 2;
    if (!sprite) {
      ctx.fillText(state.text, mid, height / 2 + baseline, length);
      return;
    }
    const {lights, pitch} = sprite;
    const origin = mid - (lights.length - 1) * pitch / 2;
    ctx.beginPath();
    for (let i=Math.max(0,Math.floor(-origin/pitch)); i<lights.length; i++) {
      const px = origin + i * pitch;
      if (px > width + pitch) break;
      for (const dy of lights[i]) {
        ctx.moveTo(px + pitch * .424, height / 2 + dy);
        ctx.arc(px, height / 2 + dy, pitch * .424, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!state.text) return;
    paint(offset);
    if (offset + repeat < width) paint(offset + repeat);
    if (offset - repeat + length > 0) paint(offset - repeat);
  }

  function tick(time) {
    const seconds = last ? Math.min(100, time - last) / 1000 : 0;
    last = time;
    const distance = font * 1.45 * state.speed * seconds;
    offset = advance(offset, distance, state.direction, width, length, repeat);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function play(running, speed) {
    cancelAnimationFrame(frame);
    last = 0;
    state.speed = speed;
    if (running && state.text && state.direction !== 'still' && !document.hidden)
      frame = requestAnimationFrame(tick);
  }

  function render(options) {
    state = options;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 3, 4096/width, 4096/height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    ctx.font = type(100);
    ctx.direction = state.rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    const m = ctx.measureText(state.text || 'A');
    const units = Math.max(.1, m.width / 100);
    const still = state.direction === 'still';
    ({font, length, repeat} = layout(width, height, units, state.size, still, state.presenting));
    baseline = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * font / 200;
    offset = startPosition(width, length, state.direction);
    ctx.font = type(font);
    ctx.fillStyle = state.color;
    sprite = state.led && state.text && dots();
    const pitch = sprite ? sprite.pitch : 0;
    canvas.style.setProperty('--pitch', pitch + 'px');
    canvas.classList.toggle('matrix', !!pitch);
    draw();
    play(state.running, state.speed);
  }

  return {render,play};
}

if (typeof module !== 'undefined') module.exports = {layout,startPosition,advance};
