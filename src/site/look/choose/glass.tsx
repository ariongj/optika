// The same lens in several materials, standing on its edge: slices of glass drawn from the thickness that the lens simulator
// calculates (simulator/lensMath.ts), all in one scale.
import { useId, useMemo } from 'react';
import { useLang } from '@/i18n';
import { cn } from '@/lib/utils';
import { INDICES } from '@/site/components/guides/lensData';
import { crossSection, solveLens, type LensFit } from '@/site/components/guides/simulator/lensMath';

/** A round lens of 50 mm with the pupil in its middle: the one the note under the drawing speaks of. */
const FIT: LensFit = { shape: 'round', lensWidth: 50, lensHeight: 50, bridge: 14, pd: 64 };
/** Room in the drawing, in mm: beside the thickest edge, and above and below the lens. */
const WIDE = 11.5;
const HIGH = 53;

/** The thickest place of the lens in this material, in mm. */
export const thickOf = (power: number, label: string) => slice(power, label).thick;

function slice(power: number, label: string) {
  const m = INDICES.find((x) => x.label === label) ?? INDICES[0];
  const cut = crossSection(solveLens(power, m.n, m.centre, FIT), 40);
  const front = cut.map((p) => [-p.front, p.x]);
  const back = cut.map((p) => [-p.back, p.x]).reverse();
  const thick = Math.max(...cut.map((p) => p.front - p.back));
  const all = [...front, ...back].map((p) => p[0]);
  // every slice stands in the middle of its column
  const mid = (Math.min(...all) + Math.max(...all)) / 2;
  const d = [...front, ...back].map(([x, y], i) => `${i ? 'L' : 'M'}${(x - mid).toFixed(2)} ${y.toFixed(2)}`).join('') + 'Z';
  // the hollow side, where the light runs along the glass
  const inner = back.map(([x, y], i) => `${i ? 'L' : 'M'}${(x - mid).toFixed(2)} ${y.toFixed(2)}`).join('');
  return { label, thick, d, inner };
}

/** `labels`: the materials, the thickest first. `gold`: the one with the golden edge. */
export function Glass({ power, labels, gold, className, children }: { power: number; labels: string[]; gold?: string; className?: string; /** a line under a slice */ children?: (label: string) => React.ReactNode }) {
  const lang = useLang();
  const id = useId().replace(/:/g, '');
  const slices = useMemo(() => labels.map((x) => slice(power, x)), [power, labels]);
  const mm = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  return (
    <ul className={cn('lk-choose-glass', className)}>
      {slices.map((s) => (
        <li key={s.label} data-gold={s.label === gold || undefined}>
          <svg viewBox={`${-WIDE / 2} ${-HIGH / 2} ${WIDE} ${HIGH}`} aria-hidden>
            <defs>
              <linearGradient id={`${id}${s.label}`} x1="0" x2="1">
                <stop offset="0" className="lk-glass-rim" stopOpacity="0.95" />
                <stop offset="0.07" className="lk-glass-in" stopOpacity="0.5" />
                <stop offset="0.4" className="lk-glass-deep" stopOpacity="0.2" />
                <stop offset="0.72" className="lk-glass-in" stopOpacity="0.34" />
                <stop offset="1" className="lk-glass-rim" stopOpacity="0.8" />
              </linearGradient>
              <linearGradient id={`${id}${s.label}v`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" className="lk-glass-rim" stopOpacity="0.62" />
                <stop offset="0.16" className="lk-glass-rim" stopOpacity="0.1" />
                <stop offset="0.55" className="lk-glass-rim" stopOpacity="0" />
                <stop offset="0.9" className="lk-glass-rim" stopOpacity="0.16" />
                <stop offset="1" className="lk-glass-rim" stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <path d={s.d} fill={`url(#${id}${s.label})`} />
            <path d={s.d} fill={`url(#${id}${s.label}v)`} className="lk-choose-glass-edge" />
            <path d={s.inner} fill="none" className="lk-choose-glass-shine" />
          </svg>
          <p>
            <b>{s.label}</b>
            <span>{mm(s.thick)} mm</span>
            {children?.(s.label)}
          </p>
        </li>
      ))}
    </ul>
  );
}
