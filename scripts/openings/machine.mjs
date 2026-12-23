// Static first screens of "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart
// glasses (rules: _frame.mjs)
import { css as productCss, productScreen } from './choose.mjs';

// The measures are those of src/site/look/machine/lab/making.css.
export const css = [
  // /optical-lab: the round glass with the photo of the lab in it, and the button that is held
  '.sh-machine-lab{--d:min(78vw,37svh);--cx:50%;--cy:calc(var(--sh-head) + 14px + var(--d)/2);position:relative;box-sizing:border-box;height:max(100svh + 2px,640px);overflow:hidden;background:#0d0d0d}',
  '.sh-machine-lab>div{position:absolute;top:calc(var(--cy) - var(--d)/2);left:calc(var(--cx) - var(--d)/2);width:var(--d);height:var(--d);overflow:hidden;border-radius:999px;background:#0a0a0a}',
  '.sh-machine-lab img{position:absolute;max-width:none}.sh-machine-lab>div>i{position:absolute;inset:0;border-radius:999px;box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.5),inset 0 0 36px 6px rgb(0 0 0/.6),inset 14px 18px 40px -22px rgb(255 255 255/.75)}',
  '@media(max-width:639.98px) and (max-height:740px){.sh-machine-lab{--d:min(66vw,30svh)}}@media(max-width:639.98px) and (max-height:600px){.sh-machine-lab{--d:min(66vw,22svh)}}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-machine-lab{--d:min(56vw,44svh)}}',
  '@media(min-width:1024px){.sh-machine-lab{--d:min(600px,43vw,64svh);--cx:71%;--cy:calc(var(--sh-head) + (100% - var(--sh-head) - 150px)/2);height:min(max(100svh - 32px,660px),1160px)}}',
  '@media(min-width:640px) and (max-width:1023.98px) and (max-height:560px){.sh-machine-lab{--d:min(38vw,62svh);--cx:calc(100% - var(--sh-g) - var(--d)/2);--cy:calc(var(--sh-head) + 4px + var(--d)/2);height:max(100svh + 2px,440px)}}',
  '.sh-machine-smart{height:max(100svh - 32px,600px);background:#0d0d0d}',
  productCss,
].join('');

/** The first photo behind the glass: GLASS_PHOTOS[0] of src/site/look/machine/lab/steps.ts */
const BLANK = { src: '/images/s/lab-blank.webp', ratio: 16 / 9, x: 0.5, y: 0.52, size: 0.96 };
function lab(ctx) {
  const { src, ratio, x, y, size } = BLANK;
  const url = ctx.img(src);
  const crop = `height:${100 / size}%;width:${(100 * ratio) / size}%;left:${50 - (x * 100 * ratio) / size}%;top:${50 - (y * 100) / size}%`;
  return ctx.page({ ground: 'dark', under: true }, `<div class="sh-machine-lab" aria-hidden="true"><div>${url ? `<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo style="${crop}">` : ''}<i></i></div></div>`);
}

export function html(route, ctx) {
  if (route === 'optical-lab') return lab(ctx);
  if (route === 'syze-inteligjente') return ctx.page({ ground: 'dark', under: true }, '<div class="sh-machine-smart"></div>');
  return ctx.smart(route) ? productScreen(route, ctx) : null;
}

export function preload(route, ctx) {
  if (route === 'optical-lab') return ctx.preloadImage(BLANK.src);
  const p = ctx.smart(route) ? ctx.product(route) : null;
  return p?.images[0] ? ctx.preloadImage(p.images[0]) : [];
}
