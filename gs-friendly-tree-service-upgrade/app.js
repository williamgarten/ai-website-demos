/* G's Friendly Tree Service: booking form and chat preview.
   Everything runs in this tab. Nothing is sent. ../consent/consent.js supplies the consent wording and keeps demo requests in this browser. */
(() => {
'use strict';
const SITE = {
  after: w => w === 'Right away' ? "If it's urgent, don't wait on a note. Call me at (860) 874-3018, and keep everyone away from the tree." : "Next, I'd get back to you to set a time to come look.",
  quick: ['A tree fell in my yard', 'Do you grind stumps?', 'Can I text you?', 'How much does it cost?'],
  hello: "What's the tree doing?",
  fallback: "That one's better asked directly. Call or text (860) 874-3018, or leave your number here.",
  askNumber: "Leave your name and number and you'll get a call or text back.",
  afterChat: "You'd hear back from me.",
  townYes: 'We are based in Manchester. Call or text (860) 874-3018 to check on a visit in %.',
  towns: ['Manchester', 'Vernon', 'Bolton', 'East Hartford', 'South Windsor', 'Glastonbury', 'Coventry', 'Ellington', 'Tolland'],
  replies: [
    ['wire|power line|electric', 'Stay well away from it and call the power company or 911 first. Then call (860) 874-3018.'],
    ['fell|fallen|storm|emergency|urgent|on my (house|roof|car)', "Keep everyone away from it and call (860) 874-3018. Fallen trees are a big part of the work here."],
    ['text|sms', 'Yes, text (860) 874-3018.'],
    ['stump|grind|root', 'Yes. Stumps get ground down to the roots so your lawn can grow back.'],
    ['price|cost|how much|quote|estimate', 'It depends on the tree and where it is standing. Send the details on this page, or call or text (860) 874-3018.'],
    ['pine|hemlock|spruce|maple|cedar|oak', 'Yes, that is one we work on. Is it standing, leaning or already down?'],
    ['licen|insur|regist', 'Good thing to ask anyone who works on your trees. Call (860) 874-3018 for the details.'],
    ['remov|cut down|take down|dead|big|lean|small', 'Taking trees down is the main thing here, big or small. Send the details on this page for a look.'],
    ['prun|trim|maint|limb|branch', 'Yes, there is tree maintenance, too. It can head off hazards later on.'],
    ['equipment|truck|tools', 'Bucket trucks, chippers, chip trucks, stump grinders and a front end loader.'],
    ['hour|open|when|weekend', 'Call or text (860) 874-3018 to set a time.'],
    ['where|address|located', 'We are at 68 Woodside Street in Manchester.'],
    ['call|person|human|talk|phone', 'The number is (860) 874-3018, for calls or texts.']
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

/* ---------- Pick your tree ---------- */
const trees = $('#trees'), sp = $('#sp'), spRest = sp.textContent;
const SAY = { 'Pine': 'Pine it is.', 'Hemlock': 'Hemlock it is.', 'Spruce': 'Spruce it is.', 'Red maple': 'Red maple it is.', 'Cedar': 'Cedar it is.', 'Oak': 'Oak it is.' };
trees.addEventListener('change', ev => {
  $('#bk-tree').value = ev.target.value;
  sp.textContent = `${SAY[ev.target.value]} I've put that on your request.`;
});
document.addEventListener('book:reset', () => { $('#bk-tree').value = ''; $$('input', trees).forEach(i => { i.checked = false; }); sp.textContent = spRest; });

/* ---------- The note, written out as a text message ---------- */
new MutationObserver(() => {
  if (done.hidden) return;
  const f = form.elements, tree = $('#bk-tree').value, town = f['bk-town'].value.trim();
  const job = { 'Take a tree down': 'I need a tree taken down', 'Clean up a fallen tree': 'I have a fallen tree to clean up', 'Grind a stump': 'I have a stump to grind', 'Not sure, come look': "I'd like you to come look at a tree" }[picked('service')];
  const soon = { 'Right away': 'right away', 'This week': 'this week', 'Whenever you can': 'whenever you can' }[picked('when')];
  const slot = picked('sb_window') && `${picked('sb_day')}, ${picked('sb_window')}`;
  $('#bub').textContent = `Hi, it's ${f.name.value.trim()}. ${job}${tree ? ` (${tree.toLowerCase()})` : ''}${slot ? `. I picked ${slot.replace(/\.$/, '')}.` : `, ${soon}. ${picked('window')} are good.`}${town ? ` I'm at ${town}.` : ''} Please ${picked('contact_preference').toLowerCase()} me at ${pretty(f.phone.value)}.`.replace('Early evening are', 'Early evening is');
  $('#copied').textContent = '';
}).observe(done, { attributes: true, attributeFilter: ['hidden'] });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#bub').textContent); $('#copied').textContent = 'Copied'; }
  catch { $('#copied').textContent = 'Press and hold the note to copy it'; }
});
})();
