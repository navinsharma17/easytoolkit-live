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



const H = (slug, name, short, intro, fields, compute, o) => T('health', 'Health & Fitness', { slug, name, short, intro, fields, compute, ...o });
const hUnits = S('u', 'Units', 'us', [['us', 'US (ft, in, lb)'], ['me', 'Metric (cm, kg)']]);
const hHeight = [N('ft', 'Height (ft)', 5, { min: 1, max: 8, dp: 0, half: true, show: v => v.u === 'us' }), N('inch', 'Height (in)', 9, { min: 0, max: 11.99, half: true, show: v => v.u === 'us' }), N('cm', 'Height (cm)', 175, { min: 50, max: 260, show: v => v.u === 'me' })];
const hWeight = (def = 160, defKg = 72, id = 'w', label = 'Weight') => [N(id + 'lb', label + ' (lb)', def, { min: 1, max: 1500, show: v => v.u === 'us' }), N(id + 'kg', label + ' (kg)', defKg, { min: 1, max: 700, show: v => v.u === 'me' })];
const cmOf = v => v.u === 'us' ? (v.ft * 12 + v.inch) * 2.54 : v.cm;
const kgOf = (v, id = 'w') => v.u === 'us' ? v[id + 'lb'] * 0.45359237 : v[id + 'kg'];
const sexF = S('sex', 'Sex', 'm', [['m', 'Male'], ['f', 'Female']], { half: true });
const fmtKg = (v, F, kg) => v.u === 'us' ? F.num(kg / 0.45359237, 1) + ' lb' : F.num(kg, 1) + ' kg';
const dis = 'This calculator is for general information and is not medical advice.';
const bmiOf = (kg, cm) => kg / Math.pow(cm / 100, 2);
const bmiCat = b => b < 16 ? 'Severe thinness' : b < 17 ? 'Moderate thinness' : b < 18.5 ? 'Mild thinness' : b < 25 ? 'Normal weight' : b < 30 ? 'Overweight' : b < 35 ? 'Obese (class 1)' : b < 40 ? 'Obese (class 2)' : 'Obese (class 3)';

const BMI = H('bmi-calculator', 'BMI Calculator', 'Body mass index with healthy weight range',
  'Find your body mass index (BMI), see which category it falls in and the weight range that counts as healthy for your height.',
  [hUnits, ...hHeight, ...hWeight(), I('age', 'Age', 30, { min: 2, max: 120, half: true }), sexF],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), b = bmiOf(kg, cm), lo = 18.5 * (cm / 100) ** 2, hi = 24.9 * (cm / 100) ** 2, ideal = (lo + hi) / 2; return { raw: { b, lo, hi }, main: { label: 'Your BMI', value: F.num(b, 1), sub: bmiCat(b) }, stats: [['Healthy weight range', `${fmtKg(v, F, lo)} to ${fmtKg(v, F, hi)}`], ['BMI Prime', F.num(b / 25, 2)], ['Ponderal index', F.num(kg / Math.pow(cm / 100, 3), 1) + ' kg/m³'], [b > 24.9 ? 'To reach BMI 24.9' : b < 18.5 ? 'To reach BMI 18.5' : 'Distance from mid-range', b > 24.9 ? 'lose ' + fmtKg(v, F, kg - hi) : b < 18.5 ? 'gain ' + fmtKg(v, F, lo - kg) : fmtKg(v, F, Math.abs(kg - ideal))]], note: v.age < 20 ? 'For children and teens (ages 2 to 19) BMI is judged against age and sex percentiles, so these adult categories do not apply.' : 'BMI does not measure body fat directly. Muscle, age and body shape matter. ' + dis }; },
  { keywords: ['BMI calculator', 'body mass index calculator', 'BMI chart', 'healthy weight for height', 'am I overweight'], how: ['Choose US or metric units.', 'Enter your height and weight.', 'Read your BMI, category and the healthy weight range for your height.'], formula: 'BMI = weight (kg) ÷ height (m)²\nUS: BMI = 703 × weight (lb) ÷ height (in)²', faq: [['What is a healthy BMI?', 'For adults, 18.5 to 24.9 is the healthy range set by the World Health Organization. 25 to 29.9 is overweight and 30 or higher is obese.'], ['Is BMI accurate?', 'It is a quick screen, not a diagnosis. Muscular people can have a high BMI with low body fat, and BMI can miss unhealthy fat distribution.'], ['Does BMI work for children?', 'Children are compared against growth charts by age and sex, not adult cut-offs.']], related: ['body-fat-calculator', 'ideal-weight-calculator', 'healthy-weight-calculator', 'calorie-calculator'] });

const navyBf = (v, cm) => { const inch = x => x / 2.54, h = inch(cm); if (v.sex === 'm') return 495 / (1.0324 - 0.19077 * Math.log10(inch(v.waist) - inch(v.neck)) + 0.15456 * Math.log10(h)) - 450; return 495 / (1.29579 - 0.35004 * Math.log10(inch(v.waist) + inch(v.hip) - inch(v.neck)) + 0.22100 * Math.log10(h)) - 450; };
const circ = [N('neck', 'Neck (cm)', 38, { min: 15, max: 80, half: true }), N('waist', 'Waist at navel (cm)', 85, { min: 30, max: 250, half: true }), N('hip', 'Hips (cm)', 98, { min: 40, max: 250, show: v => v.sex === 'f' })];
const BODYFAT = H('body-fat-calculator', 'Body Fat Calculator', 'Body fat percentage by the US Navy method and BMI',
  'Estimate your body fat percentage from tape measurements using the US Navy method, and compare it with a BMI-based estimate.',
  [sexF, I('age', 'Age', 30, { min: 15, max: 100, half: true }), S('u', 'Height and weight units', 'me', [['me', 'Metric (cm, kg)'], ['us', 'US (ft, in, lb)']]), ...hHeight, ...hWeight(), ...circ],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v); if (v.waist <= v.neck && v.sex === 'm') return { error: 'Waist must be larger than neck.' }; const n = navyBf(v, cm); if (!isFinite(n) || n < 1) return { error: 'These measurements give an impossible result. Check them.' }; const bmi = bmiOf(kg, cm), b2 = 1.2 * bmi + 0.23 * v.age - 10.8 * (v.sex === 'm' ? 1 : 0) - 5.4, fm = kg * n / 100, lean = kg - fm; const cats = v.sex === 'm' ? [[6, 'Essential fat'], [14, 'Athletes'], [18, 'Fitness'], [25, 'Average'], [100, 'Obese']] : [[14, 'Essential fat'], [21, 'Athletes'], [25, 'Fitness'], [32, 'Average'], [100, 'Obese']]; const cat = cats.find(c => n < c[0])[1]; return { raw: { n, b2 }, main: { label: 'Body fat (US Navy method)', value: F.pct(n, 1), sub: cat }, stats: [['Fat mass', fmtKg(v, F, fm)], ['Lean mass', fmtKg(v, F, lean)], ['BMI method estimate', F.pct(b2, 1)], ['BMI', F.num(bmi, 1)]], chart: { type: 'donut', center: F.pct(n, 0), centerSub: 'body fat', parts: [['Fat mass', fm], ['Lean mass', lean]] }, note: 'Tape methods are accurate to about ±3 to 4 percentage points. ' + dis }; },
  { keywords: ['body fat calculator', 'body fat percentage', 'navy body fat calculator', 'how to calculate body fat'], how: ['Choose your sex and enter age, height and weight.', 'Measure your neck and waist (and hips for women) with a soft tape.', 'Read your body fat percentage and the fat and lean mass.'], formula: 'Men: 495 ÷ (1.0324 − 0.19077·log10(waist − neck) + 0.15456·log10(height)) − 450\nWomen: 495 ÷ (1.29579 − 0.35004·log10(waist + hip − neck) + 0.22100·log10(height)) − 450\n(measurements in inches)', faq: [['What is a healthy body fat percentage?', 'For men roughly 14% to 24% and for women 21% to 31% is a healthy range, depending on age.'], ['How do I measure correctly?', 'Measure the neck below the larynx, the waist at the navel for men, and at the narrowest point for women, and the hips at the widest point.'], ['Is this as accurate as a DEXA scan?', 'No. DEXA is more precise. This is a convenient estimate.']], related: ['bmi-calculator', 'lean-body-mass-calculator', 'army-body-fat-calculator', 'ideal-weight-calculator'] });

const armyMax = (age, sex) => sex === 'm' ? (age < 21 ? 20 : age < 28 ? 22 : age < 40 ? 24 : 26) : (age < 21 ? 30 : age < 28 ? 32 : age < 40 ? 34 : 36);
const ARMYBF = H('army-body-fat-calculator', 'Army Body Fat Calculator', 'Tape test body fat against Army standards',
  'Estimate your body fat with the Army tape-test formula and compare it with the maximum allowed for your age and sex.',
  [sexF, I('age', 'Age', 25, { min: 17, max: 70, half: true }), N('hin', 'Height (inches)', 70, { min: 40, max: 90, half: true }), N('neck', 'Neck (inches)', 15, { min: 8, max: 30, half: true }), N('waist', 'Waist or abdomen (inches)', 34, { min: 20, max: 70, half: true }), N('hip', 'Hip (inches)', 38, { min: 20, max: 70, show: v => v.sex === 'f' })],
  (v, F) => { let bf; if (v.sex === 'm') { if (v.waist <= v.neck) return { error: 'Abdomen must be larger than neck.' }; bf = 86.010 * Math.log10(v.waist - v.neck) - 70.041 * Math.log10(v.hin) + 36.76; } else { bf = 163.205 * Math.log10(v.waist + v.hip - v.neck) - 97.684 * Math.log10(v.hin) - 78.387; } const mx = armyMax(v.age, v.sex), ok = bf <= mx; return { raw: { bf, mx }, main: { label: 'Estimated body fat', value: F.pct(bf, 1), sub: ok ? `Within the ${mx}% standard` : `Above the ${mx}% standard` }, stats: [['Maximum allowed', F.pct(mx, 0)], [ok ? 'Margin' : 'Over by', F.pct(Math.abs(mx - bf), 1)], ['Age group', v.age < 21 ? '17–20' : v.age < 28 ? '21–27' : v.age < 40 ? '28–39' : '40+']], note: 'Based on the Army tape-test formulas and screening standards. Official assessments follow current Army regulations and are done by trained staff.' }; },
  { keywords: ['army body fat calculator', 'army tape test calculator', 'military body fat calculator', 'ABCP body fat'], how: ['Select sex and enter age and height in inches.', 'Enter neck, waist and (for women) hip measurements in inches.', 'Compare the result with the maximum for your age group.'], formula: 'Men: 86.010·log10(abdomen − neck) − 70.041·log10(height) + 36.76\nWomen: 163.205·log10(waist + hip − neck) − 97.684·log10(height) − 78.387', faq: [['What are the Army body fat limits?', 'Men: 20% (ages 17 to 20), 22% (21 to 27), 24% (28 to 39), 26% (40+). Women: 30%, 32%, 34% and 36%.'], ['Where do I measure the waist?', 'Men at the navel, women at the narrowest point of the natural waist.'], ['Is this official?', 'No. It follows the published formulas but is not an official assessment.']], related: ['body-fat-calculator', 'bmi-calculator', 'lean-body-mass-calculator', 'one-rep-max-calculator'] });

const IDEAL = H('ideal-weight-calculator', 'Ideal Weight Calculator', 'Ideal body weight by four classic formulas',
  'Compare ideal body weight from the Devine, Robinson, Miller and Hamwi formulas, plus the BMI-based healthy range.',
  [hUnits, ...hHeight, sexF, I('age', 'Age', 30, { min: 18, max: 100, half: true })],
  (v, F) => { const cm = cmOf(v), over = Math.max(cm / 2.54 - 60, 0), m = v.sex === 'm'; const d = (m ? 50 : 45.5) + 2.3 * over, r = (m ? 52 : 49) + (m ? 1.9 : 1.7) * over, mi = (m ? 56.2 : 53.1) + (m ? 1.41 : 1.36) * over, h = (m ? 48 : 45.5) + (m ? 2.7 : 2.2) * over, avg = (d + r + mi + h) / 4, lo = 18.5 * (cm / 100) ** 2, hi = 24.9 * (cm / 100) ** 2; return { raw: { d, r, mi, h }, main: { label: 'Average ideal weight', value: fmtKg(v, F, avg), sub: `Healthy BMI range: ${fmtKg(v, F, lo)} to ${fmtKg(v, F, hi)}` }, stats: [['Devine (1974)', fmtKg(v, F, d)], ['Robinson (1983)', fmtKg(v, F, r)], ['Miller (1983)', fmtKg(v, F, mi)], ['Hamwi (1964)', fmtKg(v, F, h)]], note: 'These formulas were made for adults at least 5 feet (152 cm) tall. ' + dis }; },
  { keywords: ['ideal weight calculator', 'ideal body weight', 'Devine formula', 'Robinson formula', 'what should I weigh'], how: ['Choose units and enter your height.', 'Choose your sex.', 'Compare the four formulas and the BMI-based range.'], formula: 'Devine: 50 kg (men) or 45.5 kg (women) + 2.3 kg per inch over 5 ft\nRobinson: 52 + 1.9 or 49 + 1.7 per inch over 5 ft\nMiller: 56.2 + 1.41 or 53.1 + 1.36 per inch over 5 ft\nHamwi: 48 + 2.7 or 45.5 + 2.2 per inch over 5 ft', faq: [['Which formula is best?', 'None is perfect. They give similar answers for average builds, so look at the range, not one number.'], ['Is ideal weight the same as healthy weight?', 'Not exactly. Healthy weight is a range based on BMI. Frame size, muscle and age also matter.']], related: ['healthy-weight-calculator', 'bmi-calculator', 'body-fat-calculator', 'calorie-calculator'] });

const HEALTHYW = H('healthy-weight-calculator', 'Healthy Weight Calculator', 'Your healthy weight range and how far you are from it',
  'Find the weight range that is healthy for your height and see how much you would need to gain or lose to be inside it.',
  [hUnits, ...hHeight, ...hWeight()],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), lo = 18.5 * (cm / 100) ** 2, hi = 24.9 * (cm / 100) ** 2, st = kg > hi ? `Lose ${fmtKg(v, F, kg - hi)} or more` : kg < lo ? `Gain ${fmtKg(v, F, lo - kg)} or more` : 'You are in the healthy range'; return { raw: { lo, hi }, main: { label: 'Healthy weight range', value: `${fmtKg(v, F, lo)} to ${fmtKg(v, F, hi)}`, sub: st }, stats: [['Your BMI', F.num(bmiOf(kg, cm), 1)], ['Category', bmiCat(bmiOf(kg, cm))], ['A 5% loss would be', fmtKg(v, F, kg * 0.05)], ['A 10% loss would be', fmtKg(v, F, kg * 0.10)]], note: 'Even a 5% to 10% weight loss can improve blood pressure, blood sugar and cholesterol for people above a healthy weight. ' + dis }; },
  { keywords: ['healthy weight calculator', 'healthy weight range', 'healthy weight for my height', 'what is a healthy weight'], how: ['Enter your height.', 'Enter your current weight.', 'See your healthy range and what to gain or lose.'], formula: 'Healthy range = BMI 18.5 to 24.9 × height (m)²', faq: [['What is a healthy weight?', 'A weight with a BMI from 18.5 to 24.9 for adults.'], ['Is the same range right for everyone?', 'No. Older adults may do well slightly above this range, and athletes may be above it with healthy body fat.']], related: ['bmi-calculator', 'ideal-weight-calculator', 'overweight-calculator', 'calorie-calculator'] });

const leanF = (v, kg, cm) => { const m = v.sex === 'm'; return { Boer: m ? 0.407 * kg + 0.267 * cm - 19.2 : 0.252 * kg + 0.473 * cm - 48.3, James: m ? 1.1 * kg - 128 * (kg / cm) ** 2 : 1.07 * kg - 148 * (kg / cm) ** 2, Hume: m ? 0.3281 * kg + 0.33929 * cm - 29.5336 : 0.29569 * kg + 0.41813 * cm - 43.2933 }; };
const LEAN = H('lean-body-mass-calculator', 'Lean Body Mass Calculator', 'Lean mass by the Boer, James and Hume formulas',
  'Lean body mass is everything in your body that is not fat. Estimate it with three well-known formulas.',
  [hUnits, ...hHeight, ...hWeight(), sexF],
  (v, F) => { const kg = kgOf(v), cm = cmOf(v), l = leanF(v, kg, cm), avg = (l.Boer + l.James + l.Hume) / 3; return { raw: { l, avg }, main: { label: 'Average lean body mass', value: fmtKg(v, F, avg), sub: `About ${F.pct((1 - avg / kg) * 100, 1)} body fat` }, stats: [['Boer', fmtKg(v, F, l.Boer)], ['James', fmtKg(v, F, l.James)], ['Hume', fmtKg(v, F, l.Hume)], ['Fat mass (average)', fmtKg(v, F, kg - avg)]], chart: { type: 'donut', center: fmtKg(v, F, avg), centerSub: 'lean', parts: [['Lean mass', avg], ['Fat mass', Math.max(kg - avg, 0)]] }, note: dis }; },
  { keywords: ['lean body mass calculator', 'lean mass', 'Boer formula', 'fat free mass calculator'], how: ['Enter height and weight.', 'Choose your sex.', 'Compare the three formulas and the average.'], formula: 'Boer (men): 0.407·W + 0.267·H − 19.2\nBoer (women): 0.252·W + 0.473·H − 48.3\nJames (men): 1.1·W − 128·(W÷H)²\nJames (women): 1.07·W − 148·(W÷H)²\nW in kg, H in cm', faq: [['What is lean body mass?', 'Your total weight minus fat: muscle, bone, organs and water.'], ['Why is it useful?', 'It helps set protein targets, estimate calorie needs and track fitness progress.']], related: ['body-fat-calculator', 'bmr-calculator', 'protein-calculator', 'bmi-calculator'] });

const OVERW = H('overweight-calculator', 'Overweight Calculator', 'How much weight you need to lose to reach a healthy BMI',
  'See how many pounds or kilograms above a healthy weight you are, and how long it could take to get there at a safe pace.',
  [hUnits, ...hHeight, ...hWeight(200, 91), N('rate', 'Weekly loss target', 1, { min: 0.1, max: 3, step: 0.1, hint: 'In lb (US) or kg (metric) per week. 0.5 to 1 kg (1 to 2 lb) is a common safe pace.' })],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), b = bmiOf(kg, cm), hi = 24.9 * (cm / 100) ** 2, over = kg - hi, kgPerWk = v.u === 'us' ? v.rate * 0.45359237 : v.rate; if (over <= 0) return { raw: { over }, main: { label: 'Above a healthy weight by', value: 'Not overweight', sub: `BMI ${F.num(b, 1)} (${bmiCat(b)})` }, stats: [['Healthy maximum', fmtKg(v, F, hi)]], note: dis }; const wks = over / kgPerWk; return { raw: { over, wks }, main: { label: 'Above a healthy weight by', value: fmtKg(v, F, over), sub: `BMI ${F.num(b, 1)} · ${bmiCat(b)}` }, stats: [['Healthy maximum weight', fmtKg(v, F, hi)], ['Time at your pace', `${F.num(wks, 0)} weeks`], ['Daily calorie deficit needed', F.num(kgPerWk * 7700 / 7, 0) + ' kcal'], ['Percent of body weight', F.pct(over / kg * 100, 1)]], note: dis }; },
  { keywords: ['overweight calculator', 'how overweight am I', 'how much weight to lose', 'weight loss calculator'], how: ['Enter your height and current weight.', 'Set the weekly loss you are aiming for.', 'See how much is above a healthy BMI and the time it could take.'], formula: 'Excess = weight − 24.9 × height (m)²\nDaily deficit ≈ weekly loss (kg) × 7,700 ÷ 7', faq: [['How fast should I lose weight?', 'About 0.5 to 1 kg (1 to 2 lb) a week is considered sustainable for most people.'], ['What is 7,700?', 'Roughly the calories in 1 kg of body fat. It is a rule of thumb; real results vary.']], related: ['bmi-calculator', 'calorie-calculator', 'healthy-weight-calculator', 'tdee-calculator'] });

const ANOREXIC = H('anorexic-bmi-calculator', 'Anorexic BMI Calculator', 'BMI underweight categories and weight to reach 18.5',
  'See how a low BMI is classified by the World Health Organization, and how much weight would bring you to a healthy minimum. If you are worried about your eating, support is available.',
  [hUnits, ...hHeight, ...hWeight(100, 45), I('age', 'Age', 25, { min: 15, max: 100 })],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), b = bmiOf(kg, cm), lo = 18.5 * (cm / 100) ** 2; const sev = b < 15 ? 'Very severe thinness' : bmiCat(b); return { raw: { b }, main: { label: 'Your BMI', value: F.num(b, 1), sub: b < 18.5 ? sev : 'Not underweight' }, stats: [['Minimum healthy weight (BMI 18.5)', fmtKg(v, F, lo)], [b < 18.5 ? 'Below that by' : 'Above that by', fmtKg(v, F, Math.abs(kg - lo))], ['WHO thinness grades', 'Mild 17–18.4 · Moderate 16–16.9 · Severe under 16']], note: 'A low BMI alone does not diagnose an eating disorder, and a normal BMI does not rule one out. If food, weight or body image feel overwhelming, please talk to a doctor or a trusted person. In the US you can call or text the 988 line, or search "eating disorder helpline" for your country. ' + dis }; },
  { keywords: ['anorexic BMI calculator', 'underweight BMI', 'BMI underweight categories', 'severe thinness BMI'], how: ['Enter your height and weight.', 'Read your BMI and the underweight grade.', 'See the weight at the lower edge of the healthy range.'], formula: 'BMI = weight (kg) ÷ height (m)²\nHealthy minimum = 18.5 × height (m)²', faq: [['What BMI is considered underweight?', 'Under 18.5. Under 17 is moderate thinness and under 16 is severe thinness.'], ['Is BMI used to diagnose anorexia?', 'No. Diagnosis is clinical. Doctors look at eating behaviour, weight history and health, not BMI alone.'], ['Where can I get help?', 'Contact a doctor, a counsellor, or an eating disorder helpline in your country. Early help makes recovery more likely.']], related: ['bmi-calculator', 'healthy-weight-calculator', 'calorie-calculator', 'bmr-calculator'] });

const BODYTYPE = H('body-type-calculator', 'Body Type Calculator', 'Frame size and waist-to-hip body shape',
  'Find your body frame size from your wrist and your shape from your waist-to-hip ratio.',
  [sexF, N('h', 'Height (cm)', 170, { min: 100, max: 230, half: true }), N('wrist', 'Wrist circumference (cm)', 16.5, { min: 8, max: 30, half: true }), N('waist', 'Waist (cm)', 80, { min: 40, max: 200, half: true }), N('hip', 'Hip (cm)', 98, { min: 50, max: 220, half: true })],
  (v, F) => { const r = (v.h / 2.54) / (v.wrist / 2.54), fr = v.sex === 'm' ? (r > 10.4 ? 'Small frame' : r >= 9.6 ? 'Medium frame' : 'Large frame') : (r > 11 ? 'Small frame' : r >= 10.1 ? 'Medium frame' : 'Large frame'), whr = v.waist / v.hip, risk = v.sex === 'm' ? (whr < 0.9 ? 'Low' : whr < 1 ? 'Moderate' : 'High') : (whr < 0.8 ? 'Low' : whr < 0.86 ? 'Moderate' : 'High'), shape = whr >= (v.sex === 'm' ? 0.95 : 0.85) ? 'Apple shape (more weight around the middle)' : 'Pear shape (more weight around the hips)'; return { raw: { r, whr }, main: { label: 'Frame size', value: fr, sub: `Height-to-wrist ratio ${F.num(r, 2)}` }, stats: [['Waist-to-hip ratio', F.num(whr, 2)], ['Shape', shape], ['Health risk from WHR', risk]], note: 'WHO risk thresholds: waist-to-hip ratio above 0.90 for men and 0.85 for women signals higher health risk. ' + dis }; },
  { keywords: ['body type calculator', 'body frame size calculator', 'waist to hip ratio calculator', 'apple or pear body shape'], how: ['Choose your sex and enter your height.', 'Measure your wrist, waist and hips with a tape.', 'Read your frame size and shape.'], formula: 'Frame ratio = height ÷ wrist circumference\nWaist-to-hip ratio = waist ÷ hip', faq: [['How do I measure my wrist?', 'Wrap a tape around the narrowest part of your wrist, just above the bone.'], ['What is a good waist-to-hip ratio?', 'Under 0.90 for men and under 0.85 for women is generally lower risk.']], related: ['bmi-calculator', 'body-fat-calculator', 'ideal-weight-calculator', 'body-surface-area-calculator'] });

const BSA = H('body-surface-area-calculator', 'Body Surface Area Calculator', 'BSA by Mosteller, DuBois, Haycock and Gehan-George',
  'Body surface area is used in medicine to dose some drugs and compare heart and kidney measurements. Compare four common formulas.',
  [hUnits, ...hHeight, ...hWeight()],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), mo = Math.sqrt(cm * kg / 3600), du = 0.007184 * Math.pow(kg, 0.425) * Math.pow(cm, 0.725), ha = 0.024265 * Math.pow(kg, 0.5378) * Math.pow(cm, 0.3964), gg = 0.0235 * Math.pow(kg, 0.51456) * Math.pow(cm, 0.42246); return { raw: { mo, du, ha, gg }, main: { label: 'BSA (Mosteller)', value: F.num(mo, 2) + ' m²', sub: `Average of four formulas: ${F.num((mo + du + ha + gg) / 4, 2)} m²` }, stats: [['DuBois & DuBois', F.num(du, 2) + ' m²'], ['Haycock', F.num(ha, 2) + ' m²'], ['Gehan & George', F.num(gg, 2) + ' m²']], note: 'For information only. Drug doses must be set by a clinician. ' + dis }; },
  { keywords: ['body surface area calculator', 'BSA calculator', 'Mosteller formula', 'DuBois BSA'], how: ['Enter height and weight.', 'Read BSA from each formula.'], formula: 'Mosteller: √(height cm × weight kg ÷ 3600)\nDuBois: 0.007184 × W^0.425 × H^0.725', faq: [['What is BSA used for?', 'Chemotherapy and other dosing, burn assessment, and indexing cardiac output.'], ['Which formula is standard?', 'Mosteller is the simplest and most widely used. The others give very similar results for adults.']], related: ['bmi-calculator', 'body-fat-calculator', 'gfr-calculator', 'lean-body-mass-calculator'] });

const actF = S('act', 'Activity level', '1.375', [['1.2', 'Sedentary (little or no exercise)'], ['1.375', 'Light (1 to 3 days a week)'], ['1.55', 'Moderate (3 to 5 days a week)'], ['1.725', 'Very active (6 to 7 days a week)'], ['1.9', 'Extra active (hard training or physical job)']]);
const mifflin = (kg, cm, age, sex) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
const stat = [sexF, I('age', 'Age', 30, { min: 15, max: 100, half: true }), hUnits, ...hHeight, ...hWeight()];
const CALORIE = H('calorie-calculator', 'Calorie Calculator', 'Daily calories to lose, maintain or gain weight',
  'Estimate how many calories you need each day to maintain, lose or gain weight, based on your body and activity level.',
  [...stat, actF, S('goal', 'Goal', 'lose', [['lose', 'Lose weight'], ['keep', 'Maintain weight'], ['gain', 'Gain weight']])],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), bmr = mifflin(kg, cm, v.age, v.sex), tdee = bmr * v.act, min = v.sex === 'm' ? 1500 : 1200; const t = [['Mild weight loss (0.25 kg / 0.5 lb a week)', tdee - 250], ['Weight loss (0.5 kg / 1 lb a week)', tdee - 500], ['Fast weight loss (1 kg / 2 lb a week)', tdee - 1000], ['Mild weight gain (0.25 kg / 0.5 lb a week)', tdee + 250], ['Weight gain (0.5 kg / 1 lb a week)', tdee + 500]]; const goal = v.goal === 'keep' ? tdee : v.goal === 'lose' ? tdee - 500 : tdee + 500; return { raw: { bmr, tdee, goal }, main: { label: v.goal === 'keep' ? 'Calories to maintain weight' : v.goal === 'lose' ? 'Calories to lose about 0.5 kg (1 lb) a week' : 'Calories to gain about 0.5 kg (1 lb) a week', value: F.num(goal, 0) + ' kcal/day', sub: `Maintenance ${F.num(tdee, 0)} kcal · BMR ${F.num(bmr, 0)} kcal` }, stats: [['BMR (resting)', F.num(bmr, 0) + ' kcal'], ['Maintenance (TDEE)', F.num(tdee, 0) + ' kcal'], ['Lose 0.5 kg / week', F.num(tdee - 500, 0) + ' kcal'], ['Gain 0.5 kg / week', F.num(tdee + 500, 0) + ' kcal']], tables: [{ title: 'Calories by goal', cols: ['Goal', 'Calories per day'], rows: [['Maintain weight', F.num(tdee, 0)], ...t.map(x => [x[0], F.num(x[1], 0)])] }], note: goal < min && v.goal === 'lose' ? `That is below ${min} kcal, which is generally the lowest level advised without medical supervision. ${dis}` : dis }; },
  { keywords: ['calorie calculator', 'daily calorie needs', 'how many calories should I eat', 'calorie deficit calculator', 'maintenance calories'], how: ['Enter sex, age, height and weight.', 'Pick the activity level that fits a normal week.', 'Choose your goal. The calculator shows daily calories and a full table.'], formula: 'BMR (Mifflin-St Jeor) = 10·kg + 6.25·cm − 5·age + 5 (men) or −161 (women)\nCalories to maintain = BMR × activity factor', faq: [['How many calories do I need?', 'Most adults need roughly 1,600 to 3,000 a day, depending on size, age and activity.'], ['How many calories make a pound?', 'About 3,500 calories equal one pound of body fat, so a 500 kcal daily deficit loses about a pound a week.'], ['Is the Mifflin-St Jeor equation accurate?', 'It is one of the most accurate for most people, within about 10%.']], related: ['bmr-calculator', 'tdee-calculator', 'macro-calculator', 'calories-burned-calculator'] });

const BMR = H('bmr-calculator', 'BMR Calculator', 'Basal metabolic rate by three equations',
  'Your basal metabolic rate (BMR) is the energy your body burns at rest. Compare the Mifflin-St Jeor, Harris-Benedict and Katch-McArdle equations.',
  [...stat, P('bf', 'Body fat (optional, for Katch-McArdle)', 0, { max: 70, step: 0.5, opt: true })],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), m = v.sex === 'm', mf = mifflin(kg, cm, v.age, v.sex), hb = m ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * v.age : 447.593 + 9.247 * kg + 3.098 * cm - 4.330 * v.age, km = v.bf > 0 ? 370 + 21.6 * kg * (1 - v.bf / 100) : null; return { raw: { mf, hb, km }, main: { label: 'BMR (Mifflin-St Jeor)', value: F.num(mf, 0) + ' kcal/day', sub: `${F.num(mf * 4.184, 0)} kJ per day` }, stats: [['Harris-Benedict (revised)', F.num(hb, 0) + ' kcal'], ['Katch-McArdle', km ? F.num(km, 0) + ' kcal' : 'Add body fat %'], ['Per hour', F.num(mf / 24, 0) + ' kcal'], ['Sedentary maintenance', F.num(mf * 1.2, 0) + ' kcal']], note: dis }; },
  { keywords: ['BMR calculator', 'basal metabolic rate calculator', 'resting metabolic rate', 'Mifflin-St Jeor calculator', 'Harris Benedict'], how: ['Enter sex, age, height and weight.', 'Optionally add body fat percent for the Katch-McArdle result.', 'Compare the three equations.'], formula: 'Mifflin-St Jeor: 10·kg + 6.25·cm − 5·age + 5 (men) / −161 (women)\nHarris-Benedict (men): 88.362 + 13.397·kg + 4.799·cm − 5.677·age\nKatch-McArdle: 370 + 21.6 × lean mass (kg)', faq: [['What is BMR?', 'The calories your body needs to stay alive at rest: breathing, circulation and cell repair.'], ['BMR vs RMR?', 'They are nearly the same. RMR is measured under slightly less strict conditions.'], ['How can I raise my BMR?', 'Building muscle slightly raises BMR. Crash diets lower it.']], related: ['calorie-calculator', 'tdee-calculator', 'macro-calculator', 'lean-body-mass-calculator'] });

const TDEE = H('tdee-calculator', 'TDEE Calculator', 'Total daily energy expenditure by activity level',
  'Your total daily energy expenditure (TDEE) is BMR plus everything you do all day. See it for every activity level.',
  [...stat, actF],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), bmr = mifflin(kg, cm, v.age, v.sex), t = bmr * v.act, lv = [['Sedentary', 1.2], ['Lightly active', 1.375], ['Moderately active', 1.55], ['Very active', 1.725], ['Extra active', 1.9]]; return { raw: { bmr, t }, main: { label: 'Your TDEE', value: F.num(t, 0) + ' kcal/day', sub: `BMR ${F.num(bmr, 0)} kcal × ${v.act}` }, stats: [['Weight loss (−500)', F.num(t - 500, 0) + ' kcal'], ['Weight gain (+500)', F.num(t + 500, 0) + ' kcal'], ['Per week', F.num(t * 7, 0) + ' kcal']], tables: [{ title: 'TDEE by activity level', cols: ['Activity level', 'Multiplier', 'Calories per day'], rows: lv.map(l => [l[0], l[1], F.num(bmr * l[1], 0)]) }], note: dis }; },
  { keywords: ['TDEE calculator', 'total daily energy expenditure', 'maintenance calories calculator', 'daily calorie burn'], how: ['Enter your sex, age, height and weight.', 'Select your activity level.', 'Read your TDEE and the table for every level.'], formula: 'TDEE = BMR × activity multiplier\nMultipliers: 1.2, 1.375, 1.55, 1.725, 1.9', faq: [['What is TDEE?', 'The total calories you burn in a day including exercise and daily movement.'], ['How do I use TDEE?', 'Eat below it to lose weight, at it to maintain, and above it to gain.'], ['Which activity level should I choose?', 'Be honest and pick lower if unsure. Most people overestimate.']], related: ['calorie-calculator', 'bmr-calculator', 'macro-calculator', 'calories-burned-calculator'] });

const DIETS = [['bal', 'Balanced (45% carbs, 25% protein, 30% fat)', [45, 25, 30]], ['mod', 'Moderate carb (40 / 30 / 30)', [40, 30, 30]], ['low', 'Lower carb (25 / 35 / 40)', [25, 35, 40]], ['keto', 'Keto (5 / 25 / 70)', [5, 25, 70]], ['hp', 'High protein (35 / 40 / 25)', [35, 40, 25]]];
const MACRO = H('macro-calculator', 'Macro Calculator', 'Daily grams of protein, carbs and fat',
  'Turn your calorie target into grams of protein, carbohydrate and fat. Pick a diet style, or let the calculator choose calories from your body and goal.',
  [...stat, actF, S('goal', 'Goal', 'keep', [['lose', 'Lose weight (−20%)'], ['keep', 'Maintain'], ['gain', 'Gain weight (+10%)']]), S('diet', 'Diet style', 'mod', DIETS.map(d => [d[0], d[1]]))],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), t = mifflin(kg, cm, v.age, v.sex) * v.act, cal = v.goal === 'lose' ? t * 0.8 : v.goal === 'gain' ? t * 1.1 : t, [c, p, f] = DIETS.find(d => d[0] === v.diet)[2], g = [cal * c / 100 / 4, cal * p / 100 / 4, cal * f / 100 / 9]; return { raw: { cal, g }, main: { label: 'Daily calories', value: F.num(cal, 0) + ' kcal', sub: `Protein ${F.num(g[1], 0)} g · Carbs ${F.num(g[0], 0)} g · Fat ${F.num(g[2], 0)} g` }, stats: [['Carbohydrates', `${F.num(g[0], 0)} g (${c}%)`], ['Protein', `${F.num(g[1], 0)} g (${p}%)`], ['Fat', `${F.num(g[2], 0)} g (${f}%)`], ['Protein per kg', F.num(g[1] / kg, 2) + ' g/kg']], chart: { type: 'donut', center: F.num(cal, 0), centerSub: 'kcal', parts: [['Carbs (kcal)', cal * c / 100], ['Protein (kcal)', cal * p / 100], ['Fat (kcal)', cal * f / 100]] }, note: dis }; },
  { keywords: ['macro calculator', 'macronutrient calculator', 'protein carbs fat calculator', 'keto macro calculator', 'macros for weight loss'], how: ['Enter your body details and activity.', 'Choose a goal and diet style.', 'Read your daily calories and grams of each macro.'], formula: 'Calories = TDEE × goal factor\nCarbs and protein: 4 kcal per gram, fat: 9 kcal per gram\nGrams = calories × share ÷ kcal per gram', faq: [['What are macros?', 'Macronutrients: protein, carbohydrates and fat. They supply all your calories.'], ['How much protein do I need?', 'About 1.2 to 2.2 g per kg of body weight for active people, depending on goals.'], ['Is keto safe?', 'It can work for some people but is restrictive. Talk to a doctor first if you have health conditions.']], related: ['calorie-calculator', 'protein-calculator', 'carbohydrate-calculator', 'fat-intake-calculator'] });

const calField = N('cal', 'Daily calories', 2200, { min: 800, max: 8000, dp: 0 });
const CARB = H('carbohydrate-calculator', 'Carbohydrate Calculator', 'Daily carb range from your calorie target',
  'The recommended carbohydrate range is 45% to 65% of calories. See how many grams that is for you, or for a lower-carb approach.',
  [calField, S('style', 'Approach', 'std', [['std', 'Standard (45–65%)'], ['low', 'Lower carb (20–45%)'], ['vlow', 'Very low carb / keto (under 10%)']])],
  (v, F) => { const [a, b] = v.style === 'std' ? [45, 65] : v.style === 'low' ? [20, 45] : [5, 10]; return { raw: { lo: v.cal * a / 400, hi: v.cal * b / 400 }, main: { label: 'Daily carbohydrates', value: `${F.num(v.cal * a / 400, 0)} to ${F.num(v.cal * b / 400, 0)} g`, sub: `${a}% to ${b}% of ${F.num(v.cal, 0)} kcal` }, stats: [['Per meal (3 meals)', `${F.num(v.cal * a / 1200, 0)} to ${F.num(v.cal * b / 1200, 0)} g`], ['Fiber goal', F.num(v.cal / 1000 * 14, 0) + ' g'], ['Calories from carbs', `${F.num(v.cal * a / 100, 0)} to ${F.num(v.cal * b / 100, 0)} kcal`]], note: dis }; },
  { keywords: ['carbohydrate calculator', 'carb calculator', 'how many carbs per day', 'low carb calculator'], how: ['Enter your daily calories.', 'Choose a carb approach.', 'Read the grams per day and per meal.'], formula: 'Carb grams = calories × carb share ÷ 4', faq: [['How many carbs per day?', 'Dietary guidelines suggest 45% to 65% of calories. That is 225 to 325 g on a 2,000 kcal diet.'], ['What is the fiber goal?', 'About 14 g of fiber per 1,000 kcal.']], related: ['macro-calculator', 'protein-calculator', 'fat-intake-calculator', 'calorie-calculator'] });

const PROTEIN = H('protein-calculator', 'Protein Calculator', 'Daily protein in grams for your goal',
  'Find your daily protein target from your weight and activity, and how to spread it across meals.',
  [hUnits, ...hWeight(), S('goal', 'Your goal', 'act', [['sed', 'General health (sedentary)'], ['act', 'Active or regular exercise'], ['str', 'Build muscle'], ['cut', 'Lose fat and keep muscle'], ['end', 'Endurance athlete']]), I('meals', 'Meals per day', 4, { min: 1, max: 8 })],
  (v, F) => { const kg = kgOf(v), r = { sed: [0.8, 1.0], act: [1.2, 1.6], str: [1.6, 2.2], cut: [1.8, 2.4], end: [1.2, 1.6] }[v.goal], lo = kg * r[0], hi = kg * r[1]; return { raw: { lo, hi }, main: { label: 'Daily protein', value: `${F.num(lo, 0)} to ${F.num(hi, 0)} g`, sub: `${r[0]} to ${r[1]} g per kg of body weight` }, stats: [['Per meal', `${F.num(lo / v.meals, 0)} to ${F.num(hi / v.meals, 0)} g`], ['Calories from protein', `${F.num(lo * 4, 0)} to ${F.num(hi * 4, 0)} kcal`], ['RDA minimum (0.8 g/kg)', F.num(kg * 0.8, 0) + ' g']], note: 'People with kidney disease should talk to a doctor before raising protein. ' + dis }; },
  { keywords: ['protein calculator', 'how much protein do I need', 'daily protein intake', 'protein for muscle gain'], how: ['Enter your weight.', 'Pick the goal that fits you.', 'Read the daily range and what to eat per meal.'], formula: 'Protein = body weight (kg) × grams per kg\nRDA = 0.8 g/kg; athletes 1.2–2.2 g/kg', faq: [['How much protein do I need to build muscle?', 'Research supports about 1.6 to 2.2 g per kg per day.'], ['Is too much protein harmful?', 'For healthy people, intakes up to about 2 g/kg are considered safe.']], related: ['macro-calculator', 'calorie-calculator', 'lean-body-mass-calculator', 'carbohydrate-calculator'] });

const FATINT = H('fat-intake-calculator', 'Fat Intake Calculator', 'Daily fat grams and saturated fat limit',
  'Dietary guidelines suggest 20% to 35% of calories from fat. See your range in grams and your saturated fat limit.',
  [calField, P('pct', 'Share of calories from fat', 30, { min: 10, max: 75, step: 1 })],
  (v, F) => { const g = v.cal * v.pct / 100 / 9, lo = v.cal * 0.2 / 9, hi = v.cal * 0.35 / 9; return { raw: { g, lo, hi }, main: { label: 'Fat per day', value: F.num(g, 0) + ' g', sub: `Recommended range ${F.num(lo, 0)} to ${F.num(hi, 0)} g` }, stats: [['Saturated fat limit (10%)', F.num(v.cal * 0.1 / 9, 0) + ' g'], ['Heart-health limit (6%)', F.num(v.cal * 0.06 / 9, 0) + ' g'], ['Calories from fat', F.num(v.cal * v.pct / 100, 0) + ' kcal']], note: dis }; },
  { keywords: ['fat intake calculator', 'daily fat intake', 'how much fat per day', 'saturated fat limit'], how: ['Enter your daily calories.', 'Choose the share of calories from fat.', 'Read grams of total and saturated fat.'], formula: 'Fat grams = calories × fat share ÷ 9', faq: [['How much fat should I eat?', 'Guidelines suggest 20% to 35% of calories, mostly from unsaturated fats.'], ['How much saturated fat?', 'Less than 10% of calories, or under 6% for heart health.']], related: ['macro-calculator', 'carbohydrate-calculator', 'protein-calculator', 'calorie-calculator'] });

const METS = { 'Walking (3.5 mph, brisk)': 4.3, 'Walking (4.5 mph, very brisk)': 7.0, 'Running (5 mph)': 8.3, 'Running (6 mph)': 9.8, 'Running (8 mph)': 11.8, 'Cycling (12–14 mph)': 8.0, 'Cycling (leisure)': 4.0, 'Swimming (laps, moderate)': 5.8, 'Swimming (laps, vigorous)': 9.8, 'Hiking': 6.0, 'Yoga': 2.5, 'Weight training': 3.5, 'HIIT / circuit training': 8.0, 'Dancing': 5.0, 'Rowing machine': 7.0, 'Jump rope': 11.8, 'Basketball': 8.0, 'Soccer': 7.0, 'Tennis': 7.3, 'Elliptical': 5.0, 'Housework': 3.3 };
const BURN = H('calories-burned-calculator', 'Calories Burned Calculator', 'Calories burned by 20+ activities',
  'Estimate calories burned during exercise using MET values for your weight and the time you spend.',
  [hUnits, ...hWeight(), S('act', 'Activity', 'Running (6 mph)', Object.keys(METS).map(k => [k, k])), I('min', 'Duration (minutes)', 30, { min: 1, max: 1440 })],
  (v, F) => { const kg = kgOf(v), met = METS[v.act], kcal = met * kg * v.min / 60; return { raw: { kcal }, main: { label: 'Calories burned', value: F.num(kcal, 0) + ' kcal', sub: `${v.act} for ${v.min} minutes (MET ${met})` }, stats: [['Per hour', F.num(met * kg, 0) + ' kcal'], ['Per minute', F.num(met * kg / 60, 1) + ' kcal'], ['Kilojoules', F.num(kcal * 4.184, 0) + ' kJ']], tables: [{ title: `Same ${v.min} minutes, other activities`, cols: ['Activity', 'Calories'], rows: Object.entries(METS).map(([k, m]) => [k, F.num(m * kg * v.min / 60, 0)]) }], note: 'MET values come from the Compendium of Physical Activities. Real burn varies with fitness, intensity and body composition.' }; },
  { keywords: ['calories burned calculator', 'exercise calorie calculator', 'MET calculator', 'calories burned running', 'calories burned walking'], how: ['Enter your weight.', 'Choose an activity and duration.', 'Read calories burned and compare other activities.'], formula: 'Calories = MET × weight (kg) × hours', faq: [['What is a MET?', 'A metabolic equivalent: how many times more energy an activity uses than resting. Walking briskly is about 4 METs.'], ['Is it accurate?', 'It is an estimate that can be off by 20% either way.']], related: ['calorie-calculator', 'tdee-calculator', 'pace-calculator', 'target-heart-rate-calculator'] });

const WW = H('weight-watcher-points-calculator', 'Weight Watcher Points Calculator', 'Classic food points from calories, fat and fiber',
  'Calculate food points with the classic points formula: calories, fat and fiber. Current Weight Watchers (WW) programs use a different, private system, so use the official app for those.',
  [N('cal', 'Calories', 250, { min: 0, max: 5000, dp: 0 }), N('fat', 'Total fat (g)', 8, { min: 0, max: 500 }), N('fiber', 'Dietary fiber (g)', 3, { min: 0, max: 100 })],
  (v, F) => { const raw = v.cal / 50 + v.fat / 12 - Math.min(v.fiber, 4) / 5, pts = Math.max(Math.round(raw), 0); return { raw: { raw, pts }, main: { label: 'Points', value: String(pts), sub: `Unrounded ${F.num(raw, 2)}` }, stats: [['Fiber counted (max 4 g)', F.num(Math.min(v.fiber, 4), 1) + ' g'], ['Calories ÷ 50', F.num(v.cal / 50, 2)], ['Fat ÷ 12', F.num(v.fat / 12, 2)]], note: 'This is the original classic formula, not the current WW (Weight Watchers) points. WW is a trademark of its owner and this site is not affiliated.' }; },
  { keywords: ['weight watchers points calculator', 'WW points calculator', 'food points calculator', 'classic points formula'], how: ['Enter calories, fat and fiber from the food label.', 'Read the points value.'], formula: 'Points = calories ÷ 50 + fat (g) ÷ 12 − fiber (g, max 4) ÷ 5, rounded', faq: [['Is this the current WW points?', 'No. It is the original formula. Current programs use more factors and are not published, so use the official app.'], ['Why is fiber capped?', 'The classic formula counts at most 4 g of fiber per serving.']], related: ['calorie-calculator', 'macro-calculator', 'calories-burned-calculator', 'tdee-calculator'] });

const pace = (s, d) => s / d;
const hms = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0'); };
const PACE = H('pace-calculator', 'Pace Calculator', 'Running pace, time or distance',
  'Calculate your running pace from distance and time, or find the finishing time or distance for a pace. See split times for popular races.',
  [S('mode', 'Find', 'pace', [['pace', 'Pace and speed'], ['time', 'Finish time'], ['dist', 'Distance']]), S('unit', 'Distance unit', 'km', [['km', 'Kilometers'], ['mi', 'Miles']]), N('d', 'Distance', 10, { min: 0.01, max: 1000, show: v => v.mode !== 'dist' }), I('h', 'Hours', 0, { half: true, max: 99, show: v => v.mode !== 'time' }), I('m', 'Minutes', 50, { half: true, max: 59, show: v => v.mode !== 'time' }), I('s', 'Seconds', 0, { half: true, max: 59, show: v => v.mode !== 'time' }), I('pm', 'Pace minutes', 5, { half: true, max: 59, show: v => v.mode !== 'pace' }), I('ps', 'Pace seconds', 0, { half: true, max: 59, show: v => v.mode !== 'pace' })],
  (v, F) => { const u = v.unit === 'km' ? 'km' : 'mi'; let d = v.d, t = v.h * 3600 + v.m * 60 + v.s, p = v.pm * 60 + v.ps; if (v.mode === 'pace') { if (t <= 0 || d <= 0) return { error: 'Enter a distance and a time above zero.' }; p = t / d; } else if (v.mode === 'time') { if (p <= 0) return { error: 'Enter a pace above zero.' }; t = p * d; } else { if (p <= 0 || t <= 0) return { error: 'Enter a time and pace above zero.' }; d = t / p; } const spd = 3600 / p, km = v.unit === 'km' ? d : d * 1.609344, per = v.unit === 'km' ? p : p / 1.609344, perMi = per * 1.609344; const races = [['1 mile', 1.609344], ['5K', 5], ['10K', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]]; return { raw: { p, t, d }, main: v.mode === 'pace' ? { label: `Pace per ${u}`, value: hms(p), sub: `${F.num(spd, 2)} ${u}/h` } : v.mode === 'time' ? { label: 'Finish time', value: hms(t), sub: `Pace ${hms(p)} per ${u}` } : { label: 'Distance', value: F.num(d, 2) + ' ' + u, sub: `At ${hms(p)} per ${u}` }, stats: [['Pace per km', hms(per)], ['Pace per mile', hms(perMi)], ['Speed', `${F.num(km / (t / 3600), 2)} km/h · ${F.num(km / 1.609344 / (t / 3600), 2)} mph`], ['Total time', hms(t)]], tables: [{ title: 'Predicted times at this pace', cols: ['Race', 'Time'], rows: races.map(r => [r[0], hms(per * r[1])]) }] }; },
  { keywords: ['pace calculator', 'running pace calculator', 'marathon pace calculator', 'min per km calculator', '5k pace'], how: ['Choose what to find: pace, finish time or distance.', 'Enter distance, time or pace.', 'Read the result and the table of race times at that pace.'], formula: 'Pace = time ÷ distance\nSpeed = distance ÷ time', faq: [['How do I calculate running pace?', 'Divide your time by your distance. 50 minutes for 10 km is 5:00 per km.'], ['What is a good marathon pace?', 'It depends on level. A 4-hour marathon is about 5:41 per km (9:09 per mile).'], ['km or miles?', 'Switch the unit above. Both paces are always shown.']], related: ['calories-burned-calculator', 'target-heart-rate-calculator', 'one-rep-max-calculator', 'time-calculator'] });

const ORM = H('one-rep-max-calculator', 'One Rep Max Calculator', '1RM from weight and reps, with percentage chart',
  'Estimate your one-rep max from a lighter set using seven formulas, and see the training weights for each percentage.',
  [S('u', 'Unit', 'lb', [['lb', 'Pounds'], ['kg', 'Kilograms']]), N('w', 'Weight lifted', 185, { min: 1, max: 2000 }), I('r', 'Reps completed', 5, { min: 1, max: 30 })],
  (v, F) => { const w = v.w, r = v.r, f = { Epley: r === 1 ? w : w * (1 + r / 30), Brzycki: r >= 37 ? NaN : w * 36 / (37 - r), Lander: w * 100 / (101.3 - 2.67123 * r), Lombardi: w * Math.pow(r, 0.1), Mayhew: w * 100 / (52.2 + 41.9 * Math.exp(-0.055 * r)), "O'Conner": w * (1 + 0.025 * r), Wathan: w * 100 / (48.8 + 53.8 * Math.exp(-0.075 * r)) }; const vals = Object.values(f).filter(isFinite), avg = vals.reduce((a, b) => a + b, 0) / vals.length; return { raw: { f, avg }, main: { label: 'Estimated 1RM', value: F.num(avg, 1) + ' ' + v.u, sub: `Average of ${vals.length} formulas` }, stats: Object.entries(f).map(([k, x]) => [k, F.num(x, 1) + ' ' + v.u]), tables: [{ title: 'Percent of 1RM', cols: ['Percent', 'Weight', 'Typical reps'], rows: [[100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15], [60, 20], [55, 25], [50, 30]].map(([p, rp]) => [p + '%', F.num(avg * p / 100, 1) + ' ' + v.u, rp]) }], note: 'Estimates are most accurate for sets of 10 reps or fewer. Test a true max only with a spotter.' }; },
  { keywords: ['one rep max calculator', '1RM calculator', 'Epley formula', 'Brzycki formula', 'bench press max calculator'], how: ['Enter the weight you lifted and how many reps you did.', 'Read the estimated 1RM from several formulas.', 'Use the percentage table to plan training weights.'], formula: 'Epley: 1RM = w × (1 + reps ÷ 30)\nBrzycki: 1RM = w × 36 ÷ (37 − reps)', faq: [['What is a one rep max?', 'The most weight you can lift once with good form.'], ['Which formula is best?', 'For low reps they agree closely. Use the average.'], ['Is it safe to test a 1RM?', 'Use a spotter or safety bars, warm up well, or just use the estimate.']], related: ['calories-burned-calculator', 'protein-calculator', 'lean-body-mass-calculator', 'target-heart-rate-calculator'] });

const THR = H('target-heart-rate-calculator', 'Target Heart Rate Calculator', 'Heart rate zones with the Karvonen method',
  'Find your maximum heart rate and training zones. Add your resting heart rate to use the more accurate Karvonen (heart rate reserve) method.',
  [I('age', 'Age', 35, { min: 10, max: 100, half: true }), I('rhr', 'Resting heart rate (bpm)', 65, { min: 30, max: 120, half: true }), S('sex', 'Max HR formula', 'tan', [['std', '220 − age (classic)'], ['tan', 'Tanaka: 208 − 0.7 × age'], ['gul', 'Gulati (women): 206 − 0.88 × age']])],
  (v, F) => { const mx = v.sex === 'std' ? 220 - v.age : v.sex === 'tan' ? 208 - 0.7 * v.age : 206 - 0.88 * v.age, hrr = mx - v.rhr, zs = [['Zone 1: very light', .5, .6], ['Zone 2: light (fat burn)', .6, .7], ['Zone 3: moderate (aerobic)', .7, .8], ['Zone 4: hard (threshold)', .8, .9], ['Zone 5: maximum', .9, 1]]; return { raw: { mx }, main: { label: 'Maximum heart rate', value: F.num(mx, 0) + ' bpm', sub: `Heart rate reserve ${F.num(hrr, 0)} bpm` }, stats: [['Moderate exercise (50–70%)', `${F.num(mx * .5, 0)}–${F.num(mx * .7, 0)} bpm`], ['Vigorous exercise (70–85%)', `${F.num(mx * .7, 0)}–${F.num(mx * .85, 0)} bpm`]], tables: [{ title: 'Training zones (Karvonen)', cols: ['Zone', 'Intensity', 'Heart rate'], rows: zs.map(z => [z[0], `${z[1] * 100}–${z[2] * 100}%`, `${F.num(hrr * z[1] + v.rhr, 0)}–${F.num(hrr * z[2] + v.rhr, 0)} bpm`]) }], note: dis }; },
  { keywords: ['target heart rate calculator', 'heart rate zones calculator', 'max heart rate', 'Karvonen formula', 'fat burning heart rate'], how: ['Enter your age and resting heart rate.', 'Choose a maximum heart rate formula.', 'Use the zone table to guide training.'], formula: 'Max HR = 220 − age (or Tanaka 208 − 0.7·age)\nTarget = (max HR − resting HR) × intensity + resting HR', faq: [['How do I measure resting heart rate?', 'Count your pulse for 60 seconds first thing in the morning before getting up.'], ['What is the fat-burning zone?', 'Roughly 60% to 70% of max heart rate, where a higher share of calories comes from fat. Higher zones burn more total calories.'], ['Are these exact?', 'Max heart rate varies by ±10 to 12 bpm between people.']], related: ['calories-burned-calculator', 'pace-calculator', 'one-rep-max-calculator', 'bmr-calculator'] });

const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const fd = (d) => d.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const mkDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const todayIso = () => new Date().toISOString().slice(0, 10);
const lmpDef = () => new Date(Date.now() - 56 * 864e5).toISOString().slice(0, 10);
const PREG = H('pregnancy-calculator', 'Pregnancy Calculator', 'Due date, current week and trimester',
  'Enter the first day of your last period to see your due date, how many weeks pregnant you are today, and key milestones.',
  [D('lmp', 'First day of last period', lmpDef()), I('cyc', 'Average cycle length (days)', 28, { min: 20, max: 45 })],
  (v, F) => { const l = mkDate(v.lmp); if (!l) return { error: 'Enter a valid date.' }; const due = addDays(l, 280 + v.cyc - 28), now = mkDate(todayIso()), days = Math.floor((now - l) / 864e5), wk = Math.floor(days / 7), d = days % 7, tri = wk < 14 ? 'First trimester' : wk < 28 ? 'Second trimester' : 'Third trimester'; const ms = [['Conception (approx.)', addDays(l, v.cyc - 14)], ['End of first trimester (13w6d)', addDays(l, 97)], ['Anatomy scan window (18–22 weeks)', addDays(l, 126)], ['Viability (24 weeks)', addDays(l, 168)], ['Full term begins (37 weeks)', addDays(l, 259 + v.cyc - 28)], ['Due date (40 weeks)', due]]; return { raw: { due, days }, main: { label: 'Estimated due date', value: fd(due), sub: days >= 0 && days <= 300 ? `Today you are ${wk} weeks ${d} days pregnant · ${tri}` : 'Check your date' }, stats: [['Days until due date', String(Math.max(Math.ceil((due - now) / 864e5), 0))], ['Weeks pregnant today', days >= 0 ? `${wk}w ${d}d` : '—'], ['Trimester', days >= 0 ? tri : '—'], ['Conception (approx.)', fd(addDays(l, v.cyc - 14))]], tables: [{ title: 'Key dates', cols: ['Milestone', 'Date'], rows: ms.map(m => [m[0], fd(m[1])]) }], note: 'Only about 5% of babies arrive on their due date. A dating ultrasound is more accurate than a last-period date. ' + dis }; },
  { keywords: ['pregnancy calculator', 'pregnancy due date calculator', 'how many weeks pregnant am I', 'pregnancy week calculator', 'trimester calculator'], how: ['Enter the first day of your last menstrual period.', 'Adjust your cycle length if it is not 28 days.', 'Read your due date, current week and key dates.'], formula: 'Due date = last period + 280 days (Naegele\'s rule)\nAdjusted by (cycle length − 28) days', faq: [['How is a due date calculated?', 'Add 280 days (40 weeks) to the first day of your last period.'], ['How accurate is a due date?', 'It is an estimate. Most babies are born between 37 and 42 weeks.'], ['What are the trimesters?', 'First: weeks 1 to 13. Second: weeks 14 to 27. Third: week 28 to birth.']], related: ['due-date-calculator', 'pregnancy-weight-gain-calculator', 'ovulation-calculator', 'conception-calculator'] });

const IOM = { under: [28, 40, 1, 1.3], normal: [25, 35, 0.8, 1], over: [15, 25, 0.5, 0.7], obese: [11, 20, 0.4, 0.6] };
const PREGW = H('pregnancy-weight-gain-calculator', 'Pregnancy Weight Gain Calculator', 'Recommended gain by week (IOM guidelines)',
  'See the weight gain recommended for your pregnancy based on your pre-pregnancy BMI, and the expected range at your current week.',
  [hUnits, ...hHeight, ...hWeight(140, 64, 'w', 'Pre-pregnancy weight'), I('wk', 'Current week of pregnancy', 20, { min: 1, max: 42 }), S('tw', 'Pregnancy', '1', [['1', 'One baby'], ['2', 'Twins']])],
  (v, F) => { const cm = cmOf(v), kg = kgOf(v), b = bmiOf(kg, cm), k = b < 18.5 ? 'under' : b < 25 ? 'normal' : b < 30 ? 'over' : 'obese'; let lo, hi, wlo, whi; if (v.tw === '1') { [lo, hi, wlo, whi] = IOM[k]; } else { [lo, hi] = { under: [null, null], normal: [37, 54], over: [31, 50], obese: [25, 42] }[k]; wlo = null; } if (lo == null) return { error: 'The IOM does not give a twin-pregnancy range for an underweight BMI. Please ask your care provider.' }; const first = [1, 4.5]; const w = v.wk; let eLo, eHi; if (w <= 13) { eLo = first[0] * w / 13; eHi = first[1] * w / 13; } else if (v.tw === '1') { eLo = first[0] + (w - 13) * wlo; eHi = first[1] + (w - 13) * whi; } else { eLo = lo * w / 40 * 0.9; eHi = hi * w / 40 * 1.0; } eLo = Math.min(eLo, lo); eHi = Math.min(eHi, hi); const cv = x => v.u === 'us' ? x : x * 0.45359237, un = v.u === 'us' ? 'lb' : 'kg'; return { raw: { b, lo, hi }, main: { label: 'Recommended total gain', value: `${F.num(cv(lo), 0)} to ${F.num(cv(hi), 0)} ${un}`, sub: `Pre-pregnancy BMI ${F.num(b, 1)} (${bmiCat(b)})` }, stats: [[`Expected by week ${w}`, `${F.num(cv(eLo), 1)} to ${F.num(cv(eHi), 1)} ${un}`], ['Weight range at that point', `${fmtKg(v, F, kg + (eLo * 0.45359237))} to ${fmtKg(v, F, kg + (eHi * 0.45359237))}`], v.tw === '1' ? ['Weekly gain, 2nd and 3rd trimester', `${F.num(cv(wlo), 1)} to ${F.num(cv(whi), 1)} ${un}`] : ['Twins', 'Gain roughly 1.0 to 1.5 lb a week after week 20']], note: 'Based on Institute of Medicine (2009) guidelines. Your own provider may advise a different range. ' + dis }; },
  { keywords: ['pregnancy weight gain calculator', 'how much weight to gain during pregnancy', 'IOM weight gain guidelines', 'pregnancy weight chart'], how: ['Enter your height and weight before pregnancy.', 'Enter your current week and whether you carry one baby or twins.', 'Read the recommended total and the range for this week.'], formula: 'Total gain range depends on pre-pregnancy BMI:\nUnderweight 28–40 lb · Normal 25–35 · Overweight 15–25 · Obese 11–20', faq: [['How much weight should I gain?', 'About 25 to 35 lb (11.5 to 16 kg) if you started at a normal BMI with one baby.'], ['How fast?', 'About 1 to 4.5 lb in the first trimester, then roughly a pound a week for normal BMI.'], ['What if I gain too little or too much?', 'Talk to your provider. Both can affect you and your baby.']], related: ['pregnancy-calculator', 'due-date-calculator', 'bmi-calculator', 'calorie-calculator'] });

const DUE = H('due-date-calculator', 'Due Date Calculator', 'Due date from last period, conception, IVF or ultrasound',
  'Calculate your baby\'s due date from your last period, conception date, IVF transfer date or an ultrasound.',
  [S('m', 'Calculate from', 'lmp', [['lmp', 'First day of last period'], ['con', 'Conception date'], ['ivf3', 'IVF transfer (day 3 embryo)'], ['ivf5', 'IVF transfer (day 5 embryo)'], ['us', 'Ultrasound']]), D('d', 'Date', lmpDef()), I('cyc', 'Cycle length (days)', 28, { min: 20, max: 45, show: v => v.m === 'lmp' }), I('uw', 'Weeks at ultrasound', 8, { half: true, min: 4, max: 40, show: v => v.m === 'us' }), I('ud', 'Days', 0, { half: true, min: 0, max: 6, show: v => v.m === 'us' })],
  (v, F) => { const d = mkDate(v.d); if (!d) return { error: 'Enter a valid date.' }; let due; if (v.m === 'lmp') due = addDays(d, 280 + v.cyc - 28); else if (v.m === 'con') due = addDays(d, 266); else if (v.m === 'ivf3') due = addDays(d, 263); else if (v.m === 'ivf5') due = addDays(d, 261); else due = addDays(d, 280 - (v.uw * 7 + v.ud)); const now = mkDate(todayIso()), lmp = addDays(due, -280), days = Math.floor((now - lmp) / 864e5); return { raw: { due }, main: { label: 'Estimated due date', value: fd(due), sub: days >= 0 && days < 300 ? `Now ${Math.floor(days / 7)} weeks ${days % 7} days` : '' }, stats: [['Estimated conception', fd(addDays(due, -266))], ['Start of week 37', fd(addDays(lmp, 259))], ['Estimated last period', fd(lmp)], ['Days to go', String(Math.max(Math.ceil((due - now) / 864e5), 0))]], note: dis }; },
  { keywords: ['due date calculator', 'baby due date calculator', 'IVF due date calculator', 'conception due date', 'ultrasound due date'], how: ['Choose how you want to calculate.', 'Enter the date (and weeks if from an ultrasound).', 'Read your due date and key dates.'], formula: 'LMP: +280 days\nConception: +266 days\nIVF day 5 transfer: +261 days · day 3: +263 days', faq: [['Which method is most accurate?', 'An early ultrasound (before 14 weeks) is usually the most accurate. IVF dates are also very precise.'], ['Why does a longer cycle shift my date?', 'Ovulation happens later in a longer cycle, so the due date moves later by the extra days.']], related: ['pregnancy-calculator', 'conception-calculator', 'pregnancy-conception-calculator', 'ovulation-calculator'] });

const PCONC = H('pregnancy-conception-calculator', 'Pregnancy Conception Calculator', 'Working back from a due date to conception',
  'Know your due date? Find when conception most likely happened and the window of days to consider.',
  [D('due', 'Due date', new Date(Date.now() + 224 * 864e5).toISOString().slice(0, 10))],
  (v, F) => { const due = mkDate(v.due); if (!due) return { error: 'Enter a valid date.' }; const c = addDays(due, -266); return { raw: { c }, main: { label: 'Most likely conception date', value: fd(c), sub: `Window ${fd(addDays(c, -5))} to ${fd(addDays(c, 1))}` }, stats: [['Estimated last period', fd(addDays(due, -280))], ['Fertile window opened', fd(addDays(c, -5))], ['Implantation (about)', fd(addDays(c, 8))], ['Positive test possible from', fd(addDays(c, 14))]], note: 'Sperm can live up to five days, so intercourse in the days before ovulation can lead to conception. Dates are estimates. ' + dis }; },
  { keywords: ['pregnancy conception calculator', 'when did I conceive', 'conception date calculator', 'conception date from due date'], how: ['Enter your due date.', 'Read the likely conception date and the window around it.'], formula: 'Conception ≈ due date − 266 days\nWindow: 5 days before to 1 day after ovulation', faq: [['How do I find the conception date?', 'Subtract 266 days (38 weeks) from your due date.'], ['Can I know the exact day?', 'Only if you know the date of ovulation or an IVF transfer. Otherwise it is an estimate within a few days.']], related: ['conception-calculator', 'due-date-calculator', 'ovulation-calculator', 'pregnancy-calculator'] });

const cyc6 = (l, c, p, n = 6) => Array.from({ length: n }, (_, i) => { const s = addDays(l, c * (i + 1)); return { start: s, end: addDays(s, p - 1), ov: addDays(s, -14), fs: addDays(s, -19), fe: addDays(s, -13) }; });
const OVUL = H('ovulation-calculator', 'Ovulation Calculator', 'Fertile window and ovulation day',
  'Predict your ovulation day and fertile window from your last period and cycle length, for the next six cycles.',
  [D('lmp', 'First day of last period', new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10)), I('cyc', 'Cycle length (days)', 28, { min: 21, max: 45, half: true }), I('per', 'Period length (days)', 5, { min: 1, max: 10, half: true })],
  (v, F) => { const l = mkDate(v.lmp); if (!l) return { error: 'Enter a valid date.' }; const first = { ov: addDays(l, v.cyc - 14), fs: addDays(l, v.cyc - 19), fe: addDays(l, v.cyc - 13) }; const rows = [{ start: l, end: addDays(l, v.per - 1), ...first }, ...cyc6(l, v.cyc, v.per, 5)]; return { raw: { first }, main: { label: 'Estimated ovulation day', value: fd(first.ov), sub: `Fertile window ${fd(first.fs)} to ${fd(first.fe)}` }, stats: [['Best days to conceive', `${fd(addDays(first.ov, -2))} to ${fd(first.ov)}`], ['Next period expected', fd(addDays(l, v.cyc))], ['Pregnancy test from', fd(addDays(l, v.cyc))]], tables: [{ title: 'Your next cycles', cols: ['Period starts', 'Fertile window', 'Ovulation'], rows: rows.map(r => [fd(r.start), `${fd(r.fs)} – ${fd(r.fe)}`, fd(r.ov)]) }], note: 'Ovulation usually happens about 14 days before the next period. This is an estimate and is not a form of birth control. ' + dis }; },
  { keywords: ['ovulation calculator', 'fertile window calculator', 'when do I ovulate', 'ovulation date calculator', 'fertility calculator'], how: ['Enter the first day of your last period.', 'Enter your usual cycle and period length.', 'See your ovulation day, fertile window and the next cycles.'], formula: 'Ovulation ≈ cycle length − 14 days after the period starts\nFertile window = 5 days before ovulation through 1 day after', faq: [['When am I most fertile?', 'In the two days before ovulation and on ovulation day.'], ['Can I rely on this to avoid pregnancy?', 'No. Cycles vary. Use proper contraception if you wish to avoid pregnancy.'], ['What if my cycle is irregular?', 'Predictions are less reliable. Ovulation tests or tracking temperature can help.']], related: ['period-calculator', 'conception-calculator', 'due-date-calculator', 'pregnancy-calculator'] });

const CONC = H('conception-calculator', 'Conception Calculator', 'When you conceived and when your baby is due',
  'Use your last period and cycle length to estimate when you conceived and when to expect your baby.',
  [D('lmp', 'First day of last period', lmpDef()), I('cyc', 'Cycle length (days)', 28, { min: 21, max: 45 })],
  (v, F) => { const l = mkDate(v.lmp); if (!l) return { error: 'Enter a valid date.' }; const ov = addDays(l, v.cyc - 14), due = addDays(l, 280 + v.cyc - 28); return { raw: { ov, due }, main: { label: 'Estimated conception', value: fd(ov), sub: `Possible range ${fd(addDays(ov, -3))} to ${fd(addDays(ov, 1))}` }, stats: [['Due date', fd(due)], ['Estimated gestational age today', Math.max(Math.floor((mkDate(todayIso()) - l) / 864e5 / 7), 0) + ' weeks'], ['Fertile window', `${fd(addDays(ov, -5))} to ${fd(addDays(ov, 1))}`]], note: dis }; },
  { keywords: ['conception calculator', 'conception date calculator', 'when did I conceive', 'baby conception date'], how: ['Enter your last period and cycle length.', 'Read the estimated conception date, window and due date.'], formula: 'Conception ≈ ovulation ≈ last period + (cycle length − 14) days', faq: [['How accurate is a conception date?', 'It is accurate to within a few days at best, since sperm survive up to 5 days.'], ['How does this relate to the due date?', 'Due date is about 266 days after conception.']], related: ['pregnancy-conception-calculator', 'due-date-calculator', 'ovulation-calculator', 'pregnancy-calculator'] });

const PERIOD = H('period-calculator', 'Period Calculator', 'Predict your next periods',
  'Predict when your next periods will start based on your last period and cycle length.',
  [D('lmp', 'First day of last period', new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10)), I('cyc', 'Cycle length (days)', 28, { min: 21, max: 45, half: true }), I('per', 'Period length (days)', 5, { min: 1, max: 10, half: true })],
  (v, F) => { const l = mkDate(v.lmp); if (!l) return { error: 'Enter a valid date.' }; const rows = cyc6(l, v.cyc, v.per, 6), nx = rows[0], d = Math.ceil((nx.start - mkDate(todayIso())) / 864e5); return { raw: { nx }, main: { label: 'Next period expected', value: fd(nx.start), sub: d > 0 ? `In ${d} days` : d === 0 ? 'Today' : `${-d} days ago` }, stats: [['Period length', `${fd(nx.start)} to ${fd(nx.end)}`], ['Next ovulation', fd(nx.ov)], ['Cycle length', v.cyc + ' days']], tables: [{ title: 'Next six periods', cols: ['Starts', 'Ends', 'Ovulation'], rows: rows.map(r => [fd(r.start), fd(r.end), fd(r.ov)]) }], note: 'Cycles vary by a few days. See a doctor if your periods are very irregular, very heavy or missing. ' + dis }; },
  { keywords: ['period calculator', 'menstrual cycle calculator', 'next period date', 'period tracker calculator'], how: ['Enter the first day of your last period.', 'Enter your cycle and period length.', 'See your next six periods.'], formula: 'Next period = last period + cycle length', faq: [['What is a normal cycle?', 'Anywhere from 21 to 35 days. The average is 28.'], ['Why is my period late?', 'Stress, illness, weight change, travel and pregnancy can all shift it.']], related: ['ovulation-calculator', 'due-date-calculator', 'pregnancy-calculator', 'conception-calculator'] });

const GFR = H('gfr-calculator', 'GFR Calculator', 'Kidney function (eGFR) with CKD-EPI 2021',
  'Estimate your glomerular filtration rate (eGFR) from creatinine, age and sex using the 2021 CKD-EPI equation, and see your kidney disease stage.',
  [I('age', 'Age', 50, { min: 18, max: 110, half: true }), sexF, S('cu', 'Creatinine unit', 'mg', [['mg', 'mg/dL'], ['um', 'µmol/L']], { half: true }), N('scr', 'Serum creatinine', 1.0, { min: 0.1, max: 30, step: 0.01, half: true })],
  (v, F) => { const scr = v.cu === 'um' ? v.scr / 88.4 : v.scr, f = v.sex === 'f', k = f ? 0.7 : 0.9, a = f ? -0.241 : -0.302, e = 142 * Math.pow(Math.min(scr / k, 1), a) * Math.pow(Math.max(scr / k, 1), -1.2) * Math.pow(0.9938, v.age) * (f ? 1.012 : 1); const st = e >= 90 ? 'G1: normal or high' : e >= 60 ? 'G2: mildly decreased' : e >= 45 ? 'G3a: mildly to moderately decreased' : e >= 30 ? 'G3b: moderately to severely decreased' : e >= 15 ? 'G4: severely decreased' : 'G5: kidney failure'; return { raw: { e }, main: { label: 'eGFR', value: F.num(e, 0) + ' mL/min/1.73 m²', sub: st }, stats: [['CKD stage', st], ['Creatinine used', F.num(scr, 2) + ' mg/dL'], ['Equation', 'CKD-EPI 2021 (race-free)']], note: 'A single eGFR is not a diagnosis. Kidney disease is confirmed when eGFR stays below 60 for three months or there is other kidney damage. Please discuss results with your doctor. ' + dis }; },
  { keywords: ['GFR calculator', 'eGFR calculator', 'kidney function calculator', 'CKD-EPI calculator', 'creatinine GFR'], how: ['Enter age and sex.', 'Enter your serum creatinine and choose its unit.', 'Read eGFR and the kidney disease stage.'], formula: 'eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^−1.200 × 0.9938^age × 1.012 (if female)\nκ = 0.7 (female) or 0.9 (male); α = −0.241 (female) or −0.302 (male)', faq: [['What is a normal GFR?', '90 or higher is normal. GFR naturally drops with age.'], ['What does a GFR under 60 mean?', 'Possible chronic kidney disease if it lasts three months or more. See a doctor.'], ['Why CKD-EPI 2021?', 'It is the current recommended equation and no longer uses race.']], related: ['body-surface-area-calculator', 'bmi-calculator', 'bac-calculator', 'protein-calculator'] });

const BAC = H('bac-calculator', 'BAC Calculator', 'Estimated blood alcohol content (Widmark)',
  'Estimate your blood alcohol content from drinks, body weight and time using the Widmark formula. Never drive after drinking.',
  [hUnits, ...hWeight(), sexF, N('dr', 'Standard drinks', 4, { min: 0, max: 40, step: 0.5, half: true, hint: 'One US standard drink is 14 g of alcohol: a 12 oz beer, 5 oz wine or 1.5 oz spirits.' }), N('hrs', 'Hours since first drink', 2, { min: 0, max: 48, step: 0.25, half: true })],
  (v, F) => { const kg = kgOf(v), r = v.sex === 'm' ? 0.68 : 0.55, g = v.dr * 14, peak = g / (kg * 1000 * r) * 100, bac = Math.max(peak - 0.015 * v.hrs, 0), hrsToZero = Math.max((peak - 0.015 * v.hrs) / 0.015, 0), lim = 0.08; return { raw: { bac, peak }, main: { label: 'Estimated BAC now', value: F.num(bac, 3) + '%', sub: bac >= lim ? 'At or above the 0.08% US legal driving limit' : bac > 0 ? 'Below 0.08% but still impaired' : 'About zero' }, stats: [['Peak BAC (no elimination)', F.num(peak, 3) + '%'], ['Hours until sober', hrsToZero > 0 ? F.num(hrsToZero, 1) + ' h' : '0'], ['Time to drop below 0.08%', bac > lim ? F.num((bac - lim) / 0.015, 1) + ' h' : 'Already below']], note: 'This is a rough estimate. Real BAC varies with food, medication, health and metabolism. Impairment starts well below the legal limit. Never drive after drinking. Some countries and drivers have much lower limits.' }; },
  { keywords: ['BAC calculator', 'blood alcohol calculator', 'blood alcohol content calculator', 'Widmark formula', 'how long until sober'], how: ['Enter your weight and sex.', 'Enter the number of standard drinks and hours since you started.', 'Read the estimated BAC and time until it reaches zero.'], formula: 'BAC = (alcohol grams ÷ (body weight g × r)) × 100 − 0.015 × hours\nr = 0.68 (men), 0.55 (women)', faq: [['How fast does the body clear alcohol?', 'About 0.015% BAC per hour on average, which is roughly one drink per hour.'], ['Can coffee or a shower sober me up?', 'No. Only time lowers BAC.'], ['Is it safe to drive under 0.08%?', 'Not necessarily. Skills decline from the first drink. The safest choice is not to drive.']], related: ['bmi-calculator', 'calorie-calculator', 'body-surface-area-calculator', 'gfr-calculator'] });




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



// ---------- shared math helpers (functions are hoisted, so other files can use them) ----------
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
function sup(n) { return String(n).replace(/[0-9-]/g, c => SUP[c]); }
function gN(x, sig = 12) {
  if (typeof x !== 'number') return String(x);
  if (isNaN(x)) return 'undefined';
  if (!isFinite(x)) return x > 0 ? '∞' : '-∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e15 || a < 1e-7) { const [m, e] = x.toExponential(Math.min(sig - 1, 10)).split('e'); return m.replace(/\.?0+$/, '') + ' × 10' + sup(+e); }
  return new Intl.NumberFormat('en', { maximumSignificantDigits: sig }).format(x);
}
function sciStr(x) { if (x === 0) return '0'; const [m, e] = x.toExponential(8).split('e'); return m.replace(/\.?0+$/, '') + ' × 10' + sup(+e); }
function numList(str) {
  const parts = String(str).split(/[\s,;]+/).filter(Boolean);
  const out = parts.map(Number);
  if (!out.length) return { error: 'Enter at least one number.' };
  if (out.some(x => !isFinite(x))) return { error: 'Only numbers, separated by commas, spaces or new lines.' };
  if (out.length > 5000) return { error: 'Please use 5,000 numbers or fewer.' };
  return { a: out };
}
function gcdI(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
function lgam(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x);
  x -= 1; const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function fact(n) {
  if (n >= 0 && Number.isInteger(n)) { if (n > 170) return Infinity; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  if (n <= -1 && Number.isInteger(n)) return NaN;
  return Math.exp(lgam(n + 1));
}
function evalExpr(src, deg = false) {
  const s = String(src).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'pi').replace(/\*\*/g, '^').replace(/,/g, '').toLowerCase();
  if (!s) throw new Error('Type an expression, for example 12 + 7 × 3');
  let i = 0;
  const snap = r => Math.abs(r) < 1e-15 ? 0 : +r.toPrecision(14);
  const rad = x => deg ? x * Math.PI / 180 : x, back = x => deg ? x * 180 / Math.PI : x;
  const FN = {
    sin: x => snap(Math.sin(rad(x))), cos: x => snap(Math.cos(rad(x))),
    tan: x => { if (deg && Math.abs((((x % 180) + 180) % 180) - 90) < 1e-12) return NaN; return snap(Math.tan(rad(x))); },
    asin: x => back(Math.asin(x)), acos: x => back(Math.acos(x)), atan: x => back(Math.atan(x)),
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, fact
  };
  const CONST = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2 };
  const names = [...Object.keys(FN), ...Object.keys(CONST)].sort((a, b) => b.length - a.length);
  const bad = () => { throw new Error(i >= s.length ? 'The expression ends too early.' : `Unexpected "${s[i]}" in the expression.`); };
  const nameAt = () => names.find(n => s.startsWith(n, i));
  const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; };
  const term = () => {
    let v = unary();
    for (;;) {
      const c = s[i];
      if (c === '*') { i++; v *= unary(); } else if (c === '/') { i++; v /= unary(); }
      else if (s.startsWith('mod', i)) { i += 3; const r = unary(); v = ((v % r) + r) % r; }
      else if (c === '(' || c === '√' || (c >= 'a' && c <= 'z' && nameAt())) v *= unary();
      else break;
    }
    return v;
  };
  const unary = () => { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return power(); };
  const power = () => { const b = postfix(); if (s[i] === '^') { i++; return Math.pow(b, unary()); } return b; };
  const postfix = () => { let v = primary(); for (;;) { if (s[i] === '!') { i++; v = fact(v); } else if (s[i] === '%' && !/[\d(.a-z√]/.test(s[i + 1] || '')) { i++; v /= 100; } else break; } return v; };
  const close = () => { if (s[i] === ')') i++; else if (i < s.length) bad(); };
  const primary = () => {
    const c = s[i];
    if (c === '(') { i++; const v = expr(); close(); return v; }
    if (c === '√') { i++; return Math.sqrt(s[i] === '(' ? (i++, (() => { const v = expr(); close(); return v; })()) : power()); }
    const m = /(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/y; m.lastIndex = i; const nm = m.exec(s);
    if (nm) { i = m.lastIndex; return parseFloat(nm[0]); }
    const n = nameAt();
    if (n) { i += n.length; if (n in CONST) return CONST[n]; let arg; if (s[i] === '(') { i++; arg = expr(); close(); } else arg = unary(); return FN[n](arg); }
    return bad();
  };
  const v = expr(); if (i < s.length) bad(); return v;
}

const G = 'Everyday math';
const M1 = (slug, name, short, intro, fields, compute, o) => T('math', G, { slug, name, short, intro, fields, compute, ...o });
const KEYS_BASIC = [['C', '@C', 'clr'], ['⌫', '@B', 'fn'], ['%', '%', 'op'], ['÷', '÷', 'op'], '7', '8', '9', ['×', '×', 'op'], '4', '5', '6', ['−', '−', 'op'], '1', '2', '3', ['+', '+', 'op'], '(', '0', '.', ')'];
const rows = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
const KEYS_SCI = rows([['sin', 'sin(', 'fn'], ['cos', 'cos(', 'fn'], ['tan', 'tan(', 'fn'], ['ln', 'ln(', 'fn'], ['log', 'log(', 'fn'], ['asin', 'asin(', 'fn'], ['acos', 'acos(', 'fn'], ['atan', 'atan(', 'fn'], ['√', '√(', 'fn'], ['x²', '^2', 'fn'], ['π', 'π', 'fn'], ['e', 'e', 'fn'], ['xʸ', '^', 'fn'], ['n!', '!', 'fn'], ['|x|', 'abs(', 'fn'], '7', '8', '9', ['(', '(', 'fn'], [')', ')', 'fn'], '4', '5', '6', ['×', '×', 'op'], ['÷', '÷', 'op'], '1', '2', '3', ['+', '+', 'op'], ['−', '−', 'op'], '0', '.', ['%', '%', 'op'], ['⌫', '@B', 'fn'], ['C', '@C', 'clr']], 5).reduce((a, b) => a.concat(b), []);
const kp = (keys, n) => rows(keys, n);

const MBASIC = M1('basic-calculator', 'Basic Calculator', 'Add, subtract, multiply, divide and use percentages',
  'A fast online calculator for everyday sums. Tap the keys or type an expression such as 12.5 + 7 × 3 and the answer updates as you go. It follows the correct order of operations.',
  [X('e', 'Expression', '12.5 + 7 × 3', { ph: 'Try 120 × 15% or (8 + 4) ÷ 3' })],
  (v, F) => { let r; try { r = evalExpr(v.e); } catch (e) { return { error: e.message }; } if (!isFinite(r)) return { error: isNaN(r) ? 'That is not a real number (check for 0 ÷ 0 or a square root of a negative).' : 'Division by zero gives infinity.' }; return { raw: { r }, main: { label: 'Result', value: gN(r), sub: String(v.e).trim() + ' =' }, stats: [['Rounded to 2 decimals', gN(Math.round(r * 100) / 100)], ['Scientific notation', sciStr(r)], ['Integer?', Number.isInteger(r) ? 'Yes' : 'No']], note: 'Order of operations: brackets, powers, then × ÷, then + −. A percent sign divides by 100, so 50% is 0.5.' }; },
  { keypad: kp(KEYS_BASIC, 4), keypadField: 'e', keywords: ['basic calculator', 'online calculator', 'simple calculator', 'free calculator', 'calculator with percentage'], how: ['Tap the keys or type an expression in the box.', 'Use ( ) for brackets and % for percentages.', 'The result shows instantly. Press C to clear and start again.'], formula: 'Order of operations (PEMDAS / BODMAS):\n1. Brackets  2. Exponents  3. Multiplication and division (left to right)  4. Addition and subtraction (left to right)', faq: [['Does it follow the order of operations?', 'Yes. 2 + 3 × 4 gives 14, not 20, because multiplication comes before addition.'], ['How do I calculate a percentage?', 'Type it directly, for example 250 × 15% = 37.5, or use our Percentage Calculator for more options.'], ['Can I type with my keyboard?', 'Yes. Click the box and type. You can use × or *, ÷ or /.']], related: ['scientific-calculator', 'percentage-calculator', 'fraction-calculator', 'average-calculator'] });

const MSCI = M1('scientific-calculator', 'Scientific Calculator', 'Trigonometry, logarithms, powers, roots and factorials',
  'A full scientific calculator with sin, cos, tan, inverse trig, logarithms, powers, roots, factorials and constants. Switch between degrees and radians.',
  [X('e', 'Expression', 'sin(30) + 2^3 + √16', { ph: 'sin(45) × log(100) + 5!' }), S('deg', 'Angle mode', '1', [['1', 'Degrees'], ['0', 'Radians']])],
  (v, F) => { let r; try { r = evalExpr(v.e, v.deg === '1'); } catch (e) { return { error: e.message }; } if (!isFinite(r)) return { error: isNaN(r) ? 'That is not a real number (for example the square root or log of a negative, or tan 90°).' : 'The result is infinite (division by zero or overflow).' }; return { raw: { r }, main: { label: 'Result', value: gN(r), sub: (v.deg === '1' ? 'Degrees' : 'Radians') + ' mode' }, stats: [['Rounded to 4 decimals', gN(Math.round(r * 1e4) / 1e4)], ['Scientific notation', sciStr(r)], ['Reciprocal (1/x)', r === 0 ? 'undefined' : gN(1 / r)]], note: 'Functions: sin cos tan asin acos atan sinh cosh tanh ln log log2 sqrt cbrt abs exp fact. Constants: pi, e, tau, phi. Use ^ for powers, ! for factorial and mod for remainder.' }; },
  { keypad: kp(KEYS_SCI, 5), keypadField: 'e', keywords: ['scientific calculator', 'online scientific calculator', 'trig calculator', 'sin cos tan calculator', 'log calculator', 'free scientific calculator'], how: ['Choose degrees or radians.', 'Tap keys or type an expression such as sin(30) + 2^3.', 'Read the live result. Use C to clear and ⌫ to delete the last character.'], formula: 'sin, cos, tan: ratios of a right triangle\nlog(x) = log base 10, ln(x) = log base e\nn! = n × (n−1) × … × 1\nx^y = x raised to the power y', faq: [['Degrees or radians?', 'Use degrees for everyday angles (a right angle is 90). Use radians in calculus and physics (a right angle is π/2).'], ['How do I enter a square root?', 'Tap √ and type the number in brackets, for example √(16), or use sqrt(16).'], ['Is it accurate?', 'It uses double precision arithmetic, about 15 to 16 significant digits.']], related: ['basic-calculator', 'exponent-calculator', 'log-calculator', 'root-calculator'] });

const pctOps = (x, y) => ({ of: x * y / 100, is: y === 0 ? NaN : x / y * 100, whole: y === 0 ? NaN : x / (y / 100), chg: x === 0 ? NaN : (y - x) / Math.abs(x) * 100, inc: x * (1 + y / 100), dec: x * (1 - y / 100) });
const MPCT = M1('percentage-calculator', 'Percentage Calculator', 'Percent of, percent change, increase, decrease and reverse percentages',
  'Work out any percentage problem: what is X% of Y, X is what percent of Y, percent change, and increase or decrease by a percent.',
  [S('mode', 'What do you want to find?', 'of', [['of', 'What is X% of Y?'], ['is', 'X is what percent of Y?'], ['whole', 'X is Y% of what number?'], ['chg', 'Percent change from X to Y'], ['inc', 'Increase X by Y%'], ['dec', 'Decrease X by Y%']]), N('x', 'X', 15, { half: true, dp: 6 }), N('y', 'Y', 80, { half: true, dp: 6 })],
  (v, F) => { const r = pctOps(v.x, v.y)[v.mode]; if (!isFinite(r)) return { error: v.mode === 'chg' ? 'Percent change from zero is undefined.' : 'Y cannot be zero for this calculation.' }; const pc = v.mode === 'is' || v.mode === 'chg', sent = { of: `${gN(v.x)}% of ${gN(v.y)} = ${gN(r)}`, is: `${gN(v.x)} is ${gN(r)}% of ${gN(v.y)}`, whole: `${gN(v.x)} is ${gN(v.y)}% of ${gN(r)}`, chg: `${gN(v.x)} → ${gN(v.y)} is a ${gN(Math.abs(r))}% ${r >= 0 ? 'increase' : 'decrease'}`, inc: `${gN(v.x)} + ${gN(v.y)}% = ${gN(r)}`, dec: `${gN(v.x)} − ${gN(v.y)}% = ${gN(r)}` }[v.mode], all = pctOps(v.x, v.y); return { raw: { r }, main: { label: 'Answer', value: gN(r) + (pc ? '%' : ''), sub: sent }, tables: [{ title: 'Every percentage operation with X and Y', cols: ['Question', 'Answer'], rows: [[`${gN(v.x)}% of ${gN(v.y)}`, gN(all.of)], [`${gN(v.x)} is what % of ${gN(v.y)}`, gN(all.is) + '%'], [`${gN(v.x)} is ${gN(v.y)}% of what`, gN(all.whole)], [`% change from ${gN(v.x)} to ${gN(v.y)}`, gN(all.chg) + '%'], [`${gN(v.x)} increased by ${gN(v.y)}%`, gN(all.inc)], [`${gN(v.x)} decreased by ${gN(v.y)}%`, gN(all.dec)]].map(r => r.map(c => c.replace('NaN%', '—').replace('undefined%', '—').replace(/^undefined$/, '—'))) }] }; },
  { keywords: ['percentage calculator', 'percent calculator', 'percent change calculator', 'what is x percent of y', 'percentage increase calculator', 'percentage decrease calculator'], how: ['Choose the question you want answered.', 'Enter the two values X and Y.', 'Read the answer and the table with every related percentage.'], formula: 'X% of Y = X ÷ 100 × Y\nX is what % of Y = X ÷ Y × 100\n% change = (new − old) ÷ |old| × 100\nIncrease by Y% = X × (1 + Y ÷ 100)', faq: [['How do I calculate a percentage of a number?', 'Divide the percentage by 100 and multiply. 15% of 80 = 0.15 × 80 = 12.'], ['How do I find percent change?', 'Subtract the old value from the new value, divide by the old value, and multiply by 100.'], ['What is the difference between percent and percentage points?', 'Going from 10% to 15% is a 5 percentage point rise, but a 50% increase.']], related: ['percent-off-calculator', 'percent-error-calculator', 'fraction-calculator', 'ratio-calculator'] });

function mkFr(w, n, d) { const num = w < 0 || Object.is(w, -0) ? w * d - n : w * d + n; return [num, d]; }
function redFr(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcdI(n, d) || 1; return [n / g, d / g]; }
function fracStr(n, d) { return d === 1 ? String(n) : `${n}/${d}`; }
function mixedStr(n, d) { if (d === 1) return String(n); const s = n < 0 ? '-' : '', a = Math.abs(n), w = Math.floor(a / d), r = a % d; return w === 0 ? `${s}${r}/${d}` : `${s}${w} ${r}/${d}`; }
const MFRAC = M1('fraction-calculator', 'Fraction Calculator', 'Add, subtract, multiply and divide fractions and mixed numbers',
  'Add, subtract, multiply or divide fractions and mixed numbers. Get the answer simplified, as a mixed number and as a decimal, with the working shown.',
  [S('op', 'Operation', '+', [['+', 'Add (+)'], ['-', 'Subtract (−)'], ['*', 'Multiply (×)'], ['/', 'Divide (÷)']]), I('w1', 'Whole number 1', 0, { half: true, max: 1e6 }), I('n1', 'Numerator 1', 1, { half: true, max: 1e6 }), I('d1', 'Denominator 1', 2, { half: true, min: 1, max: 1e6 }), I('w2', 'Whole number 2', 0, { half: true, max: 1e6 }), I('n2', 'Numerator 2', 1, { half: true, max: 1e6 }), I('d2', 'Denominator 2', 3, { half: true, min: 1, max: 1e6 })],
  (v, F) => { const [a, b] = mkFr(v.w1, v.n1, v.d1), [c, d] = mkFr(v.w2, v.n2, v.d2); let n, m, st = []; const l = gcdI(b, d) ? b / gcdI(b, d) * d : 0; if (v.op === '+' || v.op === '-') { n = a * (l / b) + (v.op === '+' ? 1 : -1) * c * (l / d); m = l; st.push([`Common denominator`, `LCD of ${b} and ${d} = ${l}`], [`Rewrite`, `${a * l / b}/${l} ${v.op === '+' ? '+' : '−'} ${c * l / d}/${l}`], ['Combine numerators', `${n}/${m}`]); } else if (v.op === '*') { n = a * c; m = b * d; st.push(['Multiply across', `${a} × ${c} = ${n}, ${b} × ${d} = ${m}`]); } else { if (c === 0) return { error: 'You cannot divide by zero.' }; n = a * d; m = b * c; st.push(['Flip the second fraction and multiply', `${a}/${b} × ${d}/${c} = ${n}/${m}`]); } const [rn, rd] = redFr(n, m); st.push(['Simplify', `${fracStr(rn, rd)} (divide by ${gcdI(n, m) || 1})`]); return { raw: { n: rn, d: rd }, main: { label: 'Result', value: fracStr(rn, rd), sub: rd !== 1 && Math.abs(rn) > rd ? `Mixed number: ${mixedStr(rn, rd)}` : `Decimal: ${gN(rn / rd, 10)}` }, stats: [['Mixed number', mixedStr(rn, rd)], ['Decimal', gN(rn / rd, 10)], ['Percent', gN(rn / rd * 100, 8) + '%']], tables: [{ title: 'Steps', cols: ['Step', 'Working'], rows: st }], note: `${mixedStr(a, b)}  ${v.op === '*' ? '×' : v.op === '/' ? '÷' : v.op === '-' ? '−' : '+'}  ${mixedStr(c, d)}` }; },
  { keywords: ['fraction calculator', 'mixed number calculator', 'add fractions calculator', 'subtract fractions', 'multiply fractions', 'divide fractions'], how: ['Choose add, subtract, multiply or divide.', 'Enter each fraction. Use the whole number box for mixed numbers, such as 1 and 1/2.', 'Read the simplified answer, the mixed number, the decimal and the steps.'], formula: 'a/b + c/d = (ad + bc) ÷ bd\na/b × c/d = ac ÷ bd\na/b ÷ c/d = ad ÷ bc\nSimplify by dividing top and bottom by their greatest common factor.', faq: [['How do I add fractions with different denominators?', 'Find a common denominator, convert both fractions, then add the numerators.'], ['How do I enter a mixed number?', 'Put the whole part in the first box and the fraction in the other two. 2 3/4 is whole 2, numerator 3, denominator 4.'], ['How do I turn a fraction into a decimal?', 'Divide the numerator by the denominator. 3/4 = 0.75.']], related: ['gcf-calculator', 'lcm-calculator', 'percentage-calculator', 'ratio-calculator'] });

const MPERR = M1('percent-error-calculator', 'Percent Error Calculator', 'Percent error and percent difference between two values',
  'Compare a measured value with the true value to get percent error, or compare two values with the symmetric percent difference.',
  [S('mode', 'Calculate', 'err', [['err', 'Percent error (observed vs true)'], ['diff', 'Percent difference (two values)']]), N('a', 'Observed (experimental) value', 9.6, { dp: 8, half: true }), N('b', 'True (accepted) value', 9.81, { dp: 8, half: true })],
  (v, F) => { if (v.mode === 'err') { if (v.b === 0) return { error: 'The true value cannot be zero.' }; const e = Math.abs(v.a - v.b) / Math.abs(v.b) * 100; return { raw: { e }, main: { label: 'Percent error', value: gN(e, 8) + '%', sub: `|${gN(v.a)} − ${gN(v.b)}| ÷ |${gN(v.b)}| × 100` }, stats: [['Absolute error', gN(Math.abs(v.a - v.b))], ['Signed error', gN((v.a - v.b) / Math.abs(v.b) * 100, 8) + '%'], ['Relative error', gN(Math.abs(v.a - v.b) / Math.abs(v.b), 8)]] }; } const m = (Math.abs(v.a) + Math.abs(v.b)) / 2; if (m === 0) return { error: 'The average of the two values cannot be zero.' }; const d = Math.abs(v.a - v.b) / m * 100; return { raw: { e: d }, main: { label: 'Percent difference', value: gN(d, 8) + '%', sub: `|${gN(v.a)} − ${gN(v.b)}| ÷ average × 100` }, stats: [['Difference', gN(Math.abs(v.a - v.b))], ['Average of the two', gN(m)]] }; },
  { keywords: ['percent error calculator', 'percentage error calculator', 'percent difference calculator', 'experimental error', 'relative error'], how: ['Choose percent error or percent difference.', 'Enter the observed value and the true value.', 'Read the percent result and the absolute error.'], formula: 'Percent error = |observed − true| ÷ |true| × 100\nPercent difference = |a − b| ÷ ((|a| + |b|) ÷ 2) × 100', faq: [['What is a good percent error?', 'It depends on the experiment. In school labs under 5% is usually good and under 1% is excellent.'], ['Percent error vs percent difference?', 'Percent error compares a measurement with a known true value. Percent difference compares two values when neither is the reference.'], ['Can percent error be negative?', 'The standard formula uses absolute value, so it is never negative. The signed error shows direction.']], related: ['percentage-calculator', 'average-calculator', 'standard-deviation-calculator', 'ratio-calculator'] });

function nearRat(x) { let k = 1; while (k < 1e6 && Math.abs(x * k - Math.round(x * k)) > 1e-9 * Math.max(1, Math.abs(x * k))) k *= 10; return k; }
const MRATIO = M1('ratio-calculator', 'Ratio Calculator', 'Simplify ratios and solve proportions',
  'Simplify a ratio to its lowest terms or solve a proportion such as 3 : 4 = 9 : x.',
  [S('mode', 'Mode', 'simp', [['simp', 'Simplify a ratio'], ['solve', 'Solve a proportion A : B = C : D']]), N('a', 'A', 12, { half: true, dp: 6 }), N('b', 'B', 18, { half: true, dp: 6 }), N('c', 'C (optional third part)', 0, { half: true, dp: 6, opt: true, show: v => v.mode === 'simp' }), S('find', 'Unknown to find', 'd', [['d', 'D (A : B = C : D)'], ['c', 'C (A : B = C : D)']], { show: v => v.mode === 'solve', half: true }), N('c2', 'C', 9, { half: true, dp: 6, show: v => v.mode === 'solve' && v.find === 'd' }), N('d2', 'D', 12, { half: true, dp: 6, show: v => v.mode === 'solve' && v.find === 'c' })],
  (v, F) => { if (v.mode === 'solve') { if (v.a === 0) return { error: 'A cannot be zero.' }; const r = v.find === 'd' ? v.b * v.c2 / v.a : v.a * v.d2 / v.b; if (!isFinite(r)) return { error: 'B cannot be zero here.' }; return { raw: { r }, main: { label: v.find === 'd' ? 'D' : 'C', value: gN(r, 10), sub: v.find === 'd' ? `${gN(v.a)} : ${gN(v.b)} = ${gN(v.c2)} : ${gN(r, 10)}` : `${gN(v.a)} : ${gN(v.b)} = ${gN(r, 10)} : ${gN(v.d2)}` }, stats: [['Ratio A ÷ B', gN(v.a / v.b, 10)], ['Cross-multiplication', v.find === 'd' ? `${gN(v.a)} × D = ${gN(v.b)} × ${gN(v.c2)}` : `C × ${gN(v.b)} = ${gN(v.a)} × ${gN(v.d2)}`]] }; } const parts = v.c > 0 ? [v.a, v.b, v.c] : [v.a, v.b]; if (parts.some(x => x < 0)) return { error: 'Ratios use positive numbers.' }; const k = Math.max(...parts.map(nearRat)), ints = parts.map(x => Math.round(x * k)), g = ints.reduce(gcdI) || 1, s = ints.map(x => x / g); const tot = parts.reduce((x, y) => x + y, 0); return { raw: { s }, main: { label: 'Simplified ratio', value: s.join(' : '), sub: `from ${parts.map(x => gN(x)).join(' : ')} (divided by ${gN(g / k, 8)})` }, stats: [['Decimal form (A ÷ B)', v.b ? gN(v.a / v.b, 10) : '—'], ['Parts', s.reduce((x, y) => x + y, 0) + ' total'], ...parts.map((x, i) => [`Share of part ${i + 1}`, gN(x / tot * 100, 6) + '%'])] }; },
  { keywords: ['ratio calculator', 'simplify ratio calculator', 'proportion calculator', 'ratio simplifier', 'solve ratio'], how: ['Choose simplify or solve a proportion.', 'Enter the numbers. Decimals are fine.', 'Read the simplified ratio, or the missing value.'], formula: 'Simplify: divide every part by their greatest common factor.\nProportion A : B = C : D ⇒ D = B × C ÷ A', faq: [['How do I simplify a ratio?', 'Divide both numbers by their greatest common factor. 12 : 18 becomes 2 : 3.'], ['How do I solve a proportion?', 'Cross-multiply: A × D = B × C, then divide to get the missing value.'], ['Can ratios have decimals?', 'Yes. Multiply by a power of 10 to make them whole, then simplify.']], related: ['percentage-calculator', 'fraction-calculator', 'gcf-calculator', 'average-calculator'] });

function dataStats(a) {
  const n = a.length, s = [...a].sort((x, y) => x - y), sum = a.reduce((x, y) => x + y, 0), mean = sum / n;
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2, cnt = new Map(); for (const x of a) cnt.set(x, (cnt.get(x) || 0) + 1);
  const mx = Math.max(...cnt.values()), mode = mx === 1 ? [] : [...cnt].filter(e => e[1] === mx).map(e => e[0]).sort((x, y) => x - y);
  const ss = a.reduce((x, y) => x + (y - mean) ** 2, 0);
  return { n, sorted: s, sum, mean, median: med, mode, modeCount: mx, min: s[0], max: s[n - 1], range: s[n - 1] - s[0], ss, varP: ss / n, varS: n > 1 ? ss / (n - 1) : NaN, sdP: Math.sqrt(ss / n), sdS: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN };
}
const dataField = (def = '4, 8, 15, 16, 23, 42') => A('d', 'Numbers (separated by commas, spaces or new lines)', def);
const MAVG = M1('average-calculator', 'Average Calculator', 'Mean, median, mode, range and more for a list of numbers',
  'Paste or type a list of numbers to get the average (mean), median, mode, range, sum and count in one go.',
  [dataField()],
  (v, F) => { const p = numList(v.d); if (p.error) return p; const s = dataStats(p.a), pos = p.a.every(x => x > 0), gm = pos ? Math.exp(p.a.reduce((x, y) => x + Math.log(y), 0) / s.n) : null, hm = pos ? s.n / p.a.reduce((x, y) => x + 1 / y, 0) : null; return { raw: s, main: { label: 'Average (mean)', value: gN(s.mean), sub: `${s.n} numbers, sum ${gN(s.sum)}` }, stats: [['Median', gN(s.median)], ['Mode', s.mode.length ? s.mode.map(x => gN(x)).join(', ') : 'No mode'], ['Range', gN(s.range)], ['Minimum', gN(s.min)], ['Maximum', gN(s.max)], ['Geometric mean', gm == null ? 'Needs positive numbers' : gN(gm)], ['Harmonic mean', hm == null ? 'Needs positive numbers' : gN(hm)]], note: 'Sorted: ' + (s.n > 40 ? s.sorted.slice(0, 40).map(x => gN(x)).join(', ') + ' …' : s.sorted.map(x => gN(x)).join(', ')) }; },
  { keywords: ['average calculator', 'mean calculator', 'how to find the average', 'arithmetic mean calculator', 'average of numbers'], how: ['Type or paste your numbers, separated by commas, spaces or new lines.', 'Read the mean, median, mode and range.', 'The sorted list is shown under the results.'], formula: 'Mean = sum of all numbers ÷ how many numbers\nMedian = middle value when sorted\nMode = most frequent value\nRange = largest − smallest', faq: [['How do you calculate an average?', 'Add up all the numbers and divide by how many there are.'], ['Mean, median or mode?', 'Use the mean for symmetric data, the median when there are extreme values, and the mode for the most common value.'], ['What if there is no mode?', 'If every value appears once, the list has no mode.']], related: ['mean-median-mode-range-calculator', 'standard-deviation-calculator', 'statistics-calculator', 'percentage-calculator'] });

function rnd(x, k, m) {
  const f = Math.pow(10, k); let y = +(x * f).toPrecision(15); const a = Math.abs(y), sg = y < 0 ? -1 : 1, fl = Math.floor(a), fr = a - fl; let r;
  if (m === 'up') r = sg * Math.ceil(a); else if (m === 'down') r = sg * Math.floor(a);
  else if (m === 'ceil') r = Math.ceil(y); else if (m === 'floor') r = Math.floor(y);
  else if (m === 'even') r = sg * (Math.abs(fr - 0.5) < 1e-9 ? (fl % 2 === 0 ? fl : fl + 1) : Math.round(a));
  else if (m === 'halfdown') r = sg * (fr > 0.5 + 1e-9 ? fl + 1 : fl);
  else r = sg * (fr >= 0.5 - 1e-9 ? fl + 1 : fl);
  return r / f;
}
const MROUND = M1('rounding-calculator', 'Rounding Calculator', 'Round to decimal places, significant figures, tens, hundreds and more',
  'Round any number to a chosen number of decimal places or significant figures with your choice of rounding rule, including round half up, banker\'s rounding, ceiling and floor.',
  [N('x', 'Number to round', 3.14159, { dp: 12 }), S('by', 'Round to', 'dp', [['dp', 'Decimal places (use negative for tens, hundreds)'], ['sig', 'Significant figures']], { half: true }), N('k', 'How many', 2, { dp: 0, min: -12, max: 15, half: true }), S('m', 'Rounding rule', 'half', [['half', 'Round half up (standard)'], ['even', 'Round half to even (banker\'s)'], ['halfdown', 'Round half down'], ['up', 'Round away from zero'], ['down', 'Round toward zero (truncate)'], ['ceil', 'Ceiling (toward +∞)'], ['floor', 'Floor (toward −∞)']])],
  (v, F) => { if (v.x === 0) return { raw: { r: 0 }, main: { label: 'Rounded', value: '0' } }; const k = v.by === 'sig' ? v.k - 1 - Math.floor(Math.log10(Math.abs(v.x))) : v.k; if (v.by === 'sig' && v.k < 1) return { error: 'Use at least 1 significant figure.' }; const fix = x => k > 0 ? x.toFixed(Math.min(k, 100)) : String(x); const r = rnd(v.x, k, v.m), all = [['half', 'Half up'], ['even', 'Half to even'], ['halfdown', 'Half down'], ['up', 'Away from zero'], ['down', 'Toward zero'], ['ceil', 'Ceiling'], ['floor', 'Floor']]; return { raw: { r }, main: { label: 'Rounded number', value: fix(r), sub: `${gN(v.x, 15)} to ${v.k} ${v.by === 'sig' ? 'significant figures' : 'decimal places'}` }, stats: [['Difference', gN(r - v.x, 6)], ['Nearest integer', String(rnd(v.x, 0, v.m))], ['Nearest 10', String(rnd(v.x, -1, v.m))], ['Nearest 100', String(rnd(v.x, -2, v.m))]], tables: [{ title: 'Every rounding rule at this precision', cols: ['Rule', 'Result'], rows: all.map(a => [a[1], fix(rnd(v.x, k, a[0]))]) }] }; },
  { keywords: ['rounding calculator', 'round to nearest', 'significant figures calculator', 'round to decimal places', 'sig fig calculator', 'round half up'], how: ['Enter the number.', 'Choose decimal places or significant figures, and how many.', 'Pick the rounding rule. The table shows every rule side by side.'], formula: 'Round half up: look at the next digit. 5 or more rounds up, 4 or less rounds down.\nBanker\'s rounding: exact halves go to the nearest even digit.\nSignificant figures: count from the first non-zero digit.', faq: [['How do you round to 2 decimal places?', 'Look at the third decimal digit. If it is 5 or more, round the second digit up; otherwise leave it.'], ['What is banker\'s rounding?', 'Exact halves round to the nearest even number (2.5 → 2, 3.5 → 4), which avoids bias in large sums.'], ['What are significant figures?', 'The digits that carry meaning, starting from the first non-zero digit. 0.00456 has three.']], related: ['scientific-notation-calculator', 'basic-calculator', 'percentage-calculator', 'average-calculator'] });

const MDIV = M1('long-division-calculator', 'Long Division Calculator', 'Long division with quotient, remainder, decimals and steps',
  'Divide any two whole numbers with step-by-step long division. See the quotient, the remainder and the decimal answer, with repeating digits marked.',
  [X('a', 'Dividend (number being divided)', '1234567', { half: true }), X('b', 'Divisor (number to divide by)', '12', { half: true }), I('dp', 'Decimal digits to show', 10, { min: 0, max: 50 })],
  (v, F) => { const ok = s => /^\d{1,30}$/.test(String(s).replace(/,/g, '').trim()); if (!ok(v.a) || !ok(v.b)) return { error: 'Enter whole numbers (digits only, up to 30 digits).' }; const A = BigInt(String(v.a).replace(/,/g, '').trim()), B = BigInt(String(v.b).replace(/,/g, '').trim()); if (B === 0n) return { error: 'You cannot divide by zero.' }; const q = A / B, r = A % B; const ds = A.toString(), rowsT = []; let rem = 0n, qs = ''; for (const ch of ds) { const cur = rem * 10n + BigInt(ch), qd = cur / B; rem = cur % B; rowsT.push([ch, cur.toString(), qd.toString(), (qd * B).toString(), rem.toString()]); qs += qd; } let dec = '', rep = '', seen = new Map(), x = r, idx = 0, repeating = false; while (x !== 0n && idx < v.dp) { if (seen.has(x.toString())) { repeating = true; break; } seen.set(x.toString(), idx); x *= 10n; dec += (x / B).toString(); x %= B; idx++; } let decimalStr; if (r === 0n) decimalStr = q.toString(); else if (x === 0n) decimalStr = q + '.' + dec; else if (repeating) { const st = seen.get(x.toString()); decimalStr = q + '.' + dec.slice(0, st) + '(' + dec.slice(st) + ')'; } else decimalStr = q + '.' + dec + '…'; return { raw: { q: q.toString(), r: r.toString() }, main: { label: 'Quotient and remainder', value: r === 0n ? q.toString() : `${q} R ${r}`, sub: `${A} ÷ ${B} = ${decimalStr}${repeating ? ' (digits in brackets repeat)' : ''}` }, stats: [['Quotient (whole part)', q.toString()], ['Remainder', r.toString()], ['Decimal', decimalStr], ['As a mixed number', r === 0n ? q.toString() : `${q} ${r / (BigInt(gcdBig(r, B)))}/${B / BigInt(gcdBig(r, B))}`], ['Check', `${q} × ${B} + ${r} = ${q * B + r}`]], tables: [{ title: 'Step by step', cols: ['Digit brought down', 'Current number', 'Quotient digit', 'Multiply (digit × divisor)', 'Remainder'], rows: rowsT }] }; },
  { keywords: ['long division calculator', 'division with remainder calculator', 'long division steps', 'divide with remainder', 'division calculator'], how: ['Enter the dividend and the divisor.', 'Choose how many decimal digits you want.', 'Read the quotient, remainder, decimal and every long division step.'], formula: 'Dividend = divisor × quotient + remainder\nEach step: bring down a digit, divide, multiply, subtract.', faq: [['What is a remainder?', 'What is left over when the divisor does not divide evenly. 17 ÷ 5 = 3 remainder 2.'], ['How do you do long division?', 'Divide, multiply, subtract, bring down the next digit, and repeat.'], ['What do the brackets in the decimal mean?', 'Digits inside brackets repeat forever, as in 1 ÷ 3 = 0.(3).']], related: ['fraction-calculator', 'gcf-calculator', 'factor-calculator', 'basic-calculator'] });
function gcdBig(a, b) { a = BigInt(a); b = BigInt(b); while (b) { [a, b] = [b, a % b]; } return a < 0n ? -a : a; }

const MEXP = M1('exponent-calculator', 'Exponent Calculator', 'Raise any number to any power',
  'Calculate a number raised to a power, including negative and fractional exponents, with the result in scientific notation.',
  [N('b', 'Base (x)', 2, { dp: 10, half: true }), N('e', 'Exponent (n)', 10, { dp: 10, half: true })],
  (v, F) => { const r = Math.pow(v.b, v.e); if (isNaN(r)) return { error: 'A negative base with a fractional exponent gives a complex number, which this calculator does not show.' }; if (!isFinite(r)) return { raw: { r }, main: { label: `${gN(v.b)}${sup(v.e)}`, value: r > 0 ? '∞' : '-∞', sub: 'Too large or division by zero' } }; const tbl = []; for (let i = 0; i <= 10; i++) tbl.push([`${gN(v.b)}${sup(i)}`, gN(Math.pow(v.b, i))]); return { raw: { r }, main: { label: `${gN(v.b)}${sup(v.e)} =`, value: gN(r), sub: Number.isInteger(v.e) && v.e > 0 && v.e <= 12 ? Array(v.e).fill(gN(v.b)).join(' × ') : '' }, stats: [['Scientific notation', sciStr(r)], ['Reciprocal', r === 0 ? 'undefined' : gN(1 / r)], [`${gN(v.b)}${sup(-Math.abs(v.e))}`, gN(Math.pow(v.b, -Math.abs(v.e)))]], tables: v.b !== 0 ? [{ title: `Powers of ${gN(v.b)}`, cols: ['Power', 'Value'], rows: tbl }] : [] }; },
  { keywords: ['exponent calculator', 'power calculator', 'x to the power of y', 'exponents calculator', 'negative exponent calculator'], how: ['Enter the base and the exponent.', 'Read the result and its scientific notation.', 'Use the table to see powers 0 to 10 of the same base.'], formula: 'xⁿ = x × x × … × x (n times)\nx⁻ⁿ = 1 ÷ xⁿ\nx^(1/n) = the nth root of x\nx⁰ = 1', faq: [['What does a negative exponent mean?', 'It means the reciprocal: 2⁻³ = 1 ÷ 2³ = 0.125.'], ['What is anything to the power 0?', 'Any non-zero number to the power 0 equals 1.'], ['What is a fractional exponent?', 'x^(1/2) is the square root and x^(1/3) is the cube root.']], related: ['root-calculator', 'log-calculator', 'scientific-notation-calculator', 'scientific-calculator'] });

function simpRad(n) { let out = 1, rest = n; for (let p = 2; p * p <= rest; p++) { while (rest % (p * p) === 0) { out *= p; rest /= p * p; } } return [out, rest]; }
const MROOT = M1('root-calculator', 'Root Calculator', 'Square root, cube root and nth root with simplified radicals',
  'Find the square root, cube root or any nth root of a number, and see it as a simplified radical such as 6√2.',
  [N('x', 'Number', 72, { dp: 10, half: true }), I('n', 'Root (n)', 2, { min: 2, max: 100, half: true })],
  (v, F) => { if (v.x < 0 && v.n % 2 === 0) return { error: `Even roots of negative numbers are not real. √${gN(v.x)} = ${gN(Math.sqrt(-v.x))}i (imaginary).` }; const r = v.x < 0 ? -Math.pow(-v.x, 1 / v.n) : Math.pow(v.x, 1 / v.n); let rad = ''; if (v.n === 2 && Number.isInteger(v.x) && v.x > 0 && v.x < 1e12) { const [o, i] = simpRad(v.x); rad = i === 1 ? String(o) : o === 1 ? `√${i}` : `${o}√${i}`; } const rr = Math.round(r); return { raw: { r }, main: { label: `${v.n === 2 ? 'Square' : v.n === 3 ? 'Cube' : v.n + 'th'} root of ${gN(v.x)}`, value: gN(r, 12), sub: rad && rad !== gN(r, 12) ? `Simplified radical: ${rad}` : Math.abs(rr ** v.n - v.x) < 1e-9 * Math.abs(v.x) && Math.abs(r - rr) < 1e-9 ? 'A perfect root' : '' }, stats: [['Square root', v.x >= 0 ? gN(Math.sqrt(v.x), 12) : 'imaginary'], ['Cube root', gN(Math.cbrt(v.x), 12)], ['Check: result^n', gN(Math.pow(Math.abs(r), v.n) * (v.x < 0 ? -1 : 1), 10)], ['As exponent', `${gN(v.x)}^(1/${v.n})`]], note: 'Square root of 1 to 20: ' + Array.from({ length: 20 }, (_, i) => `√${i + 1} = ${gN(Math.sqrt(i + 1), 6)}`).slice(0, 0) }; },
  { keywords: ['root calculator', 'square root calculator', 'cube root calculator', 'nth root calculator', 'simplify square root', 'radical calculator'], how: ['Enter the number.', 'Enter the root, 2 for a square root, 3 for a cube root.', 'Read the root and the simplified radical.'], formula: 'ⁿ√x = x^(1/n)\n√(a²b) = a√b', faq: [['How do you simplify a square root?', 'Pull out the biggest perfect square factor. √72 = √(36 × 2) = 6√2.'], ['Can you take the square root of a negative number?', 'Not among real numbers. The result is imaginary, written with i.'], ['What is the cube root?', 'The number that multiplied by itself three times gives the original. The cube root of 27 is 3.']], related: ['exponent-calculator', 'log-calculator', 'quadratic-formula-calculator', 'pythagorean-theorem-calculator'] });

const MLOG = M1('log-calculator', 'Log Calculator', 'Logarithm to any base, natural log and antilog',
  'Calculate a logarithm to any base, plus the natural log (ln), common log (log₁₀) and binary log (log₂). Switch to antilog to reverse it.',
  [S('mode', 'Find', 'log', [['log', 'Logarithm: log_b(x)'], ['anti', 'Antilog: b^y']]), N('x', 'Number x', 1000, { dp: 10, min: -1e300, show: v => v.mode === 'log' }), N('y', 'Logarithm y', 3, { dp: 10, min: -1e300, show: v => v.mode === 'anti' }), N('b', 'Base b', 10, { dp: 10, min: 0, half: true })],
  (v, F) => { if (v.b <= 0 || v.b === 1) return { error: 'The base must be positive and not equal to 1.' }; if (v.mode === 'anti') { const r = Math.pow(v.b, v.y); return { raw: { r }, main: { label: `${gN(v.b)}^${gN(v.y)} =`, value: gN(r), sub: `log base ${gN(v.b)} of ${gN(r)} = ${gN(v.y)}` } }; } if (v.x <= 0) return { error: 'The number must be greater than 0.' }; const r = Math.log(v.x) / Math.log(v.b); return { raw: { r }, main: { label: `log base ${gN(v.b)} of ${gN(v.x)}`, value: gN(r, 12), sub: `${gN(v.b)}^${gN(r, 8)} = ${gN(v.x)}` }, stats: [['Natural log ln(x)', gN(Math.log(v.x), 12)], ['Common log log₁₀(x)', gN(Math.log10(v.x), 12)], ['Binary log log₂(x)', gN(Math.log2(v.x), 12)]] }; },
  { keywords: ['log calculator', 'logarithm calculator', 'natural log calculator', 'ln calculator', 'log base 2 calculator', 'antilog calculator'], how: ['Choose logarithm or antilog.', 'Enter the number and the base.', 'Read the answer plus ln, log10 and log2 of the same number.'], formula: 'log_b(x) = ln(x) ÷ ln(b)\nlog_b(x) = y  ⇔  b^y = x\nln uses base e ≈ 2.71828', faq: [['What is a logarithm?', 'The power you raise the base to in order to get the number. log₁₀(1000) = 3 because 10³ = 1000.'], ['What is the difference between log and ln?', 'log is usually base 10 and ln is base e, the natural logarithm.'], ['Can you take the log of zero or a negative?', 'No. Real logarithms need a positive number.']], related: ['exponent-calculator', 'scientific-calculator', 'root-calculator', 'half-life-calculator'] });

function sciParse(str) {
  let s = String(str).trim().replace(/[,\s]/g, ''), sign = '';
  if (s[0] === '-' || s[0] === '+') { if (s[0] === '-') sign = '-'; s = s.slice(1); }
  s = s.replace(/[x×]10\^?/i, 'e').replace(/\^/g, '');
  const m = /^(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(s); if (!m || m[1] === '' || m[1] === '.') return null;
  const [ip, fp = ''] = m[1].split('.'), all = ip + fp, lead = all.search(/[1-9]/); if (lead < 0) return { sign: '', digits: '0', exp: 0, zero: true };
  const digits = all.slice(lead).replace(/0+$/, '') || '0';
  return { sign, digits, exp: ip.length - lead - 1 + (m[2] ? +m[2] : 0) };
}
function plainStr(p) { if (p.zero) return '0'; const d = p.digits, e = p.exp; let s; if (e >= d.length - 1) s = d + '0'.repeat(e - d.length + 1); else if (e >= 0) s = d.slice(0, e + 1) + '.' + d.slice(e + 1); else s = '0.' + '0'.repeat(-e - 1) + d; return p.sign + s; }
const MSCINOT = M1('scientific-notation-calculator', 'Scientific Notation Calculator', 'Convert numbers to and from scientific, E and engineering notation',
  'Convert any number to scientific notation, E notation and engineering notation, or turn a × 10ⁿ back into a plain decimal. Significant figures are counted for you.',
  [X('n', 'Number', '123456.789', { ph: 'e.g. 0.00045 or 6.02e23' })],
  (v, F) => { const p = sciParse(v.n); if (!p) return { error: 'Enter a number such as 123456, 0.00045 or 6.02e23.' }; if (p.zero) return { raw: { p }, main: { label: 'Scientific notation', value: '0 × 10⁰' } }; const mant = p.digits[0] + (p.digits.length > 1 ? '.' + p.digits.slice(1) : ''), sci = `${p.sign}${mant} × 10${sup(p.exp)}`, e3 = Math.floor(p.exp / 3) * 3, sh = p.exp - e3, d2 = p.digits.padEnd(sh + 1, '0'), em = d2.slice(0, sh + 1) + (d2.length > sh + 1 ? '.' + d2.slice(sh + 1) : ''); return { raw: { p, sci }, main: { label: 'Scientific notation', value: sci, sub: `E notation: ${p.sign}${mant}E${p.exp >= 0 ? '+' : ''}${p.exp}` }, stats: [['E notation', `${p.sign}${mant}e${p.exp}`], ['Engineering notation', `${p.sign}${em} × 10${sup(e3)}`], ['Standard decimal', plainStr(p)], ['Significant figures', String(p.digits.length)], ['Order of magnitude', String(p.exp)]], note: 'Trailing zeros in a number without a decimal point are not counted as significant figures here.' }; },
  { keywords: ['scientific notation calculator', 'convert to scientific notation', 'standard form calculator', 'engineering notation', 'e notation converter'], how: ['Type a number or a value such as 6.02e23.', 'Read it in scientific, E and engineering notation.', 'The standard decimal form and significant figure count are shown too.'], formula: 'N = a × 10ⁿ, where 1 ≤ |a| < 10 and n is an integer\nEngineering notation: n is a multiple of 3', faq: [['How do you write a number in scientific notation?', 'Move the decimal point until one non-zero digit is left of it, then multiply by 10 raised to the number of places moved.'], ['What is E notation?', '1.5E6 means 1.5 × 10⁶. Calculators and spreadsheets use it.'], ['What is engineering notation?', 'Like scientific notation, but the power of ten is always a multiple of 3, matching units like kilo, mega and milli.']], related: ['exponent-calculator', 'rounding-calculator', 'big-number-calculator', 'scientific-calculator'] });

const MBIG = M1('big-number-calculator', 'Big Number Calculator', 'Exact arithmetic on huge integers',
  'Add, subtract, multiply, divide, raise to a power, take factorials or find the greatest common factor of integers with hundreds of digits, with no rounding at all.',
  [X('a', 'First number (A)', '123456789012345678901234567890'), S('op', 'Operation', 'mul', [['add', 'A + B'], ['sub', 'A − B'], ['mul', 'A × B'], ['div', 'A ÷ B (quotient and remainder)'], ['mod', 'A mod B'], ['pow', 'A ^ B'], ['gcd', 'GCD(A, B)'], ['fact', 'A! (factorial)']], { half: true }), X('b', 'Second number (B)', '987654321098765432109876543210', { half: true, show: v => v.op !== 'fact' })],
  (v, F) => { const clean = s => String(s).replace(/[,\s]/g, ''), ok = s => /^-?\d{1,2000}$/.test(s); const as = clean(v.a), bs = clean(v.b); if (!ok(as)) return { error: 'A must be a whole number (digits only, up to 2,000 digits).' }; if (v.op !== 'fact' && !ok(bs)) return { error: 'B must be a whole number (digits only, up to 2,000 digits).' }; const A = BigInt(as), B = v.op === 'fact' ? 0n : BigInt(bs); let r, extra = []; switch (v.op) { case 'add': r = A + B; break; case 'sub': r = A - B; break; case 'mul': r = A * B; break; case 'div': if (B === 0n) return { error: 'You cannot divide by zero.' }; r = A / B; extra.push(['Remainder', (A % B).toString()]); break; case 'mod': if (B === 0n) return { error: 'You cannot divide by zero.' }; r = ((A % B) + B) % B; break; case 'pow': if (B < 0n || B > 5000n) return { error: 'The exponent must be between 0 and 5,000.' }; if (B > 0n && (A.toString().length - (A < 0n ? 1 : 0)) * Number(B) > 20000) return { error: 'The result would be too large. Try a smaller base or exponent.' }; r = A ** B; break; case 'gcd': r = gcdBig(A, B); break; default: if (A < 0n || A > 2000n) return { error: 'Factorial works for 0 to 2,000.' }; r = 1n; for (let i = 2n; i <= A; i++) r *= i; } const s = r.toString(), digits = s.replace('-', '').length, short = s.length > 36 ? s.slice(0, 18) + '…' + s.slice(-14) : s, grouped = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return { raw: { s }, main: { label: 'Result', value: short, sub: `${digits} digit${digits > 1 ? 's' : ''}${digits > 36 ? ' (shortened here, full number below)' : ''}` }, stats: [...extra, ['Digits', String(digits)], ['Sign', r < 0n ? 'Negative' : r === 0n ? 'Zero' : 'Positive'], ['Even or odd', r % 2n === 0n ? 'Even' : 'Odd'], ['Scientific notation', r === 0n ? '0' : `${s.replace('-', '')[0]}.${s.replace('-', '').slice(1, 8) || '0'} × 10${sup(digits - 1)}`]], tables: [{ title: 'Full result', cols: ['Plain digits', 'With commas'], rows: [[`<span style="word-break:break-all">${s}</span>`, `<span style="word-break:break-all">${grouped}</span>`]] }] }; },
  { keywords: ['big number calculator', 'large number calculator', 'huge number calculator', 'bigint calculator', 'factorial calculator', 'exact arithmetic calculator'], how: ['Type or paste your whole numbers (no decimals).', 'Choose the operation.', 'The exact result is shown in full below the summary.'], formula: 'Uses arbitrary-precision integer arithmetic, so results are exact.\nn! = n × (n−1) × … × 1', faq: [['How big can the numbers be?', 'Up to 2,000 digits per number, and factorials up to 2,000!.'], ['Why not use a normal calculator?', 'Ordinary calculators keep only about 15 digits and round the rest. This one stays exact.'], ['Does it handle decimals?', 'No. It works with whole numbers (integers) only.']], related: ['scientific-notation-calculator', 'permutation-combination-calculator', 'gcf-calculator', 'binary-calculator'] });

function secureInt(lo, hi) { const span = hi - lo + 1; if (span > 4294967296 || !globalThis.crypto) return lo + Math.floor(Math.random() * span); const lim = Math.floor(4294967296 / span) * span, b = new Uint32Array(1); do { crypto.getRandomValues(b); } while (b[0] >= lim); return lo + (b[0] % span); }
function secureUnit() { if (!globalThis.crypto) return Math.random(); const b = new Uint32Array(2); crypto.getRandomValues(b); return (b[0] * 2097152 + (b[1] >>> 11)) / 9007199254740992; }
const MRNG = M1('random-number-generator', 'Random Number Generator', 'Random integers or decimals in any range',
  'Generate one or many truly random numbers between any minimum and maximum. Choose whole numbers or decimals, allow or forbid repeats and sort the list.',
  [N('lo', 'Minimum', 1, { dp: 6, min: -1e12, half: true }), N('hi', 'Maximum', 100, { dp: 6, min: -1e12, half: true }), I('n', 'How many numbers', 5, { min: 1, max: 1000, half: true }), S('t', 'Type', 'int', [['int', 'Whole numbers'], ['dec', 'Decimals']], { half: true }), I('dp', 'Decimal places', 2, { min: 1, max: 10, half: true, show: v => v.t === 'dec' }), S('u', 'Repeats', 'yes', [['yes', 'Allow repeats'], ['no', 'No repeats (unique)']], { half: true, show: v => v.t === 'int' }), S('s', 'Order', 'none', [['none', 'As generated'], ['asc', 'Smallest first'], ['desc', 'Largest first']], { half: true })],
  (v, F) => { if (v.hi < v.lo) return { error: 'The maximum must be at least the minimum.' }; let out = []; if (v.t === 'int') { const lo = Math.ceil(v.lo), hi = Math.floor(v.hi); if (hi < lo) return { error: 'There is no whole number in that range.' }; if (v.u === 'no') { if (hi - lo + 1 < v.n) return { error: `Only ${hi - lo + 1} different whole numbers exist in that range, so ${v.n} unique numbers is not possible.` }; const used = new Set(); while (used.size < v.n) used.add(secureInt(lo, hi)); out = [...used]; } else for (let i = 0; i < v.n; i++) out.push(secureInt(lo, hi)); } else for (let i = 0; i < v.n; i++) out.push(+(v.lo + secureUnit() * (v.hi - v.lo)).toFixed(v.dp)); if (v.s === 'asc') out.sort((a, b) => a - b); else if (v.s === 'desc') out.sort((a, b) => b - a); const sum = out.reduce((a, b) => a + b, 0); return { raw: { out }, main: { label: v.n === 1 ? 'Your random number' : `Your ${v.n} random numbers`, value: out.slice(0, 10).join(', ') + (out.length > 10 ? ' …' : ''), sub: `Between ${gN(v.lo)} and ${gN(v.hi)}` }, stats: [['Sum', gN(sum)], ['Average', gN(sum / out.length)], ['Smallest', gN(Math.min(...out))], ['Largest', gN(Math.max(...out))]], tables: out.length > 1 ? [{ title: 'All numbers', cols: ['#', 'Number'], rows: out.map((x, i) => [i + 1, x]) }] : [], note: 'Uses your browser\'s cryptographically secure random generator. Press the button for a fresh set.' }; },
  { reroll: 'Generate again', keywords: ['random number generator', 'random number picker', 'random number between', 'lottery number generator', 'random integer generator'], how: ['Set the minimum and maximum.', 'Choose how many numbers, whole or decimal, and whether repeats are allowed.', 'Press Generate again for a new set.'], formula: 'Whole numbers: min + random × (max − min + 1), rounded down\nDecimals: min + random × (max − min)', faq: [['Is it truly random?', 'It uses the secure random generator built into your browser, which is suitable for draws and games. The numbers are not stored or sent anywhere.'], ['How do I pick lottery numbers?', 'Set the range, for example 1 to 49, choose how many, and select No repeats.'], ['Can I get the same number twice?', 'Yes unless you choose No repeats.']], related: ['dice-roller', 'probability-calculator', 'permutation-combination-calculator', 'password-generator'] });




const G2 = 'Algebra & numbers', G3 = 'Geometry';
const M2 = (slug, name, short, intro, fields, compute, o) => T('math', G2, { slug, name, short, intro, fields, compute, ...o });
const M3 = (slug, name, short, intro, fields, compute, o) => T('math', G3, { slug, name, short, intro, fields, compute, ...o });
const sg = (x, d = 6) => gN(+x.toFixed(d), 10);
const deg = x => x * 180 / Math.PI, rad = x => x * Math.PI / 180;

const MQUAD = M2('quadratic-formula-calculator', 'Quadratic Formula Calculator', 'Roots, discriminant, vertex and graph of ax² + bx + c',
  'Solve any quadratic equation ax² + bx + c = 0. Get real or complex roots, the discriminant, the vertex, the factored form and a graph of the parabola.',
  [N('a', 'a (coefficient of x²)', 1, { dp: 8, half: true }), N('b', 'b (coefficient of x)', -3, { dp: 8, half: true }), N('c', 'c (constant)', -4, { dp: 8, half: true })],
  (v, F) => { const { a, b, c } = v; if (a === 0) { if (b === 0) return { error: 'With a = 0 and b = 0 there is no equation to solve.' }; return { raw: { x: -c / b }, main: { label: 'Linear equation (a = 0): x', value: gN(-c / b), sub: `${gN(b)}x + ${gN(c)} = 0` } }; } const D = b * b - 4 * a * c, vx = -b / (2 * a), vy = a * vx * vx + b * vx + c; let r1, r2, main, kind; if (D > 0) { r1 = (-b + Math.sqrt(D)) / (2 * a); r2 = (-b - Math.sqrt(D)) / (2 * a); kind = 'Two real roots'; main = `x₁ = ${gN(r1, 10)},  x₂ = ${gN(r2, 10)}`; } else if (D === 0) { r1 = r2 = vx; kind = 'One repeated real root'; main = `x = ${gN(r1, 10)}`; } else { const re = vx, im = Math.sqrt(-D) / (2 * Math.abs(a)); kind = 'Two complex roots'; main = `x = ${gN(re, 8)} ± ${gN(im, 8)}i`; } const span = D > 0 ? Math.max(Math.abs(r1 - r2), 2) * 0.9 : Math.max(Math.abs(vx) * 0.5, 3), x0 = vx - span - 1, x1 = vx + span + 1, pts = []; for (let i = 0; i <= 60; i++) { const x = x0 + (x1 - x0) * i / 60; pts.push([+x.toFixed(4), +(a * x * x + b * x + c).toFixed(4)]); } return { raw: { D, r1, r2, vx, vy }, main: { label: kind, value: main, sub: `Discriminant Δ = ${gN(D)}` }, stats: [['Discriminant (b² − 4ac)', gN(D)], ['Vertex', `(${gN(vx, 8)}, ${gN(vy, 8)})`], ['Axis of symmetry', `x = ${gN(vx, 8)}`], ['Opens', a > 0 ? 'Upward (minimum)' : 'Downward (maximum)'], ['y-intercept', gN(c)], ['Sum of roots (−b/a)', gN(-b / a, 8)], ['Product of roots (c/a)', gN(c / a, 8)], ['Factored form', D >= 0 ? `${gN(a)}(x ${r1 <= 0 ? '+' : '−'} ${gN(Math.abs(r1), 6)})(x ${r2 <= 0 ? '+' : '−'} ${gN(Math.abs(r2), 6)})` : 'Not factorable over the reals']], chart: { type: 'line', label: `y = ${gN(a)}x² + ${gN(b)}x + ${gN(c)}`, xLabel: 'x', series: [{ name: 'y', pts }] } }; },
  { keywords: ['quadratic formula calculator', 'quadratic equation solver', 'solve quadratic equation', 'discriminant calculator', 'parabola vertex calculator', 'roots calculator'], how: ['Write your equation as ax² + bx + c = 0.', 'Enter a, b and c.', 'Read the roots, discriminant, vertex and the graph.'], formula: 'x = (−b ± √(b² − 4ac)) ÷ 2a\nDiscriminant Δ = b² − 4ac\nΔ > 0: two real roots · Δ = 0: one root · Δ < 0: two complex roots\nVertex: x = −b ÷ 2a', faq: [['What is the quadratic formula?', 'x = (−b ± √(b² − 4ac)) ÷ 2a. It gives the solutions of any quadratic equation.'], ['What does the discriminant tell me?', 'Positive: two real solutions. Zero: one. Negative: two complex solutions with no real roots.'], ['What if a = 0?', 'Then it is not quadratic. It becomes a linear equation bx + c = 0.']], related: ['slope-calculator', 'root-calculator', 'factor-calculator', 'pythagorean-theorem-calculator'] });

const MSLOPE = M2('slope-calculator', 'Slope Calculator', 'Slope, line equation, distance and midpoint between two points',
  'Find the slope of the line through two points, plus the equation of the line, the angle, the distance and the midpoint.',
  [N('x1', 'x₁', 1, { dp: 8, half: true }), N('y1', 'y₁', 2, { dp: 8, half: true }), N('x2', 'x₂', 5, { dp: 8, half: true }), N('y2', 'y₂', 10, { dp: 8, half: true })],
  (v, F) => { const dx = v.x2 - v.x1, dy = v.y2 - v.y1, dist = Math.hypot(dx, dy); if (dx === 0 && dy === 0) return { error: 'The two points are the same, so there is no line.' }; if (dx === 0) return { raw: { m: Infinity }, main: { label: 'Slope', value: 'Undefined', sub: `Vertical line: x = ${gN(v.x1)}` }, stats: [['Distance', gN(dist, 10)], ['Midpoint', `(${gN(v.x1)}, ${gN((v.y1 + v.y2) / 2)})`], ['Angle with x-axis', '90°']] }; const m = dy / dx, b = v.y1 - m * v.x1; return { raw: { m, b, dist }, main: { label: 'Slope (m)', value: gN(m, 10), sub: `y = ${gN(m, 8)}x ${b < 0 ? '−' : '+'} ${gN(Math.abs(b), 8)}` }, stats: [['Rise (Δy) and run (Δx)', `${gN(dy)} and ${gN(dx)}`], ['y-intercept (b)', gN(b, 10)], ['x-intercept', m === 0 ? 'None (horizontal)' : gN(-b / m, 10)], ['Angle with x-axis', gN(deg(Math.atan(m)), 8) + '°'], ['Distance between points', gN(dist, 10)], ['Midpoint', `(${gN((v.x1 + v.x2) / 2)}, ${gN((v.y1 + v.y2) / 2)})`], ['Perpendicular slope', m === 0 ? 'Undefined' : gN(-1 / m, 10)], ['Percent grade', gN(m * 100, 6) + '%']] }; },
  { keywords: ['slope calculator', 'slope of a line', 'slope formula calculator', 'equation of a line calculator', 'rise over run calculator', 'gradient calculator'], how: ['Enter the coordinates of the two points.', 'Read the slope and the equation of the line.', 'Distance, midpoint and angle are shown below.'], formula: 'm = (y₂ − y₁) ÷ (x₂ − x₁)\nLine: y = mx + b, where b = y₁ − m·x₁\nDistance = √((x₂ − x₁)² + (y₂ − y₁)²)', faq: [['What is slope?', 'How steep a line is: the rise divided by the run.'], ['What is the slope of a vertical line?', 'It is undefined because the run is zero.'], ['What is a perpendicular slope?', 'The negative reciprocal. A line with slope 2 is perpendicular to one with slope −1/2.']], related: ['distance-calculator', 'quadratic-formula-calculator', 'right-triangle-calculator', 'pythagorean-theorem-calculator'] });

const MSEQ = M2('number-sequence-calculator', 'Number Sequence Calculator', 'Arithmetic, geometric and Fibonacci sequences',
  'Find the nth term and the sum of an arithmetic, geometric or Fibonacci sequence, and list the first terms.',
  [S('t', 'Sequence type', 'ar', [['ar', 'Arithmetic (add a constant)'], ['ge', 'Geometric (multiply by a constant)'], ['fi', 'Fibonacci']]), N('a1', 'First term (a₁)', 3, { dp: 8, half: true, show: v => v.t !== 'fi' }), N('d', 'Common difference or ratio', 4, { dp: 8, half: true, show: v => v.t !== 'fi' }), I('n', 'Term number (n)', 10, { min: 1, max: 1000, half: true })],
  (v, F) => { const n = v.n; let nth, sum, list = [], inf = null, f; if (v.t === 'fi') { if (n > 300) return { error: 'For Fibonacci use n up to 300.' }; let a = 0n, b = 1n, s = 0n; for (let i = 1; i <= n; i++) { const next = a + b; if (i <= 20) list.push(b.toString()); s += b; [a, b] = [b, next]; } nth = a.toString(); sum = (BigInt(nth) * 0n + s).toString(); f = 'Fₙ = Fₙ₋₁ + Fₙ₋₂ with F₁ = F₂ = 1'; const nthS = nth.length > 30 ? nth.slice(0, 12) + '…(' + nth.length + ' digits)' : nth; return { raw: { nth, sum }, main: { label: `Fibonacci term F${n}`, value: nthS, sub: `Sum of the first ${n} terms = ${sum.length > 30 ? sum.slice(0, 12) + '…' : sum}` }, stats: [['Golden ratio estimate Fₙ₊₁ ÷ Fₙ', '≈ 1.618034'], ['Formula', f]], tables: [{ title: 'First terms', cols: ['n', 'Fₙ'], rows: list.map((x, i) => [i + 1, x]) }] }; } if (v.t === 'ar') { nth = v.a1 + (n - 1) * v.d; sum = n / 2 * (2 * v.a1 + (n - 1) * v.d); f = `aₙ = a₁ + (n − 1)d = ${gN(v.a1)} + (n − 1) × ${gN(v.d)}`; } else { nth = v.a1 * Math.pow(v.d, n - 1); sum = v.d === 1 ? n * v.a1 : v.a1 * (1 - Math.pow(v.d, n)) / (1 - v.d); if (Math.abs(v.d) < 1) inf = v.a1 / (1 - v.d); f = `aₙ = a₁ × r^(n−1) = ${gN(v.a1)} × ${gN(v.d)}^(n−1)`; } let t = v.a1; for (let i = 0; i < Math.min(n, 20); i++) { list.push(t); t = v.t === 'ar' ? t + v.d : t * v.d; } return { raw: { nth, sum }, main: { label: `Term a${n}`, value: gN(nth), sub: `Sum of the first ${n} terms = ${gN(sum)}` }, stats: [['nth term formula', f], ['Sum of first n terms', gN(sum)], ...(inf != null ? [['Sum to infinity (|r| < 1)', gN(inf)]] : []), ['Average of first n terms', gN(sum / n)]], tables: [{ title: 'First terms', cols: ['n', 'aₙ'], rows: list.map((x, i) => [i + 1, gN(x)]) }] }; },
  { keywords: ['number sequence calculator', 'arithmetic sequence calculator', 'geometric sequence calculator', 'fibonacci calculator', 'nth term calculator', 'sequence sum calculator'], how: ['Choose arithmetic, geometric or Fibonacci.', 'Enter the first term, the difference or ratio, and which term you want.', 'Read the nth term, the sum and the first terms of the sequence.'], formula: 'Arithmetic: aₙ = a₁ + (n − 1)d, Sₙ = n/2 × (2a₁ + (n − 1)d)\nGeometric: aₙ = a₁ × rⁿ⁻¹, Sₙ = a₁(1 − rⁿ) ÷ (1 − r)\nFibonacci: Fₙ = Fₙ₋₁ + Fₙ₋₂', faq: [['What is an arithmetic sequence?', 'A list where each term is the previous plus a fixed number, such as 3, 7, 11, 15.'], ['What is a geometric sequence?', 'Each term is the previous times a fixed number, such as 2, 6, 18, 54.'], ['When does a geometric series have a finite sum to infinity?', 'When the ratio is between −1 and 1. The sum is a₁ ÷ (1 − r).']], related: ['average-calculator', 'big-number-calculator', 'exponent-calculator', 'permutation-combination-calculator'] });

function mxParse(s) { const rows = String(s).trim().split(/\n+/).map(r => r.trim().split(/[\s,;]+/).filter(Boolean).map(Number)).filter(r => r.length); if (!rows.length) return { error: 'Enter a matrix with one row per line.' }; const c = rows[0].length; if (rows.some(r => r.length !== c)) return { error: 'Every row needs the same number of entries.' }; if (rows.some(r => r.some(x => !isFinite(x)))) return { error: 'The matrix must contain only numbers.' }; if (rows.length > 8 || c > 8) return { error: 'Please use matrices up to 8 × 8.' }; return { m: rows }; }
function mxDet(m) { const n = m.length, a = m.map(r => [...r]); let d = 1; for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k; if (Math.abs(a[p][i]) < 1e-12) return 0; if (p !== i) { [a[p], a[i]] = [a[i], a[p]]; d = -d; } d *= a[i][i]; for (let k = i + 1; k < n; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j < n; j++) a[k][j] -= f * a[i][j]; } } return d; }
function mxInv(m) { const n = m.length, a = m.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => +(i === j))]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k; if (Math.abs(a[p][i]) < 1e-12) return null; [a[p], a[i]] = [a[i], a[p]]; const d = a[i][i]; for (let j = 0; j < 2 * n; j++) a[i][j] /= d; for (let k = 0; k < n; k++) if (k !== i) { const f = a[k][i]; for (let j = 0; j < 2 * n; j++) a[k][j] -= f * a[i][j]; } } return a.map(r => r.slice(n)); }
function mxRank(m) { const a = m.map(r => [...r]), R = a.length, C = a[0].length; let rank = 0; for (let c = 0; c < C && rank < R; c++) { let p = rank; for (let k = rank + 1; k < R; k++) if (Math.abs(a[k][c]) > Math.abs(a[p][c])) p = k; if (Math.abs(a[p][c]) < 1e-10) continue; [a[p], a[rank]] = [a[rank], a[p]]; for (let k = rank + 1; k < R; k++) { const f = a[k][c] / a[rank][c]; for (let j = c; j < C; j++) a[k][j] -= f * a[rank][j]; } rank++; } return rank; }
const mxTable = (title, m) => ({ title, cols: ['', ...m[0].map((_, j) => 'Col ' + (j + 1))], rows: m.map((r, i) => ['Row ' + (i + 1), ...r.map(x => gN(+x.toFixed(10), 8))]) });
const MMATRIX = M2('matrix-calculator', 'Matrix Calculator', 'Add, multiply, invert and find the determinant of matrices',
  'Add, subtract and multiply matrices, or find the determinant, inverse, transpose and rank of a matrix. Enter one row per line, with numbers separated by spaces.',
  [S('op', 'Operation', 'mul', [['add', 'A + B'], ['sub', 'A − B'], ['mul', 'A × B'], ['det', 'Determinant of A'], ['inv', 'Inverse of A'], ['tr', 'Transpose of A'], ['rank', 'Rank and trace of A'], ['pow', 'A squared (A²)']]), A('a', 'Matrix A (one row per line)', '1 2\n3 4'), A('b', 'Matrix B', '5 6\n7 8', { show: v => ['add', 'sub', 'mul'].includes(v.op) })],
  (v, F) => { const pa = mxParse(v.a); if (pa.error) return { error: 'Matrix A: ' + pa.error }; const a = pa.m; let b; if (['add', 'sub', 'mul'].includes(v.op)) { const pb = mxParse(v.b); if (pb.error) return { error: 'Matrix B: ' + pb.error }; b = pb.m; } const R = a.length, C = a[0].length; if (['det', 'inv', 'rank', 'pow'].includes(v.op) && R !== C && v.op !== 'rank') return { error: 'This operation needs a square matrix (same number of rows and columns).' }; let res, main; if (v.op === 'add' || v.op === 'sub') { if (b.length !== R || b[0].length !== C) return { error: 'For + and − both matrices need the same size.' }; res = a.map((r, i) => r.map((x, j) => v.op === 'add' ? x + b[i][j] : x - b[i][j])); } else if (v.op === 'mul') { if (C !== b.length) return { error: `A is ${R}×${C} and B is ${b.length}×${b[0].length}. The columns of A must equal the rows of B.` }; res = a.map(r => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0))); } else if (v.op === 'tr') res = a[0].map((_, j) => a.map(r => r[j])); else if (v.op === 'pow') res = a.map(r => a[0].map((_, j) => r.reduce((s, x, k) => s + x * a[k][j], 0))); else if (v.op === 'inv') { if (Math.abs(mxDet(a)) < 1e-12) return { error: 'This matrix is singular (determinant 0), so it has no inverse.' }; res = mxInv(a); } if (v.op === 'det') { const d = mxDet(a); return { raw: { d }, main: { label: `Determinant of A (${R}×${R})`, value: gN(+d.toFixed(10), 10), sub: d === 0 ? 'Singular: no inverse' : 'Invertible' }, tables: [mxTable('Matrix A', a)] }; } if (v.op === 'rank') { const rk = mxRank(a), tr = R === C ? a.reduce((s, r, i) => s + r[i], 0) : null; return { raw: { rk }, main: { label: 'Rank of A', value: String(rk), sub: `${R} × ${C} matrix` }, stats: [['Trace', tr == null ? 'Square matrices only' : gN(tr)], ['Determinant', R === C ? gN(+mxDet(a).toFixed(10)) : 'Square matrices only']], tables: [mxTable('Matrix A', a)] }; } return { raw: { res }, main: { label: 'Result', value: `${res.length} × ${res[0].length} matrix`, sub: res.map(r => r.map(x => gN(+x.toFixed(8), 6)).join('  ')).join('   |   ') }, tables: [mxTable('Result', res)], stats: R === C && v.op !== 'tr' ? [['Determinant of A', gN(+mxDet(a).toFixed(10))]] : [] }; },
  { keywords: ['matrix calculator', 'matrix multiplication calculator', 'inverse matrix calculator', 'determinant calculator', 'matrix addition', 'transpose matrix calculator'], how: ['Choose the operation.', 'Type matrix A with one row per line and spaces between entries. Add matrix B if needed.', 'Read the result matrix, determinant or rank.'], formula: 'Product: (AB)ᵢⱼ = Σ Aᵢₖ × Bₖⱼ  (columns of A = rows of B)\n2×2 determinant: ad − bc\nInverse exists only if det ≠ 0', faq: [['When can I multiply two matrices?', 'When the number of columns of the first equals the number of rows of the second.'], ['What does a zero determinant mean?', 'The matrix is singular: it has no inverse and its rows are linearly dependent.'], ['Is A × B the same as B × A?', 'Usually not. Matrix multiplication is not commutative.']], related: ['quadratic-formula-calculator', 'slope-calculator', 'gcf-calculator', 'number-sequence-calculator'] });

function primeFacs(n) { const f = new Map(); let x = n; for (let p = 2; p * p <= x && p < 3.2e7; p += p === 2 ? 1 : 2) { while (x % p === 0) { f.set(p, (f.get(p) || 0) + 1); x /= p; } } if (x > 1) f.set(x, (f.get(x) || 0) + 1); return f; }
function facStr(f) { return [...f].map(([p, e]) => e > 1 ? `${p}${sup(e)}` : String(p)).join(' × '); }
function divisorsOf(n) { const d = [], hi = []; for (let i = 1; i * i <= n; i++) if (n % i === 0) { d.push(i); if (i * i !== n) hi.push(n / i); } return d.concat(hi.reverse()); }
const bigInt = (id, label, def, o = {}) => I(id, label, def, { min: 1, max: 1e12, ...o });
const MFACTOR = M2('factor-calculator', 'Factor Calculator', 'All factors and factor pairs of a number',
  'List every factor of a number, its factor pairs, how many there are, their sum, and whether the number is prime.',
  [bigInt('n', 'Number', 360)],
  (v, F) => { const d = divisorsOf(v.n), f = primeFacs(v.n), prime = d.length === 2, sum = d.reduce((a, b) => a + b, 0), pairs = []; for (let i = 0; i < d.length / 2; i++) pairs.push([d[i], d[d.length - 1 - i]]); return { raw: { d }, main: { label: `Factors of ${gN(v.n)}`, value: d.length > 24 ? d.slice(0, 24).map(x => gN(x)).join(', ') + ' …' : d.map(x => gN(x)).join(', '), sub: `${d.length} factors` + (prime ? ' · prime number' : v.n === 1 ? '' : ' · composite number') }, stats: [['Number of factors', String(d.length)], ['Sum of factors', gN(sum)], ['Prime factorization', v.n === 1 ? '1' : facStr(f)], ['Prime?', v.n === 1 ? 'Neither prime nor composite' : prime ? 'Yes' : 'No'], ['Perfect number?', sum - v.n === v.n ? 'Yes' : 'No'], ['Perfect square?', Number.isInteger(Math.sqrt(v.n)) ? 'Yes' : 'No']], tables: [{ title: 'Factor pairs', cols: ['Factor', '×', 'Factor'], rows: pairs.slice(0, 500).map(p => [gN(p[0]), '×', gN(p[1])]) }] }; },
  { keywords: ['factor calculator', 'factors of a number', 'factor pairs calculator', 'list all factors', 'is it prime calculator', 'divisors calculator'], how: ['Enter a whole number.', 'See all of its factors and factor pairs.', 'The prime factorization and prime test are shown too.'], formula: 'A factor of n divides n with no remainder.\nFactors come in pairs (a, b) with a × b = n.', faq: [['What is a factor?', 'A number that divides another exactly. The factors of 12 are 1, 2, 3, 4, 6 and 12.'], ['How do I know if a number is prime?', 'A prime has exactly two factors: 1 and itself.'], ['What is a perfect number?', 'A number equal to the sum of its proper factors, such as 6 (1 + 2 + 3) and 28.']], related: ['prime-factorization-calculator', 'gcf-calculator', 'lcm-calculator', 'common-factor-calculator'] });

const MPRIME = M2('prime-factorization-calculator', 'Prime Factorization Calculator', 'Break a number into its prime factors with steps',
  'Write any number as a product of primes and see each division step, plus divisor count, divisor sum and Euler\'s totient.',
  [I('n', 'Number', 360, { min: 2, max: 9e15 })],
  (v, F) => { if (v.n > 9007199254740991) return { error: 'Please use a number up to 9,007,199,254,740,991.' }; const f = primeFacs(v.n), steps = []; let x = v.n; for (const [p, e] of f) for (let i = 0; i < e; i++) { steps.push([gN(x), String(p), gN(x / p)]); x /= p; } const prime = f.size === 1 && [...f.values()][0] === 1, nd = [...f.values()].reduce((a, e) => a * (e + 1), 1), sd = [...f].reduce((a, [p, e]) => a * ((p ** (e + 1) - 1) / (p - 1)), 1), tot = [...f.keys()].reduce((a, p) => a * (1 - 1 / p), v.n); return { raw: { f: [...f] }, main: { label: `Prime factorization of ${gN(v.n)}`, value: prime ? `${gN(v.n)} is prime` : facStr(f), sub: prime ? 'Its only prime factor is itself' : [...f].flatMap(([p, e]) => Array(e).fill(p)).join(' × ') }, stats: [['Distinct prime factors', String(f.size)], ['Total prime factors (with repeats)', String([...f.values()].reduce((a, b) => a + b, 0))], ['Number of divisors', gN(nd)], ['Sum of divisors', gN(sd)], ["Euler's totient φ(n)", gN(Math.round(tot))]], tables: prime ? [] : [{ title: 'Division steps', cols: ['Number', 'Divide by prime', 'Result'], rows: steps }] }; },
  { keywords: ['prime factorization calculator', 'prime factors calculator', 'factor tree calculator', 'prime factorization of a number', 'is prime calculator'], how: ['Enter a whole number of 2 or more.', 'Read the prime factorization in exponent form.', 'Follow the division steps in the table.'], formula: 'Divide by the smallest prime that fits, repeat with the result, until you reach 1.\nn = p₁^a × p₂^b × …', faq: [['What is prime factorization?', 'Writing a number as a product of prime numbers. 60 = 2² × 3 × 5.'], ['Is the factorization unique?', 'Yes. Every whole number above 1 has exactly one prime factorization (the Fundamental Theorem of Arithmetic).'], ['How big a number can it handle?', 'Up to about 9 quadrillion, within a few seconds.']], related: ['factor-calculator', 'gcf-calculator', 'lcm-calculator', 'big-number-calculator'] });

function intList(str, max = 30) { const p = numList(str); if (p.error) return p; if (p.a.some(x => !Number.isInteger(x) || x < 1 || x > 1e15)) return { error: 'Use whole numbers from 1 up to 1,000,000,000,000,000.' }; if (p.a.length < 2) return { error: 'Enter at least two numbers.' }; if (p.a.length > max) return { error: `Please use ${max} numbers or fewer.` }; return p; }
const listField = (def) => A('d', 'Numbers (separated by commas, spaces or new lines)', def);
const bigGcd = a => a.map(BigInt).reduce((x, y) => gcdBig(x, y));
const MCOMMON = M2('common-factor-calculator', 'Common Factor Calculator', 'All common factors of two or more numbers',
  'Find every factor shared by two or more numbers, plus their greatest common factor.',
  [listField('48, 180')],
  (v, F) => { const p = intList(v.d); if (p.error) return p; const g = Number(bigGcd(p.a)), c = divisorsOf(g); return { raw: { g, c }, main: { label: `Common factors of ${p.a.map(x => gN(x)).join(', ')}`, value: c.map(x => gN(x)).join(', '), sub: `Greatest common factor = ${gN(g)}` }, stats: [['Greatest common factor (GCF)', gN(g)], ['Number of common factors', String(c.length)], ['Coprime?', g === 1 ? 'Yes, only 1 in common' : 'No']], tables: [{ title: 'Factors of each number', cols: ['Number', 'Factors'], rows: p.a.slice(0, 10).map(x => [gN(x), divisorsOf(x).length > 40 ? divisorsOf(x).slice(0, 40).join(', ') + ' …' : divisorsOf(x).join(', ')]) }] }; },
  { keywords: ['common factor calculator', 'common factors of two numbers', 'shared factors', 'common divisors calculator'], how: ['Enter two or more whole numbers.', 'Read the list of common factors.', 'The greatest one is the GCF.'], formula: 'The common factors of a set of numbers are exactly the factors of their GCF.', faq: [['What are common factors?', 'Numbers that divide all the given numbers evenly. For 12 and 18 they are 1, 2, 3 and 6.'], ['How do I find the greatest common factor?', 'It is the biggest of the common factors. Use the GCF calculator for steps.']], related: ['gcf-calculator', 'lcm-calculator', 'factor-calculator', 'prime-factorization-calculator'] });

const MGCF = M2('gcf-calculator', 'GCF Calculator', 'Greatest common factor (GCD) of two or more numbers, with steps',
  'Find the greatest common factor, also called the greatest common divisor (GCD) or highest common factor (HCF), using the Euclidean algorithm and prime factors.',
  [listField('48, 180, 300')],
  (v, F) => { const p = intList(v.d); if (p.error) return p; const g = bigGcd(p.a), eu = []; let a = BigInt(p.a[0]), b = BigInt(p.a[1]); while (b) { eu.push([`${a} = ${a / b} × ${b} + ${a % b}`]); [a, b] = [b, a % b]; } const pf = p.a.slice(0, 10).map(x => [gN(x), p.a.length && x < 9e15 ? facStr(primeFacs(x)) : '—']); return { raw: { g: Number(g) }, main: { label: 'Greatest common factor', value: g.toString(), sub: `GCF(${p.a.map(x => gN(x)).join(', ')})` }, stats: [['Also called', 'GCD, HCF, greatest common divisor'], ['LCM of the same numbers', p.a.length === 2 ? (BigInt(p.a[0]) / g * BigInt(p.a[1])).toString() : 'See LCM calculator'], ['Coprime?', g === 1n ? 'Yes (GCF is 1)' : 'No']], tables: [{ title: `Euclidean algorithm for ${p.a[0]} and ${p.a[1]}`, cols: ['Step'], rows: eu }, { title: 'Prime factorization of each number', cols: ['Number', 'Prime factors'], rows: pf }] }; },
  { keywords: ['gcf calculator', 'greatest common factor calculator', 'gcd calculator', 'hcf calculator', 'greatest common divisor', 'highest common factor'], inv: ['Greatest Common Factor'], how: ['Enter two or more whole numbers.', 'Read the greatest common factor.', 'Follow the Euclidean algorithm and prime factorization steps.'], formula: 'Euclid: GCF(a, b) = GCF(b, a mod b), until the remainder is 0.\nGCF(a, b) × LCM(a, b) = a × b', faq: [['What is the greatest common factor?', 'The largest number that divides all your numbers exactly. GCF(12, 18) = 6.'], ['GCF vs GCD vs HCF?', 'They are three names for the same thing.'], ['How do I use the GCF?', 'To simplify fractions: divide the top and bottom by the GCF.']], related: ['lcm-calculator', 'common-factor-calculator', 'fraction-calculator', 'prime-factorization-calculator'] });

const MLCM = M2('lcm-calculator', 'LCM Calculator', 'Least common multiple of two or more numbers, with steps',
  'Find the least common multiple (LCM) of two or more numbers, with the prime factorization method and the first multiples.',
  [listField('12, 18, 30')],
  (v, F) => { const p = intList(v.d); if (p.error) return p; const big = p.a.map(BigInt); const l = big.reduce((x, y) => x / gcdBig(x, y) * y), pm = new Map(); for (const x of p.a) for (const [q, e] of primeFacs(x)) pm.set(q, Math.max(pm.get(q) || 0, e)); const mult = []; for (const x of p.a.slice(0, 6)) mult.push([gN(x), Array.from({ length: 8 }, (_, i) => (BigInt(x) * BigInt(i + 1)).toString()).join(', ') + ' …']); return { raw: { l: l.toString() }, main: { label: 'Least common multiple', value: l.toString(), sub: `LCM(${p.a.map(x => gN(x)).join(', ')})` }, stats: [['Prime factor method', [...pm].sort((a, b) => a[0] - b[0]).map(([q, e]) => e > 1 ? `${q}${sup(e)}` : q).join(' × ') + ' (highest power of each prime)'], ['GCF of the same numbers', bigGcd(p.a).toString()]], tables: [{ title: 'First multiples', cols: ['Number', 'Multiples'], rows: mult }] }; },
  { keywords: ['lcm calculator', 'least common multiple calculator', 'lowest common multiple', 'lcd calculator', 'find the lcm'], inv: ['Least Common Multiple'], how: ['Enter two or more whole numbers.', 'Read the least common multiple.', 'See the prime factor method and lists of multiples.'], formula: 'LCM(a, b) = a × b ÷ GCF(a, b)\nPrime method: multiply the highest power of every prime that appears.', faq: [['What is the least common multiple?', 'The smallest number that every one of your numbers divides into. LCM(4, 6) = 12.'], ['What is the LCM used for?', 'Adding fractions with different denominators uses the least common denominator, which is the LCM of the denominators.'], ['How do I find LCM from GCF?', 'LCM = a × b ÷ GCF for two numbers.']], related: ['gcf-calculator', 'fraction-calculator', 'prime-factorization-calculator', 'common-factor-calculator'] });

function parseBase(str, base) { let s = String(str).trim().toLowerCase().replace(/[\s_,]/g, ''); let neg = false; if (s[0] === '-') { neg = true; s = s.slice(1); } if (base === 16) s = s.replace(/^0x/, ''); if (base === 2) s = s.replace(/^0b/, ''); if (!s) return null; const dg = '0123456789abcdefghijklmnopqrstuvwxyz'; let r = 0n; const B = BigInt(base); for (const ch of s) { const d = dg.indexOf(ch); if (d < 0 || d >= base) return null; r = r * B + BigInt(d); } return neg ? -r : r; }
function radixCalc(base, slug, name, label, def1, def2, o) {
  const nm = base === 2 ? 'binary' : 'hexadecimal';
  return M2(slug, name, o.short, o.intro,
    [S('op', 'Operation', 'conv', [['conv', 'Convert only'], ['add', 'A + B'], ['sub', 'A − B'], ['mul', 'A × B'], ['div', 'A ÷ B'], ['and', 'A AND B'], ['or', 'A OR B'], ['xor', 'A XOR B'], ['shl', 'A << B (shift left)'], ['shr', 'A >> B (shift right)']]), X('a', `Value A (${nm})`, def1, { ph: base === 2 ? '1011' : 'FF' }), X('b', `Value B (${nm})`, def2, { show: v => v.op !== 'conv' })],
    (v, F) => { const A = parseBase(v.a, base); if (A == null) return { error: `A is not a valid ${nm} number. Allowed digits: ${base === 2 ? '0 and 1' : '0-9 and A-F'}.` }; let r = A, B = null; if (v.op !== 'conv') { B = parseBase(v.b, base); if (B == null) return { error: `B is not a valid ${nm} number.` }; if (v.op === 'div' && B === 0n) return { error: 'You cannot divide by zero.' }; if ((v.op === 'shl' || v.op === 'shr') && (B < 0n || B > 4096n)) return { error: 'Shift by 0 to 4,096 bits.' }; r = { add: () => A + B, sub: () => A - B, mul: () => A * B, div: () => A / B, and: () => A & B, or: () => A | B, xor: () => A ^ B, shl: () => A << B, shr: () => A >> B }[v.op](); } const conv = b => r.toString(b).toUpperCase(), sym = { add: '+', sub: '−', mul: '×', div: '÷', and: 'AND', or: 'OR', xor: 'XOR', shl: '<<', shr: '>>', conv: '' }[v.op]; const grp = s => s.length > 8 ? s.replace(/\B(?=(....)+$)/g, ' ') : s; return { raw: { r: r.toString(), bin: r.toString(2), hex: r.toString(16) }, main: { label: `Result in ${nm}`, value: grp(conv(base)), sub: v.op === 'conv' ? `${v.a} in base ${base}` : `${A.toString(base).toUpperCase()} ${sym} ${B.toString(base).toUpperCase()}${v.op === 'div' ? ` (remainder ${(A % B).toString(base).toUpperCase()})` : ''}` }, stats: [['Decimal', r.toString()], ['Binary', grp(conv(2))], ['Hexadecimal', conv(16)], ['Octal', conv(8)], ['Bits needed', String(r === 0n ? 1 : r.toString(2).replace('-', '').length)]] }; },
    { keywords: o.kw, how: o.how, formula: o.formula, faq: o.faq, related: o.related });
}
const MBIN = radixCalc(2, 'binary-calculator', 'Binary Calculator', 'binary', '1011', '110', { short: 'Add, subtract, multiply and divide binary numbers and convert them', intro: 'Add, subtract, multiply, divide and apply AND, OR, XOR and shifts to binary numbers. Every answer is also shown in decimal, hexadecimal and octal.', kw: ['binary calculator', 'binary to decimal converter', 'binary addition calculator', 'binary converter', 'decimal to binary'], how: ['Type a binary number (only 0 and 1).', 'Choose convert, an arithmetic operation, or a bitwise operation.', 'Read the result in binary, decimal, hex and octal.'], formula: 'Each binary digit is a power of 2: 1011₂ = 1×8 + 0×4 + 1×2 + 1×1 = 11\nBinary addition: 0+0=0, 0+1=1, 1+1=10 (carry 1)', faq: [['How do I convert binary to decimal?', 'Add up the powers of two for each 1. 1101 = 8 + 4 + 1 = 13.'], ['How do I convert decimal to binary?', 'Use our Binary or Hex calculator conversion, or divide by 2 repeatedly and read the remainders backwards.'], ['What is XOR?', 'A bitwise operation that gives 1 where the two bits differ.']], related: ['hex-calculator', 'big-number-calculator', 'scientific-calculator', 'base64-encode-decode'] });
const MHEX = radixCalc(16, 'hex-calculator', 'Hex Calculator', 'hex', 'FF', '1A', { short: 'Add, subtract, multiply and divide hexadecimal numbers and convert them', intro: 'Add, subtract, multiply, divide and apply bitwise operations to hexadecimal numbers. Results are also shown in decimal, binary and octal.', kw: ['hex calculator', 'hexadecimal calculator', 'hex to decimal converter', 'hex to binary', 'hexadecimal addition'], how: ['Type a hex number using 0-9 and A-F (a 0x prefix is fine).', 'Choose convert or an operation.', 'Read the result in every base.'], formula: 'Each hex digit is a power of 16: 0xFF = 15×16 + 15 = 255\nOne hex digit = four binary bits.', faq: [['How do I convert hex to decimal?', 'Multiply each digit by its power of 16 and add. 0x2F = 2×16 + 15 = 47.'], ['Why is hex used?', 'It is a compact way to write binary: each hex digit equals four bits. Colors like #FF8800 use it.'], ['Is hex case sensitive?', 'No. ff and FF are the same value.']], related: ['binary-calculator', 'big-number-calculator', 'base64-encode-decode', 'scientific-calculator'] });

const MHALF = M2('half-life-calculator', 'Half-Life Calculator', 'Remaining amount, time elapsed or half-life from decay',
  'Solve radioactive and exponential decay problems: find the remaining quantity, the time, the half-life or the starting amount.',
  [S('f', 'Find', 'rem', [['rem', 'Remaining quantity N(t)'], ['t', 'Time elapsed t'], ['hl', 'Half-life T'], ['n0', 'Initial quantity N₀']]), N('n0', 'Initial quantity N₀', 100, { dp: 10, half: true, show: v => v.f !== 'n0' }), N('nt', 'Remaining quantity N(t)', 25, { dp: 10, half: true, show: v => v.f !== 'rem' }), N('t', 'Time elapsed (t)', 10, { dp: 10, half: true, show: v => v.f !== 't' }), N('hl', 'Half-life (T)', 5, { dp: 10, half: true, show: v => v.f !== 'hl' }), X('u', 'Time unit label', 'years', { half: true })],
  (v, F) => { let n0 = v.n0, nt = v.nt, t = v.t, hl = v.hl; const L2 = Math.LN2; if (v.f !== 'n0' && n0 <= 0) return { error: 'The initial quantity must be above zero.' }; if (v.f === 'rem') { if (hl <= 0) return { error: 'The half-life must be above zero.' }; nt = n0 * Math.pow(0.5, t / hl); } else if (v.f === 't') { if (hl <= 0 || nt <= 0 || nt > n0) return { error: 'Remaining must be above 0 and not more than the initial amount, and the half-life above 0.' }; t = hl * Math.log(n0 / nt) / L2; } else if (v.f === 'hl') { if (nt <= 0 || nt >= n0 || t <= 0) return { error: 'Remaining must be between 0 and the initial amount, and time above 0.' }; hl = t * L2 / Math.log(n0 / nt); } else { if (hl <= 0 || nt <= 0) return { error: 'Remaining quantity and half-life must be above zero.' }; n0 = nt / Math.pow(0.5, t / hl); } const lam = L2 / hl, u = v.u || 'units', main = { rem: ['Remaining quantity', gN(nt, 10)], t: ['Time elapsed', `${gN(t, 10)} ${u}`], hl: ['Half-life', `${gN(hl, 10)} ${u}`], n0: ['Initial quantity', gN(n0, 10)] }[v.f]; return { raw: { n0, nt, t, hl }, main: { label: main[0], value: main[1], sub: `${gN(t / hl, 6)} half-lives, ${gN(nt / n0 * 100, 6)}% remains` }, stats: [['Decay constant λ', gN(lam, 8) + ' per ' + u], ['Mean lifetime τ', gN(1 / lam, 8) + ' ' + u], ['Fraction remaining', gN(nt / n0, 8)], ['Fraction decayed', gN(1 - nt / n0, 8)]], tables: [{ title: 'Decay after each half-life', cols: ['Half-lives', `Time (${u})`, 'Remaining', 'Percent'], rows: Array.from({ length: 11 }, (_, k) => [k, gN(k * hl, 8), gN(n0 / Math.pow(2, k), 8), gN(100 / Math.pow(2, k), 6) + '%']) }], chart: { type: 'line', label: 'Quantity over time', xLabel: u, series: [{ name: 'N(t)', area: true, pts: Array.from({ length: 41 }, (_, i) => { const x = hl * 6 * i / 40; return [+x.toFixed(6), +(n0 * Math.pow(0.5, x / hl)).toPrecision(8)]; }) }] } }; },
  { keywords: ['half life calculator', 'radioactive decay calculator', 'exponential decay calculator', 'decay constant calculator', 'carbon dating calculator'], how: ['Choose what to find.', 'Enter the other three values and a unit label.', 'Read the result, the decay constant and the decay table.'], formula: 'N(t) = N₀ × (1/2)^(t / T)\nλ = ln 2 ÷ T\nτ = 1 ÷ λ = T ÷ ln 2', faq: [['What is half-life?', 'The time for half of a substance to decay. After two half-lives a quarter remains.'], ['How is half-life used in dating?', 'Carbon-14 has a half-life of 5,730 years, so the remaining fraction in a sample reveals its age.'], ['Does it work for drugs and growth?', 'Yes for drug elimination. For growth use the doubling time version with a negative half-life.']], related: ['log-calculator', 'exponent-calculator', 'percentage-calculator', 'compound-interest-calculator'] });

function triSolve(mode, v) {
  const out = [];
  const mk = (a, b, c, A, B, C) => ({ a, b, c, A, B, C });
  if (mode === 'sss') { const { sa: a, sb: b, sc: c } = v; if (a + b <= c || a + c <= b || b + c <= a) return { error: 'These sides cannot form a triangle: each side must be shorter than the sum of the other two.' }; const A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c))), B = deg(Math.acos((a * a + c * c - b * b) / (2 * a * c))); out.push(mk(a, b, c, A, B, 180 - A - B)); }
  else if (mode === 'sas') { const { sa: a, sb: b, aC: C } = v; if (C <= 0 || C >= 180) return { error: 'The angle must be between 0° and 180°.' }; const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(C))), A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c))); out.push(mk(a, b, c, A, 180 - A - C, C)); }
  else if (mode === 'aas') { const { aA: A, aB: B } = v, C = 180 - A - B; if (A <= 0 || B <= 0 || C <= 0) return { error: 'The two angles must add up to less than 180°.' }; const k = v.ss / Math.sin(rad({ a: A, b: B, c: C }[v.sd])); out.push(mk(k * Math.sin(rad(A)), k * Math.sin(rad(B)), k * Math.sin(rad(C)), A, B, C)); }
  else { const { sa: a, sb: b, aA: A } = v; if (A <= 0 || A >= 180) return { error: 'The angle must be between 0° and 180°.' }; const sB = b * Math.sin(rad(A)) / a; if (sB > 1 + 1e-12) return { error: 'No triangle exists with these values (side a is too short to reach).' }; const B1 = deg(Math.asin(Math.min(sB, 1))); for (const B of [B1, 180 - B1]) { if (A + B < 180 - 1e-9 && !(out.length && Math.abs(B - out[0].B) < 1e-9)) { const C = 180 - A - B; out.push(mk(a, b, a * Math.sin(rad(C)) / Math.sin(rad(A)), A, B, C)); } } if (!out.length) return { error: 'No triangle exists with these values.' }; }
  return { out };
}
const MTRI = M3('triangle-calculator', 'Triangle Calculator', 'Solve any triangle from three known values',
  'Enter three known sides and angles and get every missing side and angle, plus area, perimeter, inradius, circumradius and the triangle type.',
  [S('mode', 'You know', 'sss', [['sss', 'Three sides (SSS)'], ['sas', 'Two sides and the angle between (SAS)'], ['aas', 'Two angles and a side (ASA or AAS)'], ['ssa', 'Two sides and an angle opposite one (SSA)']]), N('sa', 'Side a', 5, { dp: 8, min: 0.000001, half: true, show: v => v.mode !== 'aas' }), N('sb', 'Side b', 6, { dp: 8, min: 0.000001, half: true, show: v => v.mode !== 'aas' }), N('sc', 'Side c', 7, { dp: 8, min: 0.000001, half: true, show: v => v.mode === 'sss' }), N('aC', 'Angle C between a and b (°)', 60, { dp: 8, half: true, show: v => v.mode === 'sas' }), N('aA', 'Angle A (°)', 40, { dp: 8, half: true, show: v => v.mode === 'aas' || v.mode === 'ssa' }), N('aB', 'Angle B (°)', 60, { dp: 8, half: true, show: v => v.mode === 'aas' }), S('sd', 'The known side is opposite angle', 'c', [['a', 'A (side a)'], ['b', 'B (side b)'], ['c', 'C (side c)']], { half: true, show: v => v.mode === 'aas' }), N('ss', 'Length of that side', 8, { dp: 8, min: 0.000001, half: true, show: v => v.mode === 'aas' })],
  (v, F) => { const r = triSolve(v.mode, v); if (r.error) return r; const f = t => { const s = (t.a + t.b + t.c) / 2, area = Math.sqrt(Math.max(s * (s - t.a) * (s - t.b) * (s - t.c), 0)); const mx = Math.max(t.A, t.B, t.C), ty = Math.abs(mx - 90) < 1e-7 ? 'Right' : mx > 90 ? 'Obtuse' : 'Acute', sd = (Math.abs(t.a - t.b) < 1e-9 && Math.abs(t.b - t.c) < 1e-9) ? 'equilateral' : (Math.abs(t.a - t.b) < 1e-9 || Math.abs(t.b - t.c) < 1e-9 || Math.abs(t.a - t.c) < 1e-9) ? 'isosceles' : 'scalene'; return { ...t, s, area, ty: `${ty} ${sd}`, per: 2 * s, r: area / s, R: t.a * t.b * t.c / (4 * area) }; }; const ts = r.out.map(f), t = ts[0]; return { raw: { ts }, main: { label: ts.length > 1 ? 'Two possible triangles (ambiguous case)' : 'Triangle', value: `Area ${gN(+t.area.toFixed(8), 10)}`, sub: `${t.ty} triangle · a = ${sg(t.a)}, b = ${sg(t.b)}, c = ${sg(t.c)}` }, stats: [['Perimeter', gN(+t.per.toFixed(8), 10)], ['Semi-perimeter', gN(+t.s.toFixed(8), 10)], ['Inradius', sg(t.r, 8)], ['Circumradius', sg(t.R, 8)], ['Altitude to side a', sg(2 * t.area / t.a, 8)], ['Altitude to side b', sg(2 * t.area / t.b, 8)], ['Altitude to side c', sg(2 * t.area / t.c, 8)]], tables: [{ title: 'Sides and angles', cols: ['', 'a', 'b', 'c', 'A', 'B', 'C'], rows: ts.map((x, i) => [ts.length > 1 ? 'Triangle ' + (i + 1) : 'Value', sg(x.a, 6), sg(x.b, 6), sg(x.c, 6), sg(x.A, 4) + '°', sg(x.B, 4) + '°', sg(x.C, 4) + '°']) }] }; },
  { keywords: ['triangle calculator', 'triangle solver', 'law of cosines calculator', 'law of sines calculator', 'area of a triangle calculator', 'sss triangle'], how: ['Choose which three values you know.', 'Enter the sides and angles.', 'Read all sides, angles, the area, perimeter and the triangle type.'], formula: 'Law of cosines: c² = a² + b² − 2ab·cos C\nLaw of sines: a ÷ sin A = b ÷ sin B = c ÷ sin C\nHeron: Area = √(s(s−a)(s−b)(s−c)), s = (a+b+c)/2', faq: [['How many values do I need to solve a triangle?', 'Three, and at least one must be a side.'], ['What is the ambiguous case?', 'With two sides and an angle opposite one of them (SSA) there can be two different triangles, so both are shown.'], ['How do I find a triangle\'s area from its sides?', 'Use Heron\'s formula with the semi-perimeter.']], related: ['right-triangle-calculator', 'pythagorean-theorem-calculator', 'area-calculator', 'distance-calculator'] });

const MRTRI = M3('right-triangle-calculator', 'Right Triangle Calculator', 'Solve a right triangle from any two values',
  'Enter two known values of a right triangle (two legs, a leg and the hypotenuse, or a side and an angle) to get every side, angle, the area and perimeter.',
  [S('k', 'You know', 'ab', [['ab', 'Both legs (a and b)'], ['ac', 'Leg a and hypotenuse c'], ['aA', 'Leg a and angle A'], ['cA', 'Hypotenuse c and angle A']]), N('a', 'Leg a', 3, { dp: 8, min: 0.000001, half: true, show: v => v.k !== 'cA' }), N('b', 'Leg b', 4, { dp: 8, min: 0.000001, half: true, show: v => v.k === 'ab' }), N('c', 'Hypotenuse c', 5, { dp: 8, min: 0.000001, half: true, show: v => v.k === 'ac' || v.k === 'cA' }), N('A', 'Angle A (°)', 36.87, { dp: 8, min: 0.000001, max: 89.999999, half: true, show: v => v.k === 'aA' || v.k === 'cA' })],
  (v, F) => { let a, b, c, A; if (v.k === 'ab') { a = v.a; b = v.b; c = Math.hypot(a, b); A = deg(Math.atan(a / b)); } else if (v.k === 'ac') { if (v.a >= v.c) return { error: 'The hypotenuse must be longer than the leg.' }; a = v.a; c = v.c; b = Math.sqrt(c * c - a * a); A = deg(Math.asin(a / c)); } else if (v.k === 'aA') { a = v.a; A = v.A; b = a / Math.tan(rad(A)); c = a / Math.sin(rad(A)); } else { c = v.c; A = v.A; a = c * Math.sin(rad(A)); b = c * Math.cos(rad(A)); } const B = 90 - A, area = a * b / 2; return { raw: { a, b, c, A, B }, main: { label: 'Right triangle', value: `a = ${sg(a, 6)}, b = ${sg(b, 6)}, c = ${sg(c, 6)}`, sub: `Angles A = ${sg(A, 4)}°, B = ${sg(B, 4)}°, C = 90°` }, stats: [['Area', sg(area, 8)], ['Perimeter', sg(a + b + c, 8)], ['Altitude to hypotenuse', sg(a * b / c, 8)], ['Inradius', sg((a + b - c) / 2, 8)], ['Circumradius (c ÷ 2)', sg(c / 2, 8)], ['sin A, cos A, tan A', `${sg(a / c, 5)}, ${sg(b / c, 5)}, ${sg(a / b, 5)}`]] }; },
  { keywords: ['right triangle calculator', 'right angle triangle calculator', 'hypotenuse calculator', 'trigonometry calculator', 'sin cos tan triangle', 'solve right triangle'], how: ['Choose which two values you know.', 'Enter them.', 'Read all sides, both acute angles, the area and the perimeter.'], formula: 'c² = a² + b²\nsin A = a ÷ c, cos A = b ÷ c, tan A = a ÷ b\nA + B = 90°', faq: [['What is the hypotenuse?', 'The longest side of a right triangle, opposite the right angle.'], ['What is SOH CAH TOA?', 'A memory aid: Sine = Opposite ÷ Hypotenuse, Cosine = Adjacent ÷ Hypotenuse, Tangent = Opposite ÷ Adjacent.'], ['What is a 3-4-5 triangle?', 'The smallest whole-number right triangle: 3² + 4² = 5².']], related: ['pythagorean-theorem-calculator', 'triangle-calculator', 'slope-calculator', 'area-calculator'] });

const MPYTH = M3('pythagorean-theorem-calculator', 'Pythagorean Theorem Calculator', 'Find a missing side with a² + b² = c²',
  'Find the hypotenuse or a missing leg of a right triangle using the Pythagorean theorem, with the working shown.',
  [S('f', 'Find', 'c', [['c', 'Hypotenuse (c)'], ['a', 'Leg a'], ['b', 'Leg b']]), N('a', 'Side a', 3, { dp: 8, min: 0.000001, half: true, show: v => v.f !== 'a' }), N('b', 'Side b', 4, { dp: 8, min: 0.000001, half: true, show: v => v.f !== 'b' }), N('c', 'Hypotenuse c', 5, { dp: 8, min: 0.000001, half: true, show: v => v.f !== 'c' })],
  (v, F) => { let r, w; if (v.f === 'c') { r = Math.hypot(v.a, v.b); w = `c² = ${gN(v.a)}² + ${gN(v.b)}² = ${gN(v.a * v.a + v.b * v.b)}  →  c = √${gN(v.a * v.a + v.b * v.b)}`; } else { const k = v.f === 'a' ? v.b : v.a; if (v.c <= k) return { error: 'The hypotenuse must be the longest side.' }; r = Math.sqrt(v.c * v.c - k * k); w = `${v.f}² = ${gN(v.c)}² − ${gN(k)}² = ${gN(v.c * v.c - k * k)}  →  ${v.f} = √${gN(v.c * v.c - k * k)}`; } const a = v.f === 'a' ? r : v.a, b = v.f === 'b' ? r : v.b, c = v.f === 'c' ? r : v.c, trip = [a, b, c].every(x => Math.abs(x - Math.round(x)) < 1e-9); return { raw: { r }, main: { label: v.f === 'c' ? 'Hypotenuse c' : `Leg ${v.f}`, value: gN(r, 12), sub: w }, stats: [['Area', gN(a * b / 2, 10)], ['Perimeter', gN(a + b + c, 10)], ['Pythagorean triple?', trip ? `Yes: (${Math.round(a)}, ${Math.round(b)}, ${Math.round(c)})` : 'No (not all whole numbers)'], ['Angle A', gN(deg(Math.atan(a / b)), 8) + '°'], ['Angle B', gN(deg(Math.atan(b / a)), 8) + '°']] }; },
  { keywords: ['pythagorean theorem calculator', 'pythagoras calculator', 'a squared plus b squared', 'hypotenuse calculator', 'find missing side right triangle'], how: ['Choose which side you want to find.', 'Enter the other two sides.', 'Read the answer with the working.'], formula: 'a² + b² = c²\nc = √(a² + b²)\na = √(c² − b²)', faq: [['What is the Pythagorean theorem?', 'In a right triangle the square of the hypotenuse equals the sum of the squares of the other two sides.'], ['What are Pythagorean triples?', 'Whole numbers that satisfy it, such as 3-4-5, 5-12-13 and 8-15-17.'], ['Does it work for any triangle?', 'Only right triangles. Other triangles use the law of cosines.']], related: ['right-triangle-calculator', 'triangle-calculator', 'distance-calculator', 'root-calculator'] });

const MCIRCLE = M3('circle-calculator', 'Circle Calculator', 'Radius, diameter, circumference and area of a circle',
  'Enter any one of radius, diameter, circumference or area and get all the others, plus arc length and sector area for any angle.',
  [S('k', 'You know the', 'r', [['r', 'Radius'], ['d', 'Diameter'], ['c', 'Circumference'], ['a', 'Area']], { half: true }), N('x', 'Value', 5, { dp: 10, min: 0.000000001, half: true }), N('ang', 'Sector angle (optional, degrees)', 90, { dp: 6, min: 0, max: 360, opt: true })],
  (v, F) => { const x = v.x; const r = { r: x, d: x / 2, c: x / (2 * Math.PI), a: Math.sqrt(x / Math.PI) }[v.k], d = 2 * r, c = 2 * Math.PI * r, a = Math.PI * r * r; const ang = v.ang > 0 ? v.ang : 0, arc = r * rad(ang), sec = a * ang / 360, seg = r * r / 2 * (rad(ang) - Math.sin(rad(ang))); return { raw: { r, d, c, a }, main: { label: 'Area', value: gN(a, 10), sub: `Radius ${gN(r, 10)} · Diameter ${gN(d, 10)} · Circumference ${gN(c, 10)}` }, stats: [['Radius (r)', gN(r, 12)], ['Diameter (d)', gN(d, 12)], ['Circumference (C)', gN(c, 12)], ['Area (A)', gN(a, 12)], ...(ang ? [[`Arc length (${gN(ang)}°)`, gN(arc, 10)], [`Sector area (${gN(ang)}°)`, gN(sec, 10)], ['Segment area', gN(seg, 10)], ['Chord length', gN(2 * r * Math.sin(rad(ang) / 2), 10)]] : [])] }; },
  { keywords: ['circle calculator', 'area of a circle calculator', 'circumference calculator', 'diameter calculator', 'radius calculator', 'sector area calculator', 'arc length calculator'], how: ['Choose the value you know: radius, diameter, circumference or area.', 'Enter it.', 'Read the other three. Add a sector angle for arc length and sector area.'], formula: 'd = 2r\nC = 2πr\nA = πr²\nArc = r × θ (θ in radians)\nSector = ½ r² θ', faq: [['How do I find the area of a circle?', 'Multiply π (3.14159) by the radius squared.'], ['How do I find the radius from the circumference?', 'Divide the circumference by 2π.'], ['What is the difference between a sector and a segment?', 'A sector is a pizza slice from the center. A segment is the region between a chord and the arc.']], related: ['area-calculator', 'volume-calculator', 'surface-area-calculator', 'pythagorean-theorem-calculator'] });

const UL = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };
const unitSel = (o = {}) => S('u', 'Unit of length', 'cm', Object.keys(UL).map(k => [k, k]), o);
function unitConv(val, dim, u, label) { const m = val * Math.pow(UL[u], dim); return { title: `${label} in other units`, cols: ['Unit', label], rows: Object.keys(UL).filter(k => k !== u).map(k => [dim === 2 ? k + '²' : k + '³', gN(m / Math.pow(UL[k], dim), 8)]) }; }
const AREAS = { sq: 'Square', rect: 'Rectangle', tri: 'Triangle', circ: 'Circle', ell: 'Ellipse', trap: 'Trapezoid', par: 'Parallelogram', rho: 'Rhombus', poly: 'Regular polygon', sec: 'Circle sector', ann: 'Ring (annulus)' };
const shS = k => v => v.s === k;
const MAREA = M3('area-calculator', 'Area Calculator', 'Area and perimeter of 11 common shapes',
  'Calculate the area and perimeter of a square, rectangle, triangle, circle, ellipse, trapezoid, parallelogram, rhombus, regular polygon, circle sector or ring.',
  [S('s', 'Shape', 'rect', Object.entries(AREAS)), unitSel({ half: true }), N('sq', 'Side', 5, { min: 0, dp: 8, half: true, show: shS('sq') }), N('rl', 'Length', 8, { min: 0, dp: 8, half: true, show: shS('rect') }), N('rw', 'Width', 5, { min: 0, dp: 8, half: true, show: shS('rect') }), N('tb', 'Base', 6, { min: 0, dp: 8, half: true, show: shS('tri') }), N('th', 'Height', 4, { min: 0, dp: 8, half: true, show: shS('tri') }), N('ts', 'Other two sides (for perimeter)', 5, { min: 0, dp: 8, opt: true, show: shS('tri'), hint: 'Optional: enter the length of both slanted sides if equal, to get the perimeter.' }), N('cr', 'Radius', 5, { min: 0, dp: 8, show: shS('circ') }), N('ea', 'Semi-axis a', 6, { min: 0, dp: 8, half: true, show: shS('ell') }), N('eb', 'Semi-axis b', 3, { min: 0, dp: 8, half: true, show: shS('ell') }), N('za', 'Base a (top)', 4, { min: 0, dp: 8, half: true, show: shS('trap') }), N('zb', 'Base b (bottom)', 8, { min: 0, dp: 8, half: true, show: shS('trap') }), N('zh', 'Height', 5, { min: 0, dp: 8, half: true, show: shS('trap') }), N('pb', 'Base', 7, { min: 0, dp: 8, half: true, show: shS('par') }), N('ph', 'Height', 4, { min: 0, dp: 8, half: true, show: shS('par') }), N('d1', 'Diagonal 1', 8, { min: 0, dp: 8, half: true, show: shS('rho') }), N('d2', 'Diagonal 2', 6, { min: 0, dp: 8, half: true, show: shS('rho') }), I('pn', 'Number of sides', 6, { min: 3, max: 200, half: true, show: shS('poly') }), N('ps', 'Side length', 4, { min: 0, dp: 8, half: true, show: shS('poly') }), N('sr', 'Radius', 6, { min: 0, dp: 8, half: true, show: shS('sec') }), N('sa', 'Angle (degrees)', 60, { min: 0, max: 360, dp: 6, half: true, show: shS('sec') }), N('aR', 'Outer radius', 8, { min: 0, dp: 8, half: true, show: shS('ann') }), N('ar', 'Inner radius', 5, { min: 0, dp: 8, half: true, show: shS('ann') })],
  (v, F) => { let a, p = null, w; switch (v.s) { case 'sq': a = v.sq ** 2; p = 4 * v.sq; w = 's²'; break; case 'rect': a = v.rl * v.rw; p = 2 * (v.rl + v.rw); w = 'l × w'; break; case 'tri': a = v.tb * v.th / 2; p = v.ts > 0 ? v.tb + 2 * v.ts : null; w = '½ × b × h'; break; case 'circ': a = Math.PI * v.cr ** 2; p = 2 * Math.PI * v.cr; w = 'πr²'; break; case 'ell': a = Math.PI * v.ea * v.eb; { const h = ((v.ea - v.eb) / (v.ea + v.eb)) ** 2; p = Math.PI * (v.ea + v.eb) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); } w = 'πab (perimeter: Ramanujan approximation)'; break; case 'trap': a = (v.za + v.zb) / 2 * v.zh; w = '½ (a + b) × h'; break; case 'par': a = v.pb * v.ph; w = 'b × h'; break; case 'rho': a = v.d1 * v.d2 / 2; p = 2 * Math.sqrt(v.d1 ** 2 + v.d2 ** 2); w = '½ × d₁ × d₂'; break; case 'poly': a = v.pn * v.ps ** 2 / (4 * Math.tan(Math.PI / v.pn)); p = v.pn * v.ps; w = 'n s² ÷ (4 tan(π/n))'; break; case 'sec': a = Math.PI * v.sr ** 2 * v.sa / 360; p = 2 * v.sr + rad(v.sa) * v.sr; w = 'π r² × angle ÷ 360'; break; default: if (v.ar > v.aR) return { error: 'The inner radius must be smaller than the outer radius.' }; a = Math.PI * (v.aR ** 2 - v.ar ** 2); p = 2 * Math.PI * (v.aR + v.ar); w = 'π (R² − r²)'; } return { raw: { a, p }, main: { label: `Area of ${AREAS[v.s].toLowerCase()}`, value: `${gN(a, 10)} ${v.u}²`, sub: `Formula: ${w}` }, stats: [...(p != null ? [['Perimeter', `${gN(p, 10)} ${v.u}`]] : [])], tables: [unitConv(a, 2, v.u, 'Area')] }; },
  { keywords: ['area calculator', 'area of a rectangle calculator', 'area of a triangle', 'area of a trapezoid calculator', 'area of a circle', 'polygon area calculator', 'shape area calculator'], how: ['Choose a shape and a unit.', 'Enter the measurements.', 'Read the area, the perimeter and the area in other units.'], formula: 'Rectangle: l × w · Triangle: ½bh · Circle: πr²\nTrapezoid: ½(a + b)h · Ellipse: πab\nRegular polygon: n s² ÷ (4 tan(π/n))', faq: [['How do I find the area of a rectangle?', 'Multiply length by width.'], ['What is the difference between area and perimeter?', 'Area is the space inside a shape, in square units. Perimeter is the distance around it.'], ['How do I convert square feet to square meters?', 'Multiply by 0.092903. The unit table above does it for you.']], related: ['square-footage-calculator', 'surface-area-calculator', 'volume-calculator', 'circle-calculator'] });

const SHAPES3 = { cube: 'Cube', box: 'Rectangular box', sph: 'Sphere', cyl: 'Cylinder', cone: 'Cone', pyr: 'Square pyramid', cap: 'Capsule' };
const s3S = k => v => v.s === k;
const MSURF = M3('surface-area-calculator', 'Surface Area Calculator', 'Surface area of cubes, boxes, spheres, cylinders, cones and more',
  'Find the total surface area, and the lateral area where it applies, of a cube, box, sphere, cylinder, cone, pyramid or capsule.',
  [S('s', 'Solid', 'cyl', Object.entries(SHAPES3)), unitSel({ half: true }), N('ce', 'Edge', 4, { min: 0, dp: 8, half: true, show: s3S('cube') }), N('bl', 'Length', 6, { min: 0, dp: 8, half: true, show: s3S('box') }), N('bw', 'Width', 4, { min: 0, dp: 8, half: true, show: s3S('box') }), N('bh', 'Height', 3, { min: 0, dp: 8, half: true, show: s3S('box') }), N('sr', 'Radius', 5, { min: 0, dp: 8, half: true, show: v => ['sph', 'cyl', 'cone', 'cap'].includes(v.s) }), N('hh', 'Height', 10, { min: 0, dp: 8, half: true, show: v => ['cyl', 'cone', 'pyr', 'cap'].includes(v.s), hint: 'For a capsule this is the length of the cylinder part between the two caps.' }), N('pa', 'Base edge', 6, { min: 0, dp: 8, half: true, show: s3S('pyr') })],
  (v, F) => { let t, lat = null, base = null, w; const P = Math.PI; switch (v.s) { case 'cube': t = 6 * v.ce ** 2; lat = 4 * v.ce ** 2; base = v.ce ** 2; w = '6a²'; break; case 'box': t = 2 * (v.bl * v.bw + v.bl * v.bh + v.bw * v.bh); lat = 2 * v.bh * (v.bl + v.bw); base = v.bl * v.bw; w = '2(lw + lh + wh)'; break; case 'sph': t = 4 * P * v.sr ** 2; w = '4πr²'; break; case 'cyl': t = 2 * P * v.sr * (v.sr + v.hh); lat = 2 * P * v.sr * v.hh; base = P * v.sr ** 2; w = '2πr(r + h)'; break; case 'cone': { const sl = Math.hypot(v.sr, v.hh); t = P * v.sr * (v.sr + sl); lat = P * v.sr * sl; base = P * v.sr ** 2; w = `πr(r + slant), slant = ${gN(sl, 8)}`; break; } case 'pyr': { const sl = Math.hypot(v.hh, v.pa / 2); base = v.pa ** 2; lat = 2 * v.pa * sl; t = base + lat; w = `a² + 2a × slant, slant = ${gN(sl, 8)}`; break; } default: t = 4 * P * v.sr ** 2 + 2 * P * v.sr * v.hh; lat = 2 * P * v.sr * v.hh; w = '4πr² + 2πrh'; } return { raw: { t, lat }, main: { label: `Surface area of ${SHAPES3[v.s].toLowerCase()}`, value: `${gN(t, 10)} ${v.u}²`, sub: `Formula: ${w}` }, stats: [...(lat != null ? [['Lateral (side) area', `${gN(lat, 10)} ${v.u}²`]] : []), ...(base != null ? [['Base area', `${gN(base, 10)} ${v.u}²`]] : [])], tables: [unitConv(t, 2, v.u, 'Surface area')] }; },
  { keywords: ['surface area calculator', 'surface area of a cylinder', 'surface area of a sphere', 'surface area of a cube', 'surface area of a cone', 'lateral surface area'], how: ['Choose the solid and the unit.', 'Enter its dimensions.', 'Read the total and lateral surface area.'], formula: 'Cube: 6a² · Box: 2(lw + lh + wh)\nSphere: 4πr² · Cylinder: 2πr(r + h)\nCone: πr(r + √(r² + h²))', faq: [['What is surface area?', 'The total area of all the outside faces of a 3D shape.'], ['What is lateral surface area?', 'The area of the sides only, leaving out the top and bottom.'], ['Why do I need it?', 'For painting, wrapping, coating or estimating material.']], related: ['volume-calculator', 'area-calculator', 'circle-calculator', 'concrete-calculator'] });

const SHAPESV = { cube: 'Cube', box: 'Rectangular box', sph: 'Sphere', hemi: 'Hemisphere', cyl: 'Cylinder', tube: 'Hollow cylinder (tube)', cone: 'Cone', pyr: 'Square pyramid', ell: 'Ellipsoid', cap: 'Capsule', tor: 'Torus (ring)' };
const svS = (...k) => v => k.includes(v.s);
const MVOL = M3('volume-calculator', 'Volume Calculator', 'Volume of 11 common solids, in liters and gallons too',
  'Calculate the volume of a cube, box, sphere, cylinder, cone, pyramid, capsule, hollow tube, ellipsoid or torus, and see it in cubic units, liters and US gallons.',
  [S('s', 'Solid', 'cyl', Object.entries(SHAPESV)), unitSel({ half: true }), N('ce', 'Edge', 4, { min: 0, dp: 8, half: true, show: svS('cube') }), N('bl', 'Length', 6, { min: 0, dp: 8, half: true, show: svS('box') }), N('bw', 'Width', 4, { min: 0, dp: 8, half: true, show: svS('box') }), N('bh', 'Height', 3, { min: 0, dp: 8, half: true, show: svS('box') }), N('r', 'Radius', 5, { min: 0, dp: 8, half: true, show: svS('sph', 'hemi', 'cyl', 'cone', 'cap', 'tube') }), N('h', 'Height / length', 10, { min: 0, dp: 8, half: true, show: svS('cyl', 'cone', 'pyr', 'cap', 'tube') }), N('ri', 'Inner radius', 4, { min: 0, dp: 8, half: true, show: svS('tube') }), N('pa', 'Base edge', 6, { min: 0, dp: 8, half: true, show: svS('pyr') }), N('ea', 'Semi-axis a', 5, { min: 0, dp: 8, half: true, show: svS('ell') }), N('eb', 'Semi-axis b', 4, { min: 0, dp: 8, half: true, show: svS('ell') }), N('ec', 'Semi-axis c', 3, { min: 0, dp: 8, half: true, show: svS('ell') }), N('tR', 'Major radius R (center to tube center)', 6, { min: 0, dp: 8, half: true, show: svS('tor') }), N('tr', 'Tube radius r', 2, { min: 0, dp: 8, half: true, show: svS('tor') })],
  (v, F) => { const P = Math.PI; let vol, w; switch (v.s) { case 'cube': vol = v.ce ** 3; w = 'a³'; break; case 'box': vol = v.bl * v.bw * v.bh; w = 'l × w × h'; break; case 'sph': vol = 4 / 3 * P * v.r ** 3; w = '4/3 π r³'; break; case 'hemi': vol = 2 / 3 * P * v.r ** 3; w = '2/3 π r³'; break; case 'cyl': vol = P * v.r ** 2 * v.h; w = 'π r² h'; break; case 'tube': if (v.ri > v.r) return { error: 'The inner radius must be smaller than the outer radius.' }; vol = P * (v.r ** 2 - v.ri ** 2) * v.h; w = 'π (R² − r²) h'; break; case 'cone': vol = P * v.r ** 2 * v.h / 3; w = '1/3 π r² h'; break; case 'pyr': vol = v.pa ** 2 * v.h / 3; w = '1/3 a² h'; break; case 'ell': vol = 4 / 3 * P * v.ea * v.eb * v.ec; w = '4/3 π a b c'; break; case 'cap': vol = P * v.r ** 2 * v.h + 4 / 3 * P * v.r ** 3; w = 'π r² h + 4/3 π r³'; break; default: vol = 2 * P * P * v.tR * v.tr ** 2; w = '2 π² R r²'; } const m3 = vol * Math.pow(UL[v.u], 3); return { raw: { vol, m3 }, main: { label: `Volume of ${SHAPESV[v.s].toLowerCase()}`, value: `${gN(vol, 10)} ${v.u}³`, sub: `Formula: ${w}` }, stats: [['Liters', gN(m3 * 1000, 8)], ['US gallons', gN(m3 * 264.172052, 8)], ['Milliliters', gN(m3 * 1e6, 8)], ['Cubic feet', gN(m3 / 0.3048 ** 3, 8)]], tables: [unitConv(vol, 3, v.u, 'Volume')] }; },
  { keywords: ['volume calculator', 'volume of a cylinder', 'volume of a sphere', 'volume of a cone', 'volume of a cube', 'volume of a pyramid', 'cubic volume calculator'], how: ['Choose the solid and the unit.', 'Enter its dimensions.', 'Read the volume in cubic units, liters and gallons.'], formula: 'Cube: a³ · Box: lwh · Sphere: 4/3πr³\nCylinder: πr²h · Cone: 1/3πr²h · Pyramid: 1/3 × base × h', faq: [['How do I find the volume of a cylinder?', 'Multiply π by the radius squared by the height.'], ['How do I convert cubic meters to liters?', 'Multiply by 1,000.'], ['What is the difference between volume and capacity?', 'Volume is the space a solid takes up. Capacity is how much a container can hold. They use the same formulas.']], related: ['surface-area-calculator', 'concrete-calculator', 'area-calculator', 'circle-calculator'] });

const hav = (a, b, c, d) => { const R = 6371.0088, p = Math.PI / 180, dl = (c - a) * p, dn = (d - b) * p, x = Math.sin(dl / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const MDIST = M3('distance-calculator', 'Distance Calculator', 'Distance between two points in 2D, 3D or on Earth',
  'Calculate the straight-line distance between two points on a plane, in 3D space, or between two latitude and longitude positions on Earth.',
  [S('m', 'Type', 'xy', [['xy', '2D points (x, y)'], ['xyz', '3D points (x, y, z)'], ['geo', 'Latitude and longitude (km, miles)']]), N('x1', 'x₁ / latitude 1', 1, { dp: 8, min: -1e12, half: true }), N('y1', 'y₁ / longitude 1', 2, { dp: 8, min: -1e12, half: true }), N('z1', 'z₁', 3, { dp: 8, min: -1e12, half: true, show: v => v.m === 'xyz' }), N('x2', 'x₂ / latitude 2', 4, { dp: 8, min: -1e12, half: true }), N('y2', 'y₂ / longitude 2', 6, { dp: 8, min: -1e12, half: true }), N('z2', 'z₂', 9, { dp: 8, min: -1e12, half: true, show: v => v.m === 'xyz' })],
  (v, F) => { if (v.m === 'geo') { if ([v.x1, v.x2].some(x => Math.abs(x) > 90) || [v.y1, v.y2].some(x => Math.abs(x) > 180)) return { error: 'Latitude must be within ±90 and longitude within ±180.' }; const km = hav(v.x1, v.y1, v.x2, v.y2), p = Math.PI / 180, y = Math.sin((v.y2 - v.y1) * p) * Math.cos(v.x2 * p), x = Math.cos(v.x1 * p) * Math.sin(v.x2 * p) - Math.sin(v.x1 * p) * Math.cos(v.x2 * p) * Math.cos((v.y2 - v.y1) * p), br = (deg(Math.atan2(y, x)) + 360) % 360; return { raw: { km }, main: { label: 'Great-circle distance', value: `${gN(km, 8)} km`, sub: `${gN(km / 1.609344, 8)} miles` }, stats: [['Miles', gN(km / 1.609344, 8)], ['Nautical miles', gN(km / 1.852, 8)], ['Initial bearing', gN(br, 6) + '°'], ['Flight time at 850 km/h', gN(km / 850, 3) + ' h']], note: 'Straight-line distance over the Earth\'s surface (haversine formula, radius 6,371 km). Road distance is longer.' }; } const dx = v.x2 - v.x1, dy = v.y2 - v.y1, dz = v.m === 'xyz' ? v.z2 - v.z1 : 0, d = Math.sqrt(dx * dx + dy * dy + dz * dz); return { raw: { d }, main: { label: 'Distance', value: gN(d, 12), sub: v.m === 'xyz' ? `√(${gN(dx)}² + ${gN(dy)}² + ${gN(dz)}²)` : `√(${gN(dx)}² + ${gN(dy)}²)` }, stats: [['Midpoint', v.m === 'xyz' ? `(${gN((v.x1 + v.x2) / 2)}, ${gN((v.y1 + v.y2) / 2)}, ${gN((v.z1 + v.z2) / 2)})` : `(${gN((v.x1 + v.x2) / 2)}, ${gN((v.y1 + v.y2) / 2)})`], ['Δx, Δy' + (v.m === 'xyz' ? ', Δz' : ''), v.m === 'xyz' ? `${gN(dx)}, ${gN(dy)}, ${gN(dz)}` : `${gN(dx)}, ${gN(dy)}`], ['Distance squared', gN(d * d, 12)]] }; },
  { keywords: ['distance calculator', 'distance between two points', 'distance formula calculator', 'latitude longitude distance calculator', '3d distance calculator', 'coordinate distance'], how: ['Choose 2D, 3D or latitude/longitude.', 'Enter both points.', 'Read the distance and the midpoint.'], formula: '2D: d = √((x₂−x₁)² + (y₂−y₁)²)\n3D: d = √(Δx² + Δy² + Δz²)\nEarth: haversine formula with radius 6,371 km', faq: [['How do I find the distance between two points?', 'Subtract the coordinates, square the differences, add them and take the square root.'], ['Does the latitude/longitude option give driving distance?', 'No. It is the straight-line (great-circle) distance over the surface.'], ['How do I enter southern or western coordinates?', 'Use negative numbers for south latitudes and west longitudes.']], related: ['slope-calculator', 'pythagorean-theorem-calculator', 'right-triangle-calculator', 'gas-mileage-calculator'] });




const GS = 'Statistics & probability';
const M4 = (slug, name, short, intro, fields, compute, o) => T('math', GS, { slug, name, short, intro, fields, compute, ...o });

// ---------- distributions (Numerical Recipes style, accurate to about 1e-12) ----------
function gammaP(a, x) {
  if (x <= 0) return 0;
  const gl = lgam(a);
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return sum * Math.exp(-x + a * Math.log(x) - gl); }
  let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - gl) * h;
}
function betaInc(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
  const cf = (x, a, b) => { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d; for (let m = 1; m <= 500; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return h; };
  return x < (a + 1) / (a + b + 2) ? bt * cf(x, a, b) / a : 1 - bt * cf(1 - x, b, a) / b;
}
function normCdf(z) { const p = gammaP(0.5, z * z / 2) / 2; return z >= 0 ? 0.5 + p : 0.5 - p; }
function normInv(p) {
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  let x; if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } else if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (let i = 0; i < 2; i++) { const e = normCdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x -= u / (1 + x * u / 2); }
  return x;
}
function tCdf(t, df) { const x = df / (df + t * t), p = 0.5 * betaInc(x, df / 2, 0.5); return t > 0 ? 1 - p : p; }
function tInv(p, df) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity; let lo = -1, hi = 1; while (tCdf(lo, df) > p) lo *= 2; while (tCdf(hi, df) < p) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; if (hi - lo < 1e-13 * Math.max(1, Math.abs(m))) break; } return (lo + hi) / 2; }
const chiCdf = (x, k) => gammaP(k / 2, x / 2);
const fCdf = (f, d1, d2) => f <= 0 ? 0 : betaInc(d1 * f / (d1 * f + d2), d1 / 2, d2 / 2);

const dataFld = (def) => A('d', 'Data (separated by commas, spaces or new lines)', def);
const sd = (x, n = 10) => gN(+x.toFixed(n), 10);
const sorted = a => [...a].sort((x, y) => x - y);
const med = s => { const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const quart = s => { const n = s.length, lo = s.slice(0, Math.floor(n / 2)), hi = s.slice(Math.ceil(n / 2)); return n < 2 ? [s[0], s[0]] : [med(lo), med(hi)]; };

const MSD = M4('standard-deviation-calculator', 'Standard Deviation Calculator', 'Population and sample standard deviation, variance and mean',
  'Enter a data set to get the sample and population standard deviation, the variance, the mean and a table of each value\'s deviation.',
  [dataFld('10, 12, 23, 23, 16, 23, 21, 16'), S('t', 'Treat the data as', 's', [['s', 'A sample (divide by n − 1)'], ['p', 'The whole population (divide by n)']])],
  (v, F) => { const p = numList(v.d); if (p.error) return p; const s = dataStats(p.a), pop = v.t === 'p'; if (!pop && s.n < 2) return { error: 'A sample needs at least two numbers. Choose Population for a single value.' }; const sdv = pop ? s.sdP : s.sdS, vr = pop ? s.varP : s.varS; return { raw: { s, sdv, vr }, main: { label: pop ? 'Population standard deviation (σ)' : 'Sample standard deviation (s)', value: gN(sdv, 10), sub: `Variance ${gN(vr, 10)} · Mean ${gN(s.mean, 10)} · n = ${s.n}` }, stats: [['Population SD (σ)', gN(s.sdP, 10)], ['Sample SD (s)', s.n > 1 ? gN(s.sdS, 10) : '—'], ['Population variance (σ²)', gN(s.varP, 10)], ['Sample variance (s²)', s.n > 1 ? gN(s.varS, 10) : '—'], ['Mean', gN(s.mean, 10)], ['Sum of squares', gN(s.ss, 10)], ['Standard error of the mean', s.n > 1 ? gN(s.sdS / Math.sqrt(s.n), 10) : '—'], ['Coefficient of variation', s.mean ? gN(sdv / Math.abs(s.mean) * 100, 6) + '%' : '—']], tables: [{ title: 'Deviations from the mean', cols: ['Value', 'Deviation (x − mean)', 'Squared'], rows: p.a.slice(0, 200).map(x => [gN(x), sd(x - s.mean), sd((x - s.mean) ** 2)]) }] }; },
  { keywords: ['standard deviation calculator', 'sample standard deviation', 'population standard deviation', 'variance calculator', 'std dev calculator'], how: ['Type or paste your data.', 'Choose sample or population.', 'Read the standard deviation, variance and the deviation table.'], formula: 'Mean μ = Σx ÷ n\nPopulation σ = √(Σ(x − μ)² ÷ n)\nSample s = √(Σ(x − x̄)² ÷ (n − 1))', faq: [['Sample or population?', 'Use population when your data is every member of the group. Use sample when it is a subset used to estimate a larger group.'], ['Why n − 1?', 'Bessel\'s correction. A sample\'s mean sits closer to its own data than the true mean does, so dividing by n − 1 removes the bias.'], ['What does a large standard deviation mean?', 'The values are spread widely around the mean.']], related: ['statistics-calculator', 'average-calculator', 'z-score-calculator', 'confidence-interval-calculator'] });

const MSTAT = M4('statistics-calculator', 'Statistics Calculator', 'Full summary statistics for a data set',
  'Get count, sum, mean, median, mode, range, quartiles, interquartile range, outliers, variance, standard deviation, skewness and a 95% confidence interval in one step.',
  [dataFld('12, 15, 11, 18, 20, 14, 16, 13, 17, 45')],
  (v, F) => { const p = numList(v.d); if (p.error) return p; const s = dataStats(p.a), n = s.n, [q1, q3] = quart(s.sorted), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, out = s.sorted.filter(x => x < lo || x > hi), m2 = s.ss / n, m3 = p.a.reduce((a, x) => a + (x - s.mean) ** 3, 0) / n, m4 = p.a.reduce((a, x) => a + (x - s.mean) ** 4, 0) / n; let ci = 'Needs 2+ values'; if (n > 1) { const mu = 0; const tv = tInv0(n - 1), mo = tv * s.sdS / Math.sqrt(n); ci = `${gN(s.mean - mo, 8)} to ${gN(s.mean + mo, 8)}`; } return { raw: { s, q1, q3, iqr, out }, main: { label: 'Mean', value: gN(s.mean, 10), sub: `Median ${gN(s.median)} · SD (sample) ${n > 1 ? gN(s.sdS, 8) : '—'} · n = ${n}` }, stats: [['Count', String(n)], ['Sum', gN(s.sum, 10)], ['Median', gN(s.median)], ['Mode', s.mode.length ? s.mode.map(x => gN(x)).join(', ') : 'No mode'], ['Minimum', gN(s.min)], ['Maximum', gN(s.max)], ['Range', gN(s.range)], ['Q1 (25th percentile)', gN(q1)], ['Q3 (75th percentile)', gN(q3)], ['Interquartile range', gN(iqr)], ['Outliers (1.5 × IQR rule)', out.length ? out.map(x => gN(x)).join(', ') : 'None'], ['Population SD', gN(s.sdP, 10)], ['Sample SD', n > 1 ? gN(s.sdS, 10) : '—'], ['Population variance', gN(s.varP, 10)], ['Sample variance', n > 1 ? gN(s.varS, 10) : '—'], ['Skewness', m2 > 0 ? gN(m3 / Math.pow(m2, 1.5), 6) : '—'], ['Excess kurtosis', m2 > 0 ? gN(m4 / (m2 * m2) - 3, 6) : '—'], ['95% CI of the mean', ci]], note: 'Quartiles use the median-of-halves method. Skewness and kurtosis are population (moment) versions.' }; },
  { keywords: ['statistics calculator', 'descriptive statistics calculator', 'summary statistics calculator', 'quartile calculator', 'outlier calculator', 'iqr calculator'], how: ['Type or paste your numbers.', 'Read the summary: mean, median, mode, spread and quartiles.', 'Outliers are listed using the 1.5 × IQR rule.'], formula: 'IQR = Q3 − Q1\nOutlier: below Q1 − 1.5·IQR or above Q3 + 1.5·IQR\nSkewness = m₃ ÷ m₂^1.5', faq: [['What is the interquartile range?', 'The spread of the middle half of the data: Q3 minus Q1.'], ['How are outliers found?', 'Values more than 1.5 × IQR below Q1 or above Q3 are flagged.'], ['What is skewness?', 'A measure of asymmetry. Positive means a long tail to the right.']], related: ['standard-deviation-calculator', 'average-calculator', 'mean-median-mode-range-calculator', 'confidence-interval-calculator'] });
function tInv0(df) { return tInv(0.975, df); }

const MMMR = M4('mean-median-mode-range-calculator', 'Mean, Median, Mode and Range Calculator', 'Find all four measures with the sorted list',
  'Find the mean, median, mode and range of a data set, and see the sorted list that shows how each one is found.',
  [dataFld('3, 7, 7, 9, 12, 15, 21')],
  (v, F) => { const p = numList(v.d); if (p.error) return p; const s = dataStats(p.a); return { raw: s, main: { label: 'Mean', value: gN(s.mean, 10), sub: `Median ${gN(s.median)} · Mode ${s.mode.length ? s.mode.map(x => gN(x)).join(', ') : 'none'} · Range ${gN(s.range)}` }, stats: [['Mean (average)', `${gN(s.sum)} ÷ ${s.n} = ${gN(s.mean, 10)}`], ['Median (middle value)', gN(s.median)], ['Mode (most often)', s.mode.length ? s.mode.map(x => gN(x)).join(', ') + ` (appears ${s.modeCount} times)` : 'No mode, every value appears once'], ['Range (max − min)', `${gN(s.max)} − ${gN(s.min)} = ${gN(s.range)}`], ['Count', String(s.n)]], note: 'Sorted data: ' + (s.n > 60 ? s.sorted.slice(0, 60).map(x => gN(x)).join(', ') + ' …' : s.sorted.map(x => gN(x)).join(', ')) }; },
  { keywords: ['mean median mode range calculator', 'median calculator', 'mode calculator', 'range calculator', 'mean median mode'], how: ['Type or paste your numbers.', 'Read the four measures with their working.', 'Check the sorted list underneath.'], formula: 'Mean = sum ÷ count\nMedian = middle of the sorted list (average of the two middle values if the count is even)\nMode = most frequent value\nRange = largest − smallest', faq: [['How do I find the median?', 'Sort the numbers and take the middle one. With an even count, average the two middle numbers.'], ['Can there be more than one mode?', 'Yes. If two values tie for most frequent, the data is bimodal.'], ['Which is best for skewed data?', 'The median, because extreme values do not pull it.']], related: ['average-calculator', 'statistics-calculator', 'standard-deviation-calculator', 'percentage-calculator'] });

function bigFact(n) { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; }
function bigNPR(n, r) { let x = 1n; for (let i = 0; i < r; i++) x *= BigInt(n - i); return x; }
const bShort = b => { const s = b.toString(); return s.length > 24 ? `${s[0]}.${s.slice(1, 8)} × 10${String(s.length - 1).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}` : s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
const MPERM = M4('permutation-combination-calculator', 'Permutation and Combination Calculator', 'nPr, nCr, with and without repetition',
  'Count arrangements (permutations) and selections (combinations) of r items from n, with and without repetition. Results are exact even for large numbers.',
  [I('n', 'Total items (n)', 10, { min: 0, max: 1000, half: true }), I('r', 'Items chosen (r)', 3, { min: 0, max: 1000, half: true })],
  (v, F) => { const { n, r } = v; if (r > n) return { error: 'r cannot be larger than n for arrangements without repetition. (With repetition it can: see the table.)', raw: {} }; const nPr = bigNPR(n, r), nCr = nPr / bigFact(r), rep1 = BigInt(n) ** BigInt(r), rep2 = (() => { if (n === 0) return r === 0 ? 1n : 0n; const m = n + r - 1; let x = 1n; const k = Math.min(r, n - 1); for (let i = 1; i <= k; i++) x = x * BigInt(m - k + i) / BigInt(i); return x; })(); return { raw: { nPr: nPr.toString(), nCr: nCr.toString() }, main: { label: `Combinations C(${n}, ${r})`, value: bShort(nCr), sub: `Permutations P(${n}, ${r}) = ${bShort(nPr)}` }, stats: [['Permutations nPr (order matters)', bShort(nPr)], ['Combinations nCr (order does not matter)', bShort(nCr)], ['Permutations with repetition (nʳ)', bShort(rep1)], ['Combinations with repetition', bShort(rep2)], [`${n}! (factorial)`, bShort(bigFact(n))], [`${r}! (factorial)`, bShort(bigFact(r))]], tables: [{ title: 'Full values', cols: ['Quantity', 'Exact value'], rows: [['nPr', `<span style="word-break:break-all">${nPr}</span>`], ['nCr', `<span style="word-break:break-all">${nCr}</span>`]] }] }; },
  { keywords: ['permutation and combination calculator', 'nPr calculator', 'nCr calculator', 'combinations calculator', 'permutations calculator', 'factorial calculator'], how: ['Enter n, the total number of items.', 'Enter r, how many you choose.', 'Read the permutations and combinations, with and without repetition.'], formula: 'nPr = n! ÷ (n − r)!\nnCr = n! ÷ (r! × (n − r)!)\nWith repetition: nʳ and C(n + r − 1, r)', faq: [['What is the difference between a permutation and a combination?', 'In a permutation the order matters (a lock code). In a combination it does not (a lottery ticket).'], ['What is a factorial?', 'n! is n × (n−1) × … × 1. For example 5! = 120.'], ['How many ways to choose 3 from 10?', 'C(10, 3) = 120 combinations or P(10, 3) = 720 permutations.']], related: ['probability-calculator', 'big-number-calculator', 'random-number-generator', 'number-sequence-calculator'] });

function binomPmf(n, k, p) { if (p === 0) return k === 0 ? 1 : 0; if (p === 1) return k === n ? 1 : 0; return Math.exp(lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
const MPROB = M4('probability-calculator', 'Probability Calculator', 'Probability of two events, and binomial probability',
  'Work out the probability of A and B, A or B, neither, and exactly one, assuming the events are independent. Or switch to binomial mode for the chance of k successes in n trials.',
  [S('mode', 'Mode', 'two', [['two', 'Two independent events'], ['bin', 'Binomial (n trials)']]), N('pa', 'P(A) in percent', 40, { min: 0, max: 100, dp: 8, half: true, show: v => v.mode === 'two' }), N('pb', 'P(B) in percent', 25, { min: 0, max: 100, dp: 8, half: true, show: v => v.mode === 'two' }), I('n', 'Number of trials (n)', 10, { min: 1, max: 100000, half: true, show: v => v.mode === 'bin' }), N('p', 'Chance of success each trial (%)', 50, { min: 0, max: 100, dp: 8, half: true, show: v => v.mode === 'bin' }), I('k', 'Number of successes (k)', 6, { min: 0, max: 100000, show: v => v.mode === 'bin' })],
  (v, F) => { const pc = x => gN(x * 100, 10) + '%'; if (v.mode === 'two') { const a = v.pa / 100, b = v.pb / 100, and = a * b, or = a + b - and; return { raw: { and, or }, main: { label: 'P(A and B)', value: pc(and), sub: `P(A or B) = ${pc(or)}` }, stats: [['P(A and B) both happen', pc(and)], ['P(A or B) at least one', pc(or)], ['P(neither)', pc((1 - a) * (1 - b))], ['P(A only)', pc(a * (1 - b))], ['P(B only)', pc(b * (1 - a))], ['P(exactly one)', pc(a + b - 2 * and)], ['P(not A)', pc(1 - a)], ['P(not B)', pc(1 - b)], ['Odds for A', a > 0 && a < 1 ? `${gN(a / (1 - a), 6)} to 1` : a === 1 ? 'Certain' : 'Impossible']], note: 'These results assume A and B are independent: one does not affect the other.' }; } if (v.k > v.n) return { error: 'The number of successes cannot be more than the number of trials.' }; const p = v.p / 100; let le = 0; for (let i = 0; i <= v.k; i++) le += binomPmf(v.n, i, p); le = Math.min(le, 1); const eq = binomPmf(v.n, v.k, p), lt = le - eq; return { raw: { eq, le }, main: { label: `P(exactly ${v.k} successes)`, value: pc(eq), sub: `In ${v.n} trials with ${gN(v.p)}% success chance` }, stats: [[`P(X = ${v.k})`, pc(eq)], [`P(X ≤ ${v.k})`, pc(le)], [`P(X < ${v.k})`, pc(Math.max(lt, 0))], [`P(X ≥ ${v.k})`, pc(Math.min(1 - lt, 1))], [`P(X > ${v.k})`, pc(Math.max(1 - le, 0))], ['Expected successes (n·p)', gN(v.n * p, 8)], ['Standard deviation', gN(Math.sqrt(v.n * p * (1 - p)), 8)]] }; },
  { keywords: ['probability calculator', 'binomial probability calculator', 'probability of two events', 'independent events probability', 'odds calculator', 'chance calculator'], how: ['Choose two events or binomial.', 'Enter the probabilities as percentages.', 'Read every related probability.'], formula: 'P(A and B) = P(A) × P(B)  (independent)\nP(A or B) = P(A) + P(B) − P(A and B)\nBinomial: P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ', faq: [['What are independent events?', 'Events where one outcome does not change the probability of the other, like two coin flips.'], ['How do I find the chance of at least one success?', 'Compute 1 minus the chance of none. It is easier than adding every case.'], ['What is the binomial distribution?', 'It counts successes in a fixed number of independent trials with the same chance each.']], related: ['permutation-combination-calculator', 'dice-roller', 'z-score-calculator', 'random-number-generator'] });

const MZ = M4('z-score-calculator', 'Z-Score Calculator', 'Z-score, percentile and normal curve areas',
  'Convert a raw score to a z-score and percentile, or turn a z-score back into a raw score. See the area under the normal curve to the left, right and between.',
  [S('mode', 'Calculate', 'z', [['z', 'Z-score from a raw score'], ['x', 'Raw score from a z-score']]), N('x', 'Raw score (x)', 85, { dp: 8, min: -1e12, half: true, show: v => v.mode === 'z' }), N('zi', 'Z-score', 1.5, { dp: 8, min: -100, half: true, show: v => v.mode === 'x' }), N('mu', 'Mean (μ)', 70, { dp: 8, min: -1e12, half: true }), N('sg', 'Standard deviation (σ)', 10, { dp: 8, min: 0.000000001, half: true })],
  (v, F) => { const z = v.mode === 'z' ? (v.x - v.mu) / v.sg : v.zi, x = v.mode === 'z' ? v.x : v.mu + v.zi * v.sg, L = normCdf(z), pc = p => gN(p * 100, 8) + '%'; return { raw: { z, x, L }, main: v.mode === 'z' ? { label: 'Z-score', value: gN(z, 10), sub: `${gN(x)} is ${gN(Math.abs(z), 6)} standard deviation${Math.abs(z) === 1 ? '' : 's'} ${z >= 0 ? 'above' : 'below'} the mean` } : { label: 'Raw score (x)', value: gN(x, 10), sub: `x = μ + zσ = ${gN(v.mu)} + ${gN(z)} × ${gN(v.sg)}` }, stats: [['Percentile (area to the left)', pc(L)], ['Area to the right', pc(1 - L)], ['Area between −|z| and |z|', pc(2 * normCdf(Math.abs(z)) - 1)], ['Two-tailed area beyond |z|', pc(2 * (1 - normCdf(Math.abs(z))))], ['Area between the mean and z', pc(Math.abs(L - 0.5))]], chart: { type: 'line', label: 'Standard normal curve', xLabel: 'z', series: [{ name: 'density', area: true, pts: Array.from({ length: 61 }, (_, i) => { const t = -4 + i * 8 / 60; return [+t.toFixed(3), +(Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI)).toFixed(5)]; }) }] } }; },
  { keywords: ['z score calculator', 'z-score calculator', 'standard score calculator', 'z score to percentile', 'normal distribution calculator', 'percentile calculator'], how: ['Choose raw score to z-score, or the reverse.', 'Enter the score or z-score, the mean and the standard deviation.', 'Read the z-score, the percentile and the areas under the normal curve.'], formula: 'z = (x − μ) ÷ σ\nx = μ + zσ\nPercentile = Φ(z), the standard normal CDF', faq: [['What is a z-score?', 'How many standard deviations a value is from the mean. Positive is above, negative is below.'], ['What z-score is unusual?', 'Beyond ±2 is uncommon (about 5%) and beyond ±3 is rare (about 0.3%).'], ['How do I get a percentile?', 'The area to the left of the z-score, shown above.']], related: ['p-value-calculator', 'confidence-interval-calculator', 'standard-deviation-calculator', 'statistics-calculator'] });

const LEVELS = [['0.90', '90%'], ['0.95', '95%'], ['0.98', '98%'], ['0.99', '99%'], ['0.999', '99.9%']];
const MCI = M4('confidence-interval-calculator', 'Confidence Interval Calculator', 'Confidence interval for a mean or a proportion',
  'Find the confidence interval and margin of error for a sample mean (using the t or z distribution) or for a sample proportion.',
  [S('mode', 'Estimate a', 'mean', [['mean', 'Mean'], ['prop', 'Proportion']]), S('cl', 'Confidence level', '0.95', LEVELS, { half: true }), I('n', 'Sample size (n)', 30, { min: 2, max: 1e9, half: true }), N('xb', 'Sample mean (x̄)', 52, { dp: 8, min: -1e12, half: true, show: v => v.mode === 'mean' }), N('s', 'Standard deviation', 8, { dp: 8, min: 0.000000001, half: true, show: v => v.mode === 'mean' }), S('sd', 'The standard deviation is', 's', [['s', 'From the sample (use t)'], ['p', 'The known population σ (use z)']], { show: v => v.mode === 'mean' }), I('x', 'Number of successes', 42, { min: 0, max: 1e9, half: true, show: v => v.mode === 'prop' })],
  (v, F) => { const cl = +v.cl, a = 1 - cl; let c, lo, hi, me, w, se; if (v.mode === 'mean') { se = v.s / Math.sqrt(v.n); c = v.sd === 'p' ? normInv(1 - a / 2) : tInv(1 - a / 2, v.n - 1); me = c * se; lo = v.xb - me; hi = v.xb + me; w = `${v.xb} ± ${gN(c, 6)} × ${gN(se, 6)}`; } else { if (v.x > v.n) return { error: 'Successes cannot exceed the sample size.' }; const p = v.x / v.n; se = Math.sqrt(p * (1 - p) / v.n); c = normInv(1 - a / 2); me = c * se; lo = Math.max(p - me, 0); hi = Math.min(p + me, 1); w = `${gN(p, 6)} ± ${gN(c, 6)} × ${gN(se, 6)}`; } const pct = v.mode === 'prop'; const f = x => pct ? gN(x * 100, 6) + '%' : gN(x, 8); return { raw: { lo, hi, me, c }, main: { label: `${gN(cl * 100)}% confidence interval`, value: `${f(lo)} to ${f(hi)}`, sub: `Margin of error ±${f(me)}` }, stats: [['Margin of error', f(me)], [v.mode === 'mean' && v.sd !== 'p' ? `Critical value t (df = ${v.n - 1})` : 'Critical value z', gN(c, 8)], ['Standard error', pct ? gN(se * 100, 6) + '%' : gN(se, 8)], [pct ? 'Sample proportion' : 'Sample mean', pct ? f(v.x / v.n) : gN(v.xb, 8)], ['Calculation', w]], note: pct ? 'Uses the normal approximation (Wald interval). It works best when n·p and n·(1−p) are both at least 10.' : '' }; },
  { keywords: ['confidence interval calculator', 'margin of error calculator', 'confidence interval for the mean', 'confidence interval for proportion', '95% confidence interval'], how: ['Choose mean or proportion and the confidence level.', 'Enter the sample size and either the mean and standard deviation or the number of successes.', 'Read the interval and margin of error.'], formula: 'Mean: x̄ ± t × s ÷ √n (or z × σ ÷ √n)\nProportion: p̂ ± z × √(p̂(1 − p̂) ÷ n)\nz for 95% = 1.96', faq: [['What does a 95% confidence interval mean?', 'If you repeated the study many times, about 95% of the intervals built this way would contain the true value.'], ['When do I use t instead of z?', 'Use t when you estimate the standard deviation from the sample, especially for small samples.'], ['How do I make the interval narrower?', 'Take a larger sample or accept a lower confidence level.']], related: ['sample-size-calculator', 'p-value-calculator', 'z-score-calculator', 'standard-deviation-calculator'] });

const MSAMP = M4('sample-size-calculator', 'Sample Size Calculator', 'How many responses you need for a survey or study',
  'Find the sample size needed for a chosen confidence level and margin of error, for a proportion (such as a survey) or a mean, with optional finite population correction.',
  [S('mode', 'Estimating a', 'prop', [['prop', 'Proportion (survey percent)'], ['mean', 'Mean (average value)']]), S('cl', 'Confidence level', '0.95', LEVELS, { half: true }), N('e', 'Margin of error (±)', 5, { min: 0.0000001, dp: 8, half: true, hint: 'In percent for proportions, in the same unit as the mean for means.' }), N('p', 'Expected proportion (%)', 50, { min: 0, max: 100, dp: 4, half: true, show: v => v.mode === 'prop', hint: 'Use 50% if you are not sure. It gives the largest sample.' }), N('sg', 'Standard deviation', 15, { min: 0.0000001, dp: 8, half: true, show: v => v.mode === 'mean' }), I('pop', 'Population size (optional)', 0, { min: 0, max: 1e12, opt: true, hint: 'Leave 0 for a very large or unknown population.' })],
  (v, F) => { const z = normInv(1 - (1 - +v.cl) / 2); let n0; if (v.mode === 'prop') { const p = v.p / 100, e = v.e / 100; n0 = z * z * p * (1 - p) / (e * e); } else n0 = Math.pow(z * v.sg / v.e, 2); if (!isFinite(n0) || n0 <= 0) return { error: 'Check the inputs: the expected proportion cannot be 0% or 100%.' }; const adj = v.pop > 0 ? n0 / (1 + (n0 - 1) / v.pop) : n0, n = Math.ceil(adj - 1e-9); return { raw: { n, n0 }, main: { label: 'Required sample size', value: gN(n), sub: `For ${gN(+v.cl * 100)}% confidence and ±${gN(v.e)}${v.mode === 'prop' ? '%' : ''} margin of error` }, stats: [['Z value', gN(z, 6)], ['Sample size before correction', gN(Math.ceil(n0))], ['Finite population correction', v.pop > 0 ? `Applied for N = ${gN(v.pop)}` : 'Not applied'], ['If response rate is 30%, invite', gN(Math.ceil(n / 0.3))]] }; },
  { keywords: ['sample size calculator', 'survey sample size calculator', 'how many people to survey', 'margin of error sample size', 'cochran formula'], how: ['Choose proportion or mean and the confidence level.', 'Set the margin of error you can accept.', 'Optionally add the population size. Read the sample size you need.'], formula: 'Proportion: n = z² × p(1 − p) ÷ e²\nMean: n = (z × σ ÷ E)²\nFinite population: n′ = n ÷ (1 + (n − 1) ÷ N)', faq: [['What sample size do I need for a survey?', 'About 385 responses for a large population at 95% confidence and ±5% margin of error.'], ['Why use 50% as the expected proportion?', 'It maximizes p(1 − p), so it is the safe choice when you have no estimate.'], ['Does population size matter?', 'Only for small populations. Above about 20,000 it barely changes the answer.']], related: ['confidence-interval-calculator', 'p-value-calculator', 'standard-deviation-calculator', 'z-score-calculator'] });

const MPVAL = M4('p-value-calculator', 'P-Value Calculator', 'P-value from a z, t, chi-square or F statistic',
  'Convert a test statistic into a p-value for left-tailed, right-tailed or two-tailed tests, and compare it with your significance level.',
  [S('dist', 'Test statistic', 'z', [['z', 'Z (normal)'], ['t', 'T (Student)'], ['chi', 'Chi-square (χ²)'], ['f', 'F (ANOVA)']]), N('v', 'Test statistic value', 1.96, { dp: 8, min: -1e9, half: true }), I('df1', 'Degrees of freedom', 20, { min: 1, max: 1e7, half: true, show: v => v.dist !== 'z' }), I('df2', 'Denominator degrees of freedom', 30, { min: 1, max: 1e7, half: true, show: v => v.dist === 'f' }), S('tail', 'Tail', 'two', [['two', 'Two-tailed'], ['right', 'Right-tailed'], ['left', 'Left-tailed']], { half: true, show: v => v.dist === 'z' || v.dist === 't' }), N('al', 'Significance level α', 0.05, { min: 0.0000001, max: 0.5, dp: 6, half: true })],
  (v, F) => { let cdf; if (v.dist === 'z') cdf = normCdf(v.v); else if (v.dist === 't') cdf = tCdf(v.v, v.df1); else if (v.dist === 'chi') { if (v.v < 0) return { error: 'Chi-square cannot be negative.' }; cdf = chiCdf(v.v, v.df1); } else { if (v.v < 0) return { error: 'F cannot be negative.' }; cdf = fCdf(v.v, v.df1, v.df2); } const sym = v.dist === 'z' || v.dist === 't'; let p, kind; if (!sym) { p = 1 - cdf; kind = 'right-tailed'; } else if (v.tail === 'left') { p = cdf; kind = 'left-tailed'; } else if (v.tail === 'right') { p = 1 - cdf; kind = 'right-tailed'; } else { p = 2 * Math.min(cdf, 1 - cdf); kind = 'two-tailed'; } p = Math.min(Math.max(p, 0), 1); const sig = p < v.al; return { raw: { p, cdf }, main: { label: `P-value (${kind})`, value: p < 0.0001 ? p.toExponential(3).replace('e-', ' × 10⁻').replace(/⁻(\d+)/, (m, d) => '⁻' + d.replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])) : gN(+p.toFixed(8), 8), sub: sig ? `Statistically significant at α = ${gN(v.al)}: reject the null hypothesis` : `Not significant at α = ${gN(v.al)}: do not reject the null hypothesis` }, stats: [['Cumulative probability P(X ≤ value)', gN(cdf, 10)], ['Right tail P(X ≥ value)', gN(1 - cdf, 10)], ['Test', v.dist === 'z' ? 'Z test' : v.dist === 't' ? `T test, df = ${v.df1}` : v.dist === 'chi' ? `Chi-square, df = ${v.df1}` : `F test, df = ${v.df1} and ${v.df2}`], ['Decision at α', sig ? 'Reject H₀' : 'Fail to reject H₀']] }; },
  { keywords: ['p value calculator', 'p-value calculator', 'p value from z score', 'p value from t statistic', 'chi square p value', 'f test p value'], how: ['Choose the type of test statistic.', 'Enter its value, the degrees of freedom if needed, and the tail.', 'Read the p-value and the decision at your significance level.'], formula: 'p = probability of a result at least as extreme as the one observed, if the null hypothesis is true.\nTwo-tailed p = 2 × min(P(X ≤ x), P(X ≥ x))', faq: [['What does a p-value mean?', 'The chance of seeing results at least this extreme if the null hypothesis were true. Small values are evidence against it.'], ['What is a significant p-value?', 'By convention below 0.05, though the right threshold depends on the field and the cost of errors.'], ['One-tailed or two-tailed?', 'Use two-tailed unless you decided before seeing the data to test one direction only.']], related: ['z-score-calculator', 'confidence-interval-calculator', 'sample-size-calculator', 'standard-deviation-calculator'] });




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

window.ETK_CALCS=[ANOREXIC,ARMYBF,BAC,BMI,BMR,BODYFAT,BODYTYPE,BSA,BURN,CALORIE,CARB,CONC,DUE,FATINT,GFR,HEALTHYW,IDEAL,LEAN,MACRO,ORM,OVERW,OVUL,PACE,PCONC,PERIOD,PREG,PREGW,PROTEIN,TDEE,THR,WW,AMORT2,APR,AUTO,AUTOLEASE,BOAT,BUSINESS,CARD,CARDS,CASHBACK,CONSOL,DEBTP,DTI,LEASE,LOAN,PAYMENT,PERSONAL,REPAY,STUDENT,MAVG,MBASIC,MBIG,MDIV,MEXP,MFRAC,MLOG,MPCT,MPERR,MRATIO,MRNG,MROOT,MROUND,MSCI,MSCINOT,MAREA,MBIN,MCIRCLE,MCOMMON,MDIST,MFACTOR,MGCF,MHALF,MHEX,MLCM,MMATRIX,MPRIME,MPYTH,MQUAD,MRTRI,MSEQ,MSLOPE,MSURF,MTRI,MVOL,MCI,MMMR,MPERM,MPROB,MPVAL,MSAMP,MSD,MSTAT,MZ,AFFORD,AMORT,DOWN,MORTGAGE,PAYOFF,CAMORT,FHA,HEL,HELOC,REALEST,REFI,RENT,RENTALP,RENTBUY,UKMORT,VA,ANNPAY,ANNUITY,COLLEGE,IRA,K401,PENSION,RETIRE,RMD,ROTH,SOCSEC,AVGRET,BOND,CD,COMPOUND,CURRENCY,FV,INFL,INTEREST,INVEST,IRATE,IRR,MUTUAL,PAYBACK,PV,ROI,SAVINGS,SIMPLE,TVM,BUDGET,COMMISSION,DEPREC,DISCOUNT,ESTATE,INCTAX,MARGIN,MARRIAGE,PAYCHECK,PERCENTOFF,SALARY,SALESTAX,VAT].filter(function(x){return x&&x.slug});
})();
