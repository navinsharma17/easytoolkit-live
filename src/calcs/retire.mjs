import { pmt, fvLump, fvAnn, pvAnn, amortize } from './lib.mjs';
import { M, P, N, I, S, yrs } from './kit.mjs';
import { growth, monthlyRate } from './saving.mjs';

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

export const RETIRE = rt({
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

export const K401 = rt({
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

export const ROTH = rt({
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

export const IRA = rt({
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
export const RMD = rt({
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

export const PENSION = rt({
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

export const SOCSEC = rt({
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

export const ANNUITY = rt({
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

export const ANNPAY = rt({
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

export const COLLEGE = rt({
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
