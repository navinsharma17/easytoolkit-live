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




const FS = [['single', 'Single'], ['mfj', 'Married filing jointly'], ['hoh', 'Head of household']];
const tx = o => ({ group: 'Tax & income', ...o });
const bz = o => ({ group: 'Business & shopping', ...o });
const ssBase = 184500;

const INCTAX = tx({
  slug: 'income-tax-calculator', name: 'Income Tax Calculator', short: 'US federal income tax for 2026',
  title: 'Income Tax Calculator: US Federal Tax 2026 Brackets | Easytoolkit',
  desc: 'Calculate your 2026 US federal income tax with the latest brackets and standard deduction. See your marginal rate, effective rate and bracket breakdown.',
  keywords: ['income tax calculator', 'federal income tax calculator 2026', 'tax bracket calculator', 'how much tax will I pay', 'marginal vs effective tax rate'],
  h1: 'Income Tax Calculator', intro: 'Estimate your US federal income tax for the 2026 tax year, using the official brackets and standard deduction. See which brackets your income falls into and your real effective rate.',
  fields: [S('fs', 'Filing status', 'single', FS), M('inc', 'Gross income', 85000), M('pre', 'Pre-tax deductions (401k, HSA)', 6000), S('ded', 'Deduction', 'std', [['std', 'Standard deduction'], ['item', 'Itemized']]), M('item', 'Itemized deductions', 20000, { show: v => v.ded === 'item' }), M('cr', 'Tax credits', 0, { hint: 'Child tax credit, education credits and similar.' })],
  compute(v, F) {
    const t = TAX2026[v.fs], d = v.ded === 'std' ? t.std : v.item, ti = Math.max(v.inc - v.pre - d, 0), r = taxBrackets(ti, t.br), tax = Math.max(r.tax - v.cr, 0), net = v.inc - tax;
    return { raw: { ti, tax, marg: r.marginal }, main: { label: 'Estimated federal income tax', value: F.money(tax, 0), sub: `Effective rate ${F.pct(tax / Math.max(v.inc, 1) * 100, 1)} · marginal ${F.pct(r.marginal * 100, 0)}` }, stats: [['Taxable income', F.money(ti, 0)], ['Deduction used', F.money(d, 0)], ['After federal tax', F.money(net, 0)], ['Per month', F.money(net / 12, 0)]],
      chart: { type: 'donut', center: F.pct(tax / Math.max(v.inc, 1) * 100, 1), centerSub: 'effective rate', parts: [['Federal tax', tax], ['You keep', Math.max(net, 0)]] }, tables: [{ title: 'Tax by bracket', cols: ['Rate', 'Income in bracket', 'Tax'], rows: r.parts.map(p => [F.pct(p[0] * 100, 0), F.money(p[1], 0), F.money(p[2], 0)]) }], note: 'Federal income tax only, for ordinary income. It does not include Social Security and Medicare, state tax, capital gains or other taxes. Tax year 2026 figures per IRS Rev. Proc. 2025-32.' };
  },
  how: ['Choose your filing status and enter your gross income.', 'Subtract pre-tax deductions, then choose the standard deduction or enter itemized deductions.', 'Add any tax credits. The result shows your tax and the bracket breakdown.'],
  formula: 'Taxable income = gross income − pre-tax deductions − deduction\nTax = sum of (income in each bracket × bracket rate) − credits',
  faq: [['What is the difference between marginal and effective tax rate?', 'Your marginal rate applies to the last dollar you earn. Your effective rate is your total tax divided by your total income, which is always lower.'], ['What is the 2026 standard deduction?', '$16,100 for single filers, $32,200 for married filing jointly and $24,150 for head of household.'], ['Does moving into a higher bracket reduce my take-home pay?', 'No. Only the income above the bracket threshold is taxed at the higher rate.']],
  related: ['take-home-paycheck-calculator', 'marriage-tax-calculator', 'salary-calculator', 'sales-tax-calculator'],
});

const SALARY = tx({
  slug: 'salary-calculator', name: 'Salary Calculator', short: 'Hourly, weekly, monthly and yearly pay',
  title: 'Salary Calculator: Hourly to Salary & Salary to Hourly | Easytoolkit',
  desc: 'Convert salary between hourly, daily, weekly, bi-weekly, monthly and yearly pay. Adjust hours per week and unpaid days off.',
  keywords: ['salary calculator', 'hourly to salary calculator', 'salary to hourly', 'annual salary calculator', 'pay conversion'],
  h1: 'Salary Calculator', intro: 'Enter your pay in any form and see it as hourly, daily, weekly, bi-weekly, semi-monthly, monthly and yearly. Adjust hours and unpaid time off to get an accurate figure.',
  fields: [M('amt', 'Pay amount', 25), S('per', 'Per', 'hour', [['hour', 'Hour'], ['day', 'Day'], ['week', 'Week'], ['biweek', 'Two weeks'], ['month', 'Month'], ['year', 'Year']]), N('hrs', 'Hours per week', 40, { min: 1, max: 100, half: true }), N('days', 'Days per week', 5, { min: 1, max: 7, half: true }), N('wks', 'Weeks worked per year', 52, { min: 1, max: 52, half: true }), N('hol', 'Unpaid holiday and leave days', 0, { min: 0, max: 100, half: true })],
  compute(v, F) {
    const wk = v.wks - v.hol / v.days, hrsYr = v.hrs * wk; let year;
    year = { hour: v.amt * hrsYr, day: v.amt * v.days * wk, week: v.amt * wk, biweek: v.amt * wk / 2, month: v.amt * 12, year: v.amt }[v.per];
    const rows = [['Hourly', year / hrsYr], ['Daily', year / (v.days * wk)], ['Weekly', year / wk], ['Bi-weekly', year / (wk / 2)], ['Semi-monthly', year / 24], ['Monthly', year / 12], ['Quarterly', year / 4], ['Yearly', year]];
    return { raw: { year, hourly: year / hrsYr }, main: { label: 'Yearly salary', value: F.money(year, 0), sub: `${F.money(year / hrsYr)} per hour` }, stats: [['Monthly', F.money(year / 12)], ['Weekly', F.money(year / wk)], ['Hourly', F.money(year / hrsYr)], ['Hours per year', F.num(hrsYr, 0)]], tables: [{ title: 'Pay in every period', cols: ['Period', 'Gross pay'], rows: rows.map(r => [r[0], F.money(r[1])]) }] };
  },
  how: ['Enter your pay and choose the period it covers.', 'Set your hours per week, days per week and weeks worked.', 'Add unpaid days off if you are not paid for holidays or leave.'],
  formula: 'Yearly = hourly rate × hours per week × weeks per year\nMonthly = yearly ÷ 12',
  faq: [['How do I turn hourly pay into a yearly salary?', 'Multiply the hourly rate by hours per week and by 52. At $25/hour and 40 hours that is $52,000.'], ['Is this before or after tax?', 'Gross pay, before tax. Use the Take-Home Paycheck Calculator for after-tax pay.'], ['How many working hours are in a year?', 'About 2,080 hours at 40 hours a week for 52 weeks.']],
  related: ['take-home-paycheck-calculator', 'income-tax-calculator', 'commission-calculator', 'budget-calculator'],
});

const PAYCHECK = tx({
  slug: 'take-home-paycheck-calculator', name: 'Take-Home Paycheck Calculator', short: 'Net pay after tax, Social Security and Medicare',
  title: 'Take-Home Pay Calculator: Paycheck After Taxes (2026) | Easytoolkit',
  desc: 'See your net paycheck after federal income tax, Social Security, Medicare and state tax. Includes 401(k) and health deductions.',
  keywords: ['take home pay calculator', 'paycheck calculator', 'net pay calculator', 'salary after tax', 'paycheck after taxes'],
  h1: 'Take-Home Paycheck Calculator', intro: 'Your paycheck is smaller than your salary. Enter your pay, retirement and health deductions and your state tax rate to see what lands in your bank account.',
  fields: [M('sal', 'Annual gross salary', 75000, { min: 1 }), S('freq', 'Paid', '26', [['52', 'Weekly'], ['26', 'Every two weeks'], ['24', 'Twice a month'], ['12', 'Monthly']]), S('fs', 'Filing status', 'single', FS), P('k', '401(k) contribution', 5, { half: true, max: 100 }), M('health', 'Health insurance (per year, pre-tax)', 2400, { half: true }), P('state', 'State income tax rate (estimate)', 4, { max: 15, step: 0.1, hint: 'A flat estimate of your effective state rate. Use 0 for states with no income tax.' }), M('post', 'Other after-tax deductions (per year)', 0)],
  compute(v, F) {
    const k = Math.min(v.sal * v.k / 100, 24500), pre = k + v.health, t = TAX2026[v.fs], ti = Math.max(v.sal - pre - t.std, 0), fed = taxBrackets(ti, t.br).tax, ss = Math.min(v.sal - v.health, ssBase) * 0.062, thr = v.fs === 'mfj' ? 250000 : 200000, med = (v.sal - v.health) * 0.0145 + Math.max(v.sal - v.health - thr, 0) * 0.009, st = Math.max(v.sal - pre, 0) * v.state / 100, net = v.sal - pre - fed - ss - med - st - v.post, n = +v.freq;
    return { raw: { net, fed, ss, med, st }, main: { label: 'Take-home pay per paycheck', value: F.money(net / n), sub: `${F.money(net / 12, 0)} per month · ${F.money(net, 0)} per year` }, stats: [['Gross per paycheck', F.money(v.sal / n)], ['Federal income tax', F.money(fed / n)], ['Social Security', F.money(ss / n)], ['Medicare', F.money(med / n)], ['State tax', F.money(st / n)], ['Take-home share of gross', F.pct(net / v.sal * 100, 1)]], chart: { type: 'donut', center: F.money(net / n, 0), centerSub: 'per paycheck', parts: [['Take-home', net], ['Federal tax', fed], ['Social Security', ss], ['Medicare', med], ['State tax', st], ['401(k) and health', pre]] }, note: `Estimate using 2026 federal brackets and the Social Security wage base of ${F.money(ssBase, 0)}. Local taxes, state disability and other items vary.` };
  },
  how: ['Enter your yearly gross salary and how often you are paid.', 'Add your 401(k) percent and health insurance costs.', 'Enter your estimated state tax rate to see your take-home pay per paycheck.'],
  formula: 'Net = gross − pre-tax deductions − federal tax − Social Security (6.2% up to the wage base) − Medicare (1.45%) − state tax',
  faq: [['Why is my paycheck lower than expected?', 'Federal and state taxes, Social Security (6.2%), Medicare (1.45%), insurance and retirement contributions are all taken out.'], ['Does a 401(k) reduce my taxes?', 'Traditional 401(k) contributions lower your taxable income, so they reduce income tax but not Social Security or Medicare.'], ['Is this exact?', 'No. It is an estimate. Your employer\'s payroll system uses exact withholding formulas.']],
  related: ['income-tax-calculator', 'salary-calculator', '401k-calculator', 'budget-calculator'],
});

const MARRIAGE = tx({
  slug: 'marriage-tax-calculator', name: 'Marriage Tax Calculator', short: 'Marriage penalty or bonus on federal tax',
  title: 'Marriage Tax Calculator: Penalty or Bonus (2026) | Easytoolkit',
  desc: 'Compare federal income tax as two single filers versus married filing jointly to see your marriage penalty or bonus.',
  keywords: ['marriage tax calculator', 'marriage penalty calculator', 'married filing jointly vs single', 'marriage bonus tax'],
  h1: 'Marriage Tax Calculator', intro: 'Getting married can raise or lower your taxes. Enter both incomes to compare filing as two single people against filing jointly.',
  fields: [M('a', 'Your taxable-income before deductions', 120000), M('b', 'Partner\'s income before deductions', 40000), M('pre', 'Combined pre-tax deductions', 0)],
  compute(v, F) {
    const s = TAX2026.single, j = TAX2026.mfj, pa = v.pre * v.a / Math.max(v.a + v.b, 1), pb = v.pre - pa, ta = taxBrackets(Math.max(v.a - pa - s.std, 0), s.br).tax, tb = taxBrackets(Math.max(v.b - pb - s.std, 0), s.br).tax, tj = taxBrackets(Math.max(v.a + v.b - v.pre - j.std, 0), j.br).tax, diff = tj - (ta + tb);
    return { raw: { ta, tb, tj, diff }, main: { label: diff > 0 ? 'Marriage penalty' : diff < 0 ? 'Marriage bonus' : 'No difference', value: F.money(Math.abs(diff), 0), sub: diff > 0 ? 'You would pay more filing jointly' : diff < 0 ? 'You would pay less filing jointly' : '' }, stats: [['Tax as two single filers', F.money(ta + tb, 0)], ['  Your tax', F.money(ta, 0)], ['  Partner\'s tax', F.money(tb, 0)], ['Tax filing jointly', F.money(tj, 0)]], note: 'Compares ordinary income tax with the standard deduction only. Credits, itemizing and the state and local tax cap can change the real result.' };
  },
  how: ['Enter each person\'s income before deductions.', 'Add any combined pre-tax deductions.', 'Compare tax as two single filers with a joint return.'],
  formula: 'Marriage penalty = tax (married filing jointly) − (tax of person A as single + tax of person B as single)',
  faq: [['Who pays a marriage penalty?', 'Mostly couples with two high and similar incomes. At the top bracket, joint brackets are not twice as wide as single ones.'], ['Who gets a marriage bonus?', 'Couples where one person earns most of the income.'], ['Can married couples file separately?', 'Yes, but it is usually more expensive and loses some credits.']],
  related: ['income-tax-calculator', 'take-home-paycheck-calculator', 'estate-tax-calculator', 'salary-calculator'],
});

const ESTATE = tx({
  slug: 'estate-tax-calculator', name: 'Estate Tax Calculator', short: 'US federal estate tax for 2026',
  title: 'Estate Tax Calculator: US Federal Estate Tax (2026 Exemption $15M) | Easytoolkit',
  desc: 'Estimate US federal estate tax using the 2026 exemption of $15 million per person, deductions and prior gifts.',
  keywords: ['estate tax calculator', 'federal estate tax calculator', 'estate tax exemption 2026', 'inheritance tax calculator', 'death tax calculator'],
  h1: 'Estate Tax Calculator', intro: 'Most estates owe no federal estate tax. For 2026 the exemption is $15 million per person. Enter the estate and deductions to see if tax applies and how much.',
  fields: [M('est', 'Gross estate value', 18000000), M('debts', 'Debts and funeral costs', 300000), M('char', 'Charitable gifts', 0), M('spouse', 'Left to a surviving spouse', 0, { hint: 'Transfers to a US-citizen spouse are fully deductible.' }), M('gifts', 'Lifetime taxable gifts already made', 0), S('port', 'Unused exemption from a late spouse', 'no', [['no', 'None'], ['yes', 'Yes, add another $15 million (portability)']])],
  compute(v, F) {
    const taxable = Math.max(v.est - v.debts - v.char - v.spouse, 0), base = taxable + v.gifts, ex = 15000000 * (v.port === 'yes' ? 2 : 1), over = Math.max(base - ex, 0), tax = over * 0.40;
    return { raw: { taxable, tax }, main: { label: tax > 0 ? 'Estimated federal estate tax' : 'No federal estate tax due', value: F.money(tax, 0), sub: `Exemption ${F.money(ex, 0)} · taxable estate ${F.money(taxable, 0)}` }, stats: [['Taxable estate', F.money(taxable, 0)], ['Plus prior gifts', F.money(v.gifts, 0)], ['Amount over exemption', F.money(over, 0)], ['Tax rate on excess', '40%'], ['Left to heirs', F.money(taxable - tax, 0)]], note: 'Federal only. Some states have their own estate or inheritance tax with much lower exemptions. This is a simplified estimate, so please consult an estate attorney.' };
  },
  how: ['Enter the total value of everything owned at death.', 'Subtract debts, charitable gifts and amounts left to a spouse.', 'Add prior taxable gifts and portability if it applies. See the tax on the amount above the exemption.'],
  formula: 'Taxable estate = gross estate − debts − charity − spouse\nTax = 40% × (taxable estate + prior gifts − exemption)',
  faq: [['What is the 2026 estate tax exemption?', '$15 million per person, or $30 million for a married couple using portability.'], ['Do my heirs pay tax on an inheritance?', 'The federal estate tax is paid by the estate. Heirs generally do not pay federal income tax on what they inherit, but a few states have inheritance taxes.'], ['What is portability?', 'A surviving spouse can use the deceased spouse\'s unused exemption if an estate tax return was filed.']],
  related: ['income-tax-calculator', 'marriage-tax-calculator', 'retirement-calculator', 'present-value-calculator'],
});

const SALESTAX = tx({
  slug: 'sales-tax-calculator', name: 'Sales Tax Calculator', short: 'Add or remove sales tax',
  title: 'Sales Tax Calculator: Add or Remove Sales Tax | Easytoolkit',
  desc: 'Calculate price with sales tax, or find the pre-tax price from a total. Works for any tax rate.',
  keywords: ['sales tax calculator', 'reverse sales tax calculator', 'calculate sales tax', 'price with tax', 'tax inclusive price'],
  h1: 'Sales Tax Calculator', intro: 'Add sales tax to a price, or work backwards from a total to find the pre-tax price and the tax inside it.',
  fields: [S('mode', 'I know the', 'pre', [['pre', 'Price before tax'], ['post', 'Total including tax']]), M('amt', 'Amount', 100), P('rate', 'Sales tax rate', 8.25, { max: 50, step: 0.01 }), I('qty', 'Quantity', 1, { min: 1, max: 100000 })],
  compute(v, F) {
    const rate = v.rate / 100; let pre, tot; if (v.mode === 'pre') { pre = v.amt * v.qty; tot = pre * (1 + rate); } else { tot = v.amt * v.qty; pre = tot / (1 + rate); }
    return { raw: { pre, tot }, main: { label: v.mode === 'pre' ? 'Total with tax' : 'Price before tax', value: F.money(v.mode === 'pre' ? tot : pre), sub: `Sales tax ${F.money(tot - pre)}` }, stats: [['Price before tax', F.money(pre)], ['Sales tax', F.money(tot - pre)], ['Total with tax', F.money(tot)], ['Tax rate', F.pct(v.rate, 3)]], chart: { type: 'donut', center: F.money(tot, 0), centerSub: 'total', parts: [['Price', pre], ['Tax', tot - pre]] } };
  },
  how: ['Choose whether you know the price before tax or the total.', 'Enter the amount, the sales tax rate and the quantity.', 'Read the total, the pre-tax price and the tax.'],
  formula: 'Total = price × (1 + tax rate)\nPrice before tax = total ÷ (1 + tax rate)',
  faq: [['How do I find the price before tax?', 'Divide the total by 1 plus the tax rate. For a total of $108.25 at 8.25%: 108.25 ÷ 1.0825 = $100.'], ['What is my sales tax rate?', 'It is the state rate plus any county and city rates. Check your state revenue department or your receipt.'], ['Is sales tax the same as VAT?', 'No. Sales tax is charged once at the final sale. VAT is charged at every stage and reclaimed by businesses.']],
  related: ['vat-calculator', 'discount-calculator', 'percent-off-calculator', 'income-tax-calculator'],
});

const VAT = tx({
  slug: 'vat-calculator', name: 'VAT Calculator', short: 'Add or remove VAT or GST',
  title: 'VAT Calculator: Add or Remove VAT & GST (UK, EU, India, UAE, Saudi) | Easytoolkit',
  desc: 'Add VAT or GST to a price, or remove it from a total. Ready-made rates for UK, EU countries, India, Saudi Arabia and UAE.',
  keywords: ['VAT calculator', 'GST calculator', 'add VAT', 'remove VAT', 'UK VAT calculator 20%', 'Saudi VAT 15%', 'UAE VAT 5%'],
  h1: 'VAT Calculator', intro: 'Add VAT or GST to a net price, or take it out of a gross price. Choose a country preset or enter any rate.',
  fields: [S('mode', 'I want to', 'add', [['add', 'Add VAT to a net price'], ['remove', 'Remove VAT from a gross price']]), M('amt', 'Amount', 1000), S('preset', 'Rate', '20', [['20', 'UK 20%'], ['5', 'UK reduced 5%'], ['15', 'Saudi Arabia 15%'], ['5.0', 'UAE 5%'], ['18', 'India GST 18%'], ['12', 'India GST 12%'], ['5.1', 'India GST 5%'], ['19', 'Germany 19%'], ['20.1', 'France 20%'], ['21', 'Spain / Netherlands 21%'], ['22', 'Italy 22%'], ['23', 'Ireland / Poland 23%'], ['10', 'Australia GST 10%'], ['5.2', 'Canada GST 5%'], ['custom', 'Custom']]), P('rate', 'Custom rate', 20, { max: 100, step: 0.01, show: v => v.preset === 'custom' })],
  compute(v, F) {
    const rate = (v.preset === 'custom' ? v.rate : parseFloat(v.preset)) / 100; let net, gross; if (v.mode === 'add') { net = v.amt; gross = net * (1 + rate); } else { gross = v.amt; net = gross / (1 + rate); }
    return { raw: { net, gross }, main: { label: v.mode === 'add' ? 'Price including VAT' : 'Price excluding VAT', value: F.money(v.mode === 'add' ? gross : net), sub: `VAT ${F.money(gross - net)} at ${F.pct(rate * 100, 2)}` }, stats: [['Net (excluding VAT)', F.money(net)], ['VAT amount', F.money(gross - net)], ['Gross (including VAT)', F.money(gross)], ['VAT share of gross', F.pct((gross - net) / gross * 100, 2)]], chart: { type: 'donut', center: F.money(gross, 0), centerSub: 'gross', parts: [['Net price', net], ['VAT', gross - net]] }, note: 'Set the currency at the top to match your country.' };
  },
  how: ['Choose to add VAT or remove it.', 'Enter the amount and pick your country rate, or enter a custom rate.', 'Read the net, VAT and gross amounts.'],
  formula: 'Gross = net × (1 + VAT rate)\nNet = gross ÷ (1 + VAT rate)\nVAT = gross − net',
  faq: [['How do I calculate VAT from a gross price?', 'Divide the gross price by 1 plus the VAT rate to get the net price. For 20% VAT: gross ÷ 1.2.'], ['Why is it not just 20% off?', 'Because VAT is added to the net price. Removing 20% from the gross leaves too little.'], ['What is the difference between VAT and GST?', 'They are the same idea under different names. Both tax value added at each stage of supply.']],
  related: ['sales-tax-calculator', 'discount-calculator', 'margin-calculator', 'currency-calculator'],
});

const COMMISSION = tx({
  slug: 'commission-calculator', name: 'Commission Calculator', short: 'Flat or tiered sales commission',
  title: 'Commission Calculator: Flat & Tiered Sales Commission | Easytoolkit',
  desc: 'Calculate sales commission with a flat rate or a higher rate above a quota, plus base salary. Also find the sales needed for a target income.',
  keywords: ['commission calculator', 'sales commission calculator', 'tiered commission calculator', 'real estate commission calculator', 'commission rate'],
  h1: 'Commission Calculator', intro: 'Work out what a sale earns you. Use one flat rate, or add a higher rate once you pass a quota. Add your base pay and see the total.',
  fields: [M('sales', 'Total sales', 120000), P('rate', 'Commission rate', 5, { max: 100, step: 0.05, half: true }), M('quota', 'Quota (optional)', 100000, { half: true }), P('rate2', 'Rate above quota', 8, { max: 100, step: 0.05 }), M('base', 'Base pay for the period', 2000), M('target', 'Target total pay', 10000)],
  compute(v, F) {
    const q = v.quota > 0 ? Math.min(v.sales, v.quota) : v.sales, over = v.quota > 0 ? Math.max(v.sales - v.quota, 0) : 0, c = q * v.rate / 100 + over * v.rate2 / 100, tot = c + v.base;
    let need; const need0 = (v.target - v.base); if (need0 <= 0) need = 0; else if (v.quota > 0 && need0 > v.quota * v.rate / 100) need = v.quota + (need0 - v.quota * v.rate / 100) / (v.rate2 / 100); else need = need0 / (v.rate / 100);
    return { raw: { c, tot, need }, main: { label: 'Commission earned', value: F.money(c), sub: `Total pay ${F.money(tot)} with base` }, stats: [['Commission on first tier', F.money(q * v.rate / 100)], ['Commission above quota', F.money(over * v.rate2 / 100)], ['Effective commission rate', F.pct(c / Math.max(v.sales, 1) * 100, 2)], ['Sales needed for target pay', isFinite(need) ? F.money(need, 0) : '—']], chart: { type: 'donut', center: F.money(tot, 0), centerSub: 'total pay', parts: [['Base pay', v.base], ['Tier 1 commission', q * v.rate / 100], ['Above-quota commission', over * v.rate2 / 100]] } };
  },
  how: ['Enter your total sales and your commission rate.', 'If you earn a higher rate above a quota, enter the quota and the higher rate.', 'Add base pay and a target to see the sales you need.'],
  formula: 'Commission = sales up to quota × rate + sales above quota × higher rate',
  faq: [['What is a typical commission rate?', 'It varies: retail 1% to 5%, software sales 5% to 15%, real estate around 2.5% to 3% per side.'], ['What is a tiered commission?', 'A structure where the rate increases as you sell more, rewarding top performance.'], ['Is commission taxed differently?', 'Commission is ordinary income but often withheld at a flat supplemental rate. Your final tax is figured on your tax return.']],
  related: ['salary-calculator', 'margin-calculator', 'take-home-paycheck-calculator', 'discount-calculator'],
});

const BUDGET = tx({
  slug: 'budget-calculator', name: 'Budget Calculator', short: 'Monthly budget with the 50/30/20 rule',
  title: 'Budget Calculator: Monthly Budget Planner & 50/30/20 Rule | Easytoolkit',
  desc: 'Plan your monthly budget. Enter income and expenses to see what is left and compare with the 50/30/20 rule.',
  keywords: ['budget calculator', 'monthly budget planner', '50/30/20 budget calculator', 'household budget calculator', 'income and expenses'],
  h1: 'Budget Calculator', intro: 'Enter your monthly income and spending to see where your money goes, how much is left and how your budget compares with the popular 50/30/20 rule.',
  fields: [M('inc', 'Monthly take-home income', 4500, { min: 1 }), M('house', 'Housing (rent or mortgage, utilities)', 1500, { half: true }), M('food', 'Groceries', 500, { half: true }), M('trans', 'Transport', 350, { half: true }), M('ins', 'Insurance and health', 250, { half: true }), M('debt', 'Debt payments', 300, { half: true }), M('fun', 'Entertainment and dining out', 400, { half: true }), M('shop', 'Shopping and subscriptions', 250, { half: true }), M('other', 'Other', 150, { half: true }), M('save', 'Savings and investing', 400)],
  compute(v, F) {
    const needs = v.house + v.food + v.trans + v.ins + v.debt * 0 + 0, wants = v.fun + v.shop, sav = v.save + v.debt, spent = v.house + v.food + v.trans + v.ins + v.debt + v.fun + v.shop + v.other + v.save, left = v.inc - spent;
    const needsAll = v.house + v.food + v.trans + v.ins + v.other, wantsAll = v.fun + v.shop, savAll = v.save + v.debt, pc = x => x / v.inc * 100;
    return { raw: { left, needsAll, wantsAll, savAll }, main: { label: left >= 0 ? 'Left over each month' : 'Over budget by', value: F.money(Math.abs(left)), sub: `${F.pct(pc(spent), 0)} of income is planned` }, stats: [['Needs (target 50%)', `${F.money(needsAll, 0)} · ${F.pct(pc(needsAll), 0)}`], ['Wants (target 30%)', `${F.money(wantsAll, 0)} · ${F.pct(pc(wantsAll), 0)}`], ['Savings and debt (target 20%)', `${F.money(savAll, 0)} · ${F.pct(pc(savAll), 0)}`], ['Savings rate', F.pct(pc(v.save), 1)], ['Yearly savings', F.money(v.save * 12, 0)]], chart: { type: 'donut', center: F.money(v.inc, 0), centerSub: 'income', parts: [['Housing', v.house], ['Groceries', v.food], ['Transport', v.trans], ['Insurance', v.ins], ['Debt', v.debt], ['Fun and shopping', wantsAll], ['Savings', v.save], ['Other', v.other], ['Left over', Math.max(left, 0)]] }, note: left < 0 ? 'You plan to spend more than you earn. Reduce wants first, then look at housing and transport.' : null };
  },
  how: ['Enter your monthly take-home pay.', 'Fill in each spending category and what you save.', 'Compare the shares against the 50/30/20 rule: 50% needs, 30% wants, 20% savings and debt.'],
  formula: 'Left over = income − all expenses − savings\n50/30/20: needs 50%, wants 30%, savings and debt payoff 20% of take-home pay',
  faq: [['What is the 50/30/20 rule?', 'Spend 50% of take-home pay on needs, 30% on wants and put 20% toward savings and debt repayment.'], ['What if my needs are more than 50%?', 'In high-cost areas that is common. Aim to trim wants and raise income.'], ['How much should I save?', 'Many advisors suggest at least 15% to 20% of income, plus an emergency fund of 3 to 6 months of expenses.']],
  related: ['rent-calculator', 'take-home-paycheck-calculator', 'savings-calculator', 'debt-payoff-calculator'],
});

const MARGIN = bz({
  slug: 'margin-calculator', name: 'Margin Calculator', short: 'Gross margin and markup',
  title: 'Margin Calculator: Gross Margin, Markup & Selling Price | Easytoolkit',
  desc: 'Calculate gross margin and markup from cost and price, or find the price you need for a target margin.',
  keywords: ['margin calculator', 'gross margin calculator', 'markup calculator', 'profit margin calculator', 'selling price from margin'],
  h1: 'Margin Calculator', intro: 'Margin and markup are not the same. Enter any two of cost, price and margin and get the rest, plus the markup and profit.',
  fields: [S('mode', 'I know', 'cp', [['cp', 'Cost and selling price'], ['cm', 'Cost and margin %'], ['pm', 'Selling price and margin %']]), M('cost', 'Cost', 60, { show: v => v.mode !== 'pm' }), M('price', 'Selling price', 100, { show: v => v.mode !== 'cm' }), P('m', 'Gross margin %', 40, { max: 99.99, step: 0.1, show: v => v.mode !== 'cp' })],
  compute(v, F) {
    let cost, price; if (v.mode === 'cp') { cost = v.cost; price = v.price; } else if (v.mode === 'cm') { cost = v.cost; price = cost / (1 - v.m / 100); } else { price = v.price; cost = price * (1 - v.m / 100); }
    if (price <= 0) return { error: 'The selling price must be above zero.' }; const profit = price - cost, margin = profit / price * 100, markup = cost > 0 ? profit / cost * 100 : Infinity;
    return { raw: { cost, price, margin, markup }, main: { label: 'Gross margin', value: F.pct(margin, 2), sub: `Markup ${isFinite(markup) ? F.pct(markup, 2) : '—'}` }, stats: [['Cost', F.money(cost)], ['Selling price', F.money(price)], ['Gross profit', F.money(profit)], ['Markup', isFinite(markup) ? F.pct(markup, 2) : '—']], chart: { type: 'donut', center: F.pct(margin, 0), centerSub: 'margin', parts: [['Cost', cost], ['Profit', Math.max(profit, 0)]] } };
  },
  how: ['Choose which two numbers you know.', 'Enter cost and price, or cost and margin, or price and margin.', 'Read the margin, markup, profit and the missing number.'],
  formula: 'Margin = (price − cost) ÷ price\nMarkup = (price − cost) ÷ cost\nPrice = cost ÷ (1 − margin)',
  faq: [['What is the difference between margin and markup?', 'Margin is profit as a share of the price. Markup is profit as a share of the cost. A 50% markup equals a 33.3% margin.'], ['What is a good gross margin?', 'It varies by industry: retail often 25% to 50%, software 70% to 90%.'], ['How do I price for a target margin?', 'Divide the cost by 1 minus the margin. For a 40% margin on a $60 cost: 60 ÷ 0.6 = $100.']],
  related: ['discount-calculator', 'commission-calculator', 'vat-calculator', 'roi-calculator'],
});

const DISCOUNT = bz({
  slug: 'discount-calculator', name: 'Discount Calculator', short: 'Sale price with stacked discounts and tax',
  title: 'Discount Calculator: Sale Price, Savings & Stacked Discounts | Easytoolkit',
  desc: 'Calculate the sale price after one or two discounts, a coupon and sales tax. See exactly how much you save.',
  keywords: ['discount calculator', 'sale price calculator', 'stacked discount calculator', 'coupon calculator', 'how much will I save'],
  h1: 'Discount Calculator', intro: 'Work out the real price after a sale. Stack a second discount, add a coupon and sales tax, and see the final price and total savings.',
  fields: [M('price', 'Original price', 120, { min: 0 }), P('d1', 'Discount', 25, { half: true, max: 100 }), P('d2', 'Extra discount (stacked)', 10, { half: true, max: 100 }), M('coupon', 'Coupon amount off', 5), P('tax', 'Sales tax', 0, { max: 30, step: 0.01 })],
  compute(v, F) {
    const a = v.price * (1 - v.d1 / 100), b = a * (1 - v.d2 / 100), c = Math.max(b - v.coupon, 0), tot = c * (1 + v.tax / 100), save = v.price - c;
    return { raw: { c, tot }, main: { label: 'You pay', value: F.money(tot), sub: `You save ${F.money(save)} (${F.pct(save / Math.max(v.price, 0.01) * 100, 1)})` }, stats: [['After first discount', F.money(a)], ['After second discount', F.money(b)], ['After coupon', F.money(c)], ['Sales tax', F.money(tot - c)], ['Total savings', F.money(save)], ['Combined discount', F.pct(save / Math.max(v.price, 0.01) * 100, 2)]], chart: { type: 'donut', center: F.money(tot, 0), centerSub: 'you pay', parts: [['You pay (before tax)', c], ['Tax', tot - c], ['You save', save]] }, note: v.d2 > 0 ? `A ${v.d1}% discount followed by ${v.d2}% is ${F.pct((1 - (1 - v.d1 / 100) * (1 - v.d2 / 100)) * 100, 2)} off in total, not ${v.d1 + v.d2}%.` : null };
  },
  how: ['Enter the original price and the discount percent.', 'Add a second discount, a coupon and the sales tax if they apply.', 'Read the final price and your savings.'],
  formula: 'Sale price = original × (1 − discount%)\nTwo discounts: original × (1 − d₁) × (1 − d₂)',
  faq: [['Do two discounts add up?', 'No. The second discount applies to the already reduced price, so 20% then 10% is 28% off, not 30%.'], ['How do I calculate a percent discount?', 'Multiply the price by the discount percent and subtract. 25% off $120 is $120 − $30 = $90.'], ['Is tax calculated before or after discount?', 'Normally after. Sales tax applies to the discounted price.']],
  related: ['percent-off-calculator', 'sales-tax-calculator', 'margin-calculator', 'vat-calculator'],
});

const PERCENTOFF = bz({
  slug: 'percent-off-calculator', name: 'Percent Off Calculator', short: 'Sale price, original price or % off',
  title: 'Percent Off Calculator: Find Sale Price, Original Price or % Off | Easytoolkit',
  desc: 'Calculate the price after a percent off, the original price before a sale, or the percent off between two prices.',
  keywords: ['percent off calculator', '% off calculator', 'percentage discount calculator', 'original price before discount', 'what percent off'],
  h1: 'Percent Off Calculator', intro: 'Three questions in one: what is the sale price, what was the original price, and what percent off is a deal?',
  fields: [S('mode', 'I want to find', 'sale', [['sale', 'Sale price (price and % off known)'], ['orig', 'Original price (sale price and % off known)'], ['pct', 'Percent off (original and sale price known)']]), M('orig', 'Original price', 80, { show: v => v.mode !== 'orig' }), M('sale', 'Sale price', 60, { show: v => v.mode !== 'sale' }), P('p', 'Percent off', 25, { max: 99.99, step: 0.1, show: v => v.mode !== 'pct' })],
  compute(v, F) {
    let o, s, p; if (v.mode === 'sale') { o = v.orig; p = v.p; s = o * (1 - p / 100); } else if (v.mode === 'orig') { s = v.sale; p = v.p; o = s / (1 - p / 100); } else { o = v.orig; s = v.sale; if (o <= 0) return { error: 'Original price must be above zero.' }; p = (1 - s / o) * 100; }
    const rows = [10, 15, 20, 25, 30, 40, 50, 60, 70].map(x => [x + '% off', F.money(o * (1 - x / 100)), F.money(o * x / 100)]);
    return { raw: { o, s, p }, main: v.mode === 'sale' ? { label: 'Sale price', value: F.money(s), sub: `You save ${F.money(o - s)}` } : v.mode === 'orig' ? { label: 'Original price', value: F.money(o), sub: `You save ${F.money(o - s)}` } : { label: 'Percent off', value: F.pct(p, 2), sub: `You save ${F.money(o - s)}` }, stats: [['Original price', F.money(o)], ['Sale price', F.money(s)], ['You save', F.money(o - s)], ['Percent off', F.pct(p, 2)]], tables: [{ title: `Common discounts on ${F.money(o)}`, cols: ['Discount', 'Sale price', 'You save'], rows }] };
  },
  how: ['Choose what you want to find.', 'Enter the two numbers you know.', 'Read the answer and the table of other common discounts.'],
  formula: 'Sale price = original × (1 − percent off)\nOriginal = sale price ÷ (1 − percent off)\nPercent off = (1 − sale ÷ original) × 100',
  faq: [['How do I calculate 30% off?', 'Multiply the price by 0.70. For $80: 80 × 0.70 = $56.'], ['How do I find the original price?', 'Divide the sale price by 1 minus the percent off. If $60 is 25% off, the original was 60 ÷ 0.75 = $80.'], ['How do I find the percent off?', 'Divide the sale price by the original, subtract from 1, and multiply by 100.']],
  related: ['discount-calculator', 'margin-calculator', 'sales-tax-calculator', 'commission-calculator'],
});

const DEPREC = bz({
  slug: 'depreciation-calculator', name: 'Depreciation Calculator', short: 'Straight-line, declining balance and SYD',
  title: 'Depreciation Calculator: Straight-Line, Double Declining & SYD | Easytoolkit',
  desc: 'Calculate asset depreciation by straight-line, declining balance, double declining or sum-of-the-years-digits, with a full schedule.',
  keywords: ['depreciation calculator', 'straight line depreciation calculator', 'double declining balance calculator', 'sum of years digits', 'asset depreciation schedule'],
  h1: 'Depreciation Calculator', intro: 'Spread the cost of an asset over its useful life. Choose a method and get the yearly depreciation, accumulated depreciation and book value.',
  fields: [M('cost', 'Asset cost', 50000, { min: 1 }), M('salv', 'Salvage value', 5000), I('life', 'Useful life (years)', 8, { min: 1, max: 60 }), S('method', 'Method', 'sl', [['sl', 'Straight-line'], ['db', 'Declining balance (150%)'], ['ddb', 'Double declining balance'], ['syd', 'Sum of the years\' digits']])],
  compute(v, F) {
    if (v.salv >= v.cost) return { error: 'Salvage value must be lower than the cost.' }; const L = v.life, base = v.cost - v.salv, rows = [], accs = [], dep1 = []; let book = v.cost, acc = 0; const f = v.method === 'ddb' ? 2 : 1.5;
    for (let y = 1; y <= L; y++) { let d; if (v.method === 'sl') d = base / L; else if (v.method === 'syd') d = base * (L - y + 1) / (L * (L + 1) / 2); else { d = book * f / L; if (book - d < v.salv) d = book - v.salv; if (y === L) d = book - v.salv; } d = Math.max(d, 0); acc += d; book -= d; accs.push(acc); dep1.push(d); rows.push([y, F.money(d), F.money(acc), F.money(book)]); }
    const first = dep1[0];
    return { raw: { rows, first }, main: { label: 'First-year depreciation', value: rows[0][1], sub: `Book value after year 1: ${rows[0][3]}` }, stats: [['Depreciable amount', F.money(base)], ['Salvage value', F.money(v.salv)], ['Total depreciation', F.money(acc)], ['Final book value', F.money(book)]], chart: { type: 'line', label: 'Book value over time', xLabel: 'years', series: [{ name: 'Book value', area: true, pts: [[0, v.cost], ...accs.map((a, i) => [i + 1, v.cost - a])] }] }, tables: [{ title: 'Depreciation schedule', cols: ['Year', 'Depreciation', 'Accumulated', 'Book value'], rows }] };
  },
  how: ['Enter the asset cost, its salvage value and useful life.', 'Choose a depreciation method.', 'Read the yearly schedule and book value.'],
  formula: 'Straight-line = (cost − salvage) ÷ life\nDouble declining = book value × 2 ÷ life\nSYD = (cost − salvage) × remaining life ÷ sum of years digits',
  faq: [['Which method is best?', 'Straight-line is simplest. Accelerated methods (declining balance, SYD) take more depreciation early, which suits assets that lose value fast.'], ['What is salvage value?', 'The estimated value of the asset at the end of its useful life.'], ['Is this the same as tax depreciation?', 'Not exactly. Tax rules such as MACRS and Section 179 differ. Check with your accountant.']],
  related: ['lease-calculator', 'margin-calculator', 'roi-calculator', 'present-value-calculator'],
});

window.ETK_CALCS=[BUDGET,COMMISSION,DEPREC,DISCOUNT,ESTATE,INCTAX,MARGIN,MARRIAGE,PAYCHECK,PERCENTOFF,SALARY,SALESTAX,VAT];
})();
