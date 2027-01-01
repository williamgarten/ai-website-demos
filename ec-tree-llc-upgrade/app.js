/* E.C. Tree LLC: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Emergency' ? 'For an emergency, please call (203) 272-4485 now instead of waiting. Keep people and pets well back from the tree.' : 'Next, we would call to set a time to look at the job. You would get the price in writing, with no deposit.',
  quick: ['A storm took a tree down', 'Do I pay a deposit?', 'Can you grind a stump?', 'How do you protect the yard?'],
  hello: "What needs cutting, pruning or grinding?",
  fallback: "I don't have that answer here. Call us at (203) 272-4485 or email info@ectreellcct.com, or leave your number.",
  askNumber: 'Leave your name and number and we can call you back.',
  afterChat: 'Someone from E.C. Tree would call you back.',
  townYes: 'Yes, we work in %. Estimates are free and in writing.',
  towns: ['Cheshire', 'Southington', 'Wallingford', 'Prospect', 'Wolcott', 'New Haven'],
  replies: [
    ['wire|power line|electric', 'Stay well away from it and call the power company or 911 first. Then call us at (203) 272-4485.'],
    ['storm|emergency|fell|fallen|urgent|on my (house|roof|car)', 'Call (203) 272-4485 now. We offer same-day emergency response. Keep everyone back from the tree until we get there.'],
    ['deposit|contract', 'No deposit. We send a contract for you to sign before the crew arrives.'],
    ['pay|credit|check|card', 'We take checks and credit cards.'],
    ['protect|lawn|damage|mess|wreck', 'Crews lay protective material over sensitive areas when needed, and they clean up after themselves.'],
    ['price|cost|how much|quote|estimate', 'Estimates are free and in writing, with appointments six days a week. You can ask for one on this page.'],
    ['licen|insur|regist|hic|arborist', 'Yes. We are licensed and insured with a licensed arborist on staff. Our Connecticut registration is HIC 0581892.'],
    ['stump|grind', 'Yes. We grind the stump and back-fill the hole.'],
    ['prun|trim|hedge|shrub', 'We prune trees, shrubs and hedges. Limbs near a roof or chimney are worth looking at soon.'],
    ['brush|chip|debris|branches', 'We can haul brush away or chip it in place, even if you did the cutting.'],
    ['ready|prepare|before you', 'Please pick up animal waste, mark sprinkler heads, and show us your septic system if you have one.'],
    ['remov|cut down|take down|dead', 'We can take it down. Our licensed arborist looks at every job first. Ask for a free estimate on this page.'],
    ['hour|open|saturday|weekend|when', 'We offer estimate appointments six days a week. Call (203) 272-4485 to check a time.'],
    ['town|area|serve', 'We cover Cheshire, Southington, Wallingford, Prospect, Wolcott and greater New Haven County. Which town are you in?'],
    ['where|address|located', 'We are at 1005 Amherst Pl in Cheshire.'],
    ['call|person|human|talk|phone', 'The number is (203) 272-4485.']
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

/* ---------- Before the crew arrives ---------- */
const plist = $('#plist');
const prepped = () => {
  const on = $$('input:checked', plist).map(i => i.value);
  $('#pmsg').textContent = on.length === 3 ? "3 of 3 done. You're ready for us." : `${on.length} of 3 done`;
  $('#bk-prep').value = on.join(', ');
};
plist.addEventListener('change', prepped);
document.addEventListener('book:reset', prepped);
})();
