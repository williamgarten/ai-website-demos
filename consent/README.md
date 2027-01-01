# Shared consent wording

All contact-preference, SMS, newsletter, AI-chat disclosure, privacy-policy and SMS-terms wording for the 108 published demo sites lives in **`consent.json`**. Nothing is copied into the sites.

- `consent.json`: the wording, plus the simulated sample leads on the owner pages
- `consent.js`: puts that wording on each page, checks the forms, and keeps demo requests in the browser

## Change the wording

1. Edit `consent.json`.
2. Change `"version"` (for example `2027-02-10.1`). Each captured request records the version it was given under, so never reuse one.
3. If the privacy policy or SMS terms changed, update their `"effective"` dates.
4. Commit and push. Every site picks it up on the next page view, once GitHub Pages finishes publishing. No rebuild is needed.

`tools/consent-check.mjs` has its own typed-out copy of the required wording. If you change required wording on purpose, change it there too.

Blanks you can use: `[Business]`, `{phone}`, `{email}`, `{address}`. A missing email or address shows as a highlighted `[email address]` or `[mailing address]`. The words "Privacy Policy" and "SMS Terms" turn into links to that site's own pages.

## How a site is connected

Each page has a small JSON block (`#site-consent`) with the site's slug, business name, phone, and verified email and address (or `null`), followed by `consent.js`. The script finds `consent.json` from its own address, so it works from `/<site>/`, `/<site>/owner/`, `/<site>/privacy/` and `/<site>/sms-terms/`.

- Every form with a phone field gets the consent fields. Chat text boxes and town-only forms don't.
- The site's own submit code calls `SiteConsent.submit(form, ok)`. It returns the lead, or `false` if something is missing.
- `data-consent-chat`, `data-consent-doc` and `data-consent-owner` mark where the chat notice, legal pages and owner section go.
- If the wording can't load, forms and chat stay closed and show the phone number.

## Demo only

Nothing is sent. Requests are stored in this browser's `localStorage` under `demo-leads:<site>` and show up on that site's owner page, which also has a button to clear them. A live site needs a server to record IP addresses, keep the consent log for 5 years and process opt-outs. Have a lawyer review the wording before any site goes live.

## Rebuilding

- **`*-v2` sites:** `ai-website-agency-blitz/v5-generator` writes the hooks and the two legal pages.
- **`*-upgrade` sites and `clarks-heating-v5`:** run `node tools/consent-rollout.mjs` from this repo after replacing any of them. It edits the files in place, is safe to re-run, and doesn't touch videos or images. Pass a folder to patch source copies instead. Preview from this repo, since the sites need `../consent/`.
- **Self-booking:** run `node tools/booking-rollout.mjs` after the consent rollout. See `booking/README.md`.
- **Check everything:** `PPTR=<node_modules with puppeteer-core> node tools/consent-check.mjs`
- **Retake the seven swapped "after" pictures:** `PPTR=... node tools/after-shots.mjs`
