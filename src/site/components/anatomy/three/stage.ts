// The picture: renderer, studio light, backdrop glow and camera for the exploded pair. Shared by the live engine and by
// the script that renders the stills, so both show exactly the same scene.
import * as THREE from 'three';
import { setGeometryDetail } from '@/site/components/smart/three/geometry';
import { at, STAGE_COLOR, type AnatomyPoint, type AnatomyPoints } from '../timeline';
import { spline } from './curves';
import { MM, buildAnatomy, type AnatomyModel } from './model';
import { BACKDROP_GLSL, backdrop, backdropUniforms } from './materials';
import { createStudio } from './studio';
import { TALL, WIDE, type Shot } from './shots';

export interface StageView {
  /** moves the object on the screen, in shares of its width / height (+ = right / up), on top of the shots' own places */
  shiftX: number;
  shiftY: number;
  /** object size (1 = as designed) */
  zoom: number;
  /** puts the object in the middle, whatever the shot says (stills for phones, where the text is below the picture) */
  centre?: boolean;
}
export interface StagePose {
  progress: number;
  /** seconds, for the slow breathing */
  time: number;
  /** 0..1: how alive the pair is at rest */
  life: number;
  /** a visitor's pointer: turns the pair a little (radians) */
  leanX: number;
  leanY: number;
}

export interface AnatomyStageGL {
  readonly renderer: THREE.WebGLRenderer;
  /** builds the model step by step; true once it is complete */
  build(): boolean;
  readonly built: boolean;
  setSize(w: number, h: number, pixelRatio: number): void;
  setView(v: Partial<StageView>): void;
  compile(): Promise<void>;
  /** draws one more kind of part, somewhere out of the way, so that its first real appearance costs nothing; true once all are done */
  warm(): boolean;
  render(pose: StagePose): void;
  project(progress: number): AnatomyPoints;
  redrawText(): void;
  dispose(): void;
}

const FOV = 27;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);

/** Every number of the shots as a curve over the progress. */
function camera(shots: Shot[], places: AnatomyModel['places']) {
  const xs = shots.map((s) => s.p);
  const curve = (f: (s: Shot) => number) => spline(xs, shots.map(f));
  return {
    x: curve((s) => places[s.look].x + (s.by?.[0] ?? 0)),
    y: curve((s) => places[s.look].y + (s.by?.[1] ?? 0)),
    z: curve((s) => places[s.look].z + (s.by?.[2] ?? 0)),
    yaw: curve((s) => s.yaw),
    pitch: curve((s) => s.pitch),
    roll: curve((s) => s.roll ?? 0),
    size: curve((s) => Math.log(s.size)), // a zoom feels even when it multiplies
    sx: curve((s) => s.x ?? 0),
    sy: curve((s) => s.y ?? 0),
    glow: curve((s) => s.glow ?? 1),
  };
}

function createBackdrop() {
  const mat = new THREE.ShaderMaterial({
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
    fragmentShader: `varying vec2 vUv;${BACKDROP_GLSL}
      void main() { gl_FragColor = vec4(backdropAt(vUv), 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}

/** layer of the one part that is being drawn ahead of time (see warm) */
const WARM = 5;

/** This device can't show the live scene, now or later. */
export class NoStage extends Error {}

/** Browsers don't always report a "major performance caveat" for WebGL drawn by the processor, but its name gives it away. */
function drawnByProcessor(gl: WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(name);
}

export function createAnatomyStage(canvas: HTMLCanvasElement, opts: { detail?: number; still?: boolean } = {}): AnatomyStageGL {
  const detail = opts.detail ?? 1;
  const wanted: WebGLContextAttributes = { antialias: true, alpha: true, premultipliedAlpha: true, depth: true, stencil: false, preserveDrawingBuffer: !!opts.still, powerPreference: 'high-performance' };
  // a computer that would have to draw this without a graphics chip gets the stills: they look better than a slideshow
  const context = canvas.getContext('webgl2', { ...wanted, failIfMajorPerformanceCaveat: !opts.still });
  if (!context) throw new NoStage('no WebGL');
  if (!opts.still && drawnByProcessor(context)) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw new NoStage('WebGL without a graphics chip');
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...wanted });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(STAGE_COLOR, opts.still ? 1 : 0);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  // screen-space roll, then the camera's height, then the turntable
  const pivot = new THREE.Group();
  pivot.rotation.order = 'ZXY';
  const holder = new THREE.Group();
  pivot.add(holder);
  scene.add(pivot);
  const light = (color: string, k: number, x: number, y: number, z: number) => {
    const l = new THREE.DirectionalLight(color, k);
    l.position.set(x, y, z);
    l.layers.enable(WARM); // the same lights, or it would be another shader
    scene.add(l);
  };
  light('#fff6ea', 1.7, -4, 6, 6);
  light('#ffffff', 1.7, 6, 3, -5);
  light('#dfe8ff', 1.0, -6, 2.5, -5);
  const backdropMesh = createBackdrop();
  scene.add(backdropMesh);
  const page = new THREE.Color(STAGE_COLOR).convertLinearToSRGB();
  let env: THREE.WebGLRenderTarget | null = null;
  scene.matrixWorldAutoUpdate = false; // done once per frame, in render()

  let model: AnatomyModel | null = null;
  let steps: ReturnType<typeof buildAnatomy> | null = buildAnatomy();
  let wide: ReturnType<typeof camera> | null = null;
  let tall: ReturnType<typeof camera> | null = null;
  let width = 1;
  let height = 1;
  let view: StageView = { shiftX: 0, shiftY: 0, zoom: 1 };
  let pending: Promise<void> | null = null;
  let cold: THREE.Object3D[] | null = null;
  let disposed = false;
  const shot = { sx: 0, sy: 0 };
  const view3 = { camera: new THREE.Vector3(), mmPerScreen: 100, aspect: 1 };

  /** which way the camera looks at the bang: the small parts swing past it */
  const aimBurst = (s: ReturnType<typeof camera>) => {
    const p = at('burst', 0.3);
    pivot.rotation.set(s.pitch(p), s.yaw(p), 0);
    const q = pivot.quaternion.clone().invert();
    model!.setBurstView({ toCamera: new THREE.Vector3(0, 0, 1).applyQuaternion(q), right: new THREE.Vector3(1, 0, 0).applyQuaternion(q), up: new THREE.Vector3(0, 1, 0).applyQuaternion(q), reach: width >= height ? 1 : 2.6, spread: width >= height ? 1 : 0.8 });
  };
  const current = () => (width >= height ? wide! : tall!);

  return {
    renderer,
    get built() {
      return !!model;
    },
    build() {
      if (model || disposed) return true;
      if (!env) {
        env = createStudio(renderer);
        scene.environment = env.texture;
        return false;
      }
      setGeometryDetail(detail);
      const r = steps!.next();
      if (!r.done) return false;
      steps = null;
      model = r.value;
      holder.add(model.root);
      wide = camera(WIDE, model.places);
      tall = camera(TALL, model.places);
      aimBurst(current());
      return true;
    },
    setSize(w, h, pr) {
      width = Math.max(1, Math.round(w));
      height = Math.max(1, Math.round(h));
      renderer.setPixelRatio(pr);
      renderer.setSize(width, height, false);
      if (model) aimBurst(current());
    },
    setView(v) {
      view = { ...view, ...v };
    },
    render(pose) {
      if (!model) return;
      const p = pose.progress;
      const s = current();
      const aspect = width / height;
      // mm from top to bottom. Wide shots are drawn for 16:9, tall ones for a phone: other formats see a little more
      let size = Math.exp(s.size(p)) / view.zoom;
      if (width >= height) size *= Math.max(1, 1.7 / aspect); // a squarer screen needs its left side for the text all the same
      else size = (size * Math.max(1, aspect / (view.centre ? 0.62 : 0.5))) / aspect; // (a short phone needs its lower part for the text)
      const d = ((size / 2) * MM) / TAN;
      pivot.rotation.set(s.pitch(p) + pose.leanY, s.yaw(p) + pose.leanX, s.roll(p));
      model.root.position.set(-s.x(p) * MM, -s.y(p) * MM, -s.z(p) * MM);
      cam.aspect = aspect;
      cam.near = Math.max(0.02, d * 0.06);
      cam.far = d + 6;
      cam.position.set(0, 0, d);
      shot.sx = (view.centre ? 0 : s.sx(p)) + view.shiftX;
      shot.sy = (view.centre ? 0 : s.sy(p)) + view.shiftY;
      cam.setViewOffset(width, height, -shot.sx * width, shot.sy * height, width, height);
      view3.camera.copy(cam.position);
      view3.mmPerScreen = Math.min(size, size * aspect);
      view3.aspect = aspect;
      model.update(p, pose.time, pose.life, view3);
      scene.updateMatrixWorld();
      backdrop.at.value.set(0.5 + shot.sx, 0.5 + shot.sy);
      backdrop.aspect.value = aspect;
      backdrop.power.value = s.glow(p);
      backdrop.dither.value = opts.still ? 2 : 1; // the stills are drawn larger and scaled down
      renderer.getDrawingBufferSize(backdrop.size.value);
      if (opts.still) backdrop.page.value.set(page.r, page.g, page.b, 1);
      else backdrop.page.value.set(0, 0, 0, 0);
      renderer.render(scene, cam);
    },
    compile() {
      const done = () => undefined;
      // everything has to be seen once: hidden parts would otherwise compile in the middle of the story
      scene.updateMatrixWorld();
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          o.visible = true;
          hidden.push(o);
        }
      });
      const c = renderer.compileAsync(scene, cam).then(done, done);
      hidden.forEach((o) => (o.visible = false));
      context.flush(); // three only asks whether the shaders are done; nothing is drawn yet, so send the work off ourselves
      const all: Promise<void> = (pending ? Promise.all([pending, c]) : c).then(() => {
        if (pending === all) pending = null;
      });
      pending = all;
      return c;
    },
    warm() {
      if (!cold) {
        // one part per kind of shader and vertex layout
        const kinds = new Map<string, THREE.Object3D>();
        scene.traverse((o) => {
          const { material: m, geometry: g } = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
          if (!m || !g) return;
          kinds.set([o.type, m.type, m.customProgramCacheKey(), m.side, 'map' in m && !!m.map, Object.keys(g.attributes).sort()].join(), o);
        });
        cold = [...kinds.values()];
      }
      const o = cold.pop();
      if (!o) return true;
      const hidden: THREE.Object3D[] = [];
      for (let q: THREE.Object3D | null = o; q; q = q.parent) {
        if (q.visible) continue;
        q.visible = true;
        hidden.push(q);
      }
      const culled = o.frustumCulled;
      o.frustumCulled = false;
      o.layers.enable(WARM);
      cam.layers.set(WARM);
      renderer.render(scene, cam);
      cam.layers.set(0);
      o.layers.disable(WARM);
      o.frustumCulled = culled;
      hidden.forEach((q) => (q.visible = false));
      return false;
    },
    project(progress) {
      const out = {} as AnatomyPoints;
      if (!model) return out;
      const v = new THREE.Vector3();
      for (const k of Object.keys(model.points) as AnatomyPoint[]) {
        const a = model.points[k];
        a.obj.getWorldPosition(v).project(cam);
        const x = (v.x + 1) / 2;
        const y = (1 - v.y) / 2;
        const inside = v.z < 1 && x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98;
        out[k] = { x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e4) / 1e4, visible: inside && a.shown(progress) };
      }
      return out;
    },
    redrawText: () => model?.redrawText(),
    dispose() {
      if (disposed) return;
      disposed = true;
      const free = () => {
        model?.dispose();
        env?.dispose();
        backdropMesh.geometry.dispose();
        (backdropMesh.material as THREE.Material).dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
      // three keeps polling programs it started to compile: wait for that before freeing them
      if (pending) void pending.then(free);
      else free();
    },
  };
}
