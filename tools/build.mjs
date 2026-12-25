// Easytoolkit static build. No dependencies. Run from the repo root: node tools/build.mjs
// - builds index.html from src/tpl2.html + src/data2.js
// - writes SEO tags, structured data, FAQ blocks and ad support into every page (idempotent)
// - writes legal pages, sitemap.xml, robots.txt, ads.txt, site.webmanifest
import fs from 'node:fs';
import { SITE } from './site.config.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = f => fs.readFileSync(ROOT + f, 'utf8');
const write = (f, s) => { fs.writeFileSync(ROOT + f, s); console.log('wrote', f); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const today = new Date().toISOString().slice(0, 10);
const abs = p => SITE.url.replace(/\/$/, '') + p;
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

// ---------- page registry ----------
const FAQ = {
  home: [
    ['Is Easytoolkit really free?', 'Yes. Every calculator and tool is 100% free for lifetime. There is no sign-up, no login, no paywall and no watermark on downloads.'],
    ['Do I need to create an account?', 'No. Open any tool and use it right away. Your invoices, resumes and settings are saved in your own browser, not on our servers.'],
    ['How accurate are the calculators?', 'Each formula is tested against known values, and every calculator page shows its formula and a how-to. For tax, legal or medical decisions, treat results as an estimate and check with a professional.'],
    ['What can I make besides calculators?', 'You can make invoices, quotes and receipts with the Invoice Maker, build an ATS-friendly resume with the Resume Maker, and get a disposable inbox with Temp Email.'],
    ['Does it work on my phone?', 'Yes. Every page is built to work on phones, tablets and desktops, with large tap targets and a keypad on the basic and scientific calculators.'],
  ],
  'temp-mail': [
    ['What is a temp email?', 'A temp email is a disposable address that works like a normal inbox for a short time. Use it to sign up, receive a one-time code or a verification link, and then let it delete itself.'],
    ['Is Easytoolkit Temp Email really free?', 'Yes. It is 100% free for lifetime. There is no sign-up, no login and no limit on how many addresses you create.'],
    ['How long does my temporary address last?', 'You choose 2, 10 or 30 minutes, or 1 hour. You can add time while it is open, up to 1 hour in total. When the timer ends, the address and its messages are deleted.'],
    ['Can I receive OTP codes and verification links?', 'Yes. New emails appear within a few seconds. Codes are detected and shown large with a copy button, and verification links get their own button.'],
    ['Should I use a temp email for banking?', 'No. Use your real email for banking, payments and any account you want to keep. A temp email is for sign-ups, trials and keeping spam out of your inbox.'],
  ],
  'invoice-maker': [
    ['Is this invoice maker really free?', 'Yes. Every template, including the premium designs, and every export is free for lifetime. No sign-up, no watermark and no limit on how many invoices you create.'],
    ['Can I add my logo, tax and a discount?', 'Yes. Upload your logo, set a tax name and rate such as VAT or GST for each line, and add a percentage or fixed discount, shipping and a deposit. The balance due updates as you type.'],
    ['Can I make a quote, estimate or receipt?', 'Yes. Choose Invoice, Tax Invoice, Proforma Invoice, Quote, Estimate, Receipt or Credit Note as the document type. You can also add a PAID stamp.'],
    ['How do I download or print my invoice?', 'Press Download PDF for a file you can email, or Print to print it or save it as a PDF from your browser. Print also works for languages the PDF download does not cover.'],
    ['Where is my invoice data stored?', 'Only in your own browser. Nothing is uploaded to our servers. Finished invoices are kept in History, and Backup saves everything to a file you can import on another device.'],
  ],
  'resume-maker': [
    ['Is this resume maker free?', 'Yes. Every template, including the premium designs, and every export is free for lifetime. No sign-up and no watermark.'],
    ['Is the resume ATS-friendly?', 'Yes. The ATS Classic and ATS Modern templates use a single column and standard headings, and the PDF contains real selectable text that applicant tracking systems can read. The built-in ATS check shows what to improve.'],
    ['Can I download my resume as PDF and Word?', 'Yes. Download a PDF for applying, or a Word (.docx) file if you want to edit it further.'],
    ['Can I add a photo and signature?', 'Yes. Upload a photo, and draw or upload your signature for the declaration section. You can hide the photo when applying to companies that prefer resumes without one.'],
    ['Where is my data stored?', 'Only in your own browser. Nothing is uploaded to our servers. Use Backup to save a copy of your resume data as a file.'],
  ],
};
// Short visible how-it-works text for the app pages (indexable content above the FAQ)
const INTRO = {
  'resume-maker': ['How to make your resume', ['Pick a template. ATS Classic and ATS Modern are single-column layouts that applicant tracking systems read easily.', 'Fill in each section: contact details, summary, experience, education, skills, projects, certificates and languages. Add or hide sections as you need.', 'Watch the live ATS score and the preview update as you type. The tips point out missing keywords, weak bullet points and empty sections.', 'Download a PDF to apply, or a Word file if you want to edit it later. Your draft stays saved in your browser.'], 'A good resume is short, specific and easy to scan. Start each bullet with a strong verb, add a number wherever you can, and match the words in the job post. The <a href="/blog/resume-maker-guide">Resume Maker guide</a> walks through every section with examples.'],
  'temp-mail': ['How Temp Email works', ['Open the page and a new disposable address is ready. Copy it with one tap.', 'Paste it into the sign-up form, newsletter or free trial that asks for an email.', 'New messages appear here within a few seconds. One-time codes are shown large with a copy button, and verification links get their own button.', 'When the timer ends, the address and its messages are deleted. You can add time while it is open, up to 1 hour.'], 'Use a temp email to keep spam out of your real inbox when a site asks for an address you will only need once. Do not use it for banking, payments or any account you want to recover later. Read <a href="/blog/what-is-temp-email">What is a temp email?</a> to learn when it helps and when it does not.'],
};
const introHtml = k => INTRO[k] ? `<section class="faq-seo" aria-labelledby="howH-${k}"><h2 id="howH-${k}">${esc(INTRO[k][0])}</h2><ol>${INTRO[k][1].map(t => `<li>${esc(t)}</li>`).join('')}</ol><p>${INTRO[k][2]}</p></section>` : '';
const PAGES = [
  { file: 'index.html', ads: true, path: '/', title: 'Easytoolkit: Free Online Calculators, Temp Email & Resume Maker', desc: '200+ free online calculators plus temp email, resume maker and invoice maker. 100% free for lifetime. No sign-up, no login, works on any device.', type: 'home', faq: 'home', pri: '1.0' },
  { file: 'temp-mail.html', path: '/temp-mail', title: 'Temp Email: Free Disposable Email Address That Auto-Deletes | Easytoolkit', desc: 'Get a free temporary email address instantly. Receive OTP codes and verification links in real time, then it deletes itself. No sign-up.', type: 'app', name: 'Temp Email', cat: 'UtilitiesApplication', faq: 'temp-mail', pri: '0.9' },
  { file: 'resume-maker.html', ads: true, path: '/resume-maker', title: 'Free ATS Resume Maker: Build & Download PDF or Word | Easytoolkit', desc: 'Create an ATS-friendly resume for free. Every section, photo and signature, 4 templates, live ATS score. Download PDF or Word. No sign-up.', type: 'app', name: 'Resume Maker', cat: 'BusinessApplication', faq: 'resume-maker', pri: '0.9' },
  { file: 'invoice-maker.html', ads: true, path: '/invoice-maker', title: 'Free Invoice Maker: Create & Download Invoice PDF | Easytoolkit', desc: 'Make a professional invoice for free. Logo, tax, discount, 4 templates, PAID stamp. Download PDF or print. No sign-up, no watermark.', type: 'app', name: 'Invoice Maker', cat: 'BusinessApplication', faq: 'invoice-maker', pri: '0.9' },
  { file: 'temp-number.html', path: '/temp-number', title: 'Temp Number for OTP (Coming Soon) | Easytoolkit', desc: 'Free temporary phone numbers for receiving OTP codes are coming soon to Easytoolkit.', type: 'app', name: 'Temp Number', cat: 'UtilitiesApplication', noindex: true },
  { file: 'about.html', path: '/about', title: 'About Easytoolkit', desc: 'Easytoolkit is a free toolkit of online calculators and everyday tools. Free for lifetime, no sign-up, built for every device.', type: 'legal', pri: '0.3' },
  { file: 'privacy.html', path: '/privacy', title: 'Privacy Policy | Easytoolkit', desc: 'How Easytoolkit handles your data, cookies and advertising.', type: 'legal', pri: '0.2' },
  { file: 'terms.html', path: '/terms', title: 'Terms of Use | Easytoolkit', desc: 'The terms for using Easytoolkit and its free tools.', type: 'legal', pri: '0.2' },
  { file: 'contact.html', path: '/contact', title: 'Contact Easytoolkit', desc: 'How to reach the Easytoolkit team with questions, ideas or bug reports.', type: 'legal', pri: '0.2' },
];

// ---------- 1. homepage from template ----------


// ---------- 2. legal pages ----------
const mail = SITE.contactEmail ? `<a href="mailto:${esc(SITE.contactEmail)}">${esc(SITE.contactEmail)}</a>` : 'our contact email, which will be listed here soon';
const LEGAL = {
  'about.html': ['About Easytoolkit', `
<p>Easytoolkit is a free collection of online calculators and everyday tools: money, health, math, dates, home, science and more, plus a temp email, a resume maker and an invoice maker.</p>
<h2>Our promise</h2><ul><li>100% free for lifetime. No paid plan hides the good parts.</li><li>No sign-up and no login, ever.</li><li>Fast, private and built to work on phones, tablets and computers, with keyboard and screen reader support.</li></ul>
<h2>How we keep it free</h2><p>Easytoolkit may show a small number of clearly marked ads. Ads never block a tool, and every feature stays free for everyone.</p>
<h2>Accuracy</h2><p>We test every calculator carefully, but results are estimates for general information. For financial, medical or legal decisions, please check with a qualified professional.</p>
<h2>What you can do here</h2><ul><li><a href="/finance-calculators">Money &amp; finance</a>: mortgage, loan, interest, retirement, tax and paycheck calculators.</li><li><a href="/health-calculators">Health &amp; fitness</a>: BMI, calories, body fat, pregnancy and due date.</li><li><a href="/math-calculators">Math</a>: percentages, fractions, scientific, statistics and geometry.</li><li><a href="/date-time-calculators">Date &amp; time</a>: age, days between dates, time zones and countdowns.</li><li><a href="/home-calculators">Home &amp; DIY</a>, <a href="/science-calculators">science</a>, <a href="/auto-calculators">auto</a>, <a href="/developer-tools">tech</a> and <a href="/everyday-calculators">everyday</a> tools.</li><li>Free apps: <a href="/invoice-maker">Invoice Maker</a>, <a href="/resume-maker">Resume Maker</a> and <a href="/temp-mail">Temp Email</a>.</li></ul>
<h2>How we build each tool</h2><p>Every calculator shows its formula, a step-by-step how-to, a worked example and answers to common questions. The numbers are checked against known values with automated tests every time the site is updated. Rules that change every year, such as US tax brackets and retirement limits, are updated from official sources like the IRS.</p><p>Each page also explains when to use the tool, what the result means and which mistakes to avoid. The <a href="/blog">blog</a> answers bigger questions that need more than one calculator, and its figures come from the same formulas as the tools.</p>
<h2>Your privacy</h2><p>Calculators run inside your browser, so the numbers you type are not sent to us. Drafts in the Resume Maker and Invoice Maker are saved only on your own device. Read the <a href="/privacy">privacy policy</a> for details.</p>
<h2>Get in touch</h2><p>Found a bug, a wrong figure or a tool we should add? <a href="/contact">Contact us</a>. We read every message and fix corrections quickly.</p>`],
  'privacy.html': ['Privacy Policy', `
<p>Last updated: ${today}</p>
<p>Easytoolkit ("we") respects your privacy. This policy explains what happens to your data when you use ${esc(SITE.url.replace(/^https?:\/\//, ''))}.</p>
<h2>No accounts</h2><p>We never ask you to sign up or log in, and we do not collect your name or contact details to use our tools.</p>
<h2>Data that stays on your device</h2><p>Calculators run in your browser. The Resume Maker and Temp Email save your work in your browser's local storage so it is still there when you come back. You can clear it at any time from the tool or your browser settings.</p>
<h2>Temp Email</h2><p>Temporary inboxes are provided by Guerrilla Mail. Emails sent to your temporary address are handled by that service under its own privacy terms, and the address is deleted when its timer ends.</p>
<h2>Cookies and advertising</h2><p>We use Google AdSense, and pages that can show ads load a script from Google. Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this and other websites. Google's advertising cookies let it and its partners serve ads to you based on those visits. You can opt out of personalised advertising at <a href="https://adssettings.google.com" rel="noopener">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices" rel="noopener">aboutads.info</a>. Visitors in the EEA, UK and Switzerland are asked for consent before personalised ads are shown. Learn more in <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses data from partner sites</a>.</p>
<h2>Analytics</h2><p>We may use privacy-friendly, aggregated statistics to understand which tools are popular. These never identify you personally.</p>
<h2>Children</h2><p>Easytoolkit is not directed at children under 13, and we do not knowingly collect their personal information.</p>
<h2>Changes and contact</h2><p>We may update this policy and will change the date above when we do. Questions? Contact us at ${mail}.</p>`],
  'terms.html': ['Terms of Use', `
<p>Last updated: ${today}</p>
<p>By using Easytoolkit you agree to these terms.</p>
<h2>Free to use</h2><p>All tools are free for personal and commercial use. Please don't overload the site with automated requests or copy it as your own.</p>
<h2>No professional advice</h2><p>Results are provided for general information only. They are not financial, medical, legal or tax advice. Check important decisions with a qualified professional.</p>
<h2>Fair use of Temp Email</h2><p>Use temporary addresses only for lawful purposes, such as protecting your real inbox from spam. Do not use them for fraud, harassment, or to break another service's rules.</p>
<h2>No warranty</h2><p>Tools are provided "as is". We work hard to keep them accurate and available, but we can't guarantee that they are error-free or always online, and we are not liable for losses from their use.</p>
<h2>Changes</h2><p>We may update these terms. Continuing to use Easytoolkit means you accept the latest version. Contact: ${mail}.</p>`],
  'contact.html': ['Contact us', `
<p>We'd love to hear from you, whether it's a bug, an idea for a new calculator, or a correction.</p>
<h2>Email</h2><p>Reach us at ${mail}. We read every message and usually reply within a few days.</p>
<h2>Suggest a tool</h2><p>Tell us what you want to calculate and why. Popular requests are added first.</p>
<h2>Report a wrong result</h2><p>If a calculator gives a number you think is wrong, send us the page link, the values you entered and the result you expected. We check the formula against official sources and fix it quickly. Each calculator page also shows its formula, so you can check the math yourself.</p>
<h2>Before you write</h2><ul><li>Most questions about a tool are answered on its page, in the FAQ, common mistakes and tips.</li><li>We never ask for passwords, payment details or personal documents. Easytoolkit has no accounts, so there is nothing to log in to.</li><li>We cannot give personal financial, tax, legal or medical advice. For those decisions, please talk to a qualified professional.</li></ul>
<h2>Business and advertising</h2><p>For partnerships, press or advertising questions, email the same address with "Business" in the subject line.</p>
<h2>Popular tools</h2><p>While you're here: <a href="/mortgage-calculator">Mortgage Calculator</a>, <a href="/bmi-calculator">BMI Calculator</a>, <a href="/percentage-calculator">Percentage Calculator</a>, <a href="/age-calculator">Age Calculator</a>, <a href="/invoice-maker">Invoice Maker</a> and <a href="/resume-maker">Resume Maker</a>.</p>`],
};
const legalTpl = (h, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000103">
<title>${esc(h)}</title>
<meta name="description" content="">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark}*{box-sizing:border-box}html{background:#000103}body{margin:0;background:#000103;color:#fff;font:17px/1.65 Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
.bg{position:fixed;inset:0;z-index:-1;background:radial-gradient(60vw 38vw at 50% -8%,rgba(5,105,255,.42),transparent 70%)}
.back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 16px 0 10px;border-radius:99px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.04);font:500 14px Inter,sans-serif;text-decoration:none;color:#fff;white-space:nowrap;transition:background .15s,transform .15s}.back:hover{background:rgba(255,255,255,.1);transform:translateX(-2px)}.hbk{display:flex;align-items:center;gap:12px;min-width:0}.w{max-width:780px;margin:0 auto;padding:0 max(4vw,22px)}
header{display:flex;align-items:center;gap:12px;padding:18px 0}
.logo{display:flex;align-items:center;gap:9px;text-decoration:none;color:#fff;font:600 19px Inter,sans-serif;letter-spacing:-.03em}
.mark{width:26px;height:26px;border-radius:50%;border:3.5px solid #fff;border-right-color:#36A4FF;transform:rotate(-30deg);flex:none;font-size:0;color:transparent}
.logo b{font-weight:inherit}
main{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:clamp(22px,4vw,44px)}
h1{font:500 clamp(30px,5vw,44px)/1.1 Inter,sans-serif;letter-spacing:-.04em;margin:0 0 14px}h2{font:500 21px Inter,sans-serif;letter-spacing:-.02em;margin:28px 0 6px}
a{color:#5AB0FF}p,li{color:rgba(255,255,255,.72)}
footer{display:flex;flex-wrap:wrap;gap:8px 18px;padding:26px 0 40px;font-size:14px;color:rgba(255,255,255,.65)}footer a{color:inherit}footer a:hover{color:#fff}
input,button{font:inherit}:focus-visible{outline:2px solid #36A4FF;outline-offset:3px;border-radius:10px}
</style>
</head>
<body><div class="bg" aria-hidden="true"></div>
<div class="w"><header><div class="hbk"><a class="back" href="/" aria-label="Go back" onclick="if(history.length>1&amp;&amp;document.referrer.indexOf(location.origin)===0){history.back();return false}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Back</span></a><a class="logo" href="/"><span class="mark"></span><span>Easytoolkit</span></a></div></header>
<main><h1>${esc(h)}</h1>${body}</main>
<footer><span>© ${new Date().getFullYear()} Easytoolkit · 100% free for lifetime</span><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/sitemap">Sitemap</a></footer></div>
</body>
</html>
`;
for (const [f, [h, body]] of Object.entries(LEGAL)) write(f, legalTpl(h, body));
write('404.html', legalTpl('Page not found', `<p>This page moved or doesn't exist. Easytoolkit has a new home, and some older tools are being rebuilt.</p><form action="/" method="get" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"><label for="q404" style="position:absolute;left:-9999px">Search tools</label><input id="q404" name="q" placeholder="Search calculators and tools" style="flex:1 1 240px;min-height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;padding:0 14px;font:inherit"><button style="min-height:48px;padding:0 20px;border:0;border-radius:99px;background:linear-gradient(180deg,#0569FF,#36A4FF);color:#fff;font:500 16px Inter,sans-serif;cursor:pointer">Search</button></form><p><a href="/">Go to the homepage</a></p>`).replace('<meta name="description" content="">','<meta name="description" content="Page not found."><meta name="robots" content="noindex">'));

// ---------- 3. SEO + ads injection into every page ----------
const adsHead = SITE.adsenseClient
  ? `<script>document.documentElement.classList.add('ads-on')</script>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(SITE.adsenseClient)}" crossorigin="anonymous"></script>`
  : '';
// Google does not allow ads on navigation, legal, unfinished or email pages, so those pages carry no ad code at all.
const noAds = h => { if (adsHead) h = h.replace('\n' + adsHead, ''); return h.replace(/\n?<!--adsjs-->[\s\S]*?<!--\/adsjs-->/, ''); };
const adsCss = `<style>.ad-slot{display:none}.ads-on .ad-slot[data-ad-slot]:not([data-ad-slot=""]){display:block;min-height:280px;margin:24px auto;max-width:1240px;text-align:center}.ads-on .ad-slot[data-ad-slot]:not([data-ad-slot=""])::before{content:"Advertisement";display:block;font:500 11px/1.6 Inter,sans-serif;color:#8590A6;letter-spacing:.04em}</style>`;
const adsBody = SITE.adsenseClient
  ? `<script>(function(){var c=${json(SITE.adsenseClient)};document.querySelectorAll('.ad-slot[data-ad-slot]').forEach(function(s){if(!s.dataset.adSlot)return;var i=document.createElement('ins');i.className='adsbygoogle';i.style.display='block';i.setAttribute('data-ad-client',c);if(s.dataset.adSlot)i.setAttribute('data-ad-slot',s.dataset.adSlot);i.setAttribute('data-ad-format','auto');i.setAttribute('data-full-width-responsive','true');s.appendChild(i);try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}})})();</script>`
  : '';
const faqHtml = items => `<section class="faq-seo" aria-labelledby="faqH"><h2 id="faqH">Frequently asked questions</h2>${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;

// ---------- 3a. calculators + homepage ----------
import { buildCalcs } from './calc-build.mjs';
import { loadCopy } from './blog-calc.mjs';
const COPY = await loadCopy(ROOT);
const CALC = await buildCalcs({ SITE, esc, json, abs, write, read, adsCss, adsHead, adsBody, noAds, today, ROOT, copy: COPY });
console.log('calculators:', CALC.count);
{
  const L = CALC.list, by = Object.fromEntries(L.map(c => [c.slug, c]));
  const grads = ['#2457F5,#12B5C9', '#7B5CFF,#2457F5', '#FF5B45,#F5A524', '#12B5C9,#22B573', '#2457F5,#7B5CFF', '#F5A524,#FF5B45'];
  const short = n => n.replace(/ Calculator$/, '');
  const popular = ['mortgage-calculator', 'loan-calculator', 'compound-interest-calculator', 'income-tax-calculator', 'retirement-calculator', 'take-home-paycheck-calculator', 'currency-calculator', 'percent-off-calculator'].map(s => by[s]).filter(Boolean);
  const chips = '<a class="chip sp1" href="/invoice-maker">Invoice Maker</a><a class="chip sp1" href="/resume-maker">Resume Maker</a><a class="chip sp1" href="/temp-mail">Temp Email</a>' + popular.slice(0, 3).map(c => `<a class="chip" href="/${c.slug}">${esc(short(c.name))}</a>`).join('');
  const cards = popular.map((c, i) => `<a class="card" href="/${c.slug}"><span class="ic" style="background:linear-gradient(135deg,${grads[i % grads.length]})">${esc(short(c.name).charAt(0))}</span><h3>${esc(short(c.name))}</h3><p>${esc(c.short)}</p><span class="go">Open →</span></a>`).join('');
  const catsHtml = '';
  const marquee = L.slice().sort((a, b) => (popular.includes(b) ? 1 : 0) - (popular.includes(a) ? 1 : 0)).filter((c, i) => i < 14).map(c => `<a href="/${c.slug}"><i></i>${esc(short(c.name))}</a>`).join('') + '<a href="/invoice-maker"><i></i>Invoice Maker</a><a href="/resume-maker"><i></i>Resume Maker</a><a href="/temp-mail"><i></i>Temp Email</a>';
  const catTabs = CALC.cats.map(ct => `<button type="button" role="tab" aria-selected="false" aria-controls="p-${ct.id}" id="t-${ct.id}">${esc(ct.name)} <span>${ct.list.length}</span></button>`).join('');
  const catPanels = CALC.cats.map(ct => `<div class="panel" id="p-${ct.id}" role="tabpanel" aria-labelledby="t-${ct.id}"><h3><a href="${ct.path}" style="text-decoration:none">${esc(ct.name)}</a></h3><p>${esc(ct.blurb)}</p><div class="tl">${ct.list.map(c => `<a href="/${c.slug}">${esc(short(c.name))}</a>`).join('')}</div><a class="all" href="${ct.path}">Open the ${esc(ct.name)} page →</a></div>`).join('');
  const tools = L.map(c => ({ n: c.name.replace(/ Calculator$/, ''), s: c.short, u: '/' + c.slug, k: norm(c.keywords.join(' ') + ' ' + c.name), ...(popular.includes(c) ? { p: 1 } : {}) })).concat([{ n: 'Temp Email', s: 'Disposable inbox that deletes itself', u: '/temp-mail', k: 'temporary email disposable throwaway otp inbox' }, { n: 'Resume Maker', s: 'ATS-friendly resume in PDF or Word', u: '/resume-maker', k: 'cv curriculum vitae job builder ats' }, { n: 'Invoice Maker', s: 'Free invoice, quote and receipt generator with PDF download', u: '/invoice-maker', k: 'invoice generator bill receipt quote estimate billing template pdf' }]);
  function norm(s) { return s.toLowerCase().replace(/[^a-z0-9% ]+/g, ' '); }
  write('index.html', read('src/tpl5.html').replace('/*TOOLS*/[]', json(tools).replace(/\u003c/g, '<')).replaceAll('<!--MARQUEE-->', marquee).replace('<!--CHIPS-->', chips).replace('<!--POPULAR-->', cards).replace('<!--CATTABS-->', catTabs).replace('<!--CATPANELS-->', catPanels).replace(/__COUNT__/g, String(CALC.count)).replace('__YEAR__', String(new Date().getFullYear())));
}

for (const pg of PAGES) {
  let h = read(pg.file);
  const url = abs(pg.path);
  const ld = [];
  if (pg.type === 'home') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url, potentialAction: { '@type': 'SearchAction', target: abs('/?q={search_term_string}'), 'query-input': 'required name=search_term_string' } });
    ld.push({ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url, logo: abs('/assets/icon-512.png') });
  }
  if (pg.type === 'app') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: pg.name, url, applicationCategory: pg.cat, operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: pg.desc });
    ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: pg.name, item: url }] });
  }
  if (pg.faq) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ[pg.faq].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

  const seo = `<!--seo-->
<link rel="canonical" href="${url}">
<meta name="robots" content="${pg.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="#2457F5">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(pg.title)}"><meta property="og:description" content="${esc(pg.desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${abs('/assets/og.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(pg.title)}"><meta name="twitter:description" content="${esc(pg.desc)}"><meta name="twitter:image" content="${abs('/assets/og.png')}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
${adsCss}${adsHead ? '\n' + adsHead : ''}
<!--/seo-->`;
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(pg.title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(pg.desc)}">`);
  h = h.replace(/\n?<!--seo-->[\s\S]*?<!--\/seo-->/, '');
  h = h.replace(/(<meta name="description" content="[^"]*">)/, `$1\n${seo}`);
  // clean internal links
  h = h.replace(/href="index\.html"/g, 'href="/"').replace(/href="([a-z-]+)\.html"/g, 'href="/$1"');
  // FAQ block (visible, matches structured data)
  h = h.replace(/\n?<!--faq-->[\s\S]*?<!--\/faq-->/, '');
  if (pg.faq) h = h.replace(/(\n?<footer)/, `\n<!--faq-->${introHtml(pg.faq)}${faqHtml(FAQ[pg.faq])}<!--/faq-->$1`);
  // ad loader
  h = h.replace(/\n?<!--adsjs-->[\s\S]*?<!--\/adsjs-->/, '');
  if (adsBody) h = h.replace('</body>', `<!--adsjs-->${adsBody}<!--/adsjs-->\n</body>`);
  write(pg.file, pg.ads ? h : noAds(h));
}

import { buildBlog } from './blog.mjs';
import { calcPosts } from './blog-calc.mjs';
const BLOG = await buildBlog({ SITE, esc, json, abs, write, today, adsCss, adsHead, adsBody, noAds, ROOT, extra: async ({ ico }) => { const r = await calcPosts({ ROOT, esc, today, write, ico }); for (const m of r.problems) console.warn('blog:', m); return r.posts; } });

// ---------- 3b. visitor sitemap page (/sitemap) ----------
{
  const li = (href, text) => `<li><a href="${href}">${esc(text)}</a></li>`;
  const sec = (title, items, hub) => `<section class="sm"><h2>${hub ? `<a href="${hub}">${esc(title)}</a>` : esc(title)}</h2><ul>${items.join('')}</ul></section>`;
  const tools = CALC.cats.map(c => sec(c.name, [...c.list].sort((a, b) => a.name.localeCompare(b.name)).map(t => li('/' + t.slug, t.name)), c.path)).join('');
  const body = `<style>main{max-width:none}.w{max-width:1180px!important}.smw{columns:3 270px;column-gap:32px}.sm{margin:0 0 26px}.sm h2{margin:0 0 8px;font-size:19px;break-after:avoid}.sm li{break-inside:avoid}.sm ul{list-style:none;margin:0;padding:0}.sm li{padding:3px 0;line-height:1.45;font-size:15.5px}.sm a{text-decoration:none}.sm a:hover{text-decoration:underline}.sm .g{font-size:11.5px;margin-left:6px;padding:1px 8px;border-radius:99px;border:1px solid rgba(54,164,255,.4);background:rgba(5,105,255,.14);color:#BFE0FF}</style>
<p>Every page on Easytoolkit in one place: ${CALC.count} free calculators and tools, the guides that explain them, and our company pages. Looking for the search-engine version? It is at <a href="/sitemap.xml">sitemap.xml</a>.</p>
<div class="smw">${sec('Super tools', [li('/temp-mail', 'Temp Email'), li('/resume-maker', 'Resume Maker'), li('/invoice-maker', 'Invoice Maker')])}
${sec('Blog', [li('/blog', 'All articles'), ...BLOG.posts.map(p => li('/blog/' + p.slug, p.h1))])}
${sec('Company', [li('/about', 'About'), li('/contact', 'Contact'), li('/privacy', 'Privacy Policy'), li('/terms', 'Terms of Use'), li('/sitemap.xml', 'XML sitemap')])}
${tools}</div>`;
  write('sitemap.html', legalTpl('Sitemap', body).replace('<meta name="description" content="">', `<meta name="description" content="${esc(`Every Easytoolkit page in one place: ${CALC.count} free calculators and tools, guides, Temp Email, Resume Maker and Invoice Maker.`)}">`).replace('</head>', `<link rel="canonical" href="${abs('/sitemap')}">\n</head>`));
  PAGES.push({ file: 'sitemap.html', path: '/sitemap', pri: '0.4', type: 'sitemap-page' });
}

// ---------- 4. sitemap, robots, ads.txt, manifest ----------
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...PAGES.filter(p => !p.noindex), ...CALC.pages, ...BLOG.pages].map(p => `  <url><loc>${abs(p.path)}</loc><lastmod>${p.mod || today}</lastmod><priority>${p.pri}</priority></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
write('ads.txt', SITE.adsenseClient ? `google.com, ${SITE.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n` : `# Add your AdSense line here after approval, e.g.\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n`);
write('site.webmanifest', JSON.stringify({ name: SITE.name, short_name: SITE.name, start_url: '/', display: 'standalone', background_color: '#000103', theme_color: '#000103', icons: [{ src: '/assets/favicon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 1));
console.log('done');
