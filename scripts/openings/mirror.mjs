// Static first screens of "your face, and things to read": /gjej-kornizen, /provo-virtualisht, /matja-pd, /lookbook,
// /keshilla and its articles, /faqe/…, and 404.html, which answers for every address not known at build time (rules: _frame.mjs)
export const css = '';

const MINE = /^(?:gjej-kornizen|provo-virtualisht|matja-pd|lookbook|keshilla|faqe|404)(?:\/|$)/;
/** Pages with a mirror or a camera: it has its own controls where the black bar would lie */
const STUDIO = new Set(['provo-virtualisht', 'matja-pd']);

export const html = (route, ctx) => (MINE.test(route) ? ctx.page({ bar: !STUDIO.has(route) }) : null);

/** An article opens with its cover. */
export function preload(route, ctx) {
  const post = route.startsWith('keshilla/') ? ctx.db.posts.find((p) => `keshilla/${p.slug}` === route) : null;
  return post ? ctx.preloadImage(post.cover) : [];
}
