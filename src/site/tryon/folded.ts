import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// D102 is photographed with its two lenses back-to-back, not merely
// with its temples closed. This is a static catalogue pose. The hidden
// return of each temple is an estimate, not a mechanical specification.
type Restore = () => void;
const poses = new WeakMap<THREE.Group, Restore>();

/** Apply only to D102 in the comparison stage. Recompute the orbit hull
 * after switching, while the root transform is still at identity. */
export function setFolded(model: THREE.Group, closed: boolean): void {
  const restore = poses.get(model);
  if (!closed) {
    restore?.();
    poses.delete(model);
    return;
  }
  if (restore) return;
  const frame = model.children[0];
  const rim = frame?.getObjectByName('milled-acetate-front');
  const arms: THREE.Group[] | undefined = model.userData.arms;
  if (!(rim instanceof THREE.Mesh) || !arms?.[0] || !arms[1]) return;
  const undo: Restore[] = [];
  const half = Math.abs(arms[0].position.x) / 2;
  const unit = frame.scale.x;
  const rest = [model.userData.restDepth, model.userData.restHeight];
  model.userData.restDepth = 0;
  model.userData.restHeight = 25.7 * unit;
  const tilt = .024;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const axis = 12.25;
  const finish = new THREE.MeshPhysicalMaterial({
    color:'#141415', emissive:'#222226', emissiveIntensity:.76, roughness:.52, clearcoat:.11,
  });
  finish.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1.-abs(dot(normal, geometryViewDir));
      float rim = smoothstep(.05,.54,normal.x);
      outgoingLight += vec3(.017,.017,.019)*rim + vec3(.022)*edge*edge;
      #include <opaque_fragment>
    `);
  };
  const originalFinish = rim.material;
  rim.material = finish;
  // The plain D102 front material has no maps. Release any cached
  // program now: unloading a folded pair traverses only its active
  // materials. Three reacquires the original program on reopening.
  originalFinish.dispose();
  undo.push(() => { finish.dispose(); rim.material = originalFinish; });
  // Both halves rotate out from the saddle. Preserve the original
  // camber, normals, UVs and rear-facing (reversed) lens transfer.
  for (const part of [...frame.children]) {
    if (part === model.userData.shadow) continue;
    if (part instanceof THREE.Mesh && part === rim) {
      const source = part.geometry as THREE.BufferGeometry;
      const geometry = source.clone();
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        // Wrap just the narrow saddle across the gap. No triangles
        // connecting the two lenses across their viewing apertures.
        const reach = Math.max(5, Math.abs(x));
        const join = THREE.MathUtils.clamp(x/5,-1,1);
        const tuck = 1.-Math.abs(join);
        const y = p.getY(i);
        p.setXYZ(i, half - reach*c + z*s + tuck*(z-1.1), y + tuck*(14-y)*.49,
          -join * (axis + reach*s + z*c + y*.059));
      }
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      part.geometry = geometry;
      source.dispose();
      undo.push(() => { geometry.dispose(); part.geometry = source; });
    } else if (part instanceof THREE.Mesh) {
      part.geometry.computeBoundingBox();
      const right = part.geometry.boundingBox.getCenter(new THREE.Vector3()).x > 0;
      const original = part.matrix.clone();
      part.rotation.y = right ? Math.PI - tilt : tilt;
      part.rotateOnWorldAxis(new THREE.Vector3(1,0,0), right ? -.059 : .059);
      part.position.set(half, 0, right ? -axis : axis);
      const material = part.material;
      if (part.name === 'lens-transfer-ax') {
        const side = material.side;
        material.side = THREE.DoubleSide;
        material.needsUpdate = true;
        undo.push(() => { material.side = side; material.needsUpdate = true; });
      }
      undo.push(() => { original.decompose(part.position, part.quaternion, part.scale); });
    }
  }
  // Only the dark rectangular endpieces and narrow recess are visible
  // from the outside. Avoid suggesting a particular internal mechanism.
  for (const side of [-1,1]) {
    const block = new THREE.Mesh(new RoundedBoxGeometry(6.4,12.64,14.1,3,.62),finish);
    block.name = 'folded-bridge-end';
    block.position.set(half-3.65,14.04,side*9);
    frame.add(block);
    undo.push(() => { frame.remove(block); block.geometry.dispose(); });
  }

  // The two paddles emerge side by side below the brow in photo 3.
  // Reuse each actual arm's rolled section and hardware; turn the
  // return down and back inside its own half of the folded frame.
  for (const [i, arm] of arms.entries()) {
    const sign = i === 0 ? 1 : -1;
    const origin = arm.position.clone();
    const rotation = arm.quaternion.clone();
    arm.position.set(-half+1.2, origin.y, sign * 6.6);
    arm.rotation.y = -Math.PI/2;
    undo.push(() => { arm.position.copy(origin); arm.quaternion.copy(rotation); });
    const blade = arm.getObjectByName('temple-sculpted-blade');
    if (!(blade instanceof THREE.Mesh)) continue;
    const source = blade.geometry as THREE.BufferGeometry;
    const geometry = source.clone();
    const p = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    // Parametrise the elbows by the original fractional arc length.
    // The turn nearest the saddle sits below the saddle itself.
    const path = new THREE.CatmullRomCurve3([
      [0,0],[19,-1],[39,-3],[50,-7],[57,-18],[64,-33],
      [63,-39],[46,-39.5],[27,-38],[13,-37],[4,-36],
    ].map(([x,y]) => new THREE.Vector3(x,y,0)));
    for (let j=0; j<p.count; j++) {
      const t = uv.getX(j);
      const centre = path.getPointAt(t);
      const direction = path.getTangentAt(t);
      const ht = THREE.MathUtils.lerp(14.6,4.4,THREE.MathUtils.smoothstep(t,.06,.41))
        + 3.3 * THREE.MathUtils.smoothstep(t,.78,.955);
      const cap = THREE.MathUtils.clamp((t-.963)/.037,0,1);
      const offset = (uv.getY(j)-.5) * ht * Math.sqrt(Math.max(.0004,1-cap*cap));
      // The original sweep has 20 points per section, repeated for
      // its two end caps. Use its own cross section to taper the tip.
      const lateral = Math.cos(Math.PI*j/10) * (2.18-.52*t) * Math.sqrt(Math.max(.0004,1-cap*cap));
      p.setXYZ(j, lateral - sign * 2.4 * THREE.MathUtils.smoothstep(t,.06,.45),
        centre.y + direction.x*offset, -centre.x + direction.y*offset);
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    source.dispose();
    blade.geometry = geometry;
    undo.push(() => { geometry.dispose(); blade.geometry = source; });
  }
  poses.set(model, () => {
    for (const revert of undo) revert();
    [model.userData.restDepth,model.userData.restHeight] = rest;
  });
}
