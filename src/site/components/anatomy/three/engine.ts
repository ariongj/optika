// Runs the exploded pair in a page: owns the canvas, follows the progress it is given, draws only when something changed,
// and stops when the stage is off screen or the tab is hidden. Loaded lazily by AnatomyStage (three.js comes with it).
import { keepSpare, takeSpare } from '@/site/components/smart/three/spare';
import { stationAt, type AnatomyPoints, type Station } from '../timeline';
import { clamp01 } from './curves';
import { NoStage, createAnatomyStage, type AnatomyStageGL, type StageView } from './stage';

export { NoStage };

export interface EngineProps extends StageView {
  progress: number;
  /** breathes slowly for a few seconds after each movement and leans towards the mouse (off: moves with the progress only) */
  lively: boolean;
  wantPoints: boolean;
}
export interface EngineCallbacks {
  onFirstFrame?: () => void;
  onPoints?: (points: AnatomyPoints, progress: number) => void;
  onLost?: () => void;
}
export interface AnatomyEngine {
  set(props: EngineProps): void;
  setProgress(p: number): void;
  /** frames drawn so far (tests: it must not grow at rest) */
  readonly frames: number;
  dispose(): void;
}

/** seconds of slow breathing after the last movement, then the picture rests and nothing is drawn any more */
const ALIVE_S = 4.5;
/** how much the pair may sway and lean at each station: freely when whole, hardly while a part explains itself */
const FREE: Partial<Record<Station, number>> = { whole: 1, burst: 1, frame: 0.6, close: 1 };
const damp = (cur: number, target: number, speed: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-speed * dt));

type Idle = (fn: () => void, hurry: boolean) => () => void;
/** one step per free moment; never more than a short wait, so it also gets done while the page scrolls. In a hurry (the
 *  visitor is looking at the empty stage) the steps follow each other at once, still with room for the page in between */
const whenIdle: Idle = (fn, hurry) => {
  if (!hurry && 'requestIdleCallback' in window) {
    const h = window.requestIdleCallback(fn, { timeout: 160 });
    return () => window.cancelIdleCallback(h);
  }
  const h = setTimeout(fn, hurry ? 0 : 24);
  return () => clearTimeout(h);
};

export function createAnatomyEngine(host: HTMLElement, initial: EngineProps, cb: EngineCallbacks): AnatomyEngine {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const phone = coarse && Math.min(window.screen.width, window.screen.height) < 820;
  const detail = phone ? 0.62 : 1;
  const key = `anatomy ${detail}`;
  const reused = takeSpare<AnatomyStageGL>(key);
  const canvas = reused?.canvas ?? document.createElement('canvas');
  if (!reused) {
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', pointerEvents: 'none' });
  }
  const stage = reused?.stage ?? createAnatomyStage(canvas, { detail });
  host.prepend(canvas);

  let props = initial;
  let disposed = false;
  let ready = false;
  let visible = true;
  let onScreen = false;
  let tabVisible = document.visibilityState !== 'hidden';
  let raf = 0;
  let last = 0;
  let clock = 0;
  let frames = 0;
  let first = true;
  let cancelStep: (() => void) | null = null;
  let cancelWarm: (() => void) | null = null;

  let p = clamp01(initial.progress);
  let target = p;
  let life = 0;
  let movedAt = 0;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };

  /* ------------------------------------------------------------ size and sharpness */
  // Phones 1.5, others up to 2, and never more than about 4 million pixels. If a device can't keep up while the scene moves,
  // it gets a little less sharp, twice at most.
  let quality = 1;
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    const cap = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2, Math.sqrt(4e6 / (w * h)));
    stage.setSize(w, h, Math.max(Math.min(1, cap), cap * quality));
    invalidate();
  };
  let slow = 0;
  let measured = 0;
  const watchSpeed = (ms: number, moving: boolean) => {
    if (!moving || ms > 250) {
      slow = measured = 0;
      return;
    }
    measured += 1;
    if (ms > 31) slow += 1;
    if (measured < 40) return;
    if (slow > 26 && quality > 0.7) {
      quality -= 0.17;
      resize();
    }
    slow = measured = 0;
  };

  /* ------------------------------------------------------------ frame */
  const running = () => ready && visible && tabVisible && !disposed;
  let ambientOnly = false;
  const frame = (now: number) => {
    raf = 0;
    if (!running()) return;
    // only the slow breathing: every other frame is enough
    if (ambientOnly && last && now - last < 31) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const gap = last ? now - last : 0;
    const dt = last ? Math.min(0.05, gap / 1000) : 1 / 60;
    last = now;
    clock += dt;

    // the scene follows the scroll closely, but never in steps; a far jump (skip link, reload) is flown through quickly
    const far = Math.abs(target - p);
    p = far < 2e-5 ? target : damp(p, target, far > 0.12 ? 5 : 11, dt);
    let moving = p !== target;

    const free = FREE[stationAt(p).id] ?? 0.25;
    if (moving) movedAt = clock;
    const alive = props.lively && clock - movedAt < ALIVE_S;
    life = Math.abs((alive ? 1 : 0) - life) < 0.004 ? (alive ? 1 : 0) : damp(life, alive ? 1 : 0, alive ? 1.6 : 2.2, dt);
    for (const [c, t] of [['x', 'tx'], ['y', 'ty']] as const) {
      const goal = lean[t] * free;
      if (Math.abs(goal - lean[c]) < 1e-4) lean[c] = goal;
      else {
        lean[c] = damp(lean[c], goal, 4, dt);
        moving = true;
      }
    }

    stage.render({
      progress: p,
      time: clock,
      life: life * free,
      leanX: lean.x + life * free * 0.05 * Math.sin(clock * 0.55),
      leanY: lean.y + life * free * 0.016 * Math.sin(clock * 0.8 + 1),
    });
    frames += 1;
    watchSpeed(gap, moving && !ambientOnly);
    if (first) {
      first = false;
      canvas.style.visibility = '';
      cb.onFirstFrame?.();
    }
    if (props.wantPoints) cb.onPoints?.(stage.project(p), p);
    ambientOnly = !moving && life > 0;
    if (moving || life > 0) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  function invalidate() {
    ambientOnly = false;
    if (raf || !running()) return;
    raf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ getting ready, a piece at a time */
  const start = () => {
    void stage.compile().then(() => {
      if (!disposed) warmOn();
    });
  };
  // graphics drivers finish a shader only when it is first drawn with: that happens here, unseen, not in the middle of the story
  const warmOn = () => {
    if (ready) return;
    cancelWarm?.();
    cancelWarm = whenIdle(() => {
      cancelWarm = null;
      if (disposed) return;
      if (!stage.warm()) return warmOn();
      ready = true;
      movedAt = clock;
      invalidate();
    }, onScreen);
  };
  const buildOn = () => {
    cancelStep = whenIdle(() => {
      cancelStep = null;
      if (disposed) return;
      const t = performance.now();
      let done = stage.build();
      while (!done && performance.now() - t < 7) done = stage.build();
      if (done) {
        resize();
        start();
      } else buildOn();
    }, onScreen);
  };

  /* ------------------------------------------------------------ surroundings */
  const io = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    last = 0;
    if (visible && !onScreen && cancelStep) {
      cancelStep();
      onScreen = true;
      buildOn();
    }
    onScreen = visible;
    if (visible) {
      movedAt = clock;
      invalidate();
    }
  });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const onTab = () => {
    tabVisible = document.visibilityState !== 'hidden';
    last = 0;
    if (tabVisible) invalidate();
  };
  document.addEventListener('visibilitychange', onTab);
  const onPointer = (e: PointerEvent) => {
    if (!props.lively || !visible || e.pointerType !== 'mouse') return;
    lean.tx = (e.clientX / window.innerWidth - 0.5) * 0.2;
    lean.ty = (e.clientY / window.innerHeight - 0.5) * 0.1;
    if (Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) < 0.004) return;
    movedAt = clock;
    invalidate();
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    ready = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    cb.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  stage.setView(initial);
  void document.fonts?.load('600 78px "JetBrains Mono Variable"', '0').then(() => {
    if (disposed) return;
    stage.redrawText();
    invalidate();
  });
  if (stage.built) {
    ready = true;
    resize();
  } else {
    canvas.style.visibility = 'hidden';
    buildOn();
  }

  return {
    get frames() {
      return frames;
    },
    set(next) {
      if (disposed) return;
      const view = next.shiftX !== props.shiftX || next.shiftY !== props.shiftY || next.zoom !== props.zoom;
      props = next;
      if (view) stage.setView(next);
      const t = clamp01(next.progress);
      if (view || t !== target) {
        target = t;
        invalidate();
      }
    },
    setProgress(v) {
      const t = clamp01(v);
      if (disposed || t === target) return;
      target = t;
      invalidate();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      cancelStep?.();
      cancelWarm?.();
      canvas.style.visibility = '';
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onTab);
      window.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (lost || !stage.built) {
        stage.dispose();
        canvas.remove();
      } else keepSpare(canvas, stage, key); // the next visit to the section takes this renderer over, model and all
    },
  };
}
