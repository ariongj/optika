import type { CSSProperties, ReactNode } from 'react';
import { Img } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import type { PagePhoto } from './photos';
import './tokens.css';
import './scene.css';

/**
 * A photo that fills its box whatever the box's shape, turned so that the glasses in it lie where the page wants them,
 * as far as the photo reaches. The box needs a height of its own (`h-[86svh]`, `absolute inset-0`, …).
 *
 *   <EyePhoto photo={PHOTOS.editorial} at={[0.5, 0.42]} zoom={1.4} className="h-[86svh]" alt="" eager />
 *
 * `at`       where the middle of the glasses goes, as parts of the box; `atPhone` below 768 px
 * `eye`      which of the photo's eye points (0 = the first)
 * `zoom`     larger than needed to fill the box: brings the point nearer to `at`, and the face closer
 * `children` lie on the photo in the photo's own measures: `left: 66.7%` is always the same place of the photo
 */
export function EyePhoto({
  photo,
  at = [0.5, 0.42],
  atPhone = at,
  eye = 0,
  zoom = 1,
  zoomPhone = zoom,
  alt = '',
  eager,
  className,
  imgClassName,
  children,
}: {
  photo: PagePhoto;
  at?: [number, number];
  atPhone?: [number, number];
  eye?: number;
  zoom?: number;
  zoomPhone?: number;
  alt?: string;
  eager?: boolean;
  className?: string;
  imgClassName?: string;
  children?: ReactNode;
}) {
  const e = photo.eyes[eye] ?? photo.eyes[0];
  const m = photo.phone ?? photo;
  const em = m.eyes[eye] ?? m.eyes[0];
  const at_ = { '--er': photo.ratio, '--ex': e.x, '--ey': e.y, '--ax': at[0], '--ay': at[1], '--ez': zoom, '--er-m': m.ratio, '--ex-m': em.x, '--ey-m': em.y, '--ax-m': atPhone[0], '--ay-m': atPhone[1], '--ez-m': zoomPhone } as CSSProperties;
  const img = <Img src={photo.src} alt={alt} eager={eager} fetchPriority={eager ? 'high' : undefined} className={cn('absolute inset-0 h-full w-full', imgClassName)} />;
  return (
    <div className={cn('lk-eye', className)} style={at_}>
      <div className="lk-eye-in">
        {photo.phone ? (
          <picture>
            <source media="(max-width: 767px)" srcSet={photo.phone.src} />
            {img}
          </picture>
        ) : (
          img
        )}
        {children}
      </div>
    </div>
  );
}
