// The five ways a page opens. Each holds the page's one h1, says what lies under the header (look/ground.ts), runs up behind
// it to the top edge, and ends in the breadcrumb: one quiet line at its foot.
//   Cover    one photo to the edges, the words at the bottom left
//   Words    only words; the content starts right below
//   Stage    a figure (canvas, window, shelf) on black, the words above or below it
//   Beside   a figure that stays while the content next to it scrolls
//   Scene    a picture over the whole screen with a control on it
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { site } from '@/i18n/site';
import { cn } from '@/lib/utils';
import { useGround, type Ground } from './ground';
import { Title } from './Title';

export interface Crumb {
  label: string;
  /** Without one: the page itself (the last crumb) */
  to?: string;
}

/** Where the visitor is: one line of 14 px. "Ballina" is put in front. */
export function Crumbs({ items, ground, className }: { items: Crumb[]; ground?: Ground; className?: string }) {
  const t = useDict(site);
  const tc = useDict(common);
  const all: Crumb[] = [{ label: t('home'), to: '/' }, ...items];
  return (
    <nav aria-label={tc('breadcrumb')} data-ground={ground} className={cn('lk-crumbs', className)}>
      <ol>
        {all.map((c, i) => (
          <li key={i}>
            {c.to && i < all.length - 1 ? (
              <Link to={c.to}>{c.label}</Link>
            ) : (
              <span aria-current={i === all.length - 1 ? 'page' : undefined} title={c.label}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface Common {
  /** The h1. *stars* mark the accent */
  title: string;
  /** One line under it */
  lead?: ReactNode;
  crumbs?: Crumb[];
  /** Largest size of the words on a computer, in px (200 as standard) */
  max?: number;
  className?: string;
  /** Under the lead: the action of the opening */
  children?: ReactNode;
}

function OpeningWords({ title, lead, max, children }: Pick<Common, 'title' | 'lead' | 'max' | 'children'>) {
  return (
    <div className="lk-opening-words">
      <Title as="h1" text={title} max={max} />
      {lead && <p className="lk-lead">{lead}</p>}
      {children}
    </div>
  );
}

const at = (eye?: [number, number]) => (eye ? `${eye[0] * 100}% ${eye[1] * 100}%` : undefined);

/** One photo to the edges. `eye`: the point that must never be cut (0–1), usually the glasses. */
export function Cover({ photo, photoPhone, eye, eyePhone, alt = '', title, lead, crumbs, max, className, children }: Common & { photo: string; photoPhone?: string; eye?: [number, number]; eyePhone?: [number, number]; alt?: string }) {
  useGround('dark');
  return (
    <section data-ground="dark" className={cn('lk-ground lk-opening lk-cover on-dark', className)}>
      <div className="lk-cover-photo" style={{ '--at': at(eye), '--at-m': at(eyePhone ?? eye) } as CSSProperties}>
        <picture>
          {photoPhone && <source media="(max-width: 1023.98px)" srcSet={photoPhone} />}
          <img src={photo} alt={alt} fetchPriority="high" decoding="async" />
        </picture>
      </div>
      <div className="lk-opening-in lk-wrap">
        <OpeningWords title={title} lead={lead} max={max}>
          {children}
        </OpeningWords>
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/** Only words. `ground`: white as standard. */
export function Words({ ground = 'white', title, lead, crumbs, max, className, children }: Common & { ground?: 'white' | 'soft' | 'grey' | 'dark' }) {
  useGround(ground === 'dark' ? 'dark' : 'light');
  return (
    <section data-ground={ground} className={cn('lk-ground lk-opening lk-words', ground === 'dark' && 'on-dark', className)}>
      <div className="lk-opening-in lk-wrap">
        <OpeningWords title={title} lead={lead} max={max}>
          {children}
        </OpeningWords>
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/** Black, with a place for a figure that takes the room the words leave. `below`: the words stand under the figure. */
export function Stage({ figure, below = false, title, lead, crumbs, max, className, children }: Common & { figure: ReactNode; below?: boolean }) {
  useGround('dark');
  const words = (
    <OpeningWords title={title} lead={lead} max={max}>
      {children}
    </OpeningWords>
  );
  return (
    <section data-ground="dark" className={cn('lk-ground lk-opening lk-stage on-dark', className)}>
      <div className="lk-opening-in lk-wrap">
        {!below && words}
        <div className="lk-stage-figure">{figure}</div>
        {below && words}
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/** A picture over the whole screen, and a control on it (a dividing line, buttons). */
export function Scene({ picture, control, title, lead, crumbs, max, className, children }: Common & { picture: ReactNode; control?: ReactNode }) {
  useGround('dark');
  return (
    <section data-ground="dark" className={cn('lk-ground lk-opening lk-scene on-dark', className)}>
      <div className="lk-scene-picture">{picture}</div>
      <div className="lk-opening-in lk-wrap">
        <OpeningWords title={title} lead={lead} max={max}>
          {children}
        </OpeningWords>
        {control && <div className="lk-scene-control">{control}</div>}
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/**
 * A figure (62 % of a computer's width, 4:5 across a phone) that stays while the content beside it scrolls. The words stand on
 * top of the content; `ground`: of the content. On black the figure runs up behind the header; on a light ground both start
 * below it, because the header would lie half on the figure and half on the page.
 */
export function Beside({ figure, ground = 'white', title, lead, crumbs, max = 88, className, children }: Common & { figure: ReactNode; ground?: 'white' | 'soft' | 'grey' | 'dark' }) {
  const under = ground === 'dark';
  useGround(under ? 'dark' : 'light', { under });
  return (
    <section data-ground={ground} className={cn('lk-ground', under && 'on-dark', className)}>
      <div data-under={under ? 'true' : 'false'} className="lk-beside">
        <div className="lk-beside-figure">{figure}</div>
        <div className="lk-beside-content">
          <OpeningWords title={title} lead={lead} max={max}>
            {children}
          </OpeningWords>
        </div>
      </div>
      {crumbs && (
        <div className="lk-wrap">
          <Crumbs items={crumbs} ground={under ? 'dark' : undefined} />
        </div>
      )}
    </section>
  );
}
