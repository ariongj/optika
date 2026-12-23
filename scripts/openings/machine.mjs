// Static first screens of "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart
// glasses (rules: _frame.mjs)
import { css as productCss, productScreen } from './choose.mjs';

// The measures are those of src/site/look/machine/lab/making.css and src/site/components/smart/smart.css.
export const css = [
  // /optical-lab: the round glass with the photo of the lab in it, and the button that is held
  '.sh-machine-lab{--d:min(78vw,37svh);--cx:50%;--cy:calc(var(--sh-head) + 14px + var(--d)/2);position:relative;box-sizing:border-box;height:max(100svh + 2px,640px);overflow:hidden;background:#0d0d0d}',
  '.sh-machine-lab>div{position:absolute;top:calc(var(--cy) - var(--d)/2);left:calc(var(--cx) - var(--d)/2);width:var(--d);height:var(--d);overflow:hidden;border-radius:999px;background:#0a0a0a}',
  '.sh-machine-lab img{position:absolute;max-width:none}.sh-machine-lab>div>i{position:absolute;inset:0;border-radius:999px;box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.5),inset 0 0 36px 6px rgb(0 0 0/.6),inset 14px 18px 40px -22px rgb(255 255 255/.75)}',
  '@media(max-width:639.98px) and (max-height:740px){.sh-machine-lab{--d:min(66vw,30svh)}}@media(max-width:639.98px) and (max-height:600px){.sh-machine-lab{--d:min(66vw,22svh)}}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-machine-lab{--d:min(56vw,44svh)}}',
  '@media(min-width:1024px){.sh-machine-lab{--d:min(600px,43vw,64svh);--cx:71%;--cy:calc(var(--sh-head) + (100% - var(--sh-head) - 150px)/2);height:min(max(100svh - 32px,660px),1160px)}}',
  '@media(min-width:640px) and (max-width:1023.98px) and (max-height:560px){.sh-machine-lab{--d:min(38vw,62svh);--cx:calc(100% - var(--sh-g) - var(--d)/2);--cy:calc(var(--sh-head) + 4px + var(--d)/2);height:max(100svh + 2px,440px)}}',
  // /syze-inteligjente: the glasses in their light; their word waits for the language
  '.sh-machine-smart{--y0:calc(var(--sh-head) + 13svh);--bw:min(100vw,62svh);--bx:50%;--by:calc(var(--y0) + var(--bw)*.2);position:relative;height:max(100svh,560px);overflow:hidden;background:radial-gradient(70% 46% at var(--bx) var(--by),rgb(255 255 255/.13),transparent 74%) #0d0d0d}',
  '.sh-machine-smart img{position:absolute;top:calc(var(--by) - var(--bw)/4);left:calc(var(--bx) - var(--bw)/2);width:var(--bw);height:calc(var(--bw)/2);max-width:none}',
  '@media(max-width:639.98px) and (max-height:700px){.sh-machine-smart{--y0:calc(var(--sh-head) + 11svh);--bw:min(92vw,46svh);height:max(100svh,500px)}}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-machine-smart{--bw:min(86vw,68svh);--y0:calc(var(--sh-head) + 21svh)}}',
  '@media(min-width:640px) and (max-width:1023.98px) and (max-height:560px){.sh-machine-smart{--y0:calc(var(--sh-head) + 22svh);--bw:min(48vw,96svh);--bx:72%;height:100svh}}',
  '@media(min-width:1024px){.sh-machine-smart{--y0:calc(var(--sh-head) + 28.6svh);--bw:min(66vw,108svh);--by:calc(var(--y0) + var(--bw)*.055);height:max(100svh,640px)}}',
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

/** The picture of the glasses that the live ones take over from: STAND_IN.camera of src/site/components/smart/Hero.tsx */
const STAND = '/images/smart/stand-camera.webp';
function smart(ctx) {
  const url = ctx.img(STAND);
  return ctx.page({ ground: 'dark', under: true }, `<div class="sh-machine-smart" aria-hidden="true">${url ? `<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo>` : ''}</div>`);
}

export function html(route, ctx) {
  if (route === 'optical-lab') return lab(ctx);
  if (route === 'syze-inteligjente') return smart(ctx);
  return ctx.smart(route) ? productScreen(route, ctx) : null;
}

export function preload(route, ctx) {
  if (route === 'optical-lab') return ctx.preloadImage(BLANK.src);
  if (route === 'syze-inteligjente') return ctx.preloadImage(STAND);
  const p = ctx.smart(route) ? ctx.product(route) : null;
  return p?.images[0] ? ctx.preloadImage(p.images[0]) : [];
}
