// Renders the social cards (1200x630 JPEG), assets/og.png and the PNG/ICO icons from assets/favicon.svg.
// Needs Playwright (dev only): node tools/blog-og.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url).pathname;
fs.mkdirSync(ROOT + 'assets/blog/og', { recursive: true });
const b64 = f => fs.readFileSync(ROOT + f).toString('base64');
const css = fs.readFileSync(ROOT + 'assets/site.css', 'utf8').replace(/url\(\/(assets\/fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
const shell = (cat, inner) => `<!DOCTYPE html><style>${css} [data-cat] .ph{position:absolute;right:0;top:0;width:540px;height:630px;background:center/cover}[data-cat=brand]{--tint:#FFC629} body{width:1200px;position:relative;height:630px;overflow:hidden}.c{height:630px;background:var(--tint);padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}.brand{font-size:40px;gap:16px}.brand .bk{width:54px;height:54px;border-radius:13px;border-bottom-width:7px}.brand .bk::before,.brand .bk::after{left:14px;right:14px;height:6px}.brand .bk::before{top:14px}.brand .bk::after{top:27px}h1{font-size:var(--s,76px);max-width:1040px;line-height:1.06}p{margin:0;font-size:30px;color:#38463E}</style><body data-cat="${cat}"><div class="c">${inner}</div>`;
const brand = '<span class="brand"><span class="bk"></span><span class="bt">Easytoolkit</span></span>';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const shot = async (html, path, opt) => { await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: ROOT + path, ...opt }); };
let n = 0;
for (const f of fs.readdirSync(ROOT + 'blog').filter(f => f.endsWith('.html') && f !== 'index.html')) {
  const slug = f.slice(0, -5), html = fs.readFileSync(ROOT + `blog/${f}`, 'utf8');
  if (!html.includes(`/og/${slug}.jpg`)) continue;
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1], cat = html.match(/<body data-cat="([\w-]+)"/)[1];
  await shot(shell(cat, `<div class="ph" style="background-image:url(data:image/webp;base64,${b64(`assets/blog/cover/${slug}.webp`)})"></div>${brand}<h1 style="--s:${h1.length > 60 ? 50 : 58}px;max-width:530px">${h1}</h1><p>easytoolkit.online/blog</p>`), `assets/blog/og/${slug}.jpg`, { type: 'jpeg', quality: 88 }); n++;
}
await shot(shell('brand', `${brand}<h1 style="--s:84px">Every tool you need in daily life, in one place</h1><p>Temp email, resume builder, invoice maker and 200+ calculators. Free, no sign-up.</p>`), 'assets/og.png');
const icon = async size => { const q = await b.newPage({ viewport: { width: size, height: size } }); await q.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${fs.readFileSync(ROOT + 'assets/favicon.svg', 'utf8')}`); const r = await q.screenshot({ omitBackground: true }); await q.close(); return r; };
for (const [s, f] of [[48, 'favicon-48.png'], [192, 'favicon-192.png'], [512, 'icon-512.png']]) fs.writeFileSync(ROOT + 'assets/' + f, await icon(s));
const png = await icon(48), hd = Buffer.alloc(22); hd.writeUInt16LE(1, 2); hd.writeUInt16LE(1, 4); hd[6] = 48; hd[7] = 48; hd.writeUInt16LE(1, 10); hd.writeUInt16LE(32, 12); hd.writeUInt32LE(png.length, 14); hd.writeUInt32LE(22, 18);
fs.writeFileSync(ROOT + 'favicon.ico', Buffer.concat([hd, png]));
await b.close(); console.log('social cards:', n);
