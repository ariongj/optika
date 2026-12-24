// Static first screens of "coming to us": /sherbimet, /rezervo, /kontakt, /klinika, /rreth-nesh (rules: _frame.mjs)
//
//   /sherbimet    the black of the board
//   /rezervo      white
//   /kontakt      white: whether the shop is open is not known here, so nothing is said about it
//   /klinika      the eye microscope in the dark, before the light comes (src/site/look/visit/clinic.css, .lk-visit-beam)
//   /rreth-nesh   mother and daughter, before the photo parts (src/site/look/visit/about.css, .lk-visit-thirty)
//
// The two photos lie exactly where the page draws them: change the measures there and here.

const MINE = /^(?:sherbimet|rezervo|kontakt|klinika|rreth-nesh)$/;
const BEAM = '/images/s/klinika.webp';
const FAMILY = '/images/hero/family.webp';

export const css = [
  '.sh-visit-black{height:calc(100svh - 32px);background:#0d0d0d}.sh-visit-white{height:calc(100svh - 32px - var(--sh-head))}.sh-visit-white,.sh-box.sh-visit-ab{background:var(--sh-o);box-shadow:0 calc(var(--sh-head)*-1) #fff}',

  '.sh-visit-cl{position:relative;height:max(calc(100svh - 32px),600px);background:#0d0d0d}',
  '.sh-visit-cl>div{--w:max(100cqw,150cqh);--l:clamp(100cqw - var(--w),50cqw - .495*var(--w),0px);--t:.35;position:absolute;inset:0 0 auto;height:66%;overflow:hidden;container-type:size}',
  '.sh-visit-cl img{position:absolute;top:calc((100cqh - var(--w)/1.5)*var(--t));left:var(--l);width:var(--w);height:calc(var(--w)/1.5);max-width:none;filter:brightness(.26) grayscale(.7)}',
  '.sh-visit-cl>div:after{content:"";position:absolute;inset:40% 0 0;background:linear-gradient(rgb(13 13 13/0),rgb(13 13 13/.6) 55%,#0d0d0d 97%)}',
  '@media(min-width:1024px){.sh-visit-cl{height:min(max(calc(100svh - 32px),640px),1200px)}.sh-visit-cl>div{--l:clamp(100cqw - var(--w),58cqw - .495*var(--w),0px);--t:.12;height:100%}',
  '.sh-visit-cl>div:after{inset:0;background:linear-gradient(0deg,rgb(13 13 13/.86),rgb(13 13 13/.66) 34%,rgb(13 13 13/.44) 50%,rgb(13 13 13/0) 68%),linear-gradient(90deg,rgb(13 13 13/.5),rgb(13 13 13/0) 50%)}}',

  // --fs: the headline under the photo (Albanian, 24 letters), --t: its height
  '.sh-box.sh-visit-ab{--e:max(var(--sh-g),calc((100vw - 1680px)/2));--fs:min(52px,calc((100vw - 32px)/7.6));--t:calc(18px + 2.1*var(--fs));box-sizing:border-box;height:max(calc(100svh - 186px),calc(119vw + var(--t)));padding:0 0 var(--t)}',
  '.sh-visit-ab>div{--fig:min((100cqw - 176px)/1.2,(100cqh - 88cqw - 26px)/.71);--gap:calc(var(--fig)*.71 + 32px);--half:calc((100cqh - var(--gap))/2);position:relative;height:100%;overflow:hidden;container-type:size}',
  '.sh-visit-ab b{position:absolute;overflow:hidden;background:#f1f1f1}.sh-box.sh-visit-ab img{inset:auto;max-width:none}',
  '@media(max-width:639.98px){.sh-visit-ab b{--w:183.5cqw;--h:calc(var(--w)/1.5);left:0;top:calc(var(--gap)/2);width:100%;height:var(--half)}.sh-visit-ab b+b{top:auto;bottom:calc(var(--gap)/2)}',
  '.sh-box.sh-visit-ab img{top:min(0px,calc(var(--half) - var(--h)*.522));left:0;width:var(--w);height:var(--h)}.sh-box.sh-visit-ab b+b img{top:min(0px,calc(var(--half) - var(--h)*.545));left:auto;right:0}}',
  '@media(min-width:640px){.sh-box.sh-visit-ab{--fs:min(140px,calc((100vw - 2*var(--e))/13.2));--t:calc(26px + 1.14*var(--fs));height:auto}.sh-visit-ab>div{height:min(62vw,calc(100svh - 306px))}.sh-visit-ab b{inset:0}.sh-visit-ab b+b{display:none}',
  '.sh-box.sh-visit-ab img{top:calc((100cqh - 66.67cqw)*.04);left:0;width:100cqw;height:66.67cqw}}',
  '@media(min-width:1024px){.sh-visit-ab>div{height:max(380px,min(62vw,calc(100svh - 172px - min(150px,(100vw - 2*var(--e))/14))))}}',
].join('');

export function html(route, ctx) {
  if (!MINE.test(route)) return null;
  if (route === 'sherbimet') return ctx.page({ ground: 'dark', under: true }, '<div class="sh-visit-black"></div>');
  const beam = route === 'klinika' && ctx.img(BEAM);
  if (route === 'klinika')
    return ctx.page({ ground: 'dark', under: true }, `<div class="sh-visit-cl" aria-hidden="true"><div>${beam ? `<img src="${beam}" alt="" fetchpriority="high" decoding="sync" data-sh-photo>` : ''}</div></div>`);
  const family = route === 'rreth-nesh' && ctx.img(FAMILY);
  if (family) {
    const half = `<b><img src="${family}" alt="" fetchpriority="high" decoding="sync" data-sh-photo></b>`;
    return ctx.page({}, `<div class="sh-box sh-visit-ab" aria-hidden="true"><div>${half}${half}</div></div>`);
  }
  return ctx.page({}, '<div class="sh-visit-white"></div>');
}

const PRELOAD = { klinika: BEAM, 'rreth-nesh': FAMILY };
export const preload = (route, ctx) => (PRELOAD[route] ? ctx.preloadImage(PRELOAD[route]) : []);
