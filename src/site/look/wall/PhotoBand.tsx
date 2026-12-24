// One photo across the whole page, with a sentence of the CMS at its lower left: between the tiles, or at the end of a page.
// On a computer the photo keeps its own light and the sentence stands beside it, on the ground of the page.
import type { ReactNode } from 'react';
import { Img } from '@/components/ui/misc';
import { cn, thumb } from '@/lib/utils';
import { EyePhoto } from '@/site/look/EyePhoto';
import { PHOTOS, type PagePhoto } from '@/site/look/photos';
import { useDay } from '@/site/look/visit/useDay';

const known = (src: string) => Object.values(PHOTOS as Record<string, PagePhoto>).find((p) => p.src === src);

/**
 * `wide`         the same picture lying down, for computers (samePhoto.js, lyingPhoto); without one `src` is shown everywhere
 * `at`, `atPhone` where the glasses in the photo go, as parts of the band (photos of the table in look/photos.ts only); on a
 *                computer, where no words lie on the photo, they stand in its middle
 */
export function PhotoBand({ src, wide = src, text, at = [0.66, 0.36], atPhone = [0.5, 0.36], children, className }: { src: string; wide?: string; text?: string; at?: [number, number]; atPhone?: [number, number]; children?: ReactNode; className?: string }) {
  const day = useDay('grey');
  if (!src) return null;
  const lying = known(wide);
  const upright = known(src);
  const photo = lying && upright && wide !== src ? { ...lying, phone: { ...upright } } : (upright ?? lying);
  return (
    <div data-ground={day.ground} className={cn('lk-wall-photo', day.tone, className)}>
      <div className="lk-wall-photo-in">
        {photo ? (
          <EyePhoto photo={photo} at={day.day ? [0.5, 0.42] : at} atPhone={atPhone} zoom={day.day ? 1.04 : 1.18} zoomPhone={1} className="absolute! inset-0" />
        ) : (
          <Img src={src} srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1536w` : undefined} sizes="(min-width: 1024px) 60vw, 100vw" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
        )}
      </div>
      {(text || children) && (
        <div className="lk-wall-photo-words">
          {text && <p data-long={text.length > 96 || undefined}>{text}</p>}
          {children}
        </div>
      )}
    </div>
  );
}
