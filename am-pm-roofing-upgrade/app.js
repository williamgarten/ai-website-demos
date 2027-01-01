/* AM PM Roofing: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "*": "Next, someone would call or text during business hours, Monday to Saturday, 7 AM to 8 PM, to confirm the time."
  },
  "quick": [
    "My roof is leaking",
    "Free estimate",
    "Do you serve Madison?",
    "What are your hours?"
  ],
  "hello": "Is this an active leak, or are you planning ahead?",
  "fallback": "Good question for the crew. Call or text (860) 961-2825, Monday to Saturday, 7 AM to 8 PM.",
  "replies": [
    [
      "smell.*gas|carbon monoxide|\\bfire\\b",
      "Leave the house now and call 911 from outside. Do not touch any switches."
    ],
    [
      "leak|drip|water|emergenc|storm|blew|missing",
      "Catch the drip, move what you can and stay off the roof. Then call or text (860) 961-2825. Photos help."
    ],
    [
      "hour|open|close|when|saturday|sunday",
      "We are open Monday to Saturday, 7 AM to 8 PM. We are closed Sundays."
    ],
    [
      "chimney|flash|tuck",
      "We do chimney flashing, resealing, tuckpointing and cap replacement. Is water coming in around it?"
    ],
    [
      "gutter|guard",
      "We install and repair gutters and add gutter guards. Repair or replacement?"
    ],
    [
      "skylight",
      "We replace skylights. Is yours leaking, or just old?"
    ],
    [
      "siding",
      "Yes, we do siding. A free estimate is the best place to start."
    ],
    [
      "brand|shingle|gaf|certain|owens|material",
      "We install GAF, CertainTeed and Owens Corning asphalt shingles."
    ],
    [
      "insurance|claim",
      "Our website lists insurance claim support. Call or text (860) 961-2825 to talk through your claim."
    ],
    [
      "licen|insured|bbb",
      "Yes, we are licensed and insured, with a BBB A+ rating listed on our website."
    ],
    [
      "estimate|price|cost|how much|quote",
      "Estimates are free. Pick a day and time at the top of this page, or call or text (860) 961-2825."
    ],
    [
      "inspect",
      "We do roof inspections. Pick \"Inspection\" and a time on this page."
    ],
    [
      "replace|new roof|old roof",
      "We replace roofs with GAF, CertainTeed or Owens Corning shingles. About how old is yours?"
    ],
    [
      "\\b(town|area|serve|county|where)\\b(?!.*(bozrah|branford|chester|clinton|colchester|cromwell|deep river|durham|east haddam|east hampton|east lyme|essex|franklin|griswold|groton|guilford|haddam|killingworth|ledyard|lisbon|lyme|madison|mashantucket|middlefield|middletown|montville|mystic|new london|niantic|north franklin|north stonington|norwich|old lyme|old mystic|old saybrook|portland|preston|quaker hill|salem|sprague|stonington|voluntown|waterford|westbrook))",
      "We cover Middlesex, New Haven and New London counties. What town are you in?"
    ],
    [
      "call|person|human|talk|text",
      "Call or text (860) 961-2825, Monday to Saturday, 7 AM to 8 PM."
    ]
  ],
  "towns": [
    "North Stonington",
    "North Franklin",
    "East Hampton",
    "Killingworth",
    "Mashantucket",
    "Old Saybrook",
    "East Haddam",
    "Middlefield",
    "Quaker Hill",
    "Colchester",
    "Deep River",
    "Middletown",
    "New London",
    "Old Mystic",
    "Stonington",
    "East Lyme",
    "Montville",
    "Voluntown",
    "Waterford",
    "Westbrook",
    "Branford",
    "Cromwell",
    "Franklin",
    "Griswold",
    "Guilford",
    "Old Lyme",
    "Portland",
    "Chester",
    "Clinton",
    "Ledyard",
    "Madison",
    "Niantic",
    "Norwich",
    "Preston",
    "Sprague",
    "Bozrah",
    "Durham",
    "Groton",
    "Haddam",
    "Lisbon",
    "Mystic",
    "Essex",
    "Salem",
    "Lyme"
  ],
  "townYes": "Yes, we work in %. Is it a repair or a new roof?",
  "askNumber": "Leave your name and number and someone can call or text you back.",
  "afterChat": "Someone would reply Monday to Saturday, 7 AM to 8 PM. For an active leak, call (860) 961-2825."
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

/* ---------- Next six working days (closed Sundays) ---------- */
(() => {
  const d = new Date(), out = $$('.days .chip', form);
  d.setDate(d.getDate() + 1);
  out.forEach(c => {
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    $('input', c).value = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    $('span', c).textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    d.setDate(d.getDate() + 1);
  });
})();

/* ---------- The sun follows the time you pick ---------- */
const sun = $('#sun');
const SUN = ['#FFB36B', '#FFD089', '#FFE2A8', '#FFD089', '#FF9A4A', '#F4F1E6'];
document.addEventListener('book:change', ev => {
  if (ev.detail.name !== 'when') return;
  const i = Number(ev.detail.dataset.t), a = i / 5;
  sun.style.left = 8 + a * 84 + '%';
  sun.style.bottom = 9 + Math.sin(a * Math.PI) * 5 + 'rem';
  sun.style.background = SUN[i];
});

/* ---------- Town check ---------- */
const townIn = $('#town'), townOut = $('#town-out'), list = $$('.list li');
townIn.addEventListener('input', () => {
  const q = townIn.value.trim().toLowerCase().replace(/,?\s*ct$/, '');
  const hits = q.length < 2 ? [] : list.filter(li => li.textContent.toLowerCase().startsWith(q));
  list.forEach(li => li.classList.toggle('hit', hits.includes(li)));
  townOut.textContent = q.length < 2 ? '' : hits.length === 1 ? `Yes, we work in ${hits[0].textContent}.` : hits.length ? `${hits.length} matches, highlighted in the list.` : 'Not on the list. Call or text (860) 961-2825 to ask.';
});
})();
