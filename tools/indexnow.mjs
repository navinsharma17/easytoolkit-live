// Tells Bing and the other IndexNow search engines (not Google) which pages are new or changed. Run after a push is live:
//   node tools/indexnow.mjs                 every page in sitemap.xml
//   node tools/indexnow.mjs /a /blog/b      only these pages
import fs from 'node:fs';
import { SITE } from './site.config.mjs';
const xml = fs.readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
const args = process.argv.slice(2);
const urlList = args.length ? args.map(p => SITE.url + p) : [...xml.matchAll(/<loc>([^<]+)</g)].map(m => m[1]);
const keyLocation = `${SITE.url}/${SITE.indexNowKey}.txt`;
const live = await fetch(keyLocation);
if (!live.ok || (await live.text()).trim() !== SITE.indexNowKey) throw new Error(`The key file is not live yet: ${keyLocation}`);
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE.url).host, key: SITE.indexNowKey, keyLocation, urlList }) });
console.log(r.status, r.ok ? `accepted ${urlList.length} pages` : await r.text());
if (!r.ok) process.exit(1);
