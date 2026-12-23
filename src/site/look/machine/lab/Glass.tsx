// The live glass over the round window of /optical-lab. Loaded after the first paint; until its first picture is there, and
// wherever it cannot run, the photos in the window tell the same story.
import { useEffect, useRef, type RefObject } from 'react';
import { NoStage, createLabEngine, type LabEngine, type Place } from './three/engine';

export default function Glass({ window: win, start, engine, onReady, onGone }: { window: RefObject<HTMLElement | null>; start: number; engine: RefObject<LabEngine | null>; onReady: () => void; onGone: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const call = useRef({ onReady, onGone });
  call.current = { onReady, onGone };
  useEffect(() => {
    const el = host.current;
    const round = win.current;
    if (!el || !round) return;
    const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
    const measure = (): Place => {
      const a = el.getBoundingClientRect();
      const r = round.getBoundingClientRect();
      const x = r.left - a.left + r.width / 2;
      const y = r.top - a.top + r.height / 2;
      // the pair is as wide as the place beside the words allows (where the glass stands over the words: the whole width)
      const side = x > a.width * 0.6;
      const left = side ? a.width * 0.44 : 0;
      const pair = side ? Math.min(940, (a.width - left) * 0.84) : a.width * 0.94;
      return { x, y, size: r.width, pair, pairX: side ? left + (a.width - left) * 0.47 : a.width * 0.52, pairY: y };
    };
    let mine: LabEngine;
    try {
      mine = createLabEngine(el, {
        phone,
        place: measure(),
        p: start,
        src: (path) => (phone || innerWidth < 700 ? path.replace(/\.webp$/, '-sm.webp') : path),
        onReady: () => call.current.onReady(),
        onLost: () => call.current.onGone(),
      });
    } catch (e) {
      if (!(e instanceof NoStage)) console.warn(e);
      call.current.onGone();
      return;
    }
    engine.current = mine;
    if (import.meta.env.DEV || location.hostname === 'localhost') (el as HTMLDivElement & { engine?: LabEngine }).engine = mine;
    const ro = new ResizeObserver(() => mine.place(measure()));
    ro.observe(round);
    ro.observe(el);
    return () => {
      ro.disconnect();
      engine.current = null;
      mine.dispose();
    };
    // (one engine for as long as the opening stands)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={host} className="lk-machine-lab-gl" aria-hidden />;
}
