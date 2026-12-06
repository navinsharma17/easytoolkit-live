// Small builders so each calculator definition stays short.
export const M = (id, label, def, o = {}) => ({ id, label, type: 'money', def, min: 0, ...o });
export const P = (id, label, def, o = {}) => ({ id, label, type: 'pct', def, min: 0, max: 100, ...o });
export const N = (id, label, def, o = {}) => ({ id, label, type: 'num', def, ...o });
export const I = (id, label, def, o = {}) => ({ id, label, type: 'int', def, min: 0, ...o });
export const S = (id, label, def, opts, o = {}) => ({ id, label, type: 'select', def, opts, ...o });
export const A = (id, label, def, o = {}) => ({ id, label, type: 'area', def, ...o });
export const D = (id, label, def, o = {}) => ({ id, label, type: 'date', def, ...o });
export const yrs = (id, label, def, o = {}) => I(id, label, def, { unit: 'years', min: 1, max: 100, ...o });
export const moLabel = (n, F) => F.ym(n);
export const sched = (F, a, per = 12) => {
  const y = [];
  for (let i = 0; i < a.rows.length; i += per) { const s = a.rows.slice(i, i + per); y.push([i / per + 1, F.money(s.reduce((x, r) => x + r.int, 0)), F.money(s.reduce((x, r) => x + r.prin, 0)), F.money(s[s.length - 1].bal)]); }
  return { title: 'Yearly amortization schedule', cols: ['Year', 'Interest', 'Principal', 'Ending balance'], rows: y };
};
export const monthly = (F, a) => ({ title: 'Monthly amortization schedule', cols: ['Month', 'Payment', 'Interest', 'Principal', 'Balance'], rows: a.rows.map(r => [r.i, F.money(r.pay), F.money(r.int), F.money(r.prin), F.money(r.bal)]) });
export const balLine = (a, per = 12) => ({ type: 'line', label: 'Remaining balance over time', xLabel: 'years', series: [{ name: 'Balance', area: true, pts: [[0, a.rows[0] ? a.rows[0].bal + a.rows[0].prin : 0], ...a.rows.filter(r => r.i % per === 0 || r.i === a.rows.length).map(r => [r.i / per, r.bal])] }] });
export const FIN_DISC = 'Results are estimates for general information, not financial advice. Rates, taxes and fees vary by lender and location.';
