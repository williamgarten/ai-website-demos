/* Missed-call calculator and sample follow-up texts. Runs in this tab only. */
(() => {
'use strict';
const $ = id => document.getElementById(id), usd = n => '$' + Math.round(n).toLocaleString('en-US');
const ins = ['calls', 'ticket', 'rate'].map($);
const upd = () => { const [c, t, r] = ins.map(i => +i.value), won = c * 4.33 * r / 100;
  $('o-calls').textContent = c; $('o-ticket').textContent = usd(t); $('o-rate').textContent = r + '%';
  $('r-missed').textContent = (c * 4.33).toFixed(1); $('r-won').textContent = won.toFixed(1); $('r-month').textContent = usd(won * t); $('r-year').textContent = usd(won * t * 12); };
ins.forEach(i => i.addEventListener('input', upd)); upd();
const tabs = [...$('stages').children], steps = [...$('thread').children];
const pick = (i, focus) => { tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); steps.forEach((s, k) => { s.hidden = k > i; }); $('thread').setAttribute('aria-labelledby', 'st' + i); if (focus) tabs[i].focus(); };
tabs.forEach((b, i) => { b.addEventListener('click', () => pick(i)); b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });
pick(0);
})();
