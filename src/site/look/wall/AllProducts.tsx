// /produktet: the sentence, and the wall right below it.
import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { PlacementX } from '@/lib/focal';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { maxSalePct } from '@/lib/onSale';
import { usePlacements } from '@/store/hooks';
import { CtaLink } from '@/site/components/utility/Booking';
import { PlacementPhoto } from '@/site/sections/Banners';
import { T, countLabel } from '@/site/components/shop/dict';
import { Crumbs } from '@/site/look/openings';
import { Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { useDock } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { ProductWall, useFilterPanel } from './List';
import { Sentence } from './Sentence';
import { WALL } from './texts';
import { shopHref, type ShopList } from './useShop';
import { useSteadyReturn } from './useSteadyReturn';

export function AllProducts({ list }: { list: ShopList }) {
  const t = useDict(T);
  const ts = useDict(site);
  const w = useDict(WALL);
  const l = useL();
  const lang = useLang();
  const { panel, show, wish } = useFilterPanel(list);
  const { sale, products, onSale, categories, params } = list;
  useGround('light');
  useSteadyReturn();
  useDock(wish);
  const banners = usePlacements('catalog') as PlacementX[];
  const reduced = useMemo(() => products.filter((p) => onSale.has(p.id)), [products, onSale]);
  const pct = maxSalePct(reduced, onSale);

  return (
    <div className="lk-wall-page">
      <section className="lk-ground lk-wall-top" data-ground="white">
        <div className="lk-wrap">
          <Sentence list={list} onMore={show} />
          {sale && <p className="lk-wall-note">{pct > 0 ? t(reduced.some((p) => onSale.get(p.id)!.cart > 0) ? 'saleSubtitleBag' : 'saleSubtitle', { pct }) : t('saleSubtitleNone')}</p>}
        </div>
      </section>
      <h2 className="sr-only">{ts('nav_products')}</h2>
      <ProductWall list={list} onFilters={show} bands={banners.length ? [{ after: 12, band: <Lines banners={banners} /> }] : []} />
      <section className="lk-wrap lk-wall-kinds">
        <Title as="h2" size="h3" text={w('kinds')} />
        <Rows size="l">
          {categories.map((c) => (
            <Row key={c.id} title={l(c.name)} value={countLabel(t, lang, (sale ? reduced : products).filter((p) => p.categoryId === c.id).length)} to={shopHref(c.slug, params)} />
          ))}
        </Rows>
        <Crumbs items={sale ? [{ label: ts('nav_products'), to: '/produktet' }, { label: ts('sale') }] : [{ label: ts('nav_products') }]} />
      </section>
      {panel}
    </div>
  );
}

/** What the CMS puts into the catalogue: one line each, with its photo as a round picture. */
function Lines({ banners }: { banners: PlacementX[] }) {
  const l = useL();
  return (
    <div className="lk-wall-lines">
      {banners.map((p) => {
        const inner = (
          <>
            {p.image && (
              <span className="lk-wall-line-photo">
                <PlacementPhoto p={p} />
              </span>
            )}
            <span className="lk-wall-line-text">
              <b>{l(p.title).replace(/\*/g, '')}</b>
              {l(p.subtitle) && <span>{l(p.subtitle)}</span>}
            </span>
          </>
        );
        return (
          <div key={p.id} data-placement={p.id} data-ground="dark" className="lk-wall-line on-dark">
            {inner}
            {l(p.cta.label) && p.cta.href && (
              <CtaLink to={p.cta.href} variant="ghost" className="lk-wall-line-go" iconRight={<ArrowRight className="h-5 w-5 md:hidden" />}>
                <span>{l(p.cta.label)}</span>
              </CtaLink>
            )}
          </div>
        );
      })}
    </div>
  );
}
