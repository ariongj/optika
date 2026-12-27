import * as THREE from 'three';
import type { SunStyle } from './sunStyles';

// The last few millimetres of glass sit in the rim's shadow. Bake distance
// from the actual outline once per pair, rather than fitting an ellipse or
// looping over the outline in every fragment. Opposite lenses share a map.
function rimDistance(loop: THREE.Vector2[]) {
  const box = new THREE.Box2().setFromPoints(loop);
  const n = 256;
  const dx = (box.max.x - box.min.x) / n;
  const dy = (box.max.y - box.min.y) / n;
  // RGBA8 works on the WebGL 1 fallback as well as WebGL 2.
  const data = new Uint8Array(n * n * 4).fill(255);
  const limit = 4;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const u = b.x - a.x, v = b.y - a.y;
    const lengthSq = u * u + v * v;
    if (!lengthSq) continue;
    const left = Math.max(0, Math.floor((Math.min(a.x, b.x) - limit - box.min.x) / dx));
    const right = Math.min(n, Math.ceil((Math.max(a.x, b.x) + limit - box.min.x) / dx));
    const low = Math.max(0, Math.floor((Math.min(a.y, b.y) - limit - box.min.y) / dy));
    const high = Math.min(n, Math.ceil((Math.max(a.y, b.y) + limit - box.min.y) / dy));
    for (let y = low; y < high; y++) {
      const py = box.min.y + (y + 0.5) * dy - a.y;
      for (let x = left; x < right; x++) {
        const px = box.min.x + (x + 0.5) * dx - a.x;
        const t = THREE.MathUtils.clamp((px * u + py * v) / lengthSq, 0, 1);
        const d = Math.sqrt((px - t * u) ** 2 + (py - t * v) ** 2);
        const idx = 4 * (y * n + x);
        data[idx] = Math.min(data[idx], d * 255 / limit);
      }
    }
  }
  const map = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** One curved surface per lens (UV v=1 at the brow). Shared by both eyes. */
export function sunOptics(style: SunStyle, outline: THREE.Vector2[]): THREE.Material {
  const mirror = style.finish === 'mirror';
  const top = new THREE.Color(style.lens);
  const bottom = style.bottom ? new THREE.Color(style.bottom) : top;
  const rim = rimDistance(outline);
  // Warm, dark graduated brow tints in the product photos are denser than
  // their blue counterparts. Values here are illustrative, not optical data.
  const warm = THREE.MathUtils.smoothstep(top.r - top.b, 0, 0.1);
  const dark = 1 - THREE.MathUtils.smoothstep(top.r, 0.1, 0.30);
  const topAlpha = mirror ? 0.94 : style.bottom ? 0.745 + warm * (0.06 + dark * 0.115) : 0.71;
  const bottomAlpha = style.bottom ? 0.64 - 0.22 * THREE.MathUtils.smoothstep(bottom.g, 0.2, 0.72) : topAlpha;
  if (style.bottom) bottom.multiplyScalar(0.68 + 0.24 * warm * (1 - dark));

  const material = new THREE.ShaderMaterial({
    name: 'Sun lens',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
    uniforms: {
      tintTop: { value: top },
      tintBottom: { value: bottom },
      densityRange: { value: new THREE.Vector2(bottomAlpha, topAlpha) },
      reflectance: { value: mirror ? 0.27 : 0.052 },
      graduated: { value: !!style.bottom },
      edgeMap: { value: rim },
      paired: { value: style.rim !== 'shield' },
    },
    vertexShader: /* glsl */ `
      uniform bool paired;
      varying vec2 lensUV;
      varying vec3 viewNormal;
      varying vec3 toEye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        lensUV = vec2(paired && position.x < 0.0 ? 1.0 - uv.x : uv.x, uv.y);
        viewNormal = normalMatrix * normal;
        toEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : -p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 lensUV;
      varying vec3 viewNormal;
      varying vec3 toEye;
      uniform vec3 tintTop;
      uniform vec3 tintBottom;
      uniform vec2 densityRange;
      uniform float reflectance;
      uniform bool graduated;
      uniform bool paired;
      uniform sampler2D edgeMap;

      // A softly lit floor, broad window and opposing fill in view space.
      // The reflected direction moves across the lens as the frame turns.
      vec3 studio(vec3 r) {
        float x = r.x * r.x;
        float sweep = r.y + 0.01 - 0.20 * x + 0.46 * x * x;
        float floorLight = (1.0 - smoothstep(-0.011, 0.007, sweep))
          * (0.96 - 0.56 * smoothstep(0.19, 0.54, -sweep));
        float windowLight = smoothstep(0.89, 0.995, dot(r, normalize(vec3(-0.75, 0.69, 0.65))));
        float strip = 1.0 - smoothstep(0.022, 0.068, abs(r.z - 0.14 - r.y * 0.17));
        float fill = smoothstep(0.78, 1.0, dot(r, normalize(vec3(1.0, -0.19, 0.42))));
        return vec3(0.028, 0.035, 0.05)
          + floorLight * vec3(0.76, 0.79, 0.90)
          + windowLight * vec3(1.72, 1.80, 1.95)
          + fill * vec3(0.62, 0.55, 0.53)
          + strip * (0.1 + 0.82 * fill);
      }

      void main() {
        vec3 n = normalize(viewNormal);
        vec3 v = normalize(toEye);
        float edge = 1.0 - clamp(abs(dot(n, v)), 0.0, 1.0);
        float f = mix(reflectance, 0.91, pow(edge, 5.0));
        vec3 reflection = studio(reflect(-v, n));
        float distanceMM = 4.0 * texture2D(edgeMap, lensUV).r;
        float shade = 1.0 - smoothstep(0.12, 3.2, distanceMM);
        float bevel = 1.0 - smoothstep(0.0, 0.32, abs(distanceMM - 0.54));
        reflection += bevel * vec3(0.28, 0.30, 0.33);

        // Interpolate in premultiplied form so a nearly clear bottom does
        // not wash out the dark tint. Return straight alpha for Three.js.
        float g = 1.0 - pow(smoothstep(0.08, 0.91, 1.0 - lensUV.y), 2.15);
        float tintAlpha = mix(densityRange.x, densityRange.y, g);
        vec3 tint = mix(tintBottom * densityRange.x, tintTop * densityRange.y, g);
        // A longer path through the glass at oblique angles darkens the tint.
        float extinction = min(0.88, 0.47 * shade + 0.64 * edge);
        tintAlpha = mix(tintAlpha, 1.0, extinction);
        tint *= 1.0 - 0.34 * extinction;
        if (isOrthographic) {
          // The catalogue's white paper is not pigment in the glass.
          // Keep the underlying skin and eyes visible under a light tint.
          float clarity = smoothstep(.07,.58,dot(tintBottom,vec3(.21,.72,.07)));
          float coverage = graduated ? mix(.20-.108*clarity,.755,g) : .755-.59*clarity;
          tint *= coverage / max(tintAlpha,.01);
          tintAlpha = mix(coverage,1.,extinction*.69);
          f *= .63;
        } else {
          // Preserve the observed tint over the neutral studio instead of
          // letting the folded tips paint sharp silhouettes through it.
          float veil = (.74 + .12 * g) * (1.0 - tintAlpha);
          // Leave the nose support visible behind the one-piece shield.
          if (!paired) veil *= smoothstep(.006,.010,abs(lensUV.x-.5));
          vec3 body = mix(tintBottom, tintTop, g);
          // Light through the folded arms takes on the colour of the lens,
          // particularly on the amber, violet and green filters.
          vec3 bounce = mix(vec3(.39,.40,.42), body * 1.95, graduated ? .38 : .61+.28*smoothstep(.08,.18,body.r-body.b));
          tint += min(bounce, vec3(.94)) * veil;
          tintAlpha += veil;
        }
        float alpha = mix(tintAlpha, 1.0, f);
        gl_FragColor = vec4(mix(tint, reflection, f) / alpha, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  material.addEventListener('dispose', () => rim.dispose());
  return material;
}
