/* Newington Electric Co.: booking, after-hours chat and message previews.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "hello": "What can we help with?",
  "askNumber": "Leave your name and a callback number so the office can follow up.",
  "urgent": "If you need an electrician fast, call (860) 667-1948.",
  "fallback": "Thanks. If you can, add which room or circuit it is and when it started. That saves time on the call.",
  "quick": [
    "Part of the house has no power",
    "Generator needs service",
    "EV charger question",
    "Panel upgrade"
  ],
  "towns": [
    "Newington",
    "Wethersfield",
    "Rocky Hill",
    "Berlin",
    "New Britain",
    "West Hartford",
    "Hartford",
    "Farmington",
    "Glastonbury",
    "Cromwell",
    "Middletown",
    "Southington",
    "Meriden",
    "Manchester",
    "New Haven",
    "Waterbury",
    "Danbury",
    "Stamford",
    "Norwich",
    "New London"
  ],
  "replies": [
    [
      "burning|smoke|spark|shock|\\bfire\\b|hot outlet",
      "If you see smoke or flames, get out and call 911. If it is safe to reach, shut off the breaker for that circuit, and don't use the outlet or switch. Then call us."
    ],
    [
      "generator|standby",
      "Never run a portable generator indoors or in a garage. Is this about a generator you have, or a new one?"
    ],
    [
      "\\bev\\b|charger|electric (car|vehicle)|tesla",
      "Good to know before we call: the make of the car, where you park, and how far that is from the electrical panel."
    ],
    [
      "upgrade",
      "Is the panel full, or are you adding something big like a charger or a generator? A photo of the open panel door helps when we call."
    ],
    [
      "power|outage|lights? out|dark|breaker|panel|trip",
      "Check whether the neighbors have power. If they do, look for a tripped breaker and reset it once. If it trips again, leave it off. Is it one room or the whole house?"
    ],
    [
      "price|cost|how much|estimate|quote",
      "We give free estimates. Tell us what the job is and leave your number."
    ],
    [
      "\\b(town|area|serve)\\b",
      "We work across the whole state of Connecticut. Where is the job?"
    ],
    [
      "call|person|human|talk|hour|open",
      "Call (860) 667-1948 to reach the office."
    ]
  ]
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

/* ---------- Form checks ---------- */
const flag = (input, msg) => {
  $('#' + input.id + '-err').textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !msg;
};
const checkPerson = form => {
  const name = form.elements.name, phone = form.elements.phone;
  const a = flag(name, name.value.trim() ? '' : 'Add your name so we know who to ask for.');
  const b = flag(phone, digits(phone.value).length === 10 ? '' : 'Add a 10-digit number we can call back.');
  if (!a) name.focus(); else if (!b) phone.focus();
  return SiteConsent.submit(form, a && b);
};

/* ---------- Tabs (arrow keys, Home and End work) ---------- */
const tabs = (list, onPick) => {
  const all = $$('[role=tab]', list);
  const pick = (i, focus) => {
    all.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = k !== i;
    });
    if (focus) all[i].focus();
    if (onPick) onPick(i);
  };
  all.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', ev => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[ev.key];
      if (to === undefined) return;
      ev.preventDefault(); pick((to + all.length) % all.length, true);
    });
  });
  return pick;
};
$$('[data-tabs]').forEach(t => tabs(t));

/* ---------- Booking: problem, time, callback ---------- */
const form = $('form[data-booking]'), box = form.parentElement, done = $('[data-done]', box);
const steps = $$('.step', form), wizard = form.dataset.mode === 'wizard', need = ['problem', 'window'];
const ASK = { problem: 'Pick the closest match.', window: 'Pick a time window.' };
const val = n => { const c = form.querySelector(`input[name=${n}]:checked`); return c ? c.value : ''; };
const err = (n, msg) => { $(`[data-err=${n}]`, form).textContent = msg; };
const kindTabs = $('.kind', form);
const kind = () => { const t = kindTabs && $('[aria-selected=true]', kindTabs); return t ? t.textContent + ': ' : ''; };
let at = 0;
const show = (i, focus) => {
  if (!wizard) return;
  at = i;
  steps.forEach((s, k) => { s.hidden = k !== i; });
  $$('.prog li', form).forEach((li, k) => { li.classList.toggle('past', k < i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  if (kindTabs) kindTabs.hidden = i > 0;
  $('[data-back]', form).hidden = i === 0;
  $('[data-next]', form).hidden = i === 2;
  if (focus) { const f = $('input:checked', steps[i]) || $('.chips:not([hidden]) input, .field input', steps[i]); if (f) f.focus({ preventScroll: true }); }
};
const next = () => { const n = need[at]; if (!val(n)) { err(n, ASK[n]); return; } show(at + 1, true); };
const syncTexts = () => need.forEach(n => { const v = val(n); if (v) $$(`[data-t=${n}]`).forEach(x => { x.textContent = v; }); });
form.addEventListener('change', ev => {
  const n = ev.target.name;
  if (need.includes(n)) { err(n, ''); syncTexts(); }
  if (n === 'window') $('[data-today]', form).hidden = ev.target.value !== 'Today';
});
if (wizard) {
  $('[data-next]', form).addEventListener('click', next);
  $('[data-back]', form).addEventListener('click', () => show(at - 1, true));
  /* A tap on a chip moves ahead. Arrow keys only change the choice. */
  form.addEventListener('click', ev => { if (ev.detail > 0 && ev.target.closest('.chip')) setTimeout(() => { if (at < 2 && val(need[at]) && !(at === 1 && val('window') === 'Today')) next(); }, 160); });
}
if (kindTabs) tabs(kindTabs, () => { $$('input[name=problem]', form).forEach(r => { r.checked = false; }); err('problem', ''); });
form.addEventListener('submit', ev => {
  ev.preventDefault();
  if (wizard && at < 2) { next(); return; }
  const missing = need.filter(n => !val(n));
  missing.forEach(n => err(n, ASK[n]));
  if (missing.length) { if (wizard) show(need.indexOf(missing[0])); $(`input[name=${missing[0]}]`, form).focus(); return; }
  if (!checkPerson(form)) return;
  const note = form.elements.note.value.trim();
  const out = { problem: kind() + val('problem'), window: val('window'), name: form.elements.name.value.trim(), phone: pretty(form.elements.phone.value), note };
  Object.keys(out).forEach(k => { $(`[data-d=${k}]`, done).textContent = out[k]; });
  $('[data-noterow]', done).hidden = !note;
  form.hidden = true; done.hidden = false; done.focus();
});
$('[data-again]', box).addEventListener('click', () => {
  form.reset(); $('[data-today]', form).hidden = true; done.hidden = true; form.hidden = false; show(0);
  $('.chips:not([hidden]) input', form).focus();
});

/* Service links drop you into the booking form with the problem already picked. */
const drawer = $('#drawer');
$$('[data-book]').forEach(a => a.addEventListener('click', ev => {
  const want = a.dataset.book;
  if (!done.hidden) $('[data-again]', box).click();
  if (a.dataset.kind) document.getElementById('kind-' + a.dataset.kind).click();
  if (want) {
    const r = $$('input[name=problem]', form).find(x => x.value === want);
    if (r) {
      const panel = r.closest('[role=tabpanel]');
      if (panel && panel.hidden) document.getElementById(panel.getAttribute('aria-labelledby')).click();
      r.checked = true; err('problem', ''); syncTexts();
    }
  }
  if (wizard) show(want ? 1 : 0);
  if (drawer) { ev.preventDefault(); drawer.showModal(); }
}));

/* ---------- Post-job follow-up preview ---------- */
const review = $('[data-review]');
$$('[data-rv]', review).forEach(b => b.addEventListener('click', () => {
  $$('[data-rvp]', review).forEach(p => { p.hidden = p.dataset.rvp !== b.dataset.rv; });
  $$('[data-rv]', review).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  $('.rv-out', review).textContent = '';
}));
$$('[data-rvdone]', review).forEach(b => b.addEventListener('click', () => { $('.rv-out', review).textContent = b.dataset.rvdone; }));

/* ---------- After-hours chat ---------- */
const chat = $('#chat'), log = $('#log'), quick = $('#quick'), cap = $('#cap'), ask = $('#ask'), askIn = $('#ask-in');
const heard = []; let ticketed = false;
const say = (who, text) => { log.append(el('p', 'msg ' + who, text)); log.scrollTop = log.scrollHeight; };
const answer = text => {
  const rule = SITE.replies.find(r => new RegExp(r[0], 'i').test(text));
  if (rule) return rule[1];
  const town = SITE.towns.find(t => text.toLowerCase().includes(t.toLowerCase()));
  return town ? `Yes, ${town} is in our service area. What's going on at the house?` : SITE.fallback;
};
const fillTicket = (name, phone) => {
  const t = { tag: 'Your ticket', issue: heard.join(' / '), name, phone, time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) };
  Object.keys(t).forEach(k => { $(`[data-tk=${k}]`).textContent = t[k]; });
};
const hear = text => {
  say('you', text); heard.push(text); say('us', SiteConsent.answer(text, answer(text))); quick.hidden = true;
  if (ticketed) { $('[data-tk=issue]').textContent = heard.join(' / '); say('us', 'Added to your ticket.'); return; }
  if (cap.hidden) { say('us', SITE.askNumber); cap.hidden = false; log.scrollTop = log.scrollHeight; }
  const m = text.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (m) cap.elements.phone.value = pretty(m[0]);
};
SITE.quick.forEach(q => { const b = el('button', 'qchip', q); b.type = 'button'; b.addEventListener('click', () => { hear(q); cap.elements.name.focus(); }); quick.append(b); });
const openChat = issue => {
  if (!log.children.length) say('us', SiteConsent.greet(SITE.hello));
  if (!chat.open) chat.showModal();
  if (issue) { hear(issue); if (!cap.hidden) cap.elements.name.focus(); } else askIn.focus();
};
$$('[data-chat]').forEach(b => b.addEventListener('click', () => openChat()));
$$('[data-chat-issue]').forEach(b => b.addEventListener('click', () => openChat(b.dataset.chatIssue)));
ask.addEventListener('submit', ev => { ev.preventDefault(); const t = askIn.value.trim(); if (!t) return; askIn.value = ''; hear(t); });
cap.addEventListener('submit', ev => {
  ev.preventDefault();
  if (!checkPerson(cap)) return;
  const name = cap.elements.name.value.trim(), phone = pretty(cap.elements.phone.value);
  ticketed = true; cap.hidden = true; fillTicket(name, phone);
  say('us', `Got it, ${name}. The morning ticket reads: ${heard.join(' / ')}. Phone: ${phone}. ${SITE.urgent}`);
  say('us', 'Simulated demo. No message is sent.');
  askIn.focus();
});
$$('dialog').forEach(d => {
  $$('[data-close]', d).forEach(b => b.addEventListener('click', () => d.close()));
  d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
});
})();
