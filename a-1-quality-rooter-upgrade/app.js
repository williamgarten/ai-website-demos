/* A-1 Quality Rooter: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Today if possible' ? 'For a backup today, please call (203) 235-8504 as well. A call is faster than any form.' : 'Next, the office would call you back to confirm the day, the time and the price.',
  quick: ['My drain is clogged', 'Every drain is backing up', 'What is hydro jetting?', 'Do you come to my town?'],
  hello: "What is the drain doing?",
  fallback: "I don't have that answer here, but the office will at (203) 235-8504. You can also leave your number for a call back.",
  askNumber: 'Leave your name and number and the office can call you back.',
  afterChat: 'The office would call you back. If water is coming up now, call (203) 235-8504.',
  townYes: 'Yes, % is on our list. Call (203) 235-8504, or book a visit on this page.',
  towns: ["Berlin", "Bristol", "Cheshire", "Cromwell", "Durham", "Hamden", "Meriden", "Middlefield", "Middletown", "New Britain", "Newington", "North Haven", "Plainville", "Portland", "Southington", "Wallingford", "Waterbury", "Wethersfield", "Wolcott"],
  replies: [
    ['gas (smell|leak)|smell.*gas|carbon monoxide', 'If you smell gas, leave the house and call 911 from outside before doing anything else.'],
    ['every drain|all (the )?drain|whole house|main|sewer|backing up|backup|overflow', 'When several drains back up together it is often the main line. Stop running water in the house and call (203) 235-8504.'],
    ['jet', 'Hydro jetting uses high-pressure water to clean grease and buildup off the inside of the pipe. It suits lines that keep clogging.'],
    ['septic|tank', 'We do camera inspections for septic tanks, and we clean the lines that lead to them. For anything else about your tank, ask the office at (203) 235-8504.'],
    ['camera|inspect|look inside', 'We can send a camera down the line to find the trouble before anyone digs. Pick "Camera inspection" in the booking form.'],
    ['dig|excavat|broken|collapsed|root', 'We handle excavating, drain line repair and broken water pipes. Call (203) 235-8504 to describe what you are seeing.'],
    ['price|cost|how much|quote|charge', 'The price depends on the line and the access, so please call (203) 235-8504 and describe the problem.'],
    ['hour|open|late|night|weekend|emergenc', 'Call (203) 235-8504 and ask about the soonest opening. We list emergency plumbing among our services.'],
    ['clog|slow|sink|tub|shower|toilet|drain', 'Is it one fixture or several? One slow drain is usually a clog in that pipe. Book drain cleaning on this page, or call (203) 235-8504.'],
    ['my town|area|serve|where|towns', 'We work in nineteen Central Connecticut towns around Meriden, Middletown and New Britain. Which town are you in?'],
    ['how long|since|family|owner', 'We are family-owned and have been at this since 1981.'],
    ['call|person|human|talk|phone', 'Call (203) 235-8504 in Meriden, (860) 346-4155 in Middletown or (860) 223-1197 in New Britain.']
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

/* ---------- Cutaway: pick the trouble spot ---------- */
const SPOT = {
  'One sink or tub': ['Probably a clog in that one branch pipe. Start with drain cleaning.', 'Drain cleaning', 113, 246],
  'A toilet': ['Could be the toilet or the pipe right below it. If other drains gurgle too, choose every drain.', 'Drain cleaning', 243, 256],
  'Every drain in the house': ['That points to the main line. Stop running water and call (203) 235-8504.', 'Main sewer line', 200, 295],
  'Outside or at the septic tank': ['A camera can show whether the line or the tank is the trouble before anyone digs.', 'Camera inspection', 386, 307]
};
$$('input[name=spot]').forEach(i => i.addEventListener('change', () => {
  const [text, service, x, y] = SPOT[i.value];
  $('#spot-say').textContent = text + ' ';
  const a = el('a', '', 'Book this visit'); a.href = '#book'; $('#spot-say').append(a);
  $$('.pipe').forEach(p => p.classList.toggle('on', p.dataset.seg === i.value));
  const c = $('#clog'); c.removeAttribute('hidden'); c.setAttribute('transform', `translate(${x} ${y})`);
  $('#bk-spot').value = i.value;
  const r = $$('[name=service]', form).find(n => n.value === service);
  r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
}));
document.addEventListener('book:reset', () => {
  $('#bk-spot').value = ''; $('#clog').setAttribute('hidden', '');
  $$('input[name=spot]').forEach(i => { i.checked = false; }); $$('.pipe').forEach(p => p.classList.remove('on'));
  $('#spot-say').textContent = 'Pick a spot to see which pipe is the likely trouble.';
});
})();
