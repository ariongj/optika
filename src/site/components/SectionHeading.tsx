import type { ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { ChevronRight } from 'lucide-react';
import { Accent, Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { cn, keepDash } from '@/lib/utils';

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
        {subtitle && <p className={cn('mt-4 text-[16px] leading-relaxed', tone === 'light' ? 'text-paper/70' : 'text-muted')}>{keepDash(subtitle)}</p>}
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

/** The shade over the picture of a page's head: words on the left and the photo free on the right; below 1024 px from the foot up. */
const HERO_VEIL = [
  'bg-[linear-gradient(to_top,#111_0%,rgb(17_17_17/.86)_45%,rgb(17_17_17/.7)_76%,rgb(17_17_17/.66)_90%,rgb(17_17_17/.4)_100%)]',
  'lg:bg-[linear-gradient(to_right,#111_30%,rgb(17_17_17/.82)_54%,rgb(17_17_17/.7)_62%,transparent_82%)]',
  'xl:bg-[linear-gradient(to_right,#111_32%,rgb(17_17_17/.72)_48%,rgb(17_17_17/.06)_74%)]',
].join(' ');

/**
 * Head of a page. Without a picture: a calm light one, as low as its words allow, so that the page itself starts on the first
 * screen. `aside`: something short (a figure, a button, a status) that stands at the right from 1024 px, level with the last
 * line of the words, and under them on smaller screens; `children` always stay under the words, over the full width.
 *
 * With `image`: a dark head, the photo on its right-hand 68 % from 1024 px, behind the words below that. `imageClassName`: the
 * place of the picture (object-position), `veil`: another shade (background classes).
 */
export function PageHero({
  eyebrow,
  title,
  subtitle,
  image,
  imageClassName = 'object-[78%_50%] lg:object-[0%_30%] xl:object-[50%_30%]',
  veil = HERO_VEIL,
  crumbs,
  aside,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  image?: string;
  imageClassName?: string;
  veil?: string;
  crumbs?: { label: string; to?: string }[];
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const beside = (words: ReactNode) =>
    aside ? (
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <div className="min-w-0">{words}</div>
        <div className="mt-6 lg:mt-0 lg:shrink-0">{aside}</div>
      </div>
    ) : (
      words
    );
  if (image) {
    return (
      <section className="relative isolate overflow-hidden bg-ink">
        <Img src={image} eager alt="" className={cn('absolute inset-0 -z-10 h-full w-full object-cover lg:left-auto lg:right-0 lg:w-[68%]', imageClassName)} />
        <div className={cn('absolute inset-0 -z-10', veil)} />
        <div className="container-x pb-14 pt-16 sm:pb-20 sm:pt-24">
          {crumbs && <Breadcrumbs items={crumbs} tone="light" />}
          {beside(
            <>
              {eyebrow && <div className="eyebrow mb-3 mt-8 eyebrow-dark">{eyebrow}</div>}
              <h1 className={cn('display max-w-3xl text-[42px] leading-[1.02] text-white sm:text-6xl', !eyebrow && 'mt-8')}>
                <Accent text={title} accentClassName="text-brand-400!" />
              </h1>
              {subtitle && <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-paper/75">{keepDash(subtitle)}</p>}
            </>,
          )}
          {children}
        </div>
      </section>
    );
  }
  return (
    <section className="border-b border-line bg-paper">
      <div className="container-x py-8 sm:py-10">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {beside(
          <>
            {eyebrow && <div className="eyebrow mb-3 mt-5 sm:mt-6">{eyebrow}</div>}
            <h1 className={cn('display max-w-3xl text-[40px] leading-[1.04] text-ink sm:text-[56px]', !eyebrow && 'mt-5 sm:mt-6')}>
              <Accent text={title} />
            </h1>
            {subtitle && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{keepDash(subtitle)}</p>}
          </>,
        )}
        {children}
      </div>
    </section>
  );
}
