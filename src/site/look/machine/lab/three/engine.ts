// The glass of /optical-lab in a page: one canvas over the round photo window. It follows the progress it is given, draws
// only when something has changed, stops off screen, and lends its renderer to the next 3D scene of the site (spare.ts).
// Loaded lazily by ../Glass.tsx; three.js comes with it.
import * as THREE from 'three';
import { setGeometryDetail } from '@/site/components/smart/three/geometry';
import { keepSpare, takeSpare } from '@/site/components/smart/three/spare';
import { BACKDROP_GLSL, backdrop, backdropUniforms } from '@/site/components/anatomy/three/materials';
import { createStudio } from '@/site/components/anatomy/three/studio';
import { ENDS, GLASS_PHOTOS, stepAt } from '../steps';
import { MM, buildLab, type LabModel } from './model';
import { cropOf } from './paint';

/** This device can't show the live scene: the photos stay. */
export class NoStage extends Error {}

const FOV = 27;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);

/** Where the round window of the page is in the canvas, in px: the raw glass lies exactly over it. */
export interface Place {
  x: number;
  y: number;
  /** its diameter */
  size: number;
  /** how wide the finished pair may be, and where its middle is */
  pair: number;
  pairX: number;
  pairY: number;
}
export interface LabEngine {
  set(p: number): void;
  place(at: Place): void;
  /** pictures drawn so far (checks: the number must not grow at rest) */
  readonly frames: number;
  dispose(): void;
}

function drawnByProcessor(gl: WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(name);
}

interface Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly cam: THREE.PerspectiveCamera;
  readonly pivot: THREE.Group;
  model: LabModel | null;
  env: THREE.WebGLRenderTarget | null;
  steps: ReturnType<typeof buildLab> | null;
  photos: (THREE.Texture | null)[];
  dispose(): void;
}

function createStage(canvas: HTMLCanvasElement): Stage {
  const wanted: WebGLContextAttributes = { antialias: true, alpha: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'high-performance' };
  const context = canvas.getContext('webgl2', { ...wanted, failIfMajorPerformanceCaveat: true });
  if (!context) throw new NoStage('no WebGL');
  if (drawnByProcessor(context)) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw new NoStage('WebGL without a graphics chip');
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...wanted });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  const pivot = new THREE.Group();
  pivot.rotation.order = 'ZXY';
  scene.add(pivot);
  for (const [color, k, x, y, z] of [['#fff6ea', 1.7, -4, 6, 6], ['#ffffff', 1.7, 6, 3, -5], ['#dfe8ff', 1.0, -6, 2.5, -5]] as const) {
    const l = new THREE.DirectionalLight(color, k);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: backdropUniforms,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
      fragmentShader: `varying vec2 vUv;${BACKDROP_GLSL}\nvoid main() { gl_FragColor = vec4(backdropAt(vUv), 1.0); }`,
    }),
  );
  glow.frustumCulled = false;
  glow.renderOrder = -100;
  scene.add(glow);
  let gone = false;
  const stage: Stage = {
    renderer,
    scene,
    cam,
    pivot,
    model: null,
    env: null,
    steps: buildLab(),
    photos: GLASS_PHOTOS.map(() => null),
    dispose() {
      if (gone) return;
      gone = true;
      stage.model?.dispose();
      stage.env?.dispose();
      new Set(stage.photos).forEach((t) => t?.dispose());
      glow.geometry.dispose();
      glow.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  return stage;
}

const damp = (cur: number, target: number, speed: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-speed * dt));
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** the turn the raw glass takes once, when it takes the place of the photo: before that it is a picture, after it a thing */
const REST_YAW = -0.36;
const REST_PITCH = 0.1;
const WAKE_S = 1.5;

export function createLabEngine(host: HTMLElement, opts: { phone: boolean; place: Place; p: number; src: (path: string) => string; onReady: () => void; onLost: () => void }): LabEngine {
  const { phone } = opts;
  const detail = phone ? 0.62 : 1;
  const key = `lab ${detail}`;
  const reused = takeSpare<Stage>(key);
  const canvas = reused?.canvas ?? document.createElement('canvas');
  if (!reused) {
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', pointerEvents: 'none' });
  }
  const stage = reused?.stage ?? createStage(canvas);
  const { renderer, scene, cam, pivot } = stage;
  host.append(canvas);

  let place = opts.place;
  let p = opts.p;
  let width = 1;
  let height = 1;
  let frames = 0;
  let raf = 0;
  let last = 0;
  let ready = false;
  let disposed = false;
  let visible = true;
  let tab = document.visibilityState !== 'hidden';
  let told = false;
  let wake = 0;
  let dirty = true;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let cancel: (() => void) | null = null;

  /* ------------------------------------------------------------ one picture */
  const eye = new THREE.Vector3();
  const draw = () => {
    const m = stage.model!;
    const mm = m.scale(p, { window: place.size, pair: place.pair });
    const d = ((height * mm) / 2) * (MM / TAN);
    const wide = smooth(m.wide(p));
    cam.aspect = width / height;
    cam.near = Math.max(0.02, d * 0.06);
    cam.far = d + 6;
    cam.position.set(0, 0, d);
    // (where the frame has just closed around the glass the pair still stands half sideways and reaches further to the right)
    const reach = place.pair * 0.06 * wide * (1 - smooth((p - 0.86) / 0.1));
    const cx = (place.x + (place.pairX - reach - place.x) * wide) / width;
    const cy = (place.y + (place.pairY - place.y) * wide) / height;
    cam.setViewOffset(width, height, (0.5 - cx) * width, (0.5 - cy) * height, width, height);
    // the turn it rests in belongs to the raw glass alone
    const raw = smooth(wake) * (1 - smooth(p / 0.045));
    m.update(p, { eye: cam.position, aspect: cam.aspect, mmPerPx: mm });
    pivot.rotation.set(m.pivot.pitch + REST_PITCH * raw + lean.y, m.pivot.yaw + REST_YAW * raw + lean.x, 0);
    // (the eye, seen from the lens, needs the turn of this picture)
    m.update(p, { eye: eye.copy(cam.position), aspect: cam.aspect, mmPerPx: mm });
    // every step has its photo; the first one belongs to the raw glass
    const n = p <= 0 ? 0 : Math.max(1, stepAt(p));
    const show = (slot: 'a' | 'b', k: number) => {
      const tex = stage.photos[k] ?? stage.photos.find(Boolean) ?? null;
      m.through[slot].value = tex;
      m.through[slot === 'a' ? 'cropA' : 'cropB'].value.copy(cropOf(GLASS_PHOTOS[stage.photos[k] ? k : Math.max(0, stage.photos.findIndex(Boolean))]));
    };
    show('a', Math.max(0, n - 1));
    show('b', n);
    m.through.mixed.value = n === 0 ? 0 : smooth((p - ENDS[n - 1]) / 0.03);
    scene.updateMatrixWorld();
    backdrop.at.value.set(cx, 1 - cy);
    backdrop.aspect.value = cam.aspect;
    backdrop.power.value = 0.5 + 0.9 * wide;
    backdrop.dither.value = 1;
    backdrop.page.value.set(0, 0, 0, 0);
    renderer.getDrawingBufferSize(backdrop.size.value);
    renderer.render(scene, cam);
    frames += 1;
  };

  /* ------------------------------------------------------------ only while something changes */
  let quality = 1;
  let slow = 0;
  let seen = 0;
  const running = () => ready && visible && tab && !disposed;
  const frame = (now: number) => {
    raf = 0;
    if (!running()) return;
    const gap = last ? now - last : 0;
    const dt = last ? Math.min(0.05, gap / 1000) : 1 / 60;
    last = now;
    let moving = false;
    if (wake < 1 && told) {
      wake = Math.min(1, wake + dt / WAKE_S);
      moving = true;
    }
    for (const [c, t] of [['x', 'tx'], ['y', 'ty']] as const) {
      if (Math.abs(lean[t] - lean[c]) < 4e-4) lean[c] = lean[t];
      else {
        lean[c] = damp(lean[c], lean[t], 5, dt);
        moving = true;
      }
    }
    dirty = false;
    draw();
    // a device that cannot keep up gets a little less sharp, twice at most
    if (gap && gap < 250) {
      seen += 1;
      if (gap > 31) slow += 1;
      if (seen >= 40) {
        if (slow > 24 && quality > 0.7) {
          quality -= 0.17;
          resize();
        }
        seen = slow = 0;
      }
    }
    if (!told) {
      told = true;
      opts.onReady();
      moving = true;
    }
    if (moving || dirty) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const invalidate = () => {
    dirty = true;
    if (!raf && running()) raf = requestAnimationFrame(frame);
  };
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    const cap = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2, Math.sqrt(4e6 / (w * h)));
    renderer.setPixelRatio(Math.max(Math.min(1, cap), cap * quality));
    renderer.setSize(w, h, false);
    invalidate();
  };

  /* ------------------------------------------------------------ getting ready, a piece at a time */
  const later = (fn: () => void) => {
    if ('requestIdleCallback' in window) {
      const h = window.requestIdleCallback(fn, { timeout: 200 });
      return () => window.cancelIdleCallback(h);
    }
    const h = setTimeout(fn, 24);
    return () => clearTimeout(h);
  };
  const loader = new THREE.TextureLoader();
  const files = new Map<string, Promise<THREE.Texture>>();
  const photo = (k: number) => {
    const src = opts.src(GLASS_PHOTOS[k].src);
    let one = files.get(src);
    if (!one) {
      one = loader.loadAsync(src).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        return t;
      });
      files.set(src, one);
    }
    return one.then((t) => {
      if (disposed) return;
      stage.photos[k] = t;
      cancel = later(() => {
        if (disposed) return;
        renderer.initTexture(t);
        invalidate();
      });
    });
  };
  const start = async () => {
    // the first photo has to be there: the glass takes the place of the same picture in the page
    await photo(0).catch(() => undefined);
    if (disposed) return;
    resize();
    stage.model!.update(p, { eye: cam.position.set(0, 0, 3), aspect: 1, mmPerPx: 0.1 });
    // what is still hidden has to be ready too
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hidden.push(o);
      }
    });
    const compiled = renderer.compileAsync(scene, cam).catch(() => undefined);
    hidden.forEach((o) => (o.visible = false));
    await compiled;
    if (disposed) return;
    ready = true;
    invalidate();
    for (let k = 1; k < GLASS_PHOTOS.length; k += 1) await photo(k).catch(() => undefined);
  };
  const build = () => {
    cancel = later(() => {
      cancel = null;
      if (disposed) return;
      const t = performance.now();
      while (performance.now() - t < 7) {
        if (!stage.env) {
          stage.env = createStudio(renderer);
          scene.environment = stage.env.texture;
          break;
        }
        setGeometryDetail(detail);
        const r = stage.steps!.next();
        if (!r.done) continue;
        stage.steps = null;
        stage.model = r.value;
        pivot.add(r.value.root);
        void start();
        return;
      }
      build();
    });
  };

  /* ------------------------------------------------------------ surroundings */
  const io = new IntersectionObserver((list) => {
    visible = list[list.length - 1].isIntersecting;
    last = 0;
    if (visible) invalidate();
  });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const onTab = () => {
    tab = document.visibilityState !== 'hidden';
    last = 0;
    if (tab) invalidate();
  };
  document.addEventListener('visibilitychange', onTab);
  // under a mouse the glass leans a little; at rest nothing moves
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !visible || !ready) return;
    const tx = (e.clientX / window.innerWidth - 0.5) * 0.3;
    const ty = (e.clientY / window.innerHeight - 0.5) * 0.16;
    if (Math.abs(tx - lean.tx) + Math.abs(ty - lean.ty) < 0.002) return;
    lean.tx = tx;
    lean.ty = ty;
    invalidate();
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    ready = false;
    cancelAnimationFrame(raf);
    raf = 0;
    opts.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  if (stage.model) {
    ready = true;
    resize();
  } else build();

  return {
    get frames() {
      return frames;
    },
    set(v) {
      if (disposed || v === p) return;
      p = v;
      invalidate();
    },
    place(at) {
      place = at;
      invalidate();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      cancel?.();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onTab);
      window.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (lost || !ready || stage.photos.some((t) => !t)) {
        stage.dispose();
        canvas.remove();
      } else keepSpare(canvas, stage, key);
    },
  };
}
