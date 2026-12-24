// Static first screens of "deciding": /produkt/… (frames, sunglasses, lenses), /lentet, /te-preferuarat (rules: _frame.mjs)
import { words } from './_frame.mjs';

// product page: the main photo where the gallery draws it (src/site/pages/ProductPage.tsx, product/Gallery.tsx): page
// padding, one line of breadcrumb (19.5px), the gap, then a 4:5 box; from 1024px the 7-of-12 column, with room on
// its left for the thumbnail strip (84px + 16px) when the product has more than one photo
export const css = [
  '.sh-choose-p{box-sizing:border-box;width:100%;max-width:1712px;margin:0 auto;padding:24px 16px 0}',
  '.sh-choose-pg{margin-top:43.5px}',
  '.sh-choose-pm{aspect-ratio:4/5;overflow:hidden;background:var(--sh-p)}',
  '.sh-choose-pm img{display:block;width:100%;height:100%;object-fit:cover}',
  '@media(min-width:640px){.sh-choose-p{max-width:1728px;padding:32px 24px 0}.sh-choose-pg{margin-top:51.5px}}',
  '@media(min-width:768px){.sh-choose-p{max-width:1744px;padding:32px 32px 0}}',
  '@media(min-width:1024px){.sh-choose-p{max-width:1776px;padding:32px 48px 0}.sh-choose-pg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:48px}.sh-choose-pl{grid-column:span 7/span 7}.sh-choose-pt{padding-left:100px}}',
  '@media(min-width:1280px){.sh-choose-pg{gap:64px}}',
  '.sh-choose-sim{height:max(100svh - 32px,560px);background:#111111}',
].join('');

/** The product page as it is today: its first photo, in place. On a slow phone that is seconds before the JavaScript has it. */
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

export function html(route, ctx) {
  if (route === 'te-preferuarat') return words(ctx, 364, 430);
  // the simulator: it has its own controls where the black bar would lie
  if (route === 'lentet') return ctx.page({ ground: 'dark', under: true, bar: false }, '<div class="sh-choose-sim"></div>');
  if (!route.startsWith('produkt/') || ctx.smart(route)) return null;
  return productScreen(route, ctx);
}

export function preload(route, ctx) {
  if (route === 'lentet') return ctx.preloadImage('/images/sim/street-poster.webp');
  const p = route.startsWith('produkt/') && !ctx.smart(route) ? ctx.product(route) : null;
  return p?.images[0] ? ctx.preloadImage(p.images[0]) : [];
}
