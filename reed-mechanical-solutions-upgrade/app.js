/* Reed Mechanical Solutions: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  beforeSubmit: () => { if (at < steps.length - 1) { forward(); return false; } return true; },
  after: w => w === 'System is down now' ? 'If the system is down now, please call (860) 637-7641 too. Our line is listed as open 24 hours a day.' : 'Next, we would call you back to confirm the time and talk through the price.',
  quick: ['No heat', 'AC is not cooling', 'Are you open now?', 'I need a new system'],
  hello: "Is it heating or cooling today?",
  fallback: "I don't have that answer here. Call (860) 637-7641 and we can help, or leave your number.",
  askNumber: 'Leave your name and number and we can call you back.',
  afterChat: 'We would call you back. If the system is down, call (860) 637-7641 now.',
  townYes: 'We are based in Plainville. Call (860) 637-7641 to check a visit in %.',
  towns: ['Plainville', 'Bristol', 'Farmington', 'New Britain', 'Southington', 'Burlington', 'Hartford'],
  replies: [
    ['gas (smell|leak)|smell.*gas|carbon monoxide|\\bco\\b|smoke|\\bfire\\b', 'Leave the building now and call 911 from outside. Do not touch any switches. Call us once everyone is safe.'],
    ['no heat|heat.*(out|not)|furnace.*(out|off|not)|cold|freez', 'Check that the thermostat is on heat, the breaker and furnace switch are on, and the filter is clean. Still cold? Call (860) 637-7641.'],
    ['not cool|no (a/?c|air)|warm air|too hot|\\bhot\\b', 'Check the filter and make sure nothing is blocking the outdoor unit. If you see ice on the lines, turn cooling off and call (860) 637-7641.'],
    ['new system|replace|install|design|quote|price|cost|how much', 'We design and install systems for the space you have. Book a "New system" visit on this page, or call (860) 637-7641 to talk about price.'],
    ['duct', 'Yes, we clean AC ducts. Choose "Duct cleaning" in the booking form.'],
    ['maint|tune|service|filter', 'Yearly service is a good rule: cooling in spring, heating in fall. Choose "Maintenance" in the booking form.'],
    ['hour|open|late|night|weekend|emergenc', 'Our listed hours are 24 hours a day, Monday to Sunday. Call (860) 637-7641.'],
    ['licen|insur', 'Yes. Connecticut License #S1-0404411.'],
    ['commercial|business|office|store|building', 'Yes, we do commercial AC, heating service and furnace repair. Call (860) 637-7641 for anything urgent.'],
    ['where|address|located', 'We are at 25 Duval Ln in Plainville.'],
    ['heat|furnace|a/?c\\b|air', 'We repair, service and replace both heating and AC. Is it running now, or completely out?'],
    ['call|person|human|talk|phone', 'Call (860) 637-7641 and talk with us.']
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

/* ---------- Three-step form ---------- */
const steps = $$('.step', form); let at = 0;
function show(i, focus) {
  at = i;
  steps.forEach((s, k) => { s.hidden = k !== i; });
  $$('.prog li').forEach((li, k) => { li.classList.toggle('past', k < i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('[data-back]').hidden = i === 0;
  $('[data-next]').hidden = i === steps.length - 1;
  $('[data-send]').hidden = i !== steps.length - 1;
  if (focus) ($('input:checked', steps[i]) || $('input', steps[i])).focus({ preventScroll: true });
}
function forward() { if (checkGroups(steps[at])) show(at + 1, true); }
$('[data-next]').addEventListener('click', forward);
$('[data-back]').addEventListener('click', () => show(at - 1, true));
document.addEventListener('book:reset', () => { show(0); $('#bk-temp').value = ''; });
document.addEventListener('click', ev => {
  const a = ev.target.closest('[data-pick]'); if (!a) return;
  show(0);
  if (a.dataset.where) $(`[name=place][value="${a.dataset.where}"]`, form).checked = true;
  if (a.id === 'temp-go') $('#bk-temp').value = `Reads ${temp.value}°`;
});
/* ---------- Thermostat ---------- */
const temp = $('#temp'), go = $('#temp-go');
const BANDS = [
  [58, 'Too cold', '#8fd0f5', 'That is cold enough to worry about the pipes. If the heat is out, call (860) 637-7641 now.', 'Heating repair', 'Book heating repair'],
  [65, 'Chilly', '#8fd0f5', 'If the thermostat is set higher than this, the heat is falling behind.', 'Heating service', 'Book heating service'],
  [75, 'Comfortable', '#cfd3da', 'Right where it should be. A good time for regular maintenance.', 'Maintenance', 'Book maintenance'],
  [90, 'Too hot', '#ff9a8a', 'If the AC is running and it still feels like this, it needs a look.', 'AC repair', 'Book AC repair']
];
const readTemp = () => {
  const v = Number(temp.value), b = BANDS.find(x => v <= x[0]);
  $('#deg').textContent = v + '°'; temp.setAttribute('aria-valuetext', `${v} degrees, ${b[1].toLowerCase()}`);
  $('#mode').textContent = b[1]; $('.read').style.setProperty('--heat', b[2]);
  if ($('#temp-say').textContent !== b[3]) $('#temp-say').textContent = b[3];
  go.textContent = b[5]; go.dataset.pick = 'service=' + b[4];
  $$('#ticks path').forEach(p => { const t = Number(p.dataset.t); p.style.stroke = t > v ? '' : t <= 65 ? '#2aa3e6' : t <= 75 ? '#f0f2f5' : '#EA1E25'; });
};
temp.addEventListener('input', readTemp); readTemp();
})();
