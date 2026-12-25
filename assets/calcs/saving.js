(function(){
// Pure finance math shared by the browser calculators and the Node tests.
const pmt = (P, r, n) => (r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n)));
const fvLump = (pv, r, n) => pv * Math.pow(1 + r, n);
const fvAnn = (p, r, n, due = false) => (r === 0 ? p * n : p * ((Math.pow(1 + r, n) - 1) / r) * (due ? 1 + r : 1));
const pvAnn = (p, r, n, due = false) => (r === 0 ? p * n : p * ((1 - Math.pow(1 + r, -n)) / r) * (due ? 1 + r : 1));
function nperLoan(P, pay, r) { // months to repay P with payment pay at periodic rate r; Infinity if never
  if (r === 0) return P / pay;
  const x = 1 - (P * r) / pay; return x <= 0 ? Infinity : -Math.log(x) / Math.log(1 + r);
}
// Amortize a loan. r = periodic rate, n = periods, pay = fixed payment (default computed), extra = extra per period,
// extraOnce = {at, amount}. Returns {rows:[{i,pay,int,prin,bal}], totalInt, totalPaid, payments}
function amortize(P, r, n, { pay, extra = 0, lump = 0, lumpAt = 0, maxN = 1200 } = {}) {
  pay = pay ?? pmt(P, r, n);
  const rows = []; let bal = P, ti = 0, tp = 0, i = 0;
  while (bal > 0.005 && i < Math.min(maxN, n * 3 + 600)) {
    i++;
    const int = bal * r;
    let p = pay + extra + (lump && i === lumpAt ? lump : 0);
    if (p - int <= 0 && i > 1 && extra === 0 && lump === 0) { return { rows, totalInt: ti, totalPaid: tp, payments: i - 1, never: true, pay }; }
    if (p > bal + int) p = bal + int;
    const prin = p - int; bal -= prin; ti += int; tp += p;
    rows.push({ i, pay: p, int, prin, bal: Math.max(bal, 0) });
    if (extra === 0 && lump === 0 && i >= n) break;
  }
  return { rows, totalInt: ti, totalPaid: tp, payments: rows.length, pay };
}
function yearly(rows, perYear = 12) {
  const out = [];
  for (let i = 0; i < rows.length; i += perYear) {
    const s = rows.slice(i, i + perYear);
    out.push({ year: i / perYear + 1, int: s.reduce((a, x) => a + x.int, 0), prin: s.reduce((a, x) => a + x.prin, 0), pay: s.reduce((a, x) => a + x.pay, 0), bal: s[s.length - 1].bal });
  }
  return out;
}
function solveRate(f, lo = -0.99, hi = 10) { // find r where f(r)=0 by bisection (f decreasing/increasing agnostic)
  let flo = f(lo), fhi = f(hi);
  if (isNaN(flo) || isNaN(fhi) || flo * fhi > 0) return NaN;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, fm = f(m); if (fm === 0) return m; if (flo * fm < 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; } if (hi - lo < 1e-14) break; }
  return (lo + hi) / 2;
}
function irr(cfs) {
  const npv = r => cfs.reduce((a, c, t) => a + c / Math.pow(1 + r, t), 0);
  for (const [lo, hi] of [[-0.9, 1], [-0.9, 10], [-0.99, 100]]) { const r = solveRate(npv, lo, hi); if (!isNaN(r)) return r; }
  return NaN;
}
const effFromNominal = (apr, m) => Math.pow(1 + apr / m, m) - 1;
const periodicFromAnnualEff = (eff, m) => Math.pow(1 + eff, 1 / m) - 1;
// Progressive tax over brackets [[upTo, rate], ...] (last upTo = Infinity)
function taxBrackets(income, br) {
  let prev = 0, tax = 0, marginal = br[0][1];
  const parts = [];
  for (const [up, rate] of br) {
    if (income > prev) { const amt = Math.min(income, up) - prev; tax += amt * rate; marginal = rate; parts.push([rate, amt, amt * rate]); }
    prev = up;
  }
  return { tax: Math.max(tax, 0), marginal, parts };
}
const TAX2026 = {
  single: { std: 16100, br: [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]] },
  mfj: { std: 32200, br: [[24800, .10], [100800, .12], [211400, .22], [403550, .24], [512450, .32], [768700, .35], [Infinity, .37]] },
  hoh: { std: 24150, br: [[17700, .10], [67450, .12], [105700, .22], [201750, .24], [256200, .32], [640600, .35], [Infinity, .37]] },
};

// Small builders so each calculator definition stays short.
const M = (id, label, def, o = {}) => ({ id, label, type: 'money', def, min: 0, ...o });
const P = (id, label, def, o = {}) => ({ id, label, type: 'pct', def, min: 0, max: 100, ...o });
const N = (id, label, def, o = {}) => ({ id, label, type: 'num', def, ...o });
const I = (id, label, def, o = {}) => ({ id, label, type: 'int', def, min: 0, ...o });
const S = (id, label, def, opts, o = {}) => ({ id, label, type: 'select', def, opts, ...o });
const A = (id, label, def, o = {}) => ({ id, label, type: 'area', def, ...o });
const D = (id, label, def, o = {}) => ({ id, label, type: 'date', def, ...o });
const yrs = (id, label, def, o = {}) => I(id, label, def, { unit: 'years', min: 1, max: 100, ...o });
const moLabel = (n, F) => F.ym(n);
const sched = (F, a, per = 12) => {
  const y = [];
  for (let i = 0; i < a.rows.length; i += per) { const s = a.rows.slice(i, i + per); y.push([i / per + 1, F.money(s.reduce((x, r) => x + r.int, 0)), F.money(s.reduce((x, r) => x + r.prin, 0)), F.money(s[s.length - 1].bal)]); }
  return { title: 'Yearly amortization schedule', cols: ['Year', 'Interest', 'Principal', 'Ending balance'], rows: y };
};
const monthly = (F, a) => ({ title: 'Monthly amortization schedule', cols: ['Month', 'Payment', 'Interest', 'Principal', 'Balance'], rows: a.rows.map(r => [r.i, F.money(r.pay), F.money(r.int), F.money(r.prin), F.money(r.bal)]) });
const balLine = (a, per = 12) => ({ type: 'line', label: 'Remaining balance over time', xLabel: 'years', series: [{ name: 'Balance', area: true, pts: [[0, a.rows[0] ? a.rows[0].bal + a.rows[0].prin : 0], ...a.rows.filter(r => r.i % per === 0 || r.i === a.rows.length).map(r => [r.i / per, r.bal])] }] });
const FIN_DISC = 'Results are estimates for general information, not financial advice. Rates, taxes and fees vary by lender and location.';

const X = (id, label, def, o = {}) => ({ id, label, type: 'text', def, ...o });
const CATMETA = {
  finance: { name: 'Money & Finance', path: '/finance-calculators', app: 'FinanceApplication', blurb: 'Loans, mortgages, savings, tax and retirement' },
  health: { name: 'Health & Fitness', path: '/health-calculators', app: 'HealthApplication', blurb: 'BMI, calories, macros, pregnancy and training' },
  math: { name: 'Math', path: '/math-calculators', app: 'EducationalApplication', blurb: 'Fractions, algebra, geometry and statistics' },
  time: { name: 'Date & Time', path: '/date-time-calculators', app: 'UtilitiesApplication', blurb: 'Age, dates, durations and time zones' },
  home: { name: 'Home & Construction', path: '/home-calculators', app: 'UtilitiesApplication', blurb: 'Concrete, tile, roofing, gravel and more' },
  science: { name: 'Science & Engineering', path: '/science-calculators', app: 'EducationalApplication', blurb: 'Electrical, physics, chemistry and weather' },
  auto: { name: 'Auto & Travel', path: '/auto-calculators', app: 'UtilitiesApplication', blurb: 'Fuel cost, mileage, tires and horsepower' },
  tech: { name: 'Tech & Developer', path: '/developer-tools', app: 'DeveloperApplication', blurb: 'Subnets, bandwidth, passwords and encoding' },
  life: { name: 'Everyday & Lifestyle', path: '/everyday-calculators', app: 'UtilitiesApplication', blurb: 'Converters, tips, GPA, sizes and games' },
};
// Tool factory for non-finance categories: fills title, description, headings and defaults.
const T = (cat, group, o) => ({
  cat, group, money: false, h1: o.h1 || o.name,
  title: o.title || `${o.name}: Free Online Calculator`,
  desc: o.desc || `Free ${o.name.toLowerCase()}. ${o.short}. Instant results, formula and examples. No sign-up.`,
  ...o,
  keywords: o.keywords || [o.name.toLowerCase(), o.name.toLowerCase().replace(/ calculator$/, '') + ' calculator', 'free ' + o.name.toLowerCase(), 'online ' + o.name.toLowerCase()],
});




const G_saving = 'Saving & investing';
const FREQ = [['1', 'Annually'], ['2', 'Semiannually'], ['4', 'Quarterly'], ['12', 'Monthly'], ['365', 'Daily']];
const monthlyRate = (annualPct, f) => Math.pow(1 + annualPct / 100 / f, f / 12) - 1;
// Month by month growth. Returns yearly rows and totals.
function growth(p0, dep, annualPct, years, f = 12, due = false, depGrowthPct = 0) {
  const r = monthlyRate(annualPct, f); let bal = p0, contrib = p0, d = dep; const rows = [], pts = [[0, p0]];
  for (let m = 1; m <= Math.round(years * 12); m++) {
    if (due) bal += d; bal *= 1 + r; if (!due) bal += d; contrib += d;
    if (m % 12 === 0) { rows.push({ year: m / 12, contrib, bal }); pts.push([m / 12, bal]); d *= 1 + depGrowthPct / 100; }
  }
  const mo = Math.round(years * 12); if (mo % 12 !== 0) { rows.push({ year: +(mo / 12).toFixed(2), contrib, bal }); pts.push([mo / 12, bal]); }
  return { bal, contrib, interest: bal - contrib, rows, pts };
}
const gTable = (F, g) => ({ title: 'Year-by-year growth', cols: ['Year', 'Total deposits', 'Interest earned', 'Balance'], rows: g.rows.map(r => [r.year, F.money(r.contrib), F.money(r.bal - r.contrib), F.money(r.bal)]) });
const gChart = (g, F, label = 'Balance') => ({ type: 'line', label: 'Growth over time', xLabel: 'years', series: [{ name: label, area: true, pts: g.pts }, { name: 'Deposits', pts: [[0, g.rows[0] ? g.pts[0][1] : 0], ...g.rows.map(r => [r.year, r.contrib])] }] });
const sv = o => ({ group: G_saving, ...o });
const relS = ['compound-interest-calculator', 'investment-calculator', 'savings-calculator', 'future-value-calculator', 'inflation-calculator'];

const INVEST = sv({
  slug: 'investment-calculator', name: 'Investment Calculator', short: 'Grow a lump sum plus regular contributions',
  title: 'Investment Calculator: See How Your Money Grows | Easytoolkit',
  desc: 'Free investment calculator. Project the value of your investments with regular contributions, expected return and time. Includes yearly table and chart.',
  keywords: ['investment calculator', 'investment return calculator', 'investment growth calculator', 'how much will my investment be worth', 'monthly investment calculator'],
  h1: 'Investment Calculator', intro: 'Enter what you have, what you add each month, the return you expect and how long you will invest. See your future balance, how much came from your deposits and how much from growth.',
  fields: [M('p0', 'Starting amount', 10000), M('dep', 'Monthly contribution', 500), P('rate', 'Expected annual return', 7, { max: 50, min: -50, softMin: true, step: 0.1, slider: true }), yrs('yrs', 'Years', 20, { max: 80, slider: true }), P('inc', 'Increase contribution each year', 0, { max: 30, half: true }), S('timing', 'Contribute', 'end', [['end', 'End of month'], ['start', 'Start of month']], { half: true }), S('f', 'Compounding', '12', FREQ), P('infl', 'Inflation (to show real value)', 2.5, { max: 20 })],
  compute(v, F) {
    const g = growth(v.p0, v.dep, v.rate, v.yrs, +v.f, v.timing === 'start', v.inc), real = g.bal / Math.pow(1 + v.infl / 100, v.yrs);
    return { raw: g, main: { label: `Balance after ${v.yrs} years`, value: F.money(g.bal, 0), sub: `Worth ${F.money(real, 0)} in today's money` }, stats: [['Total deposits', F.money(g.contrib, 0)], ['Interest earned', F.money(g.interest, 0)], ['Growth share of balance', F.pct(g.interest / g.bal * 100, 1)], ['Real value (after inflation)', F.money(real, 0)]], chart: gChart(g, F), tables: [gTable(F, g)] };
  },
  how: ['Enter your starting amount and monthly contribution.', 'Set the expected annual return and number of years.', 'Optionally raise your contribution each year and set inflation to see the real value.'],
  formula: 'Balance = P × (1 + r)ⁿ + C × ((1 + r)ⁿ − 1) ÷ r\nr = periodic rate, n = number of periods, C = contribution',
  faq: [['What return should I assume?', 'Long-run stock market returns have averaged roughly 7% a year after inflation and 10% before it, but returns vary a lot year to year. Use a cautious figure.'], ['Why does time matter so much?', 'Compounding means growth earns growth. The later years add far more than the early ones.'], ['Are taxes and fees included?', 'No. Taxes and fund fees reduce real returns. Lower the return to reflect them.']],
  related: relS,
});

const COMPOUND = sv({
  slug: 'compound-interest-calculator', name: 'Compound Interest Calculator', short: 'See the power of compounding',
  title: 'Compound Interest Calculator with Monthly Deposits | Easytoolkit',
  desc: 'Calculate compound interest with any compounding frequency and optional deposits. See the effective yield, a yearly table and a growth chart.',
  keywords: ['compound interest calculator', 'compound interest formula', 'compounding calculator', 'daily compound interest calculator', 'interest on interest'],
  h1: 'Compound Interest Calculator', intro: 'Compound interest means you earn interest on your interest. Enter your deposit, rate and how often it compounds to see how much it grows.',
  fields: [M('p0', 'Initial deposit', 5000), M('dep', 'Monthly deposit', 100), P('rate', 'Annual interest rate', 6, { max: 100, step: 0.05, slider: true }), yrs('yrs', 'Years', 15, { slider: true, max: 80 }), S('f', 'Compounding', '12', FREQ)],
  compute(v, F) {
    const g = growth(v.p0, v.dep, v.rate, v.yrs, +v.f), eff = effFromNominal(v.rate / 100, +v.f) * 100;
    return { raw: { g, eff }, main: { label: 'Future value', value: F.money(g.bal, 0), sub: `Effective annual yield ${F.pct(eff, 3)}` }, stats: [['Total deposits', F.money(g.contrib, 0)], ['Total interest', F.money(g.interest, 0)], ['Money multiple', F.num(g.bal / g.contrib, 2) + '×'], ['Rule of 72 doubling time', v.rate > 0 ? F.num(72 / v.rate, 1) + ' years' : '—']], chart: gChart(g, F), tables: [gTable(F, g)] };
  },
  how: ['Enter your starting deposit and monthly deposit.', 'Enter the annual rate and choose how often interest compounds.', 'Read the future value and the yearly table.'],
  formula: 'A = P × (1 + r ÷ n)^(n × t)\nEffective annual yield = (1 + r ÷ n)ⁿ − 1',
  faq: [['What is compound interest?', 'Interest calculated on both the original amount and the interest already earned.'], ['Does compounding more often help?', 'Slightly. Daily compounding yields a little more than annual at the same rate.'], ['What is the Rule of 72?', 'Divide 72 by the annual rate to estimate years to double your money.']],
  related: ['investment-calculator', 'simple-interest-calculator', 'savings-calculator', 'future-value-calculator'],
});

const INTEREST = sv({
  slug: 'interest-calculator', name: 'Interest Calculator', short: 'Simple or compound interest on any amount',
  title: 'Interest Calculator: Simple & Compound Interest | Easytoolkit',
  desc: 'Calculate interest earned or owed with simple or compound interest over any period.',
  keywords: ['interest calculator', 'interest earned calculator', 'calculate interest', 'simple and compound interest'],
  h1: 'Interest Calculator', intro: 'Find how much interest an amount earns over time, using simple or compound interest.',
  fields: [M('p', 'Amount', 10000, { min: 0 }), P('rate', 'Annual interest rate', 5, { max: 100, step: 0.05 }), I('y', 'Years', 3, { half: true, max: 100 }), I('m', 'Months', 0, { half: true, max: 11 }), S('type', 'Interest type', 'comp', [['comp', 'Compound'], ['simple', 'Simple']]), S('f', 'Compounding', '12', FREQ, { show: v => v.type === 'comp' })],
  compute(v, F) {
    const t = v.y + v.m / 12; if (t <= 0) return { error: 'Enter a time period greater than zero.' };
    const end = v.type === 'simple' ? v.p * (1 + v.rate / 100 * t) : v.p * Math.pow(1 + v.rate / 100 / +v.f, +v.f * t), i = end - v.p;
    return { raw: { end, i }, main: { label: 'Interest', value: F.money(i), sub: `Ending amount ${F.money(end)}` }, stats: [['Starting amount', F.money(v.p)], ['Ending amount', F.money(end)], ['Average per year', F.money(i / t)], ['Total growth', F.pct(i / v.p * 100, 2)]], chart: { type: 'donut', center: F.money(end, 0), centerSub: 'total', parts: [['Principal', v.p], ['Interest', i]] } };
  },
  how: ['Enter the amount and annual rate.', 'Enter the time in years and months.', 'Choose simple or compound interest.'],
  formula: 'Simple: I = P × r × t\nCompound: A = P × (1 + r ÷ n)^(n × t)',
  faq: [['Simple vs compound?', 'Simple interest is charged only on the original amount. Compound interest is charged on the growing balance.'], ['Which do loans use?', 'Most loans and savings use compound interest. Some short-term loans use simple interest.']],
  related: ['simple-interest-calculator', 'compound-interest-calculator', 'interest-rate-calculator', 'savings-calculator'],
});

const SIMPLE = sv({
  slug: 'simple-interest-calculator', name: 'Simple Interest Calculator', short: 'Solve for interest, rate, time or principal',
  title: 'Simple Interest Calculator: I = P × R × T | Easytoolkit',
  desc: 'Calculate simple interest, or solve for the principal, rate or time. Free and instant.',
  keywords: ['simple interest calculator', 'simple interest formula', 'I = PRT calculator', 'calculate simple interest'],
  h1: 'Simple Interest Calculator', intro: 'Use the formula I = P × R × T. Pick what you want to find and fill in the rest.',
  fields: [S('solve', 'Find', 'i', [['i', 'Interest'], ['p', 'Principal'], ['r', 'Rate'], ['t', 'Time']]), M('p', 'Principal', 5000, { show: v => v.solve !== 'p' }), P('r', 'Annual rate', 6, { max: 1000, step: 0.05, show: v => v.solve !== 'r' }), N('t', 'Time (years)', 3, { min: 0, step: 0.25, show: v => v.solve !== 't' }), M('i', 'Interest amount', 900, { show: v => v.solve !== 'i' })],
  compute(v, F) {
    let p = v.p, r = v.r / 100, t = v.t, i = v.i, lab, val;
    if (v.solve === 'i') { if (t <= 0) return { error: 'Time must be greater than zero.' }; i = p * r * t; lab = 'Interest'; val = F.money(i); } else if (v.solve === 'p') { if (r * t <= 0) return { error: 'Rate and time must be greater than zero.' }; p = i / (r * t); lab = 'Principal'; val = F.money(p); } else if (v.solve === 'r') { if (p * t <= 0) return { error: 'Principal and time must be greater than zero.' }; r = i / (p * t); lab = 'Annual rate'; val = F.pct(r * 100, 4); } else { if (p * r <= 0) return { error: 'Principal and rate must be greater than zero.' }; t = i / (p * r); lab = 'Time'; val = F.num(t, 3) + ' years'; }
    return { raw: { p, r, t, i }, main: { label: lab, value: val }, stats: [['Principal', F.money(p)], ['Rate', F.pct(r * 100, 3)], ['Time', F.num(t, 3) + ' years'], ['Interest', F.money(i)], ['Total amount', F.money(p + i)]] };
  },
  how: ['Choose which value to solve for.', 'Fill in the other three values.', 'Read the answer and the full breakdown.'],
  formula: 'I = P × R × T\nP = I ÷ (R × T)\nR = I ÷ (P × T)\nT = I ÷ (P × R)',
  faq: [['What is simple interest?', 'Interest calculated only on the original principal, not on earned interest.'], ['How do I convert months to years?', 'Divide the months by 12. Six months is 0.5 years.']],
  related: ['interest-calculator', 'compound-interest-calculator', 'interest-rate-calculator', 'loan-calculator'],
});

const IRATE = sv({
  slug: 'interest-rate-calculator', name: 'Interest Rate Calculator', short: 'Find the rate from start, end and time',
  title: 'Interest Rate Calculator: Find the Rate of Return or Loan Rate | Easytoolkit',
  desc: 'Solve for the interest rate that turns a starting amount into an ending amount, with optional regular payments.',
  keywords: ['interest rate calculator', 'find interest rate', 'rate of return calculator', 'what interest rate do I need', 'solve for rate'],
  h1: 'Interest Rate Calculator', intro: 'Know the start, the end, the time and the monthly payment? We solve for the interest rate. Works for investments and for loans.',
  fields: [S('kind', 'This is a', 'inv', [['inv', 'Savings or investment'], ['loan', 'Loan']]), M('p', 'Starting amount (or loan amount)', 10000), M('pay', 'Monthly deposit (or loan payment)', 200), M('target', 'Ending amount (investment only)', 60000, { show: v => v.kind === 'inv' }), N('t', 'Years', 10, { min: 0.1, max: 80, step: 0.25 })],
  compute(v, F) {
    const n = Math.round(v.t * 12); let m;
    if (v.kind === 'inv') { const f = r => v.p * Math.pow(1 + r, n) + (r === 0 ? v.pay * n : v.pay * (Math.pow(1 + r, n) - 1) / r) - v.target; m = solveRate(f, -0.5, 1); } else { if (v.pay * n < v.p) return { error: 'The total of your payments is lower than the loan amount, so no interest rate fits.' }; m = solveRate(r => v.pay * (r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r) - v.p, 0, 1); }
    if (isNaN(m)) return { error: 'No interest rate fits these numbers. Check the amounts and the time.' };
    const apr = m * 12 * 100, ear = (Math.pow(1 + m, 12) - 1) * 100;
    return { raw: { apr, ear }, main: { label: 'Annual interest rate', value: F.pct(apr, 3), sub: `Effective annual rate ${F.pct(ear, 3)}` }, stats: [['Monthly rate', F.pct(m * 100, 4)], ['Periods', String(n)], ['Total deposited', F.money(v.p + v.pay * n)]] };
  },
  how: ['Choose investment or loan.', 'Enter the starting amount, the regular payment and the time.', 'For investments enter the target amount. We find the rate that gets you there.'],
  formula: 'Investment: P(1 + r)ⁿ + C((1 + r)ⁿ − 1) ÷ r = target\nLoan: payment × (1 − (1 + r)⁻ⁿ) ÷ r = loan\nSolved numerically for r',
  faq: [['What is the difference between nominal and effective rate?', 'The nominal rate is the headline rate. The effective rate includes the effect of compounding.'], ['Why can there be no answer?', 'If the target is below what you deposit, or a loan payment is too small, no positive rate fits.']],
  related: ['apr-calculator', 'compound-interest-calculator', 'average-return-calculator', 'irr-calculator'],
});

const SAVINGS = sv({
  slug: 'savings-calculator', name: 'Savings Calculator', short: 'Savings growth and time to reach a goal',
  title: 'Savings Calculator: Growth & Time to Reach Your Goal | Easytoolkit',
  desc: 'Project your savings with interest and monthly deposits, or find how long it takes to reach a savings goal.',
  keywords: ['savings calculator', 'savings goal calculator', 'how long to save', 'savings account interest calculator', 'savings growth'],
  h1: 'Savings Calculator', intro: 'See how a savings account grows with interest and regular deposits, or find out how long it takes to reach a goal.',
  fields: [S('mode', 'I want to', 'grow', [['grow', 'See my balance in the future'], ['goal', 'Reach a savings goal']]), M('p0', 'Starting balance', 2000), M('dep', 'Monthly deposit', 300), P('rate', 'Interest rate (APY)', 4.2, { max: 30, step: 0.05 }), yrs('yrs', 'Years', 5, { show: v => v.mode === 'grow', max: 80 }), M('goal', 'Savings goal', 20000, { show: v => v.mode === 'goal', min: 1 })],
  compute(v, F) {
    if (v.mode === 'grow') { const g = growth(v.p0, v.dep, v.rate, v.yrs, 1); return { raw: g, main: { label: 'Balance', value: F.money(g.bal, 0), sub: `After ${v.yrs} years` }, stats: [['Deposits', F.money(g.contrib, 0)], ['Interest earned', F.money(g.interest, 0)]], chart: gChart(g, F), tables: [gTable(F, g)] }; }
    const r = monthlyRate(v.rate, 1); let b = v.p0, m = 0; if (b >= v.goal) return { raw: { m: 0 }, main: { label: 'Time to goal', value: 'Already there' } }; if (v.dep <= 0 && r <= 0) return { error: 'Add a monthly deposit or interest to reach the goal.' };
    while (b < v.goal && m < 1200) { b = b * (1 + r) + v.dep; m++; } if (m >= 1200) return { error: 'This would take more than 100 years. Increase the deposit.' };
    const g = growth(v.p0, v.dep, v.rate, m / 12, 1); return { raw: { m }, main: { label: 'Time to reach your goal', value: F.ym(m), sub: `Final balance ${F.money(b, 0)}` }, stats: [['Total deposits', F.money(v.p0 + v.dep * m, 0)], ['Interest earned', F.money(b - v.p0 - v.dep * m, 0)]], chart: gChart(g, F) };
  },
  how: ['Choose between projecting your balance or finding the time to a goal.', 'Enter your starting balance, monthly deposit and the interest rate.', 'Read the result and the year-by-year table.'],
  formula: 'Balance = P × (1 + r)ⁿ + D × ((1 + r)ⁿ − 1) ÷ r',
  faq: [['What is APY?', 'Annual percentage yield includes compounding, so it is the true yearly return on savings.'], ['How much should I save?', 'A common target is an emergency fund of 3 to 6 months of expenses, then 15% of income for retirement.'], ['Are savings rates fixed?', 'Most savings account rates are variable and can change at any time.']],
  related: ['compound-interest-calculator', 'cd-calculator', 'investment-calculator', 'budget-calculator'],
});

const CD = sv({
  slug: 'cd-calculator', name: 'CD Calculator', short: 'Certificate of deposit earnings and APY',
  title: 'CD Calculator: Certificate of Deposit Interest & APY | Easytoolkit',
  desc: 'Calculate what a certificate of deposit will earn. Enter the deposit, rate, term and compounding to see interest, APY and ending balance.',
  keywords: ['CD calculator', 'certificate of deposit calculator', 'CD interest calculator', 'APY calculator', 'CD maturity calculator'],
  h1: 'CD Calculator', intro: 'A CD pays a fixed rate for a fixed term. See what you will earn, the APY, and what is left after tax.',
  fields: [M('dep', 'Deposit', 10000, { min: 1 }), P('rate', 'Interest rate', 4.5, { max: 30, step: 0.01 }), I('mo', 'Term (months)', 12, { min: 1, max: 240 }), S('f', 'Compounding', '365', FREQ.slice().reverse()), P('tax', 'Tax on interest', 22, { max: 60 })],
  compute(v, F) {
    const f = +v.f, end = v.dep * Math.pow(1 + v.rate / 100 / f, f * v.mo / 12), i = end - v.dep, apy = (Math.pow(1 + v.rate / 100 / f, f) - 1) * 100, tax = i * v.tax / 100;
    return { raw: { end, apy }, main: { label: 'Balance at maturity', value: F.money(end), sub: `Interest earned ${F.money(i)}` }, stats: [['APY', F.pct(apy, 3)], ['Interest after tax', F.money(i - tax)], ['Estimated tax', F.money(tax)], ['Monthly interest (average)', F.money(i / v.mo)]], chart: { type: 'donut', center: F.money(end, 0), centerSub: 'at maturity', parts: [['Deposit', v.dep], ['Interest', i]] } };
  },
  how: ['Enter your deposit and the CD rate.', 'Enter the term in months and how interest compounds.', 'Add your tax rate to see interest after tax.'],
  formula: 'Ending balance = deposit × (1 + r ÷ n)^(n × t)\nAPY = (1 + r ÷ n)ⁿ − 1',
  faq: [['What happens if I withdraw early?', 'Most CDs charge an early withdrawal penalty, often several months of interest.'], ['Is a CD safe?', 'In the US, CDs at insured banks are covered by FDIC up to $250,000 per depositor, per bank.'], ['CD or savings account?', 'A CD locks in a rate for the term. A savings account is flexible but the rate can fall.']],
  related: ['savings-calculator', 'compound-interest-calculator', 'bond-calculator', 'inflation-calculator'],
});

const BOND = sv({
  slug: 'bond-calculator', name: 'Bond Calculator', short: 'Bond price, yield to maturity and current yield',
  title: 'Bond Calculator: Price, Yield to Maturity & Current Yield | Easytoolkit',
  desc: 'Calculate a bond price from its yield, or the yield to maturity from its price. Includes current yield and total interest.',
  keywords: ['bond calculator', 'bond yield calculator', 'yield to maturity calculator', 'bond price calculator', 'current yield'],
  h1: 'Bond Calculator', intro: 'Find a bond\'s fair price from the yield you want, or its yield to maturity from the price you can buy it at.',
  fields: [S('mode', 'Find', 'price', [['price', 'Bond price (from yield)'], ['ytm', 'Yield to maturity (from price)']]), M('face', 'Face value', 1000, { min: 1 }), P('coupon', 'Annual coupon rate', 5, { max: 50, step: 0.05 }), S('freq', 'Coupons per year', '2', [['1', 'Annual'], ['2', 'Semiannual'], ['4', 'Quarterly'], ['12', 'Monthly']]), N('yrs', 'Years to maturity', 10, { min: 0.25, max: 100, step: 0.25 }), P('ytm', 'Yield to maturity', 4.5, { max: 50, step: 0.01, show: v => v.mode === 'price' }), M('price', 'Bond price', 960, { min: 1, show: v => v.mode === 'ytm' })],
  compute(v, F) {
    const f = +v.freq, n = Math.round(v.yrs * f), c = v.face * v.coupon / 100 / f, pr = y => { const r = y / f; return r === 0 ? c * n + v.face : c * (1 - Math.pow(1 + r, -n)) / r + v.face * Math.pow(1 + r, -n); };
    let price, y; if (v.mode === 'price') { y = v.ytm / 100; price = pr(y); } else { price = v.price; y = solveRate(x => pr(x) - price, -0.5, 2); if (isNaN(y)) return { error: 'No yield fits this price.' }; }
    const cy = v.face * v.coupon / 100 / price * 100, tot = c * n;
    return { raw: { price, y }, main: v.mode === 'price' ? { label: 'Bond price', value: F.money(price), sub: price > v.face ? 'Trades at a premium' : price < v.face ? 'Trades at a discount' : 'Trades at par' } : { label: 'Yield to maturity', value: F.pct(y * 100, 3), sub: price > v.face ? 'Premium bond' : price < v.face ? 'Discount bond' : 'Par bond' }, stats: [['Current yield', F.pct(cy, 3)], ['Coupon payment', F.money(c)], ['Total coupon income', F.money(tot)], ['Payments left', String(n)]], note: 'Assumes you buy on a coupon date and hold to maturity. Accrued interest is not included.' };
  },
  how: ['Choose to find the price or the yield.', 'Enter the face value, coupon rate, payment frequency and years to maturity.', 'Enter the yield, or the price you can buy at.'],
  formula: 'Price = C × (1 − (1 + y)⁻ⁿ) ÷ y + F ÷ (1 + y)ⁿ\nCurrent yield = annual coupon ÷ price',
  faq: [['Why do bond prices fall when rates rise?', 'New bonds pay more, so older lower-coupon bonds must sell for less to give the same yield.'], ['What is yield to maturity?', 'The annual return if you buy at today\'s price, hold to maturity and reinvest the coupons at the same rate.'], ['What is current yield?', 'Annual coupon divided by the current price. It ignores gains or losses at maturity.']],
  related: ['present-value-calculator', 'cd-calculator', 'irr-calculator', 'investment-calculator'],
});

const MUTUAL = sv({
  slug: 'mutual-fund-calculator', name: 'Mutual Fund Calculator', short: 'How fees change your fund returns',
  title: 'Mutual Fund Calculator: Returns After Fees & Expense Ratio | Easytoolkit',
  desc: 'See how a fund\'s expense ratio and sales loads reduce your growth over time. Compare with a fee-free result.',
  keywords: ['mutual fund calculator', 'mutual fund return calculator', 'expense ratio calculator', 'fund fees calculator', 'SIP calculator'],
  h1: 'Mutual Fund Calculator', intro: 'Fees look small but compound against you. Enter your fund\'s expected return, expense ratio and sales loads to see what they cost over the years.',
  fields: [M('p0', 'Initial investment', 10000), M('dep', 'Monthly investment', 400), P('rate', 'Expected annual return (before fees)', 8, { max: 50, step: 0.1 }), P('exp', 'Expense ratio', 0.75, { max: 5, step: 0.01, half: true }), yrs('yrs', 'Years', 25, { half: true, max: 60 }), P('front', 'Front-end load', 0, { max: 8, step: 0.25, half: true }), P('back', 'Back-end load', 0, { max: 8, step: 0.25, half: true })],
  compute(v, F) {
    const net = v.rate - v.exp, free = growth(v.p0, v.dep, v.rate, v.yrs, 12), g = growth(v.p0 * (1 - v.front / 100), v.dep * (1 - v.front / 100), net, v.yrs, 12), backFee = g.bal * v.back / 100, end = g.bal - backFee, cost = free.bal - end;
    return { raw: { end, cost }, main: { label: 'Value after fees', value: F.money(end, 0), sub: `Fees cost you ${F.money(cost, 0)}` }, stats: [['Value with no fees', F.money(free.bal, 0)], ['Total deposits', F.money(g.contrib, 0)], ['Net annual return', F.pct(net, 2)], ['Back-end load paid', F.money(backFee, 0)], ['Fees as % of growth', F.pct(cost / (free.bal - free.contrib) * 100, 1)]], chart: { type: 'line', label: 'Growth with and without fees', xLabel: 'years', series: [{ name: 'No fees', pts: free.pts }, { name: 'After fees', area: true, pts: g.pts }] }, tables: [gTable(F, g)] };
  },
  how: ['Enter your initial and monthly investments.', 'Enter the fund\'s expected return and its expense ratio and loads.', 'Compare the result with a no-fee scenario.'],
  formula: 'Net return ≈ gross return − expense ratio\nValue = growth of (investment × (1 − front load)) at the net return, less back-end load',
  faq: [['What is an expense ratio?', 'The yearly fee, as a percent of your balance, that the fund charges to run itself.'], ['Are index funds cheaper?', 'Usually. Many index funds charge under 0.2% a year.'], ['What is a load?', 'A sales charge paid when you buy (front-end) or sell (back-end) a fund.']],
  related: ['investment-calculator', 'average-return-calculator', 'roi-calculator', 'retirement-calculator'],
});

const AVGRET = sv({
  slug: 'average-return-calculator', name: 'Average Return Calculator', short: 'Arithmetic vs compound (CAGR) average',
  title: 'Average Return Calculator: Arithmetic & Geometric (CAGR) | Easytoolkit',
  desc: 'Enter yearly investment returns to get the arithmetic average, geometric average (CAGR) and total return. Free average return calculator.',
  keywords: ['average return calculator', 'CAGR calculator', 'geometric mean return', 'annualized return calculator', 'compound annual growth rate'],
  h1: 'Average Return Calculator', intro: 'The simple average of yearly returns overstates growth when returns swing. The geometric average, or CAGR, is the true compound yearly return.',
  fields: [S('mode', 'I have', 'list', [['list', 'A list of yearly returns'], ['values', 'A start and end value']]), A('rets', 'Yearly returns in % (separate with commas)', '12, -8, 15, 6, 22, -3', { show: v => v.mode === 'list' }), M('start', 'Starting value', 10000, { show: v => v.mode === 'values', min: 0.01 }), M('end', 'Ending value', 24000, { show: v => v.mode === 'values' }), N('yrs', 'Years', 8, { show: v => v.mode === 'values', min: 0.1, step: 0.25 })],
  compute(v, F) {
    if (v.mode === 'values') { const c = (Math.pow(v.end / v.start, 1 / v.yrs) - 1) * 100; return { raw: { c }, main: { label: 'CAGR', value: F.pct(c, 3), sub: 'Compound annual growth rate' }, stats: [['Total return', F.pct((v.end / v.start - 1) * 100, 2)], ['Gain', F.money(v.end - v.start)], ['Growth multiple', F.num(v.end / v.start, 3) + '×']] }; }
    const r = String(v.rets).split(/[\s,;]+/).map(x => parseFloat(x.replace('%', ''))).filter(x => !isNaN(x)); if (!r.length) return { error: 'Enter at least one yearly return, for example 12, -8, 15.' }; if (r.some(x => x <= -100)) return { error: 'A return of -100% or lower is not possible in this calculation.' };
    const ar = r.reduce((a, b) => a + b, 0) / r.length, gm = r.reduce((a, b) => a * (1 + b / 100), 1), cagr = (Math.pow(gm, 1 / r.length) - 1) * 100, sd = Math.sqrt(r.reduce((a, b) => a + (b - ar) ** 2, 0) / (r.length > 1 ? r.length - 1 : 1));
    return { raw: { ar, cagr }, main: { label: 'Geometric average (CAGR)', value: F.pct(cagr, 3), sub: `Arithmetic average ${F.pct(ar, 3)}` }, stats: [['Total return', F.pct((gm - 1) * 100, 2)], ['Years', String(r.length)], ['Standard deviation', F.pct(sd, 2)], ['$10,000 grows to', F.money(10000 * gm, 0)]], chart: { type: 'line', label: 'Growth of $10,000', xLabel: 'years', series: [{ name: 'Value', area: true, pts: [[0, 10000], ...r.map((_, i) => [i + 1, 10000 * r.slice(0, i + 1).reduce((a, b) => a * (1 + b / 100), 1)])] }] } };
  },
  how: ['Enter your yearly returns in percent, separated by commas.', 'Or choose start and end values with the number of years.', 'Compare the arithmetic average with the geometric average (CAGR).'],
  formula: 'Arithmetic mean = sum of returns ÷ number of years\nGeometric mean = (Π(1 + rᵢ))^(1 ÷ n) − 1\nCAGR = (end ÷ start)^(1 ÷ years) − 1',
  faq: [['Why is CAGR lower than the simple average?', 'Losses hurt more than gains help. A −50% year needs a +100% year to break even.'], ['Which one should I use?', 'Use the geometric average (CAGR) to describe what an investment actually earned.']],
  related: ['roi-calculator', 'irr-calculator', 'investment-calculator', 'interest-rate-calculator'],
});

const ROI = sv({
  slug: 'roi-calculator', name: 'ROI Calculator', short: 'Return on investment and annualized ROI',
  title: 'ROI Calculator: Return on Investment & Annualized ROI | Easytoolkit',
  desc: 'Calculate return on investment (ROI) as a percent, plus the annualized return over the holding period.',
  keywords: ['ROI calculator', 'return on investment calculator', 'annualized ROI', 'investment profit calculator'],
  h1: 'ROI Calculator', intro: 'Return on investment measures the gain relative to the cost. Add the holding period to see the annualized return and compare different investments fairly.',
  fields: [M('cost', 'Amount invested', 10000, { min: 0.01 }), M('extra', 'Extra costs and fees', 150), M('end', 'Final value', 14500), N('yrs', 'Holding period (years)', 3, { min: 0.01, step: 0.25 })],
  compute(v, F) {
    const cost = v.cost + v.extra, gain = v.end - cost, roi = gain / cost * 100, ann = (Math.pow(v.end / cost, 1 / v.yrs) - 1) * 100;
    return { raw: { roi, ann }, main: { label: 'ROI', value: F.pct(roi, 2), sub: `Annualized ${F.pct(ann, 2)} per year` }, stats: [['Net profit', F.money(gain)], ['Total cost', F.money(cost)], ['Final value', F.money(v.end)], ['Growth multiple', F.num(v.end / cost, 3) + '×']], chart: { type: 'donut', center: F.pct(roi, 0), centerSub: 'ROI', parts: [['Cost', cost], ['Profit', Math.max(gain, 0)]] } };
  },
  how: ['Enter the amount you invested and any extra costs.', 'Enter what the investment is worth now, or sold for.', 'Enter how long you held it to get the annualized return.'],
  formula: 'ROI = (final value − total cost) ÷ total cost\nAnnualized ROI = (final ÷ cost)^(1 ÷ years) − 1',
  faq: [['What is a good ROI?', 'It depends on risk and time. The stock market has averaged about 7% to 10% a year over the long run.'], ['Why use annualized ROI?', 'A 50% gain in 1 year is far better than 50% in 10 years. Annualizing makes them comparable.'], ['Does ROI include risk?', 'No. Always compare ROI with the risk taken.']],
  related: ['average-return-calculator', 'irr-calculator', 'payback-period-calculator', 'rental-property-calculator'],
});

const IRR = sv({
  slug: 'irr-calculator', name: 'IRR Calculator', short: 'Internal rate of return and NPV from cash flows',
  title: 'IRR Calculator: Internal Rate of Return & NPV | Easytoolkit',
  desc: 'Calculate the internal rate of return (IRR) and net present value (NPV) from a series of cash flows.',
  keywords: ['IRR calculator', 'internal rate of return calculator', 'NPV calculator', 'net present value', 'project IRR'],
  h1: 'IRR Calculator', intro: 'Enter your cash flows in order, starting with the initial investment as a negative number. We find the IRR, the discount rate that makes NPV zero, and the NPV at your chosen rate.',
  fields: [A('cf', 'Cash flows per period (comma separated)', '-10000, 2500, 3500, 4000, 4500', { hint: 'First value is usually negative (the investment). One value per period, such as per year.' }), P('disc', 'Discount rate for NPV', 8, { max: 100, step: 0.1 })],
  compute(v, F) {
    const cf = String(v.cf).split(/[\s,;]+/).map(parseFloat).filter(x => !isNaN(x)); if (cf.length < 2) return { error: 'Enter at least two cash flows, for example -1000, 400, 500, 600.' }; if (!cf.some(x => x < 0) || !cf.some(x => x > 0)) return { error: 'You need at least one negative and one positive cash flow.' };
    const i = irr(cf), d = v.disc / 100, npv = cf.reduce((a, c, t) => a + c / Math.pow(1 + d, t), 0), sum = cf.reduce((a, b) => a + b, 0);
    if (isNaN(i)) return { error: 'Could not find an IRR for these cash flows.' };
    return { raw: { i, npv }, main: { label: 'IRR', value: F.pct(i * 100, 3), sub: `NPV at ${F.pct(v.disc, 1)}: ${F.money(npv)}` }, stats: [['NPV', F.money(npv)], ['Net cash flow', F.money(sum)], ['Periods', String(cf.length - 1)], ['Verdict', npv >= 0 ? 'Beats your discount rate' : 'Below your discount rate']], tables: [{ title: 'Cash flows and present values', cols: ['Period', 'Cash flow', 'Present value'], rows: cf.map((c, t) => [t, F.money(c), F.money(c / Math.pow(1 + d, t))]) }] };
  },
  how: ['Type your cash flows in order, separated by commas. The first is usually the negative investment.', 'Enter a discount rate for the NPV, such as your required return.', 'If IRR is above your discount rate, the project creates value.'],
  formula: 'NPV = Σ CFₜ ÷ (1 + r)ᵗ\nIRR is the rate r that makes NPV = 0',
  faq: [['What is IRR?', 'The yearly return that makes the present value of all cash flows equal to zero. It is the project\'s break-even discount rate.'], ['What is NPV?', 'The sum of all cash flows discounted to today. Positive NPV means the investment earns more than the discount rate.'], ['Can IRR be misleading?', 'Yes, with irregular or alternating cash flows there can be multiple IRRs. Use NPV alongside it.']],
  related: ['payback-period-calculator', 'roi-calculator', 'present-value-calculator', 'average-return-calculator'],
});

const PV = sv({
  slug: 'present-value-calculator', name: 'Present Value Calculator', short: 'What a future sum is worth today',
  title: 'Present Value Calculator: Discount Future Money to Today | Easytoolkit',
  desc: 'Calculate the present value of a future amount or a stream of payments (annuity).',
  keywords: ['present value calculator', 'PV calculator', 'discount rate calculator', 'present value of annuity', 'time value of money'],
  h1: 'Present Value Calculator', intro: 'Money today is worth more than money later. Enter a future amount, a stream of payments, or both, and a discount rate to see what they are worth today.',
  fields: [M('fv', 'Future lump sum', 50000), M('pmt', 'Regular payment received (optional)', 0), P('rate', 'Discount rate (annual)', 6, { max: 100, step: 0.05 }), N('yrs', 'Years', 10, { min: 0.1, max: 100, step: 0.25 }), S('f', 'Payments and compounding', '1', [['1', 'Yearly'], ['2', 'Twice a year'], ['4', 'Quarterly'], ['12', 'Monthly']]), S('timing', 'Payments come', 'end', [['end', 'At end of period'], ['start', 'At start of period']], { show: v => v.pmt > 0 })],
  compute(v, F) {
    const f = +v.f, r = v.rate / 100 / f, n = Math.round(v.yrs * f), a = v.fv / Math.pow(1 + r, n), b = pvAnn(v.pmt, r, n, v.timing === 'start'), pv = a + b;
    return { raw: { pv }, main: { label: 'Present value', value: F.money(pv), sub: `Discounted at ${F.pct(v.rate, 2)} for ${v.yrs} years` }, stats: [['Lump sum today', F.money(a)], ['Payments today', F.money(b)], ['Total future cash', F.money(v.fv + v.pmt * n)], ['Discount (value lost to time)', F.money(v.fv + v.pmt * n - pv)]] };
  },
  how: ['Enter the future amount you expect to receive.', 'Add regular payments if there are any.', 'Enter the discount rate and the number of years.'],
  formula: 'PV = FV ÷ (1 + r)ⁿ\nPV of payments = PMT × (1 − (1 + r)⁻ⁿ) ÷ r',
  faq: [['What discount rate should I use?', 'Use the return you could earn on a similar-risk alternative, or your required rate of return.'], ['Why is present value lower than future value?', 'Because money received today can be invested to grow.'], ['What is an annuity?', 'A series of equal payments at regular intervals.']],
  related: ['future-value-calculator', 'finance-calculator', 'irr-calculator', 'annuity-calculator'],
});

const FV = sv({
  slug: 'future-value-calculator', name: 'Future Value Calculator', short: 'What today\'s money grows into',
  title: 'Future Value Calculator: FV of a Lump Sum or Annuity | Easytoolkit',
  desc: 'Calculate the future value of a lump sum and regular payments at a given rate and time.',
  keywords: ['future value calculator', 'FV calculator', 'future value of annuity', 'future value formula', 'time value of money calculator'],
  h1: 'Future Value Calculator', intro: 'Find what a lump sum and regular deposits will be worth in the future at a given rate of return.',
  fields: [M('pv', 'Present amount', 10000), M('pmt', 'Regular deposit', 200), P('rate', 'Annual rate', 6, { max: 100, step: 0.05 }), N('yrs', 'Years', 15, { min: 0.1, max: 100, step: 0.25 }), S('f', 'Deposits and compounding', '12', [['1', 'Yearly'], ['2', 'Twice a year'], ['4', 'Quarterly'], ['12', 'Monthly']]), S('timing', 'Deposits are made', 'end', [['end', 'At end of period'], ['start', 'At start of period']])],
  compute(v, F) {
    const f = +v.f, r = v.rate / 100 / f, n = Math.round(v.yrs * f), a = fvLump(v.pv, r, n), b = fvAnn(v.pmt, r, n, v.timing === 'start'), fv = a + b, dep = v.pv + v.pmt * n;
    return { raw: { fv }, main: { label: 'Future value', value: F.money(fv), sub: `After ${v.yrs} years` }, stats: [['Growth of present amount', F.money(a)], ['Growth of deposits', F.money(b)], ['Total contributed', F.money(dep)], ['Interest earned', F.money(fv - dep)]], chart: { type: 'donut', center: F.money(fv, 0), centerSub: 'future value', parts: [['Contributed', dep], ['Interest', fv - dep]] } };
  },
  how: ['Enter the amount you start with and the regular deposit.', 'Enter the annual rate and number of years.', 'Choose how often deposits are made.'],
  formula: 'FV = PV × (1 + r)ⁿ + PMT × ((1 + r)ⁿ − 1) ÷ r',
  faq: [['What is future value?', 'The value of an asset at a future date, based on an assumed growth rate.'], ['Is the result guaranteed?', 'No. It assumes a constant return, which real investments rarely deliver.']],
  related: ['present-value-calculator', 'compound-interest-calculator', 'finance-calculator', 'investment-calculator'],
});

const PAYBACK = sv({
  slug: 'payback-period-calculator', name: 'Payback Period Calculator', short: 'Years to recover an investment',
  title: 'Payback Period Calculator: Simple & Discounted | Easytoolkit',
  desc: 'Find how long it takes to recover an investment from its cash flows, with and without discounting.',
  keywords: ['payback period calculator', 'discounted payback period', 'how long to recover investment', 'break even period'],
  h1: 'Payback Period Calculator', intro: 'The payback period is how long it takes for an investment\'s cash flows to repay its cost. Enter the cost and yearly cash flows to get simple and discounted payback.',
  fields: [M('inv', 'Initial investment', 20000, { min: 0.01 }), A('cf', 'Cash flow each year (comma separated)', '4000, 6000, 7000, 8000, 8000'), P('disc', 'Discount rate', 8, { max: 100, step: 0.1 })],
  compute(v, F) {
    const cf = String(v.cf).split(/[\s,;]+/).map(parseFloat).filter(x => !isNaN(x)); if (!cf.length) return { error: 'Enter yearly cash flows, for example 4000, 6000, 7000.' };
    const find = (disc) => { let c = 0; for (let t = 0; t < cf.length; t++) { const x = cf[t] / Math.pow(1 + disc, t + 1); if (c + x >= v.inv) return t + (v.inv - c) / x; c += x; } return null; };
    const s = find(0), d = find(v.disc / 100); let c = 0;
    return { raw: { s, d }, main: { label: 'Payback period', value: s == null ? 'Not recovered' : F.num(s, 2) + ' years', sub: d == null ? 'Discounted: not recovered in this period' : `Discounted: ${F.num(d, 2)} years` }, stats: [['Investment', F.money(v.inv)], ['Total cash flows', F.money(cf.reduce((a, b) => a + b, 0))], ['Years of cash flows', String(cf.length)]], tables: [{ title: 'Cumulative cash flow', cols: ['Year', 'Cash flow', 'Cumulative', 'Cumulative (discounted)'], rows: (() => { let a = -v.inv, b = -v.inv; return cf.map((x, t) => { a += x; b += x / Math.pow(1 + v.disc / 100, t + 1); return [t + 1, F.money(x), F.money(a), F.money(b)]; }); })() }] };
  },
  how: ['Enter the initial investment.', 'List the expected cash flow for each year.', 'Read the simple payback and the discounted payback.'],
  formula: 'Payback = years before recovery + unrecovered cost ÷ cash flow in the recovery year\nDiscounted: each cash flow divided by (1 + r)ᵗ',
  faq: [['Is a shorter payback better?', 'Generally yes, because you recover your cash sooner and carry less risk.'], ['What does payback ignore?', 'The simple version ignores the time value of money and any cash after the payback date.']],
  related: ['irr-calculator', 'roi-calculator', 'present-value-calculator', 'rental-property-calculator'],
});

const TVM = sv({
  slug: 'finance-calculator', name: 'Finance Calculator (TVM)', short: 'Solve any time-value-of-money variable',
  title: 'Finance Calculator: Time Value of Money (PV, FV, PMT, N, Rate) | Easytoolkit',
  desc: 'A time value of money calculator that solves for present value, future value, payment, number of periods or interest rate.',
  keywords: ['finance calculator', 'TVM calculator', 'time value of money calculator', 'solve for N PMT PV FV', 'annuity calculator'],
  h1: 'Finance Calculator', intro: 'The classic time-value-of-money calculator. Pick the variable to solve, fill in the others and read the answer. Use positive numbers for money you receive and negative for money you pay out.',
  fields: [S('solve', 'Solve for', 'fv', [['fv', 'Future value (FV)'], ['pv', 'Present value (PV)'], ['pmt', 'Payment (PMT)'], ['n', 'Number of periods (N)'], ['rate', 'Interest rate (I/Y)']]), N('pv', 'Present value (PV)', -10000, { show: v => v.solve !== 'pv' }), N('pmt', 'Payment (PMT)', -200, { show: v => v.solve !== 'pmt' }), N('fv', 'Future value (FV)', 0, { show: v => v.solve !== 'fv' }), N('n', 'Number of periods (N)', 120, { min: 1, show: v => v.solve !== 'n' }), P('rate', 'Interest rate per year (I/Y)', 6, { min: -50, max: 200, step: 0.05, show: v => v.solve !== 'rate' }), S('ppy', 'Periods per year', '12', [['1', '1'], ['2', '2'], ['4', '4'], ['12', '12'], ['52', '52'], ['365', '365']]), S('due', 'Payments at', '0', [['0', 'End of period'], ['1', 'Start of period']])],
  compute(v, F) {
    const k = +v.ppy, due = +v.due; let r = v.rate / 100 / k, n = v.n, pv = v.pv, pmt0 = v.pmt, fv = v.fv;
    const eq = (pv, pmt, fv, n, r) => r === 0 ? pv + pmt * n + fv : pv * Math.pow(1 + r, n) + pmt * (1 + r * due) * (Math.pow(1 + r, n) - 1) / r + fv;
    if (v.solve === 'fv') fv = -(r === 0 ? pv + pmt0 * n : pv * Math.pow(1 + r, n) + pmt0 * (1 + r * due) * (Math.pow(1 + r, n) - 1) / r);
    else if (v.solve === 'pv') pv = -(r === 0 ? pmt0 * n + fv : (pmt0 * (1 + r * due) * (Math.pow(1 + r, n) - 1) / r + fv) / Math.pow(1 + r, n));
    else if (v.solve === 'pmt') pmt0 = -(r === 0 ? (pv + fv) / n : (pv * Math.pow(1 + r, n) + fv) * r / ((1 + r * due) * (Math.pow(1 + r, n) - 1)));
    else if (v.solve === 'n') { n = solveRate(x => eq(pv, pmt0, fv, x, r), 0.0001, 100000); if (isNaN(n)) return { error: 'No number of periods fits these values. Check the signs: money in and money out should have opposite signs.' }; }
    else { r = solveRate(x => eq(pv, pmt0, fv, n, x), -0.99, 5); if (isNaN(r)) return { error: 'No interest rate fits these values. Check the signs: money in and money out should have opposite signs.' }; }
    const out = { fv, pv, pmt: pmt0, n, rate: r * k * 100 }, lab = { fv: 'Future value', pv: 'Present value', pmt: 'Payment', n: 'Number of periods', rate: 'Interest rate per year' }[v.solve];
    return { raw: out, main: { label: lab, value: v.solve === 'n' ? F.num(n, 2) : v.solve === 'rate' ? F.pct(r * k * 100, 4) : F.money(out[v.solve]) }, stats: [['PV', F.money(out.pv)], ['PMT', F.money(out.pmt)], ['FV', F.money(out.fv)], ['N', F.num(out.n, 2)], ['I/Y', F.pct(out.rate, 4)]], note: 'Sign convention: money you pay out is negative, money you receive is positive.' };
  },
  how: ['Choose the variable you want to solve for.', 'Enter the remaining values. Use negative numbers for money paid out and positive for money received.', 'Set the periods per year and whether payments are at the start or end of each period.'],
  formula: 'PV × (1 + r)ⁿ + PMT × (1 + r × t) × ((1 + r)ⁿ − 1) ÷ r + FV = 0\nt = 1 if payments are at the start of the period, otherwise 0',
  faq: [['What is the time value of money?', 'A dollar today is worth more than a dollar later because it can earn interest.'], ['How do I use the signs?', 'Put money you invest or pay as negative, and money you receive as positive. A savings plan has a negative PV and PMT and a positive FV.'], ['Which variable is hardest to solve?', 'Rate and number of periods need numerical solving. The calculator does it for you.']],
  related: ['present-value-calculator', 'future-value-calculator', 'annuity-calculator', 'loan-calculator'],
});

const INFL = sv({
  slug: 'inflation-calculator', name: 'Inflation Calculator', short: 'Future prices and shrinking buying power',
  title: 'Inflation Calculator: Future Cost & Purchasing Power | Easytoolkit',
  desc: 'See how inflation raises prices and cuts purchasing power over time. Enter an inflation rate and years.',
  keywords: ['inflation calculator', 'purchasing power calculator', 'cost of living calculator', 'future value of money inflation', 'what will $100 be worth'],
  h1: 'Inflation Calculator', intro: 'Prices rise a little every year. Enter an amount, the average inflation rate and the number of years to see what it will cost, or what it will be worth, in the future.',
  fields: [M('amt', 'Amount today', 1000, { min: 0 }), P('rate', 'Average yearly inflation', 3, { max: 100, step: 0.05, slider: true }), yrs('yrs', 'Years', 20, { max: 100 })],
  compute(v, F) {
    const f = Math.pow(1 + v.rate / 100, v.yrs), cost = v.amt * f, worth = v.amt / f, rows = []; for (let y = 0; y <= v.yrs; y += Math.max(1, Math.round(v.yrs / 20))) rows.push([y, F.money(v.amt * Math.pow(1 + v.rate / 100, y)), F.money(v.amt / Math.pow(1 + v.rate / 100, y))]);
    return { raw: { cost, worth }, main: { label: `Cost in ${v.yrs} years of what costs ${F.money(v.amt, 0)} today`, value: F.money(cost), sub: `Today's money will buy only ${F.money(worth)} worth` }, stats: [['Total price increase', F.pct((f - 1) * 100, 1)], ['Purchasing power lost', F.pct((1 - 1 / f) * 100, 1)], ['Prices double every', v.rate > 0 ? F.num(Math.log(2) / Math.log(1 + v.rate / 100), 1) + ' years' : '—']], chart: { type: 'line', label: 'Cost over time', xLabel: 'years', series: [{ name: 'Price', pts: rows.map(r => [r[0], v.amt * Math.pow(1 + v.rate / 100, r[0])]) }, { name: 'Buying power of today\'s money', pts: rows.map(r => [r[0], v.amt / Math.pow(1 + v.rate / 100, r[0])]) }] }, tables: [{ title: 'Over time', cols: ['Year', 'Future price', 'Buying power of today\'s amount'], rows }] };
  },
  how: ['Enter an amount in today\'s money.', 'Enter the average yearly inflation rate you expect.', 'Read the future price and the buying power left.'],
  formula: 'Future cost = amount × (1 + inflation)^years\nBuying power = amount ÷ (1 + inflation)^years',
  faq: [['What is a normal inflation rate?', 'Central banks often target about 2% a year. Actual rates vary by country and year.'], ['How can I protect money from inflation?', 'Invest in assets that have historically kept up with inflation, such as stocks, inflation-linked bonds or real estate. Cash loses buying power.'], ['How do I find the rate for my country?', 'Check your national statistics office or central bank for the latest CPI inflation figure.']],
  related: ['present-value-calculator', 'future-value-calculator', 'savings-calculator', 'retirement-calculator'],
});

const CURRENCY = sv({
  slug: 'currency-calculator', name: 'Currency Converter', short: 'Live exchange rates for 160+ currencies',
  title: 'Currency Converter: Live Exchange Rates for 160+ Currencies | Easytoolkit',
  desc: 'Convert money between 160+ world currencies using live exchange rates. Free currency converter with no sign-up.',
  keywords: ['currency converter', 'currency calculator', 'exchange rate calculator', 'USD to INR', 'SAR to USD', 'live exchange rates'],
  h1: 'Currency Converter', intro: 'Convert between more than 160 currencies with live mid-market exchange rates. The rates update daily.',
  money: false, needsRates: true,
  fields: [N('amt', 'Amount', 100, { min: 0, dp: 4 }), S('from', 'From', 'USD', 'RATES'), S('to', 'To', 'INR', 'RATES')],
  compute(v, F) {
    const R = F.rates; if (!R) return { error: 'Loading live exchange rates…' }; const a = R[v.from], b = R[v.to]; if (!a || !b) return { error: 'That currency is not available.' };
    const out = v.amt / a * b, rate = b / a; const nf = (x, d = 2) => new Intl.NumberFormat('en', { maximumFractionDigits: d }).format(x);
    return { raw: { out, rate }, main: { label: `${nf(v.amt, 4)} ${v.from} equals`, value: `${nf(out, 2)} ${v.to}`, sub: `1 ${v.from} = ${nf(rate, 4)} ${v.to}` }, stats: [[`1 ${v.to}`, `${nf(1 / rate, 4)} ${v.from}`], ['Rates updated', F.ratesDate || 'recently']], tables: [{ title: `Quick conversions ${v.from} to ${v.to}`, cols: [v.from, v.to], rows: [1, 5, 10, 50, 100, 500, 1000, 5000, 10000].map(x => [nf(x), nf(x * rate, 2)]) }], note: 'These are mid-market rates for information. Banks and money transfer services add a margin and fees.' };
  },
  how: ['Enter the amount you want to convert.', 'Choose the currency you have and the one you want.', 'The result updates live with today\'s exchange rate.'],
  formula: 'Result = amount ÷ rate(from) × rate(to)\nRates are quoted against one base currency (USD).',
  faq: [['Where do the rates come from?', 'From free public exchange-rate feeds that publish mid-market rates, updated about once a day.'], ['Why does my bank give a different rate?', 'Banks and transfer services add a margin to the mid-market rate and may charge fees.'], ['Is this rate good for trading?', 'No. It is for information only and is not a live trading quote.']],
  related: ['inflation-calculator', 'sales-tax-calculator', 'vat-calculator', 'salary-calculator'],
});

window.ETK_CALCS=[AVGRET,BOND,CD,COMPOUND,CURRENCY,FV,INFL,INTEREST,INVEST,IRATE,IRR,MUTUAL,PAYBACK,PV,ROI,SAVINGS,SIMPLE,TVM];
})();
