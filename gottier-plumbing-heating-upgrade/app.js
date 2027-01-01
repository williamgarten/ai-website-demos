/* Gottier Plumbing & Heating: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: () => 'Next, the office would call to confirm the day. Office hours are Monday to Friday, 7:30 am to 4 pm.',
  quick: ['I have a leak', 'No heat', 'Water heater trouble', 'What are your hours?'],
  hello: "What's going on at the house?",
  fallback: "I don't have that answer here. The office will, at (860) 875-0719, Monday to Friday, 7:30 to 4. You can also leave your number.",
  askNumber: 'Leave your name and number and the office can call you back.',
  afterChat: 'The office would call you back. If it is an emergency, call (860) 875-0719 now.',
  townYes: 'Yes, % is one of our ten towns. Pick a day on this page, or call (860) 875-0719.',
  towns: ["Bolton", "Ellington", "Enfield", "Manchester", "Somers", "South Windsor", "Stafford", "Tolland", "Vernon", "Willington"],
  replies: [
    ['gas (smell|leak)|smell.*gas|carbon monoxide|\\bco\\b|smoke', 'Leave the house now and call 911 from outside. Do not touch any switches. Call us once everyone is safe.'],
    ['burst|flood|leak|emergenc', 'Close the main water valve first, and turn the boiler off if a heating pipe burst. Then call (860) 875-0719. We offer emergency plumbing and heating service.'],
    ['no heat|heat.*(out|off|not)|boiler.*(out|off|not)|cold', 'Check the thermostat, the emergency switch by the boiler and your fuel level. Still cold? Call (860) 875-0719.'],
    ['tankless', 'We install and repair tankless water heaters. We check your gas line and venting first. Want to pick a day for a visit?'],
    ['hot water|water heater', 'We repair and replace water heaters. If the tank itself is leaking, turn off its water supply and call (860) 875-0719. Otherwise, pick a day on this page.'],
    ['well|pump', 'Yes, we install and service well tanks. Tell the office what the pressure is doing at (860) 875-0719.'],
    ['oil tank|oil', 'We install oil tanks and work on the heating systems they feed.'],
    ['gas', 'We install gas piping. Choose "Gas piping" when you pick a day.'],
    ['diamond|member|club', 'Diamond Club is our membership program. The office can explain the current terms at (860) 875-0719.'],
    ['price|cost|how much|quote|rate', 'We aim for affordable rates, and the price depends on the job. Call (860) 875-0719 and describe it.'],
    ['hour|open|late|weekend|when', 'The office is open Monday to Friday, 7:30 am to 4 pm. For an emergency, call (860) 875-0719.'],
    ['how long|since|family|owner', 'The family has been serving homeowners since 1954.'],
    ['kitchen|bath|toilet|sink|faucet|laundry|basement|plumb', 'Yes, we handle that. Pick a morning or afternoon on this page and the office will call to confirm.'],
    ['heat|boiler|furnace', 'We install and repair heating systems and boilers. Is it running now, or completely out?'],
    ['area|serve|towns|where', 'We cover Vernon and nine nearby towns in and around Tolland County. Which town are you in?'],
    ['call|person|human|talk|phone', 'Call (860) 875-0719 and talk with the office.']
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

/* ---------- Booking form ---------- */
const form = $('#book-form'), done = $('#book-done');
const valueOf = box => box.matches('input,select,textarea') ? box.value.trim() : $$('input:checked', box).map(i => i.value).join(', ');
const picked = name => $$(`[name="${name}"]:checked`, form).map(i => i.value).join(', ');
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
const changed = () => document.dispatchEvent(new CustomEvent('book:change'));
form.addEventListener('change', ev => {
  const g = ev.target.closest('[data-req]');
  if (g) $('.err', g).textContent = '';
  changed();
});
form.addEventListener('input', changed);
form.addEventListener('submit', ev => {
  ev.preventDefault();
  if (SITE.beforeSubmit && !SITE.beforeSubmit()) return;
  if (!checkGroups(form) || !checkPerson(form)) return;
  const who = form.elements.name.value.trim();
  const rows = $$('[data-row]', form).map(b => [b.dataset.row, valueOf(b)]).filter(r => r[1]);
  rows.push(['Name', who], ['Phone', pretty(form.elements.phone.value)]);
  $('dl', done).replaceChildren(...rows.map(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));
  $('[data-who]', done).textContent = who.split(/\s+/)[0];
  $('.next', done).textContent = SITE.after(picked('when'));
  form.hidden = true; done.hidden = false;
  done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'center' });
});
$('[data-again]', done).addEventListener('click', () => {
  form.reset(); $$('.err', form).forEach(e => { e.textContent = ''; });
  done.hidden = true; form.hidden = false; changed();
  document.dispatchEvent(new CustomEvent('book:reset'));
  $('input', form).focus();
});
/* Links such as data-pick="service=Brakes" land on the form with that choice made. */
document.addEventListener('click', ev => {
  const a = ev.target.closest('a[href="#book"]');
  if (!a) return;
  if (!done.hidden) { done.hidden = true; form.hidden = false; }
  if (!a.dataset.pick) return;
  const [name, value] = a.dataset.pick.split('=');
  const hit = $$(`[name="${name}"]`, form).find(i => i.value === value);
  if (hit) { hit.checked = true; hit.dispatchEvent(new Event('change', { bubbles: true })); }
});

/* ---------- Chat with us ---------- */
const chat = $('#chat'), log = $('#log'), quick = $('#quick'), cap = $('#cap'), ask = $('#ask'), askIn = $('#ask-in');
const heard = []; let left = false;
const say = (who, text) => { log.append(el('p', 'msg ' + who, text)); log.scrollTop = log.scrollHeight; };
const answer = text => {
  const rule = SITE.replies.find(r => new RegExp(r[0], 'i').test(text));
  const town = SITE.towns.find(t => text.toLowerCase().includes(t.toLowerCase()));
  if (rule && !(town && /\b(area|serve|cover|come|towns?|work in)\b/i.test(text))) return rule[1];
  return town ? SITE.townYes.replace('%', town) : SITE.fallback;
};
const offerCap = () => { if (!left && cap.hidden) { cap.hidden = false; log.scrollTop = log.scrollHeight; } };
const hear = text => {
  say('you', text); heard.push(text); say('us', SiteConsent.answer(text, answer(text)));
  const m = text.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  if (m) cap.elements.phone.value = pretty(m[0]);
  if ((m || heard.length === 2) && !left && cap.hidden) { say('us', SITE.askNumber); offerCap(); }
};
const chip = (label, fn) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', fn); quick.append(b); };
SITE.quick.forEach(q => chip(q, () => hear(q)));
chip('Have someone call me', () => {
  if (left) { say('us', 'We have your number in this chat already.'); return; }
  say('us', SITE.askNumber); offerCap(); cap.elements.name.focus();
});
$$('[data-chat]').forEach(b => b.addEventListener('click', () => {
  if (!log.children.length) say('us', SiteConsent.greet(SITE.hello));
  chat.showModal();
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

/* ---------- Put real dates on the next five working days ---------- */
const day = new Date(); day.setHours(12, 0, 0, 0);
$$('[data-day]').forEach(b => {
  do { day.setDate(day.getDate() + 1); } while (day.getDay() === 0 || day.getDay() === 6);
  const long = day.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  b.textContent = day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  $$('input', b.parentElement).forEach(i => { i.value = `${long}, ${i.dataset.part.toLowerCase()}`; i.defaultChecked = false; $('.vh', i.parentElement).textContent = long + ' '; });
});
})();
