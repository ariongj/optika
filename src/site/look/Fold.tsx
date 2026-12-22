import { useEffect, useRef, type ElementType, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { cn } from '@/lib/utils';
import './tokens.css';
import './rows.css';

// On paper everything is open.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeprint', () => document.querySelectorAll<HTMLDetailsElement>('details.lk-fold:not([open])').forEach((d) => ((d.open = true), (d.dataset.print = ''))));
  window.addEventListener('afterprint', () => document.querySelectorAll<HTMLDetailsElement>('details.lk-fold[data-print]').forEach((d) => ((d.open = false), delete d.dataset.print)));
}

/**
 * A question as a large row that opens in place (the browser's own `details`: works without the program, with the
 * keyboard, and "find in page" opens it). Any number can be open. An address ending in `#id` opens the fold with that id
 * or the fold around it.
 *
 *   <Fold title="Sa zgjat dërgesa?">…</Fold>
 *   <Fold id="receta" title="Si lexohet receta" size="l" note="2 min" open>…</Fold>
 *
 * Folds below each other share their lines. They take the colour of the ground they stand on (white text: white lines).
 *
 * `size`  m: 22 px on phones, 28 on computers; l: 24 and 38; s: 18 and 20, for folds inside something small
 * `as`    the heading the question is, for search and screen readers (h3 unless given)
 */
export function Fold({ title, note, id, open, size = 'm', as: H = 'h3', className, children, onToggle }: { title: ReactNode; note?: ReactNode; id?: string; open?: boolean; size?: 's' | 'm' | 'l'; as?: ElementType; className?: string; children: ReactNode; onToggle?: (open: boolean) => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const { hash, key } = useLocation();
  useEffect(() => {
    const el = ref.current;
    if (!el || hash.length < 2) return;
    let at: Element | null = null;
    try {
      at = document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      /* not an id */
    }
    if (at && el.contains(at)) el.open = true;
  }, [hash, key]);
  // a change of `open` from outside ("open all") is followed; what the visitor does stays his
  useEffect(() => {
    if (ref.current && open !== undefined) ref.current.open = open;
  }, [open]);
  return (
    <details ref={ref} id={id} className={cn('lk-fold', className)} data-size={size} onToggle={(e) => onToggle?.(e.currentTarget.open)}>
      <summary>
        <H>{title}</H>
        {note && <span className="lk-fold-note">{note}</span>}
        <i aria-hidden />
      </summary>
      <div className="lk-fold-body">{children}</div>
    </details>
  );
}
