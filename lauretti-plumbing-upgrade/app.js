/* Lauretti Plumbing: booking, chat and page features.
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
 "after": "Next, the office would call you on a weekday between 8 and 4:30 to confirm.",
 "afterUrgent": "Shut off the water first. Then call (860) 585-9998, Monday to Friday from 8 am to 4:30 pm.",
 "quick": [
  "Something is leaking",
  "No hot water",
  "Are you licensed?",
  "When are you open?"
 ],
 "hello": "What's going on?",
 "fallback": "I can't answer that one here. Call (860) 585-9998, Monday to Friday 8 to 4:30, or leave your number.",
 "askNumber": "Leave your name and number and the office can call you back.",
 "afterChat": "The office would call you Monday to Friday, 8 am to 4:30 pm.",
 "townYes": "We work in Bristol and the surrounding towns. Call (860) 585-9998 to confirm a visit in %.",
 "towns": [
  "Bristol",
  "Plainville",
  "Southington",
  "Farmington",
  "Burlington",
  "Wolcott",
  "Terryville",
  "Plymouth",
  "New Britain"
 ],
 "replies": [
  [
   "gas",
   "If you smell gas, leave the house first, then call 911 or your gas company from outside. For planned gas line work, call us at (860) 585-9998."
  ],
  [
   "hot water|water heater|tankless|heater",
   "Is the water cold, or is the tank leaking? If it leaks, close the cold valve above it. We repair and replace tank and tankless heaters. Ask for a visit on this page."
  ],
  [
   "froze|frozen|freez",
   "Shut off the main, open the nearest faucet and keep the area warm. No open flames. Then call (860) 585-9998."
  ],
  [
   "leak|burst|flood|drip|water everywhere",
   "Shut the water off first. Small valve behind the toilet or under the sink, or the main for a burst pipe. All of them turn clockwise. Then call (860) 585-9998."
  ],
  [
   "valve|shut",
   "We replace shut-off valves. If yours is stuck, do not force it. Use the main instead."
  ],
  [
   "drain|clog|slow|back",
   "We repair drains. Is it one fixture, or several at once? Put that in the booking form and we will know where to start."
  ],
  [
   "toilet|faucet|sink|disposal|fixture",
   "Yes, we repair, replace and install those. Pick a day in the booking form on this page."
  ],
  [
   "pump|well|sump|pressure|soften",
   "We handle sump pumps, well pumps, well tanks, pressure problems and water softeners."
  ],
  [
   "licen|insur",
   "Yes. Connecticut License P-1 277510, and fully insured."
  ],
  [
   "discount|coupon|\\$25",
   "Our website advertises a $25 service discount. Mention it when you call."
  ],
  [
   "price|cost|how much|quote|estimate",
   "Estimates are free. Describe the job in the booking form, or call (860) 585-9998."
  ],
  [
   "hour|open|when|weekend|saturday|sunday",
   "We are open Monday to Friday, 8 am to 4:30 pm, and closed on weekends."
  ],
  [
   "\\b(area|serve|cover|towns?|travel)\\b|come to",
   "We work in Bristol and the surrounding towns. Call (860) 585-9998 to confirm yours."
  ],
  [
   "call|phone|person|human|talk",
   "Call (860) 585-9998, Monday to Friday, 8 am to 4:30 pm."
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

/* ---------- Shut-off guide ---------- */
const LEAKS = [["Toilet", "Look low on the wall behind the toilet. Turn the small valve clockwise until it stops.", "v1"], ["Sink", "Open the cabinet under the sink. There are two small valves, one for hot and one for cold. Turn both clockwise.", "v2"], ["Water heater", "Follow the cold pipe into the top of the tank. Close that valve. Then turn off the heater's power or set its gas control to off.", "v3"], ["Burst pipe", "Go straight to the main. It is usually where the water line enters the house, near the meter. Turn a wheel clockwise, or a lever a quarter turn.", "v0"]];
const SPOT = [[180, 240], [330, 196], [505, 206], [260, 396]];
const DRY = [['.d1'], ['.d2'], ['.d3'], ['.all', '.d1', '.d2', '.d3']];
let leak = 3, shut = false;
const draw = () => {
  const id = LEAKS[leak][2];
  $$('.valve').forEach(v => { const on = v.id === id; v.classList.toggle('on', on); v.classList.toggle('shut', on && shut); });
  $$('#pipes .p').forEach(p => p.classList.toggle('dry', shut && DRY[leak].some(c => p.matches(c))));
  const dr = $('#dr'); dr.setAttribute('transform', `translate(${SPOT[leak]})`); dr.classList.toggle('stop', shut);
  $('#lk-t').textContent = shut ? 'The water is off. Now call (860) 585-9998, or book the repair below. If a real valve will not turn, do not force it. Close the main instead.' : LEAKS[leak][1];
  $('#turn').textContent = shut ? 'Open it again' : 'Turn the valve';
};
$('.tabs').addEventListener('change', ev => { leak = Number(ev.target.value); shut = false; draw(); });
$('#turn').addEventListener('click', () => { shut = !shut; draw(); });
draw();
/* ---------- Office hours ---------- */
(() => {
  const d = ct(), m = d.getHours() * 60 + d.getMinutes(), open = d.getDay() > 0 && d.getDay() < 6 && m >= 480 && m < 990;
  $('#hrs').textContent = (open ? 'Open now. ' : 'Closed right now, but you can book below. ') + 'Monday to Friday, 8 am to 4:30 pm';
})();
/* ---------- Service finder ---------- */
$('#find').addEventListener('input', ev => {
  const words = ev.target.value.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  let n = 0;
  $$('#index li').forEach(li => { const hit = !words.length || words.some(w => li.dataset.k.includes(w)); li.hidden = !hit; if (hit) n++; });
  $('#none').textContent = n ? '' : 'No match on that word. Call (860) 585-9998 and describe it.';
});
})();
