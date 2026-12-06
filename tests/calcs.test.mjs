// Run: node tests/calcs.test.mjs   (checks calculators against hand-verified values)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pmt, amortize, irr } from '../src/calcs/lib.mjs';
const F = { money: x => x, pct: x => x, num: x => x, ym: x => x };
const dir = new URL('../src/calcs/', import.meta.url).pathname;
const all = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && !['lib.mjs', 'kit.mjs'].includes(f)))
  for (const [k, v] of Object.entries(await import(pathToFileURL(dir + f)))) if (v && v.slug) all[v.slug] = v;
let pass = 0, fail = 0;
const near = (name, got, want, tol = 0.01) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : (fail++, console.log('FAIL', name, 'got', got, 'want', want)); };
const run = (slug, over = {}) => { const c = all[slug]; const v = Object.fromEntries(c.fields.map(f => [f.id, f.def])); return c.compute({ ...v, ...over }, F); };

// ---- every calculator runs with its default numbers and returns a result
for (const [slug, c] of Object.entries(all)) {
  try { const r = run(slug); if (r.error && !c.needsRates) { fail++; console.log('FAIL default error', slug, r.error); } else pass++; if (!c.needsRates && !r.error) { for (const k of ['main']) if (!r[k]) { fail++; console.log('no main', slug); } } }
  catch (e) { fail++; console.log('FAIL crash', slug, e.message); }
  for (const k of ['title', 'desc', 'h1', 'intro', 'how', 'formula', 'faq', 'keywords', 'related', 'group', 'short']) if (!c[k]) { fail++; console.log('FAIL missing', slug, k); }
  if (c.title.length > 75) console.log('warn long title', slug, c.title.length);
  if (c.desc.length > 160) console.log('warn long desc', slug, c.desc.length);
  for (const r of c.related) if (!all[r]) { fail++; console.log('FAIL related missing', slug, '->', r); }
}
// ---- known values
near('pmt 300k 6.5% 30y', pmt(300000, .065 / 12, 360), 1896.20);
near('interest 300k', amortize(300000, .065 / 12, 360).totalInt, 382633.47);
near('loan 25k 9% 5y', run('loan-calculator').raw.p, 518.96);
near('mortgage P&I', run('mortgage-calculator').raw.pi, 2022.62);
near('mortgage total', run('mortgage-calculator').raw.total, 2514.29, 0.02);
near('compound 10k 5% monthly 10y', run('compound-interest-calculator', { p0: 10000, dep: 0, rate: 5, yrs: 10, f: '12' }).raw.g.bal, 16470.09);
near('FV annuity', run('future-value-calculator', { pv: 0, pmt: 200, rate: 6, yrs: 15, f: '12' }).raw.fv, 58163.74, 0.05);
near('income tax 2026 single', run('income-tax-calculator', { inc: 85000, pre: 6000 }).raw.tax, 8550);
near('CAGR', run('average-return-calculator', { mode: 'values', start: 10000, end: 24000, yrs: 8 }).raw.c, 11.6, 0.05);
near('estate', run('estate-tax-calculator').raw.tax, 1080000);
near('vat add', run('vat-calculator', { amt: 1000, preset: '20' }).raw.gross, 1200);
near('vat remove', run('vat-calculator', { mode: 'remove', amt: 1200, preset: '20' }).raw.net, 1000);
near('sales tax reverse', run('sales-tax-calculator', { mode: 'post', amt: 108.25, rate: 8.25 }).raw.pre, 100);
near('uk sdlt 300k std', run('uk-mortgage-calculator', { price: 300000, dep: 60000 }).raw.sd, 5000);
near('uk sdlt 300k ftb', run('uk-mortgage-calculator', { price: 300000, dep: 60000, buyer: 'ftb' }).raw.sd, 0);
near('uk sdlt 400k ftb', run('uk-mortgage-calculator', { price: 400000, dep: 80000, buyer: 'ftb' }).raw.sd, 5000);
near('uk sdlt 500k std', run('uk-mortgage-calculator', { price: 500000, dep: 100000 }).raw.sd, 15000);
near('rmd', run('rmd-calculator').raw.r, 500000 / 24.6, 0.01);
near('bond at par', run('bond-calculator', { ytm: 5, coupon: 5 }).raw.price, 1000, 0.01);
near('bond ytm roundtrip', run('bond-calculator', { mode: 'ytm', price: 1039.91 }).raw.y * 100, 4.5, 0.01);
near('irr roundtrip', irr([-10000, 2500, 3500, 4000, 4500]) * 100, 15.105, 0.01);
near('discount stack', run('discount-calculator', { price: 100, d1: 20, d2: 10, coupon: 0, tax: 0 }).raw.c, 72);
near('margin from cost+price', run('margin-calculator').raw.margin, 40);
near('margin from price+margin', run('margin-calculator', { mode: 'pm', price: 100, m: 25 }).raw.cost, 75);
near('percent off orig', run('percent-off-calculator', { mode: 'orig', sale: 60, p: 25 }).raw.o, 80);
near('salary 25/h', run('salary-calculator').raw.year, 52000);
near('tvm pmt', run('finance-calculator', { solve: 'pmt', pv: 200000, fv: 0, n: 360, rate: 6.5 }).raw.pmt, -1264.14, 0.02);
near('tvm rate', run('finance-calculator', { solve: 'rate', pv: -10000, pmt: 0, fv: 20000, n: 10, ppy: '1' }).raw.rate, 7.177, 0.01);
near('apr > rate', run('apr-calculator').raw.apr, 6.745, 0.01);
near('simple interest', run('simple-interest-calculator').raw.i, 900);
near('simple rate solve', run('simple-interest-calculator', { solve: 'r', p: 5000, t: 3, i: 900 }).raw.r * 100, 6);
near('depreciation SL', run('depreciation-calculator', { method: 'sl' }).raw.first, 5625);
near('auto lease dep', run('auto-lease-calculator').raw.dep, (38000 + 695 - 2000 - 40000 * .58) / 36, 0.01);
near('canada pmt monthly', run('canadian-mortgage-calculator').raw.mp, 3700.43, 0.02);
near('debt-free months >0', run('debt-payoff-calculator').raw.a.months, 30, 12);
console.log(`\n${pass} passed, ${fail} failed, ${Object.keys(all).length} calculators`);
process.exit(fail ? 1 : 0);
