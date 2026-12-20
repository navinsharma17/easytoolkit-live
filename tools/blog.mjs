// Blog posts. Each post is a static, dark page in the Temp Email page's look, with Article + FAQ + Breadcrumb JSON-LD.
// Called from build.mjs. Add a post by pushing another object into POSTS.
import fs from 'node:fs';
export async function buildBlog({ SITE, esc, json, abs, write, today, adsCss, adsHead, adsBody, ROOT, extraPosts = [], extra = null }) {
  fs.mkdirSync(ROOT + 'blog', { recursive: true });

  const IC = {
    user: `<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M18 8v6M15 11h6"/>`,
    key: `<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>`,
    clock: `<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>`,
    code: `<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>`,
    wifi: `<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10.5 10.5 0 0 1 13 0M8.5 16a6 6 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>`,
    tag: `<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>`,
    shield: `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>`,
    bank: `<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>`,
    acct: `<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.5 4-6.5 8-6.5s7.2 2 8 6.5"/>`,
    lock: `<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,
    file: `<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>`,
    rcpt: `<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>`,
  };
  const ico = k => `<span class="pi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg></span>`;
  const POSTS = [{
    slug: 'what-is-temp-email',
    title: 'What Is a Temp Email? How It Works, When to Use It and When Not To (2026 Guide)',
    h1: 'What is a temp email, and how do you use one safely?',
    desc: 'A plain-English guide to temporary email: how a disposable inbox works, 7 good uses, 5 times not to use one, and how to receive an OTP code in under a minute. Free, no sign-up.',
    keywords: 'temp email, temporary email, disposable email, 10 minute email, temp mail for OTP, fake email address, burner email',
    og: '/assets/blog/og-what-is-temp-email.png',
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
<figure class="fig"><img src="/assets/blog/how-temp-email-works.svg" width="960" height="240" alt="Diagram of a temp email in 4 steps: a site asks for your email, you paste the temp address, the code lands in the inbox, then the timer deletes it" loading="lazy" decoding="async"><figcaption>The whole flow takes under a minute.</figcaption></figure>
<ol class="steps">
<li><strong>The service owns the mailbox.</strong> It runs mail servers for a pool of domains. When you ask for an address, it reserves a random name on one of those domains.</li>
<li><strong>Anything sent there lands in a public-facing inbox.</strong> A website sends its confirmation mail to your temp address like it would to any other. The service receives it and shows it to you, usually within seconds.</li>
<li><strong>A timer ends it.</strong> When the time is up, the address stops working and the messages are removed. On Easytoolkit you choose 2, 10 or 30 minutes, or 1 hour.</li>
</ol>
<p>Because the address belongs to the service and not to you, <em>anyone who knows the exact address could in principle read what arrives there</em>. That one fact decides when a temp email is a good idea and when it is not.</p>
<div class="cta"><div><b>Try it now</b><span>Get a working address in one click. No account, no limit on how many you make.</span></div><a class="btn pri" href="/temp-mail">Open Temp Email <span aria-hidden="true">↗</span></a></div>

<h2 id="uses">7 good uses for a temp email</h2>
<div class="grid2">
<div class="pc ok">${ico("user")}<b>1. Sign-ups you will use once</b><p>Download a PDF, read a gated article or join a one-off giveaway without handing over your real address.</p></div>
<div class="pc ok">${ico("key")}<b>2. Receiving an OTP or verification code</b><p>When a site just needs to confirm that an email exists, a temp inbox shows the code the moment it arrives.</p></div>
<div class="pc ok">${ico("clock")}<b>3. Free trials</b><p>Try a tool for a week without the follow-up "we miss you" emails for the next year.</p></div>
<div class="pc ok">${ico("code")}<b>4. Testing your own app</b><p>Developers and testers can check a sign-up flow, a welcome mail or a password reset without creating dozens of real mailboxes.</p></div>
<div class="pc ok">${ico("wifi")}<b>5. Wi-Fi and public portals</b><p>Hotel, airport and cafe portals often demand an email before they let you online.</p></div>
<div class="pc ok">${ico("tag")}<b>6. Comparing prices and offers</b><p>Some shops show a first-order code only after you give an email. Grab it, skip the list.</p></div>
<div class="pc ok">${ico("shield")}<b>7. Keeping spam out</b><p>Use a temp address on sites you do not trust, so a data leak there never reaches your real inbox.</p></div>
</div>

<h2 id="avoid">5 times not to use a temp email</h2>
<div class="grid2">
<div class="pc no">${ico("bank")}<b>Banking, payments and tax</b><p>If you can lose access, you can lose money. Use your real, secured email.</p></div>
<div class="pc no">${ico("acct")}<b>Accounts you want to keep</b><p>When the address expires, so does your way to reset the password. Games, shops with order history and social accounts need a permanent address.</p></div>
<div class="pc no">${ico("lock")}<b>Anything with personal or private data</b><p>Medical portals, legal documents and work accounts should never go to a shared-style inbox.</p></div>
<div class="pc no">${ico("file")}<b>Government, school and employer forms</b><p>These often email you later. A deleted address means missed notices.</p></div>
<div class="pc no">${ico("rcpt")}<b>Anything that needs a refund or warranty later</b><p>The receipt and order mail would be gone when you need it. Keep those on a real address.</p></div>
</div>
<p class="note">Rule of thumb: <strong>if you will need to get back in next month, do not use a temp email.</strong> If you only need to get in once, it is a great fit.</p>

<h2 id="steps">How to get an OTP code in under a minute</h2>
<figure class="fig"><img src="/assets/blog/temp-email-tool.jpg" width="1770" height="1290" alt="Easytoolkit Temp Email showing a temporary address, a countdown timer, an inbox with three messages and a detected verification code with a copy button" loading="lazy" decoding="async"><figcaption>Easytoolkit Temp Email with example messages: the address and timer on top, the inbox on the left, the detected code on the right.</figcaption></figure>
<ol class="steps">
<li><strong>Open <a href="/temp-mail">Easytoolkit Temp Email</a>.</strong> Your address is created automatically and shown at the top. Press <em>Copy</em>.</li>
<li><strong>Paste it into the sign-up form</strong> on the website that wants a code, then press its "send code" button.</li>
<li><strong>Watch the inbox.</strong> New mail appears within a few seconds. Codes are picked out and shown large with a copy button, and verification links get their own button.</li>
<li><strong>Need more time?</strong> Press <em>+10 min</em>. You can extend up to 1 hour in total.</li>
<li><strong>Done?</strong> Press <em>Delete now</em>, or just close the tab and let the timer finish.</li>
</ol>
<p>If the code does not arrive in a minute, press <em>Refresh</em>, then ask the site to resend it once. Some sites block known throwaway domains. In that case, try a new address, or use a different kind of address (see the next section).</p>

<h2 id="vs">Temp email vs email alias vs your real inbox</h2>
<div class="tw"><table>
<thead><tr><th>&nbsp;</th><th>Temp email</th><th>Email alias</th><th>Real inbox</th></tr></thead>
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

<div class="cta"><div><b>Ready to try it?</b><span>100% free for lifetime. No sign-up, no ads in the way, works on your phone.</span></div><a class="btn pri" href="/temp-mail">Get a temp email <span aria-hidden="true">↗</span></a></div>`,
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
    related: [['/temp-mail', 'Temp Email', 'Free disposable inbox that deletes itself'], ['/resume-maker', 'Resume Maker', 'ATS-friendly resume in PDF or Word'], ['/invoice-maker', 'Invoice Maker', 'Invoices, quotes and receipts with PDF download'], ['/password-generator', 'Password Generator', 'Strong random passwords, made in your browser']],
  }];

  const moreBlock = (related, by) => `<h2>More free tools</h2>\n<div class="rel">${related.map(([u, n, d]) => `<a href="${u}">${esc(n)}<small>${esc(d)}</small></a>`).join('')}</div>\n<p class="by">${by}</p>`;
  Object.assign(POSTS[0], { preload: '/assets/blog/temp-email-hero.svg', pre: "<figure class=\"fig hero\"><img src=\"/assets/blog/temp-email-hero.svg\" width=\"960\" height=\"480\" alt=\"A temporary inbox receiving a verification code with a 9 minute countdown timer\" fetchpriority=\"high\" decoding=\"async\"></figure>\n<figure class=\"fig\"><img src=\"/assets/blog/temp-email-at-a-glance.svg\" width=\"960\" height=\"300\" alt=\"Temp email at a glance: good for one-time codes, free trials, sign-up walls and spam; not for banking, accounts you keep, private data or refunds\" loading=\"lazy\" decoding=\"async\"><figcaption>Temp email at a glance.</figcaption></figure>", after: moreBlock(POSTS[0].related, 'Written by the Easytoolkit team. This guide is general information. Temp email is not suitable for banking or private data.') });
  POSTS.push(...extraPosts, ...(extra ? await extra({ ico }) : [])); // used only by tests to try a big list

  const css = `
:root{--ink:#fff;--mut:rgba(255,255,255,.72)}
.art{max-width:760px;margin:0 auto;padding:6px max(4vw,22px) 0}
.crumb{font-size:14px;color:var(--mut);margin:18px 0 6px}.crumb a{color:#7DBBFF;text-decoration:none}.crumb a:hover{text-decoration:underline}
.art h1{font:500 clamp(30px,5vw,48px)/1.08 Inter,sans-serif;letter-spacing:-.04em;margin:10px 0 14px;background:linear-gradient(180deg,#fff,rgba(255,255,255,.74));-webkit-background-clip:text;background-clip:text;color:transparent}
.meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:var(--mut);margin:0 0 20px}.meta span+span::before{content:"·";margin-right:14px;opacity:.6}@media(max-width:600px){.meta span+span::before{display:none}}
.lede{font-size:clamp(18px,2.2vw,20px);line-height:1.6;color:rgba(255,255,255,.86);margin:0 0 24px}
.toc{border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.035);border-radius:18px;padding:16px 20px;margin:0 0 30px}
.toc b{display:block;font-weight:500;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin-bottom:8px}
.toc ol{margin:0;padding-left:20px;columns:2;column-gap:28px}@media(max-width:600px){.toc ol{columns:1}}
.toc li{padding:3px 0}.art .toc a{color:#fff;text-decoration:none}.art .toc a:hover{color:#7DBBFF}
.art h2{font:500 clamp(24px,3.4vw,30px)/1.2 Inter,sans-serif;letter-spacing:-.03em;margin:46px 0 14px;scroll-margin-top:20px}
.art p,.art li{font-size:17px;line-height:1.75;color:rgba(255,255,255,.8)}.art p{margin:0 0 16px}
.art strong{color:#fff;font-weight:500}.art a{color:#6FB6FF}
.steps{padding-left:0;list-style:none;counter-reset:s;display:grid;gap:12px;margin:0 0 18px}
.steps li{counter-increment:s;position:relative;padding:14px 16px 14px 56px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);border-radius:16px}
.steps li::before{content:counter(s);position:absolute;left:14px;top:13px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:500 14px Outfit,Inter,sans-serif;background:linear-gradient(180deg,#0569FF,#36A4FF);color:#fff}
.ticks{list-style:none;padding:0;margin:0 0 16px;display:grid;gap:8px}.ticks li{position:relative;padding-left:30px}.ticks li::before{content:"✓";position:absolute;left:0;color:#2BD98A;font-weight:600}
.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 18px}@media(max-width:640px){.grid2{grid-template-columns:minmax(0,1fr)}}
.pc{border-radius:16px;padding:16px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03)}
.pc b{display:block;font-weight:500;font-size:16.5px;color:#fff;margin-bottom:4px}.pc p{margin:0;font-size:15px;line-height:1.6;color:var(--mut)}
.pc.ok{border-color:rgba(54,164,255,.28);background:linear-gradient(180deg,rgba(5,105,255,.12),rgba(255,255,255,.02))}
.pc.no{border-color:rgba(255,130,120,.28);background:linear-gradient(180deg,rgba(255,90,80,.09),rgba(255,255,255,.02))}
.bnav{display:flex;gap:8px;overflow-x:auto;max-width:1180px;margin:0 auto;padding:4px max(5vw,22px) 10px;scrollbar-width:none}.bnav::-webkit-scrollbar{display:none}
.bnav a{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:99px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.03);color:#fff;text-decoration:none;font-size:14.5px;font-weight:500;transition:.15s}.bnav a:hover{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.25)}.bnav a[aria-current=page]{background:linear-gradient(180deg,#0569FF,#36A4FF);border-color:transparent}
.pcard{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:0;border:1px solid rgba(255,255,255,.11);border-radius:22px;overflow:hidden;background:rgba(255,255,255,.035);text-decoration:none;color:#fff!important;transition:border-color .25s,transform .3s}.pcard:hover{border-color:rgba(54,164,255,.5);transform:translateY(-3px)}
.pcard img{width:100%;height:100%;object-fit:cover;display:block;min-height:210px}.pcard .pt{padding:24px;display:flex;flex-direction:column;gap:10px;justify-content:center}
.pcard .tg{align-self:flex-start;font-size:12.5px;padding:4px 12px;border-radius:99px;border:1px solid rgba(54,164,255,.4);background:rgba(5,105,255,.14);color:#BFE0FF}.pcard h2{font:500 clamp(22px,3vw,28px)/1.2 Inter,sans-serif;letter-spacing:-.03em;margin:0}.pcard p{margin:0;color:var(--mut);font-size:15.5px;line-height:1.6}.pcard .mt{font-size:13.5px;color:var(--mut)}.pcard .rd{color:#7DBBFF;font-weight:500;font-size:15px}
@media(max-width:700px){.pcard{grid-template-columns:minmax(0,1fr)}.pcard img{min-height:0;aspect-ratio:2/1}}
.fig{margin:0 0 26px}.fig img{display:block;width:100%;height:auto;border-radius:20px;border:1px solid rgba(255,255,255,.1)}.fig figcaption{font-size:13.5px;color:var(--mut);margin-top:8px;text-align:center}.fig.hero{margin:0 0 28px}.fig.hero img{box-shadow:0 30px 80px -30px rgba(5,105,255,.7)}
.pi{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;margin-bottom:12px;background:rgba(5,105,255,.22);color:#8CC4FF}.pc.no .pi{background:rgba(255,90,80,.16);color:#FF9AA2}
.note{border-left:3px solid #36A4FF;background:rgba(5,105,255,.1);border-radius:0 14px 14px 0;padding:14px 18px}
.cta{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:30px 0;padding:20px 22px;border-radius:20px;border:1px solid rgba(54,164,255,.35);background:radial-gradient(80% 160% at 0 0,rgba(5,105,255,.35),transparent 70%),rgba(255,255,255,.03)}
.cta b{display:block;font-weight:500;font-size:19px}.cta span{color:var(--mut);font-size:15px}.cta>div{flex:1 1 260px}
.note,.cta,.ans,article p,article li{overflow-wrap:anywhere}.cta .btn{max-width:100%;white-space:normal}.cta>div{min-width:0}
.tw{overflow:auto;border:1px solid rgba(255,255,255,.1);border-radius:16px;margin:0 0 16px}
.tw table{border-collapse:collapse;width:100%;min-width:560px;font-size:15px}.tw th,.tw td{padding:12px 14px;text-align:left;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:top;color:rgba(255,255,255,.8)}
.tw thead th{background:#0b1424;color:#fff;font-weight:500}.tw tbody th{color:#fff;font-weight:500}.tw tr:last-child>*{border-bottom:0}
.faqs details{border:1px solid rgba(255,255,255,.1);border-radius:16px;background:rgba(255,255,255,.035);margin-bottom:10px;padding:2px 18px}.faqs details[open]{border-color:rgba(54,164,255,.35)}
.faqs summary{cursor:pointer;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:500;font-size:16.5px;list-style:none}.faqs summary::-webkit-details-marker{display:none}.faqs summary::after{content:"+";color:#36A4FF;font-size:22px;transition:transform .25s}.faqs details[open] summary::after{transform:rotate(45deg)}
.faqs p{margin:0 0 16px;font-size:16px}
.rel{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:0 0 10px}
.rel a{display:block;padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);text-decoration:none;color:#fff;font-weight:500;transition:.15s}.rel a:hover{border-color:rgba(54,164,255,.45);background:rgba(5,105,255,.1);transform:translateY(-2px)}.rel small{display:block;color:var(--mut);font-weight:400;font-size:13.5px}
.by{margin:36px 0 0;padding-top:18px;border-top:1px solid rgba(255,255,255,.1);font-size:14px;color:var(--mut)}
.bgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:6px 0 12px}
@media(max-width:980px){.bgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.bgrid{grid-template-columns:minmax(0,1fr)}}
.bcard{display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.11);border-radius:20px;overflow:hidden;background:rgba(255,255,255,.035);text-decoration:none;color:#fff!important;transition:border-color .25s,transform .3s,box-shadow .3s}
.bcard:hover{border-color:rgba(54,164,255,.5);transform:translateY(-4px);box-shadow:0 24px 50px -28px rgba(5,105,255,.9)}
.bcard img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:#04080f}
.bb{display:flex;flex-direction:column;gap:8px;padding:14px 16px 16px;flex:1}.bm{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--mut)}
.tg{padding:3px 10px;border-radius:99px;border:1px solid rgba(54,164,255,.4);background:rgba(5,105,255,.14);color:#BFE0FF;font-size:12px}
article .bgrid .tg{white-space:nowrap;line-height:1.4;padding:3px 10px;font-size:12px}article .bgrid .bm time{display:none}article .bgrid .bm{justify-content:flex-start}
.bcard h2{font:500 17.5px/1.3 Inter,sans-serif;letter-spacing:-.02em;margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bcard p{margin:0;font-size:14px;line-height:1.55;color:var(--mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bcard .rd{margin-top:auto;padding-top:4px;font-size:13.5px;color:#7DBBFF;font-weight:500}
.grid2 .pc:last-child:nth-child(odd){grid-column:1/-1}.nx{margin:44px 0 0;padding-top:8px}.nx h2{margin-top:30px}.nx .bgrid{grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:900px){.nx .bgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.nx .bgrid{grid-template-columns:minmax(0,1fr)}}
.fx{margin:0 0 18px;padding:16px 18px;border-radius:16px;border:1px solid rgba(54,164,255,.28);background:rgba(5,105,255,.08);font:500 15.5px/1.7 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#EAF4FF;white-space:pre-wrap;overflow-wrap:anywhere}
.src{font-size:14.5px;color:var(--mut)}
.rel small{display:block}.rel a b{display:block;font-weight:500}
header{max-width:1180px;margin:0 auto;padding-left:max(5vw,22px);padding-right:max(5vw,22px)}footer{max-width:1180px;margin:30px auto 0;padding-left:max(5vw,22px);padding-right:max(5vw,22px)}
`;

  const baseStyle = `:root{--bg:#000103;--mut:rgba(255,255,255,.7);--line:rgba(255,255,255,.11)}*{box-sizing:border-box;min-width:0}
body{margin:0;font:400 16px/1.6 Inter,system-ui,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:0 max(5vw,22px)}
header{display:flex;align-items:center;gap:12px;padding:16px 0}
.logo{display:flex;align-items:center;gap:9px;text-decoration:none;color:#fff;font:600 19px Inter,sans-serif;letter-spacing:-.03em}
.back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 16px 0 10px;border-radius:99px;border:1px solid var(--line);background:rgba(255,255,255,.04);font:500 14px Inter,sans-serif;text-decoration:none;color:#fff;white-space:nowrap}.back:hover{background:rgba(255,255,255,.1)}.hbk{display:flex;align-items:center;gap:12px}
.free{margin-left:auto;font-weight:500;font-size:13px;color:#fff;padding:9px 14px;border-radius:99px;background:linear-gradient(180deg,#0569FF,#36A4FF)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 20px;border-radius:99px;border:1px solid var(--line);color:#fff;text-decoration:none!important;font-weight:500;font-size:15px;white-space:nowrap}
footer{display:flex;flex-wrap:wrap;gap:8px 18px;padding:26px 0 40px;font-size:14px;color:var(--mut)}footer a{color:inherit}footer a:hover{color:#fff}
@media(max-width:420px){.free{display:none}.back span{display:none}.back{padding:0 12px}}
${css}
`;
  const bnav = cur => `<nav class="bnav" aria-label="Site"><a href="/blog"${cur === 'blog' ? ' aria-current="page"' : ''}>Blog</a><a href="/temp-mail">Temp Email</a><a href="/resume-maker">Resume Maker</a><a href="/invoice-maker">Invoice Maker</a><a href="/">All calculators</a></nav>`;
  const backBtn = (href, label) => `<a class="back" href="${href}" aria-label="Back to ${label}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>${label}</span></a>`;
  const hdr = (href, label) => `<header><div class="hbk">${backBtn(href, label)}<a class="logo" href="/"><span class="mark"></span><span>Easytoolkit</span></a></div><span class="free">100% free · no sign-up</span></header>`;
  const foot = `<footer><span>© ${new Date().getFullYear()} Easytoolkit · 100% free for lifetime</span><a href="/blog">Blog</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/sitemap">Sitemap</a></footer>`;
  // ---- blog listing: category chips, 3-column card grid, static pagination, auto thumbnails ----
  const CATS = {
    'temp-email': { name: 'Temp Email', icon: 'mail', c1: '#0569FF', c2: '#36A4FF' },
    'resume': { name: 'Resume Maker', icon: 'file', c1: '#C9902A', c2: '#FFD27A' },
    'invoice': { name: 'Invoice Maker', icon: 'rcpt', c1: '#0A9FB5', c2: '#3FD6EA' },
    'finance': { name: 'Money & Finance', icon: 'bank', c1: '#1FA971', c2: '#4BE8A0' },
    'health': { name: 'Health & Fitness', icon: 'heart', c1: '#E0457B', c2: '#FF8FB3' },
    'math': { name: 'Math', icon: 'sigma', c1: '#7A52F4', c2: '#B79BFF' },
    'time': { name: 'Date & Time', icon: 'clock', c1: '#0A9FB5', c2: '#3FD6EA' },
    'home': { name: 'Home & Construction', icon: 'house', c1: '#D9822B', c2: '#FFC27A' },
    'science': { name: 'Science & Engineering', icon: 'flask', c1: '#0569FF', c2: '#36A4FF' },
    'auto': { name: 'Auto & Travel', icon: 'car', c1: '#D64545', c2: '#FF8A8A' },
    'tech': { name: 'Tech & Developer', icon: 'code', c1: '#2F6BFF', c2: '#7DA8FF' },
    'life': { name: 'Everyday & Lifestyle', icon: 'calc', c1: '#A33FD9', c2: '#D58CFF' },
    'calculators': { name: 'Calculators', icon: 'calc', c1: '#1FA971', c2: '#4BE8A0' },
    'apps': { name: 'Free Apps', icon: 'file', c1: '#0569FF', c2: '#36A4FF' },
  };
  // Listing category: the three app topics have one guide each, so they share one 'Free Apps' listing (avoids thin one-post pages)
  const LC = p => ['temp-email', 'resume', 'invoice'].includes(p.cat) ? 'apps' : p.cat;
  IC.heart = `<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>`;
  IC.sigma = `<path d="M18 5H6l6 7-6 7h12"/>`;
  IC.house = `<path d="M3 11l9-7 9 7v9H3zM9 20v-6h6v6"/>`;
  IC.flask = `<path d="M9 3h6M10 3v6L4.5 19a1.6 1.6 0 0 0 1.4 2.4h12.2a1.6 1.6 0 0 0 1.4-2.4L14 9V3M7.5 15h9"/>`;
  IC.car = `<path d="M4 16V12l2-5h12l2 5v4M3 16h18v3H3zM7 16v3M17 16v3M6 12h12"/>`;
  IC.mail = `<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>`;
  IC.calc = `<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8 11h1M12 11h1M16 11h0M8 15h1M12 15h1M16 15h0M8 18h8"/>`;
  const PER_PAGE = 12; // 4 rows of 3
  const sorted = POSTS.slice().sort((a, b) => b.published.localeCompare(a.published));
  const fmt = d => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const xml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const wrap = (t, max, lines) => { const w = t.split(/\s+/), out2 = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > max && cur) { out2.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); } if (cur) out2.push(cur); if (out2.length > lines) { out2.length = lines; out2[lines - 1] = out2[lines - 1].replace(/[ ,.:;]*\S*$/, '') + '…'; } return out2; };
  const thumbFor = p => { // a unique, on-brand 16:9 thumbnail made from the post's title and topic
    if (p.thumb) return p.thumb;
    const c = CATS[p.cat] || CATS.calculators; const f = `assets/blog/thumbs/${p.slug}.svg`;
    fs.mkdirSync(ROOT + 'assets/blog/thumbs', { recursive: true });
    const ls = wrap(p.h1.replace(/[?]$/, ''), 18, 4);
    const F = 'font-family="Inter,Helvetica,Arial,sans-serif"';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360" role="img" aria-label="${xml(p.h1)}"><defs><radialGradient id="g" cx="75%" cy="100%" r="80%"><stop offset="0" stop-color="${c.c1}" stop-opacity=".6"/><stop offset="1" stop-color="${c.c1}" stop-opacity="0"/></radialGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.c1}"/><stop offset="1" stop-color="${c.c2}"/></linearGradient></defs><rect width="640" height="360" fill="#04080f"/><rect width="640" height="360" fill="url(#g)"/><g opacity=".22" fill="#5AB0FF">${[0, 1, 2, 3].map(i => [0, 1, 2, 3, 4].map(j => `<circle cx="${396 + j * 36}" cy="${28 + i * 36}" r="1.5"/>`).join('')).join('')}</g><g transform="translate(402 108)"><rect width="190" height="190" rx="44" fill="${c.c1}" fill-opacity=".14" stroke="${c.c2}" stroke-opacity=".45"/><rect x="22" y="22" width="146" height="146" rx="34" fill="${c.c1}" fill-opacity=".28" stroke="${c.c2}" stroke-opacity=".55"/><g transform="translate(47 47) scale(4.2)" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${IC[c.icon]}</g></g><g transform="translate(36 36)"><rect width="${26 + c.name.length * 9.6}" height="34" rx="17" fill="${c.c1}" fill-opacity=".2" stroke="${c.c2}" stroke-opacity=".5"/><text x="${(26 + c.name.length * 9.6) / 2}" y="22.5" text-anchor="middle" ${F} font-size="16" font-weight="500" fill="#fff">${xml(c.name)}</text></g><text ${F} font-size="34" font-weight="500" letter-spacing="-1" fill="#fff">${ls.map((l, i) => `<tspan x="36" y="${132 + i * 44}">${xml(l)}</tspan>`).join('')}</text><g transform="translate(36 316)"><circle cx="11" cy="11" r="8" fill="none" stroke="#fff" stroke-width="3.2"/><path d="M11 3a8 8 0 0 1 8 8" fill="none" stroke="${c.c2}" stroke-width="3.2"/><text x="30" y="16" ${F} font-size="16" font-weight="600" fill="#fff">Easytoolkit</text></g></svg>`;
    fs.writeFileSync(ROOT + f, svg);
    return '/' + f;
  };
  const card = p => `<a class="bcard" href="/blog/${p.slug}"><img src="${thumbFor(p)}" width="640" height="360" alt="${esc(p.h1)}" loading="lazy" decoding="async"><div class="bb"><div class="bm"><span class="tg">${esc((CATS[p.cat] || CATS.calculators).name)}</span><time datetime="${p.published}">${fmt(p.published)}</time></div><h2>${esc(p.h1)}</h2><p>${esc(p.desc)}</p><span class="rd">${esc(p.read)} · Read →</span></div></a>`;
  const usedCats = Object.keys(CATS).filter(k => sorted.some(p => LC(p) === k));
  const bySlug = new Map(POSTS.map(p => [p.slug, p]));
  const afterFor = p => {
    if (p.after) return p.after;
    const rp = (p.relPosts || []).map(s => bySlug.get(s)).filter(Boolean);
    const sug = rp.length ? `<h2>Keep reading</h2>\n<div class="bgrid">${rp.map(card).join('')}</div>` : '';
    const rt = (p.relTools || []).length ? `<h2>More free tools you might need</h2>\n<div class="rel">${p.relTools.map(([u, n, d]) => `<a href="${u}"><b>${esc(n)}</b><small>${esc(d.length > 92 ? d.slice(0, 90).replace(/\s+\S*$/, '') + '…' : d)}</small></a>`).join('')}</div>` : '';
    const hub = p.hub ? `<div class="cta"><div><b>Explore more ${esc(p.hub[1])}</b><span>Every tool is free, private and needs no sign-up.</span></div><a class="btn pri" href="${p.hub[0]}">Browse all ${esc(p.hub[1])} <span aria-hidden="true">↗</span></a></div>\n<p class="src">More reading: <a href="/blog/category/${LC(p)}">all ${esc((CATS[LC(p)] || CATS.calculators).name)} guides</a> · <a href="/blog">full blog</a></p>` : '';
    return `<section class="nx" aria-label="Suggestions">${sug}${rt}${hub}<p class="by">${esc(p.by || '')}</p></section>`;
  };
  const out = [];
  for (const p of POSTS) {
    const path = '/blog/' + p.slug;
    const faq = p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
    const body = p.body.replace('${FAQ}', faq);
    const ld = [
      { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, datePublished: p.published, dateModified: today, inLanguage: 'en', mainEntityOfPage: abs(path), image: [abs(p.og)], keywords: p.keywords, author: { '@type': 'Organization', name: SITE.name, url: abs('/') }, publisher: { '@type': 'Organization', name: SITE.name, url: abs('/'), logo: { '@type': 'ImageObject', url: abs('/assets/icon-512.png') } } },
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
<meta name="theme-color" content="#000103">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="article"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(p.og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(p.h1)}">
<meta property="article:published_time" content="${p.published}"><meta property="article:modified_time" content="${today}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.desc)}"><meta name="twitter:image" content="${abs(p.og)}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@400;500&display=swap" rel="stylesheet">
<style>
${baseStyle}</style>
<link rel="stylesheet" href="/assets/dark.css">
${adsCss}${adsHead ? '\n' + adsHead : ''}
</head>
<body><div class="aur" aria-hidden="true"></div>
${hdr('/blog', 'Blog')}
${bnav('')}
<main class="art">
<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/blog">Blog</a> › ${esc(p.crumb || 'Guide')}</nav>
<article>
<h1>${esc(p.h1)}</h1>
<p class="meta"><span>By the Easytoolkit team</span><span>Updated <time datetime="${today}">${new Date(today).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time></span><span>${esc(p.read)}</span></p>
<p class="lede">${p.ledeHtml || esc(p.lede)}</p>
${p.pre}
<nav class="toc" aria-label="Contents"><b>In this guide</b><ol>${p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>
${body}
${afterFor(p)}
</article>
</main>
${foot}
${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
    write('blog/' + p.slug + '.html', html);
    out.push({ path, pri: '0.8' });
  }

  const listing = (list, base, name, extraTitle, cur) => {
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    for (let n = 1; n <= pages; n++) {
      const slice = list.slice((n - 1) * PER_PAGE, n * PER_PAGE);
      const pathOf = k => k === 1 ? base : `${base}/page/${k}`;
      const path = pathOf(n);
      const title = `${name}${n > 1 ? ` (page ${n})` : ''}: ${extraTitle}`;
      const desc = `Plain-English guides from Easytoolkit${cur ? ` about ${(CATS[cur]).name}` : ''}. Free tools, no sign-up.${n > 1 ? ` Page ${n} of ${pages}.` : ''}`;
      const ld = [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: name, url: abs(path), description: desc, mainEntity: { '@type': 'ItemList', itemListElement: slice.map((p, i) => ({ '@type': 'ListItem', position: (n - 1) * PER_PAGE + i + 1, url: abs('/blog/' + p.slug), name: p.h1 })) } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') }, { '@type': 'ListItem', position: 2, name: 'Blog', item: abs('/blog') }, ...(cur ? [{ '@type': 'ListItem', position: 3, name: CATS[cur].name, item: abs(base) }] : [])] },
      ];
      const chips = `<nav class="bcats" aria-label="Topics"><a href="/blog"${!cur ? ' aria-current="page"' : ''}>All <span>${sorted.length}</span></a>${usedCats.map(k => `<a href="/blog/category/${k}"${cur === k ? ' aria-current="page"' : ''}>${esc(CATS[k].name)} <span>${sorted.filter(p => LC(p) === k).length}</span></a>`).join('')}</nav>`;
      const win = []; for (let k = 1; k <= pages; k++) if (pages <= 30 || k === 1 || k === pages || Math.abs(k - n) <= 2) win.push(k);
      const pg = pages > 1 ? `<nav class="pg" aria-label="Pagination">${n > 1 ? `<a rel="prev" href="${pathOf(n - 1)}">← Newer</a>` : '<span class="off">← Newer</span>'}${win.map((k, i) => `${i && k - win[i - 1] > 1 ? '<span class="dots">…</span>' : ''}<a href="${pathOf(k)}"${k === n ? ' aria-current="page"' : ''}>${k}</a>`).join('')}${n < pages ? `<a rel="next" href="${pathOf(n + 1)}">Older →</a>` : '<span class="off">Older →</span>'}</nav>` : '';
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
<meta name="theme-color" content="#000103">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(POSTS[0].og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${abs(POSTS[0].og)}">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@400;500&display=swap" rel="stylesheet">
<style>
${baseStyle}
.art.wide{max-width:1180px;padding-left:max(5vw,22px);padding-right:max(5vw,22px)}.art.wide .lede{max-width:720px;margin-bottom:18px}
.bcats{display:flex;gap:8px;overflow-x:auto;padding:2px 0 14px;scrollbar-width:none}.bcats::-webkit-scrollbar{display:none}
.bcats a{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:99px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.03);color:#fff;text-decoration:none;font-size:14.5px;font-weight:500;transition:.15s}.bcats a:hover{background:rgba(255,255,255,.09)}.bcats a span{font-size:12px;padding:1px 8px;border-radius:99px;background:rgba(255,255,255,.1)}
.bcats a[aria-current=page]{background:linear-gradient(180deg,#0569FF,#36A4FF);border-color:transparent}
.pg{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:28px 0 6px}
.pg a,.pg .off,.pg .dots{min-width:44px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;border-radius:99px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.03);color:#fff;text-decoration:none;font-size:14.5px;font-weight:500}.pg .off{opacity:.4}.pg .dots{border:0;background:none;min-width:auto;padding:0 4px}
.pg a:hover{background:rgba(255,255,255,.09)}.pg a[aria-current=page]{background:linear-gradient(180deg,#0569FF,#36A4FF);border-color:transparent}
.soon2{margin-top:26px;padding:16px 18px;border-radius:16px;border:1px dashed rgba(255,255,255,.18);color:var(--mut);font-size:15px}
</style>
<link rel="stylesheet" href="/assets/dark.css">
${adsCss}${adsHead ? '\n' + adsHead : ''}
</head>
<body><div class="aur" aria-hidden="true"></div>
${hdr('/', 'Home')}
${bnav('blog')}
<main class="art wide">
<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> › ${cur ? `<a href="/blog">Blog</a> › ${esc(CATS[cur].name)}` : 'Blog'}</nav>
<h1>${esc(cur ? `${CATS[cur].name} guides` : 'Easytoolkit blog')}</h1>
<p class="lede">Plain-English guides to the tools people use every day. Free, no sign-up, no fluff.</p>
${chips}
<div class="bgrid">${slice.map(card).join('')}</div>
${pg}
${list.length < 4 && !cur ? '<p class="soon2">More guides are on the way: temp email for OTP codes, disposable email vs alias, and ATS-friendly resumes.</p>' : ''}
</main>
${foot}
${adsBody ? `<!--adsjs-->${adsBody}<!--/adsjs-->` : ''}
</body>
</html>
`;
      const file = (path.slice(1) + (path === '/blog' ? '/index' : '')) + '.html';
      fs.mkdirSync(ROOT + file.split('/').slice(0, -1).join('/'), { recursive: true });
      write(file, html);
      out.push({ path, pri: n === 1 ? '0.7' : '0.4' });
    }
  };
  listing(sorted, '/blog', 'Easytoolkit Blog', 'Free Guides to Calculators, Resumes and Invoices', null);
  for (const k of usedCats) listing(sorted.filter(p => LC(p) === k), `/blog/category/${k}`, `${CATS[k].name} Guides`, 'Free How-To Articles | Easytoolkit', k);
  return { pages: out, posts: POSTS };
}
