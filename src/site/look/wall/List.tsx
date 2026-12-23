// What stands below the opening of every product list: the line with the number and the order, the wall itself, "show more",
// the words when nothing fits, and the panel with every filter.
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Overlay';
import { useDict, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { cn } from '@/lib/utils';
import { SALE_PATH } from '@/admin/components/menus/links';
import { useSaleHref } from '@/admin/components/menus/useNav';
import { FilterPanel } from '@/site/components/shop/FilterPanel';
import { DensityToggle, SortSelect, Toolbar } from '@/site/components/shop/Toolbar';
import { T, countLabel } from '@/site/components/shop/dict';
import { Tile } from '@/site/look/Tile';
import { Title } from '@/site/look/Title';
import { Wall } from '@/site/look/Wall';
import { MoreButton } from './MoreButton';
import { Sentence } from './Sentence';
import { WALL } from './texts';
import { tileClass } from './studio';
import { focusList, useGoOn } from './useGoOn';
import { shopHref, type ShopList } from './useShop';

/** The panel with every filter, for all pages of this group. */
export function useFilterPanel(list: ShopList) {
  const [open, setOpen] = useState(false);
  const t = useDict(T);
  const lang = useLang();
  const { nActive, clearAll, results } = list;
  const panel = (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      width="max-w-[560px]"
      className="lk-wall-drawer"
      title={t('filters')}
      footer={
        <div className="flex gap-2.5">
          <Button
            variant="outline"
            onClick={(e) => {
              // (it goes dead with the last filter: the keyboard moves on to its neighbour)
              (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
              clearAll();
            }}
            disabled={nActive === 0}
            className="px-5"
          >
            {t('clear')}
          </Button>
          <Button variant="primary" className="flex-1" onClick={() => setOpen(false)}>
            {t('showResults', { what: countLabel(t, lang, results.length) })}
          </Button>
        </div>
      }
    >
      <FilterPanel filters={list.filters} setFilters={list.setFilters} sale={list.sale} setSale={list.setSale} facets={list.facets} categories={list.categories} showCategories={!list.category} />
    </Drawer>
  );
  const show = useCallback(() => setOpen(true), []);
  /** what the bar of phones offers while the list is on screen */
  const wish = { label: nActive ? `${t('filters')} · ${nActive}` : t('filters'), onClick: show };
  return { panel, show, wish };
}

/** Where the list of a category begins: its sentence. */
export function ListHead({ list, onFilters, facts }: { list: ShopList; onFilters: () => void; facts?: string }) {
  return (
    <section id="lista" className="lk-wrap lk-wall-from">
      {facts && <p className="lk-wall-facts">{facts}</p>}
      <Sentence as="h2" list={list} onMore={onFilters} />
    </section>
  );
}

const NONE: { after: number; band: ReactNode }[] = [];

/** `bands`: something across the whole width after so many tiles (12 fits walls of 2, 3, 4 and 6 across). Drawn again only when the list changes: `bands` has to stay the same array until then. */
export const ProductWall = memo(function ProductWall({ list, onFilters, bands = NONE, eager = 6, density = true }: { list: ShopList; onFilters: () => void; bands?: { after: number; band: ReactNode }[]; eager?: number; density?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { results, shown, sale, onSale } = list;
  const goOn = useGoOn(box, shown.length);
  const wide = density ? list.density : 4;
  const sizes = wide === 6 ? '(min-width: 1440px) 17vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 46vw' : undefined;
  // the first view, before anybody has asked for anything: six across, two of the first pairs stand four times as large
  const lead = wide === 6 && list.sort === 'mixed' && list.nActive === 0 && shown.length >= 12;
  // one or two left: two halves of the row, with the large photos
  const few = shown.length > 0 && shown.length < 3;
  const sizeOf = (i: number) => (lead && (i === 0 || i === 3) ? sizes!.replace('17vw', '40vw') : sizes);
  return (
    // (the line stays on screen as long as its wall)
    <div ref={box} className="lk-wall-listing">
      <div className="lk-wrap lk-wall-barbox">
        <Toolbar count={results.length} active={list.nActive} onFilters={onFilters}>
          <SortSelect value={list.sort} onChange={list.setSort} sorts={list.sorts} />
          {density && <DensityToggle value={list.density} onChange={list.setDensity} />}
        </Toolbar>
      </div>
      {results.length > 0 ? (
        <>
          <Wall wide={wide} few={few} className={lead ? 'lk-wall-lead' : undefined}>
            {/* a list shorter than that has them at its end */}
            {[...shown, null].map((p, i) => [
              ...bands
                .map((b, k) => ({ ...b, k }))
                .filter((b) => Math.min(b.after, shown.length) === i)
                .map((b) => (
                  <div key={`band-${b.k}`} className="lk-wall-band">
                    {b.band}
                  </div>
                )),
              p && <Tile key={p.id} product={p} className={tileClass(p.images[0])} priority={i < eager} inBag={sale ? onSale.get(p.id)?.cart : undefined} large={few} sizes={few ? undefined : sizeOf(i)} />,
            ])}
          </Wall>
          {results.length > shown.length && (
            <MoreButton
              shown={shown.length}
              of={results.length}
              onMore={() => {
                goOn();
                list.more();
              }}
            />
          )}
        </>
      ) : (
        <Nothing list={list} />
      )}
    </div>
  );
});

/** Nothing fits, nothing is on sale or nothing is there yet: one large line and the way back. */
/** `dark`: on the two black pages, where a black button would only be its word. */
export function Nothing({ list, dark, className }: { list: ShopList; dark?: boolean; className?: string }) {
  const t = useDict(T);
  const w = useDict(WALL);
  const ts = useDict(site);
  const saleTo = useSaleHref();
  const { saleEmpty, slug, onSale, params, scope } = list;
  // the way back takes this whole text with it
  const back = useRef(false);
  useEffect(
    () => () => {
      if (back.current) requestAnimationFrame(focusList);
    },
    [],
  );
  // a category nobody has put anything into yet: no filter is to blame
  if (scope.length === 0)
    return (
      <div className={cn('lk-wrap lk-wall-none', className)}>
        <Title as="h2" size="h2" text={w('soonTitle')} />
        <p>{w('soonText')}</p>
        <div>
          <ButtonLink to="/produktet" variant={dark ? 'light' : 'dark'}>
            {ts('allProducts')}
          </ButtonLink>
        </div>
      </div>
    );
  return (
    <div className={cn('lk-wrap lk-wall-none', className)}>
      <Title as="h2" size="h2" text={t(saleEmpty ? 'emptySaleTitle' : 'emptyTitle')} />
      <p>{t(saleEmpty ? 'emptySaleText' : 'emptyText')}</p>
      <div>
        {saleEmpty ? (
          <>
            <Button
              variant={dark ? 'light' : 'dark'}
              onClick={() => {
                back.current = true;
                list.setSale(false);
              }}
            >
              {t('allInCategory')}
            </Button>
            {/* the site-wide sale list, when it has anything (it is this very page without a category) */}
            {slug && onSale.size > 0 && (
              <ButtonLink to={shopHref(null, params, { akcija: '1' })} variant="outline">
                {t('allOnSale')}
              </ButtonLink>
            )}
            {saleTo && saleTo !== SALE_PATH && (
              <ButtonLink to={saleTo} variant="outline">
                {t('seeOffer')}
              </ButtonLink>
            )}
          </>
        ) : (
          <Button
            variant={dark ? 'light' : 'dark'}
            onClick={() => {
              back.current = true;
              list.clearAll();
            }}
          >
            {t('resetFilters')}
          </Button>
        )}
      </div>
    </div>
  );
}

