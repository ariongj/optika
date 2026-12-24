// Static first screens of "finding a frame": /produktet, its categories, /koleksioni/… (rules: _frame.mjs)
import fs from 'node:fs';
import { brightGround, hasPeople, isNear, samePhoto } from '../../src/site/look/wall/samePhoto.js';
import { busyGround, darkGround } from '../../src/site/look/wall/studio.js';
import { mixed } from '../../src/site/look/wall/mix.js';
import { hasPoster, POSTER, posterWords } from '../../src/site/look/wall/lensWords.js';

// The same measures as in src/site/look/wall/wall.css (.lk-wall-poster, .lk-wall-sun, .lk-wall-lens-window, .lk-wall-cover,
// .lk-wall-plain) and scene.css (.lk-eye-in): change them there and here.
export const css = [
  '.sh-wall-b{height:max(calc(100svh - 32px),620px);background:#0d0d0d}@media(min-width:1024px){.sh-wall-b{background:var(--sh-o)}}',
  // all products: white, and on phones the first four pairs below the four lines of the sentence (.lk-wall-sentence, .lk-tile)
  '.sh-wall-w{height:100vh;background:var(--sh-o)}.sh-wall-w span{display:none}',
  '@media(min-width:340px) and (max-width:429.98px){.sh-wall-w span{position:absolute;display:block;overflow:hidden;top:calc(4*max(1.24*min(38px,9.2vw),44px) + 150px + var(--row,0)*(100vw/3 + 88.953px));left:0;width:calc(50% - 1px);aspect-ratio:3/2;background:#efefef}.sh-wall-w span:nth-child(2n){left:calc(50% + 1px)}.sh-wall-w span:nth-child(n+3){--row:1}}',
  '.sh-wall-w img{inset:auto;top:50%;left:50%;max-width:none;height:auto;aspect-ratio:4/5}',
  // the round pair with the two words in its lenses
  '.sh-wall-o{--w:130vw;--h:max(63svh,480px);--eye:calc(var(--h)*.5);height:var(--h);background:var(--sh-o)}.sh-wall-u{--h:max(80svh,620px);--eye:calc(var(--h)*.4)}',
  '@media(min-width:1024px){.sh-wall-o{--w:100vw;--h:max(86svh,41.4vw + 178px,600px);--eye:max(var(--sh-head) + 25.2vw,var(--h)*.46)}.sh-wall-u{--h:max(92svh,41.4vw + 330px,680px);--eye:max(var(--sh-head) + 25.2vw,var(--h)*.36)}}',
  '.sh-wall-o img{inset:auto;max-width:none;top:calc(var(--eye) - var(--w)*.6806);left:calc(50% - var(--w)/2);width:var(--w);height:calc(var(--w)*1.25)}',
  '.sh-wall-o:before{content:"";position:absolute;inset:0;background:linear-gradient(#a3a1a0 30%,#ebebeb 70%)}',
  // (on computers the grey of the photo becomes the ground of the page)
  '@media(min-width:1024px){.sh-wall-o{isolation:isolate}.sh-wall-o img{mix-blend-mode:multiply;filter:brightness(1.1)}.sh-wall-o:before{content:none}}',
  // the road
  '.sh-wall-s{height:max(86svh,580px);container-type:size;background:#0d0d0d}@media(min-width:1024px){.sh-wall-s{height:max(86svh,640px)}}',
  '.sh-wall-s img{max-width:none;--e:1.28562;--w:max(100cqw,100cqh*var(--e));--h:calc(var(--w)/var(--e));inset:auto;left:clamp(100cqw - var(--w),50cqw - .5*var(--w),0px);top:clamp(100cqh - var(--h),50cqh - .46*var(--h),0px);width:var(--w);height:var(--h)}',
  '.sh-wall-s i{background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.68) 40%,rgb(13 13 13/.92) 88%) 0 100%/100% 60% no-repeat,linear-gradient(rgb(13 13 13/.3),rgb(13 13 13/.24) 76px,rgb(13 13 13/0) 170px)}',
  // … on computers by day, from edge to edge below the header, and never down to the dashboard
  '@media(min-width:1024px){.sh-wall-s{height:clamp(320px,min(35vw,100svh - 32px - var(--sh-head) - 296px),760px);margin-top:var(--sh-head);background:var(--sh-p)}.sh-wall-s img{top:clamp(100cqh - var(--h),50cqh - .255*var(--h),0px)}.sh-wall-s i{display:none}}',
  // the shelf of the smart glasses: black on phones, on computers a window below the name of the page (.lk-wall-shelf-stage)
  '.sh-wall-x i{display:none}@media(min-width:1024px){.sh-wall-x i{display:block;top:calc(var(--sh-head) + 58px + .98*min(9.7vw,15svh,140px) + 1.45*clamp(18px,1.55vw,26px));background:#0d0d0d}}',
  // the round window with the street in it, below a title of one line (from 388 px on) or two
  '.sh-wall-b span{position:absolute;display:none;top:calc(var(--sh-head) + 151px);left:50%;translate:-50%;width:min(100% - 2*var(--sh-g),34svh,420px);aspect-ratio:1;overflow:hidden;border-radius:50%;container-type:size;background:#17191a}',
  '@media(min-width:348px){.sh-wall-b span{display:block}}@media(min-width:388px) and (max-width:1023.98px){.sh-wall-b span{top:calc(var(--sh-head) + 108px)}}',
  '@media(min-width:1024px){.sh-wall-b span{top:calc(var(--sh-head) + 28px);right:max(var(--sh-g),calc((100% - 1680px)/2));left:auto;translate:0;width:min(44vw,62svh,760px)}}',
  '@media(min-width:1024px){.sh-wall-b span{background:var(--sh-p)}}',
  '.sh-wall-b img{max-width:none;--e:1.28562;--w:calc(max(100cqw,100cqh*var(--e))*1.75);--h:calc(var(--w)/var(--e));inset:auto;left:clamp(100cqw - var(--w),50cqw - .46*var(--w),0px);top:clamp(100cqh - var(--h),50cqh - .27*var(--h),0px);width:var(--w);height:var(--h)}',
  // a collection with a photo of people (c), any other photo (c + a: on phones above the words), products on their pale ground (p)
  '.sh-wall-c{height:max(63svh,520px);background:#0d0d0d}.sh-wall-c img{object-position:var(--m)}.sh-wall-c i{inset:30% 0 0;height:auto;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.62) 52%,rgb(13 13 13/.86))}',
  '@media(max-width:1023.98px){.sh-wall-a img{height:320px}.sh-wall-a i{inset:128px 0 auto;height:193px;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.36) 46%,#0d0d0d)}}',
  '@media(min-width:1024px){.sh-wall-c{height:clamp(560px,74svh,900px);background:var(--sh-o)}.sh-wall-c img{object-position:var(--at-w)}}@media(min-width:1280px) and (min-aspect-ratio:3/2){.sh-wall-c.sh-slim picture{left:66%}}',
  '.sh-wall-p{height:max(63svh,520px);background:var(--g,linear-gradient(#dfd8da,#ebe5e7 24%,#f1ecee 60%))}.sh-wall-p img{--w:108vw;inset:auto;top:calc(198px - var(--y)*var(--w)*1.25);left:calc(50vw - var(--x)*var(--w));width:var(--w);max-width:none;height:calc(var(--w)*1.25);mask-image:linear-gradient(transparent 19%,#000 33% 60%,transparent 76%)}',
  '@media(min-width:1024px){.sh-wall-p{height:clamp(560px,74svh,900px);background:var(--g,var(--sh-o))}.sh-wall-p img{--w:58vw;top:calc(54% - var(--y)*var(--w)*1.25);right:0;left:auto;mask-composite:intersect}',
  '.sh-wall-p:not(.sh-wall-l) img{mix-blend-mode:multiply;filter:brightness(1.2) contrast(1.14);mask-image:linear-gradient(90deg,transparent,#000 16%),linear-gradient(transparent calc((var(--y) - .2)*100%),#000 calc((var(--y) - .12)*100%) calc((var(--y) + .11)*100%),transparent calc((var(--y) + .26)*100%))}}',
  // (on phones their words stand below the photo and make them this high)
  '@media(max-width:479.98px){.sh-wall-p,.sh-wall-a{height:max(63svh,690px)}}@media(max-width:1023.98px){.sh-wall-n{height:max(74svh,600px)}}',
  '.sh-wall-l img{top:var(--sh-head);right:0;left:auto;width:100%;height:auto;mask-image:linear-gradient(transparent,#000 5% 95%,transparent)}@media(min-width:1024px){.sh-wall-l img{width:58vw;height:calc(100% - var(--sh-head));object-fit:contain;object-position:100% 50%;mask-image:linear-gradient(90deg,transparent,#000 4%),linear-gradient(transparent,#000 5% 95%,transparent)}}',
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
  return { wide, phone: phone ? pc(phone[2], phone[3]) : wide, src: phone?.[1], night: /night: true/.test(at[0]) };
}

/** Where the pair is in a product photo: the table of src/site/look/frameFocus.ts. */
let focus;
function at(src) {
  focus ??= new Map([...fs.readFileSync(new URL('../../src/site/look/frameFocus.table.ts', import.meta.url), 'utf8').matchAll(/^([\w-]+):(.+)$/gm)].map((m) => [m[1], m[2].trim().split(',')]));
  const [, of, n] = /\/images\/(?:p|smart)\/([\w-]+?)(?:-(\d+))?\.webp$/.exec(src ?? '') ?? [];
  const v = focus.get(of)?.[Number(n ?? 1) - 1]?.split(' ').map((x) => Number(x) / 100);
  return v && { x: v[0], y: v[1], w: v[2] };
}

/** The first four of the wall, in its own order, each laid into its box as focusStyle() does it (src/site/look/frameFocus.ts). */
function firstFour(ctx) {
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
/** What is in the photo of a collection: the same decision as in src/site/look/wall/coverOf.ts. */
const kindOf = (src) => (at(src) ? (busyGround(src) || darkGround(src) ? 'other' : 'pair') : brightGround(src) ? 'bright' : hasPeople(src) ? 'people' : 'other');
/** black on phones, light on computers */
const day = { ground: 'dark', wide: 'light', under: true };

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
    const kind = kindOf(c.image);
    if (kind === 'pair' || kind === 'bright') {
      const pair = at(c.image);
      return ctx.page(
        { under: true },
        `<div class="sh-box sh-wall-p${pair ? '' : ' sh-wall-l'}" aria-hidden="true" style="${pair ? `--x:${pair.x};--y:${pair.y}` : `--g:${brightGround(c.image)}`}"><img src="${url}" srcset="${small(url)} 640w, ${url} 1536w" sizes="(min-width: 1024px) 60vw, 100vw" alt="" fetchpriority="high" decoding="sync" data-sh-photo></div>`,
      );
    }
    const eye = eyeOf(url);
    const phone = eye?.src && ctx.img(eye.src);
    return ctx.page(
      day,
      box(
        `c sh-beside${eye?.night ? ' sh-slim' : ''}${kind !== 'people' ? ' sh-wall-a' : isNear(c.image) ? ' sh-wall-n' : ''}`,
        `<picture>${phone ? `<source media="(max-width: 1023.98px)" srcset="${phone}">` : ''}<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo style="--at-w:${eye?.wide ?? '50% 35%'};--m:${eye?.phone ?? '50% 35%'}"></picture><i></i>`,
      ),
    );
  }
  const cat = ctx.category(route);
  if (!cat) return null;
  const street = ctx.img('/images/sim/street.webp');
  if (cat.id === 'cat-lente')
    return ctx.page(
      day,
      box('b', street ? `<span><img src="${small(street)}" srcset="${small(street)} 1280w, ${street} 2048w" sizes="(min-width: 1024px) calc(min(44vw, 62vh, 760px) * 2.25), 420px" alt="" fetchpriority="high" decoding="sync" data-sh-photo></span>` : ''),
    );
  if (cat.id === 'cat-smart') return ctx.page(day, box('b sh-wall-x', '<i></i>'));
  const sim = ctx.img('/images/sim/drive.webp');
  if (cat.id === 'cat-dielli' && sim)
    return ctx.page(day, box('s', `<img src="${small(sim)}" srcset="${small(sim)} 1280w, ${sim} 2048w" sizes="max(100vw, 110vh)" alt="" fetchpriority="high" decoding="sync" data-sh-photo><i></i>`));
  const poster = hasPoster(cat.image) && ctx.img(POSTER.src);
  if (poster)
    // (the words are Albanian until the page has read which language the visitor chose: the photo lies where they need it)
    return ctx.page(
      { under: true },
      box(posterWords(cat.name.sq) ? 'o' : 'o sh-wall-u', `<img src="${poster}" srcset="${small(poster)} 640w, ${poster} 1536w" sizes="(min-width: 1024px) 100vw, 130vw" alt="" fetchpriority="high" decoding="sync" data-sh-photo>`),
    );
  // another photo, chosen in the CMS: the cover shows it as itself
  return ctx.page(cat.image ? day : { under: true }, cat.image ? box('b') : '');
}

// (what a first screen draws itself is found in the HTML at once; asked for here is only what comes with the program)
export function preload(route, ctx) {
  const cat = ctx.category(route);
  return cat?.image && !hasPoster(cat.image) && !['cat-lente', 'cat-smart', 'cat-dielli'].includes(cat.id) ? ctx.preloadImage(cat.image) : [];
}
