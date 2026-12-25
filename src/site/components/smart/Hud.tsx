import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import type { SmartPart } from './three/SmartGlasses3D';
import { cn } from '@/lib/utils';

export type PartPoints = Partial<Record<SmartPart, { x: number; y: number; visible: boolean }>>;
export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export interface Callout {
  part: SmartPart;
  label: string;
  /** Small index shown before the label (default: its position, 01…) */
  tag?: string;
}
export interface HudHandle {
  update: (pts: PartPoints) => void;
}

/** Where each corner's label sits (fractions of the stage box): the edge that faces the glasses. */
const ANCHOR: Record<Corner, { x: number; y: number }> = {
  tl: { x: 0.24, y: 0.22 },
  tr: { x: 0.76, y: 0.19 },
  bl: { x: 0.22, y: 0.74 },
  br: { x: 0.78, y: 0.7 },
};
const CORNERS = Object.keys(ANCHOR) as Corner[];
const left = (c: Corner) => c === 'tl' || c === 'bl';

/** How well a label in that corner serves a part: near, and on the part's own side (else the line runs across a lens). */
function cost(p: { x: number; y: number }, c: Corner) {
  const a = ANCHOR[c];
  const across = left(c) ? p.x - 0.5 : 0.5 - p.x;
  return Math.hypot(p.x - a.x, (p.y - a.y) * 0.7) + (across > 0.06 ? 1 + across * 2 : 0);
}

/**
 * The corner for every callout: the best set for the parts that can be seen, the others in what is left. A set in use stays
 * until another one is clearly better, so that nothing jumps to and fro while the glasses turn.
 */
function place(list: Callout[], pts: PartPoints, now: Map<SmartPart, Corner>, corners: Corner[]) {
  const seen = list.filter((c) => pts[c.part]?.visible);
  const sum = (at: (c: Callout) => Corner | undefined) => seen.reduce((n, c) => n + (at(c) ? cost(pts[c.part]!, at(c)!) : 9), 0);
  let best: Corner[] = [];
  let least = Infinity;
  const walk = (set: Corner[], total: number) => {
    if (total >= least) return;
    if (set.length === seen.length) {
      best = set;
      least = total;
      return;
    }
    const p = pts[seen[set.length].part]!;
    for (const c of corners) if (!set.includes(c)) walk([...set, c], total + cost(p, c));
  };
  walk([], 0);
  const used = seen.map((c) => now.get(c.part));
  const keep = used.every((c, i) => c && used.indexOf(c) === i) && sum((c) => now.get(c.part)) < least + 0.3;
  const out = new Map<SmartPart, Corner>();
  seen.forEach((c, i) => out.set(c.part, keep ? now.get(c.part)! : best[i]));
  const free = corners.filter((c) => ![...out.values()].includes(c));
  for (const c of list) {
    if (out.has(c.part)) continue;
    const was = now.get(c.part);
    const to = was && free.includes(was) ? was : free[0];
    if (!to) continue;
    free.splice(free.indexOf(to), 1);
    out.set(c.part, to);
  }
  return out;
}

/**
 * HUD callouts that follow the 3D model: a dot on each part, a hairline to a mono label in the corner on the part's own side.
 * Positions arrive ~30×/s from the 3D component (`onParts`) and are written straight to the DOM — no React renders.
 * Below `xl` only the dots are drawn (the page shows compact chips instead of labels). `corners`: those that are free.
 */
export const Hud = forwardRef<HudHandle, { callouts: Callout[]; corners?: Corner[]; className?: string }>(function Hud({ callouts, corners = CORNERS, className }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const lines = useRef<(SVGPolylineElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const list = useRef(callouts);
  list.current = callouts;
  const last = useRef<PartPoints>({});
  const at = useRef(new Map<SmartPart, Corner>());
  /** a label changes its corner: it goes out here and comes up again there */
  const moving = useRef(0);
  /** the labels' sizes (fractions of the box), read once per set of callouts and size of the box */
  const sizes = useRef<{ w: number; h: number }[] | null>(null);

  const apply = (pts: PartPoints) => {
    const want = place(list.current, pts, at.current, corners);
    if (!sizes.current) {
      const { offsetWidth: bw = 1, offsetHeight: bh = 1 } = box.current ?? {};
      sizes.current = list.current.map((_, i) => ({ w: (labels.current[i]?.offsetWidth ?? 0) / (bw || 1), h: (labels.current[i]?.offsetHeight ?? 0) / (bh || 1) }));
    }
    list.current.forEach((c, i) => {
      const p = pts[c.part];
      const dot = dots.current[i];
      const line = lines.current[i];
      const label = labels.current[i];
      if (!dot || !line || !label) return;
      const to = want.get(c.part);
      const corner = at.current.get(c.part) ?? to;
      if (!p || !corner) {
        dot.style.opacity = line.style.opacity = label.style.opacity = '0';
        return;
      }
      at.current.set(c.part, corner);
      const leaves = corner !== to;
      if (leaves && !moving.current)
        moving.current = window.setTimeout(() => {
          moving.current = 0;
          at.current = place(list.current, last.current, at.current, corners);
          apply(last.current);
        }, 240);
      const a = ANCHOR[corner];
      const isLeft = left(corner);
      label.style.left = `${a.x * 100}%`;
      label.style.top = `${a.y * 100}%`;
      label.style.transform = `translate(${isLeft ? '-100%' : '0'}, -50%)`;
      dot.style.left = `${p.x * 100}%`;
      dot.style.top = `${p.y * 100}%`;
      const pt = (x: number, y: number) => `${Math.round(x * 10000) / 10},${Math.round(y * 10000) / 10}`;
      const { w, h } = sizes.current![i] ?? { w: 0, h: 0 };
      if (isLeft ? p.x <= a.x : p.x >= a.x) {
        // the part lies under (or over) its label: straight to the label's edge
        const x = isLeft ? Math.max(p.x, a.x - w + 0.012) : Math.min(p.x, a.x + w - 0.012);
        line.setAttribute('points', `${pt(p.x, p.y)} ${pt(x, a.y + (p.y > a.y ? h / 2 : -h / 2))}`);
      } else {
        const elbow = isLeft ? Math.min(p.x, a.x + 0.05) : Math.max(p.x, a.x - 0.05);
        line.setAttribute('points', `${pt(p.x, p.y)} ${pt(elbow, a.y)} ${pt(a.x, a.y)}`);
      }
      dot.style.opacity = p.visible ? '1' : '0';
      line.style.opacity = p.visible && !leaves ? '0.7' : '0';
      label.style.opacity = leaves ? '0' : p.visible ? '1' : '0.5';
    });
  };

  // a new set of callouts (variant switch) picks up the last known positions right away
  useLayoutEffect(() => {
    sizes.current = null;
    for (const part of at.current.keys()) if (!callouts.some((c) => c.part === part)) at.current.delete(part);
    apply(last.current);
  });
  useEffect(() => {
    const again = () => (sizes.current = null);
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('resize', again);
      window.clearTimeout(moving.current);
      moving.current = 0;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    update: (pts) => {
      last.current = pts;
      apply(pts);
    },
  }));

  return (
    <div ref={box} aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full overflow-visible xl:block">
        {callouts.map((c, i) => (
          <polyline
            key={c.part}
            ref={(el) => {
              lines.current[i] = el;
            }}
            fill="none"
            stroke="#d4af37"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            style={{ opacity: 0, transition: 'opacity .24s ease' }}
          />
        ))}
      </svg>
      {callouts.map((c, i) => (
        <span
          key={`l-${c.part}`}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className="sg-mono absolute hidden items-center gap-2 whitespace-nowrap rounded-md bg-[#0d0d0d]/60 px-2.5 py-1.5 text-[11px] text-white/90 ring-1 ring-white/15 backdrop-blur-md xl:inline-flex"
          style={{ opacity: 0, transition: 'opacity .24s ease' }}
        >
          <span className="text-[#d4af37]">{c.tag ?? String(i + 1).padStart(2, '0')}</span>
          {c.label}
        </span>
      ))}
      {callouts.map((c, i) => (
        <span
          key={`d-${c.part}`}
          ref={(el) => {
            dots.current[i] = el;
          }}
          className="sg-dot absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ecd892]"
          style={{ opacity: 0, transition: 'opacity .24s ease' }}
        />
      ))}
    </div>
  );
});
