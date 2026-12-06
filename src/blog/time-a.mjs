export default {
  'age-calculator': {
    h: 'Age Calculator: Your Exact Age in Years, Months and Days',
    lede: 'You know your age in years. But how many days have you been alive, how many months, how many hours? This calculator turns a birthday into every unit, and also tells you when the next one is.',
    kw: 'age calculator, how old am I, exact age in days, date of birth calculator',
    wiki: 'Age',
    use: [
      'Forms and eligibility — Work out exact age for applications, school entry and sports.',
      'Celebrating milestones — Find the day you turn 10,000 days old.',
      'Comparing ages — Find the gap between two people or pets.',
    ],
    read: 'For a birth date of June 15, 1990, the calculator breaks age down into years, months and days, plus totals in months, weeks, days, hours and minutes. Total days is the most fun: 10,000 days is about 27 years and 4 months, and 20,000 days is about 54 years and 9 months.',
    mist: [
      'Counting months as 30 days — Months differ in length. The calculator uses the calendar.',
      'Ignoring leap years — February 29 adds a day every four years.',
      'Forgetting the "age at" date — You can calculate age on any date, not only today.',
    ],
    tips: [
      'Use the **"age at" field** to check eligibility for a future date.',
      'Add days to a date with the {{date-calculator}}.',
      'Count days to an event with the {{day-counter}}.',
    ],
    faq: [
      ['How do I calculate my age in days?', 'Count the days from your birth date to today. The calculator does this for you, including leap years.'],
      ['How old will I be on a certain date?', 'Enter the date in the "age at" field and the calculator shows your exact age on that day.'],
    ],
  },
  'time-card-calculator': {
    h: 'Time Card Calculator: Weekly Hours, Overtime and Gross Pay',
    lede: 'A timesheet is simple until breaks, overtime and rounding enter the picture. Enter your start and end times, the unpaid break and your rate, and get total hours and gross pay for the week.',
    kw: 'time card calculator, timesheet calculator, weekly hours calculator, overtime pay calculator',
    wiki: 'Timesheet',
    use: [
      'Employees — Check your hours before payday.',
      'Small business owners — Calculate pay for hourly staff.',
      'Freelancers — Track hours for an invoice.',
    ],
    read: 'Five days with 30 to 45 minute breaks add up to 38 hours and 45 minutes (38.75 decimal hours). At $22 an hour that is $852.50 gross, with no overtime because the total stays under 40. Pushing past 40 hours would switch on the 1.5× rate.',
    mist: [
      'Forgetting breaks — Unpaid breaks must be taken out.',
      'Mixing hours and minutes with decimals — 38:45 is 38.75 hours, not 38.45.',
      'Ignoring local overtime rules — Rules vary by place and contract.',
    ],
    tips: [
      'Convert minutes to decimals by **dividing by 60**: 45 minutes is 0.75.',
      'For one day, use the {{hours-calculator}}.',
      'Estimate take-home with the {{take-home-paycheck-calculator}}.',
    ],
    faq: [
      ['How do I calculate hours worked?', 'Subtract the start time from the end time and take off any unpaid break.'],
      ['How is overtime calculated?', 'Hours above the threshold, often 40 a week, are paid at a higher multiplier such as 1.5 times the normal rate.'],
    ],
  },
  'date-calculator': {
    h: 'Date Calculator: Add or Subtract Days, Weeks, Months and Years',
    lede: 'What date is 90 days from now? When does a 3-month notice end? This calculator adds or subtracts any mix of days, weeks, months and years from a date, and can skip weekends.',
    kw: 'date calculator, add days to a date, 90 days from today, business days calculator',
    wiki: 'Calendar_date',
    use: [
      'Deadlines and contracts — Find an end date from a notice period.',
      'Planning — Work out a due date, a trial end or a follow-up.',
      'Business days — Count only weekdays when you need to.',
    ],
    read: 'Adding 3 months and 10 days to January 15, 2026 gives Saturday, April 25, 2026, which is 100 calendar days later, day 115 of the year in ISO week 17. Months have different lengths, so adding "3 months" is not the same as adding 90 days.',
    mist: [
      'Treating a month as 30 days — The calendar decides.',
      'Ignoring weekends and holidays — Use business days for working deadlines.',
      'Forgetting time zones — A date can differ across the world.',
    ],
    tips: [
      'For legal and work deadlines, check whether **calendar or business days** apply.',
      'Count between two dates with the {{day-counter}}.',
      'Find the weekday with the {{day-of-the-week-calculator}}.',
    ],
    faq: [
      ['How do I add days to a date?', 'Enter the start date and the number of days. The calculator returns the resulting date and the weekday.'],
      ['What is the difference between calendar and business days?', 'Calendar days include every day. Business days exclude weekends.'],
    ],
  },
  'day-counter': {
    h: 'Day Counter: How Many Days Until or Since Any Date?',
    lede: 'How many days until your holiday, your wedding or the end of the year? A day counter answers instantly, and also tells you the number of weekdays and weekends, hours and seconds.',
    kw: 'day counter, days until, countdown calculator, days between two dates',
    wiki: 'Calendar',
    use: [
      'Countdowns — Count the days to an event.',
      'Time since — Days since a start, a habit or a milestone.',
      'Work planning — See how many working days are in a period.',
    ],
    read: 'Counting from today to January 1, 2027 gives the exact number of days, weeks and days, weekdays (Monday to Friday), weekend days, hours, minutes and seconds. The weekday count is the one that matters for work deadlines, since weekends do not count.',
    mist: [
      'Counting the end day by mistake — Decide whether the end day is included.',
      'Ignoring holidays — Weekday counts do not remove public holidays.',
      'Mixing months — Use days for exact counts.',
    ],
    tips: [
      'Toggle **include the end day** for inclusive counts like hotel nights vs days.',
      'Add days to a date with the {{date-calculator}}.',
      'Work out your exact age with the {{age-calculator}}.',
    ],
    faq: [
      ['How many days are there between two dates?', 'Subtract the earlier date from the later one. The calculator does this, including leap years.'],
      ['Does the count include the last day?', 'You can choose. By default the end day is not counted.'],
    ],
  },
  'day-of-the-week-calculator': {
    h: 'Day of the Week Calculator: What Weekday Was or Will It Be?',
    lede: 'Was your birthday on a Friday? What day will Christmas fall on in 2030? Enter any date and find out, along with the day of the year, week number, quarter and whether it is a leap year.',
    kw: 'day of the week calculator, what day was I born, what day is a date, weekday finder',
    wiki: 'Determination_of_the_day_of_the_week',
    use: [
      'Curiosity — Find the day you were born.',
      'Planning — Check what weekday a future date falls on.',
      'History and genealogy — Work out the weekday of past events.',
    ],
    read: 'December 25, 2026 falls on a Friday. It is day 359 of 365, with 6 days left in the year, ISO week 52 and Q4, and it is not a leap year. Calendars repeat every 28 years in the Gregorian system, apart from century rules.',
    mist: [
      'Using the wrong calendar — Old dates before 1582 may use the Julian calendar.',
      'Forgetting leap years — They shift weekdays.',
      'Mixing date formats — 03/04 can mean March 4 or April 3.',
    ],
    tips: [
      'Use the **ISO date format** (year-month-day) to avoid mix-ups.',
      'Add days with the {{date-calculator}}.',
      'See your age with the {{age-calculator}}.',
    ],
    faq: [
      ['How do I find the day of the week for a date?', 'Enter the date. The calculator uses the calendar rules to give the weekday.'],
      ['What day of the week was I born?', 'Enter your birth date and the calculator shows the weekday.'],
    ],
  },
  'time-duration-calculator': {
    h: 'Time Duration Calculator: Exact Time Between Two Moments',
    lede: 'A flight, a shift, a project, a long call: how much time passed between a start and an end? This calculator gives the duration in days, hours, minutes and seconds, and in total hours or decimal days.',
    kw: 'time duration calculator, time between two dates and times, elapsed time calculator, hours between two times',
    wiki: 'Time',
    use: [
      'Work and projects — Track the time between a start and an end.',
      'Travel — Find the duration of a trip across days.',
      'Billing — Convert to total hours for an invoice.',
    ],
    read: 'From January 1, 2026 at 08:00 to January 3, 2026 at 17:45, the duration is 2 days, 9 hours and 45 minutes, which is 57:45:00 in total hours, minutes and seconds. That equals 57.75 hours, 3,465 minutes or 2.406 days.',
    mist: [
      'Forgetting the date — Times without dates cannot span midnight.',
      'Mixing 12 and 24-hour formats — Be consistent.',
      'Ignoring daylight saving — A change can add or remove an hour.',
    ],
    tips: [
      'For billing, use **decimal hours**: 57.75 is easier to multiply by a rate.',
      'For a workday, use the {{hours-calculator}}.',
      'To add or subtract times, use the {{time-calculator}}.',
    ],
    faq: [
      ['How do I calculate the time between two times?', 'Subtract the start from the end. If the end is past midnight, include the date.'],
      ['How do I convert hours and minutes to decimals?', 'Divide the minutes by 60 and add to the hours. 45 minutes is 0.75 hours.'],
    ],
  },
  'hours-calculator': {
    h: 'Hours Calculator: Hours Worked, Breaks and Pay',
    lede: 'You started at 9:00, finished at 17:30 and took half an hour for lunch. How many hours is that, and what does it pay? This calculator subtracts breaks and shows the total in both clock time and decimals.',
    kw: 'hours calculator, hours worked calculator, how many hours between times, work hours with break',
    wiki: 'Working_time',
    use: [
      'Daily timesheets — Work out hours for a shift.',
      'Pay checks — See what an hourly rate adds up to.',
      'Weekly planning — Multiply a daily total by the days worked.',
    ],
    read: 'From 09:00 to 17:30 with a 30-minute unpaid break, you worked 8 hours, which is 480 minutes. At that rate over five days you would work 40 hours a week. The break matters: without taking it off, the total would show 8.5.',
    mist: [
      'Forgetting the unpaid break — It is not paid time.',
      'Mixing AM and PM — Use 24-hour time to avoid errors.',
      'Overnight shifts — Make sure the end time is treated as the next day.',
    ],
    tips: [
      'Round to the **nearest 5 or 15 minutes** only if your employer does.',
      'For a whole week, use the {{time-card-calculator}}.',
      'See hourly pay in yearly terms with the {{salary-calculator}}.',
    ],
    faq: [
      ['How do I calculate hours worked with a lunch break?', 'Subtract the start from the end, then take off the unpaid break.'],
      ['How many hours is 9 to 5?', '8 hours, or 7.5 hours if you take a 30-minute unpaid break.'],
    ],
  },
  'sleep-calculator': {
    h: 'Sleep Calculator: Bedtimes and Wake-Up Times by Sleep Cycle',
    lede: 'Waking up in the middle of a deep sleep cycle feels terrible, even after eight hours. Sleep in 90-minute cycles and you tend to wake lighter. This calculator finds the bedtimes that line up with your alarm.',
    kw: 'sleep calculator, bedtime calculator, sleep cycle calculator, what time should I go to bed',
    wiki: 'Sleep_cycle',
    by: 'Written by the Easytoolkit team. This guide is general information, not medical advice. Sleep needs vary. If you often feel tired or have trouble sleeping, talk to a doctor.',
    use: [
      'Setting an alarm — Find the bedtime that fits a wake-up time.',
      'Going to bed now — Find the best wake-up times from the time you fall asleep.',
      'Planning enough sleep — See how many cycles and hours each option gives.',
    ],
    read: 'To wake at 07:00, the calculator suggests bedtimes of 21:46 (6 cycles, 9 hours), 23:16 (5 cycles, 7.5 hours, recommended for adults), 00:46 (4 cycles, 6 hours) and so on. It also adds about 15 minutes to fall asleep. Adults need 7 to 9 hours, so 5 or 6 cycles are the targets.',
    mist: [
      'Ignoring the time to fall asleep — Allow about 15 minutes.',
      'Treating 90 minutes as exact — Cycles vary from person to person.',
      'Cutting sleep short regularly — Chronic short sleep affects health.',
    ],
    tips: [
      'Keep a **consistent wake-up time**. It matters more than the exact bedtime.',
      'Add the day\'s plan with the {{time-calculator}}.',
      'Plan your day length with the {{hours-calculator}}.',
    ],
    faq: [
      ['How many hours of sleep do I need?', 'Most adults need 7 to 9 hours. Teenagers and children need more, older adults a similar amount.'],
      ['How long is a sleep cycle?', 'About 90 minutes, though it varies from 70 to 120 minutes among people.'],
    ],
  },
  'time-calculator': {
    h: 'Time Calculator: Add and Subtract Hours, Minutes and Seconds',
    lede: 'What is 2:45 plus 1 hour 30 minutes minus 20 minutes? Adding times in your head is slow because the base is 60, not 10. This calculator does it exactly and also adds time to a clock time.',
    kw: 'time calculator, add hours and minutes, subtract time, time addition calculator',
    wiki: 'Time',
    use: [
      'Adding durations — Total up lengths of videos, runs or tasks.',
      'Subtracting — Find the time left after a break.',
      'Clock times — Add hours to a time of day and see the new time.',
    ],
    read: '2:45 + 1h 30m − 0:20 equals 3 hours and 55 minutes, which is 3.9167 decimal hours, 235 minutes or 14,100 seconds, about 0.163 days. Type durations in any mix of formats, like 2:45 or 1h 30m.',
    mist: [
      'Treating minutes as base 10 — 1:45 + 0:30 is 2:15, not 1:75.',
      'Mixing clock time and duration — A duration of 25 hours is not a time of day.',
      'Forgetting seconds — Include them if you need precision.',
    ],
    tips: [
      'Convert to **decimal hours** to multiply by a rate.',
      'For two dates, use the {{time-duration-calculator}}.',
      'For other zones, use the {{time-zone-calculator}}.',
    ],
    faq: [
      ['How do I add hours and minutes?', 'Add minutes first, carry every 60 into hours, then add the hours.'],
      ['How do I convert minutes to decimal hours?', 'Divide by 60. 30 minutes is 0.5 hours.'],
    ],
  },
  'time-zone-calculator': {
    h: 'Time Zone Calculator: Convert Any Time, Daylight Saving Included',
    lede: 'A 9 a.m. call in New York is 7:30 p.m. in India. Time zones with half-hour offsets and daylight saving rules make mental conversion a trap. This calculator does it for any two places on any date.',
    kw: 'time zone converter, time zone calculator, convert EST to IST, meeting time planner',
    wiki: 'Time_zone',
    use: [
      'Scheduling meetings — Find a time that works for both sides.',
      'Travel — Know the local time at your destination.',
      'Remote work — Check when colleagues are online.',
    ],
    read: '9:00 AM in New York (Eastern) on December 6, 2026 is 7:30 PM in India (Kolkata), a difference of +10.5 hours, equal to 14:00 UTC. The half-hour comes from India\'s UTC+05:30 offset. In summer, New York moves to daylight saving time and the gap shrinks to 9.5 hours.',
    mist: [
      'Forgetting daylight saving — Dates matter, and different places change on different days.',
      'Assuming whole-hour offsets — Several places use 30 or 45 minutes.',
      'Using abbreviations — Use city names. CST can mean several zones.',
    ],
    tips: [
      'Share meeting times in **UTC** or with both city names to avoid confusion.',
      'Add the duration of a call with the {{time-calculator}}.',
      'See how long a flight lasts with the {{time-duration-calculator}}.',
    ],
    faq: [
      ['How do I convert time between time zones?', 'Convert to UTC using the offset of the first zone on that date, then add the offset of the second zone.'],
      ['Why does daylight saving matter?', 'It changes a place\'s UTC offset by an hour for part of the year, so the difference between two places can change.'],
    ],
  },
};
