/* Chiarillo's Heating and Cooling: booking, chat and page features.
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
 "after": "Next, the office would call between 8 am and 4 pm to confirm your visit.",
 "afterUrgent": "Do not wait for a call back. Call (860) 585-8139 now. Emergency service runs 24 hours.",
 "quick": [
  "I have no heat",
  "A/C not cooling",
  "What does membership cost?",
  "Do you come to my town?"
 ],
 "hello": "Is it heating, cooling or plumbing today?",
 "fallback": "I can't answer that here. Call (860) 585-8139, or leave your number for the office.",
 "askNumber": "Leave your name and number and the office can call you back.",
 "afterChat": "The office would call between 8 am and 4 pm. If it is an emergency, call (860) 585-8139 at any hour.",
 "townYes": "Yes, % is in our service area. You can ask for a visit on this page.",
 "towns": [
  "Avon",
  "Berlin",
  "Bristol",
  "Burlington",
  "Canton",
  "Cheshire",
  "Collinsville",
  "Farmington",
  "Harwinton",
  "Kensington",
  "Meriden",
  "New Britain",
  "New Hartford",
  "Newington",
  "Plainville",
  "Simsbury",
  "Southington",
  "Terryville",
  "Thomaston",
  "Unionville",
  "Watertown",
  "West Hartford",
  "Wethersfield",
  "Wolcott"
 ],
 "replies": [
  [
   "smell gas|gas smell|gas leak|carbon|\\bco\\b",
   "Leave the house now. Call 911 or your gas company from outside. Call us at (860) 585-8139 once everyone is safe."
  ],
  [
   "member|plan|maint|tune",
   "Memberships start at $18 a month for a gas furnace, boiler or A/C system, plus tax. An oil system is $20. Use the membership builder on this page to add yours up."
  ],
  [
   "no heat|heat.*(out|not|won)|cold|furnace|boiler|burner",
   "Check the thermostat, the emergency switch and the breaker. If it still will not run, call (860) 585-8139. We have 24-hour emergency service."
  ],
  [
   "a/?c\\b|cool|air cond|ductless",
   "Check the filter and the breaker. If ice has formed, turn the cooling off and let it melt. Then ask for a visit on this page or call (860) 585-8139."
  ],
  [
   "water heater|hot water|on.?demand|tankless",
   "We install gas, oil, electric and on-demand water heaters, and some can tie into your boiler."
  ],
  [
   "leak|pipe|toilet|faucet|plumb|bath|sink",
   "We do plumbing too. If water is running, shut off the main first. For an emergency, call (860) 585-8139 at any hour."
  ],
  [
   "oil|tank",
   "We work on oil systems and oil tanks. Ask for a visit on this page."
  ],
  [
   "financ|payment|rebate|energize",
   "Financing is available, with options through Energize CT and local partners. The office can explain the details."
  ],
  [
   "town|area|serve|come to",
   "We cover 24 towns and villages around Bristol. Type your town and I will check."
  ],
  [
   "price|cost|how much|quote",
   "Call (860) 585-8139 and we will be happy to get you a quote."
  ],
  [
   "hour|open|when|night|weekend|saturday|sunday|emergency|holiday",
   "The office is open 8 am to 4 pm. Emergency service runs 24 hours, including nights, weekends and holidays."
  ],
  [
   "call|phone|person|human|talk",
   "Call (860) 585-8139. The emergency line runs 24 hours."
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

/* ---------- Day and night strip ---------- */
(() => {
  const d = ct(), h = d.getHours() + d.getMinutes() / 60, week = d.getDay() > 0 && d.getDay() < 6;
  const m = $('#mark'); m.style.left = h / 24 * 100 + '%'; m.style.display = 'block';
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  $('#now-t').textContent = `It's ${time} in Bristol. ` + (week && h >= 8 && h < 16 ? 'The office is on its regular hours.' : 'For an emergency, call (860) 585-8139.');
})();
/* ---------- Membership builder ---------- */
const money = n => '$' + n.toFixed(2);
const tally = () => {
  let sum = 0; const list = [];
  $$('.ln').forEach(l => {
    const n = Number($('output', l).textContent), a = Number(l.dataset.a), b = Number(l.dataset.b);
    if (n) { sum += a + (n - 1) * b; list.push(`${n} x ${$('p', l).textContent.replace(', as an add-on', '')}`); }
    $('[data-d="-1"]', l).disabled = n === 0;
  });
  const main = ['oil', 'gas', 'ac', 'od'].some(k => $(`.ln[data-k="${k}"] output`).textContent !== '0');
  $('#tot').textContent = money(sum);
  $('#tax').textContent = !sum ? 'Add your equipment to see the price.' : main ? `About ${money(sum * 1.0635)} with 6.35% Connecticut sales tax. The office confirms the final price.` : 'Add-ons go with a main system, so add one above too.';
  $('#join').dataset.note = list.length ? `Membership for ${list.join(', ')}. Estimated ${money(sum)} a month plus tax.` : "I'd like to hear about the Family Membership Program.";
};
$('.calcbox').addEventListener('click', ev => {
  const b = ev.target.closest('[data-d]'); if (!b) return;
  const o = $('output', b.closest('.ln'));
  o.textContent = Math.min(9, Math.max(0, Number(o.textContent) + Number(b.dataset.d))); tally();
});
$('.ln[data-k="oil"] output').textContent = '1'; tally();
})();
