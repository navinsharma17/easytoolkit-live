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




const tOpts = [[30, '30 years'], [25, '25 years'], [20, '20 years'], [15, '15 years'], [10, '10 years']];

const REFI = {
  slug: 'refinance-calculator', name: 'Refinance Calculator', group: 'Mortgage & real estate', short: 'Monthly savings and break-even point',
  title: 'Refinance Calculator: Is Refinancing Worth It? Break-Even & Savings | Easytoolkit',
  desc: 'Compare your current mortgage with a new one. See monthly savings, break-even time and lifetime interest. Free refinance calculator.',
  keywords: ['refinance calculator', 'mortgage refinance calculator', 'refinance break even calculator', 'should I refinance', 'refinance savings calculator'],
  h1: 'Refinance Calculator', intro: 'Find out whether refinancing saves you money. Compare your current loan with a new rate and term, include closing costs, and see exactly when you break even.',
  fields: [M('bal', 'Current loan balance', 300000, { min: 1 }), P('r0', 'Current interest rate', 7.25, { max: 30, step: 0.05, half: true }), I('left', 'Years left', 27, { min: 1, max: 50, half: true, unit: 'yrs' }),
    P('r1', 'New interest rate', 6.0, { max: 30, step: 0.05, half: true }), yrs('t1', 'New term', 30, { half: true }),
    M('cost', 'Closing costs', 5000), S('roll', 'Pay closing costs', 'cash', [['cash', 'Out of pocket'], ['roll', 'Roll into the new loan']])],
  compute(v, F) {
    const n0 = v.left * 12, p0 = pmt(v.bal, v.r0 / 1200, n0), a0 = amortize(v.bal, v.r0 / 1200, n0);
    const L1 = v.roll === 'roll' ? v.bal + v.cost : v.bal, n1 = v.t1 * 12, p1 = pmt(L1, v.r1 / 1200, n1), a1 = amortize(L1, v.r1 / 1200, n1);
    const save = p0 - p1, upfront = v.roll === 'roll' ? 0 : v.cost, be = save > 0 ? (v.cost) / save : Infinity;
    const lifeDiff = (a0.totalInt) - (a1.totalInt + upfront);
    return { raw: { p0, p1, save, be, lifeDiff }, main: { label: save >= 0 ? 'Monthly savings' : 'Monthly payment increase', value: F.money(Math.abs(save)), sub: isFinite(be) ? `Break-even in ${F.ym(Math.ceil(be))}` : 'No monthly saving, so no break-even' },
      stats: [['Current payment', F.money(p0)], ['New payment', F.money(p1)], ['Interest, keep current loan', F.money(a0.totalInt)], ['Interest, new loan + costs', F.money(a1.totalInt + upfront)], [lifeDiff >= 0 ? 'Lifetime savings' : 'Lifetime extra cost', F.money(Math.abs(lifeDiff))], ['New loan amount', F.money(L1)]],
      note: n1 > n0 ? 'Your new term is longer than your remaining term. That lowers the payment but can raise total interest, which the lifetime figures include.' : null };
  },
  how: ['Enter your current balance, rate and the years left on your loan.', 'Enter the new rate and term from a lender quote, plus closing costs.', 'Check the break-even time. If you will keep the home longer than that, refinancing likely pays off.'],
  formula: 'Break-even months = closing costs ÷ monthly payment savings\nLifetime savings = interest on old loan − (interest on new loan + upfront costs)',
  faq: [['When does refinancing make sense?', 'When the new payment is meaningfully lower and you will stay in the home past the break-even point. A common rule of thumb is a rate drop of 0.75 to 1 point.'], ['Should I roll closing costs into the loan?', 'It saves cash today, but you pay interest on the costs for the whole term.'], ['Does a longer term cost more?', 'Usually. Restarting a 30-year clock lowers the payment but often increases total interest.']],
  related: ['mortgage-calculator', 'mortgage-payoff-calculator', 'mortgage-amortization-calculator', 'home-equity-loan-calculator'],
};

const FHA = {
  slug: 'fha-loan-calculator', name: 'FHA Loan Calculator', group: 'Mortgage & real estate', short: 'Payment with upfront and annual MIP',
  title: 'FHA Loan Calculator: Payment with MIP, Taxes & Insurance | Easytoolkit',
  desc: 'Estimate your FHA loan payment including the 1.75% upfront mortgage insurance premium and annual MIP. Free FHA calculator.',
  keywords: ['FHA loan calculator', 'FHA mortgage calculator', 'FHA MIP calculator', 'FHA payment calculator', '3.5% down payment calculator'],
  h1: 'FHA Loan Calculator', intro: 'FHA loans allow as little as 3.5% down. This calculator adds the upfront mortgage insurance premium (MIP), the yearly MIP, property tax and insurance to show your true monthly payment.',
  fields: [M('price', 'Home price', 300000, { min: 1 }), P('down', 'Down payment', 3.5, { min: 3.5, max: 100, step: 0.5, hint: 'FHA minimum is 3.5% with a 580+ credit score.' }), P('rate', 'Interest rate', 6.25, { max: 30, step: 0.05 }), S('term', 'Loan term', 30, tOpts),
    P('ufmip', 'Upfront MIP (financed)', 1.75, { half: true, max: 5, step: 0.05 }), P('mip', 'Annual MIP', 0.55, { half: true, max: 3, step: 0.05 }),
    P('tax', 'Property tax (yearly %)', 1.1, { half: true, max: 10 }), M('ins', 'Insurance (yearly)', 1400, { half: true })],
  compute(v, F) {
    const base = v.price * (1 - v.down / 100), up = base * v.ufmip / 100, L = base + up, r = v.rate / 1200, n = v.term * 12, pi = pmt(L, r, n), mip = base * v.mip / 1200, tax = v.price * v.tax / 1200, ins = v.ins / 12, total = pi + mip + tax + ins;
    const life = v.down >= 10 ? 132 : n; const a = amortize(L, r, n);
    return { raw: { total, pi, mip, L }, main: { label: 'Monthly payment', value: F.money(total), sub: `Principal & interest ${F.money(pi)}` },
      stats: [['Base loan', F.money(base)], ['Upfront MIP added to loan', F.money(up)], ['Total loan', F.money(L)], ['Monthly MIP', F.money(mip)], ['MIP lasts', v.down >= 10 ? '11 years (10%+ down)' : 'Life of the loan'], ['Total interest', F.money(a.totalInt)]],
      chart: { type: 'donut', center: F.money(total, 0), centerSub: 'per month', parts: [['Principal & interest', pi], ['Mortgage insurance (MIP)', mip], ['Property tax', tax], ['Insurance', ins]] }, tables: [sched(F, a)] };
  },
  how: ['Enter the home price and down payment (3.5% minimum).', 'Keep the standard MIP rates or enter the ones on your Loan Estimate.', 'Review the monthly total and how much of it is mortgage insurance.'],
  formula: 'Loan = price × (1 − down%) × (1 + upfront MIP%)\nMonthly MIP = base loan × annual MIP% ÷ 12',
  faq: [['What is MIP on an FHA loan?', 'Mortgage Insurance Premium protects the lender. It has an upfront part (1.75% of the loan, usually financed) and an annual part billed monthly.'], ['How long do I pay MIP?', 'With under 10% down, for the life of the loan. With 10% or more down, for 11 years.'], ['What are FHA loan limits?', 'They vary by county and change each year. Check HUD for your area.']],
  related: ['mortgage-calculator', 'va-mortgage-calculator', 'house-affordability-calculator', 'down-payment-calculator'],
};

const VA = {
  slug: 'va-mortgage-calculator', name: 'VA Mortgage Calculator', group: 'Mortgage & real estate', short: 'Payment with the VA funding fee',
  title: 'VA Mortgage Calculator: Payment with VA Funding Fee | Easytoolkit',
  desc: 'Calculate your VA home loan payment including the VA funding fee, property tax and insurance. Free VA mortgage calculator.',
  keywords: ['VA mortgage calculator', 'VA loan calculator', 'VA funding fee calculator', 'VA home loan payment'],
  h1: 'VA Mortgage Calculator', intro: 'VA loans need no down payment and no monthly mortgage insurance, but most borrowers pay a one-time funding fee. See your payment with the fee financed.',
  fields: [M('price', 'Home price', 350000, { min: 1 }), P('down', 'Down payment', 0, { max: 100, step: 0.5 }), S('use', 'VA loan use', 'first', [['first', 'First use'], ['again', 'Used before'], ['exempt', 'Exempt (disability)']]), P('rate', 'Interest rate', 6.25, { max: 30, step: 0.05 }), S('term', 'Loan term', 30, tOpts),
    P('tax', 'Property tax (yearly %)', 1.1, { half: true, max: 10 }), M('ins', 'Insurance (yearly)', 1400, { half: true })],
  compute(v, F) {
    const base = v.price * (1 - v.down / 100); let fee = 0;
    if (v.use !== 'exempt') fee = v.down >= 10 ? 1.25 : v.down >= 5 ? 1.5 : (v.use === 'first' ? 2.15 : 3.3);
    const feeAmt = base * fee / 100, L = base + feeAmt, r = v.rate / 1200, n = v.term * 12, pi = pmt(L, r, n), tax = v.price * v.tax / 1200, ins = v.ins / 12, total = pi + tax + ins, a = amortize(L, r, n);
    return { raw: { total, pi, fee, feeAmt }, main: { label: 'Monthly payment', value: F.money(total), sub: `Funding fee ${F.pct(fee)} = ${F.money(feeAmt)}` },
      stats: [['Base loan', F.money(base)], ['Total loan with fee', F.money(L)], ['Principal & interest', F.money(pi)], ['Total interest', F.money(a.totalInt)]],
      chart: { type: 'donut', center: F.money(total, 0), centerSub: 'per month', parts: [['Principal & interest', pi], ['Property tax', tax], ['Insurance', ins]] }, tables: [sched(F, a)],
      note: 'Funding fee rates shown are the standard rates for purchase loans. Check the current VA table for your situation.' };
  },
  how: ['Enter the home price and any down payment.', 'Choose whether this is your first use of the VA benefit, or exempt.', 'See the payment with the funding fee financed into the loan.'],
  formula: 'Funding fee = base loan × fee%\nFee% = 2.15% (first use, <5% down), 1.5% (5–9.99%), 1.25% (10%+), 3.3% (repeat use, <5% down)',
  faq: [['Do VA loans have mortgage insurance?', 'No. Instead there is a one-time funding fee, which can be financed.'], ['Who is exempt from the funding fee?', 'Veterans receiving VA disability compensation, and certain surviving spouses, are exempt.'], ['Is a down payment required?', 'No, but a larger down payment lowers the fee and your payment.']],
  related: ['mortgage-calculator', 'fha-loan-calculator', 'house-affordability-calculator', 'refinance-calculator'],
};

const HEL = {
  slug: 'home-equity-loan-calculator', name: 'Home Equity Loan Calculator', group: 'Mortgage & real estate', short: 'How much you can borrow and the payment',
  title: 'Home Equity Loan Calculator: Borrowing Limit & Payment | Easytoolkit',
  desc: 'Find out how much home equity you can borrow and what the fixed monthly payment would be. Free home equity loan calculator.',
  keywords: ['home equity loan calculator', 'how much equity can I borrow', 'second mortgage calculator', 'CLTV calculator'],
  h1: 'Home Equity Loan Calculator', intro: 'Lenders usually let you borrow up to 80% to 85% of your home value minus what you still owe. See your limit and the fixed payment on the amount you want.',
  fields: [M('value', 'Home value', 450000, { min: 1 }), M('owed', 'Mortgage balance', 260000), P('cltv', 'Max combined loan-to-value', 85, { max: 100 }), M('want', 'Amount you want to borrow', 50000), P('rate', 'Interest rate', 8.25, { max: 30, step: 0.05, half: true }), yrs('term', 'Term', 15, { half: true })],
  compute(v, F) {
    const eq = v.value - v.owed, max = Math.max(v.value * v.cltv / 100 - v.owed, 0), amt = Math.min(v.want, v.want), r = v.rate / 1200, n = v.term * 12, p = pmt(amt, r, n), a = amortize(amt, r, n), cl = (v.owed + amt) / v.value * 100;
    return { raw: { max, p, cl }, main: { label: 'Monthly payment', value: F.money(p), sub: `Fixed for ${v.term} years` },
      stats: [['Equity today', F.money(eq)], ['Maximum you can borrow', F.money(max)], ['Combined LTV after loan', F.pct(cl, 1)], ['Total interest', F.money(a.totalInt)]],
      note: v.want > max ? `You asked for more than the usual maximum of ${F.money(max)}. A lender is unlikely to approve this amount.` : null, tables: [sched(F, a)] };
  },
  how: ['Enter your home value and what you still owe.', 'Set your lender\'s maximum combined loan-to-value, commonly 80% to 85%.', 'Enter the amount, rate and term to see the fixed payment.'],
  formula: 'Maximum loan = home value × max CLTV − mortgage balance\nPayment = loan × r ÷ (1 − (1 + r)⁻ⁿ)',
  faq: [['What is CLTV?', 'Combined loan-to-value is all loans on the home divided by its value.'], ['Home equity loan vs HELOC?', 'A home equity loan pays a lump sum at a fixed rate. A HELOC is a credit line, usually with a variable rate.'], ['What happens if I do not pay?', 'The home secures the loan, so missed payments can lead to foreclosure.']],
  related: ['heloc-calculator', 'mortgage-calculator', 'refinance-calculator', 'personal-loan-calculator'],
};

const HELOC = {
  slug: 'heloc-calculator', name: 'HELOC Calculator', group: 'Mortgage & real estate', short: 'Interest-only draw and repayment payments',
  title: 'HELOC Calculator: Credit Limit & Payments | Easytoolkit',
  desc: 'Estimate your HELOC borrowing limit, interest-only payment during the draw period, and the repayment payment afterward. Free.',
  keywords: ['HELOC calculator', 'home equity line of credit calculator', 'HELOC payment calculator', 'HELOC interest only payment'],
  h1: 'HELOC Calculator', intro: 'A HELOC has two phases: a draw period with interest-only payments, then a repayment period with principal and interest. See both payments and your credit limit.',
  fields: [M('value', 'Home value', 450000, { min: 1 }), M('owed', 'Mortgage balance', 260000), P('cltv', 'Max combined loan-to-value', 85, { max: 100 }), M('draw', 'Amount you borrow', 40000), P('rate', 'HELOC interest rate', 8.5, { max: 30, step: 0.05 }), I('dy', 'Draw period', 10, { unit: 'yrs', half: true, min: 1, max: 30 }), I('ry', 'Repayment period', 20, { unit: 'yrs', half: true, min: 1, max: 30 })],
  compute(v, F) {
    const limit = Math.max(v.value * v.cltv / 100 - v.owed, 0), r = v.rate / 1200, io = v.draw * r, rp = pmt(v.draw, r, v.ry * 12), a = amortize(v.draw, r, v.ry * 12), tot = io * v.dy * 12 + a.totalInt;
    return { raw: { limit, io, rp }, main: { label: 'Draw-period payment (interest only)', value: F.money(io), sub: `Then ${F.money(rp)}/month for ${v.ry} years` },
      stats: [['Estimated credit limit', F.money(limit)], ['Repayment payment', F.money(rp)], ['Total interest', F.money(tot)], ['Total cost', F.money(tot + v.draw)]],
      note: 'HELOC rates are usually variable, so your real payments can rise or fall. This estimate assumes the rate stays the same.' };
  },
  how: ['Enter your home value, mortgage balance and the lender\'s CLTV limit.', 'Enter the amount you plan to borrow and the rate.', 'Compare the interest-only payment with the later principal-and-interest payment.'],
  formula: 'Credit limit = home value × max CLTV − mortgage balance\nDraw payment = balance × annual rate ÷ 12',
  faq: [['Is HELOC interest tax deductible?', 'In the US, only when the money is used to buy, build or substantially improve the home that secures it. Check with a tax professional.'], ['Why does the payment jump later?', 'After the draw period you start repaying principal, so the payment rises.'], ['Are HELOC rates fixed?', 'Most are variable and tied to the prime rate.']],
  related: ['home-equity-loan-calculator', 'mortgage-calculator', 'refinance-calculator', 'credit-card-calculator'],
};

const RENT = {
  slug: 'rent-calculator', name: 'Rent Calculator', group: 'Mortgage & real estate', short: 'How much rent you can afford',
  title: 'Rent Calculator: How Much Rent Can I Afford? | Easytoolkit',
  desc: 'Find how much rent you can afford with the 30% rule, and see a simple 50/30/20 budget around it. Free rent affordability calculator.',
  keywords: ['rent calculator', 'how much rent can I afford', 'rent affordability calculator', '30 percent rule rent', 'rent to income ratio'],
  h1: 'Rent Calculator', intro: 'A common guideline is to spend about 30% of your gross income on rent. Enter your income to see a comfortable range and what is left for everything else.',
  fields: [M('income', 'Gross monthly income', 4500, { min: 1 }), M('debts', 'Monthly debt payments', 250), P('pct', 'Share of income for rent', 30, { max: 70, step: 1, slider: true, min: 10 }), M('util', 'Utilities and renter insurance', 150), M('net', 'Take-home pay (monthly, optional)', 3700)],
  compute(v, F) {
    const rent = v.income * v.pct / 100 - v.util, tot = rent + v.util, dti = (rent + v.util + v.debts) / v.income * 100, left = v.net - tot - v.debts;
    return { raw: { rent, dti }, main: { label: 'Rent you can afford', value: F.money(Math.max(rent, 0)), sub: `Total housing budget ${F.money(tot)}/month` },
      stats: [['Rent range (25%–35%)', `${F.money(v.income * .25 - v.util, 0)} – ${F.money(v.income * .35 - v.util, 0)}`], ['Housing + debt share of income', F.pct(dti, 1)], ['Left from take-home', F.money(left)], ['Yearly rent', F.money(Math.max(rent, 0) * 12)]],
      chart: v.net > 0 ? { type: 'donut', center: F.pct(tot / v.net * 100, 0), centerSub: 'of take-home', parts: [['Housing', tot], ['Debt payments', v.debts], ['Everything else', Math.max(left, 0)]] } : null };
  },
  how: ['Enter your gross monthly income and debt payments.', 'Pick the share of income you want to spend on housing. 30% is the usual rule.', 'Add your take-home pay to see what is left after housing and debts.'],
  formula: 'Affordable rent = gross monthly income × percent − utilities',
  faq: [['What is the 30% rule for rent?', 'Spend no more than about 30% of gross income on housing. Many landlords also ask for income of about 3× the rent.'], ['Is 30% too much?', 'In expensive cities it is common to pay more, but then savings and other goals take a hit.'], ['Should utilities count?', 'Yes. Include them in your housing budget so there are no surprises.']],
  related: ['rent-vs-buy-calculator', 'house-affordability-calculator', 'budget-calculator', 'debt-to-income-ratio-calculator'],
};

const RENTBUY = {
  slug: 'rent-vs-buy-calculator', name: 'Rent vs. Buy Calculator', group: 'Mortgage & real estate', short: 'Is it cheaper to rent or buy?',
  title: 'Rent vs Buy Calculator: Should I Rent or Buy a Home? | Easytoolkit',
  desc: 'Compare the true cost of renting versus buying over time, including appreciation, taxes, maintenance and investing your down payment.',
  keywords: ['rent vs buy calculator', 'should I rent or buy', 'buy or rent calculator', 'is it better to rent or buy'],
  h1: 'Rent vs. Buy Calculator', intro: 'Compare the full cost of owning against renting. We include mortgage, tax, upkeep, home price growth, selling costs and what your down payment could earn if invested instead.',
  fields: [M('price', 'Home price', 400000, { min: 1 }), P('down', 'Down payment', 20, { half: true, max: 100 }), P('rate', 'Mortgage rate', 6.5, { half: true, max: 30, step: 0.05 }), yrs('term', 'Loan term', 30, { half: true }), I('years', 'Years you will stay', 8, { half: true, min: 1, max: 30, unit: 'yrs' }),
    P('tax', 'Property tax (yearly)', 1.1, { half: true, max: 10 }), P('maint', 'Maintenance (yearly)', 1, { half: true, max: 10 }), M('ins', 'Home insurance (yearly)', 1500), P('appr', 'Home price growth (yearly)', 3, { half: true, max: 20, min: -20, softMin: true }), P('sell', 'Selling costs', 6, { half: true, max: 15 }),
    M('rent', 'Monthly rent today', 2200), P('rinc', 'Rent increase (yearly)', 3, { half: true, max: 20 }), P('inv', 'Return on invested savings', 5, { half: true, max: 20, min: -10, softMin: true })],
  compute(v, F) {
    const L = v.price * (1 - v.down / 100), dp = v.price - L, close = v.price * 0.02, r = v.rate / 1200, n = v.term * 12, a = amortize(L, r, n), pi = pmt(L, r, n), ir = v.inv / 100;
    const rows = [], nums = []; let buyOut = dp + close, rentOut = 0, breakYr = null, rent = v.rent;
    for (let y = 1; y <= v.years; y++) {
      const val = v.price * Math.pow(1 + v.appr / 100, y), prevVal = v.price * Math.pow(1 + v.appr / 100, y - 1);
      const yearCost = Math.min(y * 12, a.rows.length) > (y - 1) * 12 ? a.rows.slice((y - 1) * 12, y * 12).reduce((s, x) => s + x.pay, 0) : 0;
      buyOut += yearCost + val * v.tax / 100 + prevVal * v.maint / 100 + v.ins; rentOut += rent * 12; rent *= 1 + v.rinc / 100;
      const bal = a.rows[Math.min(y * 12, a.rows.length) - 1] ? a.rows[Math.min(y * 12, a.rows.length) - 1].bal : 0;
      const proceeds = val * (1 - v.sell / 100) - bal, opp = (dp + close) * (Math.pow(1 + ir, y) - 1);
      const buyNet = buyOut - proceeds + opp, rentNet = rentOut;
      nums.push([buyNet, rentNet]); rows.push([y, F.money(buyNet, 0), F.money(rentNet, 0), F.money(proceeds, 0)]); if (breakYr == null && buyNet <= rentNet) breakYr = y;
    }
    const [bn, rn] = nums[nums.length - 1];
    const diff = rn - bn;
    return { raw: { diff, breakYr, rows }, main: { label: diff > 0 ? `Buying is cheaper after ${v.years} years` : `Renting is cheaper after ${v.years} years`, value: F.money(Math.abs(diff), 0), sub: breakYr ? `Buying becomes cheaper in year ${breakYr}` : 'Buying does not beat renting within your time frame' },
      stats: [['Net cost of buying', F.money(bn, 0)], ['Net cost of renting', F.money(rn, 0)], ['Monthly mortgage (P&I)', F.money(pi)], ['Cash needed to buy', F.money(dp + close, 0)]],
      tables: [{ title: 'Net cost by year', cols: ['Year', 'Net cost of buying', 'Net cost of renting', 'Sale proceeds if sold'], rows }],
      note: 'Net cost of buying = everything you pay to own, minus what you get when you sell, plus the investment return you give up on your down payment and closing costs (2% assumed).' };
  },
  how: ['Enter the home price, down payment, mortgage rate and how long you expect to stay.', 'Enter today\'s rent and how fast you expect it to rise.', 'Compare the net cost of each choice and see the year buying breaks even.'],
  formula: 'Net cost of buying = payments + tax + upkeep + insurance + down payment + closing − (sale price − selling costs − loan balance) + lost investment return\nNet cost of renting = total rent paid',
  faq: [['How long should I stay for buying to win?', 'Often 5 to 7 years, because closing and selling costs are large. The break-even year in the result shows it for your numbers.'], ['Why include the down payment return?', 'If you rent, that money could be invested. Leaving it out makes buying look cheaper than it really is.'], ['What is not included?', 'Tax benefits, moving costs and the value of stability or flexibility. Add your own judgment.']],
  related: ['mortgage-calculator', 'rent-calculator', 'house-affordability-calculator', 'down-payment-calculator'],
};

const REALEST = {
  slug: 'real-estate-calculator', name: 'Real Estate Calculator', group: 'Mortgage & real estate', short: 'Cash to buy and net proceeds from selling',
  title: 'Real Estate Calculator: Cash Needed to Buy & Net Proceeds from Selling | Easytoolkit',
  desc: 'Estimate cash needed to buy a home including closing costs, or your net proceeds after agent fees and your mortgage payoff when selling.',
  keywords: ['real estate calculator', 'home sale proceeds calculator', 'closing costs calculator', 'net proceeds from selling a house', 'cash to close calculator'],
  h1: 'Real Estate Calculator', intro: 'Two quick answers in one tool. Buying: how much cash do you need on closing day? Selling: how much money do you walk away with after the agent fee, closing costs and your mortgage payoff?',
  fields: [S('mode', 'I want to', 'buy', [['buy', 'Buy a home'], ['sell', 'Sell a home']]), M('price', 'Home price', 400000, { min: 1 }),
    P('down', 'Down payment', 20, { max: 100, show: v => v.mode === 'buy' }), P('close', 'Closing costs', 3, { max: 15, step: 0.1, hint: 'Buyers typically pay 2% to 5%. Sellers 1% to 3% plus agent fees.' }), P('points', 'Discount points', 0, { max: 5, step: 0.25, show: v => v.mode === 'buy' }), M('move', 'Moving and setup costs', 3000, { show: v => v.mode === 'buy' }),
    P('agent', 'Agent commission (selling)', 5, { max: 10, step: 0.25, show: v => v.mode === 'sell' }), M('payoff', 'Mortgage payoff', 220000, { show: v => v.mode === 'sell' }), M('repairs', 'Repairs and staging', 2000, { show: v => v.mode === 'sell' })],
  compute(v, F) {
    if (v.mode === 'buy') { const dp = v.price * v.down / 100, loan = v.price - dp, cc = v.price * v.close / 100, pts = loan * v.points / 100, tot = dp + cc + pts + v.move; return { raw: { tot }, main: { label: 'Cash needed at closing', value: F.money(tot, 0), sub: `Loan amount ${F.money(loan, 0)}` }, stats: [['Down payment', F.money(dp, 0)], ['Closing costs', F.money(cc, 0)], ['Discount points', F.money(pts, 0)], ['Moving and setup', F.money(v.move, 0)]], chart: { type: 'donut', center: F.money(tot, 0), centerSub: 'upfront', parts: [['Down payment', dp], ['Closing costs', cc], ['Points', pts], ['Moving', v.move]] } }; }
    const ag = v.price * v.agent / 100, cc = v.price * v.close / 100, net = v.price - ag - cc - v.payoff - v.repairs;
    return { raw: { net }, main: { label: 'Estimated net proceeds', value: F.money(net, 0), sub: `${F.pct(net / v.price * 100, 1)} of the sale price` }, stats: [['Agent commission', F.money(ag, 0)], ['Closing costs', F.money(cc, 0)], ['Mortgage payoff', F.money(v.payoff, 0)], ['Repairs and staging', F.money(v.repairs, 0)]], chart: net > 0 ? { type: 'donut', center: F.money(v.price, 0), centerSub: 'sale price', parts: [['You keep', net], ['Agent', ag], ['Closing', cc], ['Mortgage', v.payoff], ['Repairs', v.repairs]] } : null, note: net < 0 ? 'Costs and payoff exceed the sale price, so you would need to bring cash to closing.' : null };
  },
  how: ['Choose whether you are buying or selling.', 'Enter the price and the cost percentages from your agent or lender.', 'Read the total cash needed, or the net money you keep after the sale.'],
  formula: 'Buying: down payment + closing costs + points + moving\nSelling: price − agent fee − closing costs − mortgage payoff − repairs',
  faq: [['How much are closing costs?', 'Buyers typically pay 2% to 5% of the price. Sellers pay agent commissions plus fees, often 6% to 9% in total.'], ['Can I negotiate agent fees?', 'Yes. Commissions are negotiable, and rules about how they are paid have been changing.'], ['What are discount points?', 'Upfront fees, each 1% of the loan, that lower your interest rate.']],
  related: ['mortgage-calculator', 'down-payment-calculator', 'rental-property-calculator', 'house-affordability-calculator'],
};

const RENTALP = {
  slug: 'rental-property-calculator', name: 'Rental Property Calculator', group: 'Mortgage & real estate', short: 'Cash flow, cap rate and cash-on-cash return',
  title: 'Rental Property Calculator: Cash Flow, Cap Rate & ROI | Easytoolkit',
  desc: 'Analyze a rental property: monthly cash flow, cap rate, cash-on-cash return and DSCR. Free rental property investment calculator.',
  keywords: ['rental property calculator', 'cash flow calculator', 'cap rate calculator', 'cash on cash return calculator', 'real estate investment calculator'],
  h1: 'Rental Property Calculator', intro: 'Decide if a rental deal works. Enter the price, financing, rent and costs to see your monthly cash flow, cap rate, cash-on-cash return and debt coverage.',
  fields: [M('price', 'Purchase price', 300000, { min: 1 }), P('down', 'Down payment', 25, { half: true, max: 100 }), P('rate', 'Mortgage rate', 7, { half: true, max: 30, step: 0.05 }), yrs('term', 'Loan term', 30, { half: true }), M('close', 'Closing and repair costs', 8000, { half: true }),
    M('rent', 'Monthly rent', 2400), P('vac', 'Vacancy', 6, { half: true, max: 100 }), P('mgmt', 'Property management', 8, { half: true, max: 30 }), P('tax', 'Property tax (yearly)', 1.2, { half: true, max: 10 }), M('ins', 'Insurance (yearly)', 1400, { half: true }), P('maint', 'Maintenance and repairs (of rent)', 8, { half: true, max: 50 }), M('other', 'Other monthly costs (HOA, utilities)', 0, { half: true })],
  compute(v, F) {
    const L = v.price * (1 - v.down / 100), pi = L > 0 ? pmt(L, v.rate / 1200, v.term * 12) : 0, gross = v.rent * 12, eff = gross * (1 - v.vac / 100), opex = eff * v.mgmt / 100 + v.price * v.tax / 100 + v.ins + gross * v.maint / 100 + v.other * 12, noi = eff - opex, cf = noi - pi * 12, cash = v.price * v.down / 100 + v.close;
    return { raw: { noi, cf, cap: noi / v.price * 100, coc: cf / cash * 100 }, main: { label: 'Monthly cash flow', value: F.money(cf / 12), sub: `${F.money(cf, 0)} per year` },
      stats: [['Cap rate', F.pct(noi / v.price * 100)], ['Cash-on-cash return', F.pct(cf / cash * 100)], ['Net operating income', F.money(noi, 0)], ['Cash invested', F.money(cash, 0)], ['Mortgage payment (P&I)', F.money(pi)], ['DSCR', pi > 0 ? F.num(noi / (pi * 12), 2) : '—'], ['Rent-to-price ratio', F.pct(v.rent / v.price * 100)]],
      chart: { type: 'donut', center: F.money(eff / 12, 0), centerSub: 'rent per month', parts: [['Mortgage', pi], ['Operating costs', opex / 12], ['Cash flow', Math.max(cf / 12, 0)]] }, note: cf < 0 ? 'Negative cash flow: you would pay out of pocket each month.' : null };
  },
  how: ['Enter the price, down payment and loan terms.', 'Enter expected rent, vacancy and the yearly costs of owning it.', 'Check cash flow, cap rate and cash-on-cash return against your target. Many investors look for a cap rate of 5% to 10%.'],
  formula: 'NOI = effective rent − operating costs (not mortgage)\nCap rate = NOI ÷ price\nCash-on-cash = (NOI − mortgage payments) ÷ cash invested\nDSCR = NOI ÷ annual mortgage payments',
  faq: [['What is a good cap rate?', 'It depends on market and risk. Many investors target 5% to 10%. Higher usually means higher risk.'], ['What is cash-on-cash return?', 'Yearly cash flow divided by the cash you put in. It shows the return on your own money.'], ['What is DSCR?', 'Debt service coverage ratio. Lenders usually want at least 1.2, meaning income covers the mortgage with 20% to spare.']],
  related: ['mortgage-calculator', 'real-estate-calculator', 'roi-calculator', 'investment-calculator'],
};

const UKMORT = {
  slug: 'uk-mortgage-calculator', inv: ['Mortgage (UK)'], name: 'UK Mortgage Calculator', group: 'Mortgage & real estate', short: 'Repayment, interest-only and stamp duty', cur: 'GBP',
  title: 'UK Mortgage Calculator with Stamp Duty (SDLT) | Easytoolkit',
  desc: 'Calculate UK mortgage repayments, interest-only payments and England stamp duty (SDLT) for standard, first-time and additional-home buyers.',
  keywords: ['UK mortgage calculator', 'stamp duty calculator', 'SDLT calculator', 'mortgage repayment calculator UK', 'first time buyer stamp duty'],
  h1: 'UK Mortgage Calculator', intro: 'Work out your monthly repayment, the interest-only alternative and the Stamp Duty Land Tax (SDLT) for England and Northern Ireland. Set the currency to GBP for £ amounts.',
  fields: [M('price', 'Property price', 300000, { min: 1 }), M('dep', 'Deposit', 45000), P('rate', 'Interest rate', 4.8, { max: 30, step: 0.05, half: true }), yrs('term', 'Term', 25, { half: true }), S('buyer', 'Buyer type', 'std', [['std', 'Home mover or standard'], ['ftb', 'First-time buyer'], ['add', 'Additional property or second home']])],
  compute(v, F) {
    const L = v.price - v.dep; if (L <= 0) return { error: 'Your deposit covers the full price.' }; const r = v.rate / 1200, n = v.term * 12, rep = pmt(L, r, n), io = L * r, a = amortize(L, r, n);
    const std = [[125000, 0], [250000, .02], [925000, .05], [1500000, .10], [Infinity, .12]], ftb = [[300000, 0], [500000, .05], [Infinity, 0]];
    let sd; if (v.buyer === 'ftb' && v.price <= 500000) sd = taxBrackets(v.price, [[300000, 0], [500000, .05], [Infinity, .05]]).tax; else { sd = taxBrackets(v.price, std).tax; if (v.buyer === 'add') sd += v.price * 0.05; }
    return { raw: { rep, io, sd }, main: { label: 'Monthly repayment', value: F.money(rep), sub: `Interest-only: ${F.money(io)}/month` },
      stats: [['Mortgage amount', F.money(L, 0)], ['Loan to value', F.pct(L / v.price * 100, 1)], ['Stamp duty (SDLT)', F.money(sd, 0)], ['Total interest', F.money(a.totalInt, 0)], ['Cash needed (deposit + SDLT)', F.money(v.dep + sd, 0)]],
      chart: { type: 'donut', center: F.money(L, 0), centerSub: 'borrowed', parts: [['Principal', L], ['Interest', a.totalInt]] }, tables: [sched(F, a)],
      note: 'SDLT shown follows England and Northern Ireland rates in force from 1 April 2025. Scotland (LBTT) and Wales (LTT) use different rates.' };
  },
  how: ['Enter the property price and your deposit.', 'Enter the rate and term. Choose your buyer type for stamp duty.', 'See the repayment, interest-only payment, and stamp duty to budget for.'],
  formula: 'Repayment = L × r ÷ (1 − (1 + r)⁻ⁿ)\nInterest-only = L × annual rate ÷ 12\nSDLT is charged in bands on the part of the price within each band',
  faq: [['What is the stamp duty for a first-time buyer?', 'In England from April 2025: nothing up to £300,000 and 5% on the part from £300,001 to £500,000. Above £500,000 the relief does not apply.'], ['Repayment or interest-only?', 'Repayment pays off the loan by the end of the term. Interest-only needs a separate plan to repay the full amount.'], ['Are fees included?', 'No. Add arrangement, valuation and legal fees to your budget.']],
  related: ['mortgage-calculator', 'canadian-mortgage-calculator', 'mortgage-amortization-calculator', 'refinance-calculator'],
};

const CAMORT = {
  slug: 'canadian-mortgage-calculator', name: 'Canadian Mortgage Calculator', group: 'Mortgage & real estate', short: 'Semi-annual compounding and CMHC insurance', cur: 'CAD',
  title: 'Canadian Mortgage Calculator with CMHC Insurance | Easytoolkit',
  desc: 'Canadian mortgage payment calculator with semi-annual compounding, CMHC insurance premium, and weekly, bi-weekly or monthly payments.',
  keywords: ['Canadian mortgage calculator', 'CMHC insurance calculator', 'mortgage payment calculator Canada', 'bi-weekly mortgage calculator', 'minimum down payment Canada'],
  h1: 'Canadian Mortgage Calculator', intro: 'Canadian fixed-rate mortgages compound semi-annually. This calculator uses that rule, adds the CMHC insurance premium when your down payment is under 20%, and supports accelerated payment schedules.',
  fields: [M('price', 'Purchase price', 700000, { min: 1 }), M('down', 'Down payment', 70000), P('rate', 'Interest rate (nominal)', 4.79, { max: 30, step: 0.01, half: true }), yrs('am', 'Amortization', 25, { half: true, max: 30 }), S('freq', 'Payment frequency', 'm', [['m', 'Monthly'], ['sm', 'Semi-monthly'], ['bw', 'Bi-weekly'], ['abw', 'Accelerated bi-weekly'], ['w', 'Weekly'], ['aw', 'Accelerated weekly']])],
  compute(v, F) {
    const pr = v.price, d = v.down; let minDown = pr <= 500000 ? pr * .05 : pr <= 1500000 ? 25000 + (pr - 500000) * .10 : pr * .20;
    if (d < minDown - 0.005) return { error: `The minimum down payment for this price in Canada is ${F.money(minDown, 0)}.` };
    let loan = pr - d, pct = d / pr * 100; if (loan <= 0) return { error: 'Your down payment covers the full price.' };
    let prem = 0; if (pct < 20 && pr <= 1500000) { const lv = loan / pr; prem = lv > .90 ? loan * .04 : lv > .85 ? loan * .031 : loan * .028; }
    const L = loan + prem, i = Math.pow(1 + v.rate / 200, 2); const mpr = Math.pow(1 + v.rate / 200, 2 / 12) - 1, mp = pmt(L, mpr, v.am * 12);
    const per = { m: 12, sm: 24, bw: 26, w: 52, abw: 26, aw: 52 }[v.freq]; const r = Math.pow(1 + v.rate / 200, 2 / per) - 1; let p = per === 12 ? mp : v.freq === 'abw' ? mp / 2 : v.freq === 'aw' ? mp / 4 : pmt(L, r, v.am * per);
    const a = amortize(L, r, v.am * per, { pay: p, maxN: v.am * per * 2 }); const labels = { m: 'Monthly', sm: 'Semi-monthly', bw: 'Bi-weekly', abw: 'Accelerated bi-weekly', w: 'Weekly', aw: 'Accelerated weekly' };
    const a0 = amortize(L, mpr, v.am * 12);
    return { raw: { mp, p, prem, L }, main: { label: `${labels[v.freq]} payment`, value: F.money(p), sub: `Pays off in ${F.ym(a.rows.length / per * 12)}` },
      stats: [['Mortgage amount', F.money(loan, 0)], ['CMHC insurance premium', F.money(prem, 0)], ['Total mortgage with premium', F.money(L, 0)], ['Monthly equivalent', F.money(mp)], ['Total interest', F.money(a.totalInt, 0)], ['Interest saved vs monthly', F.money(a0.totalInt - a.totalInt, 0)]],
      chart: { type: 'donut', center: F.money(L, 0), centerSub: 'mortgage', parts: [['Principal', L], ['Interest', a.totalInt]] }, tables: [sched(F, a, per)],
      note: `Minimum down payment for this price: ${F.money(minDown, 0)}. The premium is added to your mortgage. Amortization over 25 years may require a down payment of 20% or more unless you qualify for insured 30-year terms.` };
  },
  how: ['Enter the purchase price and your down payment.', 'Enter the nominal rate from your lender and the amortization period.', 'Pick a payment frequency. Accelerated options pay the mortgage off sooner.'],
  formula: 'Effective monthly rate = (1 + nominal ÷ 2)^(2 ÷ 12) − 1\nPayment = L × r ÷ (1 − (1 + r)⁻ⁿ)\nCMHC premium = 4.00% / 3.10% / 2.80% of the loan for 5–9.99% / 10–14.99% / 15–19.99% down',
  faq: [['Why does Canada use semi-annual compounding?', 'The Interest Act requires fixed-rate mortgages to quote a rate compounded at least semi-annually, so the monthly equivalent is slightly lower than a US-style calculation.'], ['What is the minimum down payment in Canada?', '5% of the first $500,000, 10% of the portion from $500,000 to $1.5 million, and 20% for homes of $1.5 million or more.'], ['Is CMHC insurance mandatory?', 'Yes for down payments under 20%. The premium is a percentage of the loan and is usually added to the mortgage.']],
  related: ['mortgage-calculator', 'uk-mortgage-calculator', 'mortgage-payoff-calculator', 'down-payment-calculator'],
};

window.ETK_CALCS=[CAMORT,FHA,HEL,HELOC,REALEST,REFI,RENT,RENTALP,RENTBUY,UKMORT,VA];
})();
