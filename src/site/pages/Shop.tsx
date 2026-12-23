import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { ArrowRight, Compass, Percent, RotateCcw, SearchX } from 'lucide-react';
import { framesFirst } from '@/site/look/order';
import { Wall } from '@/site/look/Wall';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useGround } from '@/site/look/ground';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Overlay';
import { EmptyState } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useActiveProducts, useCategories } from '@/store/hooks';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';
import { bySlug, cn } from '@/lib/utils';
import { T, countLabel } from '@/site/components/shop/dict';
import {
  EMPTY_FILTERS,
  FAMILY_SWATCH,
  activeCount,
  computeFacets,
  filtersFromParams,
  filtersKey,
  filtersToParams,
  passes,
  productColors,
  sortFromParam,
  sortProducts,
  sortToParam,
  type Filters,
  type MatchCtx,
  type SortKey,
} from '@/site/components/shop/filters';
import { AllHeader, CategoryBanner, CategoryChips, shopHref } from '@/site/components/shop/ShopHeader';
import { FilterPanel, useShapeLabel } from '@/site/components/shop/FilterPanel';
import { DensityToggle, FilterButton, FilterPills, SortSelect, type Pill } from '@/site/components/shop/Toolbar';
import { useHistoryState } from '@/site/components/utility/useHistoryState';
import { SALE_PATH } from '@/admin/components/menus/links';
import { useOnSale } from '@/store/sale';
import { Banners } from '@/site/sections/Banners';
import { useSaleHref } from '@/admin/components/menus/useNav';

const PAGE = 24;
const DENSITY_KEY = 'optika-shop-cols';

function readDensity(): 3 | 4 {
  try {
    return localStorage.getItem(DENSITY_KEY) === '3' ? 3 : 4;
  } catch {
    return 4;
  }
}

export default function Shop() {
  const { category } = useParams();
  const { search, hash } = useLocation();
  // the address a category had before it was changed in the CMS leads to the present one
  const found = bySlug(useCategories(), category);
  if (found && found.slug !== category) return <Navigate to={`/produktet/${found.slug}${search}${hash}`} replace />;
  // Remount per category so local filters (price, shapes, colours…) start fresh.
  return <ShopView key={category ?? '*'} slug={category} />;
}

function ShopView({ slug }: { slug?: string }) {
  const saleTo = useSaleHref();
  const t = useDict(T);
  const ts = useDict(site);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const shapeLabel = useShapeLabel();
  const categories = useCategories();
  const products = useActiveProducts();
  const onSale = useOnSale();
  const [params, setParams] = useSearchParams();

  const category = slug ? categories.find((c) => c.slug === slug) : undefined;
  const sale = params.get('akcija') === '1';
  const sort = sortFromParam(params.get('sort'));

  usePageTitle(category ? l(category.name) : slug ? t('notFoundTitle') : sale ? ts('sale') : ts('allProducts'));

  // Filters start from the address (Back from a product page, a reload or a shared link keep them) and are written back below.
  const [filters, setFilters] = useState<Filters>(() => filtersFromParams(params));
  const [drawer, setDrawer] = useState(false);
  const [density, setDensityState] = useState<3 | 4>(readDensity);
  const setDensity = (v: 3 | 4) => {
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
  const setSort = (v: SortKey) => patchParams({ sort: sortToParam(v) }, true);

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
  const nActive = activeCount(filters, sale);
  const ctx: MatchCtx = useMemo(() => ({ sale, onSale, colors: new Map(scope.map((p) => [p.id, productColors(p)])) }), [scope, sale, onSale]);
  const results = useMemo(() => sortProducts(scope.filter((p) => passes(p, filters, ctx)), sort, l, lang), [scope, filters, ctx, sort, l, lang]);
  // the whole list, untouched: glasses first, lenses together after them
  const whole = !category && nActive === 0 && sort === 'popular';
  const list = useMemo(() => (whole ? framesFirst(results) : results), [whole, results]);
  const facets = useMemo(() => computeFacets(scope, filters, ctx, categories), [scope, filters, ctx, categories]);

  // "Show more" pagination — resets whenever the result set changes; Back from a product returns to the same depth
  const sig = `${JSON.stringify(filters)}|${sale}|${sort}`;
  const [paging, setPaging] = useHistoryState(`paging:${slug ?? ''}`, { sig, n: PAGE });
  const limit = paging.sig === sig ? paging.n : PAGE;
  const shown = list.slice(0, limit);
  // the banners of the catalogue stand behind the first twelve
  const split = !category && shown.length > 12 ? 12 : shown.length;

  // Close the drawer when the layout switches to desktop
  useEffect(() => {
    if (!drawer) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const fn = () => mq.matches && setDrawer(false);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [drawer]);

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    if (sale) setSale(false);
  };

  /* ------------------------- Active pills --------------------------- */
  const pills: Pill[] = [];
  if (sale) pills.push({ key: 'sale', tone: 'brand', label: <><Percent className="h-3.5 w-3.5" /> {t('onSale')}</>, onRemove: () => setSale(false) });
  for (const id of filters.cats) {
    const c = categories.find((x) => x.id === id);
    if (c) pills.push({ key: `c-${id}`, label: l(c.name), onRemove: () => setFilters({ ...filters, cats: filters.cats.filter((x) => x !== id) }) });
  }
  if (filters.price) {
    const [a, b] = filters.price;
    pills.push({ key: 'price', label: `${money(a, lang, { decimals: false })} – ${money(b, lang, { decimals: false })}`, onRemove: () => setFilters({ ...filters, price: null }) });
  }
  for (const s of filters.shapes) {
    const label = facets.shapes.find((x) => x.id === s)?.label;
    pills.push({ key: `s-${s}`, label: shapeLabel(s, label), onRemove: () => setFilters({ ...filters, shapes: filters.shapes.filter((x) => x !== s) }) });
  }
  for (const f of filters.feats) pills.push({ key: `f-${f}`, label: t(`feat_${f}`), onRemove: () => setFilters({ ...filters, feats: filters.feats.filter((x) => x !== f) }) });
  for (const b of filters.badges) pills.push({ key: `b-${b}`, label: tc(`badge_${b}`), onRemove: () => setFilters({ ...filters, badges: filters.badges.filter((x) => x !== b) }) });
  for (const a of filters.avail) pills.push({ key: `a-${a}`, label: t(a === 'stock' ? 'inStock' : a === 'request' ? 'onRequestAvail' : 'toOrder'), onRemove: () => setFilters({ ...filters, avail: filters.avail.filter((x) => x !== a) }) });
  for (const c of filters.colors)
    pills.push({
      key: `col-${c}`,
      label: (
        <>
          <span className="h-3.5 w-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(17_17_17/0.15)]" style={{ background: FAMILY_SWATCH[c] }} />
          {t(`c_${c}`)}
        </>
      ),
      onRemove: () => setFilters({ ...filters, colors: filters.colors.filter((x) => x !== c) }),
    });

  /* --------------------------- Not found ---------------------------- */
  // (the address belongs to a page with a dark opening: this one has none)
  useGround(slug && !category ? 'light' : undefined, { under: false });
  if (slug && !category) {
    return (
      <div className="container-x py-24">
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title={t('notFoundTitle')}
          text={t('notFoundText')}
          action={
            <ButtonLink to="/produktet" variant="dark" iconRight={<ArrowRight className="h-4 w-4" />}>
              {ts('allProducts')}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const panel = (
    <FilterPanel
      filters={filters}
      setFilters={setFilters}
      sale={sale}
      setSale={setSale}
      facets={facets}
      categories={categories}
      showCategories={!category}
    />
  );

  const inBag = sale ? (p: Product) => onSale.get(p.id)?.cart : undefined;
  const cols = cn('lg:grid-cols-3', density === 4 && 'xl:grid-cols-4');
  const saleEmpty = sale && results.length === 0 && scope.length > 0 && facets.sale === 0 && activeCount(filters, false) === 0;

  return (
    <>
      {category ? <CategoryBanner category={category} products={scope} sale={sale} onSale={onSale} /> : <AllHeader products={products} categories={categories} sale={sale} onSale={onSale} params={params} />}
      <CategoryChips categories={categories} products={products} active={category?.id ?? null} sale={sale} onSale={onSale} params={params} onToggleSale={() => setSale(!sale)} />

      <section className="lk-past-ink container-x pt-6 lg:pt-8">
        <div className="lg:grid lg:grid-cols-[256px_minmax(0,1fr)] lg:gap-12 xl:gap-14">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block" aria-label={t('filters')}>
            <div className="sticky top-[calc(var(--head)+20px)] -mr-4 max-h-[calc(100vh-112px)] overflow-y-auto overscroll-contain pb-6 pr-4 [scrollbar-color:var(--color-sand-2)_transparent] [scrollbar-width:thin]">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <h2 className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-muted">{t('filters')}</h2>
                {nActive > 0 && (
                  <button type="button" onClick={clearAll} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-soft hover:text-brand-700">
                    <RotateCcw className="h-3.5 w-3.5" /> {t('clear')}
                  </button>
                )}
              </div>
              {panel}
            </div>
          </aside>

          <div className="min-w-0 max-lg:[--stick:69px]">
            {/* Mobile: sticky filter + sort bar (69 px: what the keyboard reaches stays clear of it) */}
            <div className="sticky top-(--head) z-30 -mx-4 [--stick:-12px] mb-4 flex gap-2 border-b border-line/70 bg-paper/92 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:hidden">
              <FilterButton count={nActive} onClick={() => setDrawer(true)} />
              <SortSelect value={sort} onChange={setSort} compact className="flex-1" />
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <p className="text-[15px] text-muted" aria-live="polite">
                <span className="font-bold text-ink">{countLabel(t, lang, results.length)}</span>
                {nActive > 0 && scope.length !== results.length && <span className="max-sm:hidden"> / {scope.length}</span>}
              </p>
              <div className="hidden items-center gap-2 lg:flex">
                <SortSelect value={sort} onChange={setSort} />
                <DensityToggle value={density} onChange={setDensity} />
              </div>
            </div>
            <FilterPills pills={pills} onClear={clearAll} className="mt-3" />

            {/* Grid */}
            {results.length > 0 ? (
              <>
                {/* outline: page h1 → this h2 → the product-card h3s (the sidebar's h2 is desktop-only) */}
                <h2 className="sr-only">{countLabel(t, lang, results.length)}</h2>
                <Wall products={shown.slice(0, split)} eager={8} inBag={inBag} bleed className={cn('mt-6 lg:mt-7', cols)} />
                {!category && <Banners position="catalog" className="-mx-(--lk-gutter) mb-7 lg:mx-0 lg:mb-10" />}
                {split < shown.length && <Wall products={shown.slice(split)} eager={0} inBag={inBag} bleed className={cols} />}
                {results.length > shown.length && (
                  <div className="mt-14 flex flex-col items-center">
                    <p className="text-[13px] font-medium text-muted">{t('shownOf', { a: shown.length, b: results.length })}</p>
                    <div className="mt-3 h-[3px] w-52 overflow-hidden rounded-full bg-ink/10">
                      <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(shown.length / results.length) * 100}%` }} />
                    </div>
                    <Button variant="outline" size="lg" className="mt-6" onClick={() => setPaging({ sig, n: limit + PAGE })}>
                      {t('loadMore', { n: Math.min(PAGE, results.length - shown.length) })}
                    </Button>
                  </div>
                )}
              </>
            ) : saleEmpty ? (
              <EmptyState
                className="mt-6 rounded-3xl border border-dashed border-line bg-white/50"
                icon={<Percent className="h-6 w-6" />}
                title={t('emptySaleTitle')}
                text={t('emptySaleText')}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="dark" onClick={() => setSale(false)}>
                      {t('allInCategory')}
                    </Button>
                    {/* the site-wide sale list, when it has anything (it is this very page without a category) */}
                    {slug && onSale.size > 0 && (
                      <ButtonLink to={shopHref(null, params, { akcija: '1' })} variant="soft">
                        {t('allOnSale')}
                      </ButtonLink>
                    )}
                    {saleTo && saleTo !== SALE_PATH && (
                      <ButtonLink to={saleTo} variant="soft">
                        {t('seeOffer')}
                      </ButtonLink>
                    )}
                  </div>
                }
              />
            ) : (
              <EmptyState
                className="mt-6 rounded-3xl border border-dashed border-line bg-white/50"
                icon={<SearchX className="h-6 w-6" />}
                title={t('emptyTitle')}
                text={t('emptyText')}
                action={
                  <Button variant="dark" icon={<RotateCcw className="h-4 w-4" />} onClick={clearAll}>
                    {t('resetFilters')}
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </section>

      {/* Mobile filter drawer */}
      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        side="right"
        width="max-w-[420px]"
        title={
          <span className="inline-flex items-center gap-2.5">
            {t('filters')}
            {nActive > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-[12px] font-bold text-paper">{nActive}</span>}
          </span>
        }
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" size="lg" onClick={clearAll} disabled={nActive === 0} className="px-5">
              {t('clear')}
            </Button>
            <Button variant="dark" size="lg" className="flex-1" onClick={() => setDrawer(false)}>
              {t('showResults', { what: countLabel(t, lang, results.length) })}
            </Button>
          </div>
        }
      >
        <div className="px-5 pb-4 sm:px-6">{panel}</div>
      </Drawer>
    </>
  );
}
