import * as THREE from 'three';
import { trimShoulder } from './templeDetail';

type Section = [distance: number, width: number, height: number, lift?: number];

/** Sweep rounded, flattened sections along the centreline. Distances are fractions
 * of arc length, so the sleeve and the metal core meet even around the ear bend. */
function blade(path: THREE.CatmullRomCurve3, sections: Section[]) {
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const sides = 20;
  const up = new THREE.Vector3(0, 1, 0);
  for (const [t, width, height, lift = 0] of sections) {
    const centre = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    const across = tangent.clone().cross(up).normalize();
    const vertical = across.clone().cross(tangent);
    centre.addScaledVector(vertical, lift);
    const base = positions.length / 3;
    // Flattened shoulders on the stock change into softer, oval ear tips.
    const power = THREE.MathUtils.lerp(.4, .84, THREE.MathUtils.smoothstep(t, .5, .88));
    const bevel = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), power);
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
  // Keep the cap normals separate: a fan sharing a single corner normal made
  // the long highlight collapse into an asymmetric dark patch at each end.
  for (const src of [0, end]) {
    const cap = positions.length / 3;
    positions.push(...positions.slice(src * 3, (src + sides) * 3));
    uv.push(...uv.slice(src * 2, (src + sides) * 2));
    for (let j = 1; j < sides - 1; j++) {
      if (src) indices.push(cap, cap + j + 1, cap + j);
      else indices.push(cap, cap + j, cap + j + 1);
    }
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
    [.01, -1], [0.9, -1], [1, -0.94],
    [1, -0.37], [0.87, -0.34], [1, -0.31],
    [1, 0.31], [0.87, 0.34], [1, 0.37],
    [1, 0.94], [0.9, 1], [0.7, 1], [0.68, 0.94],
    [0.62, 0.94], [0.62, 1], [0.5, 1.04], [.01, 1.04],
  ];
  return new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r * radius, y * height / 2)), 16);
}

// Fine cross grooves in the dark jackets (D056 / D095 / D098 / D099).
// Use a one-dimensional repeated map so each rib costs no extra draw.
function ribbedSleeve(repeats: number) {
  const rgba = new Uint8Array(8*4);
  [38,56,88,94,78,60,46,38].forEach((v,i)=>rgba.set([v,v,v+3,255],i*4));
  const map = new THREE.DataTexture(rgba,8,1);
  map.wrapS=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.repeat.set(repeats,1);
  map.needsUpdate=true;
  // Linear texture modulates the near-black rubber, no separate normal pass.
  return new THREE.MeshStandardMaterial({color:'#585962',map,roughness:.53});
}

// Shoulder heights and taper positions estimated from the oblique product
// shots. These describe the silhouettes, not advertised fitting measurements.
function shoulder(id: number, wide: boolean) {
  // Raised lower edge just before the bend on the RB4147 family.
  if ([8, 9, 10, 12, 14, 20, 53].includes(id)) return { height: 8.25, start: .43, end: .62, tip: 8.5 };
  if (id===3) return {height:8.2,start:.46,end:.64,tip:5.2};
  if (id===61) return {height:12.8,start:.34,end:.53,tip:9.5};
  if (id===18) return {height:15.35,start:.11,end:.64,tip:7.9};
  if (id===46 || id===50) return {height:10.25,start:.32,end:.62,tip:6.4};
  if (id===13 || id===83) return {height:6.57,start:.23,end:.58,tip:6};
  if (id === 100) return { height: 5.8, start: .065, end: .62, tip: 6.1 };
  if ([15, 24, 25, 30, 38, 39, 40, 60, 64].includes(id)) return { height: 10, start: .37, end: .64, tip: 7.5 };
  if ([45, 49, 67, 74].includes(id)) return { height: id === 49 ? 14.4 : 13, start: .21, end: .65, tip: 6.3 };
  if ([1, 16, 23, 26, 33, 41, 54, 55, 78, 82, 87].includes(id)) return { height: 5.2, start: .14, end: .67, tip: 5.4 };
  return { height: wide ? 10.6 : 7.5, start: .19, end: .66, tip: 6.8 };
}

function tipSections(width: number, neck: number, paddle: number): Section[] {
  const sizes = [
    [.66, 1, 0], [.68, 1, 0], [.70, 1, 0], [.72, 1, 0],
    [.74, 1, 0], [.76, .99, .01], [.79, .98, .05], [.82, .97, .16],
    [.85, .95, .33], [.88, .94, .55], [.91, .93, .77],
    [.935, .92, .93], [.95, .91, .99], [.963, .91, 1],
  ];
  const sections: Section[] = sizes.map(([t, w, h]) => [t, width * w, THREE.MathUtils.lerp(neck, paddle, h)]);
  for (const a of [.3, .58, .82, 1.05, 1.25, 1.45, 1.54]) {
    sections.push([.963 + .037 * Math.sin(a), width * .91 * Math.cos(a), paddle * Math.cos(a)]);
  }
  return sections;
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
  id = 0,
): void {
  const group = new THREE.Group();
  group.name = side < 0 ? 'temple-left' : 'temple-right';
  group.position.copy(anchor);
  root.add(group);
  const split = [88, 92, 97].includes(id);
  const capped = [63, 66, 72, 86, 89, 90, 94].includes(id);
  const wire = arm === 'wire' || split || capped;
  const { height, start, end, tip } = shoulder(id, arm === 'wide');
  const add = (name: string, geo: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  const barrel = wire ? 1.08 : 1.34;
  const knuckle = wire ? 3.5 : Math.min(height - .55, 5.6);
  const pivot = add('hinge-barrel', hinge(barrel, knuckle), metal);
  pivot.position.x = wire ? 0 : -side * .74;
  const slot = add('hinge-screw-slot', new THREE.BoxGeometry(barrel * .92, .04, .18),
    new THREE.MeshStandardMaterial({color: '#372f29', roughness: .75}));
  slot.position.set(pivot.position.x, knuckle * .52, 0);
  slot.rotation.y = side * .36;

  const upperBias = wire ? 0 : (height - 3.6) * .39;
  const bend = wire ? 18 : id === 100 ? 21 : 24;
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(.24 * side, 0, -.08 * length),
    new THREE.Vector3(1.05 * side, -.24, -.21 * length),
    new THREE.Vector3(2.65 * side, -.53, -.4 * length),
    new THREE.Vector3(2.1 * side, -.72, -.53 * length),
    new THREE.Vector3(1.05 * side, -.94, -.605 * length),
    new THREE.Vector3(0, -1.65, -.652 * length),
    new THREE.Vector3(-1 * side, -3.55, -.69 * length),
    new THREE.Vector3(-2.2 * side, -6.8, -.733 * length),
    new THREE.Vector3(-4.5 * side, -bend * .64, -.828 * length),
    new THREE.Vector3(-9.4 * side, -bend * .93, -.926 * length),
    new THREE.Vector3(-11 * side, -bend, -.958 * length),
  ]);
  if (split || capped) {
    const trim = new THREE.MeshStandardMaterial({ color: id === 94 ? '#382321' : '#222226', roughness: .29 });
    // Slotted, striped stems. Build the two rails separately; the negative
    // space is visible from either side when rotating the glasses.
    if (split) {
      add('temple-hinge-stock', blade(path, [
        [.001, 1.6, 3.2], [.055, 1.75, 3.4], [.105, 1.86, 4.4], [.225, 1.86, 4.4],
        [.249, 1.75, 4], [.256, 1.71, 3.95],
      ]), metal);
      for (const sign of [-1, 1]) {
        add('temple-rail', blade(path, [
          [.251, 1.63, 1.65, 1.1 * sign], [.26, 1.69, 1.18, 1.34 * sign],
          [.32, 1.69, 1.07, 1.33 * sign], [.4, 1.65, 1.06, 1.31 * sign],
          [.443, 1.62, 1.12, 1.25 * sign], [.45, 1.6, 1.8, .89 * sign],
        ]), metal);
      }
      for (let j = 0; j < 5; j++) {
        const t = .123 + j * .021;
        add('temple-band', blade(path, [[t, 1.93, 4.46], [t + .009, 1.93, 4.46]]), trim);
      }
      add('temple-clasp', blade(path, [[.446, 1.69, 3.64], [.466, 1.86, 3.67], [.49, 2, 3.85]]), metal);
    }
    const cuff = split ? .487 : id === 90 ? .26 : .196;
    if (!split) {
      add('temple-metal-stock', blade(path, [
        [.001, 1.58, 3.3], [.038, 1.7, 3], [.081, 1.8, 3.9], [.15, 1.96, 4.5], [cuff + .004, 2, 4.45],
      ]), metal);
    }
    add('temple-sleeve', blade(path, [
      [cuff, 2.1, split ? 3.8 : 4.5], [cuff + .006, 2.46, split ? 4.1 : 4.73],
      ...(split ? [] : [[.33, 2.61, 4.58], [.44, 2.66, 4.26]] as Section[]),
      [.54, 2.66, 3.85], [.615, 2.7, 3.56], ...tipSections(2.7, 3.5, 6.48),
    ]), trim);
    return;
  }
  if (wire) {
    const ribbed = [36,37,56,80,95,98,99].includes(id);
    if (ribbed) {
      const wide = id===95 || id===98;
      const end = wide ? .416:.564;
      const height = wide ? 3.8:id===99 ? 2.35:1.98;
      const hub = wide ? .107:.081;
      add('temple-shoe',blade(path,[
        [.001,1.84,3.18],[.038,1.96,3.12],[hub-.013,wide?2.32:1.96,wide?4.2:2.91],
        [hub,wide?2.3:1.92,wide?4.1:2.85],[hub+.002,1.71,2],
      ]),metal);
      const jacket:Section[] = [[hub-.002,1.55,height*.83]];
      for(let k=0;k<=12;k++) jacket.push([THREE.MathUtils.lerp(hub,end-.009,k/12),wide?1.99:1.7,height]);
      jacket.push([end-.002,1.52,height*.85],[end,1.31,1.49]);
      add('temple-ribbed-jacket',blade(path,jacket),ribbedSleeve(wide?178:212));
      add('temple-collar',blade(path,[
        [end-.003,1.31,1.49],[end+.001,1.18,1.4],...(wide?[[.541,1.22,1.42]] as Section[]:[]),
        [.567,1.35,1.59],[.57,2.14,2.78],[.591,2.18,2.8],[.593,1.84,2.18],
      ]),metal);
      add('temple-sleeve',blade(path,[
        [.59,1.93,2.64],[.595,2.37,2.85],[.623,2.41,3],...tipSections(2.42,3,5.9),
      ]),body);
      return;
    }
    const fine = [11, 34, 35, 57, 101].includes(id);
    const cuff = fine ? .575 : id === 17 ? .618 : .533;
    const gauge = fine ? 1.22 : 1.68;
    const trim = fine ? 2.35 : 2.95;
    add('temple-metal-stem', blade(path, [
      [.001, 1.7, 2.8], [.022, 1.7, 2.6], [.05, 1.5, 2.4],
      [.09, 1.4, gauge * 1.2], [.16, 1.22, gauge], [.24, 1.2, gauge],
      [.31, 1.2, gauge], [.41, 1.2, gauge], [.5, 1.2, gauge],
      [cuff - .018, 1.2, gauge], [cuff - .01, 1.62, trim],
      [cuff - .008, 1.98, trim], [cuff + .002, 1.98, trim], [cuff + .004, 1.6, trim * .9],
    ]), metal);
    // Silicone-like half jackets on the pale gold metals and on the A|X aviator.
    const clear = [17, 33, 34, 35, 101].includes(id);
    const peach = id === 11 || id === 57;
    const cover = clear || peach
      ? new THREE.MeshPhysicalMaterial({color: clear ? '#c8c6c9' : '#edb995', roughness: .24,
          transparent: true, opacity: clear ? .55 : .88, clearcoat: .65})
      : body;
    const width = fine ? 2.14 : 2.66;
    const neck = fine ? 2.65 : 3.25;
    add('temple-sleeve', blade(path, [
      [cuff, 1.84, trim * .92], [cuff + .003, 2, trim],
      [cuff + .007, width, neck], [(cuff + .007 + .66) / 2, width, neck],
      ...tipSections(width, neck, id === 17 ? 5.4 : fine ? 6 : 6.8),
    ]), cover);
    return;
  }

  // Follow the upper edge of each blank as the underside sweeps up. Broad
  // fashion frames have a more pronounced step than classic thin arms.
  const stock = height >= 10 ? 4.1 : height <= 6 ? 3.3 : 3.7;
  const neck = height <= 6 ? 3.05 : 3.6;
  const neckWidth = height <= 6 ? 2.65 : 3.12;
  const sections: Section[] = [
    [.001, stock - .84, height - .98], [.0035, stock - .25, height - .29],
    [.007, stock - .045, height - .045], [.012, stock, height],
  ];
  for (let j = 1; j <= 27; j++) {
    const t = .012 + j / 28 * .648;
    const taper = THREE.MathUtils.smoothstep(t, start, end);
    const u = .82 * taper + .18 * t / .66;
    sections.push([t, THREE.MathUtils.lerp(stock, neckWidth, u),
      THREE.MathUtils.lerp(height, neck, u), upperBias * u]);
  }
  for (const [t, w, h] of tipSections(neckWidth, neck, tip)) sections.push([t, w, h, upperBias]);
  const stem = id===3 ? new THREE.MeshPhysicalMaterial({color:'#ede4d3',roughness:.23,clearcoat:.6}) :
    id===68 ? new THREE.MeshPhysicalMaterial({color:'#211f20',roughness:.27,clearcoat:.45}) : body;
  add('temple-sculpted-blade', blade(path, sections), stem);
  // Visible through the clear acetate: a flat hinge plate narrowing into
  // the wire reinforcement. Keep its axis centred within the curved stock.
  if (stem.transparent) {
    const plateEnd = id === 21 ? .17 : .265;
    const core: Section[] = [];
    for (const [t, , , lift = 0] of sections) {
      if (t > .66) break;
      const mix = THREE.MathUtils.smoothstep(t, plateEnd - .035, plateEnd);
      const h = THREE.MathUtils.lerp(Math.min(4, height * .44), .78, mix);
      core.push([t, .56, h, lift]);
    }
    add('temple-reinforcement', blade(path, core), metal);
  }
  // Two fasteners on the inward-facing hinge leaf. Only some catalogue
  // frames expose matching rivets on the outside.
  const leaf = add('hinge-leaf', new THREE.BoxGeometry(.57, knuckle * .75, 8), metal);
  leaf.position.set(-side * (stock / 2 - .19), 0, -4.3);
  const rivet = new THREE.SphereGeometry(1, 12, 8);
  for (const z of [-3.1, -6.37]) {
    const head = add('hinge-rivet', rivet, metal);
    head.scale.set(.19, .61, .61);
    head.position.set(-side * (stock / 2 + .09), 0, z);
  }
  if (!trimShoulder(group,id,side,path,sections,metal) && pins !== 'none') {
    const count = pins === 'pair' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const pin = add('temple-inlay', rivet, metal);
      pin.position.copy(path.getPointAt((6 + 3 * i) / path.getLength()));
      pin.position.x += side * (stock / 2 - .04);
      pin.scale.set(.26, pins === 'dash' ? .44 : .76, pins === 'almond' ? 2.4 : pins === 'dash' ? 3.3 : .76);
    }
  }
}
