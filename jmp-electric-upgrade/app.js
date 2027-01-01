/* JMP Electric, LLC: booking and chat preview. Runs in this tab only; nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
 "hello": "What's going on with your power?",
 "fallback": "Got it. Is this for a home or a business, and is anything without power right now?",
 "after": "For an emergency, the phone is open 24/7.",
 "chips": [
  [
   "Breaker keeps tripping",
   "Reset it once at most. If it trips again, leave it off and unplug what was on that circuit. We can find the cause and fix it.",
   1
  ],
  [
   "Generator prices",
   "It depends on the size and whether you want portable or standby. Estimates are free, and we are an authorized Generac installer.",
   1
  ],
  [
   "A light up high is out",
   "Our bucket truck reaches 35 feet, so pole lights, signs and parking lots are fine. Roughly how high is it?",
   1
  ],
  [
   "Are you open now?",
   "Emergency service runs 24/7. Call (860) 770-7251 any time.",
   0
  ],
  [
   "Do you cover my town?",
   "We are in Middletown and work there and in surrounding areas. Call (860) 770-7251 and we will tell you if we can get to you.",
   0
  ]
 ],
 "rules": [
  [
   "smoke|fire|spark|burning|shock",
   "If there is fire or smoke, leave and call 911. If it is safe to reach the panel, shut that breaker off and don't touch the outlet. Then call us at (860) 770-7251, day or night."
  ],
  [
   "generator|generac|outage|standby",
   "We sell, install and repair portable and standby generators. Do you want it to start by itself, or is starting it by hand fine?"
  ],
  [
   "breaker|trip|panel|fuse",
   "Reset it once at most. If it trips again, leave it off. Is it one breaker or several?"
  ],
  [
   "sign|pole|parking|bucket|high",
   "The bucket truck reaches 35 feet. What kind of light is it, and roughly how high?"
  ],
  [
   "outlet|switch|wiring|rewire|light",
   "We can handle that. Is it one spot or more than one room?"
  ],
  [
   "price|cost|how much|estimate|quote",
   "Estimates are free. Tell us a little about the job and we will call you back."
  ],
  [
   "licen|insur",
   "Our work is done by a licensed electrician. Call (860) 770-7251 for license details."
  ],
  [
   "hour|open|weekend|night",
   "Emergency service is available 24/7 at (860) 770-7251."
  ],
  [
   "town|area|serve|come to",
   "We are in Middletown and work there and in surrounding areas. What town are you in?"
  ],
  [
   "call|phone|person|talk",
   "Call (860) 770-7251, any time."
  ]
 ],
 "towns": [
  "Middletown"
 ],
 "phone": "(860) 770-7251"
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
})();
