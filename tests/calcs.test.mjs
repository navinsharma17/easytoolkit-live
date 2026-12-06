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
// ---- health
near('bmi 70/175', run('bmi-calculator', { u: 'me', cm: 175, wkg: 70 }).raw.b, 22.857, 0.01);
near('navy bf male', run('body-fat-calculator', { sex: 'm', u: 'me', cm: 180, wkg: 80, neck: 40, waist: 90 }).raw.n, 11.97, 0.1);
near('mifflin male', run('bmr-calculator', { sex: 'm', age: 30, u: 'me', cm: 180, wkg: 80 }).raw.mf, 1780);
near('ckd-epi 2021', run('gfr-calculator', { age: 50, sex: 'm', cu: 'mg', scr: 1.0 }).raw.e, 91.7, 0.1);
near('epley 185x5', run('one-rep-max-calculator', { u: 'lb', w: 185, r: 5 }).raw.f.Epley, 215.83, 0.01);
near('bac widmark', run('bac-calculator', { u: 'me', wkg: 80, sex: 'm', dr: 4, hrs: 0 }).raw.bac, 0.1029, 0.001);
near('devine male 70in', run('ideal-weight-calculator', { u: 'us', ft: 5, inch: 10, sex: 'm' }).raw.d, 73);
near('calories burned', run('calories-burned-calculator', { u: 'me', wkg: 70, act: 'Running (6 mph)', min: 30 }).raw.kcal, 343);
near('ww points', run('weight-watcher-points-calculator', { cal: 250, fat: 8, fiber: 3 }).raw.pts, 5);
{ const d = run('pregnancy-calculator', { lmp: '2026-01-01', cyc: 28 }).raw.due; near('due date', d.getTime(), Date.UTC(2026, 9, 8)); }
// ---- math
near('pct of', run('percentage-calculator', { mode: 'of', x: 15, y: 80 }).raw.r, 12);
near('pct change', run('percentage-calculator', { mode: 'chg', x: 50, y: 75 }).raw.r, 50);
{ const f = run('fraction-calculator', { op: '+', w1: 0, n1: 1, d1: 2, w2: 0, n2: 1, d2: 3 }).raw; near('1/2+1/3 num', f.n, 5); near('1/2+1/3 den', f.d, 6); }
{ const f = run('fraction-calculator', { op: '/', w1: 1, n1: 1, d1: 2, w2: 0, n2: 3, d2: 4 }).raw; near('1 1/2 ÷ 3/4 = 2', f.n / f.d, 2); }
{ const q = run('quadratic-formula-calculator', { a: 1, b: -3, c: -4 }).raw; near('quad r1', q.r1, 4); near('quad r2', q.r2, -1); near('quad vertex x', q.vx, 1.5); }
{ const s = run('standard-deviation-calculator', { d: '2 4 4 4 5 5 7 9', t: 'p' }).raw; near('pop sd', s.s.sdP, 2); near('sample sd', s.s.sdS, 2.13809, 0.0001); }
near('z-score', run('z-score-calculator', { mode: 'z', x: 85, mu: 70, sg: 10 }).raw.z, 1.5);
near('z percentile', run('z-score-calculator', { mode: 'z', x: 85, mu: 70, sg: 10 }).raw.L, 0.9331928, 1e-6);
near('p two-tailed z=1.96', run('p-value-calculator', { dist: 'z', v: 1.96, tail: 'two', al: 0.05 }).raw.p, 0.04999579, 1e-6);
near('p two-tailed t=2.086 df20', run('p-value-calculator', { dist: 't', v: 2.086, df1: 20, tail: 'two', al: 0.05 }).raw.p, 0.05, 0.0005);
near('chi2 3.841 df1', run('p-value-calculator', { dist: 'chi', v: 3.841, df1: 1, al: 0.05 }).raw.p, 0.05, 0.0005);
near('F 4.96 df 1,10', run('p-value-calculator', { dist: 'f', v: 4.9646, df1: 1, df2: 10, al: 0.05 }).raw.p, 0.05, 0.0005);
near('CI mean margin', run('confidence-interval-calculator', { mode: 'mean', cl: '0.95', n: 30, xb: 52, s: 8, sd: 's' }).raw.me, 2.9873, 0.001);
near('sample size 95/5', run('sample-size-calculator', { mode: 'prop', cl: '0.95', e: 5, p: 50, pop: 0 }).raw.n, 385);
near('nCr 10,3', Number(run('permutation-combination-calculator', { n: 10, r: 3 }).raw.nCr), 120);
near('nPr 10,3', Number(run('permutation-combination-calculator', { n: 10, r: 3 }).raw.nPr), 720);
near('gcf', Number(run('gcf-calculator', { d: '48, 180' }).raw.g), 12);
near('lcm', Number(run('lcm-calculator', { d: '12, 18, 30' }).raw.l), 180);
near('prime fac 360', run('prime-factorization-calculator', { n: 360 }).raw.f.map(x => x.join('^')).join(',') === '2^3,3^2,5^1' ? 1 : 0, 1);
near('triangle 3-4-5 area', run('triangle-calculator', { mode: 'sss', sa: 3, sb: 4, sc: 5 }).raw.ts[0].area, 6);
near('right tri hyp', run('right-triangle-calculator', { k: 'ab', a: 3, b: 4 }).raw.c, 5);
near('pythagoras', run('pythagorean-theorem-calculator', { f: 'a', b: 12, c: 13 }).raw.r, 5);
near('circle area r5', run('circle-calculator', { k: 'r', x: 5, ang: 0 }).raw.a, 78.5398, 0.001);
near('circle from circumference', run('circle-calculator', { k: 'c', x: 31.4159265, ang: 0 }).raw.r, 5, 0.001);
near('cyl volume', run('volume-calculator', { s: 'cyl', u: 'cm', r: 5, h: 10 }).raw.vol, 785.398, 0.001);
near('sphere surface', run('surface-area-calculator', { s: 'sph', u: 'cm', sr: 1 }).raw.t, 4 * Math.PI, 0.0001);
near('trapezoid', run('area-calculator', { s: 'trap', u: 'cm', za: 4, zb: 8, zh: 5 }).raw.a, 30);
near('binary add', Number(run('binary-calculator', { op: 'add', a: '1011', b: '110' }).raw.r), 17);
near('hex ff', Number(run('hex-calculator', { op: 'conv', a: 'FF' }).raw.r), 255);
near('long div q', Number(run('long-division-calculator', { a: '1234567', b: '12', dp: 5 }).raw.q), 102880);
near('long div r', Number(run('long-division-calculator', { a: '1234567', b: '12', dp: 5 }).raw.r), 7);
near('half-life remaining', run('half-life-calculator', { f: 'rem', n0: 100, hl: 5, t: 10 }).raw.nt, 25);
near('half-life T', run('half-life-calculator', { f: 'hl', n0: 100, nt: 25, t: 10 }).raw.hl, 5);
near('det 2x2', run('matrix-calculator', { op: 'det', a: '1 2\n3 4' }).raw.d, -2);
near('matrix mult', run('matrix-calculator', { op: 'mul', a: '1 2\n3 4', b: '5 6\n7 8' }).raw.res[1][1], 50);
near('inverse 2x2', run('matrix-calculator', { op: 'inv', a: '4 7\n2 6' }).raw.res[0][0], 0.6);
near('slope', run('slope-calculator', { x1: 1, y1: 2, x2: 5, y2: 10 }).raw.m, 2);
near('arith seq', run('number-sequence-calculator', { t: 'ar', a1: 3, d: 4, n: 10 }).raw.nth, 39);
near('geo seq sum', run('number-sequence-calculator', { t: 'ge', a1: 2, d: 3, n: 5 }).raw.sum, 242);
near('fib 20', Number(run('number-sequence-calculator', { t: 'fi', n: 20 }).raw.nth), 6765);
near('geo distance NY-London', run('distance-calculator', { m: 'geo', x1: 40.7128, y1: -74.006, x2: 51.5074, y2: -0.1278 }).raw.km, 5570, 10);
near('3d distance', run('distance-calculator', { m: 'xyz', x1: 0, y1: 0, z1: 0, x2: 1, y2: 2, z2: 2 }).raw.d, 3);
near('log base 2', run('log-calculator', { mode: 'log', x: 8, b: 2 }).raw.r, 3);
near('rounding half up', run('rounding-calculator', { x: 2.675, by: 'dp', k: 2, m: 'half' }).raw.r, 2.68);
near('banker rounding', run('rounding-calculator', { x: 2.5, by: 'dp', k: 0, m: 'even' }).raw.r, 2);
near('sig figs', run('rounding-calculator', { x: 123456, by: 'sig', k: 3, m: 'half' }).raw.r, 123000);
near('root 27 cube', run('root-calculator', { x: 27, n: 3 }).raw.r, 3, 0.000001);
near('percent error', run('percent-error-calculator', { mode: 'err', a: 9.6, b: 9.81 }).raw.e, 2.1407, 0.001);
near('mean', run('average-calculator', { d: '4, 8, 15, 16, 23, 42' }).raw.mean, 18);
near('median', run('mean-median-mode-range-calculator', { d: '3 7 7 9 12 15 21' }).raw.median, 9);
near('quartiles IQR', run('statistics-calculator', { d: '1 2 3 4 5 6 7 8' }).raw.iqr, 4);
near('ratio simp', run('ratio-calculator', { mode: 'simp', a: 12, b: 18, c: 0 }).raw.s.join(':') === '2:3' ? 1 : 0, 1);
near('ratio solve', run('ratio-calculator', { mode: 'solve', find: 'd', a: 3, b: 4, c2: 9 }).raw.r, 12);
near('big factorial 25', run('big-number-calculator', { a: '25', op: 'fact', b: '0' }).raw.s === '15511210043330985984000000' ? 1 : 0, 1);
near('sci notation', run('scientific-notation-calculator', { n: '123456.789' }).raw.sci === '1.23456789 × 10⁵' ? 1 : 0, 1);
near('sci notation small', run('scientific-notation-calculator', { n: '0.00045' }).raw.sci === '4.5 × 10⁻⁴' ? 1 : 0, 1);
near('exponent', run('exponent-calculator', { b: 2, e: 10 }).raw.r, 1024);
near('rng in range', (() => { const o = run('random-number-generator', { lo: 5, hi: 9, n: 50, t: 'int', u: 'yes', s: 'none', dp: 2 }).raw.out; return o.length === 50 && o.every(x => x >= 5 && x <= 9 && Number.isInteger(x)) ? 1 : 0; })(), 1);
near('rng unique', (() => { const o = run('random-number-generator', { lo: 1, hi: 10, n: 10, t: 'int', u: 'no', s: 'asc', dp: 2 }).raw.out; return new Set(o).size === 10 ? 1 : 0; })(), 1);
{ const ev = (await import('../src/calcs/math.mjs')).evalExpr; near('eval precedence', ev('2+3*4'), 14); near('eval neg pow', ev('-2^2'), -4); near('eval sin deg', ev('sin(30)', true), 0.5); near('eval pct', ev('120×15%'), 18); near('eval fact', ev('5!'), 120); near('eval pi', ev('2pi'), 2 * Math.PI); near('eval right assoc', ev('2^3^2'), 512); near('eval sqrt', ev('√16+√(9)'), 7); near('eval mod', ev('17 mod 5'), 2); }
console.log(`\n${pass} passed, ${fail} failed, ${Object.keys(all).length} calculators`);
process.exit(fail ? 1 : 0);
