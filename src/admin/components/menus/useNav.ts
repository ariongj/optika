// Storefront side of the menus module (PDF p.36): the header / footer read their links from the CMS menus.
// Only store + pure helpers here (no admin UI), so the public bundle stays light.
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useDb } from '@/store/db';
import type { L10n, Menu } from '@/lib/types';
import { saleRules } from '@/lib/onSale';
import { useNowAt } from '@/lib/useNowAt';
import { useOnSale } from '@/store/sale';
import { liveTree, promoFigure, saleHref, type LinkSources, type NavNode } from './links';

/** The lists a menu link can point to (stable reference while they don't change). */
export function useLinkSources(): LinkSources {
  return useDb(useShallow((s) => ({ pages: s.pages, products: s.products, collections: s.collections, categories: s.categories, offers: s.offers, discounts: s.discounts })));
}

/** The time for what links lead to: renewed by itself when a page appears, or an offer or a sale starts or ends. */
const useLinkNow = ({ pages, offers, discounts = [] }: LinkSources) =>
  useNowAt([...pages.map((p) => p.publishedAt), ...[...offers, ...saleRules(discounts)].flatMap((x) => [x.startsAt, x.endsAt])]);

/** Where "Ofertat" leads now (sale listing or the live campaign); null while nothing is on offer. */
export function useSaleHref(): string | null {
  const src = useLinkSources();
  const now = useLinkNow(src);
  return useMemo(() => saleHref(src, now), [src, now]);
}

/** The figure in large on the tile of a sale / campaign link (see promoFigure). */
export function usePromoFigure(to: string | undefined): L10n | null {
  const src = useLinkSources();
  const onSale = useOnSale();
  return useMemo(() => (to ? promoFigure(to, src, onSale) : null), [to, src, onSale]);
}

/**
 * Live tree of a menu — only links visible on the storefront right now.
 * Returns [] when the menu is missing or has nothing visible (callers then show their default links).
 */
export function useNavMenu(handle: Menu['handle']): NavNode[] {
  const menus = useDb((s) => s.menus);
  const src = useLinkSources();
  const now = useLinkNow(src);
  return useMemo(() => {
    const menu = menus.find((m) => m.handle === handle);
    return menu ? liveTree(menu.items, src, now) : [];
  }, [menus, src, handle, now]);
}
