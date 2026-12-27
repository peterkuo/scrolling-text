'use strict';

const el = id => document.getElementById(id);
const storageKey = 'scrolling-text.language';
const language = el('language');
const dialog = el('helpDialog');
const shareDialog = el('shareDialog');
const message = el('message');

// Defensive error escape hatch so unexpected failures never trap users on a blank screen.
const recovery = el('recovery');
function showRecovery() {
  if (!recovery || !recovery.hidden) return;
  const text = typeof t === 'object' && t ? t : null;
  el('recoveryText').textContent = text?.errorHint || 'Something went wrong. You can reload or reset saved settings.';
  el('recoveryReset').textContent = text?.errorReset || 'Reset settings';
  el('recoveryReload').textContent = text?.errorReload || 'Reload';
  recovery.hidden = false;
}
window.addEventListener('error', event => {
  if (typeof event?.message === 'string' && /ResizeObserver loop/i.test(event.message)) return;
  showRecovery();
});
window.addEventListener('unhandledrejection', event => {
  const name = event?.reason?.name;
  if (name === 'AbortError' || name === 'NotAllowedError') return;
  showRecovery();
});
el('recoveryReset')?.addEventListener('click', () => {
  try { localStorage.removeItem(storageKey); } catch {}
  location.reload();
});
el('recoveryReload')?.addEventListener('click', () => location.reload());
el('recoveryClose')?.addEventListener('click', () => { if (recovery) recovery.hidden = true; });

function readSavedLanguage() {
  let raw;
  try { raw = localStorage.getItem(storageKey); } catch { return; }
  if (!raw) return;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && parsed.schemaVersion === 1) {
        return matchLanguage(parsed.lang);
      }
    } catch {
      try { localStorage.removeItem(storageKey); } catch {}
      return;
    }
    return;
  }
  return matchLanguage(trimmed);
}
function writeSavedLanguage(code) {
  try {
    if (code) localStorage.setItem(storageKey, JSON.stringify({ schemaVersion: 1, lang: code }));
    else localStorage.removeItem(storageKey);
  } catch {}
}

const toastTimers = new WeakMap();
function showToast(node, text, key) {
  if (!node) return;
  const prev = toastTimers.get(node);
  if (prev) { clearTimeout(prev.hide); clearTimeout(prev.clear); }
  if (key) node.dataset.text = key;
  else delete node.dataset.text;
  node.textContent = text;
  node.classList.add('visible');
  const hide = setTimeout(() => {
    node.classList.remove('visible');
    const clear = setTimeout(() => {
      node.textContent = '';
      delete node.dataset.text;
    }, 220);
    toastTimers.set(node, { hide: 0, clear });
  }, 1800);
  toastTimers.set(node, { hide, clear: 0 });
}
function hideToast(node) {
  if (!node) return;
  const prev = toastTimers.get(node);
  if (prev) { clearTimeout(prev.hide); clearTimeout(prev.clear); }
  node.classList.remove('visible');
  node.textContent = '';
  delete node.dataset.text;
}

// Reserve scroll space only while the keyboard covers the bottom of the page.
if (window.visualViewport) {
  const view = window.visualViewport;
  const field = message;
  let frame;
  function fitInput() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const editing = document.activeElement === field && view.scale === 1;
      const covered = editing ? innerHeight - view.height : 0;
      document.documentElement.style.paddingBottom = covered > 1 ? covered + 'px' : '';
      // A keyboard can also resize both viewports. No spacer is needed
      // then, but the focused field can still be outside the visible area.
      if (!editing) return;
      const row = field.closest('.field').getBoundingClientRect();
      const area = row.height + 16 <= view.height ? row : field.getBoundingClientRect();
      const top = view.offsetTop + 8, bottom = view.offsetTop + view.height - 8;
      if (area.bottom > bottom) window.scrollBy(0, area.bottom - bottom);
      else if (area.top < top) window.scrollBy(0, area.top - top);
    });
  }
  field.addEventListener('focus', fitInput);
  field.addEventListener('blur', fitInput);
  window.addEventListener('resize', fitInput);
  view.addEventListener('resize', fitInput);
}

const speed = el('speed');
const size = el('size');
const board = el('board');
const stageBar = el('stageBar');
const sign = createSign(el('screen'));
const palette = ['#ff2720', '#ff9200', '#ffed00', '#00fa55', '#00edff', '#3374ff', '#ff20ab', '#ffffff'];
const directions = ['left', 'still', 'right'];
const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || readSavedLanguage();
let t, color = 0, direction = 'left', led = true, running = !reducedMotion, presenting = false;
let blink = false, border = false, stagePaused = false;
let wakeLock, wakeLockDenied = false, stageTimer = 0;
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentShareURL() {
  return shareBaseURL + encodeShare({
    text: message.value.trim(),
    color,
    size: Number(size.value),
    speed: Number(speed.value),
    direction,
    led,
    blink,
    border
  });
}

function loadFromHash() {
  if (!location.hash.startsWith('#s=')) return false;
  try {
    const data = decodeShare(location.hash.slice(3));
    message.value = data.text;
    color = data.color;
    size.value = String(data.size);
    speed.value = String(data.speed);
    direction = data.direction;
    led = data.led;
    blink = data.blink;
    border = data.border;
    running = !reducedMotion && (direction !== 'still' || blink || border);
    if (location.protocol !== 'file:') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (t) render(false);
    return true;
  } catch {
    return false;
  }
}

function syncStageBar() {
  const still = direction === 'still';
  const animated = !still || blink || border;
  for (const node of stageBar.querySelectorAll('.stage-motion')) node.hidden = still;
  el('stagePlay').hidden = !animated;
  el('stagePlay').setAttribute('aria-pressed', String(stagePaused));
  el('stagePlay').setAttribute('aria-label', stagePaused ? t.resume : t.pause);
  el('stageSmaller').disabled = Number(size.value) <= Number(size.min);
  el('stageLarger').disabled = Number(size.value) >= Number(size.max);
}

function showStageBar() {
  if (!presenting) return;
  syncStageBar();
  stageBar.hidden = false;
  clearTimeout(stageTimer);
  if (!stagePaused) {
    stageTimer = setTimeout(() => {
      if (presenting && !stagePaused) stageBar.hidden = true;
    }, 3500);
  }
}

function hideStageBar() {
  clearTimeout(stageTimer);
  stageTimer = 0;
  stageBar.hidden = true;
}

function controls() {
  const still = direction === 'still';
  const empty = !message.value.trim();
  speed.disabled = still;
  speed.parentElement.classList.toggle('muted', still);
  el('rate').textContent = Number(speed.value) / 100 + '×';
  el('percent').textContent = size.value + '%';
  for (const slider of [speed, size]) {
    const fill = (slider.value - slider.min) / (slider.max - slider.min) * 100;
    slider.style.setProperty('--fill', fill + '%');
    slider.setAttribute('aria-valuetext', slider.previousElementSibling.textContent);
  }
  for (const id of directions) el(id).setAttribute('aria-pressed', id === direction);
  [...el('colors').children].forEach((button, i) => button.setAttribute('aria-pressed', i === color));
  el('led').setAttribute('aria-pressed', led);
  el('blink').setAttribute('aria-pressed', blink);
  el('border').setAttribute('aria-pressed', border);
  el('preview').setAttribute('aria-pressed', running);
  el('preview').setAttribute('aria-label', running ? t.pause : t.preview);
  el('preview').disabled = (still && !blink && !border) || empty;
  el('clear').disabled = !message.value;
  el('show').disabled = empty;
  el('shareSign').disabled = empty;
  el('screen').setAttribute('aria-label', message.value || t.message);
  if (presenting) syncStageBar();
}

function isAnimating() {
  if (dialog.open || shareDialog.open) return false;
  return presenting ? !stagePaused : running;
}

function animate() {
  sign.play(isAnimating(), speed.value / 100);
}

function render(preserve = false) {
  controls();
  sign.render({
    text: message.value.trim(),
    rtl: getComputedStyle(message).direction === 'rtl',
    direction,
    color: palette[color],
    led,
    blink,
    border,
    size: Number(size.value),
    speed: speed.value / 100,
    presenting,
    running: isAnimating(),
    preserve: !!preserve
  });
}

palette.forEach((ink, i) => {
  const button = document.createElement('button');
  button.style.setProperty('--swatch', ink);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';
  button.onclick = () => { color = i; render(true); };
  el('colors').append(button);
});
for (const id of directions) el(id).onclick = () => {
  direction = id;
  running = (id !== 'still' || blink || border) && !!message.value.trim();
  render(false);
};
el('led').onclick = () => { led = !led; render(true); };
function toggleEffect(id) {
  if (id === 'blink') blink = !blink;
  else border = !border;
  if (blink || border) running = !!message.value.trim();
  else if (direction === 'still') running = false;
  render(true);
}
el('blink').onclick = () => toggleEffect('blink');
el('border').onclick = () => toggleEffect('border');
function togglePreview() {
  if (el('preview').disabled) return;
  running = !running;
  controls();
  animate();
}
el('preview').onclick = togglePreview;
el('screen').onclick = () => {
  if (!presenting) {
    togglePreview();
    return;
  }
  if (stageBar.hidden) showStageBar();
  else hideStageBar();
};
speed.oninput = () => { controls(); animate(); };
size.oninput = () => render(true);
// Select the example once so the first keystroke replaces it.
message.addEventListener('focus', () => {
  if (message.value === message.defaultValue) message.select();
}, { once: true });
message.oninput = () => render(true);
el('clear').onclick = () => { message.value = ''; message.oninput(); message.focus(); };
message.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    el('show').click();
  }
};

// Full-screen alignment HUD controls
function stepSize(delta) {
  const next = Math.max(Number(size.min), Math.min(Number(size.max), Number(size.value) + delta));
  if (next === Number(size.value)) return;
  size.value = String(next);
  render(true);
  showStageBar();
}

function bindHold(button, dir) {
  let delay = 0, repeatId = 0, usedPointer = false;
  function stop() {
    clearTimeout(delay);
    clearInterval(repeatId);
    delay = 0;
    repeatId = 0;
  }
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    usedPointer = true;
    event.preventDefault();
    sign.nudge(dir * 0.35);
    showStageBar();
    stop();
    delay = setTimeout(() => {
      repeatId = setInterval(() => {
        sign.nudge(dir * 0.14);
        showStageBar();
      }, 60);
    }, 280);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    button.addEventListener(type, stop);
  }
  button.addEventListener('click', event => {
    if (usedPointer && event.detail !== 0) { usedPointer = false; return; }
    usedPointer = false;
    sign.nudge(dir * 0.35);
    showStageBar();
  });
}

el('stageRestart').onclick = () => {
  sign.restart();
  showStageBar();
};
bindHold(el('stageBack'), -1);
bindHold(el('stageForward'), 1);
el('stagePlay').onclick = () => {
  stagePaused = !stagePaused;
  syncStageBar();
  animate();
  showStageBar();
};
el('stageDir').onclick = () => {
  direction = direction === 'left' ? 'right' : 'left';
  render(true);
  showStageBar();
};
el('stageSmaller').onclick = () => stepSize(-5);
el('stageLarger').onclick = () => stepSize(5);
el('stageExit').onclick = () => present(false);

async function keepAwake() {
  if (!presenting || document.hidden || !navigator.wakeLock || wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!presenting || wakeLock) return void lock.release();
    wakeLock = lock;
    wakeLockDenied = false;
    lock.onrelease = () => { if (wakeLock === lock) wakeLock = null; };
  } catch (err) {
    wakeLockDenied = true;
    board.dataset.wakelock = err?.name || 'unavailable';
  }
}

function releaseWakeLock() {
  wakeLock?.release();
  wakeLock = null;
}

function present(on) {
  if (presenting === on) return;
  presenting = on;
  stagePaused = false;
  hideStageBar();
  document.body.classList.toggle('present', on);
  for (const child of document.querySelectorAll('main > :not(#board)')) child.inert = on;
  if (on) {
    // The fixed board also works in browsers without native fullscreen.
    board.requestFullscreen?.().catch(() => {});
    keepAwake();
  } else {
    if (document.fullscreenElement === board) document.exitFullscreen().catch(() => {});
    releaseWakeLock();
    el('show').focus({ preventScroll: true });
  }
  render(false);
}
el('show').onclick = () => present(true);
document.addEventListener('keydown', event => {
  if (presenting) {
    if (event.key === 'Escape') { present(false); return; }
    if (event.key === ' ') {
      if (stageBar.contains(event.target)) return;
      event.preventDefault();
      el('stagePlay').click();
      return;
    }
    if (event.key === 'ArrowLeft') { event.preventDefault(); sign.nudge(-0.35); showStageBar(); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); sign.nudge(0.35); showStageBar(); return; }
    if (event.key === 'r' || event.key === 'R') { event.preventDefault(); sign.restart(); showStageBar(); return; }
    if (event.key === '+' || event.key === '=') { event.preventDefault(); stepSize(5); return; }
    if (event.key === '-' || event.key === '_') { event.preventDefault(); stepSize(-5); return; }
    return;
  }
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === '?' && !dialog.open && !shareDialog.open) {
    const target = event.target;
    if (target && (target.matches?.('input, textarea, select') || target.isContentEditable)) return;
    event.preventDefault();
    el('help').click();
  }
});
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement !== board) present(false);
  else if (!presenting) document.exitFullscreen().catch(() => {});
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseWakeLock();
  else keepAwake();
  animate();
});
window.addEventListener('pagehide', releaseWakeLock);
window.addEventListener('hashchange', loadFromHash);
new ResizeObserver(() => render(true)).observe(el('screen'));

async function copyText(text, hostDialog, statusNode) {
  const note = key => showToast(statusNode, t[key], key);
  try {
    await navigator.clipboard.writeText(text);
    note('shareCopied');
    return;
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    hostDialog.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    note(ok ? 'shareCopied' : 'shareFailed');
  } catch {
    note('shareFailed');
  }
}

el('shareSign').onclick = () => {
  if (!message.value.trim()) return;
  const url = currentShareURL();
  drawQR(el('shareQR'), url);
  el('shareQR').setAttribute('aria-label', t.shareSign);
  el('nativeShareLink').hidden = typeof navigator.share !== 'function';
  shareDialog.showModal();
  animate();
};
el('copyShareLink').onclick = () => copyText(currentShareURL(), shareDialog, el('shareSignStatus'));
el('nativeShareLink').onclick = async () => {
  const url = currentShareURL();
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  copyText(url, shareDialog, el('shareSignStatus'));
};
shareDialog.onclose = () => {
  hideToast(el('shareSignStatus'));
  animate();
};

function emphasizeHelp(node, text) {
  const keys = [t.show, t.still, 'LED', 'Esc', t.blink, t.border, t.shareSign, 'QR'].filter(Boolean);
  const pattern = new RegExp('(' + keys.sort((a, b) => b.length - a.length)
    .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  node.replaceChildren();
  for (const part of text.split(pattern)) {
    if (!part) continue;
    if (pattern.test(part)) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      node.append(strong);
    } else node.append(part);
    pattern.lastIndex = 0;
  }
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close', 'shareClose', 'message', 'clear', 'left', 'right', 'led', 'shareSign', 'stageRestart', 'stageBack', 'stageForward', 'stageDir', 'stageSmaller', 'stageLarger', 'stageExit']) {
    const map = {
      shareClose: 'close',
      stageRestart: 'restart',
      stageBack: 'rewind',
      stageForward: 'forward',
      stageDir: 'flipDirection',
      stageSmaller: 'smallerText',
      stageLarger: 'largerText',
      stageExit: 'close'
    };
    el(id).setAttribute('aria-label', t[map[id] || id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (key === 'guide' || key === 'effectsHelp' || key === 'shareHelp') emphasizeHelp(node, t[key]);
    else node.textContent = t[key];
  }
  el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  if (el('recoveryText')) el('recoveryText').textContent = t.errorHint;
  if (el('recoveryReset')) el('recoveryReset').textContent = t.errorReset;
  if (el('recoveryReload')) el('recoveryReload').textContent = t.errorReload;
  if (el('recoveryClose')) el('recoveryClose').setAttribute('aria-label', t.close);
  message.placeholder = t.message;
  for (const id of ['blink', 'border']) {
    el(id).setAttribute('aria-label', t[id]);
    el(id).title = t[id];
  }
  const names = t.colors.split('|');
  [...el('colors').children].forEach((button, i) => button.setAttribute('aria-label', names[i]));
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  writeSavedLanguage(choice);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('shareApp').onclick = async () => {
  const shareURL = choice
    ? 'https://peterkuo.github.io/scrolling-text/?lang=' + encodeURIComponent(choice)
    : 'https://peterkuo.github.io/scrolling-text/';
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url: shareURL });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  copyText(shareURL, dialog, el('shareStatus'));
};
el('help').onclick = () => { dialog.showModal(); animate(); };
dialog.onclose = () => {
  hideToast(el('shareStatus'));
  animate();
};
loadFromHash();
translate();
