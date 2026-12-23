import type { ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Tile } from './Tile';

/**
 * The product list: tiles edge to edge with 2 px between them. Two across on a phone, 3 from 768 px, 4 from 1024 px and,
 * where a page asks for it, 6 from 1440 px.
 *
 *   <Wall products={shown} wide={6} eager={8} inBag={(p) => onSale.get(p.id)?.cart} />
 *   <Wall>{…own tiles or anything else, e.g. a full-width band with className="lk-wall-band"…}</Wall>
 *
 * `wide`   how many across from 1440 px (4 unless given)
 * `large`  few products: 1 across on a phone, 2 from 640 px, 3 on computers, with the large photos
 *          (a list of one or two products does so by itself, in two halves; with children: `few`)
 * `eager`  how many photos are fetched at once (the ones on the first screen)
 * `bleed`  the list stands in a `.container-x`: on phones and tablets it runs to the edges of the screen all the same
 * `dark`   on a black ground
 */
export function Wall({
  products,
  children,
  wide = 4,
  large,
  few = !!products && products.length > 0 && products.length < 3,
  eager = 4,
  inBag,
  bleed,
  dark,
  className,
}: {
  products?: Product[];
  children?: ReactNode;
  wide?: 4 | 5 | 6;
  large?: boolean;
  few?: boolean;
  eager?: number;
  inBag?: (p: Product) => number | undefined;
  bleed?: boolean;
  dark?: boolean;
  className?: string;
}) {
  // one or two products: two halves of the row, with the large photos
  large ||= few;
  return (
    <div className={cn('lk-wall', className)} data-wide={wide} data-few={few || undefined} data-large={large || undefined} data-bleed={bleed || undefined} data-ground={dark ? 'dark' : undefined}>
      {products?.map((p, i) => (
        <Tile key={p.id} product={p} priority={i < eager} inBag={inBag?.(p)} large={large} sizes={wide > 4 && !large ? `(min-width: 1440px) ${wide === 6 ? 17 : 20}vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 46vw` : undefined} />
      ))}
      {children}
    </div>
  );
}
