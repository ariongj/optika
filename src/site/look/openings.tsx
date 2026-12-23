// The five ways a page opens. Each holds the page's one h1, says what lies under the header (look/ground.ts), runs up behind
// it to the top edge, and ends in the breadcrumb: one quiet line at its foot.
//   Cover    one photo to the edges, the words at the bottom left
//   Words    only words; the content starts right below
//   Stage    a figure (canvas, window, shelf) on black, the words above or below it
//   Beside   a figure that stays while the content next to it scrolls
//   Scene    a picture over the whole screen with a control on it
// From 1024 px the shop is a bright room: Cover has its words beside the photo (or on a wide light part of it) and Words are
// black on white, whatever the phone shows. Only a stage that shines in the dark stays dark there: `wide="dark"`.
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { site } from '@/i18n/site';
import { cn } from '@/lib/utils';
import { useGround, useWide, type Ground } from './ground';
import { knownPhoto } from './photos';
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

/**
 * The ground of an opening that is dark on phones. From 1024 px it is light; what its children say about themselves for
 * black (text-white, outlineLight …) is turned round there by `.lk-day` (light.css).
 */
const dayGround = (day: boolean, light: 'white' | 'soft' | 'grey' = 'white') => (day ? { ground: light, tone: 'lk-day' } : { ground: 'dark' as const, tone: 'on-dark' });

/** The middle of all the glasses in a photo: on a computer, where its sides are cut, nobody loses half a face. */
function middle(photo: string, eye?: [number, number]): [number, number] | undefined {
  const xs = knownPhoto(photo)?.eyes.map((e) => e.x) ?? [];
  return xs.length > 1 ? [(Math.min(...xs) + Math.max(...xs)) / 2, eye?.[1] ?? 0.35] : eye;
}

/** How high a line of a headline may be when the words stand in a column beside the photo, so that all of it is on the first screen. */
const lineHeight = (title: string) => {
  const n = title.replace(/\*/g, '').length;
  return `${n <= 14 ? 15 : n <= 24 ? 12.6 : n <= 32 ? 10.4 : n <= 42 ? 9 : n <= 54 ? 7.8 : 6.4}svh`;
};

/**
 * One photo to the edges. `eye`: the point that must never be cut (0–1), usually the glasses.
 *
 * On phones the words stand on the photo. `wide`: how it is from 1024 px:
 *   beside   (standard) the words in black on white, the photo beside them in its own light, to the right edge
 *   across   the photo over the whole width, black words on its light left half; standard for photos that have such a half
 *            (`quiet` in photos.ts); a window that is taller than wide goes back to "beside"
 *   slim     as "beside", the photo upright and narrower; standard for pictures that glow in the dark (`night` in photos.ts)
 *   dark     white words on the darkened photo, as on phones: for a stage only
 */
export function Cover({ photo, photoPhone, eye, eyePhone, alt = '', wide, title, lead, crumbs, max, className, children }: Common & { photo: string; photoPhone?: string; eye?: [number, number]; eyePhone?: [number, number]; alt?: string; wide?: 'beside' | 'across' | 'slim' | 'dark' }) {
  const known = knownPhoto(photo);
  const quiet = known?.quiet;
  const how = wide ?? (quiet ? 'across' : known?.night ? 'slim' : 'beside');
  useGround('dark', { wide: how === 'dark' ? undefined : 'light' });
  const { ground, tone } = dayGround(useWide() && how !== 'dark');
  return (
    <section data-ground={ground} data-wide={how} className={cn('lk-ground lk-opening lk-cover', tone, className)} style={{ '--fit': lineHeight(title) } as CSSProperties}>
      <div className="lk-cover-photo" style={{ '--at': at(eye), '--at-m': at(eyePhone ?? eye), '--at-w': at(middle(photo, eye)), '--at-q': quiet } as CSSProperties}>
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

/** Only words. `ground`: white as standard. "dark" is black on phones and `wide` (white as standard) from 1024 px. */
export function Words({ ground: asked = 'white', wide = 'white', title, lead, crumbs, max, className, children }: Common & { ground?: 'white' | 'soft' | 'grey' | 'dark'; wide?: 'white' | 'soft' | 'grey' | 'dark' }) {
  const day = useWide() && wide !== 'dark';
  const { ground, tone } = asked === 'dark' ? dayGround(day, wide === 'dark' ? undefined : wide) : { ground: asked, tone: undefined };
  useGround(ground === 'dark' ? 'dark' : 'light');
  return (
    <section data-ground={ground} className={cn('lk-ground lk-opening lk-words', tone, className)}>
      <div className="lk-opening-in lk-wrap">
        <OpeningWords title={title} lead={lead} max={max}>
          {children}
        </OpeningWords>
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/**
 * Black, with a place for a figure that takes the room the words leave. `below`: the words stand under the figure.
 * It stays black on computers, because its figure shines there; `wide="light"` for a figure that does not need the dark.
 */
export function Stage({ figure, below = false, wide = 'dark', title, lead, crumbs, max, className, children }: Common & { figure: ReactNode; below?: boolean; wide?: 'light' | 'dark' }) {
  useGround('dark', { wide });
  const { ground, tone } = dayGround(useWide() && wide === 'light');
  const words = (
    <OpeningWords title={title} lead={lead} max={max}>
      {children}
    </OpeningWords>
  );
  return (
    <section data-ground={ground} className={cn('lk-ground lk-opening lk-stage', tone, className)}>
      <div className="lk-opening-in lk-wrap">
        {!below && words}
        <div className="lk-stage-figure">{figure}</div>
        {below && words}
        {crumbs && <Crumbs items={crumbs} />}
      </div>
    </section>
  );
}

/**
 * A picture over the whole screen, and a control on it (a dividing line, buttons). `wide="beside"`: from 1024 px words and
 * control stand in black beside the picture, which keeps its own light.
 */
export function Scene({ picture, control, wide = 'dark', title, lead, crumbs, max, className, children }: Common & { picture: ReactNode; control?: ReactNode; wide?: 'beside' | 'dark' }) {
  useGround('dark', { wide: wide === 'dark' ? undefined : 'light' });
  const { ground, tone } = dayGround(useWide() && wide !== 'dark');
  return (
    <section data-ground={ground} data-wide={wide} className={cn('lk-ground lk-opening lk-scene', tone, className)} style={{ '--fit': lineHeight(title) } as CSSProperties}>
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
