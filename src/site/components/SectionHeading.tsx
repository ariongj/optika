import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { ChevronRight } from 'lucide-react';
import { Accent } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { cn } from '@/lib/utils';
import { Cover, Words } from '@/site/look/openings';
import { pagePhoto } from '@/site/look/photos';
import { longestWord } from '@/site/look/Title';
import '@/site/look/rows.css';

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
    <div className={cn('lk-past-head flex flex-col gap-6', align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between', className)}>
      <div className={cn('min-w-0', align === 'center' && 'mx-auto')}>
        {eyebrow && <div className={cn('eyebrow mb-3', tone === 'light' && 'eyebrow-dark')}>{eyebrow}</div>}
        <h2 className={cn('display leading-[1.02]', tone === 'light' ? 'text-white' : 'text-ink')} style={{ '--n': longestWord(title) } as CSSProperties}>
          <Accent text={title} accentClassName={tone === 'light' ? 'text-brand-400!' : undefined} />
        </h2>
        {subtitle && <p className={cn('mt-4 max-w-2xl text-[17px] leading-relaxed', tone === 'light' ? 'text-paper/70' : 'text-muted')}>{subtitle}</p>}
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

/** Two labels that say the same ("Kontakt" above "Kontakt")? */
const plain = (s: string) => s.replace(/[*.:]/g, '').trim().toLowerCase();

/**
 * The opening of the pages that still have their former build (their new form comes with their group, see api.md): large words
 * on black (from 1024 px: on white), or one photo to the edges (from 1024 px: beside the words). `image` is best one of look/photos.ts, whose glasses are known. The label
 * stands at the head of the sentence, unless it only repeats the last crumb.
 */
export function PageHero({ eyebrow, title, subtitle, image, crumbs, children }: { eyebrow?: string; title: string; subtitle?: string; image?: string; crumbs?: { label: string; to?: string }[]; children?: ReactNode }) {
  const label = eyebrow && plain(eyebrow) !== plain(crumbs?.[crumbs.length - 1]?.label ?? '') ? eyebrow : '';
  const lead = (label || subtitle) && (
    <>
      {label && <b>{subtitle ? label.replace(/[.:]?\s*$/, '. ') : label}</b>}
      {subtitle}
    </>
  );
  const long = [...title.replace(/\*/g, '')].length;
  const words = { title, lead, crumbs, className: cn('lk-past', long > 30 && 'lk-past-long', long > 52 && 'lk-past-longer'), children };
  if (!image) return <Words ground="dark" {...words} />;
  const photo = pagePhoto(image);
  const [eye, small] = [photo.eyes[0], photo.phone?.eyes[0]];
  return <Cover photo={photo.src} photoPhone={photo.phone?.src} eye={[eye.x, eye.y]} eyePhone={small && [small.x, small.y]} {...words} />;
}
