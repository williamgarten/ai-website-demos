/* Shared self-scheduling add-on for every demo site. Wording and settings come from booking.json next to this file. See README.md.
   Works on top of ../consent/consent.js, which owns the contact-preference and opt-in fields and saves each request in this browser.
   Nothing here sends data. The owner's choices are kept in localStorage under demo-booking:<site>. */
(() => {
'use strict';
if (window.SiteBooking) return;
window.SiteBooking = true;

const HERE = new URL('.', document.currentScript.src);
const parse = id => JSON.parse(document.getElementById(id).textContent);
const site = parse('site-consent'), cfg = parse('site-booking');
const KEY = 'demo-booking:' + site.slug, LEADS = 'demo-leads:' + site.slug, TEL = 'tel:+1' + site.phone.replace(/\D/g, '');
let B = null;

const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const nb = s => s.replace(/\((\d{3})\) (\d{3})-(\d{4})/g, '($1)\u00a0$2\u2011$3');
const fill = (s, v = {}) => s.replace(/\[Business\]/g, () => site.business).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
const cap = s => s[0].toUpperCase() + s.slice(1);
const link = (text, href, cls) => { const a = el('a', cls, text); a.href = href; return a; };

/* ---------- Owner's settings ---------- */
const settings = () => { const s = read(KEY, {}); return { on: s.on ?? B.defaults.on, approval: s.approval ?? B.defaults.approval, closedWindows: s.closedWindows || [], closedJobs: s.closedJobs || [] }; };
const save = patch => { try { localStorage.setItem(KEY, JSON.stringify({ ...settings(), ...patch })); } catch {} };

/* ---------- Sample calendar: the next business days, counted from today ---------- */
const iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const holiday = d => {
  const m = d.getMonth() + 1, n = d.getDate(), w = d.getDay();
  return ['1/1', '7/4', '12/25'].includes(`${m}/${n}`) || (w === 1 && ((m === 5 && n > 24) || (m === 9 && n < 8))) || (w === 4 && m === 11 && n > 21 && n < 29);
};
const days = () => {
  const out = [], d = new Date(); d.setHours(12, 0, 0, 0);
  while (out.length < B.calendar.businessDays) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 && !holiday(d)) out.push(new Date(d)); }
  return out;
};
/* the same site, day and window always gets the same answer, so a reload doesn't shuffle the calendar */
const roll = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const dayName = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
function calendar() {
  const C = B.calendar, closed = settings().closedWindows, mine = new Set(read(LEADS, []).filter(l => l.booking).map(l => `${l.booking.date} ${l.booking.windowId}`));
  return days().map((d, i, all) => {
    const date = iso(d), odds = C.takenFirstDays + (C.takenLastDays - C.takenFirstDays) * i / (all.length - 1);
    const score = C.windows.map(w => roll(`${site.slug} ${date} ${w.id}`)), best = Math.max(...score);
    /* every sample day keeps at least one window free, except one that is fully booked */
    const full = i === 1 + Math.floor(roll(site.slug) * 5);
    const windows = C.windows.map((w, k) => ({ ...w, open: !full && (score[k] >= odds || score[k] === best) && !mine.has(`${date} ${w.id}`) })).filter(w => !closed.includes(w.id));
    return { d, date, name: dayName(d), windows };
  });
}

/* ---------- The day and window picker ---------- */
let uid = 0;
function picker(host, { job, onPick }) {
  const T = B.customer, id = 'sb' + ++uid, root = el('div', 'sb');
  const top = el('p', 'sb-top'); top.append(el('span', 'sb-tag', T.tag), el('span', 'sb-small', T.tagNote));
  const urgent = el('p', 'sb-urgent'); urgent.append(el('span', '', T.emergency), link(nb(`${T.callNow} ${site.phone}`), TEL, 'sb-call'));
  const closed = el('p', 'sb-closed'); closed.hidden = true;
  const body = el('div', 'sb-body'), err = el('p', 'sb-err'); err.id = id + '-err'; err.setAttribute('role', 'alert');
  const group = text => { const f = el('div', 'sb-group'), l = el('p', 'sb-label', text), g = el('div', 'sb-grid'); l.id = `${id}-l${++uid}`; f.setAttribute('role', 'radiogroup'); f.setAttribute('aria-labelledby', l.id); f.setAttribute('aria-describedby', err.id); f.append(l, g); return [f, g]; };
  const [dayBox, dayGrid] = group(T.day), [winBox, winGrid] = group(T.window);
  dayGrid.classList.add('sb-days'); winGrid.classList.add('sb-wins');
  const note = el('p', 'sb-small sb-note'); note.setAttribute('aria-live', 'polite');
  body.append(dayBox, winBox, note, err); root.append(urgent, top, closed, body); host.append(root);

  let cal = [], day = null, win = null;
  const option = (name, value, parts, open, label) => {
    const l = el('label', 'sb-opt' + (open ? '' : ' sb-off')), i = el('input'); i.type = 'radio'; i.name = name; i.value = value; i.disabled = !open; i.setAttribute('aria-label', label);
    const face = el('span', 'sb-face'); parts.forEach(([c, t]) => face.append(el('span', c, t))); l.append(i, face); return [l, i];
  };
  const say = msg => { err.textContent = msg; };
  const drawWindows = () => {
    winGrid.replaceChildren(); winBox.hidden = !day;
    (day ? day.windows : []).forEach(w => {
      const state = w.open ? T.windowOpen : T.windowTaken, [l, i] = option('sb_window', w.label, [['sb-b', w.label], ['sb-s', state]], w.open, `${w.label}, ${state}`);
      if (win && win.id === w.id) i.checked = true;
      i.addEventListener('change', () => { win = w; say(''); tell(); }); winGrid.append(l);
    });
  };
  const tell = () => { note.textContent = day && win ? fill(T.chosen, { day: day.name, window: win.label }) : day ? '' : T.windowHint; onPick(); };
  const api = {
    root,
    get slot() { return day && win ? { date: day.date, day: day.name, windowId: win.id, window: win.label } : null; },
    draw() {
      cal = calendar(); day = day && cal.find(x => x.date === day.date && x.windows.some(w => w.open)) || null; win = day && win && day.windows.find(w => w.id === win.id && w.open) || null;
      dayGrid.replaceChildren(...cal.map(x => {
        const n = x.windows.filter(w => w.open).length, state = n ? `${n} ${T.open}` : T.full;
        const [l, i] = option('sb_day', x.name, [['sb-s', x.d.toLocaleDateString('en-US', { weekday: 'short' })], ['sb-b', x.d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })], ['sb-s', state]], n > 0, `${x.name}, ${state}`);
        if (day && day.date === x.date) i.checked = true;
        i.addEventListener('change', () => { day = x; win = null; say(''); drawWindows(); tell(); }); return l;
      }));
      drawWindows(); tell(); api.check();
    },
    /* a job the owner keeps off the calendar, or no open time at all, points to the phone instead */
    check() {
      const off = job().find(j => settings().closedJobs.includes(j)), none = !cal.some(x => x.windows.some(w => w.open));
      closed.hidden = !(off || none); body.hidden = off || none;
      if (off || none) closed.replaceChildren(el('span', '', (off ? fill(T.byPhone, { service: off }) : T.noTimes) + ' '), link(nb(`${T.callNow} ${site.phone}`), TEL, 'sb-tel'));
      return !(off || none);
    },
    clear() { day = win = null; say(''); api.draw(); },
    /* shows what's missing and puts the cursor there */
    miss(msg) {
      if (body.hidden) { const a = closed.querySelector('a'); if (a) a.focus(); return; }
      say(msg || (day ? T.errors.window : T.errors.slot));
      const i = (day ? winGrid : dayGrid).querySelector('input:enabled'); if (i) i.focus();
    },
    /* asked again at the last moment, so one window can't be booked twice */
    stillOpen() { const s = api.slot; return !!s && calendar().some(x => x.date === s.date && x.windows.some(w => w.id === s.windowId && w.open)); },
    lead(service) { const s = api.slot, a = settings().approval; return { booking: { service, ...s, approval: a, status: a ? 'pending' : 'booked' } }; }
  };
  return api;
}
/* hands the chosen slot to the consent layer, which saves it with the request */
const hand = (form, pick, service, applies = () => true) => SiteConsent.extend(form, () => {
  if (!applies()) { const s = service().join(', '); return s ? { service: s } : {}; } /* not saved on its own; it names the job on the lead card */
  if (!pick.check() || !pick.slot) { pick.miss(); return false; }
  if (!pick.stillOpen()) { pick.draw(); pick.miss(B.customer.errors.gone); return false; }
  return pick.lead(service().join(', '));
});
const statusText = b => B.customer.done[b.status === 'pending' ? 'pending' : 'booked'];
const nextText = b => fill(B.customer.done[b.status === 'pending' ? 'nextPending' : 'nextBooked']);
const row = (k, v) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; };

/* ---------- A whole section, for sites with no booking form of their own ---------- */
function section(host) {
  const T = B.customer, sec = host.closest('[data-booking-section]'), form = el('form', 'sb-form'); form.id = 'sb-form'; form.noValidate = true;
  $$('[data-booking-text]', sec).forEach(n => { n.textContent = T[n.dataset.bookingText]; });
  const svc = el('fieldset', 'sb-set'), svcGrid = el('div', 'sb-grid sb-svcs'), svcErr = el('p', 'sb-err'); svcErr.id = 'sb-svc-err'; svcErr.setAttribute('role', 'alert'); svc.setAttribute('aria-describedby', svcErr.id);
  svc.append(el('legend', 'sb-label', T.service), svcGrid, svcErr);
  const job = () => $$('input:checked', svcGrid).map(i => i.value), slotBox = el('div', 'sb-slot');
  const field = (id, name, label, type, auto) => {
    const d = el('div', 'sb-field'), l = el('label', '', label), i = el('input', 'sb-in'), e = el('p', 'sb-err'); i.id = id; l.htmlFor = id; i.name = name; i.type = type; i.autocomplete = auto; i.maxLength = 60; if (type === 'tel') i.inputMode = 'tel';
    i.required = true; e.id = id + '-err'; e.setAttribute('role', 'alert'); i.setAttribute('aria-describedby', e.id); d.append(l, i, e);
    return { d, i, show: m => { e.textContent = m; if (m) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); return !m; } };
  };
  const name = field('sb-name', 'name', T.name, 'text', 'name'), phone = field('sb-phone', 'phone', T.phone, 'tel', 'tel');
  const who = el('fieldset', 'sb-set sb-who'), btn = el('button', 'btn pri sb-submit'); btn.type = 'submit';
  who.append(el('legend', 'sb-label', T.who), name.d, phone.d); form.append(svc, slotBox, who, btn);

  const L = T.done.labels, done = el('div', 'sb-done'); done.id = 'sb-done'; done.tabIndex = -1; done.setAttribute('role', 'status'); done.hidden = true;
  const again = el('button', 'sb-again', T.done.again), dl = el('dl'), next = el('p', 'sb-next'); again.type = 'button'; again.setAttribute('data-again', '');
  done.append(el('h3', '', T.done.title), dl, next, el('p', 'sb-small', SiteConsent.t('demo.label')), again);
  host.replaceChildren(form, done);

  const pick = picker(slotBox, { job, onPick() {} });
  const draw = () => {
    const s = settings(), was = job()[0], open = cfg.jobs.map(j => j.name).filter(n => !s.closedJobs.includes(n));
    svcGrid.replaceChildren(...open.map(n => { const l = el('label', 'sb-opt'), i = el('input'), f = el('span', 'sb-face'); i.type = 'radio'; i.name = 'sb_service'; i.value = n; i.checked = n === was || open.length === 1; i.addEventListener('change', () => { svcErr.textContent = ''; }); f.append(el('span', 'sb-b', n)); l.append(i, f); return l; }));
    svc.hidden = !open.length; btn.textContent = s.approval ? T.submitApproval : T.submit; pick.draw(); sec.hidden = !s.on;
    const any = open.length && pick.check(); who.hidden = btn.hidden = !any; $$('.cx-block,.cx-demo', form).forEach(n => { n.hidden = !any; });
    if (!open.length) { pick.root.querySelector('.sb-body').hidden = true; const c = pick.root.querySelector('.sb-closed'); c.hidden = false; c.replaceChildren(el('span', '', T.noTimes + ' '), link(nb(`${T.callNow} ${site.phone}`), TEL, 'sb-tel')); }
  };
  const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  name.i.addEventListener('input', () => name.show('')); phone.i.addEventListener('input', () => phone.show(''));
  form.addEventListener('submit', e => {
    e.preventDefault(); const E = T.errors, j = job()[0];
    const a = name.show(name.i.value.trim() ? '' : E.name), b = phone.show(digits(phone.i.value).length === 10 ? '' : E.phone);
    svcErr.textContent = j ? '' : E.service;
    const ok = !!j && !!pick.slot && a && b, lead = SiteConsent.submit(form, ok);
    if (!ok) { if (!pick.slot) pick.miss(); if (!j) svcGrid.querySelector('input')?.focus(); else if (pick.slot) (a ? phone : name).i.focus(); return; }
    if (!lead) return;
    const k = lead.booking; dl.replaceChildren(row(L.service, k.service), row(L.day, k.day), row(L.window, k.window), row(L.status, statusText(k)), row(L.name, lead.name), row(L.phone, nb(lead.phone)));
    next.textContent = nextText(k); form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'nearest' });
  });
  again.addEventListener('click', () => { form.reset(); svcErr.textContent = ''; name.show(''); phone.show(''); pick.clear(); draw(); done.hidden = true; form.hidden = false; svcGrid.querySelector('input')?.focus(); });
  hand(form, pick, job); SiteConsent.attach(form); draw();
  return draw;
}

/* ---------- Inside a site's own booking form: takes over its timing questions and nothing else ---------- */
function takeOver() {
  const form = document.querySelector('#book-form, form[data-booking]'), T = B.customer, [main, ...rest] = cfg.time, by = n => $$(`[name="${n}"]`, form);
  const box = i => i.closest('.days, .strip, .chips, .field') || i, shownPanel = n => !n.closest('[data-panel][hidden]');
  let stash = [], undoDone = [], live = false, booked = false;
  const out = (node, put) => { const mark = document.createComment('booking'); node.replaceWith(mark, ...(put ? [put] : [])); stash.push(() => { if (put) put.remove(); mark.replaceWith(node); }); };
  const swap = (get, set, value) => { const old = get(); set(value); stash.push(() => set(old)); };

  /* which of the site's own services is picked, named the way the owner page lists it */
  const job = () => {
    const kind = form.querySelector('[name=kind]:checked'), whole = cfg.jobs.find(j => j.kind && kind && j.kind === kind.value); if (whole) return [whole.name];
    return by(cfg.service).filter(i => shownPanel(i) && (i.tagName === 'SELECT' || i.checked)).map(i => (cfg.jobs.find(j => j.value === i.value && (!j.panel || i.closest(`#${j.panel}, [data-panel="${j.panel}"]`))) || { name: cap(i.value) }).name);
  };
  const slotHost = el('div', 'sb-slot');
  let proxy = null;
  const pick = picker(slotHost, { job, onPick() {
    if (!proxy) return; const s = pick && pick.slot, was = proxy.checked && proxy.value;
    proxy.checked = !!s; proxy.value = s ? `${s.day}, ${s.window}` : ''; if (s && was !== proxy.value) proxy.dispatchEvent(new Event('change', { bubbles: true }));
  } });
  const applies = () => live && shownPanel(slotHost);

  const mount = () => {
    const first = by(main)[0], set = first.closest('fieldset');
    rest.forEach(n => by(n).slice(0, 1).forEach(i => {
      const c = box(i), f = c.closest('fieldset'), step = f && f.parentElement;
      if (f && f !== set) { const alone = step.matches('.step') && ![...step.children].some(x => x !== f); out(alone ? step : f); }
      else { const e = form.querySelector(`[data-err="${n}"]`); if (e) out(e);
        /* hidden fields stay on the page, because the site's own script writes to them */
        const keep = $$('input[type=hidden]', c), bin = el('span'); bin.hidden = true; keep.forEach(h => out(h)); out(c, bin); bin.append(...keep); }
    }));
    if (set) {
      out(box(first), slotHost);
      /* the calendar needs the full width. On forms laid out as three columns, the other steps then stack with it */
      const steps = [...set.parentElement.children].filter(n => n.matches('.step')), wide = steps.length > 2 ? steps : [set];
      wide.forEach(n => n.classList.add('sb-host')); stash.push(() => wide.forEach(n => n.classList.remove('sb-host')));
      const lg = set.querySelector('legend'), t = lg && [...lg.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).pop();
      if (t) swap(() => t.data, v => { t.data = v; }, T.title);
      const named = set.dataset.row ? set : set.querySelector('[data-row]'); if (named) swap(() => named.dataset.row, v => { named.dataset.row = v; }, T.done.labels.day);
      /* forms that read one named answer get the picked slot under that name. The others read whatever is checked in the box */
      if (!set.hasAttribute('data-req')) { proxy = el('input'); proxy.type = 'radio'; proxy.name = main; proxy.value = ''; proxy.hidden = true; proxy.tabIndex = -1; proxy.className = 'sb-proxy'; slotHost.append(proxy); stash.push(() => { proxy.remove(); proxy = null; }); }
    } else {
      /* a fill-in-the-blanks sentence: drop its "when" blank and put the picker under it */
      const line = first.parentElement, l = form.querySelector(`label[for="${first.id}"]`); if (l) out(l); out(first); line.after(slotHost); stash.push(() => slotHost.remove());
    }
    if (!settings().approval) {
      const area = form.closest('section, dialog'), walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
      nodes.forEach(n => T.replace.forEach(([a, b]) => { if (n.data.includes(a)) swap(() => n.data, v => { n.data = v; }, n.data.replace(a, b)); }));
    }
    live = true;
  };
  const unmount = () => { live = false; stash.reverse().forEach(f => f()); stash = []; };
  const draw = () => { if (live) unmount(); if (settings().on) { mount(); pick.draw(); } };

  /* runs before the site's own handler: no moving on, and no sending, until a window is picked */
  const stop = e => {
    if (!applies() || !slotHost.getClientRects().length || (pick.check() && pick.slot)) return;
    const needs = by(cfg.service); if (needs.length && needs[0].getClientRects().length && !job().length) return; /* the site asks for its service first */
    e.preventDefault(); e.stopImmediatePropagation(); pick.miss();
  };
  addEventListener('click', e => { if (e.target.closest?.('[data-next]') && form.contains(e.target)) stop(e); }, true);
  addEventListener('submit', e => { if (e.target === form) stop(e); }, true);
  const again = () => { undoDone.forEach(f => f()); undoDone = []; booked = false; pick.clear(); };
  form.addEventListener('reset', () => setTimeout(again));
  form.addEventListener('change', () => pick.check());
  /* links elsewhere on the page can pick a service or reopen the form without a change event */
  document.addEventListener('click', () => setTimeout(() => { if (booked && form.getClientRects().length) again(); else pick.check(); }));
  hand(form, pick, job, applies);

  document.addEventListener('consent:lead', e => {
    const { form: f, lead } = e.detail; if (f !== form) return;
    undoDone.forEach(u => u()); undoDone = []; if (!lead.booking) return;
    booked = true; const L = T.done.labels, b = lead.booking;
    $$('.done, [data-done], [id$=-done]', form.parentElement).filter(n => !n.hidden && !n.contains(form)).forEach(area => {
      const dl = area.querySelector('dl'); if (!dl) return; const add = (k, v) => { const r = row(k, v); dl.append(r); undoDone.push(() => r.remove()); };
      if (b.service && !b.service.includes(', ') && !dl.textContent.toLowerCase().includes(b.service.replace(/^.*: /, '').toLowerCase())) add(L.service, b.service);
      if (!dl.textContent.includes(b.day)) add(L.day, b.day); if (!dl.textContent.includes(b.window)) add(L.window, b.window); add(L.status, statusText(b));
      const p = area.querySelector('.next') || $$('p', area).find(x => /^Next step:/.test(x.textContent));
      if (p) { const old = [...p.childNodes]; p.replaceChildren(nextText(b)); undoDone.push(() => p.replaceChildren(...old)); }
    });
  });
  draw();
  return draw;
}

/* ---------- Owner page ---------- */
function owner(host) {
  const O = B.owner, redraw = [], set = patch => { save(patch); redraw.forEach(f => f()); };
  const tick = (label, get, put, cls = '') => { const l = el('label', 'sb-tick ' + cls), i = el('input'); i.type = 'checkbox'; i.addEventListener('change', () => put(i.checked)); redraw.push(() => { i.checked = get(); }); l.append(i, el('span', '', label)); return [l, i]; };
  const flip = (list, v, on) => on ? list.filter(x => x !== v) : [...list.filter(x => x !== v), v];
  const h2 = el('h2', '', O.title); h2.id = 'h-booking';

  const [sw, swIn] = tick(O.toggle, () => settings().on, on => set({ on }), 'sb-switch'), state = el('b', 'sb-state'), now = el('p', 'sb-now'); swIn.setAttribute('role', 'switch'); sw.append(state); now.setAttribute('role', 'status');
  redraw.push(() => { const on = settings().on; state.textContent = on ? O.on : O.off; now.textContent = on ? O.stateOn : O.stateOff; });
  const go = link(O.view, '../#' + (cfg.mode === 'section' ? 'pick-a-time' : cfg.anchor || ''), 'sb-view'); if (go.hash === '') go.href = '../'; redraw.push(() => { go.hidden = !settings().on; });
  const main = el('div', 'sb-card'); main.append(sw, now, go);

  const box = (title, items) => { const f = el('fieldset', 'sb-set'), g = el('div', 'sb-ticks'); g.append(...items); f.append(el('legend', 'sb-label', title), g); return f; };
  const wins = box(O.windows, B.calendar.windows.map(w => tick(w.label, () => !settings().closedWindows.includes(w.id), on => set({ closedWindows: flip(settings().closedWindows, w.id, on) }))[0]));
  const jobs = box(O.jobs, cfg.jobs.map(j => tick(j.name, () => !settings().closedJobs.includes(j.name), on => set({ closedJobs: flip(settings().closedJobs, j.name, on) }))[0]));
  const [ap] = tick(O.approval, () => settings().approval, approval => set({ approval })), warn = el('p', 'sb-closed', O.nothingOpen); warn.setAttribute('role', 'status');
  const rules = el('fieldset', 'sb-card sb-rules'); rules.append(el('legend', 'vh sb-vh', O.settingsTitle), el('h3', '', O.settingsTitle), el('p', '', O.settingsIntro), wins, jobs, ap, el('p', 'sb-small', O.approvalNote), warn);
  redraw.push(() => { const s = settings(); rules.disabled = !s.on; warn.hidden = !(B.calendar.windows.every(w => s.closedWindows.includes(w.id)) || cfg.jobs.every(j => s.closedJobs.includes(j.name))); });

  const sync = el('div'), cals = el('ul', 'sb-cals'); cals.append(...B.owner.calendars.map(c => el('li', '', c))); sync.append(el('h3', '', O.syncTitle), el('p', '', O.sync), cals);
  const help = el('div'), pts = el('ul', 'sb-points'); O.assistant.forEach(([b, s]) => { const li = el('li'); li.append(el('b', '', b), el('span', '', s)); pts.append(li); }); help.append(el('h3', '', O.assistantTitle), pts);
  const cols = el('div', 'sb-cols'), more = el('div', 'sb-more'); more.append(sync, help); cols.append(main, rules);
  host.classList.add('sb-owner'); host.replaceChildren(h2, el('p', 'sb-price', O.price), el('p', 'sb-intro', fill(O.intro)), cols, more, el('p', 'sb-small', O.demoNote));
  const draw = () => redraw.forEach(f => f()); draw();
  const L = B.customer.done.labels;
  SiteConsent.addRows(l => l.booking ? [[L.service, l.booking.service], [L.day, l.booking.day], [L.window, l.booking.window], [L.status, statusText(l.booking)]] : []);
  return draw;
}

/* ---------- Look: borrows the site's own font and colors ---------- */
const CSS_TEXT = `
.sb,.sb-form,.sb-done,.sb-owner{min-width:0;text-align:left;color:inherit}.sb [hidden],.sb-form [hidden],.sb-owner [hidden],.sb-form[hidden],.sb-done[hidden],.sb-proxy{display:none!important}
.sb-host{grid-column:1/-1;min-width:0}.sb-slot{width:100%;min-width:0;margin:0 0 6px}
.sb{container-type:inline-size;display:grid;gap:14px}@container(max-width:330px){.sb-days .sb-face .sb-b{font-size:13.5px;letter-spacing:-.01em}.sb-days .sb-face .sb-s{font-size:12.5px}.sb-days{gap:4px}.sb-wins .sb-face .sb-b{font-size:14.5px}}.sb>*,.sb-body>*{min-width:0}.sb p,.sb-form p,.sb-done p,.sb-owner p{max-width:none;margin:0;color:inherit;letter-spacing:normal;text-transform:none}
.sb .sb-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
.sb .sb-tag{padding:5px 11px;border:1.5px dashed currentColor;border-radius:6px;font-size:14px;font-weight:700;line-height:1.35}
.sb .sb-small,.sb-form .sb-small,.sb-done p.sb-small,.sb-owner p.sb-small{font-size:14px;font-weight:400;line-height:1.45}
.sb .sb-urgent{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;padding:12px 14px;border:1.5px solid currentColor;border-radius:8px;font-size:16px;font-weight:600;line-height:1.35}
.sb .sb-urgent>span{flex:1 1 180px}
.sb a.sb-call{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:8px 16px;border:0;border-radius:8px;background:#b3201c;color:#fff;font-size:16px;font-weight:700;line-height:1.2;text-decoration:none;white-space:nowrap;box-shadow:0 0 0 1.5px #fff}
.sb a.sb-tel{color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
.sb p.sb-closed,.sb-owner p.sb-closed{padding:12px 14px;border:1.5px dashed currentColor;border-radius:8px;font-size:16px;line-height:1.45}
.sb-body{display:grid;gap:14px}
.sb p.sb-label,.sb-form .sb-label,.sb-owner .sb-label{float:none;display:block;width:auto;margin:0 0 8px;padding:0;border:0;font:inherit;font-size:16px;font-weight:700;line-height:1.35;letter-spacing:normal;text-transform:none;color:inherit}
.sb-grid{display:grid;gap:8px}.sb-days{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.sb-wins{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.sb-svcs{grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr))}
.sb-grid .sb-opt{position:relative;display:block;width:auto;min-width:0;min-height:0;margin:0;padding:0;border:0;background:none;box-shadow:none;color:inherit;cursor:pointer;transform:none}
.sb-grid .sb-opt input{-webkit-appearance:none!important;appearance:none!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;clip:auto!important;clip-path:none!important;cursor:inherit}
.sb-grid .sb-opt .sb-face{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-sizing:border-box;width:100%;height:100%;min-height:50px;margin:0;padding:7px 3px;border:1.5px solid color-mix(in srgb,currentColor 55%,transparent);border-radius:8px;background:none;box-shadow:none;color:inherit;text-align:center;letter-spacing:normal;text-transform:none}
.sb-svcs .sb-opt .sb-face{align-items:flex-start;padding:8px 13px;text-align:left}
.sb-face span{all:unset;display:block;max-width:100%;overflow-wrap:anywhere}.sb-face .sb-b{font-size:15.5px;font-weight:700;line-height:1.25}.sb-face .sb-s{font-size:13px;font-weight:500;line-height:1.3}
.sb-grid .sb-opt input:checked+.sb-face{border-color:currentColor;background:color-mix(in srgb,currentColor 13%,transparent);box-shadow:inset 0 0 0 2px currentColor}
.sb-grid .sb-opt input:focus-visible+.sb-face{outline:3px solid #3b82f6;outline-offset:2px}
.sb-grid .sb-off{cursor:not-allowed}.sb-grid .sb-off .sb-face{border-style:dashed;border-color:color-mix(in srgb,currentColor 35%,transparent)}.sb-off .sb-face span{opacity:.75}.sb-off .sb-b{text-decoration:line-through}
.sb p.sb-note{font-size:15px;font-weight:600}.sb p.sb-note:empty{display:none}
.sb p.sb-err,.sb-form p.sb-err{width:fit-content;margin:6px 0 0;padding:6px 10px;border-radius:6px;background:#fff;color:#a3140f;font-size:15px;font-weight:600;line-height:1.35}.sb p.sb-err:empty,.sb-form p.sb-err:empty{display:none}
.sb p.sb-err{margin:0}
.sb-form{display:grid;gap:24px;max-width:760px}.sb-form>*{min-width:0;margin:0}.sb-set{display:block;min-width:0;margin:0;padding:0;border:0;background:none}
.sb-who>.sb-label{margin-bottom:10px}.sb-field+.sb-field{margin-top:14px}.sb-field label{display:block;margin:0 0 6px;padding:0;font-size:16px;font-weight:600;color:inherit}
.sb-form input.sb-in{display:block;box-sizing:border-box;width:100%;min-height:50px;margin:0;padding:10px 13px;border:1.5px solid color-mix(in srgb,currentColor 60%,transparent);border-radius:8px;background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;font:inherit;font-size:17px}
.sb-form input.sb-in:focus-visible{outline:3px solid #3b82f6;outline-offset:2px}.sb-form input[aria-invalid=true]{border-color:currentColor;border-width:2px}
.sb-form .sb-submit{justify-self:start;min-height:52px}.sb-form p.cx-demo{margin:0}.sb-form .cx-block{margin:0}
.sb-done{max-width:760px;padding:22px;border:2px solid currentColor;border-radius:10px}.sb-done h3{margin:0 0 12px;font-size:25px;line-height:1.2;color:inherit}
.sb-done dl{margin:0 0 14px}.sb-done dl>div{display:grid;grid-template-columns:minmax(0,8rem) minmax(0,1fr);gap:12px;padding:9px 0;border-top:1px solid color-mix(in srgb,currentColor 25%,transparent)}.sb-done dt,.sb-done dd{margin:0;font-size:16px;line-height:1.4}.sb-done dd{font-weight:700;overflow-wrap:anywhere}
.sb-done p+p{margin-top:8px}.sb-again{min-height:48px;margin-top:16px;padding:10px 18px;border:1.5px solid currentColor;border-radius:8px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}
.sb-owner h2{margin:0 0 14px}.sb-owner h3{margin:0 0 8px;font-size:21px;line-height:1.25;color:inherit}.sb-owner p.sb-price{width:fit-content;margin:0 0 16px;padding:7px 13px;border:2px solid currentColor;border-radius:7px;font-size:16px;font-weight:700;line-height:1.3}
.sb-owner p.sb-intro{max-width:44rem;margin:0 0 24px}
.sb-cols,.sb-more{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start;margin:0 0 28px}.sb-more{gap:28px 40px}.sb-cols>*,.sb-more>*{min-width:0}
.sb-card{box-sizing:border-box;margin:0;padding:18px;border:1.5px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:10px}.sb-rules{display:grid;gap:14px}.sb-rules:disabled{opacity:.6}
.sb-vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sb-ticks{display:grid;gap:2px 16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))}
.sb-owner .sb-tick{display:grid;grid-template-columns:22px minmax(0,1fr);gap:10px;align-items:center;width:auto;min-height:44px;margin:0;padding:4px 0;border:0;background:none;color:inherit;font-size:16px;font-weight:500;line-height:1.35;cursor:pointer}
.sb-owner .sb-tick input{-webkit-appearance:auto;appearance:auto;position:static;opacity:1;width:22px;height:22px;min-height:0;margin:0;accent-color:#1d5fd0;color-scheme:light;cursor:pointer}.sb-owner input:focus-visible{outline:3px solid #3b82f6;outline-offset:2px}
.sb-owner .sb-switch{grid-template-columns:54px minmax(0,1fr) auto;font-size:18px;font-weight:700}
.sb-owner .sb-switch input{-webkit-appearance:none;appearance:none;position:relative;width:54px;height:30px;border:2px solid currentColor;border-radius:15px;background:none}
.sb-owner .sb-switch input::before{content:"";position:absolute;top:4px;left:4px;width:18px;height:18px;border-radius:50%;background:currentColor;transition:transform .15s}
.sb-owner .sb-switch input:checked{border-color:#1a7f45;background:#1a7f45}.sb-owner .sb-switch input:checked::before{background:#fff;transform:translateX(24px)}
@media(prefers-reduced-motion:reduce){.sb-owner .sb-switch input::before{transition:none}}
.sb-owner .sb-now{margin:10px 0 0;font-size:16px}.sb-owner a.sb-view{display:inline-flex;align-items:center;min-height:44px;margin-top:6px;color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.sb-owner ul{margin:0;padding:0;list-style:none}.sb-owner li{display:block;margin:0;padding:0;border:0;list-style:none;color:inherit}.sb-owner li::before{content:none}
.sb-cals{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px!important}.sb-owner .sb-cals li{padding:7px 12px;border:1.5px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:7px;font-size:15px;font-weight:600}
.sb-owner .sb-points{display:grid;gap:12px}.sb-points b,.sb-points span{display:block}.sb-points span{font-size:16px;line-height:1.5}
.ow-booking{padding-block:clamp(36px,6vw,72px)}`;

const style = el('style'); style.textContent = CSS_TEXT; document.head.append(style);
const dom = new Promise(r => document.readyState === 'complete' || document.readyState === 'interactive' && performance.getEntriesByType('navigation')[0]?.domContentLoadedEventStart ? r() : document.addEventListener('DOMContentLoaded', r, { once: true }));
/* If this can't load, the section stays hidden and a site's own form keeps its original timing questions. */
Promise.all([fetch(new URL('booking.json', HERE), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('booking.json ' + r.status); return r.json(); }), dom]).then(async ([json]) => {
  await SiteConsent.ready; B = json;
  const own = document.querySelector('[data-booking-owner]'), mount = document.querySelector('[data-booking-mount]');
  const draw = own ? owner(own) : mount ? section(mount) : cfg.mode === 'form' ? takeOver() : null; if (!draw) return;
  /* a change on the owner page shows up here right away, and when this page comes back from the back button */
  addEventListener('storage', e => { if (e.key === KEY || e.key === LEADS || e.key === null) draw(); });
  addEventListener('pageshow', e => { if (e.persisted) draw(); });
  if (!own && location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.contains(mount)) t.scrollIntoView(); }
  document.documentElement.setAttribute('data-booking-ready', '');
}).catch(e => console.error('Self-booking did not load.', e));
})();
