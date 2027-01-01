/* DPC Garage Doors: booking, chat and page features.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
 "days": [
  1,
  2,
  3,
  4,
  5,
  6
 ],
 "dayCount": 6,
 "after": "Next, DPC would call you to confirm the time.",
 "afterUrgent": "Call (203) 235-9865 now. Emergency service is available seven days a week. Leave the door where it is until then.",
 "quick": [
  "My spring broke",
  "Opener stopped working",
  "Price for a new door",
  "Open on Sunday?"
 ],
 "hello": "What's the door doing?",
 "fallback": "I don't know that one. Call (203) 235-9865, or leave your number and DPC can call you.",
 "askNumber": "Leave your name and number and DPC can call you back.",
 "afterChat": "DPC would call you back to sort out a time.",
 "townYes": "We are based in Meriden and work in Connecticut. Call (203) 235-9865 to confirm a visit in %.",
 "towns": [
  "Meriden",
  "Wallingford",
  "Southington",
  "Cheshire",
  "Middletown",
  "Berlin",
  "Middlefield",
  "Durham",
  "New Britain"
 ],
 "replies": [
  [
   "spring|bang|snap|cable",
   "That sounds like a broken spring. Leave the door down and do not use the opener. Call (203) 235-9865."
  ],
  [
   "stuck|won.?t (open|close|lift|move)|off track|jam|car is",
   "Do not force it. Keep people clear of the door and call (203) 235-9865. If your car is trapped, say so."
  ],
  [
   "remote|opener|motor|hum|smart",
   "Try a fresh remote battery and check that the opener is plugged in. If that does not help, we repair openers and install LiftMaster and Chamberlain."
  ],
  [
   "panel|dent|crack|damage",
   "We repair damaged panels. Take a photo and find the brand name on the door, then ask for a visit on this page."
  ],
  [
   "sensor|reverse|back up",
   "Wipe the two small sensors near the floor and clear the path. If the door still reverses, book a visit."
  ],
  [
   "price|cost|how much|quote|estimate",
   "It depends on the size, style and material. Ask for a new door in the booking form, or call (203) 235-9865 for a price."
  ],
  [
   "sunday|emergency|night|urgent",
   "Emergency service is available seven days a week, Sundays included. Call (203) 235-9865."
  ],
  [
   "hour|open|when|saturday|weekend",
   "Monday to Friday 7 am to 6 pm, and Saturday 8 am to 2 pm. Emergencies, seven days a week."
  ],
  [
   "brand|clopay|lift|chamber|new door|install",
   "We install Clopay and General Door Corporation doors, and LiftMaster and Chamberlain openers."
  ],
  [
   "licen|hic|insur",
   "Our Connecticut license is HIC 0705454."
  ],
  [
   "commercial|business|shop",
   "Yes, we work on residential and commercial doors."
  ],
  [
   "call|phone|person|human|talk",
   "Call (203) 235-9865."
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

/* ---------- The garage door ---------- */
const bay = $('#bay'), opener = $('#opener'), door = $('#door'), inside = $('#inside');
opener.addEventListener('click', () => {
  const open = bay.classList.toggle('open');
  door.inert = open; inside.inert = !open;
  opener.setAttribute('aria-expanded', open);
  $('#op-t').textContent = open ? 'Close the door' : 'Open the door';
});
/* Mark today in the hours table. */
const today = String(ct().getDay());
$$('tr[data-d]').forEach(r => { if (r.dataset.d.split(' ').includes(today)) r.classList.add('now'); });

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
})();
