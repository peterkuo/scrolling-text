'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webScrollingText.language';
const language = el('language');
const dialog = document.querySelector('dialog');
const message = el('message');
const speed = el('speed');
const size = el('size');
const board = el('board');
const sign = createSign(el('screen'));
const palette = ['#ffffff','#ffca36','#ff635e','#ff87c4','#66db93','#65baff'];
const directions = ['left','still','right'];
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
let t, color = 1, direction = 'left', led = true, running = false, presenting = false;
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
  el('preview').setAttribute('aria-pressed', running);
  el('preview').setAttribute('aria-label', running ? t.pause : t.preview);
  el('preview').disabled = still || empty;
  el('clear').disabled = !message.value;
  el('show').disabled = empty;
  el('screen').setAttribute('aria-label', message.value || t.message);
}

function animate() {
  sign.play((presenting || running) && !dialog.open, speed.value / 100);
}

function render() {
  controls();
  sign.render({
    text:message.value.trim(), rtl:getComputedStyle(message).direction === 'rtl',
    direction, color:palette[color], led, size:Number(size.value), speed:speed.value / 100,
    presenting, running:(presenting || running) && !dialog.open
  });
}

palette.forEach((ink,i) => {
  const button = document.createElement('button');
  button.style.setProperty('--ink', ink);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';
  button.onclick = () => { color = i; render(); };
  el('colors').append(button);
});
for (const id of directions) el(id).onclick = () => {
  direction = id;
  running = id !== 'still' && !!message.value.trim();
  render();
};
el('led').onclick = () => { led = !led; render(); };
el('preview').onclick = () => { running = !running; controls(); animate(); };
speed.oninput = () => { controls(); animate(); };
size.oninput = render;
// Select the example once so the first keystroke replaces it.
message.addEventListener('focus', () => {
  if (message.value === message.defaultValue) message.select();
}, {once:true});
message.oninput = () => { running = false; render(); };
el('clear').onclick = () => { message.value = ''; message.oninput(); message.focus(); };
message.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    el('show').click();
  }
};

async function keepAwake() {
  if (!presenting || document.hidden || !navigator.wakeLock || wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!presenting || wakeLock) return void lock.release();
    wakeLock = lock;
    lock.onrelease = () => { if (wakeLock === lock) wakeLock = null; };
  } catch { /* The display still works if the system denies a wake lock. */ }
}

function present(on) {
  if (presenting === on) return;
  presenting = on;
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
  render();
}
el('show').onclick = () => present(true);
el('exit').onclick = () => present(false);
document.addEventListener('keydown', event => {
  if (presenting && event.key === 'Escape') present(false);
});
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement !== board) present(false);
  else if (!presenting) document.exitFullscreen().catch(() => {});
});
document.addEventListener('visibilitychange', () => { animate(); keepAwake(); });
new ResizeObserver(render).observe(el('screen'));

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','close','message','clear','left','right','exit','led'])
    el(id).setAttribute('aria-label',t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  message.placeholder = t.message;
  const names = t.colors.split('|');
  [...el('colors').children].forEach((button,i) => button.setAttribute('aria-label', names[i]));
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => { dialog.showModal(); animate(); };
dialog.onclose = animate;
translate();
