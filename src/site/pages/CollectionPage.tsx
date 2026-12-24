// /koleksioni/:slug — public collection page (CMS proposal p.14). Only ACTIVE products of a PUBLISHED collection show;
// staff can preview an unpublished one with ?preview=1 while logged into the CMS.
import { useMemo, useRef } from 'react';
import { useSaleHref } from '@/admin/components/menus/useNav';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { Link } from '@/lib/router-links';
import { ArrowRight, ChevronDown, Eye } from 'lucide-react';
import { CT, countLabel } from '@/site/components/collections/dict';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useHistoryState } from '@/site/components/utility/useHistoryState';
import { ButtonLink, buttonClass } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';
import { useUi } from '@/store/ui';
import { useCollection, useDiscountsNow } from '@/store/hooks';
import { collectionProducts, sortProducts } from '@/lib/collections';
import { basePrice, discountPct } from '@/lib/pricing';
import { discountState } from '@/lib/discounts';
import { money, perUnit } from '@/lib/format';
import { cn, scrollToSection, thumb } from '@/lib/utils';
import type { Collection, CollectionSort, Product } from '@/lib/types';
import { Fold } from '@/site/look/Fold';
import { Title } from '@/site/look/Title';
import { Tile } from '@/site/look/Tile';
import { Wall } from '@/site/look/Wall';
import { focusStyle, frameFocus } from '@/site/look/frameFocus';
import { SWIPE } from '@/site/look/moving';
import { useDay } from '@/site/look/visit/useDay';
import { Words } from '@/site/look/openings';
import { CollectionCover } from '@/site/look/wall/CollectionCover';
import { CollectionDock } from '@/site/look/wall/CollectionDock';
import { MoreButton } from '@/site/look/wall/MoreButton';
import { Shelves, shelvesOf } from '@/site/look/wall/Shelves';
import { coverOf } from '@/site/look/wall/coverOf';
import { firstSentence } from '@/site/look/wall/facts';
import { tileClass } from '@/site/look/wall/studio';
import { useGoOn } from '@/site/look/wall/useGoOn';
import { PAGE } from '@/site/look/wall/useShop';
import { WALL } from '@/site/look/wall/texts';
import { useSteadyReturn } from '@/site/look/wall/useSteadyReturn';
import '@/site/look/wall/wall.css';

type SortKey = 'featured' | Exclude<CollectionSort, 'manual'>;
const SORTS: SortKey[] = ['featured', 'bestselling', 'price-asc', 'price-desc', 'newest'];

export default function CollectionPage() {
  const { slug } = useParams();
  useSteadyReturn();
  const [params] = useSearchParams();
  const { search, hash } = useLocation();
  const { collection, products } = useCollection(slug);
  const adminAuthed = useUi((s) => s.adminAuthed);
  const l = useL();
  const t = useDict(CT);
  const preview = !!collection && !collection.published && params.get('preview') === '1' && adminAuthed;
  const visible = !!collection && (collection.published || preview);
  usePageTitle(visible ? l(collection!.title) : t('notFoundPageTitle'));

  if (!visible) return <NotFoundCollection current={collection?.id} />;
  // the address it had before it was changed in the CMS leads to the present one
  if (slug && collection!.redirects?.includes(slug)) return <Navigate to={`/koleksioni/${collection!.slug}${search}${hash}`} replace />;
  return <CollectionView key={collection!.id} collection={collection!} products={products} preview={preview} />;
}

/* ================================================================== */
/* Page                                                                 */
/* ================================================================== */
function CollectionView({ collection, products, preview }: { collection: Collection; products: Product[]; preview: boolean }) {
  const t = useDict(CT);
  const ts = useDict(site);
  const l = useL();
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const raw = params.get('sort') as SortKey | null;
  const sort: SortKey = raw && SORTS.includes(raw) ? raw : 'featured';
  const list = useMemo(() => (sort === 'featured' ? products : sortProducts(products, sort)), [products, sort]);

  const title = l(collection.title);
  const cheapest = useMemo(() => products.filter((p) => !p.quoteOnly).sort((a, b) => basePrice(a) - basePrice(b))[0], [products]);
  const maxPct = Math.max(0, ...products.map(discountPct));
  // an automatic product discount on this collection (e.g. "Fund sezoni — syze dielli −20%") is applied in the cart — say so up front
  const discounts = useDb((s) => s.discounts);
  const now = useDiscountsNow(discounts);
  const auto = useMemo(
    () => discounts.find((d) => d.kind === 'products' && d.method === 'auto' && d.audience.type === 'all' && d.appliesTo.scope === 'collections' && d.appliesTo.ids.includes(collection.id) && discountState(d, now) === 'active'),
    [discounts, collection.id, now],
  );
  const w = useDict(WALL);
  const photo = collection.image || products[0]?.images[0];
  const [lead, rest] = firstSentence(l(collection.description));
  const few = list.length < 13;
  const open = params.get('forma')?.split(',').filter(Boolean) ?? [];
  // who asks for an order gets one list in that order, 24 at a time; shelves are the collection's own arrangement
  const shelves = useMemo(() => (few || sort !== 'featured' ? [] : shelvesOf(products)), [few, sort, products]);
  const [paging, setPaging] = useHistoryState('koleksioni', { sort, n: PAGE });
  const limit = paging.sort === sort ? paging.n : PAGE;
  const shown = list.slice(0, limit);
  const box = useRef<HTMLDivElement>(null);
  const goOn = useGoOn(box, shown.length);
  const cover = useRef<HTMLDivElement>(null);
  const put = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const facts = (
    <p className="lk-wall-cover-facts">
      {[countLabel(t, lang, products.length), cheapest && t('fromPrice', { price: money(basePrice(cheapest), lang, { decimals: basePrice(cheapest) % 1 !== 0 }) }) + (cheapest.unit !== 'kom' ? ` ${perUnit(cheapest.unit, lang)}` : '')].filter(Boolean).join(' · ')}
      {(auto || maxPct > 0) && <strong>{auto ? (auto.valueType === 'percent' ? t('autoPct', { pct: auto.value }) : t('autoFixed', { amount: money(auto.value, lang) })) : t('upTo', { pct: maxPct })}</strong>}
    </p>
  );
  const crumbs = [{ label: ts('nav_products'), to: '/produktet' }, { label: title }];

  return (
    <div className="lk-wall-page">
      {products.length > 0 && photo ? (
        <div ref={cover}>
          <CollectionCover src={photo} title={title} lead={lead || undefined} crumbs={crumbs}>
            {facts}
            <a
              href="#proizvodi"
              onClick={(e) => {
                const el = document.getElementById('proizvodi');
                if (!el) return;
                e.preventDefault();
                scrollToSection(el);
              }}
              className={buttonClass({ variant: 'primary', className: 'lk-large' })}
            >
              {t('browse')}
            </a>
          </CollectionCover>
          <CollectionDock of={cover} shelves={shelves} few={few} sorts={SORTS.map((key) => ({ key, label: t(`sort_${key}`) }))} sort={sort} onSort={(key) => put('sort', key === 'featured' ? null : key)} />
        </div>
      ) : (
        // nothing to show yet: the words say so, and lead on
        <Words title={title.replace(' — ', '\u00a0— ')} lead={lead || undefined} crumbs={crumbs} max={140}>
          <div className="lk-wall-soon">
            <p>
              <b>{t('emptyTitle')}</b> {t('emptyText')}
            </p>
            <ButtonLink to="/produktet" variant="primary">
              {ts('allProducts')}
            </ButtonLink>
          </div>
        </Words>
      )}

      {preview && (
        <div data-ground="gold" className="lk-wall-preview">
          <div className="lk-wrap">
            <span>
              <Eye aria-hidden /> {t('previewBanner')}
            </span>
            <Link to={`/admin/kolekcije/${collection.id}`}>{t('editInCms')}</Link>
          </div>
        </div>
      )}

      <section id="proizvodi" className="lk-wall-coll">
        {products.length > 0 && (
          <>
            <div className="lk-wrap lk-wall-bar">
              <p className="lk-wall-count" aria-live="polite">
                <span>{countLabel(t, lang, products.length)}</span>
              </p>
              <label className="lk-wall-sort">
                <span>{t('sortBy')}</span>
                <select value={sort} onChange={(e) => put('sort', e.target.value === 'featured' ? null : e.target.value)}>
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {t(`sort_${s}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden />
              </label>
            </div>
            {shelves.length === 0 ? (
              <div ref={box}>
                <h2 className="sr-only">{countLabel(t, lang, products.length)}</h2>
                <Wall large={few} className={few ? cn('lk-wall-few', [1, 2, 4].includes(list.length) && 'lk-wall-two') : undefined}>
                  {shown.map((p, i) => (
                    <Tile key={p.id} product={p} className={tileClass(p.images[0])} priority={i < (few ? 2 : 6)} large={few} />
                  ))}
                </Wall>
                {shown.length < list.length && (
                  <MoreButton
                    shown={shown.length}
                    of={list.length}
                    onMore={() => {
                      goOn();
                      setPaging({ sort, n: limit + PAGE });
                    }}
                  />
                )}
              </div>
            ) : (
              <Shelves shelves={shelves} open={open} onOpen={(key, on) => put('forma', (on ? [...open, key] : open.filter((k) => k !== key)).join(',') || null)} />
            )}
          </>
        )}
        {rest && (
          <div className="lk-wrap">
            <Fold title={w('readMore')} as="h2">
              <p>{rest}</p>
            </Fold>
          </div>
        )}
      </section>

      <OtherCollections current={collection.id} />
    </div>
  );
}

/* ================================================================== */
/* Other published collections (cross-navigation + not-found help)      */
/* ================================================================== */
function usePublishedCollections(exclude?: string) {
  const collections = useDb((s) => s.collections);
  const products = useDb((s) => s.products);
  return useMemo(
    () =>
      collections
        .filter((c) => c.published && c.id !== exclude)
        .map((c) => ({ c, items: collectionProducts(c, products, { publicOnly: true }) }))
        .filter((x) => x.items.length > 0),
    [collections, products, exclude],
  );
}

/** The other collections: their photos side by side to the edges, the names on them; on a computer on a corner cut out of them. */
function OtherCollections({ current }: { current?: string }) {
  const t = useDict(CT);
  const l = useL();
  const lang = useLang();
  const day = useDay();
  const list = usePublishedCollections(current);
  if (!list.length) return null;
  return (
    <section data-ground={day.ground} className={cn('lk-wall-others', day.tone)}>
      <div className="lk-wrap">
        <Title text={t('otherTitle')} />
      </div>
      <div className={cn(SWIPE, 'lk-wall-others-row')}>
        {list.map(({ c, items }) => {
          const src = c.image || items[0]?.images[0];
          const pair = frameFocus(src);
          return (
            <Link key={c.id} to={`/koleksioni/${c.slug}`}>
              <i>{src && <Img src={thumb(src)} alt="" style={pair ? focusStyle(src, { ratio: 0.8, fill: 0.9 }) : { objectPosition: at(src) }} className={pair ? undefined : 'absolute inset-0 h-full w-full object-cover'} />}</i>
              <span>
                <b>{l(c.title)}</b>
                <small>{countLabel(t, lang, items.length)}</small>
              </span>
              <ArrowRight aria-hidden />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** The point of a photo that stays in sight in a narrower frame. */
function at(src: string) {
  const { eye } = coverOf(src);
  return eye ? `${eye[0] * 100}% ${eye[1] * 100}%` : '50% 40%';
}

/* ================================================================== */
/* Unknown / unpublished slug                                           */
/* ================================================================== */
function NotFoundCollection({ current }: { current?: string }) {
  const saleTo = useSaleHref();
  const t = useDict(CT);
  const ts = useDict(site);
  return (
    <div className="lk-wall-page">
      <Words title={t('notFoundTitle')} lead={t('notFoundText')} max={130}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/produktet" variant="primary">
            {ts('allProducts')}
          </ButtonLink>
          {saleTo && (
            <ButtonLink to={saleTo} variant="outline">
              {ts('sale')}
            </ButtonLink>
          )}
        </div>
      </Words>
      <OtherCollections current={current} />
    </div>
  );
}
