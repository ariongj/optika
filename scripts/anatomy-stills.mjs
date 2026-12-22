// Renders the still pictures of the exploded glasses (home page) from the real 3D model into public/images/anatomy/.
// They are what visitors see without WebGL, on Save-Data / 2G and with "reduce motion". Run it again after every change to
// src/site/components/anatomy (timeline, shots, model or materials):
//
//   1. start the dev server (npm run dev)
//   2. node scripts/anatomy-stills.mjs [http://localhost:5173/] [station ...]
//
// Needs puppeteer-core (not a dependency of the site: PUPPETEER=<path to a puppeteer-core folder> if it is not installed here)
// and Google Chrome (CHROME=<path> if it is somewhere else). Each file stays below 60 KB.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:5173/').replace(/\/*$/, '/');
const only = args.filter((a) => !/^https?:/.test(a));
const MAX = 58 * 1024;
const WIDE = { width: 1600, height: 1000 };
const TALL = { width: 780, height: 975 };
/** the portrait pictures have the text below them, not on them: the pair sits in the middle and larger than on the live stage */
const TALL_ZOOM = { whole: 1.26, burst: 1.16, frame: 1.26, hinge: 1.12, pads: 1.2, centre: 1.27, close: 1.26 };

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'public', 'images', 'anatomy');
fs.mkdirSync(out, { recursive: true });

const lib = process.env.PUPPETEER ? pathToFileURL(path.join(process.env.PUPPETEER, 'lib/esm/puppeteer/puppeteer-core.js')).href : 'puppeteer-core';
const { default: puppeteer } = await import(lib);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  protocolTimeout: 180000,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(`${base}robots.txt`, { waitUntil: 'load' });
  const files = await page.evaluate(
    async ({ base, only, MAX, WIDE, TALL, TALL_ZOOM }) => {
      const src = `${base}src/site/components/anatomy/`;
      await import(`${base}src/styles/fonts.css`);
      const { STATIONS, BOUNCE_PROGRESS } = await import(`${src}timeline.ts`);
      const { renderStills } = await import(`${src}three/still.ts`);
      // and one more: the light ray without the anti-reflective layer
      const stations = [...STATIONS.map((s) => s.id), 'bounce'].filter((id) => !only.length || only.includes(id));
      const what = (id) => (id === 'bounce' ? { progress: BOUNCE_PROGRESS } : { station: id });
      const specs = stations.flatMap((station) => [
        { name: `${station}.webp`, ...what(station), ...WIDE },
        { name: `${station}-m.webp`, ...what(station), ...TALL, view: { centre: true, zoom: TALL_ZOOM[station] ?? 1 } },
      ]);
      const pngs = await renderStills(specs);
      const files = [];
      for (const [i, png] of pngs.entries()) {
        const img = new Image();
        img.src = png;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        let q = 0.9;
        let data = '';
        do {
          data = c.toDataURL('image/webp', q).split(',')[1];
          q -= 0.04;
        } while (data.length * 0.75 > MAX && q > 0.4);
        files.push({ name: specs[i].name, data, quality: q + 0.04 });
      }
      return files;
    },
    { base, only, MAX, WIDE, TALL, TALL_ZOOM },
  );
  for (const f of files) {
    const bytes = Buffer.from(f.data, 'base64');
    fs.writeFileSync(path.join(out, f.name), bytes);
    console.log(f.name.padEnd(20), `${(bytes.length / 1024).toFixed(1)} KB`, `quality ${f.quality.toFixed(2)}`);
  }
} finally {
  await browser.close();
}
