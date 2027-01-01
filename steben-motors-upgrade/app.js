/* Steben Motors: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "*": "Next, the shop would call to confirm. Bring the car to 307 Park Road, with your claim number if you have one."
  },
  "quick": [
    "I was in an accident",
    "Do you take my insurance?",
    "Estimate hours",
    "Failed emissions"
  ],
  "hello": "Is it body work or a repair?",
  "fallback": "I don't have that answer here. The shop will, at (860) 236-4556. You can also leave your number for a call back.",
  "replies": [
    [
      "\\bfire\\b|smoke|hurt|injur",
      "If anyone is hurt or you see fire or smoke, get clear of the car and call 911. Call us at (860) 236-4556 once you're safe."
    ],
    [
      "accident|crash|collision|hit|fender",
      "Sorry to hear that. If everyone is safe, take photos and get the other driver's details. Then mark the damage on this page, or call (860) 236-4556."
    ],
    [
      "insur|claim|hartford mutual|holman|horace|allstate|geico|progressive|state farm",
      "We work with all insurance companies, and with yours directly. We're a direct repair facility for The Hartford, Holman and Horace Mann."
    ],
    [
      "estimate|quote|price|cost|how much",
      "Estimates are Monday to Friday, 8:00 AM to 3:00 PM, at 307 Park Road. You can pick a time on this page."
    ],
    [
      "emission",
      "We're a certified emissions repair facility. Bring your test report and we'll take it from there."
    ],
    [
      "glass|windshield|window|chip",
      "The glass shop works by appointment only, Monday to Friday. Call (860) 236-4556 to set a time."
    ],
    [
      "restor|classic|antique",
      "Yes, we do restorations. Call (860) 236-4556 to talk about your car."
    ],
    [
      "dent|scratch|paint|bumper|body|rust",
      "That's our body shop. Mark the spots on the car drawing and pick a day for an estimate."
    ],
    [
      "brake|align|suspens|tire|tune|oil|a/?c\\b|air|shak",
      "Our service department does that, Monday to Friday, 8:00 AM to 4:30 PM. Choose \"Mechanical service\" on this page to book."
    ],
    [
      "hour|open|late|weekend|saturday|sunday|close",
      "Body shop and service are open Monday to Friday, 8:00 AM to 4:30 PM. Estimates stop at 3:00 PM."
    ],
    [
      "pay|card|debit",
      "We accept debit cards and insurance checks. Call (860) 236-4556 to ask about other ways to pay."
    ],
    [
      "certif|\\base\\b|napa|licen",
      "Our mechanics are ASE-certified, and we're a NAPA AutoCare Center."
    ],
    [
      "\\b(area|towns?|where|address|located|direction)\\b",
      "We're at 307 Park Road in West Hartford."
    ],
    [
      "old|since|family|history",
      "Steben Motors has been family owned and operated since 1958."
    ],
    [
      "call|person|human|talk|phone",
      "Call (860) 236-4556, Monday to Friday, 8:00 AM to 4:30 PM."
    ]
  ],
  "towns": [
    "West Hartford",
    "Hartford",
    "Farmington",
    "Newington",
    "Bloomfield",
    "Avon"
  ],
  "townYes": "We're at 307 Park Road in West Hartford. Call (860) 236-4556 and we can talk about getting your car here from %.",
  "askNumber": "Leave your name and number and the shop can call you back.",
  "afterChat": "The shop would call you back, Monday to Friday, 8:00 AM to 4:30 PM."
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

/* ---------- Open days ---------- */
const dayBox = $('[data-days]');
if (dayBox) {
  const d = new Date(), open = dayBox.dataset.days.split(',').map(Number), list = [];
  while (list.length < Number(dayBox.dataset.count || 5)) { d.setDate(d.getDate() + 1); if (open.includes(d.getDay())) list.push(new Date(d)); }
  list.forEach(x => {
    const text = x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'when'; i.value = text;
    l.append(i, el('span', '', text)); dayBox.append(l);
  });
}
/* ---------- Damage map ---------- */
const marks = $$('[name=zone]', form), zones = $('#zones');
const mark = () => {
  const on = marks.filter(m => m.checked);
  marks.forEach(m => $(`#car [data-z="${m.dataset.k}"]`).classList.toggle('on', m.checked));
  zones.value = on.map(m => m.value).join(', ');
  $('#zsum').textContent = on.length ? `Marked: ${zones.value.toLowerCase()}.` : "Nothing marked yet. That's fine if you're not sure.";
};
$$('#car [data-z]').forEach(p => p.addEventListener('click', () => { const m = marks.find(x => x.dataset.k === p.dataset.z); m.checked = !m.checked; mark(); }));
document.addEventListener('book:change', mark);
mark();
})();
