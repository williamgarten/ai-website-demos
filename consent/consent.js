/* Shared contact-preference and consent runtime for every demo site.
   All wording comes from consent.json next to this file. See README.md.
   Nothing here sends data: demo requests are kept in this browser's localStorage, one key per site. */
(() => {
'use strict';
if (window.SiteConsent) return;

const HERE = new URL('.', document.currentScript.src);
const site = JSON.parse(document.getElementById('site-consent').textContent);
const ROOT = site.page === 'home' ? './' : '../';
const KEY = 'demo-leads:' + site.slug;
let T = null, Card = null, count = 0;

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const nb = s => s.replace(/\((\d{3})\) (\d{3})-(\d{4})/g, '($1)\u00a0$2\u2011$3'); /* keeps a phone number on one line */
/* fills [Business] and {phone}; a missing email or address falls back to the marked placeholder */
const fill = s => s.replace(/\[Business\]/g, () => site.business).replace(/\{phone\}/g, () => nb(site.phone))
  .replace(/\{email\}/g, () => site.email || T.placeholders.email).replace(/\{address\}/g, () => site.address || T.placeholders.address);
const t = path => T ? fill(path.split('.').reduce((o, k) => o[k], T)) : '';

/* text with "Privacy Policy" and "SMS Terms" turned into links, and placeholders marked */
function rich(node, text, plain) {
  const links = { [T.linkText.privacy]: ['privacy', 'privacy/'], [T.linkText.sms]: ['sms-terms', 'sms-terms/'] };
  const marks = Object.values(T.placeholders), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp('(' + [...Object.keys(links), ...marks].map(esc).join('|') + ')');
  fill(text).split(rx).forEach(part => {
    if (links[part] && !plain && links[part][0] !== site.page) {
      const a = el('a', 'cx-link', part); a.href = ROOT + links[part][1];
      if (site.page === 'home') { a.target = '_blank'; a.rel = 'noopener'; }
      node.append(a);
    } else if (marks.includes(part)) node.append(el('mark', 'cx-ph', part));
    else node.append(part);
  });
  return node;
}

/* ---------- Forms ---------- */
const forms = new WeakMap(), extras = new WeakMap();
const validEmail = v => /^[^\s@,;]+@[^\s@,;.]+(\.[^\s@,;.]+)*\.[^\s@,;.]{2,}$/.test(v);

function build(form) {
  if (forms.has(form)) return;
  const phone = form.querySelector('input[type=tel]'); if (!phone) return;
  const id = 'cx' + ++count, F = T.form;
  const errOf = (phone.getAttribute('aria-describedby') || '').split(' ').map(x => x && form.querySelector('#' + CSS.escape(x))).find(Boolean);

  /* the email field copies the site's own phone field, so it looks native */
  const wrap = phone.closest('.field, .cf'), label = phone.closest('label') || form.querySelector(`label[for="${phone.id}"]`);
  const email = phone.cloneNode(false), emailErr = errOf ? errOf.cloneNode(false) : el('p', 'err'), emailText = el('span', 'cx-etext');
  const emailBox = el('div', wrap ? [...wrap.classList].filter(c => c === 'field' || c === 'cf').join(' ') : '');
  const emailLabel = label.cloneNode(false); emailLabel.append(emailText);
  Object.assign(email, { id: id + '-email', name: 'email', type: 'email', value: '', placeholder: '', maxLength: 120 });
  email.inputMode = 'email'; email.autocomplete = 'email'; email.required = false;
  ['value', 'aria-required', 'aria-invalid', 'placeholder'].forEach(a => email.removeAttribute(a));
  emailErr.id = id + '-email-err'; emailErr.setAttribute('role', 'alert'); email.setAttribute('aria-describedby', emailErr.id);
  if (label.contains(phone)) { emailLabel.append(email); emailBox.append(emailLabel, emailErr); }
  else { emailLabel.htmlFor = email.id; emailBox.append(emailLabel, email, emailErr); }
  emailBox.classList.add('cx-email');

  const note = rich(el('p', 'cx-fine cx-note'), F.phoneNote); note.id = id + '-note';
  phone.setAttribute('aria-describedby', [phone.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
  if (errOf) errOf.before(note); else phone.after(note);

  const set = el('fieldset', 'cx-set'), opts = el('div', 'cx-opts'), prefErr = el('p', (errOf ? errOf.className : 'err') + ' cx-err');
  set.append(el('legend', 'cx-legend', fill(F.preferenceLabel)));
  prefErr.id = id + '-pref-err'; prefErr.setAttribute('role', 'alert'); set.setAttribute('aria-describedby', prefErr.id);
  const radios = F.preferenceOptions.map(v => {
    const l = el('label', 'cx-opt'), i = el('input'); i.type = 'radio'; i.name = 'contact_preference'; i.value = v; i.required = true;
    l.append(i, el('span', '', v)); opts.append(l); return i;
  });
  set.append(opts, prefErr);

  const box = (name, text) => {
    const row = el('div', 'cx-check'), i = el('input'), l = rich(el('label'), text);
    i.type = 'checkbox'; i.name = name; i.id = id + '-' + name; l.htmlFor = i.id; row.append(i, l); return [row, i];
  };
  const [smsRow, sms] = box('sms_marketing', F.smsMarketing), [newsRow, news] = box('newsletter', F.newsletter);
  const block = el('div', 'cx-block');
  block.append(set, emailBox, smsRow, newsRow, rich(el('p', 'cx-fine cx-notice'), F.submitNotice));

  /* goes right above the submit button, or at the end of the step that holds the phone field */
  const step = phone.closest('.step'), button = form.querySelector('[type=submit]');
  if (step && !step.contains(button)) step.append(block);
  else { let n = button; while (n.parentElement !== form && !n.parentElement.contains(phone)) n = n.parentElement; n.before(block); }
  form.prepend(el('p', 'cx-demo', t('demo.label')));
  form.setAttribute('data-consent-ready', '');

  const picked = () => (radios.find(r => r.checked) || {}).value || '';
  const show = (e, msg, inputs) => { e.textContent = msg; inputs.forEach(i => msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')); };
  const sync = () => { const must = picked() === 'Email'; emailText.textContent = fill(must ? F.emailLabelRequired : F.emailLabel); email.required = must; };
  const emailProblem = () => { const v = email.value.trim(); return v ? (validEmail(v) ? '' : F.errors.emailInvalid) : picked() === 'Email' ? F.errors.emailMissing : news.checked ? F.errors.emailForNewsletter : ''; };
  const recheck = () => { if (emailErr.textContent) show(emailErr, emailProblem(), [email]); };
  radios.forEach(r => r.addEventListener('change', () => { show(prefErr, '', radios); sync(); recheck(); }));
  email.addEventListener('input', recheck); news.addEventListener('change', recheck);
  form.addEventListener('reset', () => setTimeout(() => { show(prefErr, '', radios); show(emailErr, '', [email]); sync(); restore(); }));
  sync();

  forms.set(form, {
    check() {
      const p = picked() ? '' : F.errors.preference, e = emailProblem();
      show(prefErr, p, radios); show(emailErr, e, [email]);
      return p ? radios[0] : e ? email : null;
    },
    lead() {
      const name = form.elements.name, d = phone.value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
      return { name: name ? name.value.trim() : '', phone: d.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3'), email: email.value.trim(),
        preference: picked(), sms: sms.checked, newsletter: news.checked, time: new Date().toISOString(), version: T.version, url: location.href, ip: null, agent: navigator.userAgent };
    }
  });
}

/* Called by each site's own submit handler. ok = the site's own checks passed.
   Returns the saved lead, or false when the request can't go through yet. */
function submit(form, ok = true) {
  const f = forms.get(form); if (!f) return false; /* wording not loaded: never accept a request without it */
  const bad = f.check();
  if (!ok) return false;
  if (bad) { bad.focus(); return false; }
  const more = extras.has(form) ? extras.get(form)() : null; /* false = an add-on isn't ready, and has said why */
  if (more === false) return false;
  /* the town, issue, urgency and times they gave, for the preview card and the owner's leads. A slip here must never block a request */
  const { service, ...saved } = more || {}, chat = !!Card && Card.isChat(form);
  let request; try { request = Card ? Card.gather(form, { site, extra: more, isBotQuestion }) : undefined; } catch (e) { console.error('Lead details', e); }
  const lead = { ...f.lead(), ...saved, ...(request && { request }) };
  try { localStorage.setItem(KEY, JSON.stringify([lead, ...stored()].slice(0, 50))); } catch {}
  setTimeout(() => {
    confirmAs(form, lead); document.dispatchEvent(new CustomEvent('consent:lead', { detail: { form, lead } }));
    if (Card) Card.show(form, lead, { site, demo: t('demo.label') }, chat);
  });
  return lead;
}
const stored = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };

/* Confirmation copy on the sites says "call you back". Match it to what the customer picked. */
const adapt = (s, pref) => {
  if (pref !== 'Text' && pref !== 'Email') return s;
  const v = pref.toLowerCase(), n = pref === 'Text' ? 'a text' : 'an email';
  return s.replace(/\bcall or text you\b/g, `${v} you`).replace(/\bcall you\b/g, `${v} you`).replace(/\bcalls you\b/g, `${v}s you`)
    .replace(/\b(would|will) call to\b/g, `$1 ${v} you to`).replace(/\bwe call back\b/gi, m => `${m.slice(0, 2)} ${v} you back`).replace(/\bcalls back\b/g, `${v}s back`)
    .replace(/\ba call ?back\b/g, `${n} back`).replace(/\ba call from\b/g, `${n} from`);
};
let undo = [];
const restore = () => { undo.forEach(f => f()); undo = []; };
function confirmAs(form, lead) {
  restore();
  const log = document.getElementById('log'), chat = form.id === 'cap' || !form.isConnected;
  const area = chat ? [...(log ? log.children : [])].slice(-3) : [...form.parentElement.querySelectorAll('.done, [data-done], [id$=-done]')].filter(n => !n.hidden && !n.contains(form));
  area.forEach(root => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => { const old = n.data, now = adapt(old, lead.preference); if (now !== old) { n.data = now; if (!chat) undo.push(() => { if (n.data === now) n.data = old; }); } });
    const dl = !chat && root.querySelector('dl');
    if (dl) { const row = el('div'); row.append(el('dt', '', t('form.summaryLabel')), el('dd', '', lead.preference)); dl.append(row); undo.push(() => row.remove()); }
  });
}

/* ---------- Chat ---------- */
const GAP = "(?:(?:just|really|actually|even|like|guys|all|a|an|the|some|sort of|kind of|real|live|actual|automated) )*", BOT = "(?:ro?bots?|chat ?bots?|bots?|humans?|persons?|ai|a\\.i\\.?|artificial|automated|chat ?gpt|claude)";
const ASKS = [
  `\\b(?:are|r|is|am|was) (?:you|u|ya|this|these|that|it|i|we) (?:not )?(?:(?:talking|speaking|chatting|texting) (?:to|with) )?${GAP}${BOT}\\b`,
  `\\b(?:you're|you are|ur|this is|talking to|talk to|talking with|talk with|speaking to|speak to|speaking with|speak with|chatting with) ${GAP}${BOT}\\b`,
  `\\b(?:are|is|am) (?:you|this|i) (?:(?:talking|speaking|chatting) (?:to|with) )?${GAP}(?:machine|computer)\\b(?= or |\\W*$)`,
  '\\b(?:are|r|is) (?:you|u|ya|this) (?:for )?real(?= or|\\W*$)', '\\b(?:real|live|actual) (?:person|human|agent|rep)\\b', '\\b(?:any|a) (?:human|person) (?:there|here|available)\\b', '\\b(?:anyone|anybody|someone|somebody) (?:real|there)\\b',
  '\\b(?:you|u) (?:an? )?(?:human|ro?bot|bot|ai)\\b', `\\b(?:do you|you|you guys) use ${GAP}ai\\b`, "\\bwho(?:'s| is| am i) (?:this|talking|speaking|chatting)\\b",
  '^\\W*(?:an? )?(?:ro?bot|bot|human|ai|real person|person)\\W*$'
].map(r => new RegExp(r, 'i'));
const isBotQuestion = s => { s = s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' '); return ASKS.some(r => r.test(s)); };
const HAZARD = /\b(smell\w*|odou?r|rotten)\b.{0,24}\b(gas|propane|egg)|\bgas\b.{0,14}\b(smell|leak|odou?r)|carbon monoxide|\bco\b.{0,8}(alarm|detector)|on fire|\bfire\b|smoke\b|sparks/i;
/* the AI answer when someone asks, otherwise null */
const bot = text => T && isBotQuestion(text) ? t('chat.botReply') : null;
/* for chats with a single reply per message: an emergency answer still comes first */
const answer = (text, reply) => { const b = bot(text); return !b ? reply : HAZARD.test(text) ? `${reply} ${b}` : b; };
const greet = question => [t('chat.greeting'), question].filter(Boolean).join(' ');

function setUpChats() {
  document.querySelectorAll('[data-consent-chat]').forEach(d => { d.className = 'cx-disc'; d.setAttribute('role', 'note'); d.textContent = ''; rich(d, T.chat.disclosure); });
  /* chats that are part of the page: the notice sticks below the site's own header while you scroll the chat */
  const nav = document.querySelector('header'), solid = n => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (/^rgb\(/.test(c)) return c; } return '#fff'; };
  const place = () => document.querySelectorAll('.cx-disc').forEach(d => {
    if (d.closest('dialog')) return;
    const fixed = nav && /sticky|fixed/.test(getComputedStyle(nav).position);
    d.classList.add('cx-stick'); d.style.setProperty('--cx-bg', solid(d.parentElement)); d.style.top = (fixed ? Math.round((parseFloat(getComputedStyle(nav).top) || 0) + nav.offsetHeight) : 0) + 'px';
    for (let n = d.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflowY === 'hidden') n.style.overflow = 'clip';
  });
  place(); addEventListener('resize', place);
  /* pop-up chats: the notice stays put while messages and the contact form scroll together */
  const chat = document.querySelector('dialog#chat'); if (!chat) return;
  const log = chat.querySelector('#log'), quick = chat.querySelector('#quick'), cap = chat.querySelector('#cap'), pane = el('div', 'cx-scroll');
  log.before(pane); pane.append(log, quick, cap);
  const follow = () => requestAnimationFrame(() => { const last = log.lastElementChild; if (last) pane.scrollTop = last.offsetTop - 12; });
  new MutationObserver(follow).observe(log, { childList: true });
  new MutationObserver(follow).observe(cap, { attributes: true, attributeFilter: ['hidden'] });
}

/* ---------- Privacy and SMS terms pages ---------- */
function setUpDoc() {
  const host = document.querySelector('[data-consent-doc]'); if (!host) return;
  const D = T[host.dataset.consentDoc], out = [el('h1', '', fill(D.title))];
  const p = s => rich(el('p'), s), ul = list => { const u = el('ul'); list.forEach(s => u.append(rich(el('li'), s))); return u; };
  out.push(el('p', 'cx-eff', `Effective date: ${D.effective}`), rich(el('p', 'cx-box'), D.demoNote, true), p(D.intro));
  D.sections.forEach(s => {
    out.push(el('h2', '', fill(s.heading)));
    if (s.facts) { const dl = el('dl'); s.facts.forEach(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), rich(el('dd'), v)); dl.append(d); }); out.push(dl); }
    (s.text || []).forEach(x => out.push(p(x))); if (s.list) out.push(ul(s.list)); (s.after || []).forEach(x => out.push(p(x)));
  });
  host.className = 'cx-doc'; host.replaceChildren(...out);
}

/* ---------- Owner page ---------- */
let moreRows = null, redraw = () => {};
function setUpOwner() {
  const host = document.querySelector('[data-consent-owner]'); if (!host) return;
  const O = T.owner, L = O.labels, list = el('ul', 'cx-leads'), none = el('p', 'cx-box', O.empty), clear = el('button', 'cx-btn', O.clear); clear.type = 'button';
  const when = s => new Date(s).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }) + ' ET';
  const rows = pairs => { const dl = el('dl'); pairs.forEach(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', nb(v))); dl.append(d); }); return dl; };
  const card = (l, sample) => {
    const li = el('li', 'cx-lead'), log = el('details'), tick = v => v ? L.checked : L.unchecked;
    li.append(el('p', 'cx-tag' + (sample ? '' : ' cx-own'), sample ? O.sampleTag : O.browserTag), el('h4', '', l.name),
      rows([...(moreRows ? moreRows(l) : []), ...(Card ? Card.ownerRows(l) : []), [L.preference, l.preference], [L.sms, l.sms ? L.yes : L.no], [L.newsletter, l.newsletter ? L.yes : L.no], [L.phone, l.phone], [L.email, l.email || L.noEmail]]));
    log.append(el('summary', '', L.log), rows([[L.time, when(l.time)], [L.boxes, `${L.sms}: ${tick(l.sms)}. ${L.newsletter}: ${tick(l.newsletter)}.`], [L.version, l.version], [L.url, l.url], [L.ip, O.ipNote], [L.agent, l.agent]]));
    li.append(log); return li;
  };
  const draw = redraw = () => {
    const mine = stored(), home = new URL('../', location.href).href;
    none.hidden = mine.length > 0; clear.hidden = !mine.length;
    list.replaceChildren(...mine.map(l => card(l)), ...O.samples.map(l => card({ ...l, time: Date.now() - l.hoursAgo * 36e5, version: T.version, url: home, agent: O.sampleAgent }, true)));
  };
  clear.addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch {} draw(); });
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) draw(); }); addEventListener('pageshow', draw);
  const pts = el('ul', 'cx-points'); O.points.forEach(([b, s]) => { const li = el('li'); li.append(el('h3', '', fill(b)), el('p', '', fill(s))); pts.append(li); });
  const h2 = el('h2', '', fill(O.title)); h2.id = 'h-leads';
  host.classList.add('cx-owner');
  host.replaceChildren(h2, el('p', 'cx-intro', fill(O.intro)), pts, el('h3', 'cx-sub', O.leadsTitle), el('p', 'cx-intro', fill(O.leadsIntro)), none, list, clear);
  draw();
}

/* ---------- Look: borrows the site's own font and colors ---------- */
const CSS_TEXT = `
.cx-block{grid-column:1/-1;display:grid;gap:14px;width:100%;min-width:0;margin:14px 0;text-align:left}
.cx-block>*{min-width:0;margin:0}
.cx-set{display:block!important;border:0!important;padding:0!important;margin:0!important;min-width:0;background:none!important;box-shadow:none!important}
.cx-set .cx-legend{float:none!important;display:block;width:auto;padding:0!important;margin:0 0 8px!important;font:inherit!important;font-size:16px!important;font-weight:700!important;line-height:1.35!important;letter-spacing:normal;text-transform:none;color:inherit}
.cx-opts{display:flex;flex-wrap:wrap;gap:8px}
.cx-opts .cx-opt{display:inline-flex!important;align-items:center;gap:7px;min-height:46px;width:auto;margin:0;padding:8px 13px 8px 10px;border:1.5px solid color-mix(in srgb,currentColor 55%,transparent);border-radius:8px;background:none;color:inherit;font-size:16px;font-weight:600;line-height:1.2;cursor:pointer}
.cx-opts .cx-opt:has(:checked){border-color:currentColor;box-shadow:inset 0 0 0 1px currentColor}
.cx-opts .cx-opt span{all:unset}
.cx-opts input,.cx-check input{-webkit-appearance:auto!important;appearance:auto!important;position:static!important;opacity:1!important;inset:auto!important;transform:none!important;flex:none!important;width:20px!important;height:20px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;clip:auto!important;clip-path:none!important;box-shadow:none;accent-color:#1d5fd0;color-scheme:light!important;cursor:pointer}
.cx-opt:focus-within{outline:3px solid #3b82f6;outline-offset:2px}.cx-check input:focus-visible{outline:3px solid #3b82f6;outline-offset:2px}
.cx-check{display:grid!important;grid-template-columns:20px minmax(0,1fr);gap:11px;align-items:start}
.cx-check label{display:block!important;width:auto;min-height:0;margin:0!important;padding:0!important;border:0;background:none;color:inherit;font-size:14px!important;font-weight:400!important;line-height:1.5!important;letter-spacing:normal;text-transform:none;cursor:pointer}
.cx-block p.cx-fine,p.cx-fine{max-width:none;margin:6px 0 0;padding:0;color:inherit;opacity:1;font-size:13.5px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none}
.cx-block p.cx-notice{margin:0}
.cx-block a.cx-link,.cx-doc a.cx-link{display:inline;min-height:0;padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px}
.cx-block .cx-err{margin-top:6px}.cx-block .cx-err:empty{display:none}
.cx-email input{width:100%;box-sizing:border-box}
p.cx-demo{grid-column:1/-1;flex-basis:100%;justify-self:start;width:fit-content;max-width:100%;margin:0 0 14px;padding:5px 11px;border:1.5px dashed currentColor;border-radius:6px;background:none;color:inherit;font-size:14px;font-weight:700;line-height:1.35;letter-spacing:normal;text-transform:none}
.cx-disc{flex:none;box-sizing:border-box;margin:0;padding:10px 16px;border-bottom:1px solid color-mix(in srgb,currentColor 25%,transparent);background:color-mix(in srgb,currentColor 7%,transparent);color:inherit;font-size:13px;font-weight:500;line-height:1.42;text-align:left}
.cx-stick{position:sticky;z-index:2;background:linear-gradient(color-mix(in srgb,currentColor 7%,transparent),color-mix(in srgb,currentColor 7%,transparent)),var(--cx-bg)}
#cap,#cap .two{grid-template-columns:minmax(0,1fr)}#cap .field{grid-column:1/-1}
@media(max-width:560px){dialog#chat[open]{height:min(46rem,calc(100dvh - 1rem));max-height:none}}
.cx-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;position:relative}
.cx-scroll>.log{flex:none;height:auto;min-height:0;max-height:none;overflow:visible}
.cx-scroll>.quick{padding-top:4px;padding-bottom:12px}
.cx-scroll>.cap{max-height:none;overflow:visible;padding-bottom:16px}
.log:has(>form[data-consent-ready]),.log:not(.cx-scroll>.log):has(>.lc-host){height:clamp(300px,calc(100dvh - 330px),640px)}
.pane:has(>form[data-consent-ready],.lc-host){height:clamp(300px,calc(100dvh - 330px),640px);max-height:none}
.cx-ph{padding:0 4px;border-radius:3px;background:#ffe58a;color:#221a00}
.cx-doc{max-width:46rem;padding-block:clamp(28px,6vw,64px);font-size:17px;line-height:1.6;overflow-wrap:break-word}
.cx-doc h1{margin:0 0 10px;font-size:clamp(30px,6vw,46px);line-height:1.1;color:inherit}
.cx-doc h2{margin:34px 0 8px;font-size:clamp(20px,3.4vw,25px);line-height:1.25;color:inherit}
.cx-doc p{max-width:none;margin:0 0 12px;color:inherit;font-size:inherit}
.cx-doc ul{margin:0 0 14px;padding:0 0 0 22px;list-style:disc}.cx-doc li{display:list-item;margin:0 0 6px;padding:0;border:0;list-style:disc;color:inherit}
.cx-doc dl{margin:0}.cx-doc dl>div{display:grid;grid-template-columns:6.5rem minmax(0,1fr);gap:12px;margin:0;padding:8px 0;border-top:1px solid color-mix(in srgb,currentColor 22%,transparent)}
.cx-doc dt{font-weight:700}.cx-doc dd{margin:0;overflow-wrap:anywhere}
.cx-doc .cx-eff{font-weight:600}
p.cx-box{max-width:none;margin:0 0 16px;padding:12px 16px;border:1.5px dashed color-mix(in srgb,currentColor 60%,transparent);border-radius:8px;font-size:15px;color:inherit}
.cx-owner h2{margin-bottom:12px}.cx-owner p.cx-intro{max-width:44rem;margin:0 0 20px}
.cx-owner .cx-points,.cx-owner .cx-leads{list-style:none;margin:0 0 28px;padding:0;display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}
.cx-owner .cx-leads{align-items:start;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));margin-bottom:16px}
.cx-owner .cx-points li{display:block;margin:0;padding:14px 0 0;border:0;border-top:2px solid currentColor;list-style:none}.cx-owner li::before{content:none}
.cx-owner .cx-points h3{margin:0 0 5px;font-size:18px;line-height:1.3}.cx-owner .cx-points p{margin:0;font-size:16px;line-height:1.5;color:inherit}
.cx-owner .cx-sub{margin:0 0 6px;font-size:22px}
.cx-owner .cx-lead{display:block;min-width:0;margin:0;padding:16px;border:1.5px solid color-mix(in srgb,currentColor 40%,transparent);border-radius:8px;list-style:none}
.cx-owner .cx-lead h4{margin:8px 0 6px;font-size:18px;line-height:1.3;color:inherit}
.cx-owner p.cx-tag{width:fit-content;margin:0;padding:3px 9px;border:1.5px dashed currentColor;border-radius:5px;font-size:13px;font-weight:700;line-height:1.35;color:inherit}.cx-owner p.cx-own{border-style:solid}
.cx-owner dl{display:block;margin:0;padding:0}.cx-owner dl>div{display:grid;grid-template-columns:112px minmax(0,1fr);gap:10px;margin:0;padding:6px 0;border:0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);background:none}
.cx-owner dt,.cx-owner dd{margin:0;padding:0;border:0;font-size:15px;line-height:1.4;color:inherit;text-align:left}.cx-owner dt{font-weight:400}.cx-owner dd{font-weight:700;overflow-wrap:anywhere}
.cx-owner details{margin:6px 0 0;padding:0;border:0;background:none}.cx-owner summary{display:list-item;padding:11px 0;font-size:15px;font-weight:700;cursor:pointer;list-style:revert}.cx-owner summary::after{content:none!important}
.cx-owner details dd{font-weight:400}
.cx-owner .cx-btn{min-height:46px;padding:10px 18px;border:1.5px solid currentColor;border-radius:8px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}
.ow-leads{padding-block:clamp(36px,6vw,72px)}
.cx-owner [hidden]{display:none!important}`;

/* If the wording can't load, forms and chat stay closed and point to the phone instead. */
const FAIL = `This part of the page didn't load. Please call ${site.phone}.`;
function fail() {
  document.querySelectorAll('[data-consent-chat], [data-consent-doc], [data-consent-owner]').forEach(n => {
    n.className = 'cx-disc'; n.textContent = FAIL;
    if (n.hasAttribute('data-consent-chat')) for (let s = n.nextElementSibling; s; s = s.nextElementSibling) s.inert = true;
  });
  document.querySelectorAll('form').forEach(f => { if (f.querySelector('input[type=tel]') && !f.closest('[inert]')) { const p = el('p', 'cx-demo', FAIL); p.setAttribute('role', 'alert'); f.prepend(p); } });
}

const style = el('style'); style.textContent = CSS_TEXT; document.head.append(style);
/* no-cache: always ask the server, so a wording change shows on the next page view */
const words = fetch(new URL('consent.json', HERE), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('consent.json ' + r.status); return r.json(); });
/* the "text you'd get" card. Forms and chat work the same without it, only the preview is missing */
const card = import(new URL('lead-card.js', HERE)).catch(e => { console.error('The lead card did not load.', e); return null; });
const ready = Promise.all([words, card]).then(([json, mod]) => {
  T = json; Card = mod;
  document.querySelectorAll('[data-consent-text]').forEach(n => { n.textContent = t(n.dataset.consentText); });
  setUpChats(); setUpDoc(); setUpOwner();
  document.querySelectorAll('form').forEach(build);
});
ready.catch(e => { console.error('Consent wording did not load.', e); T = null; fail(); });

window.SiteConsent = {
  /* resolves once the wording is on the page; rejects if it can't load */
  ready,
  /* for forms a site builds later in script. Forms already in the HTML are found on their own */
  attach: form => { if (T) build(form); else ready.then(() => build(form), () => {}); },
  submit, t, greet, bot, answer, adapt,
  /* for add-ons such as ../booking/booking.js. extend: fn returns extra fields to save with the request, or false to hold it back.
     addRows: fn(lead) returns extra [label, value] rows for the owner's leads */
  extend: (form, fn) => { extras.set(form, fn); },
  addRows: fn => { moreRows = fn; redraw(); },
  /* "text you at (860) 555-0100", "email you at a@b.com" */
  reach: l => `${l.preference.toLowerCase()} you at ${l.preference === 'Email' ? l.email : l.phone}`
};
})();
