// Header, footer and <head> links shared by every page, so the whole site reads as one place.
import fs from 'node:fs';
import { SITE } from './site.config.mjs';
import { brand as socialIcon } from './share.mjs';
export const THEME = '#FFFFFF';
export const headLinks = `<meta name="theme-color" content="${THEME}">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48"><link rel="icon" href="/assets/favicon.svg?v=2" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png?v=2"><link rel="manifest" href="/site.webmanifest">`;
// Stylesheets are written into the page, so the first paint never waits for a second request.
export const css = name => `<style>${fs.readFileSync(new URL('../assets/' + name, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').trim()}</style>`;
export const cssLinks = `<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
${css('site.css')}`;
// The wordmark: the two o's of "toolkit" are one loop. The loop alone is the favicon (assets/favicon.svg).
export const wordmark = `<span class="bt" aria-hidden="true">easyt<svg viewBox="1 16 62 32"><path d="M32 32C27 25 23 21 17.5 21A11 11 0 0 0 17.5 43C23 43 27 39 32 32C37 25 41 21 46.5 21A11 11 0 0 1 46.5 43C41 43 37 39 32 32Z" fill="none" stroke="currentColor" stroke-width="8"/></svg>lkit</span>`;
export const brand = `<a class="brand" href="/" aria-label="Easytoolkit home">${wordmark}</a>`;
const NAV = [['/temp-mail', 'Temp Email'], ['/resume-maker', 'Resume Builder'], ['/invoice-maker', 'Invoice Maker'], ['/#calculators', 'Calculators'], ['/blog', 'Blog']];
const find = id => `<form class="find" action="/" role="search"><label class="sronly" for="${id}">Search tools</label><input id="${id}" name="q" type="search" placeholder="Search tools" autocomplete="off"><button aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button></form>`;
export const header = (cur = '', search = true) => {
  const links = NAV.map(([u, n]) => `<a href="${u}"${u === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `<a class="skip" href="#main">Skip to content</a><header class="site"><div class="w">${brand}<nav aria-label="Main">${links}</nav>${search ? find('hs') : ''}<details class="menu"><summary>Menu</summary><div class="md">${links}${search ? find('ms') : ''}</div></details></div></header>`;
};
export const back = (href = '/') => `<a class="back" href="${href}" aria-label="Go back" onclick="if(history.length>1&amp;&amp;document.referrer.indexOf(location.origin)===0){history.back();return false}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back</a>`;
export const crumbs = (list, backTo = '/') => `<nav class="crumbs" aria-label="Breadcrumb">${back(backTo)}${list.map(([n, u]) => u ? `<a href="${u}">${n}</a><i>/</i>` : `<span>${n}</span>`).join('')}</nav>`;
// names: true shows the channel names (About, Contact); the footer shows icons only
export const social = (names = false) => `<ul class="soc${names ? ' named' : ''}">${SITE.social.map(([k, n, u]) => `<li><a href="${u}" target="_blank" rel="me noopener">${socialIcon(k)}<span${names ? '' : ' class="sronly"'}>${names ? n : `Easytoolkit on ${n}`}</span></a></li>`).join('')}</ul>`;
const col = (h, links) => `<div><h2>${h}</h2><ul>${links.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>`;
export const footer = (extra = '') => `<footer class="foot"><div class="w"><div class="fg"><div>${brand}<p>Free online tools and calculators for work, money, health and home. No account needed.</p>${social()}</div>
${col('Tools', [['/temp-mail', 'Temp Email'], ['/resume-maker', 'Resume Builder'], ['/invoice-maker', 'Invoice Maker'], ['/blog', 'Blog'], ['https://jobs.easytoolkit.online/', 'Gulf Jobs']])}
${col('Calculators', [['/finance-calculators', 'Money &amp; Finance'], ['/health-calculators', 'Health &amp; Fitness'], ['/math-calculators', 'Math'], ['/date-time-calculators', 'Date &amp; Time'], ['/home-calculators', 'Home &amp; Construction'], ['/everyday-calculators', 'Everyday']])}
${col('Easytoolkit', [['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/sitemap', 'All pages']])}</div>
<p class="fine">© ${new Date().getFullYear()} Easytoolkit. Free for lifetime.${extra ? ' ' + extra : ''}</p></div></footer>${SITE.analytics ? '<script defer src="/_vercel/insights/script.js"></script>' : ''}`;
