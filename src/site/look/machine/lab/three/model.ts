// A lens is made. Built in millimetres in the space of the lens itself: +x towards the temple, +y up, +z out of the front
// towards the viewer. The raw glass is a round disc around the optical centre; the shape of a frame's lens is already in it,
// cut out by a line nobody sees yet. Everything follows from one number, the progress (0 to 1, ../steps.ts).
import * as THREE from 'three';
import { TAU, clamp01, cubic, disposeTree, geometryDetail, keyed, lensShell, makeBend, offsetClosed, resampleOpen, slabSteps, smooth, smoothClosed, stitchFront, sweep, v2, v3, type V2 } from '@/site/components/smart/three/geometry';
import { spline, track } from '@/site/components/anatomy/three/curves';
import { acetate, beam, glass, glintTexture, glowTexture, gold, lacquer, sprite, type BeamMaterial, type GlassLook } from '@/site/components/anatomy/three/materials';
import { pantoOutline, seg } from '@/site/components/anatomy/three/parts';
import { ribbon, sparks, through, throughUniforms, trace } from './paint';

/** scene units per millimetre */
export const MM = 0.01;
/** the raw glass */
export const RADIUS = 35;
/** its optical centre, seen from the middle of the lens shape: a little towards the nose and up */
const OC = v2(-2.5, 2.5);
const FRONT = 92;
const BACK = 63;
const THICK = 3;

const cap = (r2: number, R: number) => R - Math.sqrt(Math.max(0, R * R - r2));
const off = (x: number, y: number) => (x - OC.x) ** 2 + (y - OC.y) ** 2;
const zFront = (x: number, y: number) => -cap(off(x, y), FRONT);
const zBack = (x: number, y: number) => -THICK - cap(off(x, y), BACK);

/* the frame (the same measures as the pair on the home page) */
const W = 48;
const H = 40;
const CX = (W + 19) / 2;
const DEPTH = 5;
const EDGE = { r: 1.15, rt: 2.1 };
const HINGE_Y = 11.4;

/** a movement that does not stop at its points */
const flow = (keys: [number, number][]) => spline(keys.map((k) => k[0]), keys.map((k) => k[1]));

/* ---- the course of things over the progress ---- */
const T = {
  yaw: flow([[0, 0], [0.045, -0.66], [0.09, -0.48], [0.145, 0], [0.17, 0], [0.23, 0.74], [0.29, 0.66], [0.34, 0.1], [0.375, 0], [0.52, 0], [0.565, -0.32], [0.64, -0.26], [0.7, -0.16], [0.79, -0.46], [0.82, -0.46], [0.9, -0.3], [1, -0.4]]),
  pitch: flow([[0, 0], [0.045, 0.14], [0.145, 0], [0.17, 0], [0.24, 0.2], [0.34, 0.04], [0.375, 0], [0.52, 0], [0.57, -0.2], [0.65, -0.14], [0.72, 0.06], [0.79, 0.13], [0.82, 0.13], [0.9, 0.09], [1, 0.12]]),
  /** the two layers, how far they still are away */
  hard: track([[0.17, 1], [0.183, 1], [0.265, 0], [1, 0]]),
  anti: track([[0.17, 1], [0.217, 1], [0.3, 0], [1, 0]]),
  layersOn: track([[0.17, 0], [0.19, 1], [0.3, 1], [0.335, 0]]),
  /** the reflection turns green and goes */
  green: track([[0.272, 0], [0.306, 1], [0.33, 1], [0.375, 0.22], [1, 0.22]]),
  cross: track([[0.35, 0], [0.42, 1], [1, 1]]),
  axis: track([[0.41, 0], [0.47, 1], [1, 1]]),
  goldLines: track([[0.34, 0], [0.355, 1], [0.52, 1], [0.555, 0.32], [0.65, 0.32], [0.685, 0]]),
  drift: track([[0.34, 0], [0.38, 1], [0.43, 1], [0.49, 0], [1, 0]]),
  target: track([[0.34, 0], [0.375, 1], [0.52, 1], [0.54, 0]]),
  cut: (p: number) => clamp01((p - 0.535) / 0.12),
  fall: (p: number) => clamp01((p - 0.655) / 0.085),
  /** from the lens alone to the whole pair */
  wide: (p: number) => clamp01((p - 0.7) / 0.11),
  frame: (p: number) => clamp01((p - 0.705) / 0.1),
  photo: track([[0, 1], [0.52, 1], [0.56, 0.72], [0.69, 0.72], [0.775, 0], [1, 0]]),
  ray: (p: number) => clamp01((p - 0.84) / 0.09),
};

/* ---- clear looks ---- */
const BODY: GlassLook = { spec: 1.15, sheen: '#ffffff', sheenEdge: '#e9f0ff', tint: '#e9f1f0', base: 0.0045, fresnel: 0.1, rim: 0.16, rimPower: 26 };
const SIDE: GlassLook = { spec: 1.5, sheen: '#ffffff', sheenEdge: '#ffe9c0', tint: '#e8dcc0', base: 0.05, fresnel: 0.12, rim: 0.05, rimPower: 1 };
const LAYERS: Record<'hard' | 'anti', GlassLook> = {
  hard: { spec: 1.3, sheen: '#ffffff', sheenEdge: '#eef3ff', tint: '#d8e0e6', base: 0.008, fresnel: 0.08, rim: 0.42, rimPower: 26 },
  anti: { spec: 1.2, sheen: '#6fe3b4', sheenEdge: '#a18bff', tint: '#7fe0bd', base: 0.012, fresnel: 0.09, rim: 0.5, rimPower: 26 },
};
const WHITE = new THREE.Color('#ffffff');
const GREEN = new THREE.Color('#67e6b0');
const COOL = new THREE.Color('#e9f0ff');
const VIOLET = new THREE.Color('#a995ff');

export interface LabView {
  /** px on the screen: the round window, the finished pair, the height of the canvas */
  window: number;
  pair: number;
}
export interface LabModel {
  root: THREE.Group;
  pivot: { yaw: number; pitch: number };
  through: ReturnType<typeof throughUniforms>;
  /** mm that one px shows at this progress */
  scale(p: number, view: LabView): number;
  /** 0: the glass alone, 1: the whole pair */
  wide(p: number): number;
  update(p: number, view: { eye: THREE.Vector3; aspect: number; mmPerPx: number }): void;
  dispose(): void;
}

const circle = (n: number) => Array.from({ length: n }, (_, i) => v2(OC.x + RADIUS * Math.cos((i / n) * TAU), OC.y + RADIUS * Math.sin((i / n) * TAU)));
const normalAt = (side: 1 | -1) => (x: number, y: number) => {
  const R = side > 0 ? FRONT : BACK;
  const dx = (x - OC.x) / R;
  const dy = (y - OC.y) / R;
  return v3(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))).normalize();
};

/** One face of a piece of glass; `rim` runs from its middle (0) to its edge (1). */
function face(contour: V2[], side: 1 | -1, rings = 15) {
  const g = lensShell(contour, rings, side > 0 ? zFront : zBack, normalAt(side));
  const n = contour.length;
  const count = g.attributes.position.count;
  const all = (count - 1) / n;
  const rim = new Float32Array(count);
  for (let i = 1; i < count; i += 1) rim[i] = (Math.floor((i - 1) / n) + 1) / all;
  g.setAttribute('rim', new THREE.BufferAttribute(rim, 1));
  return g;
}

/** The side of a piece of glass along points of its outline. */
function wall(line: V2[], closed: boolean) {
  const pos: number[] = [];
  const rim: number[] = [];
  const idx: number[] = [];
  const n = line.length;
  const rows = 4;
  const count = closed ? n + 1 : n;
  for (let i = 0; i < count; i += 1) {
    const p = line[i % n];
    for (let k = 0; k <= rows; k += 1) {
      const t = k / rows;
      const bulge = 0.35 * Math.sin(Math.PI * t);
      const d = Math.hypot(p.x - OC.x, p.y - OC.y) || 1;
      pos.push(p.x + ((p.x - OC.x) / d) * bulge, p.y + ((p.y - OC.y) / d) * bulge, zFront(p.x, p.y) * (1 - t) + zBack(p.x, p.y) * t);
      rim.push(k === 0 || k === rows ? 1 : 0.6);
      if (i < count - 1 && k < rows) {
        const a = i * (rows + 1) + k;
        const b = a + rows + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Glass between the shape of the lens and the round edge, from `from` to `to` along the shape: what falls away. */
function offcut(shape: V2[], from: number, to: number, side: 1 | -1) {
  const rings = Math.max(4, seg(7));
  const pos: number[] = [];
  const nor: number[] = [];
  const rim: number[] = [];
  const idx: number[] = [];
  const f = side > 0 ? zFront : zBack;
  const nn = normalAt(side);
  const n = shape.length;
  for (let i = from; i <= to; i += 1) {
    const a = shape[i % n];
    const out = roundOf(a);
    for (let k = 0; k <= rings; k += 1) {
      const t = k / rings;
      const x = a.x + (out.x - a.x) * t;
      const y = a.y + (out.y - a.y) * t;
      const q = nn(x, y);
      pos.push(x, y, f(x, y));
      nor.push(q.x, q.y, q.z);
      rim.push(t);
      if (i < to && k < rings) {
        const s = (i - from) * (rings + 1) + k;
        const e = s + rings + 1;
        idx.push(s, s + 1, e, s + 1, e + 1, e);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
  g.setIndex(idx);
  return g;
}
/** the point of the round edge that lies behind a point of the shape */
const roundOf = (p: V2) => {
  const d = v2(p.x - OC.x, p.y - OC.y).normalize();
  return v2(OC.x + d.x * RADIUS, OC.y + d.y * RADIUS);
};

/** Rounds the opening over the nose (as in the pair on the home page). */
function softArch(outline: V2[], top: number, from: number): V2[] {
  const n = outline.length;
  let apex = -1;
  outline.forEach((p, i) => {
    if (Math.abs(p.x) < 1.5 && (apex < 0 || p.y < outline[apex].y)) apex = i;
  });
  const out = outline.map((p) => p.clone());
  for (const dir of [1, -1]) {
    let k = 0;
    const at = (j: number) => (((apex + dir * j) % n) + n) % n;
    while (k < n / 4 && outline[at(k)].y > from) k += 1;
    const foot = outline[at(k)];
    const up = outline[at(k - 6)].clone().sub(outline[at(k + 6)]).normalize();
    const rise = top - foot.y;
    const arc = resampleOpen(cubic(v2(0, top), v2(foot.x * 0.74, top), foot.clone().addScaledVector(up, rise * 0.56), foot, 60), k + 1);
    for (let j = 0; j <= k; j += 1) out[at(j)].copy(arc[j]);
  }
  return smoothClosed(out, 4);
}

export function* buildLab(): Generator<void, LabModel, void> {
  const phone = geometryDetail() < 0.8;
  const root = new THREE.Group();
  const model = new THREE.Group(); // mm
  model.scale.setScalar(MM);
  root.add(model);
  const lens = new THREE.Group(); // the raw glass and what becomes of it
  model.add(lens);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, order: number, parent: THREE.Object3D = lens) => {
    const o = new THREE.Mesh(g, m);
    o.renderOrder = order;
    parent.add(o);
    return o;
  };

  const A = pantoOutline(W, H, phone ? 170 : 260);
  const shape = offsetClosed(A, () => 0.45);
  const n = shape.length;

  /* ---------------------------------------------------------------- the lens inside the glass */
  const shared = throughUniforms();
  const seen = through(shared, RADIUS, OC);
  const bodyMat = glass(BODY, THREE.DoubleSide);
  const sideMat = glass(SIDE, THREE.DoubleSide, 0.2);
  const faceF = face(shape, 1);
  const faceB = face(shape, -1);
  const side = wall(shape, true);
  mesh(faceF, seen, 4);
  mesh(faceB, bodyMat, 10);
  const sideMesh = mesh(side, sideMat, 11);
  mesh(faceF, bodyMat, 12);
  yield;

  /* ---------------------------------------------------------------- the glass around it, in five pieces */
  const cuts = [0.03, 0.2, 0.41, 0.6, 0.82, 1.03].map((t) => Math.round(t * n));
  const scraps = cuts.slice(0, -1).map((from, i) => {
    const to = cuts[i + 1];
    const g = new THREE.Group();
    lens.add(g);
    const photo = through(shared, RADIUS, OC);
    const clear = glass(BODY, THREE.DoubleSide);
    const edge = glass(SIDE, THREE.DoubleSide, 0.2);
    const cutEdge = glass(SIDE, THREE.DoubleSide, 0.2);
    const f = offcut(shape, from, to, 1);
    const line = Array.from({ length: to - from + 1 }, (_, k) => shape[(from + k) % n]);
    mesh(f, photo, 4, g);
    mesh(offcut(shape, from, to, -1), clear, 10, g);
    mesh(wall(line.map(roundOf), false), edge, 11, g);
    mesh(wall(line, false), cutEdge, 11, g);
    mesh(f, clear, 12, g);
    const mid = shape[Math.round((from + to) / 2) % n];
    const away = v2(mid.x - OC.x, mid.y - OC.y).normalize();
    // turns around its own middle
    const centre = v3(mid.x + away.x * 6, mid.y + away.y * 6, -4);
    const hang = new THREE.Group();
    lens.add(hang);
    hang.position.copy(centre);
    g.position.copy(centre).negate();
    hang.add(g);
    return { hang, centre, away, photo, clear, edge, cutEdge, k: i };
  });
  yield;

  /* ---------------------------------------------------------------- two thin layers */
  const round = circle(phone ? 110 : 180);
  const shell = face(round, 1);
  const layer = (['hard', 'anti'] as const).map((k) => {
    const g = new THREE.Group();
    const mat = glass(LAYERS[k], THREE.DoubleSide);
    mesh(shell, mat, 14, g);
    lens.add(g);
    return { g, mat, spec: LAYERS[k].spec };
  });

  /* ---------------------------------------------------------------- the gold lines on it */
  const onFront = (x: number, y: number, lift = 0.3) => v3(x, y, zFront(x, y) + lift);
  const line = (from: V2, to: V2, m: THREE.Material, w: number) => mesh(ribbon(Array.from({ length: 24 }, (_, i) => onFront(from.x + ((to.x - from.x) * i) / 23, from.y + ((to.y - from.y) * i) / 23)), w), m, 20);
  const crossMat = trace('#f0cf6a', 0.75);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(v2(OC.x + dx * 1.6, OC.y + dy * 1.6), v2(OC.x + dx * 19, OC.y + dy * 19), crossMat, 0.95);
  const axisMat = trace('#f0cf6a', 0.2);
  const ANGLE = 0.42;
  for (const s of [1, -1]) line(v2(OC.x + s * 7 * Math.cos(ANGLE), OC.y + s * 7 * Math.sin(ANGLE)), v2(OC.x + s * 32 * Math.cos(ANGLE), OC.y + s * 32 * Math.sin(ANGLE)), axisMat, 0.8);
  const arc = (r: number, a0: number, a1: number, m: THREE.Material, w: number, parent: THREE.Object3D = lens, z?: number) =>
    mesh(ribbon(Array.from({ length: 64 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / 63;
      const x = OC.x + r * Math.cos(a);
      const y = OC.y + r * Math.sin(a);
      return z === undefined ? onFront(x, y) : v3(x, y, z);
    }), w), m, 20, parent);
  arc(27, 0, ANGLE, axisMat, 0.8);
  arc(27, Math.PI, Math.PI + ANGLE, axisMat, 0.8);
  arc(3.4, 0, TAU, crossMat, 0.8);
  // the place it belongs: a ring that does not move with the lens
  const target = new THREE.Group();
  model.add(target);
  const targetMat = trace('#ffffff');
  targetMat.u.head.value = 1.2;
  arc(7.2, 0, TAU, targetMat, 0.6, target, 1.2);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    mesh(ribbon([v3(OC.x + 7.2 * Math.cos(a), OC.y + 7.2 * Math.sin(a), 1.2), v3(OC.x + 10.4 * Math.cos(a), OC.y + 10.4 * Math.sin(a), 1.2)], 0.6), targetMat, 20, target);
  }
  yield;

  /* ---------------------------------------------------------------- the cut */
  // it begins at the top and goes round the way a wheel does
  const start = shape.reduce((b, p, i) => (p.y > shape[b].y ? i : b), 0);
  const way = Array.from({ length: n }, (_, i) => shape[(start - i + n * 2) % n]).map((p) => onFront(p.x, p.y, 0.25));
  const cutMat = trace('#e7b64a');
  mesh(ribbon(way, 1.5, true), cutMat, 21);
  const spark = sparks(way, phone ? 260 : 460);
  lens.add(spark.o);
  const glowTex = glowTexture();
  const glintTex = glintTexture();
  const glow = sprite(glowTex, '#ffb14a');
  const star = sprite(glintTex, '#fff0cf');
  lens.add(glow, star);
  yield;

  /* ---------------------------------------------------------------- the frame it is made for */
  const bend = makeBend(6.4);
  const rimWidth = (p: V2) => {
    const ux = (p.x / W) * 2;
    const uy = (p.y / H) * 2;
    const up = smooth((uy + 0.1) / 0.9);
    const dn = smooth((-uy - 0.1) / 0.9);
    return 3.2 + 0.95 * up - 0.7 * dn + 1.0 * smooth((ux - 0.35) / 0.55) * smooth((uy + 0.1) / 0.7) - 0.4 * smooth((-ux - 0.5) / 0.5) * dn;
  };
  const wing = (p: V2) => smooth(((p.x / W) * 2 - 0.3) / 0.65) * smooth(((p.y / H) * 2 + 0.45) / 1.1);
  const outer = smoothClosed(
    offsetClosed(A, (p) => Math.max(EDGE.r + 0.6, rimWidth(p) - EDGE.r)).map((q, i) => q.clone().add(v2(2.6 * wing(A[i]), 0.5 * wing(A[i])))),
    phone ? 5 : 8,
  ).map((p) => v2(p.x + CX, p.y));
  let outline = softArch(stitchFront(outer, CX, { H, apexFrac: 0.66, topLift: -3.2 }), 0.6 * (H / 2), 0.5);
  if (phone) outline = outline.filter((_, i) => i % 2 === 0);
  const holeR = offsetClosed(A, () => EDGE.r).map((p) => v2(p.x + CX, p.y));
  const holeL = holeR.map((p) => v2(-p.x, p.y)).reverse();
  yield;
  const lensAt = v3(CX, 0, bend.z(CX) - DEPTH / 2 + 5.2);
  const lensTurn = -Math.atan(bend.dz(CX));
  const turned = new THREE.Group();
  turned.rotation.y = -lensTurn;
  model.add(turned);
  const pair = new THREE.Group();
  turned.add(pair);
  const frontMat = acetate();
  const goldMat = gold(0.19);
  const tipMat = lacquer();
  mesh(yield* slabSteps(outline, [holeR, holeL], DEPTH, EDGE.r, EDGE.rt, bend, 60, 0, phone ? 5 : 8), frontMat, 0, pair);
  yield;
  const near = outline.filter((p) => p.x > 0 && Math.abs(p.y - HINGE_Y) < 3);
  const HX = Math.max(...near.map((p) => p.x)) + EDGE.r - 3.5;
  const HZ = bend.z(HX - 2) - DEPTH - 2.35;
  const from = v3(HX + 2.4, HINGE_Y, HZ + 1.75);
  const rel = (x: number, y: number, z: number) => v3(from.x + x, from.y + y, from.z + z);
  const curve = new THREE.CatmullRomCurve3([rel(0, 0, 3), rel(1.4, -2.1, -26), rel(2.7, -6.2, -64), rel(2.3, -11, -96), rel(1, -18.2, -114), rel(-1.2, -30, -127), rel(-2.6, -38, -133)], false, 'centripetal');
  const bar = sweep({ curve, rings: 90, sides: 28, width: keyed([[0, 1.7], [0.06, 1.55], [0.5, 1.25], [0.66, 1.3], [1, 1.1]]), height: keyed([[0, 7.2], [0.1, 5.6], [0.36, 3], [0.6, 2.6], [0.68, 2.3], [0.95, 1.8], [1, 1.4]]), exponent: 4.2, u1: 0.95, capStart: 3, capEnd: 4 });
  const TIP = 0.665;
  const tip = sweep({ curve, rings: 50, sides: 28, width: keyed([[TIP, 2.5], [0.74, 3], [0.9, 3.5], [1, 3.3]]), height: keyed([[TIP, 3.9], [0.74, 4.7], [0.9, 6.4], [1, 6]]), exponent: 2.7, u0: TIP, u1: 1, capStart: 4, capEnd: 7 });
  const otherMat = glass(BODY, THREE.DoubleSide);
  const otherSide = glass({ ...SIDE, base: 0.02 }, THREE.DoubleSide, 0.2);
  for (const s of [1, -1]) {
    const arm = new THREE.Group();
    arm.scale.x = s;
    pair.add(arm);
    mesh(bar, goldMat, 0, arm);
    mesh(tip, tipMat, 0, arm);
  }
  const other = new THREE.Group();
  other.position.set(-lensAt.x, lensAt.y, lensAt.z);
  other.rotation.y = -lensTurn;
  other.scale.x = -1;
  pair.add(other);
  mesh(faceB, otherMat, 10, other);
  mesh(side, otherSide, 11, other);
  mesh(faceF, otherMat, 12, other);
  yield;

  /* ---------------------------------------------------------------- the ray that crosses it straight */
  const rays: { o: THREE.Mesh; m: BeamMaterial; path: [THREE.Vector3, THREE.Vector3] }[] = [
    { m: beam('#ffe7b0'), path: [v3(OC.x, OC.y, 175), v3(OC.x, OC.y, 0)] as [THREE.Vector3, THREE.Vector3] },
    { m: beam('#ffe7b0'), path: [v3(OC.x, OC.y, -2), v3(OC.x, OC.y, -95)] as [THREE.Vector3, THREE.Vector3] },
  ].map((r) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    const o = mesh(g, r.m, 26);
    o.frustumCulled = false;
    return { ...r, o };
  });
  const hit = sprite(glowTex, '#ffe2a0');
  hit.position.set(OC.x, OC.y, 1);
  lens.add(hit);

  const [ta, tb, tc] = [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)];
  const eye = v3(0, 0, 0);
  const inv = new THREE.Matrix4();
  const pivot = { yaw: 0, pitch: 0 };
  // what the camera looks at: the optical centre, then the middle of the shape, then the middle of the pair
  const pairMiddle = v3(-CX, -6, -34);
  const look = v3(0, 0, 0);

  return {
    root,
    pivot,
    through: shared,
    wide: T.wide,
    scale(p, view) {
      const near2 = (2 * RADIUS) / view.window;
      const far = 146 / view.pair;
      return Math.exp(Math.log(near2) + (Math.log(far) - Math.log(near2)) * smooth(T.wide(p)));
    },
    update(p, view) {
      pivot.yaw = T.yaw(p);
      pivot.pitch = T.pitch(p);
      const wide = smooth(T.wide(p));
      const cut = clamp01(T.cut(p));
      const toShape = smooth((p - 0.52) / 0.05);
      look.set(OC.x * (1 - toShape), OC.y * (1 - toShape), -2).lerp(pairMiddle, wide);
      model.position.copy(look).multiplyScalar(-MM);
      root.updateMatrixWorld(true);
      inv.copy(lens.matrixWorld).invert();
      eye.copy(view.eye).applyMatrix4(inv);

      /* the lab behind the glass */
      const away = Math.max(eye.z, 0.3 * eye.length());
      shared.eye.value.set((eye.x - look.x) / away, (eye.y - look.y) / away);
      const seenLevel = T.photo(p);
      shared.power.value = seenLevel;

      /* step 3: the lens is moved until its centre lies in the ring */
      const drift = smooth(T.drift(p));
      lens.position.set(drift * 7.5, drift * -5.5, 0);
      lens.rotation.z = drift * -0.16;

      /* step 2: two layers and their reflection */
      const on = T.layersOn(p);
      layer.forEach((l, i) => {
        const d = i ? T.anti(p) : T.hard(p);
        const e = d * d * (3 - 2 * d);
        l.g.visible = on > 0.004;
        l.g.position.set(e * (i ? 6 : 3), e * (i ? 7 : 3), 0.2 + i * 0.15 + e * (i ? 58 : 36));
        // lying on the glass their reflections would add up to a glare
        l.mat.u.boost.value = on * (0.35 + 0.65 * Math.min(1, d * 3));
        l.mat.u.levels.value.w = l.spec * (0.2 + 0.8 * Math.min(1, d * 4));
      });
      const green = T.green(p);
      for (const m of [bodyMat, otherMat, ...scraps.map((s) => s.clear)]) {
        m.u.sheenA.value.copy(WHITE).lerp(GREEN, green);
        m.u.sheenB.value.copy(COOL).lerp(VIOLET, green);
      }

      /* step 3: cross, axis, ring */
      const lines = T.goldLines(p);
      crossMat.visible = axisMat.visible = lines > 0.004;
      crossMat.u.head.value = T.cross(p) * 1.05;
      axisMat.u.head.value = T.axis(p) * 1.05;
      crossMat.u.power.value = axisMat.u.power.value = lines;
      const ring = T.target(p);
      target.visible = ring > 0.004;
      const settled = 1 - drift;
      targetMat.u.power.value = ring * (0.5 + 0.5 * settled * T.cross(p));
      target.scale.setScalar(1);
      target.position.set(0, 0, 0);

      /* step 4: the cut and what falls away */
      const fall = T.fall(p);
      cutMat.visible = cut > 0 && wide < 0.99;
      cutMat.u.head.value = cut * 1.0005;
      cutMat.u.hot.value = cut < 1 ? 1 : Math.max(0, 1 - fall * 5);
      cutMat.u.power.value = 1 - 0.9 * smooth((p - 0.67) / 0.05);
      const cutting = cut > 0 && cut < 1;
      spark.o.visible = cut > 0 && fall < 0.6;
      spark.u.cut.value = cut + fall * 0.35;
      spark.u.aspect.value = view.aspect;
      spark.u.size.value = 0.0044;
      const at = way[Math.min(n - 1, Math.floor(cut * (n - 1)))];
      glow.visible = star.visible = cutting;
      const born = smooth(cut * 40);
      glow.position.copy(at);
      star.position.copy(at);
      glow.material.opacity = 0.95 * born;
      star.material.opacity = 0.9 * born;
      star.material.rotation = cut * 22;
      glow.scale.setScalar(13 + 2.5 * Math.sin(cut * 190));
      star.scale.setScalar(view.mmPerPx * 58);
      // its edge becomes an edge
      const free = smooth(fall * 3);
      bodyMat.u.levels.value.z = BODY.rim * free;
      sideMesh.visible = free > 0.004;
      sideMat.u.boost.value = free;
      scraps.forEach((s) => {
        const e = clamp01(fall * 1.25 - 0.05 * s.k);
        const m = 1 - (1 - e) ** 2.4;
        s.hang.visible = e < 0.995;
        s.hang.position
          .copy(s.centre)
          .add(ta.set(s.away.x * 13 * m, s.away.y * 11 * m - 24 * e * e, 9 * m));
        s.hang.rotation.set(-s.away.y * 0.8 * m, s.away.x * 0.9 * m, (s.k % 2 ? 0.42 : -0.34) * m);
        const left = 1 - smooth((e - 0.25) / 0.65);
        s.photo.u.fade.value = left;
        s.clear.u.boost.value = s.edge.u.boost.value = left;
        s.cutEdge.u.boost.value = left * smooth(e * 8);
      });

      /* step 5: into the frame, and one ray through it */
      const f = T.frame(p);
      pair.visible = f > 0.002;
      frontMat.lit.value = goldMat.lit.value = tipMat.lit.value = smooth(f * 1.25);
      const g = smooth(f);
      pair.position.copy(lensAt).negate();
      pair.position.z -= (1 - g) * 58;
      pair.position.y -= (1 - g) * 5;
      otherMat.u.boost.value = otherSide.u.boost.value = smooth((f - 0.35) / 0.5);
      const ray = T.ray(p);
      rays.forEach((r, i) => {
        const h = clamp01(ray * 2 - i);
        r.o.visible = h > 0.002;
        if (!r.o.visible) return;
        r.m.u.head.value = h * 1.05;
        if (i) r.m.u.tail.value = 0.4;
        r.m.u.power.value = 1.25;
        const pos = r.o.geometry.attributes.position as THREE.BufferAttribute;
        ta.subVectors(r.path[1], r.path[0]).normalize();
        r.path.forEach((q, k) => {
          tb.copy(eye).sub(q).normalize();
          tc.crossVectors(ta, tb).normalize().multiplyScalar(3.4);
          pos.setXYZ(k * 2, q.x - tc.x, q.y - tc.y, q.z);
          pos.setXYZ(k * 2 + 1, q.x + tc.x, q.y + tc.y, q.z);
        });
        pos.needsUpdate = true;
      });
      hit.visible = ray > 0.42;
      hit.material.opacity = 0.95 * smooth((ray - 0.42) * 6);
      hit.scale.setScalar(20);
    },
    dispose() {
      disposeTree(root);
      glowTex.dispose();
      glintTex.dispose();
    },
  };
}
