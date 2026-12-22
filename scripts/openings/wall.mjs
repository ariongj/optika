// Static first screens of "finding a frame": /produktet, its categories, /koleksioni/… (rules: _frame.mjs)
import { photoBox } from './_frame.mjs';

// the heights of the category opening (src/site/components/shop/ShopHeader.tsx)
export const css = '.sh-wall-cat{height:470px}@media(min-width:640px){.sh-wall-cat{height:530px}}.sh-wall-smart{height:642px}@media(min-width:1024px){.sh-wall-smart{height:660px}}';

const SMART = /\/images\/(?:smart\/|cat\/smart)/;

export function html(route, ctx) {
  if (route === 'produktet' || route.startsWith('koleksioni/')) return ctx.page();
  if (!route.startsWith('produktet/')) return null;
  const cat = ctx.category(route);
  // smart glasses open on their own dark launch banner, not on a photo
  if (!cat || SMART.test(cat.image)) return ctx.page({ ground: 'dark', under: true }, photoBox(ctx, 'sh-wall-smart'));
  return ctx.page(
    { ground: 'dark', under: true },
    photoBox(ctx, 'sh-wall-cat', cat.image, {
      style: 'object-position:50% 24%',
      layers: ['linear-gradient(90deg,rgb(17 17 17/.9) 0%,rgb(17 17 17/.62) 42%,rgb(17 17 17/.12) 100%)', 'linear-gradient(to top,rgb(17 17 17/.7),transparent,rgb(17 17 17/.3))'],
    }),
  );
}

export function preload(route, ctx) {
  const cat = ctx.category(route);
  return cat ? ctx.preloadImage(cat.image) : [];
}
