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

const nameOf = (src) => /\/images\/([\w/-]+)\.webp$/.exec(src ?? '')?.[1] ?? '';

/** Still lifes on one pale colour from edge to edge: that colour can go on across the page. */
const BRIGHT = { 'misc/sun-collection': '#f6ece4' };
export const brightGround = (src) => BRIGHT[nameOf(src)] ?? null;

/** Portraits whose face is noted in look/photos.ts: words can stand below it. */
const PEOPLE = /^(?:hero\/(?:family|optical|sun)|lookbook\/(?:editorial|atelier-sun|atelier-optical|sun-portrait|sun-terrace|riviera|optical-portrait|generations)|cat\/(?:dielli|optike))$/;
export const hasPeople = (src) => PEOPLE.test(nameOf(src));
/** Portraits from so near that on a phone the words need a higher cover to stand below the mouth. */
export const isNear = (src) => /^(?:hero\/optical|lookbook\/(?:atelier-optical|editorial|optical-portrait|sun-portrait)|cat\/(?:dielli|optike))$/.test(nameOf(src));

/** Where the edge of a narrower frame goes in a photo without a face: the lens of the lens category lies at its right edge. */
const SIDE = { 'cat/lente': '100% 40%' };
export const sideOf = (src) => SIDE[nameOf(src)] ?? null;

/** The upright photos of the categories exist lying down too, the same picture with more to both sides: for a band across a computer. */
const LYING = { 'cat/optike': 'lookbook/optical-portrait', 'cat/dielli': 'lookbook/sun-portrait', 'cat/lente': 'misc/lens' };
export const lyingPhoto = (src) => (LYING[nameOf(src)] ? src.replace(nameOf(src), LYING[nameOf(src)]) : src);
