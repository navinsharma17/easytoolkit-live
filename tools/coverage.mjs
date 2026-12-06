// Checks that every tool in the 208-tool inventory (src/data2.js) has a live page. Run: node tools/coverage.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const ROOT = new URL('../', import.meta.url).pathname;
const src = fs.readFileSync(ROOT + 'src/data2.js', 'utf8');
const start = src.indexOf('CATS=['), end = src.indexOf('\n];', start) + 3;
const CATS = new Function(src.slice(start, end).replace('CATS=', 'return ') )();
const dir = ROOT + 'src/calcs/';
const calcs = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && !['lib.mjs', 'kit.mjs'].includes(f)))
  for (const v of Object.values(await import(pathToFileURL(dir + f).href))) if (v && v.slug) calcs.push(v);
const norm = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').replace(/\b(calculator|converter|generator|predictor)\b/g, '').replace(/\s+/g, ' ').trim();
const pages = new Set(fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).map(f => f.replace('.html', '')));
const SPECIAL = { 'Temp Email': 'temp-mail', 'Temp Phone Number': 'temp-number', 'Resume Maker': 'resume-maker', 'Invoice Maker': 'invoice-maker' };
let total = 0; const missing = [], paused = [];
for (const cat of CATS) for (const [, tools] of cat.groups) for (const t of tools) {
  total++;
  if (SPECIAL[t]) { if (!pages.has(SPECIAL[t])) missing.push(`${cat.name}: ${t} (expected /${SPECIAL[t]})`); else if (t === 'Temp Phone Number') paused.push(t); continue; }
  const n = norm(t);
  const hit = calcs.find(c => (c.inv || []).includes(t) || norm(c.name) === n || norm(c.name).replace(/ and /g, ' ') === n.replace(/ and /g, ' ') || c.slug === n.replace(/ /g, '-') + '-calculator' || c.slug === n.replace(/ /g, '-'));
  if (!hit) missing.push(`${cat.name}: ${t}`); else if (!pages.has(hit.slug)) missing.push(`${cat.name}: ${t} (page /${hit.slug} not built)`);
}
console.log(`${total} tools in the inventory, ${calcs.length} calculators/tools built.`);
if (paused.length) console.log('Paused (page exists, noindex):', paused.join(', '));
if (missing.length) { console.log('MISSING:\n  ' + missing.join('\n  ')); process.exit(1); }
console.log('Every inventory tool has a live page.');
