// Some pictures of the shop lie there under two names. Where the glasses in them are is noted once (look/photos.ts).
// Plain JavaScript, because the static first screens need it too (scripts/openings/wall.mjs).
const SAME = {
  'hero/sun': 'lookbook/sun-terrace',
  'hero/optical': 'lookbook/atelier-optical',
  'lookbook/atelier-optical': 'hero/optical',
  'lookbook/generations': 'hero/family',
  'misc/craft': 'lookbook/craft',
  'misc/about': 'lookbook/generations-craft',
  'misc/promo': 'lookbook/still-life',
};

/** The other name of a photo, or the same address. */
export const samePhoto = (src) => src.replace(/(\/images\/)([\w/-]+)(\.webp)$/, (all, a, name, b) => (SAME[name] ? a + SAME[name] + b : all));
