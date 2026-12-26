// Original long-form articles. Each one answers a question that a single calculator page cannot.
// Every figure in a table comes from run(), which calls the live calculator, so articles and tools never disagree.
// Only add an article when it says something the tool pages do not. Do not generate one per tool.
export function articles({ run }) {
  const table = (head, rows) => `<div class="tw" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const cta = (href, title, text) => `<div class="cta"><div><b>${title}</b><span>${text}</span></div><a class="kbtn go" href="${href}">Open the calculator</a></div>`;

  const mort = o => run('mortgage-payoff-calculator', { bal: 300000, rate: 6.5, left: 30, extra: 0, yearly: 0, once: 0, ...o });
  const mRow = (label, o) => { const r = mort(o); return [label, r.stats['New payoff time'], r.main, r.sub.replace(/Debt-free | sooner/g, '')]; };
  const card = o => run('credit-card-calculator', { bal: 5000, apr: 22.9, ...o });
  const cRow = (label, o) => { const r = card(o); return [label, r.main, r.stats['Total interest'], r.stats['Total paid']]; };
  const inv = o => run('investment-calculator', { p0: 0, dep: 300, rate: 7, infl: 2.5, ...o });
  const iRow = (age, yrs) => { const r = inv({ yrs }); return [`Age ${age} (${yrs} years)`, r.stats['Total deposits'], r.main, r.stats['Real value (after inflation)']]; };
  const sal = o => run('salary-calculator', { per: 'hour', hrs: 40, days: 5, wks: 52, hol: 0, ...o });
  const disc = (d1, d2) => run('discount-calculator', { price: 100, d1, d2, coupon: 0, tax: 0 });
  const conc = o => run('concrete-calculator', { s: 'slab', u: 'ft', q: 1, waste: 10, price: 0, ...o });
  const bRow = (label, o) => { const r = conc(o); return [label, r.main, r.stats['80 lb bags (0.60 ft³ each)'], r.stats['60 lb bags (0.45 ft³ each)'], r.stats['Weight (about 4,050 lb per yd³)']]; };

  const GULF = { uae: 'uae-gratuity-calculator', ksa: 'saudi-end-of-service-calculator', qat: 'qatar-gratuity-calculator' };
  const gulf = (c, yrs, o = {}) => run(GULF[c], { basic: 4000, from: '2010-01-01', to: `${2009 + yrs}-12-31`, ...(c === 'ksa' ? { allow: 1500, why: 'end' } : { unpaid: 0 }), ...o }).main.replace('.00', '');
  const gRow = y => [`${y} year${y > 1 ? 's' : ''}`, gulf('uae', y), gulf('ksa', y), gulf('ksa', y, { why: 'resign' }), gulf('qat', y)];

  return [{
    slug: 'end-of-service-uae-saudi-qatar', cat: 'finance', published: '2026-12-26', crumb: 'Gulf end of service pay',
    title: 'End of Service Pay in the UAE, Saudi Arabia and Qatar Compared',
    h1: 'The same job in Dubai, Riyadh or Doha: who pays the most when you leave?',
    desc: 'One salary, three countries. We ran the end of service rules of the UAE, Saudi Arabia and Qatar side by side for 1 to 15 years, with and without resigning.',
    keywords: 'end of service gulf comparison, gratuity uae vs saudi, saudi end of service resignation, qatar gratuity vs uae',
    lede: 'Two friends start work on the same day for the same money, one in Dubai and one in Riyadh. Five years later both resign. One of them leaves with far more than the other, and it is easy to guess the wrong one.',
    toc: [['table', 'One salary, three countries'], ['basic', 'Basic pay or full wage'], ['resign', 'What resigning costs you'], ['dates', 'The dates worth waiting for'], ['offer', 'Reading a job offer'], ['settle', 'Before you sign the settlement'], ['faq', 'FAQ']],
    body: `
<h2 id="table">One salary, three countries</h2>
<p>We used a monthly package of 5,500: 4,000 basic plus 1,500 in fixed allowances. The dirham, the Saudi riyal and the Qatari riyal are all pegged to the US dollar at nearly the same rate, so you can compare the columns almost one to one.</p>
${table(['Time worked', 'UAE', 'Saudi Arabia, contract ends', 'Saudi Arabia, you resign', 'Qatar (legal minimum)'], [1, 2, 3, 5, 7, 10, 15].map(gRow))}
<p>When the employer ends the contract, the three are nearly level for the first five years. Then Saudi Arabia pulls ahead, because each later year is worth a full month of the whole wage. If you resign, the picture turns over: after five years the UAE pays ${gulf('uae', 5)} and Saudi Arabia pays ${gulf('ksa', 5, { why: 'resign' })}.</p>
<h2 id="basic">Basic pay or full wage</h2>
<p>This is where most estimates go wrong. The UAE and Qatar look at your basic salary only. Saudi Arabia looks at the wage, which normally includes fixed allowances such as housing and transport.</p>
<p>So a package that is mostly allowances hurts you in Dubai and Doha, and hardly matters in Riyadh. Move 1,000 from allowances to basic in our example and the UAE figure for five years goes from ${gulf('uae', 5)} to ${gulf('uae', 5, { basic: 5000 })}. The Saudi figure stays the same.</p>
${cta('/uae-gratuity-calculator', 'UAE gratuity calculator', 'Enter your basic salary and your dates.')}
<h2 id="resign">What resigning costs you</h2>
<p>In the UAE, once you have worked one full year, a resignation is generally paid by the same formula as any other ending. Qatar does not reduce the legal minimum for resigning either. Saudi Arabia does, in steps:</p>
<ul class="ticks">
<li><strong>Under 2 years:</strong> nothing.</li>
<li><strong>2 to 5 years:</strong> one third of the award.</li>
<li><strong>Over 5 and under 10 years:</strong> two thirds.</li>
<li><strong>10 years or more:</strong> the full award.</li>
</ul>
<p>A contract that simply runs out is not a resignation. If yours has an end date a few weeks away, letting it expire can be worth more than handing in your notice today.</p>
${cta('/saudi-end-of-service-calculator', 'Saudi end of service calculator', 'See the full award and the resignation amount side by side.')}
<h2 id="dates">The dates worth waiting for</h2>
<p>The Saudi steps create two dates that matter a great deal. On our example wage, resigning after exactly 5 years pays ${gulf('ksa', 5, { why: 'resign' })}. One month later it pays ${gulf('ksa', 5, { why: 'resign', to: '2015-01-31' })}. Resigning after 9 years and 11 months pays ${gulf('ksa', 10, { why: 'resign', to: '2019-11-30' })}, and at 10 years it is ${gulf('ksa', 10, { why: 'resign' })}.</p>
<p>In the UAE and Qatar the important date is the first anniversary, since nothing is due before it. After that the amount grows day by day, so no single week changes much. The UAE also has a ceiling: the total can never be more than two years of pay.</p>
<h2 id="offer">Reading a job offer</h2>
<p>Three questions tell you most of what you need:</p>
<ol class="steps">
<li><strong>How much of this is basic?</strong> In the UAE and Qatar, that one number decides your gratuity.</li>
<li><strong>How many weeks a year does the contract promise?</strong> In Qatar, three is only the minimum. Four weeks instead of three is a third more.</li>
<li><strong>Is there an end date?</strong> In Saudi Arabia, a contract that expires pays the full award.</li>
</ol>
${cta('/qatar-gratuity-calculator', 'Qatar gratuity calculator', 'Try the legal minimum, then the weeks in your own contract.')}
<h2 id="settle">Before you sign the settlement</h2>
<p>End of service pay is one line of the final settlement. Unpaid salary and unused leave should be on it too, each as a separate amount. In the UAE the employer has 14 days from the end of the contract to pay. In Saudi Arabia it is one week if the employer ended the contract and two weeks if you did.</p>
<p>Check the start date, the last basic salary and any unpaid leave first, because a mistake there changes everything below it. If the numbers still do not match, ask for the calculation in writing before you sign.</p>
<p class="note">These are the general private sector rules. Free zones such as DIFC and ADGM, domestic work and government jobs follow their own. Sources: the <a href="https://beta.government.ae/information-and-services/jobs/end-of-service-benefits-for-employees-in-the-private-sector" rel="noopener">UAE government portal</a>, the <a href="https://www.hrsd.gov.sa/en/knowledge-centre/articles/317-0" rel="noopener">Saudi labor ministry</a> and <a href="https://www.clydeco.com/en/insights/2016/02/termination-of-employment-and-end-of-service-benef" rel="noopener">Clyde &amp; Co on Qatar</a>.</p>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['Which Gulf country has the best end of service pay?', 'It depends on your salary split and how you leave. In our example the three are close for the first five years, and Saudi Arabia pays the most after that when the employer ends the contract, because it counts allowances and pays a full month for each later year. For a worker who resigns within ten years, the UAE often pays more.'],
      ['Do I lose my gratuity if I resign in the UAE?', 'Generally no, as long as you have completed one year of continuous service.'],
      ['Does time in one Gulf country count in another?', 'No. Each employer pays for the service you did with them, under the law of the country you worked in.'],
    ],
    relTools: ['uae-gratuity-calculator', 'saudi-end-of-service-calculator', 'qatar-gratuity-calculator', 'salary-calculator'],
  }, {
    slug: 'extra-mortgage-payments', cat: 'finance', published: '2026-12-25', crumb: 'Extra mortgage payments',
    title: 'Extra Mortgage Payments: How Much Do $50, $100 or $200 a Month Really Save?',
    h1: 'What an extra $50, $100 or $200 a month does to your mortgage',
    desc: 'We ran a $300,000 mortgage at 6.5% with six different extra payment plans. See the years and interest each one saves, and when paying extra is a bad idea.',
    keywords: 'extra mortgage payments, pay off mortgage early, one extra mortgage payment a year, mortgage prepayment savings',
    lede: 'Most advice about paying a mortgage early stops at "it saves a lot". We wanted to know how much, and which kind of extra payment does the most, so we ran the same loan through six plans.',
    toc: [['results', 'Six plans, one loan'], ['why', 'Why small amounts do so much'], ['timing', 'Early beats large'], ['biweekly', 'The one extra payment a year trick'], ['not', 'When not to pay extra'], ['do', 'How to make sure it counts'], ['faq', 'FAQ']],
    body: `
<h2 id="results">Six plans, one loan</h2>
<p>The loan is $300,000 at 6.5% fixed with 30 years left. The normal principal and interest payment is about $1,896 a month, and if you never pay a cent more you hand over ${mort({}).stats['Interest, original plan']} in interest. That is more than the house loan itself. Here is what changes when you add a little.</p>
${table(['Extra payment', 'Loan is gone in', 'Interest saved', 'Time saved'], [
      mRow('$50 a month', { extra: 50 }), mRow('$100 a month', { extra: 100 }), mRow('$200 a month', { extra: 200 }), mRow('$500 a month', { extra: 500 }),
      mRow('One full payment a year ($1,896)', { yearly: 1896 }), mRow('$10,000 once, after 1 year', { once: 10000, onceAt: 12 })])}
<p>Look at the first row. $50 a month adds up to $600 a year, about the price of a streaming bundle, and it removes more than two years of payments.</p>
${cta('/mortgage-payoff-calculator', 'Try it with your own loan', 'Enter your balance, rate and years left, then change the extra payment.')}
<h2 id="why">Why small amounts do so much</h2>
<p>In month one of this loan, $1,625 of the $1,896 payment is interest (300,000 × 6.5% ÷ 12). Only about $271 reduces what you owe. An extra $100 goes entirely to the balance, so it raises that month's progress by more than a third.</p>
<p>The balance is now $100 lower for every one of the remaining 359 months, and you never pay interest on that $100 again. At 6.5%, each early $100 behaves like money in an account that pays 6.5% with no risk. You can see the split month by month in the <a href="/mortgage-amortization-calculator">amortization schedule</a>.</p>
<h2 id="timing">Early beats large</h2>
<p>A single $10,000 payment made after one year saves ${mort({ once: 10000, onceAt: 12 }).main}. Make the same payment after 15 years and it saves ${mort({ once: 10000, onceAt: 180 }).main}. Nothing changed except the date.</p>
<p>So if you expect a bonus or a tax refund, sending it this year is worth far more than waiting until you can send a bigger one. The same logic says that starting with $50 now is better than planning to start with $200 someday.</p>
<h2 id="biweekly">The "one extra payment a year" trick</h2>
<p>Biweekly plans sound clever: pay half every two weeks. There are 26 two-week periods in a year, so you make 13 full payments and not 12. The saving comes from that thirteenth payment, not from the schedule. You can copy it for free by dividing your payment by 12 and adding that amount each month. On this loan that is $158 a month.</p>
<p class="note">If a company offers to set up a biweekly plan for a fee, skip it. Your own bank transfer does the same job.</p>
<h2 id="not">When not to pay extra</h2>
<ul class="ticks">
<li><strong>You carry credit card debt.</strong> A card at 20% or more costs far more than a mortgage at 6.5%. Clear it first. Our article on <a href="/blog/credit-card-minimum-payment">minimum payments</a> shows why.</li>
<li><strong>You have no emergency fund.</strong> Money sent to the lender is hard to get back. A few months of expenses in savings comes first.</li>
<li><strong>Your employer matches retirement savings.</strong> A match is an instant return that no prepayment can equal. Check it with the <a href="/401k-calculator">401(k) calculator</a>.</li>
<li><strong>Your rate is very low.</strong> With a 3% mortgage, a plain savings account or bonds may pay you more than the prepayment saves.</li>
</ul>
<h2 id="do">How to make sure it counts</h2>
<ol class="steps">
<li><strong>Ask about prepayment penalties.</strong> Many loans have none, but the answer is in your loan papers or one phone call away.</li>
<li><strong>Mark the money "apply to principal".</strong> Otherwise some lenders treat it as an early payment of next month's bill, which saves almost nothing.</li>
<li><strong>Check the next statement.</strong> The balance should drop by your normal principal plus the whole extra amount.</li>
<li><strong>Automate it.</strong> A fixed monthly extra survives busy months. A plan that depends on remembering does not.</li>
</ol>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['Does paying extra lower my monthly payment?', 'No. The required payment stays the same and the loan ends sooner. To lower the payment you would need to refinance or ask the lender for a recast.'],
      ['Is it better to pay extra monthly or once a year?', 'If the yearly total is the same, monthly is slightly better because the balance drops sooner. The difference is small, so choose the one you will keep doing.'],
      ['Do these savings include taxes and insurance?', 'No. Property tax and homeowners insurance do not change when you prepay. The figures cover principal and interest only.'],
    ],
    relTools: ['mortgage-payoff-calculator', 'mortgage-calculator', 'refinance-calculator', 'mortgage-amortization-calculator'],
  }, {
    slug: 'credit-card-minimum-payment', cat: 'finance', published: '2026-12-25', crumb: 'Minimum payments',
    title: 'The Real Cost of Paying the Minimum on a Credit Card (With Numbers)',
    h1: 'What happens if you only pay the credit card minimum?',
    desc: 'A $5,000 balance at 22.9% takes 19 years to clear on minimum payments. Freezing your payment at today\'s minimum cuts that to under 5. Here is why.',
    keywords: 'credit card minimum payment, how long to pay off credit card, minimum payment trap, credit card interest cost',
    lede: 'The minimum payment feels like the responsible choice because the bank printed it on the bill. It is really the slowest way out the bank will allow. One small change to how you pay makes most of the damage disappear.',
    toc: [['numbers', 'The same $5,000, five ways'], ['shrinks', 'The catch: the minimum shrinks'], ['freeze', 'The fix that costs nothing today'], ['interest', 'Work out your own monthly interest'], ['many', 'If you have several cards'], ['faq', 'FAQ']],
    body: `
<h2 id="numbers">The same $5,000, five ways</h2>
<p>Take a $5,000 balance at 22.9% APR and stop using the card. The minimum here is a common formula: the month's interest plus 1% of the balance, with a $25 floor.</p>
${table(['How you pay', 'Time to clear', 'Interest', 'Total paid'], [
      cRow('Minimum only', { mode: 'min' }), cRow('Fixed $145 a month', { mode: 'fixed', pay: 145 }), cRow('Fixed $200 a month', { mode: 'fixed', pay: 200 }), cRow('Fixed $300 a month', { mode: 'fixed', pay: 300 }), cRow(`Cleared in 12 months (${card({ mode: 'months', mo: 12 }).stats['First payment']} a month)`, { mode: 'months', mo: 12 })])}
<p>The first two rows start in almost the same place. The first minimum payment is ${card({ mode: 'min' }).stats['First payment']}, only cents more than $145. Yet one plan ends in under five years and the other takes more than nineteen.</p>
<h2 id="shrinks">The catch: the minimum shrinks</h2>
<p>The minimum is a percentage of what you owe. As the balance falls, so does the payment. Next month the bank asks for a little less, you pay a little less, and progress slows down at exactly the speed you were making it. By the time you owe $2,500, the minimum is about half of what it was.</p>
<p>That is the whole trap. It is not that the first payment is too small. It is that the payment follows the balance down.</p>
<h2 id="freeze">The fix that costs nothing today</h2>
<p>Look at this month's minimum, round it up, and set a fixed automatic payment for that amount. Do not lower it when the bank's number drops. In our example this saves more than $5,000 in interest compared with paying the minimum, and the first payment is the same size.</p>
<p>Then raise it when you can. Going from $145 to $200 costs $55 more a month and brings the finish line forward by almost two years.</p>
${cta('/credit-card-calculator', 'See your own payoff date', 'Enter your balance and APR, then switch between minimum and fixed payments.')}
<h2 id="interest">Work out your own monthly interest</h2>
<p>You need the balance and the APR from your statement:</p>
<div class="fx">Monthly interest ≈ balance × APR ÷ 12
$5,000 × 22.9% ÷ 12 = $95.42</div>
<p>Any payment below that number makes the debt grow. Anything above it is real progress. If you pay $145 and $95 is interest, $50 is what you actually bought. Card issuers usually calculate interest daily, so your statement can differ by a few cents or dollars.</p>
<h2 id="many">If you have several cards</h2>
<p>Pay the minimum on all of them, then send every spare dollar to one card. Choosing the highest APR first costs the least. Choosing the smallest balance first gives you a quicker win, which helps some people stay with it. The <a href="/debt-payoff-calculator">debt payoff calculator</a> compares both for your own list, and the <a href="/debt-consolidation-calculator">debt consolidation calculator</a> shows whether one loan would be cheaper after fees.</p>
<p class="note">Struggling to make even the minimum? Call the card issuer before you miss a payment and ask about a hardship plan. A nonprofit credit counselor can also negotiate for you.</p>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['Does paying only the minimum hurt my credit score?', 'Paying on time protects your payment history. But a balance that stays high keeps your credit utilization high, and that can hold your score down.'],
      ['Is my minimum worked out the same way?', 'It may not be. Some issuers charge a flat 2% to 3% of the balance and the floor varies. The rule is in your card agreement, and you can change the percentage in the calculator.'],
      ['Should I use savings to pay off the card?', 'Often yes, as long as you keep a small emergency fund. A card at 22.9% costs far more than a savings account pays.'],
    ],
    relTools: ['credit-card-calculator', 'credit-cards-payoff-calculator', 'debt-payoff-calculator', 'budget-calculator'],
  }, {
    slug: 'start-investing-early', cat: 'finance', published: '2026-12-25', crumb: 'Investing at 25, 35 or 45',
    title: 'Investing $300 a Month From Age 25, 35, 45 or 55: The Difference by 65',
    h1: 'Start investing at 25, 35 or 45: what $300 a month becomes',
    desc: 'The same $300 a month, started at four different ages. We compare the balance at 65, take inflation out, and work out what a late starter needs to catch up.',
    keywords: 'start investing early, compound interest by age, invest 300 a month, how much to invest to catch up',
    lede: 'You have probably seen the chart where the early investor wins. It usually leaves out two things that matter: inflation, and what to do if you are not 25 any more. This one includes both.',
    toc: [['table', '$300 a month, four starting ages'], ['last', 'The last ten years do the heavy lifting'], ['real', 'What inflation does to the big number'], ['late', 'If you are starting late'], ['rate', 'How much the return assumption matters'], ['faq', 'FAQ']],
    body: `
<h2 id="table">$300 a month, four starting ages</h2>
<p>We assume a 7% average yearly return, compounded monthly, and stop at 65. The last column removes 2.5% yearly inflation, so it shows what the balance would buy in today's money.</p>
${table(['Start', 'You put in', 'Balance at 65', "In today's money"], [iRow(25, 40), iRow(35, 30), iRow(45, 20), iRow(55, 10)])}
<p>Starting at 25 and not 35 means putting in $36,000 more. The balance at 65 is more than $420,000 higher. The extra money did not do that. The extra decade did.</p>
<h2 id="last">The last ten years do the heavy lifting</h2>
<p>Growth is a percentage of what is already there, so it feels like nothing for a long time. After 10 years at $300 a month you have ${inv({ yrs: 10 }).main}, of which ${inv({ yrs: 10 }).stats['Interest earned']} is growth. In the final 10 years of the 40-year plan, the balance rises by more than $420,000 while you add only $36,000.</p>
<p>The practical lesson is about quitting, not starting. Someone who stops after 12 years because "it isn't really growing" leaves just before the part that matters.</p>
<h2 id="real">What inflation does to the big number</h2>
<p>${inv({ yrs: 40 }).main} sounds like a fortune. In today's money it is closer to ${inv({ yrs: 40 }).stats['Real value (after inflation)']}. That is still about twice what you put in, but it is a very different retirement. Any projection that only shows the first number is telling you half the story. You can test other rates in the <a href="/inflation-calculator">inflation calculator</a>.</p>
<p>There is a simple defense: raise the monthly amount as your pay rises. The investment calculator has a field for a yearly increase.</p>
${cta('/investment-calculator', 'Run your own plan', 'Change the starting amount, monthly deposit, return and inflation.')}
<h2 id="late">If you are starting late</h2>
<p>To reach the same balance at 65 as the person who began at 25 with $300 a month, you would need roughly:</p>
<ul class="ticks">
<li><strong>From 35:</strong> about $645 a month.</li>
<li><strong>From 45:</strong> about $1,510 a month.</li>
</ul>
<p>Those numbers look harsh, but they answer the wrong question for most people. You do not need to match somebody else's balance. You need enough for your own spending, less whatever Social Security or a pension covers. Start from that figure in the <a href="/retirement-calculator">retirement calculator</a> and work backward. Working two years longer, spending a little less and saving more each combine faster than any one of them alone.</p>
<h2 id="rate">How much the return assumption matters</h2>
<p>Drop the return from 7% to 6% and the 40-year balance falls from ${inv({ yrs: 40 }).main} to ${inv({ yrs: 40, rate: 6 }).main}. One percentage point costs almost $190,000. This is also why fund fees deserve attention: a yearly fee of 1% comes straight out of your return. Compare two funds with the <a href="/mutual-fund-calculator">mutual fund calculator</a>.</p>
<p class="note">7% is an assumption, not a promise. Real markets do not move in a smooth line. They can fall sharply for years, and past returns do not guarantee future ones.</p>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['Should I invest or pay off debt first?', 'Clear high-interest debt such as credit cards first, because few investments reliably beat a 20% rate. With low-rate debt you can often do both. Take any employer match either way.'],
      ['Is 7% a realistic return?', 'It is a common long-term planning figure for a stock-heavy portfolio, but it is not guaranteed. Try 5% and 6% as well, and see whether your plan still works.'],
      ['Do these figures include tax?', 'No. What you owe depends on the account you use and where you live. Retirement accounts can reduce or delay tax.'],
    ],
    relTools: ['investment-calculator', 'compound-interest-calculator', 'retirement-calculator', 'inflation-calculator'],
  }, {
    slug: 'hourly-to-salary', cat: 'finance', published: '2026-12-25', crumb: 'Hourly to salary',
    title: 'Hourly to Salary: What $15 to $50 an Hour Is a Year (and What It Leaves Out)',
    h1: 'Hourly to salary: what your rate is really worth in a year',
    desc: 'A quick table from $15 to $50 an hour, a mental shortcut, and the three things that make two "equal" job offers very different.',
    keywords: 'hourly to salary, how much is 25 an hour annually, salary to hourly, compare job offers hourly vs salary',
    lede: 'Converting an hourly rate to a salary takes one multiplication. Comparing an hourly job with a salaried one takes a bit more, because the simple answer quietly assumes things that may not be true for you.',
    toc: [['table', 'Hourly to yearly table'], ['shortcut', 'Do it in your head'], ['weeks', 'Unpaid weeks change the answer'], ['hours', 'Real hours change it more'], ['offers', 'Comparing two offers'], ['faq', 'FAQ']],
    body: `
<h2 id="table">Hourly to yearly table</h2>
<p>These use 40 hours a week for 52 paid weeks, or 2,080 hours a year, before tax.</p>
${table(['Hourly rate', 'Per week', 'Per month', 'Per year'], [15, 20, 25, 30, 40, 50].map(a => { const r = sal({ amt: a }); return [`$${a}`, r.stats.Weekly, r.stats.Monthly, r.main]; }))}
<h2 id="shortcut">Do it in your head</h2>
<p>Double the hourly rate and add three zeros. $25 becomes $50,000. The exact figure is $52,000, so the shortcut lands about 4% low. To go the other way, drop three zeros and halve it: $60,000 is around $30 an hour, and the exact answer is ${sal({ amt: 60000, per: 'year' }).stats.Hourly}.</p>
<p>The shortcut is precisely right in one common case: 50 paid weeks a year. That brings us to the first thing it hides.</p>
<h2 id="weeks">Unpaid weeks change the answer</h2>
<p>Salaried jobs usually pay you for holidays and vacation. Many hourly and contract jobs do not. At $25 an hour with two unpaid weeks, a year is worth ${sal({ amt: 25, wks: 50 }).main}, not $52,000. Add public holidays without pay and it falls again.</p>
<p>Before you accept an hourly offer, ask three questions. Are holidays paid? Are 40 hours guaranteed, or is that the maximum? What happens in slow weeks?</p>
<h2 id="hours">Real hours change it more</h2>
<p>A salary has the opposite problem. It is fixed, but the hours are not. Here is a $60,000 salary at different working weeks:</p>
${table(['Hours you really work', 'What you earn per hour'], [37.5, 40, 50].map(h => [`${h} a week`, sal({ amt: 60000, per: 'year', hrs: h }).stats.Hourly]))}
<p>At 50 hours a week, a $60,000 salary pays less per hour than a $25 job. And if the hourly job pays time and a half above 40 hours, as US law requires for most hourly workers, those ten extra hours would earn $37.50 each.</p>
${cta('/salary-calculator', 'Convert your own pay', 'Works from hourly, daily, weekly, monthly or yearly pay, with unpaid days off.')}
<h2 id="offers">Comparing two offers</h2>
<ol class="steps">
<li><strong>Turn both into yearly pay</strong> using the weeks you would truly be paid for.</li>
<li><strong>Add the benefits.</strong> Put a dollar figure on the employer's share of health insurance and any retirement match. Together they can be worth thousands.</li>
<li><strong>Subtract what the job costs you.</strong> Commuting, parking and childcare hours are real money. The <a href="/fuel-cost-calculator">fuel cost calculator</a> helps with the drive.</li>
<li><strong>Divide by the hours the job takes from your week,</strong> including the commute. Compare that number.</li>
<li><strong>Look at take-home pay last.</strong> Run both through the <a href="/take-home-paycheck-calculator">paycheck calculator</a>. If one offer is contract work, remember that you also pay the employer's half of Social Security and Medicare.</li>
</ol>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['How many working hours are in a year?', 'The standard figure is 2,080, which is 40 hours times 52 weeks. After two weeks of vacation and ten public holidays, most full-time people actually work closer to 1,920.'],
      ['Is a biweekly paycheck half of a monthly one?', 'No. Biweekly pay means 26 paychecks a year, so each one is smaller than half a month of pay, but two months of the year have three paychecks.'],
      ['How much more should a contractor charge than an employee earns?', 'Many contractors aim for 25% to 50% above the employee rate, to cover both halves of payroll tax, unpaid time off, insurance and gaps between projects.'],
    ],
    relTools: ['salary-calculator', 'take-home-paycheck-calculator', 'time-card-calculator', 'income-tax-calculator'],
  }, {
    slug: 'stacked-discounts', cat: 'math', published: '2026-12-25', crumb: 'Stacked discounts',
    title: 'Stacked Discounts: Why 20% Off Plus 10% Off Is Not 30%',
    h1: 'Why 20% off plus an extra 10% off is not 30% off',
    desc: 'Stores stack discounts because the total sounds bigger than it is. See what common combinations are worth, a mental trick, and which coupon to use first.',
    keywords: 'stacked discounts, 20 off plus 10 off, extra percent off sale price, double discount math',
    lede: 'A sign says 50% off, plus an extra 20% off at the register. It is tempting to read that as 70%. It is 60%, and knowing why takes about a minute.',
    toc: [['why', 'Why the discounts do not add'], ['table', 'What common stacks are worth'], ['trick', 'The mental trick'], ['order', 'Does the order matter?'], ['undo', 'The percentage trap that works backward'], ['faq', 'FAQ']],
    body: `
<h2 id="why">Why the discounts do not add</h2>
<p>Start with a $100 jacket at 20% off. It now costs $80. The extra 10% is taken from $80, not from $100, so it is worth $8. You pay $72 and save 28%. The second discount works on a price that has already shrunk, so it is always worth less than it says.</p>
<h2 id="table">What common stacks are worth</h2>
${table(['The sign says', 'You might expect', 'You really save', 'A $100 item costs'], [[20, 10], [30, 30], [40, 15], [50, 20]].map(([a, b]) => { const r = disc(a, b); return [`${a}% + extra ${b}%`, `${a + b}%`, r.stats['Combined discount'].replace('.00', ''), r.main]; }))}
<p>The gap grows with the size of the discounts. It is exactly the two percentages multiplied together: 20% of 10% is 2 points, and 30% of 30% is 9 points.</p>
<h2 id="trick">The mental trick</h2>
<p>Add the two numbers, then take away their product.</p>
<div class="fx">20% and 10%:  20 + 10 − (20 × 10 ÷ 100) = 28% off
50% and 20%:  50 + 20 − (50 × 20 ÷ 100) = 60% off</div>
<p>Or multiply what is left. After 50% off you pay half. After another 20% off you pay 80% of that half, which is 40%. This version works for any number of discounts in a row.</p>
${cta('/discount-calculator', 'Check a price in the store', 'Two discounts, a coupon and sales tax in one go.')}
<h2 id="order">Does the order matter?</h2>
<p>For two percentages, no. 20% then 10% gives $72, and so does 10% then 20%. Multiplication does not care about order.</p>
<p>For a percentage and a fixed coupon, yes. Take a $100 item with 25% off and a $15 coupon:</p>
<ul class="ticks">
<li><strong>Percentage first:</strong> $100 becomes $75, minus $15 is <strong>$60</strong>.</li>
<li><strong>Coupon first:</strong> $100 minus $15 is $85, then 25% off is <strong>$63.75</strong>.</li>
</ul>
<p>You want the percentage to hit the biggest possible price, so the fixed coupon should come last. The store's system usually decides, but if a cashier asks which one to scan first, now you know.</p>
<h2 id="undo">The percentage trap that works backward</h2>
<p>The same mistake appears whenever percentages follow each other. A price that rises 20% and then falls 20% does not return to where it began: $100 becomes $120, then $96. An investment that loses 50% needs to gain 100% to recover. And to find the original price of a $72 item sold at 20% off, you divide by 0.8 to get $90. Adding 20% to $72 gives $86.40, which is wrong.</p>
<p>The <a href="/percentage-calculator">percentage calculator</a> handles change in both directions, and the <a href="/percent-off-calculator">percent off calculator</a> can work back to the original price.</p>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['What is 50% off plus an extra 50% off?', 'It is 75% off, not free. Half of the price is removed, then half of what is left.'],
      ['Is "buy one, get one 50% off" the same as 25% off?', 'Yes, if you buy exactly two items at the same price. If the second item is cheaper, the discount applies to the cheaper one and you save less than 25%.'],
      ['Is sales tax charged before or after the discount?', 'In most US states, tax applies to the price after a store discount. Manufacturer coupons can be treated differently, because the store is still paid the full amount.'],
    ],
    relTools: ['discount-calculator', 'percent-off-calculator', 'percentage-calculator', 'sales-tax-calculator'],
  }, {
    slug: 'how-many-bags-of-concrete', cat: 'home', published: '2026-12-25', crumb: 'Bags of concrete',
    title: 'How Many Bags of Concrete Do I Need? Slab Chart and When to Order a Truck',
    h1: 'How many bags of concrete do you need, and when is a truck easier?',
    desc: 'A chart of 80 lb and 60 lb bags for common slab sizes, why thickness matters more than you think, and the point where mixing by hand stops making sense.',
    keywords: 'how many bags of concrete, 80 lb bags concrete slab, 10x10 slab concrete bags, bagged concrete vs ready mix',
    lede: 'Running out of concrete halfway through a pour is one of the few DIY mistakes you cannot fix the next day. Fresh concrete does not bond properly to concrete that has already set. So count first, then add a margin.',
    toc: [['chart', 'Bag chart for common slabs'], ['thick', 'Thickness is the number to get right'], ['hand', 'Work it out by hand'], ['truck', 'Bags or a truck?'], ['order', 'Before you buy'], ['faq', 'FAQ']],
    body: `
<h2 id="chart">Bag chart for common slabs</h2>
<p>All slabs are 4 inches thick unless marked, and the counts include 10% for spills and uneven ground.</p>
${table(['Slab', 'Concrete', '80 lb bags', '60 lb bags', 'Weight'], [
      bRow('4 × 4 ft step or pad', { l: 4, w: 4, di: 4 }), bRow('10 × 10 ft shed base', { l: 10, w: 10, di: 4 }), bRow('12 × 12 ft patio', { l: 12, w: 12, di: 4 }), bRow('10 × 20 ft patio', { l: 10, w: 20, di: 4 }), bRow('20 × 20 ft patio', { l: 20, w: 20, di: 4 }), bRow('24 × 24 ft garage, 6 in', { l: 24, w: 24, di: 6 })])}
<p>Look at the weight column before you decide to do it by hand. A 10 × 10 ft shed base means moving more than two and a half tons, once into the car, once out, and once through the mixer.</p>
${cta('/concrete-calculator', 'Get the count for your own size', 'Slabs, footings and round columns, in feet or meters.')}
<h2 id="thick">Thickness is the number to get right</h2>
<p>For the same 10 × 10 ft area, ${conc({ l: 10, w: 10, di: 4 }).stats['80 lb bags (0.60 ft³ each)']} bags at 4 inches becomes ${conc({ l: 10, w: 10, di: 5 }).stats['80 lb bags (0.60 ft³ each)']} at 5 inches and ${conc({ l: 10, w: 10, di: 6 }).stats['80 lb bags (0.60 ft³ each)']} at 6 inches. If the ground under your slab dips by just one inch on average, you need a quarter more concrete than the drawing says. That is the most common reason people run short.</p>
<p>Level and compact the base first, then measure the depth in at least five places, including the middle. Use the average, not the depth at the edge of the form. As a general guide, 4 inches suits patios, walkways and shed bases, and driveways or garages are often 5 to 6. Your local building code has the final word.</p>
<h2 id="hand">Work it out by hand</h2>
<div class="fx">Volume in cubic feet = length × width × (thickness in inches ÷ 12)
10 × 10 × (4 ÷ 12) = 33.3 cubic feet
Add 10%:             36.7 cubic feet
80 lb bags:          36.7 ÷ 0.60 = 61.1, so buy 62</div>
<p>An 80 lb bag makes about 0.60 cubic feet and a 60 lb bag about 0.45. Yield is printed on the bag, and it varies a little between brands. Always round up. A leftover sealed bag can usually go back to the store.</p>
<h2 id="truck">Bags or a truck?</h2>
<p>A helpful way to decide is time. Concrete starts to stiffen within an hour or two, sooner in hot weather, and a slab should go down in one continuous pour. If a mixer batch of two bags takes five minutes from start to wheelbarrow, 62 bags is more than two and a half hours of non-stop mixing. That is already long for two people.</p>
<ul class="ticks">
<li><strong>Under about half a yard (roughly 20 bags):</strong> bags are easy.</li>
<li><strong>Half a yard to one yard:</strong> bags with a rented mixer and at least two people.</li>
<li><strong>Over one yard (about 45 bags):</strong> get a ready-mix quote. Ask about the short-load fee, since a full truck carries around 10 yards and small orders cost extra per yard.</li>
</ul>
<h2 id="order">Before you buy</h2>
<ol class="steps">
<li><strong>Check whether you need a permit.</strong> Slabs attached to a house, and larger sheds, often do.</li>
<li><strong>Call before you dig.</strong> In the US, dial 811 a few days ahead and utility lines will be marked for free.</li>
<li><strong>Price the base too.</strong> Most slabs sit on about 4 inches of compacted gravel. The <a href="/gravel-calculator">gravel calculator</a> gives the amount.</li>
<li><strong>Protect your skin and eyes.</strong> Wet concrete is caustic. Wear gloves, boots and eye protection, and a mask when you pour dry mix.</li>
</ol>
<h2 id="faq">Frequently asked questions</h2>
<div class="faqs">\${FAQ}</div>`,
    faq: [
      ['How many 80 lb bags make a yard of concrete?', '45. A cubic yard is 27 cubic feet, and each 80 lb bag makes about 0.60 cubic feet. You need 60 of the 60 lb bags.'],
      ['How long before I can walk on a new slab?', 'Usually 24 to 48 hours for light foot traffic and about a week before you drive on it. Concrete reaches its design strength at around 28 days. Cold weather slows this down.'],
      ['Can I pour a slab in two halves?', 'Only if you plan it, with a proper joint between the sections. An unplanned stop leaves a weak line where the slab is likely to crack.'],
    ],
    relTools: ['concrete-calculator', 'gravel-calculator', 'square-footage-calculator', 'stair-calculator'],
  }];
}
