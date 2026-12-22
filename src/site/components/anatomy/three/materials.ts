// Materials of the exploded pair. Two lit shaders do nearly all of it, so the first frame has little to compile:
//  - solid: acetate, gold and lacquer, with a `lit` level that lets a part sink into the dark;
//  - glass: everything clear. It only ever adds light (additive, no depth writes), so overlapping lenses and layers need no
//    sorting and the canvas can stay transparent. What makes it read as glass is reflection of the studio, a brighter
//    ground edge, light gathering towards the rim, and a residual colour in the reflection for the anti-reflective layer.
import * as THREE from 'three';

export const GOLD = '#d4af37';
const uniform = <T>(value: T) => ({ value });

export interface Lit {
  lit: { value: number };
}
export type SolidMaterial = THREE.MeshStandardMaterial & Lit;

/**
 * The soft glow behind the pair, shared by the backdrop and by every solid material: a part that leaves the story does not
 * sink to black, it dissolves into what is behind it. `page` is only set for the stills, which have their own background.
 */
export const backdrop = {
  at: uniform(new THREE.Vector2(0.5, 0.5)),
  aspect: uniform(1),
  power: uniform(1),
  dither: uniform(1),
  size: uniform(new THREE.Vector2(1, 1)),
  page: uniform(new THREE.Vector4(0, 0, 0, 0)),
};
export const BACKDROP_GLSL = /* glsl */ `
  uniform vec2 bdAt; uniform float bdAspect; uniform float bdPower; uniform float bdDither;
  float bdHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 backdropAt(vec2 uv) {
    vec2 d = (uv - bdAt) * vec2(max(bdAspect, 1.0), max(1.0 / bdAspect, 1.0) * 0.86) * vec2(0.92, 1.5);
    float g = exp(-dot(d, d) * 4.2);
    // nothing left at the edges of the canvas, so it can lie on a plain page
    vec2 e = smoothstep(vec2(0.0), vec2(0.42), uv) * smoothstep(vec2(0.0), vec2(0.42), 1.0 - uv);
    vec3 c = vec3(0.098, 0.096, 0.092) * g * bdPower * e.x * e.y;
    return max(c + (bdHash(gl_FragCoord.xy) - 0.5) / 255.0 * bdDither * step(0.002, c.r), 0.0);
  }`;
export const backdropUniforms = { bdAt: backdrop.at, bdAspect: backdrop.aspect, bdPower: backdrop.power, bdDither: backdrop.dither };

export function solid(p: THREE.MeshStandardMaterialParameters): SolidMaterial {
  const m = new THREE.MeshStandardMaterial(p) as SolidMaterial;
  m.lit = uniform(1);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, backdropUniforms, { uLit: m.lit, uBang: bangLight, uSize: backdrop.size, uPage: backdrop.page });
    s.fragmentShader = `uniform float uLit; uniform float uBang; uniform vec2 uSize; uniform vec4 uPage;\n${BACKDROP_GLSL}\n${s.fragmentShader
      .replace('#include <opaque_fragment>', 'outgoingLight *= max(uLit, 0.3) * (1.0 + 1.5 * uBang);\n#include <opaque_fragment>')
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
    float here = smoothstep(0.0, 0.3, uLit);
    if (here < 1.0) gl_FragColor = vec4(mix(backdropAt(gl_FragCoord.xy / uSize) + uPage.rgb, gl_FragColor.rgb, here), max(here, uPage.a));`,
      )}`;
  };
  m.customProgramCacheKey = () => 'anatomy-solid';
  return m;
}

export const acetate = () => solid({ color: '#0a0a0b', roughness: 0.12, metalness: 0, envMapIntensity: 4.2 });
export const gold = (roughness = 0.2) => solid({ color: '#dcae55', roughness, metalness: 1, envMapIntensity: 1.15 });
export const lacquer = () => solid({ color: '#070707', roughness: 0.16, metalness: 0 });

/* ------------------------------------------------------------------ */
/* Glass                                                               */
/* ------------------------------------------------------------------ */
export interface GlassLook {
  /** strength of the studio's reflection */
  spec: number;
  /** residual colour of that reflection, seen straight on and at a grazing angle */
  sheen: string;
  sheenEdge: string;
  /** colour of the clear body itself */
  tint: string;
  /** light it carries everywhere / at grazing angles / gathered at the rim */
  base: number;
  fresnel: number;
  rim: number;
  /** how tightly the rim light hugs the edge */
  rimPower: number;
  /** share of the closing band of light it catches (0 = none) */
  sweep?: number;
}
export type GlassMaterial = THREE.MeshStandardMaterial &
  Lit & {
    u: { sheenA: { value: THREE.Color }; sheenB: { value: THREE.Color }; tint: { value: THREE.Color }; levels: { value: THREE.Vector4 }; rimPower: { value: number }; boost: { value: number }; sweep: { value: number } };
  };

/** The flash of the burst: how strongly it lights the parts (0..1, shared by every material). */
export const bangLight = uniform(0);

/** The band of light that runs over all glass at the end: its position in scene units (shared by every glass material). */
export const sweepBand = { at: uniform(-9), on: uniform(0) };

export function glass(look: GlassLook, side: THREE.Side = THREE.FrontSide, roughness = 0.05): GlassMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: '#000000',
    roughness,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    side,
    forceSinglePass: true, // light only adds up, so the order of back and front does not matter; two passes would look up the shader anew every time
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  }) as GlassMaterial;
  m.lit = uniform(1);
  m.u = {
    sheenA: uniform(new THREE.Color(look.sheen)),
    sheenB: uniform(new THREE.Color(look.sheenEdge)),
    tint: uniform(new THREE.Color(look.tint)),
    levels: uniform(new THREE.Vector4(look.base, look.fresnel, look.rim, look.spec)),
    rimPower: uniform(look.rimPower),
    boost: uniform(1),
    sweep: uniform(look.sweep ?? 0),
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uLit: m.lit,
      uSheenA: m.u.sheenA,
      uSheenB: m.u.sheenB,
      uTint: m.u.tint,
      uLevels: m.u.levels,
      uRimPower: m.u.rimPower,
      uBoost: m.u.boost,
      uSweep: m.u.sweep,
      uSweepAt: sweepBand.at,
      uSweepOn: sweepBand.on,
      uBang: bangLight,
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float rim;\nvarying float vRim;\nvarying float vBand;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRim = rim;\nvec4 wp = modelMatrix * vec4(transformed, 1.0);\nvBand = wp.x - wp.y * 0.42;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uLit; uniform vec3 uSheenA; uniform vec3 uSheenB; uniform vec3 uTint; uniform vec4 uLevels;
uniform float uRimPower; uniform float uBoost; uniform float uSweepAt; uniform float uSweepOn; uniform float uSweep; uniform float uBang;
varying float vRim; varying float vBand;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float ndv = abs(dot(normal, normalize(vViewPosition)));
float graze = pow(1.0 - ndv, 3.0);
vec3 sheen = mix(uSheenA, uSheenB, smoothstep(0.1, 0.75, 1.0 - ndv));
outgoingLight *= sheen * uLevels.w;
outgoingLight += uTint * (uLevels.x + uLevels.y * graze + uLevels.z * pow(clamp(vRim, 0.0, 1.0), uRimPower));
float d = (vBand - uSweepAt) / 0.07;
float d2 = (vBand - uSweepAt + 0.16) / 0.028;
outgoingLight += uSweep * uSweepOn * (exp(-d * d) * vec3(0.62, 0.6, 0.55) + exp(-d2 * d2) * vec3(0.3, 0.28, 0.24));
outgoingLight *= uLit * uBoost * (1.0 + 0.8 * uBang);
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'anatomy-glass';
  return m;
}

/* ------------------------------------------------------------------ */
/* Light: beams, glows, glints                                         */
/* ------------------------------------------------------------------ */
export type BeamMaterial = THREE.ShaderMaterial & { u: { power: { value: number }; head: { value: number }; tail: { value: number }; color: { value: THREE.Color } } };

/** A ribbon of light. u runs along it (0 → 1), v across; `head` is how far it has travelled. */
export function beam(color: string): BeamMaterial {
  const u = { power: uniform(1), head: uniform(1), tail: uniform(0), color: uniform(new THREE.Color(color)) };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float power; uniform float head; uniform float tail; uniform vec3 color; varying vec2 vUv;
      void main() {
        float v = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-v * v * 160.0);
        float halo = exp(-v * v * 9.0) * 0.16;
        float along = smoothstep(0.0, 0.5, vUv.x + tail) * (1.0 - smoothstep(head - 0.05, head, vUv.x)) * mix(1.0, 1.0 - smoothstep(0.3, 1.0, vUv.x), step(0.001, tail));
        float lead = exp(-pow((vUv.x - head + 0.03) / 0.03, 2.0)) * step(head, 0.995) * 1.4;
        gl_FragColor = vec4((color * halo + mix(color, vec3(1.0), 0.72) * core * (1.0 + lead)) * along * power, 1.0);
        #include <colorspace_fragment>
      }`,
  }) as BeamMaterial;
  m.u = u;
  return m;
}

export type StreakMaterial = THREE.ShaderMaterial & { u: { time: { value: number }; aspect: { value: number }; thick: { value: number } } };

/**
 * Sparks of the burst: short gold streaks that shoot out along their own direction and burn out on the way. One draw call for all
 * of them. Attributes: dir (unit), spark = (speed, length, thickness), end = (tail 0 / head 1, side ±1).
 */
export function streaks(): StreakMaterial {
  const u = { time: uniform(0), aspect: uniform(1), thick: uniform(1) };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `
      attribute vec3 dir; attribute vec3 spark; attribute vec2 end;
      uniform float time; uniform float aspect; uniform float thick; varying vec2 vEnd; varying float vLife;
      void main() {
        float t = clamp(time * (0.75 + 0.5 * spark.x), 0.0, 1.0);
        float head = 14.0 + 190.0 * spark.x * (1.0 - exp(-3.2 * t));
        float tail = max(10.0, head - spark.y * (1.0 - 0.7 * t));
        vec4 a = projectionMatrix * modelViewMatrix * vec4(dir * tail, 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(dir * head, 1.0);
        vec2 s = (b.xy / b.w - a.xy / a.w) * vec2(aspect, 1.0);
        vec2 n = normalize(vec2(-s.y, s.x) + 1e-5) / vec2(aspect, 1.0);
        gl_Position = mix(a, b, end.x);
        gl_Position.xy += n * end.y * spark.z * thick * projectionMatrix[1][1] * 0.01;
        vEnd = end;
        vLife = smoothstep(0.0, 0.04, t) * pow(1.0 - t, 1.5);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vEnd; varying float vLife;
      void main() {
        float core = exp(-vEnd.y * vEnd.y * 9.0);
        float along = pow(vEnd.x, 1.6) * (1.0 - smoothstep(0.94, 1.0, vEnd.x));
        gl_FragColor = vec4(mix(vec3(0.86, 0.6, 0.18), vec3(1.0, 0.93, 0.74), core * vEnd.x) * core * along * vLife * 1.5, 1.0);
      }`,
  }) as StreakMaterial;
  m.u = u;
  return m;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Soft round light. */
export function glowTexture() {
  const { c, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.08, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.2)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.045)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return texture(c);
}

/** A gleam on a polished edge: a fine four-point star. */
export function glintTexture() {
  const { c, ctx } = canvas(256, 256);
  ctx.globalCompositeOperation = 'lighter';
  const ray = (a: number, len: number, w: number, k: number) => {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${k})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -w, len, 0);
    ctx.quadraticCurveTo(0, w, -len, 0);
    ctx.fill();
    ctx.restore();
  };
  ray(0, 124, 3.4, 1);
  ray(Math.PI / 2, 96, 3.4, 1);
  ray(Math.PI / 4, 34, 3, 0.5);
  ray(-Math.PI / 4, 34, 3, 0.5);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 40);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return texture(c);
}

export function sprite(map: THREE.Texture, color: string) {
  const m = new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.renderOrder = 30;
  s.visible = false;
  return s;
}

/** Flat gold light: measuring lines and engraved marks. */
export const line = (map?: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: map ? '#ffffff' : '#e6c560', map: map ?? null, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, toneMapped: false });

/** The prescription "written" into the lens body: the international short forms with example values, and the optical centre. */
export function prescriptionTexture() {
  const W = 1024;
  const H = 880;
  const { c, ctx } = canvas(W, H);
  const t = texture(c);
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#e2bf57';
    ctx.strokeStyle = '#e2bf57';
    ctx.textBaseline = 'middle';
    const rows: [string, string][] = [['SPH', '−2.25'], ['CYL', '−0.75'], ['AX', '90°']];
    rows.forEach(([k, v], i) => {
      const y = 356 + i * 104;
      ctx.globalAlpha = 0.72;
      ctx.textAlign = 'left';
      ctx.font = '500 54px "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Consolas, monospace';
      ctx.fillText(k, 262, y);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'right';
      ctx.font = '600 78px "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Consolas, monospace';
      ctx.fillText(v, 762, y);
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(262, y + 52);
      ctx.lineTo(762, y + 52);
      ctx.stroke();
    });
    t.needsUpdate = true;
  };
  draw();
  return { texture: t, draw };
}
