// What only this scene needs beside the materials of the exploded pair (components/anatomy/three/materials.ts, read only):
// the photo of the lab seen through the glass, lines that draw themselves, and sparks.
import * as THREE from 'three';
import type { GlassPhoto } from '../steps';

const uniform = <T>(value: T) => ({ value });
/** light that is added to what lies behind it; the canvas stays see-through */
const ADD = {
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

export interface ThroughUniforms {
  a: { value: THREE.Texture | null };
  b: { value: THREE.Texture | null };
  /** middle x, y and half the width and height the glass shows, in shares of the photo */
  cropA: { value: THREE.Vector4 };
  cropB: { value: THREE.Vector4 };
  mixed: { value: number };
  /** where the visitor's eye is, seen from the lens: the picture behind it moves as the lens turns */
  eye: { value: THREE.Vector2 };
  power: { value: number };
}

export const throughUniforms = (): ThroughUniforms => ({
  a: uniform(null),
  b: uniform(null),
  cropA: uniform(new THREE.Vector4(0.5, 0.5, 0.5, 0.5)),
  cropB: uniform(new THREE.Vector4(0.5, 0.5, 0.5, 0.5)),
  mixed: uniform(0),
  eye: uniform(new THREE.Vector2(0, 0)),
  power: uniform(1),
});

/** The crop of a photo exactly as the page's own round window draws it (making.css). */
export const cropOf = (p: GlassPhoto) => new THREE.Vector4(p.x, 1 - p.y, p.size / 2 / p.ratio, p.size / 2);

/** The lab, seen through the glass: bent a little more towards the rim, its colours parting there as in every real lens. */
export function through(shared: ThroughUniforms, radius: number, centre: THREE.Vector2) {
  const own = { fade: uniform(1), centre: uniform(centre), radius: uniform(radius) };
  const m = new THREE.ShaderMaterial({
    ...ADD,
    uniforms: { ...shared, ...own } as unknown as Record<string, THREE.IUniform>,
    vertexShader: `uniform vec2 centre; uniform float radius; varying vec2 vAt;
      void main() { vAt = (position.xy - centre) / radius; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D a; uniform sampler2D b; uniform vec4 cropA; uniform vec4 cropB; uniform float mixed; uniform vec2 eye; uniform float power; uniform float fade;
      varying vec2 vAt;
      vec3 photo(sampler2D t, vec4 crop, vec2 q, float split) {
        vec2 g = crop.zw * 0.996;
        vec3 c;
        c.r = texture2D(t, clamp(crop.xy + q * g * (1.0 + split), 0.002, 0.998)).r;
        c.g = texture2D(t, clamp(crop.xy + q * g, 0.002, 0.998)).g;
        c.b = texture2D(t, clamp(crop.xy + q * g * (1.0 - split), 0.002, 0.998)).b;
        return c;
      }
      void main() {
        float r2 = dot(vAt, vAt);
        float tilt = min(1.0, length(eye) * 1.4);
        vec2 q = vAt * (1.0 - tilt * 0.12 * (1.0 - r2)) - eye * (0.34 + 0.3 * r2);
        float split = 0.028 * r2 * r2 * tilt;
        vec3 c = mix(photo(a, cropA, q, split), photo(b, cropB, q, split), mixed);
        float rim = 1.0 - 0.5 * smoothstep(0.72, 1.0, sqrt(r2));
        gl_FragColor = vec4(c * rim * power * fade, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return Object.assign(m, { u: own });
}

export type TraceMaterial = THREE.ShaderMaterial & { u: { head: { value: number }; power: { value: number }; hot: { value: number }; color: { value: THREE.Color } } };

/** A gold line that draws itself: uv.x runs along it, `head` is how far it has come; `hot`: it glows where it was just cut. */
export function trace(color = '#e6c560', ends = 0): TraceMaterial {
  const u = { head: uniform(0), power: uniform(1), hot: uniform(0), color: uniform(new THREE.Color(color)) };
  const m = new THREE.ShaderMaterial({
    ...ADD,
    uniforms: u,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float head; uniform float power; uniform float hot; uniform vec3 color; varying vec2 vUv;
      void main() {
        float v = abs(vUv.y - 0.5) * 2.0;
        float behind = head - vUv.x;
        float on = smoothstep(0.0, 0.004, behind) * (1.0 - ${ends.toFixed(2)} * smoothstep(0.45, 1.0, vUv.x));
        float heat = hot * exp(-max(behind, 0.0) * 14.0);
        float core = exp(-v * v * 26.0);
        float halo = exp(-v * v * 5.0) * (0.1 + 0.9 * heat);
        vec3 c = mix(color, vec3(1.0, 0.86, 0.6), heat);
        gl_FragColor = vec4((c * core * (0.85 + 2.2 * heat) + vec3(1.0, 0.45, 0.1) * halo * heat) * on * power, 1.0);
        #include <colorspace_fragment>
      }`,
  }) as TraceMaterial;
  m.u = u;
  return m;
}

/** A flat ribbon along points that lie in the lens: `w` wide, uv.x along. */
export function ribbon(path: THREE.Vector3[], w: number, closed = false) {
  const n = path.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const t = new THREE.Vector3();
  const count = closed ? n + 1 : n;
  for (let i = 0; i < count; i += 1) {
    const p = path[i % n];
    const a = closed ? path[(i - 1 + n) % n] : path[Math.max(0, i - 1)];
    const b = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
    t.subVectors(b, a).setZ(0).normalize();
    pos.push(p.x - t.y * (w / 2), p.y + t.x * (w / 2), p.z, p.x + t.y * (w / 2), p.y - t.x * (w / 2), p.z);
    uv.push(i / (count - 1), 0, i / (count - 1), 1);
    if (i < count - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * Sparks where the glass is cut. Every spark is born at its own place on the way round and flies as far as the cutting has
 * moved on since then: the whole shower follows from how far the cut is, and stands still with it.
 */
export function sparks(path: THREE.Vector3[], count: number) {
  const u = { cut: uniform(0), aspect: uniform(1), size: uniform(1) };
  const m = new THREE.ShaderMaterial({
    ...ADD,
    uniforms: u,
    vertexShader: /* glsl */ `
      attribute vec4 born; attribute vec3 speed; attribute vec2 corner;
      uniform float cut; uniform float aspect; uniform float size; varying vec2 vC; varying float vL; varying float vHeat;
      vec3 at(float t) { return born.xyz + speed * (1.0 - exp(-2.6 * t)) * 0.62 + vec3(0.0, -13.0, 0.0) * t * t; }
      void main() {
        float life = 0.075 + 0.05 * fract(born.w * 91.7);
        float t = (cut - born.w) / life;
        float ok = step(0.0, t) * step(t, 1.0);
        vec4 a = projectionMatrix * modelViewMatrix * vec4(at(max(0.0, t - 0.09 - 0.1 * (1.0 - t))), 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(at(t), 1.0);
        vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(aspect, 1.0);
        vec2 n = normalize(vec2(-d.y, d.x) + 1e-5) / vec2(aspect, 1.0);
        gl_Position = mix(a, b, corner.x);
        gl_Position.xy += n * corner.y * size * ok * gl_Position.w * (1.0 - 0.6 * t);
        vC = corner; vL = ok * (1.0 - t * t); vHeat = 1.0 - t;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vC; varying float vL; varying float vHeat;
      void main() {
        float core = exp(-vC.y * vC.y * 5.0) * smoothstep(0.0, 0.7, vC.x);
        gl_FragColor = vec4(mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.86, 0.55), vHeat * vHeat) * core * vL * 1.7, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const born: number[] = [];
  const speed: number[] = [];
  const corner: number[] = [];
  const idx: number[] = [];
  let s = 41;
  const rnd = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  const n = path.length;
  for (let i = 0; i < count; i += 1) {
    const w = (i + rnd()) / count;
    const at = path[Math.min(n - 1, Math.floor(w * n))];
    const to = path[(Math.floor(w * n) + 1) % n];
    // thrown back along the cut and out of it
    const along = Math.atan2(at.y - to.y, at.x - to.x) + (rnd() - 0.5) * 1.9;
    const v = 7 + 36 * rnd() * rnd();
    for (const [x, y] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
      born.push(at.x, at.y, at.z, w);
      speed.push(Math.cos(along) * v, Math.sin(along) * v, (rnd() * 0.4 + 0.3) * v * 1.3);
      corner.push(x, y);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  }
  // (one spark: its four corners fly the same way)
  for (let i = 0; i < count; i += 1) for (let k = 1; k < 4; k += 1) speed[(i * 4 + k) * 3 + 2] = speed[i * 12 + 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(born.filter((_, i) => i % 4 !== 3), 3));
  g.setAttribute('born', new THREE.Float32BufferAttribute(born, 4));
  g.setAttribute('speed', new THREE.Float32BufferAttribute(speed, 3));
  g.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2));
  g.setIndex(idx);
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = 28;
  return { o, u };
}
