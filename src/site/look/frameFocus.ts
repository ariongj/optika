import type { CSSProperties } from 'react';
import { FRAME_FOCUS } from './frameFocus.table';

/** Where the glasses are in a photo: the middle (x, y) and their width, all 0 to 1 of the photo. */
export interface Focus {
  x: number;
  y: number;
  w: number;
}

/** The shop's own product photos are all 4:5. */
const PHOTO = 4 / 5;
/** A photo nobody has measured (new in the CMS): the glasses are most likely here. */
export const UNKNOWN: Focus = { x: 0.5, y: 0.45, w: 0.84 };

let table: Map<string, string[]> | undefined;

/** The place of the glasses in one of the shop's product photos (any size of it), or null for a photo that was never measured. */
export function frameFocus(src: string | undefined | null): Focus | null {
  const name = /\/images\/(?:p|smart)\/([\w-]+?)(?:-sm)?\.webp$/.exec(src ?? '')?.[1];
  if (!name) return null;
  table ??= new Map(FRAME_FOCUS.trim().split(/\r?\n/).map((row) => [row.slice(0, row.indexOf(':')), row.slice(row.indexOf(':') + 1).split(',')]));
  const [, of, n] = /^(.*?)(?:-(\d+))?$/.exec(name)!;
  const at = table.get(of)?.[Number(n ?? 1) - 1];
  if (!at) return null;
  const [x, y, w] = at.split(' ').map((v) => Number(v) / 100);
  return { x, y, w };
}

/**
 * Lays a product photo into a box so that the glasses are in the middle of it and always equally large, without ever
 * showing the edge of the photo. For an <img> in a box with `position: relative; overflow: hidden`.
 *
 *   <div className="relative aspect-[3/2] overflow-hidden"><img src={src} style={focusStyle(src)} /></div>
 *
 * `ratio`  width : height of the box; for a box that changes its shape, the least wide it gets
 * `fill`   how much of the box's width the glasses take
 * `max`    the photo is never drawn larger than this many times the box's width (it would get soft)
 * `at`     where in the box the middle of the glasses goes (0 to 1), as far as the photo allows
 */
export function focusStyle(src: string | undefined | null, { ratio = 1.5, fill = 0.86, max = 1.4, at = [0.5, 0.5] }: { ratio?: number; fill?: number; max?: number; at?: [number, number] } = {}): CSSProperties {
  const f = frameFocus(src);
  if (!f) return { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${UNKNOWN.x * 100}% ${UNKNOWN.y * 100}%` };
  // sizes in box widths: the photo is s wide and s / PHOTO high, the box 1 wide and 1 / ratio high
  const s = Math.max(1, PHOTO / ratio, Math.min(max, fill / f.w));
  const h = s / PHOTO;
  const box = 1 / ratio;
  const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // the point of the photo that comes to lie on `at`, moved just enough for the photo to cover the box
  const x = within(f.x, at[0] / s, 1 - (1 - at[0]) / s);
  const y = within(f.y, (at[1] * box) / h, 1 - ((1 - at[1]) * box) / h);
  const pc = (v: number) => `${+(v * 100).toFixed(2)}%`;
  return { position: 'absolute', left: pc(at[0]), top: pc(at[1]), width: pc(s), height: 'auto', maxWidth: 'none', aspectRatio: '4 / 5', objectFit: 'cover', translate: `-${pc(x)} -${pc(y)}` };
}
