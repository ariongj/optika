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
  // Path through the plate increases at both the outside roll and the
  // lens seat. Keep the two independent for layered clear stock.
  const rollDepth = new Float32Array(pos.length/3);
  for (let j=0;j<rings.length;j++) for(let i=0;i<stride;i++) {
    const brow = i<loops[0].length && loops[0][i].y>4;
    rollDepth[j*stride+i]=(brow?1:-1)*(1-rings[j][0]);
  }
  geometry.setAttribute('rollDepth',new THREE.BufferAttribute(rollDepth,1));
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
// Pivot heights relative to lens height, positioned on the matching lug.
// Keep the hinge, inlay and temple coincident when the crown changes.
const pivots:Partial<Record<number,number>>={
  1:.262,2:.372,4:.393,5:.389,6:.389,7:.278,11:7/46,13:.19,15:.39,16:.36,18:.295,19:.19,33:10/43,
  24:.402,25:.418,28:.385,38:.309,39:.381,40:.384,41:.44,42:.405,
  43:.44,44:.396,45:.18,46:.396,48:.38,50:.46,51:.444,52:.354,
  60:.46,62:.4,64:.418,65:.298,67:.4,68:.285,70:.31,71:.46,73:.395,
  74:.321,75:.41,78:.291,79:.41,81:.396,83:.18,84:.208,
};
export function hingeRatio(id:number):number|undefined {
  return pivots[id];
}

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
  // Half-front landmarks in the same millimetre coordinates as the lenses.
  // Closely spaced points hold a chamfer; wider spacing rounds the cheek.
  // These designs either have an interrupted brow, a swept wing, or a
  // distinctive outer corner that doesn't follow the cut of the glass.
  if (id===1 || id===78) {
    const rise=id===1 ? 3 : 0;
    return [
      [0,13.8],[4,13.8],[8,12.9],[15,17.4],[25,19+rise],[54,21.9+rise],
      [56,21.9+rise],[edge,14.2],[edge,12.7],[edge-2,6.8],[edge-3.5,5.6],
      [60,0],[52,-13-rise],[41,-20-rise],[29,-21-rise],[17,-17-rise],
      [10,-9],[6,6.8],[4.6,9.3],[3,9.9],[0,9.9],
    ];
  }
  if (id===4 || id===5 || id===6) return [
    [0,13],[5,13],[13,.48*h],[29,.5*h+3],[47,.5*h+4.6],
    [edge-1,.5*h+4.4],[edge,.5*h+4.1],[edge-1,12],[65,-3],[58,-15],
    [48,-.5*h-1.8],[34,-.5*h-4],[20,-.5*h-2],[11,-9],[6.3,2],[4,6],[0,6],
  ];
  if (id===7) return [
    [0,9.8],[4,9.8],[12,16],[23,20],[40,21.6],[58,20],[edge-2,16.8],
    [edge,11.6],[edge,4],[69,-4],[60,-14],[48,-19],[31,-20.6],[17,-17.6],
    [8,-9],[5,0],[3,3],[0,3.5],
  ];
  // Photo 1 of each: follow the bevel independently of the inner lens.
  // In particular, D013 and D019 have different clearances at the nose.
  if (id===13) return [
    [0,23.95],[37,24.3],[52,24.1],[59,22.8],[62.5,20.5],[67,14],
    [edge,10.65],[edge,6.2],[edge-1.2,3.1],[65.6,1.7],[64,-9.9],
    [60.8,-16.7],[55,-21],[43,-23.77],[29,-24.6],[22,-23.4],
    [17,-19.6],[12,-10.8],[6.1,4.2],[5,6.6],[3.4,7.12],[0,7.12],
  ];
  if (id===16) return [
    [0,19.14],[7,19.42],[16,21.62],[31,22.7],[48,22.8],[63,22.3],
    [edge-1.1,22],[edge,21.1],[edge,15.6],[edge-.22,12.65],
    [edge-2.42,10.15],[edge-3.28,7.6],[64.02,-8.1],[62.38,-13.1],
    [56.8,-18.9],[50.1,-21.7],[40,-22.9],[25,-22.9],[20.6,-21.35],
    [16.4,-16.3],[10.8,-5.1],[6.38,8.65],[5.3,9.73],[0,9.73],
  ];
  if (id===18) return [
    [0,16.35],[4.5,16.6],[20,19.8],[31,20.85],[47,21.08],
    [edge-1.4,20.5],[edge,20.2],[edge-.1,6.3],[edge-.71,4.23],
    [edge-3.33,1.86],[edge-4.92,-1.87],[59,-12.9],[56.6,-15.78],
    [50,-18.1],[41,-20.38],[30,-20.81],[23.02,-20.46],[18,-18.44],
    [13,-12.89],[9.7,-6.8],[6.62,2.9],[5.23,4.15],[2.91,4.53],[0,4.53],
  ];
  if (id===15 || id===28) {
    const deep=id===15;
    return [
      [0,deep?18.4:17.7],[5,deep?18.4:17.7],[24,h/2+3],[39,h/2+4.9],
      [edge-3,h/2+4],[edge,h/2+3],[edge-1.3,deep?11:6],[edge-2,deep?10:4.8],
      [edge-4,deep?8.8:3.6],[61,-6],[56,-15],[48,-20],[34,-22.7],
      [25,-22.3],[18,-20],[11,-12],[6,2],[4.6,deep?6.8:4.3],[0,deep?6.8:4.3],
    ];
  }
  if (id===19) return [
    [0,22.95],[37,23.27],[44,23.08],[48,21.9],[56,21.25],[60,19.93],
    [65.5,13.73],[edge,12.57],[edge-.42,2.68],[edge-1.53,1.92],
    [65.11,.75],[63.2,-13],[60.5,-17.3],[53.62,-20.48],[38,-22.95],
    [28,-22.9],[21,-20.76],[15,-14.49],[7.2,-2.08],[5.2,2.4],[3,4.98],[0,4.98],
  ];
  if (id===24) return [
    [0,15.8],[5,16],[10,22.7],[14,24.1],[edge,25.5],[edge,24.5],
    [edge-2,11],[63,-13],[60,-20],[55,-22.4],[30,-24.9],
    [17,-24],[12,-21],[7,-7],[5,5],[3,7],[0,7],
  ];
  if (id===38 || id===51 || id===60) {
    const high=id===51, square=id===38;
    return [
      [0,high?12.4:square?13.5:11.7],[5.8,high?12.4:square?13.5:11.7],
      [10.4,high?18.4:16],[14.8,high?19.5:18.7],[44,high?22:20.5],
      [58,high?22:21],[edge,square?17:21.5],[edge,square?16.4:20.8],
      [edge-.75,square?4.1:9],[edge-4,square?3.2:7.1],[63,2],
      [56,-15.7],[52,-18.8],[32,-21.1],[20,-20],[16,-17],
      [9,-2],[6,high?4.6:4],[0,high?4.6:4],
    ];
  }
  if (id===39 || id===65) return [
    [0,8.5],[3.3,8.5],[11,14],[26,18.7],[42,19.8],[58,19.3],
    [edge,17.6],[edge,16.8],[edge-.4,id===39?4.5:0],[edge-1.3,id===39?3:-1.6],
    [57,-8.5],[47,-14],[36,-16.7],[23,-16],[15,-12.7],[5,.7],[3,2],[0,2],
  ];
  if (id===40 || id===2) {
    const rise=id===2?2.5:0;
    return [
      [0,9.1+rise],[5,9.1+rise],[27,15.8+rise],[47,19+rise],[edge-4,19+rise],
      [edge,18.1+rise],[edge,16+rise],[edge-2.1,8],[59,-7],[53,-15-rise],
      [44,-17.6-rise],[25,-18.3-rise],[15,-16-rise],[10,-11],[5.7,.9+rise],[3,2.4+rise],[0,2.4+rise],
    ];
  }
  if (id===44) return [
    [0,15],[6.5,15],[10,16.2],[15.1,21],[23,21.6],[edge-1.4,22.5],[edge,22],
    [edge-.75,12],[edge-3.8,4.4],[53,-17.7],[49,-20.1],[32,-22.3],[19,-21.4],
    [16,-19.5],[12,-14],[5,.4],[3.6,2.2],[0,2.2],
  ];
  if (id===45) return [
    [0,12],[6,12.6],[13,17.9],[23,19.7],[51,20.5],[60,19.8],
    [64,17.2],[67,10],[edge,9.2],[edge,.4],[edge-3,-.6],[60,-12.7],
    [51,-17.6],[31,-20.8],[19,-18.9],[12,-13.7],[5,2.1],[4,3.3],[0,3.3],
  ];
  if (id===46) return [
    [0,13.1],[5,13.2],[15,18.6],[28,20],[56,19.3],[edge,17.9],
    [edge,17.2],[edge-1.3,10.4],[55,-12],[50,-17.4],[39,-19.6],[24,-19.7],
    [16,-16.5],[8,-4],[5,4.5],[3.1,5.8],[0,5.8],
  ];
  if (id===48) return [
    [0,11.4],[5,11.4],[22,16.5],[40,19.9],[58,19],[edge,17.3],[edge,15.2],
    [edge-.5,10],[edge-2.4,9.3],[edge-2.6,4.5],[edge-1.1,4.2],[edge-2.3,-2.5],
    [52,-15],[43,-17.2],[22,-19.2],[15,-16.5],[6,-1],[4,1.4],[0,1.4],
  ];
  if (id===52) return [
    [0,11.7],[5,11.7],[22,18],[41,21.4],[61,21.8],[edge,20.2],[edge,18.5],
    [edge-1.6,-1.4],[66,-4],[55,-16],[47,-19],[30,-20.1],[17,-18.3],
    [11,-12.4],[6,2.6],[3.7,4],[0,4],
  ];
  if (id===62) return [
    [0,15],[6,15],[9,15.4],[16,22.8],[21,25],[37,26.1],[54,25],[61,20],
    [edge,20],[edge,19],[edge-.45,10.3],[edge-3,10],[64,9],[59,-6],
    [52,-16.5],[42,-22],[28,-23.7],[18,-19.5],[9,-4],[5,3],[0,4.3],
  ];
  if (id===67) return [
    [0,12.4],[4.6,12.4],[28,19.9],[35,20.3],[edge-1,18],[edge,17.3],
    [edge,6],[edge-2,4.2],[47,-15],[42,-16.9],[18,-17.4],[14,-16.5],
    [6.4,-2],[4.5,3.3],[0,3.6],
  ];
  if (id===70) return [
    [0,7.7],[8,7.7],[21,16],[41,20.2],[56,20.1],[edge-2,17.8],
    [edge,11],[edge,5],[65,-4],[56,-12],[39,-18.7],[25,-19.2],[16,-16.4],
    [9,-9],[6,.65],[3.6,1.1],[0,1.1],
  ];
  if (id===71 || id===50) return [
    [0,7.6],[3,7.6],[21,15],[46,22.6],[edge-3,24.6],[edge,23.2],[edge,20.1],
    [edge-.5,14.7],[edge-4.7,8.7],[59,-3],[44,-17.7],[30,-20.7],[18,-18],[5,.5],[3.4,1.5],[0,1.5],
  ];
  if (id===74) return [
    [0,6.6],[4.3,6.6],[14,12.9],[32,16.5],[59,17.7],
    [edge-1,16.5],[edge,15.1],[edge,-5],[edge-3,-9],[56,-14],[39,-18.3],
    [19,-18.7],[13,-16],[6,-4.5],[5,-3],[0,-3],
  ];
  if (id===75 || id===79) return [
    [0,16.2],[7,16.2],[27,24.6],[39,26.7],[edge-1,26.3],[edge,25.8],
    [edge-.4,16.1],[edge-2.9,15],[62,-2],[53,-17],[41,-.5*h-2.2],
    [23,-.5*h-2.7],[15,-17],[7,0],[4,4.8],[0,4.8],
  ];
  if (id===81) return [
    [0,24.2],[edge-.7,24.7],[edge,24],[edge-1,13],[edge-3,9],[60,-17],
    [57,-20],[48,-23.2],[24,-24.7],[19,-23.6],[13,-11],[5.2,4.9],
    [4.3,5.8],[0,5.8],
  ];
  if (id===25 || id===64 || id===73) return [
    [0,17.6],[4.3,17.6],[7.6,16.8],[20,id===73?22.8:21.1],[36,23.8],
    [51,23.8],[edge,21.5],[edge,20.8],[edge-1,12.4],[edge-2.7,11.4],
    [edge-5.7,8.8],[60,-5],[53,-16],[41,-.5*h-3.8],[27,-.5*h-3],
    [17,-17],[10,-8],[gap-4.1,3.2],[gap-4.5,5.2],[gap-3.4,7],
    [gap-3.7,9.8],[4,10.9],[0,10.9],
  ];
  if (id===42 || id===43 || id===41) {
    const angular=id===42;
    const crown=angular?12.3:id===43?18.4:15.1;
    const wing=angular?23.4:id===43?23.6:21.2;
    return [
      [0,crown],[6.8,crown],[10,crown+.35],[18,wing-4.4],[23,wing-3.5],
      [angular?56:37,wing],[angular?58:55,wing],[edge,angular?18.7:wing-.8],
      [edge,angular?12.2:11.5],[edge-2.2,10.6],[edge-4.8,9.2],
      [60,-7],[55,-15],[48,-19],[30,-.5*h-4],[19,-.5*h-1.8],
      [12,-14],[gap-3.8,0],[gap-3.9,1.2],[gap-2.9,3.7],
      [gap-3.6,angular?5.6:9.9],[3.4,angular?6.3:10.3],[0,angular?6.3:10.3],
    ];
  }
  if (id===68) return [
    [0,16.2],[4.8,16.2],[8.2,14.8],[12.2,16.7],[22,22.3],[32,23.5],
    [46,22.6],[55,19.1],[61,16.7],[edge,16.5],[edge,7.6],[edge-3,7.5],
    [edge-6,4],[60,-8],[50,-19.8],[39,-24],[22,-23.7],[11,-16],
    [6,-6],[5.2,5.1],[6,7.5],[5,9.1],[0,9.4],
  ];
  if (id===83 || id===84) return [
    [0,id===84?23.3:22],[27,id===84?23.3:24],[45,24],
    [54,23.3],[61,19.6],[65,14],[edge,12.6],[edge,5.5],[edge-1,4.9],
    [65,3.5],[58,-12],[48,-21.1],[33,-.5*h-3.5],[21,-.5*h-1.6],
    [14,-16.7],[7,-4],[4,5.9],[2.5,7.1],[0,7.1],
  ];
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
  const high=[16,21,22,23,26,30,32,47,54,55,58,82,87].includes(id);
  const lift = topBar ? .5*h+s.thick : key ? h*.442 : h*(high?.495:.36);
  const arch = key ? .256*h : s.bridge==='double' ? .133*h : s.bridge==='bar' ? h*.193 : h*(high?.218:.134);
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
    let hasEar=false;
    for(const {x,y} of sorted){
      if(!hasEar && x>gap+.78*w && y<=corner) {
        contour.push([edge-.25,corner],[edge+.12,corner-.6],[edge-1.15,low+.38],[edge-1.8,low]);
        hasEar=true;
      }
      if(!hasEar){
        if(x>gap+w*.17 && x<gap+w*.966) {
          contour.push([x,topBar && x<gap+w*.74 ? Math.max(y,lift-.5) : y]);
        }
      }else if(x>gap+w*.5) {
        if(y<low-2.2)contour.push([x,y]);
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
    const y=h*(id===13?.317:id===59?.224:id===84?.31:.272);
    const t=h*(id===13?.457:.475);
    const u=id===13?10.2:d.bridgeWidth*.5-.27;
    const clip=soften([[-u,t],[-u+2,t],[u-2,t],[u,t],[u-.65,t-1.8],[u*.54,y],
      [u*.54-1,y],[-u*.54+1,y],[-u*.54,y],[-u+.65,t-1.8]],true);
    fitLip(clip,lenses[0],2.2);
    holes.push(clip);
  }
  const smoked=id===13 || id===19;
  return cutBlank(outer,holes,sag,s.arm==='wide'?5.5:4.65,smoked?.88:.55,d.bridgeWidth/2-2);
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
