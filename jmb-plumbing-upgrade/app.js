/* JMB Plumbing LLC: booking and chat preview. Runs in this tab only; nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
 "hello": "What needs fixing?",
 "fallback": "Got it. What town are you in, and is water running right now?",
 "after": "The office calls back Monday to Friday, 8 am to 4 pm.",
 "chips": [
  [
   "How does flat rate work?",
   "We look at the job and give you one fixed price before we start. No hourly charge.",
   0
  ],
  [
   "Leaking water heater",
   "Close the cold water valve above the tank. Turn off its breaker if it's electric, or set it to off if it's gas. Then call (860) 748-7910.",
   1
  ],
  [
   "Clogged drain",
   "Hold off on drain cleaner, since it can be hard on pipes. Is it one drain or more than one?",
   1
  ],
  [
   "When are you open?",
   "Monday to Friday, 8 am to 4 pm. Closed weekends.",
   0
  ],
  [
   "Do you cover my town?",
   "We cover Berlin and 14 nearby towns. Type yours and I'll check.",
   0
  ],
  [
   "Membership",
   "Members get priority scheduling, a yearly plumbing inspection and 10% off standard services. Call (860) 748-7910 to join.",
   0
  ]
 ],
 "rules": [
  [
   "smell.*gas|gas (smell|leak)|carbon monoxide",
   "Leave the house now and call 911 from outside. Call us once everyone is safe."
  ],
  [
   "burst|flood|gushing|pouring|running",
   "Close the main water valve, usually near the meter. Then call (860) 748-7910."
  ],
  [
   "hot water|water heater|tankless",
   "Any water on the floor? Close the cold valve above the heater. How old is it, and is it gas or electric?"
  ],
  [
   "drain|clog|slow|back.?up",
   "Is it one drain or more than one? If several are backing up, stop running water for now."
  ],
  [
   "toilet|faucet|drip|leak|sink",
   "Close the small valve under the fixture if there is one. Which fixture is it?"
  ],
  [
   "sump|pump",
   "Is the pump humming, or silent? Check that it's plugged in and the float can move."
  ],
  [
   "remodel|bathroom|kitchen",
   "We handle plumbing for remodels. The consultation is free. Have you picked fixtures yet?"
  ],
  [
   "price|cost|how much|quote|estimate|flat|hourly",
   "We charge one fixed price, agreed before we start. The consultation is free."
  ],
  [
   "member",
   "Members get priority scheduling, a yearly inspection and 10% off standard services."
  ],
  [
   "hour|open|weekend|saturday|sunday|night",
   "Monday to Friday, 8 am to 4 pm. Closed weekends."
  ],
  [
   "town|area|serve",
   "We cover Berlin and 14 nearby towns. Which one are you in?"
  ],
  [
   "call|phone|person|talk",
   "Call (860) 748-7910, Monday to Friday, 8 am to 4 pm."
  ]
 ],
 "towns": [
  "West Hartford",
  "Wethersfield",
  "New Britain",
  "Plantsville",
  "Southington",
  "Farmington",
  "Kensington",
  "Middletown",
  "Plainville",
  "Rocky Hill",
  "Newington",
  "Cromwell",
  "Hartford",
  "Meriden",
  "Berlin"
 ],
 "phone": "(860) 748-7910"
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

/* Name and phone checks, shared by booking and chat */
const flag = (input, msg) => {
  $('#' + input.id + '-err').textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !msg;
};
const checkPerson = f => {
  const n = f.elements.name, p = f.elements.phone;
  const a = flag(n, n.value.trim() ? '' : 'Add your name.');
  const b = flag(p, digits(p.value).length === 10 ? '' : 'Add a 10-digit number.');
  if (!a) n.focus(); else if (!b) p.focus();
  return SiteConsent.submit(f, a && b);
};

/* Tabs: click, arrow keys, Home and End */
$$('[role=tablist]').forEach(list => {
  const all = $$('[role=tab]', list);
  const pick = (i, focus) => {
    all.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = k !== i;
    });
    if (focus) all[i].focus();
  };
  all.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', ev => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[ev.key];
      if (to === undefined) return;
      ev.preventDefault(); pick((to + all.length) % all.length, true);
    });
  });
});

/* Booking */
const form = $('form[data-booking]'), done = $('[data-done]'), steps = $$('.step', form);
const wizard = form.dataset.mode === 'wizard', need = ['service', 'when'];
const MISSING = { service: 'Pick the closest match.', when: 'Pick a time.' };
const picked = n => form.querySelector(`input[name=${n}]:checked`);
const err = (n, msg) => { $(`[data-err=${n}]`, form).textContent = msg; };
let at = 0;
const show = (i, focus) => {
  if (!wizard) return;
  at = i;
  steps.forEach((s, k) => { s.hidden = k !== i; });
  $$('[data-prog] li', form).forEach((li, k) => { li.classList.toggle('past', k < i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('[data-back]', form).hidden = i === 0;
  $('[data-next]', form).hidden = i === steps.length - 1;
  $('[type=submit]', form).hidden = i !== steps.length - 1;
  if (focus) { const f = $('input:checked', steps[i]) || $('input', steps[i]); if (f) f.focus({ preventScroll: true }); }
};
const next = () => { const n = need[at]; if (n && !picked(n)) { err(n, MISSING[n]); return; } show(at + 1, true); };
const sync = () => {
  need.forEach(n => { const c = picked(n); $$(`[data-live=${n}]`).forEach(x => { x.textContent = c ? c.value : x.dataset.empty; }); });
  const w = picked('when'); $('[data-urgentnote]', form).hidden = !(w && w.hasAttribute('data-urgent'));
};
form.addEventListener('change', ev => { if (need.includes(ev.target.name)) { err(ev.target.name, ''); sync(); } });
if (wizard) { $('[data-next]', form).addEventListener('click', next); $('[data-back]', form).addEventListener('click', () => show(at - 1, true)); show(0); }
form.addEventListener('submit', ev => {
  ev.preventDefault();
  if (wizard && at < steps.length - 1) { next(); return; }
  const miss = need.filter(n => !picked(n));
  miss.forEach(n => err(n, MISSING[n]));
  if (miss.length) { show(need.indexOf(miss[0])); $(`input[name=${miss[0]}]`, form).focus(); return; }
  if (!checkPerson(form)) return;
  const note = form.elements.note.value.trim();
  const out = { service: picked('service').value, when: picked('when').value, name: form.elements.name.value.trim(), phone: pretty(form.elements.phone.value), note };
  Object.keys(out).forEach(k => { $(`[data-d=${k}]`, done).textContent = out[k]; });
  $('[data-noterow]', done).hidden = !note;
  form.hidden = true; done.hidden = false; done.focus(); done.scrollIntoView({ block: 'nearest' });
});
const restart = () => { form.reset(); sync(); done.hidden = true; form.hidden = false; show(0); };
$('[data-again]').addEventListener('click', () => { restart(); $('input', form).focus(); });

/* Any "book" link jumps to the form, with the job already picked when it names one. */
const book = (want, note) => {
  if (!done.hidden) restart();
  const r = want && $$('input[name=service]', form).find(x => x.value === want);
  if (r) { r.checked = true; err('service', ''); sync(); }
  if (note) form.elements.note.value = note;
  show(r ? 1 : 0);
  $('#book').scrollIntoView();
  const f = r ? $('input[name=when]', form) : $('input[name=service]', form);
  f.focus({ preventScroll: true });
};
$$('[data-book]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); book(a.dataset.book); }));

/* Chat: prepared answers only */
const chat = $('#chat'), log = $('#log'), quick = $('#quick'), cap = $('#cap'), askIn = $('#ask-in');
const heard = []; let taken = false;
const keep = t => t.replace(/\((\d{3})\) (\d{3})-(\d{4})/g, '($1)\u00a0$2\u2011$3'); /* keeps phone numbers on one line */
const say = (who, text) => { log.append(el('p', 'msg ' + who, keep(text))); log.scrollTop = log.scrollHeight; };
const answer = t => {
  const town = SITE.towns.find(x => t.toLowerCase().includes(x.toLowerCase()));
  if (town && /town|area|serve|cover|come|work in/i.test(t)) return `Yes, we work in ${town}. What do you need done?`;
  const rule = SITE.rules.find(r => new RegExp(r[0], 'i').test(t));
  if (rule) return rule[1];
  return town ? `Yes, we work in ${town}. What do you need done?` : SITE.fallback;
};
const offer = () => { if (taken || !cap.hidden) return; cap.hidden = false; log.scrollTop = log.scrollHeight; };
SITE.chips.forEach(([q, a, wantsCall]) => {
  const b = el('button', 'qchip', q); b.type = 'button';
  b.addEventListener('click', () => { say('you', q); say('us', a); if (wantsCall) { heard.push(q); offer(); } b.remove(); askIn.focus(); });
  quick.append(b);
});
$$('[data-chat]').forEach(b => b.addEventListener('click', () => { if (!log.children.length) say('us', SiteConsent.greet(SITE.hello)); chat.showModal(); askIn.focus(); }));
$('#ask').addEventListener('submit', ev => {
  ev.preventDefault(); const t = askIn.value.trim(); if (!t) return;
  askIn.value = ''; say('you', t); heard.push(t); say('us', SiteConsent.answer(t, answer(t))); offer();
});
cap.addEventListener('submit', ev => {
  ev.preventDefault(); if (!checkPerson(cap)) return;
  taken = true; cap.hidden = true;
  say('us', `Thanks, ${cap.elements.name.value.trim()}. The office would see: ${heard.join(' / ')}. Phone: ${pretty(cap.elements.phone.value)}. ${SITE.after}`);
  say('us', `This is a preview, so nothing was sent. To reach us now, call ${SITE.phone}.`);
  askIn.focus();
});
$('[data-close]', chat).addEventListener('click', () => chat.close());
chat.addEventListener('click', ev => { if (ev.target === chat) chat.close(); });

/* Mark today and say whether the office is inside its posted weekday hours, in Connecticut time. */
const ct = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
const today = $(`[data-day="${ct.getDay()}"]`), weekday = ct.getDay() > 0 && ct.getDay() < 6, hr = ct.getHours();
today.classList.add('today'); today.setAttribute('aria-current', 'date');
$('#now').textContent = weekday && hr >= 8 && hr < 16 ? "It's within our posted hours now. Call (860) 748-7910."
  : 'The office is closed right now. Leave a job ticket and expect a call on the next working day.';
})();
