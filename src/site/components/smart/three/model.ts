// Procedural smart-glasses model (millimetres internally, scaled to scene units by the root group).
// Fronts are rounded acetate slabs (cap + pill-profile edges, face-form bend) or thin metal wire rims (aviator);
// temples are superellipse sweeps that house the battery and the open-ear speaker. Every feature part
// (camera, LED, mics, speaker, touch pad, battery, display, hinge) registers an anchor, explode movers and
// highlight materials so the stage can animate and project them.
import * as THREE from 'three';
import type { SmartColorway, SmartPart, SmartShape, SmartVariant } from './types';
import { LIGHT, LED_WHITE, createLook, glowSprite, type Look, type SmartFinish } from './materials';
import {
  TAU,
  clamp01,
  easeInOut,
  lensShell,
  makeBend,
  offsetClosed,
  resampleClosed,
  roundedRect,
  sectionPoint,
  signedArea,
  smooth,
  smoothClosed,
  support,
  sweep,
  sweepFrame,
  v2,
  v3,
  disposeTree,
  type Bend,
  type V2,
  finish,
  keyed,
  orientTo,
  slab,
  slabSteps,
  stitchFront,
} from './geometry';

export const MM = 0.01;

export interface ModelOptions {
  variant: SmartVariant;
  colorway: SmartColorway;
  finish?: SmartFinish;
  shape: SmartShape;
  transparentBg: boolean;
}

export interface ModelFrameState {
  exploded: number;
  /** explode distance multiplier (default 1) */
  spread?: number;
  highlight: Record<SmartPart, number>;
  hud: number;
  led: number;
  time: number;
  reduced: boolean;
  /** how dark the lenses are, 0 (clear) to 1; left out: as the model comes */
  tint?: number;
}

export interface PartAnchor {
  /** +z of this object is the outward surface normal */
  anchor: THREE.Object3D;
  /** only visible once pulled out (battery) */
  hidden?: boolean;
}

export interface GlassesModel {
  /** centred, scaled to scene units */
  root: THREE.Group;
  anchors: Partial<Record<SmartPart, PartAnchor>>;
  update(s: ModelFrameState): void;
  /** how dark its lenses are by themselves */
  tint: number;
  dispose(): void;
}

/* ------------------------------------------------------------------ */
/* Shape catalogue                                                     */
/* ------------------------------------------------------------------ */
interface FrontSpec {
  W: number;
  H: number;
  bridge: number;
  /** edge radius of the acetate slab */
  /** in-plane growth of the rounded edge */
  r: number;
  /** rounding of the edge through the depth (≥ r, ≤ depth / 2) */
  rt: number;
  depth: number;
  bend: Bend;
  tilt: number;
  hingeFrac: number;
  apexFrac: number;
  topLift: number;
  /** horizontal / vertical push of the upper-outer corner (endpiece wing), mm */
  wing: [number, number, number];
  /** direction of the corner housing (camera / LED) from the lens centre */
  cornerDir: [number, number];
  rim: (ux: number, uy: number) => number;
}

function frontSpec(shape: SmartShape, variant: SmartVariant): FrontSpec {
  const thick = variant === 'display' ? 1.12 : 1;
  switch (shape) {
    case 'cateye':
      return {
        W: 52,
        H: 38,
        bridge: 19,
        r: 1.3,
        rt: 2.4,
        depth: 6.8 * thick,
        bend: makeBend(6.5),
        tilt: 0.1,
        hingeFrac: 0.66,
        apexFrac: 0.45,
        topLift: -0.6,
        wing: [3.0, 2.8, -0.55],
        cornerDir: [1, 0.62],
        rim: (ux, uy) => {
          const up = smooth((uy + 0.1) / 0.9);
          const dn = smooth((-uy - 0.1) / 0.9);
          let w = 3.9 + up * (0.6 + 1.6 * smooth((ux + 0.2) / 1.2)) - 0.8 * dn;
          w += 1.6 * smooth((ux - 0.3) / 0.6) * smooth((uy + 0.05) / 0.75);
          w -= 0.6 * smooth((-ux - 0.5) / 0.5) * dn;
          return w * thick;
        },
      };
    case 'wrap':
      return {
        W: 57,
        H: 41,
        bridge: 15,
        r: 1.25,
        rt: 2.2,
        depth: 6.2,
        bend: makeBend(24, 0.55),
        tilt: 0.12,
        hingeFrac: 0.56,
        apexFrac: 0.4,
        topLift: 0.4,
        wing: [2.6, 0.4, -0.5],
        cornerDir: [1, 0.4],
        rim: (ux, uy) => {
          const up = smooth((uy + 0.1) / 0.9);
          const dn = smooth((-uy - 0.1) / 0.9);
          let w = 3.9 + 1.9 * up - 1.4 * dn;
          w += 1.2 * smooth((ux - 0.5) / 0.5) * smooth((uy + 0.25) / 0.8);
          return w;
        },
      };
    case 'aviator':
      return {
        W: 54,
        H: 46,
        bridge: 16,
        r: 1,
        rt: 1,
        depth: 2.4,
        bend: makeBend(6),
        tilt: 0.1,
        hingeFrac: 0.6,
        apexFrac: 0.3,
        topLift: 0,
        wing: [0, 0, 0],
        cornerDir: [1, 0.5],
        rim: () => 1.8,
      };
    default:
      return {
        W: 50,
        H: 39,
        bridge: 21,
        r: 1.35,
        rt: 2.7,
        depth: 7.2 * thick,
        bend: makeBend(7.5),
        tilt: 0.1,
        hingeFrac: 0.62,
        apexFrac: 0.5,
        topLift: 0.3,
        wing: [2.4, 0.5, -0.75],
        cornerDir: [1, 0.5],
        rim: (ux, uy) => {
          const up = smooth((uy + 0.1) / 0.9);
          const dn = smooth((-uy - 0.1) / 0.9);
          let w = 4.8 + 1.5 * up - 1.15 * dn;
          w += 0.6 * Math.max(0, ux) * (1 - dn);
          w += 1.4 * smooth((ux - 0.35) / 0.55) * smooth((uy - 0.05) / 0.7);
          w -= 0.7 * smooth((-ux - 0.5) / 0.5) * dn;
          return w * thick;
        },
      };
  }
}

/** Visible lens (aperture) outline of the viewer's right lens; +x = temple side. */
export function lensOutline(shape: SmartShape, W: number, H: number, n = 260): V2[] {
  const raw: V2[] = [];
  const N = 720;
  // per-quadrant superellipse exponents: [top-temporal, top-nasal, bottom-nasal, bottom-temporal]
  const quad = (t: number, e: [number, number, number, number]) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const k = s >= 0 ? (c >= 0 ? e[0] : e[1]) : c >= 0 ? e[3] : e[2];
    return [Math.sign(c) * Math.pow(Math.abs(c), 2 / k), Math.sign(s) * Math.pow(Math.abs(s), 2 / k)] as const;
  };
  for (let i = 0; i < N; i += 1) {
    const t = (i / N) * TAU;
    let x: number;
    let y: number;
    switch (shape) {
      case 'cateye': {
        [x, y] = quad(t, [6, 2.7, 2.3, 2.6]);
        x *= 1 + 0.12 * y;
        // upswept outer corner, lower nasal brow
        y += 0.42 * Math.pow(Math.max(0, x), 3) * Math.max(0, y + 0.2);
        y -= 0.16 * Math.max(0, -x + 0.1) * Math.max(0, y);
        break;
      }
      case 'aviator': {
        [x, y] = quad(t, [3.0, 3.0, 2.0, 2.2]);
        const low = Math.max(0, -y);
        x -= 0.2 * low * low * (0.95 + 0.3 * x); // bowl swings towards the nose
        y -= 0.16 * low * low;
        y += 0.06 * x * Math.max(0, y); // brow rises gently to the temple
        break;
      }
      case 'wrap': {
        [x, y] = quad(t, [4.6, 4.2, 3.0, 3.4]);
        y -= 0.12 * Math.max(0, -y) * (0.5 + 0.5 * x);
        if (x < -0.25 && y < 0) y *= 1 - 0.3 * smooth((-x - 0.25) / 0.75);
        y += 0.05 * x * Math.max(0, y);
        break;
      }
      default: {
        [x, y] = quad(t, [4.6, 3.4, 2.5, 2.9]);
        x *= 1 + 0.1 * y; // wider at the brow
        y += 0.08 * (x + 0.4) * Math.max(0, y); // brow rises to the temple
      }
    }
    raw.push(v2(x, y));
  }
  const minX = Math.min(...raw.map((p) => p.x));
  const maxX = Math.max(...raw.map((p) => p.x));
  const minY = Math.min(...raw.map((p) => p.y));
  const maxY = Math.max(...raw.map((p) => p.y));
  const sx = W / (maxX - minX);
  const sy = H / (maxY - minY);
  const ox = (maxX + minX) / 2;
  const oy = (maxY + minY) / 2;
  const pts = raw.map((p) => v2((p.x - ox) * sx, (p.y - oy) * sy));
  if (signedArea(pts) < 0) pts.reverse();
  return resampleClosed(pts, n);
}

/* ------------------------------------------------------------------ */
/* Small parts                                                         */
/* ------------------------------------------------------------------ */
function cameraModule(look: Look, R: number) {
  const g = new THREE.Group();
  const well = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 1.6, 48), look.recess);
  well.rotation.x = Math.PI / 2;
  well.position.z = -0.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, R * 0.14, 16, 72), look.cameraRing);
  ring.position.z = 0.16;
  const inner = new THREE.Mesh(new THREE.RingGeometry(R * 0.3, R * 0.62, 48), look.cameraInner);
  inner.position.z = 0.24;
  const inner2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.64, R * 0.05, 8, 48), look.cameraInner);
  inner2.position.z = 0.24;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(R * 0.3, 32), look.micHole);
  pupil.position.z = 0.25;
  const domeR = R * 2.2;
  const cap = Math.asin(Math.min(0.99, (R * 0.98) / domeR));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(domeR, 48, 16, 0, TAU, 0, cap), look.cameraGlass);
  dome.rotation.x = Math.PI / 2;
  dome.position.z = 0.2 - domeR * Math.cos(cap);
  dome.renderOrder = 6;
  g.add(well, ring, inner, inner2, pupil, dome);
  return g;
}

function ledModule(look: Look, R: number) {
  const g = new THREE.Group();
  const well = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.05, 1.2, 32), look.recess);
  well.rotation.x = Math.PI / 2;
  well.position.z = -0.45;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, R * 0.16, 12, 48), look.hardware);
  ring.position.z = 0.1;
  const domeR = R * 1.6;
  const cap = Math.asin(Math.min(0.99, (R * 0.95) / domeR));
  const diffuser = new THREE.Mesh(new THREE.SphereGeometry(domeR, 32, 10, 0, TAU, 0, cap), look.ledDiffuser);
  diffuser.rotation.x = Math.PI / 2;
  diffuser.position.z = 0.18 - domeR * Math.cos(cap);
  g.add(well, ring, diffuser);
  return g;
}

function rivet(look: Look, r = 0.85) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 8, 0, TAU, 0, Math.PI / 2), look.hardware);
  m.rotation.x = Math.PI / 2;
  m.scale.set(1, 0.45, 1);
  g.add(m);
  return g;
}

function micHole(look: Look) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 8, 24), look.micRing);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), look.micHole);
  hole.position.z = 0.02;
  g.add(ring, hole);
  return g;
}

/* ------------------------------------------------------------------ */
/* Temple                                                              */
/* ------------------------------------------------------------------ */
interface TempleDims {
  w: [number, number][];
  h: [number, number][];
  path: THREE.Vector3[];
  rubberTip: boolean;
}

function templeDims(variant: SmartVariant, shape: SmartShape, start: THREE.Vector3): TempleDims {
  const k = variant === 'display' ? 1.1 : shape === 'aviator' ? 0.9 : 1;
  const sport = shape === 'wrap';
  const rel = (x: number, y: number, z: number) => start.clone().add(v3(x, y, z));
  const path = sport
    ? [rel(0, 0, 0), rel(1.2, -0.4, -26), rel(1.8, -2.2, -66), rel(0.6, -5.5, -100), rel(-1.5, -12, -118), rel(-3.5, -24, -132), rel(-4.6, -31, -138)]
    : [rel(0, 0, 0), rel(1.6, -0.3, -26), rel(3.4, -1.4, -66), rel(3.6, -3.4, -101), rel(2.4, -9, -119), rel(0.6, -21, -133), rel(-0.6, -29, -140)];
  return {
    path,
    rubberTip: sport,
    w: sport
      ? [
          [0, 6.2],
          [0.1, 6.0],
          [0.55, 5.0],
          [0.75, 4.6],
          [1, 4.2],
        ]
      : [
          [0, 6.6 * k],
          [0.1, 6.4 * k],
          [0.58, 5.6 * k],
          [0.74, 4.8 * k],
          [1, 4.1 * k],
        ],
    h: sport
      ? [
          [0, 13.4],
          [0.1, 12.6],
          [0.5, 9.4],
          [0.72, 7.4],
          [1, 6.2],
        ]
      : [
          [0, 12.6 * k],
          [0.12, 12.0 * k],
          [0.52, 9.6 * k],
          [0.68, 8.0 * k],
          [0.8, 6.4 * k],
          [1, 5.5 * k],
        ],
  };
}

interface Built {
  look: Look;
  movers: { obj: THREE.Object3D; base: THREE.Vector3; offset: THREE.Vector3; delay: number }[];
  anchors: Partial<Record<SmartPart, PartAnchor>>;
  emissive: { part: SmartPart; mat: THREE.MeshStandardMaterial; color: THREE.Color; k: number }[];
  glows: { part: SmartPart; sprite: THREE.Sprite; max: number; pulse: boolean }[];
  ghosts: { part: SmartPart; mat: THREE.MeshBasicMaterial }[];
  rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[];
}

function addMover(b: Built, obj: THREE.Object3D, offset: THREE.Vector3, delay: number) {
  b.movers.push({ obj, base: obj.position.clone(), offset, delay });
}

function addAnchor(b: Built, part: SmartPart, parent: THREE.Object3D, pos: THREE.Vector3, normal: THREE.Vector3, hidden = false) {
  const a = new THREE.Object3D();
  a.position.copy(pos);
  orientTo(a, normal);
  parent.add(a);
  b.anchors[part] = { anchor: a, hidden };
  return a;
}

function addGlow(b: Built, part: SmartPart, parent: THREE.Object3D, pos: THREE.Vector3, color: THREE.Color, size: number, max = 0.9, pulse = true) {
  const s = glowSprite(b.look.glow, color, size);
  s.position.copy(pos);
  parent.add(s);
  b.glows.push({ part, sprite: s, max, pulse });
  return s;
}

/** Ghost (x-ray) copy that shows a hidden part through the temple while it is highlighted. */
function ghostOf(b: Built, part: SmartPart, mesh: THREE.Mesh) {
  const mat = new THREE.MeshBasicMaterial({ color: LIGHT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false });
  const g = new THREE.Mesh(mesh.geometry, mat);
  g.renderOrder = 30;
  mesh.add(g);
  b.ghosts.push({ part, mat });
}

/** Surface point + outward normal on a temple sweep at (u, angle). */
function templeSurface(curve: THREE.Curve<THREE.Vector3>, wFn: (u: number) => number, hFn: (u: number) => number, e: number, u: number, a: number, lift = 0.05) {
  const f = sweepFrame(curve, u, new THREE.Vector3(0, 1, 0));
  const hw = wFn(u) / 2;
  const hh = hFn(u) / 2;
  const [x, y] = sectionPoint(a, hw, hh, e);
  const gx = (e / hw) * Math.pow(Math.abs(x / hw), e - 1) * Math.sign(x);
  const gy = (e / hh) * Math.pow(Math.abs(y / hh), e - 1) * Math.sign(y);
  const n2 = v2(gx, gy).normalize();
  const normal = f.s.clone().multiplyScalar(n2.x).addScaledVector(f.b, n2.y).normalize();
  const p = f.p.clone().addScaledVector(f.s, x).addScaledVector(f.b, y).addScaledVector(normal, lift);
  return { p, normal, tangent: f.t };
}

function buildTemple(b: Built, variant: SmartVariant, shape: SmartShape, start: THREE.Vector3, opts: { right: boolean }) {
  const { look } = b;
  const g = new THREE.Group();
  const dims = templeDims(variant, shape, start);
  const curve = new THREE.CatmullRomCurve3(dims.path, false, 'centripetal');
  const wFn = keyed(dims.w);
  const hFn = keyed(dims.h);
  const E = 3.2;
  const up = new THREE.Vector3(0, 1, 0);
  const body = new THREE.Mesh(sweep({ curve, rings: 180, sides: 56, width: wFn, height: hFn, exponent: E, capStart: 5, capEnd: 8, up, uvScale: look.uvScale }), look.acetate);
  g.add(body);

  if (dims.rubberTip) {
    const tip = new THREE.Mesh(sweep({ curve, rings: 50, sides: 56, width: wFn, height: hFn, exponent: E, u0: 0.74, u1: 1, capEnd: 8, inflate: 0.35, up }), look.rubber);
    g.add(tip);
  }

  // speaker grille (lower outer face near the ear)
  const gu0 = 0.57;
  const gu1 = 0.69;
  const grille = new THREE.Mesh(sweep({ curve, rings: 24, sides: 18, width: wFn, height: hFn, exponent: E, u0: gu0, u1: gu1, a0: -1.8, a1: -0.18, inflate: 0.06, up }), look.grille);
  g.add(grille);
  const gs = templeSurface(curve, wFn, hFn, E, (gu0 + gu1) / 2, -0.9, 0.5);

  // speaker driver (comes out in the exploded view)
  const driverGroup = new THREE.Group();
  const driver = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 1.6, 40), look.driver);
  const cone = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.35, 10, 40), look.hardware);
  cone.rotation.x = Math.PI / 2;
  cone.position.y = -0.85;
  const coneMid = new THREE.Mesh(new THREE.CircleGeometry(2.1, 32), look.grille);
  coneMid.rotation.x = Math.PI / 2;
  coneMid.position.y = -0.82;
  driverGroup.add(driver, cone, coneMid);
  const ds = templeSurface(curve, wFn, hFn, E, (gu0 + gu1) / 2, -Math.PI / 2, -1.6);
  driverGroup.position.copy(ds.p);
  driverGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), ds.normal);
  g.add(driverGroup);
  ghostOf(b, 'speaker', driver);
  addMover(b, driverGroup, v3(6, -13, 0), 0.32);

  // battery pill inside the temple
  const bu = 0.38;
  const bf = sweepFrame(curve, bu, up);
  const battery = new THREE.Group();
  const cellLen = 28;
  const cell = new THREE.Mesh(new THREE.CapsuleGeometry(2.05, cellLen, 10, 32), look.battery);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.12, 2.4, 32, 1, true), look.batteryBand);
  band.position.y = cellLen * 0.28;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.6, 24), look.hardware);
  cap.position.y = cellLen / 2 + 2.05;
  battery.add(cell, band, cap);
  battery.position.copy(bf.p).addScaledVector(bf.b, -0.6);
  battery.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bf.t.clone().negate());
  g.add(battery);
  ghostOf(b, 'battery', cell);
  addMover(b, battery, v3(11, -17, 0), 0.26);

  // mic pin-holes on the top face near the hinge
  for (const u of [0.05, 0.085]) {
    const s = templeSurface(curve, wFn, hFn, E, u, Math.PI / 2, 0.04);
    const m = micHole(look);
    m.position.copy(s.p);
    orientTo(m, s.normal);
    g.add(m);
    if (opts.right) addGlow(b, 'mics', g, s.p.clone().addScaledVector(s.normal, 0.6), LIGHT, 7, 0.8);
  }

  // polished rivets on the outer face
  for (const u of [0.035, 0.065]) {
    const s = templeSurface(curve, wFn, hFn, E, u, 0.02, -0.15);
    const rv = rivet(look, 0.8);
    rv.position.copy(s.p);
    orientTo(rv, s.normal);
    g.add(rv);
  }

  let touchMesh: THREE.Mesh | null = null;
  if (opts.right) {
    touchMesh = new THREE.Mesh(sweep({ curve, rings: 60, sides: 28, width: wFn, height: hFn, exponent: E, u0: 0.1, u1: 0.42, a0: -0.92, a1: 0.98, inflate: 0.07, up, uvScale: look.uvScale }), look.touch);
    g.add(touchMesh);
    addMover(b, touchMesh, v3(7, 0, 0), 0.24);
    const ts = templeSurface(curve, wFn, hFn, E, 0.26, 0.05, 0.4);
    addAnchor(b, 'touch', touchMesh, ts.p, ts.normal);
    addGlow(b, 'touch', touchMesh, ts.p.clone().addScaledVector(ts.normal, 1.5), LIGHT, 30, 0.55);

    addAnchor(b, 'speaker', g, gs.p, gs.normal);
    addAnchor(b, 'battery', battery, v3(0, 0, 0), v3(0, 0, 1).applyQuaternion(battery.quaternion.clone().invert()), true);
    const ms = templeSurface(curve, wFn, hFn, E, 0.068, Math.PI / 2, 0.3);
    if (shape === 'aviator' || shape === 'wrap') addAnchor(b, 'mics', g, ms.p, ms.normal);
    addGlow(b, 'battery', battery, v3(0, 0, 0), LIGHT, 34, 0.5);
  }
  addGlow(b, 'speaker', g, gs.p.clone().addScaledVector(gs.normal, 1.5), LIGHT, 22, 0.7);

  // sound-wave rings below the grille
  for (let i = 0; i < 3; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: LIGHT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), mat);
    mesh.position.copy(gs.p).addScaledVector(gs.normal, 1.2);
    orientTo(mesh, gs.normal);
    mesh.renderOrder = 21;
    g.add(mesh);
    b.rings.push({ mesh, mat, phase: i / 3 });
  }
  return { group: g, curve, wFn, hFn };
}

function hingeGroup(look: Look, at: THREE.Vector3, templeW: number) {
  const g = new THREE.Group();
  const xi = at.x - templeW / 2 - 1.15;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.4, 32), look.hinge);
  barrel.position.set(xi, at.y, at.z + 0.6);
  const knuckleGap = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.35, 32), look.recess);
  knuckleGap.position.set(xi, at.y + 1.2, at.z + 0.6);
  const knuckleGap2 = knuckleGap.clone();
  knuckleGap2.position.y = at.y - 1.2;
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 24), look.hinge);
  screw.position.set(xi, at.y + 3.95, at.z + 0.6);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.25), look.recess);
  slot.position.set(xi, at.y + 4.2, at.z + 0.6);
  const leafT = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.4, 8), look.hinge);
  leafT.position.set(at.x - templeW / 2 - 0.3, at.y, at.z - 3.2);
  const leafF = new THREE.Mesh(new THREE.BoxGeometry(5, 5.4, 0.6), look.hinge);
  leafF.position.set(xi + 2.4, at.y, at.z + 1.4);
  g.add(barrel, knuckleGap, knuckleGap2, screw, slot, leafT, leafF);
  return { group: g, top: v3(xi, at.y + 4.3, at.z + 0.6) };
}

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */
/** Builds the whole model at once. */
export function createGlassesModel(o: ModelOptions): GlassesModel {
  return finish(buildGlassesModel(o));
}

/**
 * The same build, one part per step (front, lenses, display, camera, bridge, each temple, then centring): a caller
 * with time to spare can spread it over several idle periods instead of blocking the page for all of it at once.
 */
export function* buildGlassesModel(o: ModelOptions): Generator<void, GlassesModel, void> {
  const look = createLook(o.colorway, o.variant, o.transparentBg, o.finish);
  const ownTint = look.lensTint.opacity;
  const b: Built = { look, movers: [], anchors: {}, emissive: [], glows: [], ghosts: [], rings: [] };
  yield;
  const spec = frontSpec(o.shape, o.variant);
  const metalFront = o.shape === 'aviator';
  const hasCamera = o.variant !== 'audio';
  const hasDisplay = o.variant === 'display';
  const centreCamera = o.variant === 'sport' || o.shape === 'wrap';

  const model = new THREE.Group(); // millimetres
  const frontPivot = new THREE.Group();
  const front = new THREE.Group();
  frontPivot.add(front);
  model.add(frontPivot);

  const A = lensOutline(o.shape, spec.W, spec.H); // aperture, right lens local
  const cx = (spec.W + spec.bridge) / 2;
  const bend = spec.bend;
  const lensSag = (dx: number, dy: number) => -(dx * dx + dy * dy) / (2 * 88);
  const glassC = offsetClosed(A, () => (metalFront ? 0.5 : 1.0));

  let hingeY = spec.hingeFrac * (spec.H / 2);
  let hingeX = 0;
  let hingeZ = 0;
  let cornerR = v3(0, 0, 0);
  let cornerN = v3(0, 0, 1);
  let cornerRadius = 2.6;
  let bridgeMic = v3(0, 0, 0);
  let lensZ0 = -spec.depth / 2;

  if (!metalFront) {
    // ---------------------------------------------------------------- acetate front
    const hole = offsetClosed(A, () => spec.r);
    const wingW = (p: V2) => smooth(((p.x / spec.W) * 2 - 0.2) / 0.7) * smooth(((p.y / spec.H) * 2 - spec.wing[2]) / (0.9 - spec.wing[2]));
    const O = smoothClosed(
      offsetClosed(A, (p) => Math.max(spec.r + 0.6, spec.rim((p.x / spec.W) * 2, (p.y / spec.H) * 2) - spec.r)).map((q, i) =>
        q.clone().add(v2(spec.wing[0] * wingW(A[i]), spec.wing[1] * wingW(A[i]))),
      ),
      8,
    ).map((p) => v2(p.x + cx, p.y));
    const outline = stitchFront(O, cx, spec);
    const holeR = hole.map((p) => v2(p.x + cx, p.y));
    const holeL = holeR.map((p) => v2(-p.x, p.y)).reverse();
    yield;
    const frontGeo = yield* slabSteps(outline, [holeR, holeL], spec.depth, spec.r, spec.rt, bend, look.uvScale);
    const frontMesh = new THREE.Mesh(frontGeo, look.acetate);
    front.add(frontMesh);

    // hinge on the outer edge
    const near = outline.filter((p) => p.x > 0 && Math.abs(p.y - hingeY) < 3);
    const outerX = Math.max(...near.map((p) => p.x)) + spec.r;
    const tw = templeDims(o.variant, o.shape, v3(0, 0, 0)).w[0][1];
    hingeX = outerX - tw / 2 - 0.5;
    hingeZ = bend.z(hingeX) - spec.depth - 0.2;

    // corner housing (camera / LED): middle of the rim towards the outer-top corner
    const dir = v2(spec.cornerDir[0], spec.cornerDir[1]).normalize();
    const ia = support(A, dir);
    const io = support(O, dir, (p) => p.x > cx);
    const pa = v2(A[ia].x + cx, A[ia].y);
    const po = O[io].clone().addScaledVector(dir, spec.r);
    const mid = pa.clone().lerp(po, 0.52);
    cornerRadius = Math.min(3.1, pa.distanceTo(po) * 0.3);
    cornerR = v3(mid.x, mid.y, bend.z(mid.x) + 0.02);
    cornerN = v3(-bend.dz(mid.x), 0, 1).normalize();

    // bridge mic: front face, just under the top edge
    const topAt0 = outline.filter((p) => Math.abs(p.x) < 1.2).reduce((m, p) => Math.max(m, p.y), -Infinity);
    bridgeMic = v3(0, topAt0 - 3.2, 0.03);
    lensZ0 = -spec.depth * 0.5;

    if (!hasCamera) {
      // classic front rivets on both corners
      for (const side of [-1, 1]) {
        for (const k of [-1, 1]) {
          const p = v3(side * (cornerR.x + k * 1.6), cornerR.y + k * 0.4, bend.z(cornerR.x));
          const rv = rivet(look, 0.95);
          rv.position.copy(p);
          orientTo(rv, v3(side * Math.abs(cornerN.x), 0, cornerN.z));
          front.add(rv);
        }
      }
    }
  } else {
    // ---------------------------------------------------------------- metal aviator front
    const rimLine = offsetClosed(A, () => 1.0);
    const zRim = -1.2;
    for (const side of [-1, 1]) {
      const pts = rimLine.filter((_, i) => i % 3 === 0).map((p) => {
        const x = side * (p.x + cx);
        return v3(x, p.y, zRim + bend.z(x));
      });
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
      const wire = new THREE.Mesh(
        sweep({ curve, rings: 320, sides: 20, width: () => 2.1, height: () => 2.5, exponent: 2.2, closed: true, up: new THREE.Vector3(0, 0, 1) }),
        look.wire,
      );
      front.add(wire);
    }
    const P = rimLine[support(rimLine, v2(-0.4, 1).normalize(), (p) => p.x < 0)];
    const Q = rimLine[support(rimLine, v2(-1, 0.3).normalize(), (p) => p.x < 0)];
    const topBar = (y0: number, lift: number, x0: number) =>
      new THREE.CatmullRomCurve3([v3(-x0, y0, zRim + bend.z(x0)), v3(0, y0 + lift, zRim + 0.6), v3(x0, y0, zRim + bend.z(x0))], false, 'centripetal');
    const browCurve = topBar(P.y + 0.6, 1.0, P.x + cx + 0.4);
    front.add(new THREE.Mesh(sweep({ curve: browCurve, rings: 80, sides: 16, width: () => 2.2, height: () => 2.2, exponent: 2, capStart: 3, capEnd: 3, up: new THREE.Vector3(0, 0, 1) }), look.wire));
    const lowCurve = new THREE.CatmullRomCurve3(
      [v3(-(Q.x + cx) - 0.3, Q.y, zRim + bend.z(Q.x + cx)), v3(-4, Q.y + 4.2, zRim - 1.2), v3(4, Q.y + 4.2, zRim - 1.2), v3(Q.x + cx + 0.3, Q.y, zRim + bend.z(Q.x + cx))],
      false,
      'centripetal',
    );
    front.add(new THREE.Mesh(sweep({ curve: lowCurve, rings: 80, sides: 16, width: () => 2.0, height: () => 2.0, exponent: 2, capStart: 3, capEnd: 3, up: new THREE.Vector3(0, 0, 1) }), look.wire));

    // nose pads on short arms
    for (const side of [-1, 1]) {
      const ax = side * (Q.x + cx + 1.5);
      const arm = new THREE.CatmullRomCurve3([v3(ax, Q.y + 1, zRim - 0.8), v3(ax + side * 0.6, Q.y - 5, zRim - 4.5), v3(ax + side * 1.2, Q.y - 8.5, zRim - 6.5)], false, 'centripetal');
      front.add(new THREE.Mesh(sweep({ curve: arm, rings: 30, sides: 10, width: () => 0.9, height: () => 0.9, capEnd: 2, up: new THREE.Vector3(1, 0, 0) }), look.wire));
      const pad = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), look.pad);
      pad.scale.set(2.2, 5, 1.2);
      pad.position.set(ax + side * 2.2, Q.y - 10, zRim - 7.2);
      pad.rotation.set(0.2, side * 0.5, side * -0.15);
      front.add(pad);
    }

    // smart endpiece housings at the outer-top corners (camera / LED live here)
    const E = rimLine[support(rimLine, v2(1, 0.5).normalize())];
    const bw = 10;
    const bh = 8.8;
    const housingDepth = 7.4;
    const block = roundedRect(bw, bh, 3.6, 10);
    const ex = E.x + cx + 3.2;
    const ey = E.y - 1.2;
    for (const side of [-1, 1]) {
      const geo = slab(block, [], housingDepth, 1.4, 2.2, null, look.uvScale);
      const m = new THREE.Mesh(geo, look.acetate);
      m.position.set(side * ex, ey, zRim + bend.z(ex) + 2.2);
      m.rotation.y = side * Math.atan(bend.dz(ex));
      front.add(m);
    }
    hingeY = ey;
    const tw = templeDims(o.variant, o.shape, v3(0, 0, 0)).w[0][1];
    hingeX = ex + bw / 2 - tw / 2 - 0.4;
    hingeZ = zRim + bend.z(ex) + 2.2 - housingDepth - 0.2;
    cornerR = v3(ex - 0.6, ey + 0.2, zRim + bend.z(ex) + 2.22);
    cornerN = v3(-Math.sin(Math.atan(bend.dz(ex))), 0, Math.cos(Math.atan(bend.dz(ex))));
    cornerRadius = 2.6;
    const browMid = browCurve.getPointAt(0.5);
    bridgeMic = v3(0, browMid.y, browMid.z + 1.15);
    lensZ0 = zRim;
  }

  yield;
  // ------------------------------------------------------------------ lenses
  const sagEdge = glassC.reduce((acc, p) => acc + lensSag(p.x, p.y), 0) / glassC.length;
  const lensSurface = (sideX: number) => (x: number, y: number) => lensZ0 + bend.z(x) + lensSag(x - sideX, y) - sagEdge * 0.85;
  const lensNormal = (sideX: number) => (x: number, y: number) => v3(-(bend.dz(x) - (x - sideX) / 88), y / 88, 1).normalize();
  for (const side of [-1, 1]) {
    const lx = side * cx;
    const contour = glassC.map((p) => v2(side * p.x + lx, p.y));
    if (side < 0) contour.reverse();
    const lens = new THREE.Group();
    const tint = new THREE.Mesh(lensShell(contour, 16, lensSurface(lx), lensNormal(lx)), look.lensTint);
    tint.renderOrder = 4;
    const gloss = new THREE.Mesh(tint.geometry.clone(), look.lensGloss);
    gloss.renderOrder = 5;
    gloss.position.z = 0.06;
    lens.add(tint, gloss);
    front.add(lens);
    addMover(b, lens, v3(0, 0, 9), 0.08);
  }

  yield;
  // ------------------------------------------------------------------ display (right lens)
  if (hasDisplay) {
    const dg = new THREE.Group();
    const dc = v2(cx + 3, -4.5);
    const rect = roundedRect(17, 11.5, 2.4, 6).map((p) => v2(p.x + dc.x, p.y + dc.y));
    const surf = lensSurface(cx);
    const nrm = lensNormal(cx);
    const glass = new THREE.Mesh(lensShell(rect, 6, (x, y) => surf(x, y) - 0.5, nrm), look.displayGlass);
    glass.renderOrder = 7;
    const hudFront = new THREE.Mesh(lensShell(rect, 6, (x, y) => surf(x, y) - 0.35, nrm), look.hud);
    hudFront.renderOrder = 8;
    // back face: reversed winding + mirrored u so it also reads correctly from the wearer's side
    const backGeo = lensShell(rect, 6, (x, y) => surf(x, y) - 0.45, (x, y) => nrm(x, y).negate());
    const idx = backGeo.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
    const uv = backGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i += 1) uv.setX(i, 1 - uv.getX(i));
    const hudBack = new THREE.Mesh(backGeo, look.hud);
    hudBack.renderOrder = 8;
    dg.add(glass, hudFront, hudBack);
    front.add(dg);
    addMover(b, dg, v3(0, 0, 21), 0.12);
    const dp = v3(dc.x, dc.y, surf(dc.x, dc.y));
    addAnchor(b, 'display', dg, dp, nrm(dc.x, dc.y));
    addGlow(b, 'display', dg, dp.clone().add(v3(0, 0, 1)), LIGHT, 40, 0.45);
    b.emissive.push({ part: 'display', mat: look.displayGlass, color: LIGHT, k: 0.03 });
  }

  yield;
  // ------------------------------------------------------------------ camera + LED
  if (hasCamera) {
    const camPos = centreCamera ? v3(0, bridgeMic.y - 4.2, (metalFront ? bridgeMic.z : 0) + 0.02) : v3(-cornerR.x, cornerR.y, cornerR.z);
    const camN = centreCamera ? v3(0, 0, 1) : v3(-cornerN.x, cornerN.y, cornerN.z);
    const cam = cameraModule(look, centreCamera ? 2.5 : cornerRadius);
    cam.position.copy(camPos);
    orientTo(cam, camN);
    front.add(cam);
    addMover(b, cam, camN.clone().multiplyScalar(19).add(v3(centreCamera ? 0 : -2, 2.5, 0)), 0);
    addAnchor(b, 'camera', cam, v3(0, 0, 0.6), v3(0, 0, 1));
    addGlow(b, 'camera', cam, v3(0, 0, 1.2), LIGHT, 26, 0.75);
    b.emissive.push({ part: 'camera', mat: look.cameraRing, color: LIGHT, k: 1.6 }, { part: 'camera', mat: look.cameraInner, color: LIGHT, k: 0.7 });

    const led = ledModule(look, centreCamera ? 1.05 : Math.min(1.25, cornerRadius * 0.48));
    led.position.copy(centreCamera ? v3(cornerR.x, cornerR.y, cornerR.z) : cornerR);
    orientTo(led, cornerN);
    front.add(led);
    addMover(b, led, cornerN.clone().multiplyScalar(14).add(v3(2, 2, 0)), 0.05);
    addAnchor(b, 'led', led, v3(0, 0, 0.4), v3(0, 0, 1));
    addGlow(b, 'led', led, v3(0, 0, 1.0), LED_WHITE, 15, 1);
  }

  yield;
  // ------------------------------------------------------------------ bridge mic
  {
    const m = micHole(look);
    const mp = centreCamera && hasCamera ? bridgeMic.clone().add(v3(0, 1.4, 0)) : bridgeMic;
    m.position.copy(mp);
    front.add(m);
    if (!b.anchors.mics) addAnchor(b, 'mics', front, mp, v3(0, 0, 1));
    addGlow(b, 'mics', front, mp.clone().add(v3(0, 0, 0.6)), LIGHT, 9, 0.9);
  }
  b.emissive.push({ part: 'mics', mat: look.micRing, color: LIGHT, k: 2.4 });

  yield;
  // ------------------------------------------------------------------ temples + hinges
  const start = v3(hingeX, hingeY, hingeZ);
  const tw = templeDims(o.variant, o.shape, start).w[0][1];
  for (const side of [1, -1]) {
    const t = buildTemple(b, o.variant, o.shape, start, { right: side > 0 });
    t.group.scale.x = side;
    model.add(t.group);
    addMover(b, t.group, v3(side * 24, 0, -12), 0.16);
    const h = hingeGroup(look, start, tw);
    h.group.scale.x = side;
    model.add(h.group);
    addMover(b, h.group, v3(side * 12, 0, -5), 0.2);
    yield;
    if (side > 0) {
      addAnchor(b, 'hinge', h.group, h.top, v3(0.35, 1, -0.2));
      addGlow(b, 'hinge', h.group, h.top.clone().add(v3(1.2, 0.6, 1.5)), LIGHT, 26, 1);
    }
  }
  b.emissive.push(
    { part: 'speaker', mat: look.grille, color: LIGHT, k: 1.6 },
    { part: 'speaker', mat: look.driver, color: LIGHT, k: 0.4 },
    { part: 'touch', mat: look.touch, color: LIGHT, k: 1.4 },
    { part: 'battery', mat: look.batteryBand, color: LIGHT, k: 2.2 },
    { part: 'battery', mat: look.battery, color: LIGHT, k: 0.12 },
    { part: 'hinge', mat: look.hinge, color: LIGHT, k: 0.9 },
  );

  // pantoscopic tilt of the front around the hinge axis
  frontPivot.position.set(0, hingeY, hingeZ);
  front.position.set(0, -hingeY, -hingeZ);
  frontPivot.rotation.x = spec.tilt;

  yield;
  // ------------------------------------------------------------------ centre + scale
  const root = new THREE.Group();
  model.scale.setScalar(MM);
  root.add(model);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || (mesh.material as THREE.Material).depthTest === false) return;
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
  });
  const centre = box.getCenter(new THREE.Vector3());
  model.position.sub(centre);

  const hl = (s: ModelFrameState, p: SmartPart) => s.highlight[p] ?? 0;
  const tmp = new THREE.Color();
  const swipe = look.touch.emissiveMap;

  return {
    root,
    anchors: b.anchors,
    tint: ownTint,
    update(s) {
      look.lensTint.opacity = s.tint ?? ownTint;
      const e = clamp01(s.exploded);
      const spread = s.spread ?? 1;
      for (const m of b.movers) {
        const t = easeInOut((e - m.delay) / (1 - 0.32));
        m.obj.position.copy(m.base).addScaledVector(m.offset, t * spread);
      }
      const wave = s.reduced ? 1 : 0.82 + 0.18 * Math.sin(s.time * 3.2);
      for (const em of b.emissive) {
        let k = hl(s, em.part) * em.k;
        if (em.part === 'display') k = em.k * (0.25 * s.hud + hl(s, 'display'));
        em.mat.emissive.copy(tmp.copy(em.color).multiplyScalar(k * wave));
      }
      // LED: capture light (white) — explicit level or highlight
      const ledLevel = Math.max(s.led, hl(s, 'led'));
      look.ledDiffuser.emissive.copy(LED_WHITE).multiplyScalar(ledLevel * 3.2);
      look.hud.opacity = clamp01(s.hud) * (0.92 + 0.08 * wave);
      // taken out of the lens, the screen has a dark pane of its own to be read on
      look.displayGlass.opacity = 0.16 + 0.76 * hl(s, 'display') * e;
      for (const g of b.glows) {
        const level = g.part === 'led' ? ledLevel : g.part === 'display' ? Math.max(hl(s, 'display'), s.hud * 0.5) : hl(s, g.part);
        (g.sprite.material as THREE.SpriteMaterial).opacity = level * g.max * (g.pulse ? wave : 1);
        g.sprite.visible = level > 0.002;
      }
      for (const gh of b.ghosts) gh.mat.opacity = hl(s, gh.part) * 0.4 * (1 - smooth(e * 2.2));
      const sp = hl(s, 'speaker');
      for (const r of b.rings) {
        const ph = s.reduced ? 0.35 + r.phase * 0.5 : (s.time * 0.55 + r.phase) % 1;
        r.mesh.scale.setScalar(3 + ph * 11);
        r.mat.opacity = sp * (1 - ph) * 0.55;
        r.mesh.visible = sp > 0.002;
      }
      if (swipe) swipe.offset.x = s.reduced ? 0 : -((s.time * 0.45) % 1);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
