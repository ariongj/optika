import * as THREE from 'three';
import type { SunStyle } from './sunStyles';

// Catalogue tints are sRGB. THREE.Color converts them to linear light; a pale
// rose lens should obscure much less of the face than a dark smoke lens.
function density(tint: THREE.Color, low: boolean) {
  const luminance = 0.2126 * tint.r + 0.7152 * tint.g + 0.0722 * tint.b;
  const pale = THREE.MathUtils.smoothstep(luminance, 0.1, 0.66);
  return low ? 0.56 - 0.34 * pale : 0.82 - 0.59 * pale;
}

/** One curved surface per lens (UV v=1 at the brow). Shared by both eyes. */
export function sunOptics(style: SunStyle): THREE.Material {
  const mirror = style.finish === 'mirror';
  const top = new THREE.Color(style.lens);
  const bottom = style.bottom ? new THREE.Color(style.bottom) : top;
  const topAlpha = mirror ? 0.94 : density(top, false);
  const bottomAlpha = style.bottom ? density(bottom, true) : topAlpha;

  return new THREE.ShaderMaterial({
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
      reflectance: { value: mirror ? 0.47 : 0.046 },
    },
    vertexShader: /* glsl */ `
      varying float heightUV;
      varying vec3 viewNormal;
      varying vec3 toEye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        heightUV = uv.y;
        viewNormal = normalMatrix * normal;
        toEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : -p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float heightUV;
      varying vec3 viewNormal;
      varying vec3 toEye;
      uniform vec3 tintTop;
      uniform vec3 tintBottom;
      uniform vec2 densityRange;
      uniform float reflectance;

      // A softly lit floor, broad window and opposing fill in view space.
      // The reflected direction moves across the lens as the frame turns.
      vec3 studio(vec3 r) {
        float horizon = r.y - 0.04 * r.x - 0.16 * r.x * r.x;
        float floorLight = 1.0 - smoothstep(-0.035, 0.008, horizon);
        float windowLight = smoothstep(0.78, 1.0, dot(r, normalize(vec3(-0.62, 0.44, 1.0))));
        float fillLight = smoothstep(0.86, 1.0, dot(r, normalize(vec3(1.0, 0.27, 0.36))));
        return vec3(0.075, 0.081, 0.095)
          + floorLight * vec3(0.64, 0.65, 0.68)
          + windowLight * vec3(0.72, 0.76, 0.80)
          + fillLight * vec3(0.40, 0.37, 0.33);
      }

      void main() {
        vec3 n = normalize(viewNormal);
        vec3 v = normalize(toEye);
        float edge = 1.0 - clamp(abs(dot(n, v)), 0.0, 1.0);
        float f = mix(reflectance, 0.85, pow(edge, 5.0));
        vec3 reflection = studio(reflect(-v, n));

        // Interpolate in premultiplied form so a nearly clear bottom does
        // not wash out the dark tint. Return straight alpha for Three.js.
        float g = smoothstep(0.07, 0.87, heightUV);
        float tintAlpha = mix(densityRange.x, densityRange.y, g);
        vec3 tint = mix(tintBottom * densityRange.x, tintTop * densityRange.y, g);
        float alpha = mix(tintAlpha, 1.0, f);
        gl_FragColor = vec4(mix(tint, reflection, f) / alpha, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}
