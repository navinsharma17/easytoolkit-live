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




const G_loans = 'Loans & debt';
// Parse "name, balance, apr, min payment" lines
function parseDebts(txt) {
  const out = [];
  for (const line of String(txt).split(/\n+/)) {
    const p = line.split(/[,;\t]/).map(s => s.trim()); if (p.length < 3) continue;
    const bal = parseFloat(p[1].replace(/[^0-9.]/g, '')), apr = parseFloat(p[2].replace(/[^0-9.]/g, '')), min = p[3] ? parseFloat(p[3].replace(/[^0-9.]/g, '')) : NaN;
    if (!(bal > 0) || isNaN(apr)) continue; out.push({ name: p[0] || 'Debt', bal, apr, min: isNaN(min) ? Math.max(bal * 0.02, 25) : min });
  }
  return out;
}
// Simulate paying several debts with a monthly budget. strategy: 'avalanche' | 'snowball' | 'minonly'
function payoffMulti(debts, budget, strategy = 'avalanche', lump = 0) {
  const d = debts.map(x => ({ ...x, b: x.bal })); let month = 0, ti = 0, tp = 0; const order = []; const hist = [];
  if (lump > 0) { const t = strategy === 'snowball' ? [...d].sort((a, b) => a.b - b.b)[0] : [...d].sort((a, b) => b.apr - a.apr)[0]; t.b = Math.max(t.b - lump, 0); tp += lump; }
  while (d.some(x => x.b > 0.005) && month < 1200) {
    month++; let avail = strategy === 'minonly' ? 0 : budget;
    for (const x of d) if (x.b > 0) { const i = x.b * x.apr / 1200; x.b += i; ti += i; }
    for (const x of d) if (x.b > 0) { const pay = Math.min(x.min, x.b); x.b -= pay; tp += pay; avail -= pay; }
    if (strategy !== 'minonly') {
      const live = d.filter(x => x.b > 0.005).sort(strategy === 'snowball' ? (a, b) => a.b - b.b : (a, b) => b.apr - a.apr);
      for (const x of live) { if (avail <= 0) break; const pay = Math.min(avail, x.b); x.b -= pay; tp += pay; avail -= pay; }
    }
    if (strategy === 'minonly') for (const x of d) if (x.b > 0 && x.min <= x.b * x.apr / 1200 && month > 600) return { never: true, months: month, ti, tp, order, hist };
    for (const x of d) if (x.b <= 0.005 && !x.done) { x.done = true; x.b = 0; order.push([x.name, month]); }
    hist.push([month, d.reduce((s, x) => s + x.b, 0)]);
  }
  return { months: month, ti, tp, order, hist, never: month >= 1200 };
}
const loanCommon = (o) => ({ group: G_loans, ...o });

const LOAN = loanCommon({
  slug: 'loan-calculator', name: 'Loan Calculator', short: 'Payment, total interest and schedule for any loan',
  title: 'Loan Calculator: Monthly Payment, Interest & Amortization Schedule | Easytoolkit',
  desc: 'Free loan calculator. Get the monthly payment, total interest and a full payment schedule for any fixed-rate loan.',
  keywords: ['loan calculator', 'loan payment calculator', 'monthly loan payment', 'loan interest calculator', 'loan amortization calculator'],
  h1: 'Loan Calculator', intro: 'Enter the loan amount, rate and term to see your monthly payment, how much interest you will pay and a complete amortization schedule. Add an origination fee to see the true cost.',
  fields: [M('amt', 'Loan amount', 25000, { min: 1 }), P('rate', 'Interest rate (APR)', 9, { max: 60, step: 0.05, slider: true }), N('yrs', 'Term (years)', 5, { min: 0.25, max: 50, step: 0.25, unit: 'years' }), P('fee', 'Origination fee', 0, { max: 15, step: 0.25 })],
  compute(v, F) {
    const n = Math.round(v.yrs * 12), r = v.rate / 1200, p = pmt(v.amt, r, n), a = amortize(v.amt, r, n), fee = v.amt * v.fee / 100;
    return { raw: { p, ti: a.totalInt }, main: { label: 'Monthly payment', value: F.money(p), sub: `${n} payments` }, stats: [['Total interest', F.money(a.totalInt)], ['Total of payments', F.money(a.totalPaid)], ['Origination fee', F.money(fee)], ['Total cost of loan', F.money(a.totalInt + fee)]],
      chart: { type: 'donut', center: F.money(a.totalPaid + fee, 0), centerSub: 'total cost', parts: [['Principal', v.amt], ['Interest', a.totalInt], ['Fee', fee]] }, tables: [sched(F, a), monthly(F, a)] };
  },
  how: ['Enter how much you want to borrow.', 'Add the annual interest rate and the length of the loan.', 'Include any origination fee. The result shows your payment, total interest and the full schedule.'],
  formula: 'Payment = P × r ÷ (1 − (1 + r)⁻ⁿ)\nr = annual rate ÷ 12, n = number of monthly payments',
  faq: [['How is a loan payment calculated?', 'It uses the loan amount, monthly interest rate and number of payments so that every payment is equal and the balance reaches zero at the end.'], ['Does a shorter term save money?', 'Yes. Payments are higher but you pay far less interest in total.'], ['What is APR?', 'The annual percentage rate includes the interest rate and some fees, which makes loans easier to compare.']],
  related: ['personal-loan-calculator', 'auto-loan-calculator', 'amortization-calculator', 'apr-calculator'],
});

const simple = (slug, name, short, kw, intro, fields, o = {}) => ({
  ...LOAN, slug, name, short, h1: name, intro, keywords: kw, fields, ...o,
  title: `${name}: Payment, Interest & Schedule | Easytoolkit`, desc: `Free ${name.toLowerCase()}. ${short}. Includes payment schedule and total interest. No sign-up.`,
});

const PERSONAL = simple('personal-loan-calculator', 'Personal Loan Calculator', 'Estimate payments on a personal loan', ['personal loan calculator', 'personal loan payment calculator', 'unsecured loan calculator', 'debt consolidation loan payment'],
  'See what a personal loan really costs. Enter the amount, APR and term, include the origination fee lenders often charge, and compare the cost of different offers.',
  [M('amt', 'Loan amount', 15000, { min: 1 }), P('rate', 'APR', 12, { max: 60, step: 0.05 }), I('mo', 'Term (months)', 36, { min: 1, max: 360, unit: 'months' }), P('fee', 'Origination fee', 4, { max: 15, step: 0.25 })],
  { faq: [['What is a good personal loan rate?', 'Rates range from about 6% to 36%, depending mostly on your credit score and income.'], ['How does the origination fee work?', 'It is usually deducted from the money you receive, so you get less than the amount you repay interest on.'], ['Can I repay early?', 'Many lenders allow it without penalty. Check your contract.']] });
PERSONAL.compute = function (v, F) {
  const n = v.mo, r = v.rate / 1200, p = pmt(v.amt, r, n), a = amortize(v.amt, r, n), fee = v.amt * v.fee / 100, net = v.amt - fee;
  const eff = solveRate(x => pvAnn(p, x, n) - net, 0, 1) * 12 * 100;
  return { raw: { p, eff }, main: { label: 'Monthly payment', value: F.money(p), sub: `You receive ${F.money(net)} after the fee` }, stats: [['Total interest', F.money(a.totalInt)], ['Origination fee', F.money(fee)], ['Total repaid', F.money(a.totalPaid)], ['Effective APR with fee', F.pct(eff)]], chart: { type: 'donut', center: F.money(a.totalPaid, 0), centerSub: 'total repaid', parts: [['Principal', v.amt], ['Interest', a.totalInt]] }, tables: [sched(F, a), monthly(F, a)] };
};

const BUSINESS = simple('business-loan-calculator', 'Business Loan Calculator', 'Payment and cost of a small business loan', ['business loan calculator', 'small business loan calculator', 'SBA loan calculator', 'business loan payment'],
  'Estimate the payment on a term loan for your business. Add the lender fee and see the true yearly cost so you can compare offers fairly.',
  [M('amt', 'Loan amount', 100000, { min: 1 }), P('rate', 'Interest rate', 9.5, { max: 60, step: 0.05 }), yrs('yrs', 'Term', 7), P('fee', 'Lender fee', 2, { max: 15, step: 0.25 }), S('freq', 'Payments', 'm', [['m', 'Monthly'], ['w', 'Weekly']])],
  { faq: [['What affects business loan rates?', 'Time in business, revenue, credit score, collateral and the loan type. SBA loans often have the lowest rates.'], ['Weekly or monthly payments?', 'Weekly payments are smaller but more frequent. The total cost is similar for the same rate.'], ['Is the fee included in the payment?', 'No. This calculator shows it separately and in the effective APR.']] });
BUSINESS.compute = function (v, F) {
  const per = v.freq === 'w' ? 52 : 12, n = v.yrs * per, r = v.rate / 100 / per, p = pmt(v.amt, r, n), a = amortize(v.amt, r, n), fee = v.amt * v.fee / 100, eff = solveRate(x => pvAnn(p, x, n) - (v.amt - fee), 0, 1) * per * 100;
  return { raw: { p, eff }, main: { label: `${per === 52 ? 'Weekly' : 'Monthly'} payment`, value: F.money(p), sub: `${n} payments` }, stats: [['Total interest', F.money(a.totalInt)], ['Lender fee', F.money(fee)], ['Total cost of borrowing', F.money(a.totalInt + fee)], ['Effective APR with fee', F.pct(eff)]], chart: { type: 'donut', center: F.money(a.totalPaid + fee, 0), centerSub: 'total', parts: [['Principal', v.amt], ['Interest', a.totalInt], ['Fee', fee]] }, tables: [sched(F, a, per)] };
};

const STUDENT = simple('student-loan-calculator', 'Student Loan Calculator', 'Payment and payoff plan for student debt', ['student loan calculator', 'student loan payment calculator', 'student loan payoff calculator', 'student loan interest calculator'],
  'See your student loan payment, how much interest builds while you are in school or in a grace period, and how extra payments shorten repayment.',
  [M('amt', 'Loan balance', 35000, { min: 1 }), P('rate', 'Interest rate', 6.5, { max: 30, step: 0.05 }), yrs('yrs', 'Repayment term', 10, { max: 30 }), I('grace', 'Months before repayment starts', 6, { max: 120, unit: 'months', hint: 'In school or grace period. Interest keeps adding on unsubsidized loans.' }), M('extra', 'Extra monthly payment', 0)],
  { faq: [['Does interest grow while I am in school?', 'On unsubsidized and private loans, yes. If it is not paid, it is added to the balance (capitalized) when repayment begins.'], ['Standard repayment term?', 'US federal loans default to 10 years. Longer plans lower the payment but raise total interest.'], ['Do extra payments help?', 'Yes, extra money reduces principal and the interest charged on it.']] });
STUDENT.compute = function (v, F) {
  const g = v.amt * v.rate / 1200 * v.grace, bal = v.amt + g, n = v.yrs * 12, r = v.rate / 1200, p = pmt(bal, r, n), a = amortize(bal, r, n, { extra: v.extra }), base = amortize(bal, r, n);
  return { raw: { p, bal }, main: { label: 'Monthly payment', value: F.money(p + v.extra), sub: `Balance at repayment start ${F.money(bal)}` }, stats: [['Interest added during grace period', F.money(g)], ['Total interest', F.money(a.totalInt + g)], ['Payoff time', F.ym(a.rows.length)], ['Interest saved by extra payments', F.money(base.totalInt - a.totalInt)]], chart: { type: 'donut', center: F.money(a.totalPaid + g, 0), centerSub: 'total', parts: [['Principal', v.amt], ['Interest', a.totalInt + g]] }, tables: [sched(F, a)] };
};

const BOAT = simple('boat-loan-calculator', 'Boat Loan Calculator', 'Payment on a boat or RV loan', ['boat loan calculator', 'boat payment calculator', 'RV loan calculator', 'yacht loan calculator'],
  'Estimate monthly payments on a boat. Add the down payment, trade-in, sales tax and fees to see what you will actually finance.',
  [M('price', 'Boat price', 60000, { min: 1 }), M('down', 'Down payment', 6000, { half: true }), M('trade', 'Trade-in value', 0, { half: true }), P('tax', 'Sales tax', 6, { half: true, max: 20 }), M('fees', 'Fees and registration', 800, { half: true }), P('rate', 'Interest rate', 8, { max: 30, step: 0.05, half: true }), yrs('yrs', 'Term', 15, { half: true, max: 25 })],
  { faq: [['How long are boat loans?', 'Terms of 10 to 20 years are common for larger boats, which keeps payments lower.'], ['How much down payment is needed?', 'Lenders often want 10% to 20%.'], ['What other costs are there?', 'Insurance, storage, fuel, maintenance and winterizing. Budget 10% of the boat price per year.']] });
BOAT.compute = function (v, F) {
  const tax = (v.price - v.trade) * v.tax / 100, loan = v.price - v.trade + tax + v.fees - v.down; if (loan <= 0) return { error: 'Your down payment and trade-in cover the full cost, so there is nothing to finance.' };
  const n = v.yrs * 12, r = v.rate / 1200, p = pmt(loan, r, n), a = amortize(loan, r, n);
  return { raw: { p, loan }, main: { label: 'Monthly payment', value: F.money(p), sub: `Loan amount ${F.money(loan, 0)}` }, stats: [['Sales tax', F.money(tax)], ['Total interest', F.money(a.totalInt)], ['Total of payments', F.money(a.totalPaid)], ['Total cost with down payment', F.money(a.totalPaid + v.down + v.trade)]], chart: { type: 'donut', center: F.money(p, 0), centerSub: 'per month', parts: [['Principal', loan], ['Interest', a.totalInt]] }, tables: [sched(F, a)] };
};

const AUTO = loanCommon({
  slug: 'auto-loan-calculator', name: 'Auto Loan Calculator', short: 'Car payment with trade-in, tax and fees',
  title: 'Auto Loan Calculator: Monthly Car Payment with Trade-In & Tax | Easytoolkit',
  desc: 'Calculate your monthly car payment including trade-in, sales tax and fees. See total interest and the full payment schedule.',
  keywords: ['auto loan calculator', 'car payment calculator', 'car loan calculator', 'car loan with trade in', 'monthly car payment'],
  h1: 'Auto Loan Calculator', intro: 'Find your monthly car payment. Add your down payment, trade-in, any balance owed on the trade-in, sales tax and fees to see the loan you really need.',
  fields: [M('price', 'Vehicle price', 35000, { min: 1 }), M('down', 'Down payment', 4000, { half: true }), M('trade', 'Trade-in value', 0, { half: true }), M('owed', 'Owed on trade-in', 0, { half: true }), P('tax', 'Sales tax', 7, { half: true, max: 20 }), M('fees', 'Title, fees, add-ons', 700), P('rate', 'Interest rate (APR)', 7, { max: 40, step: 0.05, half: true }), I('mo', 'Term (months)', 60, { half: true, min: 6, max: 120, unit: 'mo' })],
  compute(v, F) {
    const tax = (v.price - v.trade) * v.tax / 100, loan = v.price - v.trade + v.owed + tax + v.fees - v.down; if (loan <= 0) return { error: 'Your down payment and trade-in cover the full cost, so there is nothing to finance.' };
    const r = v.rate / 1200, p = pmt(loan, r, v.mo), a = amortize(loan, r, v.mo);
    return { raw: { p, loan }, main: { label: 'Monthly payment', value: F.money(p), sub: `Loan amount ${F.money(loan, 0)}` }, stats: [['Sales tax', F.money(tax)], ['Total interest', F.money(a.totalInt)], ['Total of payments', F.money(a.totalPaid)], ['Total cost incl. down payment', F.money(a.totalPaid + v.down)]],
      chart: { type: 'donut', center: F.money(p, 0), centerSub: 'per month', parts: [['Principal', loan], ['Interest', a.totalInt]] }, tables: [sched(F, a), monthly(F, a)], note: v.mo > 72 ? 'Loans over 72 months cost much more in interest and can leave you owing more than the car is worth.' : null };
  },
  how: ['Enter the vehicle price, your down payment and any trade-in value.', 'If you still owe money on the trade-in, add it so it is rolled into the new loan.', 'Add tax, fees, the rate and the term in months to see your payment.'],
  formula: 'Loan = price − trade-in + amount owed + sales tax + fees − down payment\nPayment = loan × r ÷ (1 − (1 + r)⁻ⁿ)',
  faq: [['How much car can I afford?', 'A common guide is the 20/4/10 rule: 20% down, a loan of 4 years or less, and total car costs under 10% of gross income.'], ['Is sales tax charged on the trade-in value?', 'In many US states tax applies only to the price minus the trade-in. Rules vary, so check your state.'], ['Is a longer loan better?', 'It lowers the payment but raises interest and the risk of owing more than the car is worth.']],
  related: ['auto-lease-calculator', 'cash-back-or-low-interest-calculator', 'loan-calculator', 'payment-calculator'],
});

const PAYMENT = loanCommon({
  slug: 'payment-calculator', name: 'Payment Calculator', short: 'Find a payment, or how long a payment takes',
  title: 'Payment Calculator: Loan Payment or Payoff Time | Easytoolkit',
  desc: 'Calculate the payment for a fixed term, or find how long it takes to pay off a loan with a fixed payment. Monthly, bi-weekly or weekly.',
  keywords: ['payment calculator', 'loan payment calculator', 'how long to pay off a loan', 'fixed payment calculator', 'bi-weekly payment calculator'],
  h1: 'Payment Calculator', intro: 'Two ways to plan: choose a term and get the payment, or choose a payment and see how long it will take to pay the loan off.',
  fields: [S('mode', 'I want to find', 'pay', [['pay', 'The payment for a set term'], ['term', 'The time to pay off with a set payment']]), M('amt', 'Loan amount', 20000, { min: 1 }), P('rate', 'Interest rate', 7.5, { max: 60, step: 0.05 }),
    S('freq', 'Payment frequency', '12', [['12', 'Monthly'], ['26', 'Bi-weekly'], ['52', 'Weekly'], ['24', 'Twice a month']]), N('yrs', 'Term (years)', 5, { min: 0.1, max: 50, step: 0.25, show: v => v.mode === 'pay' }), M('pay', 'Payment amount', 450, { min: 1, show: v => v.mode === 'term' })],
  compute(v, F) {
    const per = +v.freq, r = v.rate / 100 / per; let p, n;
    if (v.mode === 'pay') { n = Math.round(v.yrs * per); p = pmt(v.amt, r, n); } else { p = v.pay; n = nperLoan(v.amt, p, r); if (!isFinite(n)) return { error: `A payment of ${F.money(p)} does not cover the interest, so the loan would never be paid off. Increase the payment.` }; n = Math.ceil(n); }
    const a = amortize(v.amt, r, n, { pay: p, maxN: n + 5 });
    return { raw: { p, n }, main: v.mode === 'pay' ? { label: 'Payment', value: F.money(p), sub: `${n} payments` } : { label: 'Time to pay off', value: F.ym(n / per * 12), sub: `${n} payments of ${F.money(p)}` }, stats: [['Total interest', F.money(a.totalInt)], ['Total paid', F.money(a.totalPaid)], ['Number of payments', String(n)], ['Interest share', F.pct(a.totalInt / a.totalPaid * 100, 1)]], chart: { type: 'donut', center: F.money(a.totalPaid, 0), centerSub: 'total paid', parts: [['Principal', v.amt], ['Interest', a.totalInt]] }, tables: [sched(F, a, per)] };
  },
  how: ['Choose whether to find the payment or the payoff time.', 'Enter the loan amount, rate and payment frequency.', 'Enter either the term or the payment amount, and read the result.'],
  formula: 'Payment = P × r ÷ (1 − (1 + r)⁻ⁿ)\nNumber of payments n = −ln(1 − P × r ÷ payment) ÷ ln(1 + r)',
  faq: [['What if my payment is too small?', 'If it is less than the interest charged each period, the balance never falls and the loan cannot be repaid.'], ['Are bi-weekly payments better?', 'Bi-weekly payments (26 a year) are roughly one extra monthly payment per year if you pay half of the monthly amount, which shortens the loan.']],
  related: ['loan-calculator', 'repayment-calculator', 'amortization-calculator', 'auto-loan-calculator'],
});

const AMORT2 = loanCommon({
  slug: 'amortization-calculator', name: 'Amortization Calculator', short: 'Schedule with extra payments',
  title: 'Amortization Calculator: Loan Schedule with Extra Payments | Easytoolkit',
  desc: 'Build an amortization schedule for any loan, with optional extra monthly, yearly or one-time payments. Download as CSV.',
  keywords: ['amortization calculator', 'amortization schedule calculator', 'loan amortization', 'amortization with extra payments'],
  h1: 'Amortization Calculator', intro: 'See the whole life of a loan: how every payment splits into interest and principal, and how extra payments change the finish line.',
  fields: [M('amt', 'Loan amount', 200000, { min: 1 }), P('rate', 'Interest rate', 6, { max: 60, step: 0.05 }), yrs('yrs', 'Term', 15), M('extra', 'Extra every month', 0, { half: true }), M('lump', 'One-time extra', 0, { half: true }), I('lumpAt', 'Paid in month', 12, { min: 1, max: 600, show: v => v.lump > 0 })],
  compute(v, F) {
    const n = v.yrs * 12, r = v.rate / 1200, p = pmt(v.amt, r, n), base = amortize(v.amt, r, n), a = amortize(v.amt, r, n, { extra: v.extra, lump: v.lump, lumpAt: v.lumpAt });
    return { raw: { p, a }, main: { label: 'Monthly payment', value: F.money(p + v.extra), sub: `Payoff in ${F.ym(a.rows.length)}` }, stats: [['Total interest', F.money(a.totalInt)], ['Interest saved', F.money(base.totalInt - a.totalInt)], ['Months saved', String(base.rows.length - a.rows.length)], ['Total paid', F.money(a.totalPaid)]], chart: { type: 'donut', center: F.money(a.totalPaid, 0), centerSub: 'total', parts: [['Principal', v.amt], ['Interest', a.totalInt]] }, tables: [sched(F, a), monthly(F, a)] };
  },
  how: ['Enter the loan amount, rate and term.', 'Optionally add extra payments to see how they shorten the loan.', 'Scroll the yearly and monthly tables, or download them as CSV.'],
  formula: 'Interest = balance × r\nPrincipal = payment − interest\nBalance = balance − principal',
  faq: [['What does amortization mean?', 'Paying off a debt with scheduled payments, each covering interest first and then reducing the principal.'], ['Why does the interest share drop over time?', 'Interest is charged on the remaining balance, which shrinks with each payment.'], ['How do extra payments work?', 'Extra money goes straight to principal, so less interest is charged from then on.']],
  related: ['mortgage-amortization-calculator', 'loan-calculator', 'payment-calculator', 'repayment-calculator'],
});

const REPAY = loanCommon({
  slug: 'repayment-calculator', name: 'Repayment Calculator', short: 'What you pay each month to be debt-free on time',
  title: 'Repayment Calculator: Loan Repayment Plan & Payoff Date | Easytoolkit',
  desc: 'Plan your loan repayment. Find the payment needed to clear a loan by your target date, and compare it with paying more.',
  keywords: ['repayment calculator', 'loan repayment calculator', 'debt repayment plan', 'how much to pay each month to clear loan'],
  h1: 'Repayment Calculator', intro: 'Tell us your balance, the rate and when you want to be debt-free. We show the monthly repayment you need, and what happens if you pay a bit more.',
  fields: [M('bal', 'Current balance', 18000, { min: 1 }), P('rate', 'Interest rate', 11, { max: 60, step: 0.05 }), N('yrs', 'Target payoff time (years)', 3, { min: 0.25, max: 40, step: 0.25 }), M('more', 'Extra you could add each month', 50)],
  compute(v, F) {
    const n = Math.round(v.yrs * 12), r = v.rate / 1200, p = pmt(v.bal, r, n), a0 = amortize(v.bal, r, n), a1 = amortize(v.bal, r, n, { extra: v.more });
    return { raw: { p }, main: { label: 'Monthly repayment needed', value: F.money(p), sub: `To be debt-free in ${F.ym(n)}` }, stats: [['Total interest', F.money(a0.totalInt)], [`With +${F.money(v.more, 0)}/month`, F.ym(a1.rows.length)], ['Interest with extra', F.money(a1.totalInt)], ['Interest saved', F.money(a0.totalInt - a1.totalInt)]], chart: { type: 'line', label: 'Balance', xLabel: 'years', series: [{ name: 'On plan', pts: [[0, v.bal], ...a0.rows.filter(x => x.i % 6 === 0 || x.i === a0.rows.length).map(x => [x.i / 12, x.bal])] }, { name: 'With extra', area: true, pts: [[0, v.bal], ...a1.rows.filter(x => x.i % 6 === 0 || x.i === a1.rows.length).map(x => [x.i / 12, x.bal])] }] }, tables: [sched(F, a0)] };
  },
  how: ['Enter your balance and rate.', 'Enter how many years you want to take to repay it.', 'Add an extra monthly amount to see the time and interest you save.'],
  formula: 'Payment = balance × r ÷ (1 − (1 + r)⁻ⁿ), with n = target months',
  faq: [['How do I repay faster?', 'Pay more than the minimum, target the highest-rate debt first, and avoid adding new balances.'], ['Is it better to repay or save?', 'Repaying a high-rate debt is a guaranteed return equal to the rate. Keep a small emergency fund first.']],
  related: ['debt-payoff-calculator', 'loan-calculator', 'credit-card-calculator', 'payment-calculator'],
});

const APR = loanCommon({
  slug: 'apr-calculator', name: 'APR Calculator', short: 'True yearly cost of a loan including fees',
  title: 'APR Calculator: Annual Percentage Rate Including Fees | Easytoolkit',
  desc: 'Calculate the real APR of a loan after upfront fees. Compare lenders using the true yearly cost, not just the interest rate.',
  keywords: ['APR calculator', 'annual percentage rate calculator', 'APR vs interest rate', 'real cost of a loan', 'effective APR with fees'],
  h1: 'APR Calculator', intro: 'The interest rate is not the whole story. APR rolls fees into one yearly rate so you can compare offers fairly. Enter the loan and the fees to see the true cost.',
  fields: [M('amt', 'Loan amount', 200000, { min: 1 }), P('rate', 'Stated interest rate', 6.5, { max: 60, step: 0.01 }), yrs('yrs', 'Term', 30), M('fees', 'Upfront fees (points, origination, closing)', 5000)],
  compute(v, F) {
    const n = v.yrs * 12, r = v.rate / 1200, p = pmt(v.amt, r, n), net = v.amt - v.fees; if (net <= 0) return { error: 'Fees must be smaller than the loan amount.' };
    const m = solveRate(x => pvAnn(p, x, n) - net, 0, 1), apr = m * 12 * 100, eff = (Math.pow(1 + m, 12) - 1) * 100;
    return { raw: { apr, p }, main: { label: 'APR', value: F.pct(apr, 3), sub: `vs stated rate ${F.pct(v.rate, 3)}` }, stats: [['Monthly payment', F.money(p)], ['Cost of fees in rate', F.pct(apr - v.rate, 3)], ['Effective annual rate', F.pct(eff, 3)], ['Total interest + fees', F.money(p * n - v.amt + v.fees)]], note: 'APR here is the nominal annual rate that makes the payments equal the money you actually receive (loan minus fees), which is how most lenders disclose it.' };
  },
  how: ['Enter the loan amount, interest rate and term.', 'Enter fees you pay upfront.', 'Compare the APR with the stated rate. The gap is the cost of the fees.'],
  formula: 'Find the rate i so that\n(loan − fees) = payment × (1 − (1 + i)⁻ⁿ) ÷ i\nAPR = i × 12',
  faq: [['What is the difference between APR and interest rate?', 'The interest rate is the cost of borrowing the principal. APR adds certain fees, so it is the better measure to compare loans.'], ['Why is APR higher than the rate?', 'Because you receive less money than you repay interest on, once fees are subtracted.'], ['Does APR matter if I will repay early?', 'Less so. Fees weigh more heavily on short holding periods.']],
  related: ['loan-calculator', 'mortgage-calculator', 'personal-loan-calculator', 'interest-rate-calculator'],
});

const CARD = loanCommon({
  slug: 'credit-card-calculator', name: 'Credit Card Calculator', short: 'Time and interest to pay off one card',
  title: 'Credit Card Payoff Calculator: Minimum Payment & Interest | Easytoolkit',
  desc: 'See how long it takes to pay off a credit card paying the minimum, a fixed amount, or by a target date, and how much interest it costs.',
  keywords: ['credit card calculator', 'credit card payoff calculator', 'minimum payment calculator', 'how long to pay off credit card'],
  h1: 'Credit Card Calculator', intro: 'Minimum payments keep you in debt for years. See how long your balance takes to clear, and how much interest you pay, under three different plans.',
  fields: [M('bal', 'Card balance', 5000, { min: 1 }), P('apr', 'APR', 22.9, { max: 60, step: 0.1 }), S('mode', 'Payment plan', 'min', [['min', 'Minimum payment only'], ['fixed', 'Fixed monthly payment'], ['months', 'Pay off by a target time']]),
    P('minPct', 'Minimum = interest plus this % of balance', 1, { max: 10, step: 0.25, show: v => v.mode === 'min' }), M('minFloor', 'Minimum payment floor', 25, { show: v => v.mode === 'min' }), M('pay', 'Monthly payment', 200, { show: v => v.mode === 'fixed' }), I('mo', 'Months to pay off', 24, { min: 1, max: 600, show: v => v.mode === 'months' })],
  compute(v, F) {
    const r = v.apr / 1200; let bal = v.bal, ti = 0, m = 0, pay, first;
    if (v.mode === 'months') { pay = pmt(v.bal, r, v.mo); first = pay; }
    while (bal > 0.005 && m < 1200) { m++; const i = bal * r; let p; if (v.mode === 'min') p = Math.min(Math.max(i + bal * v.minPct / 100, v.minFloor), bal + i); else p = Math.min(pay ?? v.pay, bal + i); if (v.mode === 'fixed' && p <= i + 0.0001 && m === 1) return { error: `A payment of ${F.money(v.pay)} does not cover the monthly interest of ${F.money(i)}, so the balance would never fall.` }; if (m === 1) first = p; ti += i; bal = bal + i - p; }
    return { raw: { m, ti }, main: { label: 'Time to pay off', value: F.ym(m), sub: `Total interest ${F.money(ti)}` }, stats: [['First payment', F.money(first)], ['Total interest', F.money(ti)], ['Total paid', F.money(v.bal + ti)], ['Interest as % of balance', F.pct(ti / v.bal * 100, 0)]], chart: { type: 'donut', center: F.money(v.bal + ti, 0), centerSub: 'total paid', parts: [['Balance', v.bal], ['Interest', ti]] }, note: m >= 1200 ? 'At this payment the card would take over 100 years to clear.' : null };
  },
  how: ['Enter your balance and APR.', 'Choose minimum, fixed or target-date payments.', 'See how long it takes and how much interest you pay.'],
  formula: 'Each month: interest = balance × APR ÷ 12\nbalance = balance + interest − payment',
  faq: [['Why does paying the minimum take so long?', 'Most of the minimum goes to interest, and the payment shrinks as the balance falls, which stretches payoff for years.'], ['How is the minimum payment set?', 'Most issuers use the interest charged plus 1% of the balance, with a floor such as $25. Some use a flat 2% to 3% of the balance.'], ['What is the fastest way to pay a card off?', 'Pay a fixed amount, not the shrinking minimum, and stop adding new purchases.']],
  related: ['credit-cards-payoff-calculator', 'debt-payoff-calculator', 'debt-consolidation-calculator', 'repayment-calculator'],
});

const DEBT_DEF = 'Card A, 4200, 24.9, 105\nCard B, 1800, 19.9, 45\nStore card, 950, 27.5, 35';
const CARDS = loanCommon({
  slug: 'credit-cards-payoff-calculator', name: 'Credit Cards Payoff Calculator', short: 'A plan to clear several cards',
  title: 'Credit Cards Payoff Calculator: Pay Off Multiple Cards | Easytoolkit',
  desc: 'Enter all your credit cards and a monthly budget. See the payoff order, time and interest, and compare with paying only minimums.',
  keywords: ['credit cards payoff calculator', 'pay off multiple credit cards', 'credit card debt payoff plan', 'avalanche calculator'],
  h1: 'Credit Cards Payoff Calculator', intro: 'List your cards, one per line, and choose a monthly budget. We use the avalanche method (highest rate first) to find the cheapest way to clear them all.',
  fields: [A('debts', 'Cards (name, balance, APR %, minimum)', DEBT_DEF, { hint: 'One card per line, separated by commas. Minimum is optional.' }), M('budget', 'Total you can pay each month', 400, { min: 1 })],
  compute(v, F) {
    const d = parseDebts(v.debts); if (!d.length) return { error: 'Add at least one card as: name, balance, APR, minimum payment.' }; const mins = d.reduce((s, x) => s + x.min, 0); if (v.budget < mins) return { error: `Your budget is lower than the combined minimums of ${F.money(mins)}.` };
    const av = payoffMulti(d, v.budget, 'avalanche'), sn = payoffMulti(d, v.budget, 'snowball'), mn = payoffMulti(d, v.budget, 'minonly'), tot = d.reduce((s, x) => s + x.bal, 0);
    return { raw: { av, sn, mn }, main: { label: 'Debt-free in', value: F.ym(av.months), sub: `Total interest ${F.money(av.ti)} (avalanche)` }, stats: [['Total balance', F.money(tot)], ['Interest, avalanche', F.money(av.ti)], ['Interest, snowball', F.money(sn.ti)], ['Interest, minimums only', mn.never ? 'Never paid off' : F.money(mn.ti)], ['Saved vs minimums', mn.never ? '—' : F.money(mn.ti - av.ti)]],
      chart: { type: 'line', label: 'Total balance over time', xLabel: 'months', series: [{ name: 'Avalanche', area: true, pts: [[0, tot], ...av.hist.filter((_, i) => i % 3 === 0 || i === av.hist.length - 1)] }] }, tables: [{ title: 'Payoff order (avalanche)', cols: ['Card', 'Paid off in month'], rows: av.order.map(([n, m]) => [n, m]) }] };
  },
  how: ['Type each card on its own line: name, balance, APR and minimum.', 'Enter the total you can pay each month across all cards.', 'Follow the payoff order. When one card is cleared, its payment rolls to the next.'],
  formula: 'Pay every minimum, then send all leftover money to the card with the highest APR.\nRepeat until all balances reach zero.',
  faq: [['Avalanche or snowball?', 'Avalanche (highest rate first) costs the least interest. Snowball (smallest balance first) gives quicker wins, which helps some people stay motivated.'], ['What if I add new charges?', 'The plan assumes you stop using the cards while paying them off.'], ['Should I use a balance transfer?', 'A 0% transfer can help if the fee is low and you can clear the balance before the promo ends.']],
  related: ['credit-card-calculator', 'debt-payoff-calculator', 'debt-consolidation-calculator', 'debt-to-income-ratio-calculator'],
});

const DEBTP = loanCommon({
  slug: 'debt-payoff-calculator', name: 'Debt Payoff Calculator', short: 'Avalanche vs snowball for any debts',
  title: 'Debt Payoff Calculator: Snowball vs Avalanche Plan | Easytoolkit',
  desc: 'Build a debt payoff plan for loans and cards. Compare the snowball and avalanche methods and see your debt-free date.',
  keywords: ['debt payoff calculator', 'debt snowball calculator', 'debt avalanche calculator', 'debt free date calculator'],
  h1: 'Debt Payoff Calculator', intro: 'Enter all your debts and what you can pay each month. Pick snowball or avalanche, add a lump sum if you have one, and see your debt-free date.',
  fields: [A('debts', 'Debts (name, balance, APR %, minimum)', 'Car loan, 9000, 7.5, 260\nCard A, 4200, 24.9, 105\nPersonal loan, 6500, 12, 190\nMedical bill, 1200, 0, 50', { hint: 'One debt per line, separated by commas.' }), M('budget', 'Total you can pay each month', 800, { min: 1 }), S('strategy', 'Method', 'avalanche', [['avalanche', 'Avalanche: highest rate first'], ['snowball', 'Snowball: smallest balance first']]), M('lump', 'One-time extra payment now', 0)],
  compute(v, F) {
    const d = parseDebts(v.debts); if (!d.length) return { error: 'Add at least one debt as: name, balance, APR, minimum payment.' }; const mins = d.reduce((s, x) => s + x.min, 0); if (v.budget < mins) return { error: `Your budget is lower than the combined minimums of ${F.money(mins)}.` };
    const a = payoffMulti(d, v.budget, v.strategy, v.lump), alt = payoffMulti(d, v.budget, v.strategy === 'avalanche' ? 'snowball' : 'avalanche', v.lump), mn = payoffMulti(d, v.budget, 'minonly'), tot = d.reduce((s, x) => s + x.bal, 0), dt = new Date(Date.now() + a.months * 30.44 * 864e5);
    return { raw: { a, alt }, main: { label: 'Debt-free in', value: F.ym(a.months), sub: `About ${dt.toLocaleDateString('en', { month: 'long', year: 'numeric' })}` }, stats: [['Total debt', F.money(tot)], ['Total interest', F.money(a.ti)], [`Interest, ${v.strategy === 'avalanche' ? 'snowball' : 'avalanche'}`, F.money(alt.ti)], ['Interest, minimums only', mn.never ? 'Never paid off' : F.money(mn.ti)]],
      chart: { type: 'line', label: 'Total debt over time', xLabel: 'months', series: [{ name: 'Your plan', area: true, pts: [[0, tot], ...a.hist.filter((_, i) => i % 3 === 0 || i === a.hist.length - 1)] }] }, tables: [{ title: 'Payoff order', cols: ['Debt', 'Paid off in month'], rows: a.order.map(([n, m]) => [n, m]) }] };
  },
  how: ['List each debt on its own line: name, balance, APR and minimum payment.', 'Enter your total monthly budget for debt.', 'Choose snowball or avalanche and compare the interest and time.'],
  formula: 'Pay minimums on all debts.\nAvalanche: extra money goes to the highest APR.\nSnowball: extra money goes to the smallest balance.',
  faq: [['What is the snowball method?', 'Pay off the smallest balance first, then roll its payment into the next smallest. It builds momentum.'], ['What is the avalanche method?', 'Pay the highest-interest debt first. It saves the most money.'], ['Should I keep an emergency fund?', 'Yes. A small starter fund stops new emergencies from landing on credit cards.']],
  related: ['credit-cards-payoff-calculator', 'debt-consolidation-calculator', 'repayment-calculator', 'budget-calculator'],
});

const CONSOL = loanCommon({
  slug: 'debt-consolidation-calculator', name: 'Debt Consolidation Calculator', short: 'Would one loan save you money?',
  title: 'Debt Consolidation Calculator: Will a Consolidation Loan Save Money? | Easytoolkit',
  desc: 'Compare your current debts with a single consolidation loan. See your new payment, total interest and savings.',
  keywords: ['debt consolidation calculator', 'debt consolidation loan calculator', 'should I consolidate my debt', 'consolidation savings calculator'],
  h1: 'Debt Consolidation Calculator', intro: 'Combine several debts into one loan and see if it really saves money. We compare what you pay now with the cost of a new loan, including its fee.',
  fields: [A('debts', 'Current debts (name, balance, APR %, minimum)', DEBT_DEF, { hint: 'One debt per line.' }), P('rate', 'Consolidation loan rate', 11.5, { max: 60, step: 0.05, half: true }), I('mo', 'New loan term (months)', 48, { half: true, min: 6, max: 120 }), P('fee', 'Origination fee', 3, { max: 15, step: 0.25 })],
  compute(v, F) {
    const d = parseDebts(v.debts); if (!d.length) return { error: 'Add at least one debt as: name, balance, APR, minimum payment.' }; const tot = d.reduce((s, x) => s + x.bal, 0), mins = d.reduce((s, x) => s + x.min, 0), cur = payoffMulti(d, 0, 'minonly');
    const fee = tot * v.fee / 100, L = tot + fee, p = pmt(L, v.rate / 1200, v.mo), a = amortize(L, v.rate / 1200, v.mo), save = cur.ti - a.totalInt; const mCur = Math.max(...d.map(x => 0));
    return { raw: { p, mins, save }, main: { label: 'New monthly payment', value: F.money(p), sub: `Today you pay at least ${F.money(mins)}/month` }, stats: [['Total debt', F.money(tot)], ['Interest, keep current debts', cur.never ? 'Never paid off' : F.money(cur.ti)], ['Interest, consolidation loan', F.money(a.totalInt)], [save >= 0 ? 'Interest saved' : 'Extra interest', cur.never ? '—' : F.money(Math.abs(save))], ['Fee rolled into loan', F.money(fee)], ['Payoff time now', cur.never ? '—' : F.ym(cur.months)]],
      note: v.mo > cur.months && !cur.never ? 'Your new loan lasts longer than your current plan, so a lower payment may still cost more in total.' : null };
  },
  how: ['List your current debts, one per line.', 'Enter the rate, term and fee of the consolidation loan you were offered.', 'Compare total interest and the new monthly payment.'],
  formula: 'New loan = total debts + origination fee\nPayment = loan × r ÷ (1 − (1 + r)⁻ⁿ)\nSavings = interest on current debts − interest on new loan',
  faq: [['Is debt consolidation a good idea?', 'It can be, if the new rate is lower and you do not run the cleared cards up again.'], ['Does it hurt my credit?', 'There is a small temporary dip from the new credit check, but lower card utilization can help over time.'], ['Which debts can I consolidate?', 'Credit cards, store cards, medical bills and other unsecured debts.']],
  related: ['debt-payoff-calculator', 'credit-cards-payoff-calculator', 'personal-loan-calculator', 'apr-calculator'],
});

const DTI = loanCommon({
  slug: 'debt-to-income-ratio-calculator', name: 'Debt-to-Income Ratio Calculator', short: 'Your DTI and what lenders think of it',
  title: 'Debt-to-Income (DTI) Ratio Calculator | Easytoolkit',
  desc: 'Calculate your debt-to-income ratio, front-end and back-end, and see how lenders rate it. Free DTI calculator.',
  keywords: ['debt to income ratio calculator', 'DTI calculator', 'back end ratio calculator', 'front end ratio', 'mortgage DTI'],
  h1: 'Debt-to-Income Ratio Calculator', intro: 'Lenders compare your monthly debt payments with your income. Enter both to see your DTI and where it sits against common limits.',
  fields: [M('income', 'Gross monthly income', 6500, { min: 1 }), M('house', 'Rent or mortgage payment', 1500), M('car', 'Car payments', 350, { half: true }), M('student', 'Student loans', 200, { half: true }), M('cards', 'Credit card minimums', 120, { half: true }), M('other', 'Other loans and child support', 0, { half: true })],
  compute(v, F) {
    const front = v.house / v.income * 100, debt = v.house + v.car + v.student + v.cards + v.other, back = debt / v.income * 100;
    const rate = back <= 36 ? 'Healthy' : back <= 43 ? 'Acceptable for most lenders' : back <= 50 ? 'High' : 'Very high';
    return { raw: { front, back }, main: { label: 'Back-end DTI', value: F.pct(back, 1), sub: rate }, stats: [['Front-end ratio (housing)', F.pct(front, 1)], ['Total monthly debt', F.money(debt)], ['Income left after debts', F.money(v.income - debt)], ['Room before 43%', F.money(Math.max(v.income * .43 - debt, 0))]],
      chart: { type: 'donut', center: F.pct(back, 0), centerSub: 'of income', parts: [['Housing', v.house], ['Car', v.car], ['Student loans', v.student], ['Cards', v.cards], ['Other', v.other], ['Free income', Math.max(v.income - debt, 0)]] }, note: back > 43 ? 'Most conventional mortgage lenders prefer a DTI at or under 43%. Paying down debt or raising income would help.' : null };
  },
  how: ['Enter your gross (before tax) monthly income.', 'Enter your housing payment and every monthly debt payment.', 'Read the back-end DTI. Under 36% is considered healthy, and 43% is a common cut-off for mortgages.'],
  formula: 'Front-end DTI = housing payment ÷ gross monthly income\nBack-end DTI = all monthly debt payments ÷ gross monthly income',
  faq: [['What is a good DTI?', 'Under 36% is generally healthy. Many mortgage lenders accept up to 43%, and some programs allow up to 50%.'], ['Are utilities and groceries included?', 'No. DTI counts debt payments and housing costs only.'], ['How can I lower my DTI?', 'Pay down debt, avoid new loans, or increase your income.']],
  related: ['house-affordability-calculator', 'debt-payoff-calculator', 'rent-calculator', 'budget-calculator'],
});

const CASHBACK = loanCommon({
  slug: 'cash-back-or-low-interest-calculator', name: 'Cash Back or Low Interest Calculator', short: 'Rebate or 0% financing: which is cheaper?',
  title: 'Cash Back or Low Interest Rate Calculator: Which Car Deal Is Cheaper? | Easytoolkit',
  desc: 'Compare a cash rebate with low-rate dealer financing on a car. See which option costs less in total.',
  keywords: ['cash back or low interest calculator', 'rebate vs 0% financing', 'car rebate or low APR', '0% apr or cash back'],
  h1: 'Cash Back or Low Interest Calculator', intro: 'Dealers often offer either a cash rebate or low-rate financing. Compare both deals side by side and see the real total cost of each.',
  fields: [M('price', 'Vehicle price', 38000, { min: 1 }), M('down', 'Down payment', 3000), I('mo', 'Term (months)', 60, { min: 6, max: 120 }), M('rebate', 'Cash rebate', 3000, { half: true }), P('bank', 'Rate if you take the rebate', 6.5, { half: true, max: 40, step: 0.05 }), P('dealer', 'Dealer low rate (no rebate)', 1.9, { half: true, max: 40, step: 0.05 }), P('tax', 'Sales tax', 0, { half: true, max: 20 })],
  compute(v, F) {
    const tx = (x) => x * (1 + v.tax / 100), L1 = tx(v.price) - v.rebate - v.down, L2 = tx(v.price) - v.down; if (L1 <= 0 || L2 <= 0) return { error: 'The down payment and rebate cover the whole price.' };
    const p1 = pmt(L1, v.bank / 1200, v.mo), p2 = pmt(L2, v.dealer / 1200, v.mo), t1 = p1 * v.mo, t2 = p2 * v.mo, best = t1 < t2 ? 'Take the cash rebate' : 'Take the low-interest financing', d = Math.abs(t1 - t2);
    return { raw: { t1, t2, p1, p2 }, main: { label: best, value: `Save ${F.money(d)}`, sub: 'Total of payments compared' }, stats: [['Rebate: payment', F.money(p1)], ['Rebate: total paid', F.money(t1)], ['Low rate: payment', F.money(p2)], ['Low rate: total paid', F.money(t2)]], chart: { type: 'donut', center: best.includes('rebate') ? 'Rebate' : 'Low rate', centerSub: 'wins', parts: [['Rebate option total', t1], ['Low-rate option total', t2]] } };
  },
  how: ['Enter the vehicle price, down payment and loan term.', 'Enter the rebate and the rate you could get from your own bank or credit union.', 'Enter the dealer\'s low rate and compare the totals.'],
  formula: 'Option 1 total = payment(price − rebate, bank rate) × months\nOption 2 total = payment(price, dealer rate) × months',
  faq: [['When is the rebate better?', 'When the rebate is large and your outside rate is low. Compare totals, not just the monthly payment.'], ['Can I get both?', 'Usually not. Check the fine print on the offer.'], ['Does credit score matter?', 'Yes. The best promotional rates are often reserved for top credit tiers.']],
  related: ['auto-loan-calculator', 'auto-lease-calculator', 'loan-calculator', 'apr-calculator'],
});

const AUTOLEASE = loanCommon({
  slug: 'auto-lease-calculator', name: 'Auto Lease Calculator', short: 'Monthly lease payment from cap cost and residual',
  title: 'Auto Lease Calculator: Monthly Lease Payment & Money Factor | Easytoolkit',
  desc: 'Calculate your car lease payment from price, residual value, money factor, term, fees and tax. Free auto lease calculator.',
  keywords: ['auto lease calculator', 'car lease calculator', 'lease payment calculator', 'money factor calculator', 'residual value calculator'],
  h1: 'Auto Lease Calculator', intro: 'A lease payment is the cost of the car losing value, plus a finance charge, plus tax. Enter the deal terms and see the exact monthly payment.',
  fields: [M('msrp', 'Negotiated price (capitalized cost)', 38000, { min: 1 }), P('resid', 'Residual value (% of MSRP)', 58, { half: true, max: 100 }), M('msrp0', 'MSRP', 40000, { half: true }), I('mo', 'Lease term (months)', 36, { half: true, min: 6, max: 72 }), P('apr', 'Interest rate (APR equivalent)', 5.5, { half: true, max: 40, step: 0.05 }),
    M('down', 'Down payment and rebates', 2000, { half: true }), M('trade', 'Trade-in value', 0, { half: true }), M('fees', 'Fees rolled into lease (acquisition etc.)', 695), P('tax', 'Sales tax on payment', 7, { half: true, max: 20 })],
  compute(v, F) {
    const res = v.msrp0 * v.resid / 100, net = v.msrp + v.fees - v.down - v.trade, mf = v.apr / 2400, dep = (net - res) / v.mo, fin = (net + res) * mf, base = dep + fin, tax = base * v.tax / 100, pay = base + tax;
    if (net <= res) return { error: 'The net capitalized cost is not above the residual value. Check your numbers.' };
    return { raw: { pay, dep, fin, mf, res }, main: { label: 'Monthly lease payment', value: F.money(pay), sub: `Money factor ${mf.toFixed(5)}` }, stats: [['Depreciation / month', F.money(dep)], ['Finance charge / month', F.money(fin)], ['Tax / month', F.money(tax)], ['Residual value', F.money(res, 0)], ['Net capitalized cost', F.money(net, 0)], ['Total of payments', F.money(pay * v.mo + v.down)]], chart: { type: 'donut', center: F.money(pay, 0), centerSub: 'per month', parts: [['Depreciation', dep], ['Finance charge', fin], ['Tax', tax]] } };
  },
  how: ['Enter the negotiated price and the MSRP.', 'Enter the residual value percent and lease term from the dealer quote.', 'Enter the rate (or money factor × 2400), fees, down payment and tax.'],
  formula: 'Depreciation = (net cap cost − residual) ÷ months\nFinance charge = (net cap cost + residual) × money factor\nMoney factor = APR ÷ 2400',
  faq: [['What is a money factor?', 'A small decimal used in leasing instead of an interest rate. Multiply it by 2400 to get an approximate APR.'], ['What is residual value?', 'What the car is expected to be worth at lease end. A higher residual means lower payments.'], ['Is it better to lease or buy?', 'Leasing gives a lower payment and a new car, but you own nothing at the end and face mileage limits.']],
  related: ['lease-calculator', 'auto-loan-calculator', 'cash-back-or-low-interest-calculator', 'loan-calculator'],
});

const LEASE = loanCommon({
  slug: 'lease-calculator', name: 'Lease Calculator', short: 'Lease payment for any asset',
  title: 'Lease Calculator: Lease Payment for Equipment, Vehicle or Property | Easytoolkit',
  desc: 'Calculate lease payments for any asset using price, residual value, term and rate. Choose payments at the start or end of each period.',
  keywords: ['lease calculator', 'equipment lease calculator', 'lease payment calculator', 'lease vs buy calculator'],
  h1: 'Lease Calculator', intro: 'Lease any asset such as equipment, a vehicle or machinery. Enter its cost, the value it will have at the end and the lease terms to see the periodic payment.',
  fields: [M('cost', 'Asset cost', 50000, { min: 1 }), M('resid', 'Residual value at end', 15000), P('rate', 'Annual rate', 8, { max: 40, step: 0.05 }), I('mo', 'Lease term (months)', 36, { min: 1, max: 360 }), S('timing', 'Payments are made', 'end', [['end', 'At the end of each month'], ['start', 'At the start of each month']])],
  compute(v, F) {
    const r = v.rate / 1200, n = v.mo, due = v.timing === 'start'; if (v.resid >= v.cost) return { error: 'Residual value must be lower than the asset cost.' };
    const pvRes = v.resid / Math.pow(1 + r, n), ann = r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r * (due ? 1 + r : 1), p = (v.cost - pvRes) / ann, tot = p * n, buyCost = v.cost - v.resid;
    return { raw: { p }, main: { label: 'Lease payment per month', value: F.money(p), sub: `${n} payments` }, stats: [['Total of payments', F.money(tot)], ['Finance cost', F.money(tot - (v.cost - v.resid))], ['Depreciation covered', F.money(buyCost)], ['Residual value', F.money(v.resid)]], note: 'To buy the asset at lease end you would also pay the residual value.' };
  },
  how: ['Enter the cost of the asset and its expected value at lease end.', 'Enter the rate and the term in months.', 'Choose whether payments fall at the start or end of each period.'],
  formula: 'Payment = (cost − residual ÷ (1 + r)ⁿ) ÷ annuity factor\nAnnuity factor = (1 − (1 + r)⁻ⁿ) ÷ r  (× (1 + r) if paid at start)',
  faq: [['What is a residual value?', 'The estimated worth of the asset when the lease ends.'], ['Lease or buy?', 'Leasing lowers upfront cost and payments and keeps equipment current. Buying costs more up front but you keep the asset.'], ['Are lease payments tax deductible?', 'For businesses, often yes. Ask your accountant.']],
  related: ['auto-lease-calculator', 'loan-calculator', 'depreciation-calculator', 'present-value-calculator'],
});

window.ETK_CALCS=[AMORT2,APR,AUTO,AUTOLEASE,BOAT,BUSINESS,CARD,CARDS,CASHBACK,CONSOL,DEBTP,DTI,LEASE,LOAN,PAYMENT,PERSONAL,REPAY,STUDENT];
})();
