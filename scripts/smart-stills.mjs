// Renders the still pictures of the smart glasses from the real 3D model into public/images/smart/ (and the category
// picture): the poster of the live stages, the smart glasses card on the home page, the dark picture of every model and the
// light one of three (Wayfarer, Audio and Display keep the light ones of October 2026, same pose and light). Run it again
// after a change to the model, its materials or its light (src/site/components/smart/three), so that a still and the live
// glasses look alike.
//
// The pictures are illustrations, but each shows a shape and a colour the maker really sells (checked December 2026):
// Wayfarer and Zena in shiny black, the Aviator as the thick plastic pilot frame it is, in Havana, the Oakley HSTN round,
// with the camera in one upper corner and the light in the other. (The wrap with the camera in the middle, variant
// 'sport', is another Oakley Meta, the Vanguard, which the shop does not list.)
//
//   1. start the dev server (npm run dev)
//   2. node scripts/smart-stills.mjs [http://localhost:5173/] [name ...] [--out=<folder>]
//
// Needs puppeteer-core and Google Chrome, like anatomy-stills.mjs (PUPPETEER, CHROME).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:5173/').replace(/\/*$/, '/');
const to = args.find((a) => a.startsWith('--out='))?.slice(6);
const only = args.filter((a) => !/^https?:|^--/.test(a));

const TALL = { width: 1536, height: 1920, yaw: -0.5, pitch: 0.04, framing: { fill: 0.78, fillHeight: 0.8 }, tuning: { glowAmount: 0.82, glowW: 0.6, glowH: 0.42 } };
const LIGHT = { ...TALL, background: 'light', pitch: 0.14, framing: { ...TALL.framing, offsetY: -0.02 }, tuning: { top: '#efefef', bottom: '#dedede' } };
const SPECS = {
  'smart/hero': { width: 1920, height: 1080, variant: 'camera', colorway: 'black', yaw: -0.5, pitch: 0.06, led: 1, framing: { fill: 0.52, fillHeight: 0.8, offsetX: 0.17 }, tuning: { glowX: 0.66, glowAmount: 0.95, glowW: 0.42, glowH: 0.62 } },
  'smart/hero-m': { width: 1080, height: 1440, variant: 'camera', colorway: 'black', yaw: -0.5, pitch: 0.06, led: 1, framing: { fill: 0.84, fillHeight: 0.8 }, tuning: { glowAmount: 0.95, glowW: 0.6, glowH: 0.4 } },
  'smart/rb-wayfarer-dark': { ...TALL, variant: 'camera', colorway: 'black', led: 1 },
  'smart/rb-aviator': { ...LIGHT, variant: 'camera', colorway: 'tortoise', shape: 'aviator' },
  'smart/rb-aviator-dark': { ...TALL, variant: 'camera', colorway: 'tortoise', shape: 'aviator', led: 1 },
  'smart/rb-zena': { ...LIGHT, variant: 'camera', colorway: 'black', shape: 'cateye' },
  'smart/rb-zena-dark': { ...TALL, variant: 'camera', colorway: 'black', shape: 'cateye', led: 1 },
  'smart/oakley-hstn': { ...LIGHT, variant: 'camera', colorway: 'black', shape: 'round' },
  'smart/oakley-hstn-dark': { ...TALL, variant: 'camera', colorway: 'black', shape: 'round', led: 1 },
  'smart/rb-audio-dark': { ...TALL, variant: 'audio', colorway: 'tortoise' },
  'smart/rb-display-dark': { ...TALL, variant: 'display', colorway: 'black', hud: 1, led: 1 },
  // the glasses alone, cut out: the still of the live stages (Stage.tsx), in the pose the live glasses start from
  'smart/stage-camera': { background: 'transparent', cut: 1200, width: 1600, height: 1000, variant: 'camera', colorway: 'black', yaw: -0.5, pitch: 0.1 },
  'smart/stage-audio': { background: 'transparent', cut: 1200, width: 1600, height: 1000, variant: 'audio', colorway: 'black', yaw: -0.5, pitch: 0.1 },
  'smart/stage-display': { background: 'transparent', cut: 1200, width: 1600, height: 1000, variant: 'display', colorway: 'black', yaw: -0.5, pitch: 0.1, hud: 1 },
  'cat/smart': { ...TALL, width: 1024, height: 1280, variant: 'display', colorway: 'black', hud: 1, led: 1, framing: { ...TALL.framing, offsetY: 0.2 }, tuning: { ...TALL.tuning, glowAmount: 0.95, glowY: 0.72 } },
};

const here = path.dirname(fileURLToPath(import.meta.url));
const out = to ?? path.join(here, '..', 'public', 'images');
const lib = process.env.PUPPETEER ? pathToFileURL(path.join(process.env.PUPPETEER, 'lib/esm/puppeteer/puppeteer-core.js')).href : 'puppeteer-core';
const { default: puppeteer } = await import(lib);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  protocolTimeout: 280000,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(`${base}robots.txt`, { waitUntil: 'load' });
  for (const [name, spec] of Object.entries(SPECS)) {
    if (only.length && !only.some((o) => name.endsWith(o))) continue;
    const files = await page.evaluate(
      async ({ base, spec }) => {
        await import(`${base}src/styles/fonts.css`);
        await Promise.all(['700', '800', '600'].map((w) => document.fonts.load(`${w} 40px "Montserrat Variable"`)));
        const { renderStill } = await import(`${base}src/site/components/smart/three/still.ts`);
        // twice the size, drawn down: finer edges than the renderer's own smoothing
        const img = new Image();
        img.src = renderStill({ background: 'dark', ...spec, width: spec.width * 2, height: spec.height * 2 });
        await img.decode();
        // what the picture shows: all of it, or (cut) the glasses alone
        let from = [0, 0, img.width, img.height];
        if (spec.cut) {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          const a = g.getImageData(0, 0, c.width, c.height).data;
          let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
          for (let y = 0; y < c.height; y++)
            for (let x = 0; x < c.width; x++)
              if (a[(y * c.width + x) * 4 + 3] > 20) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
          from = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
        }
        const at = (w, q) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = Math.round((w * from[3]) / from[2]);
          const g = c.getContext('2d');
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, ...from, 0, 0, c.width, c.height);
          return c.toDataURL('image/webp', q).split(',')[1];
        };
        return spec.cut ? [at(spec.cut, 0.88)] : [at(spec.width, 0.88), at(640, 0.86)];
      },
      { base, spec },
    );
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
    ['', '-sm'].slice(0, files.length).forEach((end, i) => {
      const bytes = Buffer.from(files[i], 'base64');
      fs.writeFileSync(path.join(out, `${name}${end}.webp`), bytes);
      console.log(`${name}${end}.webp`.padEnd(32), `${(bytes.length / 1024).toFixed(1)} KB`);
    });
  }
} finally {
  await browser.close();
}
