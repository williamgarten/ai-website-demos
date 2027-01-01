/* Mull Bros, Inc.: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "Right away": "For anything urgent, please call (860) 529-8255 as well. Mull Bros offers 24-hour emergency service.",
    "*": "Next, the office would call you back to confirm the day and the price."
  },
  "quick": [
    "I need oil",
    "No heat",
    "Is the office open late?",
    "Do you service gas heat?"
  ],
  "hello": "Is this about oil, heat or air conditioning?",
  "fallback": "I don't have that answer here. The office will, at (860) 529-8255. You can also leave your number and someone can call you.",
  "replies": [
    [
      "smell.*gas|gas (smell|leak)|carbon monoxide|\\bco\\b|\\bfire\\b|smoke",
      "Leave the house now and call 911 from outside. Do not touch any switches. Call us once everyone is safe."
    ],
    [
      "no heat|heat.*out|furnace.*(out|off)|boiler.*(out|off)|cold",
      "Check three things first: the thermostat, the emergency switch near the burner, and the oil gauge. If it is still out, call (860) 529-8255. We have 24-hour emergency service."
    ],
    [
      "fixed|lock|auto",
      "We offer automatic delivery and a fixed-price oil program. Call (860) 529-8255 for current terms."
    ],
    [
      "price|cost|how much|per gallon|quote|financ",
      "Oil prices change daily, so please call (860) 529-8255 for today's. Financing is available for equipment."
    ],
    [
      "gas heat|gas|electric",
      "Yes. We service oil, gas and electric heat, and we install both oil and gas heating."
    ],
    [
      "oil|deliver|tank|fuel|gallon",
      "We deliver home heating oil in Wethersfield and nearby. Use Quick Book on this page to send your gauge reading, or call (860) 529-8255 if you are below an eighth."
    ],
    [
      "a/?c\\b|air|cool",
      "We install, maintain and repair central air, every brand and model. Is it a repair or a new system?"
    ],
    [
      "plan|contract|maint|tune",
      "We offer plans and contracts, plus maintenance before the heating season. Pick \"Service plan\" in Quick Book and the office can explain them."
    ],
    [
      "hour|open|late|close|night|weekend|emergenc",
      "Emergency service is 24 hours. For regular office hours, call (860) 529-8255."
    ],
    [
      "licen|insur",
      "Yes, our team is fully licensed and insured."
    ],
    [
      "pay|bill",
      "You can pay for oil on our current website, mullbros.com. For a billing question, call (860) 529-8255."
    ],
    [
      "joke",
      "He needed some space to vent! That was the HVAC contractor, and why he was so worked up."
    ],
    [
      "hot water|water heater",
      "Ask the office about water heaters at (860) 529-8255. If a boiler makes your hot water, we can look at the boiler."
    ],
    [
      "heat|furnace|boiler",
      "We repair, maintain and replace heating systems. Is it running now, or completely out?"
    ],
    [
      "\\b(area|town|serve|where)\\b(?!.*(rocky|newington|hartford|glaston|cromwell|berlin))",
      "We are at 61 Beaver Rd in Wethersfield and serve the surrounding communities. Call (860) 529-8255 to check your town."
    ],
    [
      "call|person|human|talk|phone",
      "Call (860) 529-8255 and talk with the office."
    ]
  ],
  "towns": [
    "Wethersfield",
    "Rocky Hill",
    "Newington",
    "Hartford",
    "Glastonbury",
    "Cromwell",
    "Berlin"
  ],
  "townYes": "We serve Wethersfield and the surrounding communities. Call (860) 529-8255 to check delivery in %.",
  "askNumber": "Leave your name and number and the office can call you back.",
  "afterChat": "The office would call you back. If the heat is out, call (860) 529-8255 now."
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

/* ---------- Tank gauge ---------- */
const gauge = $('#gauge');
const LEVEL = ['Empty', '1/8 tank', '1/4 tank', '3/8 tank', '1/2 tank', '5/8 tank', '3/4 tank', '7/8 tank', 'Full tank'];
const readGauge = () => {
  const v = Number(gauge.value), gal = Math.round(v / 8 * 250 / 5) * 5;
  $('#float').style.transform = `translateY(${200 - v * 20}px)`;
  $('#tank-out').textContent = gauge.dataset.text = LEVEL[v];
  gauge.setAttribute('aria-valuetext', LEVEL[v]);
  const left = `About ${gal} gallons left in a common 275-gallon tank.`;
  $('#tank-tip').textContent = v === 0 ? 'Out of oil? Call (860) 529-8255 now instead of booking online.'
    : v === 1 ? `${left} That is low, so call (860) 529-8255 to be safe.`
    : v <= 3 ? `${left} Good time to order.`
    : `${left} No rush. Ask about automatic delivery so you never have to check.`;
};
gauge.addEventListener('input', readGauge);
document.addEventListener('book:change', readGauge);
readGauge();
})();
