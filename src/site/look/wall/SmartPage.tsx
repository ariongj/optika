// /produktet/syze-inteligjente: the lit shelf. The pairs stand side by side on one thin line of light; the one in the middle
// is lit, the others wait in the dark. A row that is swiped (or moved with the arrows and the keyboard), no 3D here: that is
// /syze-inteligjente, one large line below. The pictures are our own renders and say so.
// On a computer the shelf is a lit shop window in a light room: the name of the page above it, and below it, by day, every pair
// on the wall (so that order and filters show what they do), the photo of the category and what there is to know.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { Link } from '@/lib/router-links';
import { useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { site } from '@/i18n/site';
import { cn, scrollMotion, thumb } from '@/lib/utils';
import { Price } from '@/site/components/Price';
import { SortSelect, Toolbar } from '@/site/components/shop/Toolbar';
import { T } from '@/site/components/shop/dict';
import { BOOK_SMART, SMART_PATH } from '@/site/components/smart/data';
import { isRender } from '@/site/components/smart/render';
import { Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { focusStyle } from '@/site/look/frameFocus';
import { useGround, useWide } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { daySrc } from '@/site/look/photos';
import { Nothing, ProductWall, useFilterPanel } from './List';
import { OpeningDock } from './OpeningDock';
import { Sentence } from './Sentence';
import { titleWidth } from './lensWords';
import { WALL } from './texts';
import type { ShopList } from './useShop';

/** Our renders exist on a dark ground too; a photo from the CMS stands there as it is. */
const onDark = (src: string) => (/\/images\/smart\/[\w-]+\.webp$/.test(src) && !/-dark\.webp$/.test(src) ? src.replace(/\.webp$/, '-dark.webp') : src);

export function SmartPage({ list, category }: { list: ShopList; category: Category }) {
  const t = useDict(T);
  const w = useDict(WALL);
  const ts = useDict(site);
  const l = useL();
  const { panel, show, wish } = useFilterPanel(list);
  const { results, nActive } = list;
  const opening = useRef<HTMLDivElement>(null);
  const day = useWide();
  const ground = day ? 'white' : 'dark';
  useGround('dark', { wide: 'light' });
  const name = l(category.name);
  const photo = category.image && daySrc(category.image, day);

  return (
    <div className="lk-wall-page">
      <section data-ground={ground} className={cn('lk-ground lk-wall-shelf', !day && 'on-dark')}>
        <div ref={opening} className="lk-wall-shelf-in" data-empty={results.length ? undefined : ''}>
          <div className="lk-wrap lk-wall-shelf-words" style={{ '--em': titleWidth(name) } as CSSProperties}>
            <Title as="h1" text={name} max={140} />
            {l(category.tagline) && <p className="lk-lead">{l(category.tagline)}</p>}
          </div>
          {results.length > 0 && (
            <div data-ground="dark" className="lk-wall-shelf-stage on-dark">
              <Shelf key={results.map((p) => p.id).join()} products={results} label={w('shelf')} />
            </div>
          )}
        </div>
        {day ? (
          <div id="lista" className="lk-wall-shelf-all">
            {nActive > 0 ? (
              <div className="lk-wrap lk-wall-from">
                <Sentence as="h2" list={list} onMore={show} />
              </div>
            ) : (
              <h2 className="sr-only">{ts('nav_products')}</h2>
            )}
            <ProductWall list={list} onFilters={show} eager={0} density={false} />
          </div>
        ) : (
          <div className="lk-wrap" id="lista">
            {nActive > 0 && <Sentence as="h2" list={list} onMore={show} className="pt-6" />}
            <Toolbar count={results.length} active={nActive} onFilters={show}>
              <SortSelect value={list.sort} onChange={list.setSort} sorts={list.sorts} />
            </Toolbar>
            {results.length === 0 && <Nothing dark list={list} className="px-0!" />}
          </div>
        )}
        {/* the photo of the category, as large as the window, and what there is to know and to do beside it */}
        <div className="lk-wall-shelf-more" data-photo={photo ? '' : undefined}>
          {photo && (
            <div className="lk-wall-shelf-large" data-render={photo !== category.image ? '' : undefined}>
              <Img src={photo} srcSet={thumb(photo) !== photo ? `${thumb(photo)} 640w, ${photo} 1536w` : undefined} sizes="(min-width: 1024px) 56vw, 100vw" alt="" />
            </div>
          )}
          <div className="lk-wall-shelf-side">
            {l(category.description) && <p className="lk-wall-shelf-text">{l(category.description)}</p>}
            <Rows size="l">
              <Row title={t('smartGuide')} to={SMART_PATH} />
              <Row title={t('smartBook')} note={t('smartTry')} to={BOOK_SMART} className="lk-large" />
            </Rows>
          </div>
        </div>
        <div className="lk-wrap">
          <p className="lk-wall-shelf-note">{t('smartNote')}</p>
          <Crumbs ground={day ? 'light' : 'dark'} items={[{ label: ts('nav_products'), to: '/produktet' }, { label: name }]} />
        </div>
      </section>
      <OpeningDock of={opening} first={results.length > 0 && { label: t('smartBook'), to: BOOK_SMART }} then={wish} />
      {panel}
    </div>
  );
}

function Shelf({ products, label }: { products: Product[]; label: string }) {
  const tc = useDict(common);
  const l = useL();
  const row = useRef<HTMLUListElement>(null);
  const [lit, setLit] = useState(0);
  const go = (i: number, smooth = true) => {
    const box = row.current;
    const el = box?.children[i] as HTMLElement | undefined;
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: smooth ? scrollMotion() : 'instant' });
  };

  // on a computer the second pair stands in the middle, so that the shelf is full from the start
  useLayoutEffect(() => {
    if (products.length > 2 && matchMedia('(min-width: 1024px)').matches) {
      go(1, false);
      setLit(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, at the start
  }, []);

  // whoever crosses the middle of the shelf has the light
  useEffect(() => {
    const box = row.current;
    if (!box || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        const now = entries.filter((e) => e.isIntersecting).pop();
        if (now) setLit([...box.children].indexOf(now.target));
      },
      { root: box, rootMargin: '0px -49.9% 0px -49.9%' },
    );
    for (const el of box.children) io.observe(el);
    return () => io.disconnect();
  }, [products]);

  return (
    <div className="lk-wall-shelf-row" role="group" aria-label={label}>
      <ul ref={row} className="no-scrollbar">
        {products.map((p, i) => {
          const src = p.images[0] ? onDark(p.images[0]) : '';
          return (
            <li key={p.id} data-lit={i === lit || undefined}>
              <Link to={`/produkt/${p.slug}`} data-photo={p.slug} onFocus={(e) => e.currentTarget.matches(':focus-visible') && go(i)}>
                <span className="lk-wall-shelf-photo">
                  <span className="lk-wall-shelf-cut">
                    {src && <Img src={src} srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1536w` : undefined} sizes="(min-width: 1024px) 46vw, 96vw" eager={i < 3} alt="" style={focusStyle(src, { ratio: 1.3, fill: 0.84 })} />}
                  </span>
                </span>
                <span className="lk-wall-shelf-name">
                  <b>{l(p.name)}</b>
                  <Price product={p} size="md" />
                  {isRender(src) && <small>{tc('render3d')}</small>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="lk-wall-shelf-go">
        <button type="button" onClick={() => go(lit - 1)} disabled={lit === 0} aria-label={tc('prev')}>
          <ChevronLeft aria-hidden />
        </button>
        <span aria-hidden className="lk-wall-shelf-at">
          {lit + 1} / {products.length}
        </span>
        <button type="button" onClick={() => go(lit + 1)} disabled={lit === products.length - 1} aria-label={tc('next')}>
          <ChevronRight aria-hidden />
        </button>
      </div>
    </div>
  );
}
