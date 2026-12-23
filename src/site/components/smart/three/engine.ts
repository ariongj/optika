// Live engine: owns the canvas, render loop (on demand: nothing is drawn while nothing moves), visibility / tab pausing,
// pointer + touch rotation with inertia, eased explode / highlight transitions and throttled part projection. Loaded lazily by
// SmartGlasses3D.
import type { SmartFinish } from './materials';
import { keepSpare, takeSpare } from './spare';
import { createStage, DEFAULT_FRAMING, type Stage, type StageFraming, type StagePose } from './stage';
import { SMART_PARTS, type SmartBackground, type SmartColorway, type SmartPart, type SmartPartPoints, type SmartShape, type SmartVariant } from './types';

export interface EngineProps {
  variant: SmartVariant;
  colorway: SmartColorway;
  /** matt acetate, or the metal of thin rims */
  finish?: SmartFinish;
  shape?: SmartShape;
  exploded: number;
  spread: number;
  zoom: number;
  /** null: the pose of the framing (restYaw, restPitch) */
  rotation: { yaw: number; pitch: number } | null;
  /** the first time they are seen, the glasses turn a little to and fro: they are not a picture. Once. */
  greet: boolean;
  interactive: boolean;
  activePart: SmartPart | null;
  showDisplayHud: boolean;
  background: SmartBackground;
  framing?: Partial<StageFraming>;
  wantParts: boolean;
  /** other glasses to get ready in idle time (see Stage.prepare) */
  prepare: { variant: SmartVariant; colorway: SmartColorway; finish?: SmartFinish }[];
  /** another number: the glasses swing into their place from the side */
  swing?: number;
  /** how dark the lenses are, 0 (clear) to 1; left out: as the model comes */
  tint?: number;
}

export interface EngineCallbacks {
  onFirstFrame?: () => void;
  onParts?: (pts: SmartPartPoints) => void;
  onLost?: () => void;
}

export interface SmartEngine {
  set(props: EngineProps): void;
  readonly frames: number;
  dispose(): void;
}

/** how long the glasses greet, and how long the light of a chosen part moves (seconds) */
const GREET = 2.8;
const LIT = 2.4;

const damp = (cur: number, target: number, speed: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-speed * dt));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function createSmartEngine(host: HTMLElement, initial: EngineProps, cb: EngineCallbacks): SmartEngine {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.screen.width, window.screen.height) < 820;
  const dprCap = coarse && small ? 1.5 : 2;
  // phones: lighter geometry (rings / sides / triangles × 0.65) — the model builds much faster, no visible difference
  const stageOpts = { antialias: true, shadowRes: coarse ? 256 : 512, detail: coarse && small ? 0.65 : 1 };
  const spareKey = `smart ${JSON.stringify(stageOpts)}`;
  const reused = takeSpare<Stage>(spareKey);

  const canvas = reused?.canvas ?? document.createElement('canvas');
  if (!reused) {
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', outline: 'none', userSelect: 'none', webkitUserSelect: 'none' });
  }
  host.prepend(canvas);
  const stage = reused?.stage ?? createStage(canvas, stageOpts);

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reducedQuery.matches;

  let props = initial;
  let disposed = false;
  let visible = true;
  let tabVisible = document.visibilityState !== 'hidden';
  let raf = 0;
  let last = 0;
  let clock = 0;
  let firstFrame = false;
  let lastPartsAt = -1;
  let partsDirty = true;

  // animated state
  let exploded = initial.exploded;
  let spread = initial.spread;
  let zoom = initial.zoom;
  const highlight: Record<SmartPart, number> = { camera: 0, led: 0, speaker: 0, mics: 0, touch: 0, battery: 0, display: 0, hinge: 0 };
  let hud = initial.showDisplayHud ? 1 : 0;
  const restYaw = () => props.framing?.restYaw ?? DEFAULT_FRAMING.restYaw;
  const restPitch = () => props.framing?.restPitch ?? DEFAULT_FRAMING.restPitch;
  let baseYaw = initial.rotation ? initial.rotation.yaw : restYaw();
  let basePitch = initial.rotation ? initial.rotation.pitch : restPitch();
  let userYaw = 0;
  let userPitch = 0;
  let velYaw = 0;
  let velPitch = 0;
  let lastInteract = -10;
  /** seconds into the greeting (GREET: over) */
  let greeting = initial.greet ? -0.5 : GREET;
  let hello = 0;
  /** the light of a chosen part moves for a moment, then it stands still: nothing is drawn while nothing changes */
  let litUntil = 0;
  let litTime = 0;
  let tint = initial.tint;

  const lookKey = (p: EngineProps) => `${p.variant}|${p.colorway}|${p.finish ?? ''}|${p.shape ?? ''}|${p.background}`;
  const framingKey = (f?: Partial<StageFraming>) => JSON.stringify(f ?? {});
  let currentLook = '';
  let currentFraming = '';
  /** shader compiles in flight: no frame is drawn meanwhile (drawing would compile them synchronously) */
  let compiling = 0;
  const precompile = () => {
    compiling++;
    void stage.compile().then(() => {
      compiling--;
      if (disposed) return;
      partsDirty = true;
      invalidate();
    });
  };

  const applyLook = () => {
    const k = lookKey(props);
    if (k !== currentLook) {
      currentLook = k;
      stage.setLook({ variant: props.variant, colorway: props.colorway, finish: props.finish, shape: props.shape, background: props.background });
      precompile();
    }
    const fk = framingKey(props.framing);
    if (fk !== currentFraming) {
      currentFraming = fk;
      stage.setFraming({ ...DEFAULT_FRAMING, ...props.framing });
    }
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    stage.setSize(w, h, Math.min(window.devicePixelRatio || 1, dprCap));
    partsDirty = true;
    invalidate();
  };

  /** advances animation; returns true while anything still moves */
  const step = (dt: number) => {
    let moving = false;

    // explode
    const te = clamp(props.exploded, 0, 1);
    exploded = Math.abs(te - exploded) < 1e-4 ? te : damp(exploded, te, reduced ? 30 : 9, dt);
    if (exploded !== te) moving = true;

    // explode distance and camera fly-in ease too (scroll moves them in steps)
    const ts = Math.max(0, props.spread);
    spread = Math.abs(ts - spread) < 1e-3 ? ts : damp(spread, ts, reduced ? 30 : 6, dt);
    const tz = clamp(props.zoom, 0, 1);
    zoom = Math.abs(tz - zoom) < 1e-3 ? tz : damp(zoom, tz, reduced ? 30 : 5.5, dt);
    if (spread !== ts || zoom !== tz) moving = true;

    // the lenses darken more slowly than they clear, as real ones do
    if (props.tint !== undefined || tint !== undefined) {
      const own = stage.ownTint();
      const to = props.tint ?? own;
      const from = tint ?? own;
      tint = Math.abs(to - from) < 0.002 ? to : damp(from, to, reduced ? 30 : to > from ? 2.2 : 7, dt);
      if (tint !== to) moving = true;
      else if (props.tint === undefined) tint = undefined;
    }

    // highlights
    for (const p of SMART_PARTS) {
      const t = props.activePart === p ? 1 : 0;
      const v = Math.abs(t - highlight[p]) < 0.002 ? t : damp(highlight[p], t, 7, dt);
      if (v !== t) moving = true;
      highlight[p] = v;
    }
    const th = props.showDisplayHud ? 1 : 0;
    hud = Math.abs(th - hud) < 0.002 ? th : damp(hud, th, 5, dt);
    if (hud !== th) moving = true;

    // rotation
    const dragging = drag?.active ?? false;
    if (!dragging) {
      if (Math.abs(velYaw) > 0.005 || Math.abs(velPitch) > 0.005) {
        userYaw += velYaw * dt;
        userPitch = clamp(userPitch + velPitch * dt, -0.55, 0.55);
        const k = Math.exp(-3.8 * dt);
        velYaw *= k;
        velPitch *= k;
        moving = true;
      } else {
        velYaw = 0;
        velPitch = 0;
      }
    } else moving = true;

    const ty = props.rotation ? props.rotation.yaw : restYaw();
    const tp = props.rotation ? props.rotation.pitch : restPitch();
    // where the page turns the glasses itself, what the visitor turned goes back after a moment
    if (props.rotation && !dragging && (Math.abs(userYaw) > 1e-3 || Math.abs(userPitch) > 1e-3)) {
      if (clock - lastInteract > 1.6) {
        userYaw = damp(userYaw, 0, 2.4, dt);
        userPitch = damp(userPitch, 0, 2.4, dt);
      }
      moving = true;
    }
    const ny = Math.abs(ty - baseYaw) < 5e-4 ? ty : damp(baseYaw, ty, reduced ? 30 : 5.5, dt);
    const np = Math.abs(tp - basePitch) < 5e-4 ? tp : damp(basePitch, tp, reduced ? 30 : 5.5, dt);
    if (ny !== ty || np !== tp) moving = true;
    baseYaw = ny;
    basePitch = np;

    // the greeting: one slow turn to the side and back, given up as soon as the visitor does something
    if (greeting < GREET) {
      if (reduced || !props.greet || dragging || props.rotation) {
        greeting = GREET;
        // (it goes on from where the glasses are)
        userYaw += hello;
        hello = 0;
        moving = true;
      } else {
        greeting = Math.min(GREET, greeting + dt);
        const g = Math.max(0, greeting) / GREET;
        hello = 0.34 * Math.sin(g * Math.PI * 2) * (1 - g) * Math.min(1, g * 5);
        if (greeting < GREET) moving = true;
      }
    }

    if (clock < litUntil && !reduced) {
      litTime += dt;
      moving = true;
    }

    const pose: StagePose = {
      yaw: baseYaw + userYaw + hello,
      pitch: clamp(basePitch + userPitch, -0.7, 0.7),
      lift: 0,
      exploded,
      spread,
      focus: { part: props.activePart, amount: zoom },
      highlight,
      hud,
      led: 0,
      time: litTime,
      clock,
      reduced,
      tint,
    };
    return { moving, pose };
  };

  /** frames drawn so far (the checks count them) */
  let frames = 0;
  const frame = (now: number) => {
    raf = 0;
    if (disposed || !running() || compiling) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    clock += dt;
    const { moving: moves, pose } = step(dt);
    // (the camera may still be on its way to a part)
    const moving = !stage.apply(pose) || moves;
    stage.render();
    frames++;
    if (!firstFrame) {
      firstFrame = true;
      cb.onFirstFrame?.();
      prepareNext();
    }
    if (props.wantParts && cb.onParts && (partsDirty || moving)) {
      if (!moving || now - lastPartsAt > 33) {
        lastPartsAt = now;
        partsDirty = false;
        cb.onParts(stage.project(pose));
      }
    }
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  /* ------------------------------------------------------------ prepared variants */
  // One build step (a part of the model) per idle period — more while the period lasts — so getting the next variant
  // ready never blocks scrolling for long; at most 0.4 s apart, so it keeps going while the reader scrolls.
  let prepareHandle = 0;
  let preparing: { step(): boolean } | null = null;
  const idle = (fn: (d?: IdleDeadline) => void) =>
    'requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 400 }) : (setTimeout(fn, 100) as unknown as number);
  const cancelIdle = (h: number) => ('cancelIdleCallback' in window ? window.cancelIdleCallback(h) : clearTimeout(h));
  const prepareNext = () => {
    if (disposed || prepareHandle) return;
    if (!preparing) {
      for (const v of props.prepare) {
        if (v.variant === props.variant && v.colorway === props.colorway && v.finish === props.finish) continue;
        preparing = stage.prepare(v);
        if (preparing) break;
      }
      if (!preparing) return;
    }
    prepareHandle = idle((deadline) => {
      prepareHandle = 0;
      if (disposed || !preparing) return;
      let done = preparing.step();
      while (!done && deadline && deadline.timeRemaining() > 10) done = preparing.step();
      if (done) preparing = null;
      prepareNext();
    });
  };

  const running = () => visible && tabVisible && !disposed;
  function invalidate() {
    if (raf || !running() || compiling) return;
    raf = requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- input */
  let drag: { id: number; x0: number; y0: number; x: number; y: number; t: number; active: boolean; mouse: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    if (!props.interactive) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const mouse = e.pointerType === 'mouse';
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, active: mouse, mouse };
    if (mouse) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      canvas.style.cursor = 'grabbing';
    }
    velYaw = 0;
    velPitch = 0;
    lastInteract = clock;
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      const tx = e.clientX - drag.x0;
      const ty = e.clientY - drag.y0;
      if (Math.abs(ty) > 8 && Math.abs(ty) >= Math.abs(tx)) {
        drag = null; // vertical intent: leave it to the page scroll
        return;
      }
      if (Math.abs(tx) < 7) return;
      drag.active = true;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const dts = Math.max(0.008, (e.timeStamp - drag.t) / 1000);
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.t = e.timeStamp;
    const k = (Math.PI * 1.15) / Math.max(360, canvas.clientWidth);
    userYaw += dx * k;
    if (drag.mouse) userPitch = clamp(userPitch + dy * k * 0.55, -0.55, 0.55);
    velYaw = damp(velYaw, (dx * k) / dts, 0.6, 1);
    velPitch = drag.mouse ? damp(velPitch, (dy * k * 0.55) / dts, 0.6, 1) : 0;
    lastInteract = clock;
    if (e.cancelable && !drag.mouse) e.preventDefault();
    invalidate();
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.t > 90) {
      velYaw = 0;
      velPitch = 0;
    }
    drag = null;
    canvas.style.cursor = props.interactive ? 'grab' : '';
    lastInteract = clock;
    invalidate();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const syncInteractive = () => {
    canvas.style.touchAction = props.interactive ? 'pan-y' : 'auto';
    canvas.style.cursor = props.interactive ? 'grab' : '';
    host.style.touchAction = props.interactive ? 'pan-y' : '';
  };

  /* ---------------------------------------------------------------- lifecycle */
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((en) => en.isIntersecting);
      if (visible) {
        last = 0;
        invalidate();
      }
    },
    { rootMargin: '80px' },
  );
  io.observe(host);
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  const onVis = () => {
    tabVisible = document.visibilityState !== 'hidden';
    if (tabVisible) {
      last = 0;
      invalidate();
    }
  };
  document.addEventListener('visibilitychange', onVis);
  const onReduced = () => {
    reduced = reducedQuery.matches;
    invalidate();
  };
  reducedQuery.addEventListener('change', onReduced);
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    cb.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  applyLook();
  syncInteractive();
  resize();
  invalidate();

  return {
    get frames() {
      return frames;
    },
    set(next) {
      if (disposed) return;
      if (next.activePart && next.activePart !== props.activePart) litUntil = clock + LIT;
      if (next.swing !== props.swing && !reduced) {
        baseYaw -= 1.15;
        greeting = GREET;
        hello = 0;
      }
      const hand = next.interactive !== props.interactive;
      props = next;
      applyLook();
      if (hand) syncInteractive();
      partsDirty = true;
      invalidate();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (prepareHandle) cancelIdle(prepareHandle);
      prepareHandle = 0;
      preparing = null;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      reducedQuery.removeEventListener('change', onReduced);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (lost) {
        stage.dispose(); // frees GPU resources and the context once any shader compile has settled
        canvas.remove();
      } else keepSpare(canvas, stage, spareKey); // the next stage on the page takes over this renderer
    },
  };
}
