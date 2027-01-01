#!/usr/bin/env node
/* Browser check of the consent work on the published sites.
   PPTR=<node_modules with puppeteer-core> node tools/consent-check.mjs [v2|upgrade|clarks|slug] [--shots dir]
   The expected wording is typed out here on purpose, apart from consent.json, so a slip in either shows up. */
import { createRequire } from 'node:module'; import { createServer } from 'node:http';
import { readdirSync, existsSync, mkdirSync, statSync, createReadStream } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const pp = createRequire(process.env.PPTR + '/')('puppeteer-core'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/* a third argument like 2/3 runs the second third of the list */
const part = process.argv.find(a => /^\d\/\d$/.test(a));
const which = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '', si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? process.argv[si + 1] : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sites = readdirSync(ROOT).filter(d => /-(v2|upgrade)$/.test(d) || d === 'clarks-heating-v5').filter(d => !which || (which === 'v2' ? d.endsWith('-v2') : which === 'upgrade' ? d.endsWith('-upgrade') : which === 'clarks' ? d === 'clarks-heating-v5' : d === which)).filter((d, i) => !part || i % +part[2] === part[0] - 1);
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (!p.startsWith('/ai-website-demos/')) { r.writeHead(404); return r.end(); } p = join(ROOT, p.slice(17)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); createReadStream(p).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/ai-website-demos/`;
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', protocolTimeout: 60000 }), wait = ms => new Promise(r => setTimeout(r, ms));

const WORDS = B => ({
  pref: 'How should we reach you about this request?', phone: `${B} will use this number to respond to your request. If you choose Text, msg & data rates may apply. Reply STOP to opt out or HELP for help.`, email: 'Email (optional)',
  sms: `Yes, send me text offers and maintenance reminders from ${B} at the number above. Texts may be sent using automated technology, including an AI assistant. Consent is not a condition of any purchase or service. Up to 4 msgs/month. Msg & data rates may apply. Reply STOP to cancel, HELP for help. See our Privacy Policy and SMS Terms.`,
  news: `Email me ${B}'s newsletter with seasonal home tips and offers. Unsubscribe anytime with the link in every email. See our Privacy Policy.`,
  notice: `By submitting, you agree that ${B} may contact you about this request by the method you chose. ${B} sends all messages from this site. We don't sell your personal information or share your mobile number with third parties for their marketing. Privacy Policy`,
  demo: 'Demo – submissions aren\'t sent',
  chat: `You're chatting with ${B}'s AI assistant, not a person. A team member can follow up. Please don't share payment or health details. Emergency? If you smell gas or a CO alarm goes off, leave the home and call 911. If you're in crisis, call or text 988.`
});

/* logos and web fonts come from outside. Fetch each once per run, so 100 page loads don't get throttled */
const UA = (await b.userAgent()).replace('Headless', ''), cache = new Map();
const outside = u => { if (!cache.has(u)) cache.set(u, fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(8000) }).then(async r => ({ status: r.status, contentType: r.headers.get('content-type') || undefined, headers: { 'access-control-allow-origin': '*' }, body: Buffer.from(await r.arrayBuffer()) })).catch(() => null)); return cache.get(u); };
async function site(s) {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(25000);
  p.on('pageerror', e => bad.push('script error: ' + e.message)); p.on('request', r => { if (r.method() !== 'GET') bad.push('sent something: ' + r.url()); });
  await p.setRequestInterception(true); p.on('request', async r => { if (!/^https?:/.test(r.url()) || r.url().startsWith(BASE)) return r.continue(); const x = await outside(r.url()); (x ? r.respond(x) : r.abort()).catch(() => {}); });
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) bad.push('missing ' + r.url()); });
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.setViewport({ width: 375, height: 812 });
  const shot = async n => { if (!SHOTS) return; await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.screenshot({ path: join(SHOTS, `${s}-${n}.png`) }); };
  const open = async sub => { await p.goto(BASE + s + '/' + sub, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => SiteConsent.ready.then(() => new Promise(r => setTimeout(r, 120)))); };
  const wide = async tag => { for (const w of [320, 375, 768, 1280]) { await p.setViewport({ width: w, height: 812 }); const look = () => p.evaluate(() => { const W = document.documentElement.clientWidth; return W >= 360 && document.documentElement.scrollWidth > W ? document.documentElement.scrollWidth - W : [...document.querySelectorAll('.cx-block,.cx-block *,.cx-note,.cx-demo,.cx-disc,.cx-doc *,.cx-owner *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).length; }); let o = 1; for (let k = 0; k < 8 && o; k++) { await wait(k ? 150 : 60); o = await look(); } ok(!o, `${tag} overflow at ${w}`); } await p.setViewport({ width: 375, height: 812 }); };
  /* reads one form's consent block */
  const read = sel => p.evaluate(sel => { const f = document.querySelector(sel), q = x => f.querySelector(x), tx = n => n ? n.textContent.replace(/\u00a0/g, ' ') : null, href = n => [...(n ? n.querySelectorAll('a') : [])].map(a => `${a.textContent}>${new URL(a.href).pathname}`).join();
    const btn = q('[type=submit]'), notice = q('.cx-notice'), em = q('[name=email]'); return { pref: tx(q('fieldset legend.cx-legend')), opts: [...f.querySelectorAll('[name=contact_preference]')].map(i => i.value).join(), phone: tx(q('.cx-note')), email: tx(em.labels[0]), sms: tx(q('[name=sms_marketing]').labels[0]), news: tx(q('[name=newsletter]').labels[0]), notice: tx(notice), demo: tx(q('.cx-demo')),
      on: [...f.querySelectorAll('.cx-block input')].filter(i => i.checked).length, smsLinks: href(q('[name=sms_marketing]').labels[0]), newsLinks: href(q('[name=newsletter]').labels[0]), noticeLinks: href(notice), above: !!(notice.compareDocumentPosition(btn) & 4), below: !!(q('input[type=tel]').compareDocumentPosition(q('.cx-note')) & 4), radios: [...f.querySelectorAll('[name=contact_preference]')].every(i => i.required), ids: [...document.querySelectorAll('[id]')].map(n => n.id).filter((x, i, a) => a.indexOf(x) !== i).join() }; }, sel);
  const words = (r, W, tag) => { for (const k of ['pref', 'phone', 'email', 'sms', 'news', 'notice', 'demo']) ok(r[k] === W[k], `${tag} wording: ${k} = ${r[k]}`); const pr = `Privacy Policy>/ai-website-demos/${s}/privacy/`, st = `SMS Terms>/ai-website-demos/${s}/sms-terms/`;
    ok(r.opts === 'Text,Call,Email' && r.radios, tag + ' options'); ok(r.on === 0, tag + ' something is pre-checked'); ok(r.smsLinks === `${pr},${st}`, tag + ' sms links ' + r.smsLinks); ok(r.newsLinks === pr && r.noticeLinks === pr, tag + ' privacy links'); ok(r.above && r.below, tag + ' order'); ok(!r.ids, tag + ' duplicate ids ' + r.ids); };
  const leads = () => p.evaluate(() => JSON.parse(localStorage.getItem('demo-leads:' + JSON.parse(document.getElementById('site-consent').textContent).slug) || '[]'));
  const set = (sel, v) => p.evaluate((sel, v) => { const i = document.querySelector(sel); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v);
  const click = sel => p.evaluate(sel => document.querySelector(sel).click(), sel);
  const submit = sel => p.evaluate(sel => document.querySelector(sel + ' [type=submit]').click(), sel);
  /* name + phone in, then: no preference, Email without an address, bad address, each must be refused */
  const refuse = async (sel, tag) => { const n0 = (await leads()).length; await submit(sel); ok((await leads()).length === n0 && await p.evaluate(s => document.querySelector(s + ' .cx-err').textContent !== '', sel), tag + ' took a request with no preference');
    await click(`${sel} [value=Email][name=contact_preference]`); ok(await p.evaluate(s => document.querySelector(s + ' [name=email]').required, sel), tag + ' email not required for Email'); await submit(sel); await set(`${sel} [name=email]`, 'pat@example'); await submit(sel); ok((await leads()).length === n0, tag + ' took a bad email'); };

  await open(''); const B = await p.evaluate(() => JSON.parse(document.getElementById('site-consent').textContent).business), W = WORDS(B); await wide('home');
  ok(await p.evaluate(() => [...document.querySelectorAll('footer a')].map(a => a.getAttribute('href')).filter(h => /(privacy|sms-terms)\/$/.test(h)).length === 2), 'footer links');
  const telForms = await p.evaluate(() => [...document.querySelectorAll('form')].filter(f => f.querySelector('input[type=tel]')).map(f => f.id === 'cap' ? '#cap' : f.id ? '#' + f.id : 'form[data-booking]'));
  let want = 0;
  for (const sel of telForms.filter(x => x !== '#cap')) {
    words(await read(sel), W, sel);
    const fill = async () => { await p.evaluate(async sel => { const f = document.querySelector(sel), dlg = f.closest('dialog'); if (dlg && !dlg.open) dlg.showModal(); f.scrollIntoView();
      const shown = n => n.getClientRects().length > 0 || (n.type === 'radio' && n.closest('label')?.getClientRects().length > 0); const pickAll = () => { const names = new Set([...f.querySelectorAll('input[type=radio]')].filter(shown).map(i => i.name)); names.delete('contact_preference'); f.querySelectorAll('[data-req]').forEach(g => { const i = [...g.querySelectorAll('input[type=checkbox]')].filter(shown); if (i.length && !i.some(x => x.checked)) i[0].click(); }); names.forEach(n => { const g = [...f.querySelectorAll(`input[name="${n}"]`)].filter(shown); if (!g.some(i => i.checked)) g.find(i => !i.disabled)?.click(); }); f.querySelectorAll('select').forEach(x => { if (shown(x) && !x.value && x.options[1]) { x.value = x.options[1].value; x.dispatchEvent(new Event('change', { bubbles: true })); } }); };
      for (let k = 0; k < 8; k++) { pickAll(); pickAll(); /* arrival windows show up once a day is picked */ const nx = [...f.querySelectorAll('[data-next]')].find(shown); if (nx) nx.click(); else break; await new Promise(r => setTimeout(r, 40)); } }, sel); };
    await fill(); ok(await p.evaluate(s => document.querySelector(s + ' input[type=tel]').getClientRects().length > 0 && document.querySelector(s + ' .cx-block').getClientRects().length > 0 && document.querySelector(s + ' [type=submit]').getClientRects().length > 0, sel), sel + ' last step not showing');
    await submit(sel); await set(`${sel} [name=name]`, 'Pat Demo'); await set(`${sel} [name=phone]`, '8605550123'); await refuse(sel, sel);
    await p.evaluate(s => document.querySelector(s + ' .cx-set').scrollIntoView({ block: 'center' }), sel); await shot('form' + sel.replace(/\W/g, '')); 
    if (SHOTS) { await p.setViewport({ width: 1280, height: 900 }); await p.evaluate(s => document.querySelector(s + ' .cx-set').scrollIntoView({ block: 'center' }), sel); await shot('wide' + sel.replace(/\W/g, '')); await p.setViewport({ width: 375, height: 812 }); }
    await set(`${sel} [name=email]`, 'pat@example.com'); await submit(sel); await wait(60); want++;
    let L = await leads(); ok(L.length === want && L[0].preference === 'Email' && L[0].sms === false && L[0].newsletter === false && L[0].version && L[0].agent && L[0].url, sel + ' not saved with every box unchecked');
    ok(await p.evaluate(s => !document.querySelector(s).getClientRects().length, sel), sel + ' no confirmation'); await shot('done' + sel.replace(/\W/g, ''));
    const says = await p.evaluate(() => [...document.querySelectorAll('.done,[data-done],[id$=-done]')].filter(n => n.getClientRects().length).map(n => n.innerText).join(' ')); ok(!/call you back|a call back|call from the office|\bcall you\b/i.test(says), sel + ' confirmation still promises a call: ' + says.slice(0, 200)); ok(/email/i.test(says), sel + ' confirmation skips the preference');
    await p.evaluate(() => [...document.querySelectorAll('[data-again],#cb-again')].find(n => n.getClientRects().length)?.click()); await wait(60);
    const r2 = await p.evaluate(s => { const f = document.querySelector(s); return { back: f.getClientRects().length > 0, on: [...f.querySelectorAll('.cx-block input:checked')].length }; }, sel); ok(r2.back && (sel === '#cb-form' || r2.on === 0), sel + ' start over');
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  }
  /* chat */
  const discs = await p.evaluate(() => [...document.querySelectorAll('[data-consent-chat]')].map(n => n.textContent)); ok(discs.length && discs.every(t => t === W.chat), 'chat notice ' + discs.length);
  const cap = telForms.includes('#cap'), F = cap ? '#cap' : '#log form, .pane form', ask = async t => { await p.evaluate(t => { const i = document.querySelector('#ask-in,#sayIn,#say:not(form)'); i.value = t; i.form.requestSubmit(); }, t); await wait(230); /* wait out the typing dots, then until the log stops growing */ let n = -1; for (let k = 0; k < 15; k++) { const s = await p.evaluate(() => document.querySelector('.dots') ? -1 : document.querySelector('#log').textContent.length); if (s > 0 && s === n) break; n = s; await wait(90); } };
  if (cap) { await p.evaluate(() => [...document.querySelectorAll('[data-chat]')].find(x => !x.dataset.chat).click()); await wait(80); words(await read('#cap'), W, 'cap'); } else await p.evaluate(() => document.querySelector('#log').scrollIntoView({ block: 'center' }));
  const log = () => p.evaluate(() => document.querySelector('#log').textContent); ok((await log()).includes(`I'm ${B}'s assistant`), 'greeting');
  await shot('chat'); await ask('Are you a real person?'); ok((await log()).includes(`I'm an AI assistant for ${B}`), 'does not say it is an AI when asked');
  /* trades with no gas answer of their own rely on the notice above the chat */
  await ask('I smell gas'); const gas = /911/.test((await log()).split('I smell gas')[1]); await ask('I smell gas, are you a bot?'); ok(!gas || /911/.test((await log()).split('I smell gas, are you a bot?')[1] || ''), 'gas message lost'); ok((await log()).split('I smell gas, are you a bot?')[1]?.includes('AI assistant for'), 'gas + bot question');
  if (!cap) { for (let k = 0; k < 9 && !(await p.$('#log form, .pane form')); k++) { await p.evaluate(() => { const c = [...document.querySelectorAll('#chips button')]; (c.find(b => /keep going/.test(b.textContent)) || c[0])?.click(); }); await wait(230); } ok(await p.$(F), 'never asked for a number'); await p.evaluate(F => { document.querySelector(F).id = 'who-t'; }, F); words(await read('#who-t'), W, 'chat form'); }
  else { if (await p.evaluate(() => document.querySelector('#cap').hidden)) await ask('ok thanks'); if (await p.evaluate(() => document.querySelector('#cap').hidden)) ok(false, 'cap never opened'); }
  const C = cap ? '#cap' : '#who-t', phone = cap ? 'phone' : 'tel'; await submit(C); await set(`${C} [name=name]`, 'Pat Chat'); await set(`${C} [name=${phone}]`, '8605550124'); if (await p.$(C + ' input[name=tel]')) await set(`${C} [name=tel]`, '8605550124'); await refuse(C, 'chat');
  const seen = await p.evaluate(async C => { const f = document.querySelector(C), out = [], d = [...document.querySelectorAll('[data-consent-chat]')].find(n => n.parentElement.contains(f)); f.querySelector('[type=submit]').scrollIntoView({ block: f.closest('dialog') ? 'nearest' : 'center' }); await new Promise(r => setTimeout(r, 120)); const r = f.querySelector('[type=submit]').getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); out.push(!!t && f.querySelector('[type=submit]').contains(t)); const q = d.getBoundingClientRect(); out.push(q.height > 20 && q.top >= 0 && q.bottom < innerHeight && [4, q.height - 4].every(y => d.contains(document.elementFromPoint(q.x + 30, q.y + y)))); return out; }, C); ok(seen[1], 'notice not kept in view'); ok(seen[0], 'chat submit button covered');
  await p.evaluate(C => document.querySelector(C + ' .cx-set').scrollIntoView({ block: 'center' }), C); await shot('cap');
  await click(`${C} [value=Text][name=contact_preference]`); await set(`${C} [name=email]`, ''); await click(`${C} [name=sms_marketing]`); await submit(C); await wait(260); want++;
  const L = await leads(); ok(L.length === want && L[0].preference === 'Text' && L[0].sms && !L[0].newsletter, 'chat lead not saved ' + JSON.stringify(L[0])); const end = (await log()).slice(-420); ok(!/would call you|call you back|they’d call/.test(end), 'chat still promises a call: ' + end); await shot('chatdone');
  /* other pages */
  await open('owner/'); await wide('owner'); const o = await p.evaluate(() => ({ h: document.querySelector('#h-leads')?.textContent, own: document.querySelectorAll('.cx-own').length, all: document.querySelectorAll('.cx-lead').length, t: document.querySelector('.cx-owner').textContent }));
  ok(o.h === 'Compliant lead capture' && o.own === want && o.all === want + 4, `owner leads ${JSON.stringify([o.own, o.all, want])}`); for (const x of ['5 years', '10 business days', '9 a.m.–8 p.m. ET', '10DLC', 'not collected in this demo', 'Simulated sample', 'STOP, QUIT, END, REVOKE, OPT OUT, CANCEL and UNSUBSCRIBE']) ok(o.t.includes(x), 'owner lacks ' + x);
  await p.evaluate(() => document.querySelector('#leads').scrollIntoView()); await shot('owner'); if (SHOTS) { await p.setViewport({ width: 1280, height: 1100 }); await p.evaluate(() => document.querySelector('#leads').scrollIntoView()); await shot('ownerwide'); }
  for (const [d, need] of [['privacy/', ['We do not sell personal data.', 'Mobile numbers and SMS opt-in data are not shared with third parties or affiliates for marketing.', '45 days', 'under 13', 'January 1, 2027', 'profiling', 'Chat transcripts', 'AI chat provider', 'unsubscribe', B]], ['sms-terms/', ['HELP', 'STOP', 'Up to 4 msgs/month', 'not liable', 'Privacy Policy', `${B} Text Messages`]]]) {
    await open(d); await wide(d); const t = await p.evaluate(() => document.querySelector('main').textContent); for (const x of need) ok(t.includes(x), `${d} lacks ${x}`); ok(!/\[Business\]|\{\w+\}/.test(t), d + ' has an unfilled blank'); await p.evaluate(() => scrollTo(0, 0)); await shot(d.slice(0, -1)); }
  ok(await p.evaluate(() => document.querySelector('.cx-doc a[href$="privacy/"]') !== null), 'sms terms link to privacy');
  await ctx.close(); return bad;
}
const queue = [...sites]; let failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => { for (let s; (s = queue.shift());) { const bad = await site(s).catch(e => ['crashed: ' + e.message.slice(0, 300)]); if (bad.length) { failed++; console.log(`✗ ${s}\n   ` + [...new Set(bad)].join('\n   ')); } } }));
console.log(`${sites.length - failed} of ${sites.length} sites pass`); await b.close(); srv.close(); process.exit(failed ? 1 : 0);
