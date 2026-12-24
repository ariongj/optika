// The frame around every static first screen: the announcement line, the header, the black bar of phones, and the home
// page. What a page itself draws comes from the module of its group (wall, choose, counter, visit, machine, mirror).
//
// A static first screen is what stands in #root before any JavaScript has run; React replaces it. It has to lie exactly
// where the real page draws the same things (src/site/look/frame.css), or the page jumps. It holds grounds, photos and
// shapes but no words: the page can't read which language the visitor chose (there is no inline script), so the words
// come with React.
//
// A module exports
//   css                  its rules; every class name starts with sh-<group>-  (sent only with the pages it draws)
//   html(route, ctx)     the first screen of one of its routes, or null when the route is not its own
//   preload(route, ctx)  <link rel="preload"> tags for the picture it opens with, [] when there is none
// ctx has: base, db, esc, category(route), product(route), img(src), preloadImage(src, media),
//   beside(src): object-position of a photo that stands beside the words,
//   page({ ground: 'light' | 'dark', wide, under, bar }, body)   puts the frame around it. `under`: the opening starts at the
//     top edge, behind the header (as useGround says it in the page); `bar: false`: no black bar (camera, simulator);
//     `wide: 'light'`: dark on phones and light from 1024 px, as `wide` of useGround

const icon = (body) => `<svg viewBox="0 0 24 24">${body}</svg>`;
const MENU = icon('<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>');
const SEARCH = icon('<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>');
const HEART = icon('<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>');
const BAG = icon('<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>');

// The same measures as in src/site/look (tokens.css, look.css, frame.css): change them there and here.
// The two tones of the shop on computers (src/site/look/room.ts, colours as in tokens.css and room.css): ground of the openings,
// ground of the page, ground of a grey part, the line above the header.
const ROOMS = { white: ['#fff', '#fafafa', '#f2f2f2', '#f2f2f2'], sand: ['#dcd4c7', '#dcd4c7', '#d0c7b8', '#0d0d0d'] };
const roomCss = ([opening, page, grey, line]) =>
  '#root{--sh-o:#fff;--sh-p:#f2f2f2;--sh-l:#0d0d0d}' + `@media(min-width:1024px){body{background:${page}}#root{--sh-o:${opening};--sh-p:${grey};--sh-l:${line}}}`;

const CSS = [
  'body{margin:0;background:#fafafa}',
  '#root{--sh-line:32px;--sh-head:60px;--sh-g:16px}',
  '@media(min-width:640px){#root{--sh-g:24px}}@media(min-width:768px){#root{--sh-g:32px}}@media(min-width:1024px){#root{--sh-head:76px;--sh-g:48px}}',
  '.sh-line{height:32px;background:#0d0d0d}@media(min-width:1024px){.sh-line:not(.sh-d){background:var(--sh-l)}}',
  '.sh-h{position:relative;z-index:1;box-sizing:border-box;display:flex;align-items:center;height:var(--sh-head);padding:0 max(var(--sh-g),calc((100% - 1680px)/2));color:#0d0d0d}',
  '.sh-h.sh-d{color:#fff}.sh-h.sh-d:not(.sh-u){background:#0d0d0d}',
  '.sh-u{margin-bottom:calc(var(--sh-head)*-1)}',
  '.sh-u.sh-d:before{content:"";position:absolute;z-index:-1;inset:0 0 calc(var(--sh-head)*-.9);background:linear-gradient(rgb(13 13 13/.72),rgb(13 13 13/.6) 45%,rgb(13 13 13/0))}',
  // (dark on phones, light on computers)
  '@media(min-width:1024px){.sh-h.sh-w{color:#0d0d0d;background:none!important}.sh-w.sh-u.sh-d:before{content:none}}',
  '.sh-logo{display:block;flex:none;height:28px;fill:currentColor}@media(min-width:360px){.sh-logo{height:30px}}',
  '@media(min-width:1024px){.sh-logo{height:27px}}@media(min-width:1536px){.sh-logo{height:30px}}',
  '.sh-h>svg:not(.sh-logo),.sh-k svg{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  '.sh-h>svg:last-of-type:not(.sh-logo){margin-left:auto}',
  // (no black bar: the way to the menu is up here)
  '.sh-h>.sh-m{margin-left:auto}.sh-h>.sh-m~svg:last-of-type:not(.sh-logo){margin-left:24px}',
  '.sh-x{display:none;box-sizing:border-box;width:24px;height:10px;margin-left:auto;border:solid;border-width:2px 0}',
  // the black bar: three buttons and the gold one
  '.sh-k{position:fixed;z-index:3;inset:auto 12px calc(12px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;align-items:center;height:64px;max-width:480px;margin:0 auto;padding:6px;border-radius:99px;background:#0d0d0d;box-shadow:inset 0 0 0 1px rgb(255 255 255/.2);color:#fff}',
  '.sh-k span{display:grid;place-items:center;flex:none;width:48px}.sh-k b{flex:1;height:52px;margin-left:6px;border-radius:99px;background:#d4af37}',
  '@media(max-width:359.98px){.sh-k span{width:44px}.sh-k b{margin-left:4px}}',
  '@media(min-width:1024px){.sh-k,.sh-h>svg:not(.sh-logo){display:none}.sh-x{display:block}}',
  // a photo or a black ground over the whole width, `--h` high
  '.sh-box{position:relative;overflow:hidden;background:#111111}.sh-box img,.sh-box i{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
  '.sh-load{position:fixed;inset:0 0 auto;z-index:4;height:2px;overflow:hidden;animation:sh-in .2s .9s both}',
  '.sh-load:before{content:"";display:block;width:40%;height:100%;background:#d4af37;animation:sh-run 1.1s ease-in-out infinite}',
  '@keyframes sh-in{from{opacity:0}}@keyframes sh-run{from{transform:translateX(-100%)}to{transform:translateX(250%)}}',
  '@media(prefers-reduced-motion:reduce){.sh-load:before{width:100%;animation:none}}',
].join('');

// a photo beside the words, from 1024 px: `sh-beside` on the .sh-box, `sh-across` too where it lies under them (look/light.css)
const BESIDE =
  '@media(min-width:1024px){.sh-beside{background:var(--sh-o)}.sh-beside picture{position:absolute;inset:var(--sh-head) 0 0 43%}.sh-beside img{object-position:var(--at-w,50% 35%)}.sh-beside i{display:none}}' +
  '@media(min-width:1024px) and (min-aspect-ratio:5/4){.sh-across picture{left:0}.sh-across img{object-position:var(--at-q,60% 14%)}}' +
  // (a picture that glows in the dark: upright and narrower)
  '@media(min-width:1024px){.sh-slim picture{left:60%}}';

// the openings of src/site/look/openings.tsx: `Cover` (one photo to the edges; from 1024 px on the right of a white column, or over
// the whole width where its left half is light) and `Words` (as high as measured; black on phones, white from 1024 px)
const OPENINGS =
  '.sh-cover{height:max(calc(100svh - 32px),520px)}.sh-cover img{object-position:var(--at-m)}.sh-cover i{top:30%;height:70%;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.62) 52%,rgb(13 13 13/.86))}' +
  '.sh-words{height:var(--m);background:#0d0d0d}' +
  '@media(min-width:1024px){.sh-cover{height:max(88svh,620px);background:var(--sh-o)}.sh-words{height:var(--d);background:var(--sh-o)}}' +
  BESIDE;

const HOME_CSS =
  '.sh-home{height:calc(100svh - 32px);min-height:560px;max-height:1100px}@media(min-width:640px){.sh-home{min-height:640px}}' +
  '@media(min-width:768px) and (max-width:1023.98px){.sh-home img{object-position:var(--at)}}';

/**
 * @param room the tone of this build: sand or white
 * @param logo the inner paths of the shop's mark and name (src/components/brand/Logo.tsx) */
export function makeFrame({ logo, room = 'sand' }) {
  const LOGO = `<svg class="sh-logo" viewBox="0 0 1557 274">${logo}</svg>`;
  const load = '<div class="sh-load" aria-hidden="true"></div>';
  const page = ({ ground = 'light', wide = ground, under = false, bar = true } = {}, body = '') =>
    `${load}<div class="sh-line${wide === 'dark' ? ' sh-d' : ''}"></div><div class="sh-h${ground === 'dark' ? ' sh-d' : ''}${ground === 'dark' && wide === 'light' ? ' sh-w' : ''}${under ? ' sh-u' : ''}" aria-hidden="true">${LOGO}${bar ? '' : MENU.replace('<svg', '<svg class="sh-m"')}${HEART}<span class="sh-x"></span></div>${body}` +
    (bar ? `<div class="sh-k" aria-hidden="true"><span>${MENU}</span><span>${SEARCH}</span><span>${BAG}</span><b></b></div>` : '');
  /**
   * The home page: its first photo exactly where the slideshow draws it. Phones: the portrait crop under the same shading;
   * from 1024 px without any, beside the words, or (`across`) over the whole width.
   */
  const home = ({ src, portrait, at = '50% 50%', atWide = at, across, quiet, after = '' }) =>
    page(
      { ground: 'dark', wide: 'light', under: true },
      `<div class="sh-box sh-home sh-beside${across ? ' sh-across' : ''}" style="--at:${at};--at-w:${atWide}${quiet ? `;--at-q:${quiet}` : ''}" aria-hidden="true"><picture>${portrait ? `<source media="(max-width: 767px)" srcset="${portrait}">` : ''}<img src="${src}" alt="" fetchpriority="high" decoding="sync"></picture>` +
        '<i style="background:linear-gradient(to right,rgba(17,17,17,.8),rgba(17,17,17,.4),rgba(17,17,17,.05))"></i>' +
        `<i style="background:linear-gradient(to top,rgba(17,17,17,.7),transparent,rgba(17,17,17,.3))"></i></div>${after}`,
    );
  return { css: CSS + roomCss(ROOMS[room]) + OPENINGS, homeCss: HOME_CSS, load, page, home };
}

/**
 * The opening `Cover`: `photo` { src, at, phone?, atPhone?, atWide?, across? } with the points of look/photos.ts ("50% 40%": the
 * glasses in the photo). `atWide`: the middle between two people; `across`: the photo's `quiet`; `slim`: its `night`.
 */
export const cover = (ctx, { src, at, phone, atPhone = at, atWide = at, across, slim }) => {
  const url = ctx.img(src);
  const small = phone && ctx.img(phone);
  const pic = url && `<picture>${small ? `<source media="(max-width: 1023.98px)" srcset="${small}">` : ''}<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo></picture><i></i>`;
  return ctx.page({ ground: 'dark', wide: 'light', under: true }, `<div class="sh-box sh-cover sh-beside${across ? ' sh-across' : slim ? ' sh-slim' : ''}" style="--at-m:${atPhone};--at-w:${atWide}${across ? `;--at-q:${across}` : ''}" aria-hidden="true">${pic || ''}</div>`);
};
/** … and its picture, asked for in the head */
export const coverPreload = (ctx, { src, phone }) =>
  phone ? [...ctx.preloadImage(phone, '(max-width: 1023.98px)'), ...ctx.preloadImage(src, '(min-width: 1024px)')] : ctx.preloadImage(src);

/** The opening `Words`, black on phones and white on computers: as high as it is on a phone (390 px) and on a computer (1440 px). */
export const words = (ctx, phone, computer) => ctx.page({ ground: 'dark', wide: 'light', under: true }, `<div class="sh-words" style="--m:${phone}px;--d:${computer}px"></div>`);

/** A photo (or, without one, a black ground) over the whole width, with layers of shading on it: the opening of a page. */
export const photoBox = (ctx, className, src, { style = '', layers = [] } = {}) => {
  const url = src && ctx.img(src);
  if (!url) return `<div class="sh-box ${className}" aria-hidden="true"></div>`;
  return `<div class="sh-box ${className}" aria-hidden="true"><img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo${style ? ` style="${style}"` : ''}>${layers.map((bg) => `<i style="background:${bg}"></i>`).join('')}</div>`;
};
