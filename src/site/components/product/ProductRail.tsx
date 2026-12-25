import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Accent, Reveal } from '@/components/ui/misc';
import { ProductCard } from '@/site/components/ProductCard';
import { useDict } from '@/i18n';
import { cn, scrollMotion } from '@/lib/utils';
import { PD } from './dict';

/** Section heading + horizontally scrolling row of product cards. */
export function ProductRail({ eyebrow, title, products, action, className }: { eyebrow: string; title: string; products: Product[]; action?: ReactNode; className?: string }) {
  const t = useDict(PD);
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    // the same object back when nothing changed: scrolling the row doesn't re-render every card
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  };
  // Measured by a ResizeObserver: it reports once the browser has laid the page out (and again when the row's width
  // changes), so the first render isn't held up by a forced layout of the whole page.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('ResizeObserver' in window)) {
      update();
      return;
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [products.length]);

  // the photos in sight are fetched while the row is still 600px away, so that it never comes in as grey tiles
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [products.length]);

  const by = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: scrollMotion() });
  if (!products.length) return null;

  return (
    <section className={className}>
      <div className="container-x">
        <Reveal>
          <div className="flex items-end justify-between gap-6">
            <div>
              <div className="eyebrow mb-3">{eyebrow}</div>
              <h2 className="display text-[32px] leading-[1.05] text-ink sm:text-[44px]">
                <Accent text={title} />
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {action}
              <div className={cn('hidden gap-2 lg:flex', edges.start && edges.end && 'lg:hidden')}>
                <button type="button" onClick={() => by(-1)} disabled={edges.start} aria-label={t('prev')} className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 bg-white transition hover:border-ink hover:bg-ink hover:text-white disabled:opacity-35">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button type="button" onClick={() => by(1)} disabled={edges.end} aria-label={t('next')} className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 bg-white transition hover:border-ink hover:bg-ink hover:text-white disabled:opacity-35">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
        <div
          ref={ref}
          onScroll={update}
          className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:mt-10 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:gap-6 lg:px-0"
        >
          {products.map((p, i) => (
            <div key={p.id} className="flex w-[64%] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-[calc((100%-72px)/4)]">
              <ProductCard product={p} priority={near && i < 4} className="w-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
