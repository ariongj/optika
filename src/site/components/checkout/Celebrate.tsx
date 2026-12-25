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
