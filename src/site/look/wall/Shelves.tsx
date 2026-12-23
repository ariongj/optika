// The products of a collection as shelves, one for each shape: the pairs stand on one black line and slide sideways. The
// order on a shelf is the collection's own. "Show all" opens a shelf in its place (?forma=, so that going back finds it
// open), 24 at a time; "close" puts it back into one row.
import { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { L10n, Product } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { cn, scrollMotion, scrollToSection } from '@/lib/utils';
import { shapeOf } from '@/site/components/shop/filters';
import { useHistoryState } from '@/site/components/utility/useHistoryState';
import { Tile } from '@/site/look/Tile';
import { MoreButton } from './MoreButton';
import { tileClass } from './studio';
import { WALL } from './texts';
import { useGoOn } from './useGoOn';
import { PAGE } from './useShop';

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

/** To the heading of a shelf, with the page and with the keyboard. */
export function goToShelf(key: string) {
  const at = document.getElementById(`rafti-${key}`);
  if (!at) return;
  scrollToSection(at);
  at.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}

export function Shelves({ shelves, open, onOpen }: { shelves: ShelfOf[]; open: string[]; onOpen: (key: string, open: boolean) => void }) {
  return (
    <div className="lk-wall-shelves">
      {shelves.map((s, i) => (
        <OneShelf key={s.key} shelf={s} first={i === 0} open={open.includes(s.key)} onOpen={(v) => onOpen(s.key, v)} />
      ))}
    </div>
  );
}

function OneShelf({ shelf, first, open, onOpen }: { shelf: ShelfOf; first: boolean; open: boolean; onOpen: (open: boolean) => void }) {
  const w = useDict(WALL);
  const tc = useDict(common);
  const l = useL();
  const row = useRef<HTMLDivElement>(null);
  const { products } = shelf;
  const name = shelf.label ? l(shelf.label) : w('others');
  const by = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: scrollMotion() });
  const more = products.length - ON_SHELF;
  const [limit, setLimit] = useHistoryState(`rafti:${shelf.key}`, PAGE);
  const shown = useMemo(() => (open ? products.slice(0, limit) : more <= 2 ? products : products.slice(0, ON_SHELF)), [open, products, limit, more]);
  const goOn = useGoOn(row, shown.length);
  const close = () => {
    onOpen(false);
    setLimit(PAGE);
    goToShelf(shelf.key);
  };
  return (
    <section id={`rafti-${shelf.key}`} aria-label={`${name}, ${products.length}`} data-open={open || undefined} className="lk-wall-board">
      <header className="lk-wrap">
        <h2 tabIndex={-1}>
          {name} <span>{products.length}</span>
        </h2>
        {open ? (
          <button type="button" onClick={close} className="lk-wall-board-close">
            {w('closeShelf')}
          </button>
        ) : (
          shown.length > 4 && (
            <div>
              <button type="button" onClick={() => by(-1)} aria-label={`${name}: ${tc('prev')}`}>
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" onClick={() => by(1)} aria-label={`${name}: ${tc('next')}`}>
                <ChevronRight aria-hidden />
              </button>
            </div>
          )
        )}
      </header>
      <div ref={row} className={cn('lk-wall-stand no-scrollbar', !open && 'lk-wall-slide')}>
        {shown.map((p, i) => (
          <Tile key={p.id} product={p} className={tileClass(p.images[0])} priority={first && i < 3} sizes={open ? undefined : '(min-width: 1024px) 26vw, 62vw'} />
        ))}
        {!open && shown.length < products.length && (
          <button
            type="button"
            onClick={() => {
              goOn();
              onOpen(true);
            }}
            className="lk-wall-rest"
          >
            <b>+{products.length - shown.length}</b>
            <span>{w('showAll')}</span>
          </button>
        )}
      </div>
      {open && (
        <MoreButton
          shown={shown.length}
          of={products.length}
          onMore={() => {
            goOn();
            setLimit(limit + PAGE);
          }}
        >
          <Button variant="dark" onClick={close}>
            {w('closeShelf')}
          </Button>
        </MoreButton>
      )}
    </section>
  );
}
