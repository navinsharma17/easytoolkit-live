// Builds calculator pages, the category hub and the browser bundle from src/calcs/*.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATMETA } from '../src/calcs/kit.mjs';
import { example } from './blog-calc.mjs';

export async function buildCalcs(ctx) {
  const { SITE, esc, json, abs, write, read, adsCss, adsHead, adsBody, noAds, today, ROOT, copy = {} } = ctx;
  const dir = ROOT + 'src/calcs/';
  const defFiles = fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && !['lib.mjs', 'kit.mjs'].includes(f) && !f.startsWith('_') && !f.endsWith('.test.mjs')).sort();
  const calcs = []; const constNames = [];
  for (const f of defFiles) {
    const mod = await import(pathToFileURL(dir + f).href + '?t=' + Date.now());
    for (const [k, v] of Object.entries(mod)) if (v && typeof v === 'object' && v.slug) { calcs.push({ cat: 'finance', ...v, _file: f }); constNames.push(k); }
  }
  for (const c of calcs) if (c.title.length > 68) c.title = c.title.replace(/ \| Easytoolkit$/, '');
  const slugs = new Set(calcs.map(c => c.slug));
  if (slugs.size !== calcs.length) throw new Error('duplicate calculator slug');

  // ---- browser bundle ----
  const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const metaFree = (n) => n;
  const seen = {};
  for (const f of ['lib.mjs', 'kit.mjs', ...defFiles]) for (const m of fs.readFileSync(dir + f, 'utf8').matchAll(/^(?:export )?(?:const|let|function) (\w+)/gm)) { if (seen[m[1]]) throw new Error(`calc bundle: duplicate top-level name "${m[1]}" in ${f} and ${seen[m[1]]}`); seen[m[1]] = f; }
  let bundle = '(function(){\n' + strip(fs.readFileSync(dir + 'lib.mjs', 'utf8')) + '\n' + strip(fs.readFileSync(dir + 'kit.mjs', 'utf8')) + '\n';
  for (const f of defFiles) bundle += strip(fs.readFileSync(dir + f, 'utf8')) + '\n';
  bundle += `window.ETK_CALCS=[${constNames.join(',')}].filter(function(x){return x&&x.slug});\n})();\n`;
  try { new Function(bundle); } catch (e) { throw new Error('assets/calcs.js would not run in the browser: ' + e.message); }
  write('assets/calcs.js', bundle);

  const byGroup = {};
  for (const c of calcs) (byGroup[c.cat || 'finance'] ||= []).push(c);
  const bySlug = Object.fromEntries(calcs.map(c => [c.slug, c]));
  const head = (title, desc, path, ld, extra = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path)}">
<meta name="theme-color" content="#000103">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs('/assets/og.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${abs('/assets/og.png')}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/calc.css">
${adsCss}${adsHead ? '\n' + adsHead : ''}${extra}
</head>`;
  const topFor = (CM, hubPath, backTo = '/') => `<div class="bg" aria-hidden="true"></div>
<div class="w"><header class="top"><a class="back" href="${backTo}" aria-label="Go back" onclick="if(history.length>1&amp;&amp;document.referrer.indexOf(location.origin)===0){history.back();return false}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Back</span></a><a class="logo" href="/"><span class="mark"></span><span>Easytoolkit</span></a><span class="sp"></span><a class="pill" href="${hubPath}">All ${esc(CM.name.toLowerCase())}</a><a class="pill" href="/temp-mail">Temp Email</a><a class="pill hl" href="/invoice-maker">Invoice Maker</a><a class="pill" href="/blog">Blog</a></header>`;
  const foot = `<footer><span>© ${new Date().getFullYear()} Easytoolkit · 100% free for lifetime</span><a href="/blog">Blog</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/sitemap">Sitemap</a></footer></div>`;
  const ad = '<div class="ad-slot" aria-label="Advertisement"></div>';
  const DISC = { finance: 'Results are estimates for general information, not financial, tax or legal advice. Rates, taxes and fees vary by lender and location.', health: 'This calculator is for general information and is not medical advice. Talk to a doctor or qualified professional about your health.', default: 'Results are for general information. Check important figures before relying on them.' };
  const out = []; const live = {};

  for (const c of calcs) {
    const CM = CATMETA[c.cat], hubPath = CM.path, top = topFor(CM, hubPath, hubPath); const path = '/' + c.slug; live[c.name.replace(/ Calculator$/, '')] = path; live[c.name] = path;
    const plain = t => String(t).replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => a || (bySlug[s] ? bySlug[s].name : s)).replace(/\*\*/g, '');
    const words = q => new Set(q.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 3));
    const faq = [...c.faq]; // the tool's own questions first, then any from the copy that ask something new
    for (const [q, a] of (copy[c.slug] && copy[c.slug].faq) || []) { const w = words(q); if (!faq.some(([o]) => { const v = words(o); return [...w].filter(x => v.has(x)).length >= Math.min(w.size, v.size) * 0.6; })) faq.push([plain(q), plain(a)]); }
    const ld = [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: c.name, url: abs(path), applicationCategory: CM.app, operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: c.desc, keywords: c.keywords.join(', ') },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: CM.name, item: abs(CM.path) }, { '@type': 'ListItem', position: 3, name: c.name, item: abs(path) }] },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@context': 'https://schema.org', '@type': 'HowTo', name: `How to use the ${c.name}`, step: c.how.map((t, i) => ({ '@type': 'HowToStep', position: i + 1, text: t })) },
    ];
    const rel = (c.related || []).filter(s => slugs.has(s)).map(s => bySlug[s]);
    // Real worked example (computed from the calculator at build time) and use cases from the guide copy
    const k = copy[c.slug]; const ex = k ? example(c, k.fb) : null;
    const link = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => bySlug[s] ? `<a href="/${s}">${esc(a || bySlug[s].name)}</a>` : esc(a || s));
    const exHtml = ex && !ex.bad ? `<h2>Worked example</h2><div class="exw"><table class="ex"><caption>Example inputs</caption><tbody>${ex.inputs.slice(0, 8).map(([l, v]) => `<tr><th scope="row">${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table><table class="ex"><caption>Result</caption><tbody><tr><th scope="row">${esc(String(ex.main.label))}</th><td><strong>${esc(String(ex.main.value))}</strong></td></tr>${ex.stats.slice(0, 6).map(([l, v]) => `<tr><th scope="row">${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>${k.read ? `<p>${link(k.read)}</p>` : ''}` : '';
    const useHtml = k && k.use ? `<h2>When to use the ${esc(c.name)}</h2><ul class="uses">${k.use.map(u => { const [a, ...b] = u.split(' — '); return `<li>${b.length ? `<strong>${link(a)}.</strong> ${link(b.join(' — '))}` : link(u)}</li>`; }).join('')}</ul>` : '';
    const split = t => { const [a, ...b] = String(t).split(' — '); return b.length ? `<strong>${link(a)}.</strong> ${link(b.join(' — '))}` : link(t); };
    const mistHtml = k && k.mist ? `<h2>Common mistakes</h2><ul class="uses">${k.mist.map(t => `<li>${split(t)}</li>`).join('')}</ul>` : '';
    const tipsHtml = k && k.tips ? `<h2>Tips</h2><ul class="uses">${k.tips.map(t => `<li>${link(t)}</li>`).join('')}</ul>` : '';
    const wikiHtml = k && k.wiki ? `<p class="disc">Background reading: <a href="https://en.wikipedia.org/wiki/${encodeURI(k.wiki)}" rel="noopener">${esc(k.wiki.replace(/_/g, ' '))}</a> on Wikipedia.</p>` : '';
    const html = `${head(c.title, c.desc, path, ld)}
<body data-calc="${c.slug}">
${top}
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="${CM.path}">${esc(CM.name)}</a> › ${esc(c.name)}</nav>
<h1>${esc(c.h1)}</h1><p class="lead">${esc(c.intro)}</p>
<div class="grid"><section class="card" aria-label="Inputs"><h2 class="ct">Your numbers</h2><form id="form" onsubmit="return false" autocomplete="off"></form></section>
<section class="card" aria-label="Results"><h2 class="ct">Your result</h2><div id="out" aria-live="polite"><noscript>This calculator needs JavaScript.</noscript></div></section></div>
${ad}
<div class="seo">
${k && k.lede ? `<p class="why">${link(k.lede)}</p>` : ''}
<h2>How to use the ${esc(c.name)}</h2><ol>${c.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
${useHtml}
${exHtml}
<h2>Formula</h2><div class="formula">${esc(c.formula).replace(/\n/g, '<br>')}</div>
${wikiHtml}
${mistHtml}
${tipsHtml}
${c.about ? `<h2>About ${esc(c.name.replace(/ Calculator$/, '').toLowerCase())}</h2>${c.about.map(p => `<p>${esc(p)}</p>`).join('')}` : ''}
<h2>Frequently asked questions</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
${rel.length ? `<h2>Related calculators</h2><div class="rel">${rel.map(r => `<a href="/${r.slug}">${esc(r.name)}<small>${esc(r.short || '')}</small></a>`).join('')}</div>` : ''}
<p class="disc">${esc(DISC[c.cat] || DISC.default)}</p>
</div>
${foot}
<script src="/assets/calcs.js" defer></script><script src="/assets/calc.js" defer></script>${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
    write(c.slug + '.html', html); out.push({ path, pri: '0.8' });
  }

  // ---- category hubs ----
  // A hub explains which tool answers which question, using each tool's own opening lines.
  const first = t => { const txt = String(t).replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => a || (bySlug[s] ? bySlug[s].name : s)).replace(/\*\*/g, ''); let out = ''; for (const p of txt.split(/(?<=[.?!]) /)) { out += (out ? ' ' : '') + p; if (out.length >= 90 && p.endsWith('.')) break; } return out; };
  const hubNotes = list => { const g = list.filter(c => copy[c.slug] && copy[c.slug].use).slice(0, 12); return g.length ? `<section class="seo"><h2>Which one do you need?</h2>${g.map(c => `<h3><a href="/${c.slug}">${esc(c.name)}</a></h3><p>${esc(first(copy[c.slug].lede))}</p>`).join('')}</section>` : ''; };
  const cats = [];
  for (const [id, CM] of Object.entries(CATMETA)) {
    const list = calcs.filter(c => c.cat === id); if (!list.length) continue;
    const groups = {}; for (const c of list) (groups[c.group] ||= []).push(c);
    cats.push({ id, ...CM, list, groups });
    const hubTitle = `Free ${CM.name} Calculators: ${list.slice(0, 4).map(c => c.name.replace(/ Calculator$/, '')).join(', ')} & More`;
    const hubDesc = `${list.length} free ${CM.name.toLowerCase()} tools. ${CM.blurb}. No sign-up, instant results.`;
    const hub = `${head(hubTitle, hubDesc, CM.path, [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: CM.name, url: abs(CM.path), description: hubDesc }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: CM.name, item: abs(CM.path) }] }])}
<body>
${topFor(CM, CM.path)}
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${esc(CM.name)}</nav>
<h1>${esc(CM.name)}</h1><p class="lead">${esc(CM.blurb)}. Every tool is free, instant and works without sign-up.</p>
<div class="card" style="margin-bottom:18px"><div class="in"><input id="hq" type="search" placeholder="Search ${list.length} tools…" aria-label="Search tools" autocomplete="off"></div></div>
${Object.entries(groups).map(([g, items]) => `<section class="hubg"><h2 style="font-weight:500;font-size:21px;margin:30px 0 12px">${esc(g)}</h2><div class="hub-g rel">${items.map(c => `<a href="/${c.slug}" data-n="${esc((c.name + ' ' + c.keywords.join(' ')).toLowerCase())}">${esc(c.name)}<small>${esc(c.short || '')}</small></a>`).join('')}</div></section>`).join('\n')}
${hubNotes(list)}
<p class="disc">${esc(DISC[id] || DISC.default)}</p>
${foot}
<script>var q=document.getElementById('hq');q.addEventListener('input',function(){var v=q.value.toLowerCase().trim();document.querySelectorAll('.hub-g a').forEach(function(a){a.style.display=!v||a.dataset.n.indexOf(v)>-1?'':'none'});document.querySelectorAll('.hubg').forEach(function(s){s.style.display=[].some.call(s.querySelectorAll('a'),function(a){return a.style.display!=='none'})?'':'none'})})</script>
</body>
</html>
`;
    write(CM.path.slice(1) + '.html', noAds(hub)); out.push({ path: CM.path, pri: '0.9' });
  }
  return { pages: out, live, count: calcs.length, list: calcs, cats };
}
