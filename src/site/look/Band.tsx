// A section on a ground of its own, with the room of the look above and below it (phone 56, tablet 88, computer 120 px).
import type { ReactNode } from 'react';
import { Img } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

export type BandGround = 'white' | 'soft' | 'grey' | 'dark' | 'photo';

export function Band({
  ground = 'white',
  photo,
  id,
  label,
  wide = false,
  className,
  children,
}: {
  ground?: BandGround;
  /** ground="photo": the picture behind the section (darkened so that white words read on it) */
  photo?: string;
  id?: string;
  /** Name for screen readers, for a section without a headline of its own */
  label?: string;
  /** From edge to edge, without the margins at the sides */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const dark = ground === 'dark' || ground === 'photo';
  return (
    <section id={id} aria-label={label} data-ground={dark ? 'dark' : ground} className={cn('lk-ground lk-band isolate scroll-mt-(--head)', dark && 'on-dark', className)}>
      {ground === 'photo' && photo && (
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <Img src={photo} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[rgb(13_13_13/0.68)]" />
        </div>
      )}
      {wide ? children : <div className="lk-wrap">{children}</div>}
    </section>
  );
}
