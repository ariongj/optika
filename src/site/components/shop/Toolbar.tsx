import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDict, useLang } from '@/i18n';
import { cn } from '@/lib/utils';
import { WALL } from '@/site/look/wall/texts';
import { T, countLabel } from './dict';
import type { SortKey } from './filters';

const SORT_LABEL = { popular: 'sort_popular', new: 'sort_new', priceAsc: 'sort_priceAsc', priceDesc: 'sort_priceDesc', name: 'sort_name' } as const;

/** The order of the list: the browser's own list behind a word. */
export function SortSelect({ value, onChange, sorts, className }: { value: SortKey; onChange: (v: SortKey) => void; sorts: SortKey[]; className?: string }) {
  const t = useDict(T);
  const w = useDict(WALL);
  return (
    <label className={cn('lk-wall-sort', className)}>
      <span>{t('sortBy')}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as SortKey)}>
        {sorts.map((s) => (
          <option key={s} value={s}>
            {s === 'mixed' ? w('sort_mixed') : t(SORT_LABEL[s])}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden />
    </label>
  );
}

/** Large or small tiles on wide screens: four or six across. */
export function DensityToggle({ value, onChange }: { value: 4 | 6; onChange: (v: 4 | 6) => void }) {
  const t = useDict(T);
  const w = useDict(WALL);
  return (
    <div className="lk-wall-density" role="group" aria-label={t('view')}>
      {([4, 6] as const).map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-pressed={value === n} title={w('across', { n })} aria-label={w('across', { n })}>
          {n}
        </button>
      ))}
    </div>
  );
}

/** One line above the wall: how many there are, every filter, the order, the size of the tiles. It stays under the header on computers. */
export function Toolbar({ count, active, onFilters, children, className }: { count: number; active: number; onFilters: () => void; children?: ReactNode; className?: string }) {
  const t = useDict(T);
  const lang = useLang();
  return (
    <div className={cn('lk-wall-bar', className)}>
      <p aria-live="polite">
        <span>{countLabel(t, lang, count)}</span>
      </p>
      <button type="button" onClick={onFilters} aria-haspopup="dialog">
        {t('filters')}
        {active > 0 && <b> · {active}</b>}
      </button>
      {children}
    </div>
  );
}
