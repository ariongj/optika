import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDict, useLang } from '@/i18n';
import { cn } from '@/lib/utils';
import { useWide } from '@/site/look/ground';
import { clamp } from '@/site/tryon/pose';
import { PD } from './dict';
import type { Reading } from './measure';

export interface CardGuess {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Props {
  /** The captured frame, as the camera gave it (not mirrored). */
  still: HTMLCanvasElement;
  reading: Reading;
  /** Where a card is expected in the frame, and where its edges were found (frame pixels). */
  guess: CardGuess;
  edges: { left: number; right: number; found: boolean };
  /** The last pair of lines could not be a card: say so. */
  bad: boolean;
  onUse: (left: number, right: number) => void;
  onRetake: () => void;
}

/**
 * The still picture, zoomed to the forehead, with two lines the visitor puts on the card's short edges. The view is
 * mirrored like the live camera, so the visitor's own left stays on the left. Positions are kept as fractions of the
 * view's width and turned back into frame pixels when the measurement is used.
 */
export function CardAdjust({ still, reading, guess, edges, bad, onUse, onRetake }: Props) {
  const t = useDict(PD);
  const wide = useWide();
  const lang = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // The part of the frame on show: the card with room either side, from above it down to just below the eyes.
  const [crop] = useState(() => {
    const card = guess.right - guess.left;
    const cardH = guess.bottom - guess.top;
    const eyeY = (reading.left.y + reading.right.y) / 2;
    const x0 = clamp(Math.min(edges.left, guess.left) - card * 0.32, 0, still.width - 2);
    const x1 = clamp(Math.max(edges.right, guess.right) + card * 0.32, x0 + 2, still.width);
    const y0 = clamp(guess.top - cardH * 0.3, 0, still.height - 2);
    const y1 = clamp(eyeY + cardH * 0.55, y0 + 2, still.height);
    return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
  });
  const toView = (frameX: number) => (crop.x1 - frameX) / crop.w;
  const toFrame = (u: number) => crop.x1 - u * crop.w;
  /** One frame pixel, as a fraction of the view. */
  const px = 1 / crop.w;
  // Mirrored: the edge at the larger frame x is the one on the left of the view.
  const [l, setL] = useState(() => toView(Math.max(edges.left, edges.right)));
  const [r, setR] = useState(() => toView(Math.min(edges.left, edges.right)));
  const GAP = 0.18;
  const moveL = (u: number) => setL(clamp(u, 0, r - GAP));
  const moveR = (u: number) => setR(clamp(u, l + GAP, 1));

  // Fit the view into the space the stage leaves, keeping the picture's proportions.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const w = Math.min(box.clientWidth, (box.clientHeight * crop.w) / crop.h);
      if (w > 0) setSize({ w: Math.floor(w), h: Math.floor((w * crop.h) / crop.w) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [crop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !size) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(still, crop.x0, crop.y0, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
  }, [still, crop, size]);

  const drag = (move: (u: number) => void) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const view = viewRef.current;
    if (!view) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    el.focus({ preventScroll: true });
    const at = (ev: PointerEvent | ReactPointerEvent) => {
      const b = view.getBoundingClientRect();
      move((ev.clientX - b.left) / b.width);
    };
    const onMove = (ev: PointerEvent) => at(ev);
    const end = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };
  const keys = (value: number, move: (u: number) => void) => (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    move(value + (e.key === 'ArrowLeft' ? -1 : 1) * px * (e.shiftKey ? 5 : 1));
  };

  const line = (value: number, move: (u: number) => void, label: string) => (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={drag(move)}
      onKeyDown={keys(value, move)}
      className="lk-pd-edge group"
      style={{ left: `${value * 100}%` }}
    >
      <i />
      <span aria-hidden>
        <ChevronLeft />
        <ChevronRight />
      </span>
    </div>
  );

  const nudge = (label: string, onClick: () => void, dir: 'left' | 'right') => (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="lk-try-round">
      {dir === 'left' ? <ChevronLeft /> : <ChevronRight />}
    </button>
  );

  return (
    <div className={cn('lk-pd-adjust', !wide && 'on-dark')} data-ground={wide ? 'white' : 'dark'} data-pd-adjust>
      <div>
        <h2>{t('adjustTitle')}</h2>
        <p className={cn(bad && 'font-bold text-(--lk-gold) lg:text-(--lk-error)')} role={bad ? 'alert' : undefined}>
          {bad ? t('cardBad') : edges.found ? t('adjustFound') : t('adjustText')}
        </p>
      </div>

      <div ref={boxRef} className="lk-pd-view">
        {size && (
          <div ref={viewRef} className="relative select-none" style={{ width: size.w, height: size.h }}>
            <canvas ref={canvasRef} role="img" aria-label={t('photoAlt')} className="block h-full w-full" />
            {/* outside the card: dimmed, so the part being measured stands out */}
            <div className="pointer-events-none absolute inset-y-0 left-0 bg-ink/45" style={{ width: `${l * 100}%` }} />
            <div className="pointer-events-none absolute inset-y-0 right-0 bg-ink/45" style={{ width: `${(1 - r) * 100}%` }} />
            <div className="lk-pd-width" style={{ left: `${l * 100}%`, width: `${(r - l) * 100}%` }}>
              <span>{lang === 'en' ? '85.6' : '85,6'} mm</span>
            </div>
            {line(l, moveL, t('edgeLeft'))}
            {line(r, moveR, t('edgeRight'))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex gap-2">
          {nudge(`${t('edgeLeft')}: ${t('nudgeLeft')}`, () => moveL(l - px), 'left')}
          {nudge(`${t('edgeLeft')}: ${t('nudgeRight')}`, () => moveL(l + px), 'right')}
        </div>
        <div className="flex gap-2">
          {nudge(`${t('edgeRight')}: ${t('nudgeLeft')}`, () => moveR(r - px), 'left')}
          {nudge(`${t('edgeRight')}: ${t('nudgeRight')}`, () => moveR(r + px), 'right')}
        </div>
      </div>
      <div className="lk-pd-use">
        <Button onClick={() => onUse(toFrame(l), toFrame(r))} icon={<Check className="h-5 w-5" />}>
          {t('useCard')}
        </Button>
        <button type="button" className="lk-more max-lg:text-white" onClick={onRetake}>
          <RefreshCw /> {t('retake')}
        </button>
      </div>
    </div>
  );
}
