import type { Product } from '@/lib/types';
import { isLensPackage } from '@/site/components/product/optical';

/**
 * A list that nobody has sorted or filtered shows first what can be put on: the lenses, which sell best and would stand at
 * its head, come together after the first `n` products. Only the order on the page; nothing in the CMS changes.
 */
export function framesFirst(list: Product[], n = 24): Product[] {
  const lenses = list.filter(isLensPackage);
  const rest = list.filter((p) => !isLensPackage(p));
  return lenses.length && rest.length ? [...rest.slice(0, n), ...lenses, ...rest.slice(n)] : list;
}
