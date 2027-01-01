/* McLellan Tree Service: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Emergency' ? 'For an emergency, call (860) 678-9072 rather than waiting for us. If a tree is touching a wire, call the power company or 911 first.' : 'Next, we would call you between 6:30 am and 3:30 pm on a weekday to confirm the visit.',
  quick: ['A tree came down', 'How much mulch do I need?', 'Do you clear land?', 'Are you open Saturday?'],
  hello: "Is it a tree, a lot or some mulch?",
  fallback: "I don't have that answer here. Call (860) 678-9072, Monday to Friday, 6:30 am to 3:30 pm, or leave your number.",
  askNumber: 'Leave your name and number and we can call you back.',
  afterChat: 'Someone would call you back on a weekday between 6:30 am and 3:30 pm.',
  townYes: 'We work in Bristol, Farmington, Avon and the surrounding area. Call (860) 678-9072 to confirm a visit in %.',
  towns: ['Bristol', 'Farmington', 'Avon', 'Burlington', 'Plainville', 'Southington', 'Plymouth', 'Wolcott'],
  replies: [
    ['wire|power line|electric', 'Stay well away from it and call the power company or 911 first. Then call us at (860) 678-9072.'],
    ['fell|fallen|came down|storm|emergency|urgent', 'Call (860) 678-9072. We do emergency tree removal. Keep everyone away from the tree for now.'],
    ['mulch|cubic|yards', 'Yes, we supply mulch. Use the calculator on this page to work out the yards, then call (860) 678-9072 for the price and types.'],
    ['land|lot|clear', 'Yes, we clear land, big lots and small ones. Book a visit and we can look at it and quote it.'],
    ['stump|grind', 'We grind stumps and remove them.'],
    ['cabl|split', 'We do tree cabling. Someone would need to look at the tree first, so book a visit.'],
    ['sick|health|pest|bug|disease|save', 'We do tree health care. Book a consultation and we can look at it with you.'],
    ['prun|trim|limb|branch', 'Yes, we trim and prune.'],
    ['price|cost|how much|quote|estimate', 'We quote up front after a no-obligation consultation. You can book a visit on this page.'],
    ['licen|insur|bond|regist|hic', 'Yes. We are insured and bonded, and our Connecticut registration is HIC.0602473.'],
    ['remov|cut down|take down|dead', 'We can take it down. Book a visit on this page and we can look at it.'],
    ['hour|open|saturday|sunday|weekend|when', 'Monday to Friday, 6:30 am to 3:30 pm. Saturday is by appointment only, and we are closed Sunday.'],
    ['town|area|serve', 'We cover Bristol, Farmington, Avon and the surrounding area. Which town are you in?'],
    ['where|address|located', 'We are at 131 Mine Road in Bristol.'],
    ['call|person|human|talk|phone', 'The number is (860) 678-9072, Monday to Friday, 6:30 am to 3:30 pm.']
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

/* ---------- Mulch calculator: length x width x inches / 324 = cubic yards ---------- */
const ml = $('#m-l'), mw = $('#m-w');
const yards = () => +ml.value * +mw.value * +$('[name="depth"]:checked').value / 324;
const pour = () => {
  const y = yards();
  $('#o-l').textContent = ml.value + ' feet'; $('#o-w').textContent = mw.value + ' feet';
  $('#yd').textContent = y.toFixed(1);
  $('#pile').style.transform = `scale(${Math.min(1.08, 0.3 + Math.cbrt(y) * 0.24)}, ${Math.min(1.5, 0.3 + Math.cbrt(y) * 0.28)})`;
};
$('.mf').addEventListener('input', pour);
pour();
$('#use-m').addEventListener('click', () => {
  $('#bk-mulch').value = `About ${yards().toFixed(1)} cubic yards (${ml.value} by ${mw.value} feet, ${$('[name="depth"]:checked').value} inches deep)`;
});
form.addEventListener('change', () => { if (picked('service') !== 'Mulch') $('#bk-mulch').value = ''; });
document.addEventListener('book:reset', () => { $('#bk-mulch').value = ''; });
})();
