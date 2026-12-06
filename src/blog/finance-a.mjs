// Hand-written copy for the finance guides. Markup: **bold**, {{tool-slug}} or {{tool-slug|link text}} for internal links.
// Fields: h (headline), lede, kw, wiki, use[3] "Lead — text", read, mist[3], tips[3-4], faq[[q,a]]; fb = fallback example for tools that cannot compute one.
export default {
  'mortgage-calculator': {
    h: 'Mortgage Calculator: What Will Your Monthly Payment Really Be?',
    lede: 'Your monthly mortgage payment is more than the loan divided by 360. Property tax, insurance and PMI can add hundreds of dollars on top, and the interest rate decides how much of every payment is thrown away.',
    kw: 'mortgage calculator with taxes and insurance, monthly mortgage payment calculator, how much is my mortgage payment, mortgage payment formula',
    wiki: 'Mortgage_loan',
    use: [
      'Before you start house hunting — Plug in a price, a down payment and today\'s rate to see what a realistic monthly bill looks like. It beats falling in love with a house you cannot afford.',
      'When rates move — A one-point change in the rate can shift the payment by hundreds of dollars on a large loan. Test 6%, 6.5% and 7% side by side in ten seconds.',
      'Comparing 15 and 30 years — The shorter loan costs more each month but saves a huge amount of interest. Seeing both numbers makes the trade-off obvious.',
    ],
    read: 'On this example the interest alone costs more than the original loan. That is normal for a 30-year mortgage and it is the reason a bigger down payment or a shorter term feels so powerful. Always compare the total cost, not just the monthly figure.',
    mist: [
      'Forgetting taxes and insurance — The principal and interest line is only part of the bill. Add property tax, homeowners insurance, HOA fees and PMI to see the real monthly cost.',
      'Using the advertised rate, not the APR — Fees and points change what the loan truly costs. Check the {{apr-calculator|APR}} before you compare two offers.',
      'Ignoring the down payment threshold — Under 20% down usually means PMI. Sometimes saving a bit longer removes a monthly charge for years.',
    ],
    tips: [
      'Try **extra payments**: even one extra payment a year can shave years off a 30-year loan. The {{mortgage-payoff-calculator}} shows exactly how much.',
      'Check how much house you can afford with the {{house-affordability-calculator}} before you chase listings.',
      'Look at the full {{mortgage-amortization-calculator|amortization schedule}} to see how little principal you pay in the first years.',
      'If you already own, run a {{refinance-calculator|refinance check}} whenever rates drop meaningfully.',
    ],
    faq: [
      ['What is a good mortgage rate?', 'A good rate is one at or below the current market average for your credit score, loan type and down payment. Compare offers from several lenders on the same day, because rates change daily.'],
      ['Should I choose a 15-year or 30-year mortgage?', 'A 15-year loan has a higher monthly payment but a lower rate and far less total interest. A 30-year loan keeps the payment lower and gives you flexibility. Pick the shortest term whose payment you can pay comfortably.'],
    ],
  },
  'amortization-calculator': {
    h: 'Amortization Calculator: See Where Every Payment Goes',
    lede: 'Every loan payment is split in two: interest for the lender and principal that actually reduces what you owe. An amortization schedule shows that split month by month, and it explains why extra payments work so well.',
    kw: 'amortization schedule calculator, amortization table, loan amortization with extra payments, principal and interest breakdown',
    wiki: 'Amortization_calculator',
    use: [
      'Understanding a new loan — See how much of your first payment is pure interest. On most long loans the answer is surprising, and a little painful.',
      'Planning extra payments — Add a fixed amount each month or a one-time lump sum, and watch the payoff date move closer and the interest drop.',
      'Checking your lender\'s numbers — Compare your own schedule with the one you were given. If the totals do not match, ask why. It is usually fees.',
    ],
    read: 'A $200,000 loan at 6% over 15 years costs about $103,788 in interest, roughly half of what you borrowed. In the early years most of each payment is interest. That is why extra money sent in early does far more than extra money sent near the end.',
    mist: [
      'Thinking interest is spread evenly — Interest is charged on the remaining balance, so it is front-loaded. The first years barely touch the principal.',
      'Sending extra money without saying so — Some lenders apply a surplus to the next payment, not to principal. Mark it "apply to principal" or the schedule will not change.',
      'Ignoring the term — Stretching a loan from 15 to 30 years lowers the payment and raises the total interest by a large margin. Check both numbers.',
    ],
    tips: [
      'Pay a little extra **early**. Ten dollars in year one beats ten dollars in year ten.',
      'Use the {{loan-calculator}} for a quick payment, then come here for the full schedule.',
      'Home loan? The {{mortgage-amortization-calculator}} adds taxes, insurance and PMI to the same view.',
    ],
    faq: [
      ['What does amortization mean?', 'Amortization means paying off a debt in regular instalments over time. Each payment covers the interest that built up and pays down some of the principal, so the balance shrinks to zero by the end of the term.'],
      ['Why is so much of my early payment interest?', 'Interest is calculated on the balance you still owe. At the start the balance is at its largest, so the interest portion is too. As the balance falls, more of each payment goes to principal.'],
    ],
  },
  'apr-calculator': {
    h: 'APR Calculator: The True Yearly Cost of a Loan',
    lede: 'A loan advertised at 6.5% can cost more than 6.7% once fees are counted. APR rolls interest and upfront fees into one number so you can compare offers fairly instead of guessing.',
    kw: 'APR calculator with fees, annual percentage rate calculator, interest rate vs APR, effective annual rate',
    wiki: 'Annual_percentage_rate',
    use: [
      'Comparing two loan offers — One lender has a lower rate and higher fees, the other the reverse. APR puts them on the same scale.',
      'Judging "points" on a mortgage — Paying points lowers the rate but costs cash now. APR shows whether the trade pays off over the loan.',
      'Checking a personal loan or car deal — Origination fees hide inside the monthly payment. Run the numbers before you sign.',
    ],
    read: 'On a $200,000 loan at a stated 6.5% with $5,000 of fees, the APR climbs to 6.745%. The 0.245-point gap is what the fees cost you every year, spread across the life of the loan. Neither number is wrong. Only APR tells the whole story.',
    mist: [
      'Comparing a rate to an APR — A stated rate and an APR are not the same thing. Compare APR to APR, or rate to rate with identical fees.',
      'Trusting APR on short holds — If you sell or refinance in a few years, upfront fees weigh more heavily than APR suggests.',
      'Forgetting what is excluded — Some costs, like certain insurance or late fees, may sit outside the APR. Ask for a full fee list.',
    ],
    tips: [
      'Ask every lender for the **loan estimate** with fees itemised, then enter the same fees here.',
      'Pair this with the {{mortgage-calculator}} to see the payment and the true cost together.',
      'For short-term loans, check the {{interest-rate-calculator}} to find the rate that matches a given payment.',
    ],
    faq: [
      ['Is APR the same as the interest rate?', 'No. The interest rate is the cost of borrowing the money. APR also includes certain fees, such as origination fees or points, spread over the term, so it is usually higher than the rate.'],
      ['Is a lower APR always better?', 'Usually, when you hold the loan to the end. If you plan to repay early, a loan with lower upfront fees may be cheaper even with a slightly higher APR.'],
    ],
  },
  'auto-loan-calculator': {
    h: 'Auto Loan Calculator: What a Car Really Costs per Month',
    lede: 'The sticker price is only the start. Sales tax, fees, trade-in and the loan term decide your payment, and a longer loan that feels cheaper can cost thousands more by the time you own the car.',
    kw: 'car loan calculator, car payment calculator with trade-in, auto loan interest, how much car can I afford',
    wiki: 'Auto_loan',
    use: [
      'Before you walk into the dealership — Know your payment before anyone shows you a monthly number you did not ask for. It keeps the conversation on the total price.',
      'Weighing a trade-in — Enter the trade value and what you still owe on it. Negative equity gets rolled into the new loan, and you should see that cost up front.',
      'Choosing a term — 48, 60 or 72 months? Each step lowers the payment and raises the interest. Compare them side by side.',
    ],
    read: 'A $35,000 car at 7% over 60 months works out to $676.21 a month. Add $2,450 of sales tax and fees and the loan is $34,150, with $6,422.66 of interest on top. The car costs about $44,572 in total once the down payment is counted.',
    mist: [
      'Shopping by monthly payment — A dealer can hit any payment by stretching the term. Always check the total of payments.',
      'Skipping tax and fees — These can add thousands. Include them or your budget will be off from day one.',
      'Rolling negative equity forward — Owing more than a trade is worth makes the next loan bigger and the next trade harder.',
    ],
    tips: [
      'Get **pre-approved** by a bank or credit union first. Then you can compare the dealer\'s offer to a real number.',
      'Offered a rebate or cheap financing? Run the {{cash-back-or-low-interest-calculator}} to see which saves more.',
      'Thinking of leasing instead? Compare with the {{auto-lease-calculator}}.',
    ],
    faq: [
      ['How much of my income should go to a car payment?', 'A common guideline is to keep the car payment, insurance and fuel together under roughly 15 to 20 percent of take-home pay. Your own budget matters more than any rule of thumb.'],
      ['Is a longer loan term a bad idea?', 'It lowers the monthly payment but raises total interest, and you may owe more than the car is worth for longer. Shorter terms cost more per month and less overall.'],
    ],
  },
  'auto-lease-calculator': {
    h: 'Auto Lease Calculator: Understand Your Lease Payment',
    lede: 'A lease payment is mostly the value the car loses while you drive it, plus a finance charge. Once you know the three numbers that drive it, price, residual and money factor, you can negotiate like someone who has done this before.',
    kw: 'car lease calculator, money factor, residual value, lease payment formula, is leasing a car worth it',
    wiki: 'Lease',
    use: [
      'Checking a lease quote — Dealers quote a payment, not the formula. Rebuild it from price, residual and rate to see whether the numbers add up.',
      'Negotiating the right number — The negotiated price (capitalized cost) is the part you can push on. Test how a lower price changes the payment.',
      'Lease versus buy — Put the lease next to a loan on the same car and compare what you pay and what you keep.',
    ],
    read: 'Of the $547.97 monthly payment, about $374.86 is depreciation, $137.26 is the finance charge and $35.85 is tax. The $23,200 residual value is what the car is expected to be worth at lease end. The higher that number, the lower your payment.',
    mist: [
      'Ignoring the money factor — It looks tiny, 0.00229 here, but multiplied by 2,400 it equals the annual rate. Ask for it by name.',
      'Focusing on down payment — Putting a lot down only prepays the lease. If the car is totalled early, that money may be gone.',
      'Forgetting mileage limits — Going over the allowance costs real money per mile at the end. Pick an honest mileage.',
    ],
    tips: [
      'Always negotiate the **price of the car** first, as if you were buying it.',
      'To compare with financing, use the {{auto-loan-calculator}}.',
      'For non-vehicle leases, such as equipment, try the {{lease-calculator}}.',
    ],
    faq: [
      ['What is a money factor?', 'The money factor is the lease\'s interest charge written as a small decimal. Multiply it by 2,400 to get an approximate annual percentage rate, so 0.00229 is about 5.5 percent.'],
      ['What is residual value?', 'It is the car\'s estimated worth at the end of the lease, set when you sign. You pay for the difference between the price and the residual, so a higher residual lowers your payment.'],
    ],
  },
  'boat-loan-calculator': {
    h: 'Boat Loan Calculator: Payments for a Boat or RV',
    lede: 'Boat and RV loans often run 10 to 20 years, which keeps the payment friendly and the interest enormous. This guide shows how to see the full cost before you fall for the water.',
    kw: 'boat loan calculator, RV loan calculator, boat payment calculator, how much is a boat payment',
    use: [
      'Setting a boat budget — Price is only part of it. Add sales tax, registration and fees to see the real amount you finance.',
      'Choosing a term — A 15-year loan on a boat is common. Compare it with 10 years to see how much interest the extra time costs.',
      'RV and camper shopping — The same maths applies. Swap the numbers and compare a few models before you visit a dealer.',
    ],
    read: 'A $60,000 boat financed at 8% over 15 years has a $558.10 payment and $42,058.15 of interest on a $58,400 loan. You end up paying nearly $1.72 for every dollar you borrow, which is the price of a long term.',
    mist: [
      'Forgetting running costs — Storage, insurance, fuel and maintenance can rival the loan payment. Budget for them too.',
      'Choosing the longest term by default — The payment looks easy, but you will owe more than the boat is worth for years.',
      'Skipping a survey or test — Financing a boat you have not inspected is a risk. Check the condition before you borrow.',
    ],
    tips: [
      'A bigger **down payment** of 15 to 20 percent often earns a better rate and avoids owing more than the boat is worth.',
      'Compare with a general {{loan-calculator|personal loan}} if you are financing without a lien.',
      'See the whole schedule on the {{amortization-calculator}}.',
    ],
    faq: [
      ['How long can you finance a boat?', 'Terms commonly run from 5 to 20 years depending on the price and the lender. Larger loans tend to get longer terms.'],
      ['Is a boat loan harder to get than a car loan?', 'Lenders often ask for a larger down payment and a stronger credit profile because boats lose value and are not an everyday need. Rates vary widely, so compare lenders.'],
    ],
  },
  'business-loan-calculator': {
    h: 'Business Loan Calculator: The True Cost of Borrowing',
    lede: 'A small business loan is a tool, and like any tool it can help or hurt. This guide shows how to work out the monthly payment, the fees and the effective rate before you commit.',
    kw: 'small business loan calculator, business loan payment, SBA loan calculator, business loan APR with fees',
    use: [
      'Before you apply — Know what payment your cash flow can carry. If the loan needs sales you are not sure of, think twice.',
      'Comparing lenders — A low rate with a 2 to 3 percent fee can cost more than a slightly higher rate with no fee. Include both.',
      'Planning an equipment purchase — Match the term to the life of the asset so you are not paying for it after it is worn out.',
    ],
    read: 'A $100,000 loan at 9.5% over 7 years has a payment of $1,634.40. The 2% lender fee adds $2,000 and nudges the effective rate to 10.15%. Total interest is $37,289.45, and the total cost of borrowing is $39,289.45.',
    mist: [
      'Looking only at the interest rate — Fees, guarantees and prepayment penalties change the cost. Ask for the full list.',
      'Borrowing for too long — Seven years of payments on a tool that lasts three is a trap. Match term to purpose.',
      'Ignoring the payment frequency — Weekly or daily repayments change cash flow even when the total looks similar.',
    ],
    tips: [
      'Calculate the **effective APR** with fees and compare lenders on that number. The {{apr-calculator}} does the same for any loan.',
      'Model the loan against expected return with the {{roi-calculator}} before you sign.',
      'Check the schedule on the {{amortization-calculator}}.',
    ],
    faq: [
      ['What is a good interest rate on a business loan?', 'It depends on your credit, time in business, collateral and the loan type. Bank and government-backed loans usually cost less than online or short-term lenders. Compare several offers.'],
      ['Should I pay a business loan off early?', 'If there is no prepayment penalty, paying early usually saves interest. Check your contract first, and keep enough cash on hand for the business.'],
    ],
  },
  'credit-card-calculator': {
    h: 'Credit Card Calculator: How Long to Pay It Off?',
    lede: 'Pay only the minimum on a credit card and the debt can follow you for almost two decades. This calculator shows how long a balance really takes to clear and how much interest you hand the bank.',
    kw: 'credit card payoff calculator, credit card minimum payment calculator, how long to pay off credit card, credit card interest calculator',
    wiki: 'Credit_card_interest',
    use: [
      'Seeing the minimum payment trap — Enter your balance and APR and watch what a minimum-only plan costs in time and interest.',
      'Finding a fixed payment that works — Pick a monthly amount you can afford and see the payoff date.',
      'Motivating a faster plan — Seeing the interest bill in black and white is a good push to add an extra $50.',
    ],
    read: 'A $5,000 balance at 22.9% with minimum payments only takes 19 years and 4 months to clear. You pay $8,453.56 in interest, which is 169% of what you borrowed. The first payment is $145.42, but it shrinks as the balance falls, which is what drags the debt out.',
    mist: [
      'Paying the minimum and calling it handled — Minimums are designed to keep the balance alive. Treat them as a floor.',
      'Adding new charges while paying down — New purchases reset the clock. Pause the card if you can.',
      'Ignoring the APR — A 0% balance transfer offer can save a lot, but check the fee and the end date.',
    ],
    tips: [
      'Pay a **fixed amount** instead of the minimum. The balance falls faster and the end date stays certain.',
      'Several cards? Use the {{credit-cards-payoff-calculator}} to plan the order.',
      'Considering a consolidation loan? Test it in the {{debt-consolidation-calculator}}.',
    ],
    faq: [
      ['How is credit card interest calculated?', 'Most cards charge interest daily on your average balance at one-365th of the APR. Paying the full statement balance each month usually avoids interest on new purchases.'],
      ['How much should I pay each month?', 'As much as you can above the minimum. Even a modest fixed payment can cut years off the payoff time.'],
    ],
  },
  'credit-cards-payoff-calculator': {
    h: 'Credit Cards Payoff Calculator: Clear Several Cards',
    lede: 'When you owe money on three cards, which one should get your extra cash? This tool compares the avalanche and snowball methods and shows what each costs, so you can pick the plan you will actually stick to.',
    kw: 'pay off multiple credit cards, avalanche vs snowball, debt snowball calculator, credit card payoff plan',
    wiki: 'Debt_snowball_method',
    use: [
      'You carry balances on several cards — List them all, set a total monthly budget, and get a payoff order and a date.',
      'Choosing between avalanche and snowball — Avalanche attacks the highest rate first and saves the most interest. Snowball clears the smallest balance first and gives quick wins.',
      'Staying motivated — Seeing a debt-free date makes the grind easier to bear.',
    ],
    read: 'Three cards totalling $6,950 can be cleared in 1 year and 10 months with $400 a month. Avalanche costs $1,591.62 in interest, snowball $1,685.89 and minimums only $6,591.00. The method matters a little. Paying more than the minimums matters a lot.',
    mist: [
      'Dropping the payment on a cleared card — When one card is gone, roll its payment into the next. That is how the snowball grows.',
      'Choosing a plan you will not follow — The best plan is the one you keep doing. If quick wins keep you going, snowball is fine.',
      'Closing cards impulsively — Closing an old card can affect your credit score. Think before you cancel.',
    ],
    tips: [
      'Keep paying the **minimum on every card** and send the surplus to one target card.',
      'If your rates are very high, a {{debt-consolidation-calculator|consolidation loan}} might cut interest further.',
      'Mixed debts, not only cards? Use the {{debt-payoff-calculator}}.',
    ],
    faq: [
      ['Which is better, avalanche or snowball?', 'Avalanche saves more money because it clears the highest interest rate first. Snowball clears small balances first, which can feel more motivating. The cost difference is often small.'],
      ['How do I pay off credit cards fast?', 'Stop adding new charges, pay more than the minimum on every card, and send any extra money to one card at a time until it is gone.'],
    ],
  },
  'cash-back-or-low-interest-calculator': {
    h: 'Cash Back or Low Interest: Which Car Deal Wins?',
    lede: 'Dealers love to offer a choice: take $3,000 off the price or take 1.9% financing. They are not the same deal, and the right answer depends on your numbers. Here is how to find it in a minute.',
    kw: 'cash back vs low interest car, 0% financing vs rebate, car rebate calculator, dealer financing or bank loan',
    use: [
      'Facing a rebate or low-rate offer — Enter both and see which costs less over the full loan.',
      'Having your own financing lined up — A pre-approved bank loan makes the cash rebate more attractive. Check it against the dealer offer.',
      'Negotiating — Knowing the break-even point gives you leverage. It is a number you can quote.',
    ],
    read: 'On a $38,000 car over 60 months, taking the $3,000 rebate and financing at 6.5% totals $37,567.00. Taking the 1.9% dealer rate totals $36,716.50, so low-interest financing saves $850.51 here. A smaller rebate or a bigger rate gap could flip the answer.',
    mist: [
      'Assuming 0% always wins — A big rebate plus a normal bank rate can beat a low dealer rate. Calculate both.',
      'Forgetting the rebate needs a price cut — The rebate reduces the loan, which also reduces tax and interest. The calculator handles that.',
      'Not comparing a bank rate — Your own credit union may beat the rebate-route rate you assumed.',
    ],
    tips: [
      'Get a **pre-approval** first so the rebate route uses a real rate, not a guess.',
      'Run the full loan on the {{auto-loan-calculator}} once you pick.',
      'Thinking of leasing? See the {{auto-lease-calculator}}.',
    ],
    faq: [
      ['Can I take both the rebate and low-interest financing?', 'Usually not. Manufacturers typically make you choose one. Always ask whether the offers can be combined.'],
      ['Does the dealer rate require perfect credit?', 'Promotional rates often require strong credit. If you do not qualify, the rebate route is the practical choice.'],
    ],
  },
  'debt-consolidation-calculator': {
    h: 'Debt Consolidation Calculator: Will One Loan Save You?',
    lede: 'Rolling several high-interest debts into one lower-rate loan can save real money, or quietly cost more if the term stretches too far. Check the numbers before you apply.',
    kw: 'debt consolidation loan calculator, consolidate credit cards, is debt consolidation worth it, consolidation loan savings',
    wiki: 'Debt_consolidation',
    use: [
      'Several cards at high rates — Compare what you pay now against a single fixed-rate loan.',
      'Simplifying your life — One payment, one date. A calculator tells you whether the simplicity costs anything.',
      'Weighing an origination fee — A 3% fee eats into the savings. See where it breaks even.',
    ],
    read: 'Three debts totalling $6,950 at current rates would cost $6,591.00 in interest if you only paid the minimums. A consolidation loan at 11.5% over 48 months costs $1,805.89, saving $4,785.11 even after a 3% fee. The new payment of $186.76 is close to what you pay today.',
    mist: [
      'Running the cards back up — The loan clears the balances. If you spend on the cards again, you have doubled the debt.',
      'Choosing a very long term — A lower payment can hide a higher total cost. Compare total interest.',
      'Ignoring the fee — Origination fees are real money, even when rolled into the loan.',
    ],
    tips: [
      'Keep paying the **same amount** after consolidating. You will finish far earlier than the term says.',
      'Compare with a plan that needs no loan: the {{debt-payoff-calculator}}.',
      'Check the loan\'s true cost with the {{apr-calculator}}.',
    ],
    faq: [
      ['Does debt consolidation hurt my credit score?', 'There may be a small, temporary dip from the credit check and new account. Paying on time and lowering your card balances can help your score over time.'],
      ['When is consolidation a bad idea?', 'When the new rate is not lower, the term is much longer, or the spending that caused the debt has not changed.'],
    ],
  },
  'debt-payoff-calculator': {
    h: 'Debt Payoff Calculator: Avalanche vs Snowball Plan',
    lede: 'You have a car loan, a card, a personal loan and a medical bill. Which do you pay first? This calculator builds a plan for all of them at once and shows the date you will be free.',
    kw: 'debt payoff calculator, debt avalanche calculator, debt snowball calculator, how to pay off debt fast',
    wiki: 'Debt_snowball_method',
    use: [
      'You owe several kinds of debt — Cards, loans and bills all in one plan, with a single monthly budget.',
      'Deciding what to pay first — Compare avalanche and snowball and see the interest difference in dollars.',
      'Testing a windfall — Add a one-time payment from a bonus or tax refund and see how many months it removes.',
    ],
    read: 'Four debts totalling $20,900 are cleared in 2 years and 6 months on $800 a month, with $3,018.50 of interest using avalanche. Snowball costs $3,318.15. Paying only the minimums would cost $7,528.06, so the plan itself saves over $4,500.',
    mist: [
      'Forgetting 0% debts — A 0% medical bill should usually go last. Put your cash against the high rates first.',
      'Not rolling payments forward — When a debt is paid, add its payment to the next target.',
      'Underestimating your budget — A plan that needs money you do not have fails. Be realistic.',
    ],
    tips: [
      'Add any **windfall** as a one-time payment. It can remove months.',
      'Mostly cards? The {{credit-cards-payoff-calculator}} is tuned for that.',
      'Not sure you can afford the plan? Run a {{budget-calculator|budget}} first.',
    ],
    faq: [
      ['Should I pay off debt or save first?', 'Many people build a small emergency fund first, then attack high-interest debt. Without a cushion, a surprise bill can push you back onto the card.'],
      ['What is the fastest way to pay off debt?', 'Pay more than the minimum, target the highest interest first, and send every spare dollar to the debt plan.'],
    ],
  },
  'debt-to-income-ratio-calculator': {
    h: 'Debt-to-Income Ratio Calculator: What Lenders See',
    lede: 'Before a lender looks at much else, they look at your debt-to-income ratio. It is a simple percentage that says how much of your income is already spoken for. Here is how to read yours.',
    kw: 'debt to income ratio calculator, DTI for mortgage, what is a good DTI, front-end and back-end ratio',
    wiki: 'Debt-to-income_ratio',
    use: [
      'Before applying for a mortgage — Lenders often set limits on DTI. Know your number before they do.',
      'Planning a big purchase — See how much room you have before another payment pushes you over.',
      'A budget check-up — Even without a loan in mind, DTI is a useful health check.',
    ],
    read: 'With $6,500 of gross monthly income and $2,170 of monthly debt, the back-end ratio is 33.4%, which is healthy. The front-end ratio, housing only, is 23.1%. There is about $625 of room before the common 43% mark.',
    mist: [
      'Using take-home pay — DTI uses gross income, before tax. Using net will overstate the ratio.',
      'Leaving out minimums — Include credit card minimums, student loans and car payments, not just the mortgage or rent.',
      'Assuming one limit applies everywhere — Lenders and loan types use different thresholds. Ask yours.',
    ],
    tips: [
      'To lower DTI, **pay down debt** or raise income. A small card balance can matter more than you think.',
      'See what the ratio means for a purchase with the {{house-affordability-calculator}}.',
      'Reducing debts? The {{debt-payoff-calculator}} builds the plan.',
    ],
    faq: [
      ['What is a good debt-to-income ratio?', 'Many lenders prefer a back-end ratio at or below about 36 percent, and some allow up to 43 percent or more depending on the loan. Lower is generally better.'],
      ['What is the difference between front-end and back-end DTI?', 'Front-end counts housing costs only. Back-end counts housing plus all other monthly debts. Lenders look at both.'],
    ],
  },
  'lease-calculator': {
    h: 'Lease Calculator: Payment on Any Leased Asset',
    lede: 'Equipment, vehicles, even property: a lease payment is the asset losing value plus a finance charge. This guide shows how to work it out for any asset, not only cars.',
    kw: 'lease payment calculator, equipment lease calculator, residual value lease, lease vs buy',
    wiki: 'Lease',
    use: [
      'Equipment for your business — Compare a lease payment with buying outright or financing.',
      'Checking a quoted payment — Rebuild the number from cost, residual and rate to see if it makes sense.',
      'Payments at the start or end of the month — Payment timing changes the total slightly. Test both.',
    ],
    read: 'A $50,000 asset with a $15,000 residual over 36 months at 8% has a lease payment of $1,196.77. You cover $35,000 of depreciation and $8,083.82 of finance cost, and the total of payments is $43,083.82. At the end, the asset is still worth $15,000.',
    mist: [
      'Ignoring the buyout — At the end you either return the asset or pay the residual to own it. Know which you want.',
      'Forgetting maintenance terms — Some leases make you responsible for repairs and wear. Read the contract.',
      'Comparing only monthly payments — A lease has a lower payment but you own nothing at the end.',
    ],
    tips: [
      'For vehicles with taxes and fees, use the {{auto-lease-calculator}}.',
      'Test the **buy option** with the {{loan-calculator}} for a fair comparison.',
      'See how value is lost over time with the {{depreciation-calculator}}.',
    ],
    faq: [
      ['Is it better to lease or buy?', 'Leasing suits people who want a lower payment and a new asset every few years. Buying suits those who keep things long term and want to own them at the end.'],
      ['What is a residual value?', 'The estimated worth of the asset at the end of the lease. You pay for the drop from the starting cost to that value.'],
    ],
  },
  'loan-calculator': {
    h: 'Loan Calculator: Payment, Interest and Total Cost',
    lede: 'Whatever you are borrowing for, three numbers matter: the monthly payment, the total interest and the total you will repay. This loan calculator shows all three in a second, with a full schedule underneath.',
    kw: 'loan calculator, monthly loan payment calculator, loan interest calculator, how much interest will I pay on a loan',
    wiki: 'Loan',
    use: [
      'Before you borrow — Test a few amounts and terms and see what fits your monthly budget.',
      'Comparing offers — Enter the same loan with two rates and see the dollar difference.',
      'Seeing the effect of fees — Add an origination fee and watch the real cost go up.',
    ],
    read: 'Borrowing $25,000 at 9% over 5 years means paying $518.96 a month, $31,137.53 in total and $6,137.53 in interest. That is about 25 cents of interest for every dollar borrowed. Shortening the term to 3 years would raise the payment but cut that cost sharply.',
    mist: [
      'Looking at the payment only — A low payment can hide a long term and a large total. Check both.',
      'Ignoring fees — Origination fees are deducted from what you receive. Compare the net amount.',
      'Not shopping around — A lower rate from a different lender can save hundreds. Get at least three quotes.',
    ],
    tips: [
      'Use the **shortest term** whose payment you can handle. You will pay less interest.',
      'For specific loans, try the {{auto-loan-calculator}}, {{personal-loan-calculator}} or {{student-loan-calculator}}.',
      'Want the full month-by-month view? Open the {{amortization-calculator}}.',
    ],
    faq: [
      ['How is a monthly loan payment calculated?', 'It uses the amortization formula based on the loan amount, the monthly interest rate and the number of payments, so each payment covers interest and some principal.'],
      ['Will paying extra reduce my interest?', 'Yes, as long as the extra goes to principal. It lowers the balance, which lowers the interest charged each month.'],
    ],
  },
  'payment-calculator': {
    h: 'Payment Calculator: Find a Payment or a Payoff Time',
    lede: 'Sometimes you know the payment and want the time. Sometimes you know the time and want the payment. This calculator does both, for monthly, bi-weekly or weekly schedules.',
    kw: 'payment calculator, loan payment calculator, how long to pay off a loan, biweekly payment calculator',
    use: [
      'Fixing the term — Enter years and get the payment that clears the loan on time.',
      'Fixing the payment — Enter what you can afford and see how long it takes.',
      'Choosing a payment schedule — Weekly and bi-weekly payments can shorten a loan. See by how much.',
    ],
    read: 'A $20,000 loan at 7.5% over 5 years means a monthly payment of $400.76, 60 payments and $4,045.54 of interest, which is 16.8% of the total paid. Flip the calculator to "how long" and it will tell you how a different payment changes the end date.',
    mist: [
      'Comparing monthly and weekly payments badly — Weekly payments are not simply a quarter of a month. Use the same schedule to compare.',
      'Ignoring the total — A low payment may stretch the loan. Look at total interest.',
      'Forgetting that rates differ by schedule — Some lenders only credit bi-weekly payments monthly. Ask.',
    ],
    tips: [
      'If you can afford a **little more**, run it as "payment" mode and see the time saved.',
      'For the schedule, open the {{amortization-calculator}}.',
      'Need a general view of a loan? Use the {{loan-calculator}}.',
    ],
    faq: [
      ['What affects my loan payment?', 'The amount borrowed, the interest rate and the term. A larger loan or higher rate raises it, a longer term lowers it.'],
      ['Do bi-weekly payments save money?', 'They can, because they add up to one extra monthly payment a year, if the lender applies each payment promptly.'],
    ],
  },
  'personal-loan-calculator': {
    h: 'Personal Loan Calculator: What You Will Really Pay',
    lede: 'A personal loan can fund a repair, a move or a consolidation. The advertised rate rarely tells the full story, because origination fees come off the top. This calculator shows the effective cost.',
    kw: 'personal loan calculator, personal loan with origination fee, personal loan monthly payment, personal loan APR',
    wiki: 'Personal_loan',
    use: [
      'Sizing a loan — Because of fees, you may need to borrow a bit more than you need. Check how much you actually receive.',
      'Comparing offers — A 12% loan with a 4% fee can cost more than a 14% loan with none.',
      'Debt consolidation — Compare against your card payments to see the saving.',
    ],
    read: 'A $15,000 loan at 12% over 36 months with a 4% origination fee has a payment of $498.21. You receive $14,400 after the $600 fee, and you repay $17,935.73. That makes the effective APR 14.86%, nearly three points above the stated rate.',
    mist: [
      'Forgetting the fee is deducted — You get less than you borrow, so borrow enough to cover what you need.',
      'Judging on rate alone — Compare the effective APR, which includes fees.',
      'Taking the longest term — The payment feels light, but the total interest grows.',
    ],
    tips: [
      'Look for lenders that show **no origination fee**, then compare against a fee loan on APR.',
      'See the details of fee costs in the {{apr-calculator}}.',
      'Consolidating cards? Run the {{debt-consolidation-calculator}}.',
    ],
    faq: [
      ['What credit score do I need for a personal loan?', 'Requirements vary by lender. Better scores get lower rates, and some lenders work with fair credit at higher cost. Check the rate before you accept.'],
      ['Can I repay a personal loan early?', 'Most lenders allow it, and some charge a prepayment fee. Check your contract.'],
    ],
  },
  'repayment-calculator': {
    h: 'Repayment Calculator: Get Debt-Free on a Deadline',
    lede: 'Instead of asking what a loan will cost, ask what it takes to be done by a date. This calculator works backward from your target and tells you the monthly amount needed, and what an extra $50 would change.',
    kw: 'repayment calculator, how much to pay each month to pay off debt, debt free by date calculator, pay off loan faster',
    use: [
      'Setting a debt-free date — Pick three years, and see what monthly amount gets you there.',
      'Testing small extras — See how a modest amount per month shortens the timeline and cuts interest.',
      'Checking if a goal is realistic — If the required payment does not fit your budget, adjust the date.',
    ],
    read: 'To clear $18,000 at 11% in 3 years, you need $589.30 a month and pay $3,214.69 in interest. Adding just $50 a month ends the debt in 2 years and 9 months and saves $298.51 of interest.',
    mist: [
      'Choosing a date that ignores your budget — A deadline you cannot meet is just stress. Start with a payment you can sustain.',
      'Forgetting rate changes — Variable rates can raise the required payment. Re-run the numbers.',
      'Treating extras as optional forever — Small, consistent extras beat large, rare ones.',
    ],
    tips: [
      'Round your payment **up** to the next ten or fifty dollars. It is painless and speeds things up.',
      'Several debts? Use the {{debt-payoff-calculator}} for the whole picture.',
      'Check where your money goes with the {{budget-calculator}}.',
    ],
    faq: [
      ['How do I pay off a loan faster?', 'Pay more than the minimum, make extra payments toward principal, or move to a shorter term if you can refinance at a good rate.'],
      ['Do small extra payments really matter?', 'Yes. Because interest is charged on the balance, even small extras reduce it sooner and cut the total interest.'],
    ],
  },
  'student-loan-calculator': {
    h: 'Student Loan Calculator: Payment and Payoff Plan',
    lede: 'Student debt has a quirk most calculators miss: interest can pile up before you make your first payment. This one adds the grace period and shows how extra payments change the finish line.',
    kw: 'student loan calculator, student loan payment calculator, student loan payoff with extra payments, grace period interest',
    wiki: 'Student_loan',
    use: [
      'Before you take the loan — See what a given balance will cost per month after graduation.',
      'During the grace period — Learn how much interest builds up before repayment starts.',
      'Paying faster — Add a small monthly extra and see the years you take off.',
    ],
    read: 'A $35,000 balance at 6.5% with a 6-month grace period grows by $1,137.50 before repayment begins. The payment over 10 years is $410.33, with $14,240.08 of total interest. Paying a little extra each month would shorten that.',
    mist: [
      'Ignoring grace-period interest — On some loans, interest accrues and is added to the balance. That makes the starting point bigger.',
      'Mixing up federal and private rules — Federal loans have repayment plans and protections that private loans may not. Check which you have.',
      'Skipping extras when you can pay — Paying interest while in school or in grace can keep the balance down.',
    ],
    tips: [
      'Pay the **interest as it builds** if you can. It stops the balance from growing.',
      'See how your payment fits your income with the {{debt-to-income-ratio-calculator}}.',
      'Estimate costs ahead with the {{college-cost-calculator}}.',
    ],
    faq: [
      ['Does interest build up while I am in school?', 'On many loans, yes. Some federal loans are subsidized and the government pays the interest during certain periods, but unsubsidized and private loans usually accrue interest.'],
      ['Should I make extra student loan payments?', 'If you have no higher-rate debt and a cushion in savings, extra payments reduce interest. Check that extras go to principal.'],
    ],
  },
};
