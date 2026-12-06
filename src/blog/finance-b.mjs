export default {
  'house-affordability-calculator': {
    h: 'House Affordability Calculator: How Much Home Can You Afford?',
    lede: 'The price a bank approves and the price you can live with are not always the same number. This calculator starts from your income, debts and down payment, then works out a home price that fits both the lender\'s rules and a sane monthly budget.',
    kw: 'how much house can I afford, home affordability calculator, 28/36 rule, mortgage affordability by income',
    wiki: 'Mortgage_loan',
    use: [
      'Before browsing listings — Set a ceiling first. It saves you from falling for homes you cannot buy.',
      'After a raise or a paid-off car — See how a change in income or debt moves your budget in a few seconds.',
      'Planning your down payment — A bigger down payment raises the price you can reach. Test a few amounts.',
    ],
    read: 'With a $90,000 income, $400 of monthly debt and $60,000 down, the estimate is a home of about $325,291, a loan of $265,291. The limit comes from the housing ratio, a $2,100 monthly housing budget, not from your total debt. That is common when other debts are small.',
    mist: [
      'Treating the lender\'s maximum as your budget — A bank may approve more than feels comfortable. Decide your own limit.',
      'Forgetting the costs after closing — Taxes, insurance, repairs and utilities all grow with the house size.',
      'Ignoring the down payment limit — Under 20% down usually adds mortgage insurance. Factor it in.',
    ],
    tips: [
      'Keep housing near **28 percent of gross income** and total debts near 36 percent as a starting guide.',
      'Run a specific price through the {{mortgage-calculator}} for the full monthly cost.',
      'Check how much to save with the {{down-payment-calculator}}.',
      'Your ratio matters too: see the {{debt-to-income-ratio-calculator}}.',
    ],
    faq: [
      ['What is the 28/36 rule?', 'It is a guideline that says housing costs should stay under about 28 percent of gross income, and total debt payments under about 36 percent. Lenders use their own limits, but this is a common starting point.'],
      ['How much house can I afford on a $90,000 salary?', 'It depends on your down payment, debts, interest rate and local taxes. In the example above it comes to roughly $325,000. Change the inputs to see your own number.'],
    ],
  },
  'mortgage-amortization-calculator': {
    h: 'Mortgage Amortization Calculator: Your Full Payment Schedule',
    lede: 'Your mortgage payment never changes, but what it is made of does. Month after month, the share that pays down your loan grows while the share that goes to the bank shrinks. This is the schedule that shows it.',
    kw: 'mortgage amortization schedule, mortgage amortization with extra payments, principal vs interest mortgage, amortization table 30 year',
    wiki: 'Amortization_calculator',
    use: [
      'Seeing your equity grow — Find the month you cross certain balances, like 80% of the home value.',
      'Testing extra payments — Add a monthly extra and watch the schedule shrink.',
      'Understanding the long game — See just how long it takes for principal to overtake interest.',
    ],
    read: 'On a $320,000 loan at 6.5% for 30 years the payment is $2,022.62, and the interest over the life of the loan is $408,142.36. That is 56.1% of everything you pay. The first payments are mostly interest, which is why a little extra early makes a large difference.',
    mist: [
      'Expecting equity to build evenly — It builds slowly at first and faster later. Early sale means little principal paid.',
      'Forgetting that taxes and insurance are separate — This schedule covers principal and interest. Add escrow items on top.',
      'Not tagging extra payments — Tell your servicer the extra goes to principal.',
    ],
    tips: [
      'Look for the **crossover month** where principal first exceeds interest. It is later than most people guess.',
      'For taxes, insurance and PMI in one view, use the {{mortgage-calculator}}.',
      'See what extras save with the {{mortgage-payoff-calculator}}.',
    ],
    faq: [
      ['What is a mortgage amortization schedule?', 'A table of every payment over the loan term, showing how much goes to interest, how much to principal and what balance remains.'],
      ['Why do early payments go mostly to interest?', 'Interest is charged on the outstanding balance, which is highest at the start. As the balance falls, interest falls and principal rises.'],
    ],
  },
  'down-payment-calculator': {
    h: 'Down Payment Calculator: How Much to Save and How Long',
    lede: 'Twenty percent down is the famous number, but it is not a rule. This calculator shows what you need, how long it will take to save and whether you will pay mortgage insurance, so your target feels like a plan.',
    kw: 'down payment calculator, how much down payment do I need, how long to save for a house, 20 percent down payment',
    use: [
      'Setting a savings goal — Pick a price and a percentage and get a number you can work toward.',
      'Estimating the timeline — Enter what you have saved and what you add each month. See the month you reach the goal.',
      'Weighing a smaller down payment — See the loan size and whether PMI is likely.',
    ],
    read: 'For a $350,000 home with 20% down you need $70,000. With $15,000 saved and $1,000 added each month at 4% interest, you reach it in 4 years and 1 month. Because you are at 20%, PMI is not likely, and the loan would be $280,000.',
    mist: [
      'Forgetting closing costs — They are on top of the down payment and often run a few percent of the price.',
      'Draining your emergency fund — A bigger down payment does not help if one repair sinks you.',
      'Assuming 20% is required — Many loans accept less. The trade is higher monthly cost and often PMI.',
    ],
    tips: [
      'Put the savings in a **high-yield account** so it earns while you wait. See how it grows with the {{savings-calculator}}.',
      'Find the price you can afford with the {{house-affordability-calculator}}.',
      'For programs with low down payments, try the {{fha-loan-calculator}}.',
    ],
    faq: [
      ['How much down payment do I need for a house?', 'It depends on the loan. Conventional loans can go as low as 3 to 5 percent, FHA loans 3.5 percent, and VA loans can be zero. A 20 percent down payment avoids PMI on conventional loans.'],
      ['Is it better to put 20% down?', 'It avoids PMI and lowers your payment, but it can drain savings. The best amount balances a lower payment against keeping a cash cushion.'],
    ],
  },
  'mortgage-payoff-calculator': {
    h: 'Mortgage Payoff Calculator: Extra Payments That Save Years',
    lede: 'An extra $200 a month can feel small. On a mortgage it can take almost six years off the loan and save tens of thousands in interest. This calculator shows the exact effect for your balance.',
    kw: 'mortgage payoff calculator, extra mortgage payments calculator, pay off mortgage early, biweekly mortgage payments',
    wiki: 'Mortgage_loan',
    use: [
      'Deciding whether to pay extra — See the savings before you commit the money.',
      'Using a bonus or tax refund — Add a one-time payment and see the effect.',
      'Planning to retire debt-free — Find the date your home will be paid for at different pace.',
    ],
    read: 'With $280,000 left at 6.5% and 27 years to go, an extra $200 a month saves $79,679.69 in interest and cuts 5 years and 10 months off the loan, so you pay it off in 21 years and 2 months. The original plan would cost $314,719.47 in interest, the new one $235,039.79.',
    mist: [
      'Skipping the emergency fund — Money sent to the mortgage is hard to get back. Keep a cash buffer first.',
      'Ignoring higher-rate debt — Paying a 22% card is better than prepaying a 6.5% mortgage.',
      'Not saying "principal only" — Check that the extra reduces the balance, not the next payment.',
    ],
    tips: [
      'Even an **extra payment once a year** helps. Try it on the calculator.',
      'See the whole picture on the {{mortgage-amortization-calculator}}.',
      'Rates dropped? Compare with a {{refinance-calculator|refinance}} instead.',
    ],
    faq: [
      ['Is it smart to pay off a mortgage early?', 'It depends on your rate, other debts and goals. Prepaying earns a guaranteed return equal to your mortgage rate, but it ties money up in the house. Many people do both: save and pay a little extra.'],
      ['Does a prepayment penalty apply?', 'Some loans have one, especially in the first years. Check your loan documents or ask your servicer.'],
    ],
  },
  'canadian-mortgage-calculator': {
    h: 'Canadian Mortgage Calculator: CMHC and Semi-Annual Interest',
    lede: 'Canadian mortgages do things US ones do not: rates compound semi-annually and a CMHC premium is added when you put less than 20% down. A calculator built for those rules gives a very different answer from a generic one.',
    kw: 'canadian mortgage calculator, CMHC insurance calculator, mortgage payment Canada, semi-annual compounding mortgage',
    use: [
      'Buying in Canada — Get a payment that reflects Canadian compounding and the CMHC premium.',
      'Comparing payment frequencies — Monthly, bi-weekly and accelerated options change the total.',
      'Checking insured mortgage costs — See the premium added to the loan when you put less than 20% down.',
    ],
    read: 'On a $700,000 home with $70,000 down at 4.79% over 25 years, the base mortgage is $630,000. The CMHC premium of $19,530 is added to make $649,530, and the monthly payment is $3,700.43. Total interest comes to $460,598.',
    mist: [
      'Using a US calculator — Canadian fixed mortgages compound semi-annually, so the payment differs slightly.',
      'Forgetting the premium — CMHC is added to the loan and accrues interest.',
      'Ignoring renewal — Terms are often 5 years, so your rate resets long before the amortization ends.',
    ],
    tips: [
      'Pick **accelerated bi-weekly** if you can. It makes the equivalent of an extra monthly payment a year.',
      'Compare with a US-style view in the {{mortgage-calculator}}.',
      'Planning to save? Use the {{down-payment-calculator}}.',
    ],
    faq: [
      ['Why is CMHC insurance required?', 'In Canada, if your down payment is under 20 percent, mortgage default insurance is mandatory. The premium is usually added to the mortgage.'],
      ['What is the difference between term and amortization?', 'Amortization is the total time to pay off the loan, often 25 years. The term is the length of your current rate contract, often 5 years, after which you renew.'],
    ],
  },
  'fha-loan-calculator': {
    h: 'FHA Loan Calculator: Payment With Mortgage Insurance',
    lede: 'FHA loans let you buy with as little as 3.5% down, which is a lifeline for many first-time buyers. The trade is mortgage insurance, charged upfront and every month. This calculator adds it all up.',
    kw: 'FHA loan calculator, FHA mortgage insurance premium, FHA monthly payment, FHA 3.5 percent down',
    use: [
      'First-time buyers — See the true monthly cost with only 3.5% down.',
      'Comparing FHA and conventional — Put both side by side to compare monthly cost and total cost.',
      'Understanding MIP — See the upfront premium rolled into the loan and the monthly charge.',
    ],
    read: 'On a $300,000 home with 3.5% down at 6.25%, the base loan is $289,500. The upfront MIP of $5,066.25 is added for a total loan of $294,566.25. The monthly payment is $2,338.05, including $132.69 of MIP, which lasts for the life of the loan in this setup.',
    mist: [
      'Ignoring MIP duration — With a low down payment, MIP can stay for the life of the loan. Plan for a refinance later.',
      'Forgetting the upfront premium — It is added to the loan, so the balance starts higher than the price minus down payment.',
      'Not comparing with conventional — With a good credit score, a conventional loan with PMI may cost less.',
    ],
    tips: [
      'Put **10 percent or more down** and the MIP rules can be shorter. Compare the options.',
      'Compare with a conventional loan in the {{mortgage-calculator}}.',
      'Veteran? See the {{va-mortgage-calculator}}.',
    ],
    faq: [
      ['What credit score do I need for an FHA loan?', 'FHA guidelines allow lower credit scores than many conventional loans, but lenders can set higher minimums. A higher score can bring a better rate.'],
      ['Can I get rid of FHA mortgage insurance?', 'In many cases, with a down payment under 10 percent, MIP stays for the loan\'s life, and refinancing into a conventional loan is a common way out once you have enough equity.'],
    ],
  },
  'home-equity-loan-calculator': {
    h: 'Home Equity Loan Calculator: How Much Can You Borrow?',
    lede: 'Equity is the part of your home you own outright. A home equity loan lets you borrow against it as a lump sum with a fixed payment. This tool shows how much you could borrow and what it would cost.',
    kw: 'home equity loan calculator, how much equity can I borrow, second mortgage calculator, combined loan to value',
    use: [
      'Funding a renovation — See the payment on a fixed-rate loan before you start.',
      'Checking your borrowing limit — Lenders limit the combined loan-to-value. See your maximum.',
      'Comparing with other options — A personal loan or a HELOC may suit better.',
    ],
    read: 'A home worth $450,000 with a $260,000 mortgage has $190,000 of equity. At an 85% combined loan-to-value, you could borrow up to $122,500. Borrowing $50,000 at 8.25% over 15 years costs $485.07 a month and $37,312.63 in interest, leaving a combined LTV of 68.9%.',
    mist: [
      'Forgetting your home is the collateral — If you cannot pay, the lender can foreclose. Borrow only what you can repay.',
      'Borrowing for things that lose value — Using equity for a vacation or a car turns a long-term asset into a short-term expense.',
      'Ignoring closing costs — Fees reduce what you receive. Ask for a full quote.',
    ],
    tips: [
      'Use the loan for things that **add value or save money**, like repairs or consolidating high-rate debt.',
      'Prefer a flexible credit line? See the {{heloc-calculator}}.',
      'Compare with a cash-out option in the {{refinance-calculator}}.',
    ],
    faq: [
      ['What is the difference between a home equity loan and a HELOC?', 'A home equity loan gives a lump sum with a fixed rate and payment. A HELOC is a revolving credit line with a variable rate that you draw on as needed.'],
      ['How much can I borrow against my home?', 'Lenders usually allow combined borrowing up to about 80 to 85 percent of the home\'s value, minus what you owe on the mortgage.'],
    ],
  },
  'heloc-calculator': {
    h: 'HELOC Calculator: Interest-Only Payments and the Repayment Jump',
    lede: 'A home equity line of credit looks cheap at first: you only pay interest during the draw period. Then the repayment phase starts and the payment jumps. This calculator shows both phases so there are no surprises.',
    kw: 'HELOC calculator, home equity line of credit payment, interest only HELOC, HELOC draw period repayment',
    use: [
      'Planning a project over time — A line of credit lets you draw as bills arrive.',
      'Seeing the payment shock — Compare the interest-only payment with the repayment payment.',
      'Checking your credit limit — See how much of your equity you could access.',
    ],
    read: 'Borrowing $40,000 at 8.5% means $283.33 a month during the 10-year draw period, interest only. After that, the payment becomes $347.13 for 20 years. Total interest is $77,311.03 and the total cost is $117,311.03. The estimated credit limit on this home is $122,500.',
    mist: [
      'Paying only interest forever — During the draw, you owe the same balance at the end. Add principal when you can.',
      'Missing the variable rate — Most HELOCs have variable rates. Test a higher rate.',
      'Not planning for the repayment jump — The payment rises when principal is added. Budget for it.',
    ],
    tips: [
      'Pay a **little principal** during the draw period so the jump is smaller.',
      'For a fixed lump sum, see the {{home-equity-loan-calculator}}.',
      'Test a worst-case rate by raising it a few points.',
    ],
    faq: [
      ['What happens at the end of the HELOC draw period?', 'You can no longer borrow, and you start repaying principal plus interest over the repayment period, so the payment usually rises.'],
      ['Are HELOC rates fixed?', 'Most are variable and move with a benchmark rate. Some lenders offer fixed-rate options on part of the balance.'],
    ],
  },
  'real-estate-calculator': {
    h: 'Real Estate Calculator: Cash to Buy and Net Proceeds',
    lede: 'Buying a home takes more cash than the down payment, and selling leaves you with less than the sale price. This calculator covers both sides, so you can plan the real numbers on closing day.',
    kw: 'real estate calculator, closing costs calculator, how much cash to buy a house, net proceeds from selling a home',
    use: [
      'Buying — Add down payment, closing costs, points and moving costs to see the cash you need.',
      'Selling — Estimate what you walk away with after the mortgage, agent fees and closing costs.',
      'Comparing scenarios — Test a lower price or smaller down payment to see the change.',
    ],
    read: 'A $400,000 home with 20% down needs $80,000 for the down payment, $12,000 of closing costs at 3% and $3,000 for moving, so the cash needed is $95,000, with a $320,000 loan. That is nearly 24% of the price in cash, which surprises many buyers.',
    mist: [
      'Forgetting closing costs — Typically a few percent of the price. They are paid at closing, on top of the down payment.',
      'Skipping moving and setup — Furniture, repairs and moving fees add up fast.',
      'Overestimating sale proceeds — Agent fees, taxes and repairs reduce what you keep.',
    ],
    tips: [
      'Keep a **cash cushion** after closing for repairs.',
      'Once you know the cash, work out the monthly cost with the {{mortgage-calculator}}.',
      'Investing? See the {{rental-property-calculator}}.',
    ],
    faq: [
      ['What are typical closing costs?', 'They often run roughly 2 to 5 percent of the purchase price, including lender fees, title, appraisal and prepaid taxes. They vary by place.'],
      ['How much do I walk away with when I sell?', 'Sale price minus your mortgage payoff, agent commissions, closing costs and any repairs or credits. The calculator estimates it.'],
    ],
  },
  'refinance-calculator': {
    h: 'Refinance Calculator: When Does Refinancing Pay Off?',
    lede: 'A lower rate sounds like a no-brainer until you add closing costs and restart the clock. The question is the break-even point, how many months until you are actually ahead.',
    kw: 'refinance calculator, mortgage refinance break even, should I refinance my mortgage, refinance savings calculator',
    use: [
      'Rates have dropped — See the monthly saving and the break-even month in seconds.',
      'Shortening the term — Compare moving from 30 years to 15.',
      'Weighing closing costs — Pay them upfront or roll them into the loan, and see the effect.',
    ],
    read: 'Refinancing $300,000 from 7.25% to 6% on a new 30-year loan lowers the payment from $2,112.58 to $1,798.65, saving $313.93 a month. With $5,000 of closing costs, you break even in 1 year and 4 months, and lifetime savings are $31,962.00.',
    mist: [
      'Ignoring the new term — Restarting a 30-year clock can cost more in total even with a lower rate.',
      'Not planning to stay — If you will sell before break-even, you lose money.',
      'Forgetting closing costs — They are real cash. Use the break-even to judge.',
    ],
    tips: [
      'If the break-even is **under two or three years** and you plan to stay, refinancing often makes sense.',
      'Keep your original term by also running the {{mortgage-payoff-calculator}}.',
      'Review your current loan on the {{mortgage-amortization-calculator}}.',
    ],
    faq: [
      ['How much lower should the rate be to refinance?', 'There is no fixed number. Compare the monthly savings with closing costs and how long you will stay. The break-even month is the clearest test.'],
      ['Does refinancing hurt my credit?', 'There is a credit check, which can cause a small, temporary dip. Over time, consistent payments matter more.'],
    ],
  },
  'rent-calculator': {
    h: 'Rent Calculator: How Much Rent Can You Afford?',
    lede: 'The old rule says spend 30 percent of your income on rent. It is a good start, but your debts and utilities change the answer. This calculator turns the rule into a number that fits you.',
    kw: 'rent calculator, how much rent can I afford, 30 percent rule rent, rent affordability by income',
    use: [
      'Apartment hunting — Set a ceiling before you tour places.',
      'Splitting with roommates — See what your share should be.',
      'After a raise or a move — Check whether a bigger place fits.',
    ],
    read: 'With $4,500 of gross income, $250 of debt and a 30% target, you can afford $1,200 rent, in a range from $975 to $1,425 at 25% to 35%. Adding $150 of utilities, housing and debt equal 35.6% of income, leaving $2,100 from take-home pay.',
    mist: [
      'Forgetting utilities and renter\'s insurance — They are part of housing cost.',
      'Ignoring your debts — Loans and cards reduce what is left for rent.',
      'Treating 30% as a law — It is a guide. High-cost cities may push higher, and some budgets need lower.',
    ],
    tips: [
      'Use **gross income** for the rule of thumb, but check against take-home too.',
      'See the full budget in the {{budget-calculator}}.',
      'Compare with buying using the {{rent-vs-buy-calculator}}.',
    ],
    faq: [
      ['What is the 30 percent rule for rent?', 'It says rent should be no more than about 30 percent of your gross monthly income. It is a guideline, not a requirement.'],
      ['Do landlords use income multiples?', 'Many require monthly income of about three times the rent. It varies by landlord and place.'],
    ],
  },
  'rental-property-calculator': {
    h: 'Rental Property Calculator: Cash Flow, Cap Rate and Returns',
    lede: 'A rental can look profitable on paper and still lose money every month. The numbers that matter are cash flow, cap rate and cash-on-cash return, and this calculator works them out after vacancy, repairs and management fees.',
    kw: 'rental property calculator, cap rate calculator, cash on cash return, rental cash flow calculator, real estate investment calculator',
    use: [
      'Screening a deal — Test the numbers on a listing before you spend time on it.',
      'Comparing properties — Cap rate and cash-on-cash let you compare two different houses fairly.',
      'Stress testing — Raise the vacancy or lower the rent and see if the deal still works.',
    ],
    read: 'A $300,000 rental with 25% down at 7% and $2,400 rent nets $17,602 a year before the mortgage. After a $1,496.93 monthly payment, cash flow is -$30.08 a month. The cap rate is 5.87%, but cash-on-cash return is -0.43% on $83,000 invested. It looks fine until financing is added.',
    mist: [
      'Using the full rent as income — Vacancy, repairs and management eat a lot. Include them.',
      'Forgetting capital costs — A roof or furnace can wipe out years of profit.',
      'Relying on appreciation — Prices can fall. A deal should work without it.',
    ],
    tips: [
      'Check that the property **cash flows at a higher rate** than today\'s. Rates can change.',
      'Test your financing with the {{mortgage-calculator}}.',
      'Compare returns with the {{roi-calculator}}.',
    ],
    faq: [
      ['What is a good cap rate?', 'There is no single answer. It depends on the market and risk. Higher cap rates often mean higher risk, lower ones are common in strong markets.'],
      ['What is cash-on-cash return?', 'Annual pre-tax cash flow divided by the cash you actually invested, as a percentage. It shows how hard your own money works.'],
    ],
  },
  'rent-vs-buy-calculator': {
    h: 'Rent vs. Buy Calculator: Which Is Really Cheaper?',
    lede: 'Rent is money gone, buying builds equity: that is the myth. In real life, buying costs tax, repairs and a big selling fee, and renting lets you invest the down payment. The answer depends on how long you stay.',
    kw: 'rent vs buy calculator, is it better to rent or buy, buy or rent a house, break even rent vs buy',
    use: [
      'Weighing a first purchase — See whether buying beats renting for your timeline.',
      'Deciding how long to stay — Find the year buying starts to win.',
      'Testing assumptions — Change price growth, rent increases and rates to see how sensitive the answer is.',
    ],
    read: 'For a $400,000 home versus $2,200 monthly rent, staying 8 years makes buying cheaper by $15,305. The net cost of buying is $219,453 and of renting $234,758. Buying becomes cheaper in year 7, so under about 7 years, renting wins in this example.',
    mist: [
      'Ignoring selling costs — Agent fees can be several percent of the price.',
      'Forgetting what the down payment could earn — Cash in a house is not invested elsewhere.',
      'Assuming prices always rise — Use modest growth and test a low case.',
    ],
    tips: [
      'The longer you stay, the better buying looks. **Under five years** it often loses.',
      'Cost the purchase on the {{mortgage-calculator}}.',
      'Check rent affordability with the {{rent-calculator}}.',
    ],
    faq: [
      ['How long should I stay in a home to make buying worth it?', 'Often at least five to seven years, to cover closing and selling costs. The calculator shows the break-even for your numbers.'],
      ['Is buying a home always better than renting?', 'No. It depends on prices, rents, rates, how long you stay and what you do with the money you do not spend on a down payment.'],
    ],
  },
  'uk-mortgage-calculator': {
    h: 'UK Mortgage Calculator: Repayments, Interest-Only and Stamp Duty',
    lede: 'Buying in the UK means a deposit, a mortgage and Stamp Duty, a tax that surprises a lot of buyers. This calculator covers repayment and interest-only options and the SDLT bill together.',
    kw: 'UK mortgage calculator, stamp duty calculator, repayment vs interest only mortgage, first time buyer mortgage UK',
    use: [
      'Buying in England or Northern Ireland — Include Stamp Duty in your cash needs.',
      'Repayment or interest-only — Compare the monthly cost and think about the end of an interest-only loan.',
      'First-time buyer relief — See the effect of the buyer type on your tax.',
    ],
    read: 'On a $300,000 property with a $45,000 deposit at 4.8% over 25 years, the mortgage is $255,000 at 85% loan-to-value. The repayment is $1,461.14 a month, versus $1,020 interest-only. Stamp duty is $5,000, so cash needed is $50,000, and total interest is $183,343.',
    mist: [
      'Forgetting Stamp Duty — It is due at completion, on top of the deposit.',
      'Choosing interest-only without a plan — You still owe the full loan at the end.',
      'Ignoring the deal ending — Many fixed deals last 2 to 5 years, then rates reset.',
    ],
    tips: [
      'A **bigger deposit** lowers your loan-to-value and often your rate.',
      'Compare with a US-style schedule in the {{mortgage-amortization-calculator}}.',
      'Test how fast overpayments help with the {{mortgage-payoff-calculator}}.',
    ],
    faq: [
      ['What is Stamp Duty?', 'It is a tax paid when you buy property in England and Northern Ireland. The amount depends on the price and your buyer type, and some buyers get relief.'],
      ['Should I choose a repayment or interest-only mortgage?', 'Repayment mortgages clear the loan by the end. Interest-only costs less monthly but needs a separate plan to repay the full amount.'],
    ],
  },
  'va-mortgage-calculator': {
    h: 'VA Mortgage Calculator: Zero Down and the Funding Fee',
    lede: 'VA loans let eligible veterans and service members buy with nothing down and no monthly mortgage insurance. The catch is a one-time funding fee. This calculator adds it so you see the true loan.',
    kw: 'VA mortgage calculator, VA loan funding fee, VA home loan payment, zero down mortgage veterans',
    use: [
      'Eligible veterans and service members — See your monthly payment with no down payment.',
      'Comparing VA and FHA — VA has no monthly insurance. See the difference in payment.',
      'Checking funding fee impact — The fee is usually rolled into the loan. See how it changes the balance.',
    ],
    read: 'On a $350,000 home with no down payment, the first-use funding fee of 2.15% is $7,525, making the total loan $357,525. Principal and interest are $2,201.34, and the full payment is $2,638.84. Total interest over 30 years is $434,958.45.',
    mist: [
      'Forgetting the funding fee — It raises the loan balance even with no down payment.',
      'Assuming everyone qualifies — Eligibility depends on service history. Confirm yours.',
      'Skipping a comparison — Some conventional loans with a larger down payment may cost less overall.',
    ],
    tips: [
      'Some veterans are **exempt from the funding fee**, such as those with a service-connected disability rating. Ask your lender.',
      'Compare with {{fha-loan-calculator|an FHA loan}}.',
      'See how your budget fits with the {{house-affordability-calculator}}.',
    ],
    faq: [
      ['Do VA loans require mortgage insurance?', 'No monthly mortgage insurance is required on VA loans, but there is typically a one-time funding fee unless you are exempt.'],
      ['Can I use a VA loan more than once?', 'Yes, in many cases. The funding fee can be higher on later uses with no down payment.'],
    ],
  },
};
