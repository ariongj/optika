import * as THREE from 'three';
import type { SunProfile } from './sunProfile';

// The white transfer on the photographed left lens, traced from D033 photo 1
// (x=230..313, y=800..839 in the 1536 px master). Simplified contours at 3x;
// the two small counters keep the script open. No text or external font.
const trace = [
  [118,65,114,66,107,76,104,74,104,68,101,68,96,76,94,78,90,77,87,70,77,70,69,79,69,86,70,88,76,88,84,83,90,86,98,80,101,85,110,81,110,84,108,110,110,112,112,112,114,108],
  [82,74,83,76,81,80,75,83,76,78],
  [136,64,133,62,130,62,126,65,126,70,134,71,137,68],
  [242,58,237,55,234,44,232,43,224,51,222,50,221,46,218,46,208,58,206,57,204,50,194,51,188,56,184,62,183,68,184,71,188,72,197,65,204,68,212,62,218,66,227,54,230,56,231,60,234,64,240,61],
  [197,55,198,59,190,63,190,62,193,57],
  [9,36,6,41,5,48,6,51,23,40,56,27,69,27,77,30,80,38,78,47,69,58,58,66,56,66,54,63,56,34,53,34,49,36,47,70,45,73,37,77,36,81,46,88,46,101,48,104,52,102,53,92,56,92,61,94,63,97,82,106,84,105,84,100,76,95,66,91,56,85,54,81,55,73,73,60,83,47,84,32,78,26,66,20,43,22,17,31],
  [177,3,170,3,160,9,153,18,150,26,146,76,150,74,153,69,155,31,159,18,165,10,169,8,175,10,176,17,174,24,158,43,160,49,166,56,168,62,149,83,151,91,153,91,172,72,177,63,176,60,162,45,162,43,178,30,184,22,185,14,183,8],
];

// Only photographed colourways with this mark. Distance from the outer edge of
// the left lens to the print in model mm; the brow dictates its vertical inset.
const offsets: Record<number, number> = {
  2: 7, 7: 10.5, 8: 7.7, 9: 7.7, 10: 7.7, 11: 9, 12: 6.5, 14: 6.5, 15: 5,
  20: 6.5, 25: 6, 30: 5.5, 33: 8, 34: 10, 40: 5, 53: 6.5, 57: 8.5,
  61: 5, 64: 6, 100: 6, 101: 6.5,
};

export function scriptShapes(x0: number, scale: number, polarized = false) {
  const loops = trace.map(coords => {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i < coords.length; i += 2) {
      points.push(new THREE.Vector2(x0 + (coords[i] - 5) * scale, (3 - coords[i + 1]) * scale));
    }
    // Soften the edges left by the raster trace, preserving the tapered strokes.
    return points.flatMap((p,i) => {
      const q = points[(i+1)%points.length];
      return [p.clone().lerp(q,.2),p.clone().lerp(q,.8)];
    });
  });
  const shapes = [0,2,3,5,6].map(i => new THREE.Shape(loops[i]));
  shapes[0].holes.push(new THREE.Path(loops[1]));
  shapes[2].holes.push(new THREE.Path(loops[4]));
  if (polarized) {
    // D100 photo 1: separate high P, positioned to the right of the signature.
    const point = (u:number,v:number)=>new THREE.Vector2(x0+u*scale,-v*scale);
    const p = new THREE.Shape([
      point(255,20), point(273,7), point(295,0), point(305,1), point(313,9),
      point(314,20), point(306,34), point(290,48), point(290,68),
      point(283,73), point(282,54), point(275,59), point(275,52),
      point(282,46), point(281,17), point(255,28),
    ]);
    p.holes.push(new THREE.Path([
      point(289,40),point(301,27),point(305,18),point(302,10),point(297,9),point(288,12),
    ]));
    shapes.push(p);
  }
  return new THREE.ShapeGeometry(shapes);
}

export function addEtching(root: THREE.Group, profile: SunProfile, left: THREE.Vector2[], sag: (x: number, y: number) => number) {
  const offset = offsets[profile.id];
  if (offset === undefined) return;
  const x0 = Math.min(...left.map(p => p.x)) + offset;
  const geometry = scriptShapes(x0, 8.35 / 237, profile.id===100);
  const pos = geometry.getAttribute('position');
  // Fit the transfer under the actual traced top edge including cat-eye and
  // aviator corners. Keep the transfer upright rather than warping the script.
  let top = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = -Infinity;
    for (let k = 0; k < left.length; k++) {
      const p = left[k], q = left[(k+1)%left.length];
      if ((p.x > x) !== (q.x > x)) y = Math.max(y, p.y + (q.y-p.y)*(x-p.x)/(q.x-p.x));
    }
    top = Math.min(top, y - pos.getY(i));
  }
  if (!Number.isFinite(top)) {
    geometry.dispose();
    return;
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i) + top - 1.75;
    pos.setXYZ(i,x,y,sag(x,y)+.025);
  }
  geometry.computeVertexNormals();
  const print = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: '#fffcf6', transparent: true, opacity: profile.id === 101 ? .47 : .68,
    depthWrite: false, toneMapped: false,
  }));
  print.name = 'lens-etching';
  print.renderOrder = 3;
  root.add(print);
}
