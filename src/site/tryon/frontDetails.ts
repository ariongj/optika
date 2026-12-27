import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SunProfile } from './sunProfile';

type Sag = (x:number,y:number)=>number;

// The bright faces are polished, with a narrow return on the dark surround.
// Build at the milled surface rather than burying a sphere in the bevel.
export function addInlays(root:THREE.Group, profile:SunProfile, side:number,
  edge:number, height:number, sag:Sag, metal:THREE.Material) {
  const {id,style:s}=profile;
  const brow=s.rim==='brow';
  if (s.pins==='none' && id!==48) return;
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
  if(id===48) {
    trim('inset-bridge-end',new RoundedBoxGeometry(2.3,5.46,4.45,2,.26),1.73,6.86,-2.14);
  } else if(id===68){
    const ring=new THREE.SphereGeometry(1,14,10);
    for(const [x,v] of [[-1.33,-.29],[0,.59],[1.33,-.29]]) {
      trim('trefoil',ring,5.14+x,y+v).scale.set(1.36,1.15,.34);
    }
  } else if(id===42){
    const emblem=new THREE.Shape();
    emblem.moveTo(-3.1,.3);
    for(const [u,v] of [[1.62,1.8],[3,0],[1.57,-1.68],[-3.1,-.4]])emblem.lineTo(u,v);
    emblem.closePath();
    const insert=trim('kite-inlay',new THREE.ExtrudeGeometry(emblem,{
      depth:.1,bevelThickness:.12,bevelSize:.12,bevelSegments:2,
    }),6.44,y);
    insert.scale.x=-side;
  } else if (id===13 || id===16) {
    // A polished return bent around the outside of the hinge, rather
    // than a flat line that stops short of the endpiece.
    const broad=id===13;
    const y0=height-(broad?1.03:0);
    const rail=[[5.82,-.18,0],[4.65,-.12,.06],[1.17,.09,.14],[.22,.31,-.09],
      [-.06,.44,-.96],[-.08,.48,-3.63],[.18,.46,-5.15],[1.03,.45,-6.34]]
      .map(([d,v,z])=>new THREE.Vector3(side*(edge-d),y0+v,sag(edge-d,y0+v)+z0+z));
    const curve=new THREE.CatmullRomCurve3(rail);
    const inlay=new THREE.TubeGeometry(curve,24,broad?1.07:.72,12);
    const pos=inlay.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const t=Math.floor(i/13)/24;
      const p=curve.getPointAt(t);
      pos.setXYZ(i,p.x+.6*(pos.getX(i)-p.x),p.y+(pos.getY(i)-p.y)*(.39+.61*THREE.MathUtils.smoothstep(t,0,.26)),p.z+.6*(pos.getZ(i)-p.z));
    }
    inlay.computeVertexNormals();
    finish.emissiveIntensity=.71;
    const band=new THREE.Mesh(inlay,finish);
    band.name='wrapped-hinge-inlay';
    root.add(band);
  } else if(s.pins==='dash'){
    const twin=id===41 || id===43;
    for(const v of twin?[-.62,0,.62]:[0]) {
      const bar=new RoundedBoxGeometry(twin?4.75:5.2,twin?.48:id===83?1.2:.91,.61,2,twin?.22:.3);
      trim('hinge-stripe',bar,twin?5.21:3.24,y+v,.09,v===0&&twin?metal:finish);
    }
  } else if(s.pins==='almond'){
    const pin=trim('oval-rivet',new THREE.SphereGeometry(1,20,12),brow?5.24:4.77,y);
    pin.scale.set(brow?2.98:2.25,brow?.81:.76,.52);
  } else {
    for(const v of s.pins==='pair'?[-2.4,2.4]:[0]){
      const pin=trim('twin-rivet',new THREE.SphereGeometry(1,16,10),4.31-v*.14,y+v);
      pin.scale.set(.72,.72,.49);
    }
  }
}
