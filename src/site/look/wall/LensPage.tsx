// /produktet/lente-me-recete: one large round window, and the lenses of the shop to hold in it. Press a name (or, with a
// mouse, go over it) and the street changes. The list has the order, the prices and the names of the CMS.
import { useRef, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { Link } from '@/lib/router-links';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { cn, scrollMotion } from '@/lib/utils';
import { Price } from '@/site/components/Price';
import { SortSelect, Toolbar } from '@/site/components/shop/Toolbar';
import { LensWindow } from '@/site/look/LensWindow';
import { Title } from '@/site/look/Title';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { PIECES } from '@/site/look/piecesTexts';
import { useDay } from '@/site/look/visit/useDay';
import { LensLook, LensPick } from './LensLooks';
import { Nothing, useFilterPanel } from './List';
import { OpeningDock } from './OpeningDock';
import { PhotoBand } from './PhotoBand';
import { Sentence } from './Sentence';
import { titleWidth } from './lensWords';
import { lyingPhoto } from './samePhoto';
import { shortNames } from './shortNames';
import { WALL } from './texts';
import type { ShopList } from './useShop';

/** How long the lab needs, as the product says it: "2–4 ditë pune". */
const readyIn = (p: Product) => p.specs.find((s) => /lead time|izrada|përgatit/i.test(`${s.label.en} ${s.label.me} ${s.label.sq}`))?.value;

export function LensPage({ list, category }: { list: ShopList; category: Category }) {
  const w = useDict(WALL);
  const ts = useDict(site);
  const tp = useDict(PIECES);
  const l = useL();
  const { panel, show, wish } = useFilterPanel(list);
  const { results, nActive } = list;
  const day = useDay();
  useGround('dark', { wide: 'light' });

  const [id, setId] = useState<string>();
  const at = results.find((p) => p.id === id) ?? results[0];
  // what has been looked at stays there, so that going back to it is immediate
  const seen = useRef<Product[]>([]);
  if (at && !seen.current.some((p) => p.id === at.id)) seen.current = [...seen.current, at];

  const opening = useRef<HTMLDivElement>(null);
  const name = l(category.name);
  const short = shortNames(
    results.map((p) => l(p.name)),
    name,
  );

  return (
    <div className="lk-wall-page">
      <section data-ground={day.ground} className={cn('lk-ground lk-wall-lens', day.tone)}>
        <div className="lk-wrap lk-wall-lens-in">
          <div className="lk-wall-lens-words" style={{ '--em': titleWidth(name) } as CSSProperties}>
            <Title as="h1" text={name} />
            {l(category.tagline) && <p className="lk-lead">{l(category.tagline)}</p>}
          </div>
          {at && (
            <div ref={opening} className="lk-wall-lens-show">
              <div className="lk-wall-lens-window">
                <LensWindow size="100%">
                  <div className="absolute inset-0">
                    {seen.current.map((p) => (
                      <div key={p.id} data-on={p.id === at.id || undefined} aria-hidden={p.id !== at.id} className="lk-wall-lens-look">
                        <LensLook product={p} />
                      </div>
                    ))}
                  </div>
                </LensWindow>
                <span className="lk-wall-lens-ill">{tp('illustration')}</span>
              </div>
              <div role="group" aria-label={w('lensList')} className="lk-wall-lens-picks no-scrollbar">
                {results.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={p.id === at.id}
                    aria-label={l(p.name)}
                    onClick={(e) => {
                      setId(p.id);
                      // the next one comes into reach
                      const row = e.currentTarget.parentElement!;
                      row.scrollTo({ left: e.currentTarget.offsetLeft - (row.clientWidth - e.currentTarget.offsetWidth) / 2, behavior: scrollMotion() });
                    }}
                  >
                    <span>
                      <LensPick product={p} />
                    </span>
                    {short[i]}
                  </button>
                ))}
              </div>
              <div className="lk-wall-lens-now" aria-live="polite">
                <h2>{l(at.name)}</h2>
                <p>{l(at.short)}</p>
                <div>
                  <Price product={at} size="lg" />
                  <ButtonLink to={`/produkt/${at.slug}`} variant="primary" className="lk-large">
                    {w('chooseLens')}
                  </ButtonLink>
                </div>
              </div>
            </div>
          )}
          <div className="lk-wall-lens-list" id="lista">
            {nActive > 0 && <Sentence as="h2" list={list} onMore={show} />}
            <Toolbar count={results.length} active={nActive} onFilters={show}>
              <SortSelect value={list.sort} onChange={list.setSort} sorts={list.sorts} />
            </Toolbar>
            {at ? (
              <ul>
                {results.map((p) => {
                  const days = readyIn(p);
                  return (
                    <li key={p.id} data-on={p.id === at.id || undefined}>
                      <Link to={`/produkt/${p.slug}`} data-photo={p.slug} onPointerEnter={(e) => e.pointerType === 'mouse' && setId(p.id)} onFocus={() => setId(p.id)} className="lk-wall-lens-row">
                        <span>
                          <b>{l(p.name)}</b>
                          {days && <i>{l(days)}</i>}
                        </span>
                        <Price product={p} size="sm" showUnit={false} />
                        <ArrowRight aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Nothing dark={!day.day} list={list} className="px-0!" />
            )}
          </div>
          <Crumbs ground={day.day ? 'light' : 'dark'} items={[{ label: ts('nav_products'), to: '/produktet' }, { label: name }]} />
        </div>
      </section>
      <PhotoBand src={category.image} wide={lyingPhoto(category.image)} text={l(category.description)} at={[0.7, 0.46]} className="lk-wall-photo-lens" />
      <OpeningDock of={opening} first={at && { label: w('chooseLens'), aria: `${w('chooseLens')}: ${l(at.name)}`, to: `/produkt/${at.slug}` }} then={wish} />
      {panel}
    </div>
  );
}
