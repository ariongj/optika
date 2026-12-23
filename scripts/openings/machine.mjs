// Static first screens of "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart
// glasses (rules: _frame.mjs)
import { cover, coverPreload } from './_frame.mjs';
import { css as productCss, productScreen } from './choose.mjs';

// (a smart glasses product still opens like every other product; the rules it borrows go when it has an opening of its own)
export const css = `.sh-machine-smart{height:max(100svh - 32px,600px);background:#0d0d0d}${productCss}`;

const LAB = { src: '/images/s/lab-laser.webp', at: '48% 51%', slim: true };

export function html(route, ctx) {
  if (route === 'optical-lab') return cover(ctx, LAB);
  if (route === 'syze-inteligjente') return ctx.page({ ground: 'dark', under: true }, '<div class="sh-machine-smart"></div>');
  return ctx.smart(route) ? productScreen(route, ctx) : null;
}

export function preload(route, ctx) {
  if (route === 'optical-lab') return coverPreload(ctx, LAB);
  const p = ctx.smart(route) ? ctx.product(route) : null;
  return p?.images[0] ? ctx.preloadImage(p.images[0]) : [];
}
