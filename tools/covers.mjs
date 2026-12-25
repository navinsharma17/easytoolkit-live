// Renders the blog cover images (1600x900 WebP) into assets/blog/cover. Needs Playwright (dev only):
//   node tools/build.mjs && node tools/covers.mjs && node tools/build.mjs
// Covers are charts of the article's own numbers, read from the built page, or real product screenshots.
// To cover a new article, add an entry to COVERS. The build prints MISSING COVER if an article has none.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url).pathname;
fs.mkdirSync(ROOT + 'assets/blog/cover', { recursive: true });
const b64 = f => fs.readFileSync(ROOT + f).toString('base64');
const css = fs.readFileSync(ROOT + 'assets/site.css', 'utf8').replace(/url\(\/(assets\/fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
const text = s => s.replace(/<[^>]+>/g, '').trim();
// first table of an article: rows of cell text, header excluded
const rows = slug => fs.readFileSync(ROOT + `blog/${slug}.html`, 'utf8').match(/<tbody>([\s\S]*?)<\/tbody>/)[1].split('</tr>').filter(r => r.includes('<t')).map(r => [...r.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(m => text(m[1])));
const row = (slug, start) => { const r = rows(slug).find(r => r[0].startsWith(start)); if (!r) throw Error(`${slug}: no table row "${start}"`); return r; };
const months = s => (+(s.match(/(\d+) yr/) || [0, 0])[1]) * 12 + +(s.match(/(\d+) mo/) || [0, 0])[1];
const whole = s => '$' + Math.round(+s.replace(/[$,]/g, '')).toLocaleString('en-US'); // "$60,994.79" to "$60,995"
const INK = '#16241D';
// text helper for SVG covers
const t = (x, y, size, str, o = {}) => `<text x="${x}" y="${y}" font-size="${size}" fill="${o.c || INK}" text-anchor="${o.a || 'start'}" font-family="${o.b ? 'Figtree' : 'Funnel Display'}" font-weight="${o.w || 600}" letter-spacing="${o.b ? 0 : -size * 0.04}">${str}</text>`;
const svg = (bg, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" style="display:block;background:${bg}">${inner}</svg>`;
const shot = (bg, name, w, x, y) => `<div style="width:1600px;height:900px;overflow:hidden;position:relative;background:${bg}"><img src="data:image/webp;base64,${b64(`assets/shots/${name}.webp`)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;border-radius:18px 18px 0 0;border:2px solid rgba(22,36,29,.22)"></div>`;

const COVERS = {
  'extra-mortgage-payments'(s) {
    const r = row(s, '$100 a month'), L = 300000, i = 0.065 / 12, pay = L * i / (1 - (1 + i) ** -360);
    const X = m => 90 + m / 360 * 1420, Y = b => 800 - b / L * 640;
    const curve = extra => { const p = [[0, L]]; let b = L, m = 0; while (b > 0.01 && m < 360) { b = Math.max(0, b * (1 + i) - pay - extra); p.push([++m, b]); } return p; };
    const path = c => c.map(([m, b], k) => `${k ? 'L' : 'M'}${X(m).toFixed(1)} ${Y(b).toFixed(1)}`).join('');
    const a = curve(0), b = curve(100);
    return svg('#0B6B4A', `<path d="${path(a)}L${path(b.slice().reverse()).slice(1)}Z" fill="#FFC629"/><path d="${path(b)}L90 800Z" fill="#0F805A"/><path d="${path(a)}" fill="none" stroke="#fff" stroke-width="7"/><path d="M90 800H1510" stroke="#fff" stroke-width="4"/>`
      + t(1510, 190, 150, `${whole(r[2])}`, { a: 'end', c: '#fff' }) + t(1510, 252, 44, 'less interest with $100 extra a month', { a: 'end', c: '#fff', b: 1, w: 500 }) + t(X(months(r[1])), 862, 40, `Paid off in ${r[1].replace(' yrs', ' years')}`, { a: 'middle', c: '#FFC629', b: 1 }) + t(90, 862, 40, '$300,000 loan', { c: '#fff', b: 1 }));
  },
  'credit-card-minimum-payment'(s) {
    const a = row(s, 'Minimum only'), b = row(s, 'Fixed $145'), W = m => m / months(a[1]) * 1420, nice = x => x.replace(' yrs', ' years').replace(' mo', ' months');
    return svg('#FF9C86', t(90, 150, 60, 'Pay the minimum', { b: 1 }) + `<rect x="90" y="190" width="${W(months(a[1]))}" height="220" rx="14" fill="${INK}"/>` + t(130, 338, 116, nice(a[1]), { c: '#fff' })
      + t(90, 540, 60, 'Pay a fixed $145', { b: 1 }) + `<rect x="90" y="580" width="${W(months(b[1]))}" height="220" rx="14" fill="#fff"/>` + t(90 + W(months(b[1])) + 40, 728, 116, nice(b[1])));
  },
  'start-investing-early'(s) {
    const ages = [[25, 40, '#0B6B4A'], [35, 30, '#2C9A6F'], [45, 20, '#8FD0A8'], [55, 10, '#fff']], i = 0.07 / 12, top = 787444;
    const X = age => 90 + (age - 25) / 40 * 1420, Y = v => 800 - v / top * 700, val = m => 300 * ((1 + i) ** m - 1) / i;
    return svg('#FFC629', ages.map(([age, y, c]) => { let d = `M${X(age)} 800`; for (let m = 0; m <= y * 12; m += 6) d += `L${X(age + m / 12).toFixed(1)} ${Y(val(m)).toFixed(1)}`; return `<path d="${d}L${X(65)} 800Z" fill="${c}"/>`; }).join('')
      + t(90, 230, 170, whole(row(s, 'Age 25')[2])) + t(90, 300, 46, 'by 65, from $300 a month since age 25', { b: 1, w: 500 }) + ages.map(([age]) => t(X(age), 862, 42, `Age ${age}`, { b: 1 })).join(''));
  },
  'hourly-to-salary'(s) {
    const r = rows(s).slice(0, 6), max = Math.max(...r.map(x => +x[3].replace(/\D/g, ''))), W = 210, G = 32;
    return svg('#8CC9F2', r.map((x, k) => { const h = +x[3].replace(/\D/g, '') / max * 600, X0 = 90 + k * (W + G); return `<rect x="${X0}" y="${800 - h}" width="${W}" height="${h}" rx="14" fill="${k === 2 ? '#FFC629' : k % 2 ? '#fff' : INK}"/>` + t(X0 + W / 2, 800 - h - 24, 50, x[3], { a: 'middle' }) + t(X0 + W / 2, 862, 42, `${x[0]}/hr`, { a: 'middle', b: 1 }); }).join(''));
  },
  'stacked-discounts'(s) {
    const left = Math.round(+row(s, '20%')[3].replace('$', '')), n = 10, S = 70, G = 6; let o = '';
    for (let k = 0; k < 100; k++) o += `<rect x="${90 + (k % n) * (S + G)}" y="${72 + (k / n | 0) * (S + G)}" width="${S}" height="${S}" rx="9" fill="${k < 20 ? '#fff' : k < 100 - left ? '#FFC629' : '#4B3FA0'}"/>`;
    const key = (y, c, big, small) => `<rect x="940" y="${y - 62}" width="30" height="110" rx="8" fill="${c}"/>` + t(1000, y, 92, big) + t(1000, y + 46, 38, small, { b: 1, w: 500 });
    return svg('#BDB3F7', o + key(190, '#fff', '$20 off', 'the first 20%') + key(440, '#FFC629', `$${80 - left} off`, 'the extra 10%') + key(690, '#4B3FA0', `$${left} to pay`, 'on a $100 price tag'));
  },
  'how-many-bags-of-concrete'(s) {
    const r = row(s, '10 × 10 ft'), n = +r[2], W = 150, H = 74, G = 8; let o = '';
    for (let k = 0, y = 0; k < n; y++) for (let x = 0; x < 10 - (y % 2) && k < n; x++, k++) o += `<rect x="${14 + (y % 2) * (W + G) / 2 + x * (W + G)}" y="${900 - (y + 1) * (H + G)}" width="${W}" height="${H}" rx="16" fill="${['#8B8272', '#9C9382', '#7D7566'][(x * 7 + y * 3) % 3]}"/>`;
    return svg('#F3D9A4', o + t(90, 250, 190, `${n} bags`) + t(800, 250, 44, 'of 80 lb mix for a 10 × 10 ft base', { b: 1, w: 500 }));
  },
  'what-is-temp-email': () => shot('#8CC9F2', 'temp-email', 1180, 210, 90),
  'resume-maker-guide': () => shot('#FF9C86', 'resume', 900, 350, 80),
  'invoice-maker-guide': () => shot('#8FD9AC', 'invoice', 900, 350, 80),
};

const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), conv = await b.newPage();
for (const [slug, make] of Object.entries(COVERS)) {
  await p.setContent(`<!DOCTYPE html><style>${css} body{width:1600px;height:900px;overflow:hidden}</style><i style="font-family:Figtree;position:absolute;opacity:0">x</i>${make(slug)}`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); });
  const png = (await p.screenshot()).toString('base64');
  const webp = await conv.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 1600; c.height = 900; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.86).split(',')[1]; }, png);
  fs.writeFileSync(ROOT + `assets/blog/cover/${slug}.webp`, Buffer.from(webp, 'base64'));
}
await b.close(); console.log('covers:', Object.keys(COVERS).length);
