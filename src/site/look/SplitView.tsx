import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { PIECES } from './piecesTexts';
import './tokens.css';
import './scene.css';

/**
 * Two looks of the same picture with a line between them that can be moved: finger or mouse on the line, a click anywhere
 * with the mouse, arrow keys. On a phone the page still scrolls when the finger moves up or down.
 *
 *   <SplitView className="h-[86svh]" left={<LensScene scene="drive" />} right={<LensScene scene="drive" tint="brown" decor />} arrive />
 *
 * `left`, `right`  fill the box (each needs `h-full` or `absolute inset-0` when it is no LensScene/EyePhoto)
 * `names`          two short words beside the handle ("Pa lente", "Me lente")
 * `start`          where the line stands, 0 to 100
 * `arrive`         at the first sight it comes in once from the right edge
 * `label`          what the line does, for people who do not see it
 * `onMove`         the place of the line, 0 to 100
 * `children`       lie on both, below the line (a title, for instance)
 */
export function SplitView({
  left,
  right,
  names,
  start = 50,
  arrive,
  label,
  onMove,
  className,
  children,
}: {
  left: ReactNode;
  right: ReactNode;
  names?: [string, string];
  start?: number;
  arrive?: boolean;
  label?: string;
  onMove?: (at: number) => void;
  className?: string;
  children?: ReactNode;
}) {
  const t = useDict(PIECES);
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  // the line stands at the right edge until the picture is seen, then it glides to its place
  const [phase, setPhase] = useState<'wait' | 'glide' | 'free'>(arrive ? 'wait' : 'free');
  useEffect(() => {
    if (phase === 'free') return;
    const el = box.current;
    if (!el || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return setPhase('free');
    if (phase === 'glide') {
      const over = window.setTimeout(() => setPhase('free'), 950);
      return () => window.clearTimeout(over);
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setPhase('glide'), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [phase]);

  const move = (v: number) => {
    setPhase('free');
    setAt(v);
    onMove?.(v);
  };
  const shown = phase === 'wait' ? 100 : at;
  return (
    <div ref={box} className={cn('lk-split', className)} data-phase={phase} style={{ '--p': `${shown}%`, '--n': `${-shown}%` } as CSSProperties}>
      <div className="lk-split-full">{left}</div>
      <div className="lk-split-cut">
        <div className="lk-split-back">{right}</div>
      </div>
      {children}
      <input type="range" min={0} max={100} step="any" value={at} onChange={(e) => move(Number(e.target.value))} aria-label={label ?? t('moveLine')} aria-valuetext={`${Math.round(at)}%`} className="lk-split-input" />
      <div className="lk-split-line" aria-hidden>
        {names && <b>{names[0]}</b>}
        <span>
          <ChevronsLeftRight />
        </span>
        {names && <b>{names[1]}</b>}
      </div>
    </div>
  );
}
