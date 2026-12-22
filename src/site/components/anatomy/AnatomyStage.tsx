// The exploded pair of glasses as a React component. This module is light: three.js and the scene come with a dynamic
// import once the stage nears the screen, and the WebGL canvas exists only while it is near. Without WebGL, on Save-Data
// or 2G, and with "reduce motion", the same story is told with stills rendered from the same model.
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { cn } from '@/lib/utils';
import { canWebGL, lightMode } from '@/site/components/smart/data';
import { STATIONS, stationAt, stillFor, type AnatomyPoints, type Station } from './timeline';
import type { AnatomyEngine, EngineProps } from './three/engine';

export interface AnatomyHandle {
  /** 0..1 over the whole story. Cheap: call it from a scroll handler, no React render involved. */
  setProgress(progress: number): void;
}

export interface AnatomyStageProps {
  /** 0..1 over the whole story (see timeline.ts: `at`, `stationAt`, `bestProgress`). For scrubbing prefer the ref. */
  progress?: number;
  ref?: Ref<AnatomyHandle>;
  /** the first live frame is on screen */
  onReady?: () => void;
  /** where the parts are on the canvas (0..1 from the top left), once per drawn frame: move labels here, by style, not by state */
  onPoints?: (points: AnatomyPoints, progress: number) => void;
  /** true while the live scene is what the visitor sees, false while it is a still picture */
  onLive?: (live: boolean) => void;
  /** picture shown until the first live frame, and whenever there is no live scene. Default: the still of the station */
  poster?: string;
  posterMobile?: string;
  className?: string;
  /** accessible name; without it the stage is decorative */
  label?: string;
  /** moves the pair on the stage, in shares of its width / height (+ = right / up), on top of its own framing */
  shiftX?: number;
  shiftY?: number;
  /** size of the pair (1 = as designed) */
  zoom?: number;
  /** slow breathing after each movement and a slight lean towards the mouse */
  lively?: boolean;
  /** how far outside the screen the scene is created (IntersectionObserver margin) */
  margin?: string;
  /** false: always the stills */
  live?: boolean;
}

/** Fetches the scene's code ahead of time (it is about to be needed). */
export const preloadAnatomy = () => import('./three/engine').then(() => undefined, () => undefined);

const REDUCED = '(prefers-reduced-motion: reduce)';
/** set once the device has turned out to have no usable WebGL: it is not asked again */
let hopeless = false;

/** Whether this visitor gets the live scene (otherwise: stills and text). */
export const anatomyCanRun = () => !hopeless && canWebGL() && !lightMode() && !window.matchMedia(REDUCED).matches;

function useCanRun(wanted: boolean) {
  const [can, setCan] = useState(() => typeof window !== 'undefined' && anatomyCanRun());
  useEffect(() => {
    const q = window.matchMedia(REDUCED);
    const on = () => setCan(anatomyCanRun());
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return can && wanted;
}

/** The still of a station, or nothing for a station without one. */
function Still({ station, src, srcMobile, shown }: { station: Station; src?: string; srcMobile?: string; shown: boolean }) {
  return (
    <picture>
      {(srcMobile || !src) && <source media="(orientation: portrait)" srcSet={srcMobile ?? stillFor(station, true)} />}
      <img
        src={src ?? stillFor(station)}
        alt=""
        draggable={false}
        decoding="async"
        className={cn('pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 portrait:object-top [@media(min-aspect-ratio:1/1)_and_(max-aspect-ratio:2/1)]:object-cover select-none', shown ? 'opacity-100' : 'opacity-0')}
      />
    </picture>
  );
}

export default function AnatomyStage({
  progress = 0,
  ref,
  onReady,
  onPoints,
  onLive,
  poster,
  posterMobile,
  className,
  label,
  shiftX = 0,
  shiftY = 0,
  zoom = 1,
  lively = true,
  margin = '70% 0px',
  live: wanted = true,
}: AnatomyStageProps) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<AnatomyEngine | null>(null);
  const can = useCanRun(wanted);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  /** the scene is taking its time (slow phone or network): the still helps out meanwhile */
  const [late, setLate] = useState(false);
  const run = can && near && !failed;

  const at = useRef(progress);
  const [station, setStation] = useState<Station>(() => stationAt(progress).id);
  const cbs = useRef({ onReady, onPoints, onLive });
  cbs.current = { onReady, onPoints, onLive };
  const props = useRef<EngineProps>(null!);
  props.current = { progress: at.current, shiftX, shiftY, zoom, lively, wantPoints: !!onPoints };

  const move = useCallback((p: number) => {
    at.current = p;
    engine.current?.setProgress(p);
    setStation(stationAt(p).id); // React drops it when it is the same station
  }, []);
  useImperativeHandle(ref, () => ({ setProgress: move }), [move]);
  useEffect(() => move(progress), [progress, move]);
  useEffect(() => engine.current?.set({ ...props.current, progress: at.current }), [shiftX, shiftY, zoom, lively, onPoints]);

  // near the screen? Leaving it also clears a failure: the next visit may try again
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const now = entries[entries.length - 1].isIntersecting;
        setNear(now);
        if (!now && !hopeless) setFailed(false);
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);

  useEffect(() => {
    const el = host.current;
    if (!run || !el) return;
    let gone = false;
    let made: AnatomyEngine | null = null;
    // waiting counts only while the visitor looks at the stage: off screen nothing is drawn, however ready it is
    const since = performance.now();
    let slow = 0;
    const watch = new IntersectionObserver((entries) => {
      window.clearTimeout(slow);
      if (entries[entries.length - 1].isIntersecting) slow = window.setTimeout(() => setLate(true), Math.max(400, 1800 - (performance.now() - since)));
    });
    watch.observe(el);
    const enough = () => {
      watch.disconnect();
      window.clearTimeout(slow);
    };
    import('./three/engine')
      .then(({ createAnatomyEngine, NoStage }) => {
        if (gone) return;
        try {
          // (the page may have been scrolled on since the last render)
          made = createAnatomyEngine(el, { ...props.current, progress: at.current }, {
            onFirstFrame: () => {
              if (gone) return;
              enough();
              setReady(true);
              cbs.current.onReady?.();
            },
            onPoints: (pts, p) => cbs.current.onPoints?.(pts, p),
            onLost: () => {
              if (!gone) setFailed(true);
            },
          });
        } catch (e) {
          hopeless = e instanceof NoStage;
          throw e;
        }
        engine.current = made;
        // debugging and tests only: how many frames have been drawn
        if (import.meta.env.DEV) Object.assign(el, { anatomyEngine: made });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      enough();
      made?.dispose();
      engine.current = null;
      setReady(false);
      setLate(false);
    };
  }, [run]);

  const isLive = run && ready;
  useEffect(() => cbs.current.onLive?.(isLive), [isLive]);

  const still = !can || failed || !!poster || late;
  // neighbours are mounted too, so stepping from one station to the next fades instead of blinking
  const k = STATIONS.findIndex((s) => s.id === station);
  const around = poster ? [station] : STATIONS.slice(Math.max(0, k - 1), k + 2).map((s) => s.id);

  return (
    <div
      ref={host}
      className={cn(!/(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className ?? '') && 'relative', 'overflow-hidden', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-live={isLive || undefined}
    >
      {still && near && around.map((s) => <Still key={s} station={s} src={poster} srcMobile={posterMobile} shown={s === station && !isLive} />)}
    </div>
  );
}
