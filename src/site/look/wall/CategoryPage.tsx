// The categories. Each opens in its own way; below the opening stand the same sentence and the same wall. What the CMS says
// about a category (name, line, description, photo) is shown on every one of them.
import { useMemo, type ReactNode } from 'react';
import type { Category } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { money, perUnit } from '@/lib/format';
import { maxSalePct } from '@/lib/onSale';
import { basePrice, priceOnRequest } from '@/lib/pricing';
import { isLensPackage, rxReady } from '@/site/components/product/optical';
import { T, countLabel } from '@/site/components/shop/dict';
import { Cover, Words } from '@/site/look/openings';
import { useDock } from '@/site/look/dock';
import { ProductWall, useFilterPanel } from './List';
import { Poster, ShapeRow } from './Poster';
import { Sentence } from './Sentence';
import { hasPoster } from './lensWords';
import type { ShopList } from './useShop';

/** How many products a phone shows at first: pages that open with more than words give their wall a little less. */
export const phoneFirst = (category: Category | undefined) => (category ? 16 : undefined);

/** "237 produkte · Që nga 28 € · Gati për dioptri · Kujdes+ për çdo kornizë": what the opening says in numbers. */
export function useFacts({ scope, sale, onSale }: ShopList) {
  const t = useDict(T);
  const ts = useDict(site);
  const lang = useLang();
  return useMemo(() => {
    const cheapest = scope.filter((p) => !priceOnRequest(p)).sort((a, b) => basePrice(a) - basePrice(b))[0];
    const lab = scope.length > 0 && scope.every(isLensPackage);
    const pct = maxSalePct(scope, onSale);
    return [
      countLabel(t, lang, scope.length),
      cheapest && !cheapest.quoteOnly && t('fromPrice', { price: money(basePrice(cheapest), lang, { decimals: basePrice(cheapest) % 1 !== 0 }) }) + (cheapest.unit !== 'kom' ? ` ${perUnit(cheapest.unit, lang)}` : ''),
      lab && t('labMade'),
      !lab && scope.some(rxReady) && t('rxAvail'),
      scope.some((p) => p.installation?.available) && t('careAvail'),
      sale && ts('sale') + (pct > 0 ? ` ${t('upTo')} −${pct}%` : ''),
    ]
      .filter(Boolean)
      .join(' · ');
  }, [scope, sale, onSale, t, ts, lang]);
}

export function CategoryPage({ list, category }: { list: ShopList; category: Category }) {
  const ts = useDict(site);
  const t = useDict(T);
  const l = useL();
  const facts = useFacts(list);
  const { panel, show } = useFilterPanel(list);
  const { nActive } = list;
  useDock({ label: nActive ? `${t('filters')} · ${nActive}` : t('filters'), onClick: show });
  const list_ = (
    <>
      <section id="lista" className="lk-wrap lk-wall-from">
        <Sentence as="h2" list={list} onMore={show} />
      </section>
      <ProductWall list={list} onFilters={show} />
    </>
  );
  let body: ReactNode;
  if (hasPoster(category.image))
    body = (
      <>
        <Poster category={category} facts={facts} />
        <ShapeRow list={list} to="lista" />
        {list_}
        <About category={category} />
      </>
    );
  else
    body = (
      <>
        <Cover photo={category.image} title={l(category.name)} lead={l(category.tagline)} crumbs={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]}>
          <p>{facts}</p>
        </Cover>
        <ShapeRow list={list} to="lista" />
        {list_}
        <About category={category} />
      </>
    );
  return (
    <div className="lk-wall-page">
      {body}
      {panel}
    </div>
  );
}

/** The CMS's description of the category, large, after the wall. */
export function About({ category }: { category: Category }) {
  const l = useL();
  const text = l(category.description);
  return text ? <p className="lk-wrap lk-wall-about">{text}</p> : null;
}

/** The address names a category that does not exist. */
export function NoCategory() {
  const t = useDict(T);
  const ts = useDict(site);
  return (
    <Words title={t('notFoundTitle')} lead={t('notFoundText')} max={130}>
      <div>
        <ButtonLink to="/produktet" variant="primary">
          {ts('allProducts')}
        </ButtonLink>
      </div>
    </Words>
  );
}
