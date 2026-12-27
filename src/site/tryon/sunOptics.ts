import * as THREE from 'three';
import type { SunStyle } from './sunStyles';
import { frontPitch } from './catalogueShot';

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
  1: ['#534080','#ad9dbf',0.49],
  2: ['#747d71','#757e72',0.46],
  3: ['#897fcf','#ded8ee',0.56],
  4: ['#717e73','#69756c',0.44],
  5: ['#965e5b','#b98f83',0.44],
  6: ['#9a7faf','#c1b1cb',0.46],
  7: ['#797777','#767477',0.48],
  8: ['#763a1c','#ac8f76',0.61],
  9: ['#5f2a16','#d4ced3',0.66],
  10: ['#765f63','#cccbca',0.69],
  11: ['#6683b2','#c0c2ce',.50],
  12: ['#925c50','#d2cbd6',0.43],
  13: ['#7d7480','#9993a0',.48],
  14: ['#a294a2','#cecfd8',0.45],
  15: ['#849ea6','#829ba2',0.46],
  16: ['#a66c34','#b58e73',.46],
  17: ['#717b89','#8b93a2',0.43],
  18: ['#70778f','#acb6ca',.37],
  19: ['#69897b','#889f9b',.47],
  20: ['#925c4e','#d1cad6',0.45],
  21: ['#676e7e','#818899',0.57],
  22: ['#6c7081','#888e9e',0.54],
  23: ['#a06b3d','#b08a6e',0.56],
  24: ['#63697d','#848b9d',0.54],
  25: ['#6b8a8e','#829ba2',0.53],
  26: ['#686c7c','#848a9a',0.56],
  27: ['#524180','#b3b2ce',0.54],
  28: ['#6a6f82','#888ca0',0.53],
  29: ['#708e84','#88a09e',0.52],
  30: ['#697e74','#889898',0.51],
  31: ['#5e6274','#808499',0.44],
  32: ['#5a6070','#7c8293',0.4],
  33: ['#4e5865','#bdc0c7',.39],
  34: ['#647870','#839493',0.4],
  35: ['#7d938c','#92a4a2',0.6],
  36: ['#5b0c15','#c8bec4',0.47],
  37: ['#86a092','#9baea8',0.42],
  38: ['#6e7288','#8a8ea2',0.67],
  39: ['#656a7c','#84889c',0.71],
  40: ['#677e76','#829394',0.61],
  41: ['#749288','#8ca5a0',0.49],
  42: ['#7d809a','#9498ad',0.5],
  43: ['#708d83','#8ca29d',0.51],
  44: ['#65697d','#848a9c',0.43],
  45: ['#ebdeda','#efe3e1',0.54],
  46: ['#807b85','#97969f',0.63],
  47: ['#5f6574','#808697',0.55],
  48: ['#74768d','#8c92a4',0.53],
  49: ['#646a7b','#838a9a',0.65],
  50: ['#96675e','#a88c8c',0.62],
  51: ['#af7650','#ba8d77',0.58],
  52: ['#6f8b80','#889e98',0.43],
  53: ['#744430','#bbb2b0',0.43],
  54: ['#885428','#9b765a',0.35],
  55: ['#885426','#98745c',0.42],
  56: ['#52170f','#ad9e9d',0.43],
  57: ['#566b80','#d0d5d8',0.58],
  58: ['#8d582c','#9d775e',0.42],
  59: ['#805a45','#94786b',0.43],
  60: ['#767c68','#8a8e81',0.56],
  61: ['#4a5648','#707870',0.56],
  62: ['#a47858','#ac9079',0.51],
  63: ['#71806d','#879287',0.52],
  64: ['#637970','#7f8e8a',0.43],
  65: ['#7a7270','#8e8887',0.55],
  66: ['#72767d','#8d9195',0.49],
  67: ['#666a72','#82868d',0.56],
  68: ['#382635','#a69da5',0.41],
  69: ['#481163','#b9acbc',0.45],
  70: ['#90848d','#9c929a',0.54],
  71: ['#c2a094','#c8aca0',0.49],
  72: ['#8a7696','#9a8ca1',0.43],
  73: ['#5e438e','#a9a9c6',0.45],
  74: ['#847884','#958c95',0.58],
  75: ['#88759e','#d1c7d8',0.44],
  76: ['#707684','#8b919c',0.36],
  77: ['#49252e','#d0c8cd',0.46],
  78: ['#76659b','#b8b0cc',0.5],
  79: ['#733831','#caafa0',0.41],
  80: ['#8a9884','#909e8e',0.37],
  81: ['#983d83','#e9dbc9',0.46],
  82: ['#5c5c60','#7b7c80',0.42],
  83: ['#625652','#807676',0.42],
  84: ['#756c6d','#878081',0.45],
  85: ['#8c6a48','#9a846d',0.46],
  86: ['#61646c','#8a8990',0.72],
  87: ['#5c5e64','#8b8e93',0.77],
  88: ['#5f6063','#908f94',0.72],
  89: ['#848486','#848486',0.82],
  90: ['#7a8878','#7e8c7e',0.83],
  91: ['#565152','#7e787b',0.71],
  92: ['#505052','#777778',0.74],
  93: ['#5e6f5a','#7b8976',0.65],
  94: ['#4d130d','#b5a59a',0.65],
  95: ['#501713','#b9aeaa',0.74],
  96: ['#625f69','#83848b',0.67],
  97: ['#545456','#7a7a7c',0.65],
  98: ['#6c8167','#95a192',0.79],
  99: ['#595258','#7e787b',0.78],
  100: ['#737664','#8a8e7f',0.7],
  101: ['#4d5a51','#6b7971',0.79],
  102: ['#38393b','#71777d',0.51],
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
      referencePitch: {value:Math.sin(frontPitch(id) || .228)},
      padMount: {value:style.pads === true},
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
      uniform float referencePitch;
      uniform bool padMount;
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
          float u=paired ? lensUV.x : abs(2.*lensUV.x-1.), y=lensUV.y;
          float curve=u-(stockId==18 ? .18 : .37);
          float slope=faceAxis.x*side;
          float elevation=faceAxis.y+referencePitch;
          float boundary=cut+curve*curve*.46+elevation*.84+slope*(1.21*(u-.48)-.09);
          float arc=1.-smoothstep(boundary-.012,boundary+.012,y);
          vec3 body=mix(studioTop,studioBase,arc);
          float density=.969;
          // The studio reflection is superimposed on the tint; it is not
          // the graduation itself. Interpolate optical density in sRGB.
          if (graduated && stockId!=11 && stockId!=33) {
            float fade=1.-y+.045*slope;
            float ramp=smoothstep(.035,.965,fade);
            if (stockId==9 || stockId==12 || stockId==20 || stockId==53)
              ramp=smoothstep(.18,.89,fade);
            if (stockId==57) ramp=smoothstep(.31,.88,fade);
            vec3 dye=mix(sqrt(studioTop),sqrt(studioBase),ramp*.89+.11*arc);
            body=dye*dye;
          }
          if (stockId==102) {
            vec3 ray=reflect(-v,n);
            float softbox=1.-smoothstep(.16,.23,abs(ray.y+.15+.21*ray.x));
            body=mix(studioTop,studioBase,.4+.32*softbox);
            density=.88;
          }
          if (stockId==101) density*=.38+.62*smoothstep(.008,.035,u);
          if (!isOrthographic && stockId!=102 && stockId!=11 && stockId!=33) {
            // The upper corners pick up a faint shadow from the open
            // paddles when those pass behind the brow, never on a face.
            float overlap=smoothstep(.64,.96,y)*(1.-smoothstep(.10,.42,abs(u-.70)));
            density-=.37*overlap*(1.-smoothstep(.03,.32,abs(slope)));
          }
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
          if(stockId!=11 && stockId!=102) {
            vec3 ambient=mix(studioTop,studioBase,.71)+vec3(.056,.059,.092);
            // Cool reflected card on the far lens, with a soft falloff
            // towards its outer edge. Keep the near lens warm.
            if(studioTop.r>studioTop.b+.15 && !graduated) ambient=mix(ambient,vec3(.55,.563,.67),.51);
            if(stockId==33) ambient=mix(studioTop,studioBase,.85-.81*smoothstep(.12,.92,y));
            if(stockId==18) ambient=studioBase*1.04;
            float lightLevel=graduated && stockId!=33 ? .21 : stockId==45 || stockId==71 ? .08 : .75;
            body=mix(body,ambient,returnLight*lightLevel*(.81+.30*u));
          }
          if(stockId==11) body*=vec3(.94,.94,1.);
          body+=.023*reflection+.047*bevel;
          body*=1.-.135*smoothstep(.63,1.,u)*smoothstep(.60,.98,y);
          if (isOrthographic) {
            // Admit the wearer's eyes and skin through the actual tint;
            // white catalogue paper must not be composited onto the face.
            float pale=smoothstep(.24,.73,dot(studioTop,vec3(.21,.72,.07)));
            density=graduated ? mix(.24,.80,smoothstep(.08,.96,y)) : reflectance>.2 ? .87 : .72-.59*pale;
            body=mix(body*.63,mix(tintBottom,tintTop,smoothstep(.1,.9,y)),.24);
          } else if (padMount && paired) {
            // An inset pad and its pivot sit directly behind the near
            // nasal edge. Let their silhouette through the tinted glass.
            float pad=(1.-smoothstep(.10,.235,u))*(1.-smoothstep(.22,.39,abs(y-.52)))*smoothstep(.12,.45,-slope);
            body*=1.-.78*pad;
            density-=.67*pad;
            float pivot=(1.-smoothstep(.02,.105,u))*(1.-smoothstep(.11,.26,abs(y-.51)));
            density-=.46*pivot*(1.-smoothstep(.08,.35,abs(slope)));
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
