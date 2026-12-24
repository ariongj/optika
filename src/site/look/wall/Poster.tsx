// /produktet/syze-optike: "Syze" in the left lens, "optike" in the right one, out of focus for a moment and then sharp, as
// if you had just put them on. Below it every shape as a pair of its own, on one line.
import { useRef, type CSSProperties } from 'react';
import type { Category } from '@/lib/types';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { asset } from '@/lib/paths';
import { cn, scrollToSection, thumb } from '@/lib/utils';
import { Img } from '@/components/ui/misc';
import { useShapeLabel } from '@/site/components/shop/FilterPanel';
import { focusStyle } from '@/site/look/frameFocus';
import { useGround } from '@/site/look/ground';
import { Arrows, SWIPE, useRow } from '@/site/look/moving';
import { Crumbs } from '@/site/look/openings';
import { Title } from '@/site/look/Title';
import { POSTER, posterWords } from './lensWords';
import { bestOfShape, byPopularity } from './shapes';
import { WALL } from './texts';
import { useSlidUnder } from './useSlidUnder';
import type { ShopList } from './useShop';

export function Poster({ category, facts }: { category: Category; facts: string }) {
  const ts = useDict(site);
  const l = useL();
  useGround('light');
  const top = useRef<HTMLElement>(null);
  const slid = useSlidUnder(top);
  const src = asset(POSTER.src);
  const name = l(category.name);
  const fit = posterWords(name);
  const word = (i: number, at: [number, number]) => (
    <span className="lk-wall-poster-word" data-soft={fit!.words[i]} style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }}>
      <span>{fit!.words[i]}</span>
    </span>
  );
  return (
    <section data-ground="white" data-words={fit ? 'in' : 'under'} data-slid={slid || undefined} className="lk-ground lk-wall-poster">
      <i ref={top} aria-hidden className="lk-wall-poster-top" />
      <div className="lk-wall-poster-photo">
        <img src={src} srcSet={`${thumb(src)} 640w, ${src} 1536w`} sizes="(min-width: 1024px) 100vw, 130vw" alt="" fetchPriority="high" decoding="async" />
        {fit && (
          <h1 className="lk-title" style={{ '--em': fit.em } as CSSProperties}>
            {word(0, POSTER.left)} {word(1, POSTER.right)}
          </h1>
        )}
      </div>
      <div className="lk-wrap lk-wall-poster-foot">
        {!fit && <Title as="h1" text={name} max={130} />}
        <p className="lk-lead">{l(category.tagline)}</p>
        <p>{facts}</p>
        <Crumbs items={[{ label: ts('nav_products'), to: '/produktet' }, { label: name }]} />
      </div>
    </section>
  );
}

/** Every shape as a real pair, all of them on one line; a press filters the wall below. `to`: where that begins. */
export function ShapeRow({ list, to }: { list: ShopList; to: string }) {
  const w = useDict(WALL);
  const shapeName = useShapeLabel();
  const { ref, by } = useRow();
  const { facets, filters, setFilters, scope } = list;
  const popular = [...scope].sort(byPopularity);
  // the most frequent shape first, whatever is chosen just now
  const count = (id: string) => facets.shapes.find((s) => s.id === id)?.count ?? 0;
  const shapes = facets.shapes.map((s) => ({ ...s, all: list.shapeTotal(s.id), src: bestOfShape(popular, s.id)?.images[0] })).sort((a, b) => b.all - a.all);
  if (shapes.length < 2) return null;
  return (
    <section className="lk-wall-lineup">
      <div className="lk-wrap lk-wall-lineup-head">
        <Title as="h2" text={w('chooseShape')} />
        <Arrows by={by} />
      </div>
      <div ref={ref} className={cn(SWIPE, 'lk-wall-lineup-row')}>
        {shapes.map((s) => {
          const on = filters.shapes.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setFilters({ ...filters, shapes: on ? [] : [s.id] });
                const at = document.getElementById(to);
                if (at && !on) scrollToSection(at);
              }}
            >
              <span className="lk-wall-lineup-photo">{s.src && <Img src={thumb(s.src)} srcSet={`${thumb(s.src)} 640w, ${s.src} 1536w`} sizes="(min-width: 1024px) 26vw, 64vw" alt="" style={focusStyle(s.src, { ratio: 1.5, fill: 0.86 })} />}</span>
              <span className="lk-wall-lineup-name">
                {shapeName(s.id, s.label)} <i>{count(s.id)}</i>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
