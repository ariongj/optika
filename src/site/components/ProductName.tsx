import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** "cat-eye" stays in one piece at the end of a line */
const whole = (s: string): ReactNode => s.split(/(cat-eye)/gi).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x));

const SECOND = {
  card: 'mt-0.5 text-[13.5px] font-medium leading-snug tracking-normal text-muted',
  title: 'mt-[0.22em] text-[.62em] font-medium leading-[1.15] tracking-[-0.02em] text-ink-soft',
};

/**
 * A product's name ("Vogue Eyewear cat-eye · havana e çelët") with the colour on a line of its own instead of a line that
 * begins with a dot. Heard and copied, it is still the whole name.
 *   <ProductName name={l(product.name)} />              in cards and lists
 *   <ProductName name={l(product.name)} as="title" />   in a headline (h1, h2): the colour is .62 of its size
 *   <ProductName name={l(product.name)} as="line" />    where the name is cut to one line (truncate): the plain name
 * `secondClassName`: for the colour's line, e.g. another grey on a dark ground.
 */
export function ProductName({ name, as = 'card', secondClassName }: { name: string; as?: 'card' | 'title' | 'line'; secondClassName?: string }) {
  if (as === 'line') return <>{name}</>;
  const cut = name.indexOf(' · ');
  if (cut < 0) return <>{whole(name)}</>;
  return (
    <>
      {whole(name.slice(0, cut))}
      <span className="sr-only"> · </span>
      <span className={cn('block', SECOND[as], secondClassName)}>{whole(name.slice(cut + 3))}</span>
    </>
  );
}
