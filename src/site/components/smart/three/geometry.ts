// Procedural geometry helpers for the smart-glasses model (all lengths in millimetres).
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export type V2 = THREE.Vector2;
export const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

/* ------------------------------------------------------------------ */
/* 2D polylines                                                         */
/* ------------------------------------------------------------------ */
export function signedArea(pts: V2[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

/** Evenly spaced points along a closed polyline. */
export function resampleClosed(pts: V2[], n: number): V2[] {
  const m = pts.length;
  const cum = [0];
  for (let i = 1; i <= m; i += 1) cum.push(cum[i - 1] + pts[i % m].distanceTo(pts[i - 1]));
  const total = cum[m];
  const out: V2[] = [];
  let j = 0;
  for (let k = 0; k < n; k += 1) {
    const d = (k / n) * total;
    while (j < m - 1 && cum[j + 1] < d) j += 1;
    const span = cum[j + 1] - cum[j] || 1;
    out.push(pts[j].clone().lerp(pts[(j + 1) % m], (d - cum[j]) / span));
  }
  return out;
}

/** Evenly spaced points along an open polyline (both ends kept). */
export function resampleOpen(pts: V2[], n: number): V2[] {
  const cum = [0];
  for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1];
  const out: V2[] = [];
  let j = 0;
  for (let k = 0; k < n; k += 1) {
    const d = (k / (n - 1)) * total;
    while (j < pts.length - 2 && cum[j + 1] < d) j += 1;
    const span = cum[j + 1] - cum[j] || 1;
    out.push(pts[j].clone().lerp(pts[j + 1], Math.min(1, (d - cum[j]) / span)));
  }
  return out;
}

/** Laplacian smoothing of a closed polyline. */
export function smoothClosed(pts: V2[], iterations: number, k = 0.5): V2[] {
  let cur = pts.map((p) => p.clone());
  for (let it = 0; it < iterations; it += 1) {
    const n = cur.length;
    cur = cur.map((p, i) => {
      const a = cur[(i - 1 + n) % n];
      const b = cur[(i + 1) % n];
      return v2(p.x + k * ((a.x + b.x) / 2 - p.x), p.y + k * ((a.y + b.y) / 2 - p.y));
    });
  }
  return cur;
}

/** Outward unit normals of a closed polyline (either orientation). */
export function outwardNormals(pts: V2[]): V2[] {
  const ccw = signedArea(pts) > 0;
  const n = pts.length;
  return pts.map((_, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const t = v2(b.x - a.x, b.y - a.y).normalize();
    return ccw ? v2(t.y, -t.x) : v2(-t.y, t.x);
  });
}

export function offsetClosed(pts: V2[], width: (p: V2, i: number) => number): V2[] {
  const normals = outwardNormals(pts);
  return pts.map((p, i) => p.clone().addScaledVector(normals[i], width(p, i)));
}

/** Point of a polyline furthest along a direction. */
export function support(pts: V2[], dir: V2, filter?: (p: V2) => boolean) {
  let best = -1;
  let bestDot = -Infinity;
  pts.forEach((p, i) => {
    if (filter && !filter(p)) return;
    const d = p.x * dir.x + p.y * dir.y;
    if (d > bestDot) {
      bestDot = d;
      best = i;
    }
  });
  return best;
}

export function cubic(p0: V2, p1: V2, p2: V2, p3: V2, n: number): V2[] {
  const out: V2[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const u = 1 - t;
    out.push(
      v2(
        u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
      ),
    );
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Bending (face-form wrap of a front)                                  */
/* ------------------------------------------------------------------ */
export interface Bend {
  /** z offset at x (mm) */
  z: (x: number) => number;
  /** dz/dx */
  dz: (x: number) => number;
}

export function makeBend(depthAt70: number, quartic = 0): Bend {
  // z = −(a·x² + b·x⁴); depthAt70 split between both terms
  const a = (depthAt70 * (1 - quartic)) / (70 * 70);
  const b = (depthAt70 * quartic) / Math.pow(70, 4);
  return { z: (x) => -(a * x * x + b * x * x * x * x), dz: (x) => -(2 * a * x + 4 * b * x * x * x) };
}

/** Applies z += bend(x + ox) to positions and the matching normal transform. */
export function bendGeometry(geo: THREE.BufferGeometry, bend: Bend, ox = 0) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute | undefined;
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) + ox;
    pos.setZ(i, pos.getZ(i) + bend.z(x));
    if (nor) {
      n.set(nor.getX(i), nor.getY(i), nor.getZ(i));
      n.x -= bend.dz(x) * n.z;
      n.normalize();
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }
  pos.needsUpdate = true;
  if (nor) nor.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

/* ------------------------------------------------------------------ */
/* Sweeps (temples, wire rims, patches)                                 */
/* ------------------------------------------------------------------ */
export interface SweepOptions {
  curve: THREE.Curve<THREE.Vector3>;
  rings: number;
  sides: number;
  /** full cross-section width (along the side axis) at u */
  width: (u: number) => number;
  /** full cross-section height (along the up axis) at u */
  height: (u: number) => number;
  /** superellipse exponent (2 = ellipse, higher = squarer) */
  exponent?: number;
  /** partial sweep: arc-length range and angle range (0 = side axis, π/2 = up) */
  u0?: number;
  u1?: number;
  a0?: number;
  a1?: number;
  /** grow the section outwards (patches lying on a surface) */
  inflate?: number;
  /** rounded caps on full sweeps */
  capStart?: number;
  capEnd?: number;
  closed?: boolean;
  /** reference "up" for the section frame; or a function of u */
  up?: THREE.Vector3 | ((u: number) => THREE.Vector3);
  /** mm per texture unit (0 → normalised 0..1 UVs) */
  uvScale?: number;
}

export function sectionPoint(a: number, hw: number, hh: number, e: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const p = 2 / e;
  return [hw * Math.sign(c) * Math.pow(Math.abs(c), p), hh * Math.sign(s) * Math.pow(Math.abs(s), p)] as const;
}

/** Cross-section frame of a sweep at u. */
/**
 * Geometric detail of the next model build: 1 = full (desktop, stills); phones build with less — rings, sides and
 * triangle density scale down, invisible at phone size and much quicker to generate.
 */
let DETAIL = 1;
export function setGeometryDetail(d: number) {
  DETAIL = Math.min(1, Math.max(0.4, d));
}
export const geometryDetail = () => DETAIL;

export function sweepFrame(curve: THREE.Curve<THREE.Vector3>, u: number, up: THREE.Vector3) {
  const p = curve.getPointAt(u);
  const t = curve.getTangentAt(u).normalize();
  const s = new THREE.Vector3().crossVectors(t, up);
  if (s.lengthSq() < 1e-8) s.set(1, 0, 0);
  s.normalize();
  const b = new THREE.Vector3().crossVectors(s, t).normalize();
  return { p, t, s, b };
}

export function sweep(o: SweepOptions): THREE.BufferGeometry {
  const u0 = o.u0 ?? 0;
  const u1 = o.u1 ?? 1;
  const partial = o.a0 !== undefined;
  const a0 = o.a0 ?? 0;
  const a1 = o.a1 ?? TAU;
  const e = o.exponent ?? 2;
  const inflate = o.inflate ?? 0;
  const upAt = (u: number) => (typeof o.up === 'function' ? o.up(u) : o.up ?? new THREE.Vector3(0, 1, 0));
  const sides = Math.max(6, Math.round(o.sides * DETAIL));
  const ringCount = Math.max(4, Math.round(o.rings * DETAIL));
  const cols = sides + 1;
  const length = o.curve.getLength();

  type Ring = { u: number; scale: number; push: number };
  const rings: Ring[] = [];
  const capS = o.capStart ?? 0;
  const capE = o.capEnd ?? 0;
  for (let k = capS; k >= 1; k -= 1) rings.push({ u: u0, scale: Math.cos(((k / capS) * Math.PI) / 2), push: -Math.sin(((k / capS) * Math.PI) / 2) });
  for (let i = 0; i <= ringCount; i += 1) rings.push({ u: u0 + (u1 - u0) * (i / ringCount), scale: 1, push: 0 });
  for (let k = 1; k <= capE; k += 1) rings.push({ u: u1, scale: Math.cos(((k / capE) * Math.PI) / 2), push: Math.sin(((k / capE) * Math.PI) / 2) });

  const pos: number[] = [];
  const uv: number[] = [];
  const uv1: number[] = [];
  const tmp = new THREE.Vector3();
  rings.forEach((r, ri) => {
    const f = sweepFrame(o.curve, Math.min(1, Math.max(0, r.u)), upAt(r.u));
    const hw = o.width(r.u) / 2 + inflate;
    const hh = o.height(r.u) / 2 + inflate;
    const capLen = Math.min(hw, hh) * 0.85;
    const centre = f.p.clone().addScaledVector(f.t, r.push * capLen);
    for (let j = 0; j < cols; j += 1) {
      const a = a0 + (a1 - a0) * (j / sides);
      const [x, y] = sectionPoint(a, hw * r.scale, hh * r.scale, e);
      tmp.copy(centre).addScaledVector(f.s, x).addScaledVector(f.b, y);
      pos.push(tmp.x, tmp.y, tmp.z);
      // uv: texture space shared by every sweep on the same curve (mm / uvScale); uv1: normalised 0..1 over this patch
      if (o.uvScale) uv.push((r.u * length) / o.uvScale, (((a / TAU) * (hw + hh) * 3.2) / o.uvScale));
      else uv.push(rings.length > 1 ? ri / (rings.length - 1) : 0, j / sides);
      uv1.push(rings.length > 1 ? ri / (rings.length - 1) : 0, j / sides);
    }
  });

  const idx: number[] = [];
  for (let i = 0; i < rings.length - 1; i += 1) {
    for (let j = 0; j < sides; j += 1) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
  geo.setIndex(idx);

  // orientation: normals must point away from the centreline
  const mid = Math.floor(rings.length / 2);
  const f = sweepFrame(o.curve, rings[mid].u, upAt(rings[mid].u));
  const j0 = Math.floor(sides / 2);
  const pa = new THREE.Vector3().fromArray(pos, (mid * cols + j0) * 3);
  const pb = new THREE.Vector3().fromArray(pos, ((mid + 1) * cols + j0) * 3);
  const pc = new THREE.Vector3().fromArray(pos, (mid * cols + j0 + 1) * 3);
  const n = new THREE.Vector3().crossVectors(pb.sub(pa), pc.sub(pa));
  const radial = pa.clone().sub(f.p);
  if (n.dot(radial) < 0) {
    const index = geo.index!;
    for (let i = 0; i < index.count; i += 3) {
      const t = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, t);
    }
  }
  geo.computeVertexNormals();
  if (!partial || o.closed) {
    // weld the seam normals (first / last column share positions)
    const nor = geo.attributes.normal as THREE.BufferAttribute;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 0; i < rings.length; i += 1) {
      const i0 = i * cols;
      const i1 = i * cols + sides;
      a.fromBufferAttribute(nor, i0);
      b.fromBufferAttribute(nor, i1);
      a.add(b).normalize();
      nor.setXYZ(i0, a.x, a.y, a.z);
      nor.setXYZ(i1, a.x, a.y, a.z);
    }
  }
  return geo;
}

/* ------------------------------------------------------------------ */
/* Curved lens shell (fan grid → smooth reflections)                    */
/* ------------------------------------------------------------------ */
export function lensShell(contour: V2[], ringsFull: number, surface: (x: number, y: number) => number, normalAt: (x: number, y: number) => THREE.Vector3) {
  const rings = Math.max(4, Math.round(ringsFull * DETAIL));
  let cx = 0;
  let cy = 0;
  contour.forEach((p) => {
    cx += p.x;
    cy += p.y;
  });
  cx /= contour.length;
  cy /= contour.length;
  const minX = Math.min(...contour.map((p) => p.x));
  const maxX = Math.max(...contour.map((p) => p.x));
  const minY = Math.min(...contour.map((p) => p.y));
  const maxY = Math.max(...contour.map((p) => p.y));
  const n = contour.length;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const push = (x: number, y: number) => {
    pos.push(x, y, surface(x, y));
    const nn = normalAt(x, y);
    nor.push(nn.x, nn.y, nn.z);
    uv.push((x - minX) / (maxX - minX || 1), (y - minY) / (maxY - minY || 1));
  };
  push(cx, cy);
  for (let k = 1; k <= rings; k += 1) {
    const t = k / rings;
    for (let i = 0; i < n; i += 1) push(cx + (contour[i].x - cx) * t, cy + (contour[i].y - cy) * t);
  }
  const idx: number[] = [];
  const ring = (k: number, i: number) => 1 + (k - 1) * n + (i % n);
  for (let i = 0; i < n; i += 1) idx.push(0, ring(1, i), ring(1, i + 1));
  for (let k = 1; k < rings; k += 1) {
    for (let i = 0; i < n; i += 1) {
      const a = ring(k, i);
      const b = ring(k + 1, i);
      const c = ring(k + 1, i + 1);
      const d = ring(k, i + 1);
      idx.push(a, b, c, a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // make the winding agree with +z normals
  const a = new THREE.Vector3().fromArray(pos, 0);
  const b = new THREE.Vector3().fromArray(pos, ring(1, 0) * 3);
  const c = new THREE.Vector3().fromArray(pos, ring(1, 1) * 3);
  const fn = new THREE.Vector3().crossVectors(b.sub(a), c.sub(a));
  if (fn.z < 0) {
    const index = geo.index!;
    for (let i = 0; i < index.count; i += 3) {
      const t = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, t);
    }
  }
  geo.computeBoundingSphere();
  return geo;
}

/** Rounded rectangle outline (centred). */
export function roundedRect(w: number, h: number, r: number, seg = 8): V2[] {
  const pts: V2[] = [];
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const corners: [number, number, number][] = [
    [hw, hh, 0],
    [-hw, hh, Math.PI / 2],
    [-hw, -hh, Math.PI],
    [hw, -hh, (3 * Math.PI) / 2],
  ];
  for (const [x, y, a0] of corners) for (let i = 0; i <= seg; i += 1) pts.push(v2(x + r * Math.cos(a0 + (i / seg) * (Math.PI / 2)), y + r * Math.sin(a0 + (i / seg) * (Math.PI / 2))));
  return pts;
}

/* ------------------------------------------------------------------ */
/* Slab: rounded acetate plate with holes                              */
/* ------------------------------------------------------------------ */
export function subdivide(tris: [V2, V2, V2][], maxLen: number) {
  const out: [V2, V2, V2][] = [];
  const stack = tris.slice();
  while (stack.length) {
    const [a, b, c] = stack.pop()!;
    const ab = a.distanceTo(b);
    const bc = b.distanceTo(c);
    const ca = c.distanceTo(a);
    const m = Math.max(ab, bc, ca);
    if (m <= maxLen) {
      out.push([a, b, c]);
      continue;
    }
    if (m === ab) {
      const d = a.clone().lerp(b, 0.5);
      stack.push([a, d, c], [d, b, c]);
    } else if (m === bc) {
      const d = b.clone().lerp(c, 0.5);
      stack.push([a, b, d], [a, d, c]);
    } else {
      const d = c.clone().lerp(a, 0.5);
      stack.push([a, b, d], [d, b, c]);
    }
  }
  return out;
}

/** Runs a stepwise build (see buildGlassesModel in model.ts) to the end. */
export function finish<T>(steps: Generator<void, T, void>): T {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/**
 * Plate between z = 0 (front cap) and z = −depth with a pill-profile edge of radius r on every loop. The edge
 * grows outwards from the outline and into the holes by r. Bent by `bend` (x offset `ox`).
 */
export function slab(outline: V2[], holes: V2[][], depth: number, r: number, rt: number, bend: Bend | null, uvScale: number, ox = 0, seg = 8) {
  return finish(slabSteps(outline, holes, depth, r, rt, bend, uvScale, ox, seg));
}

/** The slab in steps (triangulate, subdivide, caps, edges, bend) — the front frame is the biggest single piece. */
export function* slabSteps(outline: V2[], holes: V2[][], depth: number, r: number, rt: number, bend: Bend | null, uvScale: number, ox = 0, seg = 8): Generator<void, THREE.BufferGeometry, void> {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let base = 0;

  // caps
  const contour = outline.slice();
  const holePts = holes.map((h) => h.slice());
  const all = contour.concat(...holePts);
  const faces = THREE.ShapeUtils.triangulateShape(contour, holePts);
  yield;
  const tris = subdivide(
    faces.map((f) => [all[f[0]], all[f[1]], all[f[2]]] as [V2, V2, V2]),
    2.6 / Math.sqrt(DETAIL), // fewer, larger triangles at lower detail (phones)
  );
  for (const side of [1, -1]) {
    const z = side > 0 ? 0 : -depth;
    for (const t of tris) {
      const ccw = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y) > 0;
      const order = ccw === side > 0 ? [0, 1, 2] : [0, 2, 1];
      for (const k of order) {
        pos.push(t[k].x, t[k].y, z);
        nor.push(0, 0, side);
        uv.push((t[k].x + ox) / uvScale, t[k].y / uvScale);
      }
      idx.push(base, base + 1, base + 2);
      base += 3;
    }
  }
  yield;

  // pill edges
  const prof: { off: number; z: number; no: number; nz: number }[] = [];
  for (let k = 0; k <= seg; k += 1) {
    const f = (k / seg) * (Math.PI / 2);
    const nl = Math.hypot(rt * Math.sin(f), r * Math.cos(f));
    prof.push({ off: r * Math.sin(f), z: -rt * (1 - Math.cos(f)), no: (rt * Math.sin(f)) / nl, nz: (r * Math.cos(f)) / nl });
  }
  for (let k = 0; k <= seg; k += 1) {
    const f = Math.PI / 2 + (k / seg) * (Math.PI / 2);
    const nl = Math.hypot(rt * Math.sin(f), r * Math.cos(f));
    prof.push({ off: r * Math.sin(f), z: -(depth - rt) + rt * Math.cos(f), no: (rt * Math.sin(f)) / nl, nz: (r * Math.cos(f)) / nl });
  }
  const loops: { pts: V2[]; normals: V2[] }[] = [{ pts: contour, normals: outwardNormals(contour) }];
  holePts.forEach((h) => loops.push({ pts: h, normals: outwardNormals(h).map((n) => n.clone().negate()) }));
  for (const loop of loops) {
    const n = loop.pts.length;
    const start = base;
    let along = 0;
    for (let i = 0; i < n; i += 1) {
      if (i > 0) along += loop.pts[i].distanceTo(loop.pts[i - 1]);
      for (const p of prof) {
        const q = loop.pts[i];
        const nn = loop.normals[i];
        pos.push(q.x + nn.x * p.off, q.y + nn.y * p.off, p.z);
        nor.push(nn.x * p.no, nn.y * p.no, p.nz);
        uv.push(along / uvScale, p.z / uvScale);
      }
    }
    const rows = prof.length;
    const quad: number[] = [];
    for (let i = 0; i < n; i += 1) {
      const i2 = (i + 1) % n;
      for (let k = 0; k < rows - 1; k += 1) {
        const a = start + i * rows + k;
        const b = start + i2 * rows + k;
        const c = start + i2 * rows + k + 1;
        const d = start + i * rows + k + 1;
        quad.push(a, b, c, a, c, d);
      }
    }
    // winding: face normal must agree with the vertex normal
    const ia = quad[0];
    const ib = quad[1];
    const ic = quad[2];
    const pa = v3(pos[ia * 3], pos[ia * 3 + 1], pos[ia * 3 + 2]);
    const pb = v3(pos[ib * 3], pos[ib * 3 + 1], pos[ib * 3 + 2]);
    const pc = v3(pos[ic * 3], pos[ic * 3 + 1], pos[ic * 3 + 2]);
    const fn = new THREE.Vector3().crossVectors(pb.sub(pa), pc.sub(pa));
    const vn = v3(nor[ia * 3], nor[ia * 3 + 1], nor[ia * 3 + 2]);
    if (fn.dot(vn) < 0) for (let q = 0; q < quad.length; q += 3) idx.push(quad[q], quad[q + 2], quad[q + 1]);
    else idx.push(...quad);
    base += n * rows;
  }
  yield;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (bend) bendGeometry(geo, bend, ox);
  else {
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
  return geo;
}

/* ------------------------------------------------------------------ */
/* Front outline (two rims + bridge)                                    */
/* ------------------------------------------------------------------ */
export function stitchFront(O: V2[], cx: number, spec: { H: number; apexFrac: number; topLift: number }) {
  // O: material outline around the right lens, in front coordinates; make it clockwise
  const ring = signedArea(O) > 0 ? O.slice().reverse() : O.slice();
  const nasal = (p: V2) => p.x < cx;
  const iTop = support(ring, v2(-0.12, 1).normalize(), nasal);
  const iBot = support(ring, v2(-1, 0.32).normalize(), nasal);
  const n = ring.length;
  const tangent = (i: number) => ring[(i + 1) % n].clone().sub(ring[(i - 1 + n) % n]).normalize();
  const arc: V2[] = [];
  for (let i = iTop; ; i = (i + 1) % n) {
    arc.push(ring[i]);
    if (i === iBot) break;
  }
  const J = ring[iTop];
  const Jb = ring[iBot];
  const topY = Math.max(...ring.map((p) => p.y));
  const T = v2(0, Math.max(J.y, topY - 1.2) + spec.topLift);
  const A = v2(0, spec.apexFrac * (spec.H / 2));
  const tTop = tangent(iTop);
  const tBot = tangent(iBot);
  const k1 = J.x * 0.5;
  const top = cubic(T, v2(k1, T.y), J.clone().addScaledVector(tTop, -k1), J, 24);
  const k3 = Math.max(2, (A.y - Jb.y) * 0.55);
  const arch = cubic(Jb, Jb.clone().addScaledVector(tBot, k3), v2(Jb.x * 0.55, A.y), A, 28);
  const right = top.slice(0, -1).concat(arc, arch.slice(1));
  // no dips along the brow: from the bridge out to the highest point of the wing the top edge only rises
  let apex = 0;
  right.forEach((p, i) => {
    if (p.y > right[apex].y) apex = i;
  });
  for (let i = 1; i <= apex; i += 1) right[i] = v2(right[i].x, Math.max(right[i].y, right[i - 1].y - 0.02 * (right[i].x - right[i - 1].x)));
  const left = right
    .slice(1, -1)
    .map((p) => v2(-p.x, p.y))
    .reverse();
  return smoothClosed(resampleClosed(right.concat(left), 900), 6);
}

/** Turns an object so its +z follows a normal. */
export function orientTo(obj: THREE.Object3D, normal: THREE.Vector3) {
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal.clone().normalize());
}

/** Smooth interpolation through [u, value] keys (temple width / height along its length). */
export function keyed(keys: [number, number][]) {
  return (u: number) => {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i += 1) {
      if (u <= keys[i][0]) {
        const [u0, a] = keys[i - 1];
        const [u1, b] = keys[i];
        return a + (b - a) * smooth((u - u0) / (u1 - u0));
      }
    }
    return keys[keys.length - 1][1];
  };
}

/** Frees every geometry / material / texture below an object. */
export function disposeTree(object: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const m = (child as THREE.Mesh | THREE.Sprite).material as THREE.Material | THREE.Material[] | undefined;
    if (m) (Array.isArray(m) ? m : [m]).forEach((mm) => materials.add(mm));
  });
  materials.forEach((m) => {
    Object.values(m as unknown as Record<string, unknown>).forEach((v) => {
      if (v instanceof THREE.Texture) textures.add(v);
    });
    m.dispose();
  });
  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
}
