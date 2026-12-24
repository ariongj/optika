// Static first screens of "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart
// glasses (rules: _frame.mjs)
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
  // /produkt/… of smart glasses (src/site/look/machine/turn/turn.css): the round light and the pair in front of it
  '.sh-machine-turn{--d:min(72vw,32svh);--bw:min(100vw,58svh);--cx:50%;--top:calc(var(--sh-head) + 62px + 1.96*min(40px,10.6vw));position:relative;height:calc(var(--top) + var(--d) + 100svh);overflow:hidden;background:#0d0d0d}',
  '.sh-machine-turn i{position:absolute;top:var(--top);left:calc(var(--cx) - var(--d)/2);width:var(--d);height:var(--d);border-radius:999px}',
  '.sh-machine-turn img{position:absolute;top:calc(var(--top) + var(--d)/2 - var(--bw)/4);left:calc(var(--cx) - var(--bw)/2);width:var(--bw);height:calc(var(--bw)/2);max-width:none}',
  '.sh-machine-turn .sh-machine-own{top:var(--top);left:0;width:100%;height:calc(var(--d) - 10px);object-fit:contain}',
  '@media(min-width:640px) and (max-width:1023.98px){.sh-machine-turn{--d:min(58vw,44svh);--bw:min(84vw,74svh);--top:calc(var(--sh-head) + 62px + 109.76px)}}',
  '@media(min-width:640px) and (max-width:1023.98px) and (max-height:560px){.sh-machine-turn{--d:min(38vw,60svh);--bw:min(56vw,104svh);--cx:70%;--top:calc(var(--sh-head) + 52px)}}',
  '@media(min-width:1024px){.sh-machine-turn{--w:min(100vw,1776px);--h:clamp(660px,100svh - 32px,1240px);--d:min(.43*var(--w),var(--h) - var(--sh-head) - 316px);--bw:min(.63*var(--w),var(--d)*1.86);--cx:calc(50% + .175*var(--w));--top:calc(var(--sh-head) + 12px);height:var(--h)}.sh-machine-turn .sh-machine-own{left:35%;width:65%;height:calc(var(--h) - var(--top) - 316px)}}',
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

/** The six pairs in the colour they open with: MODELS of src/site/look/machine/turn/looks.ts */
const TURN = {
  'p-rayban-meta-wayfarer': ['rb-wayfarer', 'wayfarer-black', '#ece8df'],
  'p-rayban-meta-aviator': ['rb-aviator', 'aviator-gold', '#d4af37'],
  'p-rayban-meta-zena': ['rb-zena', 'zena-black', '#ece8df'],
  'p-oakley-meta-hstn': ['oakley-hstn', 'hstn-black', '#ece8df'],
  'p-rayban-meta-audio': ['rb-audio', 'audio-matte', '#a9a7a2'],
  'p-meta-rayban-display': ['rb-display', 'display-black', '#74838a'],
};
/** The picture it opens with: our pair in front of its light, or (other photos in the CMS, a new model) its own first photo. */
const turnOf = (p) => {
  const own = p?.images[0];
  const [photo, still, light] = TURN[p?.id] ?? [];
  return photo && own?.endsWith(`/images/smart/${photo}.webp`) ? { src: `/images/smart/turn-${still}.webp`, light } : own ? { src: own } : null;
};
function turn(route, ctx) {
  const t = turnOf(ctx.product(route));
  const url = t && ctx.img(t.src);
  const pic = url ? `${t.light ? `<i style="background:${t.light}"></i>` : ''}<img src="${url}" alt="" fetchpriority="high" decoding="sync" data-sh-photo${t.light ? '' : ' class="sh-machine-own"'}>` : '';
  return ctx.page({ ground: 'dark', under: true }, `<div class="sh-machine-turn" aria-hidden="true">${pic}</div>`);
}

export function html(route, ctx) {
  if (route === 'optical-lab') return lab(ctx);
  if (route === 'syze-inteligjente') return smart(ctx);
  return ctx.smart(route) ? turn(route, ctx) : null;
}

export function preload(route, ctx) {
  if (route === 'optical-lab') return ctx.preloadImage(BLANK.src);
  if (route === 'syze-inteligjente') return ctx.preloadImage(STAND);
  const t = ctx.smart(route) ? turnOf(ctx.product(route)) : null;
  return t ? ctx.preloadImage(t.src) : [];
}
