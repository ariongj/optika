import { thumb } from '@/lib/utils';
import type { Focus } from './frameFocus';

/** A photo of the shop with the place of its glasses (or of what matters in it): x, y and width as parts of the photo. */
export interface PagePhoto {
  src: string;
  /** width : height */
  ratio: number;
  /** the first one is where the page looks */
  eyes: Focus[];
  /** its left half is light and calm: from 1024 px black words may stand on it. The part of the photo to show then ("60% 14%") */
  quiet?: string;
  /** a picture that glows in the dark by itself: beside the words it stands narrower, so that the page stays bright */
  night?: boolean;
  /** the same thing on a light ground, for computers (the rendered smart glasses have both) */
  day?: string;
  /** an upright version of its own for phones */
  phone?: { src: string; ratio: number; eyes: Focus[] };
}

const wide = (src: string, ...eyes: [number, number, number][]): PagePhoto => ({ src, ratio: 1.5, eyes: eyes.map(([x, y, w]) => ({ x, y, w })) });
const upright = (src: string, ...eyes: [number, number, number][]): PagePhoto => ({ src, ratio: 0.8, eyes: eyes.map(([x, y, w]) => ({ x, y, w })) });
const both = (p: PagePhoto, src: string, ...eyes: [number, number, number][]): PagePhoto => ({ ...p, phone: { src, ratio: 2 / 3, eyes: eyes.map(([x, y, w]) => ({ x, y, w })) } });

/**
 * Whose photo is it: every photo opens one page only, so that no two pages look alike. The eye points were read off the
 * photos with a grid over them.
 *
 * (The same picture under two names counts as one: hero/family = lookbook/generations, hero/optical =
 * lookbook/atelier-optical, hero/sun = lookbook/sun-terrace, misc/craft = lookbook/craft, misc/about =
 * lookbook/generations-craft, misc/promo = lookbook/still-life.)
 */
export const PHOTOS = {
  /** /rreth-nesh: mother and daughter */
  family: both(wide('/images/hero/family.webp', [0.37, 0.285, 0.16], [0.69, 0.3, 0.18]), '/images/hero/family-m.webp', [0.2, 0.285, 0.38], [0.86, 0.295, 0.3]),
  /** the page that does not exist, blurred, with a lens over her glasses */
  optical: { ...both(wide('/images/hero/optical.webp', [0.65, 0.335, 0.28]), '/images/hero/optical-m.webp', [0.51, 0.34, 0.7]), night: true },
  /** /matja-pd; her pupils: PUPILS */
  editorial: { ...wide('/images/lookbook/editorial.webp', [0.725, 0.37, 0.27]), quiet: '60% 14%' },
  /** /lookbook, the first portrait */
  atelierSun: upright('/images/lookbook/atelier-sun.webp', [0.5, 0.262, 0.35]),
  sunPortrait: wide('/images/lookbook/sun-portrait.webp', [0.5, 0.31, 0.22]),
  sunTerrace: both(wide('/images/lookbook/sun-terrace.webp', [0.47, 0.215, 0.15]), '/images/hero/sun-m.webp', [0.21, 0.218, 0.32]),
  riviera: wide('/images/lookbook/riviera.webp', [0.43, 0.22, 0.11], [0.66, 0.216, 0.14]),
  opticalPortrait: wide('/images/lookbook/optical-portrait.webp', [0.485, 0.345, 0.235]),
  /** /syze-dielli: the bands between the tiles */
  sunBand: upright('/images/cat/dielli.webp', [0.587, 0.3, 0.44]),
  sportBand: upright('/images/cat/sport.webp', [0.55, 0.5, 0.86]),
  optikeBand: upright('/images/cat/optike.webp', [0.47, 0.345, 0.46]),
  /** /klinika: the eye microscope */
  clinic: wide('/images/s/klinika.webp', [0.48, 0.35, 0.42]),
  /** the opened rows of /sherbimet and the steps of /optical-lab */
  exam: both(wide('/images/s/kontrolli.webp', [0.42, 0.3, 0.12]), '/images/hero/exam-m.webp', [0.5, 0.3, 0.24]),
  fitting: wide('/images/s/pershtatja.webp', [0.6, 0.43, 0.235]),
  workshop: wide('/images/s/laboratori.webp', [0.4, 0.48, 0.25]),
  repairs: wide('/images/s/riparime.webp', [0.585, 0.45, 0.3]),
  partners: wide('/images/s/b2b.webp', [0.5, 0.42, 0.17]),
  /** /porosia: two rings of glass */
  rings: { ...wide('/images/s/lab-blank.webp', [0.5, 0.455, 0.41]), ratio: 16 / 9, night: true },
  /** /optical-lab */
  laser: { ...wide('/images/s/lab-laser.webp', [0.48, 0.51, 0.5]), ratio: 16 / 9, night: true },
  polish: { ...wide('/images/s/lab-polish.webp', [0.5, 0.6, 0.58]), ratio: 16 / 9, night: true },
  /** lens products without a test of their own */
  lens: wide('/images/misc/lens.webp', [0.43, 0.465, 0.34]),
  /** the answer of /gjurmo-porosine, an order without lenses */
  counter: wide('/images/misc/contact.webp', [0.465, 0.41, 0.32]),
  /** /rreth-nesh, the story */
  craft: wide('/images/lookbook/craft.webp', [0.48, 0.37, 0.3]),
  bench: upright('/images/lookbook/generations-craft.webp', [0.53, 0.53, 0.2]),
  /** a banner of the catalogue: the upper row of six pairs */
  sixPairs: wide('/images/misc/sun-collection.webp', [0.5, 0.29, 0.96], [0.5, 0.76, 0.96]),
  atTheBench: upright('/images/misc/about.webp', [0.515, 0.575, 0.22]),
  /** the picture of a category: smart glasses, lenses */
  smart: { ...upright('/images/cat/smart.webp', [0.5, 0.31, 0.8]), day: '/images/smart/rb-display.webp' },
  smartDay: upright('/images/smart/rb-display.webp', [0.53, 0.53, 0.8]),
  /** the band about smart glasses on the home page */
  smartHero: { ...wide('/images/smart/hero.webp', [0.67, 0.48, 0.5]), ratio: 16 / 9, day: '/images/smart/rb-wayfarer.webp' },
  smartHeroDay: upright('/images/smart/rb-wayfarer.webp', [0.53, 0.53, 0.8]),
  lensBand: upright('/images/cat/lente.webp', [0.72, 0.5, 0.56]),
  /** the empty bag: the dark pair, the clear pair */
  stillLife: wide('/images/lookbook/still-life.webp', [0.65, 0.31, 0.39], [0.285, 0.73, 0.43]),
} satisfies Record<string, PagePhoto>;

/** /matja-pd: where the two pupils are in `editorial`. */
export const PUPILS = [
  { x: 0.667, y: 0.375 },
  { x: 0.782, y: 0.336 },
] as const;

/** The table's photo for a picture address, if the glasses in it are known. */
export const knownPhoto = (src: string): PagePhoto | undefined => Object.values(PHOTOS as Record<string, PagePhoto>).find((p) => p.src === src);

/** … on its light ground, for a computer; the photo itself when it has none. */
export const dayPhoto = (p: PagePhoto): PagePhoto => (p.day && knownPhoto(p.day)) || p;

/** … for a picture address: `day` = the page is light there (useWide). */
export const daySrc = (src: string, day: boolean): string => (day && knownPhoto(src)?.day) || src;

/**
 * object-position for a photo beside the words: the glasses about two fifths down, so that the head above them stays whole.
 */
export function besideAt(p: PagePhoto): string {
  const xs = p.eyes.map((e) => e.x);
  const y = p.eyes[0].y;
  return `${((Math.min(...xs) + Math.max(...xs)) * 50).toFixed(1)}% ${(y < 0.4 ? y * 55 : y * 100).toFixed(1)}%`;
}

/** The table's photo for a picture address (as chosen in the CMS), or the picture alone, looked at in the upper middle. */
export function pagePhoto(src: string): PagePhoto {
  return knownPhoto(src) ?? { src, ratio: 1.5, eyes: [{ x: 0.5, y: 0.4, w: 0.3 }] };
}

/** `srcSet` and `sizes` for a photo that has its small copy beside it. */
export const photoSet = (src: string, width: number) => (thumb(src) === src ? {} : { srcSet: `${thumb(src)} 640w, ${src} ${width}w` });
