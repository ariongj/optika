import * as THREE from 'three';

type Section = [distance: number, width: number, height: number];

/** Sweep rounded, flattened sections along the centreline. Distances are fractions
 * of arc length, so the sleeve and the metal core meet even around the ear bend. */
function blade(path: THREE.CatmullRomCurve3, sections: Section[]) {
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const sides = 16;
  const up = new THREE.Vector3(0, 1, 0);
  const bevel = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
  for (const [t, width, height] of sections) {
    const centre = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    const across = tangent.clone().cross(up).normalize();
    const vertical = across.clone().cross(tangent);
    const base = positions.length / 3;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const x = bevel(Math.cos(a));
      const y = bevel(Math.sin(a));
      const p = centre.clone().addScaledVector(across, x * width / 2).addScaledVector(vertical, y * height / 2);
      positions.push(p.x, p.y, p.z);
      uv.push(t, (y + 1) / 2);
      if (base) {
        const i = base + j;
        const next = base + (j + 1) % sides;
        indices.push(i - sides, i, next, i - sides, next, next - sides);
      }
    }
  }
  const end = positions.length / 3 - sides;
  for (let j = 1; j < sides - 1; j++) {
    indices.push(0, j, j + 1, end, end + j + 1, end + j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const ear = sections.findIndex(([t]) => t >= 0.7);
  if (ear > 1) geometry.userData.earStart = (ear - 1) * sides * 6;
  geometry.computeVertexNormals();
  return geometry;
}

/** A single turned surface: three interlocking knuckles, top recess and screw. */
function hinge(radius: number, height: number) {
  const section = [
    [0, -1], [0.9, -1], [1, -0.94],
    [1, -0.37], [0.87, -0.34], [1, -0.31],
    [1, 0.31], [0.87, 0.34], [1, 0.37],
    [1, 0.94], [0.9, 1], [0.7, 1], [0.68, 0.94],
    [0.62, 0.94], [0.62, 1], [0.5, 1.04], [0, 1.04],
  ];
  return new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r * radius, y * height / 2)), 16);
}

/** Millimetres, with the pivot at the back of the endpiece. The arm bows
 * out for clearance, then sweeps inwards and down behind the ear. */
export function addTemple(
  root: THREE.Group,
  side: number,
  anchor: THREE.Vector3,
  length: number,
  arm: 'wire' | 'medium' | 'wide',
  body: THREE.Material,
  metal: THREE.Material,
  pins: 'none' | 'almond' | 'dash' | 'pair' | 'stud' = 'none',
): void {
  const group = new THREE.Group();
  group.name = side < 0 ? 'temple-left' : 'temple-right';
  group.position.copy(anchor);
  root.add(group);
  const wire = arm === 'wire';
  const wide = arm === 'wide';
  const pivot = new THREE.Mesh(hinge(wire ? 1.16 : 1.45, wire ? 3.8 : 5.6), metal);
  group.add(pivot);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.2 * side, 0, -0.08 * length),
    new THREE.Vector3(2.4 * side, -1, -0.39 * length),
    new THREE.Vector3(1.2 * side, -2.5, -0.63 * length),
    new THREE.Vector3(0, -4.4, -0.70 * length),
    new THREE.Vector3(-1.8 * side, -10.5, -0.77 * length),
    new THREE.Vector3(-7 * side, -24, -0.94 * length),
  ]);
  const tip: Section[] = [
    [0.65, 3.2, 3.7], [0.68, 3.2, 3.75], [0.71, 3.2, 3.8],
    [0.74, 3.2, 3.8], [0.77, 3.15, 3.85], [0.80, 3.1, 4.1],
    [0.85, 3, 4.7], [0.90, 2.9, 6], [0.94, 2.8, 6.8],
    [0.966, 2.7, 7], [0.98, 2.5, 6.7], [0.99, 2.1, 5.5],
    [0.996, 1.45, 3.8], [1, 0.45, 1.3],
  ];
  if (wire) {
    const core = blade(path, [
      [0.004, 1.6, 2.8], [0.035, 1.6, 2.6], [0.17, 1.4, 1.8],
      [0.32, 1.3, 1.6], [0.45, 1.3, 1.6], [0.58, 1.3, 1.6],
    ]);
    group.add(new THREE.Mesh(core, metal));
    const sleeve = blade(path, [[0.565, 2.4, 2.8], [0.57, 3, 3.4], ...tip]);
    group.add(new THREE.Mesh(sleeve, body));
    return;
  }
  const h = wide ? 12 : 7.2;
  const shank = blade(path, [
    [0.006, 2.5, h - 1], [0.009, 3.65, h - 0.2], [0.015, 3.85, h],
    [0.08, 3.8, h * 0.98], [0.17, 3.65, h * 0.9], [0.28, 3.45, h * 0.78],
    [0.39, 3.3, wide ? 7.3 : 4.8], [0.50, 3.2, wide ? 5.3 : 4.1],
    [0.59, 3.2, wide ? 4.1 : 3.8], ...tip,
  ]);
  group.add(new THREE.Mesh(shank, body));
  if (pins !== 'none') {
    const count = pins === 'pair' ? 2 : 1;
    const geo = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < count; i++) {
      const pin = new THREE.Mesh(geo, metal);
      pin.position.copy(path.getPointAt((6 + 3 * i) / length));
      pin.position.x += side * 1.83;
      pin.scale.set(0.26, pins === 'dash' ? 0.44 : 0.76, pins === 'almond' ? 2.4 : pins === 'dash' ? 3.3 : 0.76);
      group.add(pin);
    }
  }
}
