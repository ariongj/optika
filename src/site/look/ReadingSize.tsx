import { useSyncExternalStore, type CSSProperties } from 'react';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { PIECES } from './piecesTexts';
import './tokens.css';
import './rows.css';

/** The three sizes of long texts, in px. */
export const READING_SIZES = [17, 20, 24] as const;
export type Reading = (typeof READING_SIZES)[number];
const KEY = 'optika-reading';
const NAMES = { 17: 'size_s', 20: 'size_m', 24: 'size_l' } as const;

let now: Reading | undefined;
const listeners = new Set<() => void>();
const read = (): Reading => {
  if (now) return now;
  let kept = 0;
  try {
    kept = Number(localStorage.getItem(KEY));
  } catch {
    /* private window */
  }
  return (now = READING_SIZES.find((s) => s === kept) ?? 20);
};
const choose = (s: Reading) => {
  now = s;
  try {
    localStorage.setItem(KEY, String(s));
  } catch {
    /* it holds for this visit */
  }
  listeners.forEach((f) => f());
};
const listen = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/** The chosen size: `const { size, style } = useReadingSize()`, then `style` on the text (sets font-size and line-height). */
export function useReadingSize(): { size: Reading; style: CSSProperties } {
  const size = useSyncExternalStore(listen, read, () => 20 as Reading);
  return { size, style: { fontSize: size, lineHeight: 1.65 } };
}

/** "A A A": the size of long texts, remembered on this device. */
export function ReadingSize({ className }: { className?: string }) {
  const t = useDict(PIECES);
  const { size } = useReadingSize();
  return (
    <fieldset className={cn('lk-reading', className)}>
      <legend className="sr-only">{t('textSize')}</legend>
      {READING_SIZES.map((s) => (
        <label key={s} title={t(NAMES[s])}>
          <input type="radio" name="reading-size" value={s} checked={s === size} onChange={() => choose(s)} className="sr-only" aria-label={t(NAMES[s])} />
          <span aria-hidden style={{ fontSize: s + 1 }}>
            A
          </span>
        </label>
      ))}
    </fieldset>
  );
}
