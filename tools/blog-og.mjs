// Renders a 1200x630 social card (JPEG) for every blog article: node tools/blog-og.mjs
// Needs Playwright (dev only). Output: assets/blog/og/<slug>.jpg
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url).pathname;
fs.mkdirSync(ROOT + 'assets/blog/og', { recursive: true });
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hero = s => [`assets/blog/calc/${s}-1.svg`, `assets/blog/thumbs/${s}.svg`].map(f => ROOT + f).find(f => fs.existsSync(f));
const slugs = fs.readdirSync(ROOT + 'blog').filter(f => f.endsWith('.html') && f !== 'index.html').map(f => f.slice(0, -5)).filter(s => fs.readFileSync(`${ROOT}blog/${s}.html`, 'utf8').includes(`/og/${s}.jpg`));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
for (const slug of slugs) {
  const html = fs.readFileSync(ROOT + `blog/${slug}.html`, 'utf8');
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, slug])[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const svg = fs.readFileSync(hero(slug)).toString('base64');
  const size = h1.length > 48 ? 54 : h1.length > 34 ? 62 : 70;
  await p.setContent(`<body style="margin:0;width:1200px;height:630px;background:#000103;position:relative;overflow:hidden;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;color:#fff">
<div style="position:absolute;left:-10%;right:-10%;bottom:-45%;height:90%;background:radial-gradient(closest-side,rgba(5,105,255,.65),transparent)"></div>
<div style="position:absolute;left:64px;top:60px;display:flex;align-items:center;gap:12px;font-size:30px;font-weight:600;letter-spacing:-.03em"><span style="width:34px;height:34px;border-radius:50%;border:5px solid #fff;border-right-color:#36A4FF;transform:rotate(-30deg);display:inline-block"></span>Easytoolkit</div>
<div style="position:absolute;left:64px;top:170px;width:510px"><div style="display:inline-block;padding:8px 16px;border-radius:99px;border:1px solid rgba(54,164,255,.4);background:rgba(5,105,255,.14);font-size:22px;margin-bottom:26px">Easytoolkit blog</div>
<div style="font-size:${size}px;line-height:1.04;font-weight:600;letter-spacing:-.04em">${esc(h1)}</div>
<div style="font-size:24px;color:rgba(255,255,255,.7);margin-top:24px">Free · no sign-up · easytoolkit.online</div></div>
<img src="data:image/svg+xml;base64,${svg}" style="position:absolute;left:620px;top:150px;width:540px;border-radius:24px;box-shadow:0 30px 80px -20px rgba(5,105,255,.8)">
</body>`);
  await p.screenshot({ path: ROOT + `assets/blog/og/${slug}.jpg`, type: 'jpeg', quality: 82 });
  n++;
}
await b.close(); console.log('og cards:', n);
