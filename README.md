# Easytoolkit

Free calculators and tools. 100% free for lifetime, no sign-up, no login. Live: https://easytoolkit.online (also https://easytoolkit-live-9y6y.vercel.app)

Static site, deployed by Vercel from `main` (no build step on Vercel; generated files are committed).

## Editing

1. Change site settings in `tools/site.config.mjs` (domain, contact email, AdSense client ID).
2. Edit pages, or the homepage template `src/tpl6.html`. The theme is `assets/site.css` (shared), `calc.css`, `blog.css` and `app.css`; the header and footer are in `tools/chrome.mjs`.
3. Run `node tools/build.mjs`. It rebuilds `index.html`, the legal pages, SEO tags, structured data, FAQs, `sitemap.xml`, `robots.txt`, `ads.txt` and the manifest.
4. If titles, the logo or the apps changed, refresh the images: `node tools/shots.mjs` (needs a local server) and `node tools/blog-og.mjs`.
5. New article: add its cover photo and alt text to `tools/covers.mjs`, then run `node tools/covers.mjs`. Share buttons are in `tools/share.mjs`.
6. Commit and push. Vercel deploys in under a minute. Then run `node tools/indexnow.mjs` (all pages) or add paths to tell Bing about them.

## Turning on AdSense

Set `adsenseClient` in `tools/site.config.mjs` (for example `ca-pub-1234567890123456`) and run the build. This adds the AdSense script, fills `ads.txt`, and shows the reserved `.ad-slot` spaces. Until then no ad code loads and no space is reserved.

## Tools

- Temp Email uses the free Guerrilla Mail API (browser CORS allowed; credit in the footer). mail.tm and similar services block other websites.
- Temp Number is paused ("coming soon", `noindex`) until a free, reliable source of public numbers exists. The page expects an API at `window.ETK_SMS_API`.
- Gulf end of service tools (`src/calcs/gulf.mjs`) follow national labour law. Check the sources named in that file once a year.
- Resume Builder runs fully in the browser: jsPDF for PDF, docx for Word.
