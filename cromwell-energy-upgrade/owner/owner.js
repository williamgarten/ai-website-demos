/* Illustrative workload estimates. Runs in this tab only; nothing is sent or saved. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const ins = ['calls', 'mins', 'share', 'after', 'kept'].map($);
const update = () => {
  const [calls, mins, share, after, kept] = ins.map(i => Number(i.value));
  const month = 52 / 12;
  const total = calls * mins / 60 * month, saved = total * share / 100;
  $('o-calls').textContent = calls; $('o-mins').textContent = mins + ' min'; $('o-share').textContent = share + '%';
  $('o-after').textContent = after; $('o-kept').textContent = kept + '%';
  $('r-hours').textContent = saved.toFixed(1);
  $('r-leads').textContent = Math.round(after * month * kept / 100);
  $('b-now').textContent = total.toFixed(1) + ' hr'; $('b-then').textContent = (total - saved).toFixed(1) + ' hr';
  $('w-then').style.width = (100 - share) + '%';
};
ins.forEach(i => i.addEventListener('input', update)); update();
document.querySelectorAll('img[data-fallback]').forEach(img => {
  const swap = () => { const s = document.createElement('span'); s.className = 'logo-text'; s.textContent = img.dataset.fallback; img.replaceWith(s); };
  if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', swap, { once: true });
});
})();
