// Easytoolkit static build. No dependencies. Run from the repo root: node tools/build.mjs
// - builds index.html from src/tpl6.html
// - writes SEO tags, structured data, FAQ blocks and ad support into every page (idempotent)
// - writes legal pages, sitemap.xml, robots.txt, ads.txt, site.webmanifest
import fs from 'node:fs';
import { SITE } from './site.config.mjs';
import { headLinks, cssLinks, css, header, footer, crumbs, back, social } from './chrome.mjs';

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
    ['What can I do here besides calculations?', 'You can get a temporary email address with Temp Email, build an ATS-friendly resume with the Resume Builder, and make invoices, quotes and receipts with the Invoice Maker.'],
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
  'resume-maker': ['How to make your resume', ['Pick a template. ATS Classic and ATS Modern are single-column layouts that applicant tracking systems read easily.', 'Fill in each section: contact details, summary, experience, education, skills, projects, certificates and languages. Add or hide sections as you need.', 'Watch the live ATS score and the preview update as you type. The tips point out missing keywords, weak bullet points and empty sections.', 'Download a PDF to apply, or a Word file if you want to edit it later. Your draft stays saved in your browser.'], 'A good resume is short, specific and easy to scan. Start each bullet with a strong verb, add a number wherever you can, and match the words in the job post. The <a href="/blog/resume-maker-guide">Resume Builder guide</a> walks through every section with examples.'],
  'temp-mail': ['How Temp Email works', ['Open the page and a new disposable address is ready. Copy it with one tap.', 'Paste it into the sign-up form, newsletter or free trial that asks for an email.', 'New messages appear here within a few seconds. One-time codes are shown large with a copy button, and verification links get their own button.', 'When the timer ends, the address and its messages are deleted. You can add time while it is open, up to 1 hour.'], 'Use a temp email to keep spam out of your real inbox when a site asks for an address you will only need once. Do not use it for banking, payments or any account you want to recover later. Read <a href="/blog/what-is-temp-email">What is a temp email?</a> to learn when it helps and when it does not.'],
};
const introHtml = k => INTRO[k] ? `<section class="faq-seo" aria-labelledby="howH-${k}"><h2 id="howH-${k}">${esc(INTRO[k][0])}</h2><ol>${INTRO[k][1].map(t => `<li>${esc(t)}</li>`).join('')}</ol><p>${INTRO[k][2]}</p></section>` : '';
const PAGES = [
  { file: 'index.html', ads: true, path: '/', title: 'Free Temp Email, Resume Builder & Invoice Maker | Easytoolkit', desc: 'Free temp email, resume builder, invoice maker and 200+ online calculators in one place. Free for lifetime, no sign-up, works on any device.', type: 'home', faq: 'home', pri: '1.0' },
  { file: 'temp-mail.html', path: '/temp-mail', title: 'Temp Mail: Free Temporary Email for OTP Codes | Easytoolkit', desc: 'Get a free temp mail address in one tap. Receive OTP codes and verification links in this temporary email inbox, then it deletes itself. No sign-up.', type: 'app', name: 'Temp Email', cat: 'UtilitiesApplication', faq: 'temp-mail', pri: '0.9' },
  { file: 'resume-maker.html', ads: true, path: '/resume-maker', title: 'Free Resume Builder: ATS Resume in PDF or Word | Easytoolkit', desc: 'Free online resume builder with ATS-friendly templates. Every section, photo and signature, 4 templates, live ATS score. Download PDF or Word. No sign-up.', type: 'app', name: 'Resume Builder', cat: 'BusinessApplication', faq: 'resume-maker', pri: '0.9' },
  { file: 'invoice-maker.html', ads: true, path: '/invoice-maker', title: 'Free Invoice Maker: Create an Invoice PDF Online | Easytoolkit', desc: 'Free invoice maker and generator. Logo, tax, discount, 4 templates, PAID stamp. Download PDF or print. No sign-up, no watermark.', type: 'app', name: 'Invoice Maker', cat: 'BusinessApplication', faq: 'invoice-maker', pri: '0.9' },
  { file: 'temp-number.html', path: '/temp-number', title: 'Temp Number for OTP (Coming Soon) | Easytoolkit', desc: 'Free temporary phone numbers for receiving OTP codes are coming soon to Easytoolkit.', type: 'app', name: 'Temp Number', cat: 'UtilitiesApplication', noindex: true },
  { file: 'about.html', path: '/about', title: 'About Easytoolkit: Free Online Tools and Calculators', desc: 'Easytoolkit is a free toolkit of online calculators and everyday tools. Free for lifetime, no sign-up, built for every device.', type: 'legal', pri: '0.3' },
  { file: 'privacy.html', path: '/privacy', title: 'Privacy Policy | Easytoolkit', desc: 'How Easytoolkit handles your data: what stays on your device, how Temp Email works, and how cookies and advertising are used.', type: 'legal', pri: '0.2' },
  { file: 'terms.html', path: '/terms', title: 'Terms of Use | Easytoolkit', desc: 'The terms for using Easytoolkit: free tools and calculators, what the results are for, and the limits of our responsibility.', type: 'legal', pri: '0.2' },
  { file: 'contact.html', path: '/contact', title: 'Contact Easytoolkit: Questions, Ideas and Corrections', desc: 'How to reach the Easytoolkit team with questions, ideas or bug reports.', type: 'legal', pri: '0.2' },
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
<h2>What you can do here</h2><ul><li><a href="/finance-calculators">Money &amp; finance</a>: mortgage, loan, interest, retirement, tax and paycheck calculators.</li><li><a href="/health-calculators">Health &amp; fitness</a>: BMI, calories, body fat, pregnancy and due date.</li><li><a href="/math-calculators">Math</a>: percentages, fractions, scientific, statistics and geometry.</li><li><a href="/date-time-calculators">Date &amp; time</a>: age, days between dates, time zones and countdowns.</li><li><a href="/home-calculators">Home &amp; DIY</a>, <a href="/science-calculators">science</a>, <a href="/auto-calculators">auto</a>, <a href="/developer-tools">tech</a> and <a href="/everyday-calculators">everyday</a> tools.</li><li>Free apps: <a href="/invoice-maker">Invoice Maker</a>, <a href="/resume-maker">Resume Builder</a> and <a href="/temp-mail">Temp Email</a>.</li></ul>
<h2>How we build each tool</h2><p>Every calculator shows its formula, a step-by-step how-to, a worked example and answers to common questions. The numbers are checked against known values with automated tests every time the site is updated. Rules that change every year, such as US tax brackets and retirement limits, are updated from official sources like the IRS.</p><p>Each page also explains when to use the tool, what the result means and which mistakes to avoid. The <a href="/blog">blog</a> answers bigger questions that need more than one calculator, and its figures come from the same formulas as the tools.</p>
<h2>Your privacy</h2><p>Calculators run inside your browser, so the numbers you type are not sent to us. Drafts in the Resume Builder and Invoice Maker are saved only on your own device. Read the <a href="/privacy">privacy policy</a> for details.</p>
<h2>Get in touch</h2><p>Found a bug, a wrong figure or a tool we should add? <a href="/contact">Contact us</a>. We read every message and fix corrections quickly.</p>
<h2>Follow us</h2>${social(true)}`],
  'privacy.html': ['Privacy Policy', `
<p>Last updated: ${today}</p>
<p>Easytoolkit ("we") respects your privacy. This policy explains what happens to your data when you use ${esc(SITE.url.replace(/^https?:\/\//, ''))}.</p>
<h2>No accounts</h2><p>We never ask you to sign up or log in, and we do not collect your name or contact details to use our tools.</p>
<h2>Data that stays on your device</h2><p>Calculators run in your browser. The Resume Builder and Temp Email save your work in your browser's local storage so it is still there when you come back. You can clear it at any time from the tool or your browser settings.</p>
<h2>Temp Email</h2><p>Temporary inboxes are provided by Guerrilla Mail. Emails sent to your temporary address are handled by that service under its own privacy terms, and the address is deleted when its timer ends.</p>
<h2>Cookies and advertising</h2><p>We use Google AdSense, and pages that can show ads load a script from Google. Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this and other websites. Google's advertising cookies let it and its partners serve ads to you based on those visits. You can opt out of personalised advertising at <a href="https://adssettings.google.com" rel="noopener">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices" rel="noopener">aboutads.info</a>. Visitors in the EEA, UK and Switzerland are asked for consent before personalised ads are shown. Learn more in <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses data from partner sites</a>.</p>
<h2>Analytics</h2><p>We use Vercel Web Analytics to count page views and see which pages and websites visitors come from. It sets no cookies and shows us totals, not individual people. The numbers you type into a tool are never part of it.</p>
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
<h2>Follow us</h2><p>New tools and short tips go out on our pages.</p>${social(true)}
<h2>Suggest a tool</h2><p>Tell us what you want to calculate and why. Popular requests are added first.</p>
<h2>Report a wrong result</h2><p>If a calculator gives a number you think is wrong, send us the page link, the values you entered and the result you expected. We check the formula against official sources and fix it quickly. Each calculator page also shows its formula, so you can check the math yourself.</p>
<h2>Before you write</h2><ul><li>Most questions about a tool are answered on its page, in the FAQ, common mistakes and tips.</li><li>We never ask for passwords, payment details or personal documents. Easytoolkit has no accounts, so there is nothing to log in to.</li><li>We cannot give personal financial, tax, legal or medical advice. For those decisions, please talk to a qualified professional.</li></ul>
<h2>Business and advertising</h2><p>For partnerships, press or advertising questions, email the same address with "Business" in the subject line.</p>
<h2>Popular tools</h2><p>While you're here: <a href="/mortgage-calculator">Mortgage Calculator</a>, <a href="/bmi-calculator">BMI Calculator</a>, <a href="/percentage-calculator">Percentage Calculator</a>, <a href="/age-calculator">Age Calculator</a>, <a href="/invoice-maker">Invoice Maker</a> and <a href="/resume-maker">Resume Builder</a>.</p>`],
};
const legalTpl = (h, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(h)}</title>
<meta name="description" content="">
${headLinks}
${cssLinks}
<style>.txt{max-width:808px;padding-top:36px}.txt h2{font-size:25px;margin:40px 0 8px}.txt p,.txt li{color:#38463E}.txt li{margin:6px 0}.txt ul{padding-left:22px}.ptop .w{max-width:var(--mw,808px);padding-top:22px;padding-bottom:36px}.ptop h1{margin-top:22px}</style>
</head>
<body>
${header('')}
<main id="main"><div class="ptop"><div class="w">${crumbs([['Home', '/'], [esc(h)]])}<h1>${esc(h)}</h1></div></div>
<div class="w txt">${body}</div></main>
${footer()}
</body>
</html>
`;
for (const [f, [h, body]] of Object.entries(LEGAL)) write(f, legalTpl(h, body));
write('404.html', legalTpl('Page not found', `<p>This page has moved or never existed. Search for the tool you wanted, or start from one of these.</p><form action="/" method="get" class="find" style="width:auto;max-width:480px;margin:20px 0"><label for="q404" class="sronly">Search tools</label><input id="q404" name="q" type="search" placeholder="Search calculators and tools"><button class="kbtn eq" style="width:auto;padding:0 18px;margin:4px;height:42px;min-height:42px;color:var(--ink)">Find</button></form><p><a href="/temp-mail">Temp Email</a>, <a href="/resume-maker">Resume Builder</a>, <a href="/invoice-maker">Invoice Maker</a> or <a href="/#calculators">all calculators</a></p>`).replace('<meta name="description" content="">','<meta name="description" content="Page not found."><meta name="robots" content="noindex">'));

// ---------- 3. SEO + ads injection into every page ----------
const adsHead = SITE.adsenseClient
  // The ad script is heavy (about 260 KB), so it starts with the visitor's first scroll, tap or key, or after 6 seconds. The meta tag identifies the site to AdSense.
  ? `<meta name="google-adsense-account" content="${esc(SITE.adsenseClient)}"><script>(function(d,w){d.documentElement.classList.add('ads-on');var on=0,ev=['scroll','pointerdown','touchstart','keydown'];function go(){if(on)return;on=1;ev.forEach(function(e){w.removeEventListener(e,go)});var s=d.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(SITE.adsenseClient)}';d.head.appendChild(s)}ev.forEach(function(e){w.addEventListener(e,go,{passive:true})});w.addEventListener('load',function(){setTimeout(go,6000)})})(document,window)</script>`
  : '';
// Google does not allow ads on navigation, legal, unfinished or email pages, so those pages carry no ad code at all.
const noAds = h => { if (adsHead) h = h.replace('\n' + adsHead, ''); return h.replace(/\n?<!--adsjs-->[\s\S]*?<!--\/adsjs-->/, ''); };
const adsCss = `<style>.ad-slot{display:none}.ads-on .ad-slot[data-ad-slot]:not([data-ad-slot=""]){display:block;min-height:280px;margin:24px auto;max-width:1240px;text-align:center}.ads-on .ad-slot[data-ad-slot]:not([data-ad-slot=""])::before{content:"Advertisement";display:block;font-size:14px;color:#526058}</style>`;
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
  const short = n => n.replace(/ Calculator$/, '');
  const popular = ['mortgage-calculator', 'percentage-calculator', 'bmi-calculator', 'age-calculator', 'loan-calculator', 'compound-interest-calculator', 'income-tax-calculator', 'currency-calculator'].map(s => by[s]).filter(Boolean);
  const popHtml = popular.map(c => `<a class="kbtn" href="/${c.slug}">${esc(short(c.name))}</a>`).join('');
  const catTabs = CALC.cats.map(ct => `<button type="button" role="tab" data-cat="${ct.id}" aria-selected="false" aria-controls="p-${ct.id}" id="t-${ct.id}">${esc(ct.name)} <span>${ct.list.length}</span></button>`).join('');
  const catPanels = CALC.cats.map(ct => `<div class="panel" data-cat="${ct.id}" id="p-${ct.id}" role="tabpanel" aria-labelledby="t-${ct.id}"><h3><a href="${ct.path}">${esc(ct.name)}</a></h3><p>${esc(ct.blurb)}</p><div class="tl">${ct.list.map(c => `<a href="/${c.slug}">${esc(short(c.name))}</a>`).join('')}</div><a class="kbtn al" href="${ct.path}">Browse with descriptions</a></div>`).join('');
  const tools = L.map(c => ({ n: c.name.replace(/ Calculator$/, ''), s: c.short, u: '/' + c.slug, k: norm(c.keywords.join(' ') + ' ' + c.name), ...(popular.includes(c) ? { p: 1 } : {}) })).concat([{ n: 'Temp Email', s: 'Disposable inbox that deletes itself', u: '/temp-mail', p: 1, k: 'temp mail tempmail temporary email disposable throwaway otp inbox' }, { n: 'Resume Builder', s: 'ATS-friendly resume in PDF or Word', u: '/resume-maker', k: 'resume maker cv curriculum vitae job builder ats' }, { n: 'Invoice Maker', s: 'Free invoice, quote and receipt generator with PDF download', u: '/invoice-maker', k: 'invoice generator bill receipt quote estimate billing template pdf' }]);
  function norm(s) { return s.toLowerCase().replace(/[^a-z0-9% ]+/g, ' '); }
  write('index.html', read('src/tpl6.html').replace('/*TOOLS*/[]', () => json(tools).replace(/\u003c/g, '<')).replaceAll('<!--POPULAR-->', popHtml).replace('<!--CATTABS-->', catTabs).replace('<!--CATPANELS-->', catPanels).replace(/__COUNT__/g, String(CALC.count)));
}

for (const pg of PAGES) {
  let h = read(pg.file);
  const url = abs(pg.path);
  const ld = [];
  if (pg.type === 'home') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url, potentialAction: { '@type': 'SearchAction', target: abs('/?q={search_term_string}'), 'query-input': 'required name=search_term_string' } });
    ld.push({ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url, logo: abs('/assets/icon-512.png'), sameAs: SITE.social.map(x => x[2]) });
  }
  if (pg.type === 'app') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: pg.name, url, applicationCategory: pg.cat, operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: pg.desc });
    ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: pg.name, item: url }] });
  }
  if (pg.faq) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ[pg.faq].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

  const seo = `<!--seo-->
<link rel="canonical" href="${url}">
<meta name="robots" content="${pg.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">${pg.type === 'home' && SITE.bingVerify ? `\n<meta name="msvalidate.01" content="${SITE.bingVerify}">` : ''}
${headLinks}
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
  // shared header, footer, stylesheet
  const fill = (k, v) => { h = h.replace(new RegExp(`<!--${k}-->[\\s\\S]*?<!--/${k}-->`), () => `<!--${k}-->${v}<!--/${k}-->`); };
  fill('css', cssLinks); fill('acss', css('app.css')); fill('hdr', header(pg.path, pg.type !== 'home')); fill('back', back()); fill('crumb', crumbs([['Home', '/'], [esc(pg.name || '')]]));
  fill('ftr', footer(pg.path === '/temp-mail' ? 'Inbox service by <a href="https://www.guerrillamail.com" target="_blank" rel="noopener">Guerrilla Mail</a>.' : pg.path === '/temp-number' ? 'Messages older than 10 minutes are hidden automatically.' : ''));
  // FAQ block (visible, matches structured data)
  h = h.replace(/\n?<!--faq-->[\s\S]*?<!--\/faq-->/, '');
  if (pg.type === 'home') h = h.replace('<!--FAQSLOT-->', `<!--faq-->${faqHtml(FAQ.home)}<!--/faq-->`);
  else if (pg.faq) h = h.replace(/(\n?<!--ftr-->)/, `\n<!--faq-->${introHtml(pg.faq)}${faqHtml(FAQ[pg.faq])}<!--/faq-->$1`);
  // ad loader
  h = h.replace(/\n?<!--adsjs-->[\s\S]*?<!--\/adsjs-->/, '');
  if (adsBody) h = h.replace('</body>', `<!--adsjs-->${adsBody}<!--/adsjs-->\n</body>`);
  write(pg.file, pg.ads ? h : noAds(h));
}

import { buildBlog } from './blog.mjs';
import { calcPosts } from './blog-calc.mjs';
const BLOG = await buildBlog({ SITE, esc, json, abs, write, today, adsCss, adsHead, adsBody, noAds, ROOT, extra: async () => { const r = await calcPosts({ ROOT, esc }); for (const m of r.problems) console.warn('blog:', m); return r.posts; } });

// ---------- 3b. visitor sitemap page (/sitemap) ----------
{
  const li = (href, text) => `<li><a href="${href}">${esc(text)}</a></li>`;
  const sec = (title, items, hub) => `<section class="sm"><h2>${hub ? `<a href="${hub}">${esc(title)}</a>` : esc(title)}</h2><ul>${items.join('')}</ul></section>`;
  const tools = CALC.cats.map(c => sec(c.name, [...c.list].sort((a, b) => a.name.localeCompare(b.name)).map(t => li('/' + t.slug, t.name)), c.path)).join('');
  const body = `<style>:root{--mw:1200px}.txt{max-width:1200px}.smw{columns:3 270px;column-gap:32px;margin-top:32px}.sm{margin:0 0 26px}.sm h2{margin:0 0 8px;font-size:21px;break-after:avoid}.sm li{break-inside:avoid}.sm ul{list-style:none;margin:0;padding:0}.sm li{padding:3px 0;line-height:1.45;font-size:15.5px}.sm a{text-decoration:none}.sm a:hover{text-decoration:underline}</style>
<p>Every page on Easytoolkit in one place: ${CALC.count} free calculators and tools, the guides that explain them, and our company pages. Looking for the search-engine version? It is at <a href="/sitemap.xml">sitemap.xml</a>.</p>
<div class="smw">${sec('Free tools', [li('/temp-mail', 'Temp Email'), li('/resume-maker', 'Resume Builder'), li('/invoice-maker', 'Invoice Maker')])}
${sec('Blog', [li('/blog', 'All articles'), ...BLOG.posts.map(p => li('/blog/' + p.slug, p.h1))])}
${sec('Company', [li('/about', 'About'), li('/contact', 'Contact'), li('/privacy', 'Privacy Policy'), li('/terms', 'Terms of Use'), li('/sitemap.xml', 'XML sitemap')])}
${tools}</div>`;
  write('sitemap.html', legalTpl('Sitemap', body).replace('<meta name="description" content="">', `<meta name="description" content="${esc(`Every Easytoolkit page in one place: ${CALC.count} free calculators and tools, guides, Temp Email, Resume Builder and Invoice Maker.`)}">`).replace('</head>', `<link rel="canonical" href="${abs('/sitemap')}">\n</head>`));
  PAGES.push({ file: 'sitemap.html', path: '/sitemap', pri: '0.4', type: 'sitemap-page' });
}

// ---------- 4. sitemap, robots, ads.txt, manifest ----------
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...PAGES.filter(p => !p.noindex), ...CALC.pages, ...BLOG.pages].map(p => `  <url><loc>${abs(p.path)}</loc><lastmod>${p.mod || today}</lastmod><priority>${p.pri}</priority></url>`).join('\n')}\n</urlset>\n`);
if (SITE.indexNowKey) write(`${SITE.indexNowKey}.txt`, SITE.indexNowKey);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
write('ads.txt', SITE.adsenseClient ? `google.com, ${SITE.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n` : `# Add your AdSense line here after approval, e.g.\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n`);
write('site.webmanifest', JSON.stringify({ name: SITE.name, short_name: SITE.name, start_url: '/', display: 'standalone', background_color: '#FFFFFF', theme_color: '#FFFFFF', icons: [{ src: '/assets/favicon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 1));
console.log('done');
