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




const termOpts = [[30, '30 years'], [25, '25 years'], [20, '20 years'], [15, '15 years'], [10, '10 years']];

function mortgageCore(v) {
  const price = v.price, down = v.downType === 'pct' ? price * v.down / 100 : v.down;
  const loan = Math.max(price - down, 0), r = v.rate / 100 / 12, n = v.term * 12;
  const pi = loan > 0 ? pmt(loan, r, n) : 0;
  const tax = price * v.tax / 100 / 12, ins = v.ins / 12, hoa = v.hoa;
  const a = amortize(loan, r, n);
  let pmiTotal = 0, pmiMonths = 0;
  const pmiOn = down / price < 0.2 && v.pmi > 0;
  const pmiM = loan * v.pmi / 100 / 12;
  if (pmiOn) for (const row of a.rows) { if (row.bal + row.prin > price * 0.8 + 0.005) { pmiTotal += pmiM; pmiMonths++; } else break; }
  return { price, down, loan, pi, tax, ins, hoa, pmiM: pmiOn ? pmiM : 0, pmiMonths, pmiTotal, total: pi + tax + ins + hoa + (pmiOn ? pmiM : 0), a, r, n };
}

const MORTGAGE = {
  slug: 'mortgage-calculator', name: 'Mortgage Calculator', group: 'Mortgage & real estate', short: 'Monthly payment with taxes, insurance and PMI',
  title: 'Mortgage Calculator: Monthly Payment, Taxes, Insurance & PMI | Easytoolkit',
  desc: 'Free mortgage calculator. See your monthly payment with property tax, home insurance, HOA and PMI, plus a full amortization schedule. No sign-up.',
  keywords: ['mortgage calculator', 'monthly mortgage payment calculator', 'mortgage payment calculator with taxes and insurance', 'home loan calculator', 'mortgage calculator with PMI', 'amortization schedule'],
  h1: 'Mortgage Calculator', intro: 'Find your real monthly home payment, not just principal and interest. Add property tax, insurance, HOA fees and PMI, and see how much interest you will pay over the life of the loan.',
  fields: [M('price', 'Home price', 400000, { min: 1, slider: true, max: 3000000, softMax: true, step: 5000 }),
    M('down', 'Down payment', 80000, { half: true }), S('downType', 'Type', 'amt', [['amt', 'Amount'], ['pct', 'Percent of price']], { half: true }),
    P('rate', 'Interest rate (APR)', 6.5, { max: 30, step: 0.05, slider: true }), S('term', 'Loan term', 30, termOpts),
    P('tax', 'Property tax (yearly, % of price)', 1.1, { half: true, max: 10 }), M('ins', 'Home insurance (yearly)', 1500, { half: true }),
    M('hoa', 'HOA fees (monthly)', 0, { half: true }), P('pmi', 'PMI (yearly, % of loan)', 0.5, { half: true, max: 5, hint: 'Applies only when the down payment is under 20%. Removed at 80% loan-to-value.' })],
  compute(v, F) {
    if (v.downType === 'pct' && v.down > 100) return { error: 'Down payment percent cannot be more than 100.' };
    const c = mortgageCore(v); if (c.loan <= 0) return { error: 'Your down payment covers the full price, so there is no loan to pay.' };
    const a = c.a;
    return {
      raw: c, main: { label: 'Monthly payment', value: F.money(c.total), sub: `Principal & interest ${F.money(c.pi)}` },
      stats: [['Loan amount', F.money(c.loan)], ['Total interest', F.money(a.totalInt)], ['Total of payments', F.money(a.totalPaid + c.pmiTotal + (c.tax + c.ins + c.hoa) * c.n)], ['Payoff date', new Date(Date.now() + c.n * 30.4375 * 864e5).toLocaleDateString('en', { month: 'short', year: 'numeric' })]],
      chart: { type: 'donut', label: 'Monthly payment breakdown', center: F.money(c.total, 0), centerSub: 'per month', parts: [['Principal & interest', c.pi], ['Property tax', c.tax], ['Home insurance', c.ins], ['HOA', c.hoa], ['PMI', c.pmiM]] },
      note: c.pmiM > 0 ? `Your down payment is under 20%, so PMI of ${F.money(c.pmiM)}/month is added for about ${F.ym(c.pmiMonths)} until your loan reaches 80% of the home value.` : null,
      tables: [sched(F, a), monthly(F, a)],
    };
  },
  how: ['Enter the home price and your down payment, as an amount or a percent of the price.', 'Add the interest rate and loan term from your lender quote.', 'Add yearly property tax, home insurance, HOA and PMI to see your full monthly cost.', 'Scroll to the amortization schedule to see how each payment splits between interest and principal.'],
  formula: 'M = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)\nM = monthly principal and interest\nP = loan amount (price − down payment)\nr = monthly rate (annual rate ÷ 12)\nn = number of payments (years × 12)',
  faq: [['How is a monthly mortgage payment calculated?', 'The payment on principal and interest uses the standard amortization formula with your loan amount, monthly interest rate and number of payments. Property tax, insurance, HOA and PMI are then added on top.'], ['Do I have to pay PMI?', 'Usually, if your down payment on a conventional loan is under 20%. PMI normally ends once your balance falls to 80% of the home value.'], ['How much house can I afford?', 'Many lenders prefer that housing costs stay under about 28% of gross income. Try our House Affordability Calculator for a tailored estimate.'], ['Does a lower rate matter that much?', 'Yes. On a $320,000 loan over 30 years, going from 7% to 6% cuts the payment by roughly $215 a month and the total interest by tens of thousands.']],
  related: ['mortgage-payoff-calculator', 'mortgage-amortization-calculator', 'house-affordability-calculator', 'refinance-calculator', 'rent-vs-buy-calculator'],
};

const PAYOFF = {
  slug: 'mortgage-payoff-calculator', name: 'Mortgage Payoff Calculator', group: 'Mortgage & real estate', short: 'See how extra payments shorten your loan',
  title: 'Mortgage Payoff Calculator: Pay Off Your Mortgage Early | Easytoolkit',
  desc: 'See how extra monthly, yearly or one-time payments cut your mortgage term and interest. Free mortgage payoff calculator with before and after comparison.',
  keywords: ['mortgage payoff calculator', 'pay off mortgage early calculator', 'extra mortgage payment calculator', 'how much interest will I save', 'biweekly mortgage calculator'],
  h1: 'Mortgage Payoff Calculator', intro: 'Find out how much sooner you can be mortgage-free, and how much interest you save, by paying a little extra each month, each year, or as a one-time lump sum.',
  fields: [M('bal', 'Current loan balance', 280000, { min: 1 }), P('rate', 'Interest rate', 6.5, { max: 30, step: 0.05 }), I('left', 'Years remaining', 27, { min: 1, max: 50, unit: 'years' }),
    M('extra', 'Extra every month', 200), M('yearly', 'Extra once a year', 0), M('once', 'One-time extra payment', 0, { half: true }), I('onceAt', 'Paid in month', 12, { half: true, min: 1, max: 600 })],
  compute(v, F) {
    const r = v.rate / 1200, n = v.left * 12, base = amortize(v.bal, r, n);
    const pay = pmt(v.bal, r, n); const rows = []; let bal = v.bal, ti = 0, i = 0;
    while (bal > 0.005 && i < 1200) { i++; const int = bal * r; let p = pay + v.extra + (i % 12 === 0 ? v.yearly : 0) + (i === v.onceAt ? v.once : 0); if (p > bal + int) p = bal + int; const pr = p - int; bal -= pr; ti += int; rows.push({ i, pay: p, int, prin: pr, bal: Math.max(bal, 0) }); }
    const a = { rows, totalInt: ti }; const saved = base.totalInt - ti;
    return {
      raw: { months: rows.length, saved, baseMonths: base.rows.length }, main: { label: 'Interest you save', value: F.money(saved), sub: `Debt-free ${F.ym(base.rows.length - rows.length)} sooner` },
      stats: [['New payoff time', F.ym(rows.length)], ['Original payoff time', F.ym(base.rows.length)], ['Interest, original plan', F.money(base.totalInt)], ['Interest with extra payments', F.money(ti)]],
      chart: { type: 'line', label: 'Balance with and without extra payments', xLabel: 'years', series: [{ name: 'Original', pts: [[0, v.bal], ...base.rows.filter(x => x.i % 12 === 0).map(x => [x.i / 12, x.bal])] }, { name: 'With extra payments', area: true, pts: [[0, v.bal], ...rows.filter(x => x.i % 12 === 0 || x.i === rows.length).map(x => [x.i / 12, x.bal])] }] },
      tables: [sched(F, a)],
    };
  },
  how: ['Enter your current loan balance, interest rate and years left.', 'Add an extra amount you could pay each month, once a year, or as a one-time lump sum.', 'Compare the new payoff time and total interest against your original plan.'],
  formula: 'Each month: interest = balance × (annual rate ÷ 12)\nprincipal paid = payment + extra − interest\nnew balance = balance − principal paid',
  faq: [['Is it worth paying extra on my mortgage?', 'Extra principal reduces the balance that interest is charged on, so every extra dollar saves interest for the rest of the loan. The earlier in the loan, the bigger the effect.'], ['Will extra payments lower my monthly payment?', 'No. They shorten the term unless you ask your lender to recast the loan.'], ['Should I invest instead?', 'It depends on your rate and risk tolerance. Paying off a 6.5% loan is a guaranteed 6.5% return; investments may earn more or less.']],
  related: ['mortgage-calculator', 'mortgage-amortization-calculator', 'refinance-calculator', 'loan-calculator'],
};

const AMORT = {
  slug: 'mortgage-amortization-calculator', name: 'Mortgage Amortization Calculator', group: 'Mortgage & real estate', short: 'Full month-by-month schedule',
  title: 'Mortgage Amortization Calculator with Schedule | Easytoolkit',
  desc: 'Free mortgage amortization calculator. Get a monthly and yearly schedule showing principal, interest and balance. Download as CSV.',
  keywords: ['mortgage amortization calculator', 'amortization schedule', 'amortization table calculator', 'loan amortization schedule'],
  h1: 'Mortgage Amortization Calculator', intro: 'See exactly where each payment goes. The schedule shows the interest, principal and remaining balance for every month, and you can download it as a CSV for Excel or Google Sheets.',
  fields: [M('loan', 'Loan amount', 320000, { min: 1 }), P('rate', 'Interest rate', 6.5, { max: 30, step: 0.05 }), yrs('term', 'Loan term', 30), M('extra', 'Extra monthly payment', 0)],
  compute(v, F) {
    const r = v.rate / 1200, a = amortize(v.loan, r, v.term * 12, { extra: v.extra }), pay = pmt(v.loan, r, v.term * 12);
    return {
      raw: { pay, a }, main: { label: 'Monthly payment (P&I)', value: F.money(pay + v.extra) }, stats: [['Total interest', F.money(a.totalInt)], ['Total paid', F.money(a.totalPaid)], ['Payoff time', F.ym(a.rows.length)], ['Interest share of total', F.pct(a.totalInt / a.totalPaid * 100, 1)]],
      chart: { type: 'donut', center: F.money(a.totalPaid, 0), centerSub: 'total paid', parts: [['Principal', v.loan], ['Interest', a.totalInt]] }, tables: [sched(F, a), monthly(F, a)],
    };
  },
  how: ['Enter your loan amount, interest rate and term.', 'Optionally add an extra monthly payment.', 'Read the yearly summary, or scroll the monthly table. Use Download CSV to take it with you.'],
  formula: 'Interest this month = balance × r\nPrincipal = payment − interest\nNew balance = balance − principal',
  faq: [['What is amortization?', 'Amortization spreads a loan into equal payments. Early payments are mostly interest; later ones are mostly principal.'], ['Why is so much of my early payment interest?', 'Interest is charged on the balance, which is highest at the start.'], ['Can I use it for a car or personal loan?', 'Yes. It works for any fixed-rate loan with monthly payments.']],
  related: ['mortgage-calculator', 'mortgage-payoff-calculator', 'loan-calculator'],
};

const AFFORD = {
  slug: 'house-affordability-calculator', name: 'House Affordability Calculator', group: 'Mortgage & real estate', short: 'How much house can you afford',
  title: 'House Affordability Calculator: How Much House Can I Afford? | Easytoolkit',
  desc: 'Find out how much house you can afford from your income, debts and down payment using the 28/36 rule. Free and instant.',
  keywords: ['house affordability calculator', 'how much house can I afford', 'home affordability calculator', 'affordable home price', '28/36 rule calculator'],
  h1: 'House Affordability Calculator', intro: 'Enter your income, monthly debts and savings to see the home price that fits the 28/36 rule lenders commonly use.',
  fields: [M('income', 'Gross annual income', 90000, { min: 1 }), M('debts', 'Monthly debt payments', 400, { hint: 'Car loans, student loans, minimum card payments.' }), M('down', 'Down payment available', 60000),
    P('rate', 'Interest rate', 6.5, { max: 30, step: 0.05 }), S('term', 'Loan term', 30, termOpts), P('tax', 'Property tax (yearly, % of price)', 1.1, { half: true, max: 10 }), M('ins', 'Insurance (yearly)', 1500, { half: true }),
    P('front', 'Max housing % of income', 28, { half: true, max: 50 }), P('back', 'Max total debt % of income', 36, { half: true, max: 60 })],
  compute(v, F) {
    const gm = v.income / 12, byFront = gm * v.front / 100, byBack = gm * v.back / 100 - v.debts, maxHouse = Math.min(byFront, byBack);
    if (maxHouse <= 0) return { error: 'Your current debts already use up your borrowing room under these limits.' };
    const r = v.rate / 1200, n = v.term * 12, k = r === 0 ? 1 / n : r / (1 - Math.pow(1 + r, -n));
    // maxHouse = L*k + price*tax/12 + ins/12, price = L + down
    const L = (maxHouse - v.ins / 12 - v.down * v.tax / 1200) / (k + v.tax / 1200);
    if (L <= 0) return { error: 'These limits leave no room for a loan. Try a larger income or smaller debts.' };
    const price = L + v.down, pi = L * k;
    return {
      raw: { price, L, maxHouse }, main: { label: 'Estimated home price you can afford', value: F.money(price, 0), sub: `Loan ${F.money(L, 0)} + down payment ${F.money(v.down, 0)}` },
      stats: [['Monthly housing budget', F.money(maxHouse)], ['Principal & interest', F.money(pi)], ['Limited by', byFront <= byBack ? 'Housing ratio' : 'Debt ratio'], ['Down payment share', F.pct(v.down / price * 100, 1)]],
      chart: { type: 'donut', center: F.money(maxHouse, 0), centerSub: 'per month', parts: [['Principal & interest', pi], ['Property tax', price * v.tax / 1200], ['Insurance', v.ins / 12]] },
    };
  },
  how: ['Enter your gross yearly income and your monthly debt payments.', 'Add your down payment, interest rate and term.', 'The result is the price where housing costs stay under 28% and total debts under 36% of income.'],
  formula: 'Max housing payment = lower of\n  (income ÷ 12) × 28%\n  (income ÷ 12) × 36% − monthly debts',
  faq: [['What is the 28/36 rule?', 'Housing costs should be at most 28% of gross monthly income, and all debt payments at most 36%.'], ['Can I get approved for more?', 'Some loans allow higher ratios, but a bigger payment leaves less room for savings and surprises.'], ['What costs are included?', 'Principal, interest, property tax and insurance. Add HOA and maintenance when budgeting.']],
  related: ['mortgage-calculator', 'down-payment-calculator', 'rent-calculator', 'debt-to-income-ratio-calculator'],
};

const DOWN = {
  slug: 'down-payment-calculator', name: 'Down Payment Calculator', group: 'Mortgage & real estate', short: 'How much to save and how long it takes',
  title: 'Down Payment Calculator: How Much to Save for a House | Easytoolkit',
  desc: 'Calculate the down payment you need and how long it takes to save it, with interest. Free down payment calculator.',
  keywords: ['down payment calculator', 'how much down payment do I need', 'save for a down payment', 'house down payment savings plan'],
  h1: 'Down Payment Calculator', intro: 'Pick a home price and a down payment percent, then see how long it takes to save the money from your current savings and monthly contributions.',
  fields: [M('price', 'Target home price', 350000, { min: 1 }), P('pct', 'Down payment', 20, { max: 100, step: 0.5 }), M('saved', 'Already saved', 15000), M('monthly', 'Save each month', 1000), P('apy', 'Savings interest (APY)', 4, { max: 20, step: 0.1 })],
  compute(v, F) {
    const need = v.price * v.pct / 100, gap = need - v.saved; const r = v.apy / 1200;
    let bal = v.saved, m = 0; if (bal < need) { if (v.monthly <= 0 && r === 0) return { error: 'Add a monthly saving amount to reach your goal.' }; while (bal < need && m < 1200) { bal = bal * (1 + r) + v.monthly; m++; } }
    if (m >= 1200) return { error: 'At this savings rate the goal would take more than 100 years.' };
    return { raw: { need, m }, main: { label: 'Down payment needed', value: F.money(need), sub: gap > 0 ? `${F.ym(m)} to save at ${F.money(v.monthly, 0)}/month` : 'You already have enough' },
      stats: [['Still to save', F.money(Math.max(gap, 0))], ['Loan amount', F.money(v.price - need)], ['PMI likely?', v.pct < 20 ? 'Yes, under 20%' : 'No'], ['Time to goal', gap > 0 ? F.ym(m) : 'Now']],
      chart: { type: 'donut', center: F.pct(v.pct, 0), centerSub: 'down', parts: [['Down payment', need], ['Loan', v.price - need]] } };
  },
  how: ['Enter the price of the home you want.', 'Choose a down payment percent. 20% avoids PMI on most loans.', 'Add what you have saved, what you add monthly and the interest you earn.'],
  formula: 'Down payment = price × percent\nMonths = until savings × (1 + monthly rate) + deposit ≥ target',
  faq: [['How much down payment do I need?', 'Conventional loans can start at 3% to 5% down. 20% avoids PMI. FHA allows 3.5% and VA loans can be 0%.'], ['Do closing costs come on top?', 'Yes. Budget roughly 2% to 5% of the price for closing costs.']],
  related: ['mortgage-calculator', 'house-affordability-calculator', 'savings-calculator', 'fha-loan-calculator'],
};

window.ETK_CALCS=[AFFORD,AMORT,DOWN,MORTGAGE,PAYOFF];
})();
