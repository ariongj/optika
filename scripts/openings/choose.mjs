// Static first screens of "deciding": /produkt/… (frames, sunglasses, lenses), /lentet, /te-preferuarat (rules: _frame.mjs)
import fs from 'node:fs';

/*
 * The product page as it was before the new look: smart glasses still open like that (machine.mjs borrows the drawing).
 * These rules and `productScreen` go when machine.mjs has a screen of its own.
 */
const FORMER = [
  '.sh-choose-p{box-sizing:border-box;width:100%;max-width:1712px;margin:0 auto;padding:24px 16px 0}',
  '.sh-choose-pg{margin-top:43.5px}',
  '.sh-choose-pm{aspect-ratio:4/5;overflow:hidden;background:var(--sh-p)}',
  '.sh-choose-pm img{display:block;width:100%;height:100%;object-fit:cover}',
  '@media(min-width:640px){.sh-choose-p{max-width:1728px;padding:32px 24px 0}.sh-choose-pg{margin-top:51.5px}}',
  '@media(min-width:768px){.sh-choose-p{max-width:1744px;padding:32px 32px 0}}',
  '@media(min-width:1024px){.sh-choose-p{max-width:1776px;padding:32px 48px 0}.sh-choose-pg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:48px}.sh-choose-pl{grid-column:span 7/span 7}.sh-choose-pt{padding-left:100px}}',
  '@media(min-width:1280px){.sh-choose-pg{gap:64px}}',
].join('');
export const productScreen = (route, ctx) => {
  const p = ctx.product(route);
  const url = p?.images[0] && ctx.img(p.images[0]);
  if (!url) return ctx.page();
  return ctx.page(
    {},
    `<div class="sh-choose-p" aria-hidden="true"><div class="sh-choose-pg"><div class="sh-choose-pl${p.images.length > 1 ? ' sh-choose-pt' : ''}">` +
      `<div class="sh-choose-pm"><img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo></div></div></div></div>`,
  );
};

// The same measures as in src/site/look/choose: change them there and here.
export const css = [
  FORMER,
  // a frame: its photo under the header, the glasses in the middle (choose.css: .lk-choose-pair, .lk-choose-opening .lk-beside-figure)
  '.sh-choose-f{--fill:.94;width:100%;aspect-ratio:1;max-height:calc(100svh - 96px);container-type:size;background:var(--sh-p)}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-choose-f{--fill:.7;max-height:62svh}}',
  '@media(min-width:1024px){.sh-choose-f{--fill:.84;width:62%;max-height:none;aspect-ratio:auto;height:min(100svh - var(--sh-head) - var(--sh-line),76vw)}}',
  '.sh-choose-f img{--w:max(100cqw,80cqh,min(150cqw,var(--fill)*100cqw/var(--p,1)));--h:calc(var(--w)*1.25);inset:auto;top:clamp(100cqh - var(--h),50cqh - var(--y)*var(--h),0px);left:clamp(100cqw - var(--w),50cqw - var(--x)*var(--w),0px);width:var(--w);max-width:none;height:var(--h)}',
  '.sh-choose-f .sh-choose-any{inset:0;width:100%;height:100%}',
  // a lens: on a phone its picture behind the header, black below; from 1024 px on the light ground, below the header and at the
  // right (lens.css: .lk-choose-test, .lk-choose-scene; scene.css: .lk-eye-in)
  '.sh-choose-l{min-height:calc(100svh - 32px);background:#0d0d0d}.sh-choose-l>div{position:relative;overflow:hidden;height:max(44svh,260px);container-type:size}',
  '@media(min-width:1024px){.sh-choose-l{box-sizing:border-box;padding:var(--sh-head) 0 0 43%;background:var(--sh-o)}.sh-choose-l>div{height:max(520px,100svh - 32px - var(--sh-head))}}',
  '.sh-choose-l img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 52%}',
  // (the coating: a round window)
  '@media(min-width:1024px){.sh-choose-l .sh-choose-c picture{--d:min(100cqw - 128px,72cqh);position:absolute;top:calc((100cqh - var(--d))/2);left:calc((100cqw - var(--d))/2);width:var(--d);height:var(--d);overflow:hidden;border-radius:50%;box-shadow:0 0 0 3px #d4af37}.sh-choose-l .sh-choose-c img{object-position:84% 50%}}',
  '.sh-choose-l .sh-choose-s{--e:1.28562;--w:calc(max(100cqw,100cqh*var(--e))*var(--z,1));--h:calc(var(--w)/var(--e));inset:auto;left:clamp(100cqw - var(--w),50cqw - var(--x)*var(--w),0px);top:clamp(100cqh - var(--h),50cqh - var(--y)*var(--h),0px);width:var(--w);max-width:none;height:var(--h)}',
  '.sh-choose-l .sh-choose-sun{filter:blur(calc(var(--w)*.0055))}.sh-choose-sun~i{position:absolute;inset:0;background:#fff;mix-blend-mode:soft-light;opacity:.6}',
  '@media(max-width:1023.98px){.sh-choose-l .sh-choose-sun{--z:1.45;--y:.3!important}}@media(min-width:1024px){.sh-choose-l .sh-choose-sun{--z:1.32;--y:.34!important}}',
  '.sh-choose-l .sh-choose-g{display:flex;box-sizing:border-box;padding:64px 12% 64px}.sh-choose-g svg{flex:1 1 0;min-width:0;height:100%;overflow:visible;fill:rgb(190 215 219/.22);stroke:rgb(255 255 255/.85);stroke-width:.16;stroke-linejoin:round}.sh-choose-g svg+svg{stroke:#d4af37;stroke-width:.34}',
  '@media(min-width:1024px){.sh-choose-l .sh-choose-g{padding:24px 15% 87.6px}.sh-choose-g svg{fill:rgb(63 104 112/.22);stroke:#1f3c42}.sh-choose-g svg+svg{stroke:#a67c00}}',
  // the simulator: black, and its first picture where it stands (guide.css: .lk-lens-sim; simulator/LensSimulator.tsx)
  '.sh-choose-sim{box-sizing:border-box;height:max(100svh - 32px,560px);padding:261.7px 16px 0;background:#111111}@media(min-width:336px){.sh-choose-sim{padding-top:227.8px}}@media(min-width:640px){.sh-choose-sim{padding:135.9px 24px 0}}@media(min-width:768px){.sh-choose-sim{padding:135.9px 32px 0}}',
  '.sh-choose-sim div{overflow:hidden;aspect-ratio:1;border-radius:28px;background:#0a0a0b;box-shadow:0 0 0 1px rgb(255 255 255/.1)}.sh-choose-sim img{display:block;width:100%;height:100%;object-fit:cover}',
  '@media(min-width:640px){.sh-choose-sim div{aspect-ratio:3/2}}@media(min-width:1024px){.sh-choose-sim{padding:180px max(48px,calc((100% - 1680px)/2)) 0}.sh-choose-sim div{aspect-ratio:auto;width:calc(100% - 424px);height:max(440px,min(100svh - 360px,760px,56vw))}}',
].join('');

/** Where the pair is in a product photo: the table of src/site/look/frameFocus.ts. */
let focus;
function at(src) {
  focus ??= new Map([...fs.readFileSync(new URL('../../src/site/look/frameFocus.table.ts', import.meta.url), 'utf8').matchAll(/^([\w-]+):(.+)$/gm)].map((m) => [m[1], m[2].trim().split(',')]));
  const [, of, n] = /\/images\/(?:p|smart)\/([\w-]+?)(?:-(\d+))?\.webp$/.exec(src ?? '') ?? [];
  const v = focus.get(of)?.[Number(n ?? 1) - 1]?.split(' ').map((x) => Number(x) / 100);
  return v && { x: v[0], y: v[1], w: v[2] };
}

const first = 'alt="" fetchpriority="high" decoding="sync" data-sh-photo';
function frameScreen(p, ctx) {
  const url = p.images[0] && ctx.img(p.images[0]);
  if (!url) return ctx.page();
  const f = at(p.images[0]);
  return ctx.page({}, `<div class="sh-box sh-choose-f" aria-hidden="true"><img src="${url}" ${first} ${f ? `style="--x:${f.x};--y:${f.y};--p:${f.w}"` : 'class="sh-choose-any"'}></div>`);
}

/** What a lens opens with (KINDS and the pictures of src/site/look/choose/LensOpening.tsx). */
const scene = (ctx, name, x, y, more = '') => {
  const url = ctx.img(`/images/sim/${name}.webp`);
  const small = ctx.img(`/images/sim/${name}-sm.webp`);
  return url && small ? `<img class="sh-choose-s${more}" src="${small}" srcset="${small} 1280w, ${url} 2048w" sizes="max(100vw, 110vh)" ${first} style="--x:${x};--y:${y}">` : '';
};
const LENSES = {
  'p-lens-single': (ctx) => {
    const url = ctx.img('/images/anatomy/antireflex.webp');
    const phone = ctx.img('/images/anatomy/antireflex-m.webp');
    return url && phone ? `<picture><source media="(max-width: 1023.98px)" srcset="${phone}"><img src="${url}" ${first}></picture>` : '';
  },
  'p-lens-progressive': (ctx) => scene(ctx, 'street', 0.47, 0.5),
  'p-lens-screen': (ctx) => scene(ctx, 'desk', 0.6, 0.42),
  'p-lens-photochromic': (ctx) => scene(ctx, 'street', 0.47, 0.42),
  'p-lens-sun-rx': (ctx) => `${scene(ctx, 'drive', 0.45, 0.36, ' sh-choose-sun')}<i></i>`,
  // (the two slices of −8 in 1.50 and 1.74, as glass.tsx works them out, in two curves each)
  'p-lens-thin': () => ['M-3.1-25Q-5.6 0-3.1 25H4.35Q-9.05 0 4.35-25Z', 'M-1.98-25Q-3.68 0-1.98 25H2.83Q-5.89 0 2.83-25Z'].map((d) => `<svg viewBox="-5.75 -26.5 11.5 53"><path d="${d}"/></svg>`).join(''),
};
const lensOf = (p) => (p?.categoryId === 'cat-lente' ? LENSES[p.id] : undefined);

export function html(route, ctx) {
  // (the hearts are in the browser of the visitor: only the ground is known here)
  if (route === 'te-preferuarat') return ctx.page();
  // the simulator: it has its own controls where the black bar would lie
  if (route === 'lentet') {
    const url = ctx.img('/images/sim/street-poster.webp');
    return ctx.page({ ground: 'dark', under: true, bar: false }, `<div class="sh-choose-sim" aria-hidden="true"><div>${url ? `<img src="${url}" ${first}>` : ''}</div></div>`);
  }
  if (!route.startsWith('produkt/') || ctx.smart(route)) return null;
  const p = ctx.product(route);
  if (!p) return null;
  const lens = lensOf(p);
  const how = { 'p-lens-thin': ' class="sh-choose-g"', 'p-lens-single': ' class="sh-choose-c"' };
  if (lens) return ctx.page({ ground: 'dark', wide: 'light', under: true }, `<div class="sh-choose-l" aria-hidden="true"><div${how[p.id] ?? ''}>${lens(ctx)}</div></div>`);
  return frameScreen(p, ctx);
}

export function preload(route, ctx) {
  if (route === 'lentet') return ctx.preloadImage('/images/sim/street-poster.webp');
  const p = route.startsWith('produkt/') && !ctx.smart(route) ? ctx.product(route) : null;
  // (the picture of a lens is found in the HTML at once, in the size that fits)
  return p?.images[0] && !lensOf(p) ? ctx.preloadImage(p.images[0]) : [];
}
