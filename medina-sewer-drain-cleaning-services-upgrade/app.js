/* Medina Sewer & Drain Cleaning Services: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "Backing up right now": "Stop running water in the house and call (203) 909-1099 now. Medina is on 24/7.",
    "*": "Next, you'd get a call back to set the time."
  },
  "quick": [
    "Toilet is backing up",
    "Slow kitchen sink",
    "Camera inspection",
    "Septic tank"
  ],
  "hello": "Which drain is giving you trouble?",
  "fallback": "I don't have that answer here. Call (203) 909-1099, any hour, or leave your number and we can call you.",
  "replies": [
    [
      "gas leak|smell.*\\bgas\\b(?!.*sewer)|\\bfire\\b",
      "Leave the house and call 911 from outside. Call us once everyone is safe."
    ],
    [
      "septic.*pump|pump.*septic",
      "We remove and install septic tanks. Call (203) 909-1099 to ask about pumping."
    ],
    [
      "septic|tank",
      "We remove old septic tanks and install new ones. If it's backing up now, stop running water and call (203) 909-1099."
    ],
    [
      "main|sewer|several|more than one|every drain|all.*drain",
      "If several drains are backing up, it's likely the main line. Stop running water and call (203) 909-1099."
    ],
    [
      "overflow|back.*up|flood|sewage",
      "Stop running water in the house, and keep kids and pets away from it. Then call (203) 909-1099. We're on 24/7."
    ],
    [
      "camera|video|inspect",
      "We use fiber optic cameras to see inside underground pipes and find exactly where the problem is."
    ],
    [
      "root|replace|broken|collaps|pipe",
      "We replace sewer and drain pipes damaged by roots, age or other problems. A camera inspection usually comes first."
    ],
    [
      "chemical|drano|liquid",
      "Skip the drain chemicals. They can damage pipes and are a hazard for whoever opens the drain next. If you've used some already, tell us when you call."
    ],
    [
      "price|cost|how much|quote|estimate",
      "We work to give every customer a fair price. Call (203) 909-1099 with what's going on, or send a request on this page."
    ],
    [
      "commercial|business|restaurant|store",
      "Yes, we handle commercial plumbing repairs and emergencies. Call (203) 909-1099."
    ],
    [
      "licen|insur",
      "We're fully insured. Call (203) 909-1099 for any paperwork you need."
    ],
    [
      "hour|open|late|night|weekend|holiday|emergenc|24",
      "We're on 24 hours a day, 7 days a week, 365 days a year, at (203) 909-1099."
    ],
    [
      "sink|tub|shower|toilet|drain|clog|slow",
      "We can clear that. Is it just the one drain, or are others slow too? Pick the spot in the house drawing on this page, or call (203) 909-1099."
    ],
    [
      "\\b(area|towns?|serve|where|located)\\b",
      "We're based in Meriden and serve homes and businesses in Connecticut. Call (203) 909-1099 to check your town."
    ],
    [
      "call|person|human|talk|phone",
      "Call (203) 909-1099. We're on 24/7."
    ]
  ],
  "towns": [
    "Meriden",
    "North Haven",
    "Shelton",
    "Wallingford",
    "Southington",
    "Cheshire",
    "Middletown",
    "Berlin"
  ],
  "townYes": "We're based in Meriden and serve homes and businesses in Connecticut. Call (203) 909-1099 to set a time in %.",
  "askNumber": "Leave your name and number and we can call you back.",
  "afterChat": "You'd get a call back from us. If water is coming up now, call (203) 909-1099."
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const pretty = v => { const d = digits(v); return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };

/* If a linked logo fails to load, show the name as text instead. */
$$('img[data-fallback]').forEach(img => {
  const swap = () => img.replaceWith(el('span', 'logo-text', img.dataset.fallback));
  if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', swap, { once: true });
});

/* ---------- Name and callback number ---------- */
const flag = (input, msg) => {
  $('#' + input.id + '-err').textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !msg;
};
const checkPerson = f => {
  const name = f.elements.name, phone = f.elements.phone;
  const a = flag(name, name.value.trim() ? '' : 'Add your name so we know who to ask for.');
  const b = flag(phone, digits(phone.value).length === 10 ? '' : 'Add a 10-digit number we can call back.');
  if (!a) name.focus(); else if (!b) phone.focus();
  return SiteConsent.submit(f, a && b);
};

/* ---------- Booking form ---------- */
const form = $('#book-form'), done = $('#book-done');
const live = n => !n.closest('[data-panel][hidden]');
const groups = () => $$('[data-err]', form).filter(live);
const val = n => {
  const f = $$(`[name="${n}"]`, form).filter(live);
  const r = f.find(x => x.type === 'radio' ? x.checked : true);
  return r ? r.value : '';
};
const setErr = (n, msg) => $$(`[data-err="${n}"]`, form).filter(live).forEach(e => { e.textContent = msg; });
const panels = () => {
  const k = form.querySelector('input[name=kind]:checked');
  if (k) $$('[data-panel]', form).forEach(p => { p.hidden = !p.dataset.panel.split(' ').includes(k.value); });
};
const steps = $$('.step', form);
let at = 0;
const show = (i, focus) => {
  if (!steps.length) return;
  at = i;
  steps.forEach((s, k) => { s.hidden = k !== i; });
  $$('.prog li', form).forEach((li, k) => { li.classList.toggle('past', k < i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('[data-back]', form).hidden = i === 0;
  $('[data-next]', form).hidden = i === steps.length - 1;
  if (focus) { const f = $('input:checked', steps[i]) || $('input', steps[i]); if (f) f.focus({ preventScroll: true }); }
};
const gaps = scope => groups().filter(e => scope.contains(e) && !val(e.dataset.err));
const nag = list => { list.forEach(e => { e.textContent = e.dataset.msg; }); const f = $$(`[name="${list[0].dataset.err}"]`, form).filter(live)[0]; if (f) f.focus(); };
const next = () => { const g = gaps(steps[at]); if (g.length) nag(g); else show(at + 1, true); };
form.addEventListener('change', ev => {
  if (ev.target.name === 'kind') panels();
  setErr(ev.target.name, '');
  document.dispatchEvent(new CustomEvent('book:change', { detail: ev.target }));
});
if (steps.length) {
  $('[data-next]', form).addEventListener('click', next);
  $('[data-back]', form).addEventListener('click', () => show(at - 1, true));
}
form.addEventListener('submit', ev => {
  ev.preventDefault();
  if (steps.length && at < steps.length - 1) { next(); return; }
  const g = gaps(form);
  if (g.length) { const s = steps.findIndex(x => x.contains(g[0])); if (s >= 0) show(s); nag(g); return; }
  if (!checkPerson(form)) return;
  const rows = $$('[data-row]', form).filter(live).map(e => [e.dataset.row, e.dataset.err ? val(e.dataset.err) : e.dataset.text || e.value]);
  const who = form.elements.name.value.trim();
  rows.push(['Name', who], ['Phone', pretty(form.elements.phone.value)]);
  const note = form.elements.note && form.elements.note.value.trim();
  if (note) rows.push(['Note', note]);
  $('dl', done).replaceChildren(...rows.filter(r => r[1]).map(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));
  $('[data-who]', done).textContent = who.split(/\s+/)[0];
  const w = val('when');
  $('.next', done).textContent = SITE.after[w] || SITE.after['*'];
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'nearest' });
});
$('[data-again]', done).addEventListener('click', () => {
  form.reset(); panels(); groups().forEach(e => { e.textContent = ''; });
  done.hidden = true; form.hidden = false; show(0);
  document.dispatchEvent(new CustomEvent('book:change', { detail: form }));
  const f = $$('input,select', form).filter(x => x.getClientRects().length)[0]; if (f) f.focus();
});
/* Service links land on the booking form with that service already picked. */
$$('[data-book]').forEach(a => a.addEventListener('click', () => {
  if (!done.hidden) $('[data-again]', done).click();
  if (a.dataset.kind) { const k = form.querySelector(`input[name=kind][value="${a.dataset.kind}"]`); k.checked = true; panels(); }
  const want = a.dataset.book;
  show(0);
  if (!want) return;
  const f = $$('[name=service]', form).filter(live);
  const hit = f.find(x => x.value === want);
  if (hit && hit.type === 'radio') hit.checked = true;
  else if (f[0] && f[0].tagName === 'SELECT') f[0].value = want;
  setErr('service', '');
  document.dispatchEvent(new CustomEvent('book:change', { detail: hit || f[0] }));
}));
panels();

/* ---------- Chat with us ---------- */
const chat = $('#chat'), log = $('#log'), quick = $('#quick'), cap = $('#cap'), ask = $('#ask'), askIn = $('#ask-in');
const heard = []; let left = false;
const say = (who, text) => { log.append(el('p', 'msg ' + who, text)); log.scrollTop = log.scrollHeight; };
const answer = text => {
  const rule = SITE.replies.find(r => new RegExp(r[0], 'i').test(text));
  if (rule) return rule[1];
  const town = SITE.towns.find(t => text.toLowerCase().includes(t.toLowerCase()));
  return town ? SITE.townYes.replace('%', town) : SITE.fallback;
};
const offerCap = () => { if (!left && cap.hidden) { cap.hidden = false; log.scrollTop = log.scrollHeight; } };
const hear = text => {
  say('you', text); heard.push(text); say('us', SiteConsent.answer(text, answer(text)));
  const m = text.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (m) cap.elements.phone.value = pretty(m[0]);
  if (m || heard.length === 2) { if (!left && cap.hidden) say('us', SITE.askNumber); offerCap(); }
};
const chip = (label, fn) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', fn); quick.append(b); };
SITE.quick.forEach(q => chip(q, () => hear(q)));
chip('Have someone call me', () => { if (left) { say('us', 'We have your number in this chat already.'); return; } say('us', SITE.askNumber); offerCap(); cap.elements.name.focus(); });
$$('[data-chat]').forEach(b => b.addEventListener('click', () => {
  if (!log.children.length) say('us', SiteConsent.greet(SITE.hello));
  chat.showModal();
  if (b.dataset.chat) hear(b.dataset.chat);
  askIn.focus({ preventScroll: true });
}));
ask.addEventListener('submit', ev => { ev.preventDefault(); const t = askIn.value.trim(); if (!t) return; askIn.value = ''; hear(t); });
cap.addEventListener('submit', ev => {
  ev.preventDefault();
  if (!checkPerson(cap)) return;
  left = true; cap.hidden = true;
  say('us', `Thanks, ${cap.elements.name.value.trim()}. We have ${pretty(cap.elements.phone.value)}${heard.length ? ' and this note: ' + heard.join(' / ') : ''}. ${SITE.afterChat}`);
  say('us', 'This is a preview, so nothing was actually sent.');
  askIn.focus({ preventScroll: true });
});
$('[data-close]', chat).addEventListener('click', () => chat.close());
chat.addEventListener('click', ev => { if (ev.target === chat) chat.close(); });

/* ---------- House drawing follows the form ---------- */
const SPOT = {
  "Kitchen sink": "sink",
  "Tub or shower": "tub",
  "Toilet": "toilet",
  "Outside drain": "yard",
  "Main sewer line": "main",
  "Septic tank": "septic",
  "More than one drain": "all"
};
const light = () => {
  const k = SPOT[val('service')];
  $$('#house [data-f], #house [data-p]').forEach(n => {
    const keys = (n.dataset.f || n.dataset.p).split(' ');
    n.classList.toggle('on', k === 'all' ? !keys.includes('septic') || keys.length > 1 : !!k && keys.includes(k));
  });
};
$$('#house [data-f]').forEach(g => g.addEventListener('click', () => {
  const name = Object.keys(SPOT).find(n => SPOT[n] === g.dataset.f);
  const r = $$('[name=service]', form).find(x => x.value === name);
  if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
}));
document.addEventListener('book:change', light);
light();
show(0);
})();
