// One place to change site-wide settings. After editing, run: node tools/build.mjs
export const SITE = {
  name: 'Easytoolkit',
  url: 'https://www.easytoolkit.online',
  tagline: 'Free online calculators and tools. 100% free for lifetime, no sign-up.',
  contactEmail: 'navinrock2011@gmail.com',
  adsenseClient: 'ca-pub-3776109268078818', // Empty = no ads script loads. Manual ad boxes only show where an ad-slot id is set (data-ad-slot); until then Google Auto ads handle placement
  locale: 'en_US',
  // Our own social pages: footer, About, Contact and the sameAs data for search engines. Add a line when a new page exists.
  social: [
    ['facebook', 'Facebook', 'https://www.facebook.com/profile.php?id=61592325975782'],
    ['linkedin', 'LinkedIn', 'https://www.linkedin.com/company/easy-toolkit'],
    ['telegram', 'Telegram', 'https://t.me/easytoolkit'],
    ['pinterest', 'Pinterest', 'https://www.pinterest.com/EasyToolkit/'],
  ],
};
