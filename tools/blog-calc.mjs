// One guide per tool. The calculator numbers, formula, steps and images are generated from the real
// calculator definition (src/calcs); the human-written copy lives in src/blog/*.mjs.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATMETA } from '../src/calcs/kit.mjs';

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
function chartSvg(ch, x, y, w, h) {
  if (!ch) return '';
  if (ch.type === 'donut' && ch.parts && ch.parts.length) {
    const parts = ch.parts.filter(p => p[1] > 0).slice(0, 6), tot = parts.reduce((a, p) => a + p[1], 0) || 1;
    const r = Math.min(h / 2 - 8, 56), cx = x + r + 10, cy = y + h / 2, C = 2 * Math.PI * r; let off = 0;
    let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="20"/>`;
    parts.forEach((p, i) => { const L = p[1] / tot * C; s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${PAL[i]}" stroke-width="20" stroke-dasharray="${L.toFixed(2)} ${(C - L).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`; off += L; });
    parts.forEach((p, i) => { const ly = y + 14 + i * Math.min(24, (h - 20) / parts.length); s += `<rect x="${cx + r + 26}" y="${ly - 9}" width="11" height="11" rx="3" fill="${PAL[i]}"/><text x="${cx + r + 44}" y="${ly}" font-size="14" fill="rgba(255,255,255,.82)">${xml(trunc(p[0], 15))} ${Math.round(p[1] / tot * 100)}%</text>`; });
    return s;
  }
  if (ch.type === 'line' && ch.series && ch.series[0] && ch.series[0].pts.length > 1) {
    const pts = ch.series[0].pts, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys, 0), y1 = Math.max(...ys) || 1;
    const px = v => x + 6 + (v - x0) / ((x1 - x0) || 1) * (w - 12), py = v => y + h - 8 - (v - y0) / ((y1 - y0) || 1) * (h - 20);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join(' ');
    return `<path d="${d} L${px(x1).toFixed(1)} ${y + h - 8} L${px(x0).toFixed(1)} ${y + h - 8}Z" fill="url(#ar)"/><path d="${d}" fill="none" stroke="#36A4FF" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  return '';
}
const sz = (t, big, min, maxw) => Math.max(min, Math.min(big, Math.floor(maxw / (String(t).length * 0.56))));

function heroSvg(name, cat, ex, alt) {
  const [c1, c2] = COL[cat] || COL.finance; const F2 = 'font-family="Inter,Helvetica,Arial,sans-serif"';
  const ins = ex.inputs.slice(0, 5);
  const rows = ins.map(([l, v], i) => { const y = 92 + i * 66; return `<text x="40" y="${y}" font-size="14" fill="rgba(255,255,255,.62)">${xml(trunc(l, 34))}</text><rect x="40" y="${y + 8}" width="400" height="38" rx="12" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.14)"/><text x="56" y="${y + 33}" font-size="17" font-weight="500" fill="#fff">${xml(trunc(v, 34))}</text>`; }).join('');
  const mv = String(ex.main.value), fs1 = sz(mv, 50, 24, 396);
  const st = ex.stats.slice(0, ex.chart ? 3 : 5);
  const stats = st.map(([l, v], i) => { const y = 238 + i * 30; return `<text x="508" y="${y}" font-size="14.5" fill="rgba(255,255,255,.62)">${xml(trunc(l, 26))}</text><text x="896" y="${y}" font-size="15" font-weight="500" fill="#fff" text-anchor="end">${xml(trunc(v, 22))}</text><path d="M508 ${y + 10}H896" stroke="rgba(255,255,255,.07)"/>`; }).join('');
  const cy = 238 + st.length * 30 + 4, ch = chartSvg(ex.chart, 508, cy, 388, 436 - cy - 6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 480" width="960" height="480" role="img" aria-label="${xml(alt)}" ${F2}><defs><radialGradient id="g" cx="82%" cy="100%" r="85%"><stop offset="0" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36A4FF" stop-opacity=".4"/><stop offset="1" stop-color="#36A4FF" stop-opacity="0"/></linearGradient></defs><rect width="960" height="480" rx="26" fill="#04080f"/><rect width="960" height="480" rx="26" fill="url(#g)"/><rect x=".5" y=".5" width="959" height="479" rx="25.5" fill="none" stroke="rgba(255,255,255,.14)"/><circle cx="34" cy="30" r="6" fill="#FF6B6B"/><circle cx="54" cy="30" r="6" fill="#FFC857"/><circle cx="74" cy="30" r="6" fill="#4ADE80"/><text x="480" y="36" font-size="15" fill="rgba(255,255,255,.7)" text-anchor="middle">easytoolkit.online · ${xml(trunc(name, 40))}</text><rect x="820" y="16" width="100" height="28" rx="14" fill="url(#b)"/><text x="870" y="35" font-size="13" font-weight="600" fill="#fff" text-anchor="middle">100% free</text>${rows}<rect x="480" y="72" width="440" height="372" rx="22" fill="rgba(255,255,255,.045)" stroke="${c2}" stroke-opacity=".4"/><text x="508" y="108" font-size="15" fill="rgba(255,255,255,.7)">${xml(trunc(ex.main.label, 40))}</text><text x="508" y="${108 + fs1 + 6}" font-size="${fs1}" font-weight="500" fill="#fff" letter-spacing="-1.5">${xml(mv)}</text>${ex.main.sub ? `<text x="508" y="${108 + fs1 + 34}" font-size="14" fill="${c2}">${xml(trunc(ex.main.sub, 46))}</text>` : ''}${stats}${ch}</svg>`;
}

function glanceSvg(c, cat, ex, alt) {
  const [c1, c2] = COL[cat] || COL.finance; const F2 = 'font-family="Inter,Helvetica,Arial,sans-serif"';
  const fx = String(c.formula || '').split('\n')[0];
  const lines = []; { let cur = ''; for (const w of fx.split(' ')) { if ((cur + ' ' + w).trim().length > 30 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) lines.push(cur); }
  const fl = lines.slice(0, 3).map((l, i) => `<text x="40" y="${132 + i * 34}" font-size="25" font-weight="500" fill="#EAF4FF" font-family="ui-monospace,Menlo,Consolas,monospace">${xml(lines.length > 3 && i === 2 ? trunc(l, 28) : l)}</text>`).join('');
  const tiles = [[ex.main.label, ex.main.value], ...ex.stats.slice(0, 3)].slice(0, 4).map(([l, v], i) => { const x = 440 + (i % 2) * 245, y = 36 + Math.floor(i / 2) * 118; const f = sz(v, 30, 17, 190); return `<rect x="${x}" y="${y}" width="230" height="104" rx="18" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.13)"/><text x="${x + 18}" y="${y + 32}" font-size="13.5" fill="rgba(255,255,255,.66)">${xml(trunc(l, 27))}</text><text x="${x + 18}" y="${y + 74}" font-size="${f}" font-weight="500" fill="${i === 0 ? c2 : '#fff'}">${xml(trunc(v, 20))}</text>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 300" width="960" height="300" role="img" aria-label="${xml(alt)}" ${F2}><defs><radialGradient id="g" cx="12%" cy="0%" r="90%"><stop offset="0" stop-color="${c1}" stop-opacity=".45"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient></defs><rect width="960" height="300" rx="26" fill="#04080f"/><rect width="960" height="300" rx="26" fill="url(#g)"/><rect x=".5" y=".5" width="959" height="299" rx="25.5" fill="none" stroke="rgba(255,255,255,.14)"/><text x="40" y="62" font-size="14" font-weight="600" letter-spacing="2" fill="${c2}">THE FORMULA</text>${fl}<text x="40" y="272" font-size="14" fill="rgba(255,255,255,.55)">${xml(trunc(c.name, 40))} · example result →</text>${tiles}</svg>`;
}

function appSvg(name, cat, bullets) {
  const [c1, c2] = COL[cat] || COL.science; const F2 = 'font-family="Inter,Helvetica,Arial,sans-serif"';
  const rows = bullets.slice(0, 5).map((b, i) => `<rect x="60" y="${100 + i * 62}" width="480" height="46" rx="14" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.14)"/><circle cx="86" cy="${123 + i * 62}" r="9" fill="${c2}"/><path d="M82 ${123 + i * 62}l3 3 5-6" stroke="#04080f" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="108" y="${129 + i * 62}" font-size="17" fill="#fff">${xml(trunc(b, 34))}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 480" width="960" height="480" role="img" aria-label="${xml(name)} features" ${F2}><defs><radialGradient id="g" cx="82%" cy="100%" r="85%"><stop offset="0" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="960" height="480" rx="26" fill="#04080f"/><rect width="960" height="480" rx="26" fill="url(#g)"/><rect x=".5" y=".5" width="959" height="479" rx="25.5" fill="none" stroke="rgba(255,255,255,.14)"/><text x="60" y="68" font-size="15" font-weight="600" letter-spacing="2" fill="${c2}">EASYTOOLKIT · FREE · NO SIGN-UP</text>${rows}<rect x="590" y="90" width="310" height="300" rx="22" fill="rgba(255,255,255,.05)" stroke="${c2}" stroke-opacity=".45"/><rect x="620" y="122" width="250" height="14" rx="7" fill="rgba(255,255,255,.18)"/><rect x="620" y="150" width="190" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="180" width="250" height="88" rx="14" fill="rgba(255,255,255,.06)"/><rect x="620" y="282" width="250" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="302" width="170" height="10" rx="5" fill="rgba(255,255,255,.1)"/><rect x="620" y="334" width="250" height="38" rx="19" fill="url(#b)"/><text x="745" y="359" font-size="16" font-weight="600" fill="#fff" text-anchor="middle">${xml(trunc(name, 24))}</text></svg>`;
}

// ---- text helpers ----
const wc = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const BY = {
  default: 'Written by the Easytoolkit team. This guide is general information. Results are estimates.',
  finance: 'Written by the Easytoolkit team. This guide is general information, not financial, tax or legal advice. Results are estimates, and rates, rules and limits change.',
  health: 'Written by the Easytoolkit team. This guide is general information, not medical advice. Results are estimates. Talk to a doctor or a qualified professional about your own health.',
};
BY.home = 'Written by the Easytoolkit team. This guide is general information. Always add a margin for waste, follow local building codes and check measurements on site. For structural, roofing or electrical work, ask a licensed professional.';
BY.science = 'Written by the Easytoolkit team. This guide is general information for learning and quick checks. For electrical, chemical or safety-critical work, follow the relevant codes and ask a qualified professional.';
BY.auto = 'Written by the Easytoolkit team. This guide is general information. Real-world results depend on your car, road, load and driving style.';
const IC = ['bank', 'user', 'clock', 'tag', 'shield', 'code', 'key', 'wifi'];

export async function calcPosts({ ROOT, esc, today, write, ico }) {
  const defs = await loadDefs(ROOT), copy = await loadCopy(ROOT);
  const names = { ...Object.fromEntries(Object.values(defs).map(c => [c.slug, c.name])), ...APPS };
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => { if (!names[s]) throw new Error(`blog copy: unknown tool "${s}" in {{}} link`); return `<a href="/${s}">${a || names[s]}</a>`; });
  const plain = t => String(t).replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => a || names[s] || s).replace(/\*\*/g, '');
  fs.mkdirSync(ROOT + 'assets/blog/calc', { recursive: true });
  const posts = []; const problems = [];
  const order = Object.values(defs);
  const guideSlug = s => `${s}-guide`;
  for (const c of order) {
    const k = copy[c.slug];
    if (!k) { problems.push(`no copy for ${c.slug}`); continue; }
    const ex = example(c, k.fb);
    if (ex.bad) { problems.push(`no example for ${c.slug}: ${ex.why}`); continue; }
    const hub = CATMETA[c.cat] || CATMETA.finance;
    const h = k.h; const slug = guideSlug(c.slug);
    const title = h.length + 14 <= 66 ? `${h} (2026 Guide)` : h;
    const heroAlt = `${c.name} preview: ${ex.main.label} ${ex.main.value} for the example numbers`;
    const glAlt = `${c.name} formula and the example results at a glance`;
    fs.writeFileSync(ROOT + `assets/blog/calc/${slug}-1.svg`, heroSvg(c.name, c.cat, ex, heroAlt));
    fs.writeFileSync(ROOT + `assets/blog/calc/${slug}-2.svg`, glanceSvg(c, c.cat, ex, glAlt));
    const rel = [...new Set([...(c.related || []), ...order.filter(o => o.group === c.group && o.slug !== c.slug).map(o => o.slug)])].filter(s => s !== c.slug && defs[s]).slice(0, 6);
    const relPosts = rel.filter(s => copy[s]).slice(0, 3).map(guideSlug);
    // body
    const cards = k.use.map((t, i) => { const [lead, ...rest] = String(t).split(' — '); return `<div class="pc ok">${ico(IC[i % IC.length])}<b>${md(lead)}</b><p>${md(rest.join(' — '))}</p></div>`; }).join('\n');
    const mist = k.mist.map((t, i) => { const [lead, ...rest] = String(t).split(' — '); return `<div class="pc no">${ico(['clock', 'shield', 'key'][i % 3])}<b>${md(lead)}</b><p>${md(rest.join(' — '))}</p></div>`; }).join('\n');
    const inTbl = ex.inputs.map(([l, v]) => `<tr><th scope="row">${esc(l)}</th><td>${esc(v)}</td></tr>`).join('');
    const outTbl = [[ex.main.label, ex.main.value], ...ex.stats].slice(0, 9).map(([l, v], i) => `<tr><th scope="row">${esc(l)}</th><td>${i === 0 ? '<strong>' + esc(v) + '</strong>' : esc(v)}</td></tr>`).join('');
    const how = (c.how || []).map(s => `<li>${esc(s)}</li>`).join('');
    const fq = []; const seenQ = new Set();
    for (const [q, a] of [...(k.faq || []), ...(c.faq || []).slice(0, 4)]) { const key = q.toLowerCase().slice(0, 30); if (seenQ.has(key)) continue; seenQ.add(key); fq.push([plain(q), plain(a)]); if (fq.length >= 5) break; }
    const wikiUrl = k.wiki ? `https://en.wikipedia.org/wiki/${k.wiki}` : '';
    const wikiName = k.wiki ? k.wiki.replace(/_/g, ' ') : '';
    const toc = [['quick', 'The short answer'], ['when', `When to use the ${c.name}`], ['example', 'A worked example'], ['formula', 'The formula'], ['steps', 'How to use it'], ['mistakes', 'Mistakes to avoid'], ['tips', 'Pro tips'], ['faq', 'FAQ']];
    const fig2 = `<figure class="fig"><img src="/assets/blog/calc/${slug}-2.svg" width="960" height="300" alt="${esc(glAlt)}" loading="lazy" decoding="async"><figcaption>${esc(c.name)}: the formula and the example result at a glance.</figcaption></figure>`;
    let body = `
<h2 id="quick">The short answer</h2>
<div class="note"><p><strong>${esc(c.name)}</strong>: ${md(String(k.quick || c.short).replace(/[.!]+$/, ''))}. Using the example numbers below, it returns <strong>${esc(ex.main.label)}: ${esc(ex.main.value)}</strong>.</p></div>
<div class="cta"><div><b>Open the free ${esc(c.name)}</b><span>Type your own numbers and get the answer instantly. No sign-up, no limits.</span></div><a class="btn pri" href="/${c.slug}">Use the ${esc(c.name)} <span aria-hidden="true">↗</span></a></div>

<h2 id="when">When to use the ${esc(c.name)}</h2>
<div class="grid2">
${cards}
</div>

<h2 id="example">A worked example with real numbers</h2>
<p>Reading about a calculator is one thing, seeing it work is better. These are the example values we use on the ${esc(c.name)} page. Change any of them and the results update at once.</p>
<div class="tw"><table><thead><tr><th scope="col">Input</th><th scope="col">Example value</th></tr></thead><tbody>${inTbl}</tbody></table></div>
<p>With those inputs the calculator returns:</p>
<div class="tw"><table><thead><tr><th scope="col">Result</th><th scope="col">Value</th></tr></thead><tbody>${outTbl}</tbody></table></div>
${fig2}
<p><strong>What this tells you.</strong> ${md(k.read)}</p>

<h2 id="formula">The formula behind it</h2>
<p>No black box here. This is the maths the calculator runs, so you can check it by hand or rebuild it in a spreadsheet.</p>
<div class="fx" role="group" aria-label="Formula">${esc(c.formula || '')}</div>
${wikiUrl ? `<p class="src">Want the background? Read the Wikipedia article on <a href="${wikiUrl}" target="_blank" rel="noopener">${esc(wikiName)}</a>.</p>` : ''}

<h2 id="steps">How to use the ${esc(c.name)} in ${(c.how || []).length || 3} steps</h2>
<ol class="steps">${how}</ol>
<p>Related tools help you check the answer from another angle: ${rel.slice(0, 3).map(s => `<a href="/${s}">${esc(names[s])}</a>`).join(', ')}${rel.length > 3 ? ` and <a href="/${rel[3]}">${esc(names[rel[3]])}</a>` : ''} are all free as well.</p>

<h2 id="mistakes">Mistakes that skew the result</h2>
<div class="grid2">
${mist}
</div>

<h2 id="tips">Pro tips</h2>
<ul class="ticks">
${k.tips.map(t => `<li>${md(t)}</li>`).join('\n')}
</ul>
<div class="cta"><div><b>Ready to run your own numbers?</b><span>The ${esc(c.name)} is free for life and works on any phone or laptop.</span></div><a class="btn pri" href="/${c.slug}">Open the tool <span aria-hidden="true">↗</span></a></div>

<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`;
    const desc = (() => { const t = plain(k.lede).replace(/\s+/g, ' '); if (t.length <= 158) return t; const cut = t.slice(0, 157); const i = Math.max(cut.lastIndexOf('. '), -1); return i > 90 ? cut.slice(0, i + 1) : cut.replace(/\s+\S*$/, '') + '…'; })();
    const kw = [...new Set([...(k.kw ? k.kw.split(',').map(s => s.trim()) : []), ...(c.keywords || []), `${c.name} guide`, `how to use ${c.name.toLowerCase()}`])].join(', ');
    posts.push({
      slug, title, h1: h, desc, keywords: kw, og: `/assets/blog/og/${slug}.jpg`, cat: c.cat, published: '2026-12-06', tool: c.slug, toolName: c.name,
      read: `${Math.max(3, Math.round((wc(body) + wc(k.lede)) / 210))} min read`, lede: plain(k.lede), ledeHtml: md(k.lede), crumb: c.name,
      toc, body: body.replace('${FIG2}', ''), faq: fq, preload: `/assets/blog/calc/${slug}-1.svg`,
      pre: `<figure class="fig hero"><img src="/assets/blog/calc/${slug}-1.svg" width="960" height="480" alt="${esc(heroAlt)}" fetchpriority="high" decoding="async"></figure>`,
      relPosts, relTools: rel.map(s => [`/${s}`, names[s], defs[s].short || '']), hub: [hub.path, hub.name], by: k.by || BY[c.cat] || BY.default,
    });
  }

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
  // show a mix of topics first: popular guides lead, then take one from each topic in turn
  const POP = ['mortgage-calculator', 'bmi-calculator', 'resume-maker', 'compound-interest-calculator', 'age-calculator', 'invoice-maker', 'percentage-calculator', 'password-generator', 'calorie-calculator', 'loan-calculator', 'tip-calculator', 'concrete-calculator', 'fuel-cost-calculator', 'ohms-law-calculator', 'date-calculator', 'retirement-calculator', 'tdee-calculator', 'fraction-calculator', 'salary-calculator', 'gpa-calculator'];
  const rank = p => { const i = POP.indexOf(p.tool); return i < 0 ? 999 : i; };
  const byCat = {}; for (const p of posts) (byCat[p.cat] ||= []).push(p);
  for (const l of Object.values(byCat)) l.sort((a, b) => rank(a) - rank(b));
  const cats = ['finance', 'health', 'math', 'resume', 'invoice', 'time', 'life', 'home', 'tech', 'science', 'auto'].filter(c => byCat[c]);
  const mixed = []; for (let i = 0; mixed.length < posts.length; i++) for (const c of cats) if (byCat[c][i]) mixed.push(byCat[c][i]);
  posts.length = 0; posts.push(...mixed);
  const guides = Object.fromEntries(posts.filter(p => p.tool).map(p => [p.tool, { slug: p.slug, h: p.h1 }]));
  return { posts, problems, defs, copy, guides };
}
