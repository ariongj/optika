// /produktet/syze-dielli: look through it. A road, on the left as it is, on the right through the lens that is chosen below;
// one press more and the wall shows the sunglasses with that lens. The picture shows a colour and nothing else: nothing is
// said about UV or polarisation, and it carries the word "Ilustrim".
import { useRef, useState, type CSSProperties } from 'react';
import type { Category } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { asset } from '@/lib/paths';
import { scrollToSection } from '@/lib/utils';
import type { LensFamily } from '@/site/components/shop/filters';
import { LensScene, TINTS } from '@/site/look/LensScene';
import { SplitView } from '@/site/look/SplitView';
import { Title } from '@/site/look/Title';
import { useDock } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { PIECES } from '@/site/look/piecesTexts';
import { ListHead, ProductWall, useFilterPanel } from './List';
import { PhotoBand } from './PhotoBand';
import { firstSentence, useFacts } from './facts';
import { WALL } from './texts';
import { useOpeningSeen } from './useOpeningSeen';
import type { ShopList } from './useShop';

export function SunPage({ list, category }: { list: ShopList; category: Category }) {
  const w = useDict(WALL);
  const ts = useDict(site);
  const tp = useDict(PIECES);
  const l = useL();
  const facts = useFacts(list);
  const { panel, show, wish } = useFilterPanel(list);
  const { facets, filters, setFilters } = list;
  useGround('dark');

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
  const seen = useOpeningSeen(opening);
  const label = w('showLens', { n: count, lens: w(`lens_${look}`) });
  useDock(seen && count > 0 ? { label, onClick: showThem } : wish);

  const name = l(category.name);
  const [first, rest] = firstSentence(l(category.description));
  return (
    <div className="lk-wall-page">
      <section ref={opening} data-ground="dark" className="lk-ground lk-wall-sun on-dark">
        <SplitView
          arrive
          className="lk-wall-sun-view"
          names={[w('without'), w('with')]}
          left={<LensScene scene="drive" look={[0.5, 0.46]} eager />}
          right={<LensScene scene="drive" look={[0.5, 0.46]} tint={look} decor eager />}
        >
          <div className="lk-wall-sun-shade" />
        </SplitView>
        <div className="lk-wrap lk-wall-sun-foot">
          <div className="lk-wall-sun-words">
            <Title as="h1" text={name} max={150} />
            {l(category.tagline) && <p className="lk-lead">{l(category.tagline)}</p>}
          </div>
          <div className="lk-wall-sun-side">
            <p className="lk-wall-sun-now">
              <b>{w(`lensName_${look}`)}</b> <i>{count}</i>
              <span>{tp('illustration')}</span>
            </p>
            <div role="group" aria-label={w('lensRow')} className="lk-wall-sun-row">
              {families.map((f) => (
                <button key={f.id} type="button" aria-pressed={look === f.id} aria-label={`${w(`lensName_${f.id}`)}, ${f.count}`} onClick={() => setLook(f.id)} style={{ '--lens': TINTS[f.id] } as CSSProperties}>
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
          <Crumbs ground="dark" items={[{ label: ts('nav_products'), to: '/produktet' }, { label: name }]} />
        </div>
      </section>
      <ListHead list={list} onFilters={show} facts={facts} />
      <ProductWall
        list={list}
        onFilters={show}
        eager={0}
        bands={[{ after: 12, band: <PhotoBand src={category.image} text={first} at={[0.5, 0.4]} atPhone={[0.5, 0.36]} /> }]}
      />
      <PhotoBand src={asset('/images/cat/sport.webp')} text={rest} at={[0.5, 0.48]} atPhone={[0.5, 0.4]} turned className="lk-wall-photo-last" />
      {panel}
    </div>
  );
}
