// Measures how tall each calculator is once drawn (phone and desktop) into src/calc-heights.json.
// Needs Playwright and the built site on a local server: node tools/heights.mjs http://localhost:8080, then node tools/build.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2] || 'http://localhost:8080', ROOT = new URL('../', import.meta.url).pathname;
const slugs = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && fs.readFileSync(ROOT + f, 'utf8').includes('<body data-calc="')).map(f => f.slice(0, -5));
const out = {}; const b = await chromium.launch();
await Promise.all([[0, 412, 823], [1, 1350, 940]].map(async ([k, width, height]) => {
  const c = await b.newContext({ viewport: { width, height } });
  await c.route(/googlesyndication/, r => r.abort());
  await c.route(/er-api/, r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ rates: { USD: 1, EUR: 0.9, GBP: 0.8, INR: 88, SAR: 3.75 }, time_last_update_utc: 'Fri, 25 Dec 2026 00:00:01 +0000' }) }));
  const q = [...slugs];
  await Promise.all([1, 2].map(async () => { const p = await c.newPage(); while (q.length) { const s = q.shift(); await p.goto(`${BASE}/${s}`); await p.waitForSelector('#out > *:not(noscript)'); await p.evaluate(() => document.fonts.ready); (out[s] ||= [])[k] = await p.evaluate(() => { const d = document.querySelector('.desk'); d.style.minHeight = '0'; return Math.round(d.getBoundingClientRect().height); }); } }));
}));
await b.close();
fs.writeFileSync(ROOT + 'src/calc-heights.json', '{\n' + slugs.map(s => `"${s}":${JSON.stringify(out[s])}`).join(',\n') + '\n}\n'); console.log('measured', slugs.length);
