import { useMemo } from 'react';
import { useDb } from './db';
import { useActiveProducts } from './hooks';
import { saleMap, saleRules, type SaleMap } from '@/lib/onSale';
import { useNowAt } from '@/lib/useNowAt';

/** The products on sale right now (own sale price or a running automatic discount), each with its saving. */
export function useOnSale(): SaleMap {
  const products = useActiveProducts();
  const discounts = useDb((s) => s.discounts);
  const collections = useDb((s) => s.collections);
  const now = useNowAt(saleRules(discounts).flatMap((d) => [d.startsAt, d.endsAt]));
  return useMemo(() => saleMap(products, discounts, collections, now), [products, discounts, collections, now]);
}
