// Geometry of the single parts of the pair (millimetres). The general tools (plates with rounded edges, sweeps, lens
// shells) come from the smart-glasses model; what an optical frame adds is here: solid lenses with a ground edge, hinge
// barrels, a screw with a real thread and a slotted head, soft nose pads.
import * as THREE from 'three';
import { TAU, geometryDetail, lensShell, outwardNormals, resampleClosed, signedArea, slab, sweep, v2, v3, type V2 } from '@/site/components/smart/three/geometry';

/** n segments, fewer on phones (setGeometryDetail). */
export const seg = (n: number, min = 6) => Math.max(min, Math.round(n * geometryDetail()));

/** The lens outline: a soft panto square. Right lens as seen from the front, +x towards the temple. */
export function pantoOutline(W: number, H: number, n: number): V2[] {
  const raw: V2[] = [];
  // superellipse exponents: top temporal, top nasal, bottom nasal, bottom temporal
  const e = [3.1, 2.7, 2.05, 2.25];
  for (let i = 0; i < 720; i += 1) {
    const t = (i / 720) * TAU;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const k = s >= 0 ? (c >= 0 ? e[0] : e[1]) : c >= 0 ? e[3] : e[2];
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / k);
    let y = Math.sign(s) * Math.pow(Math.abs(s), 2 / k);
    x *= 1 + 0.075 * y; // wider at the brow
    y += 0.05 * x * Math.max(0, y); // the brow rises a little to the temple
    raw.push(v2(x, y));
  }
  const box = new THREE.Box2().setFromPoints(raw);
  const size = box.getSize(new THREE.Vector2());
  const mid = box.getCenter(new THREE.Vector2());
  const pts = raw.map((p) => v2(((p.x - mid.x) / size.x) * W, ((p.y - mid.y) / size.y) * H));
  if (signedArea(pts) < 0) pts.reverse();
  return resampleClosed(pts, n);
}

/** A solid of revolution around y. `flat`: every profile segment keeps its own crisp face. */
export function revolve(profile: [r: number, y: number][], sides: number, flat = true): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const normals: [number, number][] = [];
  for (let i = 0; i < profile.length - 1; i += 1) {
    const dr = profile[i + 1][0] - profile[i][0];
    const dy = profile[i + 1][1] - profile[i][1];
    const l = Math.hypot(dr, dy) || 1;
    normals.push([dy / l, -dr / l]);
  }
  const row = (r: number, y: number, nr: number, ny: number) => {
    const start = pos.length / 3;
    for (let j = 0; j <= sides; j += 1) {
      const a = (j / sides) * TAU;
      pos.push(r * Math.cos(a), y, r * Math.sin(a));
      nor.push(nr * Math.cos(a), ny, nr * Math.sin(a));
    }
    return start;
  };
  const strip = (a: number, b: number) => {
    for (let j = 0; j < sides; j += 1) idx.push(a + j, b + j, a + j + 1, b + j, b + j + 1, a + j + 1);
  };
  if (flat) {
    normals.forEach(([nr, ny], i) => strip(row(profile[i][0], profile[i][1], nr, ny), row(profile[i + 1][0], profile[i + 1][1], nr, ny)));
  } else {
    let prev = -1;
    profile.forEach(([r, y], i) => {
      const a = normals[Math.max(0, i - 1)];
      const b = normals[Math.min(normals.length - 1, i)];
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
      const start = row(r, y, (a[0] + b[0]) / l, (a[1] + b[1]) / l);
      if (prev >= 0) strip(prev, start);
      prev = start;
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** A hinge knuckle: a short tube with bevelled ends, axis along y. */
export const knuckle = (r: number, hole: number, h: number, bevel = 0.14) =>
  revolve(
    [
      [hole, -h / 2],
      [r - bevel, -h / 2],
      [r, -h / 2 + bevel],
      [r, h / 2 - bevel],
      [r - bevel, h / 2],
      [hole, h / 2],
      [hole, -h / 2],
    ],
    seg(44, 20),
  );

/** A plate with softly rounded edges, w × h, lying in x / y, from z = 0 back to −d. */
export function plate(w: number, h: number, d: number, corner: number, edge = 0.16): THREE.BufferGeometry {
  const n = 6;
  const pts: V2[] = [];
  const hw = w / 2 - corner - edge;
  const hh = h / 2 - corner - edge;
  for (const [x, y, a0] of [[hw, hh, 0], [-hw, hh, Math.PI / 2], [-hw, -hh, Math.PI], [hw, -hh, Math.PI * 1.5]])
    for (let i = 0; i <= n; i += 1) pts.push(v2(x + corner * Math.cos(a0 + (i / n) * (Math.PI / 2)), y + corner * Math.sin(a0 + (i / n) * (Math.PI / 2))));
  return slab(pts, [], d, edge, edge, null, 10, 0, 3);
}

/** The shaft of a screw: a real helical thread that runs out below the head and ends in a blunt point. Axis y, top at 0. */
export function threadedShaft(r: number, length: number, pitch: number, depth: number, smoothTop: number): THREE.BufferGeometry {
  const sides = seg(28, 16);
  const perTurn = geometryDetail() < 0.8 ? 5 : 8;
  const rows = Math.round((length / pitch) * perTurn);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i += 1) {
    const d = (i / rows) * length;
    const run = Math.min(1, Math.max(0, (d - smoothTop) / pitch)) * Math.min(1, (length - d) / (pitch * 0.8));
    const point = Math.min(1, 0.55 + ((length - d) / (r * 1.1)) * 0.45);
    for (let j = 0; j <= sides; j += 1) {
      const a = (j / sides) * TAU;
      const f = d / pitch - j / sides;
      const tri = 1 - Math.abs(2 * (f - Math.floor(f)) - 1);
      const rr = (r - depth + depth * Math.min(1, tri * 1.5) * run + depth * (1 - run) * 0.7) * point;
      pos.push(rr * Math.cos(a), -d, rr * Math.sin(a));
    }
  }
  const cols = sides + 1;
  for (let i = 0; i < rows; i += 1)
    for (let j = 0; j < sides; j += 1) {
      const a = i * cols + j;
      idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  // the blunt end
  const c = pos.length / 3;
  pos.push(0, -length, 0);
  for (let j = 0; j < sides; j += 1) idx.push(rows * cols + j, rows * cols + j + 1, c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Half of a slotted screw head: a circle cut by the slot. Lies in x / z, its top at y = 0. */
export function headHalf(r: number, slot: number, h: number, side: 1 | -1): THREE.BufferGeometry {
  const a0 = Math.asin(slot / 2 / r);
  const n = seg(22, 12);
  const pts: V2[] = [];
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + (i / n) * (Math.PI - 2 * a0);
    pts.push(v2(r * Math.cos(a), side * r * Math.sin(a)));
  }
  if (side < 0) pts.reverse();
  const g = slab(pts, [], h, 0.06, 0.1, null, 10, 0, 3);
  g.rotateX(-Math.PI / 2);
  return g;
}

/* ------------------------------------------------------------------ */
/* Lenses                                                              */
/* ------------------------------------------------------------------ */
/** Radii of the front and back surface and the centre thickness: a gentle minus lens, thinner in the middle. */
export const LENS = { front: 92, back: 58, centre: 1.5 };
const cap = (r2: number, R: number) => R - Math.sqrt(Math.max(0, R * R - r2));
export const lensFront = (x: number, y: number) => -cap(x * x + y * y, LENS.front);
export const lensBack = (x: number, y: number) => -LENS.centre - cap(x * x + y * y, LENS.back);

/** One surface of the lens; attribute `rim` runs 0 in the middle → 1 at the edge. */
export function lensFace(contour: V2[], side: 1 | -1, dz = 0): THREE.BufferGeometry {
  const f = side > 0 ? lensFront : lensBack;
  const R = side > 0 ? LENS.front : LENS.back;
  const g = lensShell(contour, 15, (x, y) => f(x, y) + dz, (x, y) => v3(x / R, y / R, Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (R * R)))).normalize());
  const count = g.attributes.position.count;
  const n = contour.length;
  const rings = (count - 1) / n;
  const rim = new Float32Array(count);
  for (let i = 1; i < count; i += 1) rim[i] = (Math.floor((i - 1) / n) + 1) / rings;
  g.setAttribute('rim', new THREE.BufferAttribute(rim, 1));
  if (side < 0) {
    // the back is seen from behind: turn it over
    const idx = g.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
    const nor = g.attributes.normal;
    for (let i = 0; i < nor.count; i += 1) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
  }
  return g;
}

/** The ground edge between two surfaces, with a small safety bevel and an optional ridge (it sits in the frame's groove). */
export function lensEdge(contour: V2[], zFront: (x: number, y: number) => number, zBack: (x: number, y: number) => number, ridge: number, bevel = 0.14): THREE.BufferGeometry {
  const nn = outwardNormals(contour);
  const n = contour.length;
  const pos: number[] = [];
  const rim: number[] = [];
  const idx: number[] = [];
  contour.forEach((p, i) => {
    const zf = zFront(p.x, p.y);
    const zb = zBack(p.x, p.y);
    const b = Math.min(bevel, (zf - zb) * 0.3);
    const rows: [number, number][] = [[0, zf], [b, zf - b], [b + ridge, zf - (zf - zb) * 0.42], [b, zb + b], [0, zb]];
    rows.forEach(([o, z], k) => {
      pos.push(p.x + nn[i].x * o, p.y + nn[i].y * o, z);
      rim.push(k === 0 || k === 4 ? 1 : 0.985);
    });
  });
  for (let i = 0; i < n; i += 1)
    for (let k = 0; k < 4; k += 1) {
      const a = i * 5 + k;
      const b = ((i + 1) % n) * 5 + k;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ */
/* Nose pads and drops                                                 */
/* ------------------------------------------------------------------ */
/** A soft pad: a flattened drop shape, its face along +z. */
export function noseWing(w: number, h: number, d: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg(36, 20), seg(26, 14));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const rim = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.min(1, Math.hypot(x, y));
    rim[i] = Math.pow(r, 3) * 0.94;
    // squarer cross-section, narrower at the top, a little cupped
    z = Math.sign(z) * Math.pow(Math.abs(z), 0.55);
    x *= 1 - 0.2 * y;
    pos.setXYZ(i, (x * w) / 2, (y * h) / 2, (z * d) / 2 - 0.9 * x * x * 0.35);
  }
  g.setAttribute('rim', new THREE.BufferAttribute(rim, 1));
  g.computeVertexNormals();
  return g;
}

/** A bead of water: a little more than half a ball, flattened, its foot at z = 0. */
export function waterDrop(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg(16, 10), seg(10, 7), 0, TAU, 0, Math.PI * 0.62);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, 0.36);
  g.scale(1, 1, 0.78);
  const pos = g.attributes.position;
  const rim = new Float32Array(pos.count);
  // light falls in at the top and gathers at the lower edge, as in a real drop
  for (let i = 0; i < pos.count; i += 1) {
    const r = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)));
    rim[i] = r * (0.62 - 0.38 * (pos.getY(i) / Math.max(0.001, r)) * r);
  }
  g.setAttribute('rim', new THREE.BufferAttribute(rim, 1));
  g.computeVertexNormals();
  return g;
}

/** A round wire along points. */
export function wire(points: THREE.Vector3[], d: number, rings = 40): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return sweep({ curve, rings, sides: 14, width: () => d, height: () => d, capStart: 2, capEnd: 2, up: new THREE.Vector3(1, 0.01, 0) });
}
