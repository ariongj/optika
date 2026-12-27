import * as THREE from 'three';
import type { SunProfile } from './sunProfile';

type XY = THREE.Vector2;
type Sag = (x: number, y: number) => number;
type Materials = { front: THREE.Material; hardware: THREE.Material };
const { Vector3: V3, MathUtils: { lerp, smoothstep } } = THREE;

export function atHeight(points: XY[], y: number, outer: boolean) {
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

function add(root: THREE.Group, name: string, g: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

// Soft-edged rolled strip. Align the section with the frame instead of
// allowing Frenet-frame twist near a flattened elbow or inflection.
function strip(points: THREE.Vector3[], height: number, depth: number, flare = 0, steps = 28) {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  const sides = 16, up = Math.abs(curve.getTangentAt(.5).y)>.9 ? new V3(1,0,0) : new V3(0,1,0);
  const corner = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), .5);
  for(let i=0; i<=steps; i++) {
    const t=i/steps;
    const centre=curve.getPointAt(t);
    const tangent=curve.getTangentAt(t);
    const norm=tangent.clone().cross(up).normalize();
    const vertical=norm.clone().cross(tangent);
    const weight=1+flare*smoothstep(Math.abs(2*t-1),.57,1);
    for(let j=0; j<sides; j++) {
      const theta=j*2*Math.PI/sides;
      const v=centre.clone()
        .addScaledVector(vertical,corner(Math.cos(theta))*height*weight*.5)
        .addScaledVector(norm,corner(Math.sin(theta))*depth*.5);
      positions.push(v.x,v.y,v.z);
      uv.push(t,j/sides);
      const a=i*sides+j, b=i*sides+(j+1)%sides;
      if(i) index.push(a-sides,b-sides,b, a-sides,b,a);
    }
  }
  const end=steps*sides;
  for(let j=1;j<sides-1;j++) index.push(0,j+1,j, end,end+j,end+j+1);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function path(points: THREE.Vector3[], radius: number) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,radius,10);
}

// The second rail sits on the top edge of the lenses, not at a fixed
// fraction of their height. Its ends are brazed to the traced rim.
function topRail(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, metal: THREE.Material) {
  const {id, dims: d} = profile;
  const h=d.lensHeight;
  const shield=id===101;
  const heavy=[66,86,93,95,98].includes(id);
  const span=shield ? 32.3 : Math.max(atHeight(points,.46*h,false)+1, d.frameWidth*(
    id===34?.16:[36,37,56,80].includes(id)?.218:[88,95,97,98].includes(id)?.171:.201));
  function crown(x:number) {
    let y=-Infinity;
    for(let i=0;i<points.length;i++) {
      const p=points[i], q=points[(i+1)%points.length];
      if ((p.x > x)!==(q.x > x)) y=Math.max(y,lerp(p.y,q.y,(x-p.x)/(q.x-p.x)));
    }
    return Number.isFinite(y)?y:h/2;
  }
  const seat=crown(span)+.32;
  const y=shield?seat+1.08:Math.max(seat+.58,h*.49+(heavy?.87:.24));
  const rail=[-1,-.968,-.87,-.6,-.23,0,.23,.6,.87,.968,1].map(t=>{
    const x=t*span;
    const lift=lerp(shield?crown(Math.abs(x))+1.19:y,seat,smoothstep(Math.abs(t),.925,1));
    return new V3(x,lift,sag(x,lift)-.18);
  });
  add(root,'brow-rail',strip(rail,shield?2.42:heavy?1.56:.94,shield?2.55:1.63,.08,42),metal);
  if (shield) {
    const notch=Math.max(...points.filter(p=>Math.abs(p.x)<2 && p.y<h*.25).map(p=>p.y),h*.08);
    const top=crown(0);
    // The dark upright follows the inside curve of the shield, terminating
    // in the gold top rail. A straight cylinder pokes through the lens.
    const brace=Array.from({length:9},(_,i)=>{
      const h=lerp(notch-.38,top+.65,i/8);
      return new V3(0,h,sag(0,h)-.91);
    });
    add(root,'shield-centre-support',strip(brace,2.42,1.34,.12,20),
      new THREE.MeshStandardMaterial({color:'#1e1a16',roughness:.31,metalness:.38}));
  }
}

// Silhouettes observed in the shop fronts. The older aviators have a
// narrow inverted-U saddle, the geometric wires a flatter forged strap.
function saddle(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, metal: THREE.Material) {
  const {id, dims: d, style: s} = profile;
  const brow=s.rim==='brow';
  const high=[63,89].includes(id);
  const arch=[34,36,37,56,80,91,94].includes(id);
  const curved=[57,76,77].includes(id);
  const flat=[88,95,98,99].includes(id);
  const y=d.lensHeight*(high?.395:brow?.338:curved?.257:id===34?.223:arch?.195:flat?.248:.211);
  const x=atHeight(points,y,false)-(brow?2.8:0);
  const rise=high?-1.13:brow?-.12:arch?(id===34?5.1:3.45):curved?1.58:flat?.28:.82;
  const knots=arch?[0,.57,.78,.89,.947,.972,1]:[0,.33,.66,.82,.94,1];
  const rail=knots.slice(1).reverse().map(t=>-t).concat(knots).map(t=>{
    const u=Math.abs(t);
    const v=arch?Math.sqrt(Math.max(0,1-u**6)):1-t*t;
    const swage=id===57 ? .66*smoothstep(u,.78,1) : 0;
    const yy=y+rise*v+swage;
    const xx=x*t;
    return new V3(xx,yy,sag(xx,yy)+(1-u*u)*.83+(brow?-.27:.11));
  });
  const gauge=arch?.94:brow?(id===61?4.46:2.97):high?1.97:curved?1.53:id===93||id===99?1.88:1.28;
  add(root,'metal-bridge',strip(rail,gauge,brow?2.95:1.87,high?.58:arch?.2:brow?.11:.31),metal);
  if(curved) {
    for (const p of [rail[0],rail[rail.length-1]]) {
      const shoulder=add(root,'bridge-ferrule',new THREE.SphereGeometry(1,12,8),metal);
      shoulder.position.copy(p);
      shoulder.scale.set(1.16,1.43,1.07);
    }
  }
  if(brow) {
    // The raised edge beads on the two gold brow bridges are visible even
    // straight-on. D061 has a third ridge along the centre of the wider band.
    for(const j of id===61?[-1,0,1]:[-1,1]) {
      const line=rail.map(p=>new V3(p.x,p.y+j*gauge*.4,p.z+1.28));
      add(root,'bridge-bead',path(line,.34),metal);
    }
  }
}

// Tilt the pads so their lower ends sit farther apart on the nose. The
// inner face of a pad meets a small metal mount behind (not in) the glass.
function pads(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, metal: THREE.Material) {
  if(profile.style.pads===false) {
    // The black D093 has a broad integral support instead of clip-on pads.
    for(const side of [-1,1]) {
      const rail=[.135,.106,.038,-.055,-.145,-.211,-.259].map((t,i)=>{
        const y=t*profile.dims.lensHeight;
        const x=side*atHeight(points,y,false);
        const lift=Math.sin(Math.PI*i/6);
        return new V3(x-.48*side*lift,y,sag(x,y)-1.38-1.55*lift);
      });
      const curve=new THREE.CatmullRomCurve3(rail);
      const flange=add(root,'moulded-nose-rest',new THREE.TubeGeometry(curve,20,1,12),metal);
      const p=flange.geometry.getAttribute('position');
      // Increase bearing depth near the middle, blend the ends into the rim.
      for(let i=0;i<p.count;i++) {
        const t=Math.floor(i/13)/20;
        const c=curve.getPointAt(t);
        const lift=Math.sin(Math.PI*t);
        p.setXYZ(i,c.x+(p.getX(i)-c.x)*(.54+lift*.93),c.y+(p.getY(i)-c.y),
          c.z+(p.getZ(i)-c.z)*(.8+lift*1.7));
      }
      flange.geometry.computeVertexNormals();
    }
    return;
  }
  const shield=profile.style.rim==='shield';
  const silicone=new THREE.MeshPhysicalMaterial({
    color:'#efece6',transparent:true,opacity:.37,roughness:.18,depthWrite:false,clearcoat:.65,
  });
  const seatHeight=shield?-1:profile.id===57?2.75:0;
  for (const side of [-1,1]) {
    const x=side*atHeight(points,seatHeight,false);
    const z=sag(x,seatHeight);
    const px=x+side*(shield?1.1:-.7);
    const py=seatHeight-(shield?4.62:3.92);
    const pz=z-(shield?5.5:7.45);
    const pad=add(root,'nose-pad',new THREE.SphereGeometry(1,18,12),silicone);
    pad.position.set(px,py,pz);
    pad.scale.set(1.19,shield?7.7:6.42,3.14);
    pad.rotation.z=side*(shield?.47:.37);
    pad.rotation.y=-side*.34;
    const plate=add(root,'nose-pad-insert',new THREE.SphereGeometry(1,12,8),metal);
    plate.position.set(px+side*.45,py,pz);
    plate.scale.set(.64,2.62,1.14);
    plate.rotation.copy(pad.rotation);
    const stud=add(root,'pad-pivot',new THREE.CylinderGeometry(.95,.95,1.49,12),metal);
    stud.position.set(px+side*1.04,py,pz);
    stud.rotation.z=Math.PI/2+side*.37;
    add(root,'pad-wire',path([
      new V3(x,seatHeight,z-.48), new V3(x+side*.26,seatHeight,z-2.25),
      new V3(px+side*1.72,py+3.29,pz+.82),
      new V3(px+side*1.96,py+1.3,pz), stud.position.clone(),
    ],.47),metal);
  }
}

// Geometric gold (D011) and gunmetal (D033) share a split saddle:
// the arch meets two screw plates rather than terminating in a ball.
function geometricFittings(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, mats: Materials) {
  const black=profile.id===33;
  const h=profile.dims.lensHeight;
  const metal=black ? new THREE.MeshPhysicalMaterial({
    color:'#292731',metalness:.75,roughness:.19,clearcoat:.38,envMapIntensity:.85,emissive:'#272530',emissiveIntensity:.74,
  }) : mats.hardware;
  const dark=new THREE.MeshStandardMaterial({color:black?'#1b1a20':'#56412c',metalness:.49,roughness:.27});
  const silicone=new THREE.MeshPhysicalMaterial({
    color:black?'#b4b7bd':'#aaa29c',transparent:true,opacity:.51,depthWrite:false,
    roughness:.19,clearcoat:.75,ior:1.41,
  });
  const gauge=black ? 1.65:1.43;
  const y=h*(black?.289:.312);
  const x=atHeight(points,y,false);
  // The bridge dips slightly before flaring back into each rim.
  const knots=[0,.24,.49,.69,.8,.87,.94,1];
  const arch=knots.slice(1).reverse().map(t=>-t).concat(knots).map(t=>{
    const u=Math.abs(t),xx=t*x;
    const yy=y+(black?1.24:1.62)*Math.cos(Math.min(1,u/.84)*Math.PI/2)**2
      -.18+.48*smoothstep(u,.8,1);
    return new V3(xx,yy,sag(xx,yy)+.21+(1-u*u)*1.28);
  });
  add(root,'forged-saddle',strip(arch,gauge,1.73,.1,32),metal);
  for (const s of [-1,1]) {
    const edge=arch.map(p=>new V3(p.x,p.y+s*gauge*.33,p.z+.757));
    add(root,'bridge-rolled-edge',path(edge,.17),metal);
  }
  if (black) {
    // Wide D033 rail: the rolled ends wrap around the brow and narrow
    // towards the weld, while the centre has a deeper flattened section.
    const span=profile.dims.frameWidth*.247;
    let seat=-Infinity;
    for(let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length];
      if ((a.x>span)!==(b.x>span)) seat=Math.max(seat,lerp(a.y,b.y,(span-a.x)/(b.x-a.x)));
    }
    if (!Number.isFinite(seat)) seat=.485*h;
    const neck=seat+.42;
    const crown=h*.5+1.18;
    const ts=[0,.21,.47,.74,.91,.958,.982,.996,1];
    const rail=ts.slice(1).reverse().map(t=>-t).concat(ts).map(t=>{
      const u=Math.abs(t);
      const lift=lerp(crown+.29*t*t,neck,smoothstep(u,.955,1));
      const z=lerp(sag(span,neck)-.16,1.26,1-t*t);
      return new V3(span*t,lift,z);
    });
    add(root,'brow-rail',strip(rail,2.48,1.68,-.46,64),metal);
  }
  for(const side of [-1,1]) {
    const plate=[0,.16,.37,.65,.86,1].map(u=>{
      const yy=y+.19-u*(black?6.56:5.04);
      const xx=side*(atHeight(points,yy,false)-profile.style.thick*.97);
      return new V3(xx,yy,sag(xx,yy)-.26);
    });
    add(root,'saddle-clamp',strip(plate,1.38,1.76,-.24,12),metal);
    const screw=add(root,'saddle-screw',new THREE.CylinderGeometry(.68,.72,.4,14),dark);
    screw.position.copy(plate[3]);
    screw.position.z+=.87;
    screw.rotation.x=Math.PI/2;
    const slot=add(root,'saddle-screw-slot',new THREE.BoxGeometry(.92,.13,.1),mats.hardware);
    slot.position.copy(screw.position);
    slot.position.z+=.198;
    slot.rotation.z=side*.54;
    // Pad arm curves back, rises, then tucks around the recessed pivot.
    const sy=h*(black?.012:.053);
    const sx=side*atHeight(points,sy,false);
    const sz=sag(sx,sy)-.62;
    const px=side*(profile.dims.bridgeWidth/2-(black?.26:.54));
    const py=sy-(black?2.18:2.11);
    const pz=sz-(black?9.24:11.37);
    const arm=[
      new V3(sx,sy,sz), new V3(sx+side*.51,sy,sz-1.92),
      new V3(sx+side*1.07,sy+.61,sz-3.03), new V3(sx+side*1.22,sy+2.55,sz-3.64),
      new V3(sx+side*1.21,sy+3.19,sz-5.51),new V3(px+side*1.24,sy+2.45,pz+.41),
      new V3(px+side*.98,py+.24,pz),
    ];
    add(root,'swept-pad-arm',path(arm,.49),metal);
    const geometry=new THREE.SphereGeometry(1,20,14);
    const pos=geometry.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const v=pos.getY(i);
      // The pad bears on a long, almost flat inside face. The free lower
      // end sweeps out around the wearer's nose and gently tapers.
      const radius=1+.085*v;
      const xx=pos.getX(i)*radius;
      pos.setXYZ(i, Math.sign(xx)*Math.pow(Math.abs(xx),.68)*1.21+side*.73*v*v,
        Math.sign(v)*Math.pow(Math.abs(v),.77)*(black?7.48:7.01),
        pos.getZ(i)*radius*3.32);
    }
    geometry.computeVertexNormals();
    const pad=add(root,'clear-pad',geometry,silicone);
    pad.position.set(px,py,pz);
    pad.rotation.order='ZYX';
    pad.rotation.z=side*(black?.31:.335);
    pad.rotation.y=-side*(black?.18:.24);
    pad.rotation.x=.12;
    const insert=add(root,'pad-insert',new THREE.SphereGeometry(1,12,8),dark);
    insert.position.set(px+side*.36,py,pz);
    insert.scale.set(.61,2.23,1.29);
    insert.rotation.copy(pad.rotation);
    const pin=add(root,'pad-head',new THREE.CylinderGeometry(.91,.87,1.59,14),metal);
    pin.position.set(px+side*.91,py,pz);
    pin.rotation.z=Math.PI/2+side*.29;
  }
}

export function bridge(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, mats: Materials) {
  const {style:s,id}=profile;
  if(id===11 || id===33) return geometricFittings(root,points,profile,sag,mats);
  const metal = s.rim==='brow' || id===69 ? mats.hardware : mats.front;
  if(s.rim==='shield' || s.bridge==='double') topRail(root,points,profile,sag,metal);
  if(s.rim!=='shield') saddle(root,points,profile,sag,metal);
  pads(root,points,profile,sag,metal);
}

// A short swaged elbow turns into the actual hinge pivot. A box spanning
// the full gap leaves an exposed rectangular slab in the side views.
export function wireLug(root: THREE.Group, side: number, x: number, edge: number, y: number, sag: Sag, profile: SunProfile, mats: Materials) {
  const id=profile.id;
  const fine=[34,57,76,77,101].includes(id);
  const height=id===3?5.48:id===99?4.29:fine?2.24:3;
  const pivot=edge-1.25;
  const z=sag(pivot,y)-2.35;
  const front=sag(x,y)-.17;
  const rail=[
    new V3(side*(x-.15),y,front),
    new V3(side*lerp(x,pivot,.61),y,lerp(front,z,.06)),
    new V3(side*(pivot-.29),y,lerp(front,z,.21)),
    new V3(side*pivot,y,lerp(front,z,.59)),
    new V3(side*pivot,y,z),
  ];
  if(id===11 || id===33) {
    const clasp=root.getObjectByName('forged-saddle');
    const metal=clasp instanceof THREE.Mesh ? clasp.material : mats.hardware;
    const crook=[
      new V3(side*(x-.18),y,front),
      new V3(side*lerp(x,pivot,.38),y+.04,lerp(front,z,.09)),
      new V3(side*(pivot-.61),y+.22,lerp(front,z,.21)),
      new V3(side*(pivot-.07),y+.31,lerp(front,z,.47)),
      new V3(side*pivot,y+.19,z),
    ];
    add(root,'rolled-lug',strip(crook,id===11?2.75:2.94,2.2,.13,16),metal);
    const screw=add(root,'lug-screw',new THREE.CylinderGeometry(.63,.66,.34,12),metal);
    screw.position.set(side*(pivot-.31),y+.25,lerp(front,z,.34)+1.12);
    screw.rotation.x=Math.PI/2;
    const slot=add(root,'lug-slot',new THREE.BoxGeometry(.86,.135,.08),
      new THREE.MeshStandardMaterial({color:'#242127',roughness:.46}));
    slot.position.copy(screw.position);
    slot.position.z+=.17;
    slot.rotation.z=side*-.35;
  } else if(id===99) {
    for(const offset of [-1,0,1]) {
      const band=rail.map(p=>new V3(p.x,p.y+offset*1.4,p.z));
      add(root,'hinge-band',strip(band,1.34,2.3,.12,11),mats.front);
    }
  } else {
    add(root,'hinge-elbow',strip(rail,height,fine?1.84:2.18,.1,14),mats.front);
  }
}
