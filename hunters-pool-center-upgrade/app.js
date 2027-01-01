/* Hunter's Pool Center: booking, chat and page features.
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
 "after": "Next, the store would call you during business hours to confirm the day.",
 "afterUrgent": "If you can, call (203) 269-2183 during store hours so we can talk it through right away.",
 "quick": [
  "Open my pool",
  "I need a new liner",
  "When are you open?",
  "Do you sell spas?"
 ],
 "hello": "What does your pool need?",
 "fallback": "I don't have that answer here, but the store will. Call (203) 269-2183, or leave your number.",
 "askNumber": "Leave your name and number and the store can call you back.",
 "afterChat": "The store would call during business hours.",
 "townYes": "We've served Connecticut since 1963. Call (203) 269-2183 to confirm a visit in %.",
 "towns": [
  "Wallingford",
  "Yalesville",
  "Meriden",
  "Cheshire",
  "North Haven",
  "Durham",
  "Hamden",
  "Southington",
  "Middletown",
  "Guilford"
 ],
 "replies": [
  [
   "when are you open|hours?\\b|are you open|sunday|saturday",
   "We are open Monday to Friday 9 to 5 and Saturday 9 to 2. We are closed Sunday. Call (203) 269-2183 before a late trip."
  ],
  [
   "open(ing)? (my|the|a|our) pool|pool opening|opening",
   "We do pool openings. Many people open between mid-April and Memorial Day. Pick a day in the booking form on this page."
  ],
  [
   "clos(e|ing)|winteri",
   "We do pool closings too. Aim to close before the first hard freeze. You can ask for a day on this page."
  ],
  [
   "liner",
   "We replace inground liners and carry above ground liners. Is yours leaking, or just faded? The booking form has a spot for liners."
  ],
  [
   "green|cloudy|algae|chemical|water test|clear",
   "Green or cloudy water usually needs its chemistry checked first. Our store carries chemicals, and our team can talk you through it at (203) 269-2183."
  ],
  [
   "spa|hot tub|saratoga",
   "Yes, we sell Saratoga spas. Each comes with a cover, a chemical kit and free standard delivery. Several are on display in our spa sunroom."
  ],
  [
   "heater|filter|pump|robot|clean",
   "We replace filter systems, install pool heaters and carry robotic cleaners. Tell us what yours is doing in the booking form."
  ],
  [
   "ski-?doo|can-?am|atv|snowmobile",
   "Yes, we carry Ski-Doo snowmobiles and Can-Am ATVs, with parts and accessories."
  ],
  [
   "inground|above ground|new pool|install|build|plunge",
   "We install inground, above ground and plunge pools. Start with a visit to the showroom or a quote request here."
  ],
  [
   "financ|price|cost|how much|quote",
   "Prices depend on the pool and the job. Ask for a quote on this page, or call (203) 269-2183. Financing options are available for pools."
  ],
  [
   "week|maint",
   "Weekly maintenance is one of our regular services. Ask for it in the booking form."
  ],
  [
   "where|address|located|gps|direction",
   "We are at 263 Church Street (Route 68). Use Wallingford, CT 06492 in your GPS."
  ],
  [
   "call|phone|person|human|talk",
   "Call (203) 269-2183 during store hours."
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

/* ---------- Pool calendar ---------- */
const MONTHS = [["January", "winter", "Look after the cover", "Check that your winter cover is still tight after snow and wind. It is also a calm time to plan a new pool or a liner.", "Winter safety cover"], ["February", "winter", "Plan the big jobs", "Thinking about a new pool or liner? Talk it through now, before everybody else starts thinking about summer.", "New inground pool"], ["March", "winter", "Get your opening on the calendar", "Pick an opening date early. Warm weekends fill up quickly once the forecast turns.", "Pool opening"], ["April", "spring", "Openings begin", "An opening gets the cover off, the equipment running and the water balanced. Earlier openings usually mean clearer water.", "Pool opening"], ["May", "spring", "Cover off, filter on", "If the filter struggles or the heater will not fire, find out before the first swim.", "Filter system"], ["June", "summer", "Hand over the chores", "Weekly maintenance keeps the water clear while you do the swimming.", "Weekly maintenance"], ["July", "summer", "Keep up with the heat", "Hot days and busy pools use up sanitizer fast. Bring your questions to the store, or let us take over the weekly work.", "Weekly maintenance"], ["August", "summer", "Book your closing", "Choose a closing date while there is still a choice. A robotic cleaner can help with the last busy weeks.", "Pool closing"], ["September", "spring", "Closings begin", "Closing protects the lines, the equipment and the liner from a Connecticut winter.", "Pool closing"], ["October", "spring", "Close before the freeze", "Water left in the lines can freeze and crack them. If you have not closed yet, call now.", "Pool closing"], ["November", "winter", "Cover it properly", "A fitted safety cover keeps leaves out and adds a layer of protection over the water.", "Winter safety cover"], ["December", "winter", "Warm water, cold night", "Saratoga spas are on display in our spa sunroom, and the store is open all year.", "Saratoga spa"]];
const setMonth = i => {
  const [name, season, title, text, pick] = MONTHS[i];
  $('#yr-name').textContent = name; $('#yr-h').textContent = title; $('#yr-p').textContent = text;
  $('#cut').setAttribute('class', 'cut ' + season);
  const go = $('#yr-go'); go.dataset.pick = pick; go.textContent = 'Book: ' + pick.toLowerCase().replace('saratoga', 'Saratoga');
};
const now = ct().getMonth();
$$('[name="month"]')[now].checked = true; setMonth(now);
$('.months').addEventListener('change', ev => setMonth(Number(ev.target.value)));
})();
