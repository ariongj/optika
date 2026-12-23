// Static first screens of "finding a frame": /produktet, its categories, /koleksioni/… (rules: _frame.mjs)
import { photoBox } from './_frame.mjs';

// the heights of the category opening (src/site/components/shop/ShopHeader.tsx)
const steps = (name, list) => list.map(([from, px]) => (from ? `@media(min-width:${from}px){.${name}{height:${px}px}}` : `.${name}{height:${px}px}`)).join('');
export const css =
  steps('sh-wall-cat', [[0, 560], [640, 530]]) + steps('sh-wall-smart', [[0, 752], [360, 713], [376, 642], [480, 543], [640, 1071], [768, 1160], [1024, 595], [1280, 651], [1440, 667]]);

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
