export default {
  'annuity-payout-calculator': {
    h: 'Annuity Payout Calculator: Turn a Lump Sum Into Income',
    lede: 'You have a lump sum and want a steady paycheck from it. This calculator shows how much you could draw each month for a set number of years, and how much of that is your own money coming back versus interest.',
    kw: 'annuity payout calculator, monthly income from lump sum, how much will my annuity pay, annuity payment formula',
    wiki: 'Annuity',
    use: [
      'Planning retirement income — Test how long a nest egg lasts at a given monthly draw.',
      'Evaluating a lump-sum offer — Turn a settlement or pension lump sum into a monthly figure to compare with an annuity quote.',
      'Choosing a payout length — A longer period lowers the payment. See how much.',
    ],
    read: 'A $500,000 lump sum earning 5% and paid out monthly over 25 years yields $2,922.95 a month, or $35,075 a year. In total you receive $876,885, of which $376,885 is interest earned along the way. The balance runs down to zero at the end.',
    mist: [
      'Assuming the rate is guaranteed — Only a fixed annuity guarantees a rate. Markets may not.',
      'Ignoring inflation — $2,923 a month will buy less in 25 years. Consider growth in your plan.',
      'Forgetting taxes — Part of each payment may be taxable.',
    ],
    tips: [
      'Test a **longer and shorter period**. Each extra year lowers the payment.',
      'Include the saving phase too with the {{annuity-calculator}}.',
      'Compare with other income sources in the {{retirement-calculator}}.',
    ],
    faq: [
      ['What is an annuity?', 'A series of equal payments made at regular intervals. In retirement planning, it usually means turning savings into a steady income stream.'],
      ['How is an annuity payout calculated?', 'The payment is the amount that, with interest, uses up the lump sum over the chosen period. It uses the present value of annuity formula.'],
    ],
  },
  'annuity-calculator': {
    h: 'Annuity Calculator: Save First, Then Get Paid',
    lede: 'Most annuities have two lives: you save for years, then you draw for years. This calculator joins the two phases, so you can see what today\'s deposits turn into, and what monthly income that balance could pay.',
    kw: 'annuity calculator, annuity accumulation and payout, retirement annuity income, deferred annuity calculator',
    wiki: 'Annuity',
    use: [
      'Building an income plan — See your balance when saving ends and the monthly income afterwards.',
      'Testing deposits — See how $50 more each month changes the payout.',
      'Comparing rates — Use a different rate for saving and for payout.',
    ],
    read: 'Starting with $25,000 and adding $500 a month at 4.5% for 15 years builds a balance of $177,246, from $115,000 of deposits. Paying that out at 4% over 20 years gives $1,074.08 a month. Total payments are $257,779, so growth contributed $142,779.',
    mist: [
      'Mixing up the two rates — The saving and payout rates are usually different. Use realistic ones.',
      'Forgetting fees — Annuity products often have fees that lower real returns.',
      'Not checking the payout length — If you live longer than the payout, income stops.',
    ],
    tips: [
      'Start **early**. Fifteen years of growth beats ten years of larger deposits.',
      'See payout only with the {{annuity-payout-calculator}}.',
      'Add the compound growth view with the {{compound-interest-calculator}}.',
    ],
    faq: [
      ['What is the difference between immediate and deferred annuities?', 'An immediate annuity starts paying soon after you fund it. A deferred annuity grows for years first and pays out later.'],
      ['Are annuities a good investment?', 'They suit people who want guaranteed income and are willing to accept costs and limited flexibility. Compare fees and alternatives.'],
    ],
  },
  'college-cost-calculator': {
    h: 'College Cost Calculator: What Will Tuition Cost by Then?',
    lede: 'College keeps getting more expensive, and a child born today will face a bigger bill than anything you can see on a price list now. This calculator projects the future cost and tells you what to save each month.',
    kw: 'college cost calculator, how much to save for college, college savings calculator, 529 savings goal',
    use: [
      'Planning for a young child — See the price of year one and the total, with tuition inflation.',
      'Finding the savings gap — Compare what you are saving with what you will need.',
      'Choosing how much to cover — Aim for 100 percent, or only half. See the monthly amount for each.',
    ],
    read: 'If college costs $30,000 a year today and rises 4% a year, a child starting in 12 years faces a $48,031 first-year bill and $203,962 over four years. Saving $8,000 plus $300 a month at 6% reaches $79,451, leaving a gap of $107,303. Closing it needs about $510.60 more a month.',
    mist: [
      'Using today\'s price — Costs rise faster than general inflation. Project them forward.',
      'Starting late — Time does much of the work. Small early deposits beat large late ones.',
      'Forgetting aid and scholarships — They reduce the gap. Do not count on them, but do apply.',
    ],
    tips: [
      'Even **$50 a month** started at birth grows meaningfully. Try it on the calculator.',
      'Test a savings plan with the {{savings-calculator}}.',
      'If you borrow, see the {{student-loan-calculator}}.',
    ],
    faq: [
      ['How much should I save for college?', 'There is no single number. Many families aim to cover a share of costs, not all of them, and combine savings, aid and income. Use the calculator to set your target.'],
      ['Does tuition really rise 4% a year?', 'It varies by school and period. Four percent is a reasonable planning assumption, and you can test a lower and higher number.'],
    ],
  },
  'ira-calculator': {
    h: 'IRA Calculator: Traditional or Roth, Which Wins for You?',
    lede: 'Traditional IRAs save tax now, Roth IRAs save tax later. Which is better depends on whether your tax rate will be higher or lower in retirement. This calculator compares them on equal terms.',
    kw: 'IRA calculator, traditional vs roth IRA, IRA growth calculator, roth or traditional IRA',
    wiki: 'Individual_retirement_account',
    use: [
      'Choosing an account type — Compare after-tax values at withdrawal with your own tax rates.',
      'Projecting growth — See the balance after years of contributions.',
      'Testing tax assumptions — Change your expected retirement tax rate and watch the winner flip.',
    ],
    read: 'Contributing $7,000 a year for 25 years at 7%, with a 24% rate now and 18% in retirement, the Traditional IRA wins by $18,047: $434,433 after tax versus $416,386 for a Roth. If your retirement tax rate rises above your current one, the Roth comes out ahead.',
    mist: [
      'Guessing your future tax rate — It is hard to know. Test a range.',
      'Forgetting income limits — Roth eligibility and Traditional deductibility depend on income.',
      'Comparing unequal contributions — A fair test uses the same take-home pay, which this calculator does.',
    ],
    tips: [
      'Unsure? **Split** between the two to hedge your tax bet.',
      'See Roth rules and limits in the {{roth-ira-calculator}}.',
      'Remember required withdrawals with the {{rmd-calculator}}.',
    ],
    faq: [
      ['Should I choose a Roth or a Traditional IRA?', 'If you expect a higher tax rate later, the Roth tends to win. If you expect a lower rate in retirement, the Traditional tends to win. Many people use both.'],
      ['How much can I contribute to an IRA?', 'The yearly limit is set by law and changes. The Roth IRA calculator shows the 2026 limit for your age.'],
    ],
  },
  '401k-calculator': {
    h: '401(k) Calculator: How Big Will Your Nest Egg Get?',
    lede: 'Your employer match is free money, and compounding does the rest. This calculator shows what your 401(k) could be worth at retirement, and what that would mean as monthly income.',
    kw: '401k calculator, 401k employer match calculator, 401k balance at retirement, how much will my 401k be worth',
    wiki: '401(k)',
    use: [
      'Choosing a contribution rate — See how going from 6% to 10% changes your retirement balance.',
      'Checking the match — Make sure you are taking the full employer match.',
      'Estimating retirement income — Convert the final balance to a monthly figure.',
    ],
    read: 'A 30-year-old earning $75,000, saving 8% with a 4% employer match and 7% returns, could have $2,140,499 at 65. That is about $7,135 a month at a 4% withdrawal rate. Total contributions are $564,159, and $1,576,340 is growth. The earliest years do the most work.',
    mist: [
      'Skipping the match — Not getting the full match is turning down part of your pay.',
      'Assuming a fixed return — Markets vary. Test a lower return too.',
      'Ignoring fees — Fund fees reduce returns over decades. Choose low-cost funds.',
    ],
    tips: [
      'Raise your rate by **one percent each year**. You will barely feel it.',
      'See the full retirement picture with the {{retirement-calculator}}.',
      'Compare account types with the {{ira-calculator}}.',
    ],
    faq: [
      ['How much should I contribute to my 401(k)?', 'At least enough to get the full employer match. Many planners suggest saving 10 to 15 percent of income, including the match, for retirement.'],
      ['What is the 4% rule?', 'A guideline that you can withdraw about 4 percent of your starting balance in the first year of retirement and adjust for inflation. It is an estimate, not a guarantee.'],
    ],
  },
  'pension-calculator': {
    h: 'Pension Calculator: Monthly Benefit or Lump Sum?',
    lede: 'A pension is a promise of income for life, and some plans let you take a lump sum instead. This calculator shows the benefit you would earn and helps you judge which offer is worth more.',
    kw: 'pension calculator, pension lump sum vs annuity, defined benefit pension calculator, pension benefit formula',
    wiki: 'Pension',
    use: [
      'Estimating your benefit — Final salary, years of service and a multiplier give a yearly pension.',
      'Lump sum or monthly? — Compare the present value of payments with the lump sum offered.',
      'Choosing when to retire — See how retirement age changes the total.',
    ],
    read: 'With an $80,000 final average salary, 28 years of service and a 1.75% multiplier, the pension is $39,200 a year, $3,267 a month or 49% of final salary. Over a retirement to age 90 with 2% cost-of-living increases it totals $1,452,407, worth $762,662 in today\'s money at a 5% discount rate.',
    mist: [
      'Ignoring cost-of-living adjustments — A pension that does not rise loses value over time.',
      'Picking a lump sum on size alone — A big number is not always better than lifetime income.',
      'Forgetting survivor benefits — Spousal options reduce the monthly amount but protect a partner.',
    ],
    tips: [
      'Enter the **lump sum offer** to see which option has the higher present value.',
      'Add other income with the {{retirement-calculator}}.',
      'See Social Security timing with the {{social-security-calculator}}.',
    ],
    faq: [
      ['How is a pension calculated?', 'Most defined benefit plans multiply a percentage by years of service and by a salary figure, such as the final or highest average pay.'],
      ['Should I take a pension lump sum?', 'It depends on your health, other income and comfort managing investments. A lump sum offers flexibility, a pension offers guaranteed income for life.'],
    ],
  },
  'retirement-calculator': {
    h: 'Retirement Calculator: Will Your Savings Last?',
    lede: 'The real retirement question is not how much you will have. It is how long it lasts. This calculator projects your savings, compares them with what you need and tells you how much more to save each month.',
    kw: 'retirement calculator, how much do I need to retire, will my savings last, retirement savings gap',
    wiki: 'Retirement',
    use: [
      'Checking if you are on track — Compare projected savings with what you will need.',
      'Closing a gap — See the extra monthly saving that fixes a shortfall.',
      'Testing a retirement age — Retire at 62, 65 or 67 and compare.',
    ],
    read: 'A 35-year-old with $60,000 saved and $800 a month at 7% projects $1,462,967 at 65, but the plan needs about $1,782,159. That is a shortfall of $319,192, and the money runs out at 86 instead of 92. Saving $261.64 more a month would close it.',
    mist: [
      'Underestimating how long you will live — Plan for your 90s. Running out is worse than leaving some.',
      'Ignoring inflation — Costs in 30 years will be much higher. The calculator adjusts for it.',
      'Counting on one source — Social Security alone rarely covers it.',
    ],
    tips: [
      'Small increases early are **worth more than big ones later**. Raise your savings rate with each pay rise.',
      'Add an employer match with the {{401k-calculator}}.',
      'See your Social Security options with the {{social-security-calculator}}.',
    ],
    faq: [
      ['How much do I need to retire?', 'It depends on your spending, other income and how long you live. Many planners aim to replace roughly 70 to 80 percent of pre-retirement income.'],
      ['What return should I assume?', 'A cautious long-term estimate is lower than the stock market\'s historical highs. Test a low and a high case.'],
    ],
  },
  'rmd-calculator': {
    h: 'RMD Calculator: How Much Must You Withdraw?',
    lede: 'Tax-deferred retirement accounts do not let you wait forever. Once you reach a certain age the government requires withdrawals, and skipping them is costly. This calculator tells you the number.',
    kw: 'RMD calculator, required minimum distribution, RMD age, IRA required withdrawal',
    wiki: 'Required_minimum_distribution',
    use: [
      'Planning yearly withdrawals — Know the minimum before the year ends.',
      'Projecting the future — See how required amounts grow over ten years.',
      'Managing taxes — Required withdrawals are usually taxable income. Plan around them.',
    ],
    read: 'A $500,000 balance at age 75 uses a 24.6-year distribution period, so the required minimum is $20,325.20, about $1,694 a month or 4.07% of the balance. Projecting 10 years at 5% growth, the total taken is $247,967.',
    mist: [
      'Missing the deadline — Penalties for skipped RMDs can be steep.',
      'Using the wrong balance — Use the balance on December 31 of the prior year.',
      'Forgetting multiple accounts — Rules differ for IRAs and workplace plans.',
    ],
    tips: [
      'Take it **early in the year** so you do not forget.',
      'Roth IRAs have no RMDs for the original owner. See the {{roth-ira-calculator}}.',
      'Estimate tax on withdrawals with the {{income-tax-calculator}}.',
    ],
    faq: [
      ['At what age do RMDs start?', 'The starting age depends on your birth year and is currently 73 or 75. Check the latest rules for your situation.'],
      ['What happens if I miss an RMD?', 'You may owe an excise tax on the amount you should have taken. The IRS may reduce it if you correct the mistake promptly.'],
    ],
  },
  'roth-ira-calculator': {
    h: 'Roth IRA Calculator: Tax-Free Growth and Your Limit',
    lede: 'A Roth IRA is one of the few places where growth is tax-free. But income limits decide how much you can put in. This calculator checks your eligibility and projects your tax-free balance.',
    kw: 'Roth IRA calculator, Roth IRA contribution limit 2026, Roth IRA income limit, Roth IRA growth',
    wiki: 'Roth_IRA',
    use: [
      'Checking eligibility — Enter income and filing status to see if you can contribute fully.',
      'Projecting retirement savings — See the tax-free balance at the age you plan to withdraw.',
      'Maxing it out — Find out the 2026 limit and what it grows into.',
    ],
    read: 'Contributing $7,500 a year from age 32 to 60 at 7% builds a tax-free balance of $684,475. Of that, $215,000 is contributions and $469,475 is tax-free growth. The 2026 limit is $7,500, and the income phase-out range for this filing status is $153,000 to $168,000.',
    mist: [
      'Ignoring income limits — Above the range, direct contributions are not allowed.',
      'Withdrawing early — Earnings withdrawn before age 59½ may be taxed and penalized.',
      'Forgetting the five-year rule — Tax-free withdrawal of earnings needs an account open five years.',
    ],
    tips: [
      'Start in **your 20s** if you can. The tax-free growth has decades to compound.',
      'Compare with a traditional account in the {{ira-calculator}}.',
      'See employer plans with the {{401k-calculator}}.',
    ],
    faq: [
      ['Is a Roth IRA better than a 401(k)?', 'They work together. Many people take a 401(k) match first, then fund a Roth IRA, then return to the 401(k).'],
      ['Can I contribute to a Roth IRA if I earn too much?', 'Direct contributions phase out above certain incomes. Some people use a backdoor strategy, which has its own rules.'],
    ],
  },
  'social-security-calculator': {
    h: 'Social Security Calculator: When Should You Claim?',
    lede: 'Claim at 62 and the checks are smaller for life. Wait until 70 and they are bigger. The best age depends on how long you live, and this calculator shows the break-even for your own estimate.',
    kw: 'Social Security calculator, when to claim social security, social security at 62 vs 70, full retirement age',
    wiki: 'Social_Security_(United_States)',
    use: [
      'Choosing a claiming age — Compare 62, your full retirement age and 70.',
      'Estimating the cost of waiting — See the monthly gain and the total over your lifetime.',
      'Planning a retirement bridge — If you claim late, you need other income to cover the gap.',
    ],
    read: 'For someone born in 1975 with a $2,400 benefit at full retirement age (67), claiming at 62 pays $1,680 a month and waiting until 70 pays $2,976, a 77% increase. If you live to 87, claiming at 69 gives the highest lifetime total at $734,656, or $2,784 a month.',
    mist: [
      'Assuming earlier is always better — Early claiming is a permanent cut.',
      'Ignoring your health and family history — Longevity changes the answer.',
      'Forgetting spousal benefits — A higher earner delaying can raise a survivor\'s benefit.',
    ],
    tips: [
      'Look at **both spouses together**. The best plan often has one claim early and one late.',
      'See the rest of your income in the {{retirement-calculator}}.',
      'Estimate taxes on benefits with the {{income-tax-calculator}}.',
    ],
    faq: [
      ['What is full retirement age?', 'The age at which you get 100 percent of your benefit. For people born in 1960 or later, it is 67.'],
      ['Is it better to claim Social Security at 62 or 70?', 'There is no single answer. Claiming at 62 gives smaller checks for longer, while 70 gives larger checks for fewer years. Your health, other income and spouse matter.'],
    ],
  },
};
