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
  21:.44,22:.399,23:.419,24:.402,25:.418,26:.425,27:.441,28:.385,29:.386,
  30:.411,31:.361,32:.441,38:.309,39:.381,40:.384,41:.44,42:.405,
  43:.44,44:.396,45:.18,46:.396,47:.428,48:.38,50:.46,51:.444,52:.354,
  54:.448,55:.426,58:.426,59:.27,60:.46,61:.309,62:.4,64:.418,65:.298,
  67:.4,68:.285,70:.31,71:.46,73:.395,74:.321,75:.41,78:.291,79:.41,
  81:.396,82:.439,83:.18,84:.208,85:.286,87:.404,96:.442,100:.329,102:.38,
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
      [u+3.6,.222*h],[u+2.3,.085*h],[u+.3,-.19*h],[u-6.5,-.392*h],
      [u-18,-.532*h],[u-32,-.581*h],[gap+10,-.531*h],[gap+4.5,-.424*h],
      [gap-.3,-.185*h],[gap-2.7,.147*h],[gap-3.4,.204*h],[2.14,.238*h],[0,.238*h],
    ];
  }
  // Half-front landmarks in the same millimetre coordinates as the lenses.
  // Closely spaced points hold a chamfer; wider spacing rounds the cheek.
  // These designs either have an interrupted brow, a swept wing, or a
  // distinctive outer corner that doesn't follow the cut of the glass.
  if (id===1 || id===78) {
    const rise=id===1 ? 3 : 0;
    return [
      [0,13.8],[4,13.8],[8,12.9+rise*.42],[15,17.4+rise*.32],[25,19+rise],[54,21.9+rise],
      [56,21.9+rise],[edge,14.2+rise*.56],[edge,12.7],[edge-2,6.8],[edge-3.5,5.6],
      [61,-2],[52,-13-rise],[41,-20-rise],[29,-21-rise],[18,-16.7-rise],
      [10,-8.4],[6,6.8],[4.6,9.3],[3,9.9],[0,9.9],
    ];
  }
  if (id===4 || id===5 || id===6) return [
    [0,.362*h],[4.3,.365*h],[13,.482*h],[29,.5*h+3],[47,.5*h+4.6],
    [edge-1,.5*h+3.6],[edge,.5*h+3.1],[edge-.7,12.6],[edge-2.7,10.7],
    [65,-2],[59,-14],[48,-.5*h-1.3],[34,-.5*h-3.7],[23,-.5*h-.52],
    [15,-.37*h],[9,-.12*h],[6.3,3],[3.2,6.81],[0,6.98],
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
      [edge-3,h/2+4],[edge,h/2+3],[edge-(deep?1.3:.18),deep?11:12],[edge-2,deep?10:10.1],
      [edge-4,deep?8.8:8],[61,-6],[56,-15],[48,-20],[34,-22.7],
      [25,-22.3],[18,-20],[11,-12],[6,2],[4.6,deep?6.8:8.9],[0,deep?6.8:8.9],
    ];
  }
  if (id===19) return [
    [0,22.95],[37,23.27],[44,23.08],[48,21.9],[56,21.25],[60,19.93],
    [65.5,13.73],[edge,12.57],[edge-.42,2.68],[edge-1.53,1.92],
    [65.11,.75],[63.2,-13],[60.5,-17.3],[53.62,-20.48],[38,-22.95],
    [28,-22.9],[21,-20.76],[15,-14.49],[7.2,-2.08],[5.2,2.4],[3,4.98],[0,4.98],
  ];
  if (id===21) return [
    [0,17.8],[5,18],[16,20.4],[40,21.8],[edge-2,21.5],[edge,21.1],
    [edge,12.9],[edge-.7,12.4],[edge-3,11.8],[edge-4,9.2],[61,-6],
    [55,-15],[46,-19.1],[34,-20.9],[23,-20.5],[16,-18],[10,-9.5],
    [6.8,4.5],[5.6,7.8],[3,9.1],[0,9.1],
  ];
  if (id===22) return [
    [0,19.35],[6,19.65],[39,21.8],[54,21.9],[edge-.45,21.45],[edge,20.9],
    [edge-.22,13.2],[edge-1.1,11.7],[edge-3.25,9.4],[64,-5.7],[61,-14.9],
    [55,-20.9],[43,-23.3],[23,-23.6],[16.2,-21.8],[11,-15.5],
    [5.45,3.8],[5.1,7.2],[3.4,8.2],[0,8.2],
  ];
  if (id===23) return [
    [0,16.4],[4.4,16.7],[22,20.5],[40,21.9],[edge-1,20.75],[edge,20.2],
    [edge,14.3],[edge-1.1,12.7],[edge-3.5,10.8],[65,-5.1],[62,-13.8],
    [56,-18.2],[42,-21.4],[26,-21.7],[17,-18.9],[10,-9.8],[5,5.55],
    [3.9,6.9],[0,6.9],
  ];
  if (id===24) return [
    [0,15.8],[5,16],[10,22.7],[14,24.1],[edge,25.5],[edge,24.5],
    [edge-.91,11],[63,-13],[60,-20],[55,-22.4],[30,-24.9],
    [17,-24],[12,-21],[7,-7],[5,5],[3,7],[0,7],
  ];
  if (id===26) return [
    [0,18.1],[6.1,18.3],[13.7,21.4],[35,22.85],[53,22.6],[edge-.87,21.6],
    [edge,20.9],[edge,14.66],[edge-1.1,13.4],[edge-3.4,10.5],[65,-6.7],
    [63.4,-10.5],[56.8,-17.3],[50,-21.1],[35,-22.96],[22,-22.93],
    [16,-21],[11,-15.1],[5,3.4],[4,7.5],[2.8,7.9],[0,7.9],
  ];
  if (id===27) return [
    [0,20.84],[41,21.4],[edge-1,21.15],[edge,20.25],[edge-.24,12.5],
    [edge-1.3,11.8],[edge-3.62,10.8],[64,-6],[60,-15.96],[54,-19.45],
    [37,-21.54],[21,-21.32],[15,-19.44],[10.43,-13.4],[4.43,4.64],
    [3.2,4.8],[3.5,7.64],[2.24,8.73],[0,8.82],
  ];
  if (id===29) return [
    [0,14.5],[5.8,14.65],[13.3,19.4],[17,19.9],[48,20.5],[58,20],
    [61.3,18.4],[64.2,16.3],[edge,16.25],[edge,9.2],[edge-1,8.98],
    [edge-3.7,8.1],[65,5.6],[61,-10.78],[57,-15.6],[50,-18.64],
    [35,-20.22],[22,-19.88],[15,-16.7],[10,-7],[5,5.45],[2.8,6.68],[0,6.85],
  ];
  if (id===30) return [
    [0,13.54],[5.3,13.95],[16,17.82],[38,21.46],[54,21.84],
    [edge-.75,20.58],[edge,20],[edge-1.74,11.72],[edge-2.6,11.19],
    [edge-5.1,10],[61.3,6.82],[57.5,-9.5],[52.5,-16.5],[41.75,-20.8],
    [29,-21.55],[18.75,-18.86],[11.9,-12.45],[6.15,3.9],[4,6.1],[0,6.1],
  ];
  if (id===31) return [
    [0,20.1],[9,20.3],[33,22.8],[52,22.87],[61,22.12],[67.6,19.85],
    [edge,17.7],[edge-.12,10.5],[edge-1.6,9.81],[edge-3.1,7.5],[64,-7],
    [60,-14.66],[54,-18.88],[38,-22.5],[22,-22.4],[15,-19.4],[9,-9],
    [5.9,2.69],[4.81,5.1],[2.5,6.04],[0,6.07],
  ];
  if (id===32) return [
    [0,16.25],[5.2,16.46],[17,20.3],[32,20.8],[56,20.8],[edge-.5,20.2],
    [edge,19.8],[edge-.16,12.95],[edge-3.65,12.55],[edge-5,10],[59.82,-6],
    [56.6,-14.18],[52.25,-17.37],[42,-19.9],[25,-20.35],[18,-19.1],
    [13.62,-14.99],[7.6,4.16],[5.9,10.25],[4.25,11.65],[0,11.77],
  ];
  if (id===38) return [
    [0,13.55],[6,13.93],[15,18.56],[24,19.12],[55,19.73],[edge-4.36,15.85],
    [edge,15.46],[edge-.53,4.12],[edge-3.39,3.81],[edge-6,2.12],
    [56,-15.71],[52.4,-19.03],[39,-20.32],[23,-20.39],[17,-17.78],
    [10,-4.26],[6.8,4.79],[5.45,5.22],[0,5.24],
  ];
  if (id===39 || id===65) return [
    [0,8.5],[3.3,8.5],[11,14],[26,18.7],[42,19.8],[58,19.3],
    [edge,17.6],[edge,16.8],[edge-.4,id===39?4.5:0],[edge-1.3,id===39?3:-1.6],
    [57,-8.5],[47,-14],[36,-16.7],[23,-16],[15,-12.7],[5,.7],[3,2],[0,2],
  ];
  if (id===40 || id===2) {
    const rise=id===2?2.5:0;
    return [
      [0,9.1+rise],[5,9.1+rise],[27,15.8+rise],[47,19+rise],[edge-4,19+rise],
      [edge,18.1+rise],[edge,16+rise],[edge-1.04,8],[59,-7],[53,-15-rise],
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
  if (id===47) return [
    [0,18.45],[7,18.55],[19,21.64],[39,23.35],[edge-.5,22.1],[edge,21.5],
    [edge,13.46],[edge-1.7,12.86],[edge-4.1,11.84],[64.9,-6.25],[62.4,-15.82],
    [58.6,-19.59],[47,-22.26],[27,-23.31],[18,-22.04],[12.4,-16.1],
    [6.72,1.98],[5.48,7.6],[3.53,8.8],[0,8.83],
  ];
  if (id===48) return [
    [0,11.4],[5,11.4],[22,16.5],[40,19.9],[58,19],[edge,17.3],[edge,15.2],
    [edge-.5,10],[edge-2.4,9.3],[edge-2.6,4.5],[edge-1.1,4.2],[edge-2.3,-2.5],
    [52,-15],[43,-17.2],[22,-19.2],[15,-16.5],[6,-1],[4,1.4],[0,1.4],
  ];
  if (id===51) return [
    [0,12.45],[4.93,12.79],[9.61,19.34],[15,20.19],[38,21.82],
    [edge,21.92],[edge,21.3],[edge-1.35,8.28],[edge-3.48,6.06],[59.02,-12.21],
    [55.96,-17.52],[46.58,-19.89],[28,-20.69],[19.2,-19.24],[14.2,-13.44],
    [8.14,.16],[5.27,4.12],[0,4.28],
  ];
  if (id===52) return [
    [0,11.7],[5,11.7],[22,18],[41,21.4],[61,21.8],[edge,20.2],[edge,18.5],
    [edge-1.6,-1.4],[66,-4],[55,-16],[47,-19],[30,-20.1],[17,-18.3],
    [11,-12.4],[6,2.6],[3.7,4],[0,4],
  ];
  // The almost flat brow bars of these black frames have very different
  // slopes at the saddle and different facets under the hinges.
  if (id===54) return [
    [0,18.73],[6.35,18.9],[14.4,21.73],[32,22.54],[edge-.55,21.76],
    [edge,21],[edge-.1,14.65],[edge-1.75,13.1],[edge-3.45,11.5],
    [66.3,-7.68],[64,-11],[57,-17.58],[51,-20.81],[36,-22.12],
    [21,-22.27],[15.78,-19.73],[9,-7.1],[6,5.53],[5,8.32],[0,8.47],
  ];
  if (id===55) return [
    [0,16.12],[4,16.15],[22.4,20.5],[44,21.8],[edge-1,20.1],[edge,19.68],
    [edge,13.7],[edge-.8,12.97],[edge-3.15,11.46],[64.1,-4.14],[61.8,-12.76],
    [56.22,-17.5],[46,-20.3],[29,-21.1],[19,-19.9],[13,-15.5],
    [6.5,1.23],[5.49,6.13],[3.67,7.22],[0,7.33],
  ];
  if (id===58) return [
    [0,19.27],[4,19.43],[24,21.74],[49,22.74],[edge-.51,22.46],[edge,21.9],
    [edge,13.94],[edge-1.29,12.19],[edge-3.64,10.19],[63,-5.14],[59.6,-14.26],
    [54,-20.12],[45,-21.78],[25,-22.52],[17.84,-21.38],[13,-16.46],
    [8,-5.1],[5.91,6.53],[4.08,8.27],[0,8.29],
  ];
  if (id===59) return [
    [0,21.71],[37,20.97],[54,21.12],[62,20.2],[66.65,16.73],[edge,15.07],
    [edge,5.95],[edge-1.2,4.68],[edge-3.7,3.36],[60.28,-10.76],
    [54.66,-17.31],[45.5,-20.89],[24,-21.74],[15.5,-19.5],[10.55,-13.29],
    [5.03,2.5],[3.9,4.6],[0,4.95],
  ];
  if (id===60) return [
    [0,11.77],[8,11.88],[14.52,16.69],[26.4,18.9],[56,21.09],
    [edge,21.36],[edge,20.53],[edge-.36,10.71],[edge-2.68,9.31],[64,7.6],
    [59,-7.86],[53.14,-15.24],[45,-18.85],[28,-20.27],[19,-18.65],
    [13,-13.52],[7,2.46],[5.91,4.92],[0,4.96],
  ];
  if (id===62) return [
    [0,15],[6,15],[9,15.4],[16,22.8],[21,25],[37,26.1],[54,25],[61,20],
    [edge,20],[edge,19],[edge-.45,10.3],[edge-3,10],[64,9],[59,-6],
    [52,-16.5],[42,-22],[28,-23.7],[18,-19.5],[9,-4],[5,3],[0,4.3],
  ];
  if (id===67) return [
    [0,12.4],[4.6,12.4],[28,19.9],[35,20.3],[edge-1,18],[edge,17.3],
    [edge,6],[edge-2,4.2],[48,-13.21],[42,-17.09],[22,-18.09],[15,-15.6],
    [6.4,-2],[4.5,3.3],[0,3.6],
  ];
  if (id===70) return [
    [0,7.7],[8,7.7],[21,16],[41,20.2],[56,20.1],[edge-2,17.8],
    [edge,11],[edge,5],[65,-4],[56,-12],[39,-18.7],[25,-19.2],[16,-16.4],
    [9,-9],[6,.65],[3.6,1.1],[0,1.1],
  ];
  if (id===50) return [
    [0,8.85],[4,8.98],[13,14.38],[25,18.91],[48,21.8],[edge-2.62,22.01],
    [edge,21.34],[edge,8.24],[edge-.72,6.82],[63,-.47],[53,-9.96],
    [42,-17.86],[31,-20.77],[20,-19.66],[12.48,-14.54],[6,1.5],[3.6,2.6],[0,2.62],
  ];
  if (id===71) return [
    [0,7.6],[3,7.6],[21,15],[46,22.6],[edge-3,24.6],[edge,23.2],[edge,20.1],
    [edge-.5,14.7],[edge-4.7,8.7],[59,-3],[46,-15.63],[34,-20.91],[23,-18.32],
    [12,-12.97],[5.83,-.37],[3.4,1.56],[0,1.56],
  ];
  if (id===74) return [
    [0,6.6],[4.3,6.6],[14,12.9],[32,16.5],[59,17.7],
    [edge-1,16.5],[edge,15.1],[edge-.53,-3.82],[edge-4.3,-9.81],[56,-14],[39,-18.3],
    [21,-18.01],[14,-15.7],[6,-4.5],[5,-3],[0,-3],
  ];
  if (id===75 || id===79) return [
    [0,16.2],[5,16.2],[26,.5*h+1.59],[40,.5*h+4.12],[54,.5*h+4.19],
    [edge-1,.5*h+2.66],[edge,.5*h+2.32],[edge-.4,16.1],[edge-2.9,14.5],
    [63,-1.24],[57,-14.72],[46,-.5*h-1.62],[34,-.5*h-2.87],
    [23,-.5*h-.64],[15,-15.8],[7,0],[4,4.8],[0,4.8],
  ];
  if (id===81) return [
    [0,24.2],[edge-.7,24.7],[edge,24],[edge-1,13],[edge-3,9],[60,-17],
    [57,-20],[48,-23.2],[24,-24.7],[19,-23.6],[13,-11],[5.2,4.9],
    [4.3,5.8],[0,5.8],
  ];
  if (id===25 || id===64 || id===73) return [
    [0,18.1],[3.1,18.1],[7.6,16.91],[13,18.25],[24,22.22],[40,23.84],
    [51,23.8],[edge,21.5],[edge,20.8],[edge-1,12.4],[edge-2.7,11.4],
    [edge-5.7,8.8],[60,-5],[53,-16],[41,-.5*h-3.39],[27,-.5*h-2.65],
    [17,-17],[10,-8],[gap-4.1,3.2],[gap-4.86,5.84],[gap-3.43,7.65],
    [gap-3.86,9.73],[3.74,10.61],[0,10.94],
  ];
  if (id===42 || id===43 || id===41) {
    const angular=id===42;
    const crown=angular?12.91:id===43?17.47:15.1;
    const wing=angular?23.4:id===43?23.6:21.2;
    return [
      [0,crown],[5.82,crown],[10,angular?14.68:id===43?18.83:15.1],
      [angular?16:13,angular?18.9:id===43?20.04:18.46],[22,wing-(angular?3.65:1.82)],
      [angular?56:37,wing],[angular?58:55,wing],[edge-1,angular?18.88:wing-.8],
      [edge,angular?18.7:wing-.8],
      [edge,angular?12.2:11.5],[edge-2.2,10.6],[edge-4.8,9.2],
      [60,-7],[55,-15],[48,-19],[30,-.5*h-4],[19,-.5*h-1.8],
      [12,-14],[gap-4.48,angular?-1.76:3.23],[gap-4.82,angular?.31:5.5],
      [gap-3.72,angular?2.13:7.01],[gap-4.01,angular?4.51:8.94],
      [4.7,angular?6.02:9.91],[0,angular?6.18:10.19],
    ];
  }
  if (id===68) return [
    [0,16.2],[4.8,16.2],[8.2,14.8],[12.2,16.7],[22,22.3],[32,23.5],
    [46,22.6],[55,19.1],[61,16.7],[edge,16.5],[edge,7.6],[edge-3,7.5],
    [edge-6,4],[60,-8],[50,-19.8],[39,-24],[22,-23.7],[11,-16],
    [6,-6],[5.2,5.1],[6,7.5],[5,9.1],[0,9.4],
  ];
  if (id===82) return [
    [0,18.28],[6.1,18.5],[15,21.1],[33.44,22.42],[edge-.73,21.5],[edge,21.1],
    [edge-.15,14.3],[edge-1.12,13.23],[edge-3.24,10.94],[64,-7.31],
    [62.31,-10.26],[55.45,-17.69],[49.53,-20.5],[36,-22.38],
    [22.3,-22.85],[16,-21.17],[9,-10.5],[5.9,4.71],[4.87,7.83],[0,7.86],
  ];
  if (id===83) return [
    [0,22.21],[27,24.42],[46.26,24.35],[55,23.15],[60,19.43],[65.41,13.32],
    [edge,12.1],[edge,4.42],[edge-1,3.6],[edge-3.7,2.1],[59,-10.5],
    [50,-19.5],[40,-23.2],[30,-24.2],[18,-21.15],[10,-12.72],
    [5.13,4.66],[4.48,8.46],[2.9,9.89],[0,10.01],
  ];
  if (id===84) return [
    [0,23.3],[43,23.5],[54.26,23.69],[61,21.36],[65,16.5],
    [edge,15.15],[edge-.1,7.51],[edge-1.27,6.08],[64.33,5.2],
    [60.09,-8.92],[54.17,-16.42],[45,-20.5],[29,-22.76],[19,-21.5],
    [13.2,-17.01],[7.72,-5.64],[5,8],[3,9.2],[0,9.32],
  ];
  if (id===85) return [
    [0,20.94],[38,21.2],[57,21.65],[64.74,20.73],[edge,18.61],[edge,17.88],
    [edge-.52,5.13],[edge-3.69,3.92],[64.23,-3.93],[60,-11.1],[51,-18.8],
    [38,-21.27],[22,-21.42],[15.55,-19.2],[9.5,-9.64],
    [5.24,3.96],[2.9,6.53],[0,6.57],
  ];
  if (id===87) return [
    [0,17.94],[6,18.16],[13.48,20.93],[31.43,22.61],[46,22.7],
    [edge-.85,21.54],[edge,21.05],[edge-.08,13.43],[edge-1.35,12.68],
    [edge-3.08,10.5],[65,-4.47],[63.39,-10.4],[56,-18.17],[50.01,-21.3],
    [36,-23.24],[21.6,-23.33],[15.77,-20.69],[9.3,-10.5],[6.2,4.73],
    [4.96,7.03],[0,7.09],
  ];
  if (id===96) return [
    [0,14.32],[4,14.56],[16,18.73],[31,21.21],[49,22.42],[edge-.63,21.75],
    [edge,21.39],[edge,12.57],[edge-1.21,11.54],[edge-5.12,9.5],
    [60,-7.38],[56.56,-14.96],[50.65,-19.31],[40,-21.63],[25.3,-21.76],
    [17,-19.27],[10,-11.98],[5.6,1.54],[4.8,6.59],[3.44,7.53],[0,7.58],
  ];
  // D102 is the folding style. Its lug ends in a deep, straight return
  // above the hinge cut, substantially wider than the lower eyewire.
  if (id===102) return [
    [0,20.21],[10,20.53],[35,24.59],[58,25.46],[edge,24.04],
    [edge,23.37],[edge-.25,7.51],[edge-4.92,7.45],[65.04,5.1],
    [61,-12.65],[56.5,-20.76],[45,-24.3],[24.4,-24.52],
    [15,-21.6],[10,-14],[5,3.8],[3.68,7.7],[0,7.73],
  ];
  if (id===49) return [
    [0,10.8],[4,10.8],[29,18.7],[37,19.2],[edge-1,17.4],[edge,16.9],[edge-1,-1.1],
    [edge-1.3,-1.7],[42,-16.1],[39,-16.6],[17,-16.9],[13,-15.9],[9,-10],
    [4.1,.7],[3.6,1.7],[0,1.7],
  ];
  if (id===17) return [
    [0,24.1],[27,24.2],[50,24.7],[61,22.8],[65,20.6],[68,15.4],[edge,14.4],
    [edge,10],[edge-3,7.8],[66,1],[62,-13.8],[56.75,-19.99],[46,-23.3],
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
    // Top / base / half-width of the trapezoidal cut. In particular the
    // D031 top bar dips at the centre and D084 has a shallow, wide slot.
    const h=d.lensHeight;
    const [t,y,u]=id===13?[h*.457,h*.317,10.2]:
      id===17?[19.58,12.25,8.78]:id===31?[17.36,10.84,9.48]:
      id===59?[18.43,8.97,10.6]:id===84?[18.21,13.81,10.37]:
      [h*.475,h*.272,d.bridgeWidth*.5-.27];
    const b=id===84?6.73:u*.54;
    const clip=soften([[-u,t],[-u+2,t],[u-2,t],[u,t],[u-.65,t-1.8],[b,y],
      [b-1,y],[-b+1,y],[-b,y],[-u+.65,t-1.8]],true);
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
  const bottom = (tall?-.04:.128)*h;
  const from=top.findIndex((p,i)=>p.x>x+w/2 && p.y>bottom && top[(i+top.length-1)%top.length].y<=bottom);
  const cap:XY[]=[];
  for(let i=0;i<top.length;i++) {
    const p=top[(from+i)%top.length];
    if (p.x<x+w*.5 && p.y<h*.18)break;
    cap.push(p);
  }
  const crown=soften(tall?[
    [x-1.56,6.97],[x-3.67,8.71],[x-4.04,14.91],[x-2.48,17.84],
    [18.93,21.77],[34,24.82],[49,24.88],[edge-.67,21.56],[edge,21.31],
    [edge-.22,17.7],[edge-2.11,6.52],[edge-2.37,5.32],[edge-4.2,4.61],
    [x+w+3.38,-.73],[x+w+2.09,-1.71],[x+w+.53,-1.76],
  ]:[
    [x-1.43,6.73],[x-2.67,8.49],[x-3.71,13.9],[x-2.78,15.19],
    [18,19.64],[30.2,22.21],[43,22.65],[59.61,21.22],[edge,19.28],
    [edge,18.5],[edge-.56,10.74],[edge-2.17,10.4],[edge-4.24,8.79],
    [x+w+4.37,5.04],[x+w+3.37,4.48],[x+w+.54,4.42],
  ]);
  const loop=cap.concat(crown);
  return [loop,loop.map(mirror)].map(pts=>cutBlank(pts,[],sag,5,.46,0));
}
