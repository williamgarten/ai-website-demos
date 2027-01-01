#!/usr/bin/env node
/* Adds the shared sticky-bar hooks to the demo sites: every *-v2 and *-upgrade folder, and clarks-heating-v5.
   Usage: node tools/sticky-bar-rollout.mjs [folder that holds the sites] [--only slug,slug] [--check]
   Default folder: this repo. Safe to re-run: it takes out its own earlier hooks first, edits only index.html,
   and refuses to write a page if anything but the hooks would change. See sticky-bar/README.md. */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), check = args.includes('--check'), oi = args.indexOf('--only');
const only = oi >= 0 ? args[oi + 1].split(',') : null;
const dirArg = args.find((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1));
const ROOT = resolve(dirArg || join(dirname(fileURLToPath(import.meta.url)), '..'));

/* heroes whose buttons aren't simply "the first call or booking button". null = the hero has none, so the bar always shows */
const CTA = {
  'arrigoni-plumbing-upgrade': null,
  'cromwell-energy-upgrade': ['<a class="btn white" href="#book" id="order"', /<a class="btn[^"]*" href="tel:/], /* order oil, and further down the hero, call */
  'dpc-garage-doors-upgrade': [/<a class="btn inv" href="tel:/] /* the #book links above it are behind the closed door */
};
const GROUP = /<(?:div|p) class="(?:cta|acts|row)"(?=>\s*<(?:a|button)\b)/, BUTTON = /<a class="(?:btn|bigtel)\b[^"]*" href="(?:tel:|#book)/;

/* the widest screen where the site's own stylesheet still has the dock as a bar across the bottom */
function barMedia(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const at = re => { const m = re.exec(css); return m && m[1]; }, block = '\\{(?:[^{}]*\\{[^{}]*\\})*?[^{}]*?\\.dock\\{';
  const max = at(new RegExp(`@media ?\\(max-width: ?([\\d.]+(?:px|rem))\\)${block}`)); if (max) return `(max-width:${max})`;
  const min = at(new RegExp(`@media ?\\(min-width: ?([\\d.]+(?:px|rem))\\)${block}`)); if (!min) return null;
  return `(max-width:${+(parseFloat(min) - (min.endsWith('rem') ? .01 : .02)).toFixed(2)}${min.replace(/[\d.]+/, '')})`;
}

const strip = h => h.replace(/<script src="[^"]*sticky-bar\/sticky-bar\.js"[^>]*><\/script>\n/g, '').replace(/ data-(?:sticky-bar|hero-cta)(?=[ >])/g, '');
let problems = 0, changed = 0;
const sites = readdirSync(ROOT).filter(d => (/-(v2|upgrade)$/.test(d) || d === 'clarks-heating-v5') && existsSync(join(ROOT, d, 'index.html')) && (!only || only.includes(d)));
for (const slug of sites) {
  const bad = [], file = join(ROOT, slug, 'index.html'), old = readFileSync(file, 'utf8'), base = strip(old); let h = base;
  /* puts an attribute right after the matched text, which always ends inside an opening tag */
  const mark = (from, re, attr) => { const t = h.slice(from), m = typeof re === 'string' ? (t.includes(re) ? { index: t.indexOf(re), 0: re } : null) : re.exec(t);
    if (!m) return bad.push(`no match for ${re}`); const end = h.indexOf('>', from + m.index); h = `${h.slice(0, end)} ${attr}${h.slice(end)}`; };
  const media = barMedia(readFileSync(join(ROOT, slug, 'styles.css'), 'utf8')); if (!media) bad.push('no breakpoint for .dock');
  const hero = h.search(/<section class="hero[ "]/); if (hero < 0) bad.push('no hero');
  if (!(slug in CTA)) { const t = h.slice(hero), g = t.search(GROUP), b = t.search(BUTTON); mark(hero, g >= 0 && g < b ? GROUP : BUTTON, 'data-hero-cta'); }
  else for (const c of CTA[slug] || []) mark(hero, c, 'data-hero-cta');
  mark(0, /<(?:nav|aside) class="dock[ "]/, 'data-sticky-bar'); if (h.includes('<button type="button" class="fab"')) mark(0, '<button type="button" class="fab"', 'data-sticky-bar');
  const spot = '<script type="application/json" id="site-booking">'; if (h.split(spot).length !== 2) bad.push('no booking hook to go before');
  h = h.replace(spot, () => `<script src="../sticky-bar/sticky-bar.js" data-bar="${media}"></script>\n${spot}`);
  if (strip(h) !== base) bad.push('more than the hooks would change');
  if (bad.length) { problems += bad.length; console.error(`${slug}: left alone: ${bad.join('; ')}`); continue; }
  if (h === old) continue;
  changed++; if (check) console.log('would change ' + slug); else writeFileSync(file, h);
}
console.log(`${sites.length} sites, ${changed} files ${check ? 'would change' : 'changed'}, ${problems} problems`);
process.exit(problems || (check && changed) ? 1 : 0);
