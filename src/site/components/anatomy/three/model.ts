// The pair itself: a polished black acetate front, clear lenses, gold hinges with a real screw, gold temples that end in
// acetate tips, soft nose pads on wire arms. Built in millimetres in the front's own space: +x to the right as seen by
// someone looking at the wearer, +y up, +z out of the lenses towards that person. Everything that moves is a "piece" with
// a home, a place in the explosion and, for the small ones, a path that swings past the camera on the way there.
import * as THREE from 'three';
import { TAU, clamp01, disposeTree, keyed, makeBend, offsetClosed, geometryDetail, orientTo, slab, slabSteps, smooth, smoothClosed, stitchFront, sweep, v2, v3, type V2 } from '@/site/components/smart/three/geometry';
import { APART, BANG, GLINTS, LIT, TRACKS, at, type AnatomyPoint, type Cluster, type TrackName } from '../timeline';
import { mix, track } from './curves';
import { GOLD, acetate, beam, glass, glintTexture, glowTexture, gold, lacquer, line, prescriptionTexture, sprite, sweepBand, type BeamMaterial, type GlassLook, type Lit } from './materials';
import { LENS, headHalf, knuckle, lensEdge, lensFace, lensFront, lensBack, noseWing, pantoOutline, plate, revolve, seg, threadedShaft, waterDrop, wire } from './parts';
import type { Place } from './shots';

/** scene units per millimetre */
export const MM = 0.01;

/* ------------------------------------------------------------------ */
/* Measures                                                            */
/* ------------------------------------------------------------------ */
const W = 48; // lens opening, width
const H = 40; // and height
const BRIDGE = 19;
const CX = (W + BRIDGE) / 2; // middle of the lens opening
const DEPTH = 5; // thickness of the acetate
const EDGE = { r: 1.15, rt: 2.1 }; // its rounded edge
const HINGE_Y = 11.4;
/** how far the layers slide out of the lens when it opens (mm along its axis) */
export const LAYER_GAP = [0, 14, 28, 42] as const;
/** where the chosen lens floats while it explains itself */
const FLOAT = v3(0, 0, 36);

/* ------------------------------------------------------------------ */
/* Looks of the clear parts                                            */
/* ------------------------------------------------------------------ */
const CLEAR: GlassLook = { spec: 0.95, sheen: '#cdeedd', sheenEdge: '#d6cfff', tint: '#e9f1f0', base: 0.0035, fresnel: 0.05, rim: 0.045, rimPower: 14, sweep: 1 };
const EDGE_LOOK: GlassLook = { spec: 1.1, sheen: '#ffffff', sheenEdge: '#ffffff', tint: '#cfe0dc', base: 0.028, fresnel: 0.05, rim: 0.02, rimPower: 1 };
const LAYER: Record<'hard' | 'anti' | 'water', GlassLook> = {
  hard: { spec: 1.5, sheen: '#ffffff', sheenEdge: '#eef3ff', tint: '#d8e0e6', base: 0.007, fresnel: 0.07, rim: 0.24, rimPower: 22 },
  anti: { spec: 0.75, sheen: '#6fe3b4', sheenEdge: '#a18bff', tint: '#8fd8bf', base: 0.007, fresnel: 0.06, rim: 0.24, rimPower: 22 },
  water: { spec: 1.0, sheen: '#ffe9bd', sheenEdge: '#ffd98a', tint: '#e9d6a6', base: 0.006, fresnel: 0.07, rim: 0.24, rimPower: 22 },
};
const SILICONE: GlassLook = { spec: 1.1, sheen: '#ffffff', sheenEdge: '#fff4dd', tint: '#e8ecec', base: 0.03, fresnel: 0.13, rim: 0.03, rimPower: 2 };
const WATER_DROP: GlassLook = { spec: 2.4, sheen: '#ffffff', sheenEdge: '#ffffff', tint: '#dfeaf2', base: 0.004, fresnel: 0.1, rim: 0.42, rimPower: 3 };

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
interface Flight {
  /** place in the explosion, relative to home (mm) */
  to: THREE.Vector3;
  /** turn it has taken there (radians, x y z) */
  turn?: [number, number, number];
  /** how much closer to the camera it hangs there (mm, along the camera's direction) */
  close?: number;
  /** how far it swings towards the camera on the way (mm) … */
  near?: number;
  /** … and across the screen (right, up) */
  across?: [number, number];
  /** whole turns around its own y on the way */
  spins?: number;
  /** 0..0.4: starts later than its group */
  delay?: number;
}
interface Piece {
  obj: THREE.Group;
  home: THREE.Vector3;
  cluster: Cluster;
  f: Flight;
  phase: number;
}

/** The camera's direction in the pair's own space around the bang (kept in step with the shots by the stage). */
export interface BurstView {
  toCamera: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
}

export interface AnatomyModel {
  root: THREE.Group;
  places: Record<Place, THREE.Vector3>;
  /** p = overall progress; time and life (0..1) drive the slow breathing; view = where the camera is (scene units) */
  update(p: number, time: number, life: number, view: { camera: THREE.Vector3; mmPerScreen: number }): void;
  setBurstView(v: BurstView): void;
  points: Record<AnatomyPoint, { obj: THREE.Object3D; shown: (p: number) => boolean }>;
  /** redraws text textures once the page's fonts have loaded */
  redrawText(): void;
  dispose(): void;
}

/** out fast, in fast at the very end: a bang on the way out, a snap on the way home */
const burstEase = (v: number) => 1 - Math.pow(1 - clamp01(v), 2.3);

function hull(points: V2[]): V2[] {
  const p = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: V2, a: V2, b: V2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: V2[]) => {
    const h: V2[] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-7) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return half(p).concat(half(p.reverse()));
}
const ring = (r: number, n: number, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => v2(cx + r * Math.cos((i / n) * TAU), cy + r * Math.sin((i / n) * TAU)));

/** A hinge knuckle with the arm that carries it: `arm` = points (x, z) the barrel is joined to. Lies around y = 0. */
function knuckleArm(r: number, hole: number, h: number, arm: V2[]): THREE.BufferGeometry {
  const e = 0.13;
  const outline = hull(ring(r - e, seg(40, 20)).concat(arm));
  const g = slab(outline, [ring(hole + e, seg(28, 16))], h, e, e, null, 10, 0, 3);
  g.translate(0, 0, h / 2);
  g.rotateX(Math.PI / 2); // plane (x, y) → (x, z), thickness along y
  return g;
}

export function* buildAnatomy(): Generator<void, AnatomyModel, void> {
  const detail = geometryDetail();
  const phone = detail < 0.8;
  const model = new THREE.Group();
  const pieces: Piece[] = [];
  const lit = {} as Record<Cluster, Lit[]>;
  const groups = {} as Record<Cluster, THREE.Object3D[]>;
  (Object.keys(APART) as Cluster[]).forEach((c) => {
    lit[c] = [];
    groups[c] = [];
  });
  /** a material that dims with its group */
  const of = <M extends THREE.Material & Lit>(c: Cluster, m: M) => {
    lit[c].push(m);
    return m;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, order = 0) => {
    const o = new THREE.Mesh(g, m);
    o.renderOrder = order;
    return o;
  };
  const piece = (cluster: Cluster, home: THREE.Vector3, f: Flight, parent: THREE.Object3D = model) => {
    const obj = new THREE.Group();
    obj.position.copy(home);
    parent.add(obj);
    pieces.push({ obj, home: home.clone(), cluster, f, phase: pieces.length * 1.7 });
    if (parent === model) groups[cluster].push(obj);
    return obj;
  };
  const anchor = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  /* ---------------------------------------------------------------- front */
  const A = pantoOutline(W, H, phone ? 170 : 260);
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
  let outline = stitchFront(outer, CX, { H, apexFrac: 0.66, topLift: -3.2 });
  if (phone) outline = outline.filter((_, i) => i % 2 === 0);
  const holeR = offsetClosed(A, () => EDGE.r).map((p) => v2(p.x + CX, p.y));
  const holeL = holeR.map((p) => v2(-p.x, p.y)).reverse();
  yield;
  const frontMat = of('front', acetate());
  const front = piece('front', v3(0, 0, 0), { to: v3(0, 0, 0), turn: [0, 0, 0] });
  front.add(mesh(yield* slabSteps(outline, [holeR, holeL], DEPTH, EDGE.r, EDGE.rt, bend, 60, 0, phone ? 5 : 8), frontMat));
  yield;

  const near = outline.filter((p) => p.x > 0 && Math.abs(p.y - HINGE_Y) < 3);
  const outerX = Math.max(...near.map((p) => p.x)) + EDGE.r;
  const HX = outerX - 3.5;
  const backZ = bend.z(HX - 2) - DEPTH;
  const HZ = backZ - 2.35;

  /* ---------------------------------------------------------------- lenses */
  const lensAt = v3(CX, 0, bend.z(CX) - DEPTH / 2 + 4.7);
  const lensTurn = -Math.atan(bend.dz(CX));
  const contour = offsetClosed(A, () => 0.45);
  const faceF = lensFace(contour, 1);
  const faceB = lensFace(contour, -1);
  const edgeG = lensEdge(contour, lensFront, lensBack, 0.5);
  yield;
  const lensPieces: Record<'R' | 'L', THREE.Group> = {} as never;
  const flights: Record<'R' | 'L', Flight> = {
    R: { to: v3(10, -6, 64), turn: [0.05, 0.16, -0.05], close: 20, near: 50, across: [-10, 10] },
    L: { to: v3(-16, 12, 40), turn: [-0.08, -0.16, 0.08], near: 30, across: [-20, 8], delay: 0.05 },
  };
  const lensMats: Record<'R' | 'L', { face: ReturnType<typeof glass>; edge: ReturnType<typeof glass> }> = {} as never;
  for (const k of ['R', 'L'] as const) {
    const c: Cluster = k === 'R' ? 'lensR' : 'lensL';
    const s = k === 'R' ? 1 : -1;
    const g = piece(c, v3(s * lensAt.x, lensAt.y, lensAt.z), flights[k]);
    const inner = new THREE.Group();
    inner.scale.x = s;
    inner.rotation.y = s * lensTurn;
    g.add(inner);
    const face = of(c, glass(CLEAR, THREE.DoubleSide));
    const edge = of(c, glass(EDGE_LOOK, THREE.DoubleSide, 0.22));
    inner.add(mesh(faceB, face, 10), mesh(edgeG, edge, 11), mesh(faceF, face, 12));
    lensMats[k] = { face, edge };
    lensPieces[k] = inner;
  }
  const lensR = pieces.find((p) => p.cluster === 'lensR')!;

  /* ---------------------------------------------------------------- the lens opened into its layers */
  const layers = {} as Record<'hard' | 'anti' | 'water', { g: THREE.Group; mat: ReturnType<typeof glass>; edge: ReturnType<typeof glass> }>;
  const shell = lensFace(contour, 1);
  const thin = lensEdge(contour, (x, y) => lensFront(x, y), (x, y) => lensFront(x, y) - 0.42, 0, 0.05);
  (['hard', 'anti', 'water'] as const).forEach((k, i) => {
    const g = new THREE.Group();
    const look = LAYER[k];
    const mat = of('lensR', glass(look, THREE.DoubleSide));
    const edge = of('lensR', glass({ ...look, base: 0.2, fresnel: 0.05, rim: 0 }, THREE.DoubleSide, 0.3));
    g.add(mesh(shell, mat, 13 + i), mesh(thin, edge, 13 + i));
    lensPieces.R.add(g);
    layers[k] = { g, mat, edge };
  });
  yield;

  // the prescription, written into the body
  const rx = prescriptionTexture();
  const rxMat = line(rx.texture);
  const rxGeo = new THREE.PlaneGeometry(41, 35.2, 10, 8);
  {
    const pos = rxGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) pos.setZ(i, lensFront(pos.getX(i), pos.getY(i)) - 0.5);
  }
  rxGeo.translate(-2.5, 1.5, 0);
  lensPieces.R.add(mesh(rxGeo, rxMat, 14));

  // drops on the outermost layer
  const dropGeo = waterDrop();
  const dropMat = of('lensR', glass(WATER_DROP, THREE.FrontSide, 0.03));
  const drops: { m: THREE.Mesh; x: number; y: number; r: number; delay: number }[] = [];
  {
    let s = 11;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const want = phone ? 15 : 24;
    for (let tries = 0; drops.length < want && tries < 900; tries += 1) {
      const x = (rnd() - 0.5) * W * 0.86;
      const y = (rnd() - 0.5) * H * 0.86;
      const r = 0.7 + Math.pow(rnd(), 2.2) * 2;
      if ((x * x) / (W * W * 0.17) + (y * y) / (H * H * 0.17) > 1) continue;
      if (drops.some((d) => Math.hypot(d.x - x, d.y - y) < d.r + r + 0.9)) continue;
      const m = mesh(dropGeo, dropMat, 18);
      layers.water.g.add(m);
      drops.push({ m, x, y, r, delay: rnd() * 0.35 + 0.25 * (1 - r / 2.7) });
    }
  }
  yield;

  /* ---------------------------------------------------------------- the light ray */
  // in the lens' own space: comes from the front and above, passes the layers, bends a little in the body, leaves behind
  const rays = { in: beam('#ffe7b0'), out: beam('#ffe7b0'), bounce: beam('#ffd27a') };
  const HIT = v3(1.5, 3.5, 0);
  const rayDir = v3(-0.1, -0.52, -1).normalize();
  const rayPaths = { in: [v3(0, 0, 0), v3(0, 0, 0)], out: [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)], bounce: [v3(0, 0, 0), v3(0, 0, 0)] };
  const ribbon = (n: number, m: BeamMaterial) => {
    const g = new THREE.BufferGeometry();
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < n; i += 1) {
      uv.push(i / (n - 1), 0, i / (n - 1), 1);
      if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const o = mesh(g, m, 20);
    o.frustumCulled = false;
    lensPieces.R.add(o);
    return o;
  };
  const rayMesh = { in: ribbon(2, rays.in), out: ribbon(3, rays.out), bounce: ribbon(2, rays.bounce) };
  const glowTex = glowTexture();
  const hitGlow = sprite(glowTex, '#ffe2a0');
  lensPieces.R.add(hitGlow);
  const RAY_W = 5.2;
  const eye = v3(0, 0, 0);
  const inv = new THREE.Matrix4();
  const [ta, tb, tc] = [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)];
  const layRibbon = (o: THREE.Mesh, path: THREE.Vector3[]) => {
    const pos = o.geometry.attributes.position as THREE.BufferAttribute;
    path.forEach((p, i) => {
      ta.copy(path[Math.min(path.length - 1, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize();
      tb.copy(eye).sub(p).normalize();
      tc.crossVectors(ta, tb).normalize().multiplyScalar(RAY_W / 2);
      pos.setXYZ(i * 2, p.x - tc.x, p.y - tc.y, p.z - tc.z);
      pos.setXYZ(i * 2 + 1, p.x + tc.x, p.y + tc.y, p.z + tc.z);
    });
    pos.needsUpdate = true;
  };

  /* ---------------------------------------------------------------- hinges */
  const KH = 2.05; // height of an outer knuckle
  const KM = 2.5; // of the middle one, on the temple
  const R = 1.4;
  const HOLE = 0.72;
  const frontArm = knuckleArm(R, HOLE, KH, [v2(-4.4, 2.3), v2(1.3, 2.3), v2(-4.4, 1.7), v2(1.3, 1.5)]);
  const templeArm = knuckleArm(R, HOLE, KM, [v2(1.2, 1.1), v2(2.1, 1.1), v2(2.1, -5.4), v2(1.2, -5.4)]);
  const base = plate(7.6, 5.4, 0.8, 1.2, 0.18);
  const rivet = revolve([[1.02, 0], [0.86, 0.24], [0.5, 0.42], [0, 0.48]], seg(24, 14), false);
  const bush = knuckle(R + 0.02, HOLE, 0.16, 0.04);
  const shaft = threadedShaft(0.68, 7.6, 0.5, 0.13, 1.6);
  const headA = headHalf(1.28, 0.42, 0.62, 1);
  const headB = headHalf(1.28, 0.42, 0.62, -1);
  const headFloor = revolve([[0.7, -0.72], [1.18, -0.3], [1.18, 0], [0, 0]], seg(30, 16));
  yield;

  const screws = {} as Record<'R' | 'L', THREE.Group>;
  const templeHang = {} as Record<'R' | 'L', THREE.Group>;
  const tips = {} as Record<'R' | 'L', THREE.Group>;
  const hingeAnchor = {} as Record<'R' | 'L', THREE.Object3D>;
  const screwAnchor = {} as Record<'R' | 'L', THREE.Object3D>;
  const templeAnchor = {} as Record<'R' | 'L', THREE.Object3D>;
  const tipAnchor = {} as Record<'R' | 'L', THREE.Object3D>;

  /* ---------------------------------------------------------------- temples */
  const start = v3(HX + 1.75, HINGE_Y, HZ + 1.75);
  const rel = (x: number, y: number, z: number) => v3(start.x + x, start.y + y, start.z + z);
  const curve = new THREE.CatmullRomCurve3([rel(0, 0, 0), rel(1.4, -2.1, -26), rel(2.7, -6.2, -64), rel(2.3, -11, -96), rel(1, -18.2, -114), rel(-1.2, -30, -127), rel(-2.6, -38, -133)], false, 'centripetal');
  const barW = keyed([[0, 1.7], [0.06, 1.55], [0.5, 1.25], [0.66, 1.3], [1, 1.1]]);
  const barH = keyed([[0, 5], [0.36, 3], [0.6, 2.6], [0.68, 2.3], [0.95, 1.8], [1, 1.4]]);
  const bar = sweep({ curve, rings: 120, sides: 36, width: barW, height: barH, exponent: 4.2, u1: 0.95, capStart: 3, capEnd: 4 });
  const TIP = 0.665;
  const tipW = keyed([[TIP, 2.5], [0.74, 3], [0.9, 3.5], [1, 3.3]]);
  const tipH = keyed([[TIP, 3.9], [0.74, 4.7], [0.9, 6.4], [1, 6]]);
  const tip = sweep({ curve, rings: 64, sides: 34, width: tipW, height: tipH, exponent: 2.7, u0: TIP, u1: 1, capStart: 4, capEnd: 7 });
  yield;

  for (const k of ['R', 'L'] as const) {
    const s = k === 'R' ? 1 : -1;
    const hc: Cluster = k === 'R' ? 'hingeR' : 'hingeL';
    const tc2: Cluster = k === 'R' ? 'templeR' : 'templeL';
    const bright = of(hc, gold(0.17));
    const satin = of(hc, gold(0.3));
    const mirrored = (g: THREE.Group) => {
      const m = new THREE.Group();
      m.scale.x = s;
      g.add(m);
      return m;
    };

    // the half that is riveted to the front
    const leaf = mirrored(piece(hc, v3(s * HX, HINGE_Y, HZ), { to: v3(s * 13, 7, -13), turn: [0.1, s * 0.35, s * 0.12], near: 60, across: [18, -12], delay: 0.06 }));
    for (const y of [1, -1]) {
      const arm = mesh(frontArm, bright);
      arm.position.y = y * (KM / 2 + 0.09 + KH / 2);
      leaf.add(arm);
    }
    const b = mesh(base, satin);
    b.position.set(-5.2, 0, bend.z(HX - 5.2) - DEPTH - HZ - 0.72);
    b.rotation.y = Math.PI - Math.atan(bend.dz(HX - 5.2));
    leaf.add(b);
    for (const [x, y] of [[-7.2, 1.25], [-7.2, -1.25]] as const) {
      const r = mesh(rivet, bright);
      r.position.set(x, y, bend.z(HX + x) - DEPTH - HZ - 0.66);
      r.rotation.x = -Math.PI / 2;
      leaf.add(r);
    }
    hingeAnchor[k] = anchor(leaf, 0, 0, 0);

    // the screw
    const sg = mirrored(piece(hc, v3(s * HX, HINGE_Y + KM / 2 + KH + 0.1, HZ), { to: v3(s * 17, 36, -6), turn: [0.42, 0, s * -0.38], close: k === 'R' ? 120 : 30, near: 170, across: [k === 'R' ? 26 : -46, 30], spins: 3, delay: 0.1 }));
    const sh = mesh(shaft, bright);
    const floor = mesh(headFloor, bright);
    floor.position.y = 0.36;
    const ha = mesh(headA, bright);
    const hb = mesh(headB, bright);
    ha.position.y = hb.position.y = 0.9;
    sg.add(sh, floor, ha, hb);
    screws[k] = sg;
    screwAnchor[k] = anchor(sg, 0, 0.9, 0);

    // the temple with the middle knuckle; it hangs in a group that turns around the screw
    const tg = piece(tc2, v3(s * HX, HINGE_Y, HZ), { to: v3(s * 24, 0, k === 'R' ? -26 : -34), turn: [0.03, s * 0.07, 0], near: 14, across: [10, 0] });
    const hang = new THREE.Group();
    tg.add(hang);
    const tm = new THREE.Group();
    tm.scale.x = s;
    hang.add(tm);
    const barMat = of(tc2, gold(0.19));
    const arm = mesh(templeArm, barMat);
    tm.add(arm);
    for (const y of [1, -1]) {
      const w = mesh(bush, barMat);
      w.position.y = y * (KM / 2 + 0.045);
      tm.add(w);
    }
    const bm = mesh(bar, barMat);
    bm.position.set(-HX, -HINGE_Y, -HZ);
    tm.add(bm);
    templeHang[k] = hang;
    const mid = curve.getPointAt(0.33);
    templeAnchor[k] = anchor(tm, mid.x - HX, mid.y - HINGE_Y, mid.z - HZ);

    // the acetate tip slides off the end of the metal
    const end = curve.getTangentAt(0.93);
    const tipG = new THREE.Group();
    const tipMat = of(tc2, lacquer());
    const tMesh = mesh(tip, tipMat);
    tipG.add(tMesh);
    tipG.position.set(-HX, -HINGE_Y, -HZ);
    tm.add(tipG);
    tipG.userData.slide = end.clone().multiplyScalar(34).add(v3(0, 5, 0));
    tipG.userData.home = tipG.position.clone();
    tips[k] = tipG;
    const te = curve.getPointAt(0.88);
    tipAnchor[k] = anchor(tipG, te.x, te.y, te.z);
    yield;
  }

  /* ---------------------------------------------------------------- nose pads */
  const padAt = v3(8.7, -7.2, backZ + 1.5 - 7.6);
  const padNormal = v3(-0.8, 0.1, -0.6).normalize();
  const wing3 = noseWing(7.6, 13.2, 2.7);
  const armPath = [v3(9.2, -1.6, -DEPTH + 0.5), v3(8.9, -1.2, -DEPTH - 1.8), v3(10.2, -2.2, -DEPTH - 4.6), v3(11.4, -5, -DEPTH - 5.6), padAt.clone().addScaledVector(padNormal, -2.5)];
  const armGeo = wire(armPath, 0.95, 46);
  const cup = revolve([[0, -0.9], [0.8, -0.9], [1.5, -0.3], [1.75, 0.5], [1.75, 0.75], [0, 0.75]], seg(28, 16));
  const foot = revolve([[1.55, -0.1], [1.55, 0.2], [1.3, 0.42], [0, 0.42]], seg(28, 16));
  const core = plate(2.6, 6.2, 0.5, 1, 0.14);
  const padSoft: { g: THREE.Group; home: THREE.Vector3; out: THREE.Vector3 }[] = [];
  const padAnchor: THREE.Object3D[] = [];
  const armAnchor: THREE.Object3D[] = [];
  for (const k of ['R', 'L'] as const) {
    const s = k === 'R' ? 1 : -1;
    const c: Cluster = k === 'R' ? 'padR' : 'padL';
    const metal = of(c, gold(0.2));
    const soft = of(c, glass(SILICONE, THREE.DoubleSide, 0.2));
    const g = piece(c, v3(s * padAt.x, padAt.y, padAt.z), { to: k === 'R' ? v3(7, -34, -22) : v3(-7, -30, -10), turn: [0.25, s * 0.5, s * 0.3], close: k === 'R' ? 60 : 10, near: k === 'R' ? 70 : 165, across: k === 'R' ? [16, -22] : [-52, -34], delay: k === 'R' ? 0.08 : 0.02 });
    const m = new THREE.Group();
    m.scale.x = s;
    g.add(m);
    const a = mesh(armGeo, metal);
    a.position.copy(padAt).negate();
    const f = mesh(foot, metal);
    f.position.copy(armPath[0]).sub(padAt);
    f.position.z -= 0.5;
    f.rotation.x = -Math.PI / 2;
    const cu = mesh(cup, metal);
    cu.position.copy(padNormal).multiplyScalar(-2.1);
    cu.quaternion.setFromUnitVectors(v3(0, 1, 0), padNormal);
    m.add(a, f, cu);
    armAnchor.push(anchor(m, armPath[2].x - padAt.x, armPath[2].y - padAt.y, armPath[2].z - padAt.z));
    const pg = new THREE.Group();
    orientTo(pg, padNormal);
    const plateIn = mesh(core, metal);
    plateIn.position.z = -0.35;
    pg.add(plateIn, mesh(wing3, soft, 9));
    m.add(pg);
    padSoft.push({ g: pg, home: v3(0, 0, 0), out: v3(-3.5, -1, -11) });
    padAnchor.push(anchor(pg, 0, 3, 1));
  }
  yield;

  /* ---------------------------------------------------------------- centres and the distance between them */
  const measure = new THREE.Group();
  const OC_Y = 1.5;
  const mz = lensAt.z + 0.7;
  measure.position.set(0, OC_Y, mz);
  model.add(measure);
  const lineMat = line();
  const markMat = line();
  const bars: { o: THREE.Mesh; side: number }[] = [];
  for (const s of [1, -1]) {
    const o = mesh(new THREE.PlaneGeometry(1, 0.34).translate(0.5, 0, 0), lineMat, 24);
    o.scale.x = s * 0.001;
    measure.add(o);
    bars.push({ o, side: s });
  }
  const marks: THREE.Group[] = [];
  const ringG = new THREE.RingGeometry(3.05, 3.28, seg(64, 40));
    const dotG = new THREE.CircleGeometry(0.62, 24);
  const tick = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.position.x = s * CX;
    g.add(mesh(ringG, markMat, 24), mesh(dotG, markMat, 24), mesh(tick(0.26, 3).translate(0, 5.2, 0), markMat, 24), mesh(tick(0.26, 3).translate(0, -5.2, 0), markMat, 24));
    measure.add(g);
    marks.push(g);
  }

  /* ---------------------------------------------------------------- bang, gold dust, gleams */
  const flash = sprite(glowTex, '#ffe9c0');
  flash.material.depthTest = true;
  flash.renderOrder = -5;
  model.add(flash);
  const dust = new THREE.Group();
  const dustMat = new THREE.PointsMaterial({ map: glowTex, color: '#f0c65a', size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  {
    const n = phone ? 46 : 90;
    const pos = new Float32Array(n * 3);
    let s = 5;
    const rnd = () => {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < n; i += 1) {
      const a = rnd() * TAU;
      const z = rnd() * 2 - 1;
      const r = 40 + 120 * Math.pow(rnd(), 0.7);
      const q = Math.sqrt(1 - z * z);
      pos.set([q * Math.cos(a) * r, z * r * 0.62, q * Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, dustMat);
    pts.frustumCulled = false;
    pts.renderOrder = 26;
    dust.add(pts);
  }
  dust.position.set(0, 0, -24);
  model.add(dust);
  const glintTex = glintTexture();
  const corner = anchor(front, 38, 20.5, bend.z(38) - 0.6);
  const glints = GLINTS.map((g) => ({ ...g, s: sprite(glintTex, '#fff1cf') }));

  /* ---------------------------------------------------------------- points for labels */
  const stackPoint = (layer: THREE.Object3D, x: number, y: number) => anchor(layer, x, y, lensFront(x, y));
  const tracks = Object.fromEntries(Object.entries(TRACKS).map(([k, v]) => [k, track(v)])) as Record<TrackName, (p: number) => number>;
  const litAt = Object.fromEntries(Object.entries(LIT).map(([k, v]) => [k, track(v)])) as Record<Cluster, (p: number) => number>;
  const apartAt = Object.fromEntries(Object.entries(APART).map(([k, v]) => [k, track(v)])) as Record<Cluster, (p: number) => number>;
  const bang = track(BANG);
  const on = (c: Cluster) => (p: number) => litAt[c](p) > 0.5;
  const opened = (p: number) => tracks.open(p) > 0.6;
  const points: AnatomyModel['points'] = {
    frame: { obj: anchor(front, 24, 21.5, 0), shown: on('front') },
    temple: { obj: templeAnchor.R, shown: on('templeR') },
    tip: { obj: tipAnchor.R, shown: on('templeR') },
    hinge: { obj: hingeAnchor.L, shown: on('hingeL') },
    screw: { obj: screwAnchor.L, shown: on('hingeL') },
    pad: { obj: padAnchor[0], shown: on('padR') },
    padArm: { obj: armAnchor[1], shown: on('padL') },
    lens: { obj: anchor(lensPieces.R, 12, 12, 0), shown: on('lensR') },
    body: { obj: anchor(lensPieces.R, 0, -H / 2 + 0.4, -5), shown: opened },
    hard: { obj: stackPoint(layers.hard.g, 0, H / 2 - 0.4), shown: opened },
    antireflex: { obj: stackPoint(layers.anti.g, 0, H / 2 - 0.4), shown: opened },
    water: { obj: stackPoint(layers.water.g, 0, H / 2 - 0.4), shown: opened },
    ray: { obj: anchor(lensPieces.R, 0, 0, 0), shown: (p) => tracks.ray(p) > 0.4 },
    bounce: { obj: anchor(lensPieces.R, 0, 0, 0), shown: (p) => tracks.ray(p) > 0.8 && tracks.antiLift(p) > 0.5 },
    centreRight: { obj: marks[0], shown: (p) => tracks.measure(p) > 0.5 },
    centreLeft: { obj: marks[1], shown: (p) => tracks.measure(p) > 0.5 },
    pd: { obj: anchor(measure, 0, 0, 0), shown: (p) => tracks.measure(p) > 0.5 },
  };
  const glintOn: Record<string, THREE.Object3D> = { corner, nearScrew: screwAnchor.R, ...Object.fromEntries(Object.entries(points).map(([k, v]) => [k, v.obj])) };
  glints.forEach((g) => model.add(g.s));

  /* ---------------------------------------------------------------- update */
  const root = new THREE.Group();
  root.add(model);
  model.scale.setScalar(MM);
  const view: BurstView = { toCamera: v3(0, 0, 1), right: v3(1, 0, 0), up: v3(0, 1, 0) };
  const burstEnd = at('burst', 1);
  const wp = v3(0, 0, 0);
  const m4 = new THREE.Matrix4();
  const floatAt = lensAt.clone().add(FLOAT);

  const T = {} as Record<TrackName, number>;
  const trackNames = Object.keys(tracks) as TrackName[];
  const clusters = Object.keys(litAt) as Cluster[];
  const hit = v3(0, 0, 0);
  const flat = [0, 0, 0] as const;
  // most meshes never move inside their group: their own matrix is worked out once
  const moving = new Set<THREE.Object3D>([...drops.map((d) => d.m), ...bars.map((b) => b.o)]);
  model.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh || moving.has(o)) return;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });

  const update: AnatomyModel['update'] = (p, time, life, cam) => {
    /* where every piece is */
    for (const k of trackNames) T[k] = tracks[k](p);
    for (const c of clusters) {
      const l = litAt[c](p);
      lit[c].forEach((m) => (m.lit.value = l));
      groups[c].forEach((g) => (g.visible = l > 0.004));
    }
    const swing = p <= burstEnd ? 1 : p > at('close', 0) ? 0.3 : 0.12;
    for (const { obj, home, cluster, f, phase } of pieces) {
      const d = f.delay ?? 0;
      const raw = clamp01((apartAt[cluster](p) - d) / (1 - d));
      const e = burstEase(raw);
      const arc = Math.sin(Math.PI * Math.pow(e, 0.85)) * swing;
      const breathe = life * e;
      obj.position
        .copy(home)
        .addScaledVector(f.to, e)
        .addScaledVector(view.toCamera, arc * (f.near ?? 0) + e * (f.close ?? 0))
        .addScaledVector(view.right, arc * (f.across?.[0] ?? 0))
        .addScaledVector(view.up, arc * (f.across?.[1] ?? 0) + breathe * 0.9 * Math.sin(time * 0.9 + phase));
      const t = f.turn ?? flat;
      obj.rotation.set(t[0] * e + breathe * 0.012 * Math.sin(time * 0.7 + phase * 2), t[1] * e + (f.spins ?? 0) * TAU * e * (p <= burstEnd ? 1 : 0), t[2] * e + breathe * 0.012 * Math.cos(time * 0.8 + phase));
    }

    /* hinge station (left side): knuckle slides in, the screw is turned in, the temple swings on it */
    templeHang.L.position.set(-T.hingeOpen * 7.5, 0, -T.hingeOpen * 8.5);
    templeHang.L.rotation.y = -T.swing * 0.62;
    screws.L.position.y = T.screwOut * 11.5;
    screws.L.rotation.y = T.screwOut * TAU * 5;
    /* tips slide off the metal with the burst and come back with their temple */
    for (const k of ['R', 'L'] as const) {
      const e = burstEase(clamp01((apartAt[k === 'R' ? 'templeR' : 'templeL'](p) - 0.18) / 0.82));
      tips[k].position.copy(tips[k].userData.home).addScaledVector(tips[k].userData.slide, e);
    }
    /* pads click onto their arms */
    padSoft.forEach((s) => s.g.position.copy(s.home).addScaledVector(s.out, T.padOut));

    /* the lens that opens */
    lensR.obj.position.addScaledVector(FLOAT, T.lensOut);
    const g = LAYER_GAP;
    const lens = lensPieces.R;
    lens.rotation.y = mix(lensTurn, 0, T.lensOut);
    layers.hard.g.position.set(0, 0, 0.06 + g[1] * T.open);
    layers.anti.g.position.set(0, T.antiLift * 47, 0.12 + g[2] * T.open);
    layers.water.g.position.set(0, 0, 0.18 + g[3] * T.open);
    const shown = T.open > 0.003;
    const speak = Math.max(T.onBody, T.onHard, T.onAnti, T.onWater);
    const level = (k: number) => mix(1, 0.34 + 0.9 * k, speak);
    layers.hard.g.visible = layers.anti.g.visible = layers.water.g.visible = shown;
    if (shown) {
      const fade = smooth(T.open * 3);
      const set = (l: (typeof layers)['hard'], k: number) => {
        l.mat.u.boost.value = fade * level(k);
        l.edge.u.boost.value = fade * level(k);
      };
      set(layers.hard, T.onHard);
      set(layers.anti, T.onAnti);
      set(layers.water, T.onWater);
    }
    lensMats.R.face.u.boost.value = mix(1, level(T.onBody) * 0.8, T.lensOut); // its reflections must not drown the prescription
    lensMats.R.edge.u.boost.value = mix(1, level(T.onBody), T.lensOut);
    rxMat.opacity = T.onBody * 0.95 + 0.16 * T.open * (1 - T.onBody);
    /* drops bead up, then roll off, the big ones first */
    const wet = T.drops > 0.002 && T.roll < 0.999;
    drops.forEach((d, i) => {
      d.m.visible = wet && shown;
      if (!d.m.visible) return;
      const grow = smooth((T.drops - (i / drops.length) * 0.45) / 0.55);
      const r = clamp01((T.roll - d.delay) / 0.42);
      const y = d.y - 48 * r * r;
      const out = clamp01((-y - H * 0.34) / 7);
      const k = d.r * grow * (1 - out);
      d.m.position.set(d.x + Math.sin(r * 5 + i) * 0.5 * r, y, lensFront(d.x, y));
      d.m.scale.set(k * (1 - 0.14 * Math.min(1, r * 3)), k * (1 + 0.5 * Math.min(1, r * 3)), k);
    });

    /* light */
    const rayOn = T.ray > 0.002;
    rayMesh.in.visible = rayMesh.out.visible = rayMesh.bounce.visible = rayOn;
    if (rayOn) {
      lens.updateWorldMatrix(true, false);
      inv.copy(lens.matrixWorld).invert();
      eye.copy(cam.camera).applyMatrix4(inv);
      const zHit = g[1] * T.open + 0.1 + lensFront(HIT.x, HIT.y);
      hit.set(HIT.x, HIT.y, zHit);
      const back = -LENS.centre - 1.5;
      rayPaths.in[0].copy(hit).addScaledVector(rayDir, -92);
      rayPaths.in[1].copy(hit);
      // straight on to the body, a slight bend inside it, then out behind
      const toBody = (zHit - lensFront(0, 0)) / -rayDir.z;
      rayPaths.out[0].copy(hit);
      rayPaths.out[1].copy(hit).addScaledVector(rayDir, toBody - back * 0.6);
      rayPaths.out[2].copy(rayPaths.out[1]).add(tb.set(-6, -23, -62));
      rayPaths.bounce[0].copy(hit);
      rayPaths.bounce[1].copy(hit).add(tb.set(rayDir.x, rayDir.y, -rayDir.z).normalize().multiplyScalar(62));
      const inFront = clamp01(T.ray / 0.5);
      const behind = clamp01((T.ray - 0.5) / 0.5);
      const bounce = T.antiLift; // 1 = no anti-reflective layer in the light
      rays.in.u.head.value = inFront * 1.05;
      rays.in.u.power.value = 0.85 * smooth(T.ray * 6);
      rays.out.u.head.value = behind * 1.05;
      rays.out.u.tail.value = 0.3;
      rays.out.u.power.value = mix(0.95, 0.42, bounce) * smooth(behind * 8);
      rays.bounce.u.head.value = behind * 1.05;
      rays.bounce.u.tail.value = 0.3;
      rays.bounce.u.power.value = 0.8 * bounce * smooth(behind * 8);
      layRibbon(rayMesh.in, rayPaths.in);
      layRibbon(rayMesh.out, rayPaths.out);
      layRibbon(rayMesh.bounce, rayPaths.bounce);
      hitGlow.position.copy(hit);
      points.ray.obj.position.copy(hit).addScaledVector(rayDir, -46);
      points.bounce.obj.position.lerpVectors(rayPaths.bounce[0], rayPaths.bounce[1], 0.72);
    }
    const hitLevel = rayOn ? smooth((T.ray - 0.46) * 8) * mix(0.18, 0.85, T.antiLift) : 0;
    hitGlow.visible = hitLevel > 0.004;
    hitGlow.material.opacity = hitLevel;
    hitGlow.scale.setScalar(13 + 7 * T.antiLift);

    /* the measuring line */
    const me = T.measure;
    measure.visible = me > 0.003;
    if (measure.visible) {
      bars.forEach(({ o, side }) => (o.scale.x = side * (CX - 3.2) * smooth(me * 1.25)));
      lineMat.opacity = 0.95 * smooth(me * 4);
      const m = smooth((me - 0.35) / 0.65);
      markMat.opacity = 0.95 * m;
      marks.forEach((x) => x.scale.setScalar(mix(1.5, 1, m)));
    }

    /* the closing sweep */
    sweepBand.at.value = mix(-0.85, 0.95, T.sweep);
    sweepBand.on.value = T.sweep > 0 && T.sweep < 1 ? Math.pow(Math.sin(Math.PI * T.sweep), 0.6) * 0.15 : 0;

    /* bang */
    const b = bang(p);
    const f = b > 0 && b < 1 ? smooth(b / 0.09) * Math.pow(1 - smooth((b - 0.05) / 0.62), 1.6) : 0;
    flash.visible = f > 0.004;
    flash.material.opacity = f * 0.75;
    flash.scale.setScalar(90 + 330 * burstEase(b * 1.4));
    flash.position.set(0, 2, -30);
    const gone = smooth((p - at('frame', 0.05)) / (at('frame', 0.6) - at('frame', 0.05)));
    const dk = smooth(b * 6) * (1 - gone);
    dust.visible = dk > 0.004;
    dustMat.opacity = dk;
    dust.scale.setScalar(0.08 + 0.95 * burstEase(b));
    dust.rotation.y = 0.35 * b + life * 0.02 * Math.sin(time * 0.4);

    /* gleams on polished edges */
    glints.forEach((q) => {
      const x = (p - q.at) / q.width;
      const k = Math.abs(x) < 1 ? Math.pow(Math.cos((x * Math.PI) / 2), 2) : 0;
      q.s.visible = k > 0.01;
      if (!q.s.visible) return;
      glintOn[q.on].getWorldPosition(wp); // brings the matrices above it up to date
      wp.applyMatrix4(m4.copy(model.matrixWorld).invert());
      q.s.position.copy(wp);
      q.s.material.opacity = k;
      q.s.material.rotation = 0.3 + x * 0.5;
      q.s.scale.setScalar(cam.mmPerScreen * 0.24 * q.size * (0.6 + 0.4 * k));
    });
  };

  return {
    root,
    places: {
      pair: v3(0, -7, -44),
      bridge: v3(0, 1, -2),
      hinge: v3(-HX, HINGE_Y, HZ),
      nose: v3(0, -5.5, padAt.z + 1),
      lens: floatAt.clone(),
      stack: floatAt.clone(),
      eyes: v3(0, OC_Y, mz),
    },
    update,
    setBurstView(v) {
      view.toCamera.copy(v.toCamera);
      view.right.copy(v.right);
      view.up.copy(v.up);
    },
    points,
    redrawText: rx.draw,
    dispose() {
      disposeTree(root);
      glowTex.dispose();
      glintTex.dispose();
    },
  };
}

export { GOLD };
