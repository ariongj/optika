// Inventory levels — CMS proposal p.15: Available = On hand − Committed − Unavailable.
// Storefront orders reserve stock at checkout (product.stock already excludes them), so:
//   committed = units that open orders (new / confirmed / processing) took from the stock
//   onHand    = stock + committed   (still physically in the warehouse until shipped)
//   available = stock − unavailable
import type { CartItem, Order, Product, PurchaseOrder } from './types';
import { isOpenOrder } from './orders';

/** Products with stock ≥ 999 are made to order / not stock-tracked. */
export const UNTRACKED_STOCK = 999;
export const isTracked = (p: Pick<Product, 'stock'>) => p.stock < UNTRACKED_STOCK;

/** Units that can be sold from stock: the stock minus the blocked units (untracked products as they are).
 *  0 = nothing on hand: the frame is made to order. Mirrors mvp_sellable_stock() in server/api/lib/pricing.php. */
export const sellableStock = (p: Pick<Product, 'stock' | 'unavailable'>) => (isTracked(p) ? Math.max(0, p.stock - (p.unavailable ?? 0)) : p.stock);

/** Most a shopper can put in the bag: the sellable stock while there is some (in packs for area products); 999 when the
 *  frame is made to order (nothing to sell from stock) or not tracked. The product page, the bag steppers and every add-to-bag use this. */
export function maxOrderQty(p: Pick<Product, 'stock' | 'unavailable' | 'unit' | 'packSize'>) {
  const stock = sellableStock(p);
  if (!(stock > 0 && stock < UNTRACKED_STOCK)) return UNTRACKED_STOCK;
  const isArea = p.unit === 'm2' && !!p.packSize;
  return Math.max(1, isArea ? Math.floor(stock / (p.packSize ?? 1)) || 1 : stock);
}

/** Shown and sold in the web shop: active and published to the online channel (no channel list = online). Mirrors mv_in_shop() in visitor.php. */
export const inShop = (p: Pick<Product, 'status' | 'channels'>) => p.status === 'active' && (p.channels ?? ['online']).includes('online');

/** Can be ordered in the web shop: sold there and with a price of its own ("price on request" goes through the team). Mirrors mv_clean_items() in visitor.php. */
export const canOrder = (p: Pick<Product, 'status' | 'channels' | 'quoteOnly' | 'template'>) => inShop(p) && !p.quoteOnly && p.template !== 'quote';

/** The chosen option combination is switched off in the product editor ("not sold"). Mirrors mv_combo_off() in visitor.php. */
export const comboOff = (p: Pick<Product, 'options' | 'variants'>, options: Record<string, string>) =>
  !!p.variants?.some((v) => !v.enabled && p.options.every((o) => !o.values.length || v.values[o.id] === options[o.id]));

/** Bag lines the web shop can still sell. */
export function orderableItems(items: CartItem[], products: Product[]) {
  return items.filter((i) => {
    const p = products.find((x) => x.id === i.productId);
    return !!p && canOrder(p) && !comboOff(p, i.options);
  });
}

export interface StockLevels {
  onHand: number;
  committed: number;
  unavailable: number;
  available: number;
  incoming: number;
  tracked: boolean;
}

/**
 * Units of a product an order holds: what it took from the stock (blocked and made-to-order pieces are not part of it).
 * Older orders without that record, and products that are not counted: the ordered quantity.
 */
export function unitsHeld(o: Pick<Order, 'items' | 'stockTaken'>, p: Pick<Product, 'id' | 'stock'>): number {
  if (o.stockTaken && isTracked(p)) return o.stockTaken[p.id] ?? 0;
  return o.items.reduce((n, l) => n + (l.productId === p.id ? l.qty : 0), 0);
}

/** productId → units held by open orders */
export function committedByProduct(orders: Order[], products: Product[]): Map<string, number> {
  const byId = new Map(products.map((p) => [p.id, p]));
  const map = new Map<string, number>();
  for (const o of orders) {
    if (!isOpenOrder(o)) continue;
    for (const id of new Set(o.items.map((l) => l.productId))) {
      const p = byId.get(id);
      if (p) map.set(id, (map.get(id) ?? 0) + unitsHeld(o, p));
    }
  }
  return map;
}

export function stockLevels(p: Product, committed: Map<string, number> | number = 0): StockLevels {
  const c = typeof committed === 'number' ? committed : committed.get(p.id) ?? 0;
  const tracked = isTracked(p);
  const unavailable = p.unavailable ?? 0;
  return {
    tracked,
    committed: c,
    unavailable,
    onHand: tracked ? p.stock + c : p.stock,
    available: sellableStock(p),
    incoming: p.incoming ?? 0,
  };
}

/** Units still expected from open purchase orders, per product. */
export function incomingByProduct(pos: PurchaseOrder[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const po of pos) {
    if (po.status === 'draft' || po.status === 'closed') continue;
    for (const l of po.lines) {
      const left = Math.max(0, l.ordered - l.received - l.rejected);
      if (left) map.set(l.productId, (map.get(l.productId) ?? 0) + left);
    }
  }
  return map;
}

/** PO totals for lists. */
export function purchaseOrderTotals(po: PurchaseOrder) {
  const ordered = po.lines.reduce((s, l) => s + l.ordered, 0);
  const received = po.lines.reduce((s, l) => s + l.received, 0);
  const rejected = po.lines.reduce((s, l) => s + l.rejected, 0);
  const cost = Math.round(po.lines.reduce((s, l) => s + l.ordered * l.cost, 0) * 100) / 100;
  return { ordered, received, rejected, cost, progress: ordered ? (received + rejected) / ordered : 0 };
}
