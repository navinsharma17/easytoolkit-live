// Blog cover photos. All are free photos from Unsplash (Unsplash License: free for commercial use, no credit needed).
// Saves 1600x900 and 800x450 WebP copies into assets/blog/cover, so the site never loads images from another host.
//   node tools/covers.mjs        downloads the ones that are missing
//   node tools/blog-og.mjs       then refreshes the social cards that use them
// New article: add its slug, the photo id (the part after "photo-" in the image address) and alt text here (and a crop if the middle is wrong).
import fs from 'node:fs';
export const COVERS = {
  'extra-mortgage-payments': ['1480074568708-e7b720bb3f09', 'A white house with a picket fence and autumn leaves on the lawn'],
  'credit-card-minimum-payment': ['1589758438368-0ad531db3366', 'A hand holding three credit cards'],
  'start-investing-early': ['1579621970563-ebec7560ff3e', 'A small green plant growing out of a pile of coins'],
  'hourly-to-salary': ['1589939705384-5185137a7f0f', 'A carpenter in a hard hat cutting timber on a building site'],
  'stacked-discounts': ['1567401893414-76b7b1e5a7a5', 'Clothes hanging on rails in a shop'],
  'how-many-bags-of-concrete': ['1504307651254-35680f356dfd', 'Builders in hard hats working on a concrete floor with steel bars'],
  'what-is-temp-email': ['1596526131083-e8c633c948d2', 'A phone screen with a Mail icon on a dark home screen', '&crop=focalpoint&fp-x=0.52&fp-y=0.42&fp-z=1.28'],
  'resume-maker-guide': ['1586281380349-632531db7ed4', 'A clipboard with a page titled My Resume beside a laptop'],
  'end-of-service-uae-saudi-qatar': ['1512453979798-5ea266f8880c', 'The Dubai skyline and a highway junction at sunset'],
  'invoice-maker-guide': ['1626266061368-46a8f578ddd6', 'Hands using a calculator at a desk'],
};
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const dir = new URL('../assets/blog/cover/', import.meta.url).pathname;
  fs.mkdirSync(dir, { recursive: true });
  for (const [slug, [id,, crop = '&crop=entropy']] of Object.entries(COVERS)) for (const [w, h, end] of [[1600, 900, ''], [800, 450, '-800']]) {
    const file = `${dir}${slug}${end}.webp`;
    if (fs.existsSync(file)) continue;
    const r = await fetch(`https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop${crop}&q=72&fm=webp`);
    if (!r.ok || !/webp/.test(r.headers.get('content-type'))) throw Error(`${slug}: ${r.status}`);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  console.log('covers:', Object.keys(COVERS).length);
}
