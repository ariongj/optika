import { useMemo } from 'react';
import { motion, useReducedMotion } from '@/lib/motion';

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * "Done": a black disc comes in, the check draws itself, and one thin gold ring opens around it and fades. `size` in px: 80 on
 * the page of an order, 64 in the booking.
 */
export function SuccessCheck({ size = 80 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {!reduce && (
        <motion.span
          className="absolute inset-0 rounded-full border border-brand-600"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 1.5], opacity: [1, 0] }}
          transition={{ duration: 1.4, delay: 0.55, ease: 'easeOut' }}
        />
      )}
      <motion.span
        className="absolute inset-0 rounded-full bg-ink"
        initial={reduce ? false : { scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
      />
      <svg viewBox="0 0 52 52" className="relative h-1/2 w-1/2 text-white" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.path d="M14 27.5l8 8 16-18" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.45, ease: EASE }} />
      </svg>
    </div>
  );
}

/** Deterministic pseudo-random (stable across renders). */
function prand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const COLORS = ['var(--color-brand-600)', 'var(--color-brand-300)', 'var(--color-ink)', 'var(--color-line)', '#d4af37', 'var(--color-ink)'];

/** One gentle burst of paper confetti from the centre of its (relative) parent. */
export function Confetti({ count = 46, className }: { count?: number; className?: string }) {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = -Math.PI / 2 + (prand(i, 1) - 0.5) * Math.PI * 1.15;
        const power = 170 + prand(i, 2) * 260;
        return {
          dx: Math.cos(angle) * power * 1.35,
          up: Math.sin(angle) * power * 0.9,
          fall: 260 + prand(i, 3) * 220,
          rot: (prand(i, 4) - 0.5) * 900,
          w: 6 + prand(i, 5) * 6,
          h: prand(i, 6) > 0.5 ? 6 + prand(i, 7) * 4 : 12 + prand(i, 7) * 6,
          round: prand(i, 8) > 0.72,
          color: COLORS[Math.floor(prand(i, 9) * COLORS.length)],
          delay: 0.35 + prand(i, 10) * 0.25,
          duration: 2.2 + prand(i, 11) * 1.2,
        };
      }),
    [count],
  );
  if (reduce) return null;
  return (
    <div aria-hidden className={'pointer-events-none absolute inset-0 overflow-hidden ' + (className ?? '')}>
      <div className="absolute left-1/2 top-[120px] sm:top-[150px]">
        {pieces.map((p, i) => (
          <motion.span
            key={i}
            className="absolute block"
            style={{ width: p.w, height: p.h, background: p.color, borderRadius: p.round ? 999 : 2, left: -p.w / 2, top: -p.h / 2 }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.6 }}
            animate={{
              x: [0, p.dx * 0.75, p.dx],
              y: [0, p.up, p.up + p.fall],
              rotate: [0, p.rot * 0.4, p.rot],
              opacity: [1, 1, 0],
              scale: [0.6, 1, 0.9],
            }}
            transition={{ duration: p.duration, delay: p.delay, times: [0, 0.32, 1], ease: 'easeOut' }}
          />
        ))}
      </div>
    </div>
  );
}
