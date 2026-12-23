// How far the lens is. Held: it runs on, nine seconds for the whole way. Let go: it glides to the end of the step it is in.
// Pressed once, or a step chosen by its name: it goes there by itself. Nothing runs while nothing changes.
import { ENDS } from './steps';

/** seconds for the whole way while the button is held */
const WHOLE = 9;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const land = (t: number) => 1 - (1 - t) ** 2.2;

export interface Run {
  /** 0 to 1 */
  readonly p: number;
  /** the button goes down … */
  hold(): void;
  /** … and up again */
  release(): void;
  /** to the end of the next step; from the end back to the start */
  next(): void;
  /** by whole steps, for the arrow keys */
  by(steps: 1 | -1): void;
  /** to the end of step 1 to 5, or 0 for the raw glass */
  to(step: number): void;
  dispose(): void;
}

export function createRun(show: (p: number) => void, still: () => boolean): Run {
  let p = 0;
  let raf = 0;
  let last = 0;
  let held = false;
  let glide: { from: number; to: number; ms: number; at: number; curve: (t: number) => number } | null = null;

  const put = (v: number) => {
    p = clamp(v);
    show(p);
  };
  const tick = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (held) {
      put(p + dt / WHOLE);
      if (p >= 1) held = false;
    } else if (glide) {
      glide.at += dt * 1000;
      const t = clamp(glide.at / glide.ms);
      put(glide.from + (glide.to - glide.from) * glide.curve(t));
      if (t >= 1) glide = null;
    }
    if (held || glide) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const start = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const go = (to: number, ms: number, curve = ease) => {
    held = false;
    if (still()) {
      glide = null;
      put(to);
      return;
    }
    glide = { from: p, to, ms, at: 0, curve };
    start();
  };
  /** the end of the step that lies ahead */
  const ahead = () => ENDS.find((e) => e > p + 0.004) ?? 1;
  const behind = () => [...ENDS].reverse().find((e) => e < p - 0.004) ?? 0;
  /** by itself it takes a little longer than under the button, but never long */
  const time = (to: number) => Math.min(2900, 700 + (Math.abs(to - p) * WHOLE * 1000) / 1.15);

  return {
    get p() {
      return p;
    },
    hold() {
      if (still()) return;
      if (p >= 1) put(0);
      glide = null;
      held = true;
      start();
    },
    release() {
      if (!held) return;
      const to = ENDS.find((e) => e >= p - 0.002) ?? 1;
      // as fast as it was running, and softly to a stop
      go(to, 260 + ((to - p) * WHOLE * 1000) / 1.5, land);
    },
    next: () => (p >= 0.999 ? go(0, 900) : go(ahead(), time(ahead()))),
    by: (steps) => (steps > 0 ? p < 0.999 && go(ahead(), time(ahead())) : go(behind(), 900)),
    to(step) {
      const at = ENDS[step];
      go(at, at > p ? time(at) : 1100);
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      held = false;
      glide = null;
    },
  };
}
