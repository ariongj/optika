import { frameFocus } from '@/site/look/frameFocus';
import { PHOTOS, type PagePhoto } from '@/site/look/photos';
import { samePhoto } from './samePhoto';

type Point = [number, number];

/** What `Cover` needs to know about a photo the CMS names: where the glasses in it are, and its version for phones. */
export function coverOf(src: string): { photo: string; photoPhone?: string; eye?: Point; eyePhone?: Point } {
  const known = (Object.values(PHOTOS) as PagePhoto[]).find((p) => p.src === src || p.src === samePhoto(src));
  if (known) {
    const { x, y } = known.eyes[0];
    const m = known.phone;
    return { photo: src, eye: [x, y], ...(m ? { photoPhone: m.src, eyePhone: [m.eyes[0].x, m.eyes[0].y] as Point } : {}) };
  }
  const pair = frameFocus(src);
  return pair ? { photo: src, eye: [pair.x, pair.y] } : { photo: src };
}
