// Out of focus, then sharp: two layers of the same thing, one of them blurred from the start. Only their opacity changes,
// so nothing is blurred anew while it moves.
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Focus({
  clear,
  blur = 18,
  soft,
  className,
  children,
}: {
  /** Sharp? */
  clear: boolean;
  /** How far out of focus, in px */
  blur?: number;
  /** What to blur, when it should be something lighter than the thing itself (a small copy of a photo) */
  soft?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('lk-focus', className)} data-clear={clear ? '' : undefined} style={{ '--blur': `${blur}px` } as CSSProperties}>
      <div className="lk-focus-blur" aria-hidden inert>
        {soft ?? children}
      </div>
      <div className="lk-focus-sharp">{children}</div>
    </div>
  );
}
