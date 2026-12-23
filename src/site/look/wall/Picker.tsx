// The sheet behind a word of the sentence: from below on a phone, under the word on a computer. Large words, how many there
// are, one press and it is gone.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from '@/lib/motion';
import { Guard, useLockBody, useWindowKeys } from '@/components/ui/Overlay';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { cn } from '@/lib/utils';

const wide = () => matchMedia('(min-width: 1024px)').matches;

/** How wide the sheet stands on a computer: a list of words, words beside the price, five photos in a row. */
const WIDE = { m: 520, w: 880, l: 1100 };
/** With less room than this below the word, the page moves up first (px). */
const ROOM = 520;

export function Picker({ open, at, onClose, title, size = 'm', children, footer }: { open: boolean; at: HTMLElement | null; onClose: () => void; title: string; size?: 'm' | 'w' | 'l'; children: ReactNode; footer?: ReactNode }) {
  const tc = useDict(common);
  const [place, setPlace] = useState<{ top: number; left: number; wide: number; room: number } | null>(null);
  const [desk, setDesk] = useState(false);
  const panel = useWindowKeys(open, onClose);
  const box = useRef(onClose);
  box.current = onClose;
  useLockBody(open && !desk);

  // under the last line of the word, no further right than the page goes; it scrolls with the page
  useLayoutEffect(() => {
    if (!open || !at) return;
    const big = wide();
    setDesk(big);
    if (!big) return setPlace(null);
    let word = at.getBoundingClientRect();
    // (the word itself stays in sight below the header)
    const more = Math.min(ROOM - (window.innerHeight - word.bottom), word.top - 96);
    if (more > 0) {
      window.scrollBy({ top: more, behavior: 'instant' });
      word = at.getBoundingClientRect();
    }
    const page = document.documentElement.clientWidth;
    const edge = Math.max(48, (page - 1680) / 2);
    const width = Math.min(WIDE[size], page - 2 * edge);
    setPlace({ top: word.bottom + window.scrollY + 6, left: Math.max(edge, Math.min(word.left, page - edge - width)), wide: width, room: Math.max(300, window.innerHeight - word.bottom - 6 - 16) });
  }, [open, at, size]);

  useEffect(() => {
    if (!open) return;
    const width = window.innerWidth;
    const resized = () => Math.abs(window.innerWidth - width) > 1 && box.current();
    const outside = (e: PointerEvent) => {
      if (wide() && e.target instanceof Element && !panel.current?.contains(e.target) && !e.target.closest('[data-part]')) box.current();
    };
    window.addEventListener('resize', resized);
    document.addEventListener('pointerdown', outside, true);
    return () => {
      window.removeEventListener('resize', resized);
      document.removeEventListener('pointerdown', outside, true);
    };
  }, [open, panel]);

  return createPortal(
    <AnimatePresence>
      {open && (!desk || place) && (
        <div className="lk-wall-pick" data-desk={desk || undefined} style={place ? ({ top: place.top, left: place.left, '--wide': `${place.wide}px`, '--room': `${place.room}px` } as CSSProperties) : undefined}>
          {!desk && <motion.div className="lk-wall-pick-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />}
          <Guard panel={panel} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-ground="dark"
            data-size={size}
            className="lk-wall-pick-panel on-dark"
            initial={desk ? { opacity: 0, y: -10 } : { y: '100%' }}
            animate={desk ? { opacity: 1, y: 0 } : { y: 0 }}
            exit={desk ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: desk ? 0.2 : 0.45 }}
          >
            <div className="lk-wall-pick-head">
              <p>{title}</p>
              <button type="button" onClick={onClose} aria-label={tc('close')}>
                <X aria-hidden />
              </button>
            </div>
            <div className="lk-wall-pick-body">{children}</div>
            {footer && <div className="lk-wall-pick-foot">{footer}</div>}
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** A choice as a large word, with how many there are. */
export function Choice({ on, count, onClick, className, children }: { on: boolean; count?: number; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={count === 0 && !on} onClick={onClick} className={cn('lk-wall-choice', className)}>
      <span>{children}</span>
      {count !== undefined && <i>{count}</i>}
    </button>
  );
}
