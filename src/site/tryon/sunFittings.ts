import * as THREE from 'three';
import type { SunProfile } from './sunProfile';

type XY = THREE.Vector2;
type Sag = (x: number, y: number) => number;
type Materials = { front: THREE.Material; hardware: THREE.Material };
const { Vector3: V3, MathUtils: { lerp, smoothstep } } = THREE;

// Visual landmarks from the levelled front and three-quarter product shots.
// Heights are fractions above the lens centre, rail reach is half the rail
// as a fraction of frame width. Other dimensions are in model mm.
type Fitting = {
  saddle: [height:number, rise:number, gauge:number, cut?:'pilot'|'strap'|'clasp'|'beaded'|'brow'|'step'];
  rail?: [reach:number, gauge:number, lift:number, end?:'shoe'|'swept'|'flat'];
  lug?: [height:number, gauge:number, end?:'point'|'square'|'rolled'|'ribbed'];
  pad?: [seat:number, drop:number, length:number, angle:number, inset:number];
};
const fittings:Partial<Record<number,Fitting>> = {
  3: { saddle:[.218,.35,1.29], lug:[.168,5.32,'square'], pad:[.016,3.1,12.1,.32,1.03] },
  34:{ saddle:[.236,5.31,.92,'pilot'], rail:[.159,.95,-1.12], lug:[.101,2.38,'rolled'], pad:[.021,5.15,15.3,.52,1.1] },
  35:{ saddle:[.185,.27,1.47,'clasp'], rail:[.197,1.28,.21], lug:[.175,2.84], pad:[.061,3.34,13.3,.29,.91] },
  36:{ saddle:[.235,3.28,.88,'pilot'], rail:[.224,1.02,.38,'shoe'], lug:[.217,2.79], pad:[.003,3.16,12.7,.55,.49] },
  37:{ saddle:[.231,2.63,.82,'pilot'], rail:[.147,.91,-1.08,'flat'], lug:[.215,2.63], pad:[-.01,3.3,12.2,.62,.68] },
  56:{ saddle:[.228,3.01,.84,'pilot'], rail:[.219,.98,.41,'shoe'], lug:[.204,2.67], pad:[.008,3.24,12.6,.54,.51] },
  57:{ saddle:[.287,1.63,1.47], lug:[.206,2.68,'rolled'], pad:[.048,2.31,14.41,.35,.47] },
  61:{ saddle:[.373,-.21,4.72,'brow'], pad:[.092,3.35,14.1,.27,.62] },
  63:{ saddle:[.395,-.97,1.43,'strap'], lug:[.191,2.97,'rolled'], pad:[.022,2.61,12.48,.5,.64] },
  66:{ saddle:[.264,.67,1.69,'clasp'], rail:[.256,1.55,.22], lug:[.247,3.03,'rolled'], pad:[.032,3.4,13.5,.41,.67] },
  69:{ saddle:[.238,.39,1.58], pad:[.019,2.9,13.83,.43,2.53] },
  72:{ saddle:[.163,.28,1.12], lug:[.139,2.94,'square'], pad:[-.011,2.98,12.25,.6,.77] },
  76:{ saddle:[.263,1.96,1.82,'beaded'], lug:[.24,2.55,'rolled'], pad:[.02,2.65,12.6,.49,1.08] },
  77:{ saddle:[.219,1.52,1.74,'beaded'], lug:[.211,2.42,'rolled'], pad:[-.03,3.05,12.72,.54,1.57] },
  80:{ saddle:[.235,2.72,.86,'pilot'], rail:[.144,.92,-1.13,'flat'], lug:[.22,2.77], pad:[.006,3.41,12.51,.63,.71] },
  86:{ saddle:[.242,1.13,1.32,'step'], rail:[.231,1.64,.14,'swept'], lug:[.172,4.28,'square'], pad:[-.009,3.11,13.4,.56,.53] },
  88:{ saddle:[.241,.05,1.08], rail:[.209,.91,.64], lug:[.205,2.96,'square'], pad:[.025,2.61,12.5,.42,.61] },
  89:{ saddle:[.389,-.63,1.93,'strap'], lug:[.213,2.67,'rolled'], pad:[.019,3.26,12.3,.45,.73] },
  90:{ saddle:[.267,.43,1.04,'clasp'], lug:[.217,2.79,'rolled'], pad:[.035,2.98,12.19,.51,.86] },
  91:{ saddle:[.227,2.79,1.07,'pilot'], rail:[.221,1.12,.46,'shoe'], lug:[.208,2.96,'square'], pad:[.042,3.22,13.53,.47,.72] },
  92:{ saddle:[.248,.28,1.54,'clasp'], rail:[.225,1.21,-.93,'flat'], lug:[.181,3.51,'square'], pad:[.014,3.05,12.68,.28,.86] },
  93:{ saddle:[.227,1.04,2.04], rail:[.263,1.32,.65,'swept'], lug:[.123,3.46,'square'] },
  94:{ saddle:[.193,3.35,.83,'pilot'], rail:[.217,1.34,.14,'flat'], lug:[.231,2.72,'rolled'], pad:[.027,3.21,13.42,.56,.78] },
  95:{ saddle:[.257,.47,1.04], rail:[.216,1.31,.29,'shoe'], lug:[.228,2.76,'point'], pad:[.021,3.09,12.64,.54,.73] },
  97:{ saddle:[.236,.51,1.17], rail:[.235,.94,.71], lug:[.199,2.88,'square'], pad:[.013,3.1,13.8,.39,.67] },
  98:{ saddle:[.253,.41,1.07], rail:[.215,1.34,.29,'shoe'], lug:[.226,2.83,'point'], pad:[.025,3.2,12.68,.54,.76] },
  99:{ saddle:[.268,.05,2.27], rail:[.206,1.46,-.54,'flat'], lug:[.218,4.21,'ribbed'], pad:[.029,3.25,12.66,.53,.73] },
  100:{ saddle:[.348,-.08,2.86,'brow'], pad:[.015,3.44,13.62,.31,.78] },
};

// The temple and front share the same pin axis, even after a size change.
export function wireHingeRatio(id:number) {
  return fittings[id]?.lug?.[0];
}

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

function add<T extends THREE.BufferGeometry>(root: THREE.Group, name: string, g: T, material: THREE.Material) {
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

// Soft-edged rolled strip. Align the section with the frame instead of
// allowing Frenet-frame twist near a flattened elbow or inflection.
function strip(points: THREE.Vector3[], height: number, depth: number, flare = 0, steps = 28, pointed = false) {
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
    const weight=pointed ? .071+.929*smoothstep(t,0,.203) : 1+flare*smoothstep(Math.abs(2*t-1),.57,1);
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
  const [reach,gauge,offset,end]=fittings[id]?.rail ?? [.2,1.1,0];
  // Short flat bars finish precisely where the brow curves down. Never
  // force the tips down to a fixed span over a steep pilot lens.
  const target=h*.5+offset;
  const span=shield ? 32.3 : Math.max(atHeight(points,Math.min(h*.479,target-.39),false)+.68,
    Math.min(d.frameWidth*reach,d.lensWidth*.8+d.bridgeWidth*.5));
  function crown(x:number) {
    let y=-Infinity;
    for(let i=0;i<points.length;i++) {
      const p=points[i], q=points[(i+1)%points.length];
      if ((p.x > x)!==(q.x > x)) y=Math.max(y,lerp(p.y,q.y,(x-p.x)/(q.x-p.x)));
    }
    return Number.isFinite(y)?y:h/2;
  }
  const seat=crown(span)+(shield?.32:profile.style.thick*.64);
  const y=end==='flat' ? Math.max(target,seat-gauge*.72) : Math.max(target,seat+.16);
  const rail=[-1,-.968,-.87,-.6,-.23,0,.23,.6,.87,.968,1].map(t=>{
    const x=t*span;
    const bend=end==='swept'?.76:end==='flat'?.58:.87;
    const lift=lerp(shield?crown(Math.abs(x))+1.19:y,seat,smoothstep(Math.abs(t),shield?.925:bend,1));
    const z=shield?sag(x,lift)-.18:lerp(sag(span,seat),sag(0,y)+1.12,1-t*t);
    return new V3(x,lift,z);
  });
  const flare=end==='swept'?.45:end==='shoe'?.18:.08;
  add(root,'brow-rail',strip(rail,shield?2.42:gauge,shield?2.55:gauge+.65,flare,42),metal);
  // On the stepped pilot frames the rail is folded over two short shoes,
  // with a rounded stop just above each weld.
  if(end==='shoe') for(const side of [-1,1]) {
    const foot=[-4.3,-2.6,-1.3,-.64,0].map(dx=>{
      const x=span+dx, yy=lerp(y,seat+.24,smoothstep(dx,-4.3,0));
      return new V3(side*x,yy,sag(x,yy)+.14);
    });
    add(root,'rail-shoe',strip(foot,gauge+.23,2.05,.08,8),metal);
    const stop=add(root,'rail-stop',new THREE.CylinderGeometry(.87,.73,.57,12),metal);
    stop.position.copy(foot[3]);
    stop.position.y+=gauge/2+.21;
  }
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

// The round silver and blue geometric bridges carry a pair of milled
// borders. Vary the radius of one continuous wire rather than placing
// dozens of sphere meshes along each edge.
function milledEdge(rail:THREE.Vector3[], radius:number) {
  const curve=new THREE.CatmullRomCurve3(rail);
  const steps=Math.round(curve.getLength()/.61)*2;
  const g=new THREE.TubeGeometry(curve,steps,radius,6);
  const p=g.attributes.position;
  for(let k=1;k<steps;k+=2) {
    const c=curve.getPointAt(k/steps);
    for(let j=0;j<=6;j++) {
      const i=k*7+j;
      p.setXYZ(i,lerp(c.x,p.getX(i),.54),lerp(c.y,p.getY(i),.54),lerp(c.z,p.getZ(i),.54));
    }
  }
  g.computeVertexNormals();
  return g;
}

// Silhouettes observed in the shop fronts. The older aviators have a
// narrow inverted-U saddle, the geometric wires a flatter forged strap.
function saddle(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, metal: THREE.Material) {
  const {id, dims: d, style: s} = profile;
  const [ratio,rise,gauge,cut]=fittings[id]?.saddle ?? [.21,.74,1.22];
  const arch=cut==='pilot', high=cut==='strap', brow=cut==='brow';
  const y=d.lensHeight*ratio;
  const x=brow ? d.bridgeWidth*.5-2.68 : atHeight(points,y,false)-(id===69?2.14:s.thick*.36);
  const knots=arch?[0,.47,.73,.86,.938,.977,1]:[0,.26,.48,.66,.82,.94,1];
  const rail=knots.slice(1).reverse().map(t=>-t).concat(knots).map(t=>{
    const u=Math.abs(t);
    const v=arch?Math.sqrt(Math.max(0,1-u**(id===34?3.6:6)))
      :cut==='step'?1-smoothstep(u,.34,.87)
      :cut==='beaded'?Math.cos(t*Math.PI*.5)**2 : 1-t*t;
    const yy=y+rise*v;
    const xx=x*t;
    return new V3(xx,yy,lerp(sag(x,y),sag(0,yy)+(arch?.94:1.43),1-t*t)+(brow?.61:.12));
  });
  const flare=high?.96:arch?.17:brow?.07:cut==='beaded'?-.14:id===93?.48:.14;
  add(root,'metal-bridge',strip(rail,gauge,brow?3.18:high?2.64:1.87,flare),metal);
  if(cut==='clasp') {
    for (const p of [rail[0],rail[rail.length-1]]) {
      const shoulder=add(root,'bridge-ferrule',new THREE.SphereGeometry(1,12,8),metal);
      shoulder.position.copy(p);
      shoulder.position.x*=.931;
      shoulder.scale.set(1.27,gauge*.79,1.09);
    }
  }
  // Follow the inner rim down from the bridge to form the small folded
  // mounting tabs. Free-hanging cylinders leave a gap on the round frames.
  if(cut==='beaded' || cut==='step' || arch || cut==='clasp') {
    const drop=cut==='beaded'?(id===76?5.3:3.73):arch?(id===34?3.24:1.83):cut==='step'?3.67:1.94;
    for(const side of [-1,1]) {
      const tab=[0,.16,.43,.68,.89,1].map(t=>{
        const yy=y-drop*t;
        const xx=side*(atHeight(points,yy,false)-s.thick*.83);
        return new V3(xx,yy,sag(xx,yy)-.24);
      });
      add(root,'bridge-tab',strip(tab,arch?.89:1.19,1.65,-.22,10),metal);
    }
  }
  if(id===76) for(const sign of [-1,1]) {
    const bead=rail.map(p=>new V3(p.x,p.y+sign*.68,p.z+.83));
    add(root,'bridge-milgrain',milledEdge(bead,.204),metal);
  }
  if(brow) {
    // Both gold bridges have a recessed swallowtail panel, with an extra
    // raised outer border on the broad D061.
    const curve=new THREE.CatmullRomCurve3(rail);
    for(const j of [-1,1]) {
      const points=[-.64,-.76,-.54,-.21,0,.21,.54,.76,.64].map((t,i)=>{
        const p=curve.getPointAt(.5+t*.5);
        p.y+=j*(i===0 || i===8 ? 0 : id===61?.94:.78);
        p.z+=1.54;
        return p;
      });
      add(root,'bridge-bead',path(points,.196),metal);
      if(id===61) {
        const line=rail.map(p=>new V3(p.x,p.y+j*gauge*.445,p.z+1.28));
        add(root,'bridge-bead',path(line,.32),metal);
      }
    }
  }
}

// Three's sphere duplicates a vertex at both ends of the UV seam and one
// pole vertex has no incident triangle. Restore smooth normals after shaping
// the silicone, so a moving highlight doesn't break along those joins.
function padNormals(g: THREE.SphereGeometry) {
  g.computeVertexNormals();
  const {widthSegments:w,heightSegments:h}=g.parameters;
  const n=g.attributes.normal;
  const v=new V3();
  for(let i=0;i<=h;i++) {
    const row=i*(w+1);
    if(!i || i===h) {
      for(let j=0;j<=w;j++) n.setXYZ(row+j,0,i?-1:1,0);
    } else {
      v.fromBufferAttribute(n,row).add(new V3().fromBufferAttribute(n,row+w)).normalize();
      n.setXYZ(row,v.x,v.y,v.z);
      n.setXYZ(row+w,v.x,v.y,v.z);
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
  const [seat,drop,length,angle,inset]=fittings[profile.id]?.pad ?? [0,3.92,12.84,.37,.7];
  const silicone=new THREE.MeshPhysicalMaterial({
    color:shield?'#efece6':profile.id===77?'#c4b694':'#c8c5c2',transparent:true,
    opacity:shield?.37:.47,roughness:.18,depthWrite:false,clearcoat:.65,
  });
  const seatHeight=shield?-1:profile.dims.lensHeight*seat;
  for (const side of [-1,1]) {
    const x=side*atHeight(points,seatHeight,false);
    const z=sag(x,seatHeight);
    const px=shield?x+side*1.1 : side*(profile.dims.bridgeWidth*.5-inset);
    const py=seatHeight-(shield?4.62:drop);
    const pz=z-(shield?5.5:profile.id===69?10.2:7.13+length*.14);
    const pad=add(root,'nose-pad',new THREE.SphereGeometry(1,18,12),silicone);
    pad.position.set(px,py,pz);
    pad.scale.set(1.19,shield?7.7:length*.5,3.14);
    pad.rotation.z=side*(shield?.47:angle);
    pad.rotation.y=-side*.34;
    if(!shield) {
      // Soft silicone: a flat bearing face and a curled lower lip.
      const p=pad.geometry.attributes.position;
      for(let i=0;i<p.count;i++) {
        const v=p.getY(i);
        p.setXYZ(i,p.getX(i)*(1+.1*v)+side*.57*v*v,
          Math.sign(v)*Math.pow(Math.abs(v),.83),p.getZ(i)*(1+.12*v));
      }
      padNormals(pad.geometry);
      pad.rotation.order='ZYX';
      pad.rotation.x=.08;
    }
    const plate=add(root,'nose-pad-insert',new THREE.SphereGeometry(1,12,8),metal);
    plate.position.set(px+side*.45,py,pz);
    plate.scale.set(.64,2.62,1.14);
    plate.rotation.copy(pad.rotation);
    const stud=add(root,'pad-pivot',new THREE.CylinderGeometry(.95,.95,1.49,12),metal);
    stud.position.set(px+side*1.04,py,pz);
    stud.rotation.z=Math.PI/2+side*(shield?.37:angle);
    const arm=shield ? [
      new V3(x,seatHeight,z-.48), new V3(x+side*.26,seatHeight,z-2.25),
      new V3(px+side*1.72,py+3.29,pz+.82),
      new V3(px+side*1.96,py+1.3,pz), stud.position.clone(),
    ] : [
      new V3(x,seatHeight,z-.48),new V3(x+side*.47,seatHeight,z-2.29),
      new V3(x+side*1.01,seatHeight+.54,z-3.41),
      new V3(x+side*1.22,seatHeight+1.96,z-4.71),
      new V3(px+side*1.35,seatHeight+1.47,pz+1.02),
      new V3(px+side*1.22,py+1.88,pz),stud.position.clone(),
    ];
    add(root,'pad-wire',path(arm,.47),metal);
  }
}

// Geometric gold (D011/D057) and gunmetal (D033) share a split saddle:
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
  const fitting=fittings[profile.id];
  const [height,rise,gauge]=fitting?.saddle ?? (black?[.289,1.24,1.65]:[.312,1.62,1.43]);
  const y=h*height;
  const x=atHeight(points,y,false);
  // The bridge dips slightly before flaring back into each rim.
  const knots=[0,.24,.49,.69,.8,.87,.94,1];
  const arch=knots.slice(1).reverse().map(t=>-t).concat(knots).map(t=>{
    const u=Math.abs(t),xx=t*x;
    const yy=y+rise*Math.cos(Math.min(1,u/.84)*Math.PI/2)**2
      -.18+.48*smoothstep(u,.8,1);
    return new V3(xx,yy,sag(xx,yy)+.21+(1-u*u)*1.28);
  });
  add(root,'forged-saddle',strip(arch,gauge,1.73,.1,32),metal);
  for (const s of [-1,1]) {
    const edge=arch.map(p=>new V3(p.x,p.y+s*gauge*.33,p.z+.757));
    add(root,'bridge-rolled-edge',profile.id===57?milledEdge(edge,.19):path(edge,.17),metal);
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
    const [seat,drop,length,angle,inset]=fitting?.pad ??
      (black?[.012,2.18,14.96,.31,.26]:[.053,2.11,14.02,.335,.54]);
    const sy=h*seat;
    const sx=side*atHeight(points,sy,false);
    const sz=sag(sx,sy)-.62;
    const px=side*(profile.dims.bridgeWidth/2-inset);
    const py=sy-drop;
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
        Math.sign(v)*Math.pow(Math.abs(v),.77)*length*.5,
        pos.getZ(i)*radius*3.32);
    }
    padNormals(geometry);
    const pad=add(root,'clear-pad',geometry,silicone);
    pad.position.set(px,py,pz);
    pad.rotation.order='ZYX';
    pad.rotation.z=side*angle;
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

// D069: a thin polished line stands proud of the marbled laminate on the
// crown. Use the same varying stock width as the acetate bezel, then sweep
// the fitting down the outside to meet the temple, fading into the rim.
function browWire(root:THREE.Group, points:XY[], profile:SunProfile, sag:Sag, metal:THREE.Material) {
  const {lensWidth:w,lensHeight:h,bridgeWidth:b}=profile.dims;
  const centre=(w+b)*.5;
  const top=points.map((p,i)=>{
    const delta=points[(i+1)%points.length].clone().sub(points[(i+points.length-1)%points.length]).normalize();
    const outside=smoothstep(Math.abs(p.x)-centre,w*.21,w*.48);
    const lift=smoothstep(p.y/h,-.25,.4);
    const inset=profile.style.thick*(.73+.44*lift+.33*outside*lift)-.26;
    const x=p.x+delta.y*inset, y=p.y-delta.x*inset;
    return new V3(x,y,sag(x,y)+.64);
  });
  const arc=top.filter(p=>p.y>h*(p.x>centre?.105:.42))
    .sort((a,b)=>Math.atan2(b.y,b.x-centre)-Math.atan2(a.y,a.x-centre));
  if(arc.length<3) return;
  // Sink both tube ends into the laminate so no open tip is exposed.
  for(const p of [arc[0],arc[arc.length-1]]) {
    const inward=new THREE.Vector2(centre-p.x,-p.y).setLength(.91);
    p.x+=inward.x;
    p.y+=inward.y;
    p.z=sag(p.x,p.y)+.31;
  }
  for(const side of [-1,1]) {
    const rail=arc.map(p=>new V3(side*p.x,p.y,p.z));
    add(root,'brow-wire',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail),42,.52,10),metal);
  }
}

export function bridge(root: THREE.Group, points: XY[], profile: SunProfile, sag: Sag, mats: Materials) {
  const {style:s,id}=profile;
  if(id===11 || id===33 || id===57) return geometricFittings(root,points,profile,sag,mats);
  const metal = s.rim==='brow' || id===69 ? mats.hardware : mats.front;
  if(id===69) browWire(root,points,profile,sag,metal);
  if(s.rim==='shield' || s.bridge==='double') topRail(root,points,profile,sag,metal);
  if(s.rim!=='shield') saddle(root,points,profile,sag,metal);
  pads(root,points,profile,sag,metal);
}

// A short swaged elbow turns into the actual hinge pivot. A box spanning
// the full gap leaves an exposed rectangular slab in the side views.
export function wireLug(root: THREE.Group, side: number, x: number, edge: number, y: number, sag: Sag, profile: SunProfile, mats: Materials) {
  const id=profile.id;
  const [,height,end]=fittings[id]?.lug ?? [0,2.24,undefined];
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
  if(id===11 || id===33 || id===57) {
    const clasp=root.getObjectByName('forged-saddle');
    const metal=clasp instanceof THREE.Mesh ? clasp.material : mats.hardware;
    const crook=[
      new V3(side*(x-.18),y,front),
      new V3(side*lerp(x,pivot,.38),y+.04,lerp(front,z,.09)),
      new V3(side*(pivot-.61),y+.22,lerp(front,z,.21)),
      new V3(side*(pivot-.07),y+.31,lerp(front,z,.47)),
      new V3(side*pivot,y+.19,z),
    ];
    add(root,'rolled-lug',strip(crook,id===11?2.75:id===57?height:2.94,2.2,.13,16),metal);
    const screw=add(root,'lug-screw',new THREE.CylinderGeometry(.63,.66,.34,12),metal);
    screw.position.set(side*(pivot-.31),y+.25,lerp(front,z,.34)+1.12);
    screw.rotation.x=Math.PI/2;
    const slot=add(root,'lug-slot',new THREE.BoxGeometry(.86,.135,.08),
      new THREE.MeshStandardMaterial({color:'#242127',roughness:.46}));
    slot.position.copy(screw.position);
    slot.position.z+=.17;
    slot.rotation.z=side*-.35;
  } else if(end==='ribbed') {
    for(const offset of [-1,0,1]) {
      const band=rail.map(p=>new V3(p.x,p.y+offset*height/3,p.z));
      add(root,'hinge-band',strip(band,height*.306,2.3,.03,11),mats.front);
    }
  } else if(end==='point') {
    // The two flat-topped pilots have little dart-shaped endpieces: the
    // point crosses the rim in front of the glass, not through it.
    const crook=[
      new V3(side*(x-1.9),y,sag(x-1.9,y)+1.35),
      new V3(side*(x-.43),y,sag(x-.43,y)+1.24),
      new V3(side*(x+1.05),y,sag(x+1.05,y)+.86),
      new V3(side*(pivot-.41),y,front-.29),
      new V3(side*pivot,y,z+1.12),rail[4],
    ];
    add(root,'spear-lug',strip(crook,height,1.84,0,23,true),mats.hardware);
  } else {
    const rolled=end==='rolled';
    const square=end==='square';
    const depth=id===101?1.84:square?2.38:rolled?2.05:2.18;
    if(rolled) {
      rail[1].z=front+.06;
      rail[2].x=side*(pivot-.52);
      rail[2].y+=.27;
      rail[3].y+=.23;
    }
    if(square) {
      rail[1].z=front;
      rail[2].x=side*(pivot-.12);
    }
    add(root,'hinge-elbow',strip(rail,height,depth,square?.025:.1,14),mats.front);
    if(rolled || id===72) {
      const head=add(root,'lug-screw',new THREE.CylinderGeometry(.62,.68,.29,12),mats.hardware);
      head.position.copy(rail[1]);
      head.position.y+=height*.5+.07;
      const slot=add(root,'lug-slot',new THREE.BoxGeometry(.88,.069,.144),
        new THREE.MeshStandardMaterial({color:'#242322',roughness:.49}));
      slot.position.copy(head.position);
      slot.position.y+=.145;
      slot.rotation.y=side*.65;
    }
  }
}
