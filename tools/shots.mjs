// Takes the real screenshots used on the home page and in the guides. Needs Playwright (dev only) and a local server:
//   node tools/shots.mjs http://localhost:8080
// Temp Email runs against example messages here, so no real inbox is shown.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url).pathname, BASE = process.argv[2] || 'http://localhost:8080';
fs.mkdirSync(ROOT + 'assets/shots', { recursive: true });
const b = await chromium.launch();
const conv = await (await b.newContext()).newPage();
const save = async (name, png, w, h, q = 0.86) => { // PNG buffer to a w x h WebP, cropped from the top left
  const url = await conv.evaluate(async ([src, w, h, q]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0, w, i.height * w / i.width); return c.toDataURL('image/webp', q); }, ['data:image/png;base64,' + png.toString('base64'), w, h, q]);
  fs.writeFileSync(`${ROOT}assets/shots/${name}.webp`, Buffer.from(url.split(',')[1], 'base64')); console.log('shot', name);
};
const now = Math.floor(Date.now() / 1000);
const mail = [
  { mail_id: '903', mail_from: 'no-reply@cloudnotes.example', mail_subject: 'Your sign-in code', mail_excerpt: 'Use this code to finish signing up', mail_timestamp: now - 20, mail_read: 0 },
  { mail_id: '902', mail_from: 'hello@freetrial.example', mail_subject: 'Confirm your free trial', mail_excerpt: 'One tap and your 14 days start', mail_timestamp: now - 190, mail_read: 1 },
  { mail_id: '901', mail_from: 'library@citywifi.example', mail_subject: 'Wi-Fi access for today', mail_excerpt: 'You are online until 9 pm', mail_timestamp: now - 420, mail_read: 1 }];
const ctx = await b.newContext({ viewport: { width: 800, height: 1100 }, deviceScaleFactor: 2 });
await ctx.route(/googlesyndication/, r => r.abort());
await ctx.route(/api\.guerrillamail\.com/, r => {
  const f = new URL(r.request().url()).searchParams.get('f'); const J = o => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ sid_token: 'x', ...o }) });
  if (f === 'fetch_email') return J({ ...mail[0], mail_date: 'just now', mail_body: '<p style="font-size:17px">Hi there,</p><p style="font-size:17px">Your verification code is <b>482913</b>. It works for the next 10 minutes.</p>' });
  if (f === 'get_email_list') return J({ list: mail }); if (f === 'check_email') return J({ list: [] });
  return J({ email_addr: 'sunnyotter418@sharklasers.example' });
});
let p = await ctx.newPage(); await p.goto(BASE + '/temp-mail'); await p.waitForSelector('#list button'); await p.click('#list button'); await p.waitForTimeout(3500);
await p.addStyleTag({ content: '.toast{display:none}' });
const top = await p.locator('.top').boundingBox();
const te = await p.screenshot({ clip: { x: 24, y: top.y, width: 752, height: 752 * 900 / 1000 } }); await save('temp-email', te, 1000, 900); await save('temp-email-640', te, 640, 576, 0.8);
for (const [page, name] of [['/resume-maker', 'resume'], ['/invoice-maker', 'invoice']]) {
  p = await ctx.newPage(); await p.setViewportSize({ width: 1700, height: 1300 }); await p.goto(BASE + page); await p.waitForTimeout(800);
  const html = await p.locator('#page').evaluate(e => { const s = document.querySelector('#scale'); s.style.transform = 'none'; document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#fff'; document.body.append(e); e.style.boxShadow = 'none'; e.style.margin = '0'; e.style.backgroundImage = 'none'; });
  const pg = await p.locator('#page').screenshot(); await save(name, pg, 760, 900); await save(name + '-600', pg, 600, 711, 0.8);
}
await b.close();
