import * as THREE from 'three';
import { trimShoulder } from './templeDetail';

type Section = [distance: number, width: number, height: number, lift?: number];

// Behind the focal plane, lift the deep blacks with the white studio fill.
// Do not tint the camera overlay or the hinge and its lettering.
function depthFill<T extends THREE.Material>(stock:T) {
  stock.onBeforeCompile=shader=>{
    shader.vertexShader='varying float armDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      armDepth=smoothstep(42.,136.,-position.z);
    `);
    shader.fragmentShader='varying float armDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if (!isOrthographic) {
        float fill=.115*armDepth;
        vec3 bounce=reflect(-geometryViewDir,normal);
        float card=1.-smoothstep(.055,.47,abs(bounce.y-.41));
        outgoingLight=mix(outgoingLight,vec3(.82,.85,.98),fill)+vec3(.049,.048,.064)*card;
      }
      #include <opaque_fragment>
    `);
  };
  return stock;
}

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

// D016 has mostly dark arms, with an amber patch just beyond the lower
// chamfer and a smaller one near the paddle, not all-over tortoise stock.
type Fleck = [at:number, span:number, strength:number];
const streaks:Partial<Record<number,Fleck[]>> = {
  3:[[.08,.01,.14],[.24,.042,.31],[.31,.021,.54],[.47,.05,.25],[.64,.032,.51],[.82,.037,.5],[.91,.028,.56]],
  16:[[.523,.059,1],[.91,.019,.76]],
  23:[[.27,.083,.42],[.416,.052,.53],[.804,.049,.83]],
  41:[[.224,.024,.58],[.266,.021,.58],[.51,.016,.64],[.826,.022,.35]],
  54:[[.37,.023,.68],[.435,.042,1],[.72,.031,.28],[.891,.027,.76]],
  55:[[.183,.036,.31],[.298,.093,.81],[.459,.037,.49],[.806,.071,.97],[.971,.038,.63]],
  58:[[.192,.122,.49],[.392,.054,.79],[.671,.055,.51],[.788,.113,.84],[.976,.028,.73]],
  83:[[.14,.016,.37],[.275,.041,.84],[.576,.018,.69],[.786,.023,.78],[.964,.036,.91]],
  94:[[.26,.022,.92],[.385,.029,.63],[.55,.013,.66],[.716,.021,.71],[.91,.014,.77]],
  95:[[.66,.014,.37],[.801,.025,.29],[.983,.019,1]],
};
function havanaArm(id:number) {
  const width = 192, height = 24;
  const flecks = streaks[id]!;
  const pearl = id===3;
  const base = pearl ? [244,237,225] : id===94 || id===95 ? [25,21,26] : [30,19,18];
  const tone = pearl ? [-96,-109,-112] : id===94 ? [149,45,22] : [163,112,43];
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const t = x / width;
      const wisp = (at: number, span: number) =>
        Math.exp(-(((t - at + .048 * (v - .5)) / span) ** 2 + ((v - .41) / .39) ** 2));
      let pigment = 0;
      for (const [at,span,strength] of flecks) pigment += strength*wisp(at,span);
      const grain = id===16 ? .95 + .05 * Math.sin(141*t + 15*v) :
        .86 + .11 * Math.sin(133*t + 16*v) + .07 * Math.cos(54*t + 27*v);
      const fleck = Math.min(1,pigment*grain);
      rgba.set([base[0]+tone[0]*fleck,base[1]+tone[1]*fleck,base[2]+tone[2]*fleck,255], (y*width+x)*4);
    }
  }
  const map = new THREE.DataTexture(rgba, width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({map, roughness:.22, clearcoat:.76, envMapIntensity:.35});
}

// Measured by eye against the shoulder, neck and tip in the catalogue.
// Scale is model mm; turn and taper use fractions of arm length. Shared
// shapes retain the same dimensions across photographed colourways.
type BendSpec = [turn:number, drop:number, inset:number, cap?:'flat'|'spoon'];
type Cut = [height:number, stock:number, start:number, end:number,
  neck:number, tip:number, ...bend:BendSpec];
const wayfarer: Cut = [8.2,3.5,.44,.61,3.9,8.8,.675,23,13,'spoon'];
const slimComo: Cut = [5.6,2.8,.295,.435,2.75,5.7,.704,24,12,'spoon'];
const catEye: Cut = [7.8,3.35,.13,.65,3.1,5.2,.65,20,16];
const cuts: Partial<Record<number,Cut>> = {
  1:[4.8,2.9,.095,.57,2.7,4.6,.62,22,15,'flat'],
  2:[8.3,3.5,.19,.62,3.5,8.65,.65,22,17,'spoon'],
  3:[8.2,3.3,.46,.64,3.8,5.2,.69,20,14],
  4:[6.5,3.1,.41,.54,3.1,6.8,.645,20,18,'flat'],
  5:catEye, 6:catEye,
  7:[9.4,3.9,.14,.61,3.8,7.4,.66,23,16,'flat'],
  8:wayfarer, 9:wayfarer, 10:wayfarer, 12:wayfarer, 14:wayfarer,
  15:[11.6,4.2,.41,.595,4.3,9.3,.67,24,14,'spoon'],
  20:wayfarer,
  21:[8.55,3.2,.38,.58,3.4,6.1,.642,22,17],
  22:[7.1,3.2,.33,.49,3.32,5.8,.671,24,12,'spoon'],
  23:slimComo,
  24:[11.6,4.2,.365,.57,3.6,7.4,.637,23,14,'flat'],
  25:[10.7,4,.418,.575,3.65,8.6,.655,24,13,'spoon'],
  26:[5.65,2.75,.31,.435,2.68,5.55,.692,23,13,'spoon'],
  27:[7.55,3.22,.31,.64,3.5,7.7,.666,22,12,'flat'],
  28:[7.8,3.6,.365,.625,4.1,9.05,.68,23,10,'flat'],
  29:[6.85,3.15,.26,.595,2.8,6.75,.663,21,14,'flat'],
  30:[10.3,3.95,.405,.553,3.7,8.6,.642,24,15,'spoon'],
  31:[6.2,3.2,.265,.405,3,7.2,.68,24,13],
  32:[6.8,3.1,.405,.51,2.5,4.8,.673,23,14],
  38:[11.55,4.65,.385,.532,3.85,10.25,.605,19,18,'flat'],
  39:[10.45,3.8,.32,.64,3.5,6.5,.654,21,14,'flat'],
  40:[8.9,3.75,.265,.54,3.75,8.3,.615,20,19,'spoon'],
  41:[6.35,3.05,.16,.565,2.93,6.75,.66,22,14,'flat'],
  42:[6.8,3.25,.24,.44,3,6.35,.667,21,14],
  43:[8.15,3.45,.24,.64,3.2,7.15,.644,23,12,'flat'],
  44:[9.65,3.7,.24,.63,3.2,7.25,.643,22,13,'flat'],
  45:[11.6,4,.28,.645,3.8,6.6,.668,23,18,'flat'],
  46:[9.6,3.7,.345,.601,3.1,5.55,.656,22,12,'flat'],
  47:[5.8,3,.16,.58,2.85,6.1,.66,23,12,'flat'],
  48:[11.7,4.2,.29,.62,3.7,7.9,.635,22,14,'flat'],
  49:[15.75,4.4,.29,.612,3.3,6.2,.677,23,13,'flat'],
  50:[10.7,3.8,.30,.59,3.55,6.35,.66,22,15,'flat'],
  51:[11.55,4,.36,.61,3.55,7.3,.682,25,13],
  52:[11.05,4.25,.205,.645,3.15,6.7,.684,23,13,'flat'],
  53:wayfarer, 54:slimComo, 55:slimComo,
  58:[7.8,3.3,.345,.515,3.3,6.9,.63,25,12,'spoon'],
  59:[7.55,3.35,.205,.59,3.08,6.4,.66,23,12],
  60:[8.65,3.65,.323,.53,3.65,6.95,.628,23,13,'flat'],
  61:[13.45,4.2,.395,.582,4.4,9.45,.604,21,16,'spoon'],
  62:[10.15,4.15,.425,.59,3.75,8.6,.665,23,13,'flat'],
  64:[9.85,3.91,.375,.566,3.9,8.1,.644,22,13,'spoon'],
  65:[11.45,3.8,.21,.63,3.6,5.85,.68,21,14,'flat'],
  67:[9.75,4.25,.33,.65,3.33,8.65,.658,23,16,'flat'],
  68:[7.1,3.3,.31,.44,3.6,6.2,.673,22,15],
  69:[6.75,3.1,.25,.61,3.2,7.05,.633,21,14,'flat'],
  70:[7.4,3.5,.13,.64,3.36,5.3,.686,22,14],
  71:[5.8,2.9,.165,.615,2.65,4.7,.691,22,13,'flat'],
  74:[13.55,4.1,.37,.628,3.45,5.05,.661,21,13,'flat'],
  75:[7.3,3.5,.18,.65,3.2,5.65,.632,23,12],
  78:[4.85,2.82,.099,.575,2.76,4.85,.602,20,16,'flat'],
  79:[8.45,3.65,.12,.65,3.1,5.55,.645,23,12],
  81:[10.4,3.52,.19,.62,3.7,7.35,.653,22,14,'spoon'],
  82:slimComo,
  83:[6.6,3.4,.25,.588,3.1,6.6,.688,23,16,'flat'],
  84:[7.55,3.65,.27,.513,3.2,6.2,.658,23,14,'flat'],
  85:[8.7,3.55,.245,.615,3.35,6.8,.668,24,13,'spoon'],
  87:slimComo,
  96:[9.2,3.85,.425,.545,3.75,7.75,.649,22,13,'spoon'],
  100:[5.9,3.1,.095,.602,2.9,6.7,.638,21,12,'spoon'],
  // Only folded views are available. Keep an estimated full-length sweep.
  102:[14.6,4.55,.165,.56,4.6,7.7,.68,23,16,'flat'],
};

// The first two dimensions describe the end of the metal assembly,
// not the width of the front rim. The jacket begins at the cuff.
type Rod = [cuff:number, gauge:number, neck:number, tip:number, ...bend:BendSpec];
const vented: Rod = [.487,3.8,3.25,6.8,.68,22,13,'flat'];
const ribbedAviator: Rod = [.59,1.96,2.95,6.25,.674,23,13,'flat'];
const rods: Partial<Record<number,Rod>> = {
  17:[.606,1.48,2.55,5.45,.697,22,13],
  34:[.617,1.03,2.38,5.8,.693,23,13],
  35:[.581,1.51,2.54,5.45,.69,23,15],
  36:ribbedAviator, 37:ribbedAviator,
  56:[.567,1.98,3.16,6.05,.655,23,14,'flat'],
  57:[.554,1.16,2.88,8.35,.689,27,16,'spoon'],
  63:[.254,4.3,3.08,6.9,.672,22,13,'flat'],
  66:[.265,4.56,3.2,7.2,.655,22,15,'flat'],
  72:[.332,3.5,2.4,5.9,.676,22,13,'spoon'],
  73:[.554,1.87,3.13,9.1,.668,23,17,'flat'],
  76:[.528,1.78,3.1,9.75,.643,23,15,'flat'],
  77:[.557,1.72,3.02,7.15,.651,24,14,'spoon'],
  80:[.57,2.02,3.04,6.25,.663,23,12,'flat'],
  86:[.354,6.38,4.02,7.45,.607,22,15,'flat'],
  88:vented,
  89:[.219,4.38,3.1,7.05,.657,21,15,'flat'],
  90:[.291,4.75,3.24,7.2,.648,21,16,'flat'],
  // The detail shot is a lens crop. Approximate the thin rear section.
  91:[.561,1.75,3.12,6.25,.677,21,13],
  92:vented,
  93:[.575,2.22,3.15,6.8,.678,22,13,'flat'],
  94:[.236,4.55,3.65,7.4,.658,22,14,'flat'],
  95:[.561,3.7,3.05,7.55,.66,23,12,'flat'],
  97:vented,
  98:[.566,3.75,3.15,7.55,.66,23,12,'flat'],
  99:[.567,2.3,3.25,5.95,.639,22,13,'spoon'],
  101:[.572,1.19,2.42,5.55,.681,23,15],
};

function shoulder(id: number, wide: boolean) {
  const cut=cuts[id];
  if (cut) {
    const [height,,start,end,,tip]=cut;
    return {height,start,end,tip};
  }
  if (id===13) return {height:6.85,start:.24,end:.685,tip:5.05};
  if (id===16) return {height:5.85,start:.31,end:.49,tip:5.6};
  if (id===18) return {height:15.1,start:.035,end:.655,tip:9.15};
  if (id===19) return {height:8.95,start:.365,end:.635,tip:7.85};
  // Generic dimensions for future frames without a photographed side.
  return { height: wide ? 10.6 : 7.5, start: .19, end: .66, tip: 6.8 };
}

function tipSections(width: number, neck: number, paddle: number, cap?: BendSpec[3]): Section[] {
  const sizes = [
    [.66, 1, 0], [.68, 1, 0], [.70, 1, 0], [.72, 1, 0],
    [.74, 1, 0], [.76, .99, .01], [.79, .98, .05], [.82, .97, .16],
    [.85, .95, .33], [.88, .94, .55], [.91, .93, .77],
    [.935, .92, .93], [.95, .91, .99], [.963, .91, 1],
  ];
  // A cut-off acetate tip stays broad up to the last few millimetres.
  // The spoon style has a narrower throat and a rounded terminal bulb.
  const radius = cap === 'flat' ? .012 : .037;
  const sections: Section[] = sizes.map(([t, w, h]) => {
    const flare = cap === 'flat' ? THREE.MathUtils.smoothstep(t,.736,.962) :
      cap === 'spoon' ? THREE.MathUtils.smoothstep(t,.821,.963) : h;
    return [t+(.037-radius)*h, width*w, THREE.MathUtils.lerp(neck,paddle,flare)];
  });
  for (const a of [.3, .58, .82, 1.05, 1.25, 1.45, 1.54]) {
    const roll = cap === 'flat' ? Math.pow(Math.cos(a),.46) : Math.cos(a);
    sections.push([1-radius + radius * Math.sin(a), width * .91 * Math.cos(a), paddle * roll]);
  }
  return sections;
}

// The side shots of these six frames reveal different return lengths and
// bends. Positions are fractions back from the hinge, spread and drop (mm).
type Bend = [back:number, spread:number, drop:number];
const returns: Partial<Record<number, Bend[]>> = {
  11: [[.25,.23,0],[.53,.5,.16],[.66,.36,.35],[.701,-.15,.72],[.735,-1.3,2.46],
    [.787,-5,9.8],[.854,-10.7,19.7],[.902,-15.7,25.5],[.92,-17.9,26.45]],
  13: [[.15,.42,0],[.43,1.03,.62],[.595,.16,1.17],[.681,-.8,1.93],[.717,-2.55,3.82],
    [.78,-5.38,10.3],[.895,-12.35,21.22],[.95,-15.7,24.05]],
  16: [[.19,.28,0],[.425,1.36,.57],[.62,.27,.86],[.686,-.85,1.5],[.734,-3,3.76],
    [.821,-6.9,11.8],[.894,-10.54,19.75],[.952,-12.82,24.19]],
  18: [[.135,.48,.29],[.392,1.87,1.14],[.54,1.75,1.36],[.628,.72,1.68],
    [.701,-2.71,4.7],[.773,-9.15,11.06],[.852,-16.55,18.2],[.923,-21.25,22.23]],
  19: [[.185,.29,0],[.427,1.04,.78],[.579,.71,1.46],[.645,-.5,2.13],
    [.704,-2.5,4.6],[.821,-8.3,14.6],[.894,-12.8,21.5],[.95,-15.3,25.7]],
  33: [[.21,.24,0],[.48,.37,.13],[.625,.21,.24],[.688,-.21,.83],[.746,-2.2,3.3],
    [.814,-5.3,10.16],[.895,-10.8,18.77],[.956,-14.1,21.67]],
};

// Keep the useful length of the sweep consistent as the inset and drop
// change. Extra points across the return keep narrow shafts from kinking.
function sweep(length:number, turn:number, drop:number, inset:number, wire:boolean):Bend[] {
  const bow = wire ? .85 : 1.7;
  const end = turn + Math.sqrt(Math.max(.05,(1-turn)**2 - (drop**2 + inset**2)/length**2));
  const rear = (t:number) => THREE.MathUtils.lerp(turn,end,t);
  return [
    [.14,bow*.32,.02],[.39,bow,.43],[turn-.115,bow*.75,.78],
    [turn-.048,bow*.36,1.02],[turn,-inset*.035,1.55],
    [rear(.149),-inset*.132,drop*.145],[rear(.325),-inset*.308,drop*.315],
    [rear(.68),-inset*.653,drop*.702],[rear(.918),-inset*.908,drop*.956],
    [end,-inset,drop],
  ];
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
  const cut = cuts[id];
  const rod = rods[id];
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
  const custom = returns[id] ?? (cut ? sweep(length,cut[6],cut[7],cut[8],false) :
    rod ? sweep(length,rod[4],rod[5],rod[6],true) : undefined);
  const path = new THREE.CatmullRomCurve3(custom ? [
    new THREE.Vector3(0,0,0),
    ...custom.map(([back,spread,drop])=>new THREE.Vector3(spread*side,-drop,-length*back)),
  ] : [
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
    const trim = id===94 ? havanaArm(94) :
      new THREE.MeshStandardMaterial({color:id===86?'#333336':id===72?'#312d2c':'#1e1d23',roughness:.29});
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
    const [cuff,gauge,neck,paddle] = rod!;
    if (!split) {
      const broad = id===86;
      const shoe = id===72 ? 2.65 : broad ? 4.48 : 3.3;
      add('temple-metal-stock', blade(path, [
        [.001,1.64,shoe],[.038,1.73,shoe*.98],[.081,1.83,shoe*1.08],
        [cuff*.58,1.93,THREE.MathUtils.lerp(shoe,gauge,.55)],
        [cuff-.015,2.04,gauge],[cuff+.004,2,gauge*.985],
      ]), metal);
    }
    const width = id===72 ? 2.16 : id===86 ? 3.1 : 2.65;
    const sleeve:Section[] = [
      [cuff,2.08,gauge],[cuff+.006,width*.94,gauge+.22],
      [THREE.MathUtils.lerp(cuff,.66,.33),width,gauge],
      [THREE.MathUtils.lerp(cuff,.66,.6),width,THREE.MathUtils.lerp(gauge,neck,.45)],
      [.615,width,neck+.12],...tipSections(width,neck,paddle,rod?.[7]),
    ];
    add('temple-sleeve',blade(path,sleeve),trim);
    if (id===94) {
      // The dark triangular end of the metal cap is outlined by the gold
      // substrate, with a warm shell fleck just behind it.
      const tip = new THREE.Shape();
      tip.moveTo(-7.1,0);
      tip.lineTo(-5.8,1.75);
      tip.lineTo(5.5,1.66);
      tip.lineTo(7.3,0);
      tip.lineTo(5.5,-1.66);
      tip.lineTo(-5.8,-1.75);
      tip.closePath();
      const badge = new THREE.ShapeGeometry(tip);
      const p = badge.getAttribute('position');
      for(let j=0;j<p.count;j++) {
        const q = path.getPointAt(cuff-(7.5+p.getX(j))/path.getLength());
        p.setXYZ(j,q.x+side*1.075,q.y+p.getY(j),q.z);
      }
      badge.computeVertexNormals();
      add('temple-chevron',badge,new THREE.MeshStandardMaterial({
        color:'#352b29',roughness:.36,side:THREE.DoubleSide,
      }));
    }
    return;
  }
  if (wire) {
    if (id===11 || id===33) {
      // The gold pair has a fluted front shaft, bright cuff and peach
      // paddle. D033 starts with a wider gunmetal shoe and narrows into
      // a fine silver spine visible under its transparent cover.
      const gold = id===11;
      const joint = gold ? .558 : .589;
      const gauge = gold ? 1.11 : 1.04;
      const shaft = new THREE.MeshStandardMaterial({
        color:gold?'#e6bc82':'#56575f',metalness:.86,roughness:.185,
        emissive:gold?'#f8c289':'#28272d',emissiveIntensity:gold?.51:.59,
      });
      shaft.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 r=reflect(-geometryViewDir,normal);
          float stripe=1.-smoothstep(.05,.28,abs(r.y+.48*r.z));
          outgoingLight=outgoingLight*(.41+.72*abs(r.y))+vec3(.8,.75,.67)*stripe;
          #include <opaque_fragment>
        `);
      };
      add('temple-metal-stem',blade(path,[
        [.001,1.85,3.02],[.013,1.9,3.09],[.035,1.68,gold?2.18:2.91],
        [.073,1.54,gold?1.88:2.38],[.148,1.31,gold?1.68:1.91],
        [.275,1.15,gold?1.37:1.49],[.418,1.06,gauge],[joint-.021,1,gauge],[joint,1,gauge],
      ]),depthFill(shaft));
      add('temple-collar',blade(path,[
        [joint-.022,1.37,1.5],[joint-.018,1.96,2.15],[joint-.015,2.1,2.38],
        [joint-.002,2.11,2.45],[joint+.003,1.92,2.18],
      ]),metal);
      const sleeve = new THREE.MeshPhysicalMaterial({
        color:gold?'#f2bb90':'#c3c9d0',roughness:.23,clearcoat:.78,
        transparent:true,opacity:gold?.86:.36,emissive:gold?'#edac7d':'#000000',emissiveIntensity:.46,
      });
      const jacket:Section[]=[
        [joint,2.02,2.39],[joint+.005,2.31,2.65],[.622,2.33,2.78],[.662,2.27,2.83],
        [.683,2.23,2.77],[.7,2.23,2.74],[.718,2.26,2.65],[.739,2.23,2.57],
        [.763,2.21,2.47],[.793,2.14,2.51],[.829,2.22,2.72],[.864,2.42,3.48],
        [.9,2.58,4.68],[.932,2.77,gold?6.5:5.45],[.951,2.82,gold?7.8:5.95],
        [.966,2.85,gold?8.12:6.22],[.98,2.75,gold?7.88:6.06],[.989,2.44,gold?6.76:5.21],
        [.995,1.87,4.55],[.999,1.03,2.51],[1,.14,.33],
      ];
      add('temple-sleeve',blade(path,jacket),depthFill(sleeve));
      if (!gold) {
        add('temple-sleeve-spine',blade(path,jacket.slice(0,-4).map(([t]):Section=>[t,.64,.7])),metal);
      }
      return;
    }
    const ribbed = [36,37,56,80,95,98,99].includes(id);
    if (ribbed) {
      const wide = id===95 || id===98;
      const [cuff,height,neck,paddle] = rod!;
      const end = wide ? .407:cuff-.026;
      const hub = wide ? .107:id===99?.122:.081;
      add('temple-shoe',blade(path,[
        [.001,1.84,3.18],[.038,1.96,3.12],[hub-.013,wide?2.32:1.96,wide?4.2:2.91],
        [hub,wide?2.3:1.92,wide?4.1:2.85],[hub+.002,1.71,2],
      ]),metal);
      const jacket:Section[] = [[hub-.002,1.55,height*.83]];
      for(let k=0;k<=12;k++) jacket.push([THREE.MathUtils.lerp(hub,end-.009,k/12),wide?1.99:1.7,height]);
      jacket.push([end-.002,1.52,height*.85],[end,1.31,1.49]);
      add('temple-ribbed-jacket',blade(path,jacket),ribbedSleeve(wide?178:212));
      add('temple-collar',blade(path,[
        [end-.003,1.31,1.49],[end+.001,1.18,1.4],...(wide?[[cuff-.06,1.22,1.42]] as Section[]:[]),
        [cuff-.022,1.35,1.59],[cuff-.018,2.14,2.78],[cuff+.001,2.18,2.8],[cuff+.003,1.84,2.18],
      ]),metal);
      const sleeve:Section[] = [
        [cuff,1.93,2.64],[cuff+.005,2.37,2.85],[.623,2.41,neck],...tipSections(2.42,neck,paddle,rod?.[7]),
      ];
      const jacketTip = id===95 ? havanaArm(95) : new THREE.MeshPhysicalMaterial({
        color:id===99?'#141415':'#17171d',roughness:.31,clearcoat:.51,envMapIntensity:.39,
      });
      add('temple-sleeve',blade(path,sleeve),depthFill(jacketTip));
      if (id===56) trimShoulder(group,id,side,path,sleeve,metal);
      return;
    }
    const fine = [34,35,57,101].includes(id);
    const [cuff,gauge,neck,paddle] = rod ?? [.533,1.68,3.25,6.8];
    const trim = fine ? 2.35 : id===17 ? 2.45 : 2.95;
    // D035 carries a wider rose gold nameplate. D073 and D093 have
    // flattened wedge-shaped shoulders rather than round wire stems.
    const shoe = id===35 ? 3.93 : id===73 ? 5.78 : id===93 ? 4.05 : 2.85;
    const rootLength = id===35 ? .17 : id===93 ? .143 : .046;
    const stemSections:Section[] = [
      [.001,1.74,shoe],[.022,1.77,shoe],[rootLength,1.59,shoe*.98],
      [rootLength+.032,1.5,id===73 ? 4.48 : (gauge+shoe)/2],
      [.238,1.38,id===73 ? 3.25 : id===93 ? 3.1 : gauge*1.13],
      [.31,1.23,id===73 || id===93 ? gauge*1.22 : gauge],[.415,1.2,gauge],
      [cuff-.018,1.2,gauge],[cuff-.01,1.62,trim],
      [cuff-.008,1.98,trim],[cuff+.002,1.98,trim],[cuff+.004,1.6,trim*.9],
    ];
    const shaft = id===17 || id===73 ? new THREE.MeshStandardMaterial({
      color:id===17?'#171920':'#292a2e',metalness:.42,roughness:.36,
    }) : fine ? new THREE.MeshStandardMaterial({
      color:id===35?'#d5a188':id===34?'#baa18c':'#e5bd85',
      emissive:id===35?'#c68e77':id===34?'#71543c':'#cf9554',
      emissiveIntensity:.38,metalness:.85,roughness:.21,
    }) : metal;
    add('temple-metal-stem',blade(path,stemSections),shaft);
    if (id===35) trimShoulder(group,id,side,path,stemSections,metal);
    const clear = [17,34,35,101].includes(id);
    const peach = id===57;
    const cover = clear || peach
      ? new THREE.MeshPhysicalMaterial({color:clear?'#c8cbd2':'#f0bf98',roughness:.24,
          transparent:true,opacity:clear ? .37 : .87,clearcoat:.65,
          emissive:peach?'#e6a672':'#000000',emissiveIntensity:.42})
      : new THREE.MeshPhysicalMaterial({color:'#171820',roughness:.31,clearcoat:.56});
    const width = fine ? 2.14 : id===17 ? 2.27 : 2.66;
    const sleeve:Section[] = [
      [cuff,1.84,trim*.92],[cuff+.003,2,trim],
      [cuff+.007,width,neck],[(cuff+.007+.66)/2,width,neck],
      ...tipSections(width,neck,paddle,rod?.[7]),
    ];
    add('temple-sleeve',blade(path,sleeve),depthFill(cover));
    if (clear) {
      const spine = sleeve.slice(0,-7).map(([t]):Section=>[t,.58,.68]);
      add('temple-sleeve-spine',blade(path,spine),metal);
    }
    return;
  }

  // Follow the upper edge of each blank as the underside sweeps up. Broad
  // fashion frames have a more pronounced step than classic thin arms.
  const stock = cut ? cut[1] : id===13 ? 2.65 : id===16 ? 2.82 : id===19 ? 3.25 : height >= 10 ? 4.1 : 3.7;
  const neck = cut ? cut[4] : id===16 ? 2.76 : id===18 ? 4.28 : 3.6;
  const neckWidth = cut ? THREE.MathUtils.clamp(stock*.786,2.15,3.36) : id===13 || id===16 ? 2.2 : 3.12;
  const sections: Section[] = [
    [.001, stock - .84, height - .98], [.0035, stock - .25, height - .29],
    [.007, stock - .045, height - .045], [.012, stock, height],
  ];
  for (let j = 1; j <= 27; j++) {
    const t = .012 + j / 28 * .648;
    const taper = THREE.MathUtils.smoothstep(t, start, end);
    const u = id===16 ? .58 * THREE.MathUtils.smoothstep(t,.31,.42) + .42 * t / .66 :
      id===18 ? .63 * t / .66 + .37 * taper : cut === slimComo ? .58*taper + .42*t/.66 :
      cut && start<.22 ? .5*taper + .5*t/.66 : .82 * taper + .18 * t / .66;
    const waist = id===38 ? 1.8 * THREE.MathUtils.smoothstep(t,.37,.47)*(1-THREE.MathUtils.smoothstep(t,.47,.61)) :
      id===45 ? 3.05 * (1-THREE.MathUtils.smoothstep(t,.025,.14)) :
      id===49 ? 1.65 * THREE.MathUtils.smoothstep(t,.303,.35)*(1-THREE.MathUtils.smoothstep(t,.35,.55)) : 0;
    sections.push([t, THREE.MathUtils.lerp(stock, neckWidth, u),
      THREE.MathUtils.lerp(height, neck, u)-waist, upperBias * u + waist*.32]);
  }
  for (const [t, w, h] of tipSections(neckWidth, neck, tip,cut?.[9])) sections.push([t, w, h, upperBias]);
  const stem = streaks[id] ? havanaArm(id) :
    id===6 || id===75 ? new THREE.MeshPhysicalMaterial({color:id===6?'#443d43':'#29272e',roughness:.24,clearcoat:.59}) :
    id===26 || id===31 ? new THREE.MeshPhysicalMaterial({color:'#363446',roughness:.27,transparent:true,opacity:.77,clearcoat:.7}) :
    id===13 ? new THREE.MeshPhysicalMaterial({color:'#272633',transparent:true,opacity:.82,roughness:.23,envMapIntensity:.34,clearcoat:.6}) :
    id===18 ? new THREE.MeshPhysicalMaterial({color:'#181b26',emissive:'#292a36',emissiveIntensity:.82,roughness:.45,clearcoat:.18}) :
    id===19 ? new THREE.MeshPhysicalMaterial({color:'#443d51',transparent:true,opacity:.69,roughness:.24,envMapIntensity:.34,clearcoat:.6}) :
    id===68 ? new THREE.MeshPhysicalMaterial({color:'#211f20',roughness:.27,clearcoat:.45}) : body;
  // Preserve the front's own shader: only the arm receives distance fill.
  add('temple-sculpted-blade', blade(path, sections), depthFill(stem===body?stem.clone():stem));
  if (id===4) {
    const at = sections[19][0], [,w,h,lift] = sections[19];
    add('temple-red-seam',blade(path,[[at-.0024,w+.04,h+.07,lift],[at+.0024,w+.04,h+.07,lift]]),
      new THREE.MeshStandardMaterial({color:'#531718',roughness:.45}));
  }
  // Visible through the clear acetate: a flat hinge plate narrowing into
  // the wire reinforcement. Keep its axis centred within the curved stock.
  if (stem.transparent) {
    const plateEnd = id===13 ? .105 : id===19 ? .245 : id===21 ? .08 : id===27 ? .433 :
      id===32 ? .525 : id===39 ? .26 : id===65 ? .098 : id===71 ? .15 : id===96 ? .225 : .265;
    const extended = [27,39,52,59,65,71,96].includes(id);
    const core: Section[] = [];
    for (const [t, , , lift = 0] of sections) {
      if (t > (extended ? .91 : .66)) break;
      if (extended && t>.66 && t<.9 && t!==.74 && t!==.82) continue;
      const mix = THREE.MathUtils.smoothstep(t, plateEnd - .035, plateEnd);
      const h = THREE.MathUtils.lerp(Math.min(4,height*.44),extended ? .63 : .78,mix);
      core.push([t,.56,h,lift]);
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
