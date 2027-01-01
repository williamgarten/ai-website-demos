/* B&M Tree Service: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Dangerous now' ? 'Please don\'t wait for a call back. Ring the 24/7 emergency line at 860-331-3177, and keep people and pets away from the tree.' : 'Next, the office would call you to confirm the day and time.',
  quick: ['A tree fell', 'Can you just grind a stump?', 'Do you come to my town?', 'When are you open?'],
  hello: "What's going on with your tree?",
  fallback: "I don't have that answer here. The office will, at (860) 673-2564, or you can leave your number.",
  askNumber: 'Leave your name and number and the office can call you back.',
  afterChat: 'The office would call you back Monday to Friday, 8 am to 4:30 pm, or Saturday until noon.',
  townYes: 'Yes, % is on our list. You can pick a day for a free estimate on this page.',
  towns: ["West Hartford", "Farmington", "Hartford", "Simsbury", "Wethersfield", "Rocky Hill", "Canton", "Berlin", "Bristol", "Avon", "Glastonbury", "New Britain", "Southington", "Windsor", "Bloomfield", "Newington", "Plainville", "Burlington"],
  replies: [
    ['wire|power line|electric', 'Stay well away from it and call the power company or 911 first. Then ring our emergency line, 860-331-3177.'],
    ['fell|fallen|storm|emergency|urgent|on my (house|roof|car)|danger', 'Keep everyone clear of it and call our emergency line, 860-331-3177. It is open 24/7.'],
    ['stump|grind', 'We grind stumps as part of a full-service tree removal, not as a separate job.'],
    ['price|cost|how much|quote|estimate', 'It depends on size, location, access and how complicated the job is. Estimates are free, and you can pick a day on this page.'],
    ['licen|insur|regist|hic|arborist', 'Yes. We are fully insured, have a licensed arborist on staff, and our Connecticut registration is HIC.0652877.'],
    ['prun|trim|limb|branch', 'Yes, we prune and maintain trees, both for the health of the tree and the safety of what is under it.'],
    ['snow|ice|plow', 'We handle snow and ice for commercial properties. Call (860) 673-2564 to talk about your site.'],
    ['landscap|lawn|mow', 'We stick to trees. Our partner company, Year Round Landscaping, does landscaping.'],
    ['remov|cut down|take down|dead|dying|disease|lean', 'We can look at it and tell you whether it needs to come down. Pick a day for a free estimate on this page.'],
    ['hour|open|close|saturday|sunday|weekend', 'The office is open Monday to Friday, 8 am to 4:30 pm, and Saturday until noon. The emergency line, 860-331-3177, is open 24/7.'],
    ['town|area|serve|come to', 'We cover West Hartford and Hartford County. Which town are you in?'],
    ['where|address|located', 'We are at 34 Custer Street in West Hartford.'],
    ['call|person|human|talk|phone', 'The office number is (860) 673-2564.']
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

/* ---------- Estimate days: the next six office days ---------- */
const days = $('#days');
for (let d = new Date(), n = 0; n < 6;) {
  d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (d.getDay() === 0) continue;
  const text = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const label = el('label', 'chip'), input = el('input');
  input.type = 'radio'; input.name = 'day'; input.value = text; input.dataset.dow = d.getDay();
  label.append(input, el('span', '', text)); days.append(label); n++;
}
const mornings = () => {
  const sat = $('input:checked', days)?.dataset.dow === '6';
  $$('[name="window"]', form).slice(2).forEach(i => { i.closest('.chip').hidden = sat; if (sat) i.checked = false; });
};
days.addEventListener('change', mornings);
document.addEventListener('book:change', mornings);

/* ---------- What do you see? ---------- */
const ticks = $('#ticks'), vd = $('#vd');
const seen = () => $$('input:checked', ticks).map(i => i.value);
ticks.addEventListener('change', () => {
  const v = seen();
  const risky = v.some(x => /storm|leans|big limbs/.test(x)), sick = v.some(x => /dead|diseased/.test(x));
  vd.textContent = !v.length ? 'Nothing ticked yet.'
    : risky ? 'Have this one looked at soon, and keep people out from under it until then. If it is about to come down, call 860-331-3177.'
    : sick ? 'It may need to come down, but not always. Our arborist can look at it and tell you which.'
    : 'Pruning might be enough. An estimate visit is the way to find out.';
});
$('#send-signs').addEventListener('click', () => { $('#bk-signs').value = seen().join(', '); });
document.addEventListener('book:reset', () => { $('#bk-signs').value = ''; });

/* ---------- Town list ---------- */
const townIn = $('#town-in'), townOut = $('#town-out'), rest = townOut.textContent;
townIn.addEventListener('input', () => {
  const q = townIn.value.trim().toLowerCase();
  const hits = $$('#town-l li').filter(li => { const on = q.length > 1 && li.textContent.toLowerCase().startsWith(q); li.classList.toggle('on', on); return on; });
  townOut.textContent = q.length < 2 ? rest : hits.length ? `Yes, we work in ${hits.map(h => h.textContent).join(' and ')}.` : 'Not on the list, but call (860) 673-2564. We take some jobs farther out.';
});
$('#town-f').addEventListener('submit', ev => ev.preventDefault());
})();
