import { asset } from '@/lib/paths';
import { frameFocus } from '@/site/look/frameFocus';
import { PHOTOS, type PagePhoto } from '@/site/look/photos';
import { brightGround, hasPeople, samePhoto } from './samePhoto';
import { busyGround, darkGround } from './studio';

type Point = [number, number];

export interface CoverPhoto {
  photo: string;
  photoPhone?: string;
  eye?: Point;
  eyePhone?: Point;
  /**
   * What the photo is, and so where the words may stand:
   * `pair`    one of the shop's product photos: its pale ground goes on across the page, the words stand on it in black
   * `bright`  a still life on one pale colour: the same with that colour
   * `people`  a portrait whose face is known: on a phone it fills the cover, the words stand below the face
   * `other`   any photo nobody has looked at (new in the CMS): no word is ever laid over it
   */
  kind: 'pair' | 'bright' | 'people' | 'other';
  /** the colour of a `bright` one */
  colour?: string;
  /** a portrait in the dark: on a computer upright and narrower, so that the page stays light */
  night?: boolean;
}

/** What a cover needs to know about a photo the CMS names: where the glasses in it are, and its version for phones. */
export function coverOf(src: string): CoverPhoto {
  const pair = frameFocus(src);
  if (pair) return { photo: src, eye: [pair.x, pair.y], kind: busyGround(src) || darkGround(src) ? 'other' : 'pair' };
  const colour = brightGround(src);
  if (colour) return { photo: src, kind: 'bright', colour };
  const known = (Object.values(PHOTOS) as PagePhoto[]).find((p) => asset(p.src) === asset(src) || asset(p.src) === asset(samePhoto(src)));
  if (!known) return { photo: src, kind: 'other' };
  const { x, y } = known.eyes[0];
  const m = known.phone;
  return { photo: src, ...(known.night ? { night: true } : {}), eye: [x, y], ...(m ? { photoPhone: m.src, eyePhone: [m.eyes[0].x, m.eyes[0].y] as Point } : {}), kind: hasPeople(src) ? 'people' : 'other' };
}
