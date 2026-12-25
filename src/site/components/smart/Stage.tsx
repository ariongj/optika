import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { lazyRetry } from '@/site/pages/lazy';
import { cn } from '@/lib/utils';
import type { SmartGlasses3DProps } from './three/SmartGlasses3D';
import { canWebGL, lightMode, posterOf } from './data';
import { useInView } from './ui';

/** three.js stays out of the page chunk: the model loads on demand (and is prefetched once the page is idle). */
const SmartGlasses3D = lazyRetry(() => import('./three/SmartGlasses3D'));
/** Whether the live glasses can and should come at all (a visitor who saves data keeps the picture). */
const comes = () => typeof window !== 'undefined' && canWebGL() && !lightMode();
/** Fetch the 3D component and its engine (three.js) together, before the stage mounts. */
export const preload3D = async () => {
  if (comes()) await Promise.all([import('./three/SmartGlasses3D'), import('./three/engine')]).catch(() => undefined);
};

interface StageProps extends Omit<SmartGlasses3DProps, 'poster' | 'className' | 'background'> {
  className?: string;
  /** The canvas only exists while the stage is within this margin of the viewport (one WebGL context per region). */
  margin?: string;
  /** Overlays (HUD lines, chips…) drawn over the canvas box. */
  children?: ReactNode;
}

/**
 * The real-time 3D smart glasses. The canvas is mounted only near the viewport; the model fades and scales in once
 * its first frame is drawn — no still image first. The poster (the same glasses, rendered beforehand, at the same place
 * and size) is only a fallback: shown without WebGL, on Save-Data/2G, or if the model hasn't drawn after a few seconds.
 */
export function Stage({ className, margin = '40% 0px', children, onReady, ...props }: StageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: false, margin, threshold: 0 });
  const [enabled] = useState(comes);
  const [ready, setReady] = useState(false);
  /** the model hasn't drawn in time (slow phone, slow network): show the still meanwhile */
  const [late, setLate] = useState(false);
  const live = enabled && near;

  // a remounted canvas has to draw again
  useEffect(() => {
    if (!live) setReady(false);
  }, [live]);
  useEffect(() => {
    if (!live || ready) return;
    const t = setTimeout(() => setLate(true), 4500);
    return () => clearTimeout(t);
  }, [live, ready]);
  const showPoster = !enabled || (late && !ready);

  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const handleReady = useCallback(() => {
    setReady(true);
    readyRef.current?.();
  }, []);

  // the poster's box is the one the live glasses fill (stage.ts, DEFAULT_FRAMING)
  const { fill = 0.74, fillHeight = 0.66, offsetX = 0, offsetY = 0 } = props.framing ?? {};
  const at = (x: number) => `${Math.round(x * 1000) / 10}%`;
  const box = { width: at(fill), height: at(fillHeight), left: at(0.5 + offsetX - fill / 2), top: at(0.5 - offsetY - fillHeight / 2) };

  return (
    <div ref={ref} className={cn('relative', className)}>
      {showPoster && (
        <img src={posterOf(props.variant ?? 'camera')} alt="" draggable={false} decoding="async" style={box} className="pointer-events-none absolute animate-fade-in object-contain select-none" />
      )}
      {live && (
        <Suspense fallback={null}>
          <SmartGlasses3D
            {...props}
            background="transparent"
            onReady={handleReady}
            className={cn(
              'absolute inset-0 h-full w-full transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(.16,1,.3,1)]',
              ready ? 'scale-100 opacity-100' : 'scale-[0.94] opacity-0',
            )}
          />
        </Suspense>
      )}
      {children}
    </div>
  );
}
