import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import './tokens.css';
import './roll.css';

const DIGIT = /\d/;

/**
 * A price whose digits roll to the new ones when it changes (450 ms), up when it grows, down when it falls. At rest it is
 * plain text; people who listen to the page hear the new value once.
 *
 *   <Roll value={money(total)} />
 */
export function Roll({ value, className }: { value: string; className?: string }) {
  const [s, setS] = useState({ value, from: value });
  if (s.value !== value) setS({ value, from: s.value });
  useEffect(() => {
    if (s.from === s.value) return;
    const over = window.setTimeout(() => setS((v) => ({ ...v, from: v.value })), 480);
    return () => window.clearTimeout(over);
  }, [s]);
  if (s.from === s.value) return <span className={cn('lk-roll', className)}>{s.value}</span>;
  const num = (v: string) => Number(v.replace(/\D/g, ''));
  const up = num(s.value) >= num(s.from);
  // counted from the right, so that the euros stay under the euros when a digit is added
  const was = [...s.from].reverse();
  const now = [...s.value].reverse();
  return (
    <span className={cn('lk-roll', className)}>
      <span className="sr-only">{s.value}</span>
      <span aria-hidden>
        {now
          .map((c, i) =>
            DIGIT.test(c) && c !== was[i] ? (
              <span key={`${i}${s.value}`} className="lk-roll-cell" data-up={up || undefined}>
                <i>{DIGIT.test(was[i] ?? '') ? was[i] : ''}</i>
                <span>{c}</span>
              </span>
            ) : (
              c
            ),
          )
          .reverse()}
      </span>
    </span>
  );
}
