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
// Gulf end of service: published examples (Khaleej Times for the UAE, HD Law Firm for Saudi Arabia)
const gulfRun = (slug, o) => run(slug, { from: '2016-01-01', unpaid: 0, ...o }).raw.total;
near('uae 12000 8y', gulfRun('uae-gratuity-calculator', { basic: 12000, to: '2023-12-31' }), 78000);
near('uae under 1y', gulfRun('uae-gratuity-calculator', { basic: 12000, to: '2016-12-30' }), 0);
near('uae cap', gulfRun('uae-gratuity-calculator', { basic: 1000, from: '1990-01-01', to: '2025-12-31' }), 24000);
near('uae unpaid year', gulfRun('uae-gratuity-calculator', { basic: 3000, to: '2018-12-31', unpaid: 365 }), 4200);
for (const [w, to, full, left] of [[9000, '2016-11-30', 4125, 0], [6000, '2018-12-31', 9000, 3000], [8000, '2020-06-30', 18000, 6000], [10000, '2020-12-31', 25000, 8333.33], [12000, '2022-03-31', 45000, 30000], [10000, '2023-12-31', 55000, 36666.67], [7000, '2025-12-31', 52500, 52500]]) {
  near(`saudi ${w} to ${to}`, gulfRun('saudi-end-of-service-calculator', { basic: w, allow: 0, to, why: 'end' }), full);
  near(`saudi ${w} to ${to} resigned`, gulfRun('saudi-end-of-service-calculator', { basic: w, allow: 0, to, why: 'resign' }), left);
}
near('qatar 1500 5y', gulfRun('qatar-gratuity-calculator', { basic: 1500, to: '2020-12-31', weeks: 3 }), 5250);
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
// ---- date & time
{ const a = run('age-calculator', { b: '1990-06-15', t: '2026-12-06' }).raw.a; near('age y', a.y, 36); near('age m', a.m, 5); near('age d', a.d, 21); }
near('age days', run('age-calculator', { b: '2000-01-01', t: '2000-12-31' }).raw.days, 365);
near('date add', run('date-calculator', { m: 'add', s: '2026-01-15', y: 0, mo: 3, w: 0, d: 10, bd: 'cal' }).raw.r.getTime(), Date.UTC(2026, 3, 25));
near('date month clamp', run('date-calculator', { m: 'add', s: '2026-01-31', y: 0, mo: 1, w: 0, d: 0, bd: 'cal' }).raw.r.getTime(), Date.UTC(2026, 1, 28));
near('date business days', run('date-calculator', { m: 'add', s: '2026-12-04', y: 0, mo: 0, w: 0, d: 1, bd: 'bus' }).raw.r.getTime(), Date.UTC(2026, 11, 7));
near('date diff', run('date-calculator', { m: 'diff', s: '2026-01-01', e: '2026-12-25' }).raw.days, 358);
near('day counter incl', run('day-counter', { s: '2026-01-01', e: '2026-01-10', inc: 'yes' }).raw.days, 10);
near('weekday xmas 2026 (Friday=5)', run('day-of-the-week-calculator', { d: '2026-12-25' }).raw.wd, 5);
near('weekday 2000-01-01 (Sat=6)', run('day-of-the-week-calculator', { d: '2000-01-01' }).raw.wd, 6);
near('time add', run('time-calculator', { m: 'dur', e: '2:45 + 1h 30m - 0:20' }).raw.sec, 3 * 3600 + 55 * 60);
near('time units', run('time-calculator', { m: 'dur', e: '1d 2h 30m' }).raw.sec, 95400);
near('clock add', run('time-calculator', { m: 'clk', t: '22:30', op: '+', du: '3:45' }).raw.end % 86400, 2 * 3600 + 15 * 60);
near('hours worked', run('hours-calculator', { s: '09:00', e: '17:30', br: 30, rate: 0 }).raw.h, 8);
near('overnight', run('hours-calculator', { s: '22:00', e: '06:00', br: 0, rate: 0 }).raw.h, 8);
near('time card total', run('time-card-calculator').raw.tot, 38.75);
near('time card overtime', run('time-card-calculator', { wk: 35 }).raw.ot, 3.75);
near('duration', run('time-duration-calculator', { a: '2026-01-01T08:00', b: '2026-01-03T17:45' }).raw.sec, 207900);
near('tz NY to India', run('time-zone-calculator', { dt: '2026-12-06T09:00', from: 'America/New_York', to: 'Asia/Kolkata' }).raw.diff, 10.5);
near('tz summer diff', run('time-zone-calculator', { dt: '2026-07-06T09:00', from: 'America/New_York', to: 'Asia/Kolkata' }).raw.diff, 9.5);
near('tz instant', run('time-zone-calculator', { dt: '2026-12-06T09:00', from: 'America/New_York', to: 'UTC' }).raw.inst, Date.UTC(2026, 11, 6, 14, 0));
near('sleep wake 7:00 6 cycles', run('sleep-calculator', { m: 'wake', t: '07:00', age: 'adult' }).raw.rows[0].t, 7 * 3600 - 9 * 3600 - 14 * 60);
// ---- home
near('concrete 10x10x4in', run('concrete-calculator', { s: 'slab', u: 'ft', l: 10, w: 10, di: 4, q: 1, waste: 0, price: 0 }).raw.yd, 1.2346, 0.001);
near('concrete column', run('concrete-calculator', { s: 'col', u: 'ft', dia: 12, h: 4, q: 1, waste: 0, price: 0 }).raw.cf, Math.PI * 0.25 * 4, 0.001);
near('concrete metric', run('concrete-calculator', { s: 'slab', u: 'm', l: 3, w: 3, dc: 10, q: 1, waste: 0, price: 0 }).raw.m3, 0.9, 0.01);
near('sqft room', run('square-footage-calculator', { s: 'rect', u: 'ft', l: 14, w: 12, price: 0 }).raw.ft2, 168);
near('sqft list', run('square-footage-calculator', { s: 'list', u: 'ft', rl: '10 x 10\n5x4', price: 0 }).raw.ft2, 120);
near('stair steps', run('stair-calculator', { rise: 108, rh: 7.5, tread: 10, wd: 36 }).raw.n, 14);
near('stair riser', run('stair-calculator', { rise: 108, rh: 7.5, tread: 10, wd: 36 }).raw.r, 7.714, 0.001);
near('roof flat pitch 12/12 factor', run('roofing-calculator', { u: 'ft', l: 10, w: 10, ov: 0, p: '12', waste: 0, bund: 3, price: 0 }).raw.area, 100 * Math.SQRT2, 0.01);
near('tile count', run('tile-calculator', { u: 'ft', l: 10, w: 10, tl: 12, tw: 12, g: 0, waste: 10, box: 0, price: 0 }).raw.need, 110);
near('btu 200sqft', run('btu-calculator', { u: 'ft', l: 20, w: 10, ch: 8, sun: 'avg', ins: 'avg', occ: 2, kit: 'no', z: '4' }).raw.c, 4000);
near('mulch 100sqft 3in', run('mulch-calculator', { u: 'ft', l: 20, w: 5, di: 3, bag: 2, price: 0, pyd: 0 }).raw.yd, 0.926, 0.001);
near('gravel tons', run('gravel-calculator', { u: 'ft', l: 27, w: 10, di: 12, mat: '1.4', waste: 0, price: 0 }).raw.tons, 14, 0.01);
// ---- science
{ const o = run('ohms-law-calculator', { k: 'vi', V: 12, I: 2 }).raw; near('ohm R', o.R, 6); near('ohm P', o.P, 24); }
near('ohm rp', run('ohms-law-calculator', { k: 'rp', R: 4, P: 100 }).raw.V, 20);
near('voltage drop', run('voltage-drop-calculator', { mat: 'cu', awg: '10', ph: '1', V: 120, I: 20, L: 75, lu: 'ft', lim: 3 }).raw.d, 2.9967, 0.001);
near('resistor 1k', run('resistor-calculator', { n: '4', b1: 'brown', b2: 'black', bm: 'red', bt: 'gold' }).raw.r, 1000);
near('resistor 4.7k', run('resistor-calculator', { n: '4', b1: 'yellow', b2: 'violet', bm: 'red', bt: 'gold' }).raw.r, 4700);
near('resistor 5 band', run('resistor-calculator', { n: '5', b1: 'brown', b2: 'black', b3: 'black', bm: 'orange', bt: 'brown' }).raw.r, 100000);
near('electricity month', run('electricity-calculator', { w: 1500, h: 4, d: 30, p: 0.16, co2: 0.39 }).raw.mk, 180);
near('density', run('density-calculator', { f: 'd', m: 500, mu: 'g', v: 200, vu: 'cm3' }).raw.d, 2500);
near('mass steel 10 L', run('mass-calculator', { mat: '7850', v: 10, vu: 'L' }).raw.m, 78.5);
near('weight earth', run('weight-calculator', { m: 70, mu: 'kg', b: 'Earth' }).raw.W, 686.4655, 0.001);
near('speed', run('speed-calculator', { f: 's', d: 150, du: 'km', h: 2, mi: 30, se: 0 }).raw.ms, 150000 / 9000, 0.001);
near('speed distance', run('speed-calculator', { f: 'd', s: 60, su: 'mph', du: 'mi', h: 5, mi: 0, se: 0 }).raw.dm, 300 * 1609.344, 0.1);
near('MW glucose', run('molecular-weight-calculator', { f: 'C6H12O6', g: 0 }).raw.mass, 180.156, 0.01);
near('MW water', run('molecular-weight-calculator', { f: 'H2O', g: 0 }).raw.mass, 18.015, 0.01);
near('MW Ca(OH)2', run('molecular-weight-calculator', { f: 'Ca(OH)2', g: 0 }).raw.mass, 74.092, 0.01);
near('MW hydrate', run('molecular-weight-calculator', { f: 'CuSO4·5H2O', g: 0 }).raw.mass, 249.677, 0.01);
near('molarity', run('molarity-calculator', { m: 'mol', mw: 58.44, g: 5.844, vol: 100, vu: 'mL' }).raw.M, 1, 0.0001);
near('dilution', run('molarity-calculator', { m: 'dil', c1: 12, c2: 1, v2: 250 }).raw.v1, 20.8333, 0.001);
near('wind chill 20F 15mph', run('wind-chill-calculator', { u: 'us', t: 20, w: 15 }).raw.wcF, 6.2, 0.2);
near('heat index 90F/70%', run('heat-index-calculator', { u: 'us', t: 90, rh: 70 }).raw.hi, 106, 1.5);
near('dew point 75F/60%', run('dew-point-calculator', { m: 'dp', u: 'us', t: 75, rh: 60 }).raw.Td * 1.8 + 32, 60.1, 0.6);
near('rh from dew point', run('dew-point-calculator', { m: 'rh', u: 'me', t: 20, d: 20 }).raw.RH, 100, 0.01);
// ---- auto
near('fuel cost us', run('fuel-cost-calculator', { u: 'us', d: 300, rt: '1', e: 30, p: 3.5, n: 1, fuel: 'g' }).raw.cost, 35, 0.01);
near('fuel cost metric', run('fuel-cost-calculator', { u: 'me', d: 100, rt: '2', e: 8, p: 1.5, n: 1, fuel: 'g' }).raw.cost, 24, 0.01);
near('mpg', run('gas-mileage-calculator', { u: 'us', a: 1000, b: 1300, f: 10, p: 0 }).raw.mpgUs, 30);
near('mpg to L/100km', run('gas-mileage-calculator', { u: 'us', a: 1000, b: 1300, f: 10, p: 0 }).raw.l100, 7.84, 0.01);
near('mpg uk', run('gas-mileage-calculator', { u: 'us', a: 1000, b: 1300, f: 10, p: 0 }).raw.mpgUk, 36.03, 0.05);
near('irs 2026b business', run('mileage-calculator', { y: '26b', t: 'b', mi: 1000, cr: 0, pk: 0 }).raw.d, 760);
near('irs 2026a business', run('mileage-calculator', { y: '26a', t: 'b', mi: 1000, cr: 0, pk: 0 }).raw.d, 725);
near('irs charity', run('mileage-calculator', { y: '26b', t: 'c', mi: 1000, cr: 0, pk: 0 }).raw.d, 140);
near('tire diameter 225/45R17', run('tire-size-calculator', { a: '225/45R17', b: '235/40R18', sp: 60 }).raw.A.dia, 24.972, 0.01);
near('tire ratio', run('tire-size-calculator', { a: '225/45R17', b: '235/40R18', sp: 60 }).raw.ratio, 25.402 / 24.972, 0.01);
near('hp torque', run('horsepower-calculator', { m: 'trq', t: 300, rpm: 5252 }).raw.hp, 300, 0.001);
near('hp et', run('horsepower-calculator', { m: 'et', wt: 3400, et: 13.5 }).raw.hp, 3400 / Math.pow(13.5 / 5.825, 3), 0.01);
near('hp whp', run('horsepower-calculator', { m: 'whp', w: 255, dl: '0.15' }).raw.hp, 300, 0.01);
near('engine hp', run('engine-horsepower-calculator', { d: 2.0, du: 'L', rpm: 6000, b: '150' }).raw.hp, 150 * 122.0474882 * 6000 / 792000, 0.01);
// ---- tech
{ const r = run('ip-subnet-calculator', { ip: '192.168.10.37', c: 24, sp: 0 }).raw; near('subnet net', r.net === '192.168.10.0' ? 1 : 0, 1); near('subnet bc', r.bc === '192.168.10.255' ? 1 : 0, 1); near('subnet hosts', r.usable, 254); near('mask', r.mask === '255.255.255.0' ? 1 : 0, 1); }
near('subnet /26 mask', run('ip-subnet-calculator', { ip: '10.0.0.77', c: 26, sp: 0 }).raw.mask === '255.255.255.192' ? 1 : 0, 1);
near('subnet /30 hosts', run('ip-subnet-calculator', { ip: '10.0.0.5', c: 30, sp: 0 }).raw.usable, 2);
near('subnet /31', run('ip-subnet-calculator', { ip: '10.0.0.5', c: 31, sp: 0 }).raw.usable, 2);
near('subnet split', run('ip-subnet-calculator', { ip: '192.168.1.0', c: 24, sp: 26 }).raw.net === '192.168.1.0' ? 1 : 0, 1);
near('bad ip error', run('ip-subnet-calculator', { ip: '300.1.1.1', c: 24, sp: 0 }).error ? 1 : 0, 1);
near('download 1GB @ 80Mbps', run('bandwidth-calculator', { m: 'time', sz: 1, su: 'GB', sp: 80, spu: 'Mbps', ov: 0, h: 0, mi: 0, se: 0 }).raw.sec, 100);
near('speed needed', run('bandwidth-calculator', { m: 'speed', sz: 1, su: 'GB', sp: 0, spu: 'Mbps', ov: 0, h: 0, mi: 1, se: 40 }).raw.bps, 80e6);
near('data transferred', run('bandwidth-calculator', { m: 'size', sz: 0, su: 'GB', sp: 8, spu: 'Mbps', ov: 0, h: 0, mi: 0, se: 10 }).raw.bits, 80e6);
{ const r = run('password-generator', { len: 20, n: 10, up: '1', lo: '1', dg: '1', sy: '1', am: '0' }).raw; near('password count', r.out.length, 10); near('password len', r.out.every(p => p.length === 20) ? 1 : 0, 1); near('password classes', r.out.every(p => /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p)) ? 1 : 0, 1); near('entropy', r.bits, 20 * Math.log2(26 * 2 + 10 + 26), 0.001); }
near('password digits only', run('password-generator', { len: 12, n: 1, up: '0', lo: '0', dg: '1', sy: '0', am: '0' }).raw.out[0].match(/^\d{12}$/) ? 1 : 0, 1);
near('base64 enc', run('base64-encode-decode', { m: 'enc', u: '0', t: 'Hello, World!' }).raw.out === 'SGVsbG8sIFdvcmxkIQ==' ? 1 : 0, 1);
near('base64 dec', run('base64-encode-decode', { m: 'dec', u: '0', t: 'SGVsbG8sIFdvcmxkIQ==' }).raw.out === 'Hello, World!' ? 1 : 0, 1);
near('base64 utf8 roundtrip', (() => { const e = run('base64-encode-decode', { m: 'enc', u: '0', t: 'héllo 👋 日本' }).raw.out; return run('base64-encode-decode', { m: 'dec', u: '0', t: e }).raw.out === 'héllo 👋 日本' ? 1 : 0; })(), 1);
near('base64 url-safe', run('base64-encode-decode', { m: 'enc', u: '1', t: '??>>' }).raw.out === 'Pz8-Pg' ? 1 : 0, 1);
near('base64 invalid', run('base64-encode-decode', { m: 'dec', u: '0', t: '!!!' }).error ? 1 : 0, 1);
near('url enc component', run('url-encode-decode', { m: 'enc', k: 'c', t: 'a b&c=d/é' }).raw.out === 'a%20b%26c%3Dd%2F%C3%A9' ? 1 : 0, 1);
near('url enc whole', run('url-encode-decode', { m: 'enc', k: 'u', t: 'https://x.com/a b?q=é' }).raw.out === 'https://x.com/a%20b?q=%C3%A9' ? 1 : 0, 1);
near('url dec', run('url-encode-decode', { m: 'dec', k: 'c', t: 'a%20b%26c+d' }).raw.out === 'a b&c d' ? 1 : 0, 1);
near('url dec bad', run('url-encode-decode', { m: 'dec', k: 'c', t: '%E0%A4%A' }).error ? 1 : 0, 1);
// ---- everyday
near('convert ft to m', run('unit-converter', { c: 'length', x: 10, f_length: 'ft', t_length: 'm' }).raw.r, 3.048);
near('convert F to C', run('unit-converter', { c: 'temp', x: 212, f_temp: 'f', t_temp: 'c' }).raw.r, 100);
near('convert C to K', run('unit-converter', { c: 'temp', x: 0, f_temp: 'c', t_temp: 'k' }).raw.r, 273.15);
near('convert lb to kg', run('unit-converter', { c: 'mass', x: 150, f_mass: 'lb', t_mass: 'kg' }).raw.r, 68.0389, 0.001);
near('convert gal to L', run('unit-converter', { c: 'volume', x: 1, f_volume: 'gal', t_volume: 'l' }).raw.r, 3.785412, 0.0001);
near('convert mpg to l/100', run('unit-converter', { c: 'fuel', x: 30, f_fuel: 'mpg', t_fuel: 'l100' }).raw.r, 7.8405, 0.001);
near('convert GB to MB', run('unit-converter', { c: 'data', x: 1, f_data: 'GB', t_data: 'MB' }).raw.r, 1000);
near('convert mph to km/h', run('unit-converter', { c: 'speed', x: 60, f_speed: 'mph', t_speed: 'kmh' }).raw.r, 96.5606, 0.001);
near('convert hp to kW', run('unit-converter', { c: 'power', x: 100, f_power: 'hp', t_power: 'kw' }).raw.r, 74.5700, 0.001);
{ const r = run('tip-calculator', { b: 100, t: 20, n: 4, r: 'none' }).raw; near('tip', r.tip, 20); near('tip total', r.tot, 120); near('tip pp', r.pp, 30); }
near('tip round', run('tip-calculator', { b: 85.5, t: 18, n: 1, r: 'tot' }).raw.tot, 101);
near('roman 2026', run('roman-numeral-converter', { x: '2026' }).raw.r === 'MMXXVI' ? 1 : 0, 1);
near('roman 1994', run('roman-numeral-converter', { x: '1994' }).raw.r === 'MCMXCIV' ? 1 : 0, 1);
near('roman parse', run('roman-numeral-converter', { x: 'MCMXCIV' }).raw.n, 1994);
near('roman invalid', run('roman-numeral-converter', { x: 'IIII' }).error ? 1 : 0, 1);
near('gdp', run('gdp-calculator', { c: 100, i: 20, g: 30, x: 15, m: 20, pop: 0, prev: 0, defl: 100 }).raw.gdp, 145);
near('gdp real', run('gdp-calculator', { c: 100, i: 20, g: 30, x: 15, m: 20, pop: 0, prev: 0, defl: 110 }).raw.real, 145 / 1.1, 0.001);
near('gpa', run('gpa-calculator', { c: 'Math, A, 4\nBio, B, 4\nArt, A-, 2', pg: 0, pc: 0 }).raw.ugpa, (4 * 4 + 3 * 4 + 3.7 * 2) / 10, 0.001);
near('gpa weighted', run('gpa-calculator', { c: 'Calc, A, 3, AP\nEng, B, 3', pg: 0, pc: 0 }).raw.gpa, (5 * 3 + 3 * 3) / 6, 0.001);
near('gpa cumulative', run('gpa-calculator', { c: 'Math, A, 4', pg: 3.0, pc: 60 }).raw.cum, (16 + 180) / 64, 0.001);
near('weighted grade', run('grade-calculator', { m: 'w', a: 'HW, 90, 50\nExam, 70, 50' }).raw.g, 80);
near('final needed', run('grade-calculator', { m: 'f', cur: 80, fw: 25, tg: 85 }).raw.need, 100);
near('final needed 2', run('grade-calculator', { m: 'f', cur: 84, fw: 30, tg: 90 }).raw.need, (90 - 84 * 0.7) / 0.3, 0.001);
near('height boy', run('height-calculator', { sx: 'b', u: 'me', fc: 180, mc: 165, h2: 0 }).raw.est, (180 + 165 + 13) / 2);
near('height girl', run('height-calculator', { sx: 'g', u: 'me', fc: 180, mc: 165, h2: 0 }).raw.est, (180 + 165 - 13) / 2);
near('shoe US 9 to cm', run('shoe-size-conversion', { sys: 'usm', x: 9 }).raw.cm, (9 + 22) / 3 * 2.54, 0.01);
near('shoe women 8 = men 6.5', run('shoe-size-conversion', { sys: 'usw', x: 8 }).raw.usm, 6.5, 0.01);
near('shoe men 9 = women 10.5', run('shoe-size-conversion', { sys: 'usm', x: 9 }).raw.usw, 10.5, 0.01);
near('shoe EU 42', Math.round(run('shoe-size-conversion', { sys: 'usm', x: 9 }).raw.eu), 42);
{ const r = run('bra-size-calculator', { u: 'in', ub: 30, bu: 35 }).raw; near('bra band', r.band, 30); near('bra cup', r.us === 'DD/E' ? 1 : 0, 1); near('bra eu', r.eu, 65); }
near('bra 34C', run('bra-size-calculator', { u: 'in', ub: 34, bu: 37 }).raw.us === 'C' ? 1 : 0, 1);
{ const r = run('golf-handicap-calculator', { r: '88, 71.2, 128\n91, 71.2, 128\n85, 69.8, 122\n94, 72.4, 135\n87, 70.5, 124\n90, 71.8, 130\n84, 70.1, 120\n92, 72.0, 131', par: 72, cr: 71.5, sl: 126 }).raw; near('golf diffs count', r.diffs.length, 8); near('golf best 2', r.k, 2); near('golf index', r.idx, 14.0, 0.5); }
near('golf diff calc', run('golf-handicap-calculator', { r: '90, 72, 113\n90, 72, 113\n90, 72, 113\n90, 72, 113\n90, 72, 113', par: 0, cr: 0, sl: 0 }).raw.diffs[0], 18);
{ const r = run('dice-roller', { n: 3, s: '6', cs: 30, mod: 2, adv: 'n' }).raw; near('dice count', r.rolls.length, 3); near('dice range', r.rolls.every(x => x >= 1 && x <= 6) ? 1 : 0, 1); near('dice total', r.tot, r.rolls.reduce((a, b) => a + b, 0) + 2); }
near('dice adv', (() => { const r = run('dice-roller', { n: 1, s: '20', cs: 30, mod: 0, adv: 'a' }).raw; return r.tot >= Math.max(...r.alt) ? 1 : 0; })(), 1);
near('love deterministic', run('love-calculator', { a: 'Romeo', b: 'Juliet' }).raw.pct === run('love-calculator', { a: 'juliet', b: ' Romeo ' }).raw.pct ? 1 : 0, 1);
near('love range', (() => { const p = run('love-calculator', { a: 'a', b: 'b' }).raw.pct; return p >= 40 && p <= 100 ? 1 : 0; })(), 1);
console.log(`\n${pass} passed, ${fail} failed, ${Object.keys(all).length} calculators`);
process.exit(fail ? 1 : 0);
