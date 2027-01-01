#!/usr/bin/env node
/* Retakes owner/after.jpg from the current customer page, in the same format each owner page already uses. Never touches before.jpg.
   PPTR=<node_modules with puppeteer-core> node tools/after-shots.mjs [slug ...] */
import { createRequire } from 'node:module'; import { writeFileSync, readFileSync, existsSync, statSync, createReadStream } from 'node:fs'; import { createServer } from 'node:http'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const pp = createRequire(process.env.PPTR + '/')('puppeteer-core'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/* duo = desktop and phone side by side, 1100x688. wide = one desktop screen, 1100x688 */
const SITES = { 'family-pest-control-upgrade': 'duo', 'mull-bros-upgrade': 'duo', 'dpc-garage-doors-upgrade': 'duo', 'medina-sewer-drain-cleaning-services-upgrade': 'duo', 'a-1-quality-rooter-upgrade': 'duo', 'cromwell-energy-upgrade': 'duo', 'ugo-digrazia-ac-and-heating-upgrade': 'wide' };
/* these heroes put the video lower down, so the desktop shot takes in more of the page */
const WIDTH = { 'a-1-quality-rooter-upgrade': 1640, 'medina-sewer-drain-cleaning-services-upgrade': 1440, 'cromwell-energy-upgrade': 1290 }, BACKDROP = { 'cromwell-energy-upgrade': '#d4d6e0' };
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const srv = createServer((q, r) => { let p = join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { r.writeHead(404); return r.end(); } const n = statSync(p).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : n - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m ? { 'content-range': `bytes ${a}-${z}/${n}` } : {}) }); createReadStream(p, { start: a, end: z }).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/`;
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const uri = (buf, t) => `data:image/${t};base64,${Buffer.from(buf).toString('base64')}`;
async function grab(slug, width, height, scale) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width, height, deviceScaleFactor: scale, isMobile: width < 500, hasTouch: width < 500 });
  await p.goto(BASE + slug + '/', { waitUntil: 'load', timeout: 30000 }); await p.evaluate(() => document.fonts.ready.then(() => 1));
  const film = await p.waitForSelector('.hl-video.on', { timeout: 8000 }).then(() => true, () => false); await new Promise(r => setTimeout(r, 1200));
  const broken = await p.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth && i.loading !== 'lazy').length);
  const s = await p.screenshot({ type: 'png' }); console.log(slug, width, film ? 'video showing' : 'still picture', broken ? broken + ' images missing' : ''); await ctx.close(); return s;
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SITES);
for (const slug of names) {
  const out = join(ROOT, slug, 'owner/after.jpg'), kind = SITES[slug], p = await b.newPage();
  if (kind === 'wide') { await p.setViewport({ width: 1100, height: 688 }); await p.setContent(`<body style="margin:0"><img src="${uri(await grab(slug, 1100, 688, 1), 'png')}" style="width:1100px;display:block">`); }
  else {
    const w = WIDTH[slug] || 1180;
    const [d, m] = await Promise.all([grab(slug, w, Math.round(w * 567 / 712), 1.5), grab(slug, 390, 823, 2)]);
    await p.setViewport({ width: 1100, height: 688 }); await p.setContent(`<canvas width=1 height=1 hidden></canvas><img id=o src="${uri(readFileSync(out), 'jpeg')}" hidden>`);
    /* keep the backdrop color the page already had */
    const bg = BACKDROP[slug] || await p.evaluate(async () => { const i = document.querySelector('#o'), c = document.querySelector('canvas').getContext('2d'); await i.decode(); c.drawImage(i, 8, 8, 1, 1, 0, 0, 1, 1); return `rgb(${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; });
    await p.setContent(`<body style="margin:0;height:688px;position:relative;overflow:hidden;background:${bg}"><img src="${uri(d, 'png')}" style="position:absolute;left:36px;top:60px;width:712px;height:567px;border-radius:8px"><div style="position:absolute;left:781px;top:46px;width:269px;height:567px;border:7px solid #111;border-radius:30px;overflow:hidden"><img src="${uri(m, 'png')}" style="width:269px;height:567px;display:block"></div>`);
  }
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); writeFileSync(out, await p.screenshot({ type: 'jpeg', quality: 86 })); await p.close();
}
await b.close(); srv.close();
