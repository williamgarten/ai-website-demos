/* Charter Oak Mechanical Services: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "Right away": "For no heat, a leak or anything urgent, please call (860) 432-8915 as well. Technicians are available 24/7.",
    "*": "Next, the office would call you back to confirm the day and time."
  },
  "quick": [
    "No heat",
    "A/C isn't cooling",
    "How does the guarantee work?",
    "Maintenance plans"
  ],
  "hello": "Is it heating, cooling or hot water?",
  "fallback": "I don't have that answer here. The office will, at (860) 432-8915. You can also leave your number for a call back.",
  "replies": [
    [
      "smell.*gas|gas (smell|leak)|carbon monoxide|\\bco\\b|\\bfire\\b|smoke",
      "Leave the house now and call 911 from outside. Don't touch any switches. Call us once everyone is safe."
    ],
    [
      "guarant|refund|risk",
      "If you're unhappy with your system's heating or cooling and we can't fix it, we remove the equipment we installed and refund 100% of your original investment. That applies any time in the first year."
    ],
    [
      "no heat|heat.*(out|off|not|stop)|(furnace|boiler).*(out|off|not|won)|cold house|freez",
      "Check that the thermostat is set to heat, the breaker is on and the emergency switch is on. Still nothing? Call (860) 432-8915. Technicians are available 24/7."
    ],
    [
      "smell",
      "A dusty smell is common on the first run of the season. If it lingers, shut the system off and call (860) 432-8915."
    ],
    [
      "hot water|water heater|shower",
      "We work on water heaters. Is it leaking, or just running out? If it's leaking, call (860) 432-8915 now."
    ],
    [
      "plan|contract|maint|agreement|tune",
      "We offer maintenance agreements for heating, cooling and ventilation. Pick \"Maintenance agreement\" under Schedule service."
    ],
    [
      "price|cost|how much|quote|estimate",
      "It depends on the equipment and the building. Call (860) 432-8915 for a quote, or send a request on this page."
    ],
    [
      "licen|insur|bbb",
      "Our license is #M-201874. We're BBB accredited with an A+ rating."
    ],
    [
      "commercial|business|office|store|industrial|refriger",
      "Yes, we service commercial and industrial properties too, including refrigeration. Call (860) 432-8915."
    ],
    [
      "hour|open|late|night|weekend|emergenc|24",
      "Repair technicians are available 24/7 at (860) 432-8915."
    ],
    [
      "a/?c\\b|air|cool|duct",
      "Make sure the thermostat is set to cool and the filter is clean. If it still isn't cooling, pick \"A/C repair\" under Schedule service or call (860) 432-8915."
    ],
    [
      "thermostat|nest|honeywell",
      "We replace and set up thermostats. A blank screen may just need batteries, so try that first."
    ],
    [
      "furnace|boiler|heat",
      "We work on furnaces, boilers and the rest of the heating system. Is it running now, or completely out?"
    ],
    [
      "\\b(area|towns?|serve|where|located)\\b",
      "We're in Manchester and serve Glastonbury, Vernon, Newington and the surrounding towns."
    ],
    [
      "call|person|human|talk|phone",
      "Call (860) 432-8915 and talk with us."
    ]
  ],
  "towns": [
    "Manchester",
    "Glastonbury",
    "Vernon",
    "Newington"
  ],
  "townYes": "Yes, we serve %. Call (860) 432-8915 or send a request on this page.",
  "askNumber": "Leave your name and number and the office can call you back.",
  "afterChat": "The office would call you back. If the heat is out, call (860) 432-8915 now."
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

/* ---------- Thermostat dial ---------- */
const dial = $('#dial'), go = $('#dial-go');
const ZONES = [
  [54, 'Too cold', 'This cold inside, pipes can be at risk of freezing. Call (860) 432-8915 now, any hour.', 'Heating repair', 'Book heating repair'],
  [64, 'Running cold', 'The heat may not be keeping up. Let us take a look.', 'Heating repair', 'Book heating repair'],
  [75, 'About right', 'Comfortable. A good time to set up a maintenance agreement.', 'Maintenance agreement', 'Book maintenance'],
  [83, 'Running warm', 'If the A/C is on and it still feels like this, it needs a visit.', 'A/C repair', 'Book A/C repair'],
  [90, 'Too hot', 'That is hard on kids, older adults and pets. Call (860) 432-8915, any hour.', 'A/C repair', 'Book A/C repair']
];
const turn = () => {
  const t = Number(dial.value), z = ZONES.find(x => t <= x[0]);
  $('#hand').style.transform = `rotate(${(t - 40) / 50 * 270 - 135}deg)`;
  $('#temp').textContent = t + '°'; $('#feel').textContent = z[1]; $('#advice').textContent = z[2];
  dial.setAttribute('aria-valuetext', `${t} degrees, ${z[1].toLowerCase()}`);
  go.dataset.book = z[3]; go.firstChild.textContent = z[4] + ' ';
};
document.addEventListener('book:change', ev => { if (ev.detail === form) $('#tempval').value = ''; });
dial.addEventListener('input', () => { turn(); $('#tempval').value = dial.value + '°F'; });
turn();
})();
