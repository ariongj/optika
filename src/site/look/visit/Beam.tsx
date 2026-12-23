// The opening of /klinika: the eye microscope, and a slit of light that shows it as it is. The photo is there twice: once dark
// (on phones) or bright and out of focus (on computers), once clear, in a window (the slit). Window and picture move against each other:
// two transforms, nothing is painted again. The slit stands on one of three places, one for every kind of visit; it can be
// dragged from one to the next, and on computers it follows the mouse over the picture and goes back.
import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useGround } from '@/site/look/ground';
import { useDay } from './useDay';
import './clinic.css';

export interface Place {
  id: string;
  /** Where the slit stands, as a part of the photo's width */
  at: number;
  /** The word on its button */
  word: string;
}

const SRC = '/images/s/klinika.webp';

export function Beam({ places, value, onChange, label, children }: { places: Place[]; value: string; onChange: (id: string) => void; label: string; children: ReactNode }) {
  useGround('dark', { wide: 'light' });
  const { ground, tone } = useDay();
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const place = places.find((p) => p.id === value) ?? places[0];

  /** Which part of the photo is under the pointer */
  const under = (e: PointerEvent) => {
    const img = box.current?.querySelector('img')?.getBoundingClientRect();
    return img?.width ? Math.max(0, Math.min(1, (e.clientX - img.left) / img.width)) : place.at;
  };
  const put = (at: number, hand: boolean) => {
    const el = box.current;
    if (!el) return;
    el.toggleAttribute('data-hand', hand);
    el.style.setProperty('--at', String(at));
  };
  const back = () => put(place.at, false);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    held.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (held.current || e.pointerType === 'mouse') put(under(e), true);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!held.current) return;
    held.current = false;
    const at = under(e);
    const next = places.reduce((a, b) => (Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a));
    put(next.at, false);
    onChange(next.id);
  };
  const cancel = () => {
    held.current = false;
    back();
  };

  return (
    <section data-ground={ground} className={cn('lk-ground lk-opening lk-visit-clinic', tone)}>
      <div ref={box} aria-hidden className="lk-visit-beam" style={{ '--at': place.at } as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onPointerLeave={() => !held.current && back()}>
        <img src={SRC} alt="" fetchPriority="high" decoding="async" draggable={false} />
        <div className="lk-visit-slit">
          <div>
            <img src={SRC} alt="" decoding="async" draggable={false} />
          </div>
        </div>
      </div>
      <div className="lk-opening-in lk-wrap">
        <div className="lk-visit-clinic-words">
          {children}
          <div role="group" aria-label={label} className="lk-visit-places">
            {places.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === place.id} onClick={() => onChange(p.id)}>
                {p.word}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
