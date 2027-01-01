/* Arnold Company, Inc.: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Leaking now' ? 'With water coming in, please call (860) 651-1717 now. Put a bucket under it and stay off the roof.' : 'Next, we would call to set a time to look at the roof and give you a free estimate.',
  quick: ['My roof is leaking', 'Do you do flat roofs?', 'Can you work on an old house?', 'How do I get an estimate?'],
  hello: "What's happening with your roof?",
  fallback: "I don't have that answer here. Kris and Jake do, at (860) 651-1717. You can also leave your number.",
  askNumber: 'Leave your name and number and we can call you back.',
  afterChat: 'Someone from Arnold Company would call you back.',
  townYes: 'We are based in Simsbury. Call (860) 651-1717 to confirm a visit in %.',
  towns: ['Simsbury', 'Avon', 'Hartford', 'Canton', 'Granby', 'Farmington', 'Bloomfield'],
  replies: [
    ['leak|drip|water com|emergency|storm', 'Call (860) 651-1717. Until someone can look at it, put a bucket under the drip and stay off the roof.'],
    ['ice dam|vent|attic', 'Venting is often part of an ice dam problem. We look at it along with the roof.'],
    ['flat|rubber|epdm|pond', 'Yes. We install EPDM rubber roofs, and tapered insulation that directs water off so it does not pond.'],
    ['old|historic|steep|dormer|slate|cedar', 'Yes. We have worked on historic restorations and Newport mansions, and we install cedar shakes and composite slate.'],
    ['copper', 'Yes, we do detailed copper work.'],
    ['gutter', 'We install seamless aluminum gutters and leaders in a wide array of colors.'],
    ['skylight', 'We replace skylights and install new ones.'],
    ['price|cost|how much|quote|estimate', 'Estimates are free. Call (860) 651-1717 or send the request on this page.'],
    ['licen|insur|certif|regist', 'We are licensed, insured and certified. Ask for the paperwork when we come out.'],
    ['commercial|business|condo|complex', 'Yes, we do commercial roofs and large multi-residential complexes as well as houses.'],
    ['shingle|asphalt|new roof|replace|repair', 'We install architectural and designer shingles from the major manufacturers, and we do repairs too. About how old is the roof?'],
    ['hour|open|when|weekend', 'Call (860) 651-1717 to find a time. You can send a request on this page whenever you like.'],
    ['where|address|located', 'We are based in Simsbury.'],
    ['call|person|human|talk|phone', 'The office number is (860) 651-1717.']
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

/* ---------- Parts of the roof ---------- */
const PARTS = {"shingle": ["We carry and install a full line of architectural and designer shingles from all the major manufacturers.", "Asphalt shingle"], "cedar": ["Natural cedar shakes, or composite slate tiles, for houses that call for something more traditional.", "Cedar or slate"], "flat": ["EPDM rubber systems for homes and commercial buildings. Tapered insulation directs water off the roof so it doesn't pond.", "Flat or rubber"], "copper": ["Detailed copper work, for the places where a roof turns, meets a wall or needs to last.", "Copper work"], "sky": ["We replace old skylights or install new ones where a room needs light.", "Skylights"], "gutter": ["Seamless aluminum gutters and leaders, in a wide array of colors.", "Gutters"], "vent": ["Good venting helps protect a house from ice dams and extreme weather.", "Venting"]};
const show = key => {
  $$('.roof g[data-part]').forEach(g => g.classList.toggle('on', g.dataset.part === key));
  $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === key)));
  $('#pt').textContent = PARTS[key][0];
};
$$('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.show)));
$$('.roof g[data-part]').forEach(g => g.addEventListener('click', () => show(g.dataset.part)));
show('shingle');

/* ---------- Preferred day ---------- */
const dateIn = $('#bk-date'), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
dateIn.min = iso(new Date());
const setDay = () => { $('#bk-day').value = dateIn.value ? new Date(dateIn.value + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''; };
dateIn.addEventListener('change', setDay);
document.addEventListener('book:reset', setDay);
})();
