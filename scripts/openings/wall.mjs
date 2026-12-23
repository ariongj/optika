// Static first screens of "finding a frame": /produktet, its categories, /koleksioni/… (rules: _frame.mjs)
import fs from 'node:fs';
import { samePhoto } from '../../src/site/look/wall/samePhoto.js';
import { mixed } from '../../src/site/look/wall/mix.js';
import { hasPoster, POSTER, posterWords } from '../../src/site/look/wall/lensWords.js';

// The same measures as in src/site/look/wall/wall.css (.lk-wall-poster, .lk-wall-sun, .lk-wall-cover) and scene.css
// (.lk-eye-in): change them there and here.
export const css = [
  '.sh-wall-b{height:max(calc(100svh - 32px),620px);background:#0d0d0d}',
  // all products: white, and on phones the first four pairs below the four lines of the sentence (.lk-wall-sentence, .lk-tile)
  '.sh-wall-w{height:100vh;background:#fff}.sh-wall-w span{display:none}',
  '@media(min-width:340px) and (max-width:429.98px){.sh-wall-w span{position:absolute;display:block;overflow:hidden;top:calc(4*max(1.24*min(38px,9.2vw),44px) + 150px + var(--row,0)*(100vw/3 + 88.953px));left:0;width:calc(50% - 1px);aspect-ratio:3/2;background:#efefef}.sh-wall-w span:nth-child(2n){left:calc(50% + 1px)}.sh-wall-w span:nth-child(n+3){--row:1}}',
  '.sh-wall-w img{inset:auto;top:50%;left:50%;max-width:none;height:auto;aspect-ratio:4/5}',
  // the round pair with the two words in its lenses
  '.sh-wall-o{--w:112vw;--h:max(72svh,540px);--eye:calc(var(--h)*.47);height:var(--h);background:#fff}.sh-wall-u{--h:max(80svh,620px);--eye:calc(var(--h)*.4)}',
  '@media(min-width:1024px){.sh-wall-o{--w:100vw;--h:max(86svh,41.4vw + 178px,600px);--eye:max(var(--sh-head) + 25.2vw,var(--h)*.46)}.sh-wall-u{--h:max(92svh,41.4vw + 330px,680px);--eye:max(var(--sh-head) + 25.2vw,var(--h)*.36)}}',
  '.sh-wall-o img{inset:auto;max-width:none;top:calc(var(--eye) - var(--w)*.6806);left:calc(50% - var(--w)/2);width:var(--w);height:calc(var(--w)*1.25)}',
  '.sh-wall-o:before{content:"";position:absolute;inset:0;background:linear-gradient(#a3a1a0 30%,#ebebeb 70%)}',
  // the road
  '.sh-wall-s{height:max(86svh,580px);container-type:size;background:#0d0d0d}@media(min-width:1024px){.sh-wall-s{height:max(86svh,640px)}}',
  '.sh-wall-s img{max-width:none;--e:1.28562;--w:max(100cqw,100cqh*var(--e));--h:calc(var(--w)/var(--e));inset:auto;left:clamp(100cqw - var(--w),50cqw - .5*var(--w),0px);top:clamp(100cqh - var(--h),50cqh - .46*var(--h),0px);width:var(--w);height:var(--h)}',
  '.sh-wall-s i{inset:40% 0 0;height:auto;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.68) 40%,rgb(13 13 13/.92) 88%)}',
  // a collection
  '.sh-wall-c{height:max(70svh,560px);background:#0d0d0d}.sh-wall-c img{object-position:var(--m)}.sh-wall-c i{inset:30% 0 0;height:auto;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.62) 52%,rgb(13 13 13/.86))}',
  '@media(min-width:1024px){.sh-wall-c img{object-position:var(--p)}.sh-wall-c i{inset:0;background:linear-gradient(80deg,rgb(13 13 13/.56),rgb(13 13 13/.3) 38%,rgb(13 13 13/0) 68%)}}',
].join('');

const box = (name, body = '') => `<div class="sh-box sh-wall-${name}" aria-hidden="true">${body}</div>`;
const small = (src) => src.replace(/\.webp$/, '-sm.webp');

/** Where the glasses are in the photos of the shop (src/site/look/photos.ts): what Cover keeps in sight. */
let photos;
function eyeOf(src) {
  photos ??= fs.readFileSync(new URL('../../src/site/look/photos.ts', import.meta.url), 'utf8');
  const own = src.replace(/^.*?\/images\//, '/images/');
  const line = (name) => new RegExp(`(?:wide|upright)\\('${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}', \\[([\\d.]+), ([\\d.]+)[^\\n]*`).exec(photos);
  const at = line(own) ?? line(samePhoto(own));
  if (!at) return null;
  const phone = /\), '([^']+)', \[([\d.]+), ([\d.]+)/.exec(at[0]);
  const pc = (x, y) => `${+(x * 100).toFixed(2)}% ${+(y * 100).toFixed(2)}%`;
  const wide = pc(at[1], at[2]);
  return { wide, phone: phone ? pc(phone[2], phone[3]) : wide, src: phone?.[1] };
}

/** The first four of the wall, in its own order, each laid into its box as focusStyle() does it (src/site/look/frameFocus.ts). */
let focus;
function firstFour(ctx) {
  focus ??= new Map([...fs.readFileSync(new URL('../../src/site/look/frameFocus.table.ts', import.meta.url), 'utf8').matchAll(/^([\w-]+):(.+)$/gm)].map((m) => [m[1], m[2].trim().split(',')]));
  const at = (src) => {
    const [, of, n] = /\/images\/(?:p|smart)\/([\w-]+?)(?:-(\d+))?\.webp$/.exec(src ?? '') ?? [];
    const v = focus.get(of)?.[Number(n ?? 1) - 1]?.split(' ').map((x) => Number(x) / 100);
    return v && { x: v[0], y: v[1], w: v[2] };
  };
  const shown = ctx.db.products.filter((p) => p.status === 'active' && (p.channels ?? ['online']).includes('online'));
  const list = mixed(shown.sort((a, b) => b.sold - a.sold || Number(b.featured) - Number(a.featured)), (src) => at(src)?.w);
  const within = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return list.slice(0, 4).flatMap((p) => {
    const f = at(p.images[0]);
    if (!f) return [];
    const s = Math.max(1, Math.min(1.4, 0.86 / f.w));
    const h = s / 0.8;
    const x = within(f.x, 0.5 / s, 1 - 0.5 / s);
    const y = within(f.y, 1 / 3 / h, 1 - 1 / 3 / h);
    return [{ src: ctx.img(small(p.images[0])), style: `width:${+(s * 100).toFixed(2)}%;translate:-${+(x * 100).toFixed(2)}% -${+(y * 100).toFixed(2)}%` }];
  });
}

const collection = (route, ctx) => (route.startsWith('koleksioni/') ? ctx.db.collections.find((c) => c.published && `koleksioni/${c.slug}` === route) : null);
/** A product photo stands in its cover in another way (.lk-wall-cover-pair): only the black, and the photo asked for early. */
const isPair = (src) => /\/images\/(?:p|smart)\//.test(src);
const dark = { ground: 'dark', under: true };

export function html(route, ctx) {
  if (route === 'produktet')
    return ctx.page(
      { under: true },
      box('w', firstFour(ctx).map((p) => `<span><img src="${p.src}" alt="" loading="lazy" decoding="sync" style="${p.style}"></span>`).join('')),
    );
  if (route.startsWith('koleksioni/')) {
    const c = collection(route, ctx);
    const url = c?.image && ctx.img(c.image);
    if (!url) return ctx.page({ under: true });
    if (isPair(url)) return ctx.page(dark, box('c'));
    const eye = eyeOf(url);
    const phone = eye?.src && ctx.img(eye.src);
    return ctx.page(
      dark,
      box(
        'c',
        `<picture>${phone ? `<source media="(max-width: 1023.98px)" srcset="${phone}">` : ''}<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo style="--p:${eye?.wide ?? '50% 35%'};--m:${eye?.phone ?? '50% 35%'}"></picture><i></i>`,
      ),
    );
  }
  const cat = ctx.category(route);
  if (!cat) return null;
  if (cat.id === 'cat-lente' || cat.id === 'cat-smart') return ctx.page(dark, box('b'));
  const sim = ctx.img('/images/sim/drive.webp');
  if (cat.id === 'cat-dielli' && sim)
    return ctx.page(dark, box('s', `<img src="${small(sim)}" srcset="${small(sim)} 1280w, ${sim} 2048w" sizes="max(100vw, 110vh)" alt="" fetchpriority="high" decoding="sync" data-sh-photo><i></i>`));
  const poster = hasPoster(cat.image) && ctx.img(POSTER.src);
  if (poster)
    // (the words are Albanian until the page has read which language the visitor chose: the photo lies where they need it)
    return ctx.page(
      { under: true },
      box(posterWords(cat.name.sq) ? 'o' : 'o sh-wall-u', `<img src="${poster}" srcset="${small(poster)} 640w, ${poster} 1536w" sizes="(min-width: 1024px) 100vw, 112vw" alt="" fetchpriority="high" decoding="sync" data-sh-photo>`),
    );
  // another photo, chosen in the CMS: the cover shows it as itself
  return ctx.page(cat.image ? dark : { under: true }, cat.image ? box('b') : '');
}

// (what a first screen draws itself is found in the HTML at once; asked for here is only what comes with the program)
export function preload(route, ctx) {
  const c = collection(route, ctx);
  if (c?.image && isPair(c.image)) return ctx.preloadImage(c.image);
  const cat = ctx.category(route);
  return cat?.image && !hasPoster(cat.image) && !['cat-lente', 'cat-smart', 'cat-dielli'].includes(cat.id) ? ctx.preloadImage(cat.image) : [];
}
