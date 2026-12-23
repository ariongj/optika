// Static first screens of "your face, and things to read": /gjej-kornizen, /provo-virtualisht, /matja-pd, /lookbook,
// /keshilla and its articles, /faqe/…, and 404.html, which answers for every address not known at build time (rules: _frame.mjs)
import { cover, coverPreload, words } from './_frame.mjs';

export const css = '';

const MINE = /^(?:gjej-kornizen|provo-virtualisht|matja-pd|lookbook|keshilla|faqe|404)(?:\/|$)/;
/** Pages with a mirror or a camera: it has its own controls where the black bar would lie */
const STUDIO = new Set(['provo-virtualisht', 'matja-pd']);

// (still their former build: PageHero in src/site/components/SectionHeading.tsx)
const FINDER = { src: '/images/lookbook/editorial.webp', at: '72.5% 37%', across: '60% 14%' };

export function html(route, ctx) {
  if (!MINE.test(route)) return null;
  if (route === 'gjej-kornizen') return cover(ctx, FINDER);
  if (route === 'keshilla') return words(ctx, 737, 620);
  if (route === 'lookbook') return words(ctx, 566, 491);
  if (route.startsWith('faqe/')) return words(ctx, 374, 413);
  return ctx.page({ bar: !STUDIO.has(route) });
}

/** An article opens with its cover. */
export function preload(route, ctx) {
  if (route === 'gjej-kornizen') return coverPreload(ctx, FINDER);
  const post = route.startsWith('keshilla/') ? ctx.db.posts.find((p) => `keshilla/${p.slug}` === route) : null;
  return post ? ctx.preloadImage(post.cover) : [];
}
