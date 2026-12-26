'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webScrollingText.language';
const language = el('language');
const dialog = document.querySelector('dialog');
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

// A software keyboard can shrink the visible area without resizing the page.
if (window.visualViewport) {
  const view = window.visualViewport;
  const panel = el('wall');
  let frame;
  function fitPanel() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const raised = panel.open && view.scale === 1 && view.height < innerHeight - 1;
      panel.classList.toggle('above-keyboard', raised);
      if (raised) {
        panel.style.setProperty('--visible-top', view.offsetTop + 'px');
        panel.style.setProperty('--visible-height', view.height + 'px');
      } else {
        panel.style.removeProperty('--visible-top');
        panel.style.removeProperty('--visible-height');
      }
      // A resized layout viewport still needs the focused row in view.
      if (!panel.open || view.scale !== 1) return;
      // Scroll only the dialog. Leave it free to scroll by hand afterwards.
      const field = document.activeElement;
      if (!panel.contains(field) || !field.matches('input')) return;
      const bounds = panel.getBoundingClientRect();
      const row = (field.closest('.pair') || field).getBoundingClientRect();
      const area = row.height + 12 <= bounds.height ? row : field.getBoundingClientRect();
      if (area.top < bounds.top + 6) panel.scrollTop += area.top - bounds.top - 6;
      else if (area.bottom > bounds.bottom - 6) panel.scrollTop += area.bottom - bounds.bottom + 6;
    });
  }
  panel.addEventListener('focusin', fitPanel);
  panel.addEventListener('close', fitPanel);
  window.addEventListener('resize', fitPanel);
  view.addEventListener('resize', fitPanel);
  view.addEventListener('scroll', () => {
    if (panel.classList.contains('above-keyboard')) panel.style.setProperty('--visible-top', view.offsetTop + 'px');
  });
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
const sign = createSign(el('screen'));
const palette = ['#ff2720','#ff9200','#ffed00','#00fa55','#00edff','#3374ff','#ff20ab','#ffffff'];
const directions = ['left','still','right'];
const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || readSavedLanguage();
let t, color = 0, direction = 'left', led = true, running = !reducedMotion, presenting = false;
let blink = false, border = false;
let wakeLock;
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function controls() {
  const still = direction === 'still';
  const empty = !message.value.trim();
  speed.disabled = still;
  speed.parentElement.classList.toggle('muted', still);
  el('rate').textContent = Number(speed.value) / 100 + '×';
  el('percent').textContent = size.value + '%';
  for (const slider of [speed,size]) {
    const fill = (slider.value - slider.min) / (slider.max - slider.min) * 100;
    slider.style.setProperty('--fill', fill + '%');
    slider.setAttribute('aria-valuetext', slider.previousElementSibling.textContent);
  }
  for (const id of directions) el(id).setAttribute('aria-pressed', id === direction);
  [...el('colors').children].forEach((button,i) => button.setAttribute('aria-pressed', i === color));
  el('led').setAttribute('aria-pressed', led);
  el('blink').setAttribute('aria-pressed', blink);
  el('border').setAttribute('aria-pressed', border);
  el('preview').setAttribute('aria-pressed', running);
  el('preview').setAttribute('aria-label', running ? t.pause : t.preview);
  el('preview').disabled = (still && !blink && !border) || empty;
  el('clear').disabled = !message.value;
  el('show').disabled = empty;
  el('screen').setAttribute('aria-label', message.value || t.message);
}

function animate() {
  sign.play((presenting || running) && !dialog.open && !el("wall").open && el("projection").hidden, speed.value / 100);
}

function render(preserve = false) {
  controls();
  sign.render({
    text:message.value.trim(), rtl:getComputedStyle(message).direction === 'rtl',
    direction, color:palette[color], led, blink, border, size:Number(size.value), speed:speed.value / 100,
    presenting, running:(presenting || running) && !dialog.open && !el("wall").open && el("projection").hidden,
    preserve:!!preserve
  });
}

palette.forEach((ink,i) => {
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
el('screen').onclick = () => { if (!presenting) togglePreview(); };
speed.oninput = () => { controls(); animate(); };
size.oninput = () => render(true);
// Select the example once so the first keystroke replaces it.
message.addEventListener('focus', () => {
  if (message.value === message.defaultValue) message.select();
}, {once:true});
message.oninput = () => render(true);
el('clear').onclick = () => { message.value = ''; message.oninput(); message.focus(); };
message.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    el('show').click();
  }
};

async function keepAwake() {
  if ((!presenting && el("projection").hidden) || document.hidden || !navigator.wakeLock || wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if ((!presenting && el("projection").hidden) || wakeLock) return void lock.release();
    wakeLock = lock;
    lock.onrelease = () => { if (wakeLock === lock) wakeLock = null; };
  } catch { /* The display still works if the system denies a wake lock. */ }
}

function createExitGuard(button, onExit) {
  let armed = false, timer = 0;
  function reset() {
    clearTimeout(timer);
    timer = 0;
    armed = false;
    button.classList.remove('armed', 'quiet');
  }
  button.onclick = () => {
    if (armed) {
      reset();
      onExit();
      return;
    }
    armed = true;
    button.classList.remove('quiet');
    button.classList.add('armed');
    clearTimeout(timer);
    timer = setTimeout(() => {
      armed = false;
      timer = 0;
      button.classList.remove('armed');
      button.classList.add('quiet');
    }, 2500);
  };
  return { reset };
}
const exitGuard = createExitGuard(el('exit'), () => present(false));

function present(on) {
  if (presenting === on) return;
  presenting = on;
  exitGuard.reset();
  document.body.classList.toggle('present', on);
  for (const child of document.querySelectorAll('main > :not(#board)')) child.inert = on;
  if (on) {
    el('exit').focus({preventScroll:true});
    // The fixed board also works in browsers without native fullscreen.
    board.requestFullscreen?.().catch(() => {});
    keepAwake();
  } else {
    if (document.fullscreenElement === board) document.exitFullscreen().catch(() => {});
    wakeLock?.release();
    wakeLock = null;
    el('show').focus({preventScroll:true});
  }
  render(false);
}
el('show').onclick = () => present(true);
document.addEventListener('keydown', event => {
  if (presenting && event.key === 'Escape') {
    present(false);
    return;
  }
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === '?' && !presenting && el('projection').hidden && !dialog.open && !el('wall').open) {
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
document.addEventListener('visibilitychange', () => { animate(); keepAwake(); });
new ResizeObserver(() => render(true)).observe(el('screen'));

function emphasizeHelp(node, text) {
  const keys = [t.show, t.still, 'LED', 'Esc', t.blink, t.border, t.wall, t.invite, t.live, 'Wi-Fi'].filter(Boolean);
  const pattern = new RegExp('(' + keys.sort((a,b) => b.length - a.length)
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
  for (const id of ['language','help','close','message','clear','left','right','exit','led','wallOpen','wallClose','projectionExit','wallText'])
    el(id).setAttribute('aria-label',t[({wallOpen:"wall",wallClose:"close",projectionExit:"exit",wallText:"message"})[id] || id]);
  for (const id of ['exit','projectionExit']) {
    el(id).dataset.hint = t.exit;
    el(id).dataset.confirm = t.exitConfirm;
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (key === 'guide' || key === 'effectsHelp' || key === 'wallHelp') emphasizeHelp(node, t[key]);
    else node.textContent = t[key];
  }
  el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  if (el('recoveryText')) el('recoveryText').textContent = t.errorHint;
  if (el('recoveryReset')) el('recoveryReset').textContent = t.errorReset;
  if (el('recoveryReload')) el('recoveryReload').textContent = t.errorReload;
  if (el('recoveryClose')) el('recoveryClose').setAttribute('aria-label', t.close);
  message.placeholder = t.message;
  for (const id of ['blink','border']) {
    el(id).setAttribute('aria-label', t[id]);
    el(id).title = t[id];
  }
  const names = t.colors.split('|');
  [...el('colors').children].forEach((button,i) => button.setAttribute('aria-label', names[i]));
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  writeSavedLanguage(choice);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('shareApp').onclick = async () => {
  const shareURL = choice
    ? 'https://peterkuo.github.io/scrolling-text/?lang=' + encodeURIComponent(choice)
    : 'https://peterkuo.github.io/scrolling-text/';
  const status = el('shareStatus');
  const note = key => showToast(status, t[key], key);
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url: shareURL });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(shareURL);
    note('shareCopied');
    return;
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = shareURL;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    dialog.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    note(ok ? 'shareCopied' : 'shareFailed');
  } catch {
    note('shareFailed');
  }
};
el('help').onclick = () => { dialog.showModal(); animate(); };
dialog.onclose = () => {
  hideToast(el('shareStatus'));
  animate();
};
translate();
