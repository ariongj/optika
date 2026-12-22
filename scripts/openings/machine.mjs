// Static first screens of "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart
// glasses (rules: _frame.mjs)
import { css as productCss, productScreen } from './choose.mjs';

// (a smart glasses product still opens like every other product; the rules it borrows go when it has an opening of its own)
export const css = `.sh-machine-lab,.sh-machine-smart{height:max(100svh - 32px,600px);background:#111111}.sh-machine-smart{background:#0d0d0d}${productCss}`;

export function html(route, ctx) {
  if (route === 'optical-lab') return ctx.page({ ground: 'dark', under: true }, '<div class="sh-machine-lab"></div>');
  if (route === 'syze-inteligjente') return ctx.page({ ground: 'dark', under: true }, '<div class="sh-machine-smart"></div>');
  return ctx.smart(route) ? productScreen(route, ctx) : null;
}

export function preload(route, ctx) {
  const p = ctx.smart(route) ? ctx.product(route) : null;
  return p?.images[0] ? ctx.preloadImage(p.images[0]) : [];
}
