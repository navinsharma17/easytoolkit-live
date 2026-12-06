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
  slug: 'uk-mortgage-calculator', name: 'UK Mortgage Calculator', group: 'Mortgage & real estate', short: 'Repayment, interest-only and stamp duty', cur: 'GBP',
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





const G_retire = 'Retirement';
const rt = o => ({ group: G_retire, ...o });
const LIM = { k401: 24500, k401c: 8000, k401c60: 11250, ira: 7500, irac: 1100 };

// Simulate retirement withdrawals; returns age money runs out (or null) and the ending balance
function drawdown(bal, retAge, endAge, firstYearWithdrawal, postPct, inflPct) {
  let w = firstYearWithdrawal; const pts = [[retAge, bal]];
  for (let a = retAge; a < endAge; a++) {
    for (let m = 0; m < 12; m++) { bal = bal * (1 + monthlyRate(postPct, 12)) - w / 12; if (bal <= 0) return { out: a + m / 12, bal: 0, pts: [...pts, [a + (m + 1) / 12, 0]] }; }
    w *= 1 + inflPct / 100; pts.push([a + 1, bal]);
  }
  return { out: null, bal, pts };
}

const RETIRE = rt({
  slug: 'retirement-calculator', name: 'Retirement Calculator', short: 'Will your savings last?',
  title: 'Retirement Calculator: How Much Do I Need to Retire? | Easytoolkit',
  desc: 'Find out if you are on track to retire. See your projected savings, the nest egg you need, and how long your money lasts.',
  keywords: ['retirement calculator', 'how much do I need to retire', 'retirement savings calculator', 'retirement planner', 'will my savings last'],
  h1: 'Retirement Calculator', intro: 'Enter your age, savings and plans. We project your nest egg at retirement, estimate the income you will want in future prices, and show whether the money lasts.',
  fields: [I('age', 'Current age', 35, { min: 18, max: 80, half: true }), I('ret', 'Retire at age', 65, { min: 30, max: 90, half: true }), I('life', 'Plan until age', 92, { min: 50, max: 110 }), M('bal', 'Current retirement savings', 60000), M('dep', 'Monthly contribution', 800), P('pre', 'Return before retirement', 7, { half: true, max: 30, step: 0.1 }), P('post', 'Return after retirement', 4.5, { half: true, max: 30, step: 0.1 }), M('need', 'Yearly income wanted (today\'s money)', 60000), M('other', 'Yearly Social Security and pensions (today\'s money)', 20000), P('infl', 'Inflation', 2.5, { max: 20, step: 0.1 })],
  compute(v, F) {
    if (v.ret <= v.age) return { error: 'Retirement age must be higher than your current age.' }; if (v.life <= v.ret) return { error: 'Plan-until age must be higher than your retirement age.' };
    const yrsTo = v.ret - v.age, g = growth(v.bal, v.dep, v.pre, yrsTo, 12), f = Math.pow(1 + v.infl / 100, yrsTo), w0 = Math.max(v.need - v.other, 0) * f, N = v.life - v.ret, rp = v.post / 100, ip = v.infl / 100;
    const needed = w0 === 0 ? 0 : (rp === ip ? w0 * N : w0 * (1 - Math.pow((1 + ip) / (1 + rp), N)) / (rp - ip) * (1 + rp));
    const d = drawdown(g.bal, v.ret, v.life, w0, v.post, v.infl), gap = g.bal - needed;
    const extra = gap < 0 ? -gap / (((Math.pow(1 + monthlyRate(v.pre, 12), yrsTo * 12) - 1) / monthlyRate(v.pre, 12)) || 1) : 0;
    return { raw: { bal: g.bal, needed, out: d.out }, main: { label: d.out ? `Money runs out at age ${Math.floor(d.out)}` : `Your savings last to age ${v.life}`, value: F.money(g.bal, 0), sub: `Projected savings at ${v.ret} · need about ${F.money(needed, 0)}` },
      stats: [['Needed at retirement', F.money(needed, 0)], [gap >= 0 ? 'Surplus' : 'Shortfall', F.money(Math.abs(gap), 0)], ['Income gap in first year', F.money(w0, 0) + ' (future money)'], ['Same in today\'s money', F.money(Math.max(v.need - v.other, 0), 0)], [gap < 0 ? 'Extra monthly saving needed' : 'Left at end of plan', gap < 0 ? F.money(extra) : F.money(d.bal, 0)]],
      chart: { type: 'line', label: 'Savings before and after retirement', xLabel: 'age', series: [{ name: 'Savings', area: true, pts: [...g.pts.map(p => [v.age + p[0], p[1]]), ...d.pts.slice(1)] }] },
      note: d.out ? `At this plan your money runs out around age ${Math.floor(d.out)}. Save more, retire later or plan to spend less.` : null };
  },
  how: ['Enter your age, the age you want to retire and how long to plan for.', 'Enter current savings, monthly contributions and expected returns.', 'Enter the yearly income you want and what Social Security or a pension will cover.'],
  formula: 'Savings at retirement = growth of savings + contributions\nNeeded = present value of inflation-adjusted yearly withdrawals over the retirement years',
  faq: [['How much do I need to retire?', 'A common guide is 25 times your first-year spending (the 4% rule), minus guaranteed income like Social Security.'], ['What return should I use?', 'Use a cautious figure. Stocks have averaged around 7% after inflation in the long run, but nothing is guaranteed. Lower the return after retirement as you hold safer assets.'], ['Does this include taxes?', 'No. Withdrawals from traditional accounts are taxed, so treat the income you want as pre-tax or add a margin.']],
  related: ['401k-calculator', 'roth-ira-calculator', 'social-security-calculator', 'pension-calculator'],
});

const K401 = rt({
  slug: '401k-calculator', name: '401(k) Calculator', short: 'Balance at retirement with employer match',
  title: '401(k) Calculator: Growth with Employer Match | Easytoolkit',
  desc: 'Project your 401(k) balance with salary growth, your contribution, employer match and returns. Checks the 2026 IRS limit.',
  keywords: ['401k calculator', '401k retirement calculator', '401k employer match calculator', '401k contribution limit 2026', '401k growth'],
  h1: '401(k) Calculator', intro: 'See what your 401(k) could be worth at retirement. Enter your salary, how much you and your employer contribute, and the return you expect.',
  fields: [I('age', 'Current age', 30, { min: 18, max: 75, half: true }), I('ret', 'Retirement age', 65, { min: 30, max: 90, half: true }), M('sal', 'Annual salary', 75000, { min: 1 }), P('raise', 'Yearly salary increase', 3, { half: true, max: 20 }), P('me', 'Your contribution (% of salary)', 8, { half: true, max: 100 }), P('match', 'Employer match (% of salary)', 4, { half: true, max: 50, hint: 'The share of your salary the employer will add.' }), M('bal', 'Current 401(k) balance', 20000), P('rate', 'Expected annual return', 7, { max: 30, step: 0.1 })],
  compute(v, F) {
    if (v.ret <= v.age) return { error: 'Retirement age must be higher than your current age.' };
    let bal = v.bal, sal = v.sal, contrib = v.bal, rows = [], capped = false; const yrs = v.ret - v.age; const mr = monthlyRate(v.rate, 12);
    for (let y = 1; y <= yrs; y++) { let me = sal * v.me / 100; const lim = LIM.k401 + (v.age + y - 1 >= 50 ? LIM.k401c : 0); if (me > lim) { me = lim; capped = true; } const em = sal * v.match / 100, add = (me + em) / 12; for (let m = 0; m < 12; m++) bal = bal * (1 + mr) + add; contrib += me + em; rows.push([v.age + y, F.money(sal, 0), F.money(me + em, 0), F.money(bal, 0)]); sal *= 1 + v.raise / 100; }
    const first = Math.min(v.sal * v.me / 100, LIM.k401), em1 = v.sal * v.match / 100;
    return { raw: { bal }, main: { label: `401(k) at age ${v.ret}`, value: F.money(bal, 0), sub: `${F.money((bal) * 0.04 / 12, 0)}/month at a 4% withdrawal rate` }, stats: [['You + employer in year 1', F.money(first + em1, 0)], ['Employer match year 1', F.money(em1, 0)], ['Total contributed', F.money(contrib, 0)], ['Growth', F.money(bal - contrib, 0)]],
      chart: { type: 'donut', center: F.money(bal, 0), centerSub: 'at retirement', parts: [['Starting balance', v.bal], ['Contributions', contrib - v.bal], ['Growth', Math.max(bal - contrib, 0)]] }, tables: [{ title: 'Year by year', cols: ['Age', 'Salary', 'Contributions that year', 'Balance'], rows }],
      note: capped ? `Your contribution exceeds the 2026 IRS limit of ${F.money(LIM.k401, 0)} (plus ${F.money(LIM.k401c, 0)} catch-up from age 50), so it was capped.` : `2026 IRS limit: ${F.money(LIM.k401, 0)} per year, plus ${F.money(LIM.k401c, 0)} if you are 50 or older.` };
  },
  how: ['Enter your age, retirement age and salary.', 'Enter what you contribute and what your employer matches.', 'Set the expected return and read your projected balance.'],
  formula: 'Each year: contributions = salary × (your % + employer match %)\nBalance grows monthly at the periodic return',
  faq: [['What is an employer match?', 'Free money. If your employer matches contributions up to 4% of salary, contributing at least 4% captures the full match.'], ['What is the 2026 401(k) limit?', '$24,500 for employee contributions, plus $8,000 catch-up if you are 50 or older ($11,250 for ages 60 to 63).'], ['Traditional or Roth 401(k)?', 'Traditional contributions lower taxes now and are taxed later. Roth are taxed now and tax-free later.']],
  related: ['retirement-calculator', 'roth-ira-calculator', 'ira-calculator', 'compound-interest-calculator'],
});

const ROTH = rt({
  slug: 'roth-ira-calculator', name: 'Roth IRA Calculator', short: 'Eligibility, contribution limit and growth',
  title: 'Roth IRA Calculator: Contribution Limit & Tax-Free Growth (2026) | Easytoolkit',
  desc: 'Check your Roth IRA eligibility and 2026 contribution limit from your income, then project tax-free growth.',
  keywords: ['Roth IRA calculator', 'Roth IRA contribution limit 2026', 'Roth IRA income limit', 'Roth IRA growth', 'am I eligible for Roth IRA'],
  h1: 'Roth IRA Calculator', intro: 'Your income decides how much you can put in a Roth IRA. Check your 2026 limit, then see how the money grows tax-free until retirement.',
  fields: [S('fs', 'Filing status', 'single', [['single', 'Single or head of household'], ['mfj', 'Married filing jointly'], ['mfs', 'Married filing separately']]), M('magi', 'Modified AGI', 120000), I('age', 'Current age', 32, { half: true, min: 18, max: 80 }), I('ret', 'Withdraw at age', 60, { half: true, min: 40, max: 90 }), M('bal', 'Current Roth balance', 5000), M('want', 'Yearly contribution you want', 7500), P('rate', 'Expected annual return', 7, { max: 30, step: 0.1 })],
  compute(v, F) {
    const base = LIM.ira + (v.age >= 50 ? LIM.irac : 0), [lo, hi] = v.fs === 'single' ? [153000, 168000] : v.fs === 'mfj' ? [242000, 252000] : [0, 10000]; let limit = base;
    if (v.magi >= hi) limit = 0; else if (v.magi > lo) { limit = base * (hi - v.magi) / (hi - lo); limit = Math.ceil(limit / 10) * 10; if (limit < 200) limit = 200; limit = Math.min(limit, base); }
    const put = Math.min(v.want, limit), yrs = v.ret - v.age; if (yrs <= 0) return { error: 'The withdrawal age must be higher than your current age.' };
    const g = growth(v.bal, put / 12, v.rate, yrs, 12);
    return { raw: { limit, bal: g.bal }, main: { label: `Tax-free balance at age ${v.ret}`, value: F.money(g.bal, 0), sub: `Contributing ${F.money(put, 0)} a year` }, stats: [['Your 2026 contribution limit', F.money(limit, 0)], ['Total contributed', F.money(g.contrib, 0)], ['Tax-free growth', F.money(g.interest, 0)], ['Income limit range', `${F.money(lo, 0)} – ${F.money(hi, 0)}`]], chart: { type: 'donut', center: F.money(g.bal, 0), centerSub: 'tax-free', parts: [['Contributions', g.contrib], ['Growth', Math.max(g.interest, 0)]] }, tables: [{ title: 'Year by year', cols: ['Year', 'Total deposits', 'Growth', 'Balance'], rows: g.rows.map(r => [r.year, F.money(r.contrib), F.money(r.bal - r.contrib), F.money(r.bal)]) }],
      note: limit === 0 ? 'Your income is above the Roth IRA limit, so a direct contribution is not allowed. A backdoor Roth may be possible. Ask a tax professional.' : v.want > limit ? `Your wanted contribution is above your limit of ${F.money(limit, 0)}, so the projection uses the limit.` : null };
  },
  how: ['Choose your filing status and enter your modified adjusted gross income.', 'We calculate your 2026 contribution limit, including the catch-up from age 50.', 'Enter your balance, return and ages to see the projection.'],
  formula: '2026 limit: $7,500 (+$1,100 if 50+)\nPhase-out (single): $153,000 to $168,000; (married filing jointly): $242,000 to $252,000\nReduced limit = limit × (top − MAGI) ÷ (top − bottom)',
  faq: [['Are Roth IRA withdrawals really tax-free?', 'Qualified withdrawals are: you must be 59½ or older and the account must be at least 5 years old. You can always withdraw your contributions.'], ['Can I have both a 401(k) and a Roth IRA?', 'Yes. The contribution limits are separate.'], ['What if my income is too high?', 'You may use a backdoor Roth (contribute to a traditional IRA, then convert). Get tax advice first.']],
  related: ['ira-calculator', '401k-calculator', 'retirement-calculator', 'compound-interest-calculator'],
});

const IRA = rt({
  slug: 'ira-calculator', name: 'IRA Calculator', short: 'Traditional IRA vs Roth IRA comparison',
  title: 'IRA Calculator: Traditional vs Roth IRA After-Tax Value | Easytoolkit',
  desc: 'Compare a traditional IRA with a Roth IRA. See the after-tax value at retirement based on your tax rate now and later.',
  keywords: ['IRA calculator', 'traditional IRA calculator', 'IRA vs Roth IRA', 'IRA tax deduction calculator', 'IRA growth'],
  h1: 'IRA Calculator', intro: 'A traditional IRA gives a tax break now and is taxed later. A Roth gives no break now but is tax-free later. Compare the after-tax result for your tax rates.',
  fields: [M('amt', 'Yearly contribution', 7000), I('yrs', 'Years until withdrawal', 25, { min: 1, max: 60 }), M('bal', 'Current balance', 10000), P('rate', 'Expected annual return', 7, { max: 30, step: 0.1 }), P('now', 'Tax rate now', 24, { half: true, max: 60 }), P('later', 'Tax rate in retirement', 18, { half: true, max: 60 })],
  compute(v, F) {
    const g = growth(v.bal, v.amt / 12, v.rate, v.yrs, 12), trad = g.bal * (1 - v.later / 100);
    const refund = v.amt * v.now / 100;
    const roth = growth(v.bal, (v.amt - refund) / 12, v.rate, v.yrs, 12).bal; const best = roth > trad ? 'Roth IRA' : 'Traditional IRA';
    return { raw: { trad, roth }, main: { label: `${best} wins by`, value: F.money(Math.abs(roth - trad), 0), sub: 'After-tax value at withdrawal, same take-home pay' }, stats: [['Traditional, after tax', F.money(trad, 0)], ['Roth, after tax', F.money(roth, 0)], ['Traditional before tax', F.money(g.bal, 0)], ['Tax saved up front (yearly)', F.money(refund, 0)]], chart: { type: 'donut', center: best === 'Roth IRA' ? 'Roth' : 'Traditional', centerSub: 'comes out ahead', parts: [['Traditional after tax', trad], ['Roth after tax', roth]] },
      note: 'Comparison keeps your take-home pay equal: the Roth contribution is reduced by the tax you would have saved with a traditional IRA. If your tax rate in retirement is lower than now, traditional usually wins; if higher, Roth usually wins.' };
  },
  how: ['Enter your yearly contribution and years to retirement.', 'Enter your tax rate today and your expected tax rate in retirement.', 'Compare after-tax values of the two account types.'],
  formula: 'Traditional after tax = balance × (1 − retirement tax rate)\nRoth = balance from (contribution − tax saved today), tax-free',
  faq: [['Traditional or Roth?', 'If you expect a lower tax rate in retirement, traditional tends to win. If higher, Roth tends to win. If equal, they come out the same.'], ['What is the 2026 IRA limit?', '$7,500, or $8,600 if you are 50 or older.'], ['Are traditional IRA contributions always deductible?', 'Not if you or your spouse have a workplace plan and your income is above certain limits.']],
  related: ['roth-ira-calculator', '401k-calculator', 'rmd-calculator', 'retirement-calculator'],
});

const RMDT = { 72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6, 106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9, 116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3, 120: 2.0 };
const RMD = rt({
  slug: 'rmd-calculator', name: 'RMD Calculator', short: 'Required minimum distribution',
  title: 'RMD Calculator: Required Minimum Distribution (Uniform Lifetime Table) | Easytoolkit',
  desc: 'Calculate your required minimum distribution from a traditional IRA or 401(k) using the IRS Uniform Lifetime Table, with a projection of future years.',
  keywords: ['RMD calculator', 'required minimum distribution calculator', 'IRA RMD calculator', '401k RMD', 'RMD age 73 75'],
  h1: 'RMD Calculator', intro: 'After a certain age you must take money out of traditional retirement accounts each year. Enter your age and balance to see your minimum and a projection for future years.',
  fields: [I('age', 'Your age this year', 75, { min: 72, max: 115 }), M('bal', 'Account balance on Dec 31 last year', 500000), P('rate', 'Expected return on what remains', 5, { max: 20, step: 0.1 }), I('yrs', 'Years to project', 10, { min: 1, max: 40 })],
  compute(v, F) {
    const rows = []; let bal = v.bal, tot = 0, first = null;
    for (let i = 0; i < v.yrs; i++) { const age = v.age + i; if (age > 120) break; const d = RMDT[Math.min(age, 120)], r = bal / d; if (i === 0) first = { d, r }; rows.push([age, F.money(bal, 0), F.num(d, 1), F.money(r, 0)]); tot += r; bal = (bal - r) * (1 + v.rate / 100); }
    return { raw: first, main: { label: 'Required minimum this year', value: F.money(first.r), sub: `Distribution period ${first.d} years` }, stats: [['Monthly equivalent', F.money(first.r / 12)], ['Percent of balance', F.pct(first.r / v.bal * 100, 2)], [`Total over ${rows.length} years`, F.money(tot, 0)]], tables: [{ title: 'Projected RMDs', cols: ['Age', 'Balance', 'Divisor', 'RMD'], rows }], note: 'RMDs start at age 73 (born 1951 to 1959) or 75 (born 1960 or later). Roth IRAs have no RMD during the owner\'s life. If your spouse is your sole beneficiary and more than 10 years younger, a different table applies.' };
  },
  how: ['Enter your age this year.', 'Enter your account balance on December 31 of last year.', 'We divide it by the IRS distribution period for your age and project future years.'],
  formula: 'RMD = account balance on Dec 31 of prior year ÷ distribution period from the IRS Uniform Lifetime Table',
  faq: [['When do RMDs start?', 'At age 73 for people born 1951 to 1959, and at age 75 for those born in 1960 or later.'], ['What if I miss an RMD?', 'The penalty is 25% of the amount not taken, reduced to 10% if corrected promptly.'], ['Do I take RMDs from every account?', 'Calculate each IRA, but you can withdraw the total from one IRA. 401(k) plans must each pay their own RMD.']],
  related: ['ira-calculator', 'roth-ira-calculator', '401k-calculator', 'income-tax-calculator'],
});

const PENSION = rt({
  slug: 'pension-calculator', name: 'Pension Calculator', short: 'Monthly benefit and lump sum vs annuity',
  title: 'Pension Calculator: Monthly Benefit & Lump Sum vs Annuity | Easytoolkit',
  desc: 'Estimate your defined-benefit pension from years of service and final salary, and compare it with a lump-sum offer.',
  keywords: ['pension calculator', 'defined benefit pension calculator', 'pension lump sum vs annuity', 'pension benefit formula', 'retirement pension'],
  h1: 'Pension Calculator', intro: 'Many pensions pay a share of your final salary for each year you worked. Estimate your benefit, then see whether a lump sum offer beats the monthly payments.',
  fields: [M('sal', 'Final average salary', 80000, { min: 1 }), N('svc', 'Years of service', 28, { min: 0, max: 60, step: 0.5, half: true }), P('mult', 'Benefit per year of service', 1.75, { half: true, max: 5, step: 0.05 }), I('ret', 'Retire at age', 62, { half: true, min: 40, max: 80 }), I('life', 'Expected lifespan', 90, { half: true, min: 60, max: 110 }), P('cola', 'Yearly cost-of-living increase', 2, { half: true, max: 10, step: 0.1 }), P('disc', 'Discount rate (your investment return)', 5, { half: true, max: 20, step: 0.1 }), M('lump', 'Lump sum offered (optional)', 0)],
  compute(v, F) {
    const ann = v.sal * v.svc * v.mult / 100, N = v.life - v.ret; if (N <= 0) return { error: 'Lifespan must be higher than retirement age.' }; const c = v.cola / 100, d = v.disc / 100;
    const pv = d === c ? ann * N : ann * (1 - Math.pow((1 + c) / (1 + d), N)) / (d - c) * (1 + d), repl = ann / v.sal * 100, tot = c === 0 ? ann * N : ann * (Math.pow(1 + c, N) - 1) / c;
    return { raw: { ann, pv }, main: { label: 'Yearly pension', value: F.money(ann, 0), sub: `${F.money(ann / 12, 0)} per month · ${F.pct(repl, 1)} of final salary` }, stats: [['Total over retirement', F.money(tot, 0)], ['Value today of all payments', F.money(pv, 0)], ['Lump sum offered', v.lump > 0 ? F.money(v.lump, 0) : '—'], ['Better choice', v.lump > 0 ? (v.lump > pv ? 'Lump sum (at this discount rate)' : 'Monthly pension') : '—']], note: 'This is a simplified estimate. Your plan may reduce benefits for early retirement, apply caps or offer survivor options.' };
  },
  how: ['Enter your final average salary, years of service and the plan\'s multiplier.', 'Enter your retirement age, expected lifespan and cost-of-living adjustment.', 'If you were offered a lump sum, enter it to compare.'],
  formula: 'Yearly pension = final average salary × years of service × multiplier\nValue today = Σ payments ÷ (1 + discount rate)ᵗ',
  faq: [['Lump sum or monthly pension?', 'A lump sum gives flexibility and can be left to heirs, but you take the investment and longevity risk. A pension gives guaranteed income for life.'], ['What multiplier is typical?', 'Many plans use 1% to 2.5% of final average salary per year of service.'], ['What is a COLA?', 'Cost-of-living adjustment: a yearly increase to keep up with inflation.']],
  related: ['retirement-calculator', 'annuity-calculator', 'social-security-calculator', 'present-value-calculator'],
});

const SOCSEC = rt({
  slug: 'social-security-calculator', name: 'Social Security Calculator', short: 'Benefit by claiming age',
  title: 'Social Security Calculator: Best Age to Claim & Benefit by Age | Easytoolkit',
  desc: 'See how claiming Social Security at 62 to 70 changes your monthly benefit and total lifetime income, with break-even ages.',
  keywords: ['Social Security calculator', 'when to claim Social Security', 'Social Security at 62 vs 67 vs 70', 'Social Security break-even age', 'full retirement age'],
  h1: 'Social Security Calculator', intro: 'Your monthly benefit depends on when you start. Enter the amount you would get at full retirement age (from your SSA statement) and compare claiming from 62 to 70.',
  fields: [I('by', 'Year you were born', 1975, { min: 1930, max: 2010 }), M('pia', 'Monthly benefit at full retirement age', 2400, { hint: 'Find this on your statement at ssa.gov/myaccount.' }), I('life', 'Expected lifespan', 87, { min: 63, max: 110 }), P('cola', 'Yearly cost-of-living increase', 2.3, { max: 10, step: 0.1 })],
  compute(v, F) {
    const fra = v.by <= 1937 ? 780 : v.by <= 1942 ? 780 + (v.by - 1937) * 2 : v.by <= 1954 ? 792 : v.by >= 1960 ? 804 : 792 + (v.by - 1954) * 2; // months
    const adj = (m) => { const d = m - fra; if (d >= 0) return 1 + Math.min(d, 840 - fra) * (2 / 3) / 100; const e = -d; return e <= 36 ? 1 - e * 5 / 900 : 1 - 36 * 5 / 900 - (e - 36) * 5 / 1200; };
    const ages = [62, 63, 64, 65, 66, 67, 68, 69, 70], rows = []; let best = null; const c = v.cola / 100;
    const cum = (start, mo) => { let tot = 0, b = mo; for (let a = start; a < v.life; a++) { tot += b * 12; b *= 1 + c; } return tot; };
    for (const a of ages) { const m = a * 12; if (m < 744) continue; const f = adj(m), mo = v.pia * f, lt = cum(a, mo); rows.push([a, F.money(mo, 0), F.pct(f * 100, 1), F.money(lt, 0), a]); if (!best || lt > best.lt) best = { a, lt, mo }; }
    const at62 = rows[0], fraYr = Math.floor(fra / 12), fraMo = fra % 12;
    return { raw: { fra, rows }, main: { label: `Highest lifetime total if you live to ${v.life}`, value: `Claim at ${best.a}`, sub: `${F.money(best.mo, 0)} per month · ${F.money(best.lt, 0)} total` }, stats: [['Full retirement age', `${fraYr}${fraMo ? ' and ' + fraMo + ' months' : ''}`], ['Benefit at 62', at62[1]], ['Benefit at 70', rows[rows.length - 1][1]], ['Increase waiting 62 → 70', F.pct((adj(840) / adj(744) - 1) * 100, 0)]], tables: [{ title: 'Benefit by claiming age', cols: ['Claim at age', 'Monthly benefit', '% of full benefit', `Total through age ${v.life}`], rows: rows.map(r => r.slice(0, 4)) }], note: 'Simplified: ignores taxes, earnings limits before full retirement age, spousal and survivor benefits, and investment return on early payments.' };
  },
  how: ['Enter your birth year to get your full retirement age.', 'Enter your monthly benefit at full retirement age from your Social Security statement.', 'Compare monthly benefits and lifetime totals for claiming ages 62 to 70.'],
  formula: 'Claiming early: −5/9 of 1% per month for the first 36 months, −5/12 of 1% after that\nClaiming late: +2/3 of 1% per month after full retirement age, up to age 70',
  faq: [['What is full retirement age?', '67 for anyone born in 1960 or later, and 66 to 67 for those born from 1943 to 1959.'], ['Should I claim at 62?', 'Claiming early gives a smaller check for life. It may make sense if you need the money or have a shorter life expectancy.'], ['Does waiting beyond 70 help?', 'No. Benefits stop increasing at 70.']],
  related: ['retirement-calculator', 'pension-calculator', 'income-tax-calculator', 'annuity-calculator'],
});

const ANNUITY = rt({
  slug: 'annuity-calculator', name: 'Annuity Calculator', short: 'Savings phase and income phase',
  title: 'Annuity Calculator: Accumulation & Payout | Easytoolkit',
  desc: 'See how an annuity grows while you pay in and how much income it can pay out later.',
  keywords: ['annuity calculator', 'annuity growth calculator', 'fixed annuity calculator', 'annuity income calculator', 'immediate annuity'],
  h1: 'Annuity Calculator', intro: 'An annuity has two phases: you save, then you receive income. Enter both to see the balance at the end of saving and the income it can pay.',
  fields: [M('p0', 'Starting amount', 25000), M('dep', 'Monthly deposit', 500), P('rate', 'Rate while saving', 4.5, { max: 20, step: 0.05 }), yrs('yrs', 'Years of saving', 15), P('prate', 'Rate while paying out', 4, { max: 20, step: 0.05 }), yrs('pyrs', 'Years of payments', 20)],
  compute(v, F) {
    const g = growth(v.p0, v.dep, v.rate, v.yrs, 12), r = v.prate / 1200, n = v.pyrs * 12, p = pmt(g.bal, r, n), tot = p * n;
    return { raw: { bal: g.bal, p }, main: { label: 'Monthly income in the payout phase', value: F.money(p), sub: `For ${v.pyrs} years from ${F.money(g.bal, 0)}` }, stats: [['Balance after saving', F.money(g.bal, 0)], ['Total deposits', F.money(g.contrib, 0)], ['Total payments received', F.money(tot, 0)], ['Total growth', F.money(tot - g.contrib, 0)]], chart: { type: 'line', label: 'Annuity balance', xLabel: 'years', series: [{ name: 'Balance', area: true, pts: [...g.pts, ...amortize(g.bal, r, n).rows.filter(x => x.i % 12 === 0).map(x => [v.yrs + x.i / 12, x.bal])] }] } };
  },
  how: ['Enter your starting amount, monthly deposit, rate and years of saving.', 'Enter the rate and number of years of the payout phase.', 'Read the monthly income the annuity can pay.'],
  formula: 'Balance = P(1 + r)ⁿ + D((1 + r)ⁿ − 1) ÷ r\nPayout = balance × r ÷ (1 − (1 + r)⁻ᵐ)',
  faq: [['What is an annuity?', 'A contract, usually with an insurer, that turns savings into a stream of payments.'], ['Fixed or variable?', 'Fixed annuities pay a set rate. Variable annuities invest in funds, so returns and income can vary.'], ['Are there fees?', 'Many annuities have fees and surrender charges. Read the contract carefully.']],
  related: ['annuity-payout-calculator', 'retirement-calculator', 'future-value-calculator', 'present-value-calculator'],
});

const ANNPAY = rt({
  slug: 'annuity-payout-calculator', name: 'Annuity Payout Calculator', short: 'Income from a lump sum',
  title: 'Annuity Payout Calculator: Income from a Lump Sum | Easytoolkit',
  desc: 'Find the payment an annuity can provide from a lump sum, or how long a payment will last. Choose a set term or forever.',
  keywords: ['annuity payout calculator', 'annuity payment calculator', 'how long will my money last', 'lump sum to income', 'perpetuity calculator'],
  h1: 'Annuity Payout Calculator', intro: 'Turn a lump sum into steady income. Find the payment for a set number of years, how long a chosen payment lasts, or the forever (perpetuity) income that never touches the principal.',
  fields: [S('mode', 'Find', 'pay', [['pay', 'The payment for a set term'], ['term', 'How long a payment lasts'], ['perp', 'Income that lasts forever']]), M('bal', 'Lump sum', 500000, { min: 1 }), P('rate', 'Interest rate', 5, { max: 30, step: 0.05 }), yrs('yrs', 'Years', 25, { show: v => v.mode === 'pay' }), M('pay', 'Monthly payment wanted', 3000, { show: v => v.mode === 'term' }), S('freq', 'Payments', '12', [['12', 'Monthly'], ['4', 'Quarterly'], ['1', 'Yearly']])],
  compute(v, F) {
    const f = +v.freq, r = v.rate / 100 / f; if (v.mode === 'perp') { const p = v.bal * r; return { raw: { p }, main: { label: `${f === 12 ? 'Monthly' : f === 4 ? 'Quarterly' : 'Yearly'} income forever`, value: F.money(p), sub: 'Principal stays intact' }, stats: [['Yearly income', F.money(p * f)], ['Yield on lump sum', F.pct(v.rate, 2)]] }; }
    if (v.mode === 'pay') { const n = v.yrs * f, p = pmt(v.bal, r, n); return { raw: { p }, main: { label: `${f === 12 ? 'Monthly' : f === 4 ? 'Quarterly' : 'Yearly'} payment`, value: F.money(p), sub: `For ${v.yrs} years` }, stats: [['Total received', F.money(p * n, 0)], ['Interest portion', F.money(p * n - v.bal, 0)], ['Yearly income', F.money(p * f, 0)]], chart: { type: 'donut', center: F.money(p * n, 0), centerSub: 'total', parts: [['Lump sum', v.bal], ['Interest', Math.max(p * n - v.bal, 0)]] } }; }
    const n = nperLoanLocal(v.bal, v.pay, r); if (!isFinite(n)) return { error: `A payment of ${F.money(v.pay)} is no more than the interest the lump sum earns, so the money would last forever. Try a larger payment.` };
    return { raw: { n }, main: { label: 'Money lasts', value: F.ym(Math.ceil(n) / f * 12), sub: `${Math.ceil(n)} payments of ${F.money(v.pay)}` }, stats: [['Total received', F.money(v.pay * n, 0)], ['Interest earned', F.money(v.pay * n - v.bal, 0)]] };
  },
  how: ['Choose what to find: the payment, how long it lasts, or forever income.', 'Enter the lump sum and interest rate.', 'Enter the years or the payment you want.'],
  formula: 'Payment = lump sum × r ÷ (1 − (1 + r)⁻ⁿ)\nForever income = lump sum × r',
  faq: [['How long will my money last?', 'Choose "How long a payment lasts" and enter the payment you want. If the payment is not more than the interest, it lasts forever.'], ['Is this the same as an insurance annuity?', 'Insurers also price in how long you are expected to live and their margin, so real quotes differ.']],
  related: ['annuity-calculator', 'retirement-calculator', 'present-value-calculator', 'pension-calculator'],
});
function nperLoanLocal(P, pay, r) { if (r === 0) return P / pay; const x = 1 - P * r / pay; return x <= 0 ? Infinity : -Math.log(x) / Math.log(1 + r); }

const COLLEGE = rt({
  slug: 'college-cost-calculator', name: 'College Cost Calculator', short: 'Future tuition and how much to save',
  title: 'College Cost Calculator: Future Tuition & Savings Plan | Easytoolkit',
  desc: 'Project the future cost of college with tuition inflation and see how much to save each month to cover it.',
  keywords: ['college cost calculator', 'college savings calculator', '529 calculator', 'tuition inflation calculator', 'how much to save for college'],
  h1: 'College Cost Calculator', intro: 'College costs rise faster than prices in general. Enter today\'s yearly cost, how far away it is and what you have saved to see the gap and the monthly saving that closes it.',
  fields: [M('cost', 'Yearly cost today (tuition, housing, books)', 30000), I('start', 'Years until college starts', 12, { min: 0, max: 25, half: true }), I('len', 'Years of college', 4, { min: 1, max: 10, half: true }), P('infl', 'Yearly cost increase', 4, { max: 20, step: 0.1, half: true }), P('rate', 'Return on savings', 6, { max: 20, step: 0.1, half: true }), M('saved', 'Saved so far', 8000), M('dep', 'Monthly saving', 300), P('cover', 'Share of cost you want to cover', 100, { max: 100 })],
  compute(v, F) {
    let total = 0, pvAtStart = 0; for (let y = 0; y < v.len; y++) { const c = v.cost * Math.pow(1 + v.infl / 100, v.start + y); total += c; pvAtStart += c / Math.pow(1 + v.rate / 100, y); }
    const target = pvAtStart * v.cover / 100, g = growth(v.saved, v.dep, v.rate, v.start, 12), gap = target - g.bal, mr = monthlyRate(v.rate, 12), n = v.start * 12;
    const need = gap > 0 ? (n > 0 ? gap / (mr === 0 ? n : (Math.pow(1 + mr, n) - 1) / mr) : gap) : 0;
    return { raw: { total, target, bal: g.bal }, main: { label: 'Total cost of college', value: F.money(total * v.cover / 100, 0), sub: `Year-one bill ${F.money(v.cost * Math.pow(1 + v.infl / 100, v.start), 0)}` }, stats: [['Saved by start date', F.money(g.bal, 0)], [gap > 0 ? 'Savings gap' : 'Ahead of target', F.money(Math.abs(gap), 0)], ['Extra monthly saving needed', F.money(need)], ['Cost of year 1 today', F.money(v.cost, 0)]], chart: { type: 'donut', center: F.money(total * v.cover / 100, 0), centerSub: 'total', parts: [['Savings by start', Math.min(g.bal, target)], ['Still to fund', Math.max(gap, 0)]] }, note: 'The target is the lump sum needed on the first day of college, assuming savings keep earning the return while you pay each year\'s bill.' };
  },
  how: ['Enter the current yearly cost and how many years until college.', 'Enter your savings so far, monthly saving and expected return.', 'Check the gap and the extra monthly amount needed.'],
  formula: 'Future yearly cost = cost today × (1 + cost inflation)^years\nTarget = Σ yearly costs discounted to the start date',
  faq: [['How fast does college cost rise?', 'Historically 3% to 6% a year, faster than general inflation.'], ['What is a 529 plan?', 'A US tax-advantaged account where savings grow tax-free when used for qualified education costs.'], ['Should I cover 100%?', 'Not necessarily. Many families cover part with savings, part with aid and part from income.']],
  related: ['savings-calculator', 'student-loan-calculator', 'investment-calculator', 'inflation-calculator'],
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

window.ETK_CALCS=[AMORT2,APR,AUTO,AUTOLEASE,BOAT,BUSINESS,CARD,CARDS,CASHBACK,CONSOL,DEBTP,DTI,LEASE,LOAN,PAYMENT,PERSONAL,REPAY,STUDENT,AFFORD,AMORT,DOWN,MORTGAGE,PAYOFF,CAMORT,FHA,HEL,HELOC,REALEST,REFI,RENT,RENTALP,RENTBUY,UKMORT,VA,ANNPAY,ANNUITY,COLLEGE,IRA,K401,PENSION,RETIRE,RMD,ROTH,SOCSEC,AVGRET,BOND,CD,COMPOUND,CURRENCY,FV,INFL,INTEREST,INVEST,IRATE,IRR,MUTUAL,PAYBACK,PV,ROI,SAVINGS,SIMPLE,TVM,BUDGET,COMMISSION,DEPREC,DISCOUNT,ESTATE,INCTAX,MARGIN,MARRIAGE,PAYCHECK,PERCENTOFF,SALARY,SALESTAX,VAT].filter(function(x){return x&&x.slug});
})();
