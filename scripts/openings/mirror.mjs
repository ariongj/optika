// Static first screens of "your face, and things to read": /gjej-kornizen, /provo-virtualisht, /matja-pd, /lookbook,
// /keshilla and its articles, /faqe/…, and 404.html, which answers for every address not known at build time (rules: _frame.mjs)
import fs from 'node:fs';

// The measures are those of src/site/look/mirror/{finder,tryon,pd,mirror}.css and of EyePhoto (src/site/look/scene.css).
export const css = [
  // white paper under the header: pages that open with words
  '.sh-mirror-paper{height:100svh;background:var(--sh-o)}',
  // /keshilla: … and on computers the chart that hangs down from under the header (a shade lighter than the wall)
  '.sh-mirror-chart i{display:none}@media(min-width:1024px){.sh-mirror-chart{box-sizing:border-box;overflow:hidden;padding:var(--sh-head) max(var(--sh-g),calc((100% - 1680px)/2)) 0}.sh-mirror-chart i{display:block;height:100%;margin-left:calc(min(20vw,320px) + 3.4vw);background:rgb(255 255 255/.7);box-shadow:0 0 0 1px rgb(13 13 13/.05)}}',
  // /gjej-kornizen: two round windows, still empty
  '.sh-mirror-quiz{--t:min(48px,calc((100vw - 32px)/8.6));--room:calc(max(100svh,592px) - 32px - 87px - var(--t)*1.1);--d:min(63vw,calc((var(--room) - 158px)/1.86));box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;min-height:max(100svh - 32px,560px);padding:calc(93px + var(--t)*.98) 0 144px;overflow:hidden;background:#0d0d0d}',
  '.sh-mirror-quiz i{box-sizing:border-box;flex:none;width:var(--d);height:var(--d);margin-left:-12px;border:calc(var(--d)*.04) solid #1d1d1d;border-radius:999px;background:#d6d5d4}',
  '.sh-mirror-quiz i+i{align-self:flex-end;margin:calc(var(--d)*-.14) -12px 0 0}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-mirror-quiz{--t:min(84px,11vw)}}',
  '@media(min-width:1024px){.sh-mirror-quiz{--t:min(calc(100vw/12.6),13.5svh,150px);--room:calc(max(100svh,692px) - 32px - 110.2px - var(--t)*1.1);--d:min(34.4vw,calc(47vw - 160px),calc(var(--room) - 82px),760px);flex-direction:row;align-items:center;gap:1.2vw;min-height:max(100svh - 32px,660px);padding:calc(116.2px + var(--t)*.98) var(--sh-g) 74px;background:var(--sh-o)}.sh-mirror-quiz i,.sh-mirror-quiz i+i{align-self:center;margin:0;border-width:calc(var(--d)*.024);border-color:#e9e8e6}}',
  // /provo-virtualisht: light paper for the frame, black for the shelf (on computers the ground of the room)
  '.sh-mirror-try{background:#0d0d0d;min-height:calc(100svh - 92px)}.sh-mirror-try i{display:block;height:max(100svh - 248px,320px);background:radial-gradient(120% 90% at 50% 38%,#fff 0%,#eee 45%,#ccc 100%)}',
  '@media(max-width:1023.98px) and (max-height:520px) and (orientation:landscape){.sh-mirror-try i{width:calc(100% - max(250px,34%));height:max(100svh - 92px,250px)}}',
  '@media(min-width:1024px){.sh-mirror-try{background:var(--sh-o)}.sh-mirror-try i{width:72%;height:max(100svh - 108px,560px)}@media(max-width:1279.98px){.sh-mirror-try i{width:67%}}html[data-room=sand] .sh-mirror-try i{background:radial-gradient(120% 90% at 50% 38%,#fffdf9 0%,#f3ede3 45%,#d9d0c1 100%)}}',
  // a photo turned to the glasses in it (EyePhoto)
  '.sh-mirror-eye{container-type:size}.sh-mirror-eye>div{--w:calc(max(100cqw,100cqh*var(--er))*var(--ez));--h:calc(var(--w)/var(--er));position:absolute;left:clamp(100cqw - var(--w),var(--ax)*100cqw - var(--ex)*var(--w),0px);top:clamp(100cqh - var(--h),var(--ay)*100cqh - var(--ey)*var(--h),0px);width:var(--w);height:var(--h)}',
  '@media(max-width:767px){.sh-mirror-eye>div{--er:var(--er-m)!important;--ex:var(--ex-m)!important;--ey:var(--ey-m)!important;--ax:var(--ax-m)!important;--ay:var(--ay-m)!important;--ez:var(--ez-m)!important}}',
  // (another place from 1024 px, where the photo stands beside the words)
  '@media(min-width:1024px){.sh-mirror-eye>div[data-d]{--ax:var(--ax-d)!important;--ay:var(--ay-d)!important;--ez:var(--ez-d)!important}}',
  // /matja-pd
  '.sh-mirror-pd{height:max(78svh,480px)}@media(min-width:1024px){.sh-mirror-pd{height:max(min(85svh,76vw),560px)}}',
  '@media(max-width:767px) and (max-height:640px){.sh-mirror-pd{height:max(78svh,520px)}}.sh-mirror-pd>i{top:auto;height:62%;background:linear-gradient(rgb(247 243 236/0),rgb(247 243 236/.9) 46%,rgb(247 243 236/.97))}@media(min-width:1024px){.sh-mirror-pd>i{display:none}}',
  // /faqe/…: a photo of what the page is about, on computers beside its name
  '.sh-mirror-info{height:max(50svh,380px)}.sh-mirror-info>.sh-mirror-eye{position:absolute;inset:0}.sh-mirror-info>i{inset:22% 0 0;height:auto;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.6) 45%,rgb(13 13 13/.82))}@media(min-width:1024px){.sh-mirror-info{height:max(72svh,540px);background:var(--sh-o)}.sh-mirror-info>.sh-mirror-eye{inset:var(--sh-head) 0 0 50%}.sh-mirror-info>i{display:none}}',
  // /lookbook: the photo stands still in the window, the section shows what lies behind it
  '.sh-mirror-story{height:max(100svh - 32px,580px)}.sh-mirror-story .sh-mirror-eye{position:absolute;inset:-32px 0 auto;height:100lvh}@media(prefers-reduced-motion:reduce){.sh-mirror-story .sh-mirror-eye{inset:0;height:auto}}',
  '.sh-mirror-story>i{top:auto;height:52%;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.6) 55%,rgb(13 13 13/.82))}.sh-mirror-story>i+i{inset:0 0 auto;height:46%;background:linear-gradient(rgb(13 13 13/.78),rgb(13 13 13/.6) 62%,rgb(13 13 13/0))}',
  // (on computers it stands beside the words, from the lower edge of the header)
  '@media(min-width:1024px){.sh-mirror-story{height:max(100svh - 32px,700px);background:var(--sh-o)}.sh-mirror-story>i{display:none}.sh-mirror-story .sh-mirror-eye{inset:calc(var(--sh-head) - 32px) 0 auto 43%;height:calc(100svh - var(--sh-head));clip-path:inset(32px 0 0)}}',
  '@media(min-width:1024px) and (prefers-reduced-motion:reduce){.sh-mirror-story .sh-mirror-eye{inset:var(--sh-head) 0 0 43%;height:auto;clip-path:none}}',
  '@media(min-width:1024px) and (max-aspect-ratio:11/10){.sh-mirror-story{height:max(min(100svh - var(--sh-head),86vw),600px)}.sh-mirror-story .sh-mirror-eye{inset:var(--sh-head) 0 0 43%;height:auto;clip-path:none}}',
].join('');

/** The table of photos and their eye points: read from the page's own (photos.ts), so that there is only one. */
const table = (() => {
  const text = fs.readFileSync('src/site/look/photos.ts', 'utf8');
  const eyes = (list) => [...list.matchAll(/\[([\d.]+), ([\d.]+), ([\d.]+)\]/g)].map(([, x, y, w]) => ({ x: +x, y: +y, w: +w }));
  const photos = new Map();
  for (const [, kind, src, points, phone, phonePoints] of text.matchAll(/(wide|upright)\('(\/images\/[^']+)'((?:, \[[^\]]+\])+)\)(?:, '(\/images\/[^']+)'((?:, \[[^\]]+\])+)\))?/g)) {
    const p = { src, ratio: kind === 'wide' ? 1.5 : 0.8, eyes: eyes(points) };
    if (phone) p.phone = { src: phone, ratio: 2 / 3, eyes: eyes(phonePoints) };
    photos.set(src, p);
  }
  return photos;
})();
const TWIN = { '/images/lookbook/generations.webp': '/images/hero/family.webp', '/images/lookbook/atelier-optical.webp': '/images/hero/optical.webp' };
/** The build may already have put a base in front of a picture's address: its own, or (the second version, /optika/2/) that of the first. */
const BASES = [process.env.FILES_BASE, process.env.BASE_PATH].map((b) => `/${(b ?? '').trim().replace(/^\/+|\/+$/g, '')}/`).filter((b) => b !== '//');
const bare = (src = '') => { const b = BASES.find((x) => src.startsWith(x)); return b ? `/${src.slice(b.length)}` : src; };
const photoOf = (ctx, src) => {
  const s = bare(src);
  return table.get(TWIN[s] ?? s) ?? { src: s, ratio: 1.5, eyes: [{ x: 0.5, y: 0.4, w: 0.25 }] };
};

/** EyePhoto: `at` where the glasses go, `zoom` how much larger than the box needs; `wide`: the same from 1024 px */
function eye(ctx, photo, { at, atPhone, zoom, zoomPhone, wide }) {
  const m = photo.phone ?? photo;
  const e = photo.eyes[0];
  const em = m.eyes[0];
  const vars = { er: photo.ratio, ex: e.x, ey: e.y, ax: at[0], ay: at[1], ez: zoom, 'er-m': m.ratio, 'ex-m': em.x, 'ey-m': em.y, 'ax-m': atPhone[0], 'ay-m': atPhone[1], 'ez-m': zoomPhone, ...(wide ? { 'ax-d': wide.at[0], 'ay-d': wide.at[1], 'ez-d': wide.zoom } : {}) };
  const phone = photo.phone && ctx.img(photo.phone.src);
  return `<div${wide ? ' data-d' : ''} style="${Object.entries(vars).map(([k, v]) => `--${k}:${+(+v).toFixed(5)}`).join(';')}"><picture>${phone ? `<source media="(max-width: 767px)" srcset="${phone}">` : ''}<img src="${photo.src.startsWith('data:') ? photo.src : ctx.img(photo.src)}" alt="" fetchpriority="high" decoding="sync" data-sh-photo></picture></div>`;
}

/** The first story of the lookbook (Story.tsx: storyOrder, storyPhoto, near) */
const DELIVERED = ['pr-1', 'pr-2', 'pr-3', 'pr-4', 'pr-5', 'pr-6', 'pr-7', 'pr-8', 'pr-9', 'pr-10'];
function firstStory(ctx) {
  const all = ctx.db.projects ?? [];
  const own = all.length === DELIVERED.length && all.every((p, i) => p.id === DELIVERED[i]);
  const story = own ? all.find((p) => p.id === 'pr-2') : all[0];
  return story?.image ? photoOf(ctx, story.image) : null;
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function lookbook(ctx) {
  let photo = firstStory(ctx);
  if (!photo || !ctx.img(photo.src)) return '<div class="sh-box sh-mirror-story" aria-hidden="true"></div>';
  const phone = photo.phone ?? photo;
  const m = phone.eyes[0].w * (phone.ratio / 0.46);
  const d = photo.eyes[0].w * Math.max(1, photo.ratio / 1.6);
  const pair = photo.eyes.length > 1;
  const middle = pair ? (photo.eyes[1].x - photo.eyes[0].x) / 2 : 0;
  const near = pair ? { zoom: 1.2, zoomPhone: 1 } : { zoom: clamp(0.33 / d, 1.12, 1.42), zoomPhone: clamp(Math.min(Math.max(0.72 / m, 0.42 / phone.eyes[0].y), 0.84 / m), 1, 1.35) };
  // (Story.tsx: spread)
  const wide = pair ? { at: [0.5 - middle * 1.5, 0.42], zoom: 1.04 } : { at: [0.5, 0.42], zoom: clamp(0.44 / (photo.eyes[0].w * Math.max(1, photo.ratio)), 1.12, 1.42) };
  if (pair) photo = { ...photo, phone: undefined };
  return `<div class="sh-box sh-mirror-story" aria-hidden="true"><div class="sh-mirror-eye">${eye(ctx, photo, { ...near, wide, at: [pair ? 0.46 : 0.62, 0.42], atPhone: [pair ? 0.5 - middle * 2 : 0.5, 0.42] })}</div><i></i><i></i></div>`;
}

const EDITORIAL = '/images/lookbook/editorial.webp';
/** The photos of the pages of information: the same table as the page's (info-photos.ts), one line for each address */
const info = (() => {
  const out = new Map();
  const pair = (s) => s.split(',').map(Number);
  for (const [, slug, src, ratio, e, at, atPhone, zoom, zoomPhone] of fs.readFileSync('src/site/look/mirror/info-photos.ts', 'utf8').matchAll(/'([\w-]+)': \{ src: '([^']+)', ratio: ([\d.]+), eye: \[([^\]]+)\], at: \[([^\]]+)\], atPhone: \[([^\]]+)\], zoom: ([\d.]+), zoomPhone: ([\d.]+) \}/g))
    out.set(slug, { photo: { src, ratio: +ratio, eyes: [{ x: pair(e)[0], y: pair(e)[1] }] }, at: pair(at), atPhone: pair(atPhone), zoom: +zoom, zoomPhone: +zoomPhone });
  return out;
})();
const infoOf = (route) => (route.startsWith('faqe/') ? info.get(route.slice(5)) : null);

const paper = (ctx, chart) => ctx.page({ under: true }, `<div class="sh-mirror-paper${chart ? ' sh-mirror-chart' : ''}">${chart ? '<i></i>' : ''}</div>`);

export function html(route, ctx) {
  if (route === 'gjej-kornizen') return ctx.page({ ground: 'dark', wide: 'light', under: true }, '<div class="sh-mirror-quiz" aria-hidden="true"><i></i><i></i></div>');
  if (route === 'provo-virtualisht') return ctx.page({ ground: 'dark', wide: 'light', bar: false }, '<div class="sh-mirror-try" aria-hidden="true"><i></i></div>');
  if (route === 'matja-pd')
    return ctx.page({ bar: false }, `<div class="sh-box sh-mirror-eye sh-mirror-pd" aria-hidden="true">${eye(ctx, photoOf(ctx, EDITORIAL), { at: [0.78, 0.36], atPhone: [0.5, 0.29], zoom: 1.1, zoomPhone: 1.16 })}<i></i></div>`);
  if (route === 'lookbook') return ctx.page({ ground: 'dark', wide: 'light', under: true }, lookbook(ctx));
  const about = infoOf(route);
  if (about)
    return ctx.page({ ground: 'dark', wide: 'light', under: true }, `<div class="sh-box sh-mirror-info" aria-hidden="true"><div class="sh-mirror-eye">${eye(ctx, about.photo, { ...about, wide: { at: [0.5, 0.45], zoom: 1.04 } })}</div><i></i></div><div class="sh-mirror-paper"></div>`);
  if (route === 'keshilla') return paper(ctx, true);
  if (route.startsWith('keshilla/') || route.startsWith('faqe/')) return paper(ctx);
  // it may become any page of the CMS, or none: only the frame
  return route === '404' ? ctx.page() : null;
}

/** The photo a page opens with; an article shows its cover right below its first words. */
export function preload(route, ctx) {
  if (route === 'matja-pd') return ctx.preloadImage(EDITORIAL);
  if (route === 'lookbook') {
    const p = firstStory(ctx);
    if (!p) return [];
    return p.phone && p.eyes.length === 1 && ctx.img(p.phone.src) ? [...ctx.preloadImage(p.phone.src, '(max-width: 767px)'), ...ctx.preloadImage(p.src, '(min-width: 768px)')] : ctx.preloadImage(p.src);
  }
  const about = infoOf(route);
  if (about) return about.photo.src.startsWith('data:') ? [] : ctx.preloadImage(about.photo.src);
  const post = route.startsWith('keshilla/') ? ctx.db.posts.find((p) => `keshilla/${p.slug}` === route) : null;
  return post ? ctx.preloadImage(post.cover) : [];
}
