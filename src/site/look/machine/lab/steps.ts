// The five steps of a lens, as the shop publishes them (components/group/labDict.ts), and the photo of the lab that is seen
// through the round glass in each of them. Plain numbers: the page, the 3D scene and the photos all read them.

export const STEPS = [
  { title: 'p1t', text: 'p1' },
  { title: 'p2t', text: 'p2' },
  { title: 'p3t', text: 'p3' },
  { title: 'p4t', text: 'p4' },
  { title: 'p5t', text: 'p5' },
] as const;

export interface GlassPhoto {
  src: string;
  /** width : height */
  ratio: number;
  /** what stands in the middle of the glass, as shares of the photo */
  x: number;
  y: number;
  /** how much of the photo's height the glass shows */
  size: number;
}

/** 0 before it begins, 1 to 5 the steps. (scripts/openings/machine.mjs draws the first one: change it there and here) */
export const GLASS_PHOTOS: GlassPhoto[] = [
  { src: '/images/s/lab-blank.webp', ratio: 16 / 9, x: 0.5, y: 0.52, size: 0.96 },
  { src: '/images/s/b2b.webp', ratio: 1.5, x: 0.5, y: 0.45, size: 0.72 },
  { src: '/images/s/lab-polish.webp', ratio: 16 / 9, x: 0.345, y: 0.5, size: 0.86 },
  { src: '/images/s/lab-blank.webp', ratio: 16 / 9, x: 0.565, y: 0.455, size: 0.5 },
  { src: '/images/s/lab-laser.webp', ratio: 16 / 9, x: 0.46, y: 0.55, size: 0.74 },
  { src: '/images/s/laboratori.webp', ratio: 1.5, x: 0.4, y: 0.42, size: 0.8 },
];

/**
 * Where each step ends (0: the raw glass). Cutting and mounting is the longest one. At the end of a step the glass rests in a
 * picture that explains it.
 */
export const ENDS = [0, 0.17, 0.34, 0.52, 0.82, 1] as const;
/** 0 before it begins, then the number of the step the glass is in. */
export const stepAt = (p: number) => (p < 0.004 ? 0 : Math.max(1, ENDS.findIndex((e) => p <= e + 1e-4)));
/** How far a step has come, 0 to 1. */
export const within = (p: number, step: number) => Math.min(1, Math.max(0, (p - ENDS[step - 1]) / (ENDS[step] - ENDS[step - 1])));
