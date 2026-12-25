// Header, footer and <head> links shared by every page, so the whole site reads as one place.
export const THEME = '#FFFFFF';
export const headLinks = `<meta name="theme-color" content="${THEME}">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><link rel="manifest" href="/site.webmanifest">`;
export const cssLinks = `<link rel="preload" href="/assets/fonts/anek-latin-wide.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">`;
export const brand = `<a class="brand" href="/"><span class="bk" aria-hidden="true"></span><span class="bt">Easytoolkit</span></a>`;
const NAV = [['/temp-mail', 'Temp Email'], ['/resume-maker', 'Resume Builder'], ['/invoice-maker', 'Invoice Maker'], ['/#calculators', 'Calculators'], ['/blog', 'Blog']];
const find = id => `<form class="find" action="/" role="search"><label class="sronly" for="${id}">Search tools</label><input id="${id}" name="q" type="search" placeholder="Search tools" autocomplete="off"><button aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button></form>`;
export const header = (cur = '', search = true) => {
  const links = NAV.map(([u, n]) => `<a href="${u}"${u === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `<a class="skip" href="#main">Skip to content</a><header class="site"><div class="w">${brand}<nav aria-label="Main">${links}</nav>${search ? find('hs') : ''}<details class="menu"><summary>Menu</summary><div class="md">${links}${search ? find('ms') : ''}</div></details></div></header>`;
};
export const back = (href = '/') => `<a class="back" href="${href}" aria-label="Go back" onclick="if(history.length>1&amp;&amp;document.referrer.indexOf(location.origin)===0){history.back();return false}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back</a>`;
export const crumbs = (list, backTo = '/') => `<nav class="crumbs" aria-label="Breadcrumb">${back(backTo)}${list.map(([n, u]) => u ? `<a href="${u}">${n}</a><i>/</i>` : `<span>${n}</span>`).join('')}</nav>`;
const col = (h, links) => `<div><h2>${h}</h2><ul>${links.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>`;
export const footer = (extra = '') => `<footer class="foot"><div class="w"><div class="fg"><div>${brand}<p>Free online tools and calculators for work, money, health and home. No account needed.</p></div>
${col('Tools', [['/temp-mail', 'Temp Email'], ['/resume-maker', 'Resume Builder'], ['/invoice-maker', 'Invoice Maker'], ['/blog', 'Blog'], ['https://jobs.easytoolkit.online/', 'Gulf Jobs']])}
${col('Calculators', [['/finance-calculators', 'Money &amp; Finance'], ['/health-calculators', 'Health &amp; Fitness'], ['/math-calculators', 'Math'], ['/date-time-calculators', 'Date &amp; Time'], ['/home-calculators', 'Home &amp; Construction'], ['/everyday-calculators', 'Everyday']])}
${col('Easytoolkit', [['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/sitemap', 'All pages']])}</div>
<p class="fine">© ${new Date().getFullYear()} Easytoolkit. Free for lifetime.${extra ? ' ' + extra : ''}</p></div></footer>`;
