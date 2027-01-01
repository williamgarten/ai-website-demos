/* Family Pest Control: booking, chat and page features.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
 "days": [
  1,
  2,
  3,
  4,
  5
 ],
 "dayCount": 5,
 "after": "Next, the office would call you to confirm the visit and answer your questions.",
 "afterUrgent": "Please call (203) 265-7328 as well. Keep people and pets away from the spot until someone can look.",
 "quick": [
  "I found a wasp nest",
  "Ants in the kitchen",
  "I hear mice",
  "Is it safe for my dog?"
 ],
 "hello": "What did you find?",
 "fallback": "I'm not sure about that one. Call (203) 265-7328, or leave your number and someone can call you.",
 "askNumber": "Leave your name and number and someone from the office can call you.",
 "afterChat": "The office would call you back.",
 "townYes": "Yes, we work in %. You can ask for an inspection on this page.",
 "towns": [
  "Wallingford",
  "Meriden",
  "Cheshire",
  "Durham",
  "Guilford",
  "North Haven",
  "Middlefield",
  "Northford",
  "North Branford"
 ],
 "replies": [
  [
   "safe|dog|cat\\b|\\bpets?\\b|kid|child|baby|pregnan",
   "Tell us about children, pets or a pregnancy when you call. You may be asked to keep everyone away from a treated area until it dries, and you will know before the visit."
  ],
  [
   "wasp|hornet|yellow|\\bbees?\\b|nest|sting|stung",
   "Keep people and pets away, and do not block the hole. Call (203) 265-7328 and tell us where the nest is."
  ],
  [
   "\\bants?\\b",
   "Ants usually follow a trail from outside. Note where they come in and leave the trail alone until someone has seen it. You can ask for an inspection on this page."
  ],
  [
   "mouse|mice|\\brats?\\b|rodent|scratch|squirrel",
   "Scratching at night often means rodents. We inspect, treat and close up the places they get in. Call (203) 265-7328 or ask for a visit here."
  ],
  [
   "tick|mosquito|yard",
   "We spray yards for ticks and mosquitoes. Ask for it in the form on this page."
  ],
  [
   "bed ?bug|bites?\\b",
   "Bed bugs are smaller than a grain of rice, flat and brown. Save one on a piece of tape if you can, and call (203) 265-7328 so we can identify it."
  ],
  [
   "termite|wood",
   "Hollow-sounding wood, pinholes in drywall and peeling paint can all be signs of termites. That calls for an inspection."
  ],
  [
   "spider|centipede|silverfish|roach|flea|stink|beetle|bug",
   "We deal with that too. Take a photo if you can, then ask for an inspection on this page."
  ],
  [
   "price|cost|how much|estimate|free",
   "Estimates are free. Call (203) 265-7328 and tell us what you are seeing."
  ],
  [
   "plan|protect|quarter|year",
   "Our home protection plans cover ongoing treatment through the seasons. The office can explain what is included."
  ],
  [
   "hour|open|when|weekend|saturday|sunday",
   "Call (203) 265-7328 to check today's hours. You can send a request on this page at any time."
  ],
  [
   "town|area|where|cover|serve",
   "We cover Wallingford, Meriden, Cheshire, Durham, Guilford, North Haven, Middlefield, Northford and North Branford."
  ],
  [
   "call|phone|person|human|talk",
   "Call (203) 265-7328."
  ]
 ]
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const pretty = v => { const d = digits(v); return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Connecticut time, whatever the visitor's device says. */
const ct = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));

/* If the linked logo fails to load, show the name as text. */
$$('img[data-fallback]').forEach(img => {
  const swap = () => img.replaceWith(el('span', 'logo-text', img.dataset.fallback));
  if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', swap, { once: true });
});

/* Hero video: added only after the page has loaded. Reduced motion or data saver keeps the still picture. */
const media = $('.hl-media');
const film = () => {
  if (calm || navigator.connection?.saveData) return;
  const wide = matchMedia('(min-width: 768px)'), v = el('video', 'hl-video'), b = el('button', 'hl-toggle');
  let held = false;
  v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  b.type = 'button'; b.hidden = true;
  const label = () => { b.classList.toggle('paused', v.paused); b.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video'); };
  const play = () => v.play().catch(label);
  const load = () => { v.classList.remove('on'); v.src = wide.matches ? media.dataset.src16 : media.dataset.src9; if (!held) play(); };
  v.addEventListener('canplay', () => { v.classList.add('on'); b.hidden = false; label(); });
  v.addEventListener('play', label); v.addEventListener('pause', label);
  v.addEventListener('error', () => { v.remove(); b.remove(); });
  b.addEventListener('click', () => { held = !v.paused; if (held) v.pause(); else play(); });
  media.append(v, b); load(); wide.addEventListener('change', load);
  new IntersectionObserver(([e]) => { if (!held) { if (e.isIntersecting) play(); else v.pause(); } }).observe(media);
};
if (document.readyState === 'complete') film(); else addEventListener('load', film, { once: true });

/* ---------- Booking ---------- */
const form = $('#book-form'), done = $('#book-done'), steps = $$('[data-step]', form);
let step = 0;
const dayBox = $('[data-days]', form);
(() => {
  const d = ct(); d.setDate(d.getDate() + 1);
  for (let n = 0; n < SITE.dayCount;) {
    if (SITE.days.includes(d.getDay())) {
      const label = el('label', 'chip'), input = el('input');
      input.type = 'radio'; input.name = 'day';
      input.value = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
      const face = el('span', '', d.toLocaleDateString('en-US', { weekday: 'short' }));
      face.append(el('b', '', d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })));
      label.append(input, face); dayBox.append(label); n++;
    }
    d.setDate(d.getDate() + 1);
  }
})();
const valueOf = box => box.matches('input,select,textarea') ? box.value.trim() : $$('input:checked', box).map(i => i.value).join(', ');
const flag = (input, msg) => {
  $('#' + input.id + '-err').textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !msg;
};
const checkPerson = f => {
  const name = f.elements.name, phone = f.elements.phone;
  const a = flag(name, name.value.trim() ? '' : 'Please add your name.');
  const b = flag(phone, digits(phone.value).length === 10 ? '' : 'Please add a 10-digit phone number.');
  if (!a) name.focus(); else if (!b) phone.focus();
  return SiteConsent.submit(f, a && b);
};
const checkGroups = scope => {
  let first = null;
  $$('[data-req]', scope).forEach(g => {
    const bad = !valueOf(g);
    $('.err', g).textContent = bad ? g.dataset.req : '';
    if (bad && !first) first = g;
  });
  if (first) $('input', first).focus();
  return !first;
};
const show = (n, focus) => {
  if (!steps.length) return;
  step = n;
  steps.forEach((s, i) => { s.hidden = i !== n; });
  $('[data-progress]', form).textContent = `Step ${n + 1} of ${steps.length}`;
  form.style.setProperty('--p', (n + 1) / steps.length);
  if (focus) { const t = $('input', steps[n]); if (t) t.focus(); }
};
$$('[data-next]', form).forEach(b => b.addEventListener('click', () => { if (checkGroups(steps[step])) show(step + 1, true); }));
$$('[data-back]', form).forEach(b => b.addEventListener('click', () => show(step - 1, true)));
const urgent = () => { const u = $('.urgent', form); if (u) u.hidden = !$('input[data-urgent]:checked', form); };
form.addEventListener('change', ev => {
  const g = ev.target.closest('[data-req]');
  if (g) $('.err', g).textContent = '';
  urgent();
});
form.addEventListener('submit', ev => {
  ev.preventDefault();
  if (steps.length && step < steps.length - 1) { if (checkGroups(steps[step])) show(step + 1, true); return; }
  if (!checkGroups(form) || !checkPerson(form)) return;
  const who = form.elements.name.value.trim();
  const rows = $$('[data-row]', form).map(b => [b.dataset.row, valueOf(b)]).filter(r => r[1]);
  rows.push(['Name', who], ['Phone', pretty(form.elements.phone.value)]);
  $('dl', done).replaceChildren(...rows.map(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));
  $('[data-who]', done).textContent = who.split(/\s+/)[0];
  $('.next', done).textContent = $('input[data-urgent]:checked', form) ? SITE.afterUrgent : SITE.after;
  form.hidden = true; done.hidden = false;
  done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'center' });
});
const restart = () => { done.hidden = true; form.hidden = false; };
$('[data-again]', done).addEventListener('click', () => {
  form.reset(); $$('.err', form).forEach(e => { e.textContent = ''; });
  restart(); urgent(); show(0); $('input', form).focus();
});
/* Links such as data-pick="Ants" open the form with that choice made. */
document.addEventListener('click', ev => {
  const a = ev.target.closest('a[href="#book"]');
  if (!a) return;
  if (!done.hidden) restart();
  show(0);
  const hit = a.dataset.pick && $$('[name="service"]', form).find(i => i.value === a.dataset.pick);
  if (hit) { hit.checked = true; hit.dispatchEvent(new Event('change', { bubbles: true })); }
  if (a.dataset.note) form.elements.note.value = a.dataset.note;
});
show(0);

/* ---------- Chat with us ---------- */
const chat = $('#chat'), log = $('#log'), quick = $('#quick'), cap = $('#cap'), ask = $('#ask'), askIn = $('#ask-in');
const heard = []; let left = false;
const say = (who, text) => { log.append(el('p', 'msg ' + who, text)); log.scrollTop = log.scrollHeight; };
const answer = text => {
  const town = SITE.towns.find(t => text.toLowerCase().includes(t.toLowerCase()));
  if (town && /\b(area|serve|cover|come|towns?|work in|go to)\b/i.test(text)) return SITE.townYes.replace('%', town);
  const rule = SITE.replies.find(r => new RegExp(r[0], 'i').test(text));
  return rule ? rule[1] : town ? SITE.townYes.replace('%', town) : SITE.fallback;
};
const offer = () => { if (!left) { cap.hidden = false; log.scrollTop = log.scrollHeight; } };
const hear = text => {
  say('you', text); heard.push(text); say('us', SiteConsent.answer(text, answer(text)));
  const m = text.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (m) cap.elements.phone.value = pretty(m[0]);
  if ((m || heard.length === 3) && !left && cap.hidden) { say('us', SITE.askNumber); offer(); }
};
const chip = (label, fn) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', fn); quick.append(b); };
SITE.quick.forEach(q => chip(q, () => hear(q)));
chip('Call me back', () => {
  if (left) { say('us', 'We already have your number in this chat.'); return; }
  if (cap.hidden) say('us', SITE.askNumber);
  offer(); cap.elements.name.focus();
});
$$('[data-chat]').forEach(b => b.addEventListener('click', () => {
  if (!log.children.length) say('us', SiteConsent.greet(SITE.hello));
  chat.showModal(); askIn.focus({ preventScroll: true });
}));
ask.addEventListener('submit', ev => { ev.preventDefault(); const t = askIn.value.trim(); if (!t) return; askIn.value = ''; hear(t); });
cap.addEventListener('submit', ev => {
  ev.preventDefault();
  if (!checkPerson(cap)) return;
  left = true; cap.hidden = true;
  say('us', `Thanks, ${cap.elements.name.value.trim()}. We have ${pretty(cap.elements.phone.value)}. ${SITE.afterChat}`);
  say('us', 'This is a preview, so nothing was actually sent.');
  askIn.focus({ preventScroll: true });
});
$('[data-close]', chat).addEventListener('click', () => chat.close());
chat.addEventListener('click', ev => { if (ev.target === chat) chat.close(); });

/* ---------- House map ---------- */
const ZONES = [["Mice", "Scratching overhead", "Mice and other rodents like attic insulation. Listen at night, and look for droppings or chewed wires."], ["Silverfish", "Something quick and silver", "Silverfish like damp rooms. Fixing the moisture helps as much as treating for the insects."], ["Bed bugs", "Bites in the morning", "Bed bugs are smaller than a grain of rice, flat and brown. They are easy to mistake for ticks, so have them identified."], ["Ants", "A line across the counter", "The ants you see are only part of the colony. Wipe up crumbs, and try to spot where they come in."], ["Spiders or centipedes", "Too many legs downstairs", "Spiders and centipedes go where the food is. If you have plenty, you probably have other insects too."], ["Wasps or hornets", "Yellow jackets by the steps", "Stay back and keep the dog in. Do not block the hole or spray it yourself. Note where they fly in and out."], ["Ticks or mosquitoes", "Ticks in the long grass", "Ticks wait in leaf litter and tall grass. Yard spraying is one of our regular services."]];
const setZone = i => {
  const [pest, title, text] = ZONES[i];
  $('#z-h').textContent = title; $('#z-p').textContent = text; $('#z-go').dataset.pick = pest;
};
$$('[name="zone"]')[3].checked = true; setZone(3);
$('.map').addEventListener('change', ev => setZone(Number(ev.target.value)));
})();
