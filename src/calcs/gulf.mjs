// End of service (gratuity) calculators for private sector workers in the Gulf.
// Sources: UAE government portal (Federal Decree-Law 33 of 2021), HRSD Saudi Arabia (Labor Law articles 84, 85, 87), Qatar Labour Law 14 of 2004 article 54.
// The law can change: check the sources once a year with the US tax figures.
import { M, N, S, D } from './kit.mjs';

const gulf = o => ({ group: 'Gulf end of service', ...o });
const gulfYear = 365;
// Full years, full months and days from the first to the last working day, both days included.
export function gulfService(from, to) {
  const a = new Date(from + 'T00:00:00Z'), b = new Date(to + 'T00:00:00Z');
  if (isNaN(a) || isNaN(b) || b < a) return null;
  b.setUTCDate(b.getUTCDate() + 1);
  const at = m => { const d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + m, 1)), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(a.getUTCDate(), last)); return d; };
  let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (at(m) > b) m--;
  const days = Math.round((b - at(m)) / 864e5);
  return { y: Math.floor(m / 12), m: m % 12, d: days, years: m / 12 + days / gulfYear };
}
export const gulfPay = {
  // basic salary: 21 days a year for 5 years, then 30 days a year, never more than two years of pay
  uae: (basic, y) => { if (y < 1) return { a: 0, b: 0, total: 0, cap: false }; const day = basic / 30, a = day * 21 * Math.min(y, 5), b = day * 30 * Math.max(y - 5, 0), cap = a + b > basic * 24; return { a, b, total: cap ? basic * 24 : a + b, cap }; },
  // last wage: half a month a year for 5 years, then a full month a year. A resignation pays a share of it.
  saudi: (wage, y, resigned) => { const a = wage / 2 * Math.min(y, 5), b = wage * Math.max(y - 5, 0), share = !resigned || y >= 10 ? 1 : y < 2 ? 0 : y <= 5 ? 1 / 3 : 2 / 3; return { a, b, full: a + b, share, total: (a + b) * share }; },
  // basic wage: at least 3 weeks a year once a full year is done
  qatar: (basic, y, weeks) => ({ total: y < 1 ? 0 : basic / 30 * 7 * weeks * y }),
};
const gulfLen = s => [[s.y, 'year'], [s.m, 'month'], [s.d, 'day']].filter(x => x[0]).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`).join(', ') || '0 days';
const gulfDates = [D('from', 'First working day', '2020-01-01', { half: true }), D('to', 'Last working day', '2026-12-31', { half: true })];
const gulfBad = { error: 'The last working day must be after the first working day.' };
const gulfTerms = [1, 2, 3, 5, 7, 10, 15, 20];

export const GRATUITYUAE = gulf({
  slug: 'uae-gratuity-calculator', name: 'UAE Gratuity Calculator', short: 'End of service pay in Dubai, Abu Dhabi and the Emirates', currency: 'AED',
  title: 'UAE Gratuity Calculator 2026: End of Service in AED',
  desc: 'Work out your UAE end of service gratuity from your basic salary and dates. 21 and 30 day rules, partial years, unpaid leave and the two-year cap included.',
  keywords: ['uae gratuity calculator', 'gratuity calculator dubai', 'end of service calculator uae', 'gratuity calculation uae 2026', 'abu dhabi gratuity calculator'],
  h1: 'UAE Gratuity Calculator', intro: 'Leaving a private sector job in the UAE? Enter your basic salary and your first and last working day to see the end of service gratuity you should expect, in dirhams.',
  fields: [M('basic', 'Basic monthly salary', 5000, { min: 1, hint: 'Basic only. Leave out housing, transport and other allowances.' }), ...gulfDates, N('unpaid', 'Days of unpaid leave', 0, { min: 0, max: 5000, hint: 'Unpaid days do not count as service.' })],
  compute(v, F) {
    const s = gulfService(v.from, v.to); if (!s) return gulfBad;
    const y = Math.max(s.years - v.unpaid / gulfYear, 0), g = gulfPay.uae(v.basic, y), day = v.basic / 30;
    return { raw: { ...g, y }, main: { label: 'Your gratuity', value: F.money(g.total), sub: y < 1 ? 'No gratuity is due before one full year of service.' : `For ${gulfLen(s)} of service${v.unpaid ? `, less ${F.num(v.unpaid)} unpaid days` : ''}` },
      stats: [['Daily basic wage', F.money(day)], ['First 5 years (21 days a year)', F.money(g.a)], ['After 5 years (30 days a year)', F.money(g.b)], ['Service counted', F.num(y, 2) + ' years'], ['Legal maximum (2 years of pay)', F.money(v.basic * 24)]],
      tables: [{ title: 'Gratuity on this salary by years of service', cols: ['Years', 'Gratuity', 'Months of pay'], rows: gulfTerms.map(n => { const t = gulfPay.uae(v.basic, n).total; return [n, F.money(t, 0), F.num(t / v.basic, 1)]; }) }],
      note: g.cap ? 'Your result reached the legal maximum of two years of pay.' : 'Unpaid loans or advances you owe the employer can be deducted from this amount.' };
  },
  ref: { title: 'UAE gratuity by basic salary and years worked', first: 'Basic salary', cols: [1, 3, 5, 10], rows: [2000, 3000, 5000, 8000, 10000, 15000], pay: (s, y) => gulfPay.uae(s, y).total },
  how: ['Find the basic salary in your contract or on your payslip. Do not use the total package.', 'Enter your first and last working day, including the notice period you worked.', 'Add any unpaid leave days. The result shows both parts of the calculation and the legal maximum.'],
  formula: 'Daily wage = basic monthly salary ÷ 30\nFirst 5 years = daily wage × 21 × years\nAfter 5 years = daily wage × 30 × extra years\nMaximum = basic monthly salary × 24',
  faq: [['Do I get less gratuity if I resign?', 'Under the current labour law, a worker who resigns after at least one year of service is generally paid by the same formula as one whose contract was ended by the employer.'], ['Is gratuity based on basic or total salary?', 'On the last basic salary. Housing, transport, utilities and furniture allowances are left out, which is why the figure is often lower than people expect.'], ['When must the employer pay?', 'Within 14 days of the end of the contract, together with your other dues.'], ['Does this work for DIFC and ADGM?', 'No. The Dubai International Financial Centre and Abu Dhabi Global Market have their own employment rules, and so do domestic workers. UAE nationals fall under the pension system.']],
  related: ['saudi-end-of-service-calculator', 'qatar-gratuity-calculator', 'salary-calculator', 'currency-calculator'],
});

export const ESBSAUDI = gulf({
  slug: 'saudi-end-of-service-calculator', name: 'Saudi End of Service Calculator', short: 'ESB award under articles 84 and 85, in riyals', currency: 'SAR',
  title: 'Saudi End of Service Calculator 2026 (ESB, KSA)',
  desc: 'Calculate your end of service award in Saudi Arabia. Covers resignation, contract end and termination, with the one third and two thirds rules, in SAR.',
  keywords: ['saudi end of service calculator', 'esb calculator saudi', 'end of service benefits ksa', 'saudi gratuity calculator', 'final settlement calculator saudi arabia'],
  h1: 'Saudi End of Service Calculator', intro: 'Enter your last monthly wage, your dates and how the job ended. You get the award due under Saudi Labor Law, and how much a resignation changes it.',
  fields: [M('basic', 'Basic monthly salary', 4000, { min: 1, half: true }), M('allow', 'Fixed monthly allowances', 1000, { half: true, hint: 'Housing, transport and other fixed pay.' }), ...gulfDates, S('why', 'How did the job end?', 'end', [['end', 'Employer ended it, or the contract expired'], ['resign', 'I resigned'], ['full', 'I resigned for a protected reason (article 87)']])],
  compute(v, F) {
    const s = gulfService(v.from, v.to); if (!s) return gulfBad;
    const w = v.basic + v.allow, y = s.years, g = gulfPay.saudi(w, y, v.why === 'resign'), r = gulfPay.saudi(w, y, true);
    const part = g.share === 1 ? 'Full award' : g.share === 0 ? 'No award: under 2 years when resigning' : g.share < .5 ? 'One third of the award (resigned with 2 to 5 years)' : 'Two thirds of the award (resigned with 5 to 10 years)';
    return { raw: { ...g, y }, main: { label: 'Your end of service award', value: F.money(g.total), sub: `${part} · ${gulfLen(s)}` },
      stats: [['Wage used', F.money(w)], ['First 5 years (half a month a year)', F.money(g.a)], ['After 5 years (one month a year)', F.money(g.b)], ['Full award', F.money(g.full)], ['If you resign', F.money(r.total)]],
      tables: [{ title: 'Award on this wage by years of service', cols: ['Years', 'Contract ends', 'You resign'], rows: gulfTerms.map(n => [n, F.money(gulfPay.saudi(w, n).total, 0), F.money(gulfPay.saudi(w, n, true).total, 0)]) }],
      note: 'The award is separate from unpaid salary and unused leave, which are also due in your final settlement. A dismissal for serious misconduct (article 80) can remove the award.' };
  },
  ref: { title: 'Saudi end of service award by wage and years worked', first: 'Monthly wage', cols: [2, 5, 7, 10], rows: [2000, 3000, 5000, 8000, 10000, 15000], pay: (s, y) => gulfPay.saudi(s, y).total, note: 'Amounts when the employer ends the contract or it expires.' },
  how: ['Enter the last basic salary and add your fixed allowances, such as housing and transport.', 'Enter your first and last working day.', 'Choose how the job ended. The result also shows what a resignation would pay on the same dates.'],
  formula: 'First 5 years = wage × ½ × years\nAfter 5 years = wage × extra years\nResigned: under 2 years = 0, 2 to 5 years = ⅓, over 5 and under 10 years = ⅔, 10 years or more = full',
  faq: [['Is the award based on basic salary or total wage?', 'On the last wage, which normally includes fixed allowances as well as basic pay. The employer and worker may agree to leave out commissions and similar variable pay.'], ['What do I get if I resign after 3 years?', 'One third of the full award. On a wage of SAR 6,000 the full award for 3 years is SAR 9,000, so a resignation pays SAR 3,000.'], ['When is a resignation paid in full?', 'After 10 years of service, when leaving because of force majeure, and for a woman who leaves within 6 months of marriage or 3 months of giving birth.'], ['How fast must the employer pay?', 'Within one week if the employer ended the contract, and within two weeks if the worker did.']],
  related: ['uae-gratuity-calculator', 'qatar-gratuity-calculator', 'vat-calculator', 'salary-calculator'],
});

export const GRATUITYQATAR = gulf({
  slug: 'qatar-gratuity-calculator', name: 'Qatar Gratuity Calculator', short: 'End of service gratuity in Qatari riyals', currency: 'QAR',
  title: 'Qatar Gratuity Calculator 2026: End of Service in QAR',
  desc: 'Calculate your Qatar end of service gratuity from basic salary and dates. Uses the three weeks a year minimum, with partial years and unpaid leave.',
  keywords: ['qatar gratuity calculator', 'end of service calculator qatar', 'gratuity calculation qatar', 'qatar labour law gratuity', 'final settlement qatar'],
  h1: 'Qatar Gratuity Calculator', intro: 'Qatar sets a minimum of three weeks of basic pay for each year you worked. Enter your salary and dates to see what that comes to, or raise the weeks if your contract is more generous.',
  fields: [M('basic', 'Basic monthly salary', 3000, { min: 1, hint: 'Basic only, without housing or transport.' }), ...gulfDates, N('weeks', 'Weeks of pay per year', 3, { min: 3, max: 12, half: true, hint: 'Three is the legal minimum.' }), N('unpaid', 'Days of unpaid leave', 0, { min: 0, max: 5000, half: true })],
  compute(v, F) {
    const s = gulfService(v.from, v.to); if (!s) return gulfBad;
    const y = Math.max(s.years - v.unpaid / gulfYear, 0), t = gulfPay.qatar(v.basic, y, v.weeks).total;
    return { raw: { total: t, y }, main: { label: 'Your gratuity', value: F.money(t), sub: y < 1 ? 'The law sets no gratuity before one full year of service.' : `For ${gulfLen(s)} of service${v.unpaid ? `, less ${F.num(v.unpaid)} unpaid days` : ''}` },
      stats: [['Daily basic wage', F.money(v.basic / 30)], ['Gratuity per full year', F.money(v.basic / 30 * 7 * v.weeks)], ['Days of pay per year', F.num(7 * v.weeks)], ['Service counted', F.num(y, 2) + ' years']],
      tables: [{ title: 'Gratuity on this salary by years of service', cols: ['Years', 'Gratuity', 'Months of pay'], rows: gulfTerms.map(n => { const g = gulfPay.qatar(v.basic, n, v.weeks).total; return [n, F.money(g, 0), F.num(g / v.basic, 1)]; }) }],
      note: 'Many contracts in Qatar promise more than the legal minimum. Check yours before you agree to a final settlement.' };
  },
  ref: { title: 'Qatar gratuity by basic salary and years worked', first: 'Basic salary', cols: [1, 3, 5, 10], rows: [1000, 1500, 3000, 5000, 8000, 12000], pay: (s, y) => gulfPay.qatar(s, y, 3).total, note: 'Uses the legal minimum of three weeks a year.' },
  how: ['Enter the last basic salary from your contract.', 'Enter your first and last working day, and any unpaid leave.', 'Keep three weeks a year unless your contract gives more.'],
  formula: 'Daily wage = basic monthly salary ÷ 30\nGratuity = daily wage × 7 × weeks per year (at least 3) × years of service',
  faq: [['Who gets gratuity in Qatar?', 'A worker covered by the Labour Law who has completed at least one year of continuous service.'], ['Is a part year paid?', 'Yes. Once you have finished the first year, the remaining months and days are paid in proportion.'], ['Can the gratuity be lost?', 'Yes. An employee dismissed for gross misconduct loses the right to it.'], ['Does the rate go up after five years?', 'Not under the legal minimum, which stays at three weeks a year. The UAE and Saudi Arabia do raise the rate after five years.']],
  related: ['uae-gratuity-calculator', 'saudi-end-of-service-calculator', 'salary-calculator', 'currency-calculator'],
});
