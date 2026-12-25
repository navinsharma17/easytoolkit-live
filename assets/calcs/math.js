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

window.ETK_CALCS=[MAVG,MBASIC,MBIG,MDIV,MEXP,MFRAC,MLOG,MPCT,MPERR,MRATIO,MRNG,MROOT,MROUND,MSCI,MSCINOT];
})();
