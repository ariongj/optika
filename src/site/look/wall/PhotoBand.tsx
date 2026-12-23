// One photo between the tiles, with a sentence of the CMS: across the whole phone with the words on it, on a computer one
// half photo and one half words, both to the edges.
import { Img } from '@/components/ui/misc';
import { cn, thumb } from '@/lib/utils';
import { EyePhoto } from '@/site/look/EyePhoto';
import { PHOTOS, type PagePhoto } from '@/site/look/photos';

/** `turned`: the photo stands on the left. `at`, `atPhone`: where the glasses in the photo go, as parts of the band (photos of the table in look/photos.ts only). */
export function PhotoBand({ src, text, at, atPhone, turned, className }: { src: string; text?: string; at?: [number, number]; atPhone?: [number, number]; turned?: boolean; className?: string }) {
  const known = Object.values(PHOTOS as Record<string, PagePhoto>).find((p) => p.src === src);
  if (!src) return null;
  return (
    <div data-ground="dark" data-turned={turned || undefined} className={cn('lk-wall-photo on-dark', className)}>
      <div className="lk-wall-photo-in">
        {known ? (
          <EyePhoto photo={known} at={at} atPhone={atPhone} className="absolute! inset-0" />
        ) : (
          <Img src={src} srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1536w` : undefined} sizes="100vw" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
        )}
      </div>
      {text && <p data-long={text.length > 96 || undefined}>{text}</p>}
    </div>
  );
}
