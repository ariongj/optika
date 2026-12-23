// The products of a collection as shelves, one for each shape: the pairs stand on one black line and slide sideways. The
// order on a shelf is the collection's own. "Show all" opens a shelf in its place (?forma=, so that going back finds it open).
import { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { L10n, Product } from '@/lib/types';
import { useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { cn, scrollMotion } from '@/lib/utils';
import { shapeOf } from '@/site/components/shop/filters';
import { Tile } from '@/site/look/Tile';
import { WALL } from './texts';

/** So many stand on a closed shelf. */
const ON_SHELF = 10;
/** A shape with fewer pairs has no shelf of its own. */
const LEAST = 3;

export interface ShelfOf {
  key: string;
  /** Without one: everything that has no shape or is alone in its shape */
  label?: L10n;
  products: Product[];
}

/** The largest shelf first; the rest ("others") last. */
export function shelvesOf(products: Product[]): ShelfOf[] {
  const by = new Map<string, ShelfOf>();
  for (const p of products) {
    const s = shapeOf(p);
    const key = s?.key ?? '';
    const at = by.get(key);
    if (at) at.products.push(p);
    else by.set(key, { key, label: s?.label, products: [p] });
  }
  const own = [...by.values()].filter((s) => s.label && s.products.length >= LEAST).sort((a, b) => b.products.length - a.products.length);
  const rest = products.filter((p) => !own.some((s) => s.key === (shapeOf(p)?.key ?? '')));
  return rest.length ? [...own, { key: 'te-tjera', products: rest }] : own;
}

export function Shelves({ products, open, onOpen }: { products: Product[]; open: string[]; onOpen: (key: string) => void }) {
  const shelves = useMemo(() => shelvesOf(products), [products]);
  return (
    <div className="lk-wall-shelves">
      {shelves.map((s, i) => (
        <OneShelf key={s.key} shelf={s} first={i === 0} open={open.includes(s.key)} onOpen={() => onOpen(s.key)} />
      ))}
    </div>
  );
}

function OneShelf({ shelf, first, open, onOpen }: { shelf: ShelfOf; first: boolean; open: boolean; onOpen: () => void }) {
  const w = useDict(WALL);
  const tc = useDict(common);
  const l = useL();
  const row = useRef<HTMLDivElement>(null);
  const { products } = shelf;
  const name = shelf.label ? l(shelf.label) : w('others');
  const by = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: scrollMotion() });
  const more = products.length - ON_SHELF;
  const shown = open || more <= 2 ? products : products.slice(0, ON_SHELF);
  return (
    <section aria-label={`${name}, ${products.length}`} data-open={open || undefined} className="lk-wall-board">
      <header className="lk-wrap">
        <h2>
          {name} <span>{products.length}</span>
        </h2>
        {!open && shown.length > 4 && (
          <div>
            <button type="button" onClick={() => by(-1)} aria-label={`${name}: ${tc('prev')}`}>
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" onClick={() => by(1)} aria-label={`${name}: ${tc('next')}`}>
              <ChevronRight aria-hidden />
            </button>
          </div>
        )}
      </header>
      <div ref={row} className={cn('lk-wall-stand no-scrollbar', !open && 'lk-wall-slide')}>
        {shown.map((p, i) => (
          <Tile key={p.id} product={p} priority={first && i < 3} sizes="(min-width: 1024px) 26vw, 62vw" />
        ))}
        {shown.length < products.length && (
          <button type="button" onClick={onOpen} className="lk-wall-rest">
            <b>+{products.length - shown.length}</b>
            <span>{w('showAll')}</span>
          </button>
        )}
      </div>
    </section>
  );
}
