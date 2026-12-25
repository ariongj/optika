import { useMemo } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { useActiveProducts, useCategories } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { pluralOne } from './shared';

const T = defineDict({
  me: { one: '{n} proizvod', many: '{n} proizvoda' },
  sq: { one: '{n} produkt', many: '{n} produkte' },
  en: { one: '{n} product', many: '{n} products' },
});

/** The shop's own category pictures in a small square: whole glasses, and the whole lens (from its wide picture). A picture from
 *  the CMS stands from its upper edge, where faces and glasses are. */
const SQUARE: Record<string, { src?: string; cls: string }> = {
  '/images/cat/smart.webp': { cls: 'object-[50%_0%] translate-y-[5%] scale-[1.1]' },
  '/images/cat/lente.webp': { src: '/images/misc/lens.webp', cls: 'object-[34%_50%]' },
};

/**
 * Category links with photos.
 * - `tile`: tall photo cards with a serif name (search "no results" / start state)
 * - `compact`: white cards with a thumbnail, name and tagline (404 page)
 */
export function CategoryTiles({ variant = 'tile', limit, className }: { variant?: 'tile' | 'compact'; limit?: number; className?: string }) {
  const t = useDict(T);
  const l = useL();
  const lang = useLang();
  const cats = useCategories();
  const products = useActiveProducts();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) m.set(p.categoryId, (m.get(p.categoryId) ?? 0) + 1);
    return m;
  }, [products]);
  const list = limit ? cats.slice(0, limit) : cats;
  const count = (id: string) => {
    const n = counts.get(id) ?? 0;
    return t(pluralOne(n, lang) ? 'one' : 'many', { n });
  };

  if (variant === 'compact') {
    return (
      <div className={cn('grid grid-cols-1 gap-3 sm:grid-cols-2', list.length !== 4 && 'lg:grid-cols-3', className)}>
        {list.map((c) => (
          <Link
            key={c.id}
            to={`/produktet/${c.slug}`}
            className="group flex items-center gap-4 rounded-[20px] border border-line bg-white p-2.5 pr-4 transition-colors duration-300 hover:border-ink/25 sm:gap-5 sm:rounded-[24px] sm:p-3 sm:pr-5"
          >
            <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[14px] bg-sand sm:h-28 sm:w-28 sm:rounded-2xl">
              <Img src={SQUARE[c.image]?.src ?? c.image} small alt="" className={cn('absolute inset-0 h-full w-full object-cover', SQUARE[c.image]?.cls ?? 'object-[50%_4%]')} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold leading-snug text-ink sm:text-[17px]">{l(c.name)}</span>
              <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">{l(c.tagline)}</span>
              <span className="meta mt-2 block">{count(c.id)}</span>
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-4', list.length === 4 ? 'lg:grid-cols-4' : 'sm:grid-cols-3 xl:grid-cols-6', className)}>
      {list.map((c) => (
        <Link key={c.id} to={`/produktet/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[20px] bg-ink sm:rounded-[24px]">
          <Img src={c.image} small alt={l(c.name)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(17_17_17/.9),rgb(17_17_17/.5)_26%,transparent_58%)]" />
          <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-ink opacity-0 transition-all duration-300 group-hover:opacity-100 max-md:hidden">
            <ArrowUpRight className="h-4 w-4" />
          </span>
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <h3 className="display text-[24px] leading-none text-white sm:text-[28px]">{l(c.name)}</h3>
            <p className="meta meta-dark mt-2">{count(c.id)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
