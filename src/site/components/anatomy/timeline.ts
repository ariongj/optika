// The exploded pair's timing, in one place. No three.js in here: safe for the page's own code and for the text.
//
// One number drives everything: `progress`, 0 (the assembled pair) to 1 (assembled again). It is cut into stations, one per
// sentence of the story. STATIONS gives their order and relative length; TRACKS (further down) says what moves when, always
// in station-local time through `at(station, 0..1)`, so a station can be made longer or shorter without touching the rest.

export type Station =
  | 'whole' // the assembled pair
  | 'burst' // everything flies apart
  | 'frame' // the front
  | 'hinge' // the hinge closes on its screw, the temple swings
  | 'pads' // the nose pads, seen from behind
  | 'lens' // one lens opens into its layers; first: the body with the prescription
  | 'hard' // the hard layer
  | 'antireflex' // the anti-reflective layer: the light that bounced now goes through
  | 'water' // the water-repelling layer
  | 'centre' // both optical centres and the distance between them
  | 'close'; // everything snaps back together

/** Order and length. The unit is "screens of scrolling" as designed; only the proportions matter. */
export const STATIONS: { id: Station; length: number }[] = [
  { id: 'whole', length: 0.3 },
  { id: 'burst', length: 1.25 },
  { id: 'frame', length: 0.95 },
  { id: 'hinge', length: 1.0 },
  { id: 'pads', length: 0.85 },
  { id: 'lens', length: 1.05 },
  { id: 'hard', length: 0.7 },
  { id: 'antireflex', length: 1.25 },
  { id: 'water', length: 0.85 },
  { id: 'centre', length: 0.95 },
  { id: 'close', length: 0.9 },
];

/** Screens of scrolling the whole story was designed for (the section may stretch or squeeze it). */
export const TOTAL_SCREENS = STATIONS.reduce((n, s) => n + s.length, 0);

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const RANGES = (() => {
  const out = {} as Record<Station, { from: number; to: number; index: number }>;
  let pos = 0;
  STATIONS.forEach((s, index) => {
    const from = pos / TOTAL_SCREENS;
    pos += s.length;
    out[s.id] = { from, to: index === STATIONS.length - 1 ? 1 : pos / TOTAL_SCREENS, index };
  });
  return out;
})();

/** Where a station starts and ends on 0..1. */
export const stationRange = (id: Station) => RANGES[id];

/** Overall progress of a moment inside a station (local 0 = its start, 1 = its end). */
export const at = (id: Station, local: number) => RANGES[id].from + (RANGES[id].to - RANGES[id].from) * clamp01(local);

/** The station at an overall progress, and how far into it. */
export function stationAt(progress: number): { id: Station; index: number; local: number } {
  const p = clamp01(progress);
  let index = STATIONS.length - 1;
  while (index > 0 && RANGES[STATIONS[index].id].from > p) index -= 1;
  const id = STATIONS[index].id;
  const { from, to } = RANGES[id];
  return { id, index, local: clamp01((p - from) / (to - from)) };
}

/**
 * The moment that shows a station best: what its still picture shows, and the place to scroll to when a visitor jumps to
 * a station (by keyboard or from a list).
 */
export const BEST_LOCAL: Record<Station, number> = {
  whole: 0,
  burst: 0.92,
  frame: 0.58,
  hinge: 0.63,
  pads: 0.5,
  lens: 0.72,
  hard: 0.45,
  antireflex: 0.9,
  water: 0.5,
  centre: 0.66,
  close: 1,
};
export const bestProgress = (id: Station) => at(id, BEST_LOCAL[id]);

/** The page colour the scene is made for: put it on the section behind the stage (the stills have it as their background). */
export const STAGE_COLOR = '#0a0a0a';

/** A second picture for the anti-reflective station: the same ray without the layer, part of it bounces back. */
export const BOUNCE_PROGRESS = at('antireflex', 0.36);

/** Stills rendered from the model (scripts/anatomy-stills.mjs): 1600 × 1000 with the pair right of the middle, as on the
 *  live stage; portrait 780 × 975 with the pair in the middle, for text below the picture. */
export const stillFor = (id: Station | 'bounce', portrait = false) => `/images/anatomy/${id}${portrait ? '-m' : ''}.webp`;

/** Places on the model a label can be tied to (AnatomyStage `onPoints`). */
export type AnatomyPoint =
  | 'frame'
  // the empty lens opening nearer to the viewer, from its outer to its inner edge, and the inner edge of the other one
  | 'openOuter'
  | 'openInner'
  | 'openOther'
  | 'temple'
  | 'tip'
  | 'hinge'
  | 'screw'
  // the other hinge and its screw, which hang free after the burst
  | 'freeHinge'
  | 'freeScrew'
  | 'pad'
  | 'padArm'
  | 'lens'
  | 'body'
  | 'hard'
  | 'antireflex'
  | 'water'
  | 'ray'
  | 'bounce'
  | 'centreLeft'
  | 'centreRight'
  | 'pd';

export interface AnatomyPointState {
  /** 0..1 of the canvas width and height, from the top left */
  x: number;
  y: number;
  /** on screen, and lit at this moment (a label may show) */
  visible: boolean;
}
export type AnatomyPoints = Record<AnatomyPoint, AnatomyPointState>;

/* ------------------------------------------------------------------ */
/* What moves when                                                     */
/* ------------------------------------------------------------------ */
/** [overall progress, value]: eased from key to key, held before the first and after the last. */
export type Keys = [p: number, value: number][];

/** The groups of parts that travel together. L / R as seen by someone looking at the wearer. The hinge station shows the left
 *  one (its temple then stretches away from the text), the lens stations the right lens. */
export type Cluster = 'front' | 'lensR' | 'lensL' | 'hingeR' | 'hingeL' | 'templeR' | 'templeL' | 'padR' | 'padL';

/** After the burst: how far each group still is from its place, 1 = out, 0 = home (the way out is BLAST, below). */
export const APART: Record<Cluster, Keys> = {
  front: [[at('burst', 0), 1], [at('frame', 0), 1], [at('frame', 0.42), 0]],
  lensR: [[at('frame', 0.6), 1], [at('hinge', 0), 0]],
  lensL: [[at('water', 0.8), 1], [at('centre', 0.4), 0]],
  hingeL: [[at('frame', 0.7), 1], [at('hinge', 0.3), 0], [at('pads', 0), 0], [at('pads', 0.4), 1], [at('close', 0.06), 1], [at('close', 0.46), 0]],
  hingeR: [[at('close', 0.06), 1], [at('close', 0.46), 0]],
  templeL: [[at('frame', 0.7), 1], [at('hinge', 0.3), 0], [at('pads', 0), 0], [at('pads', 0.4), 1], [at('close', 0.02), 1], [at('close', 0.42), 0]],
  templeR: [[at('close', 0.02), 1], [at('close', 0.42), 0]],
  padR: [[at('hinge', 0.7), 1], [at('pads', 0.14), 0]],
  padL: [[at('hinge', 0.7), 1], [at('pads', 0.14), 0]],
};

/**
 * The burst itself, in burst-local time [leaves, has arrived]: not one cloud but three beats. The lenses go first, straight at the
 * viewer; the front, temples and pads follow; hinges and screws come last and fastest. Every part starts at full speed and is
 * then slowed down as if by air, so it is still drifting a little when its sentence is read.
 */
export const BLAST: Record<Cluster, [number, number]> = {
  lensR: [0.12, 0.92],
  lensL: [0.15, 0.94],
  front: [0.2, 0.9],
  templeR: [0.21, 0.95],
  templeL: [0.23, 0.97],
  padR: [0.27, 0.95],
  padL: [0.25, 0.97],
  hingeR: [0.4, 0.95],
  hingeL: [0.36, 0.93],
};

/** How brightly each group is lit: 1 = full, near 0 = it recedes into the dark while another part speaks. */
export const LIT: Record<Cluster, Keys> = {
  front: [[at('frame', 0.9), 1], [at('hinge', 0.25), 0.72], [at('pads', 0.12), 0.4], [at('pads', 0.36), 0.13], [at('pads', 0.85), 0.13], [at('lens', 0.24), 0], [at('water', 0.92), 0], [at('centre', 0.35), 0.8], [at('close', 0), 0.8], [at('close', 0.35), 1]],
  lensR: [[at('burst', 0.95), 1], [at('frame', 0.3), 0], [at('pads', 0.62), 0], [at('pads', 0.95), 1]],
  lensL: [[at('burst', 0.95), 1], [at('frame', 0.3), 0], [at('water', 0.9), 0], [at('centre', 0.35), 1]],
  hingeL: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('frame', 0.8), 0], [at('hinge', 0.15), 1], [at('pads', 0), 1], [at('pads', 0.07), 0], [at('centre', 0.95), 0], [at('close', 0.22), 1]],
  hingeR: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('centre', 0.95), 0], [at('close', 0.22), 1]],
  templeL: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('frame', 0.8), 0], [at('hinge', 0.15), 1], [at('pads', 0), 1], [at('pads', 0.07), 0], [at('centre', 0.95), 0], [at('close', 0.22), 1]],
  templeR: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('centre', 0.95), 0], [at('close', 0.22), 1]],
  padR: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('hinge', 0.85), 0], [at('pads', 0.1), 1], [at('pads', 0.95), 1], [at('lens', 0.25), 0], [at('centre', 0.1), 0], [at('centre', 0.5), 0.35], [at('close', 0), 0.35], [at('close', 0.3), 1]],
  padL: [[at('burst', 0.95), 1], [at('frame', 0.35), 0], [at('hinge', 0.85), 0], [at('pads', 0.1), 1], [at('pads', 0.95), 1], [at('lens', 0.25), 0], [at('centre', 0.1), 0], [at('centre', 0.5), 0.35], [at('close', 0), 0.35], [at('close', 0.3), 1]],
};

/** Everything that is not a part flying away and coming back. */
export const TRACKS = {
  /** hinge station: the temple's knuckle waits outside the barrel (1) and slides in (0) */
  hingeOpen: [[at('frame', 0.7), 0], [at('hinge', 0.12), 1], [at('hinge', 0.3), 1], [at('hinge', 0.5), 0]],
  /** … then the screw, which was held above, is turned in */
  screwOut: [[at('frame', 0.7), 0], [at('hinge', 0.12), 1], [at('hinge', 0.46), 1], [at('hinge', 0.76), 0]],
  /** … and the temple swings on it: 1 = folded in a little */
  swing: [[at('hinge', 0.76), 0], [at('hinge', 0.9), 1], [at('pads', 0.06), 1], [at('pads', 0.2), 0]],
  /** pads station: the soft pads sit off their arms (1), then click on (0) */
  padOut: [[at('hinge', 0.7), 0], [at('pads', 0.15), 1], [at('pads', 0.45), 1], [at('pads', 0.8), 0]],

  /** the chosen lens floats free of the frame … */
  lensOut: [[at('pads', 0.55), 0], [at('lens', 0.1), 1], [at('water', 0.88), 1], [at('centre', 0.4), 0]],
  /** … and opens like a book: the layers slide apart along its axis */
  open: [[at('lens', 0.22), 0], [at('lens', 0.62), 1], [at('water', 0.8), 1], [at('centre', 0.18), 0]],
  /** which layer is speaking (each 0..1) */
  onBody: [[at('lens', 0.4), 0], [at('lens', 0.6), 1], [at('hard', 0), 1], [at('hard', 0.22), 0]],
  onHard: [[at('lens', 0.95), 0], [at('hard', 0.22), 1], [at('antireflex', 0), 1], [at('antireflex', 0.18), 0]],
  onAnti: [[at('hard', 0.95), 0], [at('antireflex', 0.18), 1], [at('water', 0), 1], [at('water', 0.2), 0]],
  onWater: [[at('antireflex', 0.95), 0], [at('water', 0.2), 1], [at('water', 0.85), 1], [at('centre', 0.1), 0]],
  /** the light ray grows towards the lens and through it (1 = all the way) */
  ray: [[at('hard', 0.92), 0], [at('antireflex', 0.3), 1], [at('water', 0.02), 1], [at('water', 0.3), 0]],
  /** the anti-reflective layer waits out of the light (1), then drops into its place (0): the bounce fades, more light passes */
  antiLift: [[at('hard', 0.6), 0], [at('antireflex', 0.04), 1], [at('antireflex', 0.42), 1], [at('antireflex', 0.7), 0]],
  /** drops: they bead up, then roll off */
  drops: [[at('antireflex', 0.96), 0], [at('water', 0.3), 1]],
  roll: [[at('water', 0.42), 0], [at('centre', 0.12), 1]],

  /** centre station: the measuring line draws itself from the middle outwards, then leaves */
  measure: [[at('centre', 0.32), 0], [at('centre', 0.62), 1], [at('close', 0), 1], [at('close', 0.16), 0]],

  /** closing: the band of light that runs across both lenses */
  sweep: [[at('close', 0.4), 0], [at('close', 0.86), 1]],
} satisfies Record<string, Keys>;
export type TrackName = keyof typeof TRACKS;

/** Short gleams on polished edges: [moment, width in progress, size]. */
export const GLINTS: { at: number; width: number; size: number; on: AnatomyPoint | 'corner' | 'nearScrew' }[] = [
  { at: at('burst', 0.3), width: 0.014, size: 0.9, on: 'corner' },
  { at: at('burst', 0.5), width: 0.016, size: 0.7, on: 'temple' },
  { at: at('burst', 0.66), width: 0.014, size: 0.6, on: 'screw' },
  { at: at('burst', 0.8), width: 0.012, size: 0.25, on: 'nearScrew' },
  { at: at('frame', 0.6), width: 0.018, size: 0.9, on: 'corner' },
  { at: at('hinge', 0.78), width: 0.014, size: 0.9, on: 'screw' },
  { at: at('close', 0.45), width: 0.014, size: 1.1, on: 'hinge' },
  { at: at('close', 0.8), width: 0.012, size: 1.1, on: 'corner' },
];
