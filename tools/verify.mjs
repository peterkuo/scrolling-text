import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('a focused field stays visible when both viewports shrink together', () => {
  const view = Object.assign(new EventTarget(), {height:200,scale:1,offsetTop:0});
  let scrolled=0;
  const window = Object.assign(new EventTarget(), {visualViewport:view,scrollBy:(_,dy)=>{scrolled+=dy}});
  const field = Object.assign(new EventTarget(), {closest:()=>field,
    getBoundingClientRect:()=>({top:273-scrolled,bottom:317-scrolled,height:44})});
  const style = {};
  const document = {activeElement:field,documentElement:{style}};
  const source = read('app.js').match(/if \(window\.visualViewport\) \{[\s\S]*?\n\}/g).find(s=>s.includes('fitInput'));
  runInNewContext(source,{window,document,innerHeight:200,message:field,el:()=>field,
    requestAnimationFrame:fn=>fn(),cancelAnimationFrame(){}});
  window.dispatchEvent(new Event('resize'));
  assert.equal(field.getBoundingClientRect().bottom,192);
  assert.equal(style.paddingBottom,'');
  view.height=150;
  view.dispatchEvent(new Event('resize'));
  assert.equal(field.getBoundingClientRect().bottom,142);
  assert.equal(style.paddingBottom,'50px');
  document.activeElement=null;
  field.dispatchEvent(new Event('blur'));
  assert.equal(style.paddingBottom,'');
});

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  assert.ok(html.includes('Kazuhiko Arase'));
  const moreApps = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]+<\/a>/;
  const byline = '<small class="release" dir="ltr"><span id="version"></span> <span class="byline">by TaiOne</span></small>';
  assert.ok(read('index.html').includes(byline));
  assert.ok(html.includes(byline));
  assert.match(read('index.html'), moreApps);
  assert.match(html, moreApps);
  assert.doesNotMatch(html.replace(/<script>[\s\S]*?<\/script>/g,'').replace(moreApps,''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps.includes('TaiOne') && t.moreApps.includes('↗'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel.includes('TaiOne'), lang + ' moreAppsLabel');
    assert.ok(t.shareApp?.trim() && t.shareCopied?.trim() && t.shareFailed?.trim(), lang + ' shareApp');
    const keys = [t.show, t.still, 'LED', 'Esc', t.blink, t.border, t.shareSign, 'QR'].filter(Boolean);
    const re = new RegExp('(' + keys.sort((a,b) => b.length - a.length)
      .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i');
    for (const f of ['guide', 'effectsHelp', 'shareHelp']) assert.match(t[f], re, lang + ' ' + f);
  }
  assert.match(read('index.html'), /id="shareApp"/);
  assert.match(html, /id="shareApp"/);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

const {layout, startPosition, advance, brightness, borderLights} = createRequire(import.meta.url)('../sign.js');

test('default preview fits a greeting and still mode fits the entire line', () => {
  for (const [w,h] of [[294,155],[359,370],[844,390],[1024,370],[768,1024]]) {
    const sample = layout(w,h,7.4,100,false,false);
    assert.ok(sample.length <= w * .9);
    for (const units of [.3,4,30,300]) {
      const {font,length} = layout(w,h,units,100,true,true);
      assert.ok(font > 0 && font <= h && length <= w * .94);
      const start = startPosition(w, length, 'still');
      assert.equal(start * 2 + length, w);
      assert.equal(advance(start, 40, 'still', w, length, w),start);
    }
  }
});

test('scrolling starts cleanly in preview and enters from the edge in full screen', () => {
  for (const units of [1,5,300]) {
    const w = 400;
    const {length,repeat} = layout(w,800,units,75,false,true);
    assert.ok(repeat >= w && repeat > length);
    const left = startPosition(w, length, 'left', false);
    const right = startPosition(w, length, 'right', false);
    assert.ok(left > 0 && right + length < w);
    assert.equal(startPosition(w, length, 'left', true), w);
    assert.equal(startPosition(w, length, 'right', true), -length);
    assert.equal(advance(left, 3, 'left', w, length, repeat), left - 3);
    assert.equal(advance(right, 3, 'right', w, length, repeat), right + 3);
    assert.equal(advance(-length, 2, 'left', w, length, repeat), -length - 2 + repeat);
    assert.equal(advance(w, 2, 'right', w, length, repeat), w + 2 - repeat);
  }
});

test('language controls and color names cover the whole interface', () => {
  const labels = ['message','clear','left','right','exit','led','preview','pause','guide'];
  for (const [lang,t] of Object.entries(messages)) {
    for (const label of labels) assert.ok(t[label]?.trim(), lang + ' ' + label);
    const names = t.colors.split('|');
    assert.equal(new Set(names).size, 8, lang);
    assert.ok(names.every(name => name.trim()),lang);
  }
  assert.equal(detectLanguage(['nl','zh-TW']),'en');
  assert.equal(detectLanguage(['pt-BR','es-419']),'pt');
  assert.equal(detectLanguage(['zh-MO']),'zh-TW');
  assert.equal(detectLanguage(['zh-SG']),'zh-CN');
});

test('public URLs cover the automatic entry and all language links', () => {
  const base = 'https://peterkuo.github.io/scrolling-text/';
  const expected = [['x-default',base], ...Object.keys(messages).map(lang => [lang,base+'?lang='+lang])];
  const html = read('index.html');
  assert.ok(html.includes('<link rel="canonical" href="'+base+'">'));
  const alternates = [...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  assert.deepEqual(alternates.map(m => m.slice(1)), expected);
  const entries = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(entries.map(m => m[1]), expected.map(([,url]) => url));
  for (const [,url] of expected) assert.ok(read('README.md').includes('('+url+')'));
});

test('landscape uses measured glyph height and the slider scales the visible ink', () => {
  for (const [w,h] of [[568,320],[844,390],[1280,800]]) {
    for (const ink of [.71,.9,1.18]) {
      const full = layout(w,h,8,100,false,true,ink);
      const half = layout(w,h,8,50,false,true,ink);
      assert.ok(Math.abs(full.font * ink / h - .94) < .001);
      assert.equal(half.font * 2, full.font);
    }
  }
  assert.ok(layout(390,844,5,100,false,true,.92).font < 390);
  assert.ok(layout(844,390,5,100,true,true,.92).length <= 844 * .94);
});

test('the text pulse is gradual, stays visible and repeats independently of scrolling', () => {
  assert.equal(brightness(0),1);
  assert.equal(brightness(1.6),1);
  for (let frame=1; frame<=96; frame++) {
    const b = brightness(frame/60);
    assert.ok(b >= .31 && b <= 1);
    assert.ok(Math.abs(b - brightness((frame-1)/60)) < .025);
  }
});

test('border bulbs travel clockwise inside the bounds and outside the lettering', () => {
  for (const [w,h] of [[290,155],[390,844],[844,390],[1280,800]]) {
    const {bulbs,radius,margin} = borderLights(w,h);
    assert.equal(new Set(bulbs.map(p=>p.join(','))).size,bulbs.length);
    assert.ok(bulbs[1][0] > bulbs[0][0]);
    assert.ok(bulbs.at(-1)[1] > bulbs[0][1]);
    for (const [x,y] of bulbs) {
      const edge = Math.min(x,y,w-x,h-y);
      assert.ok(edge > radius && edge + radius < margin);
    }
  }
});

const {shareBaseURL, encodeShare, decodeShare, validShare} = createRequire(import.meta.url)('../share.js');
const sampleShare = {
  text: '一起加油！🏀', color: 2, size: 85, speed: 120, direction: 'left',
  led: true, blink: true, border: false
};

test('share links preserve multilingual text and all settings in a URL fragment', () => {
  const code = encodeShare(sampleShare);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  const decoded = decodeShare(code);
  assert.deepEqual(decoded, sampleShare);
  assert.throws(() => decodeShare('not valid'));
});

test('untrusted share fragments cannot inject invalid settings or oversize messages', () => {
  const validPayload = { t: 'Hi', c: 0, s: 100, v: 100, d: 'left', l: true, b: false, r: false };
  assert.equal(validShare(validPayload), true);
  for (const patch of [
    { t: ' ' }, { t: '字'.repeat(301) }, { c: 8 }, { c: -1 }, { s: 24 }, { s: 101 },
    { v: 20 }, { v: 200 }, { d: 'up' }, { l: 1 }, { b: null }, { r: 'no' }
  ]) {
    assert.equal(validShare({ ...validPayload, ...patch }), false);
  }
});

test('offline QR generator is included with its license notice', () => {
  const html = read('offline.html');
  assert.ok(html.includes(read('THIRD_PARTY.txt').trimEnd().replaceAll('&', '&amp;').replaceAll('<', '&lt;')));
  for (const script of ['qr', 'share']) assert.ok(html.includes(read(script + '.js')));
  const qr = createRequire(import.meta.url)('../qr.js')(0, 'M');
  qr.addData(shareBaseURL + encodeShare({ ...sampleShare, text: '臺'.repeat(300) }), 'Byte');
  qr.make();
  assert.ok(qr.getModuleCount() <= 177);
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('Help offers manual installation only on the hosted page', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(offline, /data-text="fixedVersion"/);
  assert.doesNotMatch(offline, /id="update"|serviceWorker/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/scrolling-text/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/scrolling-text/');
    assert.equal(u.searchParams.get('t'),'scrolling-text');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///scrolling-text/index.html','http://localhost/scrolling-text/',
    'https://example.org/scrolling-text/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R2 tokens, Open Graph, reduced motion, recovery bar and safe schemaVersion storage', () => {
  const index = read('index.html');
  const offline = read('offline.html');
  const css = read('style.css');
  const app = read('app.js');
  for (const tag of ['property="og:type" content="website"', 'property="og:title"', 'property="og:description"']) {
    assert.ok(index.includes(tag), tag);
    assert.ok(offline.includes(tag), 'offline ' + tag);
  }
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.ok(css.includes('var(--swatch)') && !app.includes("setProperty('--ink'"));
  assert.ok(index.includes('id="recovery"') && offline.includes('id="recovery"'));
  assert.ok(index.includes('id="shareSignStatus"') && offline.includes('id="shareSignStatus"'));
  assert.ok(index.includes('id="stageBar"') && offline.includes('id="stageBar"'));
  for (const [lang, t] of Object.entries(messages)) {
    for (const k of ['errorHint', 'errorReset', 'errorReload', 'shareSign', 'shareSignHint', 'copyLink', 'shareLink', 'shareHelp', 'resume', 'restart', 'rewind', 'forward', 'flipDirection', 'smallerText', 'largerText']) {
      assert.ok(t[k]?.trim(), lang + ' ' + k);
    }
  }
  assert.ok(app.includes('showStageBar') && app.includes('render(true)') && !app.includes('message.oninput = () => { running = false;'));
  assert.ok(app.includes("event.key === '?'") && app.includes('1800'));
  const snippet = app.slice(app.indexOf('function readSavedLanguage()'), app.indexOf('const toastTimers'));
  const store = new Map();
  const mock = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, v),
    removeItem: k => store.delete(k)
  };
  const { matchLanguage } = createRequire(import.meta.url)('../locales.js');
  const ctx = { localStorage: mock, storageKey: 'scrolling-text.language', matchLanguage };
  runInNewContext(snippet + '\nglobalThis.r=readSavedLanguage;globalThis.w=writeSavedLanguage;', ctx);
  ctx.w('zh-TW');
  assert.deepEqual(JSON.parse(store.get('scrolling-text.language')), { schemaVersion: 1, lang: 'zh-TW' });
  assert.equal(ctx.r(), 'zh-TW');
  store.set('scrolling-text.language', 'ja');
  assert.equal(ctx.r(), 'ja');
  store.set('scrolling-text.language', '{bad json');
  assert.equal(ctx.r(), undefined);
  assert.equal(store.has('scrolling-text.language'), false);
  ctx.localStorage = { getItem() { throw Error('denied'); }, setItem() { throw Error('denied'); }, removeItem() { throw Error('denied'); } };
  runInNewContext(snippet + '\nglobalThis.r2=readSavedLanguage;globalThis.w2=writeSavedLanguage;', ctx);
  assert.equal(ctx.r2(), undefined);
  assert.doesNotThrow(() => ctx.w2('en'));
});

test('multi-screen entry and QR heading stay distinct from sharing the app', () => {
  const html = read('index.html');
  assert.match(html, /id="shareTitle" data-text="chainTitle"/);
  for (const [lang,t] of Object.entries(messages)) {
    assert.ok(t.chainTitle?.trim() && t.shareHelp.includes(t.shareSign),lang);
    assert.notEqual(t.shareSign,t.shareApp,lang);
  }
  assert.equal(messages['zh-TW'].shareSign,'拼接');
  assert.equal(messages['zh-TW'].chainTitle,'多機拼接');
});

import '../tests/constitution.test.mjs';
