import type { ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { ChevronRight } from 'lucide-react';
import { Accent, Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { cn } from '@/lib/utils';

/** Eyebrow + title (supports *accent*) + optional subtitle and action. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  align = 'left',
  className,
  tone = 'dark',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <div className={cn('flex flex-col gap-6', align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between', className)}>
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow && <div className={cn('eyebrow mb-3', tone === 'light' && 'eyebrow-dark')}>{eyebrow}</div>}
        <h2 className={cn('display text-[34px] leading-[1.05] sm:text-5xl', tone === 'light' ? 'text-white' : 'text-ink')}>
          <Accent text={title} accentClassName={tone === 'light' ? 'text-brand-400!' : undefined} />
        </h2>
        {subtitle && <p className={cn('mt-4 text-[16px] leading-relaxed', tone === 'light' ? 'text-paper/70' : 'text-muted')}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * `oneLine`: the trail never wraps: the current page's name is cut with an ellipsis instead. The product page uses it, so
 * the photo below sits at the same height in every language (its static first screen draws the photo there too).
 */
export function Breadcrumbs({ items, tone = 'dark', oneLine }: { items: { label: string; to?: string }[]; tone?: 'dark' | 'light'; oneLine?: boolean }) {
  const t = useDict(site);
  const tc = useDict(common);
  const all = [{ label: t('home'), to: '/' }, ...items];
  return (
    <nav aria-label={tc('breadcrumb')} className={cn('flex items-center gap-1 text-[13px]', oneLine ? 'min-w-0 flex-nowrap' : 'flex-wrap', tone === 'light' ? 'text-white/70' : 'text-muted')}>
      {all.map((it, i) => (
        <span key={i} className={cn('inline-flex items-center gap-1', oneLine && (i < all.length - 1 ? 'shrink-0 whitespace-nowrap' : 'min-w-0'))}>
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />}
          {it.to && i < all.length - 1 ? (
            <Link to={it.to} className={cn('-my-2.5 inline-flex py-2.5 hover:underline', tone === 'light' ? 'hover:text-white' : 'hover:text-ink')}>
              {it.label}
            </Link>
          ) : (
            <span className={cn(tone === 'light' ? 'text-white' : 'text-ink', oneLine && 'truncate')} title={oneLine ? it.label : undefined}>
              {it.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

/**
 * Top-of-page hero for secondary pages. With `image` it renders a dark,
 * full-bleed photo header; without, a calm paper header.
 */
export function PageHero({ eyebrow, title, subtitle, image, crumbs, children }: { eyebrow?: string; title: string; subtitle?: string; image?: string; crumbs?: { label: string; to?: string }[]; children?: ReactNode }) {
  if (image) {
    return (
      <section className="relative isolate overflow-hidden bg-ink">
        <Img src={image} eager alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-55" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/45" />
        <div className="container-x pb-14 pt-[calc(var(--head)+20px)] sm:pb-20 sm:pt-[calc(var(--head)+40px)]">
          {crumbs && <Breadcrumbs items={crumbs} tone="light" />}
          {eyebrow && <div className="eyebrow mb-3 mt-8 eyebrow-dark">{eyebrow}</div>}
          <h1 className={cn('display max-w-3xl text-[42px] leading-[1.02] text-white sm:text-6xl', !eyebrow && 'mt-8')}>
            <Accent text={title} accentClassName="text-brand-400!" />
          </h1>
          {subtitle && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-paper/75">{subtitle}</p>}
          {children}
        </div>
      </section>
    );
  }
  return (
    <section className="border-b border-line bg-paper">
      <div className="container-x pb-12 pt-10 sm:pb-16 sm:pt-14">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {eyebrow && <div className="eyebrow mb-3 mt-8">{eyebrow}</div>}
        <h1 className={cn('display max-w-3xl text-[40px] leading-[1.04] text-ink sm:text-[56px]', !eyebrow && 'mt-8')}>
          <Accent text={title} />
        </h1>
        {subtitle && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
