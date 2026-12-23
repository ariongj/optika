// /produktet: the sentence, and the wall right below it.
import { useMemo, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { Link } from '@/lib/router-links';
import { cn, thumb } from '@/lib/utils';
import type { PlacementX } from '@/lib/focal';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { maxSalePct } from '@/lib/onSale';
import { usePlacements } from '@/store/hooks';
import { CtaLink } from '@/site/components/utility/Booking';
import { PlacementPhoto } from '@/site/sections/Banners';
import { T, countLabel } from '@/site/components/shop/dict';
import { Crumbs } from '@/site/look/openings';
import { Title } from '@/site/look/Title';
import { useDock } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { ProductWall, useFilterPanel } from './List';
import { coverOf } from './coverOf';
import { titleWidth } from './lensWords';
import { Sentence } from './Sentence';
import { WALL } from './texts';
import { shopHref, type ShopList } from './useShop';
import { useSteadyReturn } from './useSteadyReturn';

export function AllProducts({ list }: { list: ShopList }) {
  const t = useDict(T);
  const ts = useDict(site);
  const w = useDict(WALL);
  const { panel, show, wish } = useFilterPanel(list);
  const { sale, products, onSale } = list;
  useGround('light');
  useSteadyReturn();
  useDock(wish);
  const banners = usePlacements('catalog') as PlacementX[];
  const reduced = useMemo(() => products.filter((p) => onSale.has(p.id)), [products, onSale]);
  const pct = maxSalePct(reduced, onSale);
  const bands = useMemo(() => (banners.length ? [{ after: 12, band: <Lines banners={banners} /> }] : []), [banners]);

  return (
    <div className="lk-wall-page">
      <section className="lk-ground lk-wall-top" data-ground="white">
        <div className="lk-wrap">
          <Sentence list={list} onMore={show} />
          {sale && <p className="lk-wall-note">{pct > 0 ? t(reduced.some((p) => onSale.get(p.id)!.cart > 0) ? 'saleSubtitleBag' : 'saleSubtitle', { pct }) : t('saleSubtitleNone')}</p>}
        </div>
      </section>
      <h2 className="sr-only">{ts('nav_products')}</h2>
      <ProductWall list={list} onFilters={show} bands={bands} />
      <section className="lk-wrap lk-wall-kinds">
        <Title as="h2" size="h3" text={w('kinds')} />
      </section>
      <Kinds list={list} reduced={reduced} />
      <div className="lk-wrap lk-wall-kinds-end">
        <Crumbs items={sale ? [{ label: ts('nav_products'), to: '/produktet' }, { label: ts('sale') }] : [{ label: ts('nav_products') }]} />
      </div>
      {panel}
    </div>
  );
}

/** The kinds of the CMS as their photos, side by side from edge to edge; one without products is left out, as long as it is empty. */
function Kinds({ list, reduced }: { list: ShopList; reduced: Product[] }) {
  const t = useDict(T);
  const l = useL();
  const lang = useLang();
  const { sale, products, categories, params } = list;
  const of = (id: string, all: Product[]) => all.filter((p) => p.categoryId === id).length;
  const kinds = categories.filter((c) => of(c.id, products) > 0);
  return (
    <div className="lk-wall-kinds-row" data-odd={kinds.length % 2 ? '' : undefined}>
      {kinds.map((c) => {
        const eye = c.image ? coverOf(c.image).eye : undefined;
        return (
          <Link key={c.id} to={shopHref(c.slug, params)} data-ground="dark" className={cn('lk-wall-kind on-dark', !c.image && 'lk-wall-kind-bare')} style={{ '--em': titleWidth(l(c.name)) } as CSSProperties}>
            {c.image && <Img src={c.image} srcSet={thumb(c.image) !== c.image ? `${thumb(c.image)} 640w, ${c.image} 1536w` : undefined} sizes="(min-width: 1024px) 25vw, 50vw" alt="" style={{ objectPosition: eye ? `${eye[0] * 100}% ${eye[1] * 100}%` : '50% 40%' }} />}
            <span>
              <b className="lk-row-title">{l(c.name)}</b>
              <small>{countLabel(t, lang, of(c.id, sale ? reduced : products))}</small>
            </span>
            <ArrowRight aria-hidden />
          </Link>
        );
      })}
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
