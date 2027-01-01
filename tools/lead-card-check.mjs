#!/usr/bin/env node
/* Browser check of the "Here's the text [Business] would get" card, at 375x812.
   PPTR=<folder with node_modules, or the node_modules folder itself> node tools/lead-card-check.mjs [v2|upgrade|clarks|slug,slug] [1/3] [--motion] [--shots dir] [--list]
   Every form that takes a phone number is submitted, with both opt-in boxes left unchecked:
     booking   the form with the "Pick a time" calendar
     request   the same site form with self-booking switched off on the owner page, so its own questions show (upgrades only)
     callback  a separate call-me form, where a site has one
     chat      the chat, through to its confirmation
   *-v2 and clarks-heating-v5 have no request form besides the booking section and the chat. --list prints which forms each site has.
   Runs with reduced motion, which skips the typing pauses. --motion runs at normal speed instead. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http';
import { readdirSync, existsSync, mkdirSync, statSync, createReadStream } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const PP = process.env.PPTR || '/tmp/pptr', pp = createRequire((existsSync(join(PP, 'node_modules')) ? join(PP, 'node_modules') : PP) + '/')('puppeteer-core'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), part = argv.find(a => /^\d+\/\d+$/.test(a))?.split('/').map(Number), si = argv.indexOf('--shots'), SHOTS = si >= 0 ? argv[si + 1] : null, LIST = argv.includes('--list'), MOTION = argv.includes('--motion'), which = argv.find((a, i) => !a.startsWith('--') && !/^\d+\/\d+$/.test(a) && (si < 0 || i !== si + 1)) || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sites = readdirSync(ROOT).filter(d => /-(v2|upgrade)$/.test(d) || d === 'clarks-heating-v5').filter(d => !which || (which === 'v2' ? d.endsWith('-v2') : which === 'upgrade' ? d.endsWith('-upgrade') : which === 'clarks' ? d === 'clarks-heating-v5' : which.split(',').includes(d))).filter((d, i) => !part || i % part[1] === part[0] - 1);
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (!p.startsWith('/ai-website-demos/')) { r.writeHead(404); return r.end(); } p = join(ROOT, p.slice(17)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); createReadStream(p).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/ai-website-demos/`;
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', protocolTimeout: 60000 }), wait = ms => new Promise(r => setTimeout(r, ms));
/* web fonts come from outside: fetched once per run. Videos are skipped, since nothing here looks at them */
const UA = (await b.userAgent()).replace('Headless', ''), cache = new Map();
const outside = u => { if (!cache.has(u)) cache.set(u, fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(8000) }).then(async r => ({ status: r.status, contentType: r.headers.get('content-type') || undefined, headers: { 'access-control-allow-origin': '*' }, body: Buffer.from(await r.arrayBuffer()) })).catch(() => { cache.delete(u); return null; })); return cache.get(u); };
const PLACE = ['Not asked', 'Not given'], tally = {}, listed = {}, tall = [];
const BOOK = '#book-form, form[data-booking], #sb-form';

async function site(s) {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); return !!c; }, ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(25000);
  const upg = s.endsWith('-upgrade'), did = listed[s] = []; let want = 0;
  p.on('pageerror', e => bad.push('script error: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && /lead|consent|booking/i.test(m.text())) bad.push('console: ' + m.text()); });
  await p.setRequestInterception(true); p.on('request', async r => {
    const u = r.url(); if (r.method() !== 'GET') bad.push('sent something: ' + u);
    if (/\.mp4$/.test(u)) return r.abort().catch(() => {}); if (!/^https?:/.test(u) || u.startsWith(BASE)) return r.continue().catch(() => {});
    const x = ['image', 'stylesheet', 'font'].includes(r.resourceType()) ? await outside(u) : null; (x ? r.respond(x) : r.abort()).catch(() => {});
  });
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: MOTION ? 'no-preference' : 'reduce' }]); await p.setViewport({ width: 375, height: 812 });
  const open = async () => { await p.goto(BASE + s + '/', { waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.hasAttribute('data-booking-ready')); await p.evaluate(() => Promise.race([document.fonts.ready.then(() => 1), new Promise(r => setTimeout(r, 2000))])); };
  const leads = () => p.evaluate(s => JSON.parse(localStorage.getItem('demo-leads:' + s) || '[]'), s);
  const shot = async n => { if (SHOTS) { await p.screenshot({ path: join(SHOTS, `${s}-${n}.png`) }); } };
  const B = await (async () => { await open(); return p.evaluate(() => JSON.parse(document.getElementById('site-consent').textContent).business); })();

  /* name, phone, preference, and the two opt-in boxes read just before submitting */
  const width = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const person = async (sel, w) => (w.wide = Math.max(0, await width()), w.at = Date.now() - 1, p.evaluate((sel, w) => {
    const f = document.querySelector(sel), put = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
    put(f.querySelector('[name=name]'), w.name); put(f.querySelector('input[type=tel]'), w.typed); f.querySelector(`[name=contact_preference][value=${w.pref}]`).click(); if (w.email) put(f.querySelector('[name=email]'), w.email);
    const boxes = [...f.querySelectorAll('[name=sms_marketing],[name=newsletter]')]; return { n: boxes.length, on: boxes.filter(i => i.checked).length };
  }, sel, w));

  /* everything there is to know about the newest card on show */
  const check = async (tag, w, exp, sel) => { /* w = who they said they are, exp = the rest of what they entered */
    tally[tag] = (tally[tag] || 0) + 1; did.push(tag); want++;
    await p.waitForFunction(() => [...document.querySelectorAll('.lc-host')].some(n => n.getClientRects().length), { timeout: 3000, polling: 30 }).catch(() => {}); await wait(MOTION ? 1900 : 140);
    const c = await p.evaluate(tag => {
      const hosts = [...document.querySelectorAll('.lc-host')].filter(n => n.getClientRects().length), h = hosts.at(-1); if (!h) return null; const q = x => h.shadowRoot.querySelector(x), r = h.getBoundingClientRect(), clean = t => t.replace(/\u00a0/g, ' ').replace(/\u2011/g, '-').trim();
      const sees = n => { const b = n.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1 && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === h; };
      const whole = n => { const b = n.getBoundingClientRect(); return [[2, 2], [b.width - 3, 2], [2, b.height - 3], [b.width - 3, b.height - 3]].every(([x, y]) => document.elementFromPoint(b.x + x, b.y + y) === h); }; /* nothing overlaps a corner */
      const prev = h.previousElementSibling, pane = h.closest('.cx-scroll, .pane, .log'), pr = pane && pane.getBoundingClientRect(), btns = [...h.shadowRoot.querySelectorAll('button')];
      return { n: hosts.length, title: q('h3').textContent, tag: q('.tag').textContent, foot: q('.foot').textContent, time: q('time').textContent, iso: q('time').dateTime, v: Object.fromEntries([...h.shadowRoot.querySelectorAll('dd')].map(d => [d.dataset.field, clean(d.textContent)])), all: clean(q('.card').textContent),
        group: q('.card').getAttribute('role') === 'group' && q('#' + q('.card').getAttribute('aria-labelledby')) === q('h3'), status: !!q('[role=status]'), btns: btns.map(x => [x.textContent, x.type, Math.round(x.getBoundingClientRect().height)]), links: h.shadowRoot.querySelectorAll('a').length,
        box: [r.left, r.right, r.width, r.height].map(Math.round), spill: [...h.shadowRoot.querySelectorAll('.card *')].filter(n => { const b = n.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).length, page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        seen: [sees(q('h3')), sees(q('.top')), sees(btns[0]), sees(btns[1]), sees(q('.foot')), btns.every(whole)], log: !!h.closest('#log'), inpane: !pane || (q('h3').getBoundingClientRect().top >= pr.top - 1), after: prev ? prev.textContent.slice(0, 400) : '', pos: [Math.round(r.top), Math.round(r.bottom), pr && Math.round(pr.top), pr && Math.round(pr.bottom)] };
    }, tag);
    if (!ok(c, `${tag}: no card`)) return;
    await shot(tag);
    ok(c.n === 1, `${tag}: ${c.n} cards showing`); ok(c.title === `Here's the text ${B} would get:`, `${tag}: title ${c.title}`); ok(c.tag === 'Demo preview' && c.foot === "Demo – submissions aren't sent.", `${tag}: labels ${c.tag} / ${c.foot}`); ok(!/\bAI\b|undefined|null|\{\w+\}|\[Business\]/.test(c.all), `${tag}: text ${c.all}`);
    const shown = await p.evaluate(iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), c.iso); ok(c.time === shown && new Date(c.iso) >= w.at && new Date(c.iso) <= Date.now(), `${tag}: time ${c.time} ${c.iso}`);
    ok(c.v.name === w.name && c.v.phone === w.phone && c.v.preference === (w.pref === 'Email' ? `Email, ${w.email}` : w.pref), `${tag}: who ${JSON.stringify(c.v)}`);
    for (const k of ['town', 'issue', 'urgency', 'availability']) {
      const e = exp[k]; if (e == null || e === '') ok(c.v[k] === (e === '' ? 'Not given' : 'Not asked'), `${tag}: ${k} should be a placeholder, is "${c.v[k]}"`);
      else if (Array.isArray(e)) ok(!PLACE.includes(c.v[k]) && e.every(x => c.v[k].toLowerCase().includes(x.toLowerCase())), `${tag}: ${k} "${c.v[k]}" lacks ${JSON.stringify(e)}`); else ok(c.v[k] === e, `${tag}: ${k} "${c.v[k]}" should be "${e}"`);
    }
    if (exp.timing) ok(exp.timing.every(t => `${c.v.urgency} | ${c.v.availability}`.toLowerCase().includes(t.toLowerCase())), `${tag}: timing ${JSON.stringify(exp.timing)} not in "${c.v.urgency}" / "${c.v.availability}"`);
    ok(c.box[0] >= 0 && c.box[1] <= 375 && c.box[2] >= 220 && !c.spill && c.page <= w.wide, `${tag}: does not fit ${c.box} spill ${c.spill} page ${c.page}, was ${w.wide}`); 
    if (c.seen[0] && c.seen[1] && !c.seen.every(Boolean) && c.log) {
      /* a long message can make the card taller than a pop-up chat: the top must show at once, the buttons after scrolling the chat */
      tall.push(s); const r = await p.evaluate(() => {
        const h = [...document.querySelectorAll('.lc-host')].filter(n => n.getClientRects().length).at(-1), pane = h.closest('.cx-scroll, .pane') || h.closest('.log'), t = pane.scrollTop;
        if (h.offsetHeight < pane.clientHeight - 24) return 'though it would fit';
        pane.scrollTop += h.offsetHeight - pane.clientHeight + 24;
        const on = [...h.shadowRoot.querySelectorAll('button')].every(n => { const b = n.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === h; });
        pane.scrollTop = t; return on;
      });
      ok(r === true, `${tag}: buttons out of reach ${r} ${c.pos}`);
    } else ok(c.seen.every(Boolean) && c.inpane, `${tag}: not in view ${c.seen} ${c.pos}`);
    ok(tag !== 'chat' || (c.log && c.after.includes(w.name.split(' ')[0]) || /nothing was|no message is sent/i.test(c.after) && c.log), `${tag}: not right after the confirmation: ${c.after.slice(0, 120)}`); if (sel) ok(await p.evaluate(sel => !document.querySelector(sel).getClientRects().length && !!document.querySelector('.lc-host').closest('.done,[data-done],[id$=-done]'), sel), `${tag}: not inside the confirmation`);
    ok(c.group && c.status && !c.links && c.btns.map(x => x[0]).join() === 'Call customer,Schedule visit' && c.btns.every(x => x[1] === 'button' && x[2] >= 44), `${tag}: buttons ${JSON.stringify(c.btns)}`);
    /* keyboard: Tab reaches the first button, Enter and Space press. Neither leaves the page or saves anything */
    const before = [p.url(), JSON.stringify(await leads())];
    await p.evaluate(() => { const h = [...document.querySelectorAll('.lc-host')].filter(n => n.getClientRects().length).at(-1); h.shadowRoot.querySelector('button').focus(); });
    const says = () => p.evaluate(() => [...document.querySelectorAll('.lc-host')].filter(n => n.getClientRects().length).at(-1).shadowRoot.querySelector('[role=status]').textContent);
    await p.keyboard.press('Enter'); const one = await says(); await p.keyboard.press('Tab'); await p.keyboard.press('Space'); const two = await says();
    ok(!/\.\./.test(one + two), `${tag}: double period in "${two}"`); ok(/^Demo only\./.test(one) && one.includes(w.name) && /Nothing was scheduled\.$/.test(two) && one !== two, `${tag}: buttons say "${one}" / "${two}"`); ok(p.url() === before[0] && JSON.stringify(await leads()) === before[1], `${tag}: a button did something`);
    const L = await leads(); ok(L.length === want && L[0].name === w.name && L[0].phone === w.phone && L[0].sms === false && L[0].newsletter === false && L[0].preference === w.pref && L[0].version, `${tag}: saved as ${JSON.stringify(L[0])}`);
    for (const k of ['town', 'issue', 'urgency', 'availability']) if (!PLACE.includes(c.v[k])) ok(L[0]?.request?.[k] && L[0].request[k] === c.v[k], `${tag}: lead ${k} "${L[0]?.request?.[k]}" is not the card's "${c.v[k]}"`);
  };

  /* fills a site's own form, one step at a time, and returns what was picked as the customer would read it */
  const fill = sel => p.evaluate(async sel => {
    const f = document.querySelector(sel), dlg = f.closest('dialog'), vis = n => n.getClientRects().length > 0; if (dlg && !dlg.open) dlg.showModal(); f.scrollIntoView({ behavior: 'instant' });
    const face = i => vis(i.closest('label') || i), OWN = '.cx-block,.cx-email'; const TIMING = /^(when|window|urgency|visit|day|slot|drop)$/;
    for (let k = 0; k < 9; k++) {
      for (let r = 0; r < 2; r++) {
        const groups = {}; [...f.querySelectorAll('input[type=radio],input[type=checkbox]')].filter(i => !i.closest(OWN) && !i.disabled && face(i)).forEach(i => (groups[i.name] ||= []).push(i));
        Object.values(groups).forEach(g => { if (!g.some(i => i.checked)) g[Math.min(1, g.length - 1)].click(); });
      }
      const nx = [...f.querySelectorAll('[data-next]')].find(vis); if (!nx) break; nx.click(); await new Promise(r => setTimeout(r, 40));
    }
    const put = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
    const town = f.querySelector('[name=town],[name=bk-town]'), note = f.querySelector('[name=note]'), car = f.querySelector('[name=car]'); if (town && town.tagName === 'INPUT') put(town, '12 Main St, Portland'); if (note) put(note, 'Side door, please'); if (car) put(car, 'Honda Civic');
    const live = [...f.querySelectorAll('input:checked,select')].filter(i => !i.closest(OWN) && !i.closest('.sb,.sb-proxy,[data-panel][hidden]')), val = n => live.filter(i => n.test(i.name)).map(i => i.value);
    const day = f.querySelector('[name=sb_day]:checked'), win = f.querySelector('[name=sb_window]:checked');
    return { service: [...val(/^(service|problem|part|issue)$/), ...[...f.querySelectorAll('[name=sb_service]:checked')].map(i => i.value)], town: town ? town.value : null, extra: [note && note.value, car && car.value, ...val(/^place$/)].filter(Boolean), timing: val(TIMING), slot: day && win ? `${day.value}, ${win.value}` : null, asks: { urgency: !!f.querySelector('[name=urgency]'), calendar: !!f.querySelector('.sb') } };
  }, sel);
  const submitForm = async (tag, sel, w) => {
    const got = await fill(sel), o = await person(sel, w); ok(o.n === 2 && o.on === 0, `${tag}: opt-in boxes ${JSON.stringify(o)}`);
    await p.evaluate(sel => document.querySelector(sel).querySelector('[type=submit]').click(), sel);
    const exp = { town: got.town, issue: [...got.service, ...got.extra], urgency: undefined, availability: undefined };
    if (tag === 'booking') { ok(got.slot, 'booking: no slot picked'); exp.availability = got.slot; }
    else if (got.timing.length) { exp.timing = got.timing; exp.urgency = exp.availability = null; }
    await check(tag, w, tag === 'booking' || !got.timing.length ? exp : { ...exp, ...await p.evaluate(() => { const h = [...document.querySelectorAll('.lc-host')].find(n => n.getClientRects().length), r = {}; h?.shadowRoot.querySelectorAll('dd').forEach(d => { if (/urgency|availability/.test(d.dataset.field) && !d.classList.contains('none')) r[d.dataset.field] = [d.textContent]; }); return r; }) }, sel);
  };

  /* 1. booking */
  await submitForm('booking', BOOK, { name: 'Pat Booker', typed: '860 555 0123', phone: '(860) 555-0123', pref: 'Call' });
  await p.evaluate(() => [...document.querySelectorAll('[data-again]')].find(n => n.getClientRects().length)?.click()); await wait(50); ok(await p.evaluate(() => ![...document.querySelectorAll('.lc-host')].some(n => n.getClientRects().length)), 'booking: card still showing after starting over');
  /* 2. request form: upgrades with self-booking off */
  if (upg) {
    await p.evaluate(s => localStorage.setItem('demo-booking:' + s, '{"on":false}'), s); await open(); ok(await p.evaluate(() => ![...document.querySelectorAll('.sb')].some(n => n.getClientRects().length)), 'request: calendar still there');
    await submitForm('request', BOOK, { name: 'Lee Request', typed: '(203) 555-0144', phone: '(203) 555-0144', pref: 'Email', email: 'lee@example.com' }); await p.evaluate(s => localStorage.removeItem('demo-booking:' + s), s);
  } else ok(await p.evaluate(() => [...document.querySelectorAll('form')].filter(f => f.querySelector('input[type=tel]')).map(f => f.id).join()) === 'sb-form', 'a request form this check does not know about');
  /* 3. any other form that takes a phone number */
  await open(); const others = await p.evaluate(BOOK => [...document.querySelectorAll('form')].filter(f => f.querySelector('input[type=tel]') && !f.matches(BOOK) && f.id !== 'cap').map(f => '#' + f.id), BOOK);
  for (const sel of others) { ok(sel === '#cb-form', 'unknown form ' + sel); await submitForm('callback', sel, { name: 'Kim Callback', typed: '8605550155', phone: '(860) 555-0155', pref: 'Call' }); }

  /* 4. chat, from a fresh page */
  await open(); const w = { name: 'Sam Chatter', typed: '860-555-0166', phone: '(860) 555-0166', pref: 'Text' }; let sel = '#cap', exp;
  const settle = async () => { let n = -1; for (let k = 0; k < 20; k++) { await wait(MOTION ? 600 : 70); const l = await p.evaluate(() => document.querySelector('.dots') ? -1 : document.querySelector('#log').textContent.length); if (l > 0 && l === n) return; n = l; } };
  if (upg) {
    const one = 'The unit is making a loud noise at my house in Cromwell', two = 'This week is fine, mornings are best';
    await p.evaluate(() => [...document.querySelectorAll('[data-chat]')].find(x => !x.dataset.chat).click()); await wait(60);
    for (const t of [one, two]) { await p.evaluate(t => { const i = document.querySelector('#ask-in'); i.value = t; i.form.requestSubmit(); }, t); await settle(); }
    exp = { town: 'Cromwell', issue: `${one} / ${two}`, urgency: 'This week', availability: 'Mornings' };
  } else {
    await p.evaluate(() => document.querySelector('#log').scrollIntoView({ block: 'center', behavior: 'instant' })); await settle(); const said = [];
    for (let k = 0; k < 8 && !(await p.$('#log form, .pane form')); k++) { said.push(await p.evaluate((k, first) => { const c = [...document.querySelectorAll('#chips button')], x = k ? c[1] || c[0] : c[first]; x?.click(); return x?.textContent; }, k, s === 'clarks-heating-v5' ? 2 : 1)); await settle(); }
    const clark = s === 'clarks-heating-v5'; exp = clark ? { issue: `${said[1]}: ${said[0]}`, town: said[2], urgency: said[3], availability: said[4] } : { issue: said[0], town: said[1], urgency: said[2], availability: undefined };
    ok(said.length === (clark ? 5 : 3), 'chat asked ' + said.join()); sel = '#log form, .pane form';
  }
  const o = await person(sel, w); ok(o.n === 2 && o.on === 0, 'chat: opt-in boxes ' + JSON.stringify(o)); await p.evaluate(sel => { const x = document.querySelector(sel).querySelector('[type=submit]'); x.scrollIntoView({ block: 'nearest', behavior: 'instant' }); x.click(); }, sel); await check('chat', w, exp);

  /* 5. the owner page lists each request with the same details */
  const L = await leads(); await p.goto(BASE + s + '/owner/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.querySelector('.cx-lead'));
  await p.evaluate(() => SiteConsent.ready); await wait(120); const own = await p.evaluate(() => [[...document.querySelectorAll('.cx-own')].map(n => n.parentElement.textContent.replace(/\u00a0/g, ' ').replace(/\u2011/g, '-')), document.documentElement.scrollWidth - document.documentElement.clientWidth]);
  ok(own[0].length === want && own[1] <= 0, `owner: ${own[0].length} leads of ${want}, overflow ${own[1]}`); L.forEach((l, i) => { for (const [k, v] of Object.entries(l.request || {})) if (v && !(l.booking && k === 'availability')) ok(own[0][i]?.includes(v), `owner: lead ${i} lacks ${k} "${v}"`); if (l.booking) ok(own[0][i]?.includes(l.booking.day) && own[0][i]?.includes(l.booking.window), 'owner: no appointment'); });
  if (SHOTS) { await p.evaluate(() => document.querySelector('.cx-own').scrollIntoView({ behavior: 'instant' })); await shot('owner'); }
  await ctx.close(); return bad;
}
const queue = [...sites]; let failed = 0;
await Promise.all(Array.from({ length: 3 }, async () => { for (let s; (s = queue.shift());) { const bad = await site(s).catch(e => ['crashed: ' + e.message.slice(0, 300)]); if (bad.length) { failed++; console.log(`✗ ${s}\n   ` + [...new Set(bad)].join('\n   ')); } } }));
if (LIST) for (const s of sites) console.log(`${s}: ${listed[s]?.join(', ')}`);
if (tall.length) console.log(`${tall.length} chat cards are taller than the pop-up chat with this long message, and scroll inside it`);
console.log(`submissions checked: ${Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`${sites.length - failed} of ${sites.length} sites pass`); await b.close(); srv.close(); process.exit(failed ? 1 : 0);
