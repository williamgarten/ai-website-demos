#!/usr/bin/env node
/* Browser check of the sticky phone bar (see sticky-bar/README.md).
   PPTR=<node_modules with puppeteer-core> node tools/sticky-bar-check.mjs [v2|upgrade|clarks|slug,slug] [1/3] [--extra] [--shots dir]
   A part like 1/3 runs every third site, so parts can run side by side.
   --extra adds the fallbacks, reduced motion, keyboard and no-flash checks to every site. Without it, a fixed sample gets them. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http';
import { readdirSync, readFileSync, existsSync, mkdirSync, statSync } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const pp = createRequire(process.env.PPTR + '/')('puppeteer-core'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), part = argv.find(a => /^\d+\/\d+$/.test(a))?.split('/').map(Number), si = argv.indexOf('--shots'), SHOTS = si >= 0 ? argv[si + 1] : null, EXTRA = argv.includes('--extra');
const which = argv.find((a, i) => !a.startsWith('--') && !/^\d+\/\d+$/.test(a) && (si < 0 || i !== si + 1)); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const pick = d => !which || (which === 'v2' ? d.endsWith('-v2') : which === 'upgrade' ? d.endsWith('-upgrade') : which === 'clarks' ? d === 'clarks-heating-v5' : which.split(',').includes(d));
const sites = readdirSync(ROOT).filter(d => /-(v2|upgrade)$/.test(d) || d === 'clarks-heating-v5').filter(pick).filter((_, i) => !part || i % part[1] === part[0] - 1);
if (!sites.length) { console.error('no such site'); process.exit(1); }
/* the only page whose hero has no buttons, so its bar shows from the start */
const NO_CTA = ['arrigoni-plumbing-upgrade'];
/* one or more of each kind of dock and hero */
const SAMPLE = ['clarks-heating-v5', 'ac-exterminating-company-llc-v2', 'mao-electric-llc-v2', 'apk-electric-v2', 'arrigoni-plumbing-upgrade', 'a-1-quality-rooter-upgrade', 'gs-friendly-tree-service-upgrade', 'sensible-home-products-upgrade',
  'cromwell-energy-upgrade', 'dpc-garage-doors-upgrade', 'ugo-digrazia-ac-and-heating-upgrade', 'salafia-electric-upgrade', 'mull-bros-upgrade', 'hunters-pool-center-upgrade'];

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); p = p.startsWith('/ai-website-demos/') ? join(ROOT, p.slice(17)) : ''; if (p && existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!p || !existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/ai-website-demos/`;
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', protocolTimeout: 60000 });

/* in the page. seen: the parts of the bar a visitor can see. focusable: the ones that take focus */
const LIB = () => { window.__bar = () => {
  const bars = [...document.querySelectorAll('.dock,.fab')].filter(n => getComputedStyle(n).display !== 'none'), on = n => n.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const links = bars.flatMap(n => [n, ...n.querySelectorAll('a,button')]).filter(n => n.matches('a,button')), was = document.activeElement;
  const focusable = links.filter(n => { n.focus({ preventScroll: true }); return document.activeElement === n; }).length; was?.focus?.({ preventScroll: true }); if (document.activeElement !== was) document.activeElement?.blur();
  const box = bars.map(n => { const r = n.getBoundingClientRect(); return { dock: n.matches('.dock'), l: r.left, r: r.right, t: r.top, b: r.bottom }; });
  return { total: links.length, seen: bars.filter(n => on(n) && n.getBoundingClientRect().top < innerHeight).length, bars: bars.length, focusable, inert: bars.filter(n => n.inert).length, state: document.documentElement.getAttribute('data-sticky-bar-state'),
    box, away: !!document.querySelector('.dock.away'), high: document.documentElement.scrollHeight, top: Math.round(document.querySelector('main').getBoundingClientRect().top + scrollY), dur: bars.map(n => getComputedStyle(n).transitionDuration).join() };
}; };
/* notes every frame from the first paint on in which the bar could be seen */
const WATCH = () => { window.__flash = 0; const look = () => { const d = document.querySelector('.dock'); if (d && getComputedStyle(d).display !== 'none' && getComputedStyle(d).visibility !== 'hidden') window.__flash++; if (!window.__stop) requestAnimationFrame(look); }; requestAnimationFrame(look); };

async function site(s) {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, all = [];
  const open = async ({ w = 375, before, block, reduce } = {}) => {
    /* a context each: of two tabs in one window, headless Chrome may stop drawing one, and then it gets no resize or scroll events */
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(); all.push(ctx); p.setDefaultTimeout(6000); p.setDefaultNavigationTimeout(25000); if (!before) p.on('pageerror', e => bad.push('script error: ' + e.message));
    await p.setRequestInterception(true); p.on('request', r => { const u = r.url(); (u.startsWith('data:') || u.startsWith(BASE)) && !u.endsWith('.mp4') && !(block && u.includes('/sticky-bar/')) ? r.continue() : r.abort(); });
    await p.setViewport({ width: w, height: 812 }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }]);
    await p.evaluateOnNewDocument(LIB); await p.evaluateOnNewDocument(WATCH); if (before) await p.evaluateOnNewDocument(before);
    await p.goto(BASE + s + '/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); return p;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms)), look = p => p.evaluate(() => window.__bar());
  const drawn = p => p.evaluate(() => new Promise((r, x) => { setTimeout(() => x(new Error('the page stopped drawing')), 5000); requestAnimationFrame(() => requestAnimationFrame(r)); }));
  const to = async (p, y) => { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await drawn(p); await wait(380); return look(p); };
  const hidden = (v, when) => { ok(v.bars && !v.seen, `bar can be seen ${when}`); ok(!v.focusable, `${v.focusable} bar buttons take focus ${when}`); ok(v.inert === v.bars, `bar isn't inert ${when}`); };
  const shown = (v, when) => { ok(v.bars && v.seen === v.bars, `bar doesn't show ${when}`); ok(v.total && v.focusable === v.total, `${v.focusable} of ${v.total} bar buttons take focus ${when}`); ok(!v.inert, `bar is inert ${when}`); };
  const none = NO_CTA.includes(s), extra = EXTRA || SAMPLE.includes(s);

  /* 1. first screen */
  let p = await open(); await wait(150); const v0 = await look(p), flash = await p.evaluate(() => window.__flash);
  const cta = await p.evaluate(() => { const r = [...document.querySelectorAll('[data-hero-cta]')].map(n => n.getBoundingClientRect()); return r.length ? { ok: r.every(x => x.width && x.height), b: Math.max(...r.map(x => x.bottom)) + scrollY, n: document.querySelectorAll('.hero [data-hero-cta]').length === r.length } : null; });
  if (SHOTS) await p.screenshot({ path: join(SHOTS, s + '-top.png') });
  if (none) { ok(!cta, 'has hero buttons after all'); shown(v0, 'at load, with no hero buttons'); }
  else if (!cta) bad.push('no hero buttons marked');
  else {
    ok(cta.ok && cta.n, 'hero buttons marked wrongly'); ok(!flash, `bar flashed for ${flash} frames on load`); hidden(v0, 'at load');
    /* 2. a sliver of the buttons still showing, then gone, then back */
    hidden(await to(p, cta.b - 4), 'with the hero buttons still in view');
    let past = await to(p, cta.b + 4);
    /* Clark's own rule also tucks the bar away while the chat or the estimate is on screen */
    if (s === 'clarks-heating-v5') { ok(past.state === 'shown' && !past.inert, 'not released past the hero buttons'); for (let y = cta.b; past.away && y < past.high; y += 300) past = await to(p, y); ok(!past.away, 'never shows'); }
    shown(past, 'past the hero buttons'); const d = past.box.find(x => x.dock); ok(d && Math.abs(d.b - 812) < 1 && d.l === 0 && d.r === 375, 'bar is out of place ' + JSON.stringify(d));
    ok(past.high === v0.high && past.top === v0.top, `page shifted: ${v0.high} to ${past.high}`); if (SHOTS) await p.screenshot({ path: join(SHOTS, s + '-past.png') });
    hidden(await to(p, cta.b - 30), 'after scrolling back up');
    /* straight to the end and back, with no stop at the buttons */
    const end = await to(p, 1e6); ok(end.state === 'shown' && !end.inert && (end.seen || end.away), "bar doesn't show after a jump to the end"); hidden(await to(p, 0), 'back at the top');
  }

  /* 3. chat opens from the hero or the round button while the bar is hidden, and from the bar once it shows. An open chat is never inert */
  const chat = async (sel, y) => { await to(p, y); const r = await p.evaluate(sel => { const a = [...document.querySelectorAll(sel)].find(n => n.checkVisibility({ visibilityProperty: true })); if (!a) return null; a.click(); const c = document.querySelector('dialog#chat') || document.querySelector('#chat,#intake');
    const res = { open: c.matches('dialog') ? c.open : location.hash === '#' + c.id, inert: !!c.closest('[inert]'), type: c.matches('dialog') ? (() => { const i = c.querySelector('#ask-in'); i.focus(); return document.activeElement === i; })() : true }; if (c.open) c.close(); return res; }, sel); return r; };
  const good = (r, from) => ok(r && r.open && !r.inert && r.type, `chat from ${from}: ${JSON.stringify(r)}`);
  const C = ['[data-chat]', 'a[href="#chat"]', 'a[href="#intake"]'], opener = pre => C.map(c => pre + c).join();
  if (s.endsWith('-v2')) good(await chat(opener('.hero '), 0), 'the hero');
  if (await p.$('.chat-fab')) good(await chat('.chat-fab', 0), 'the round button');
  let y = cta ? cta.b + 4 : 0; if (s === 'clarks-heating-v5') y = 1e6;
  good(await chat([opener('.dock '), '.fab[data-chat]', '.chat-fab'].join(), y), 'the bar');

  /* 4. the widths: a bar across the bottom up to data-bar, and wider than that exactly what the page does without the script */
  const at = async (q, w) => { await q.setViewport({ width: w, height: 812 }); await drawn(q); await wait(300); return look(q); };
  await to(p, 0); const plain = await open({ block: true }), max = await p.evaluate(() => { const m = document.querySelector('script[data-bar]').dataset.bar.match(/([\d.]+)(px|rem)/); return Math.floor(m[1] * (m[2] === 'rem' ? 16 : 1)); });
  const atMax = await at(p, max), edge = await at(plain, max), full = edge.box.find(x => x.dock); ok(full && full.l === 0 && full.r === max, `no bar at ${max}px`); if (!none) hidden(atMax, `at ${max}px`);
  for (const w of [max + 1, 1280]) { const x = await at(p, w), z = await at(plain, w), k = o => JSON.stringify([o.total, o.seen, o.focusable, o.inert, o.box]); ok(k(x) === k(z), `different at ${w}px: ${k(x)} was ${k(z)}`); const dk = z.box.find(q => q.dock); ok(!dk || dk.r - dk.l < w * .8, `still a bar at ${w}px`); }

  if (extra) {
    /* 5. fallbacks: script missing, no IntersectionObserver, no hero buttons marked */
    shown(await at(plain, 375), 'when the script is missing');
    for (const [name, before] of [['without IntersectionObserver', () => { delete window.IntersectionObserver; }], ['without hero buttons', () => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-hero-cta]').forEach(n => n.removeAttribute('data-hero-cta')), true)]]) {
      const q = await open({ before }); await wait(400); const v = await look(q); if (v.away) { ok(v.state !== 'hidden' && !v.inert, name); } else shown(v, name); await q.close(); }
    /* 6. motion: slides by default, doesn't with reduced motion */
    if (!none) { ok(/0\.2/.test(v0.dur), 'no slide: ' + v0.dur); const q = await open({ reduce: true }); await wait(100); const r0 = await look(q); hidden(r0, 'at load, reduced motion'); const zero = d => d.split(',').every(x => parseFloat(x) === 0); ok(zero(r0.dur), 'moves with reduced motion: ' + r0.dur);
      const r1 = await to(q, s === 'clarks-heating-v5' ? 1e6 : cta.b + 4); shown(r1, 'past the hero buttons, reduced motion'); ok(zero(r1.dur), 'moves with reduced motion: ' + r1.dur); hidden(await to(q, 0), 'back at the top, reduced motion');
      /* 7. keyboard: Tab never lands in the hidden bar, and reaches every button once it shows */
      const tab = async y => { await to(q, y); await q.evaluate(() => { const d = document.querySelector('.dock'), all = [...document.querySelectorAll('a[href],button,input,summary')].filter(n => n.checkVisibility({ visibilityProperty: true }) && !n.closest('[inert],dialog') && d.compareDocumentPosition(n) & 2); all.at(-1).focus({ preventScroll: true }); });
        let n = 0; for (let i = 0; i < 4; i++) { await q.keyboard.press('Tab'); if (await q.evaluate(() => !!document.activeElement?.closest('.dock,.fab'))) n++; } return n; };
      const t0 = await tab(0); ok(!t0, `Tab reached ${t0} hidden bar buttons`); const t1 = await tab(s === 'clarks-heating-v5' ? 1e6 : cta.b + 4); ok(t1 === r1.total, `Tab reached ${t1} of ${r1.total} bar buttons`); await q.close(); }
  }
  for (const c of all) await c.close(); return [...new Set(bad)];
}

const q = [...sites]; let fails = 0, done = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const s = q.shift(); let bad; try { bad = await site(s); } catch (e) { bad = ['stopped: ' + e.message]; } done++; if (bad.length) { fails++; console.log(`FAIL ${s}\n  ${bad.join('\n  ')}`); } else if (sites.length < 12) console.log('ok ' + s); } }));
console.log(`${done} sites checked, ${fails} failed`); await b.close(); process.exit(fails ? 1 : 0);
