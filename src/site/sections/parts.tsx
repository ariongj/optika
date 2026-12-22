// What the sections of the home page share: their heading and the page's spacing. The moving pieces are in look/moving.tsx
// and keep their old address here.
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';
import { Lines } from '@/site/look/moving';

export { Arrows, Count, Lines, MovingPicture, SNAP_ROW, useNear, useRow } from '@/site/look/moving';

/** Room above and below a section on the page's own ground (two neighbours add up), and of one with a ground of its own. */
export const SEC = 'py-8 lg:py-14';
export const BAND = 'py-10 lg:py-22'; // (88 px; on the spacing scale, so that the density chosen in the CMS moves it)

/* ------------------------------------------------------------------ */
/**
 * Label, headline, and beside them the introduction and the way on. On a phone the link sits in the label's row, so that
 * it takes no room of its own.
 */
export function HomeHeading({
  eyebrow,
  title,
  subtitle,
  link,
  tone = 'dark',
  big,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  link?: { to: string; label: string };
  tone?: 'dark' | 'light';
  /** One of the page's large moments */
  big?: boolean;
  /** Controls for the right-hand side on a wide screen (arrows, tabs) */
  children?: ReactNode;
  className?: string;
}) {
  const light = tone === 'light';
  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 lg:grid-rows-[1fr_auto] lg:gap-x-12', className)}>
      <div className={cn('eyebrow col-start-1 row-start-1 max-lg:self-center', light && 'eyebrow-dark')}>{eyebrow}</div>
      <h2
        className={cn(
          'display col-span-2 col-start-1 row-start-2 mt-2.5 lg:mt-4',
          !big && 'lg:col-span-1',
          big ? 'text-[46px] leading-[0.98] sm:text-[72px] lg:text-[clamp(88px,8.6vw,136px)] lg:leading-[0.94]' : 'max-w-3xl text-[32px] leading-[1.06] sm:text-[44px] lg:text-[56px] lg:leading-[1.02]',
          light ? 'text-white' : 'text-ink',
        )}
      >
        <Lines text={title} accentClassName={light ? 'text-brand-400!' : undefined} />
      </h2>
      {/* beside the headline on a wide screen; on a phone the parts take their own places in the grid */}
      <div className={cn('contents lg:flex lg:gap-5', big ? 'lg:col-span-2 lg:mt-8 lg:items-center' : 'lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[400px] lg:flex-col lg:items-start lg:pb-1.5')}>
        {subtitle && <p className={cn('col-span-2 mt-3 max-w-xl text-[15px] leading-relaxed sm:text-[16px] lg:mt-0', big && 'lg:mr-auto lg:text-[18px]', light ? 'text-paper/75' : 'text-muted')}>{subtitle}</p>}
        {link && (
          <Link
            to={link.to}
            className={cn(
              'group/more relative col-start-2 row-start-1 -my-3 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[13.5px] font-semibold lg:my-0 lg:rounded-full lg:border lg:px-5 lg:text-sm lg:transition-colors',
              light ? 'text-white lg:border-white/45 lg:hover:bg-white lg:hover:text-ink' : 'text-ink lg:border-ink/20 lg:hover:border-ink lg:hover:bg-ink lg:hover:text-paper',
            )}
          >
            {link.label} <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/more:translate-x-1" />
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}
