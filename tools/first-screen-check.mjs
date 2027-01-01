#!/usr/bin/env node
/* Browser check of the phone header and the first screen.
   PPTR=<folder with node_modules> node tools/first-screen-check.mjs [v2|upgrade|clarks|slug,slug] [1/3] [--json file] [--shots dir]
   Header: at 375, 320, 360 and 390px, on the home, privacy and text-terms pages, nothing in the header may run off the side, be cut off or overlap.
   Each is tried as it loads, with web fonts blocked, with images blocked, and with both blocked.
   First screen: at 375x812, where each hero call, chat and booking button ends. Buttons ending at or below 812 are listed, not failed.
   "other" marks controls further down the hero that aren't its main buttons. A part like 1/3 runs every third site, so parts can run side by side. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http';
import { readdirSync, readFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const pp = createRequire(process.env.PPTR + '/')('puppeteer-core'), ROOT = process.env.ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; }, JSONF = opt('--json'), SHOTS = opt('--shots'), part = argv.find(a => /^\d+\/\d+$/.test(a))?.split('/').map(Number), which = argv.find(a => !/^\d+\/\d+$/.test(a)); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const pick = d => !which || (which === 'v2' ? d.endsWith('-v2') : which === 'upgrade' ? d.endsWith('-upgrade') : which === 'clarks' ? d === 'clarks-heating-v5' : which.split(',').includes(d));
const sites = readdirSync(ROOT).filter(d => /-(v2|upgrade)$/.test(d) || d === 'clarks-heating-v5').filter(pick).filter((_, i) => !part || i % part[1] === part[0] - 1); if (!sites.length) { console.error('no such site'); process.exit(1); }
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); p = p.startsWith('/ai-website-demos/') ? join(ROOT, p.slice(17)) : ''; if (p && existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!p || !existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/ai-website-demos/`;
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', protocolTimeout: 60000 });

/* in the page */
const HEADER = () => {
  const W = document.documentElement.clientWidth, top = document.querySelector('body>header') || document.querySelector('header'); if (!top) return ['no header'];
  const name = n => n.tagName.toLowerCase() + (n.getAttribute('class') ? '.' + n.getAttribute('class').split(' ')[0] : ''), out = [], seen = n => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && n.getBoundingClientRect().width > 1;
  if (document.documentElement.scrollWidth > W) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}`);
  const all = [...top.querySelectorAll('a,button,img,b,span,small,strong,p')].filter(n => seen(n) && !n.closest('svg'));
  for (const n of all) { const r = n.getBoundingClientRect(); if (r.right > W + .5 || r.left < -.5) out.push(`${name(n)} runs to ${r.right.toFixed(1)} of ${W}`); if (!n.matches('img') && n.scrollWidth > n.clientWidth + 1 && n.clientWidth) out.push(`${name(n)} content ${n.scrollWidth} in ${n.clientWidth}`); }
  /* what each link really draws, its text and its image included */
  const ink = n => { const g = document.createRange(); g.selectNodeContents(n); const q = [n.getBoundingClientRect(), ...g.getClientRects()].filter(r => r.width > 1); return { l: Math.min(...q.map(r => r.left)), r: Math.max(...q.map(r => r.right)), t: Math.min(...q.map(r => r.top)), b: Math.max(...q.map(r => r.bottom)) }; };
  const acts = all.filter(n => n.matches('a,button') && !n.closest('nav:not(.open) ul')); for (const n of acts) { const k = ink(n); if (k.r > W + .5) out.push(`${name(n)} draws to ${k.r.toFixed(1)} of ${W}`); }
  acts.forEach((x, i) => acts.slice(i + 1).forEach(y => { if (x.contains(y) || y.contains(x)) return; const p = ink(x), q = ink(y), w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (w > 1 && h > 4) out.push(`${name(x)} and ${name(y)} overlap by ${w.toFixed(1)}`); }));
  return [...new Set(out)];
};
const HERO = () => {
  const hero = document.querySelector('.hero'), marked = [...document.querySelectorAll('[data-hero-cta]')]; if (!hero) return null;
  const items = [...hero.querySelectorAll('a,button')].filter(n => n.checkVisibility({ visibilityProperty: true }) && n.getBoundingClientRect().width > 1).map(n => {
    const h = n.getAttribute('href') || '', t = n.textContent.replace(/\s+/g, ' ').trim(), box = n.getBoundingClientRect();
    const kind = h === 'tel:911' ? null : h.startsWith('tel:') ? 'call' : n.matches('[data-chat]') || /^#(chat|intake)$/.test(h) ? 'chat' : /^#(book|booking|self-book)/.test(h) || n.matches('[data-book]') ? 'booking' : h.startsWith('sms:') ? 'text' : null;
    return kind && { kind, text: t.slice(0, 50), cta: marked.some(m => m.contains(n)), top: +(box.top + scrollY).toFixed(1), bottom: +(box.bottom + scrollY).toFixed(1) };
  }).filter(Boolean);
  const y = s => { const n = hero.querySelector(s); return n ? +n.getBoundingClientRect().bottom.toFixed(1) : null; };
  return { items, header: (document.querySelector('header')?.getBoundingClientRect().height || 0), h1: y('h1'), group: marked.length ? +Math.max(...marked.map(n => n.getBoundingClientRect().bottom + scrollY)).toFixed(1) : null };
};
const MODES = [['normal', () => false], ['fonts blocked', u => /\.woff2?(\?|$)/.test(u)], ['images blocked', u => /\.(webp|png|jpe?g|svg|gif|avif)(\?|$)/.test(u)], ['both blocked', u => /\.(woff2?|webp|png|jpe?g|svg|gif|avif)(\?|$)/.test(u)]];
async function site(s) {
  const res = { slug: s, header: [], hero: null, heroNoFonts: null }, ctx = await b.createBrowserContext();
  for (const [mode, no] of MODES) for (const pg of ['', 'privacy/', 'sms-terms/']) {
    if (pg && !existsSync(join(ROOT, s, pg))) continue;
    const p = await ctx.newPage(); await p.setCacheEnabled(false); await p.setRequestInterception(true);
    p.on('request', r => { const u = r.url(); u.startsWith('data:') || (u.startsWith(BASE) && !u.endsWith('.mp4') && !no(u)) ? r.continue() : r.abort(); });
    await p.setViewport({ width: 375, height: 812, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto(BASE + s + '/' + pg, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await new Promise(r => setTimeout(r, pg ? 30 : 200));
    if (!pg && mode === 'normal') { res.hero = await p.evaluate(HERO); if (SHOTS) await p.screenshot({ path: join(SHOTS, s + '.png') }); }
    if (!pg && mode === 'fonts blocked') res.heroNoFonts = await p.evaluate(HERO);
    for (const w of [375, 320, 360, 390]) { await p.setViewport({ width: w, height: 812, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 40)); const bad = await p.evaluate(HEADER); if (bad.length) { res.header.push({ page: pg || 'home', width: w, mode, problems: bad }); if (SHOTS && !pg) await p.screenshot({ path: join(SHOTS, `${s}-header-${w}-${mode.replace(' ', '-')}.png`), clip: { x: 0, y: 0, width: w, height: 160 } }); } }
    await p.close();
  }
  await ctx.close(); return res;
}
const q = [...sites], all = []; await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) { const s = q.shift(); try { all.push(await site(s)); } catch (e) { all.push({ slug: s, error: e.message, header: [] }); } } }));
all.sort((x, y) => x.slug.localeCompare(y.slug)); let fails = 0;
for (const r of all) { if (r.error || r.header.length) { fails++; console.log(`FAIL ${r.slug}${r.error ? ' stopped: ' + r.error : ''}`); r.header.forEach(h => console.log(`  ${h.page} ${h.width}px, ${h.mode}: ${h.problems.join('; ')}`)); } }
console.log('\nHero buttons ending at or below 812px on a 375x812 phone:'); const low = all.filter(r => r.hero?.items.some(i => i.bottom >= 812));
for (const r of low) console.log(`  ${r.slug}: ${r.hero.items.map(i => `${i.cta ? '' : 'other '}${i.kind} "${i.text}" ${i.top}-${i.bottom}`).join(' | ')}`);
console.log(`\n${all.length} sites checked. Header problems on ${fails}. Hero buttons at or below the fold on ${low.length}.`);
if (JSONF) writeFileSync(JSONF, JSON.stringify(all, null, 1)); await b.close(); process.exit(fails ? 1 : 0);
