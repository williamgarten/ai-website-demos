/* P&P Auto Repair: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'First opening' ? 'Next, the shop would call you with the first opening. We are in Monday to Friday, 7:30 am to 5:30 pm.' : 'Next, the shop would call to confirm the drop-off. You get a written estimate before any work starts.',
  quick: ['Check engine light is on', 'My brakes are squealing', 'Do you give written estimates?', 'Are you open Saturday?'],
  hello: "What is the car doing?",
  fallback: "I don't have that answer here. The shop will, at (860) 646-5036, Monday to Friday, 7:30 to 5:30. You can also leave your number.",
  askNumber: 'Leave your name and number and the shop can call you back.',
  afterChat: "The shop would call you back during open hours. If the car isn't safe to drive, leave it parked.",
  townYes: 'We serve Hartford County from 174 West Center St. in Manchester, so bring it over from %.',
  towns: ['Manchester', 'Vernon', 'Bolton', 'East Hartford', 'South Windsor', 'Glastonbury', 'Hartford'],
  replies: [
    ['smoke|\\bfire\\b|crash|accident', 'Pull over somewhere safe, turn the engine off and get everyone away from the car. Call 911 if anyone is in danger.'],
    ['flash', 'If the check engine light is flashing, stop driving as soon as it is safe and call (860) 646-5036.'],
    ['overheat|temperature|steam|coolant', 'Pull over and turn the engine off. Do not open the radiator cap while it is hot. Then call (860) 646-5036.'],
    ['oil (light|pressure)', 'Stop the engine as soon as it is safe. Running without oil pressure can ruin it. Call (860) 646-5036 before you drive again.'],
    ['brake', 'Squealing often means worn pads. Grinding, a soft pedal or a brake light that stays on means stop driving it. Call (860) 646-5036, or book brakes on this page.'],
    ['estimate|price|cost|how much|quote', 'Yes, every job starts with a written estimate showing the work and the price.'],
    ['saturday|sunday|weekend|hour|open|close|when', 'We are open Monday to Friday, 7:30 am to 5:30 pm, and closed on weekends. You can send a repair request on this page any time.'],
    ['warrant|guarantee', 'Repairs come with a warranty on parts and labor. The terms depend on the work, and we explain them with your estimate.'],
    ['emission', 'We are a state-certified emissions repair facility. Bring your test report.'],
    ['check engine|engine light|light', 'If the light is steady and the car feels normal, book a diagnosis soon. If it is flashing, stop driving and call (860) 646-5036.'],
    ['oil', 'We do oil changes, and they can often be done while you wait.'],
    ['battery|start|dead', 'It could be the battery, the alternator or the starter. Call (860) 646-5036 and describe what happens when you turn the key.'],
    ['how long|wait', 'Simple maintenance can often be done while you wait. Bigger repairs might take a day or two.'],
    ['ase|certif', 'Yes, our technicians are ASE-certified.'],
    ['make|model|foreign|import|domestic', 'We work on all makes and models, foreign and domestic.'],
    ['transmission|suspension|tune|noise|shak|vibrat|engine', 'We can find that. Choose "Diagnosis" in the repair request and tell us when it happens.'],
    ['where|address|located|direction', 'We are at 174 West Center St., Manchester, CT 06040.'],
    ['call|person|human|talk|phone', 'Call (860) 646-5036, Monday to Friday, 7:30 am to 5:30 pm.']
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

/* ---------- Dashboard lights ---------- */
const LIGHTS = {
  engine: ['Steady: book it soon. Flashing: stop.', 'A steady light can usually be driven in for a diagnosis. If it flashes or the car shakes, stop driving and call us.', 'Diagnosis', 0],
  oil: ['Stop the engine when it is safe', 'Low oil pressure can ruin an engine quickly. Park it and call (860) 646-5036 before driving again.', 'Engine', 1],
  temp: ['Pull over and let it cool', 'Turn the engine off and leave the radiator cap alone while it is hot. Then call (860) 646-5036.', 'Engine', 1],
  battery: ['It may not start next time', 'The battery may not be charging. Turn off what you do not need and come straight in, or call us.', 'Battery or electrical', 0],
  brake: ['Check the parking brake first', 'If the light stays on with the brake released, or the pedal feels soft, do not drive it. Call (860) 646-5036.', 'Brakes', 1],
  noise: ['Tell us when it happens', 'Cold or warm, turning or braking, fast or slow. Those details help us find it.', 'Diagnosis', 0]
};
const lamps = $$('[data-light]'), goLight = $('#tell-go');
lamps.forEach(b => b.addEventListener('click', () => {
  lamps.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const [h, p, service, stop] = LIGHTS[b.dataset.light];
  $('#tell-h').textContent = h; $('#tell-h').classList.toggle('stop', !!stop);
  $('#tell-p').textContent = p; goLight.dataset.pick = 'service=' + service;
}));
goLight.addEventListener('click', () => {
  const on = lamps.find(x => x.getAttribute('aria-pressed') === 'true');
  /* runs before the shared handler fills the service, so a reset cannot clear it */
  setTimeout(() => { $('#bk-light').value = on ? on.textContent.trim() : ''; });
});
document.addEventListener('book:reset', () => { $('#bk-light').value = ''; });
})();
