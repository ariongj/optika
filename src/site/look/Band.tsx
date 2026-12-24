// A section on a ground of its own, with the room of the look above and below it (phone 56, tablet 88, computer 120 px).
// From 1024 px the shop is a bright room: a dark band becomes a soft grey one, a photo stands beside the words, in full light.
import type { ReactNode } from 'react';
import { Img } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import { useWide } from './ground';

export type BandGround = 'white' | 'soft' | 'grey' | 'dark' | 'photo';

export function Band({
  ground = 'white',
  day = ground === 'dark' ? 'soft' : ground,
  photo,
  id,
  label,
  wide = false,
  className,
  children,
}: {
  ground?: BandGround;
  /** The ground from 1024 px, where another one than usual is wanted: "dark" keeps the black, for a stage only */
  day?: BandGround;
  /** ground="photo": the picture behind the section (darkened so that white words read on it); on computers it stands on the
   * right, as it is, and the section keeps to the left */
  photo?: string;
  id?: string;
  /** Name for screen readers, for a section without a headline of its own */
  label?: string;
  /** From edge to edge, without the margins at the sides */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const isWide = useWide();
  const now = isWide ? day : ground;
  const beside = isWide && now === 'photo';
  const dark = now === 'dark' || (now === 'photo' && !beside);
  const wasDark = ground === 'dark' || ground === 'photo';
  return (
    <section id={id} aria-label={label} data-ground={dark ? 'dark' : beside ? 'white' : now} className={cn('lk-ground lk-band isolate scroll-mt-(--head)', dark ? 'on-dark' : wasDark && 'lk-day', beside && photo && 'lk-band-beside', className)}>
      {now === 'photo' && photo && (
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <Img src={photo} alt="" className="h-full w-full object-cover" />
          {!beside && <div className="absolute inset-0 bg-[rgb(13_13_13/0.68)]" />}
        </div>
      )}
      {wide ? children : <div className="lk-wrap">{children}</div>}
    </section>
  );
}
