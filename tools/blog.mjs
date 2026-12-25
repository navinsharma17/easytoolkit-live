// Blog posts. Each post is a static page in the shared site theme, with Article + FAQ + Breadcrumb JSON-LD.
// Called from build.mjs. Add a post by pushing another object into POSTS.
import fs from 'node:fs';
import { shareBlock, shareScript } from './share.mjs';
import { headLinks, cssLinks, header, footer, crumbs } from './chrome.mjs';
export async function buildBlog({ SITE, esc, json, abs, write, today, adsCss, adsHead, adsBody, noAds, ROOT, extraPosts = [], extra = null }) {
  fs.mkdirSync(ROOT + 'blog', { recursive: true });

  const POSTS = [{
    slug: 'what-is-temp-email',
    title: 'What Is a Temp Email? How It Works, When to Use It and When Not To (2026 Guide)',
    h1: 'What is a temp email, and how do you use one safely?',
    desc: 'A plain-English guide to temporary email: how a disposable inbox works, 7 good uses, 5 times not to use one, and how to receive an OTP code in under a minute. Free, no sign-up.',
    keywords: 'temp email, temporary email, disposable email, 10 minute email, temp mail for OTP, burner email',
    og: '/assets/blog/og/what-is-temp-email.jpg',
    cat: 'temp-email',
    published: '2026-12-06',
    read: '7 min read',
    lede: 'A temp email is a real inbox that you do not have to keep. You get an address in one click, receive the message you need, then the address deletes itself. Here is how it works, what it is good for, and where it can bite you.',
    toc: [['what-it-is', 'What a temp email is'], ['how-it-works', 'How it works'], ['uses', '7 good uses'], ['avoid', '5 times not to use one'], ['steps', 'Get an OTP in under a minute'], ['vs', 'Temp email vs alias vs real inbox'], ['safety', 'Is it safe?'], ['faq', 'FAQ']],
    body: `
<h2 id="what-it-is">What a temp email is</h2>
<p>A <strong>temporary email address</strong> (also called a disposable, throwaway or burner email) is an inbox that exists for a short time. You do not sign up, choose a password or prove who you are. A random address appears, any mail sent to it shows up on screen, and after a set time the address and its messages are deleted.</p>
<p>It solves one problem: lots of websites ask for your email before they let you in, then fill your real inbox with marketing. A temp email lets you hand over an address that is real enough to receive a code or a link, without giving away the one you actually use.</p>

<h2 id="how-it-works">How a temp email works</h2>
<ol class="steps">
<li><strong>The service owns the mailbox.</strong> It runs mail servers for a pool of domains. When you ask for an address, it reserves a random name on one of those domains.</li>
<li><strong>Anything sent there lands in a public-facing inbox.</strong> A website sends its confirmation mail to your temp address like it would to any other. The service receives it and shows it to you, usually within seconds.</li>
<li><strong>A timer ends it.</strong> When the time is up, the address stops working and the messages are removed. On Easytoolkit you choose 2, 10 or 30 minutes, or 1 hour.</li>
</ol>
<p>Because the address belongs to the service and not to you, <em>anyone who knows the exact address could in principle read what arrives there</em>. That one fact decides when a temp email is a good idea and when it is not.</p>
<div class="cta"><div><b>Try it now</b><span>Get a working address in one click. No account, no limit on how many you make.</span></div><a class="kbtn go" href="/temp-mail">Open Temp Email </a></div>

<h2 id="uses">7 good uses for a temp email</h2>
<div class="grid2">
<div class="pc ok"><b>Sign-ups you will use once</b><p>Download a PDF, read a gated article or join a one-off giveaway without handing over your real address.</p></div>
<div class="pc ok"><b>Receiving an OTP or verification code</b><p>When a site just needs to confirm that an email exists, a temp inbox shows the code the moment it arrives.</p></div>
<div class="pc ok"><b>Free trials</b><p>Try a tool for a week without the follow-up "we miss you" emails for the next year.</p></div>
<div class="pc ok"><b>Testing your own app</b><p>Developers and testers can check a sign-up flow, a welcome mail or a password reset without creating dozens of real mailboxes.</p></div>
<div class="pc ok"><b>Wi-Fi and public portals</b><p>Hotel, airport and cafe portals often demand an email before they let you online.</p></div>
<div class="pc ok"><b>Comparing prices and offers</b><p>Some shops show a first-order code only after you give an email. Grab it, skip the list.</p></div>
<div class="pc ok"><b>Keeping spam out</b><p>Use a temp address on sites you do not trust, so a data leak there never reaches your real inbox.</p></div>
</div>

<h2 id="avoid">5 times not to use a temp email</h2>
<div class="grid2">
<div class="pc no"><b>Banking, payments and tax</b><p>If you can lose access, you can lose money. Use your real, secured email.</p></div>
<div class="pc no"><b>Accounts you want to keep</b><p>When the address expires, so does your way to reset the password. Games, shops with order history and social accounts need a permanent address.</p></div>
<div class="pc no"><b>Anything with personal or private data</b><p>Medical portals, legal documents and work accounts should never go to a shared-style inbox.</p></div>
<div class="pc no"><b>Government, school and employer forms</b><p>These often email you later. A deleted address means missed notices.</p></div>
<div class="pc no"><b>Anything that needs a refund or warranty later</b><p>The receipt and order mail would be gone when you need it. Keep those on a real address.</p></div>
</div>
<p class="note">Rule of thumb: <strong>if you will need to get back in next month, do not use a temp email.</strong> If you only need to get in once, it is a great fit.</p>

<h2 id="steps">How to get an OTP code in under a minute</h2>
<figure class="fig"><img src="/assets/shots/temp-email.webp" width="1000" height="900" alt="Easytoolkit Temp Email showing a temporary address, a countdown timer, an inbox with three messages and a detected verification code with a copy button" loading="lazy" decoding="async"><figcaption>Easytoolkit Temp Email with example messages: the address and timer on top, the inbox on the left, the detected code on the right.</figcaption></figure>
<ol class="steps">
<li><strong>Open <a href="/temp-mail">Easytoolkit Temp Email</a>.</strong> Your address is created automatically and shown at the top. Press <em>Copy</em>.</li>
<li><strong>Paste it into the sign-up form</strong> on the website that wants a code, then press its "send code" button.</li>
<li><strong>Watch the inbox.</strong> New mail appears within a few seconds. Codes are picked out and shown large with a copy button, and verification links get their own button.</li>
<li><strong>Need more time?</strong> Press <em>+10 min</em>. You can extend up to 1 hour in total.</li>
<li><strong>Done?</strong> Press <em>Delete now</em>, or just close the tab and let the timer finish.</li>
</ol>
<p>If the code does not arrive in a minute, press <em>Refresh</em>, then ask the site to resend it once. Some sites block known throwaway domains. In that case, try a new address, or use a different kind of address (see the next section).</p>

<h2 id="vs">Temp email vs email alias vs your real inbox</h2>
<div class="tw" tabindex="0" role="region" aria-label="Table"><table>
<thead><tr><th>Compare</th><th>Temp email</th><th>Email alias</th><th>Real inbox</th></tr></thead>
<tbody>
<tr><th scope="row">Setup</th><td>One click, no account</td><td>Needs an email provider or alias service</td><td>Already have it</td></tr>
<tr><th scope="row">Lasts</th><td>Minutes to an hour</td><td>Until you turn it off</td><td>Years</td></tr>
<tr><th scope="row">Can you reset a password later?</th><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><th scope="row">Privacy from the site</th><td>High</td><td>High</td><td>Low</td></tr>
<tr><th scope="row">Best for</th><td>One-time codes and trials</td><td>Accounts you keep but do not trust</td><td>Banking, work, anything important</td></tr>
</tbody></table></div>
<p>Aliases are the right answer when you want to keep an account long term. A temp email is the right answer when you do not.</p>

<h2 id="safety">Is a temp email safe?</h2>
<p>It is safe for the job it is made for: receiving something once, from a site you do not care about. It is <strong>not</strong> a place to keep anything private. Follow these habits:</p>
<ul class="ticks">
<li>Never send or receive passwords, bank details, ID scans or private documents through it.</li>
<li>Treat every message as public. Do not use a temp address for an account you cannot afford to lose.</li>
<li>Do not click links in mail you were not expecting, even in a disposable inbox.</li>
<li>Pick a short timer. A 10 minute address that is gone is safer than a 1 hour one that is not needed.</li>
</ul>
<p>It is legal to use a temp email to protect your privacy. It is not a way to dodge a site's rules, abuse free trials at scale or sign up under someone else's name.</p>

<h2 id="faq">Temp email FAQ</h2>
<div class="faqs">${'${FAQ}'}</div>

<div class="cta"><div><b>Ready to try it?</b><span>100% free for lifetime. No sign-up, no ads in the way, works on your phone.</span></div><a class="kbtn go" href="/temp-mail">Get a temp email </a></div>`,
    faq: [
      ['What is a temp email?', 'A temp email is a disposable address that works like a normal inbox for a short time. You use it to receive a code or a verification link, then it deletes itself.'],
      ['Is temp email free?', 'Yes. Easytoolkit Temp Email is 100% free for lifetime, needs no sign-up and has no limit on how many addresses you create.'],
      ['How long does a temp email last?', 'On Easytoolkit you choose 2, 10 or 30 minutes, or 1 hour. You can add time while the inbox is open, up to 1 hour in total. After that the address and its messages are deleted.'],
      ['Can I receive an OTP code with a temp email?', 'Yes, as long as the site accepts the address. New mail appears within a few seconds and codes are shown large with a copy button. A few sites block known disposable domains.'],
      ['Can I use a temp email for Facebook, Instagram or Google?', 'You can use one to look around, but do not use it for accounts you want to keep. When the address expires you lose the ability to reset the password, and big platforms often block disposable domains.'],
      ['Is a temp email anonymous?', 'It hides your real address from the site, but it is not a full privacy tool. Your connection can still be seen, and anyone who knows the exact address could read its mail. Never use it for anything private.'],
      ['What is the difference between a temp email and an alias?', 'A temp email disappears after a short time and cannot be used to recover an account later. An alias keeps forwarding to your real inbox until you switch it off, so it suits accounts you keep.'],
      ['Why did the website say my email is not allowed?', 'Some websites keep a block list of disposable email domains. Try a new address, wait a minute and retry, or use an email alias instead.'],
    ],
    related: [['/temp-mail', 'Temp Email', 'Free disposable inbox that deletes itself'], ['/resume-maker', 'Resume Builder', 'ATS-friendly resume in PDF or Word'], ['/invoice-maker', 'Invoice Maker', 'Invoices, quotes and receipts with PDF download'], ['/password-generator', 'Password Generator', 'Strong random passwords, made in your browser']],
  }];

  const moreBlock = (related, by) => `<h2>More free tools</h2>\n<div class="rel">${related.map(([u, n, d]) => `<a href="${u}">${esc(n)}<small>${esc(d)}</small></a>`).join('')}</div>\n<p class="by">${by}</p>`;
  Object.assign(POSTS[0], { after: moreBlock(POSTS[0].related, 'Written by the Easytoolkit team. This guide is general information. Temp email is not suitable for banking or private data.') });
  POSTS.push(...extraPosts, ...(extra ? await extra({}) : [])); // used only by tests to try a big list

  const foot = footer();
  // ---- blog listing: category chips, 3-column card grid, static pagination, auto thumbnails ----
  const CATS = {
    'temp-email': { name: 'Temp Email' }, resume: { name: 'Resume Builder' }, invoice: { name: 'Invoice Maker' },
    finance: { name: 'Money & Finance' }, health: { name: 'Health & Fitness' }, math: { name: 'Math' }, time: { name: 'Date & Time' },
    home: { name: 'Home & Construction' }, science: { name: 'Science & Engineering' }, auto: { name: 'Auto & Travel' }, tech: { name: 'Tech & Developer' }, life: { name: 'Everyday & Lifestyle' },
  };
  const PER_PAGE = 12; // 4 rows of 3
  const sorted = POSTS.slice().sort((a, b) => b.published.localeCompare(a.published));
  const fmt = d => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const cat = p => CATS[p.cat] ? p.cat : 'finance';
  // Cover images come from tools/covers.mjs. Every article needs one.
  const COVER_ALT = {
    'extra-mortgage-payments': 'Chart of a $300,000 mortgage balance falling to zero years earlier with $100 extra a month',
    'credit-card-minimum-payment': 'Two bars comparing how long a card takes to clear with the minimum payment and with a fixed payment',
    'start-investing-early': 'Chart of $300 a month growing until age 65 from four starting ages',
    'hourly-to-salary': 'Bar chart of yearly pay for hourly rates from $15 to $50',
    'stacked-discounts': 'A $100 price shown as 100 squares: 20 off, then 8 off, and 72 left to pay',
    'how-many-bags-of-concrete': 'A stack of the bags of concrete needed for a 10 by 10 foot base',
    'what-is-temp-email': 'Easytoolkit Temp Email with an address, a countdown and an inbox',
    'resume-maker-guide': 'A resume made with Easytoolkit Resume Builder',
    'invoice-maker-guide': 'An invoice made with Easytoolkit Invoice Maker',
  };
  const coverOf = p => `/assets/blog/cover/${p.slug}.webp`;
  const cover = (p, attr) => {
    if (!COVER_ALT[p.slug] || !fs.existsSync(ROOT + coverOf(p).slice(1))) console.warn(`MISSING COVER: ${p.slug} (add it to tools/covers.mjs and COVER_ALT)`);
    return `<img src="${coverOf(p)}" width="1600" height="900" alt="${esc(COVER_ALT[p.slug] || p.h1)}" ${attr}>`;
  };
  const card = (p, i) => `<li data-cat="${cat(p)}"><a href="/blog/${p.slug}">${cover(p, i ? 'loading="lazy"' : 'fetchpriority="high"')}<h2>${esc(p.h1)}</h2></a><p>${esc(p.desc)}</p><p class="mt"><span class="tg">${esc(CATS[cat(p)].name)}</span><span>${esc(p.read)}</span><time datetime="${p.published}">${fmt(p.published)}</time></p></li>`;
  const bySlug = new Map(POSTS.map(p => [p.slug, p]));
  const afterFor = p => {
    if (p.after) return p.after;
    const rp = (p.relPosts || []).map(s => bySlug.get(s)).filter(Boolean);
    const sug = rp.length ? `<h2>Keep reading</h2>\n<ul class="more">${rp.map(q => `<li><a href="/blog/${q.slug}">${esc(q.h1)}</a></li>`).join('')}</ul>` : '';
    const rt = (p.relTools || []).length ? `<h2>More free tools you might need</h2>\n<div class="rel">${p.relTools.map(([u, n, d]) => `<a href="${u}"><b>${esc(n)}</b><small>${esc(d.length > 92 ? d.slice(0, 90).replace(/\s+\S*$/, '') + '…' : d)}</small></a>`).join('')}</div>` : '';
    const hub = p.hub ? `<div class="cta"><div><b>Explore more ${esc(p.hub[1])}</b><span>Every tool is free, private and needs no sign-up.</span></div><a class="kbtn go" href="${p.hub[0]}">Browse all ${esc(p.hub[1])} </a></div>\n<p class="src">More reading: <a href="/blog">all articles</a></p>` : '';
    return `<section class="nx" aria-label="Suggestions">${sug}${rt}${hub}<p class="by">${esc(p.by || '')}</p></section>`;
  };
  const out = [];
  for (const p of POSTS) {
    const path = '/blog/' + p.slug;
    const faq = p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
    const body = p.body.replace('${FAQ}', faq);
    const ld = [
      { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, datePublished: p.published, dateModified: p.updated || p.published, inLanguage: 'en', mainEntityOfPage: abs(path), image: [abs(p.og), abs(coverOf(p))], keywords: p.keywords, author: { '@type': 'Organization', name: SITE.name, url: abs('/') }, publisher: { '@type': 'Organization', name: SITE.name, url: abs('/'), logo: { '@type': 'ImageObject', url: abs('/assets/icon-512.png') } } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: 'Blog', item: abs('/blog') }, { '@type': 'ListItem', position: 3, name: p.h1, item: abs(path) }] },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ];
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${abs(path)}">
${p.preload ? `<link rel="preload" as="image" href="${p.preload}">` : ''}
${headLinks}
<meta property="og:type" content="article"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(p.og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(p.h1)}">
<meta property="article:published_time" content="${p.published}"><meta property="article:modified_time" content="${p.updated || p.published}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.desc)}"><meta name="twitter:image" content="${abs(p.og)}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
${cssLinks}
<link rel="stylesheet" href="/assets/blog.css">
${adsCss}${adsHead ? '\n' + adsHead : ''}
</head>
<body data-cat="${cat(p)}">
${header('/blog')}
<main id="main"><article>
<div class="ptop"><div class="w">${crumbs([['Home', '/'], ['Blog', '/blog'], [esc(p.crumb || 'Guide')]], '/blog')}
<div class="top"><div><h1>${esc(p.h1)}</h1>
<p class="meta"><span>By the Easytoolkit team</span><span>${p.updated ? 'Updated' : 'Published'} <time datetime="${p.updated || p.published}">${new Date(p.updated || p.published).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time></span><span>${esc(p.read)}</span></p>
${shareBlock({ url: abs(path), title: p.h1, image: abs(p.og) })}</div>
${cover(p, 'class="cover" fetchpriority="high"')}</div>
</div></div>
<div class="w bl"><nav class="toc" aria-label="Contents"><b>In this article</b><ol>${p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>
<div class="art"><p class="lede">${p.ledeHtml || esc(p.lede)}</p>
${p.pre || ''}
${body}
${shareBlock({ url: abs(path), title: p.h1, image: abs(p.og), full: true })}
${afterFor(p)}
</div></div></article>
</main>
${foot}
${shareScript}
${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
    write('blog/' + p.slug + '.html', html);
    out.push({ path, pri: '0.8', mod: p.updated || p.published });
  }

  const listing = (list, base, name, extraTitle, cur) => {
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    for (let n = 1; n <= pages; n++) {
      const slice = list.slice((n - 1) * PER_PAGE, n * PER_PAGE);
      const pathOf = k => k === 1 ? base : `${base}/page/${k}`;
      const path = pathOf(n);
      const title = `${name}${n > 1 ? ` (page ${n})` : ''}: ${extraTitle}`;
      const desc = `Extra mortgage payments, credit card minimums, investing, pay, discounts and DIY: practical articles with real worked numbers from Easytoolkit.${n > 1 ? ` Page ${n} of ${pages}.` : ''}`;
      const ld = [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: name, url: abs(path), description: desc, mainEntity: { '@type': 'ItemList', itemListElement: slice.map((p, i) => ({ '@type': 'ListItem', position: (n - 1) * PER_PAGE + i + 1, url: abs('/blog/' + p.slug), name: p.h1 })) } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: 'Blog', item: abs('/blog') }, ...(cur ? [{ '@type': 'ListItem', position: 3, name: CATS[cur].name, item: abs(base) }] : [])] },
      ];
      const win = []; for (let k = 1; k <= pages; k++) if (pages <= 30 || k === 1 || k === pages || Math.abs(k - n) <= 2) win.push(k);
      const pg = pages > 1 ? `<nav class="pg" aria-label="Pagination">${n > 1 ? `<a rel="prev" href="${pathOf(n - 1)}">Newer</a>` : '<span class="off">Newer</span>'}${win.map((k, i) => `${i && k - win[i - 1] > 1 ? '<span class="dots">…</span>' : ''}<a href="${pathOf(k)}"${k === n ? ' aria-current="page"' : ''}>${k}</a>`).join('')}${n < pages ? `<a rel="next" href="${pathOf(n + 1)}">Older</a>` : '<span class="off">Older</span>'}</nav>` : '';
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${abs(path)}">
${n > 1 ? `<link rel="prev" href="${abs(pathOf(n - 1))}">` : ''}${n < pages ? `<link rel="next" href="${abs(pathOf(n + 1))}">` : ''}
${headLinks}
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(POSTS[0].og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${abs(POSTS[0].og)}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
${cssLinks}
<link rel="stylesheet" href="/assets/blog.css">
${adsCss}${adsHead ? '\n' + adsHead : ''}
</head>
<body>
${header('/blog')}
<main id="main"><div class="ptop"><div class="w">${crumbs([['Home', '/'], ['Blog']])}
<h1>Easytoolkit blog</h1>
<p class="lead">Everyday money, work and home questions, answered with worked numbers. Every figure comes from the same calculators you can use on this site.</p></div></div>
<div class="w"><ul class="posts">${slice.map((p, i) => card(p, i)).join('')}</ul>
${pg}
</div></main>
${foot}
${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
      const file = (path.slice(1) + (path === '/blog' ? '/index' : '')) + '.html';
      fs.mkdirSync(ROOT + file.split('/').slice(0, -1).join('/'), { recursive: true });
      write(file, noAds(html)); // listing pages are navigation, so no ad code
      out.push({ path, pri: n === 1 ? '0.7' : '0.4' });
    }
  };
  listing(sorted, '/blog', 'Easytoolkit Blog', 'Money, Work and Home Questions Answered With Real Numbers', null);
  return { pages: out, posts: POSTS };
}
