# Easytoolkit

Free calculators and tools. 100% free for lifetime, no sign-up, no login. Live: https://easytoolkit.online (also https://easytoolkit-live-9y6y.vercel.app)

Static site, deployed by Vercel from `main` (no build step on Vercel; generated files are committed).

## Editing

1. Change site settings in `tools/site.config.mjs` (domain, contact email, AdSense client ID).
2. Edit pages, or the homepage template `src/tpl2.html` and tool data `src/data2.js`.
3. Run `node tools/build.mjs`. It rebuilds `index.html`, the legal pages, SEO tags, structured data, FAQs, `sitemap.xml`, `robots.txt`, `ads.txt` and the manifest.
4. Commit and push. Vercel deploys in under a minute.

## Turning on AdSense

Set `adsenseClient` in `tools/site.config.mjs` (for example `ca-pub-1234567890123456`) and run the build. This adds the AdSense script, fills `ads.txt`, and shows the reserved `.ad-slot` spaces. Until then no ad code loads and no space is reserved.

## Tools

- Temp Email uses the free Guerrilla Mail API (browser CORS allowed; credit in the footer). mail.tm and similar services block other websites.
- Temp Number is paused ("coming soon", `noindex`) until a free, reliable source of public numbers exists. The page expects an API at `window.ETK_SMS_API`.
- Resume Maker runs fully in the browser: jsPDF for PDF, docx for Word.
