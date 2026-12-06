# Easytoolkit

Free calculators and tools. 100% free for lifetime, no sign-up, no login.

Static site, no build step. Pages: `index.html`, `temp-mail.html`, `temp-number.html`, `resume-maker.html`.

- Temp Email uses the free [mail.tm](https://mail.tm) API (attribution link kept in the footer).
- Temp Number expects an SMS backend at `/api/sms` (not built yet).
- `src/`: homepage template (`tpl2.html`) and tool data (`data2.js`). Build `index.html` by replacing `/*DATA*/` in the template with the data file.
