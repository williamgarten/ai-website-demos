# Self-booking add-on

The "Pick a time" calendar on the 108 published demo sites, and the "Let customers book themselves" section on their owner pages.

- `booking.json`: all wording, the arrival windows, how many business days to show, and the defaults (on, no approval needed)
- `booking.js`: builds the calendar and the owner controls. It works on top of `../consent/consent.js`, which still owns the contact preference, the opt-in boxes and saving the request.

## Change the wording or settings

Edit `booking.json`, commit and push. Every site picks it up on the next page view. No rebuild is needed. Customer wording must not say "AI". Consent wording stays in `consent/consent.json`.

## How a site is connected

`#site-booking` on the customer and owner page lists that site's own services. `tools/booking-rollout.mjs` fills it from the services already on the page.

- **`*-v2` and `clarks-heating-v5`:** had no booking form, so they get a full section (`data-booking-section`). It starts hidden and shows once the script has loaded.
- **`*-upgrade`:** keep their own booking form. The calendar takes the place of the form's timing questions ("How soon?", "Morning or afternoon?"). The service list, contact fields, consent block and summary stay the site's own. Switched off, or if the script can't load, the original questions come back.

## Settings and storage

The owner's choices are in this browser's `localStorage` under `demo-booking:<site>`. Booked times are saved with the request under `demo-leads:<site>`, as `booking: { service, date, day, windowId, window, approval, status }`. Nothing is sent, and nothing syncs with a real calendar in the demo.

The calendar starts on the next business day and skips weekends and six holidays. Taken windows are made up, but stay the same between reloads. A window booked in this browser shows as taken.

## Rebuilding

- **`*-v2`:** `ai-website-agency-blitz/v5-generator` writes the same hooks.
- **`*-upgrade` and `clarks-heating-v5`:** after replacing any of them, run `node tools/consent-rollout.mjs`, then `node tools/booking-rollout.mjs`. The booking script also covers the v2 folders, is safe to re-run, and refuses to write a page if its `<header>` would change. Pass a folder to patch source copies.
- **Check everything:** `PPTR=<node_modules with puppeteer-core> node tools/booking-check.mjs`. Add `1/4`, `2/4` and so on to run parts side by side.
