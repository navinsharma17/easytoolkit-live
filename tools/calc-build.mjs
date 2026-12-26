// Builds calculator pages, the category hub and the browser bundle from src/calcs/*.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATMETA } from '../src/calcs/kit.mjs';
import { example } from './blog-calc.mjs';
import { headLinks, cssLinks, css, header, footer, crumbs } from './chrome.mjs';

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
  // One bundle per source file (plus the files it imports), so a page only downloads its own family of calculators.
  const deps = f => { const out = []; const add = x => { for (const m of fs.readFileSync(dir + x, 'utf8').matchAll(/^import .* from '\.\/([\w-]+\.mjs)';?/gm)) if (!['lib.mjs', 'kit.mjs'].includes(m[1])) add(m[1]); if (!out.includes(x)) out.push(x); }; add(f); return out; };
  fs.rmSync(ROOT + 'assets/calcs', { recursive: true, force: true }); fs.mkdirSync(ROOT + 'assets/calcs', { recursive: true });
  for (const f of defFiles) {
    const names = calcs.map((c, i) => c._file === f ? constNames[i] : '').filter(Boolean); if (!names.length) continue;
    const bundle = '(function(){\n' + ['lib.mjs', 'kit.mjs', ...deps(f)].map(x => strip(fs.readFileSync(dir + x, 'utf8'))).join('\n') + `\nwindow.ETK_CALCS=[${names.join(',')}];\n})();\n`;
    const name = `assets/calcs/${f.replace('.mjs', '.js')}`;
    try { new Function(bundle); } catch (e) { throw new Error(name + ' would not run in the browser: ' + e.message); }
    write(name, bundle);
  }
  // Height of each calculator once its script has drawn it (tools/heights.mjs), reserved so the text below does not jump.
  const heights = JSON.parse(fs.readFileSync(ROOT + 'src/calc-heights.json', 'utf8'));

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
${headLinks}
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs('/assets/og.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${abs('/assets/og.png')}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
${cssLinks}
${css('calc.css')}
${adsCss}${adsHead ? '\n' + adsHead : ''}${extra}
</head>`;
  const foot = footer();
  const ad = '<div class="ad-slot" aria-label="Advertisement"></div>';
  const DISC = { finance: 'Results are estimates for general information, not financial, tax or legal advice. Rates, taxes and fees vary by lender and location.', health: 'This calculator is for general information and is not medical advice. Talk to a doctor or qualified professional about your health.', default: 'Results are for general information. Check important figures before relying on them.' };
  const out = []; const live = {};

  for (const c of calcs) {
    const CM = CATMETA[c.cat], hubPath = CM.path, path = '/' + c.slug; live[c.name.replace(/ Calculator$/, '')] = path; live[c.name] = path;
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
    const whole = n => new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(n);
    // Optional static table: pay(row, col) for each salary and number of years
    const refHtml = c.ref ? `<h2>${esc(c.ref.title)}</h2><table class="ex ref"><thead><tr><th scope="col">${esc(`${c.ref.first} (${c.currency})`)}</th>${c.ref.cols.map(y => `<th scope="col">${y} year${y > 1 ? 's' : ''}</th>`).join('')}</tr></thead><tbody>${c.ref.rows.map(s => `<tr><th scope="row">${whole(s)}</th>${c.ref.cols.map(y => `<td>${whole(c.ref.pay(s, y))}</td>`).join('')}</tr>`).join('')}</tbody></table>${c.ref.note ? `<p class="disc">${esc(c.ref.note)}</p>` : ''}` : '';
    const html = `${head(c.title, c.desc, path, ld)}
<body data-calc="${c.slug}" data-cat="${c.cat}"${c.currency ? ` data-money="${c.currency}"` : ''}>
${header('/#calculators')}
<main id="main"><div class="ptop"><div class="w">${crumbs([['Home', '/'], [esc(CM.name), CM.path], [esc(c.name)]], hubPath)}
<h1>${esc(c.h1)}</h1><p class="lead">${esc(c.intro)}</p></div></div>
<div class="w"><div class="desk"${heights[c.slug] ? ` style="--m:${heights[c.slug][0]}px;--d:${heights[c.slug][1]}px"` : ''}><section class="in-side" aria-label="Inputs"><h2 class="ct">Your numbers</h2><form id="form" onsubmit="return false" autocomplete="off"></form></section>
<section class="out-side" aria-label="Results"><h2 class="ct">Your result</h2><div id="out" aria-live="polite"><noscript>This calculator needs JavaScript.</noscript></div></section></div>
${ad}
<div class="body"><div class="seo">
${k && k.lede ? `<p class="why">${link(k.lede)}</p>` : ''}
<h2>How to use the ${esc(c.name)}</h2><ol>${c.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
${useHtml}
${exHtml}
${refHtml}
<h2>Formula</h2><div class="formula">${esc(c.formula).replace(/\n/g, '<br>')}</div>
${wikiHtml}
${mistHtml}
${tipsHtml}
${c.about ? `<h2>About ${esc(c.name.replace(/ Calculator$/, '').toLowerCase())}</h2>${c.about.map(p => `<p>${esc(p)}</p>`).join('')}` : ''}
<h2>Frequently asked questions</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
<p class="disc">${esc(DISC[c.cat] || DISC.default)}</p>
</div>
<aside class="side" aria-label="Related">${rel.length ? `<h2>Related calculators</h2><ul>${rel.map(r => `<li><a href="/${r.slug}">${esc(r.name)}</a><small>${esc(r.short || '')}</small></li>`).join('')}</ul>` : ''}<a class="kbtn" href="${CM.path}">All ${esc(CM.name)} tools</a></aside></div>
</div></main>
${foot}
<script src="/assets/calcs/${c._file.replace('.mjs', '')}.js" defer></script><script src="/assets/calc.js" defer></script>${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
    write(c.slug + '.html', html); out.push({ path, pri: '0.8' });
  }

  // ---- category hubs ----
  // A hub explains which tool answers which question, using each tool's own opening lines.
  const first = t => { const txt = String(t).replace(/\{\{([\w-]+)(?:\|([^}]+))?\}\}/g, (_, s, a) => a || (bySlug[s] ? bySlug[s].name : s)).replace(/\*\*/g, ''); let out = ''; for (const p of txt.split(/(?<=[.?!]) /)) { out += (out ? ' ' : '') + p; if (out.length >= 90 && p.endsWith('.')) break; } return out; };
  const hubNotes = list => { const g = list.filter(c => copy[c.slug] && copy[c.slug].use).slice(0, 12); return g.length ? `<section class="seo"><h2>Which one do you need?</h2>${g.map(c => `<h3><a href="/${c.slug}">${esc(c.name)}</a></h3><p>${esc(first(copy[c.slug].lede))}</p>`).join('')}</section>` : ''; };
  // Search titles name the tools people look for most and stay under about 60 characters
  const HUB_TITLE = {
    finance: 'Free Finance Calculators: Mortgage, Loan, Interest & Tax',
    health: 'Free Health Calculators: BMI, Calorie, Due Date & More',
    math: 'Free Math Calculators: Percentage, Fraction & Scientific',
    time: 'Free Date & Time Calculators: Age, Days Between, Hours',
    home: 'Free Home & Construction Calculators: Concrete, Tile, BTU',
    science: 'Free Science Calculators: Molarity, Density, Ohms Law',
    auto: 'Free Auto & Travel Calculators: Fuel Cost, Mileage, MPG',
    tech: 'Free Developer Tools: Password Generator, Subnet, Base64',
    life: 'Free Everyday Calculators: Units, GPA, Tip & Dice Roller',
  };
  const cats = [];
  for (const [id, CM] of Object.entries(CATMETA)) {
    const list = calcs.filter(c => c.cat === id); if (!list.length) continue;
    const groups = {}; for (const c of list) (groups[c.group] ||= []).push(c);
    cats.push({ id, ...CM, list, groups });
    const hubTitle = HUB_TITLE[id];
    if (!hubTitle) throw new Error(`No hub title for ${id}: add it to HUB_TITLE`);
    const hubDesc = `${list.length} free ${CM.name.toLowerCase()} tools. ${CM.blurb}. No sign-up, instant results.`;
    const hub = `${head(hubTitle, hubDesc, CM.path, [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: CM.name, url: abs(CM.path), description: hubDesc }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: CM.name, item: abs(CM.path) }] }])}
<body data-cat="${id}">
${header('/#calculators')}
<main id="main"><div class="ptop"><div class="w">${crumbs([['Home', '/'], [esc(CM.name)]])}
<h1>${esc(CM.name)} ${id === 'tech' ? 'tools' : 'calculators'}</h1><p class="lead">${esc(CM.blurb)}. Every tool is free, instant and works without sign-up.</p>
<div class="hs"><input id="hq" type="search" placeholder="Search these ${list.length} tools" aria-label="Search these ${list.length} tools" autocomplete="off"></div></div></div>
<div class="w"><p class="none" id="hn" role="status" hidden>No tool here matches that. Try a shorter word, or <a href="/#calculators">look through all topics</a>.</p>
${Object.entries(groups).map(([g, items]) => `<section class="hubg"><h2>${esc(g)}</h2><ul class="hub-g">${items.map(c => `<li data-n="${esc((c.name + ' ' + c.keywords.join(' ')).toLowerCase())}"><a href="/${c.slug}">${esc(c.name)}</a><small>${esc(c.short || '')}</small></li>`).join('')}</ul></section>`).join('\n')}
<div class="body">${hubNotes(list)}</div>
<p class="disc">${esc(DISC[id] || DISC.default)}</p></div></main>
${foot}
<script>var q=document.getElementById('hq');q.addEventListener('input',function(){var v=q.value.toLowerCase().trim();document.querySelectorAll('.hub-g li').forEach(function(a){a.hidden=!(!v||a.dataset.n.indexOf(v)>-1)});var any=false;document.querySelectorAll('.hubg').forEach(function(s){var on=[].some.call(s.querySelectorAll('li'),function(a){return !a.hidden});s.hidden=!on;any=any||on});document.getElementById('hn').hidden=any})</script>
</body>
</html>
`;
    write(CM.path.slice(1) + '.html', noAds(hub)); out.push({ path: CM.path, pri: '0.9' });
  }
  return { pages: out, live, count: calcs.length, list: calcs, cats };
}
