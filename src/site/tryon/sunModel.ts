import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SunProfile } from './sunProfile';
import { sunOptics } from './sunOptics';
import { addTemple } from './temples';

type XY = THREE.Vector2;
type Sag = (x: number, y: number) => number;
type Materials = { front: THREE.Material; temple: THREE.Material; hardware: THREE.Material };
const { Vector2: V2, Vector3: V3 } = THREE;
const { smoothstep, lerp } = THREE.MathUtils;

// All parts share one millimetre coordinate system and a continuous front
// surface. Contact points are computed on the actual outline, not a bounding box.
function perimeter(profile: SunProfile, side: number) {
  const { lensWidth: w, lensHeight: h, bridgeWidth: b } = profile.dims;
  const half = (w + b) / 2;
  const shield = profile.style.rim === 'shield';
  const raw: THREE.Vector3[] = [];
  for (let i = 0; i < profile.outline.length; i += 2) {
    const u = profile.outline[i] / 1000;
    const v = profile.outline[i + 1] / 1000;
    raw.push(new V3(side * (shield ? (w + b / 2) * u : half + w * (u - 0.5)), h * (0.5 - v), 0));
  }
  if (shield) {
    // Join the two open halves around the nose notch, with no centre seam.
    raw.push(...raw.slice(1, -1).reverse().map(p => new V3(-p.x, p.y, 0)));
  }
  const curve = new THREE.CatmullRomCurve3(raw, true);
  const count = shield ? 160 : 88;
  const points = Array.from({ length: count }, (_, i) => {
    const p = curve.getPoint(i / count);
    return new V2(p.x, p.y);
  });
  return THREE.ShapeUtils.isClockWise(points) ? points.reverse() : points;
}

function surface(pos: number[], uv: number[], indices: number[]) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Subdivide before bending. A flat triangulated polygon leaves large chords
// through the glass, especially at the cutout of the one-piece Wings shield.
function glass(points: XY[], sag: Sag, shield: boolean) {
  const p = points.slice();
  let triangles: number[][];
  if (shield) {
    triangles = THREE.ShapeUtils.triangulateShape(p, []);
  } else {
    const centre = p.length;
    triangles = p.map((_, i) => [centre, i, (i + 1) % centre]);
    p.push(new THREE.Box2().setFromPoints(p).getCenter(new V2()));
  }
  for (let level = 0; level < (shield ? 3 : 2); level++) {
    const cache = new Map<number, number>();
    function half(a: number, b: number) {
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      let index = cache.get(key);
      if (index === undefined) {
        index = p.push(p[a].clone().lerp(p[b], 0.5)) - 1;
        cache.set(key, index);
      }
      return index;
    }
    triangles = triangles.flatMap(([a, b, c]) => {
      const ab = half(a,b), bc = half(b,c), ca = half(c,a);
      return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]];
    });
  }
  const box = new THREE.Box2().setFromPoints(p);
  const pos: number[] = [], uv: number[] = [];
  for (const {x,y} of p) {
    pos.push(x,y,sag(x,y));
    uv.push((x-box.min.x)/(box.max.x-box.min.x), (y-box.min.y)/(box.max.y-box.min.y));
  }
  const geo = surface(pos, uv, triangles.flat());
  // Analytic normals keep reflections smooth even on long narrow triangles.
  const normals = geo.getAttribute('normal');
  p.forEach(({x,y},i) => {
    const n = new V3(sag(x-0.1,y)-sag(x+0.1,y), sag(x,y-0.1)-sag(x,y+0.1), 0.2).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  });
  return geo;
}

// A swept, rounded cross section with a narrow inside lip holding the glass.
// Make the lower edge finer and the endpiece heavier, as on milled acetate.
function bezel(points: XY[], sag: Sag, width: (p: XY) => number, depth: number, lift = 0) {
  const profile = [
    [0,.68],[0,-.68],[.04,-.91],[.16,-1],[.82,-1],[.96,-.91],[1,-.67],
    [1,.55],[.94,.8],[.80,.96],[.60,1],[.23,1],[.08,.93],
  ];
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  const count = points.length, m = profile.length;
  points.forEach((p,i) => {
    const delta = points[(i+1)%count].clone().sub(points[(i+count-1)%count]).normalize();
    const w = width(p);
    profile.forEach(([r,h],j) => {
      const offset = w*r - Math.min(.26,w*.17);
      const x = p.x + delta.y*offset;
      const y = p.y - delta.x*offset;
      pos.push(x,y,sag(x,y) + (h-.12)*depth/2 + lift);
      uv.push(x/64+.5,y/64+.5);
      const a = i*m+j, b = ((i+1)%count)*m+j, shift = (j+1)%m-j;
      indices.push(a,b,b+shift,a,b+shift,a+shift);
    });
  });
  return surface(pos,uv,indices);
}

function atHeight(points: XY[], y: number, outer: boolean) {
  const xs: number[] = [];
  points.forEach((p,i) => {
    const q = points[(i+1)%points.length];
    if ((p.y > y) !== (q.y > y)) {
      const x = lerp(p.x,q.x,(y-p.y)/(q.y-p.y));
      if (x > 0) xs.push(x);
    }
  });
  if (!xs.length) throw new Error('Frame attachment outside traced lens');
  return outer ? Math.max(...xs) : Math.min(...xs);
}

function path(points: THREE.Vector3[], radius: number, material: THREE.Material) {
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,radius,12),material);
}

function bridge(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, mats: Materials) {
  const { style: s, dims, id } = profile;
  const h = dims.lensHeight;
  const thin = s.rim !== 'acetate' || id === 69;
  const material = s.rim === 'brow' || id === 69 ? mats.hardware : mats.front;
  const double = s.bridge === 'double';
  if (s.rim === 'shield') {
    const y = h / 2;
    root.add(path([-1,-.96,-.85,0,.85,.96,1].map(t => {
      const x = t*33;
      return new V3(x,y+(Math.abs(t)===1 ? -1.5 : 1.2),sag(x,y));
    }),1,material));
  } else {
    const y = h * (double ? .15 : s.rim === 'brow' ? .35 : .22);
    if (thin) {
      const x = atHeight(points,y,false);
      root.add(path([-1,-.68,0,.68,1].map(t => new V3(t*x,y+(1-t*t)*1.9,sag(t*x,y)+.15)),s.rim==='brow'?1.45:.92,material));
    } else {
      const top = h*(s.bridge==='bar' ? .495 : double ? .245 : .36);
      const bottom = h*(double ? .095 : s.bridge==='keyhole' ? -.025 : .07);
      const upper = atHeight(points,top,false);
      const lower = atHeight(points,bottom,false);
      const dip = s.bridge==='bar' || double ? 0 : 1.8;
      const shape = new THREE.Shape();
      shape.moveTo(-upper,top);
      shape.quadraticCurveTo(0,top-dip,upper,top);
      // Follow the inner lip on both sides, including the deep aviator notch.
      for (const side of [1,-1]) {
        if (side===-1) {
          const rise = (top-bottom)*(s.bridge==='keyhole' ? .62 : .43);
          shape.bezierCurveTo(lower*.64,bottom+rise,-lower*.64,bottom+rise,-lower,bottom);
        }
        for (let i=1;i<=12;i++) {
          const yy = lerp(top,bottom,side===1?i/12:1-i/12);
          shape.lineTo(side*(atHeight(points,yy,false)-.18),yy);
        }
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth:3.4,bevelSegments:3,bevelThickness:.52,bevelSize:.48,curveSegments:14 });
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i=0;i<pos.count;i++) {
        const x=pos.getX(i), yy=pos.getY(i);
        pos.setZ(i,pos.getZ(i)-1.93+sag(x,yy));
        uv.setXY(i,x/64+.5,yy/64+.5);
      }
      geo.computeVertexNormals();
      root.add(new THREE.Mesh(geo,material));
    }
    if (double) {
      const y = h*(thin ? .453 : .487);
      const x = atHeight(points,y,false);
      const r = thin ? .86 : 1.9;
      const bar = new THREE.Mesh(new RoundedBoxGeometry(2*x+r,2*r,thin?1.8:4,3,r*.54),material);
      bar.position.set(0,y+r*.62,sag(x,y));
      root.add(bar);
    }
  }

  const pads = s.pads ?? thin;
  const silicone = pads ? new THREE.MeshPhysicalMaterial({color:'#efece6',transparent:true,opacity:.46,roughness:.21,depthWrite:false}) : null;
  for (const side of [-1,1]) {
    const x = side*atHeight(points,-2,false);
    const z = sag(x,-2);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(1,16,12),silicone ?? mats.front);
    pad.position.set(x-side*(pads?1.1:1.25),-5,z-(pads?7:3));
    pad.scale.set(pads?1.25:1.8,6.3,pads?3:3.7);
    pad.rotation.z = side*.31;
    pad.rotation.y = -side*.24;
    root.add(pad);
    if (pads) {
      root.add(path([new V3(x,-2,z),new V3(x,-1,z-4),new V3(x-side*1.1,-3,z-7),pad.position.clone()],.52,material));
    }
  }
}

function shadowMesh(loops: XY[][], width: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(256,128);
  ctx.scale(512/180,-512/180);
  ctx.lineWidth = width+2;
  ctx.shadowBlur = 8;
  ctx.shadowColor = '#312017';
  ctx.strokeStyle = '#312017';
  for (const loop of loops) {
    ctx.beginPath();
    for (const p of loop) ctx.lineTo(p.x,p.y);
    ctx.closePath();
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(180,90),new THREE.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.11,depthWrite:false,toneMapped:false,
  }));
  mesh.position.set(0,-2.5,-6);
  mesh.visible = false;
  mesh.name = 'rim-contact-shadow';
  mesh.renderOrder = 1;
  return mesh;
}

export function buildSunFront(root: THREE.Group, profile: SunProfile, mats: Materials) {
  const { style: s, dims: d } = profile;
  const shield = s.rim === 'shield', brow = s.rim === 'brow';
  const thin = shield || s.rim === 'wire';
  const arm = s.arm ?? (thin ? 'wire' : 'medium');
  const tip = thin && arm==='wire'
    ? new THREE.MeshStandardMaterial({color:profile.id===57 ? '#b99778' : '#261f1c',roughness:.27})
    : mats.temple;
  const glassMat = sunOptics(s);
  const h = d.lensHeight, center = (d.lensWidth+d.bridgeWidth)/2;
  const sag: Sag = (x,y) => {
    if (shield) return -x*x/348-y*y/310;
    const r = Math.abs(x)-center;
    return 1.2 - (r*r+y*y)/295 - r*.108;
  };
  const loops = shield ? [perimeter(profile,1)] : [perimeter(profile,1),perimeter(profile,-1)];
  const right = loops[0];
  const thickness = (p: XY) => {
    const outside = smoothstep(Math.abs(p.x)-center, d.lensWidth*.21,d.lensWidth*.48);
    const lift = smoothstep(p.y/h,-.25,.4);
    return s.thick * (.73+.44*lift+.33*outside*lift);
  };
  for (const loop of loops) {
    const lens = new THREE.Mesh(glass(loop,sag,shield),glassMat);
    lens.renderOrder = 2;
    lens.userData.flatLens = true;
    lens.name = 'curved-sun-lens';
    root.add(lens);
    if (brow) {
      root.add(new THREE.Mesh(bezel(loop,sag,()=>1.05,1.65),mats.hardware));
      const top = loop.filter(p => p.y > h*.19);
      // Only the top of the wire rim is covered by the sculpted acetate cap.
      const ordered = [...top].sort((a,b)=>a.x-b.x);
      const curve = new THREE.CatmullRomCurve3(ordered.map(p=>new V3(p.x,p.y,sag(p.x,p.y))));
      const cap = new THREE.TubeGeometry(curve,52,1,12,false);
      const pos = cap.attributes.position;
      for (let i=0;i<pos.count;i++) {
        const c = curve.getPointAt(Math.floor(i/13)/52);
        const radius = s.thick*(.43+.19*smoothstep(Math.abs(c.x)-center,0,d.lensWidth*.5));
        pos.setXYZ(i,c.x+(pos.getX(i)-c.x)*radius,c.y+radius*.68+(pos.getY(i)-c.y)*radius,c.z+(pos.getZ(i)-c.z)*2.4);
      }
      cap.computeVertexNormals();
      root.add(new THREE.Mesh(cap,mats.front));
    } else {
      const rim = bezel(loop,sag,thin ? ()=>s.thick : thickness,thin ? 1.85 : 4.8);
      root.add(new THREE.Mesh(rim,mats.front));
    }
  }
  bridge(root,right,profile,sag,mats);
  for (const side of [-1,1]) {
    const y = h*(brow ? .365 : thin ? .16 : profile.id===17 ? .274 : .326);
    const x = atHeight(right,y,true);
    const z = sag(x,y);
    const edge = Math.max(d.frameWidth/2,x+(thin?3.8:s.thick+2));
    const anchor = new V3(side*(edge-1.7), y,z-(thin?2.5:4.2));
    const blockW = edge-x+.2;
    const blockH = thin ? 3.2 : brow ? 9 : arm==='wide' ? 10.5 : 7.6;
    const block = new RoundedBoxGeometry(blockW,blockH,thin?3.7:6,3,thin?.65:1.5);
    if (!thin) {
      // Flared endpiece follows the lens instead of leaving a rectangular
      // lug perched at the corner. Keep the outside edge around the pivot.
      const pos = block.attributes.position, uv = block.attributes.uv;
      for (let i=0;i<pos.count;i++) {
        const v = pos.getY(i)/blockH, u = pos.getX(i)/blockW+.5;
        const inner = atHeight(right,Math.min(h*.48,y+pos.getY(i)),true);
        const outer = edge - Math.pow(.5-v,2)*Math.min(blockW*.3,3);
        const px = lerp(Math.min(inner+.1,outer-1.3),outer,u);
        pos.setX(i,px-(edge-blockW*.5));
        pos.setY(i,pos.getY(i)+v*u*(brow?1:1.5));
        uv.setXY(i,px/64+.5,(y+pos.getY(i))/64+.5);
      }
      block.computeVertexNormals();
    }
    const base = new THREE.Mesh(block,mats.front);
    base.scale.x = side;
    base.position.set(side*(edge-blockW/2),y,z-(thin?.9:1.5));
    root.add(base);
    if (s.pins !== 'none') {
      const count = s.pins==='pair'?2:1;
      for (let i=0;i<count;i++) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(1,16,10),mats.hardware);
        const length = s.pins==='almond'?2.9:s.pins==='dash'?2.3:.77;
        pin.scale.set(Math.min(length,blockW*.36),s.pins==='dash'?.47:.77,.51);
        pin.position.set(base.position.x,y+(i-(count-1)*.5)*3.2,z+(thin?.9:1.48));
        root.add(pin);
      }
    }
    addTemple(root,side,anchor,d.templeLength,arm,tip,mats.hardware,s.pins);
  }
  const shadow = shadowMesh(loops,s.thick);
  root.add(shadow);
  return shadow;
}
