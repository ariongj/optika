// The exploded pair of glasses for a browser without JavaScript: a <noscript> block for the home page's static shell, with the
// same pictures and Albanian texts as the section itself (src/site/components/anatomy). Everybody else's browser skips it
// unread: its pictures are not fetched. Used by scripts/prerender-meta.mjs.
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const accent = (v) => esc(v).replace(/\*([^*]+)\*/g, '<em>$1</em>');

const CSS =
  '.ns{background:#0a0a0a;color:#fff;padding:72px 20px;font-family:"Montserrat Variable",system-ui,sans-serif}' +
  '.ns>*{max-width:1240px;margin-inline:auto}.ns header,.ns footer{text-align:center}.ns h2,.ns h3,.ns p{margin:0}' +
  '.ns h2{font-size:clamp(32px,5vw,68px);font-weight:700;letter-spacing:-.035em;line-height:1.05}.ns em{font-style:normal;font-weight:500;color:#d4af37}' +
  '.ns p{margin-top:12px;font-size:15.5px;line-height:1.6;color:#b9b9b9}.ns small{font:500 11.5px "JetBrains Mono Variable",monospace;letter-spacing:.08em;text-transform:uppercase;color:#d4af37}' +
  '.ns img{display:block;width:100%;height:auto}.ns ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:44px 24px;margin-block:40px 0;padding:0;list-style:none}' +
  '.ns li img{aspect-ratio:5/4;object-fit:cover;margin-bottom:18px;border-radius:22px;outline:1px solid rgb(255 255 255/.1)}.ns h3{margin-top:10px;font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1.15}' +
  '.ns footer{margin-top:64px}.ns footer h3{font-size:clamp(26px,3.4vw,44px)}.ns a{color:#d4af37}';

/**
 * data: the home page section "anatomy" (CMS); texts: ANATOMY; steps: EXPLAINED (texts.ts); shop: { phone, address, city }.
 * The site's other pages need JavaScript, so the next step here is the telephone.
 */
export function anatomyNoscript({ data, texts, steps, shop, base = '/' }) {
  const t = texts.sq;
  const pic = (id, w, h) => `<img src="${base}images/anatomy/${id}.webp" alt="" width="${w}" height="${h}" loading="lazy">`;
  const wide = (id) => `<picture><source media="(max-width:767px)" srcset="${base}images/anatomy/${id}-m.webp" width="780" height="975">${pic(id, 1600, 1000)}</picture>`;
  return (
    `<noscript><style>${CSS}</style><section class="ns" lang="sq"><header><small>${esc(data.eyebrow.sq)}</small><h2>${accent(data.title.sq)}</h2><p>${esc(data.text.sq)}</p></header>` +
    `${wide('burst')}<header><h3>${accent(t.burst_title)}</h3><p>${esc(t.burst_text)}</p></header><ol>` +
    steps
      .map(({ id }, i) => `<li>${pic(`${id}-m`, 780, 975)}<small>${String(i + 1).padStart(2, '0')} — ${esc(t[`${id}_name`])}</small><h3>${esc(t[`${id}_title`])}</h3><p>${esc(t[`${id}_text`])}</p></li>`)
      .join('') +
    `</ol><footer><h3>${accent(t.close_title)}</h3><p>${esc(t.close_text)}</p><p>${esc([shop.address, shop.city].filter(Boolean).join(', '))} · <a href="tel:${esc(shop.phone.replace(/[^+\d]/g, ''))}">${esc(shop.phone)}</a></p>` +
    `<p>Render 3D</p></footer></section></noscript>`
  );
}
