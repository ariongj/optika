// A round window, like a lens held over the page.
//   <LensWindow size={280}><img … /></LensWindow>                      a round picture with the edge of a lens
//   <LensWindow through drag size={220}><img … /></LensWindow>         over a picture: shows another copy of it (sharp, tinted …)
// `through`: the inside has the size of the box the window lies in (its offset parent) and always covers the same spot as the
// picture behind. Moving the window by a step moves the inside back by the same step: two transforms, no clip path, nothing
// is painted again.
import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { clamp, cn } from '@/lib/utils';

export interface LensHandle {
  /** Centre of the window, as parts of the box it lies in (0–1). `glide`: in 450 ms instead of at once. */
  move: (x: number, y: number, glide?: boolean) => void;
  /** Where it is now */
  at: () => { x: number; y: number };
}

interface Props {
  /** Diameter: px, or any CSS length */
  size?: number | string;
  through?: boolean;
  /** With `through`: how much larger the inside is than the picture behind */
  zoom?: number;
  /** With `through`: where the centre starts (0–1) */
  start?: [number, number];
  /** With `through`: can be moved with a finger, the mouse and the arrow keys */
  drag?: boolean;
  /** With `drag`: what is moved here, for screen readers */
  label?: string;
  onMove?: (x: number, y: number) => void;
  className?: string;
  children: ReactNode;
}

export const LensWindow = forwardRef<LensHandle, Props>(function LensWindow({ size = 220, through = false, zoom = 1, start = [0.5, 0.5], drag = false, label, onMove, className, children }, ref) {
  const lens = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const at = useRef({ x: start[0], y: start[1] });
  const box = useRef({ w: 0, h: 0, r: 0 });
  const grip = useRef<{ dx: number; dy: number } | null>(null);
  const told = useRef(onMove);
  told.current = onMove;

  const draw = useCallback(
    (glide = false) => {
      const a = lens.current;
      const b = inside.current;
      const { w, h, r } = box.current;
      if (!a || !b || !w) return;
      const x = at.current.x * w;
      const y = at.current.y * h;
      const time = glide && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transform var(--lk-open) var(--lk-ease)' : 'none';
      a.style.transition = time;
      b.style.transition = time;
      a.style.transform = `translate(${x - r}px, ${y - r}px)`;
      b.style.transform = `translate(${r - x * zoom}px, ${r - y * zoom}px) scale(${zoom})`;
    },
    [zoom],
  );
  const move = useCallback(
    (x: number, y: number, glide = false) => {
      at.current = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
      draw(glide);
      told.current?.(at.current.x, at.current.y);
    },
    [draw],
  );
  useImperativeHandle(ref, () => ({ move, at: () => at.current }), [move]);

  useLayoutEffect(() => {
    const a = lens.current;
    const parent = a?.offsetParent as HTMLElement | null;
    const b = inside.current;
    if (!through || !a || !b || !parent) return;
    const measure = () => {
      box.current = { w: parent.clientWidth, h: parent.clientHeight, r: a.offsetWidth / 2 };
      b.style.width = `${box.current.w}px`;
      b.style.height = `${box.current.h}px`;
      draw();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    ro.observe(a);
    return () => ro.disconnect();
  }, [through, draw]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    // it is held where it was taken, it does not jump to the finger
    grip.current = { dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drawn = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    const parent = (lens.current?.offsetParent as HTMLElement | null)?.getBoundingClientRect();
    if (!g || !parent) return;
    move((e.clientX - g.dx - parent.left) / parent.width, (e.clientY - g.dy - parent.top) / parent.height);
  };
  const up = () => {
    grip.current = null;
  };
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.12 : 0.04;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!by) return;
    e.preventDefault();
    move(at.current.x + by[0], at.current.y + by[1]);
  };

  const style = { '--size': typeof size === 'number' ? `${size}px` : size } as CSSProperties;
  if (!through)
    return (
      <div className={cn('lk-lens', className)} style={style}>
        <div className="inset-0 [&>img]:h-full [&>img]:w-full [&>img]:object-cover">{children}</div>
      </div>
    );
  return (
    <div
      ref={lens}
      className={cn('lk-lens absolute! left-0 top-0', drag && 'cursor-grab touch-none active:cursor-grabbing', className)}
      style={style}
      {...(drag ? { tabIndex: 0, role: 'application', 'aria-label': label, onPointerDown: down, onPointerMove: drawn, onPointerUp: up, onPointerCancel: up, onKeyDown: key } : { 'aria-hidden': true })}
    >
      <div ref={inside} className="left-0 top-0 origin-top-left">
        {children}
      </div>
    </div>
  );
});
