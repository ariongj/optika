import * as THREE from 'three';
import { scriptShapes } from './sunEtching';
import { transferGeometry } from './lensDetails';

// Details confirmed on the oblique catalogue angles. The small transfers
// are geometry, not fonts or externally loaded textures. No model-name or
// brand fallback: new variants never inherit an unphotographed marking.
const scripts = [2, 7, 8, 9, 10, 12, 14, 15, 20, 25, 30, 40, 53, 61, 64];
const como = [16, 19, 22, 23, 24, 26, 27, 28, 29, 31, 32, 38, 39, 44, 46, 48, 49,
  50, 51, 52, 54, 55, 58, 65, 67, 82, 87, 96];
const rings = [41, 42, 43, 45, 47, 59, 68, 70, 74];
const monogram = [1, 4, 5, 6, 75, 78, 79, 81];
const stem = [13, 60, 83, 85];

function poly(p: number[]) {
  const shape = new THREE.Shape();
  shape.moveTo(p[0], p[1]);
  for (let j = 2; j < p.length; j += 2) shape.lineTo(p[j], p[j+1]);
  shape.closePath();
  return shape;
}
const rect = (x: number, y: number, w: number, h: number) =>
  poly([x-w/2,y-h/2, x+w/2,y-h/2, x+w/2,y+h/2, x-w/2,y+h/2]);
function ring(x: number, rx: number, ry: number, gauge: number) {
  const shape = new THREE.Shape(), hole = new THREE.Path();
  shape.absellipse(x, 0, rx, ry, 0, Math.PI*2, false, 0);
  hole.absellipse(x, 0, rx-gauge, ry-gauge, 0, Math.PI*2, true, 0);
  shape.holes.push(hole);
  return shape;
}
// Gold marks on D016 / D042 and the silver monogram on D004, photo 3.
function letters() {
  const c = new THREE.Shape();
  c.absarc(-3.15, 0, .98, .68, Math.PI*2-.68, false);
  c.absarc(-3.15, 0, .61, Math.PI*2-.68, .68, true);
  c.closePath();
  return [c,ring(-1.17,.91,.98,.37),ring(3.21,.91,.98,.37),
    poly([.04,-.95,.04,.95,.44,.95,1.05,-.14,1.66,.95,2.06,.95,2.06,-.95,1.7,-.95,1.7,.26,1.04,-.72,.39,.26,.39,-.95])];
}

// D069, second view. Narrow capitals on the grey-marbled temple. Keeping
// these strokes in one mesh avoids a separate material/draw per character.
function poloClub() {
  const out: THREE.Shape[] = [];
  let x = -13.8;
  for (const c of 'SANTA BARBARA POLO CLUB') {
    if (c===' ') { x+=.71; continue; }
    const bar = (u:number,y:number,w:number,h:number) => out.push(rect(x+u,y,w,h));
    if (c==='O') out.push(ring(x,.55,.98,.16));
    if (c==='C') {
      const open = new THREE.Shape();
      open.absellipse(x,0,.54,.98,.6,2*Math.PI-.6,false,0);
      open.absellipse(x,0,.38,.82,2*Math.PI-.6,.6,true,0);
      open.closePath();
      out.push(open);
    }
    if ('BPR'.includes(c)) {
      bar(-.41,0,.17,1.93);
      for(const y of c==='B'?[.46,-.46]:[.46]) {
        const bowl = new THREE.Shape();
        bowl.moveTo(x-.41,y+.51);
        bowl.absarc(x-.02,y,.51,Math.PI/2,-Math.PI/2,true);
        bowl.lineTo(x-.41,y-.51);
        bowl.lineTo(x-.41,y-.35);
        bowl.absarc(x-.02,y,.35,-Math.PI/2,Math.PI/2,false);
        bowl.lineTo(x-.41,y+.35);
        bowl.closePath();
        out.push(bowl);
      }
      if(c==='R') out.push(poly([x-.21,0,x,-.01,x+.53,-.96,x+.32,-.96]));
    }
    if (c==='S') {
      for(const sign of [-1,1]) {
        const arc = new THREE.Shape();
        const angle = sign===1?0:Math.PI;
        arc.absarc(x,.43*sign,.51,.35+angle,1.5*Math.PI+angle,false);
        arc.absarc(x,.43*sign,.35,1.5*Math.PI+angle,.35+angle,true);
        arc.closePath();
        out.push(arc);
      }
    }
    if(c==='A') {
      out.push(poly([x-.56,-.96,x-.1,.96,x+.1,.96,x+.56,-.96,x+.38,-.96,x,.59,x-.38,-.96]));
      bar(0,-.35,.66,.16);
    }
    if (c==='N') {
      bar(-.4,0,.17,1.93); bar(.4,0,.17,1.93);
      out.push(poly([x-.47,.96,x-.32,.96,x+.48,-.96,x+.32,-.96]));
    }
    if (c==='T') {bar(0,.88,1.04,.16);bar(0,0,.17,1.93);}
    if (c==='L') {bar(-.4,0,.17,1.93);bar(0,-.88,.91,.16);}
    if (c==='U') {
      bar(-.42,.26,.17,1.4); bar(.42,.26,.17,1.4);
      const bowl = new THREE.Shape();
      bowl.absarc(x,-.44,.5,Math.PI,2*Math.PI,false);
      bowl.absarc(x,-.44,.33,2*Math.PI,Math.PI,true);
      bowl.closePath(); out.push(bowl);
    }
    x+=1.34;
  }
  return out;
}

type Stock = [t: number, width: number, height: number, lift?: number];

/** Follow the actual shoulder, including the flare along the narrow cat-eye stems.
 * x is measured from the centre of a marking, in mm. Reverse the longitudinal
 * axis for the opposite arm so the outboard lettering reads on both sides. */
export function trimShoulder(group: THREE.Group, id: number, side: number, path: THREE.CatmullRomCurve3,
    sections: Stock[], metal: THREE.Material) {
  const length = path.getLength();
  const up = new THREE.Vector3(0,1,0);
  const stamp = (name: string, geometry: THREE.BufferGeometry, distance: number, lift = 0,
      material: THREE.Material = metal, relief = .12) => {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const t = (distance+side*p.getX(i))/length;
      const j = sections.findIndex(s=>s[0]>=t);
      const a = sections[Math.max(0,j-1)], b = sections[Math.max(1,j)];
      const f = THREE.MathUtils.clamp((t-a[0])/(b[0]-a[0]), 0, 1);
      const w = THREE.MathUtils.lerp(a[1], b[1], f);
      const h = THREE.MathUtils.lerp(a[2], b[2], f);
      const y = lift+p.getY(i);
      const tangent = path.getTangentAt(t);
      const across = tangent.clone().cross(up).normalize();
      const vertical = across.clone().cross(tangent);
      const u = Math.abs(y)*2/h;
      const power = id===56 ? .2+.22*THREE.MathUtils.smoothstep(t,.5,.88) : .2;
      const r = w/2 * Math.pow(Math.max(0, 1-Math.pow(u,1/power)),power);
      const q = path.getPointAt(t)
        .addScaledVector(across,side*(r+relief+p.getZ(i)))
        .addScaledVector(vertical,y+THREE.MathUtils.lerp(a[3]??0,b[3]??0,f));
      p.setXYZ(i, q.x,q.y,q.z);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    mesh.renderOrder = 1;
    group.add(mesh);
  };
  const foil = (tone: string) => new THREE.MeshStandardMaterial({color:tone,metalness:.47,
    roughness:.25,emissive:tone,emissiveIntensity:.37});
  const plate = (p: THREE.Shape[], d: number, mat: THREE.Material, lift=0, depth=.13) =>
    stamp('temple-transfer',new THREE.ShapeGeometry(p,7),d,lift,mat,depth);
  const dots = (distance: number, vertical=false) => {
    const mono = foil('#e5e4db');
    for (const sign of [-1,1]) {
      const dot = new THREE.SphereGeometry(1,10,6).scale(.55,.55,.19);
      stamp('temple-pin',dot,distance+(vertical?0:sign*1.4),vertical?sign*1.52:0,mono,.02);
    }
  };
  if (id===18) {
    stamp('temple-ax-print',transferGeometry('ax',21),36.2,-1.43,foil('#92939f'));
    return true;
  }
  if (id===21) {
    const y=-sections[3][2]*.23;
    plate([rect(0,0,21.4,3.34)],11.55,foil('#50535d'),y);
    stamp('temple-ax-print',transferGeometry('ax',17.65),11.55,y,foil('#c6c9d2'),.23);
    return true;
  }
  if (id===35) {
    stamp('temple-vogue',transferGeometry('vogueStem',10.3),9.4,0,foil('#352320'));
    return true;
  }
  if (id===56) {
    const tip = new THREE.ShapeGeometry(letters(),7).scale(.95,.88,1);
    tip.userData.earStart = 0;
    stamp('temple-paddle-foil',tip,length*.921,0,foil('#e8c68d'));
    return true;
  }
  if (id===69) {
    plate(poloClub(),20.5,foil('#d0c9c4'));
    return true;
  }
  if (id===100) {
    stamp('temple-gold-stud',new THREE.SphereGeometry(1,16,8).scale(2.42,.78,.27),5.2,0,
      foil('#e8c888'),.07);
    return true;
  }
  if (scripts.includes(id)) {
    const w = id===61 ? 10.1 : id===7 ? 8.6 : 9.15;
    const g=scriptShapes(-w/2, w/237);
    g.translate(0,w*.226,0);
    const recess = g.clone().scale(1.02,1.06,1);
    stamp('temple-emblem-back',recess,9.65,-.14,new THREE.MeshStandardMaterial({color:'#191813'}),.065);
    stamp('temple-emblem',g,9.65,0,foil(id===61?'#e3c389':'#ebe6db'),.22);
    return true;
  }
  if (monogram.includes(id)) {
    const badge = rect(.47,-.47,2.04,2.04);
    badge.holes.push(rect(.47,-.47,1.61,1.61));
    plate([badge,rect(-.44,1.06,.22,1.02),rect(-1.08,.44,1.04,.22)],6,foil('#b9b6b1'));
    return true;
  }
  if (id===71) {
    // The clear D071 has a diamond-cut strip visible through the hinge.
    const diamonds: THREE.Shape[]=[];
    for(let i=0;i<15;i++) {
      const x=(i-7)*1.19, y=i%2 ? 0 : .97;
      for(const v of (y ? [-y,y] : [0])) {
        const gem=poly([x-1.06,v,x,v+.89,x+1.06,v,x,v-.89]);
        gem.holes.push(poly([x-.72,v,x,v+.58,x+.72,v,x,v-.58]));
        diamonds.push(gem);
      }
    }
    plate(diamonds,11.75,foil('#c7c5bf'));
    return true;
  }
  if (id===3) {
    // D003: small cream nameplate, dark lower-case "ben.x" (photo 2).
    stamp('temple-plaque',new THREE.BoxGeometry(11.3,3.92,.27),12,0,foil('#c9bdab'));
    const b=ring(-4.45,.87,.95,.31);
    const e=new THREE.Shape();
    e.absarc(-2.35,0,.92,0,Math.PI*2-.59,false);
    e.absarc(-2.35,0,.62,Math.PI*2-.59,0,true);
    e.closePath();
    plate([b,rect(-5.16,.36,.3,2.54),e,rect(-2.33,.07,1.66,.28),
      poly([-1.13,-.93,-1.13,.94,-.81,.94,-.81,.74,-.51,.93,.16,.93,.5,.57,.5,-.93,.19,-.93,.19,.45,-.01,.63,-.53,.63,-.81,.4,-.81,-.93]),
      rect(1.12,-.72,.38,.38),poly([1.72,.92,2.13,.92,3.52,-.92,3.11,-.92]),
      poly([1.72,-.92,2.13,-.92,3.52,.92,3.11,.92])],11.29,foil('#231e14'),0,.39);
    return true;
  }
  if (como.includes(id) || rings.includes(id) || stem.includes(id)) {
    const gold = foil('#f0cd83');
    const chrome = foil('#d3d4d5');
    const rails = id===46 || id===50;
    const pins = [19,38,41,43,47,52,60,85].includes(id);
    const band = id===13||id===28||id===83;
    const d = rails ? 20 : band ? 19 : pins ? 15.5 : [42,65].includes(id) ? 13.5 : 8.25;
    if (como.includes(id)) plate(letters(),d,gold);
    if (rings.includes(id)) {
      const width = id===74 ? 5.63 : 4.63;
      stamp('temple-link',transferGeometry('link',width).rotateZ(.115),d,0,gold);
    }
    if (stem.includes(id)) {
      // Narrow looped G, angular A and short I dots as on the D060 / D083 foils.
      const g=new THREE.Shape();
      g.absarc(-4.34,0,.96,.68,Math.PI*2,false);
      g.absarc(-4.34,0,.59,Math.PI*2,.68,true);
      g.closePath();
      plate([g,rect(-3.95,-.12,1,.27),rect(-2.85,-.33,.31,1.39),rect(-2.85,.7,.31,.31),
        ring(-1.47,.86,.94,.32),poly([-.59,.92,-.22,.92,.26,-.39,.77,.92,1.12,.92,.44,-.91,.09,-.91]),
        poly([1.04,-.91,1.76,.94,2.1,.94,2.77,-.91,2.4,-.91,1.91,.41,1.41,-.91]),
        poly([2.98,-.9,2.98,.9,3.3,.9,4.12,-.34,4.12,.9,4.44,.9,4.44,-.9,4.11,-.9,3.3,.26,3.3,-.9]),
        rect(4.97,-.33,.31,1.39),rect(4.97,.7,.31,.31)],d,gold);
    }
    if (pins) dots(7,id===52);
    if (rails) {
      const pair = [-1,1].map(sign=>{
        const rail = rect(0,sign*1.54,7.5,2.64);
        rail.holes.push(rect(0,sign*1.54,6.66,1.76));
        return rail;
      });
      stamp('temple-twin-rails',new THREE.ExtrudeGeometry(pair,{depth:.31,bevelSegments:2,bevelSize:.08,bevelThickness:.1}),10,0,chrome);
      dots(4.65,true);
    }
    if (id===42) plate([poly([side*2.5,0,-side*1.6,1.6,-side*2.47,0,-side*1.6,-1.6])],5.8,chrome);
    if (id===48) stamp('hinge-tab',new THREE.BoxGeometry(1.8,5.3,.5),1.28,-1,foil('#d1b88c'));
    if (id===65) plate([rect(0,.86,6,.63),rect(0,-.86,6,.63),rect(side*2.73,0,.54,1.8)],3.76,chrome);
    if (id===85) plate([poly([side*1.3,2,0,2,-side*1.46,0,0,-2,side*1.3,-2,-side*.13,0])],3,chrome);
    if (band) {
      plate([rect(0,0,id===13?7:12,1.22)],id===13?4.3:6.6,chrome);
      if(id!==28)plate([rect(0,0,.68,sections[3][2]*.91)],id===13?12.4:26.64,chrome);
      if(id===13)plate([rect(0,0,.51,sections[3][2]*.9)],9.8,chrome);
    }
    return true;
  }
  return false;
}
