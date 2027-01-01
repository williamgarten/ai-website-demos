/* Sensible Home Products: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Just planning' ? 'No rush. The office would call to set a visit that suits you.' : 'Next, the office would call you on a weekday between 9 and 5 to confirm the visit.',
  quick: ['I need a new roof', 'How much is siding?', 'Do you offer financing?', 'Are you registered?'],
  hello: "Which part of the house are you thinking about?",
  fallback: "I don't have that answer here. The office will, at (860) 746-1886, Monday to Friday, 9 to 5. You can also leave your number.",
  askNumber: 'Leave your name and number and the office can call you back.',
  afterChat: 'The office would call you back Monday to Friday, 9 am to 5 pm.',
  townYes: 'We are based in Newington and work with Connecticut homeowners. Call (860) 746-1886 to confirm a visit in %.',
  towns: ['Newington', 'Hartford', 'Wethersfield', 'Rocky Hill', 'Berlin', 'New Britain', 'Farmington', 'Glastonbury', 'Southington'],
  replies: [
    ['leak|storm|tarp|water coming', 'If water is coming in, put a bucket under it, stay off the roof and call (860) 746-1886.'],
    ['financ|payment|afford|lender', 'Yes, financing is available. You can get pre-qualified in minutes and compare 17 lenders with no commitment.'],
    ['price|cost|how much|quote|estimate', 'It depends on the size of the house and the materials. Quotes are free, so pick the parts you want looked at in the quote form on this page.'],
    ['licen|insur|regist|hic', 'Yes. We are licensed and insured. Our Connecticut registration is CT HIC #0640232.'],
    ['warrant|guarantee', 'We offer lifetime warranties. Ask the office at (860) 746-1886 what is covered for your project.'],
    ['roof|shingle', 'We do full roof replacements. How old is the roof, and is it leaking now? You can ask for a free quote on this page.'],
    ['siding|vinyl', 'We replace siding, including vinyl. Try a few colors on the house at the top of this page, then ask for a free quote.'],
    ['window|door|garage', 'We install windows, entry doors and garage doors, alone or as part of a bigger project.'],
    ['gutter|deck|mason|stone|brick', 'Yes, we do gutter systems, decks and masonry too.'],
    ['color|sample', 'The colors on this page are for ideas. Choose from real samples before you order.'],
    ['hour|open|when|weekend', 'The office is open Monday to Friday, 9 am to 5 pm. You can send a request on this page at any time.'],
    ['where|address|located', 'We are at 95 Kitts Lane in Newington.'],
    ['call|person|human|talk|phone', 'Call (860) 746-1886, Monday to Friday, 9 am to 5 pm.']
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

/* ---------- Try colors on the house ---------- */
const house = $('.house'); let touched = false;
const paint = () => {
  const names = $$('#tryon input:checked').map(i => {
    house.style.setProperty('--' + i.name, i.dataset.c);
    $('#sw-' + i.name).textContent = i.value;
    return `${i.value} ${i.name}`;
  });
  if (touched) $('#bk-colors').value = names.join(', ');
};
$('#tryon').addEventListener('change', () => { touched = true; paint(); });
$('#tryon .btn').addEventListener('click', () => { touched = true; paint(); });
document.addEventListener('book:reset', () => { touched = false; $('#bk-colors').value = ''; });
paint();
})();
