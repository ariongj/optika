import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SunProfile } from './sunProfile';
import { transferGeometry } from './lensDetails';

type Sag = (x:number,y:number)=>number;

// The bright faces are polished, with a narrow return on the dark surround.
// Build at the milled surface rather than burying a sphere in the bevel.
export function addInlays(root:THREE.Group, profile:SunProfile, side:number,
  edge:number, height:number, sag:Sag, metal:THREE.Material) {
  const {id,style:s}=profile;
  const brow=s.rim==='brow';
  // The darker hinge leaf can be seen through these translucent endpieces.
  // It sits inside the milled stock, behind the top surface, never on the lens.
  const crystal=[6,21,26,27,31,32,39,44,47,49,50,51,52,59,65,68,71,75,85,96].includes(id);
  const cross=side<0 && [5,6,75,79].includes(id);
  if (s.pins==='none' && id!==48 && !crystal && !cross) return;
  const z0=(brow?5:s.arm==='wide'?5.5:4.65)/2-.27;
  const finish = new THREE.MeshStandardMaterial({
    color:s.accent, metalness:.73,roughness:.22,emissive:s.accent,
    emissiveIntensity:id===42?.18:.37,envMapIntensity:.96,
  });
  function trim(name:string,g:THREE.BufferGeometry,offset:number,y:number,depth=0,m:THREE.Material=finish){
    const px=side*(edge-offset);
    const mesh=new THREE.Mesh(g,m);
    mesh.position.set(px,y,sag(px,y)+z0+depth);
    mesh.rotation.y=Math.atan((sag(px-.1,y)-sag(px+.1,y))*5);
    mesh.rotation.x=Math.atan(-y/147.5);
    mesh.name=name;
    root.add(mesh);
    return mesh;
  }
  const y=height;
  const dark = () => new THREE.MeshStandardMaterial({color:'#221f23',roughness:.28,metalness:.54});
  if (crystal) {
    const available = edge-profile.dims.lensWidth-profile.dims.bridgeWidth/2;
    const span = THREE.MathUtils.clamp(available-1.2,3.1,6.2);
    const clear = [21,32,39,50,65,71].includes(id);
    const tint = new THREE.MeshStandardMaterial({
      color:clear?'#797372':'#30272b',roughness:.27,metalness:.64,
    });
    const lug = id===65 ? 5.5 : .87+span/2;
    trim('inset-hinge-leaf',new RoundedBoxGeometry(span,4.19,.78,1,.26),lug,y,-2.83,tint);
    if (id===32) {
      for(const sign of [-1,1]) {
        trim('inset-hinge-fastener',new THREE.CylinderGeometry(.72,.72,.58,12)
          .rotateX(Math.PI/2),lug+span*.24,y+sign*1.13,-2.22,dark());
      }
    } else if (![6,31,49,51,75].includes(id)) {
      const barrel = new THREE.CylinderGeometry(.91,.91,1.17,12);
      for(const v of [-1.4,0,1.4]) {
        trim('inset-knuckle',barrel,lug+span*.22,y+v,-1.97,v===0?tint:metal);
      }
    }
    if (id===65) {
      const head=new THREE.SphereGeometry(1,14,8).scale(.59,.59,.29);
      for(const v of [3.5,7.1]) trim('hinge-plate-pin',head,1.9,v,.06);
    }
  }
  if (cross) {
    // D005/006/075/079: silver cross-square printed on the acetate corner.
    // Only D081 puts the mark on the lens itself.
    const g=transferGeometry('cross',2.54);
    const x=-profile.dims.lensWidth-profile.dims.bridgeWidth/2-.78;
    const p=g.getAttribute('position');
    for(let j=0;j<p.count;j++) {
      const u=x+p.getX(j),v=y+p.getY(j)+.49;
      p.setXYZ(j,u,v,sag(u,v)+z0+.09);
    }
    g.computeBoundingBox();
    const mark=new THREE.Mesh(g,new THREE.MeshBasicMaterial({
      color:'#ece4e3',transparent:true,opacity:id===6 || id===75 ? .29:.46,depthWrite:false,
    }));
    mark.name='acetate-cross';
    mark.renderOrder=3;
    root.add(mark);
  }
  if (s.pins==='none' && id!==48) return;
  if(id===48) {
    trim('inset-bridge-end',new RoundedBoxGeometry(2.3,5.46,4.45,2,.26),1.73,6.86,-2.14);
  } else if(id===68){
    // Double lobe with a pinched waist, not a three-stud flower.
    const pair=new THREE.Shape();
    pair.moveTo(-.55,.82);
    pair.bezierCurveTo(-3.2,2.12,-3.2,-2.12,-.55,-.82);
    pair.quadraticCurveTo(0,-.59,.55,-.82);
    pair.bezierCurveTo(3.2,-2.12,3.2,2.12,.55,.82);
    pair.quadraticCurveTo(0,.59,-.55,.82);
    trim('double-lobe',new THREE.ExtrudeGeometry(pair,{
      depth:.09,bevelSegments:2,bevelSize:.12,bevelThickness:.16,curveSegments:6,
    }),5.18,y);
  } else if(id===42){
    const emblem=new THREE.Shape();
    emblem.moveTo(-3.1,.3);
    for(const [u,v] of [[1.62,1.8],[3,0],[1.57,-1.68],[-3.1,-.4]])emblem.lineTo(u,v);
    emblem.closePath();
    const edging=new THREE.MeshStandardMaterial({color:'#d9d6cf',metalness:.76,roughness:.2,
      emissive:'#d9d6cf',emissiveIntensity:.28});
    const insert=trim('kite-inlay',new THREE.ExtrudeGeometry(emblem,{
      depth:.1,bevelThickness:.12,bevelSize:.12,bevelSegments:2,
    }),6.44,y,0,edging);
    insert.scale.x=-side;
    const face=trim('kite-enamel',new THREE.ShapeGeometry(emblem),6.44,y,.23,dark());
    face.scale.x=-side;
  } else if ([13,16,22,23,26,28,54,55,58,82,83,87].includes(id)) {
    // A polished return bent around the outside of the hinge, rather
    // than a flat line that stops short of the endpiece.
    const broad=id===13;
    const y0=height-(broad?1.03:0);
    const flat=id===28 || id===83;
    const rail=[[flat?4.26:5.82,-.18,0],[flat?3.6:4.65,-.12,.06],[1.17,.09,.14],[.22,.31,-.09],
      [-.06,.44,-.96],[-.08,.48,-3.63],[.18,.46,-5.15],[flat?.42:1.03,.45,-6.34]]
      .map(([d,v,z])=>new THREE.Vector3(side*(edge-d),y0+v,sag(edge-d,y0+v)+z0+z));
    const curve=new THREE.CatmullRomCurve3(rail);
    const inlay=new THREE.TubeGeometry(curve,24,broad?1.07:id===28?.52:id===83?.6:id===16?.72:.86,12);
    const pos=inlay.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const t=Math.floor(i/13)/24;
      const p=curve.getPointAt(t);
      const taper=id===83 ? 1 : .39+.61*THREE.MathUtils.smoothstep(t,0,.26);
      pos.setXYZ(i,p.x+.6*(pos.getX(i)-p.x),p.y+(pos.getY(i)-p.y)*taper,p.z+.6*(pos.getZ(i)-p.z));
    }
    inlay.computeVertexNormals();
    finish.emissiveIntensity=.71;
    const band=new THREE.Mesh(inlay,finish);
    band.name='wrapped-hinge-inlay';
    root.add(band);
    if (!flat && id!==13 && id!==16) {
      const groove=new THREE.TubeGeometry(curve,20,.092,5);
      const p=groove.getAttribute('position');
      for(let j=0;j<p.count;j++) {
        const t=Math.floor(j/6)/20;
        const angle=THREE.MathUtils.smoothstep(t,.36,.58)*Math.PI/2;
        p.setXYZ(j,p.getX(j)+side*.47*Math.sin(angle),p.getY(j),p.getZ(j)+.47*Math.cos(angle));
      }
      groove.computeVertexNormals();
      const channel=new THREE.Mesh(groove,dark());
      channel.name='hinge-flute';
      root.add(channel);
    }
  } else if(s.pins==='dash'){
    // D041 and D047 have rectangular ribbing; D043 is taller, with a
    // taper towards the temple. The ridges sit proud of a dark seat.
    const h=id===43?2.68:2.03;
    const seat=new RoundedBoxGeometry(4.78,h,.57,2,.27);
    const x=id===47 ? 5.86:5.45;
    if (id===43) {
      const p=seat.getAttribute('position');
      for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)*(1-side*p.getX(i)*.064));
      seat.computeVertexNormals();
    }
    trim('hinge-seat',seat,x,y,.02,dark());
    for(const v of [-1,0,1]) {
      const bar=new RoundedBoxGeometry(4.64,.31,.37,1,.139);
      const rib=trim('hinge-stripe',bar,x,y+v*(h*.5-.23),.28);
      if(id===43) rib.rotation.z=-side*v*.074;
    }
  } else if(s.pins==='almond'){
    const broad=brow || id===30 || id===96;
    const x=broad?5.91:id===25 || id===64?5.36:4.77;
    const semi=broad?3.04:2.25;
    const bed=new THREE.SphereGeometry(1,16,8).scale(semi+.16,.99,.25);
    trim('oval-bezel',bed,x,y,-.04,dark());
    const pin=trim('oval-rivet',new THREE.SphereGeometry(1,20,12),x,y,.08);
    pin.scale.set(semi,broad?.85:.76,.52);
  } else {
    const spacing=id===60?1.76:id===24 || id===40?2.17:2.4;
    for(const v of s.pins==='pair'?[-spacing,spacing]:[0]){
      if(id===60 || id===24 || id===40) {
        trim('rivet-setting',new THREE.TorusGeometry(.66,.127,6,16),4.31-v*.14,y+v,.13);
        trim('rivet-centre',new THREE.SphereGeometry(1,12,6),4.31-v*.14,y+v,.06,dark())
          .scale.set(.56,.56,.17);
        continue;
      }
      const pin=trim('twin-rivet',new THREE.SphereGeometry(1,16,10),4.31-v*.14,y+v);
      pin.scale.set(.72,.72,.49);
    }
  }
}
