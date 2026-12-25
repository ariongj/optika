import { useState } from 'react';
import { Img } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

/**
 * The opening picture of a collection or an offer, whole: a lying picture (the shop's own are 3:2) gets a lying frame, an
 * upright one from the CMS the frame in `upright`. Lying until the picture says otherwise, so that the usual ones do not jump.
 */
export function WidePhoto({ src, alt, upright, glide }: { src?: string; alt: string; upright: string; glide?: boolean }) {
  const [tall, setTall] = useState(false);
  return (
    <div className={cn('relative overflow-hidden rounded-[24px] bg-sand shadow-card ring-1 ring-line sm:rounded-[32px]', tall ? upright : 'aspect-[3/2]')}>
      {src && (
        <Img
          src={src}
          eager
          alt={alt}
          onLoadCapture={(e) => setTall(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)}
          className="absolute inset-0 h-full w-full object-cover"
          style={glide ? { animation: 'kenburns 2.6s cubic-bezier(.16,1,.3,1) both' } : undefined}
        />
      )}
    </div>
  );
}
