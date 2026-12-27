import * as THREE from 'three';
import type { SunProfile } from './sunProfile';

type XY = THREE.Vector2;
type Sag = (x:number, y:number) => number;
const V = THREE.Vector2;
const {smoothstep} = THREE.MathUtils;

// A single lens blank is seated behind a rolled edge. The front and rear
// caps share the boundary of the bevel (no overlapping endpieces or tubes).
function cutBlank(outer:XY[], holes:XY[][], sag:Sag, depth:number, roll:number, saddle:number) {
  const pos:number[] = [], indices:number[] = [], uv:number[] = [];
  const loops = [outer,...holes].map((p,i) =>
    THREE.ShapeUtils.isClockWise(p) === (i===0) ? [...p].reverse() : p);
  const shoulders = loops.map(loop => loop.map((p,i) => {
    const n = loop.length;
    const a = p.clone().sub(loop[(i+n-1)%n]).normalize();
    const b = loop[(i+1)%n].clone().sub(p).normalize();
    const d = a.add(b).normalize();
    return new V(-d.y,d.x).multiplyScalar(roll/Math.max(.65,d.dot(b)));
  }));
  // Sweep a quarter-circle to each flat; the underside grows into a
  // gently radiused integral nose rest instead of intersecting ellipsoids.
  const cross = [[1,0],[.617,.076],[.293,.293],[.076,.617],[0,1]];
  const rings = [...cross,...cross.slice().reverse()];
  const stride = loops.reduce((n,l)=>n+l.length,0);
  function vertex(x:number,y:number,z:number) {
    const seat = saddle && Math.exp(-((Math.abs(x)-saddle)**2/24+(y+4)**2/62));
    const centre = sag(x,y);
    pos.push(x,y,centre + z - 4.6*seat*smoothstep(-z,0,depth*.55));
    uv.push(x/64+.5,y/64+.5);
    return pos.length/3-1;
  }
  const face:XY[][] = [];
  rings.forEach(([inset,drop],j)=>{
    const z = (j<cross.length?1:-1)*(depth/2-drop*roll)-.27;
    loops.forEach((loop,k)=>{
      if (!j) face[k]=[];
      loop.forEach((p,i)=>{
        const point = p.clone().addScaledVector(shoulders[k][i],inset);
        const a = vertex(point.x,point.y,z);
        if (j===0) face[k].push(point);
        else {
          const b = i===loop.length-1 ? a-i : a+1;
          indices.push(a-stride,a,b, a-stride,b,b-stride);
        }
      });
    });
  });
  // Long triangles across the bridge would flatten the camber. Split
  // shared diagonals identically on both sides, never the bevel boundary.
  const boundary = new Set<number>();
  const key = (a:number,b:number) => Math.min(a,b)*65536+Math.max(a,b);
  let start = 0;
  for (const loop of face) {
    loop.forEach((_,i)=>boundary.add(key(start+i,start+(i+1)%loop.length)));
    start += loop.length;
  }
  const triangles = THREE.ShapeUtils.triangulateShape(face[0],face.slice(1));
  for (const side of [1,-1]) {
    const base = side===1?0:(rings.length-1)*stride;
    const mids = new Map<number,number>();
    const distance = (a:number,b:number) => boundary.has(key(a-base,b-base)) && a<base+stride && b<base+stride ? 0 :
      (pos[3*a]-pos[3*b])**2+(pos[3*a+1]-pos[3*b+1])**2;
    function split(a:number,b:number,c:number) {
      const ab=distance(a,b),bc=distance(b,c),ca=distance(c,a);
      if (Math.max(ab,bc,ca)<31) {
        if (side>0) indices.push(a,b,c); else indices.push(a,c,b);
        return;
      }
      if (bc>=ca && bc>ab) [a,b,c]=[b,c,a];
      else if (ca>ab) [a,b,c]=[c,a,b];
      const id = key(a,b);
      let mid = mids.get(id);
      if (mid===undefined) {
        mid = vertex((pos[3*a]+pos[3*b])/2,(pos[3*a+1]+pos[3*b+1])/2,side*depth/2-.27);
        mids.set(id,mid);
      }
      split(a,mid,c);
      split(mid,b,c);
    }
    for (const [a,b,c] of triangles) split(a+base,b+base,c+base);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Slender triangles between cutouts would bias the normal toward the
  // bevel. Use the analytic camber to keep long highlights continuous.
  const normals=geometry.getAttribute('normal');
  for(let i=0;i<normals.count;i++) {
    const x=pos[3*i],y=pos[3*i+1];
    const z=pos[3*i+2]-sag(x,y);
    if(Math.abs(z-depth*.5+.27)>.0001)continue;
    const n=new THREE.Vector3(sag(x-.1,y)-sag(x+.1,y),sag(x,y-.1)-sag(x,y+.1),.2).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  return geometry;
}

function soften(coords:number[][], closed=false) {
  let pts=coords.map(([x,y])=>new V(x,y));
  for(let k=0;k<3;k++){
    const smoothed:XY[]=[];
    if(!closed)smoothed.push(pts[0]);
    for(let i=0;i<pts.length-(closed?0:1);i++){
      const p=pts[i],q=pts[(i+1)%pts.length];
      smoothed.push(p.clone().lerp(q,.25),p.clone().lerp(q,.75));
    }
    if(!closed)smoothed.push(pts[pts.length-1]);
    pts=smoothed;
  }
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p.x,p.y,0)),closed);
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/.95));
  if(closed)points.pop();
  return points.map(v=>new V(v.x,v.y));
}

function offset(loop:XY[], width:(p:XY)=>number) {
  return loop.map((p,i)=>{
    const d=loop[(i+1)%loop.length].clone().sub(loop[(i+loop.length-1)%loop.length]).normalize();
    return p.clone().addScaledVector(new V(d.y,-d.x),width(p));
  });
}

function mirror(p:XY) {return new V(-p.x,p.y);}

// Landmarks from the matched catalogue fronts (half frame, image levelled).
// Retain the flat tabletop, chamfered edges and ear flare, not just lens shape.
const family = [8,9,10,12,14,20,53];
function signature({dims:d,id}:SunProfile) {
  const w=d.lensWidth, h=d.lensHeight, gap=d.bridgeWidth*.5;
  const edge=d.frameWidth/2;
  if (family.includes(id)) {
    const u=gap+w;
    return [
      [0,.513*h],[5,.513*h],[gap+10,.579*h],[u-20,.595*h],[u-5,.585*h],
      [edge-1,.526*h],[edge,.518*h],[edge-1.4,.30*h],[edge-1.8,.292*h],
      [u+3.6,.222*h],[u+2,.085*h],[u+.6,-.22*h],[u-6,-.436*h],
      [u-20,-.548*h],[u-35,-.57*h],[gap+5,-.48*h],[gap-.1,-.16*h],
      [gap-2.6,.154*h],[gap-3.5,.219*h],[2.1,.249*h],[0,.249*h],
    ];
  }
  if (id===49) return [
    [0,10.8],[4,10.8],[29,18.7],[37,19.2],[edge-1,17.4],[edge,16.9],[edge-1,-1.1],
    [edge-1.3,-1.7],[42,-16.1],[39,-16.6],[17,-16.9],[13,-15.9],[9,-10],
    [4.1,.7],[3.6,1.7],[0,1.7],
  ];
  if (id===17) return [
    [0,24.1],[27,24.2],[50,24.7],[61,22.8],[65,20.6],[68,15.4],[edge,14.4],
    [edge,10],[edge-3,7.8],[66,1],[62,-16],[58,-20.5],[46,-23.3],
    [29,-24.8],[21,-22.5],[14,-14],[5,4.7],[3.7,6.1],[0,6.1],
  ];
}

function milledOutline(profile:SunProfile, points:XY[], hinge:number) {
  const {style:s,dims:d,id}=profile;
  const h=d.lensHeight, w=d.lensWidth, gap=d.bridgeWidth/2, edge=d.frameWidth/2;
  const rim=offset(points,p=>{
    const lift=smoothstep(p.y/h,-.36,.42);
    return s.thick*(.66+lift*.45);
  }).reverse();
  const topBar=s.bridge==='bar'||s.bridge==='double';
  const key=s.bridge==='keyhole';
  // Bridge crown and underside measured relative to the optical centres.
  const high=[16,21,22,23,26,28,30,32,47,54,55,58,82,83,87].includes(id);
  const flat=[15,18,24,38,39,44,45,48,51,52,62,65,67,70,71,74].includes(id);
  const lift = topBar ? .5*h+s.thick : key ? h*.442 : h*(high?.495:flat?.414:.36);
  const arch = key ? .256*h : s.bridge==='double' ? .133*h : s.bridge==='bar' ? h*.193 : h*(high?.218:flat?.158:.134);
  const outerH=s.arm==='wide'?6.6:s.arm==='wire'?3.6:4.6;
  const half=signature(profile);
  let right:XY[];
  if(half) {
    right=soften(half);
  } else {
    const start=rim.findIndex((p,i)=>p.x>gap+w*.17 && p.y>0 && rim[(i+rim.length-1)%rim.length].x<=gap+w*.17);
    const sorted=rim.slice(start).concat(rim.slice(0,start));
    const contour:number[][]=[[0,lift],[4,lift]];
    if(!topBar)contour.push([gap+1,lift+(high?.03:.05)*h]);
    const low=hinge-outerH;
    const corner=hinge+outerH+(high?1.9:0);
    const flared=[1,2,4,5,6,39,46,48,50,52,65,67,71,74,75,79].includes(id);
    let hasEar=false;
    for(const {x,y} of sorted){
      if(!hasEar && x>gap+.78*w && y<=corner) {
        contour.push([edge-.25,corner+(flared?1.25:0)],[edge+.12,corner-.6],[edge-1.15,low+.38]);
        if(!flared)contour.push([edge-1.8,low]);
        hasEar=true;
      }
      if(!hasEar){
        if(x>gap+w*.17 && x<gap+w*.966) {
          contour.push([x,topBar && x<gap+w*.74 ? Math.max(y,lift-.5) : y]);
        }
      }else if(x>gap+w*.5) {
        if(y<low-(flared?4:2.2))contour.push([x,y]);
      }else if (y<(key?-.135*h:-.045*h))contour.push([x,y]);
      else break;
    }
    const nose=Math.max(3.6,gap-s.thick);
    if(key)contour.push([nose-1.7,-1],[nose-1.9,1.5],[nose+.4,4],[nose,arch-1.2],[nose-2,arch]);
    else contour.push([nose,arch-2.3],[nose-1.4,arch-.3],[nose-3,arch]);
    contour.push([0,arch]);
    right=soften(contour);
  }
  return right.concat(right.slice(1,-1).reverse().map(mirror));
}

// Compensate for foreshortening and small differences between colourways.
// Enforce a minimum lip at the lens seat, including on the underside.
function fitLip(outer:XY[],lens:XY[],min:number) {
  const axis=lens.map((p,i)=>{
    const d=lens[(i+1)%lens.length].clone().sub(p).normalize();
    return new V(d.y,-d.x);
  });
  const gap=outer.map(p=>{
    const x=Math.abs(p.x);
    let best=-Infinity, at=0;
    for(let i=0;i<lens.length;i++){
      const n=axis[i],q=lens[i],r=(x-q.x)*n.x+(p.y-q.y)*n.y;
      if(r>best){best=r;at=i;}
    }
    const dir=axis[at].clone();
    dir.x*=Math.sign(p.x);
    return dir.multiplyScalar(Math.max(0,min-best));
  });
  for(let i=0;i<outer.length;i++) {
    for(let j=-3;j<=3;j++)outer[i].addScaledVector(gap[(i+j+gap.length)%gap.length],(4-Math.abs(j))/16);
  }
}

export function millFront(profile:SunProfile, lenses:XY[][], sag:Sag, hinge:number) {
  const {dims:d,style:s,id}=profile;
  const outer=milledOutline(profile,lenses[0],hinge);
  fitLip(outer,lenses[0],s.thick*.56);
  const holes=lenses.map(l=>offset(l,()=>-.24));
  if(s.bridge==='double'){
    const h=d.lensHeight;
    const y=h*(id===59?.224:id===84?.31:.272);
    const t=h*.475;
    const u=d.bridgeWidth*.5-.27;
    const clip=soften([[-u,t],[-u+2,t],[u-2,t],[u,t],[u-.65,t-1.8],[u*.54,y],
      [u*.54-1,y],[-u*.54+1,y],[-u*.54,y],[-u+.65,t-1.8]],true);
    fitLip(clip,lenses[0],2.2);
    holes.push(clip);
  }
  return cutBlank(outer,holes,sag,s.arm==='wide'?5.5:4.65,.55,d.bridgeWidth/2-2);
}

// Clubmaster: a broad swept cap wraps the top of the *metal* lens hoop
// then flows into the hinge. D061 has a deeper, squared-off twin-pin lug.
export function browCaps(profile:SunProfile,lens:XY[],sag:Sag) {
  const tall=profile.id===61;
  const {lensHeight:h,lensWidth:w,bridgeWidth,frameWidth}=profile.dims;
  const edge=frameWidth*.5,x=bridgeWidth*.5;
  const top=offset(lens,()=>-.12);
  const bottom = (tall?-.04:.18)*h;
  const from=top.findIndex((p,i)=>p.x>x+w/2 && p.y>bottom && top[(i+top.length-1)%top.length].y<=bottom);
  const cap:XY[]=[];
  for(let i=0;i<top.length;i++) {
    const p=top[(from+i)%top.length];
    if (p.x<x+w*.5 && p.y<h*.18)break;
    cap.push(p);
  }
  const crown=soften([
    [x-2,.2*h],[x-3,.22*h],[x-4,.33*h],[x-3.5,.47*h],
    [x+8,.59*h],[x+w*.55,.5*h+(tall?6:4.9)],[edge,.5*h+3],
    [edge,.5*h+2],[edge-1,(tall?.1:.35)*h],[edge-4.1,(tall?.1:.29)*h],
    [x+w+3,(tall?-.07:.159)*h],[x+w+.65,(tall?-.07:.16)*h],
  ]);
  const loop=cap.concat(crown);
  return [loop,loop.map(mirror)].map(pts=>cutBlank(pts,[],sag,5,.46,0));
}
