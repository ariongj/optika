// The camera, one table per screen format: where it looks, from which side and how much it sees at each moment. Between
// two moments every value glides along a curve that never overshoots (see spline() in curves.ts).
import { at } from '../timeline';

/** Named places of the model a shot can look at (the model fills in where they are). */
export type Place = 'pair' | 'bridge' | 'hinge' | 'nose' | 'lens' | 'stack' | 'eyes';

export interface Shot {
  p: number;
  look: Place;
  /** shift of the aim from that place, mm (x right, y up, z towards the wearer's view) */
  by?: [number, number, number];
  /** turn of the pair: 0 = seen from the front, π = from behind; it makes one full turn over the story */
  yaw: number;
  pitch: number;
  roll?: number;
  /** what fits on the screen at the aim: millimetres from top to bottom (wide) or from side to side (tall) */
  size: number;
  /** where the aim sits on the screen: 0, 0 = the middle, in screen widths / heights (+ = right / up) */
  x?: number;
  y?: number;
  /** tall screens: a phone shorter than this (width / height of the stage) draws the shot smaller, so that the text below stays free (0.5) */
  fit?: number;
  /** strength of the soft light behind the pair (1 = as designed) */
  glow?: number;
}

const T = Math.PI * 2;

/** Landscape. The stations leave the left side free for the text. */
export const WIDE: Shot[] = [
  { p: at('whole', 0), look: 'pair', by: [4, 0, 0], yaw: -0.5, pitch: 0.08, size: 142, y: 0.12 },
  { p: at('whole', 1), look: 'pair', by: [7, 0, 0], yaw: -0.6, pitch: 0.1, size: 138, y: 0.11 },
  // the camera leans in, stays close while everything flies past it, and only then steps back
  { p: at('burst', 0.13), look: 'pair', by: [6, 0, 8], yaw: -0.66, pitch: 0.12, size: 114, y: 0.04 },
  { p: at('burst', 0.32), look: 'pair', by: [6, 0, 8], yaw: -0.7, pitch: 0.17, roll: -0.03, size: 124 },
  { p: at('burst', 0.6), look: 'pair', by: [8, 0, 0], yaw: -0.76, pitch: 0.26, roll: -0.06, size: 146 },
  { p: at('burst', 1), look: 'pair', by: [10, -2, -4], yaw: -0.82, pitch: 0.32, roll: -0.08, size: 156, y: 0.05 },
  { p: at('frame', 0.42), look: 'bridge', by: [6, 0, 0], yaw: -0.5, pitch: 0.14, size: 132, x: 0.17 },
  { p: at('frame', 0.86), look: 'bridge', by: [6, 0, 0], yaw: -0.62, pitch: 0.17, size: 126, x: 0.17 },
  { p: at('hinge', 0.24), look: 'hinge', by: [0, 2.2, -3], yaw: -2.32, pitch: 0.34, size: 40, x: 0.18, y: 0.05 },
  { p: at('hinge', 0.95), look: 'hinge', by: [0, 0.6, -4], yaw: -2.56, pitch: 0.28, size: 36, x: 0.18, y: 0.12 },
  { p: at('pads', 0.3), look: 'nose', yaw: -3.55, pitch: 0.14, size: 56, x: 0.26, y: 0.03 },
  { p: at('pads', 0.92), look: 'nose', yaw: -3.86, pitch: 0.1, size: 54, x: 0.24, y: 0.03 },
  { p: at('lens', 0.17), look: 'lens', by: [0, 0, -14], yaw: -T + 1.35, pitch: 0.06, size: 76, x: 0.12 },
  { p: at('lens', 0.42), look: 'lens', yaw: -T + 0.5, pitch: 0.02, size: 74, x: 0.16 },
  { p: at('lens', 0.8), look: 'stack', by: [0, 0, 14], yaw: -T + 0.78, pitch: 0.08, size: 76, x: 0.16 },
  { p: at('hard', 0.6), look: 'stack', by: [0, 4, 14], yaw: -T + 1.06, pitch: 0.12, size: 92, x: 0.17 },
  { p: at('antireflex', 0.2), look: 'stack', by: [0, 7, 20], yaw: -T + 1.1, pitch: 0.12, size: 104, x: 0.17 },
  { p: at('antireflex', 0.95), look: 'stack', by: [0, 1, 22], yaw: -T + 1.04, pitch: 0.1, size: 92, x: 0.17 },
  { p: at('water', 0.35), look: 'stack', by: [0, 0, 32], yaw: -T + 0.78, pitch: 0.04, size: 82, x: 0.2 },
  { p: at('water', 0.85), look: 'stack', by: [0, -1, 32], yaw: -T + 0.66, pitch: 0.02, size: 82, x: 0.2 },
  { p: at('centre', 0.42), look: 'eyes', yaw: -T + 0.05, pitch: 0.04, size: 134, x: 0.17 },
  { p: at('centre', 0.95), look: 'eyes', yaw: -T - 0.08, pitch: 0.05, size: 130, x: 0.17 },
  { p: at('close', 0.4), look: 'pair', by: [3, 0, 0], yaw: -T - 0.4, pitch: 0.09, size: 148, y: 0.11 },
  { p: at('close', 1), look: 'pair', by: [4, 0, 0], yaw: -T - 0.5, pitch: 0.08, size: 142, y: 0.13 },
];

/** Portrait. The object fills the width and sits above the text. */
export const TALL: Shot[] = [
  { p: at('whole', 0), look: 'pair', by: [9, 0, 0], yaw: -0.5, pitch: 0.08, roll: 0.16, size: 188, y: 0.12, fit: 0.64 },
  { p: at('whole', 1), look: 'pair', by: [11, 0, 0], yaw: -0.6, pitch: 0.11, roll: 0.24, size: 188, y: 0.11, fit: 0.64 },
  { p: at('burst', 0.13), look: 'pair', by: [14, 0, 10], yaw: -0.68, pitch: 0.2, roll: 0.52, size: 180, y: 0.01, fit: 0.52 },
  { p: at('burst', 0.32), look: 'pair', by: [12, 0, 8], yaw: -0.78, pitch: 0.28, roll: 0.82, size: 188, y: 0.03, fit: 0.52 },
  { p: at('burst', 0.54), look: 'pair', by: [14, -3, 0], yaw: -0.87, pitch: 0.35, roll: 0.86, size: 206, y: 0.11, fit: 0.56 },
  { p: at('burst', 1), look: 'pair', by: [15, -6, -4], yaw: -0.93, pitch: 0.33, roll: 0.9, size: 212, y: 0.13, fit: 0.56 },
  { p: at('frame', 0.42), look: 'bridge', by: [3, 0, 0], yaw: -0.46, pitch: 0.16, size: 136, y: 0.14, fit: 0.64 },
  { p: at('frame', 0.86), look: 'bridge', by: [6, 0, 0], yaw: -0.6, pitch: 0.18, size: 130, y: 0.14, fit: 0.64 },
  { p: at('hinge', 0.24), look: 'hinge', by: [0, 2, -3], yaw: -2.32, pitch: 0.36, size: 29, y: 0.14 },
  { p: at('hinge', 0.95), look: 'hinge', by: [0, 0.4, -4], yaw: -2.2, pitch: 0.16, size: 32, y: 0.14 },
  { p: at('pads', 0.2), look: 'nose', yaw: -3.5, pitch: 0.14, size: 47, y: 0.14 },
  { p: at('pads', 0.92), look: 'nose', yaw: -3.8, pitch: 0.1, size: 46, y: 0.14 },
  { p: at('lens', 0.17), look: 'lens', by: [0, 0, -10], yaw: -T + 1.3, pitch: 0.02, size: 70, y: 0.14 },
  { p: at('lens', 0.42), look: 'lens', yaw: -T + 0.4, pitch: -0.16, size: 66, y: 0.14 },
  { p: at('lens', 0.8), look: 'stack', by: [0, 0, 17], yaw: -T + 0.42, pitch: -0.68, size: 72, y: 0.13 },
  { p: at('hard', 0.6), look: 'stack', by: [0, 0, 20], yaw: -T + 0.62, pitch: -0.84, size: 80, y: 0.13 },
  { p: at('antireflex', 0.2), look: 'stack', by: [0, 6, 24], yaw: -T + 0.7, pitch: -0.78, size: 92, y: 0.13 },
  { p: at('antireflex', 0.95), look: 'stack', by: [0, 0, 24], yaw: -T + 0.62, pitch: -0.82, size: 82, y: 0.13 },
  { p: at('water', 0.35), look: 'stack', by: [-2, 0, 30], yaw: -T + 0.42, pitch: -0.42, size: 76, y: 0.14 },
  { p: at('water', 0.85), look: 'stack', by: [-2, 0, 30], yaw: -T + 0.36, pitch: -0.34, size: 76, y: 0.14 },
  { p: at('centre', 0.42), look: 'eyes', yaw: -T + 0.05, pitch: 0.05, size: 142, y: 0.14, fit: 0.64 },
  { p: at('centre', 0.95), look: 'eyes', yaw: -T - 0.08, pitch: 0.06, size: 138, y: 0.14, fit: 0.64 },
  { p: at('close', 0.4), look: 'pair', by: [8, 0, 0], yaw: -T - 0.28, pitch: 0.13, roll: 0.08, size: 184, y: 0.12, fit: 0.64 },
  { p: at('close', 1), look: 'pair', by: [9, 0, 0], yaw: -T - 0.5, pitch: 0.08, roll: 0.16, size: 188, y: 0.16, fit: 0.64 },
];
