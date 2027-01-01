/* AC Exterminating Company LLC demo. Nothing is sent or booked. Finished demo requests are kept in this browser only, by ../consent/consent.js,
   which also supplies the contact-preference, consent and chat-disclosure wording. */
(() => {
'use strict';
const C = {"first":"What are you seeing? Tap one or type it out.","short":"AC Exterminating","phone":"(203) 238-3396","tel":"+12032383396","towns":["Meriden","Wallingford","Southington","Cheshire","Berlin","Another town"],"more":["Hartford","West Hartford","East Hartford","Wethersfield","Newington","Rocky Hill","Glastonbury","East Glastonbury","Cromwell","Middletown","Portland","Berlin","New Britain","Farmington","Manchester","Marlborough","East Hampton","Durham","Middlefield","Haddam","Wallingford","Meriden","Cheshire","North Haven","Hamden","Southington","Plainville","Wolcott","Bristol","Windsor","Bloomfield","Avon","Simsbury","Canton","Granby","Burlington","South Windsor","Vernon","Bolton","Prospect"],"syms":[["Noises in the attic or walls","attic|noise|scratch|squirrel|wall|chew|scurr","Okay. Write down the time. Mice are mostly heard at night, squirrels mostly in the day."],["Mice or rats","mice|mouse|rats?\\b|rodent|dropping|scratching|chew","Okay. Check the garage door corners, pipe openings and the sill. A mouse fits through a gap the width of a pencil."],["Ants or roaches","\\bants?\\b|roach|bug|crawl","Okay. See where they come in: a window, a pipe or the edge of the floor."],["Winged ants or chewed wood","termite|winged|swarm|sawdust|chewed|hollow|carpenter ant","Okay. Look at the waist. Termites are straight down the side, and ants are pinched in the middle."],["Wasp or hornet nest","wasp|hornet|yellow ?jacket|nest|\\bbees?\\b|sting|stung","Okay. Watch from a distance and see where they fly in and out."],["Seasonal treatment around the house","perimeter|season|spring|prevent|outside|around the house|quarterly|yard","Got it."]]};
const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const go = id => $(id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
document.documentElement.classList.add('js');

/* mobile menu */
const menu = $('menu'), links = $('links');
const openMenu = on => { links.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
menu.addEventListener('click', () => openMenu(!links.classList.contains('open')));
links.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { openMenu(false); menu.focus(); } });

/* one question open at a time */
const qs = $$('.faqs details');
qs.forEach(d => d.addEventListener('toggle', () => { if (d.open) qs.forEach(o => { if (o !== d) o.open = false; }); }));

/* floating chat button stays out of the way of the hero buttons, the chat and the footer */
const fab = $('fab');
const seen = new Set(), io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); fab.classList.toggle('off', seen.size > 0); });
[document.querySelector('.hero'), $('chat'), document.querySelector('.foot')].forEach(n => io.observe(n));
const wheel = document.querySelector('.wheel');
if (wheel && !calm) addEventListener('scroll', () => { if (scrollY < innerHeight) wheel.style.setProperty('--turn', (scrollY * .14).toFixed(1) + 'deg'); }, { passive: true });

/* hero video: built only after the page has finished loading. Reduced motion or data saver keeps the still picture */
const still = document.querySelector('.hero .ph'), wide = matchMedia('(min-width: 720px)');
const film = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true) return;
  const v = el('video', 'hv'), b = el('button', 'hvp'); let held = false;
  v.muted = v.defaultMuted = v.playsInline = v.loop = v.autoplay = v.disablePictureInPicture = true; v.preload = 'metadata'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  const label = () => { b.classList.toggle('paused', v.paused); b.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video'); };
  const play = () => v.play().catch(label), show = () => { v.classList.add('on'); b.hidden = false; label(); };
  const load = () => { v.src = window.innerWidth >= 720 ? 'assets/hero-desktop.mp4' : 'assets/hero-mobile.mp4'; if (!held) play(); };
  b.type = 'button'; b.hidden = true; b.addEventListener('click', () => { held = !v.paused; held ? v.pause() : play(); });
  ['canplay', 'playing'].forEach(t => v.addEventListener(t, show)); ['play', 'pause'].forEach(t => v.addEventListener(t, label));
  v.addEventListener('error', () => { v.remove(); b.remove(); });
  still.after(v, b); load();
  wide.addEventListener('change', () => { v.classList.remove('on'); load(); });
  new IntersectionObserver(([e]) => { if (!held) e.isIntersecting ? play() : v.pause(); }).observe(still);
};
document.readyState === 'complete' ? film() : addEventListener('load', film, { once: true });

/* symptom helper */
const btns = $$('#sym button'), panels = $$('.ans');
const pick = id => { btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.sym === id)); panels.forEach(p => { p.hidden = p.dataset.sym !== id; }); };
btns.forEach(b => b.addEventListener('click', () => pick(b.dataset.sym)));
pick(btns[0].dataset.sym);

/* chat */
const S = { what: null, town: null, when: null, photo: null, name: null, tel: null, pref: null };
const WHEN = [['Right away', /right (away|now)|\bnow\b|today|tonight|asap|urgent|emergency|flooding/i], ['This week', /this week|tomorrow|soon|few days|couple days/i], ['No rush', /no rush|when ?ever|plan|next (week|month|year)|not urgent/i]];
const STEPS = [
  { k: 'what', ask: C.first, opts: [...C.syms.map(s => s[0]), 'Something else'] },
  { k: 'town', ask: 'What town is the house in?', opts: C.towns },
  { k: 'when', ask: 'How soon do you need somebody?', opts: WHEN.map(w => w[0]) }];
const HAZ = /\b(smell\w*|odou?r|rotten)\b.{0,24}\b(gas|propane|egg)|\bgas\b.{0,14}\b(smell|leak|odou?r)|carbon monoxide|\bco\b.{0,8}(alarm|detector)|on fire|smoke\b|sparks|wire.{0,10}down/i;
const log = $('log'), chips = $('chips'), form = $('say'), box = $('sayIn');
let want = 'what', turn = 0, who = null, free = false;
const add = (me, text, cls = '') => { const m = el('div', 'msg ' + (me ? 'me' : cls)); m.append(el('b', '', me ? 'You' : `${C.short} ${SiteConsent.t('chat.sender')}`), el('p', '', text)); log.append(m); log.scrollTop = log.scrollHeight; return m; };
const setChips = list => { chips.replaceChildren(...list.map(t => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => user(t)); return b; })); log.scrollTop = log.scrollHeight; };
const slip = () => ['what', 'town', 'when', 'name', 'tel', 'pref'].forEach(k => { $('s-' + k).textContent = S[k] ? S[k] + (k === 'what' && S.photo ? ' (photo attached)' : '') : 'Not yet'; });
const reply = fn => { const id = ++turn; chips.replaceChildren(); setTimeout(() => { if (id === turn) fn(); }, calm ? 30 : 420); };
const closeWho = () => { if (who) { who.remove(); who = null; } };
const next = lead => { closeWho(); slip(); const s = STEPS.find(s => !S[s.k]);
  if (s) { want = s.k; add(0, (lead ? lead + ' ' : '') + s.ask); setChips(s.opts); }
  else { want = 'who'; add(0, `${lead ? lead + ' ' : ''}Last thing. What’s your name, and a good callback number?`); askWho(); } };
const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
function askWho() {
  who = el('form', 'who'); who.noValidate = true; who.autocomplete = 'off'; who.setAttribute('aria-label', 'Name and callback number');
  const field = (key, label, type, bad) => { const l = el('label', '', label), i = el('input', 'fld'), e = el('p', 'err'); i.type = type; i.name = key; i.maxLength = 60; i.autocomplete = 'off'; i.required = true; e.id = 'e-' + key; i.setAttribute('aria-describedby', e.id); e.setAttribute('role', 'alert'); l.append(i); who.append(l, e);
    return { i, ok: () => { const m = bad(i.value); e.textContent = m; i.setAttribute('aria-invalid', !!m); return !m; } }; };
  const n = field('name', 'Your name', 'text', v => v.trim() ? '' : 'Put in a name so we know who to ask for.');
  const t = field('tel', 'Callback number', 'tel', v => digits(v).length === 10 ? '' : 'That needs 10 digits, area code first.');
  const b = el('button', 'btn pri', 'Finish request'); b.type = 'submit'; who.append(b);
  who.addEventListener('submit', e => { e.preventDefault(); const miss = [n, t].filter(x => !x.ok()); if (miss.length) { SiteConsent.submit(who, false); miss[0].i.focus(); return; }
    const lead = SiteConsent.submit(who); if (!lead) return;
    S.pref = lead.preference; S.name = n.i.value.trim(); S.tel = digits(t.i.value).replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3'); closeWho(); slip(); want = 'done';
    reply(() => { add(0, `Thanks, ${S.name}. On a live site this would go to us, and they’d ${SiteConsent.reach(lead)}. This one is a demo, so nothing was sent.`); const m = add(0, 'Need somebody now? Call '); const a = el('a', '', C.phone); a.href = 'tel:' + C.tel; m.lastChild.append(a, '.'); setChips(['Start over']); log.focus({ preventScroll: true }); }); });
  log.append(who); SiteConsent.attach(who); setChips(['Start over']); log.scrollTop = log.scrollHeight;
}
function reset() { Object.keys(S).forEach(k => { S[k] = null; }); closeWho(); clearPhoto(); free = false; reply(() => next('Okay, starting over.')); }
function parse(t) {
  /* a tapped answer only answers its own question, even if it says "now" */
  const tapped = C.syms.find(s => s[0] === t); if (tapped) return { what: t };
  const o = {}, sym = C.syms.find(s => s[0].toLowerCase() === t.toLowerCase()) || C.syms.map(s => [s, (t.match(new RegExp(s[1], 'i')) || [''])[0].length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0])[0];
  const town = [...C.towns, ...C.more].sort((a, b) => b.length - a.length).find(n => n !== 'Another town' && new RegExp('\\b' + n + '\\b', 'i').test(t)), when = WHEN.find(w => w[1].test(t) || w[0].toLowerCase() === t.toLowerCase());
  if (sym) o.what = sym[0]; if (town) o.town = town; if (when) o.when = when[0]; return o;
}
function user(t) {
  t = t.trim(); if (!t) return; add(1, t);
  const bot = SiteConsent.bot(t);
  if (/(trouble|hard|can.?t|not) breath|swell|throat|anaphyla|allergic react/i.test(t)) { closeWho(); reply(() => { const m = add(0, 'That can be a serious reaction. Use an epinephrine pen if they have one, and call ', 'warn'), a = el('a', '', '911'); a.href = 'tel:911'; m.lastChild.append(a, ' now. The rest can wait.'); if (bot) add(0, bot); setChips(['Everybody’s safe, keep going']); }); return; }
  if (HAZ.test(t)) { closeWho(); reply(() => { const m = add(0, 'Get everybody out and away from it now. Don’t touch any switches. Then call ', 'warn'), a = el('a', '', '911'); a.href = 'tel:911'; m.lastChild.append(a, ' from outside. The rest can wait.'); if (bot) add(0, bot); setChips(['Everybody’s safe, keep going']); }); return; }
  if (bot) { reply(() => { add(0, bot); const s = STEPS.find(s => s.k === want); if (s) { add(0, s.ask); setChips(s.opts); } else setChips(['Start over']); }); return; }
  if (/^start over$/i.test(t)) { reset(); return; }
  if (/keep going/i.test(t)) { reply(() => next('Good.')); return; }
  if (want === 'done') { reply(() => { add(0, `That one’s written down. Start over for a new one, or call ${C.phone}.`); setChips(['Start over']); }); return; }
  if (want === 'what' && t === 'Something else') { free = true; reply(() => add(0, 'Sure. Tell me in a sentence or two.')); return; }
  const got = parse(t);
  for (const k in got) if (S[k] && k !== want) delete got[k];
  if (want === 'town' && t === 'Another town') { reply(() => add(0, 'No problem. Which one?')); return; }
  if (!got[want] && (want === 'town' || (want === 'what' && (free || t.length > 12)))) got[want] = t.slice(0, 120);
  Object.assign(S, got); slip();
  const tip = got.what && C.syms.find(s => s[0] === got.what);
  if (want === 'who' && !Object.keys(got).length) { reply(() => { add(0, 'Put your name and number in the boxes above and we’re set.'); setChips(['Start over']); }); return; }
  reply(() => next(!Object.keys(got).length ? 'I didn’t catch that.' : tip ? tip[2] : 'Got it.'));
}
form.addEventListener('submit', e => { e.preventDefault(); const v = box.value; box.value = ''; user(v); });
const hand = (what, lead) => { S.what = what; if (want === 'done') { S.name = S.tel = S.pref = null; } go('chat'); reply(() => next(lead)); };

/* photo stays on this device */
const file = $('file'), shot = $('shot'); let url = null;
function clearPhoto() { if (url) URL.revokeObjectURL(url); url = null; S.photo = null; file.value = ''; shot.hidden = true; }
file.addEventListener('change', () => { const f = file.files[0]; if (!f) return; if (!f.type.startsWith('image/')) { $('shotMsg').textContent = 'That file isn’t a picture. Try another one.'; shot.hidden = false; $('shotImg').hidden = true; $('shotAdd').hidden = true; return; }
  if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); $('shotImg').src = url; $('shotImg').hidden = $('shotAdd').hidden = false; $('shotMsg').textContent = 'Here’s your picture. It’s only on this device. This demo doesn’t send it or read it.'; shot.hidden = false; });
$('shotAdd').addEventListener('click', () => { S.photo = true; const b = btns.find(b => b.getAttribute('aria-pressed') === 'true'); hand(S.what || b.textContent.trim(), 'Photo attached.'); });

document.addEventListener('click', e => { const a = e.target.closest('[data-sym],[data-ask]'); if (!a || a.closest('#sym')) return;
  if (a.dataset.ask) { e.preventDefault(); hand(a.dataset.ask, `${a.dataset.ask}, got it.`); } else if (a.dataset.sym && a.tagName.toLowerCase() === 'a') pick(a.dataset.sym); });
slip();
/* the chat opens once the notice above it is showing, and not before */
SiteConsent.ready.then(() => { if (!log.querySelector('.msg')) { add(0, SiteConsent.greet(STEPS[0].ask)); setChips(STEPS[0].opts); log.scrollTop = 0; } }, () => {});
})();
