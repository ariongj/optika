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

const fills: Partial<Record<number, [string,string,number]>> = {
  // Top tint, reflected softbox and boundary height sampled from photo 1.
  11: ['#6683b2','#c0c2ce',.50],
  13: ['#7d7480','#9993a0',.48],
  16: ['#a66c34','#b58e73',.46],
  18: ['#70778f','#acb6ca',.37],
  19: ['#69897b','#889f9b',.47],
  33: ['#4e5865','#bdc0c7',.39],
};

/** One curved surface per lens (UV v=1 at the brow). Shared by both eyes. */
export function sunOptics(style: SunStyle, outline: THREE.Vector2[], id:number): THREE.Material {
  const fill=fills[id];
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
      stockId: {value:fill ? id : 0},
      studioTop: {value:new THREE.Color(fill?.[0] ?? style.lens)},
      studioBase: {value:new THREE.Color(fill?.[1] ?? style.lens)},
      cut: {value:fill?.[2] ?? 0},
    },
    vertexShader: /* glsl */ `
      uniform bool paired;
      varying vec2 lensUV;
      varying vec3 viewNormal;
      varying vec3 toEye;
      varying vec3 faceAxis;
      varying float side;
      void main() {
        faceAxis=normalize(normalMatrix*vec3(0.,0.,1.));
        side=sign(position.x);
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
      uniform int stockId;
      uniform vec3 studioTop;
      uniform vec3 studioBase;
      uniform float cut;
      varying vec3 faceAxis;
      varying float side;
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
        if (stockId != 0) {
          // The broad curved reflection crosses the two lenses at different
          // heights. Keep it tied to view angle when the product is turned.
          float u=lensUV.x, y=lensUV.y;
          float curve=u-(stockId==18 ? .18 : .37);
          float slope=faceAxis.x*side;
          float elevation=faceAxis.y+(stockId==19 ? .266 : stockId==33 ? .186 : .215);
          float boundary=cut+curve*curve*.46+elevation*.84+slope*(1.21*(u-.48)-.09);
          float arc=1.-smoothstep(boundary-.012,boundary+.012,y);
          vec3 body=mix(studioTop,studioBase,arc);
          float density=.969;
          if(stockId==13) {
            float tip=smoothstep(.76,.98,y);
            density-=tip*.46;
            body*=1.-tip*.56;
          }
          if (stockId==33) {
            body=mix(studioTop,studioBase,.72*smoothstep(.07,.99,1.-y)+.22*arc);
          } else if (stockId==11) {
            vec3 sky=mix(studioTop+vec3(-.018,.018,.03),studioTop+vec3(.021,-.044,-.06),smoothstep(-.46,.48,slope));
            body=mix(sky,studioBase,smoothstep(.26,.85,1.-y+.083*slope));
            density=.963;
          }
          body*=1.-.22*shade-.10*smoothstep(.7,1.,1.-y);
          if(stockId==16 || stockId==13 || stockId==19) body*=.924;
          // On the far lens the return from the light tent is broad
          // and low contrast; it fades as the frame faces the camera.
          float returnLight=smoothstep(.20,.69,slope);
          if(stockId!=11) {
            vec3 ambient=mix(studioTop,studioBase,.71)+vec3(.056,.059,.092);
            // Cool reflected card on the far lens, with a soft falloff
            // towards its outer edge. Keep the near lens warm.
            if(stockId==16) ambient=mix(ambient,vec3(.55,.563,.67),.51);
            if(stockId==33) ambient=mix(studioTop,studioBase,.85-.81*smoothstep(.12,.92,y));
            if(stockId==18) ambient=studioBase*1.04;
            body=mix(body,ambient,returnLight*(.61+.23*u));
          }
          if(stockId==11) body*=vec3(.94,.94,1.);
          body+=.023*reflection+.047*bevel;
          body*=1.-.135*smoothstep(.63,1.,u)*smoothstep(.60,.98,y);
          if (isOrthographic) {
            // Admit the wearer's eyes and skin through the actual tint;
            // white catalogue paper must not be composited onto the face.
            density=stockId==11||stockId==33 ? mix(.26,.80,smoothstep(.08,.96,y)) : stockId==18 ? .87 : .7;
            body*=.63;
          } else if (stockId==11 || stockId==33) {
            // An inset pad and its pivot sit directly behind the near
            // nasal edge. Let their silhouette through the tinted glass.
            float pad=(1.-smoothstep(.10,.235,u))*(1.-smoothstep(.22,.39,abs(y-.52)))*smoothstep(.12,.45,-slope);
            body*=1.-.78*pad;
            density-=.67*pad;
          }
          float opacity=mix(density,1.,min(1.,edge*.8+.42*shade));
          gl_FragColor=vec4(mix(body,reflection,pow(edge,5.)),opacity);
          #include <colorspace_fragment>
          return;
        }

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
