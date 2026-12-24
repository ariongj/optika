// One row of products, from edge to edge: swiped on a phone, with arrows on a computer.
import { useLayoutEffect, useState, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { Arrows, useRow } from '../moving';
import { Tile } from '../Tile';
import { Title } from '../Title';

export function ProductRow({ title, products, children, small }: { title: string; products: Product[]; /** the way on, at the end of the title's line */ children?: ReactNode; /** a second row: a smaller title */ small?: boolean }) {
  const { ref, by } = useRow();
  // arrows only where the row goes on past the edge
  const [more, setMore] = useState(products.length > 3);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = new ResizeObserver(() => setMore(el.scrollWidth > el.clientWidth + 4));
    look.observe(el);
    return () => look.disconnect();
  }, [ref, products.length]);
  if (!products.length) return null;
  return (
    <section className="lk-choose-row-of" data-small={small || undefined}>
      <div className="lk-wrap lk-choose-row-head">
        <Title text={title} size={small ? 'h3' : 'h2'} />
        <div>
          {children}
          {more && <Arrows by={by} />}
        </div>
      </div>
      <div ref={ref} className="lk-choose-tiles no-scrollbar">
        {products.map((p) => (
          <Tile key={p.id} product={p} sizes="(min-width: 1440px) 23vw, (min-width: 1024px) 30vw, (min-width: 640px) 40vw, 72vw" />
        ))}
      </div>
    </section>
  );
}
