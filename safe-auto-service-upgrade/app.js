/* Safe Auto Service: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "*": "Next, the shop would call to confirm. Bring the car to 281 E Main St in Meriden."
  },
  "quick": [
    "Check engine light",
    "Can I walk in?",
    "Is there a shuttle?",
    "Hours"
  ],
  "hello": "What's the car doing?",
  "fallback": "I don't have that answer here. Ken's shop will, at (203) 237-4311. You can also leave your number for a call back.",
  "replies": [
    [
      "\\bfire\\b|smoke|accident|crash|hurt",
      "If anyone is hurt or you see fire or smoke, get clear of the car and call 911. Call the shop at (203) 237-4311 once you're safe."
    ],
    [
      "flash",
      "A flashing check engine light is serious. Stop when it's safe, and call (203) 237-4311 before you drive it any farther."
    ],
    [
      "check engine|engine light|diagnos|code",
      "If the light is steady and the car runs fine, book a diagnostic soon. If it's flashing, stop when it's safe and call (203) 237-4311."
    ],
    [
      "overheat|hot|steam|temperature|radiator|coolant",
      "Pull over, shut it off and let it cool. Don't open the radiator cap while it's hot. Then call (203) 237-4311."
    ],
    [
      "shuttle|ride|get to work",
      "Yes, we have a shuttle. Choose \"I need the shuttle\" when you book, or ask at (203) 237-4311."
    ],
    [
      "walk|appointment",
      "Walk-ins are welcome, Monday to Friday, 7:00 AM to 5:30 PM. Booking ahead just tells us what you need."
    ],
    [
      "brake|squeal|grind|abs",
      "Squealing often means the pads are low. If you hear grinding or the pedal feels soft, don't drive it. Call (203) 237-4311."
    ],
    [
      "battery|start|dead|electric",
      "Could be the battery, the starter or the charging system. We can test it. Call (203) 237-4311 if the car won't start."
    ],
    [
      "warrant",
      "All work comes with a warranty. Ask the shop for the current terms at (203) 237-4311."
    ],
    [
      "financ|payment|pay",
      "Financing is available. Ask the shop for details at (203) 237-4311."
    ],
    [
      "price|cost|how much|quote|estimate",
      "It depends on the car, so call (203) 237-4311 with the year, make and model. You can also book a drop-off on this page."
    ],
    [
      "hour|open|late|weekend|saturday|sunday|close",
      "Monday to Friday, 7:00 AM to 5:30 PM. We're closed weekends. After hours, leave a message and we'll get back to you."
    ],
    [
      "make|import|bmw|subaru|honda|toyota|ford|chev|truck",
      "We work on all makes and models."
    ],
    [
      "ken|owner|who|certif|\\base\\b",
      "Ken Gagne owns the shop and is involved in every car we care for. He has 45 years of experience, and our technicians are ASE certified."
    ],
    [
      "heat|a/?c\\b|air",
      "We repair heating and air conditioning. Choose \"Heat or A/C\" on this page to book."
    ],
    [
      "align|shak|pull|vibrat|suspens|tire",
      "Shaking or pulling can come from alignment, suspension or tires. Book a visit and we'll find out which."
    ],
    [
      "transmission|engine|exhaust|muffler|oil|maint|tune",
      "Yes, we do that. Pick a day on this page, or call (203) 237-4311."
    ],
    [
      "\\b(area|towns?|serve|where|address|located)\\b",
      "We're at 281 E Main St in Meriden."
    ],
    [
      "call|person|human|talk|phone",
      "Call (203) 237-4311, Monday to Friday, 7:00 AM to 5:30 PM."
    ]
  ],
  "towns": [
    "Meriden",
    "Wallingford",
    "Middletown",
    "Durham",
    "Middlefield",
    "Southington",
    "Berlin",
    "Cheshire",
    "Kensington"
  ],
  "townYes": "Yes, we serve drivers from %. We're at 281 E Main St in Meriden.",
  "askNumber": "Leave your name and number and the shop can call you back.",
  "afterChat": "The shop would call you back, Monday to Friday, 7:00 AM to 5:30 PM."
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
})();
