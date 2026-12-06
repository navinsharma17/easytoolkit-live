const CATS=[
{id:"super",name:"Free Super Tools",blurb:"Temp email, OTP numbers, resumes and invoices",col:"#E8452F",ic:"spark",groups:[
["Privacy",["Temp Email","Temp Phone Number"]],
["Documents",["Resume Maker","Invoice Maker"]]]},
{id:"finance",name:"Money & Finance",blurb:"Loans, mortgages, savings, tax and retirement",col:"#2457F5",ic:"finance",groups:[
["Mortgage & real estate",["Mortgage","Mortgage Payoff","Mortgage Amortization","House Affordability","Down Payment","Refinance","FHA Loan","VA Mortgage","Home Equity Loan","HELOC","Rent","Rent vs. Buy","Real Estate","Rental Property","Mortgage (UK)","Canadian Mortgage"]],
["Loans & debt",["Loan","Auto Loan","Payment","Amortization","Personal Loan","Business Loan","Student Loan","Boat Loan","Auto Lease","Lease","APR","Credit Card","Credit Cards Payoff","Debt Payoff","Debt Consolidation","Repayment","Debt-to-Income Ratio","Cash Back or Low Interest"]],
["Saving & investing",["Investment","Compound Interest","Interest","Simple Interest","Interest Rate","Savings","CD","Bond","Mutual Fund","Average Return","ROI","IRR","Present Value","Future Value","Payback Period","Finance","Inflation","Currency"]],
["Retirement",["Retirement","401K","Roth IRA","IRA","RMD","Pension","Social Security","Annuity","Annuity Payout","College Cost"]],
["Tax & income",["Income Tax","Salary","Take-Home Paycheck","Marriage Tax","Estate Tax","Sales Tax","VAT","Commission","Budget"]],
["Business & shopping",["Margin","Discount","Percent Off","Depreciation"]]]},
{id:"health",name:"Health & Fitness",blurb:"Body, nutrition, training and pregnancy",col:"#E23D68",ic:"health",groups:[
["Body & weight",["BMI","Body Fat","Army Body Fat","Ideal Weight","Healthy Weight","Lean Body Mass","Overweight","Anorexic BMI","Body Type","Body Surface Area"]],
["Nutrition & energy",["Calorie","BMR","TDEE","Macro","Carbohydrate","Protein","Fat Intake","Calories Burned","Weight Watcher Points"]],
["Training",["Pace","One Rep Max","Target Heart Rate"]],
["Pregnancy & cycle",["Pregnancy","Pregnancy Weight Gain","Pregnancy Conception","Due Date","Ovulation","Conception","Period"]],
["Medical",["GFR","BAC"]]]},
{id:"math",name:"Math",blurb:"Arithmetic, algebra, geometry and statistics",col:"#6D4AFF",ic:"math",groups:[
["Everyday math",["Basic","Scientific","Percentage","Fraction","Percent Error","Ratio","Average","Rounding","Long Division","Exponent","Root","Log","Scientific Notation","Big Number","Random Number Generator"]],
["Algebra & numbers",["Quadratic Formula","Slope","Number Sequence","Matrix","Factor","Prime Factorization","Common Factor","Greatest Common Factor","Least Common Multiple","Binary","Hex","Half-Life"]],
["Geometry",["Triangle","Right Triangle","Pythagorean Theorem","Circle","Area","Surface Area","Volume","Distance"]],
["Statistics & probability",["Standard Deviation","Statistics","Mean, Median, Mode, Range","Probability","Permutation and Combination","Z-score","Confidence Interval","Sample Size","P-value"]]]},
{id:"time",name:"Date & Time",blurb:"Ages, durations, time zones and sleep",col:"#C76A00",ic:"time",groups:[
["Dates",["Age","Date","Day Counter","Day of the Week"]],
["Time",["Time","Hours","Time Duration","Time Card","Time Zone","Sleep"]]]},
{id:"home",name:"Home & Construction",blurb:"Concrete, flooring, roofing and garden",col:"#D9561F",ic:"home",groups:[
["Build & renovate",["Concrete","Square Footage","Stair","Roofing","Tile","BTU"]],
["Garden & landscaping",["Mulch","Gravel"]]]},
{id:"science",name:"Science & Engineering",blurb:"Electrical, physics, chemistry and weather",col:"#0B8F8C",ic:"science",groups:[
["Electrical",["Ohms Law","Voltage Drop","Resistor","Electricity"]],
["Physics & chemistry",["Density","Mass","Weight","Speed","Molarity","Molecular Weight"]],
["Weather",["Wind Chill","Heat Index","Dew Point"]]]},
{id:"auto",name:"Auto & Travel",blurb:"Fuel, mileage, tires and engines",col:"#0077B6",ic:"auto",groups:[
["Driving costs",["Fuel Cost","Gas Mileage","Mileage"]],
["Vehicle",["Tire Size","Horsepower","Engine Horsepower"]]]},
{id:"tech",name:"Tech & Developer",blurb:"Networks, passwords and encoding",col:"#4338CA",ic:"tech",groups:[
["Network",["IP Subnet","Bandwidth"]],
["Security & encoding",["Password Generator","Base64 Encode / Decode","URL Encode / Decode"]]]},
{id:"life",name:"Everyday & Lifestyle",blurb:"Tips, grades, sizes, units and fun",col:"#B02FB8",ic:"life",groups:[
["Everyday",["Conversion","Tip","Roman Numeral Converter","GDP"]],
["School",["GPA","Grade"]],
["Sizes & body",["Height","Shoe Size Conversion","Bra Size"]],
["Fun & games",["Golf Handicap","Dice Roller","Love"]]]}
];
const SYN={"temp email":"disposable email throwaway inbox fake mail anonymous","temp phone number":"otp sms virtual number receive sms verification disposable mobile","resume maker":"cv builder curriculum vitae job template","invoice maker":"bill receipt invoice generator template business","mortgage":"home loan house emi property","loan":"emi borrow lending","auto loan":"car loan vehicle finance","bmi":"body mass index weight obesity","calorie":"diet food kcal intake","salary":"pay wage income hourly annual","take home paycheck":"net pay payroll","income tax":"tax return irs","percentage":"percent %","percent off":"sale discount %","discount":"sale coupon","tip":"gratuity restaurant bill split","conversion":"unit converter metric imperial length weight temperature","age":"birthday born how old","date":"days between add days","day counter":"countdown days until","time zone":"timezone utc clock world","currency":"exchange forex money rate","compound interest":"growth savings","inflation":"cpi purchasing power","scientific":"trig sin cos log","random number generator":"rng pick lottery","password generator":"strong secure random","ip subnet":"cidr network mask ipv4","pregnancy":"baby expecting weeks","due date":"baby birth","bac":"blood alcohol drunk","gfr":"kidney","tdee":"maintenance calories","bmr":"metabolism","pace":"running race marathon","one rep max":"1rm lifting gym strength","gpa":"grade point average college","concrete":"cement slab","square footage":"area sqft room","btu":"air conditioner heating","fuel cost":"petrol gas trip","gas mileage":"mpg fuel economy","sleep":"bedtime wake cycles","vat":"value added tax gst","sales tax":"gst","401k":"retirement savings","roth ira":"retirement","margin":"profit markup","roi":"return on investment","love":"compatibility","dice roller":"roll random d6","base64 encode decode":"encoder decoder","url encode decode":"percent encoding","matrix":"linear algebra","standard deviation":"variance spread","mean median mode range":"average statistics","quadratic formula":"equation roots","pythagorean theorem":"triangle hypotenuse","height":"child adult predict","shoe size conversion":"us uk eu sizes"};
const POP=["Mortgage","BMI","Percentage","Loan","Age","Calorie","Scientific","Compound Interest","Salary","Conversion","GPA","Tip"];
const DESC={"Mortgage":"Monthly payment, interest and a full amortization schedule.","BMI":"Body mass index with healthy-range guidance for adults and kids.","Percentage":"Percent of, percent change and reverse percentages.","Loan":"Payments and total interest for any amount, rate and term.","Age":"Exact age in years, months and days from a birth date.","Calorie":"Daily calories to maintain, lose or gain weight.","Scientific":"Trig, logs, powers and memory, right in the browser.","Compound Interest":"See savings grow with compounding over time.","Salary":"Convert hourly, weekly, monthly and yearly pay.","Conversion":"Length, weight, temperature, volume and more.","GPA":"Semester and cumulative grade point average.","Tip":"Tip and split the bill between friends."};
