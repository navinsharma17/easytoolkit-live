// Copy for the tool pages (src/blog/*.mjs), the two app guides, and the original articles (src/articles).
// There is no separate guide page per calculator: use cases, mistakes and tips are shown on the calculator page itself,
// because two pages with the same text is what AdSense rejected as low value content (Dec 2026).
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { articles } from '../src/articles/articles.mjs';

const F = {
  money: (n, dp) => { if (!isFinite(n)) return '—'; const d = dp == null ? (Math.abs(n) >= 1e6 ? 0 : 2) : dp; return new Intl.NumberFormat('en', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d }).format(n); },
  pct: (n, dp) => isFinite(n) ? n.toFixed(dp == null ? 2 : dp) + '%' : '—',
  num: (n, dp) => isFinite(n) ? new Intl.NumberFormat('en', { maximumFractionDigits: dp == null ? 2 : dp }).format(n) : '—',
  ym: m => { m = Math.round(m); const y = Math.floor(m / 12), r = m % 12; return (y ? y + ' yr' + (y > 1 ? 's' : '') : '') + (y && r ? ' ' : '') + (r || !y ? r + ' mo' : ''); },
  cur: () => 'USD',
};
const APPS = { 'temp-mail': 'Temp Email', 'resume-maker': 'Resume Maker', 'invoice-maker': 'Invoice Maker' };
const xml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const trunc = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const COL = { finance: ['#1FA971', '#4BE8A0'], health: ['#E0457B', '#FF8FB3'], math: ['#7A52F4', '#B79BFF'], time: ['#0A9FB5', '#3FD6EA'], home: ['#D9822B', '#FFC27A'], science: ['#0569FF', '#36A4FF'], auto: ['#D64545', '#FF8A8A'], tech: ['#2F6BFF', '#7DA8FF'], life: ['#A33FD9', '#D58CFF'] };
const PAL = ['#36A4FF', '#7B61FF', '#1FD6A3', '#FFB547', '#FF6B8A', '#9FB3C8'];

export async function loadDefs(ROOT) {
  const dir = ROOT + 'src/calcs/';
  const all = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && !['lib.mjs', 'kit.mjs'].includes(f) && !f.startsWith('_')).sort())
    for (const v of Object.values(await import(pathToFileURL(dir + f).href))) if (v && typeof v === 'object' && v.slug) all[v.slug] = { cat: 'finance', ...v };
  return all;
}
export async function loadCopy(ROOT) {
  const dir = ROOT + 'src/blog/'; const copy = {};
  if (!fs.existsSync(dir)) return copy;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs')).sort()) {
    const m = (await import(pathToFileURL(dir + f).href)).default || {};
    for (const [k, v] of Object.entries(m)) { if (copy[k]) throw new Error(`blog copy: duplicate "${k}" in ${f}`); copy[k] = v; }
  }
  return copy;
}

// Run a calculator with chosen inputs. Articles use this so every figure in them comes from the live tool's own maths.
export function run(c, over = {}) {
  const r = c.compute({ ...Object.fromEntries(c.fields.map(f => [f.id, f.def])), ...over }, F);
  if (r.error) throw new Error(`${c.slug}: ${r.error}`);
  const stats = Object.fromEntries((r.stats || []).map(([l, v]) => [String(l), String(v)]));
  return { main: String(r.main.value), sub: String(r.main.sub || ''), stats };
}

// ---- real example from the calculator itself ----
export function example(c, fb) {
  const vals = Object.fromEntries(c.fields.map(f => [f.id, f.def]));
  const realRandom = Math.random; Math.random = seeded(hash(c.slug));
  let r;
  try { r = c.compute(vals, F); } catch (e) { r = { error: e.message }; } finally { Math.random = realRandom; }
  const vis = c.fields.filter(f => !f.show || (() => { try { return f.show(vals); } catch { return true; } })());
  const fmt = (f, v) => {
    if (f.type === 'select') { const o = (Array.isArray(f.opts) ? f.opts : []).find(o => String(o[0]) === String(v)); return o ? String(o[1]) : String(v); }
    if (f.type === 'money') return F.money(+v, Number.isInteger(+v) ? 0 : 2);
    if (f.type === 'pct') return (+v) + '%';
    if (f.type === 'area') { const t = String(v == null ? '' : v).replace(/\s*\n\s*/g, ', ').trim(); return t.length > 34 ? t.slice(0, 33) + '…' : t; }
    if (f.type === 'num' || f.type === 'int') return F.num(+v) + (f.unit ? ' ' + f.unit : '');
    return String(v);
  };
  const inputs = vis.map(f => [String(f.label).replace(/<[^>]+>/g, ''), fmt(f, vals[f.id])]).filter(([, v]) => v !== '' && v !== 'undefined');
  if (fb && fb.force) return { inputs: fb.inputs || inputs, main: { label: fb.main[0], value: fb.main[1], sub: fb.main[2] || '' }, stats: fb.stats || [], chart: null, fallback: true };
  const bad = !r || r.error || !r.main || /loading|—|NaN|undefined/i.test(String(r.main.value));
  if (bad) {
    if (!fb) return { bad: true, why: (r && r.error) || (r && r.main && r.main.value) || 'no result', inputs };
    return { inputs: fb.inputs || inputs, main: { label: fb.main[0], value: fb.main[1], sub: fb.main[2] || '' }, stats: fb.stats || [], chart: null, fallback: true };
  }
  return { inputs, main: r.main, stats: (r.stats || []).filter(s => s && s[0] != null && s[1] != null).map(([a, b]) => [String(a), String(b)]), chart: r.chart || null };
}

// ---- images ----
function appSvg(name, cat, bullets) {
  const [c1, c2] = COL[cat] || COL.science; const F2 = 'font-family="Inter,Helvetica,Arial,sans-serif"';
  const rows = bullets.slice(0, 5).map((b, i) => `<rect x="60" y="${100 + i * 62}" width="480" height="46" rx="14" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.14)"/><circle cx="86" cy="${123 + i * 62}" r="9" fill="${c2}"/><path d="M82 ${123 + i * 62}l3 3 5-6" stroke="#04080f" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="108" y="${129 + i * 62}" font-size="17" fill="#fff">${xml(trunc(b, 34))}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 480" width="960" height="480" role="img" aria-label="${xml(name)} features" ${F2}><defs><radialGradient id="g" cx="82%" cy="100%" r="85%"><stop offset="0" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="960" height="480" rx="26" fill="#04080f"/><rect width="960" height="480" rx="26" fill="url(#g)"/><rect x=".5" y=".5" width="959" height="479" rx="25.5" fill="none" stroke="rgba(255,255,255,.14)"/><text x="60" y="68" font-size="15" font-weight="600" letter-spacing="2" fill="${c2}">EASYTOOLKIT · FREE · NO SIGN-UP</text>${rows}<rect x="590" y="90" width="310" height="300" rx="22" fill="rgba(255,255,255,.05)" stroke="${c2}" stroke-opacity=".45"/><rect x="620" y="122" width="250" height="14" rx="7" fill="rgba(255,255,255,.18)"/><rect x="620" y="150" width="190" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="180" width="250" height="88" rx="14" fill="rgba(255,255,255,.06)"/><rect x="620" y="282" width="250" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="302" width="170" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="334" width="250" height="38" rx="19" fill="url(#b)"/><text x="745" y="359" font-size="16" font-weight="600" fill="#fff" text-anchor="middle">${xml(trunc(name, 24))}</text></svg>`;
}

// ---- text helpers ----
const wc = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const BY = {
  default: 'Written by the Easytoolkit team. This article is general information. Results are estimates.',
  finance: 'Written by the Easytoolkit team. This article is general information, not financial, tax or legal advice. Results are estimates, and rates, rules and limits change.',
  health: 'Written by the Easytoolkit team. This article is general information, not medical advice. Results are estimates. Talk to a doctor or a qualified professional about your own health.',
};
BY.home = 'Written by the Easytoolkit team. This article is general information. Always add a margin for waste, follow local building codes and check measurements on site. For structural, roofing or electrical work, ask a licensed professional.';
BY.science = 'Written by the Easytoolkit team. This article is general information for learning and quick checks. For electrical, chemical or safety-critical work, follow the relevant codes and ask a qualified professional.';
BY.auto = 'Written by the Easytoolkit team. This article is general information. Real-world results depend on your car, road, load and driving style.';
const IC = ['bank', 'user', 'clock', 'tag', 'shield', 'code', 'key', 'wifi'];

export async function calcPosts({ ROOT, esc, today, write, ico }) {
  const defs = await loadDefs(ROOT), copy = await loadCopy(ROOT);
  const names = { ...Object.fromEntries(Object.values(defs).map(c => [c.slug, c.name])), ...APPS };
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => { if (!names[s]) throw new Error(`blog copy: unknown tool "${s}" in {{}} link`); return `<a href="/${s}">${a || names[s]}</a>`; });
  const plain = t => String(t).replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => a || names[s] || s).replace(/\*\*/g, '');
  fs.mkdirSync(ROOT + 'assets/blog/calc', { recursive: true });
  const posts = []; const problems = [];
  // ---- guides for the apps (Resume Maker, Invoice Maker): same page, no calculator numbers ----
  for (const [key, k] of Object.entries(copy)) {
    if (!k.app) continue;
    const a = k.app; const slug = `${key}-guide`;
    const heroAlt = `${a.name} features: ${a.bullets.slice(0, 3).join(', ')}`;
    fs.writeFileSync(ROOT + `assets/blog/calc/${slug}-1.svg`, appSvg(a.name, a.cat, a.bullets));
    const card2 = (arr, cls, icons) => arr.map((t, i) => { const [lead, ...rest] = String(t).split(' — '); return `<div class="pc ${cls}">${ico(icons[i % icons.length])}<b>${md(lead)}</b><p>${md(rest.join(' — '))}</p></div>`; }).join('\n');
    const fq = (k.faq || []).map(([q, ans]) => [plain(q), plain(ans)]);
    const toc = [['quick', 'The short answer'], ['when', `When to use the ${a.name}`], ['features', 'What you get'], ['steps', 'How to use it'], ['mistakes', 'Mistakes to avoid'], ['tips', 'Pro tips'], ['faq', 'FAQ']];
    const wikiUrl = k.wiki ? `https://en.wikipedia.org/wiki/${k.wiki}` : '';
    const body = `
<h2 id="quick">The short answer</h2>
<div class="note"><p><strong>${esc(a.name)}</strong>: ${md(k.quick)}</p></div>
<div class="cta"><div><b>Open the free ${esc(a.name)}</b><span>No sign-up, no watermark, and your data stays in your browser.</span></div><a class="btn pri" href="/${key}">Use the ${esc(a.name)} <span aria-hidden="true">↗</span></a></div>

<h2 id="when">When to use the ${esc(a.name)}</h2>
<div class="grid2">
${card2(k.use, 'ok', IC)}
</div>

<h2 id="features">What you get</h2>
<ul class="ticks">
${k.feat.map(t => `<li>${md(t)}</li>`).join('\n')}
</ul>
${wikiUrl ? `<p class="src">Background reading: <a href="${wikiUrl}" target="_blank" rel="noopener">${esc(k.wiki.replace(/_/g, ' '))} on Wikipedia</a>.</p>` : ''}

<h2 id="steps">How to use it in ${k.steps.length} steps</h2>
<ol class="steps">${k.steps.map(t => `<li>${md(t)}</li>`).join('')}</ol>

<h2 id="mistakes">Mistakes to avoid</h2>
<div class="grid2">
${card2(k.mist, 'no', ['clock', 'shield', 'key'])}
</div>

<h2 id="tips">Pro tips</h2>
<ul class="ticks">
${k.tips.map(t => `<li>${md(t)}</li>`).join('\n')}
</ul>
<div class="cta"><div><b>Ready to start?</b><span>The ${esc(a.name)} is free for life and works on any phone or laptop.</span></div><a class="btn pri" href="/${key}">Open the tool <span aria-hidden="true">↗</span></a></div>

<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`;
    const desc = (() => { const t = plain(k.lede).replace(/\s+/g, ' '); if (t.length <= 158) return t; const cut = t.slice(0, 157); const i = cut.lastIndexOf('. '); return i > 90 ? cut.slice(0, i + 1) : cut.replace(/\s+\S*$/, '') + '…'; })();
    const h = k.h; const title = h.length + 14 <= 66 ? `${h} (2026 Guide)` : h;
    posts.push({
      slug, title, h1: h, desc, keywords: k.kw, og: `/assets/blog/og/${slug}.jpg`, cat: a.cat, published: '2026-12-06', tool: key, toolName: a.name,
      read: `${Math.max(3, Math.round((wc(body) + wc(k.lede)) / 210))} min read`, lede: plain(k.lede), ledeHtml: md(k.lede), crumb: a.name,
      toc, body, faq: fq, preload: `/assets/blog/calc/${slug}-1.svg`,
      pre: `<figure class="fig hero"><img src="/assets/blog/calc/${slug}-1.svg" width="960" height="480" alt="${esc(heroAlt)}" fetchpriority="high" decoding="async"></figure>`,
      relPosts: k.relPosts, relTools: k.relTools.map(s => { const n = names[s]; if (!n) throw new Error(`blog copy: unknown relTool ${s}`); return [`/${s}`, n, (defs[s] && defs[s].short) || k.relNote?.[s] || '']; }),
      hub: [`/${key}`, a.name], by: k.by || BY.default,
    });
  }
  const card = s => { if (!names[s]) throw new Error(`article: unknown tool ${s}`); return [`/${s}`, names[s], (defs[s] && defs[s].short) || '']; };
  for (const a of articles({ run: (slug, over) => run(defs[slug], over) })) posts.push({
    ...a, og: `/assets/blog/og/${a.slug}.jpg`, pre: '', relTools: a.relTools.map(card), by: BY[a.cat] || BY.default,
    read: `${Math.max(3, Math.round((wc(a.body) + wc(a.lede)) / 210))} min read`,
  });
  return { posts, problems };
}
