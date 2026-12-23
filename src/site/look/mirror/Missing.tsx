// The scene of "page not found" and of the error screen: a face out of focus between two fours, and a lens in place of the
// zero that shows it sharp. It opens on her glasses and can be moved with a finger, the mouse and the arrow keys.
// Self-contained on purpose (no data of the shop, no code that is loaded later): the error screen shows it when exactly
// that has failed. The blurred copy is a tiny picture inside the program, so the scene stands even without a connection.
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { EyePhoto } from '../EyePhoto';
import { useGround } from '../ground';
import { LensWindow } from '../LensWindow';
import { PHOTOS, type PagePhoto } from '../photos';
import { Title } from '../Title';
import blur from './optical-blur.webp';
import blurPhone from './optical-blur-m.webp';
import './missing.css';

const SHARP: PagePhoto = PHOTOS.optical;
const SOFT: PagePhoto = { ...SHARP, src: blur, phone: { ...SHARP.phone!, src: blurPhone } };
/** The middle of her glasses, in the middle of the screen and a third down */
const AT = { at: [0.5, 0.38] as [number, number], atPhone: [0.5, 0.27] as [number, number], zoom: 1.46, zoomPhone: 1 };

const Fours = () => (
  <div aria-hidden className="lk-missing-fours">
    <span>4</span>
    <span>4</span>
  </div>
);

export function Missing({ title, lens, fours = true, className, children }: { title: string; lens: string; fours?: boolean; className?: string; children: ReactNode }) {
  useGround('dark');
  const phone = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 767px)').matches;
  return (
    <section data-ground="dark" className={cn('lk-ground lk-missing on-dark', className)}>
      <div className="lk-missing-view">
        <EyePhoto photo={SOFT} {...AT} eager className="absolute! inset-0 -z-10" imgClassName="opacity-100! transition-none!" />
        {fours && <Fours />}
        <LensWindow through drag start={phone ? AT.atPhone : AT.at} size="var(--lens)" label={lens} className="lk-missing-lens">
          <EyePhoto photo={SOFT} {...AT} className="absolute! inset-0" imgClassName="opacity-100! transition-none!" />
          <EyePhoto photo={SHARP} {...AT} eager className="absolute! inset-0 bg-transparent!" />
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
