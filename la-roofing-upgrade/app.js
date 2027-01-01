/* LA Roofing LLC: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  "after": {
    "It's leaking now": "For an active leak, call (860) 877-3006 now as well. It is faster than waiting for a call back.",
    "*": "Next, LA Roofing would call to set a time for your free estimate."
  },
  "quick": [
    "Hail damage",
    "My roof leaks",
    "Is financing available?",
    "Do you work in MA?"
  ],
  "hello": "Storm damage, a leak, or time for a new roof?",
  "fallback": "Let me point you to the team: (860) 877-3006. Or leave your number here for a call back.",
  "replies": [
    [
      "smell.*gas|carbon monoxide|\\bfire\\b",
      "Leave the house now and call 911 from outside. Do not touch any switches."
    ],
    [
      "hail|wind|storm|tree|blew|missing",
      "Stay off the roof and take photos from the ground. We repair hail, wind and storm damage. Call (860) 877-3006 or request a free estimate on this page."
    ],
    [
      "leak|drip|water",
      "Catch the drip and move what you can. Then call (860) 877-3006. We do roof repairs and leak repairs."
    ],
    [
      "financ|payment|monthly|afford",
      "Yes, financing is available for homeowners who qualify. Ask about current terms at (860) 877-3006."
    ],
    [
      "\\bma\\b|massachusetts|mass\\b",
      "Yes. We are registered in Massachusetts, HIC #204338. The number there is (413) 910-8004."
    ],
    [
      "licen|insur|regist|hic",
      "Our registrations are CT HIC #0651199 and MA HIC #204338."
    ],
    [
      "rot|wood|board|plywood",
      "We repair wood rot. It often shows up only once the old shingles are off, so ask how it is priced in your estimate."
    ],
    [
      "gutter|downspout|guard",
      "We install gutters, downspouts and gutter guards. New install or replacement?"
    ],
    [
      "siding|hardie",
      "We install siding, including James Hardie. Would you like a free estimate?"
    ],
    [
      "skylight|sun tunnel",
      "We install skylights and sun tunnels. Is this a new one or a replacement?"
    ],
    [
      "deck|trex|addition|framing",
      "Yes, we build decks, including Trex, and do additions and framing."
    ],
    [
      "brand|shingle|gaf|certain|owens|tamko",
      "We install CertainTeed Landmark, Owens Corning, GAF and TAMKO Titan XT."
    ],
    [
      "long|days|fast|how soon",
      "Our motto is \"Done in a day, good for a lifetime.\" Actual timing depends on the roof and the weather, so ask at your estimate."
    ],
    [
      "price|cost|how much|quote|estimate",
      "Roofing estimates are free. Use the form on this page or call (860) 877-3006."
    ],
    [
      "new roof|replace|old|age",
      "We replace roofs in several shingle brands. About how old is yours?"
    ],
    [
      "hour|open|close|weekend",
      "Please call (860) 877-3006 for current hours. You can send a request here any time."
    ],
    [
      "commercial|business|flat",
      "Yes, we do commercial roofing. Tell us about the building and the town."
    ],
    [
      "\\b(town|area|serve|where)\\b",
      "We are on South Main Street in Middletown and work across Connecticut and Massachusetts. Call (860) 877-3006 to set up an estimate in your town."
    ],
    [
      "call|person|human|talk",
      "Call (860) 877-3006 in Connecticut, or (413) 910-8004 in Massachusetts."
    ]
  ],
  "towns": [
    "Middletown",
    "Southington",
    "Hartford",
    "Meriden",
    "New Haven",
    "Springfield",
    "Cromwell",
    "Wallingford"
  ],
  "townYes": "We work across Connecticut and Massachusetts. Call (860) 877-3006 to set up an estimate in %.",
  "askNumber": "Leave your name and number, and the team can call you about a free estimate.",
  "afterChat": "The team would call you back. For an active leak, call (860) 877-3006 now."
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

/* ---------- Tap a part of the house to pick the job ---------- */
const parts = $$('.house [data-part]');
const light = () => {
  const r = form.querySelector('input[name=service]:checked');
  parts.forEach(p => p.classList.toggle('on', !!r && p.dataset.part === r.dataset.p));
};
document.addEventListener('book:change', light);
parts.forEach(p => p.addEventListener('click', () => {
  if (!done.hidden) return;
  const r = form.querySelector(`input[name=service][data-p="${p.dataset.part}"]`);
  r.checked = true; setErr('service', ''); show(0); light();
}));
})();
