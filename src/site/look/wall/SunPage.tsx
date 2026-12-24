// /produktet/syze-dielli: look through it. A road, on the left as it is, on the right through the lens that is chosen below;
// one press more and the wall shows the sunglasses with that lens. On a computer the road is a panorama by day, from edge to
// edge, and the name of the page stands on a corner cut out of it. The picture shows a colour and nothing else: nothing is
// said about UV or polarisation, and it carries the word "Ilustrim".
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Category } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { cn, scrollToSection } from '@/lib/utils';
import type { LensFamily } from '@/site/components/shop/filters';
import { LensScene } from '@/site/look/LensScene';
import { SplitView } from '@/site/look/SplitView';
import { Title } from '@/site/look/Title';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { PIECES } from '@/site/look/piecesTexts';
import { useDay } from '@/site/look/visit/useDay';
import { ListHead, ProductWall, useFilterPanel } from './List';
import { OpeningDock } from './OpeningDock';
import { PhotoBand } from './PhotoBand';
import { SunCollection } from './SunCollection';
import { firstSentence, useFacts } from './facts';
import { LENS_LOOK, LENS_SWATCH } from './lensColours';
import { titleWidth } from './lensWords';
import { lyingPhoto } from './samePhoto';
import { WALL } from './texts';
import type { ShopList } from './useShop';

export function SunPage({ list, category }: { list: ShopList; category: Category }) {
  const w = useDict(WALL);
  const ts = useDict(site);
  const tp = useDict(PIECES);
  const l = useL();
  const facts = useFacts(list);
  const { panel, show, wish } = useFilterPanel(list);
  const { facets, filters, setFilters } = list;
  const day = useDay();
  useGround('dark', { wide: 'light' });
  // the road ahead and the hills; on a computer the picture ends above the dashboard, which is black
  const road: [number, number] = day.day ? [0.5, 0.255] : [0.5, 0.46];

  const families = facets.lens;
  const [look, setLook] = useState<LensFamily>(() => filters.lens[0] ?? (families.find((f) => f.id === 'brown') ?? families[0]).id);
  // a lens chosen in the filters or in the address is the one to look through
  const wanted = filters.lens.length === 1 ? filters.lens[0] : null;
  const [was, setWas] = useState(wanted);
  if (was !== wanted) {
    setWas(wanted);
    if (wanted) setLook(wanted);
  }
  const count = families.find((f) => f.id === look)?.count ?? 0;
  const showThem = () => {
    setFilters({ ...filters, lens: [look] });
    const at = document.getElementById('lista');
    if (at) scrollToSection(at);
  };

  const opening = useRef<HTMLElement>(null);
  const label = w('showLens', { n: count, lens: w(`lens_${look}`) });

  const name = l(category.name);
  const [first, rest] = firstSentence(l(category.description));
  const bands = useMemo(() => [{ after: 12, band: <PhotoBand src={category.image} wide={lyingPhoto(category.image)} text={first} /> }], [category.image, first]);
  return (
    <div className="lk-wall-page">
      <section ref={opening} data-ground={day.ground} className={cn('lk-ground lk-wall-sun', day.tone)}>
        <SplitView
          arrive
          start={day.day ? 58 : 50}
          className="lk-wall-sun-view"
          names={[w('without'), w('with')]}
          left={<LensScene scene="drive" look={road} eager />}
          right={<LensScene scene="drive" look={road} tint={LENS_LOOK[look]} decor eager />}
        >
          <div className="lk-wall-sun-shade" />
        </SplitView>
        <div className="lk-wrap lk-wall-sun-foot">
          <div className="lk-wall-sun-words" style={{ '--em': titleWidth(name) } as CSSProperties}>
            <Title as="h1" text={name} />
            {l(category.tagline) && <p className="lk-lead">{l(category.tagline)}</p>}
          </div>
          <div className="lk-wall-sun-side">
            <p className="lk-wall-sun-now">
              <b>{w(`lensName_${look}`)}</b> <i>{count}</i>
              <span>{tp('illustration')}</span>
            </p>
            <div role="group" aria-label={w('lensRow')} className="lk-wall-sun-row no-scrollbar">
              {families.map((f) => (
                <button key={f.id} type="button" aria-pressed={look === f.id} aria-label={`${w(`lensName_${f.id}`)}, ${f.count}`} onClick={() => setLook(f.id)} style={{ '--lens': LENS_SWATCH[f.id] } as CSSProperties}>
                  <span aria-hidden className="lk-wall-glass" />
                  <span aria-hidden className="lk-wall-sun-name">
                    {w(`lensName_${f.id}`)}
                    <i>{f.count}</i>
                  </span>
                </button>
              ))}
            </div>
            <Button variant="primary" className="lk-large" onClick={showThem} disabled={!count}>
              {label}
            </Button>
          </div>
          <Crumbs ground={day.day ? 'light' : 'dark'} items={[{ label: ts('nav_products'), to: '/produktet' }, { label: name }]} />
        </div>
      </section>
      <ListHead list={list} onFilters={show} facts={facts} />
      <ProductWall list={list} onFilters={show} eager={0} bands={bands} />
      <SunCollection text={rest} products={list.scope} />
      <OpeningDock of={opening} first={count > 0 && { label, onClick: showThem }} then={wish} />
      {panel}
    </div>
  );
}
