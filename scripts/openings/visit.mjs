// Static first screens of "coming to us": /sherbimet, /rezervo, /kontakt, /klinika, /rreth-nesh (rules: _frame.mjs)
import { cover, coverPreload, words } from './_frame.mjs';

// (the pages of this group still have their former build: PageHero in src/site/components/SectionHeading.tsx)
const COVERS = {
  sherbimet: { src: '/images/hero/exam.webp', at: '50% 40%' },
  klinika: { src: '/images/s/klinika.webp', at: '48% 35%' },
  'rreth-nesh': { src: '/images/hero/family.webp', at: '37% 28.5%', phone: '/images/hero/family-m.webp', atPhone: '20% 28.5%', atWide: '53% 28.5%' },
};
const WORDS = { kontakt: [612, 545], rezervo: [562, 557] };

export const css = '';

export const html = (route, ctx) => (COVERS[route] ? cover(ctx, COVERS[route]) : WORDS[route] ? words(ctx, ...WORDS[route]) : null);

export const preload = (route, ctx) => (COVERS[route] ? coverPreload(ctx, COVERS[route]) : []);
