export default {
  'budget-calculator': {
    h: 'Budget Calculator: The 50/30/20 Rule Applied to Your Money',
    lede: 'A budget is not a punishment, it is a plan for where every dollar goes before it disappears. This calculator takes your real numbers, checks them against the 50/30/20 rule and shows what is left at the end of the month.',
    kw: 'budget calculator, 50/30/20 budget calculator, monthly budget planner, how to make a budget',
    wiki: 'Budget',
    use: [
      'Starting from zero — List what you spend and see the picture in one view.',
      'Finding leaks — Compare needs, wants and savings with the 50/30/20 targets.',
      'Planning after a change — New job, new rent or a baby: rebuild the budget in minutes.',
    ],
    read: 'On $4,500 of take-home pay, $2,750 goes to needs (61% against a 50% target), $650 to wants (14%) and $700 to savings and debt (16%). That leaves $400 a month unassigned and a savings rate of 8.9%. The squeeze is in needs, so housing is the first place to look.',
    mist: [
      'Forgetting irregular costs — Annual fees, gifts and repairs need a monthly slice.',
      'Using gross pay — Budget from take-home pay, after tax.',
      'Leaving savings for last — Treat savings like a bill you pay first.',
    ],
    tips: [
      'Assign every dollar a job so that the **leftover is zero**, or goes to a goal.',
      'Check housing with the {{rent-calculator}}.',
      'Turn savings into a plan with the {{savings-calculator}}.',
    ],
    faq: [
      ['What is the 50/30/20 rule?', 'A guideline that puts 50 percent of take-home pay toward needs, 30 percent toward wants and 20 percent toward savings and debt repayment.'],
      ['What if my needs are over 50 percent?', 'That is common in high-cost areas. Adjust the split, protect savings first and look for the largest needs to reduce, such as housing or transport.'],
    ],
  },
  'commission-calculator': {
    h: 'Commission Calculator: Flat or Tiered, Know Your Pay',
    lede: 'Commission pay looks simple until quotas, accelerators and base pay enter the picture. This calculator handles a tiered plan and tells you how much you need to sell to hit your income goal.',
    kw: 'commission calculator, tiered commission calculator, sales commission, how to calculate commission',
    wiki: 'Commission_(remuneration)',
    use: [
      'Sales reps — See earnings for a month, or for a target.',
      'Managers — Test how a quota and accelerator change payouts.',
      'Negotiating a plan — Compare two commission structures on the same sales.',
    ],
    read: 'On $120,000 of sales with a 5% rate, an $100,000 quota and 8% above quota, commission is $6,600: $5,000 on the first tier and $1,600 above it. With $2,000 base pay the total is $8,600, an effective rate of 5.50%. To reach $10,000 in total pay you would need $137,500 of sales.',
    mist: [
      'Ignoring clawbacks — Some plans take back commission on cancelled deals.',
      'Forgetting taxes — Commission is taxable income, and withholding may differ.',
      'Chasing sales over margin — A lower-margin deal can pay less than it looks.',
    ],
    tips: [
      'Work backward from a **target income** to see the sales you need.',
      'Turn pay into a yearly picture with the {{salary-calculator}}.',
      'See what you keep in the {{take-home-paycheck-calculator}}.',
    ],
    faq: [
      ['How is commission calculated?', 'Commission is usually a percentage of sales. Tiered plans change the percentage above a quota or threshold.'],
      ['What is an accelerator?', 'A higher commission rate paid on sales above a quota or target.'],
    ],
  },
  'estate-tax-calculator': {
    h: 'Estate Tax Calculator: Will Your Estate Owe Federal Tax?',
    lede: 'For most families the federal estate tax never comes up, because the exemption is very high. For large estates it can mean a seven-figure bill. This calculator shows where you stand using 2026 figures.',
    kw: 'estate tax calculator 2026, federal estate tax exemption, how much is estate tax, inheritance tax calculator',
    wiki: 'Estate_tax_in_the_United_States',
    use: [
      'Estate planning — See whether your estate is above the exemption.',
      'Using a spouse\'s unused exemption — Enter it to see the effect of portability.',
      'Testing gifts and charity — Lifetime gifts and charitable bequests change the taxable amount.',
    ],
    read: 'An $18,000,000 estate with $300,000 of debts and funeral costs has a taxable estate of $17,700,000. With a $15,000,000 exemption, $2,700,000 is over the limit and taxed at 40%, so the estimated federal tax is $1,080,000, leaving $16,620,000 for heirs.',
    mist: [
      'Confusing federal and state tax — Some states have their own, with lower thresholds.',
      'Forgetting lifetime gifts — Large taxable gifts reduce the exemption left at death.',
      'Skipping professional advice — Large estates need a lawyer and a tax professional.',
    ],
    tips: [
      'Married? Look at **portability** of a spouse\'s unused exemption.',
      'Check income tax in the {{income-tax-calculator}}.',
      'See the lifetime picture with the {{retirement-calculator}}.',
    ],
    faq: [
      ['What is the federal estate tax exemption for 2026?', 'The 2026 figure used by this calculator is $15 million per person. It may change with new law, so confirm the current rule.'],
      ['Who pays estate tax?', 'The estate pays it before assets pass to heirs, and only the part above the exemption is taxed.'],
    ],
  },
  'income-tax-calculator': {
    h: 'Income Tax Calculator: Estimate Your 2026 Federal Tax',
    lede: 'Your tax bracket is not your tax rate. Only the income inside each bracket is taxed at that bracket\'s rate. This calculator shows your tax, your effective rate and your marginal rate for 2026.',
    kw: 'income tax calculator 2026, federal income tax estimator, tax bracket calculator, effective tax rate vs marginal',
    wiki: 'Income_tax_in_the_United_States',
    use: [
      'Planning your year — Estimate the tax on a salary or a raise.',
      'Testing deductions — See what pre-tax contributions save.',
      'Understanding brackets — See the difference between marginal and effective rate.',
    ],
    read: 'A single filer with $85,000 gross income and $6,000 of pre-tax deductions has taxable income of $62,900 after the $16,100 standard deduction. Federal tax is $8,550, an effective rate of 10.1% even though the marginal bracket is 22%. After federal tax, about $76,450 remains, or $6,371 a month.',
    mist: [
      'Thinking a raise lowers take-home pay — Only the extra income is taxed at the higher rate.',
      'Forgetting state and payroll tax — This is federal income tax only.',
      'Ignoring credits — Credits cut tax dollar for dollar. Add them.',
    ],
    tips: [
      'Look at your **effective rate**, not just your bracket.',
      'Convert to a paycheck with the {{take-home-paycheck-calculator}}.',
      'Married? See the {{marriage-tax-calculator}}.',
    ],
    faq: [
      ['What is the difference between marginal and effective tax rate?', 'The marginal rate applies to your last dollar of income. The effective rate is your total tax divided by total income, so it is lower.'],
      ['Does this include state tax?', 'No. It estimates US federal income tax only. State and local taxes vary.'],
    ],
  },
  'marriage-tax-calculator': {
    h: 'Marriage Tax Calculator: Penalty or Bonus?',
    lede: 'Does getting married change your tax bill? Sometimes it saves money, sometimes it costs more. The answer depends on how different your two incomes are, and you can check it in seconds.',
    kw: 'marriage tax calculator, marriage penalty or bonus, married filing jointly vs single, tax bracket married',
    wiki: 'Marriage_penalty',
    use: [
      'Planning a wedding date — See whether you would pay more or less together.',
      'Comparing two incomes — Large income gaps tend to bring a bonus.',
      'Seeing each partner\'s share — Check what each of you would pay as a single filer.',
    ],
    read: 'With $120,000 and $40,000 of taxable income, filing separately as singles costs $20,190 ($17,570 and $2,620). Filing jointly costs $17,540, so there is a marriage bonus of $2,650. When incomes are close and high, the effect can reverse into a penalty.',
    mist: [
      'Assuming marriage always costs more — Many couples get a bonus.',
      'Forgetting other effects — Credits, deductions and state tax can change the result.',
      'Ignoring filing separately — It has its own rules and is rarely cheaper.',
    ],
    tips: [
      'The **bigger the income gap**, the more likely a bonus.',
      'Estimate your own tax first with the {{income-tax-calculator}}.',
      'See take-home pay with the {{take-home-paycheck-calculator}}.',
    ],
    faq: [
      ['What is the marriage penalty?', 'When a married couple filing jointly pays more tax than they would as two single filers, which can happen with two high, similar incomes.'],
      ['What is the marriage bonus?', 'When a couple pays less filing jointly, typically if one partner earns much more than the other.'],
    ],
  },
  'take-home-paycheck-calculator': {
    h: 'Take-Home Paycheck Calculator: What Lands in Your Account',
    lede: 'Your salary is the headline. Your paycheck is the reality. Federal tax, Social Security, Medicare, state tax, a 401(k) and health insurance all come out first, and this calculator shows each slice.',
    kw: 'take home pay calculator, paycheck calculator, salary after tax, net pay calculator',
    wiki: 'Payroll_tax',
    use: [
      'Evaluating a job offer — Turn a salary into a real paycheck.',
      'Choosing 401(k) contributions — See how much a contribution lowers take-home pay.',
      'Budgeting — Plan with net pay, not gross.',
    ],
    read: 'A $75,000 salary paid every two weeks, with a 5% 401(k), $2,400 a year of health insurance and 4% state tax, nets $2,085.58 per paycheck, or $4,519 a month and $54,225 a year. A paycheck of $2,884.62 gross loses $242.96 to federal tax, $173.12 to Social Security, $40.49 to Medicare and $105.92 to state tax.',
    mist: [
      'Budgeting from gross pay — Plan with net.',
      'Forgetting benefit costs — Health insurance reduces take-home pay.',
      'Assuming state tax is the same — It varies, and some states have none.',
    ],
    tips: [
      'A 401(k) contribution **lowers tax**, so take-home drops less than the contribution.',
      'Check the tax side with the {{income-tax-calculator}}.',
      'Turn net pay into a plan with the {{budget-calculator}}.',
    ],
    faq: [
      ['Why is my paycheck smaller than expected?', 'Taxes and deductions come out before you are paid, including federal and state tax, Social Security, Medicare and benefits.'],
      ['Does a 401(k) contribution reduce my taxes?', 'Traditional 401(k) contributions are pre-tax, so they lower taxable income now. Roth contributions do not.'],
    ],
  },
  'salary-calculator': {
    h: 'Salary Calculator: Hourly to Yearly and Back Again',
    lede: 'Is $25 an hour a good salary? Convert any pay rate to hourly, weekly, monthly and yearly figures in one go, with your real hours and weeks worked.',
    kw: 'salary calculator, hourly to salary calculator, annual salary from hourly, pay conversion',
    use: [
      'Comparing job offers — Offers come in different forms. Put them on the same basis.',
      'Moving from hourly to salaried — See what a salary means per hour.',
      'Adjusting for unpaid time — Include unpaid holidays and leave for a realistic figure.',
    ],
    read: '$25 an hour at 40 hours a week for 52 weeks is $52,000 a year, $4,333.33 a month, $1,000 a week and 2,080 hours a year. Take unpaid weeks off and the yearly figure drops, which is why the weeks field matters.',
    mist: [
      'Ignoring unpaid time — A job with unpaid holidays pays less per year than it seems.',
      'Forgetting overtime — Hours above the standard may pay more.',
      'Comparing gross to net — Check take-home pay too.',
    ],
    tips: [
      'To compare offers fairly, convert them all to an **hourly rate**.',
      'See what you keep with the {{take-home-paycheck-calculator}}.',
      'Add sales pay with the {{commission-calculator}}.',
    ],
    faq: [
      ['How do I convert hourly pay to annual salary?', 'Multiply the hourly rate by hours per week and by weeks per year. For a full-time year, that is 2,080 hours.'],
      ['How many working hours are in a year?', 'A full-time year has about 2,080 hours, at 40 hours a week for 52 weeks.'],
    ],
  },
  'sales-tax-calculator': {
    h: 'Sales Tax Calculator: Add It or Take It Out',
    lede: 'The price on the shelf is not the price at the register. This calculator adds sales tax to a price, or works backward from a total to find the price before tax, in either direction.',
    kw: 'sales tax calculator, reverse sales tax calculator, add sales tax, sales tax rate',
    wiki: 'Sales_tax',
    use: [
      'Shopping — Know the real total before you reach the checkout.',
      'Business pricing — Work out the tax on an invoice or receipt.',
      'Reverse calculation — Find the pre-tax price from a total.',
    ],
    read: 'A $100 price with an 8.25% sales tax adds $8.25 for a total of $108.25. Run it in reverse and $108.25 returns to $100.00 before tax. Note that taking 8.25% off $108.25 gives the wrong answer, because the rate applies to the original price.',
    mist: [
      'Subtracting the rate from the total — Divide by 1 plus the rate instead.',
      'Using the wrong rate — Rates differ by state, city and product type.',
      'Forgetting exemptions — Some goods, like groceries, may be exempt.',
    ],
    tips: [
      'To remove tax, **divide by 1.0825** (or 1 plus your rate).',
      'Stack discounts first with the {{discount-calculator}}.',
      'Outside the US? Use the {{vat-calculator}}.',
    ],
    faq: [
      ['How do I calculate sales tax?', 'Multiply the price by the tax rate as a decimal and add the result to the price.'],
      ['How do I remove sales tax from a total?', 'Divide the total by one plus the tax rate as a decimal. For 8.25 percent, divide by 1.0825.'],
    ],
  },
  'vat-calculator': {
    h: 'VAT Calculator: Add or Remove VAT or GST',
    lede: 'Prices abroad usually include VAT, prices for businesses often do not. This calculator adds or removes VAT or GST at any rate, so you can see the net, the tax and the gross at a glance.',
    kw: 'VAT calculator, add VAT, remove VAT, GST calculator, UK VAT 20%',
    wiki: 'Value-added_tax',
    use: [
      'Invoicing — Show net, VAT and gross on a bill.',
      'Reading a receipt — Find how much of the price is tax.',
      'Pricing for export or import — Check price with and without tax.',
    ],
    read: 'Adding UK 20% VAT to a $1,000 net price gives $1,200, with $200 of VAT. VAT is 16.67% of the gross price, not 20%, which catches many people out when they work backward. To remove VAT from $1,200, divide by 1.2.',
    mist: [
      'Taking 20% off the gross — The VAT share of the gross price is smaller than the rate.',
      'Using the wrong rate — Standard, reduced and zero rates exist.',
      'Forgetting registration rules — VAT applies to registered businesses above thresholds.',
    ],
    tips: [
      'To get net from gross, **divide by 1 plus the rate**.',
      'Compare with US-style tax in the {{sales-tax-calculator}}.',
      'Work out margin after tax with the {{margin-calculator}}.',
    ],
    faq: [
      ['What is the difference between VAT and sales tax?', 'VAT is charged at each stage of production and refunded to businesses on inputs. Sales tax is charged once at the final sale.'],
      ['How do I calculate VAT backward?', 'Divide the gross price by one plus the VAT rate to get the net price. The difference is the VAT.'],
    ],
  },
  'depreciation-calculator': {
    h: 'Depreciation Calculator: Straight-Line, Declining and SYD',
    lede: 'A machine bought for $50,000 does not lose its value evenly in the eyes of the accountant. The depreciation method you choose decides when the cost hits your books, and this calculator compares them.',
    kw: 'depreciation calculator, straight line depreciation, declining balance depreciation, sum of years digits',
    wiki: 'Depreciation',
    use: [
      'Bookkeeping — Spread the cost of an asset over its useful life.',
      'Comparing methods — See how declining balance front-loads the cost.',
      'Estimating resale value — Book value gives a rough idea of what remains.',
    ],
    read: 'An asset costing $50,000 with a $5,000 salvage value and an 8-year life has $45,000 to depreciate. Straight-line gives $5,625 a year, leaving a book value of $44,375 after year 1 and $5,000 at the end. Accelerated methods take more in the early years.',
    mist: [
      'Mixing book and tax depreciation — Tax rules often differ from accounting.',
      'Ignoring salvage value — It is the amount you expect at the end.',
      'Choosing a method by habit — Different methods suit different assets.',
    ],
    tips: [
      'Use **declining balance** for assets that lose value fast, such as vehicles.',
      'Evaluate leasing with the {{lease-calculator}}.',
      'Check returns with the {{roi-calculator}}.',
    ],
    faq: [
      ['What is straight-line depreciation?', 'Equal depreciation each year: (cost − salvage value) ÷ useful life.'],
      ['What is salvage value?', 'The estimated value of an asset at the end of its useful life.'],
    ],
  },
  'discount-calculator': {
    h: 'Discount Calculator: What You Really Pay After Stacked Deals',
    lede: '25% off, then another 10%, then a $5 coupon: how much do you really save? Stacked discounts do not add up the way most people think, and this calculator shows the real price.',
    kw: 'discount calculator, stacked discounts, sale price calculator, coupon calculator, percent off',
    use: [
      'Shopping sales — Compare stacked offers across stores.',
      'Using coupons — See the effect of a dollar-off coupon after a percentage discount.',
      'Adding tax — Include sales tax for the final total.',
    ],
    read: 'A $120 item with 25% off, an extra 10% off and a $5 coupon costs $76.00. The first discount gives $90, the second $81 and the coupon $76. Total savings are $44 or 36.7%, not the 35% you would get by adding the two percentages and not counting the coupon.',
    mist: [
      'Adding percentages — 25% plus 10% is not 35%. The second applies to the reduced price.',
      'Forgetting the order — Discounts before coupons usually save differently than after.',
      'Ignoring tax — Add it to see the final price.',
    ],
    tips: [
      'Apply the **percentage discounts first**, then the fixed coupon, unless the store says otherwise.',
      'Work backward with the {{percent-off-calculator}}.',
      'Add tax with the {{sales-tax-calculator}}.',
    ],
    faq: [
      ['How do I calculate a discount?', 'Multiply the original price by the discount percentage as a decimal and subtract the result from the price.'],
      ['Do stacked discounts add together?', 'Usually not. Each discount applies to the already reduced price, so the total is slightly less than the sum.'],
    ],
  },
  'margin-calculator': {
    h: 'Margin Calculator: Margin vs Markup, Finally Explained',
    lede: 'A 40% margin and a 66.67% markup describe the same price. Mixing them up is the most common pricing mistake in business, and it costs real money. This calculator keeps them straight.',
    kw: 'margin calculator, markup vs margin, gross margin calculator, profit margin formula',
    wiki: 'Profit_margin',
    use: [
      'Pricing a product — Set a price that delivers the margin you need.',
      'Checking a supplier quote — Work out your margin at a given selling price.',
      'Converting margin and markup — Switch between the two quickly.',
    ],
    read: 'A product costing $60 and sold for $100 earns $40 of gross profit. That is a 40.00% margin (profit as a share of price) but a 66.67% markup (profit as a share of cost). The two numbers describe the same sale from different angles.',
    mist: [
      'Using markup as margin — A 50% markup is a 33% margin, not 50%.',
      'Ignoring other costs — Gross margin does not include overheads.',
      'Pricing off cost alone — Customers and competitors decide the price too.',
    ],
    tips: [
      'To get a margin of M, set price = **cost ÷ (1 − M)**.',
      'Include VAT with the {{vat-calculator}}.',
      'See the effect of sales with the {{discount-calculator}}.',
    ],
    faq: [
      ['What is the difference between margin and markup?', 'Margin is profit divided by selling price. Markup is profit divided by cost. Markup is always the larger number.'],
      ['What is a good profit margin?', 'It varies by industry. Retail often runs lower and software higher. Compare with others in your sector.'],
    ],
  },
  'percent-off-calculator': {
    h: 'Percent Off Calculator: Sale Price, Original Price or Discount',
    lede: 'Three numbers are linked: the original price, the percent off and the sale price. Know any two and this calculator finds the third, which is handy when the tag only shows one.',
    kw: 'percent off calculator, sale price calculator, find original price, percentage discount',
    use: [
      'Standing in a shop — Work out the sale price from the tag.',
      'Finding the original price — Know the sale price and the discount? Go backward.',
      'Finding the discount — Compare two prices to see the percent off.',
    ],
    read: 'An $80 item at 25% off sells for $60, so you save $20. Going the other way, a $60 sale price after 25% off came from an $80 original, found by dividing by 0.75, not by adding 25% back.',
    mist: [
      'Adding the percentage back — To undo 25% off, divide by 0.75.',
      'Comparing percent off with dollars off — A bigger percentage on a cheap item can save less.',
      'Forgetting the base — Percentages depend on what they apply to.',
    ],
    tips: [
      'To find the sale price, **multiply by (1 − percent off)**.',
      'Stacked deals? Use the {{discount-calculator}}.',
      'Add tax with the {{sales-tax-calculator}}.',
    ],
    faq: [
      ['How do I calculate percent off?', 'Multiply the original price by the percent off as a decimal to get the savings, then subtract it from the price.'],
      ['How do I find the original price?', 'Divide the sale price by one minus the discount rate as a decimal.'],
    ],
  },
};
