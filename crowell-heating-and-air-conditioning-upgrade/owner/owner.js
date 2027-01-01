/* Hours-saved and front-desk workload estimates. Runs in this tab only; nothing is sent or saved. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const hrs = n => n.toFixed(1);

/* Share of routine requests handled by online booking and chat. These are assumptions, not results. */
const RAMP = [0, 0.15, 0.30, 0.45, 0.55];
const inputs = ['calls', 'mins', 'missed', 'value', 'rate'].map($);

const update = () => {
  const [calls, mins, missed, value, rate] = inputs.map(i => Number(i.value));
  const tag = calls * mins / 60;                      // hours a week on phone tag today
  const jobs = missed * 4.33 * rate / 100;            // after-hours jobs captured a month
  $('o-calls').textContent = calls;
  $('o-mins').textContent = mins + ' min';
  $('o-missed').textContent = missed;
  $('o-value').textContent = usd(value);
  $('o-rate').textContent = rate + '%';
  $('r-hours').textContent = hrs(tag * RAMP[3]);
  $('r-year').textContent = Math.round(tag * RAMP[3] * 52).toLocaleString('en-US');
  $('r-jobs').textContent = hrs(jobs);
  $('r-sales').textContent = usd(jobs * value);
  RAMP.forEach((share, i) => {
    $('w-' + i).style.width = tag ? (1 - share) * 100 + '%' : '0';
    $('h-' + i).textContent = hrs(tag * (1 - share)) + ' hr';
  });
};
inputs.forEach(i => i.addEventListener('input', update));
update();

/* If a linked logo fails to load, show the name as text instead. */
document.querySelectorAll('img[data-fallback]').forEach(img => {
  const swap = () => { const s = document.createElement('span'); s.className = 'logo-text'; s.textContent = img.dataset.fallback; img.replaceWith(s); };
  if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', swap, { once: true });
});
})();
