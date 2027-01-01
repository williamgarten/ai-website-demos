#!/usr/bin/env node
/* Adds the shared consent hooks to the hand-built sites: every *-upgrade folder and clarks-heating-v5.
   Usage: node tools/consent-rollout.mjs [folder that holds the sites] [--only slug,slug] [--check]
   Default folder: this repo. Safe to re-run: it edits text in place, and never touches heroes, videos or images.
   The *-v2 sites are not handled here. Their generator (ai-website-agency-blitz/v5-generator) writes the same hooks.
   No consent, privacy or disclosure wording belongs in this file. It lives in consent/consent.json. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), check = args.includes('--check'), oi = args.indexOf('--only');
const only = oi >= 0 ? args[oi + 1].split(',') : null;
const dirArg = args.find((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1));
const ROOT = resolve(dirArg || join(dirname(fileURLToPath(import.meta.url)), '..'));

/* public emails in the prospect research that the demo page itself doesn't show. Anything else missing stays a marked placeholder */
const EMAIL = {
  'cameron-plumbing-and-heating-upgrade': 'cameronplumber@gmail.com', 'hicks-plumbing-and-heating-upgrade': 'hicksplumbingllc@gmail.com',
  'jmb-plumbing-upgrade': 'info@jmbplumbingCT.com', 'ugo-digrazia-ac-and-heating-upgrade': 'ugo@ugohvac.com'
};

const unesc = s => s.replace(/&amp;/g, '&');
let slug = '', problems = 0;
const fail = m => { problems++; console.error(`${slug}: ${m}`); };
/* one edit. done = text that proves it was already made. A miss on both is reported, never skipped quietly */
const edit = (s, from, to, done) => {
  if (done && s.includes(done)) return s;
  const out = s.replace(from, to);
  if (out === s) fail('no match for ' + String(from).slice(0, 90));
  return out;
};
const soft = (s, list) => list.reduce((t, [a, b]) => t.replaceAll(a, b), s);

function facts(html) {
  const all = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m => { const j = JSON.parse(m[1]); return Array.isArray(j) ? j : j['@graph'] || [j]; });
  const b = all.find(x => x.telephone), a = b.address || {}, d = b.telephone.replace(/\D/g, '').slice(-10);
  const mail = [b.email].flat()[0] || (html.match(/mailto:([^"?]+)/) || [])[1] || EMAIL[slug] || null;
  const address = a.streetAddress ? `${a.streetAddress}, ${a.addressLocality}, ${a.addressRegion || 'CT'}${a.postalCode ? ' ' + a.postalCode : ''}` : null;
  return { business: unesc(b.name), phone: `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`, email: mail, address };
}

const HOOK = /<script type="application\/json" id="site-consent">[\s\S]*?<\/script>\n<script src="[^"]*consent\/consent\.js" defer><\/script>\n/g;
const hook = (f, page) => `<script type="application/json" id="site-consent">${JSON.stringify({ slug, page, ...f }).replace(/</g, '\\u003c')}</script>\n<script src="../${page === 'home' ? '' : '../'}consent/consent.js" defer></script>\n`;
/* ../booking hooks belong on the customer and owner pages only (see tools/booking-rollout.mjs) */
const BOOKING = /<script type="application\/json" id="site-booking">[\s\S]*?<\/script>\n<script src="[^"]*booking\/booking\.js" defer><\/script>\n/g;
const legal = up => `<span data-legal> · <a href="${up}privacy/">Privacy Policy</a> · <a href="${up}sms-terms/">SMS Terms</a></span>`;
const LEGAL = /<span data-legal>.*?<\/span>/g;
const CHAT = '<div data-consent-chat></div>\n';

/* lines that stopped being true once demo requests are kept in the browser */
const SAVED = [
  ['so nothing is sent or saved', 'so nothing is sent'], ['Nothing is sent or saved.', 'Nothing is sent. Demo requests stay in this browser.'],
  ["Nothing is sent, and no one's details are saved.", 'Nothing is sent. Demo requests stay in this browser.']
];

/* lines about a site's own form, or the live site's, that the new fields would contradict */
const COPY = {
  'newington-electric-upgrade': [['Three questions, not sixteen', 'A short form, not sixteen questions'], ["leave a number. We'll ask for the rest when we call.", "leave a number. We'll ask for the rest when we reach you."], ['This concept asks for three things.', 'This concept asks for three things, then how to reach the customer.']],
  'salafia-electric-upgrade': [['in three taps and a phone number.', 'in a few taps and a phone number.']],
  'hunters-pool-center-upgrade': [[', how they heard about you, and consent checkboxes.', ' and how they heard about you.'], ['a service, a day, a name and a phone number.', 'a service, a day, a name, a phone number and how to reach them.']],
  'reed-mechanical-solutions-upgrade': [[', interest and a message, plus an acceptance checkbox.', ', interest and a message.']],
  'family-pest-control-upgrade': [['It also asks for a preferred contact method, email, phone, pest type', 'It also asks for email, phone, pest type']]
};

/* privacy/ and sms-terms/: the owner page's own frame around an empty box that consent.js fills */
function legalPages(dir, owner, f, put) {
  for (const [page, title, key] of [['privacy', 'Privacy Policy', 'privacy'], ['sms-terms', 'SMS Terms', 'smsTerms']]) {
    const name = f.business.replace(/&/g, '&amp;');
    let h = owner.replace(HOOK, '').replace(BOOKING, '').replace(/<script src="owner\.js" defer><\/script>/, () => hook(f, page).trimEnd()).replace('href="owner.css"', 'href="../owner/owner.css"');
    h = h.replace(/<title>.*?<\/title>/, () => `<title>${title}: ${name}</title>`).replace(/(<meta name="description" content=")[^"]*/, (_, a) => `${a}${title} for the ${name} demo site.`);
    h = h.replace(/<main id="main">[\s\S]*<\/main>/, () => `<main id="main"><div class="wrap"><div data-consent-doc="${key}"><noscript><p>This page needs JavaScript. Call ${f.phone} instead.</p></noscript></div></div></main>`);
    if (!h.includes('data-consent-doc') || !h.includes('id="site-consent"')) fail(page + ' page is missing its hooks');
    put(`${page}/index.html`, h);
  }
}
const ownerPage = (html, f, before, cls) => {
  let h = soft(html.replace(HOOK, ''), [...SAVED, ...(COPY[slug] || [])]);
  h = edit(h, '<script src="owner.js" defer></script>', m => hook(f, 'owner') + m);
  h = h.replace(/<section class="[^"]*" id="leads"[\s\S]*?<\/section>\n/, '');
  h = edit(h, before, m => `<section class="${cls}" id="leads" aria-labelledby="h-leads"><div class="wrap"><div data-consent-owner></div></div></section>\n${m}`);
  /* after the last paragraph in the footer's inner wrap */
  const i = h.lastIndexOf('<footer'), foot = h.slice(i).replace(LEGAL, '');
  const spot = /<a href="\.\.\/">[^<]*<\/a>/.test(foot) ? /<a href="\.\.\/">[^<]*<\/a>/ : /<p>.*?(?=<\/p>)/;
  return h.slice(0, i) + edit(foot, spot, m => m + legal('../'));
};

function upgrade(dir, get, put) {
  let h = soft(get('index.html').replace(HOOK, '').replace(LEGAL, ''), [...SAVED, ...(COPY[slug] || []),
    ['Ask for a call back</button>', 'Send my request</button>'], ['<dt>Call back</dt>', '<dt>Phone</dt>'], ['<dt>Callback</dt>', '<dt>Phone</dt>'],
    ['Who should we call back?', 'Who should we get back to?'], ['Who do we call back?', 'Who do we get back to?'],
    ['<legend>Who should we call or text?</legend>', '<legend>Who should we get back to?</legend>'], ['<legend>Who should we call?</legend>', '<legend>Who should we get back to?</legend>'],
    ['<h2 id="chat-h">Chat with us</h2><p>After-hours desk</p>', '<h2 id="chat-h">Chat with us</h2><p>After-hours assistant</p>']]);
  const f = facts(h);
  h = edit(h, '<script src="app.js" defer></script>', m => hook(f, 'home') + m);
  h = edit(h, /<div class="log" id="log"/, m => CHAT + m, 'data-consent-chat');
  h = edit(h, /<a href="\.\/owner\/">[^<]*<\/a>/, m => m + legal('./'));

  let a = get('app.js');
  a = a.replace('No network calls, and nothing is stored.', 'Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser.')
    .replace('no network calls, nothing stored.', 'nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser.');
  /* the greeting says it's an AI assistant (from consent.json), then asks the site's own opening question */
  a = edit(a, /("?hello"?: ?)(["'])((?:\\.|(?!\2).)*)\2/, (_, k, q, s) => `${k}${q}${s.slice(Math.max(s.lastIndexOf('. '), s.lastIndexOf('! ')) + 2)}${q}`, 'SiteConsent.greet(');
  a = edit(a, "say('us', SITE.hello)", "say('us', SiteConsent.greet(SITE.hello))", 'SiteConsent.greet(');
  a = edit(a, /say\('us', answer\((\w+)\)\)/, "say('us', SiteConsent.answer($1, answer($1)))", 'SiteConsent.answer(');
  a = edit(a, /(const checkPerson = (\w+) => \{[\s\S]*?)  return a && b;\n/, (_, s, v) => `${s}  return SiteConsent.submit(${v}, a && b);\n`, 'SiteConsent.submit(');
  a = a.replaceAll("['Call back', pretty", "['Phone', pretty").replaceAll('. Call back ${', '. Phone: ${').replaceAll('} as the number to call. ', '}. ');
  if (slug.startsWith('hicks-')) {
    h = soft(h, [['<h2>Request a call back</h2>', '<h2>Have us get back to you</h2>'], ['>Call me back</button>', '>Send my request</button>'], ["<p>We'd call <span id=\"cb-who\">", "<p>We'd <span id=\"cb-how\">call</span> <span id=\"cb-who\">"]]);
    a = edit(a, "  if (!a || !b) { (a ? name : phone).focus(); return; }\n  $('#cb-num').textContent = pretty(phone.value);", "  const lead = SiteConsent.submit(cb, a && b);\n  if (!a || !b) { (a ? name : phone).focus(); return; }\n  if (!lead) return;\n  $('#cb-how').textContent = lead.preference.toLowerCase();\n  $('#cb-num').textContent = lead.preference === 'Email' ? lead.email : pretty(phone.value);", 'SiteConsent.submit(cb');
  }
  /* this form already asked "call or text?". The shared question replaces it */
  if (slug.startsWith('gs-friendly')) {
    h = h.replace(/<fieldset data-row="Reach me by"[\s\S]*?<\/fieldset>/, '');
    a = a.replace("You'd get a call or text back.", "You'd hear back from me.");
  }
  put('index.html', h); put('app.js', a);

  const src = get('owner/index.html'), cls = src.includes('class="ow-sec"') ? 'ow-sec' : src.includes('class="sec"') ? 'sec' : 'ow-leads';
  const o = ownerPage(src, f, src.includes('aria-labelledby="h-real"') ? /<section[^>]*aria-labelledby="h-real"/ : /<section[^>]*aria-labelledby="h-next"/, cls);
  put('owner/index.html', o); legalPages(dir, o, f, put);
}

function clarks(dir, get, put) {
  let h = get('index.html').replace(HOOK, '').replace(LEGAL, '').replaceAll(CHAT, '');
  const f = { business: "Clark's Heating", phone: '(860) 346-1137', email: null, address: '16 Alsop Ave, Middletown, CT 06457' }; /* as shown on the page; it has no schema block */
  h = edit(h, /<script src="app\.js"[^>]*><\/script>/, m => hook(f, 'home') + m);
  h = edit(h, '<div class="slots" id="slots"', m => CHAT + m); h = edit(h, '<div class="v-stage">', m => CHAT + m);
  h = edit(h, '<a href="owner/">Owner preview</a>', m => m + legal(''));

  let a = get('app.js'); const has = 'SiteConsent.';
  if (!a.includes(has)) {
    a = edit(a, 'nothing is sent, stored or booked. */', 'nothing is sent or booked.\n   ../consent/consent.js supplies the consent and AI-disclosure wording and keeps finished demo requests in this browser. */');
    a = edit(a, "  f.append(el('span','badge',DEMO));\n  const n=field", '  const n=field');
    a = edit(a, 'if(bad.length){bad[0].i.focus();return}', 'const lead=SiteConsent.submit(f,!bad.length);if(bad.length)bad[0].i.focus();if(!lead)return;');
    a = edit(a, 'who={name,tel};const m=add(\'bot\',`Okay, ${name}. The number to call back is ${tel}.`);book()', 'who={name,tel,pref:lead.preference};const m=add(\'bot\',`Okay, ${name}. On the live site we\'d ${SiteConsent.reach(lead)}.`);book()');
    a = edit(a, "form=f;log.after(f);", 'form=f;log.after(f);SiteConsent.attach(f);');
    a = edit(a, "['Callback number',who.tel]]", "['Callback number',who.tel],[SiteConsent.t('form.summaryLabel'),who.pref]]");
    a = edit(a, "  if(/^start over/i.test(text)){restart();return}\n", "  if(SiteConsent.bot(text)){later(()=>{add('bot',SiteConsent.bot(text));if(want==='done')setChips(['See the ballpark estimate','Start over']);else next('')});return}\n  if(/^start over/i.test(text)){restart();return}\n");
    a = edit(a, "m.append(a,' from outside. The heat can wait.');", "m.append(a,' from outside. The heat can wait.');const ai=SiteConsent.bot(text);if(ai)add('bot',ai);");
    a = edit(a, "add('bot','Hi, this is the Clark\\'s Heating demo chat. What\\'s it doing? Tap one or type it out.');setChips(STEPS[0].opts);", "/* the chat opens once the AI disclosure above it is showing */\n SiteConsent.ready.then(()=>{if(!log.children.length){add('bot',SiteConsent.greet('What\\'s it doing? Tap one or type it out.'));setChips(STEPS[0].opts)}},()=>{});");
    a = edit(a, "who==='Desk'?'Clark\\'s Heating':who", "who==='Desk'?`Clark\\'s Heating ${SiteConsent.t('chat.sender')}`:who");
    a = edit(a, "  M('call');mode='reply';status('Replying…');line('Desk',r)", "  r=SiteConsent.answer(text,r);\n  M('call');mode='reply';status('Replying…');line('Desk',r)");
  }
  put('index.html', h); put('app.js', a);
  const src = get('owner/index.html').replace('<small>Next September</small>', '<small>Next September, if they opted in</small>');
  const o = ownerPage(src, f, /<section[^>]*aria-labelledby="h-real"/, 'sec');
  put('owner/index.html', o); legalPages(dir, o, f, put);
}

const sites = readdirSync(ROOT).filter(d => (/-upgrade$/.test(d) || d === 'clarks-heating-v5') && existsSync(join(ROOT, d, 'app.js')) && (!only || only.includes(d)));
let changed = 0;
for (slug of sites) {
  const dir = join(ROOT, slug), before = problems, out = {};
  (slug === 'clarks-heating-v5' ? clarks : upgrade)(dir, n => readFileSync(join(dir, n), 'utf8'), (n, t) => { out[n] = t; });
  if (problems > before) { console.error(`${slug}: left alone`); continue; }
  for (const [n, t] of Object.entries(out)) {
    const p = join(dir, n); if (existsSync(p) && readFileSync(p, 'utf8') === t) continue;
    changed++; if (check) { console.log('would change ' + join(slug, n)); continue; }
    mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, t);
  }
}
console.log(`${sites.length} sites, ${changed} files ${check ? 'would change' : 'changed'}, ${problems} problems`);
process.exit(problems || (check && changed) ? 1 : 0);
