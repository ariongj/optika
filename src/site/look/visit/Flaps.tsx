// The letters of a departure board: every place is a flap that turns once, when its row is on screen and the word is known.
// Until then the flaps are blank. What they say is said to screen readers by the row; the flaps themselves are drawing.
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import './board.css';

/** `cells`: as many flaps as there are, also without a letter (the words of all rows stand below each other). */
export function Flaps({ text, cells, from = 0, turned, quiet, className }: { text: string; cells?: number; from?: number; turned: boolean; quiet?: boolean; className?: string }) {
  const letters = [...text];
  const words = letters.length;
  while (cells && letters.length < cells) letters.push(' ');
  return (
    <span aria-hidden className={cn('lk-visit-flaps', className)} data-turned={turned || undefined} data-quiet={quiet || undefined}>
      {letters.map((c, i) => {
        const blank = !turned || c === ' ';
        return (
          <i key={i} data-blank={blank || undefined} data-pad={i >= words || undefined} style={{ '--k': i + from } as CSSProperties}>
            {!blank && (
              <>
                <b>{c}</b>
                <b>{c}</b>
              </>
            )}
          </i>
        );
      })}
    </span>
  );
}
