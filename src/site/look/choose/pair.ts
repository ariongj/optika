// A product photo laid into a box of any shape so that the glasses in it stand in the middle and as large as the box allows.
// The same as focusStyle() (../frameFocus.ts), but worked out by the browser from the real size of the box (container units,
// see .lk-choose-pair in choose.css): one box is wide on a computer and upright on a phone. The static first screen uses the
// same rule (scripts/openings/choose.mjs), so the photo does not move when the program takes over.
import type { CSSProperties } from 'react';
import { frameFocus } from '../frameFocus';

/** For the box with the class `lk-choose-pair`; a photo nobody has measured simply fills it. */
export function pairStyle(src: string | undefined): CSSProperties | undefined {
  const f = frameFocus(src);
  return f ? ({ '--x': f.x, '--y': f.y, '--pw': f.w } as CSSProperties) : undefined;
}

/** A place in one of the photos, in % of it, for the close-ups. */
export interface Spot {
  src: string;
  x: number;
  y: number;
}

/** First photos taken from the side (by the last part of the name): the front of the frame is in their right half. */
const SIDE = new Set(
  (
    'd001 d002 d003 d004 d005 d006 d007 d008 d009 d010 d011 d024 d047 d050 o001 o002 o003 o004 o005 o006 o007 o008 o009 o010 o011 o012 o013 o014 o015 o016 o017 o018 ' +
    'o146 o150 o151 o152 o155 o160 o164 o168 o169 o170 o171 o172 o173 o174 o175 o176 o177 o178 o179 o180 o181 o182 o183 o184 o185 o186 o187 o188 o189 o190 o191 o192 o193 ' +
    'o194 o195 o196 o197 o198 o199 o200 o201 o202 o203 o204 o205 o206 o207 o208 o209 o210 o214 o232 o233 o234 o235 o236 o237'
  ).split(' '),
);
/** Places set by hand: the second photo is a close-up itself, and the usual place in it is empty. */
const BY_HAND: Record<string, [number, number]> = { d091: [80, 16] };
/** No close-ups: the photo is one already. */
const NONE = new Set(['d102']);

/**
 * Three places worth a close look: the middle of the front, its left corner, and the hinge with the temple (from the second
 * photo, which is taken from the side). Checked on the photos of all 339 frames: never the right lens, where the price is
 * written on the demo lens. Empty for a photo whose glasses are not known (new in the CMS): then the page leaves them out.
 */
export function closeUps(images: string[]): Spot[] {
  const [first, second] = images;
  const f = frameFocus(first);
  const code = /-([a-z]\d{3})-\d(?:-sm)?\.webp$/.exec(first ?? '')?.[1] ?? '';
  if (!f || !code || NONE.has(code)) return [];
  const side = SIDE.has(code);
  // (the photo is 4:5: a step in heights is 0.8 of one in widths)
  const at = (src: string, x: number, y: number): Spot => ({ src, x: x * 100, y: y * 100 });
  const spots = side ? [at(first, f.x + f.w * 0.2, f.y - f.w * 0.02), at(first, f.x + f.w * 0.02, f.y)] : [at(first, f.x, f.y - f.w * 0.02), at(first, f.x - f.w * 0.3, f.y - f.w * 0.02)];
  const g = frameFocus(second);
  if (g) {
    const hand = BY_HAND[code];
    spots.push(hand ? { src: second, x: hand[0], y: hand[1] } : at(second, g.x - g.w * 0.22, g.y - g.w * 0.04));
  } else if (side) spots.push(at(first, f.x - f.w * 0.2, f.y - f.w * 0.04));
  return spots;
}
