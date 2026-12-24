// Real-time 3D smart glasses (three.js) in the page. This module itself is light: the three.js engine is loaded with a dynamic
// import on mount, so even a static import of the types below never pulls three.js into the main bundle.
//
// It lies over the whole box of its parent and fades in once the glasses are drawn. The page moves the glasses itself, without
// React in between: it keeps `engine` and calls `engine.current.set(…)` with everything the engine should show (EngineProps).
import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@/lib/utils';
import type { EngineProps, SmartEngine } from './engine';
import type { SmartPartPoints } from './types';

export type { EngineProps, SmartEngine } from './engine';
export type {
  SmartBackground,
  SmartColorway,
  SmartFraming,
  SmartGlasses3DProps,
  SmartPart,
  SmartPartPoint,
  SmartPartPoints,
  SmartShape,
  SmartVariant,
} from './types';
export { SMART_PARTS, partsForVariant } from './types';

export default function SmartGlasses3D({
  first,
  engine: out,
  eager = true,
  className,
  onReady,
  onGone,
  onParts,
}: {
  /** what the first picture shows; asked for when the engine is there */
  first: () => EngineProps;
  engine: RefObject<SmartEngine | null>;
  /** right after the first paint, not when the browser has nothing else to do */
  eager?: boolean;
  className?: string;
  /** the glasses are drawn */
  onReady?: () => void;
  /** no WebGL, or it was taken away: a picture has to do */
  onGone?: () => void;
  onParts?: (pts: SmartPartPoints) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const calls = useRef({ first, onReady, onGone, onParts });
  calls.current = { first, onReady, onGone, onParts };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let off = false;
    let engine: SmartEngine | null = null;
    // Download the engine now, build the scene once the page has painted: a still picture of the glasses is on screen
    // meanwhile. No separate WebGL probe (it costs a context of its own).
    let handle = 0;
    const idle = !eager && 'requestIdleCallback' in window;
    const wait = (then: () => void) => (handle = idle ? window.requestIdleCallback(then, { timeout: 2500 }) : (setTimeout(then, 0) as unknown as number));
    import('./engine')
      .then((m) => new Promise<typeof m>((resolve) => wait(() => resolve(m))))
      .then(({ createSmartEngine }) => {
        if (off) return;
        engine = createSmartEngine(el, calls.current.first(), {
          onFirstFrame: () => {
            if (off) return;
            setReady(true);
            calls.current.onReady?.();
          },
          onParts: (pts) => {
            if (!off) calls.current.onParts?.(pts);
          },
          onLost: () => {
            if (!off) calls.current.onGone?.();
          },
        });
        out.current = engine;
        // (the checks count its frames)
        if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') (el as HTMLElement & { engine?: SmartEngine }).engine = engine;
      })
      .catch(() => {
        if (!off) calls.current.onGone?.();
      });
    return () => {
      off = true;
      if (idle) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
      engine?.dispose();
      out.current = null;
    };
  }, [eager, out]);

  return <div ref={host} aria-hidden className={cn('absolute inset-0 overflow-hidden transition-opacity duration-300', className)} style={{ opacity: ready ? 1 : 0 }} data-3d={ready ? 'live' : 'wait'} />;
}
