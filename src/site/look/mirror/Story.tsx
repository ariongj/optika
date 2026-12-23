// The lookbook, eye to eye: every story fills the screen, and its photo does not move with the page. It stands still behind
// the section, with the glasses at the same height and equally large in all of them, so that scrolling changes the face
// around the same pair of eyes. Where that is not wanted (reduced motion) or not possible, the photos follow each other.
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useL } from '@/i18n';
import type { Project } from '@/lib/types';
import { clamp, cn } from '@/lib/utils';
import { EyePhoto } from '../EyePhoto';
import { useNear } from '../moving';
import { longestWord } from '../Title';
import { PHOTOS, type PagePhoto } from '../photos';
import './mirror.css';

/** The order of the shop's own stories, as long as nobody has changed them in the CMS: a face first, then their variety. */
const OWN = ['pr-2', 'pr-8', 'pr-7', 'pr-9', 'pr-6', 'pr-3', 'pr-1', 'pr-5', 'pr-4', 'pr-10'];
const DELIVERED = ['pr-1', 'pr-2', 'pr-3', 'pr-4', 'pr-5', 'pr-6', 'pr-7', 'pr-8', 'pr-9', 'pr-10'];

export function storyOrder(all: Project[]): Project[] {
  if (all.length !== DELIVERED.length || all.some((p, i) => p.id !== DELIVERED[i])) return all;
  return OWN.map((id) => all.find((p) => p.id === id)!);
}

/** The same picture under two names (photos.ts) */
const TWIN: Record<string, PagePhoto> = {
  '/images/lookbook/generations.webp': PHOTOS.family,
  '/images/lookbook/atelier-optical.webp': PHOTOS.optical,
};
export function storyPhoto(src: string): { photo: PagePhoto; known: boolean } {
  const known = TWIN[src] ?? Object.values(PHOTOS as Record<string, PagePhoto>).find((p) => p.src === src);
  return known ? { photo: known, known: true } : { photo: { src, ratio: 1.5, eyes: [{ x: 0.5, y: 0.4, w: 0.25 }] }, known: false };
}

/** How much larger than "just filling the screen": until the glasses are as wide and as high as in the other photos. */
const near = (photo: PagePhoto) => {
  const phone = photo.phone ?? photo;
  // the width of the glasses on a phone held upright (0.46 to 1) and on a computer (1.6 to 1), as part of the screen's
  const m = phone.eyes[0].w * (phone.ratio / 0.46);
  const d = photo.eyes[0].w * Math.max(1, photo.ratio / 1.6);
  return {
    zoom: photo.eyes.length > 1 ? 1.2 : clamp(0.33 / d, 1.12, 1.42),
    zoomPhone: clamp(Math.min(Math.max(0.72 / m, 0.42 / phone.eyes[0].y), 0.84 / m), 1, 1.35),
  };
};

export function Story({ project: p, first, onOpen, label, children }: { project: Project; first?: boolean; onOpen: () => void; label: string; children?: ReactNode }) {
  const l = useL();
  const ref = useRef<HTMLElement>(null);
  const close = useNear(ref, '60% 0px') || !!first;
  const { photo, known } = storyPhoto(p.image);
  // a dash stays at the end of its line
  const title = l(p.title).replace(' — ', '\u00a0— ');
  // two people: both faces belong in the picture (on a phone the whole width of it, see the sheet)
  const pair = photo.eyes.length > 1;
  const shown = pair ? { ...photo, phone: undefined } : photo;
  const middle = pair ? (photo.eyes[1].x - photo.eyes[0].x) / 2 : 0;
  return (
    <section ref={ref} data-ground="dark" data-first={first || undefined} data-pair={pair || undefined} className="lk-mirror-story on-dark">
      <div className="lk-mirror-story-photo" data-shown={close || undefined}>
        {close && p.image && <EyePhoto photo={shown} {...near(photo)} {...(pair ? { zoomPhone: 1 } : {})} at={[pair ? 0.46 : 0.62, 0.42]} atPhone={[pair ? 0.5 - middle * 2 : 0.5, 0.42]} eager={first} className="absolute! inset-0" imgClassName={cn('object-cover', known || 'object-[50%_35%]')} />}
      </div>
      {children}
      <button type="button" onClick={onOpen} className="lk-mirror-story-open">
        <span className="sr-only">{label}: </span>
        <h3 style={{ '--n': longestWord(title) } as CSSProperties}>{title}</h3>
        <span className="lk-mirror-story-line">
          {[p.location, p.year, p.tags.map((tag) => l(tag).trim()).filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
        </span>
      </button>
    </section>
  );
}
