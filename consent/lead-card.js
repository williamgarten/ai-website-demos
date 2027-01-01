/* "Here's the text [Business] would get": the phone-style card shown right after a demo request is confirmed.
   consent.js loads this, calls gather() as a request is saved and show() once it is confirmed. See README.md.
   Nothing here sends, calls or books anything. Consent wording stays in consent.json; only the card's own words are here. */
const W = {
  title: "Here's the text [Business] would get:", tag: 'Demo preview', head: 'New request',
  labels: { town: 'Town', name: 'Name', issue: 'Issue', urgency: 'Urgency', availability: 'Availability', phone: 'Phone', preference: 'Contact by' },
  notAsked: 'Not asked', notGiven: 'Not given',
  call: 'Call customer', visit: 'Schedule visit',
  callSays: 'Demo only. On your phone, this would call {name} at {phone}.',
  visitSays: 'Demo only. This would put {name} on your calendar. Nothing was scheduled.',
  visitSaysSlot: 'Demo only. This would put {name} on your calendar for {when}. Nothing was scheduled.'
};
const FIELDS = ['town', 'issue', 'urgency', 'availability'];
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fill = (s, v) => s.replace(/\[Business\]|\{(\w+)\}/g, (m, k) => v[k || 'business']);
const tidy = s => (s || '').replace(/\s+/g, ' ').trim();
const nb = s => s.replace(/\((\d{3})\) (\d{3})-(\d{4})/g, '($1)\u00a0$2\u2011$3'); /* keeps a phone number on one line */
const cap = s => s && s[0].toUpperCase() + s.slice(1);

/* ---------- What the customer entered ---------- */
/* A field is '' when it was offered and left blank, and missing when it was never asked. */
const ISSUE = ['service', 'problem', 'issue', 'part'], TOWN = ['town', 'bk-town'], SOON = ['urgency', 'when'], FREE = ['day', 'slot', 'when', 'visit', 'drop', 'window'];
const CLOCK = /\b(mon|tue|tues|wed|wednes|thu|thur|thurs|fri|sat|satur|sun)(day)?\b|morning|afternoon|midday|evening|weekend|opening|\d/i, TODAY = /\btoday\b/i;

function fromForm(form, extra) {
  const live = n => !n.closest('.cx-block, .cx-email, .sb, .sb-proxy, [data-panel][hidden]');
  const named = n => $$(`[name="${n}"]`, form).filter(live);
  const value = i => tidy(i.dataset.text || i.value), on = i => !/^(radio|checkbox)$/.test(i.type) || i.checked;
  const read = names => { const all = names.flatMap(named); return all.length ? [...new Set(all.filter(on).map(value).filter(Boolean))] : null; };
  const out = {}, put = (k, list) => { if (list) out[k] = cap(list.join(', ')); };

  put('town', read(TOWN));
  const soon = read(SOON), booked = extra && extra.booking;
  const isTime = v => CLOCK.test(v) && !TODAY.test(v);
  /* a question called "when" holds "Right away" on some sites and "9 to 11 AM" on others */
  const times = (read(FREE) || []).filter(v => isTime(v) || !(soon || []).includes(v));
  if (soon && (read(['urgency']) || soon.some(v => !isTime(v)) || !soon.length)) put('urgency', soon.filter(v => !isTime(v)));
  if (booked) out.availability = `${booked.day}, ${booked.window}`; else if (times.length || FREE.some(n => n !== 'when' && named(n).length)) put('availability', times);

  /* the service, then anything else the form asked about it, such as the car, the building or a note */
  const main = tidy(booked ? booked.service : extra && extra.service) || (read(ISSUE) || []).join(', '), more = [], skip = new Set([...TOWN, ...SOON, ...FREE, 'date', 'name', 'phone', 'kind']);
  const add = (label, v) => { if (v && !main.toLowerCase().includes(v.toLowerCase())) more.push(label ? `${label}: ${v}` : v); };
  $$('[data-row]', form).filter(live).forEach(n => {
    const field = n.matches('input, select, textarea'), inside = field ? [n] : n.dataset.err ? named(n.dataset.err) : $$('input, select, textarea', n).filter(live);
    if (inside.some(i => skip.has(i.name))) return;
    add(n.dataset.row, inside.filter(on).map(value).filter(Boolean).join(', '));
  });
  named('note').filter(i => !i.dataset.row).forEach(i => add('Note', value(i)));
  if (main || more.length || read(ISSUE)) out.issue = [cap(main), ...more].filter(Boolean).join('. ');
  return out;
}

/* Chats that keep a running summary on the page are read from it. The others only have what the customer typed or tapped. */
const PLAIN = 'Andover|Ansonia|Ashford|Avon|Barkhamsted|Beacon Falls|Berlin|Bethany|Bethel|Bethlehem|Bloomfield|Bolton|Bozrah|Branford|Bridgeport|Bridgewater|Bristol|Brookfield|Brooklyn|Burlington|Canaan|Canterbury|Canton|Chaplin|Cheshire|Chester|Clinton|Colchester|Colebrook|Columbia|Cornwall|Coventry|Cromwell|Danbury|Darien|Deep River|Derby|Durham|East Berlin|East Glastonbury|East Granby|East Haddam|East Hampton|East Hartford|East Haven|East Lyme|East Windsor|Eastford|Easton|Ellington|Enfield|Essex|Fairfield|Farmington|Franklin|Glastonbury|Goshen|Granby|Greenwich|Griswold|Groton|Guilford|Haddam|Hamden|Hampton|Hartford|Hartland|Harwinton|Hebron|Kensington|Kent|Killingly|Killingworth|Lebanon|Ledyard|Lisbon|Litchfield|Lyme|Madison|Manchester|Mansfield|Marlborough|Meriden|Middlebury|Middlefield|Middletown|Milford|Monroe|Montville|Morris|Mystic|Naugatuck|New Britain|New Canaan|New Fairfield|New Hartford|New Haven|New London|New Milford|Newington|Newtown|Niantic|Norfolk|North Branford|North Canaan|North Haven|North Stonington|Northford|Norwalk|Norwich|Old Lyme|Old Saybrook|Oxford|Plainfield|Plainville|Plantsville|Plymouth|Pomfret|Portland|Preston|Putnam|Redding|Ridgefield|Rockville|Rocky Hill|Roxbury|Salem|Salisbury|Seymour|Sharon|Shelton|Sherman|Simsbury|Somers|South Glastonbury|South Windsor|Southbury|Southington|Sprague|Stafford|Stamford|Stonington|Storrs|Stratford|Suffield|Terryville|Thomaston|Thompson|Tolland|Torrington|Trumbull|Unionville|Vernon|Voluntown|Wallingford|Warren|Washington|Waterbury|Waterford|Watertown|West Hartford|West Haven|West Simsbury|Westbrook|Weston|Westport|Wethersfield|Willington|Wilton|Winchester|Windham|Windsor|Windsor Locks|Winsted|Wolcott|Woodbridge|Woodbury|Woodstock'.split('|').sort((a, b) => b.length - a.length).join('|');
/* not followed by "Ave" and the like, and everyday words only count after "in" or "from" */
const ROAD = '(?! (?:ave|avenue|st|street|rd|road|tpke|turnpike|pike|ln|lane|dr|drive|blvd|hwy|highway|ct|court)\\b)';
const TOWNS = [new RegExp(`\\b(${PLAIN})\\b${ROAD}`, 'i'), new RegExp(`\\b(?:in|from) (union|orange|prospect|sterling|scotland)\\b${ROAD}`, 'i')];
const HOW_SOON = /\b(no rush|no hurry|not urgent|whenever you can|just planning|as soon as (?:possible|you can)|asap|emergency|urgent(?:ly)?|right away|right now|today|tonight|tomorrow|this week|next week)\b/i;
const WHEN_FREE = /\b(?:(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|tomorrow|weekdays?|weekends?)(?: (?:morning|afternoon|evening)s?)?|mornings?|afternoons?|evenings?|any ?time|after \d{1,2}(?::\d\d)? ?(?:am|pm|a\.m\.|p\.m\.)?|before \d{1,2}(?::\d\d)? ?(?:am|pm|a\.m\.|p\.m\.)?)(?![\w])/i;
const title = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

function fromChat(site, isBotQuestion) {
  const log = document.getElementById('log'), nodes = log ? [...log.children] : [], from = nodes.findLastIndex(n => n.matches('.lc-host')) + 1;
  let said = nodes.slice(from).filter(n => n.matches('.msg.you, .msg.me')).map(n => tidy((n.querySelector('p') || n).textContent));
  said = said.slice(said.findLastIndex(s => /^start over\b/i.test(s)) + 1);
  const out = {}, slip = (id, blank) => { const n = document.getElementById(id), v = n ? tidy(n.textContent) : null; return v === blank ? '' : v; };
  const has = (k, v) => { if (v != null) out[k] = v; };
  has('issue', slip('s-what', 'Not yet')); has('town', slip('s-town', 'Not yet')); has('urgency', slip('s-when', 'Not yet'));
  const slots = Object.fromEntries($$('#slots button').map(b => [tidy(b.querySelector('small').textContent), tidy(b.querySelector('b').textContent).replace(/^Not set$/, '')]));
  if ('Problem' in slots) Object.assign(out, { issue: [slots.Unit, slots.Problem].filter(Boolean).join(': '), town: slots.Area, urgency: slots['How soon'], availability: slots.Time });
  if (out.issue == null) {
    const words = said.filter(s => !isBotQuestion(s) && !/^[\d\s().+-]+$/.test(s)); if (words.length) out.issue = words.join(' / ');
  }
  /* their own words fill a gap only when they plainly name a town or a time. Questions don't count as an answer about timing */
  const told = said.filter(s => !/\?\s*$/.test(s)), find = (list, rx) => { for (const s of list) { const m = s.match(rx); if (m) return tidy(m[1] || m[0]); } };
  if (!out.town) { const t = TOWNS.map(rx => find(said.map(s => s.split(site.business).join('')), rx)).find(Boolean); if (t) out.town = title(t); }
  if (!out.urgency) { const u = find(told, HOW_SOON); if (u) out.urgency = /^asap$/i.test(u) ? 'ASAP' : cap(u); }
  if (!out.availability) { const a = find(told, WHEN_FREE); if (a) out.availability = cap(a); }
  return out;
}
export const isChat = form => form.id === 'cap' || !!form.closest('#log, #pane');
export const gather = (form, { site, extra, isBotQuestion }) => isChat(form) ? fromChat(site, isBotQuestion) : fromForm(form, extra);

/* the same details for the owner's lead list. A booking already lists its service and time there */
export const ownerRows = l => l.request ? FIELDS.filter(k => l.request[k] && !(l.booking && (k === 'availability' || (k === 'issue' && l.request.issue === l.booking.service)))).map(k => [W.labels[k], l.request[k]]) : [];

/* ---------- The card ---------- */
/* It sits in a shadow root, so no site's own styles can reach it and it looks the same on all of them. */
const CSS = `
:host{all:initial;display:block!important;color-scheme:light}[hidden]{display:none!important}*{box-sizing:border-box;margin:0;padding:0}
.card{padding:11px;border:1px solid #c3c7d1;border-radius:24px;background:linear-gradient(160deg,#e4e8f2,#d3d9e8);color:#111;font:400 15px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;text-align:left;overflow-wrap:anywhere}
.tag{display:inline-block;padding:2px 9px;border-radius:99px;background:#1c1c1e;color:#fff;font-size:12px;font-weight:600}
h3{margin:5px 2px 8px;font-size:17px;font-weight:700;line-height:1.25}
.note{padding:10px 12px 12px;border-radius:18px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12),0 6px 18px rgba(20,30,60,.12)}
.top{display:flex;align-items:center;gap:7px;color:#55555a;font-size:13px}.top b{color:#111;font-size:15px}.top time{margin-left:auto;white-space:nowrap}
.icon{flex:none;display:block;width:22px;height:22px;border-radius:6px;background:#1f9d43}
dl{margin-top:5px}dl>div{display:grid;grid-template-columns:86px minmax(0,1fr);gap:8px;padding:2px 0}dt{color:#55555a}dd{font-weight:500}dd.none{color:#55555a;font-style:italic;font-weight:400}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
button{-webkit-appearance:none;appearance:none;min-height:44px;padding:6px 4px;border:0;border-radius:12px;background:#e6edfb;color:#0049ad;font:inherit;font-size:14.5px;font-weight:600;line-height:1.2;cursor:pointer}
button:hover{background:#d6e2f9}button:focus-visible{outline:3px solid #0049ad;outline-offset:2px}
.says{margin-top:8px;padding:8px 10px;border-radius:10px;background:#f1f1f4;font-size:14px}.says:empty{display:none}
.foot{margin:8px 2px 0;color:#33363d;font-size:13px;font-weight:600}
@media(forced-colors:active){.card,.note,button{border:1px solid}}`;

let count = 0;
function build(lead, { site, demo }) {
  const host = el('div', 'lc-host'), root = host.attachShadow({ mode: 'open' }), r = lead.request || {}, at = new Date(lead.time), id = 'lc-' + ++count;
  /* !important because a site may style every child of its chat or confirmation */
  Object.entries({ display: 'block', width: '100%', 'max-width': '420px', 'min-width': '0', margin: '14px 0', padding: '0', border: '0', background: 'none', flex: 'none', 'align-self': 'flex-start', 'justify-self': 'start', 'grid-column': '1 / -1', position: 'static', transform: 'none', opacity: '1', animation: 'none' }).forEach(([k, v]) => host.style.setProperty(k, v, 'important'));
  const card = el('div', 'card'), h = el('h3', '', fill(W.title, { business: site.business })), note = el('div', 'note'), top = el('div', 'top'), time = el('time', '', at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
  h.id = id; card.setAttribute('role', 'group'); card.setAttribute('aria-labelledby', id); time.dateTime = lead.time;
  const icon = el('span', 'icon'); icon.setAttribute('aria-hidden', 'true'); icon.innerHTML = '<svg viewBox="0 0 22 22" width="22" height="22"><path fill="#fff" d="M11 5c-4 0-7 2.4-7 5.4 0 1.8 1.1 3.4 2.8 4.4-.1.8-.5 1.5-1.1 2.1 1.3-.1 2.5-.6 3.4-1.3.6.1 1.2.2 1.9.2 4 0 7-2.4 7-5.4S15 5 11 5z"/></svg>';
  top.append(icon, el('b', '', W.head), time);
  const dl = el('dl'), row = (k, v) => { const d = el('div'), dd = el('dd', v ? '' : 'none', v || (v === '' ? W.notGiven : W.notAsked)); dd.dataset.field = k; d.append(el('dt', '', W.labels[k]), dd); dl.append(d); };
  row('name', lead.name); row('town', r.town); row('issue', r.issue); row('urgency', r.urgency); row('availability', r.availability); row('phone', nb(lead.phone));
  row('preference', lead.preference === 'Email' ? `Email, ${lead.email}` : lead.preference);
  const acts = el('div', 'acts'), says = el('p', 'says'); says.setAttribute('role', 'status');
  const act = (text, line) => { const b = el('button', '', text); b.type = 'button'; b.addEventListener('click', () => { says.textContent = line; says.scrollIntoView({ block: 'nearest' }); }); acts.append(b); };
  const v = { name: lead.name, phone: nb(lead.phone), when: lead.booking ? r.availability.replace(/\.$/, '') : '' }; /* "2 p.m." brings its own period, and so does the sentence */
  act(W.call, fill(W.callSays, v)); act(W.visit, fill(v.when ? W.visitSaysSlot : W.visitSays, v));
  note.append(top, dl, acts, says);
  card.append(el('span', 'tag', W.tag), h, note, el('p', 'foot', demo + '.')); root.append(el('style', '', CSS), card);
  return host;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
/* Brings the card into view between the site's sticky header or chat notice and its phone bar or round chat button.
   Some sites are still scrolling to their own confirmation at that point, so it looks once more when things settle, unless the visitor has moved. */
function reveal(host, box) {
  const stop = new AbortController(), again = () => { stop.abort(); if (host.isConnected && host.getClientRects().length) bring(host, box); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => stop.abort(), { signal: stop.signal, passive: true }));
  const wait = setTimeout(again, 900); stop.signal.addEventListener('abort', () => clearTimeout(wait));
  bring(host, box);
}
function bring(host, box) {
  const nav = document.querySelector('header'), fixed = nav && /sticky|fixed/.test(getComputedStyle(nav).position) ? nav.offsetHeight : 0;
  const disc = box && document.querySelector('.cx-disc.cx-stick'), head = (disc ? (parseFloat(disc.style.top) || 0) + disc.offsetHeight : fixed) + 10;
  const over = $$('[data-sticky-bar], .fab, .chat-fab').filter(n => getComputedStyle(n).position === 'fixed' && n.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map(n => n.getBoundingClientRect().top);
  const foot = innerHeight - Math.min(innerHeight, ...over.filter(y => y > innerHeight / 2)) + 10;
  const r = (box || host).getBoundingClientRect(), down = r.bottom - (innerHeight - foot), move = r.top < head ? r.top - head : down > 0 ? Math.min(down, r.top - head) : 0;
  if (Math.abs(move) > 1) scrollTo({ top: scrollY + move, behavior: calm() });
}
/* puts a card inside a scrolling chat pane, lined up so its top shows */
function within(pane, host) { pane.scrollTo({ top: pane.scrollTop + host.getBoundingClientRect().top - pane.getBoundingClientRect().top - 10, behavior: 'instant' }); }

function inChat(lead, ctx) {
  const log = document.getElementById('log'); if (!log) return;
  const name = tidy(lead.name), confirmed = n => n.matches('.msg:not(.you):not(.me)') && tidy(n.textContent).includes(name);
  const put = after => {
    const host = build(lead, ctx); after.after(host);
    const pane = log.closest('.cx-scroll, .pane') || log; setTimeout(() => { within(pane, host); if (!log.closest('dialog')) reveal(host, pane); });
  };
  /* pop-up chats answer at once, in two lines. The card goes under both */
  const now = [...log.children].slice(-3).find(confirmed); if (now) return put(log.lastElementChild);
  /* the others pause first. If the customer starts over in the meantime there is nothing to confirm, so no card */
  const watch = new MutationObserver(list => {
    const fresh = list.flatMap(m => [...m.addedNodes]).filter(n => n.nodeType === 1 && n.matches('.msg:not(.dots)')); if (!fresh.length) return;
    watch.disconnect(); const m = fresh.find(confirmed); if (m) put(m);
  });
  watch.observe(log, { childList: true });
}
const placed = new WeakMap();
function inForm(form, lead, ctx) {
  const clear = () => { placed.get(form)?.remove(); placed.delete(form); };
  if (!placed.has(form)) form.addEventListener('reset', clear);
  clear();
  const host = build(lead, ctx), done = $$('.done, [data-done], [id$=-done]', form.parentElement).find(n => !n.hidden && !n.contains(form));
  if (done) done.append(host); else form.after(host);
  placed.set(form, host); setTimeout(() => {
    const dlg = host.closest('dialog'); if (dlg) host.scrollIntoView({ block: 'nearest', behavior: calm() }); else reveal(host);
  }, 30);
}
export const show = (form, lead, ctx, chat) => chat ? inChat(lead, ctx) : inForm(form, lead, ctx);
