// Static first screens of "coming to us": /sherbimet, /rezervo, /kontakt, /klinika, /rreth-nesh (rules: _frame.mjs)
import { photoBox } from './_frame.mjs';

const MINE = /^(?:sherbimet|rezervo|kontakt|klinika|rreth-nesh)$/;

// the measured heights of the services opening (PageHero in src/site/components/SectionHeading.tsx)
export const css = '.sh-visit-srv{height:777px}@media(min-width:330px){.sh-visit-srv{height:734px}}@media(min-width:382px){.sh-visit-srv{height:706px}}@media(min-width:404px){.sh-visit-srv{height:674px}}@media(min-width:446px){.sh-visit-srv{height:631px}}@media(min-width:534px){.sh-visit-srv{height:567px}}@media(min-width:640px){.sh-visit-srv{height:648px}}@media(min-width:692px){.sh-visit-srv{height:616px}}@media(min-width:1024px){.sh-visit-srv{height:628px}}';

export function html(route, ctx) {
  if (!MINE.test(route)) return null;
  // the photo is the largest thing on the first screen: drawn here, a slow phone shows it seconds before the JavaScript does
  if (route === 'sherbimet')
    return ctx.page({ ground: 'dark', under: true }, photoBox(ctx, 'sh-visit-srv', '/images/hero/exam.webp', { style: 'opacity:.55', layers: ['linear-gradient(to top,#111111,rgb(17 17 17/.6),rgb(17 17 17/.45))'] }));
  return ctx.page();
}

export const preload = (route, ctx) => (route === 'sherbimet' ? ctx.preloadImage('/images/hero/exam.webp') : []);
