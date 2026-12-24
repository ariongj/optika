// The scene of "page not found" and of the error screen: a face out of focus between two fours, and a lens in place of the
// zero that shows it sharp. It opens on her eye and can be moved with a finger, the mouse and the arrow keys.
// Self-contained on purpose (no data of the shop, no code that is loaded later): the error screen shows it when exactly
// that has failed. The blurred copy is a tiny picture inside the program, so the scene stands even without a connection.
// From 1024 px it is a bright scene: another face, before a light wall, and black fours on that wall on either side of her.
import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { EyePhoto } from '../EyePhoto';
import { useGround, useWide } from '../ground';
import { LensWindow } from '../LensWindow';
import { PHOTOS, type PagePhoto } from '../photos';
import { Title } from '../Title';
import blur from './optical-blur.webp';
import blurPhone from './optical-blur-m.webp';
import blurDay from './editorial-blur.webp';
import './missing.css';

const SHARP: PagePhoto = PHOTOS.optical;
const SOFT: PagePhoto = { ...SHARP, src: blur, phone: { ...SHARP.phone!, src: blurPhone } };
const SHARP_DAY: PagePhoto = PHOTOS.editorial;
const SOFT_DAY: PagePhoto = { ...SHARP_DAY, src: blurDay };

/** The photos with another point in place of the middle of her glasses */
const aim = (p: PagePhoto, on: 'eye' | 'glasses'): PagePhoto =>
  on === 'glasses' ? p : { ...p, eyes: [{ ...p.eyes[0], x: 0.72 }], phone: { ...p.phone!, eyes: [{ ...p.phone!.eyes[0], x: 0.655, y: 0.305 }] } };
type Shape = 'phone' | 'tall' | 'low' | 'wide';
/**
 * Where the lens stands, what lies under it and how close the photo is. A wide lens shows her glasses whole; in a small one the
 * middle of them would be her nose, so there it opens on the glass before her eye. `low`: phones on their side and very low
 * windows, with the words to the left of the scene. The same places stand in missing.css (--cx, --eye).
 */
const VIEW: Record<Shape, { at: [number, number]; on: 'eye' | 'glasses'; zoom: number }> = {
  phone: { at: [0.5, 0.27], on: 'eye', zoom: 1.12 },
  tall: { at: [0.5, 0.31], on: 'eye', zoom: 1.12 },
  low: { at: [0.72, 0.5], on: 'eye', zoom: 1.24 },
  wide: { at: [0.5, 0.38], on: 'glasses', zoom: 1.46 },
};
/** … from 1024 px (missing.css: the same places in the part for computers) */
const DAY: Record<Shape, { at: [number, number]; zoom: number }> = {
  phone: { at: [0.5, 0.31], zoom: 1 },
  tall: { at: [0.5, 0.31], zoom: 1 },
  low: { at: [0.72, 0.5], zoom: 1.04 },
  wide: { at: [0.65, 0.4], zoom: 1.28 },
};
const ASK: [Shape, string][] = [
  ['low', '(max-height: 640px) and (min-width: 560px) and (min-aspect-ratio: 5/4)'],
  ['phone', '(max-width: 767px)'],
  ['tall', '(max-aspect-ratio: 5/4)'],
];
const shapeNow = (): Shape => ASK.find(([, q]) => matchMedia(q).matches)?.[0] ?? 'wide';
const onShape = (tell: () => void) => {
  const all = ASK.map(([, q]) => matchMedia(q));
  all.forEach((m) => m.addEventListener('change', tell));
  return () => all.forEach((m) => m.removeEventListener('change', tell));
};

/** The line under the title; where the screen is very low, its first sentence */
export function Lead({ text }: { text: string }) {
  const [first, ...rest] = text.split(/(?<=[.!?])\s+/);
  return (
    <p className="max-w-[48ch] leading-normal text-pretty">
      {first}
      {rest.length > 0 && <span className="lk-missing-rest"> {rest.join(' ')}</span>}
    </p>
  );
}

const Fours = () => (
  <div aria-hidden className="lk-missing-fours">
    <span>4</span>
    <span>4</span>
  </div>
);

export function Missing({ title, lens, fours = true, className, children }: { title: string; lens: string; fours?: boolean; className?: string; children: ReactNode }) {
  useGround('dark', { wide: 'light' });
  const day = useWide();
  const shape = useSyncExternalStore(onShape, shapeNow);
  const { at, zoom } = (day ? DAY : VIEW)[shape];
  const { on } = VIEW[shape];
  const place = { at, atPhone: at, zoom, zoomPhone: zoom };
  const soft = day ? SOFT_DAY : aim(SOFT, on);
  const sharp = day ? SHARP_DAY : aim(SHARP, on);
  return (
    <section data-ground={day ? 'white' : 'dark'} data-shape={shape} className={cn('lk-ground lk-missing', !day && 'on-dark', className)}>
      <div className="lk-missing-view">
        <EyePhoto photo={soft} {...place} eager className="lk-missing-soft absolute! inset-0 -z-10" imgClassName="opacity-100! transition-none!" />
        {fours && <Fours />}
        <LensWindow key={`${shape}${day}`} through drag start={at} size="var(--lens)" label={lens} className="lk-missing-lens">
          <EyePhoto photo={soft} {...place} className="absolute! inset-0" imgClassName="opacity-100! transition-none!" />
          <EyePhoto photo={sharp} {...place} eager className="absolute! inset-0 bg-transparent!" />
          {fours && <Fours />}
        </LensWindow>
      </div>
      <div className="lk-missing-words">
        <div className="min-w-0">
          <Title as="h1" text={title} />
        </div>
        <div className="grid min-w-0 gap-5">{children}</div>
      </div>
    </section>
  );
}
