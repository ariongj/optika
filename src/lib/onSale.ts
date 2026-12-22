// "On sale": what a visitor pays less for without typing a code. That is a product's own sale price, and also a running
// automatic discount (Discounts → automatic, on products) that is taken off in the bag.
import type { Collection, Discount, Product } from './types';
import { applyDiscounts, discountState, lineMatches } from './discounts';
import { collectionIdsFor } from './collections';
import { basePrice } from './pricing';

export interface SaleInfo {
  /** % below the regular price once in the bag */
  pct: number;
  /** % taken off the shown price in the bag by an automatic discount; 0 = the shown price is already the sale price */
  cart: number;
}
/** Product id → its saving; products that are not on sale are not in it. */
export type SaleMap = ReadonlyMap<string, SaleInfo>;

/** The automatic discounts on products that can run (their dates decide when the list below changes). */
export const saleRules = (discounts: Discount[]) => discounts.filter((d) => d.method === 'auto' && d.kind === 'products');

/**
 * The discount engine prices one piece of each product, so minimums, limits, audiences and fixed amounts count exactly as
 * they do in the bag.
 */
export function saleMap(products: Product[], discounts: Discount[], collections: Collection[], now = Date.now()): SaleMap {
  const rules = saleRules(discounts).filter((d) => discountState(d, now) === 'active');
  const used = collections.filter((c) => rules.some((d) => d.appliesTo.scope === 'collections' && d.appliesTo.ids.includes(c.id)));
  const out = new Map<string, SaleInfo>();
  for (const p of products) {
    if (!(p.price > 0)) continue;
    const shown = basePrice(p);
    const line = { id: p.id, productId: p.id, qty: 1, unitPrice: shown, collectionIds: collectionIdsFor(p, used) };
    const off = !p.quoteOnly && rules.some((d) => lineMatches(d.appliesTo, line)) ? applyDiscounts({ lines: [line], discounts: rules, now }).productDiscount : 0;
    if (off > 0 || shown < p.price) {
      out.set(p.id, { pct: Math.max(1, Math.round((1 - (shown - off) / p.price) * 100)), cart: off > 0 ? Math.max(1, Math.round((off / shown) * 100)) : 0 });
    }
  }
  return out;
}

/** The highest saving among these products, in %. */
export const maxSalePct = (products: Product[], onSale: SaleMap) => Math.max(0, ...products.map((p) => onSale.get(p.id)?.pct ?? 0));
