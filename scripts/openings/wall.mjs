// Static first screens of "finding a frame": /produktet, its categories, /koleksioni/… (rules: _frame.mjs)

// the heights of the category opening (src/site/components/shop/ShopHeader.tsx, look/light.css, look/former.css)
const steps = (name, list) => list.map(([from, h]) => (from ? `@media(min-width:${from}px){.${name}{height:${h}}}` : `.${name}{height:${h}}`)).join('');
export const css =
  steps('sh-wall-cat', [[0, '560px'], [640, '530px'], [1024, 'clamp(600px,74svh,780px)']]) +
  steps('sh-wall-smart', [[0, '980px'], [640, '900px'], [1024, 'clamp(620px,78svh,820px)']]) +
  '@media(max-width:1023.98px){.sh-wall-cat img{object-position:50% 24%}}' +
  // (as EyePhoto turns the pair: at 54 % 46 %, zoom 1.08; .lk-eye-in in look/scene.css)
  '@media(min-width:1024px){.sh-wall-smart picture{overflow:hidden;container-type:size}.sh-wall-smart img{--w:calc(max(100cqw,80cqh)*1.08);--h:calc(var(--w)/.8);inset:auto;left:clamp(100cqw - var(--w),54cqw - .53*var(--w),0px);top:clamp(100cqh - var(--h),46cqh - .53*var(--h),0px);width:var(--w);height:var(--h)}}';

/** (phones: the words stand on the photo) */
const SHADE =
  '<i style="background:linear-gradient(90deg,rgb(17 17 17/.9) 0%,rgb(17 17 17/.62) 42%,rgb(17 17 17/.12) 100%)"></i><i style="background:linear-gradient(to top,rgb(17 17 17/.7),transparent,rgb(17 17 17/.3))"></i>';

const SMART = /\/images\/(?:smart\/|cat\/smart)/;
/** from 1024 px: which part of the photo stands beside the name (`besideAt` in src/site/look/photos.ts) */
const AT = { optike: '47.0% 19.0%', dielli: '58.7% 16.5%', sport: '55.0% 50.0%', lente: '72.0% 50.0%' };
/** the pair on a light ground, for computers (`day` in photos.ts) */
const SMART_DAY = '/images/smart/rb-display.webp';


export function html(route, ctx) {
  if (route === 'produktet' || route.startsWith('koleksioni/')) return ctx.page();
  if (!route.startsWith('produktet/')) return null;
  const cat = ctx.category(route);
  const page = (body) => ctx.page({ ground: 'dark', wide: 'light', under: true }, body);
  // smart glasses open on their own banner, black on phones, not on a photo
  if (!cat || SMART.test(cat.image)) {
    const day = ctx.img(SMART_DAY);
    return page(`<div class="sh-box sh-wall-smart sh-beside" aria-hidden="true">${day ? `<picture><source media="(min-width: 1024px)" srcset="${day}"><img alt=""></picture>` : ''}</div>`);
  }
  const url = ctx.img(cat.image);
  const at = AT[/\/cat\/([\w-]+)\.webp$/.exec(cat.image)?.[1]] ?? '50% 20%';
  return page(
    `<div class="sh-box sh-wall-cat sh-beside" style="--at-w:${at}" aria-hidden="true">${url ? `<picture><img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo></picture>${SHADE}` : ''}</div>`,
  );
}

export function preload(route, ctx) {
  const cat = ctx.category(route);
  if (!cat) return [];
  return SMART.test(cat.image) ? [...ctx.preloadImage(cat.image, '(max-width: 1023.98px)'), ...ctx.preloadImage(SMART_DAY, '(min-width: 1024px)')] : ctx.preloadImage(cat.image);
}
