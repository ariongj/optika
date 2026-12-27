import { orbitFit, orbitRotation, silhouette, tableShadow } from './studio';
import { laminate } from './acetateStock';
import { frontPitch, isCalibrated, shotRoll } from './catalogueShot';
import { setFolded } from './folded';
// Virtual try-on renderer: a procedural glasses model built from catalogue measurements, drawn with three.js
// on a transparent canvas above the camera video / uploaded photo (or alone, in the 3D viewer).
// Ported and extended from the original Optika try-on (virtualTryOn3D.js): face-depth occlusion, pose
// smoothing, orthographic stage camera, viewer fitting, context-loss handling and full disposal.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { FrameBuild, FrameDims, FrameLook, FrameRims, FrameShape, LensTint } from './frames';
import { outlinePoints } from './outline';
import type { SunProfile } from './sunProfile';
import { buildSunFront } from './sunModel';
import { clamp, NOMINAL_WIDTH, safeDims, type FacePose } from './pose';

export interface FrameModelSpec {
  sun?: SunProfile;
  shape: FrameShape;
  build: FrameBuild;
  rims?: FrameRims;
  dims: FrameDims;
  look: FrameLook;
}

export type RenderMode = 'live' | 'photo' | 'viewer';

export interface TryOnRenderer {
  setMode(mode: RenderMode): void;
  /** null hides the frame (no face) */
  setFacePose(pose: FacePose | null): void;
  /** viewer: rotate by a delta (rad) — used by drag / keyboard */
  rotateViewer(dYaw: number, dPitch: number): void;
  /** viewer: go to an absolute angle (presets) */
  setViewerAngle(yaw: number, pitch?: number): void;
  /** Static catalogue pose only. Never enabled on a face. */
  setFoldedView(on: boolean): void;
  setViewerZoom(zoom: number, offsetX?:number, offsetY?:number): void;
  resetViewer(): void;
  /** gentle idle sway in the viewer (off for prefers-reduced-motion or after the first interaction) */
  setAutoRotate(on: boolean): void;
  setFrame(spec: FrameModelSpec): void;
  canCapture(): boolean;
  /** renders a fresh frame and returns the WebGL canvas (for captures) */
  getCanvas(): HTMLCanvasElement;
  dispose(): void;
}

export const VIEWER_ZOOM = { min: 0.6, max: 2.2 };

const damp = (current: number, target: number, speed: number, delta: number) => THREE.MathUtils.lerp(current, target, 1 - Math.exp(-speed * delta));
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Textures (canvas, generated once per model)                          */
/* ------------------------------------------------------------------ */
function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const css = (c: THREE.Color, a = 1) => {
  const { r, g, b } = c.clone().convertLinearToSRGB();
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
};

/** Seamless tortoiseshell: dark base, warm amber flecks and a few near-black spots. */
function tortoiseTexture(hex: string) {
  const size = 256;
  const base = new THREE.Color(hex);
  const dark = base.clone().multiplyScalar(0.32);
  const warm = base.clone().lerp(new THREE.Color('#d9973f'), 0.45).multiplyScalar(1.12);
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = css(dark);
  ctx.fillRect(0, 0, size, size);
  const rnd = mulberry32(11);
  const blobs = Array.from({ length: 64 }, () => ({
    x: rnd() * size,
    y: rnd() * size,
    r: 10 + rnd() * 34,
    sx: 0.6 + rnd() * 1.1,
    t: rnd(),
    spot: rnd() < 0.16,
  }));
  for (const b of blobs) {
    const col = b.spot ? new THREE.Color('#120a05') : dark.clone().lerp(warm, 0.35 + b.t * 0.65);
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        const x = b.x + ox;
        const y = b.y + oy;
        if (x + b.r * 2 < 0 || x - b.r * 2 > size || y + b.r < 0 || y - b.r > size) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(b.sx, 1);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.r);
        g.addColorStop(0, css(col, b.spot ? 0.85 : 0.75));
        g.addColorStop(0.55, css(col, b.spot ? 0.4 : 0.35));
        g.addColorStop(1, css(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Soft diagonal window reflection for lenses (white with alpha). */
function sheenTexture() {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, s, s * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.27, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.34, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.44, 'rgba(255,255,255,0.0)');
  g.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const top = ctx.createLinearGradient(0, 0, 0, s * 0.3);
  top.addColorStop(0, 'rgba(255,255,255,0.18)');
  top.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, s, s * 0.3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vertical alpha map for gradient sun lenses (green channel = alpha). */
function gradientAlpha(from: number, to: number) {
  const c = canvas(4, 128);
  const ctx = c.getContext('2d')!;
  const ratio = clamp(to / Math.max(0.01, from), 0, 1);
  const v = (x: number) => Math.round(x * 255);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, `rgb(${v(1)},${v(1)},${v(1)})`);
  g.addColorStop(0.28, `rgb(${v(1)},${v(1)},${v(1)})`);
  g.addColorStop(0.92, `rgb(${v(ratio)},${v(ratio)},${v(ratio)})`);
  g.addColorStop(1, `rgb(${v(ratio)},${v(ratio)},${v(ratio)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */
/** Lens outline (superellipse family) for a frame shape; `side` −1 = wearer's right lens (viewer's left). */
function outline(shape: FrameShape | 'brow', side: number) {
  if (shape === 'brow') {
    // (nearly square above, where the bar lies; round below)
    return Array.from({ length: 96 }, (_, i) => {
      const a = Math.PI / 2 + (i / 96) * TAU;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const power = 2 / (sin > 0 ? 4.2 : 2.5);
      return new THREE.Vector2(0.48 * Math.sign(cos) * Math.abs(cos) ** power, 0.34 * Math.sign(sin) * Math.abs(sin) ** power);
    });
  }
  return outlinePoints(shape, side).map((p) => new THREE.Vector2(p.x, p.y));
}

function ringGeometry(points: THREE.Vector2[], halfW: number, halfH: number, rim: number, depth: number) {
  const outer = points.map((p) => new THREE.Vector2(p.x * (1 + rim / halfW), p.y * (1 + rim / halfH)));
  const shape = new THREE.Shape(outer);
  shape.holes.push(new THREE.Path(points.map((p) => p.clone().multiplyScalar(0.985)).reverse()));
  const bevel = Math.min(0.009, rim * 0.22);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
  geometry.translate(0, 0, -depth / 2);
  return { geometry, outer };
}

/** The part of a rim above a line: as thick as `rim` in the middle, thinner towards both ends. `from` … `to` count along the
 *  outline from the middle of the brow (negative: clockwise). */
function browGeometry(points: THREE.Vector2[], from: number, to: number, halfW: number, halfH: number, rim: number, depth: number, thin: number) {
  const at = (i: number) => points[(i + points.length) % points.length];
  const outer: THREE.Vector2[] = [];
  const inner: THREE.Vector2[] = [];
  for (let i = from; i <= to; i += 1) {
    const end = Math.min((i - from) / -from, (to - i) / to); // 0 at the ends, 1 in the middle
    const r = rim * (thin + (1 - thin) * Math.sqrt(Math.min(1, end * 1.6)));
    outer.push(new THREE.Vector2(at(i).x * (1 + r / halfW), at(i).y * (1 + r / halfH)));
    inner.push(at(i).clone().multiplyScalar(0.985));
  }
  const bevel = Math.min(0.009, rim * thin * 0.22);
  const geometry = new THREE.ExtrudeGeometry(new THREE.Shape([...outer, ...inner.reverse()]), { depth, steps: 1, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** The outline as a wire, all around or only a part of it. */
function wire(points: THREE.Vector2[], radius: number, material: THREE.Material, from = 0, to = points.length) {
  const path: THREE.Vector3[] = [];
  for (let i = from; i <= to; i += 2) path.push(new THREE.Vector3(points[i % points.length].x, points[i % points.length].y, 0));
  return tube(path, radius, material, 90);
}

function lensGeometry(points: THREE.Vector2[]) {
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => p.clone().multiplyScalar(0.99))), 4);
  // Normalise UVs to the lens box so alpha / reflection textures map the same on every shape.
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const w = box.max.x - box.min.x || 1;
  const h = box.max.y - box.min.y || 1;
  for (let i = 0; i < pos.count; i += 1) uv.setXY(i, (pos.getX(i) - box.min.x) / w, (pos.getY(i) - box.min.y) / h);
  uv.needsUpdate = true;
  return geometry;
}

function tube(points: THREE.Vector3[], radius: number, material: THREE.Material, segments = 24) {
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 10, false), material);
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
// The Havana sheets have broad, very dark islands separated by narrow amber
// windows, not regularly spaced dots. Warp a periodic field in the rolling
// direction of the acetate. This runs at frame selection, never per pixel
// on the GPU. The temples use a different crop of the same stock.
function havanaSheet(frame: string, seed: number) {
  const random = mulberry32(seed + 17);
  const tile = Float32Array.from({ length: 64 * 64 }, () => random());
  function noise(x: number, y: number, nx: number, ny: number) {
    x *= nx;
    y *= ny;
    const ix = Math.floor(x), iy = Math.floor(y);
    const a = ix & (nx - 1), b = (ix + 1) & (nx - 1);
    const c = (iy & (ny - 1)) * 64, d = ((iy + 1) & (ny - 1)) * 64;
    const u = THREE.MathUtils.smoothstep(x - ix, 0, 1);
    const v = THREE.MathUtils.smoothstep(y - iy, 0, 1);
    return (1 - v) * ((1 - u) * tile[c + a] + u * tile[c + b]) +
      v * ((1 - u) * tile[d + a] + u * tile[d + b]);
  }
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const base = new THREE.Color(frame).convertLinearToSRGB();
  const rgb = [base.r, base.g, base.b].map(v => 255 * v);
  const ink = [25, 19, 20], honey = [202, 127, 58];
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size, y = Math.floor(i / size) / size;
    const u = x + 0.085 * noise(x, y, 4, 4) + 0.012 * noise(x, y, 16, 16);
    const v=y+.12*noise(x,y,8,8);
    const value = 0.7 * noise(u, v, 8, 8) + 0.21 * noise(x, y, 8, 4) + 0.09 * noise(u, v, 64, 32);
    const chestnut = THREE.MathUtils.smoothstep(value, 0.38, 0.66);
    const amber = THREE.MathUtils.smoothstep(value, 0.54, 0.91);
    for (let j = 0; j < 3; j++) {
      const stain = THREE.MathUtils.lerp(ink[j], rgb[j], chestnut);
      data[i * 4 + j] = THREE.MathUtils.lerp(stain, honey[j], amber);
    }
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Softboxes raking across a polished acetate edge. Analytic so the highlight
// survives even on phones without half-float environment maps.
function polished(stock: THREE.MeshPhysicalMaterial, edgeFill = false) {
  stock.onBeforeCompile = shader => {
    shader.uniforms.edgeFill = {value:edgeFill};
    shader.fragmentShader = 'uniform bool edgeFill;\n'+shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 bounce = reflect(-geometryViewDir, normal);
      float grazing = 1.0-saturate(dot(geometryViewDir,normal));
      float card = 1.0-smoothstep(.08,.18,abs(bounce.y-.53+.12*bounce.x));
      float stripLight = 1.0-smoothstep(.035,.105,abs(bounce.x+.72-.24*bounce.y));
      float gloss = .012 + .048*pow(grazing,2.0)
        + (.16*card+.105*stripLight)*smoothstep(-.3,.54,bounce.z);
      // Long soft box across the top roll and a cool fill at the nose.
      gloss+=.034*(1.-smoothstep(.06,.48,abs(bounce.x+.28)))*(1.-smoothstep(.03,.3,abs(bounce.y+.38)));
      gloss+=.18*(1.-smoothstep(.02,.11,abs(bounce.y-.76)));
      outgoingLight += vec3(.95,.945,1.)*gloss;
      if (edgeFill) {
        // Light reflected off the studio cards at the rolled shoulders.
        float cardEdge = 1.-smoothstep(.04,.48,abs(bounce.x-.65));
        float rake = smoothstep(.06,.55,grazing);
        outgoingLight += vec3(.92,.93,1.)*(.035*cardEdge+.039*rake);
      }
      #include <opaque_fragment>
    `);
  };
  return stock;
}

function sunMaterials(look: FrameLook, id: number) {
  const hardware = new THREE.MeshStandardMaterial({
    color: look.hardware, metalness: 0.95, roughness: 0.155, envMapIntensity: 0.68,
  });
  if (id===11) {
    hardware.emissive.set('#d89851');
    hardware.emissiveIntensity=.44;
    hardware.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 r=reflect(-geometryViewDir,normal);
        float glint=1.-smoothstep(.06,.31,abs(r.y-.18));
        outgoingLight=outgoingLight*(.35+.72*abs(r.x))+vec3(.98,.81,.58)*glint;
        #include <opaque_fragment>
      `);
    };
  } else if(id!==33) {
    hardware.emissive.copy(hardware.color);
    hardware.emissiveIntensity=.38;
  }
  const p = { color: look.frame, envMapIntensity: 0.34 };
  const lacquer = { metalness: 0, roughness: 0.26, clearcoat: 0.86, clearcoatRoughness: 0.095, ior: 1.42 };
  let front: THREE.MeshPhysicalMaterial;
  switch (look.finish) {
    case 'metal':
      front = new THREE.MeshPhysicalMaterial({
        ...p, metalness: 0.94, roughness: 0.19, clearcoat: 0.14, clearcoatRoughness: 0.12, envMapIntensity: 0.57,
      });
      if (id===11 || id===33) {
        front.onBeforeCompile=shader=>{
          shader.uniforms.goldRim={ value:id===11 };
          shader.fragmentShader='uniform bool goldRim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 n=normalize(normal);
            vec3 r=reflect(-geometryViewDir,n);
            float line=1.-smoothstep(.08,.33,abs(r.z-.66));
            float ceiling=.5+.5*r.y;
            vec3 alloy=goldRim ? vec3(.77,.425,.147) : vec3(.37,.38,.43);
            float edge=goldRim ? .24 : .045;
            float gloss=edge+.48*(1.-ceiling)+.58*line;
            outgoingLight=outgoingLight*.48+gloss*alloy+line*vec3(.29,.25,.21);
            if(goldRim) {
              float streak=1.-smoothstep(.04,.24,abs(r.y-.22*r.x+.13));
              outgoingLight=outgoingLight*(.59+.51*abs(r.x))+vec3(.95,.8,.59)*streak;
            }
            #include <opaque_fragment>
          `);
        };
      } else {
        // Even without an HDR environment, give the wire a bright
        // reflection and a shadow return on the opposite rolled edge.
        front.onBeforeCompile=shader=>{
          shader.uniforms.wireTint={value:front.color};
          shader.fragmentShader='uniform vec3 wireTint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 ray=reflect(-geometryViewDir,normal);
            float band=1.-smoothstep(.08,.35,abs(ray.y+.18*ray.x));
            float value=smoothstep(.012,.33,max(wireTint.r,wireTint.b));
            vec3 alloy=wireTint*(.48+.93*abs(ray.x)+.48*ray.y);
            outgoingLight=outgoingLight*.57+alloy+(.01+.04*value)+band*mix(vec3(.063),vec3(.82,.79,.71),value);
            #include <opaque_fragment>
          `);
        };
      }
      break;
    case 'matte':
      front = new THREE.MeshPhysicalMaterial({
        ...p, roughness: 0.57, clearcoat: 0.09, clearcoatRoughness: 0.32, ior: 1.37,
      });
      if(id===18) {
        front.emissive.set('#202331');
        front.emissiveIntensity=.67;
        polished(front,true);
      } else {
        front.emissive.copy(front.color);
        front.emissiveIntensity=.31;
        polished(front);
      }
      break;
    case 'crystal': {
      const clear=[21,27,32,39,65,71].includes(id);
      const patterned=[44,68,69].includes(id);
      front = new THREE.MeshPhysicalMaterial({
        ...p, ...lacquer, transparent: true, opacity: clear ? .19 : patterned ? .89 : .54,
        clearcoat: 1, roughness: 0.155, ior:1.49,
      });
      if(patterned){
        front.map=laminate(id);
        front.color.set('#ffffff');
      }else front.color.multiplyScalar(clear?1.15:.93);
      if (!patterned && id!==71) {
        const smoked=[6,13,19,26,27,31,47,52,75,96].includes(id);
        front.opacity=clear && id!==27 ? .14 : smoked ? .365 : .43;
        front.side=THREE.DoubleSide;
        front.onBeforeCompile=shader=>{
          shader.vertexShader='attribute float rollDepth; varying float bevelDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            bevelDepth=abs(rollDepth);
          `);
          shader.uniforms.stockColour={value:new THREE.Color(look.frame)};
          shader.uniforms.coolStock={value:smoked};
          shader.fragmentShader='varying float bevelDepth; uniform vec3 stockColour; uniform bool coolStock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 reflected=reflect(-geometryViewDir,normal);
            float shoulder=smoothstep(.0,.52,bevelDepth);
            float line=1.-smoothstep(.03,.135,abs(bevelDepth-.235));
            float grazing=1.-abs(dot(normal,geometryViewDir));
            float path=saturate(.85*shoulder+grazing);
            vec3 lustre=vec3(.063,.054,.094);
            float spec=1.-smoothstep(.1,.39,abs(reflected.x+.55));
            outgoingLight=mix(.56*outgoingLight+lustre*.66,vec3(.025,.02,.039),path);
            outgoingLight+=vec3(.095,.084,.105)*(spec+.28*abs(reflected.y));
            outgoingLight+=vec3(.39,.38,.45)*line*(.75+.24*reflected.y);
            outgoingLight*=1.-.44*smoothstep(.54,.85,bevelDepth);
            diffuseColor.a=mix(diffuseColor.a,.80,path);
            if (!coolStock) {
              vec3 core=stockColour*stockColour*.45;
              vec3 layer=mix(stockColour*.70,core,path);
              outgoingLight=layer+.095*spec+.22*line+.045*abs(reflected.x);
              outgoingLight*=1.-.49*smoothstep(.29,.91,bevelDepth);
              diffuseColor.a=mix(opacity,.87,path);
            }
            #include <opaque_fragment>
          `);
        };
        break;
      }
      // Approximate the greater optical thickness at the rolled edges.
      // No extra refraction camera/pass, including over the live video.
      front.onBeforeCompile = shader => {
        shader.uniforms.roseLaminate = {value:id===71};
        shader.vertexShader='attribute float rollDepth; varying float bevelDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          bevelDepth=rollDepth;
        `);
        shader.fragmentShader = 'varying float bevelDepth; uniform bool roseLaminate;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
          float pathLength = 1.0 - saturate(abs(dot(geometryViewDir, normal)));
          vec3 r=reflect(-geometryViewDir,normal);
          float glint=1.-smoothstep(.035,.14,abs(r.y-.54-.15*r.x));
          float rimLight=1.-smoothstep(.045,.135,abs(pathLength-.29));
          outgoingLight -= totalDiffuse * pathLength * .84;
          outgoingLight += vec3(.74,.81,.96)*(.38*glint+.19*rimLight+.028);
          float roll = smoothstep(.0,.79,abs(bevelDepth));
          outgoingLight *= 1.0-.71*roll;
          outgoingLight += vec3(.43,.45,.46)*(1.-smoothstep(.04,.3,abs(abs(bevelDepth)-.36)));
          if (roseLaminate && bevelDepth>0.) outgoingLight = mix(outgoingLight,vec3(.47,.058,.063),roll*.87);
          diffuseColor.a = mix(diffuseColor.a, .96, min(1.,roll+pathLength*1.28));
          #include <opaque_fragment>
        `);
      };
      break;
    }
    case 'tortoise': {
      const map = havanaSheet(look.frame, id);
      const templeMap = map.clone();
      templeMap.repeat.set(1.94, 0.23);
      templeMap.offset.set(0.25, 0.68);
      const stock = { ...lacquer, envMapIntensity: 0.31 };
      front = new THREE.MeshPhysicalMaterial({ ...stock, map });
      return { front: polished(front), hardware, temple: polished(new THREE.MeshPhysicalMaterial({ ...stock, map: templeMap })) };
    }
    case 'gloss':
      if(id===81 || id===79){
        front=polished(new THREE.MeshPhysicalMaterial({...p,...lacquer,transparent:true}));
        const shine=front.onBeforeCompile;
        front.onBeforeCompile=(shader,renderer)=>{
          shine(shader,renderer);
          shader.vertexShader='varying float shadeHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            shadeHeight=position.y;
          `);
          shader.fragmentShader='varying float shadeHeight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            float fade=smoothstep(-5.,20.,-shadeHeight);
            outgoingLight+=vec3(.051,.039,.029)*fade;
            diffuseColor.a=1.-.29*fade;
            #include <opaque_fragment>
          `);
        };
        return {front,temple:polished(new THREE.MeshPhysicalMaterial({...p,...lacquer})),hardware};
      }
      front = polished(new THREE.MeshPhysicalMaterial({ ...p, ...lacquer }),id===16);
      if (id===16) {
        front.emissive.set('#241314');
        front.emissiveIntensity=.77;
      }
      break;
    default:
      front = polished(new THREE.MeshPhysicalMaterial({ ...p, ...lacquer }));
  }
  // Keep the bevel-depth attribute exclusive to the milled front.
  // A temple has a different cross section and no rollDepth.
  const temple=look.finish==='crystal'?
    new THREE.MeshPhysicalMaterial({color:look.frame,map:front.map,transparent:true,opacity:Math.min(.88,front.opacity+.19),
      roughness:.23,clearcoat:.65,envMapIntensity:.56}):front;
  if (temple.map) temple.color.set('#ffffff');
  return { front, temple, hardware };
}

function frameMaterials(look: FrameLook) {
  const p: THREE.MeshPhysicalMaterialParameters = { color: look.frame, envMapIntensity: 0.85 };
  let front: THREE.MeshPhysicalMaterial;
  let temple: THREE.MeshPhysicalMaterial;
  switch (look.finish) {
    case 'metal':
      front = new THREE.MeshPhysicalMaterial({ ...p, metalness: 0.88, roughness: 0.26, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.25 });
      temple = front;
      break;
    case 'matte':
      front = new THREE.MeshPhysicalMaterial({ ...p, metalness: 0.04, roughness: 0.62, clearcoat: 0.08, clearcoatRoughness: 0.6 });
      temple = front;
      break;
    case 'crystal':
      front = new THREE.MeshPhysicalMaterial({ ...p, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.62 });
      temple = front;
      break;
    case 'tortoise': {
      const map = tortoiseTexture(look.frame);
      map.repeat.set(2, 2);
      const templeMap = map.clone();
      templeMap.needsUpdate = true;
      templeMap.repeat.set(5, 0.35);
      front = new THREE.MeshPhysicalMaterial({ map, metalness: 0.02, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.6 });
      temple = new THREE.MeshPhysicalMaterial({ map: templeMap, metalness: 0.02, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.6 });
      break;
    }
    default:
      front = new THREE.MeshPhysicalMaterial({ ...p, metalness: 0.04, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.5 });
      temple = front;
  }
  const hardware = new THREE.MeshStandardMaterial({ color: look.hardware, metalness: 0.92, roughness: 0.24, envMapIntensity: 1.2 });
  return { front, temple, hardware };
}

function lensMaterials(lens: LensTint) {
  const clear = lens.opacity < 0.3 && !lens.mirror;
  const alphaMap = lens.gradientTo != null ? gradientAlpha(lens.opacity, lens.gradientTo) : null;
  // A tinted lens is a filter, not a lit surface: an unlit absorption layer lets the eyes / photo show through
  // at (1 − opacity). Mirror coatings are the exception — a lit, metallic layer that picks up the environment.
  const tint: THREE.Material = lens.mirror
    ? new THREE.MeshPhysicalMaterial({
        color: lens.color,
        transparent: true,
        opacity: lens.opacity,
        roughness: 0.12,
        metalness: 0.9,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.5,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaMap,
      })
    : new THREE.MeshBasicMaterial({
        color: lens.color,
        transparent: true,
        opacity: lens.opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        alphaMap,
      });
  const sheen = new THREE.MeshBasicMaterial({
    map: sheenTexture(),
    transparent: true,
    opacity: clear ? 0.75 : 0.5,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  return { tint, sheen };
}

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */
function faceOccluder() {
  // A depth-only head volume hides far-side temples behind the head at oblique angles. A slightly "boxy"
  // ellipsoid (flatter face and sides) matches a head better than a sphere, so the far hinge disappears sooner.
  const geometry = new THREE.SphereGeometry(1, 32, 20);
  const pos = geometry.attributes.position;
  const boxy = (v: number, k: number) => Math.sign(v) * Math.pow(Math.abs(v), k);
  for (let i = 0; i < pos.count; i += 1) pos.setXYZ(i, boxy(pos.getX(i), 0.7), pos.getY(i), boxy(pos.getZ(i), 0.8));
  geometry.computeVertexNormals();
  const mask = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: true }));
  mask.name = 'face-depth-mask';
  mask.scale.set(0.95, 1.3, 0.86);
  mask.position.set(0, -0.24, -0.98);
  mask.renderOrder = -1;
  return mask;
}

export function createGlassesModel(spec: FrameModelSpec) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const { build, look, rims } = spec;
  // (a bar above holds lenses that are flat above and round below)
  const brow = rims === 'brow' || rims === 'bar';
  const shape = brow ? 'brow' : spec.shape;
  const d = safeDims(spec.dims);
  const metal = build === 'metal' || rims === 'none' || rims === 'half';
  const unit = NOMINAL_WIDTH / d.frameWidth;
  const halfW = (d.lensWidth * unit) / 2;
  const halfH = (d.lensHeight * unit) / 2;
  const lensCenter = ((d.lensWidth + d.bridgeWidth) * unit) / 2;
  const frameHalf = NOMINAL_WIDTH / 2;
  const arm = d.templeLength * unit;
  const rim = (metal ? 1.15 : build === 'mixed' ? 2.6 : shape === 'wrap' ? 3.0 : 3.9) * unit;
  const depth = metal ? 0.05 : 0.085;
  const wrapYaw = shape === 'wrap' ? 0.22 : 0.04;
  const hingeY = halfH * (brow ? 0.6 : shape === 'aviator' ? 0.62 : shape === 'cat-eye' ? 0.55 : 0.42);
  const hingeZ = shape === 'wrap' ? -0.13 : -0.025;

  if (spec.sun) {
    const mats = sunMaterials(look, spec.sun.id);
    const front = new THREE.Group();
    front.scale.setScalar(unit);
    root.userData.shadow = buildSunFront(front, { ...spec.sun, dims: d }, mats);
    root.userData.arms = [front.getObjectByName('temple-left'),front.getObjectByName('temple-right')];
    const thickness = spec.sun.style.rim==='acetate' ? spec.sun.style.thick*.73 : 1;
    root.userData.restHeight=(d.lensHeight/2+thickness+.28)*unit;
    if (isCalibrated(spec.sun.id)) {
      // Locate the actual contact line of each custom front, excluding
      // the dropped ear tips. Thin metal rims and broad acetate frames
      // rest at different depths relative to the face plane.
      const base=new THREE.Vector3(0,Infinity,0);
      for(const mesh of front.children) {
        if (!(mesh instanceof THREE.Mesh) || mesh===root.userData.shadow) continue;
        const p=mesh.geometry.getAttribute('position');
        mesh.updateMatrix();
        const v=new THREE.Vector3();
        for(let i=0;i<p.count;i++) {
          v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix);
          if (v.y<base.y) base.copy(v);
        }
      }
      root.userData.restHeight=-base.y*unit;
      root.userData.restDepth=base.z*unit;
    }
    const mask = faceOccluder();
    root.userData.occluder = mask;
    root.add(front, mask);
    return root;
  }
  const mats = frameMaterials(look);
  const lens = lensMaterials(look.lens);
  // a thin wire holds the lens from below; without one its ground edge shows: faint, or it would look like a wire on the dark stage
  const wired = rims === 'brow' || rims === 'two';
  const edge = rims && !wired ? new THREE.MeshStandardMaterial({ color: '#8b959b', transparent: true, opacity: 0.42, metalness: 0, roughness: 0.5 }) : null;

  let rightOuter: THREE.Vector2[] = [];
  for (const side of [-1, 1]) {
    const raw = outline(shape, side);
    const maxX = Math.max(...raw.map((p) => Math.abs(p.x)));
    const maxY = Math.max(...raw.map((p) => Math.abs(p.y)));
    const points = raw.map((p) => new THREE.Vector2((p.x * halfW) / maxX, (p.y * halfH) / maxY));

    const lensRoot = new THREE.Group();
    lensRoot.position.x = side * lensCenter;
    lensRoot.rotation.y = side * wrapYaw;
    const { geometry, outer } = ringGeometry(points, halfW, halfH, rims ? 1.15 * unit : rim, depth);
    if (side > 0) rightOuter = outer;
    const ring = new THREE.Group();
    if (!rims) ring.add(new THREE.Mesh(geometry, mats.front));
    else {
      geometry.dispose();
      const n = points.length;
      // how far the rim comes down: a quarter of the way round is the side of the lens (outlines begin above, towards x < 0)
      const [nose, ear] = brow ? [18, 25] : [27, 27];
      const [to, from] = side > 0 ? [nose, -ear] : [ear, -nose];
      if (rims === 'none') ring.add(wire(points, 0.007, edge!));
      else {
        const above = brow
          ? browGeometry(points, from, to, halfW, halfH, 4.6 * unit, 0.085, 0.3)
          : browGeometry(points, from, to, halfW, halfH, (build === 'metal' ? 1.5 : 2.2) * unit, 0.05, 0.5);
        ring.add(new THREE.Mesh(above, mats.front));
        ring.add(wire(points, wired ? 0.012 : 0.006, wired ? mats.hardware : edge!, to - 1, n + from + 1));
      }
    }
    const lensGeo = lensGeometry(points);
    const tint = new THREE.Mesh(lensGeo, lens.tint);
    tint.position.z = 0.004;
    tint.renderOrder = 2;
    const sheen = new THREE.Mesh(lensGeo.clone(), lens.sheen);
    sheen.position.z = 0.012;
    sheen.renderOrder = 3;
    tint.userData.flatLens = sheen.userData.flatLens = true; // the lens simulator swaps these for real thick lenses
    lensRoot.add(ring, tint, sheen);
    root.add(lensRoot);

    // Endpiece: from the rim at hinge height out to the full frame width.
    const atHinge = outer.filter((p) => side * p.x > 0).reduce((best, p) => (Math.abs(p.y - hingeY) < Math.abs(best.y - hingeY) ? p : best), outer[0]);
    const rimEdge = lensCenter + Math.abs(atHinge.x) * Math.cos(wrapYaw) - 0.03;
    const endW = Math.max(0.05, frameHalf - rimEdge);
    const endpiece = new THREE.Mesh(new THREE.BoxGeometry(endW, metal ? 0.05 : Math.max(0.07, halfH * 0.42), metal ? 0.045 : depth * 0.9), metal && !rims ? mats.hardware : mats.front);
    endpiece.position.set(side * (rimEdge + endW / 2), hingeY, hingeZ);
    root.add(endpiece);
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.05, metal ? 0.04 : 0.055, 0.07), mats.hardware);
    hinge.position.set(side * (frameHalf - 0.02), hingeY, hingeZ - 0.05);
    root.add(hinge);

    const temple = tube(
      [
        new THREE.Vector3(side * (frameHalf - 0.02), hingeY, hingeZ - 0.04),
        new THREE.Vector3(side * (frameHalf + 0.012), hingeY, hingeZ - arm * 0.2),
        new THREE.Vector3(side * (frameHalf + 0.018), hingeY - 0.03, -arm * 0.72),
        new THREE.Vector3(side * (frameHalf - 0.04), hingeY - 0.24, -arm * 0.97),
      ],
      metal ? 0.016 : 0.03,
      mats.temple,
      30,
    );
    root.add(temple);

    if (build !== 'acetate') {
      // Nose pads on adjustable arms.
      const padX = side * (lensCenter - halfW - 0.005);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#efe9df', transparent: true, opacity: 0.55, roughness: 0.25, depthWrite: false }));
      pad.scale.set(0.45, 0.9, 0.3);
      pad.position.set(padX + side * 0.01, -halfH * 0.32, -0.08);
      root.add(pad);
      root.add(tube([new THREE.Vector3(padX + side * 0.02, -halfH * 0.02, -0.01), new THREE.Vector3(padX, -halfH * 0.18, -0.05), new THREE.Vector3(padX + side * 0.01, -halfH * 0.3, -0.075)], 0.008, mats.hardware, 10));
    }
  }

  if (metal || brow) {
    // Thin wire bridge (rimless: its feet lie on the lenses).
    const bridgeEnd = lensCenter - halfW - rim * 0.4 + (rims === 'none' ? halfW * 0.16 : 0);
    const bridgeY = halfH * (brow ? 0.5 : shape === 'aviator' ? 0.3 : 0.24);
    root.add(
      tube([new THREE.Vector3(-bridgeEnd, bridgeY, 0), new THREE.Vector3(0, bridgeY + halfH * 0.16, 0.018), new THREE.Vector3(bridgeEnd, bridgeY, 0)], brow ? 0.024 : 0.017, rims && !brow ? mats.front : mats.hardware, 22),
    );
  } else {
    // Solid keyhole bridge that merges into both rims (acetate fronts).
    const nasal = (y: number) => {
      const near = rightOuter.filter((p) => p.x < 0).reduce((best, p) => (Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best), rightOuter[0]);
      return lensCenter - Math.abs(near.x) * Math.cos(wrapYaw) + rim * 0.7;
    };
    const yTop = halfH * 0.62;
    const yBot = halfH * 0.1;
    const xTop = nasal(yTop);
    const xBot = nasal(yBot);
    const s = new THREE.Shape();
    s.moveTo(-xTop, yTop);
    s.lineTo(xTop, yTop);
    s.lineTo(xBot, yBot);
    s.quadraticCurveTo(0, yBot + (yTop - yBot) * 1.1, -xBot, yBot);
    s.closePath();
    const bridgeDepth = depth * 0.86;
    const bevel = Math.min(0.008, rim * 0.2);
    const geo = new THREE.ExtrudeGeometry(s, { depth: bridgeDepth, steps: 1, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 });
    geo.translate(0, 0, -bridgeDepth / 2 + 0.004);
    root.add(new THREE.Mesh(geo, mats.front));
  }
  if (shape === 'aviator') {
    // Double bridge / brow bar.
    const end = lensCenter - halfW * 0.3;
    root.add(tube([new THREE.Vector3(-end, halfH * 0.84, 0), new THREE.Vector3(0, halfH * 0.9, 0.015), new THREE.Vector3(end, halfH * 0.84, 0)], 0.015, mats.hardware, 26));
  }

  const occluder = faceOccluder();
  root.add(occluder);
  root.userData.occluder = occluder;
  return root;
}

function visualBounds(model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const include = (child: THREE.Object3D) => {
    // Try-on-only helpers may be whole groups, and are not part of the frame's silhouette.
    if (child === model.userData.occluder || child === model.userData.shadow) return;
    if (child instanceof THREE.Mesh) {
      child.geometry.computeBoundingBox();
      bounds.union(child.geometry.boundingBox!.clone().applyMatrix4(child.matrixWorld));
    }
    child.children.forEach(include);
  };
  include(model);
  return bounds;
}

function showFaceHelpers(model: THREE.Object3D, visible: boolean) {
  for (const helper of [model.userData.occluder, model.userData.shadow]) {
    if (helper) helper.visible = visible;
  }
  // The section turning down behind the ears isn't visible on a wearer.
  // Leave it intact for the freestanding product shot.
  model.traverse(child => {
    if (child instanceof THREE.Mesh && child.geometry.userData.earStart != null) {
      child.geometry.setDrawRange(0, visible ? child.geometry.userData.earStart : Infinity);
    }
  });
}

/** The view in which the 3D stage opens. */
const THREE_QUARTER = 0.46;
const OPENING_PITCH = 0.21;

/** Scale + centre that fit the rotated model bounds into the stage (viewer mode). */
function fitViewer(bounds: THREE.Box3, yaw: number, pitch: number, aspect: number, zoom: number) {
  const rotation = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  const rotated = bounds.clone().applyMatrix4(rotation);
  const size = rotated.getSize(new THREE.Vector3());
  const center = rotated.getCenter(new THREE.Vector3());
  const widthShare = clamp(1.02 - aspect * 0.14, 0.8, 0.9);
  const halfW = Math.max(size.x / 2, 0.001);
  const halfH = Math.max(size.y / 2, 0.001);
  const base = Math.min((aspect * widthShare) / halfW, 0.64 / halfH);
  // Bias toward the front without spending the gutter needed by the far temple on narrow screens.
  const front = new THREE.Vector3((bounds.min.x + bounds.max.x) / 2, (bounds.min.y + bounds.max.y) / 2, bounds.max.z).applyMatrix4(rotation);
  const slack = Math.max(0, (aspect * 0.95) / base - halfW);
  const shift = clamp((front.x - center.x) * 0.5 * Math.max(0, Math.cos(yaw)) ** 2, -slack, slack);
  center.x += shift;
  // Damping may lag a rapid turn or resize. Constrain that lag, not an intentional close-up.
  const limit = Math.min((aspect * 0.96) / (halfW + Math.abs(shift)), 0.84 / halfH);
  return { scale: base * zoom, maxScale: limit * Math.max(1, zoom), center };
}

function disposeObject(object: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    (Array.isArray(child.material) ? child.material : [child.material]).forEach((m: THREE.Material) => materials.add(m));
  });
  materials.forEach((m) => {
    Object.values(m as unknown as Record<string, unknown>).forEach((v) => {
      if (v instanceof THREE.Texture) textures.add(v);
    });
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
}

/* ------------------------------------------------------------------ */
/* Renderer                                                            */
/* ------------------------------------------------------------------ */
export function createTryOnRenderer(
  host: HTMLElement,
  initial: FrameModelSpec,
  hooks: { onContextLost?: () => void; onContextRestored?: () => void } = {},
): TryOnRenderer {
  // Throws when WebGL is unavailable — the caller shows a fallback.
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.setClearColor(0x000000, 0);
  const el = renderer.domElement;
  el.style.position = 'absolute';
  el.style.inset = '0';
  el.style.width = '100%';
  el.style.height = '100%';
  el.style.pointerEvents = 'none';
  host.appendChild(el);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  camera.position.set(0, 0, 6);
  camera.lookAt(0, 0, 0);
  // The product shot uses a long lens. Camera/portrait overlays remain
  // orthographic: their pixel registration must not vary with camera depth.
  const distance = 10.5;
  const studio = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(1 / distance)), 1, 0.01, 40);
  studio.position.z = distance;
  let productView = !!initial.sun;
  let productId = initial.sun?.id;
  let frontPreset = true;
  const activeCamera = () => mode === 'viewer' && productView ? studio : camera;
  scene.add(new THREE.HemisphereLight('#fff7ea', '#625e56', 0.85));
  const key = new THREE.DirectionalLight('#fff2dc', 1.7);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const rimLight = new THREE.DirectionalLight('#e3e9ed', 0.95);
  rimLight.position.set(4, 1, 3);
  scene.add(rimLight);
  let envTarget:THREE.WebGLRenderTarget | undefined;
  if (renderer.capabilities.isWebGL2 || renderer.extensions.has('OES_texture_half_float')) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment(renderer);
    envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    room.dispose();
    pmrem.dispose();
  }
  const table=tableShadow();
  scene.add(table);

  let model = createGlassesModel(initial);
  let bounds = visualBounds(model);
  let hull = productView ? silhouette(model) : null;
  let folded=false;
  function poseFolded(on:boolean) {
    const desired=on && mode==='viewer' && productId===102;
    if (folded===desired) return;
    folded=desired;
    model.position.set(0,0,0);
    model.quaternion.identity();
    model.scale.setScalar(1);
    setFolded(model,folded);
    bounds=visualBounds(model);
    hull=silhouette(model);
    current.fit=fitAt(current.yaw,current.pitch).scale;
  }
  const fitAt=(yaw:number,pitch:number)=>hull?orbitFit(hull,yaw,pitch,aspect,viewerZoom,distance,shotRoll(productId,yaw))
    :fitViewer(bounds,yaw,pitch,aspect,viewerZoom);
  showFaceHelpers(model, false);
  scene.add(model);

  let aspect = 1;
  let mode: RenderMode = 'viewer';
  let frame: number | null = null;
  let last = performance.now();
  let disposed = false;
  let contextLost = false;
  let inViewport = true;
  let viewerYaw = 0;
  let viewerPitch = frontPitch(productId);
  let viewerZoom = 1;
  let offsetX=0,offsetY=0;
  let autoRotate = false;
  let touched = false; // the visitor has turned the glasses or chosen a view
  let autoBase = 0;
  let autoT = 0;
  const current = { x: 0.5, y: 0.47, scale: 0.34, yaw: 0, pitch: 0, roll: 0, visible: true, fit: 1 };
  const target = { ...current };

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    aspect = width / height;
    camera.left = -aspect;
    camera.right = aspect;
    camera.top = 1;
    camera.bottom = -1;
    camera.updateProjectionMatrix();
    studio.aspect = aspect;
    studio.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    resume();
  };

  const loop = (time: number) => {
    frame = null;
    if (disposed || contextLost || document.hidden || !inViewport) return;
    const delta = Math.min(0.05, Math.max(0.001, (time - last) / 1000));
    last = time;
    const viewer = mode === 'viewer';
    if (viewer) {
      if (autoRotate) {
        autoT += delta;
        viewerYaw = autoBase + 0.35 * Math.sin(autoT * 0.55);
      }
      Object.assign(target, { x: 0.5, y: 0.47, yaw: viewerYaw, pitch: viewerPitch, roll: 0, visible: true });
    }
    // Smooth sub-pixel jitter at rest, but follow intentional head movement
    // quickly. Measure displacement as a fraction of the worn frame width.
    const shift = Math.hypot(target.x-current.x, (target.y-current.y)/aspect,
      .5*(target.scale-current.scale)) / Math.max(.1,target.scale);
    const turn = Math.hypot(target.yaw-current.yaw,target.pitch-current.pitch,target.roll-current.roll);
    const follow = viewer ? 0 : 39 * THREE.MathUtils.smoothstep(Math.max(shift,turn*.42),.004,.066);
    current.x = damp(current.x, target.x, 13+follow, delta);
    current.y = damp(current.y, target.y, 13+follow, delta);
    current.scale = damp(current.scale, target.scale, 12+follow, delta);
    current.yaw = damp(current.yaw, target.yaw, viewer ? 7 : 11+follow, delta);
    current.pitch = damp(current.pitch, target.pitch, viewer ? 7 : 11+follow, delta);
    current.roll = damp(current.roll, target.roll, 12+follow, delta);
    model.visible = current.visible = target.visible;
    let scale = current.scale * aspect;
    let cx = 0;
    let cy = 0;
    if (viewer) {
      // Fit the current (interpolated) angle so fast preset changes never crop a temple; ease the fit itself.
      const fit = fitAt(current.yaw, current.pitch);
      current.fit = Math.min(damp(current.fit, fit.scale, 6, delta), fit.maxScale);
      scale = current.fit;
      cx = fit.center.x * scale - offsetX*2*aspect;
      cy = fit.center.y * scale - offsetY*2*aspect;
    }
    // Live/photo stay anchored at the bridge; only the viewer centres the rotated volume.
    model.position.set((current.x - 0.5) * 2 * aspect - cx, (0.5 - current.y) * 2 - cy, 0);
    model.scale.setScalar(scale);
    if (viewer && productView) model.quaternion.copy(orbitRotation(current.yaw,current.pitch,shotRoll(productId,current.yaw)));
    else model.rotation.set(current.pitch,current.yaw,-current.roll,viewer?'YXZ':'ZYX');
    // In an orthographic overlay even the far ear tip can project above
    // the head on a pitched face. Keep the near shoulder visible through
    // the turn but tuck the far side away behind its endpiece.
    const arms:THREE.Group[]|undefined=model.userData.arms;
    if(arms) for(let i=0;i<2;i++){
      const near=THREE.MathUtils.smoothstep((1-2*i)*current.yaw,-.04,.58);
      arms[i].scale.z=viewer?1:.068+.805*near;
    }
    if (viewer && productView) {
      // Keep the nearest corner on the framing plane. Everything behind
      // it recedes into the image, including both ear tips in the front view.
      const rotatedBounds = bounds.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(model.rotation));
      model.position.z = -rotatedBounds.max.z * scale;
    }
    table.visible = viewer && productView && current.pitch>-.03;
    if(table.visible){
      const size=bounds.getSize(new THREE.Vector3());
      table.scale.set(1.94*size.x*scale,1.94*size.z*scale,1);
      const contact=model.userData.restDepth;
      const depth=contact===undefined ? bounds.getCenter(new THREE.Vector3()).z : contact-.516*size.z;
      table.position.set(0,-(model.userData.restHeight ?? -bounds.min.y),depth);
      table.position.applyEuler(model.rotation).multiplyScalar(scale).add(model.position);
      table.quaternion.copy(model.quaternion);
      table.rotateX(-Math.PI/2);
    }
    renderer.render(scene, activeCamera());
    // One transparent draw clears the old overlay on tracking loss. The next pose wakes the loop.
    if (model.visible && !disposed && !contextLost && frame === null) frame = requestAnimationFrame(loop);
  };

  function pause() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  function resume() {
    if (document.hidden || !inViewport) return pause();
    // Camera updates and resize callbacks must not cancel a scheduled draw or reset its time delta.
    if (disposed || contextLost || !compiled || frame !== null) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function hideFace() {
    if (!target.visible && !model.visible) return;
    model.visible = target.visible = current.visible = false;
    resume();
  }

  // Shaders compile in the background (KHR_parallel_shader_compile where available) before the first frame, so
  // opening the studio doesn't freeze the page on a phone; the loop starts once they're ready.
  // compileAsync keeps polling the programs it started: releasing their materials before it settles makes three
  // throw, so frame swaps and teardown during that first moment wait for it.
  let compiled = false;
  const afterCompile: (() => void)[] = [];
  const whenCompiled = (fn: () => void) => (compiled ? fn() : void afterCompile.push(fn));
  void renderer
    .compileAsync(scene, camera)
    .catch(() => undefined)
    .then(() => {
      compiled = true;
      afterCompile.splice(0).forEach((fn) => fn());
      resume();
    });

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const viewportObserver = new IntersectionObserver(([entry]) => {
    inViewport = entry.isIntersecting;
    resume();
  });
  viewportObserver.observe(host);
  const onLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    pause();
    hooks.onContextLost?.();
  };
  const onRestored = () => {
    contextLost = false;
    resize();
    hooks.onContextRestored?.();
  };
  el.addEventListener('webglcontextlost', onLost);
  el.addEventListener('webglcontextrestored', onRestored);
  document.addEventListener('visibilitychange', resume);
  resume();

  return {
    setFoldedView: poseFolded,
    setMode(next) {
      // Re-placing an existing photo (resize / sliders) is not a mode change.
      if (next === mode && next !== 'viewer') return;
      mode = next;
      if(next!=='viewer') poseFolded(false);
      showFaceHelpers(model, mode !== 'viewer');
      if (next !== 'viewer') {
        table.visible = false;
        hideFace();
      }
      else {
        // Never carry the previous face's position, roll or accumulated yaw into the product view.
        Object.assign(current, { x: 0.5, y: 0.47, yaw: viewerYaw, pitch: viewerPitch, roll: 0, visible: true });
        current.fit = fitAt(viewerYaw, viewerPitch).scale;
      }
      resume();
    },
    setFacePose(pose) {
      if (mode === 'viewer') return;
      if (!pose || pose.visible === false || ![pose.x, pose.y, pose.scale, pose.yaw, pose.pitch, pose.roll].every(Number.isFinite) || pose.x < -0.05 || pose.x > 1.05 || pose.y < -0.05 || pose.y > 1.05) {
        return hideFace();
      }
      Object.assign(target, {
        x: clamp(pose.x, 0.04, 0.96),
        y: clamp(pose.y, 0.06, 0.94),
        scale: clamp(pose.scale, 0.1, 0.9),
        yaw: clamp(pose.yaw, -1.05, 1.05),
        pitch: clamp(pose.pitch, -0.55, 0.55),
        roll: clamp(pose.roll, -0.7, 0.7),
        visible: true,
      });
      // Appearing from hidden: start in place instead of gliding in from the last position.
      if (!current.visible || mode === 'photo') Object.assign(current, target);
      resume();
    },
    rotateViewer(dYaw, dPitch) {
      touched = true;
      frontPreset = false;
      viewerYaw += dYaw;
      viewerPitch = clamp(viewerPitch + dPitch, -0.5, 0.5);
      autoBase = viewerYaw;
      autoT = 0;
    },
    setViewerAngle(yaw, pitch) {
      frontPreset = yaw===0 && pitch===undefined;
      touched = true;
      // Take the short way round from wherever the frame has been spun to.
      viewerYaw = yaw + Math.round((viewerYaw - yaw) / TAU) * TAU;
      viewerPitch = clamp(pitch ?? (frontPreset ? frontPitch(productId) : 0), -0.5, 0.5);
      autoBase = viewerYaw;
      autoT = 0;
    },
    setViewerZoom(zoom,x=0,y=0) {
      offsetX=x;
      offsetY=y;
      viewerZoom = clamp(zoom, VIEWER_ZOOM.min, VIEWER_ZOOM.max);
    },
    resetViewer() {
      viewerYaw = Math.round(viewerYaw / TAU) * TAU + (autoRotate ? THREE_QUARTER : 0);
      frontPreset = !autoRotate;
      viewerPitch = autoRotate ? OPENING_PITCH : frontPitch(productId);
      viewerZoom = 1;
      offsetX=offsetY=0;
      autoBase = viewerYaw;
      autoT = 0;
    },
    setAutoRotate(on) {
      if (on && !autoRotate) {
        frontPreset = false;
        // it opens half turned to the side and swings gently around that view (with reduced motion it stands still, seen from the front)
        if (!touched) {
          viewerYaw = current.yaw = THREE_QUARTER;
          viewerPitch = current.pitch = OPENING_PITCH;
          current.fit = fitAt(viewerYaw, viewerPitch).scale;
        }
        autoBase = viewerYaw;
        autoT = 0;
      }
      autoRotate = on;
    },
    setFrame(spec) {
      const next = createGlassesModel(spec);
      folded=false;
      productView = !!spec.sun;
      productId = spec.sun?.id;
      if (frontPreset) viewerPitch = frontPitch(productId);
      showFaceHelpers(next, mode !== 'viewer');
      next.visible = model.visible;
      scene.add(next);
      scene.remove(model);
      const old = model;
      whenCompiled(() => disposeObject(old));
      model = next;
      bounds = visualBounds(model);
      hull = productView ? silhouette(model) : null;
      resume();
    },
    canCapture() {
      return compiled && !contextLost && !disposed && model.visible && target.visible;
    },
    getCanvas() {
      renderer.render(scene, activeCamera());
      return el;
    },
    dispose() {
      disposed = true;
      pause();
      resizeObserver.disconnect();
      viewportObserver.disconnect();
      document.removeEventListener('visibilitychange', resume);
      el.removeEventListener('webglcontextlost', onLost);
      el.removeEventListener('webglcontextrestored', onRestored);
      const last = model;
      whenCompiled(() => {
        disposeObject(last);
        envTarget?.dispose();
        table.geometry.dispose();
        table.material.dispose();
        renderer.dispose();
      });
      el.remove();
    },
  };
}
