#!/usr/bin/env node
/* Adds the shared self-booking hooks to the demo sites: every *-v2 and *-upgrade folder, and clarks-heating-v5.
   Usage: node tools/booking-rollout.mjs [folder that holds the sites] [--only slug,slug] [--check]
   Default folder: this repo. Safe to re-run at any time: it edits text in place, takes out its own earlier hooks first,
   and refuses to write a page if anything inside <header> would change. It never touches logos, images, videos or styles.
   No booking wording belongs in this file. It lives in booking/booking.json. */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), check = args.includes('--check'), oi = args.indexOf('--only');
const only = oi >= 0 ? args[oi + 1].split(',') : null;
const dirArg = args.find((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1));
const ROOT = resolve(dirArg || join(dirname(fileURLToPath(import.meta.url)), '..'));

let slug = '', problems = 0;
const fail = m => { problems++; console.error(`${slug}: ${m}`); };
const unesc = s => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- Hooks ---------- */
const HOOK = /<script type="application\/json" id="site-booking">[\s\S]*?<\/script>\n<script src="[^"]*booking\/booking\.js" defer><\/script>\n/g;
const SECTION = /<section [^>]*data-booking-section[\s\S]*?<\/section>\n/g, OWNER = /<section [^>]*id="booking"[\s\S]*?<\/section>\n/g;
const hook = (cfg, up) => `<script type="application/json" id="site-booking">${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>\n<script src="${up}booking/booking.js" defer></script>\n`;
/* v5-generator/templates.mjs writes the same two sections. Keep them the same */
const section = cls => `<section class="sec pickt${cls}" id="pick-a-time" aria-labelledby="h-time" data-booking-section hidden><div class="wrap"><div class="head"><h2 id="h-time" data-booking-text="title"></h2><p data-booking-text="intro"></p></div><div data-booking-mount></div></div></section>\n`;
const ownerSection = cls => `<section class="${cls}" id="booking" aria-labelledby="h-booking"><div class="wrap"><div data-booking-owner></div></div></section>\n`;
const before = (h, rx, text) => { const m = h.match(rx); if (!m) { fail('no match for ' + rx); return h; } return h.slice(0, m.index) + text + h.slice(m.index); };
/* the booking hook sits above the consent hook, so tools/consent-rollout.mjs can still be re-run on its own */
const addHook = (h, cfg, up) => before(h, /<script type="application\/json" id="site-consent">/, hook(cfg, up));
const ownerPage = (h, cfg, cls) => addHook(before(h.replace(HOOK, '').replace(OWNER, ''), /<section [^>]*id="leads"/, ownerSection(cls)), cfg, '../../');

/* ---------- Reading a site's own booking form ---------- */
const VOID = /^(input|br|img|hr|meta|link|source|path|circle|rect|ellipse|line|use)$/;
/* every tag in the form with the attributes of the elements around it */
function* tags(html) {
  const stack = [];
  for (const m of html.matchAll(/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/gi)) {
    const [, close, tag, raw, self] = m;
    if (close) { const i = stack.map(x => x.tag).lastIndexOf(tag); if (i >= 0) stack.length = i; continue; }
    const at = Object.fromEntries([...raw.matchAll(/([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)].map(a => [a[1], unesc(a[2] ?? a[3] ?? a[4] ?? '')]));
    const node = { tag, at, end: m.index + m[0].length, up: [...stack] }; yield node;
    if (!self && !VOID.test(tag)) stack.push(node);
  }
}
const TIME = ['when', 'window', 'urgency', 'visit', 'day', 'slot', 'drop', 'date'];
/* sites where the list needs a name the form itself doesn't spell out. whole: that kind of work is one job type */
const KIND = { 'mull-bros-upgrade': { prefix: { oil: 'Oil delivery' } }, 'steben-motors-upgrade': { whole: { body: 'Body damage' } } };

function formConfig(html) {
  const m = html.match(/<form[^>]*(?:id="book-form"|data-booking)[^>]*>[\s\S]*?<\/form>/); if (!m) { fail('no booking form'); return null; }
  const f = m[0], all = [...tags(f)], fields = all.filter(n => /^(input|select)$/.test(n.tag) && n.at.name), K = KIND[slug] || {};
  const text = n => unesc(f.slice(n.end).split('</')[0].replace(/<[^>]+>/g, '').trim());
  const panel = n => (n.up.find(u => u.at['data-panel']) || { at: {} }).at['data-panel'], tab = n => (n.up.find(u => u.at.role === 'tabpanel') || { at: {} }).at.id;
  /* timing questions. Some day lists are filled in by the site's own script, so look for their empty box */
  const own = all.find(n => 'data-days' in n.at || n.at.id === 'days'), dayName = own && (own.at['data-days'] ? 'when' : 'day');
  const has = n => fields.some(x => x.at.name === n && x.at.type !== 'hidden') || dayName === n;
  const names = TIME.filter(has), main = dayName || ['day', 'slot', 'when', 'window'].find(has); if (!main) { fail('no timing question found'); return null; }
  const spot = dayName ? own : fields.find(x => x.at.name === main), where = panel(spot);
  const service = ['service', 'problem', 'part'].find(has); if (!service) { fail('no service list found'); return null; }
  const jobs = [];
  for (const n of fields.filter(x => x.at.name === service)) {
    const p = panel(n), t = tab(n); if (where && p && p !== where) continue; /* an emergency-only list never reaches the calendar */
    if (K.whole?.[p]) { if (!jobs.some(j => j.kind === p)) jobs.push({ name: K.whole[p], kind: p }); continue; }
    if (n.tag === 'select') { const list = f.slice(n.end, f.indexOf('</select>', n.end)); for (const o of list.matchAll(/<option[^>]*>([^<]*)/g)) jobs.push({ name: cap(unesc(o[1])), value: unesc(o[1]) }); continue; }
    const label = t ? all.find(x => x.at['aria-controls'] === t) : null, pre = label ? text(label) : K.prefix?.[p];
    jobs.push({ name: pre ? `${pre}: ${cap(n.at.value)}` : cap(n.at.value), value: n.at.value, ...(t || p ? { panel: t || p } : {}) });
  }
  if (jobs.length < 2 || new Set(jobs.map(j => j.name)).size !== jobs.length) fail('odd service list: ' + jobs.map(j => j.name).join(' | '));
  const sec = html.lastIndexOf('<section', m.index), id = html.slice(sec).match(/^<section[^>]*\bid="([^"]+)"/), inside = html.slice(sec, m.index).includes('</section>') || html.slice(sec, m.index).includes('<dialog');
  return { mode: 'form', anchor: id && !inside ? id[1] : '', service, time: [main, ...names.filter(n => n !== main)], jobs };
}

/* ---------- The three kinds of site ---------- */
function v2(get, put) {
  let h = get('index.html').replace(HOOK, '').replace(SECTION, '');
  const biz = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(x => x.hasOfferCatalog);
  if (!biz) return fail('no services in the business data');
  const cfg = { mode: 'section', jobs: biz.hasOfferCatalog.itemListElement.map(o => ({ name: o.itemOffered.name })) };
  /* right after the services, on a background that neither neighbor uses */
  const i = h.indexOf('<section class="sec services'), end = h.indexOf('</section>\n', i) + 11; if (i < 0 || end < 11) return fail('no services section');
  const sf = s => (s.match(/^<section class="[^"]*\bsf-(\w+)/) || [])[1], near = [sf(h.slice(i)), sf(h.slice(end))], pick = ['alt', 'base', 'pop', 'deep'].find(x => !near.includes(x));
  h = h.slice(0, end) + section(` sf-${pick}`) + h.slice(end);
  put('index.html', addHook(h, cfg, '../')); put('owner/index.html', ownerPage(get('owner/index.html'), cfg, 'sec sf-pop'));
}
function upgrade(get, put) {
  const h = get('index.html').replace(HOOK, ''), cfg = formConfig(h); if (!cfg) return;
  put('index.html', addHook(h, cfg, '../'));
  const o = get('owner/index.html'), cls = (o.match(/<section class="([^"]*)" id="leads"/) || [])[1]; if (!cls) return fail('no leads section on the owner page');
  put('owner/index.html', ownerPage(o, cfg, cls === 'ow-leads' ? 'ow-booking' : cls));
  /* this site writes the request out as a text message, so it needs the picked time in that sentence */
  if (slug === 'gs-friendly-tree-service-upgrade') {
    let a = get('app.js');
    if (!a.includes("picked('sb_day')")) {
      const from = "''}, ${soon}. ${picked('window')} are good.${town", to = "''}${slot ? `. I picked ${slot.replace(/\.$/, '')}.` : `, ${soon}. ${picked('window')} are good.`}${town";
      const line = "  $('#bub').textContent = `Hi,"; if (!a.includes(from) || !a.includes(line)) return fail('the text-message note has changed');
      a = a.replace(from, () => to).replace(line, () => "  const slot = picked('sb_window') && `${picked('sb_day')}, ${picked('sb_window')}`;\n" + line).replace("picked('reach')", "picked('contact_preference')");
    }
    put('app.js', a);
  }
}
function clarks(get, put) {
  let h = get('index.html').replace(HOOK, '').replace(SECTION, '');
  const jobs = [...h.matchAll(/<a class="svc [^>]*>[\s\S]*?<h3>(.*?)<\/h3>/g)].map(m => ({ name: unesc(m[1]) })); if (jobs.length !== 4) return fail('expected four services');
  const cfg = { mode: 'section', jobs };
  h = before(h, /<!-- Estimate -->\n/, section(''));
  put('index.html', addHook(h, cfg, '../')); put('owner/index.html', ownerPage(get('owner/index.html'), cfg, 'sec'));
}

const kind = d => d === 'clarks-heating-v5' ? clarks : d.endsWith('-v2') ? v2 : d.endsWith('-upgrade') ? upgrade : null;
const sites = readdirSync(ROOT).filter(d => kind(d) && existsSync(join(ROOT, d, 'owner/index.html')) && (!only || only.includes(d)));
const headers = h => (h.match(/<header[\s\S]*?<\/header>/g) || []).join('\n');
let changed = 0;
for (slug of sites) {
  const start = problems, out = {}, get = n => readFileSync(join(ROOT, slug, n), 'utf8');
  kind(slug)(get, (n, t) => { out[n] = t; if (headers(t) !== headers(get(n))) fail(`${n}: the header would change`); });
  if (problems > start) { console.error(`${slug}: left alone`); continue; }
  for (const [n, t] of Object.entries(out)) { if (get(n) === t) continue; changed++; if (check) console.log('would change ' + join(slug, n)); else writeFileSync(join(ROOT, slug, n), t); }
}
console.log(`${sites.length} sites, ${changed} files ${check ? 'would change' : 'changed'}, ${problems} problems`);
process.exit(problems || (check && changed) ? 1 : 0);
