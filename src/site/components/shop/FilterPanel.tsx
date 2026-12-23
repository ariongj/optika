import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { Category } from '@/lib/types';
import { useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { cn } from '@/lib/utils';
import { WALL } from '@/site/look/wall/texts';
import { LENS_SWATCH } from '@/site/look/wall/lensColours';
import { T } from './dict';
import { PriceRange } from './PriceRange';
import { AVAILS, FAMILY_SWATCH, type FacetData, type Filters } from './filters';

function toggle<V>(list: V[], v: V) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="lk-wall-facet">
    <h3>{title}</h3>
    {children}
  </section>
);

/** One of several that can be combined: a line with a box. */
function CheckRow({ checked, onChange, label, count }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; count: number }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} disabled={count === 0 && !checked} onClick={() => onChange(!checked)} className="lk-wall-check">
      <i aria-hidden>{checked && <Check strokeWidth={3.4} />}</i>
      <span>{label}</span>
      <b>{count}</b>
    </button>
  );
}

/** A round choice with its number, and with a dot of its colour. */
function Chip({ on, onClick, children, count, dot }: { on: boolean; onClick: () => void; children: ReactNode; count: number; dot?: string }) {
  return (
    <button type="button" aria-pressed={on} disabled={count === 0 && !on} onClick={onClick} className={cn('lk-chip', dot && 'pl-2.5!')}>
      {dot && <i className="lk-wall-dot" style={{ background: dot }} />}
      {children}
      <b>{count}</b>
    </button>
  );
}

export interface FilterPanelProps {
  filters: Filters;
  setFilters: (f: Filters) => void;
  sale: boolean;
  setSale: (v: boolean) => void;
  facets: FacetData;
  categories: Category[];
  /** Category facet is only offered on the all-products view */
  showCategories: boolean;
}

/** Shape label: dictionary for the known shapes, the product's own spec value otherwise. */
export function useShapeLabel() {
  const t = useDict(T);
  const l = useL();
  return (id: string, fallback?: Parameters<typeof l>[0]) => {
    const key = `shape_${id}` as Parameters<typeof t>[0];
    const v = t(key);
    return v === key ? l(fallback) || id : v;
  };
}

export function FilterPanel({ filters, setFilters, sale, setSale, facets, categories, showCategories }: FilterPanelProps) {
  const t = useDict(T);
  const w = useDict(WALL);
  const tc = useDict(common);
  const l = useL();
  const shapeLabel = useShapeLabel();
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });
  const catById = new Map(categories.map((c) => [c.id, c]));
  const whoName = (x: string) => {
    const s = w(`who_${x}` as 'who_femra');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  return (
    <div className="lk-wall-facets">
      {showCategories && (
        <Section title={t('category')}>
          {facets.cats.map(({ id, count }) => {
            const c = catById.get(id);
            return c && <CheckRow key={id} checked={filters.cats.includes(id)} onChange={() => set({ cats: toggle(filters.cats, id) })} label={l(c.name)} count={count} />;
          })}
        </Section>
      )}

      {facets.who.length > 0 && (
        <Section title={w('who')}>
          <div className="lk-wall-chips">
            {facets.who.map(({ id, count }) => (
              <Chip key={id} on={filters.who.includes(id)} onClick={() => set({ who: toggle(filters.who, id) })} count={count}>
                {whoName(id)}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.shapes.length > 1 && (
        <Section title={t('shape')}>
          <div className="lk-wall-chips">
            {facets.shapes.map(({ id, label, count }) => (
              <Chip key={id} on={filters.shapes.includes(id)} onClick={() => set({ shapes: toggle(filters.shapes, id) })} count={count}>
                {shapeLabel(id, label)}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.priced && (
        <Section title={t('price')}>
          <PriceRange bounds={facets.bounds} value={filters.price} onChange={(price) => set({ price })} prices={facets.prices} />
          <p className="lk-wall-hint">{t('priceNote')}</p>
          {(facets.anySale || sale) && <CheckRow checked={sale} onChange={setSale} label={t('onSale')} count={facets.sale} />}
        </Section>
      )}

      {!facets.priced && sale && (
        <Section title={t('offer')}>
          <CheckRow checked={sale} onChange={setSale} label={t('onSale')} count={facets.sale} />
        </Section>
      )}

      {facets.lens.length > 1 && (
        <Section title={w('lensColour')}>
          <div className="lk-wall-chips">
            {facets.lens.map(({ id, count }) => (
              <Chip key={id} on={filters.lens.includes(id)} onClick={() => set({ lens: toggle(filters.lens, id) })} count={count} dot={LENS_SWATCH[id]}>
                {w(`lensName_${id}`)}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.colors.length > 1 && (
        <Section title={t('colour')}>
          <div className="lk-wall-chips">
            {facets.colors.map(({ id, count }) => (
              <Chip key={id} on={filters.colors.includes(id)} onClick={() => set({ colors: toggle(filters.colors, id) })} count={count} dot={FAMILY_SWATCH[id]}>
                {t(`c_${id}`)}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.feats.length > 0 && (
        <Section title={t('features')}>
          {facets.feats.map(({ id, count }) => (
            <CheckRow key={id} checked={filters.feats.includes(id)} onChange={() => set({ feats: toggle(filters.feats, id) })} label={t(`feat_${id}`)} count={count} />
          ))}
        </Section>
      )}

      {facets.badges.length > 0 && (
        <Section title={t('badges')}>
          <div className="lk-wall-chips">
            {facets.badges.map(({ id, count }) => (
              <Chip key={id} on={filters.badges.includes(id)} onClick={() => set({ badges: toggle(filters.badges, id) })} count={count}>
                {tc(`badge_${id}`)}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      <Section title={t('availability')}>
        {/* "on request" only where such products exist (smart glasses) */}
        {AVAILS.filter((a) => a !== 'request' || facets.avail.request > 0 || filters.avail.includes(a)).map((a) => (
          <CheckRow key={a} checked={filters.avail.includes(a)} onChange={() => set({ avail: toggle(filters.avail, a) })} label={t(a === 'stock' ? 'inStock' : a === 'request' ? 'onRequestAvail' : 'toOrder')} count={facets.avail[a]} />
        ))}
      </Section>
    </div>
  );
}
