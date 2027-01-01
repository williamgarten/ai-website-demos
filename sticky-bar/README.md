# Sticky phone bar

Hides the bottom bar (Call / Book / Chat with us) on the 108 published demo sites until the visitor scrolls past the hero's own buttons. Scrolling back up hides it again. One script, `sticky-bar.js`, does this for every site.

## How a site is connected

| Hook on the customer page | What it means |
| --- | --- |
| `<script src="../sticky-bar/sticky-bar.js" data-bar="(max-width:860px)">` in `<head>` | Loads the script. `data-bar` is the width range where that site's dock is a bar across the bottom. Outside it, nothing changes. Don't add `defer`: the bar would flash on load. |
| `data-sticky-bar` | The bar. On ten upgrades it's also on the "Chat with us" button that sits inside the bar's strip on phones. |
| `data-hero-cta` | The hero's own buttons: the group, or a single button. With more than one, all of them have to be off the top. |

The script sets `data-sticky-bar-state` on `<html>` to `hidden` or `shown`. While hidden, the bar is `visibility:hidden` and `inert`. Page padding stays as it was, so nothing shifts. With reduced motion on, it doesn't slide.

The bar just shows when the page has no `data-hero-cta`, when the browser has no IntersectionObserver, or when the script can't load. `arrigoni-plumbing-upgrade` has no hero buttons, so its bar always shows.

The round chat button on five upgrades (`.chat-fab`) is separate from the bar and stays put.

## Rebuilding

- **`*-v2`:** `ai-website-agency-blitz/v5-generator` writes the same hooks.
- **`*-upgrade` and `clarks-heating-v5`:** after replacing any of them, run the consent and booking rollouts, then `node tools/sticky-bar-rollout.mjs`. It also covers the v2 folders and is safe to re-run. Pass a folder to patch source copies.
- **Check everything:** `PPTR=<node_modules with puppeteer-core> node tools/sticky-bar-check.mjs`. Add `1/4`, `2/4` and so on to run parts side by side.
