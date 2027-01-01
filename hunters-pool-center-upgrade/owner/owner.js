/* Workload estimate. Runs in this tab only; nothing is sent or saved. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const ROUTINE = 0.4;  // assumed share of calls that booking and chat could take
const REPLY = 0.5;    // assumed share of missed after-hours callers who would leave details
const WEEKS = 4.33;
const ids = ['calls', 'mins', 'late', 'lost'];
const update = () => {
  const [calls, mins, late, lost] = ids.map(i => Number($(i).value));
  $('o-calls').textContent = calls;
  $('o-mins').textContent = mins + ' min';
  $('o-late').textContent = late;
  $('o-lost').textContent = lost + '%';
  const now = calls * mins / 60 * WEEKS;
  $('r-now').textContent = now.toFixed(1);
  $('r-hours').textContent = (now * ROUTINE).toFixed(1);
  $('r-leads').textContent = Math.round(late * lost / 100 * REPLY * WEEKS);
};
ids.forEach(i => $(i).addEventListener('input', update));
update();
document.querySelectorAll('img[data-fallback]').forEach(img => {
  const swap = () => { const s = document.createElement('span'); s.className = 'logo-text'; s.textContent = img.dataset.fallback; img.replaceWith(s); };
  if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', swap, { once: true });
});
})();
