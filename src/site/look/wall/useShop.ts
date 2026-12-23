// The product list behind /produktet and its categories: address, filters, results, "show more". The openings (one per
// category), the sentence and the wall all read from here. The handling of the address came over from pages/Shop.tsx as it was.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useL, useLang } from '@/i18n';
import { useActiveProducts, useCategories } from '@/store/hooks';
import { useOnSale } from '@/store/sale';
import {
  EMPTY_FILTERS,
  SORTS,
  activeCount,
  computeFacets,
  filtersFromParams,
  filtersKey,
  filtersToParams,
  passes,
  productColors,
  shapeOf,
  sortFromParam,
  sortProducts,
  sortToParam,
  type Filters,
  type MatchCtx,
  type SortKey,
} from '@/site/components/shop/filters';
import { useHistoryState } from '@/site/components/utility/useHistoryState';

export const PAGE = 24;
const DENSITY_KEY = 'optika-shop-cols';

/** Tiles across from 1440 px. The former switch kept 3 or 4 under the same name: both read as the wide tiles now. */
function readDensity(): 4 | 6 {
  try {
    return ['3', '4'].includes(localStorage.getItem(DENSITY_KEY) ?? '') ? 4 : 6;
  } catch {
    return 6;
  }
}

/** `phone`: how many products a phone shows at first, where the page has more to say than its list (otherwise 24, as everywhere) */
export function useShop(slug: string | undefined, phone = PAGE) {
  const l = useL();
  const lang = useLang();
  const categories = useCategories();
  const products = useActiveProducts();
  const onSale = useOnSale();
  const [params, setParams] = useSearchParams();

  const category = slug ? categories.find((c) => c.slug === slug) : undefined;
  const sale = params.get('akcija') === '1';
  // all products together open with an order of their own, a category with the most popular ones
  const first: SortKey = slug ? 'popular' : 'mixed';
  const wished = sortFromParam(params.get('sort'), first);
  const sort = slug && wished === 'mixed' ? first : wished;
  const sorts = useMemo(() => SORTS.map((s) => s.key).filter((k) => !slug || k !== 'mixed'), [slug]);

  // Filters start from the address (Back from a product page, a reload or a shared link keep them) and are written back below.
  const [filters, setFilters] = useState<Filters>(() => filtersFromParams(params));
  const [density, setDensityState] = useState<4 | 6>(readDensity);
  const setDensity = (v: 4 | 6) => {
    setDensityState(v);
    try {
      localStorage.setItem(DENSITY_KEY, String(v));
    } catch {
      /* private mode — keep it in memory */
    }
  };

  /* --------------------------- URL state ---------------------------- */
  const patchParams = useCallback(
    (patch: Record<string, string | null>, replace = false) =>
      setParams(
        () => {
          // the browser's address: the router's copy is late while a slow phone still draws an earlier change, and what that
          // change removed ("clear all" with the sale filter on) would be written back
          const next = new URLSearchParams(window.location.search);
          for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
          return next;
        },
        { replace, preventScrollReset: true },
      ),
    [setParams],
  );
  const setSale = (v: boolean) => patchParams({ akcija: v ? '1' : null });
  const setSort = (v: SortKey) => patchParams({ sort: sortToParam(v, first) }, true);

  // Keep the address in step with the filters, after a short pause: the price slider reports every step of a drag, and
  // browsers limit rapid address updates (Safari throws after 100 in 30 s). Replaces the entry, so Back still leaves the list.
  const fKey = filtersKey(filters);
  const urlKey = filtersKey(filtersFromParams(params));
  // The address can also change from outside (Back/Forward, a menu link to the same list with other filters): follow it
  // instead of writing the old filters back over it. `wrote` is the address just written from here, which is not news
  // (cleared once seen, so coming back to the same address later still counts).
  const [sync, setSync] = useState<{ url: string; wrote: string | null }>({ url: urlKey, wrote: null });
  if (sync.url !== urlKey) {
    const own = urlKey === sync.wrote;
    setSync({ url: urlKey, wrote: null });
    if (!own && urlKey !== fKey) setFilters(filtersFromParams(params));
  }
  useEffect(() => {
    if (fKey === urlKey) return;
    const write = () => {
      window.clearTimeout(id);
      // the whole value, not (s) => …: while an earlier address change is still being drawn (a slow phone), React hands that
      // unfinished state to such a function, and the filters would then jump back to the old address
      setSync({ url: urlKey, wrote: fKey });
      patchParams(filtersToParams(filters), true);
    };
    const id = window.setTimeout(write, 300);
    // leaving within that pause (a tap on a product straight after a filter): the address goes first, so Back returns
    // to the filtered list
    const leaving = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href]')) write();
    };
    document.addEventListener('click', leaving, true);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('click', leaving, true);
    };
  }, [fKey, urlKey, filters, patchParams]);

  /* ---------------------------- Derived ----------------------------- */
  const scope = useMemo(() => (category ? products.filter((p) => p.categoryId === category.id) : products), [products, category]);
  const ctx: MatchCtx = useMemo(() => ({ sale, onSale, colors: new Map(scope.map((p) => [p.id, productColors(p)])) }), [scope, sale, onSale]);
  const results = useMemo(() => sortProducts(scope.filter((p) => passes(p, filters, ctx)), sort, l, lang), [scope, filters, ctx, sort, l, lang]);
  const facets = useMemo(() => computeFacets(scope, filters, ctx, categories), [scope, filters, ctx, categories]);
  const nActive = activeCount(filters, sale);
  /** how many of a shape there are here at all */
  const shapeTotal = (id: string) => scope.reduce((n, p) => (shapeOf(p)?.key === id ? n + 1 : n), 0);

  // "Show more" pagination — resets whenever the result set changes; Back from a product returns to the same depth
  const [start] = useState(() => (phone !== PAGE && matchMedia('(max-width: 767px)').matches ? phone : PAGE));
  const sig = `${JSON.stringify(filters)}|${sale}|${sort}`;
  const [paging, setPaging] = useHistoryState(`paging:${slug ?? ''}`, { sig, n: start });
  const limit = paging.sig === sig ? paging.n : start;
  const shown = results.slice(0, limit);

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    if (sale) setSale(false);
  };

  return {
    slug,
    category,
    categories,
    products,
    onSale,
    params,
    scope,
    sale,
    setSale,
    sort,
    setSort,
    sorts,
    filters,
    setFilters,
    facets,
    shapeTotal,
    ctx,
    results,
    shown,
    more: () => setPaging({ sig, n: limit + PAGE }),
    nActive,
    /** nothing is on sale here at all, whatever else is chosen */
    saleEmpty: sale && results.length === 0 && scope.length > 0 && facets.sale === 0 && activeCount(filters, false) === 0,
    clearAll,
    density,
    setDensity,
  };
}

export type ShopList = ReturnType<typeof useShop>;

/** Link to a category (or the all-products view) keeping ?akcija / ?sort. */
export function shopHref(slug: string | null, params: URLSearchParams, patch: Record<string, string | null> = {}) {
  const next = new URLSearchParams();
  for (const k of ['akcija', 'sort']) {
    const v = k in patch ? patch[k] : params.get(k);
    if (v) next.set(k, v);
  }
  const qs = next.toString();
  return `/produktet${slug ? `/${slug}` : ''}${qs ? `?${qs}` : ''}`;
}
