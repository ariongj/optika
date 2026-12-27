import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SunProfile } from './sunProfile';
import { sunOptics } from './sunOptics';
import { millFront, browCaps } from './milledFront';
import { addEtching } from './sunEtching';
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
  const material = s.rim === 'brow' || id === 69 ? mats.hardware : mats.front;
  const double = s.bridge === 'double';
  if (s.rim === 'shield') {
    const y = h / 2;
    root.add(path([-1,-.96,-.85,0,.85,.96,1].map(t => {
      const x = t*33;
      return new V3(x,y+(Math.abs(t)===1 ? -1.5 : 1.2),sag(x,y));
    }),1,material));
  } else {
    const y = h * (double ? .15 : s.rim === 'brow' ? .35 : id===57 ? .283 : .22);
    const x = atHeight(points,y,false);
    const rise = s.rim==='brow' ? .23 : 1.65;
    root.add(path([-1,-.68,0,.68,1].map(t => new V3(t*x,y+(1-t*t)*rise,sag(t*x,y)+.15)),s.rim==='brow'?1.5:.92,material));
    if (double) {
      const y = h*.453;
      const x = atHeight(points,y,false);
      const r = .83;
      const bar = new THREE.Mesh(new RoundedBoxGeometry(2*x+r,2*r,1.8,3,r*.54),material);
      bar.position.set(0,y+r*.62,sag(x,y));
      root.add(bar);
    }
  }

  const pads = s.pads ?? true;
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
      const plate=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mats.hardware);
      plate.position.copy(pad.position);
      plate.scale.set(.55,2.7,1);
      plate.rotation.copy(pad.rotation);
      root.add(plate);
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
  const h = d.lensHeight, center = (d.lensWidth+d.bridgeWidth)/2;
  const sag: Sag = (x,y) => {
    if (shield) return -x*x/348-y*y/310;
    // Ease the two optical curves through the saddle with matching tangents.
    const ax=Math.abs(x);
    const r = (ax<8 ? 4 + x*x/16 : ax)-center;
    return 1.2 - (r*r+y*y)/295 - r*.108;
  };
  const loops = shield ? [perimeter(profile,1)] : [perimeter(profile,1),perimeter(profile,-1)];
  const right = loops[0];
  const milled=s.rim==='acetate' && profile.id!==69;
  const height=h*(brow ? (profile.id===61?.309:.421) : thin ? (profile.id===101?.08:.16)
    : profile.id===17?.274 : profile.id===49?.284 : [8,9,10,12,14,20,53].includes(profile.id)?.391:.326);
  const glassMat = sunOptics(s, right);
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
    } else if (!milled) {
      const rim = bezel(loop,sag,thin ? ()=>s.thick : thickness,thin ? 1.85 : 4.8);
      root.add(new THREE.Mesh(rim,mats.front));
    }
  }
  addEtching(root,profile,loops[1] ?? right,sag);
  if (milled) {
    const blank=new THREE.Mesh(millFront(profile,loops,sag,height),mats.front);
    blank.name='milled-acetate-front';
    root.add(blank);
  } else bridge(root,right,profile,sag,mats);
  if (brow) for(const geo of browCaps(profile,right,sag)) {
    const cap=new THREE.Mesh(geo,mats.front);
    cap.name='brow-cap';
    root.add(cap);
  }
  for (const side of [-1,1]) {
    const y = height;
    const x = atHeight(right,y,true);
    const edge = thin ? Math.max(d.frameWidth/2,x+3.8) : d.frameWidth/2;
    const axis = edge-(thin?1.25:2.25);
    const anchor = new V3(side*axis,y,sag(axis,y)-(thin?2.35:2.65));
    if (!milled && !brow) {
      const blockW = edge-x+.22;
      const block = new RoundedBoxGeometry(blockW,thin?3.2:8,thin?3.7:5.5,3,thin?.65:1.25);
      const base = new THREE.Mesh(block,mats.front);
      base.position.set(side*(edge-blockW/2),y,sag(x,y)-(thin?.9:1.25));
      root.add(base);
    }
    if (s.pins !== 'none') {
      const count = s.pins==='pair'?2:1;
      for (let i=0;i<count;i++) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(1,16,10),mats.hardware);
        const length = s.pins==='almond' ? 2.35 : s.pins==='dash' ? 2.12 : .67;
        const px = side*(edge-(brow?4.9:4.3)), py = y+(i-(count-1)*.5)*4.6;
        pin.scale.set(length,s.pins==='dash'?.39:.65,.33);
        pin.position.set(px,py,sag(px,py)+(brow?2.24:s.arm==='wide'?2.51:2.09));
        pin.rotation.y = Math.atan((sag(px-.1,py)-sag(px+.1,py))*5);
        pin.rotation.x = Math.atan(-py/147.5);
        pin.name='flush-inlay';
        root.add(pin);
      }
    }
    addTemple(root,side,anchor,d.templeLength,arm,tip,mats.hardware,s.pins,profile.id);
  }
  const shadow = shadowMesh(loops,s.thick);
  root.add(shadow);
  return shadow;
}
