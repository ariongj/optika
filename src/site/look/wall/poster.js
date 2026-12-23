// The poster of the optical frames: a real round pair of the shop fills the screen, the two words of the category's name
// stand in its lenses. Plain JavaScript, because the static first screen lays the same photo in the same place
// (scripts/openings/wall.mjs).

/** The photo, and where its lenses are: parts of its width (x) and height (y). */
export const POSTER = { src: '/images/p/renk-round-o136-1.webp', left: [0.272, 0.543], right: [0.728, 0.546] };

/** The poster belongs to the photo the category came with. Another one chosen in the CMS is shown as itself. */
export const hasPoster = (image) => /\/images\/cat\/optike\.webp$/.test(image ?? '');

// how wide the letters of the headline font are (Montserrat 800), in hundredths of its size
const WIDTHS = { 30: 'ijl’', 35: 'I', 40: 'f1-', 45: 'rt', 55: 'szJ', 60: 'cvxyL235+', 65: 'aeoEFST6789', 70: 'bdghknpquYZ04', 75: 'BCGKPRVX&', 80: 'AHNU', 85: 'DOQ', 95: 'wM', 105: 'm', 120: 'W' };
const widthOf = new Map(Object.entries(WIDTHS).flatMap(([w, letters]) => [...letters].map((c) => [c, Number(w) / 100])));

/** The width of a word in the headline font, in parts of its size (letters stand 0.04 closer together there). */
export const wordWidth = (word) => [...word.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((n, c) => n + (widthOf.get(c) ?? 0.7) - 0.04, 0);

/** A lens is .27 of the photo wide where the word stands, and the photo 358 px on the narrowest phone: at least 24 px high. */
const FITS = (0.27 * 358) / 24;

/** The two words for the lenses and the width of the wider one, or null when the name does not fit into them. */
export function posterWords(name) {
  const words = name.trim().split(/\s+/);
  if (words.length !== 2) return null;
  const em = Math.max(...words.map(wordWidth));
  return em <= FITS ? { words, em } : null;
}
