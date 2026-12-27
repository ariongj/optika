import * as THREE from 'three';

// A sparse supporting hull keeps the empty space behind the bridge out of
// the camera fit. Compute once on change, reuse while orbiting the product.
export function silhouette(model:THREE.Group) {
  const samples:THREE.Vector3[]=[];
  model.updateMatrixWorld(true);
  const points:THREE.Vector3[]=[];
  model.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||o===model.userData.occluder||o===model.userData.shadow)return;
    const attr=o.geometry.getAttribute('position');
    for(let i=0;i<attr.count;i+=4) points.push(new THREE.Vector3().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld));
  });
  for(let i=0; i<128; i++) {
    const y=1-(2*i+1)/128,r=Math.sqrt(1-y*y);
    const dir=new THREE.Vector3(r*Math.cos(2.39996*i),y,r*Math.sin(2.39996*i));
    let best=-Infinity, support=points[0];
    for (const p of points) {
      const d=dir.dot(p);
      if(d>best){best=d;support=p;}
    }
    if (!samples.includes(support)) samples.push(support);
  }
  return samples;
}

// Close to a true side profile, lift the studio camera over the
// table, rather than pitching the hinges about their own axis.
// The same orientation must be used for projection and for fitting.
export function orbitRotation(yaw:number,pitch:number,roll:number) {
  const lift=THREE.MathUtils.smoothstep(Math.abs(Math.sin(yaw)),.93,.997);
  const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch*(1-lift),yaw,0,'YXZ'));
  if(lift) rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pitch*lift));
  if(roll) rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),roll));
  return rotation;
}

// Fit projected support points to a fixed crop including perspective.
// The optical centre in camera space is not the centre of the world box.
export function orbitFit(samples:THREE.Vector3[],yaw:number,pitch:number,aspect:number,zoom:number,distance:number,roll=0) {
  const rotation=new THREE.Matrix4().makeRotationFromQuaternion(orbitRotation(yaw,pitch,roll));
  const pts=samples.map(p=>p.clone().applyMatrix4(rotation));
  const box=new THREE.Box3().setFromPoints(pts);
  const centre=box.getCenter(new THREE.Vector3());
  const halfX=aspect*.887,halfY=.747;
  const front=box.max.z;
  let scale=Math.min(halfX/(box.max.x-centre.x),halfY/(box.max.y-centre.y));
  for(let k=0;k<4;k++){
    let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity;
    for(const p of pts) {
      const factor=scale/(1+(front-p.z)*scale/distance);
      const x=(p.x-centre.x)*factor,y=(p.y-centre.y)*factor;
      l=Math.min(l,x);r=Math.max(r,x);
      b=Math.min(b,y);t=Math.max(t,y);
    }
    centre.x+=(r+l)*.56/scale;centre.y+=(t+b)*.56/scale;
    scale*=Math.min(2*halfX/(r-l),2*halfY/(t-b));
  }
  return {scale:scale*zoom,maxScale:scale*1.035*Math.max(1,zoom),center:centre};
}

// Four soft contacts on the product table. Orient this only to the studio
// camera; it is never rendered over a wearer's face.
export function tableShadow() {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader:`
      varying vec2 st;
      float falloff(vec2 p,vec2 r) {vec2 d=p/r;return exp(-dot(d,d));}
      void main(){
        vec2 p=vec2(abs(st.x-.5),st.y);
        float shadow=.11*falloff(p-vec2(.09,.5),vec2(.245,.29))
          + .2*falloff(p-vec2(.135,.242),vec2(.138,.061))
          + .19*falloff(p-vec2(.134,.234),vec2(.079,.018))
          + .13*falloff(p-vec2(.205,.737),vec2(.048,.062))
          + .045*falloff(p-vec2(.258,.58),vec2(.065,.22));
        shadow*=1.0-smoothstep(.37,.49,p.x);
        gl_FragColor=vec4(.105,.065,.046,shadow);
      }
    `,
  }));
  mesh.renderOrder=-2;
  mesh.visible=false;
  return mesh;
}
