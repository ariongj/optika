import type { Product } from '@/lib/types';
import { shapeOf } from '@/site/components/shop/filters';
import { frameFocus } from '@/site/look/frameFocus';

/** Seen from the front a pair takes .8 to .9 of its photo; from the side much less, cut off at the edges more. */
const front = (p: Product) => {
  const w = frameFocus(p.images[0])?.w ?? 0;
  return w >= 0.78 && w <= 0.92;
};

/** The pair that stands for a shape: the most popular one photographed from the front (`list`: the most popular first). */
export function pairOfShape(list: Product[], shape: string): Product | undefined {
  const of = list.filter((p) => p.images[0] && shapeOf(p)?.key === shape);
  return of.find(front) ?? of[0];
}

export const byPopularity = (a: Product, b: Product) => b.sold - a.sold || Number(b.featured) - Number(a.featured);
