export default {
  'engine-horsepower-calculator': {
    h: 'Engine Horsepower Calculator: Power and Torque From Displacement',
    lede: 'How much power should a 2.0-litre engine make? Displacement, RPM and engine type give a surprisingly good estimate. This calculator uses BMEP to estimate horsepower, torque and specific output.',
    kw: 'engine horsepower calculator, horsepower from displacement, BMEP calculator, torque and power',
    wiki: 'Horsepower',
    use: [
      'Comparing engines — See power per litre for different designs.',
      'Project cars — Estimate output before a build.',
      'Learning — Understand how displacement, speed and pressure make power.',
    ],
    read: 'A 2.0 L engine at 6,000 RPM with a BMEP of 150 psi makes an estimated 138.7 hp (103.4 kW) and 121.4 lb-ft of torque, about 69.3 hp per litre. A turbocharged engine would have a higher BMEP and make more from the same size.',
    mist: [
      'Treating it as a dyno result — This is an estimate from a typical BMEP.',
      'Ignoring engine type — Turbo, naturally aspirated and diesel differ.',
      'Mixing crank and wheel power — Wheels see less after drivetrain loss.',
    ],
    tips: [
      'A higher **BMEP** means more power from the same size.',
      'Convert between torque and power with the {{horsepower-calculator}}.',
      'See running cost with the {{fuel-cost-calculator}}.',
    ],
    faq: [
      ['What is BMEP?', 'Brake mean effective pressure, the average pressure in the cylinders that produces useful work. It lets you compare engines of different sizes.'],
      ['How is horsepower calculated from torque?', 'Horsepower = torque (lb-ft) × RPM ÷ 5,252.'],
    ],
  },
  'fuel-cost-calculator': {
    h: 'Fuel Cost Calculator: What Will Your Road Trip Cost?',
    lede: 'Before the trip, know the bill. Enter the distance, your car\'s fuel economy and the pump price, and get the total, the cost per person and the cost per mile, for gasoline or diesel.',
    kw: 'fuel cost calculator, trip cost calculator, gas cost calculator, road trip budget',
    wiki: 'Fuel_economy_in_automobiles',
    use: [
      'Road trips — Budget fuel for a long drive.',
      'Splitting costs — Divide fuel between passengers.',
      'Comparing cars — Check cost per mile for two vehicles.',
    ],
    read: 'A 300-mile one-way trip at 28 mpg with fuel at $3.50 a gallon uses 10.71 gallons and costs $37.50, about $0.12 per mile or $0.08 per km. That is 482.8 km and 40.56 litres. Share it with three others and it is under $10 each.',
    mist: [
      'Using the sticker mpg — Real mpg drops with speed, load and cold.',
      'Forgetting the return — Switch to round trip.',
      'Ignoring tolls and parking — They are separate.',
    ],
    tips: [
      'Add **10 to 15 percent** to the fuel economy figure if you drive fast or carry a heavy load.',
      'Measure your real mpg with the {{gas-mileage-calculator}}.',
      'Claim business miles with the {{mileage-calculator}}.',
    ],
    faq: [
      ['How do I calculate fuel cost for a trip?', 'Divide the distance by your miles per gallon to get gallons, then multiply by the price per gallon.'],
      ['Is it cheaper to drive or fly?', 'It depends on distance, passengers and tickets. Calculate the fuel cost per person and compare.'],
    ],
  },
  'horsepower-calculator': {
    h: 'Horsepower Calculator: From Torque, Quarter-Mile or Wheel Power',
    lede: 'Horsepower is not measured, it is calculated, and there are several ways to do it. This calculator derives it from torque and RPM, from a quarter-mile time and weight, or from wheel power, and shows kilowatts and metric horsepower too.',
    kw: 'horsepower calculator, torque to horsepower, quarter mile horsepower, hp to kW',
    wiki: 'Horsepower',
    use: [
      'Dyno sheets — Convert torque and RPM to horsepower.',
      'Drag racing — Estimate power from a quarter-mile time.',
      'Comparing units — Convert hp, kW and PS.',
    ],
    read: '300 lb-ft of torque at 5,500 RPM equals 314.2 hp, or 234.3 kW and 318.5 PS (metric horsepower). The formula is hp = torque × RPM ÷ 5,252, which is why torque and horsepower always cross at 5,252 RPM on a dyno chart.',
    mist: [
      'Mixing crank and wheel horsepower — Wheel power is lower after drivetrain loss.',
      'Using the wrong weight — Include the driver for quarter-mile estimates.',
      'Confusing hp and PS — Metric horsepower is slightly different.',
    ],
    tips: [
      'Torque and power cross at **5,252 RPM** on any chart in these units.',
      'Estimate from displacement with the {{engine-horsepower-calculator}}.',
      'Convert speeds with the {{speed-calculator}}.',
    ],
    faq: [
      ['What is the formula for horsepower?', 'Horsepower = torque in lb-ft × RPM ÷ 5,252.'],
      ['How many watts is one horsepower?', 'About 746 watts for mechanical horsepower.'],
    ],
  },
  'mileage-calculator': {
    h: 'Mileage Calculator: IRS Deduction and Reimbursement for 2026',
    lede: 'If you drive for work, medical care or charity, the IRS lets you claim a set amount per mile. This calculator uses the 2026 rates, including the mid-year change, and shows the deduction or reimbursement in dollars.',
    kw: 'mileage calculator, IRS mileage rate 2026, mileage reimbursement, business mileage deduction',
    wiki: 'Standard_mileage_rate',
    by: 'Written by the Easytoolkit team. This guide is general information, not tax advice. Rates change and rules differ for employees and the self-employed. Keep a mileage log and check the current IRS rules or ask a tax professional.',
    use: [
      'Self-employed and freelancers — Estimate your business mileage deduction.',
      'Employers — Calculate reimbursement for staff.',
      'Medical and charity drives — Different purposes use different rates.',
    ],
    read: '1,200 business miles at the 2026 rate from July 1 of $0.76 per mile is a deduction or reimbursement of $912.00, or $76 a month if you drive that much all year. Medical and charity rates are lower, so choose the purpose carefully.',
    mist: [
      'Not keeping a log — The IRS expects dates, miles and purpose.',
      'Claiming commuting — Home to a regular workplace is not deductible.',
      'Using an old rate — The rate can change during the year.',
    ],
    tips: [
      'Keep a **contemporaneous log**, an app or notebook in the car.',
      'Check real running costs with the {{fuel-cost-calculator}}.',
      'Estimate the tax effect with the {{income-tax-calculator}}.',
    ],
    faq: [
      ['What is the IRS standard mileage rate?', 'A set amount per mile set by the IRS for business, medical and charity driving. The calculator uses the 2026 figures.'],
      ['Can I deduct commuting miles?', 'No. Travel between home and a regular workplace is generally not deductible.'],
    ],
  },
  'gas-mileage-calculator': {
    h: 'Gas Mileage Calculator: Your Real MPG, L/100 km and Cost per Mile',
    lede: 'The sticker says one thing, your tank says another. Fill up, note the odometer and enter the fuel used to find your real miles per gallon, litres per 100 km and the fuel cost of every mile.',
    kw: 'gas mileage calculator, MPG calculator, miles per gallon, L/100km calculator',
    wiki: 'Fuel_economy_in_automobiles',
    use: [
      'Checking real economy — See your actual mpg.',
      'Comparing driving styles — Highway vs city, with or without a roof box.',
      'Spotting problems — A sudden drop can mean a mechanical issue.',
    ],
    read: 'Driving 345 miles on 11.2 gallons gives 30.8 mpg (US), 36.99 mpg (UK) or 7.64 L/100 km, which is 13.1 km per litre. At $3.50 a gallon the fuel costs about $0.11 a mile. Fill the tank the same way each time for a clean figure.',
    mist: [
      'Using a single fill-up — Average several tanks for accuracy.',
      'Mixing US and UK gallons — They differ by about 20 percent.',
      'Trusting the dashboard — Computers can be off by several percent.',
    ],
    tips: [
      'Track **three fill-ups** and average them.',
      'Budget trips with the {{fuel-cost-calculator}}.',
      'Convert speeds with the {{speed-calculator}}.',
    ],
    faq: [
      ['How do I calculate miles per gallon?', 'Divide the miles driven by the gallons of fuel used.'],
      ['What is L/100 km?', 'The litres of fuel used to drive 100 kilometres. Lower is better.'],
    ],
  },
  'tire-size-calculator': {
    h: 'Tire Size Calculator: Diameter, Sidewall and Speedometer Error',
    lede: 'Switch from 225/45R17 to 235/40R18 and the wheel looks better, but your speedometer is now wrong. This calculator compares two tire sizes and shows the change in diameter, sidewall and speed.',
    kw: 'tire size calculator, tire diameter calculator, speedometer error, plus sizing wheels',
    wiki: 'Tire_code',
    use: [
      'Changing wheels — Check that the new tire is close in diameter.',
      'Speedometer accuracy — See the error at 60 mph.',
      'Clearance — Compare width and sidewall height.',
    ],
    read: 'Moving from 225/45R17 to 235/40R18 raises the overall diameter by 1.72%, from 24.97 in to 25.4 in. The sidewall drops from 101 mm to 94 mm and the tire is 10 mm wider. At a reading of 60 mph you would actually go 61.03 mph, so the speedometer reads slightly low.',
    mist: [
      'Ignoring diameter — A bigger change affects speedometer, gearing and ABS.',
      'Forgetting rim width — Each tire has a recommended rim range.',
      'Skipping clearance checks — Wider tires can rub.',
    ],
    tips: [
      'Keep the overall diameter **within about 3 percent** of stock.',
      'Check your real speed with the {{speed-calculator}}.',
      'Track fuel use with the {{gas-mileage-calculator}}.',
    ],
    faq: [
      ['How do I read a tire size?', '225/45R17 means 225 mm width, 45% sidewall (of the width), radial construction and a 17 inch wheel.'],
      ['Will bigger tires change my speedometer?', 'Yes. A larger diameter makes you travel farther per revolution, so the speedometer reads low.'],
    ],
  },
};
