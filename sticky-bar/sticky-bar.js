/* Keeps the phone bar (Call / Book / Chat with us) off the first screen. It comes in once the hero's own buttons
   have scrolled off the top, and goes away again when they come back. See README.md in this folder.
   Loaded in <head> without defer, on purpose: it has to run before the first paint or the bar would flash.
   If this file can't load, or the browser has no IntersectionObserver, nothing here runs and the bar just shows. */
(() => {
  const tag = document.currentScript, root = document.documentElement, STATE = 'data-sticky-bar-state';
  if (!tag || !('IntersectionObserver' in window) || !('matchMedia' in window)) return;
  /* data-bar: the widths where this site's dock is a bar across the bottom. Wider than that, the site is left alone */
  const media = tag.dataset.bar || '(max-width:860px)', phone = matchMedia(media);
  const style = document.createElement('style');
  style.textContent = `@media ${media}{
html[${STATE}=hidden] [data-sticky-bar]{visibility:hidden!important;transform:translateY(calc(100% + 1rem))!important;pointer-events:none!important}
@media (prefers-reduced-motion:no-preference){
html[${STATE}=shown] [data-sticky-bar]{transition:transform .25s ease-out}
html[${STATE}=hidden] [data-sticky-bar]{transition:transform .2s ease-in,visibility 0s .2s}}
@media (prefers-reduced-motion:reduce){html[${STATE}] [data-sticky-bar]{transition:none!important}}}`;
  document.head.append(style);
  root.setAttribute(STATE, 'hidden');

  const start = () => {
    const bars = document.querySelectorAll('[data-sticky-bar]'), group = [...document.querySelectorAll('[data-hero-cta]')], inView = new Set(group);
    /* visibility:hidden already takes the links out of the tab order. inert does it at once, before the slide-out ends */
    const sync = () => bars.forEach(b => { b.inert = phone.matches && root.getAttribute(STATE) === 'hidden'; });
    const set = state => { root.setAttribute(STATE, state); sync(); };
    phone.addEventListener?.('change', sync);
    /* no buttons in the hero: nothing to wait for */
    if (!group.length) return set('shown');
    sync();
    /* the bottom margin makes "further down the page" count as in view. So only leaving by the top shows the bar,
       and a jump from above the buttons to below them, with no stop in between, still gets noticed */
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting || e.boundingClientRect.bottom > 0 ? inView.add(e.target) : inView.delete(e.target));
      set(inView.size ? 'hidden' : 'shown');
    }, { rootMargin: '0px 0px 1000000px 0px' });
    group.forEach(n => io.observe(n));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
