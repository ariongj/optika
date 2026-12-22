// The light the exploded pair hangs in: a dark photo studio with soft boxes whose light falls off across them, so that
// polished black shows long gradients instead of white rectangles and a clear lens has something elegant to reflect.
import * as THREE from 'three';

/** Pre-filtered environment for a renderer. */
export function createStudio(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const s = new THREE.Scene();
  const trash: { dispose(): void }[] = [];
  const room = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.012, 0.012, 0.013), side: THREE.BackSide }));
  trash.push(room.geometry, room.material);
  s.add(room);
  /** power falls from `k` at one side to `k · fall` at the other (across x of the box), with soft ends */
  const box = (w: number, h: number, at: [number, number, number], color: [number, number, number], k: number, fall = 0.15, soft = 0.12) => {
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: { c: { value: new THREE.Vector3(...color).multiplyScalar(k) }, fall: { value: fall }, soft: { value: soft } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 c; uniform float fall; uniform float soft; varying vec2 vUv;
        void main() {
          float e = smoothstep(0.0, soft, vUv.x) * smoothstep(0.0, soft, 1.0 - vUv.x) * smoothstep(0.0, soft, vUv.y) * smoothstep(0.0, soft, 1.0 - vUv.y);
          gl_FragColor = vec4(c * mix(fall, 1.0, pow(vUv.x, 1.6)) * e, 1.0);
        }`,
    });
    const g = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    trash.push(g, m);
    s.add(mesh);
  };
  const white: [number, number, number] = [1, 0.985, 0.96];
  box(15, 5, [1, 10, 1.5], white, 5.2, 0.35); // overhead
  box(3.4, 13, [-9, 2.5, 6.5], white, 3.4, 0.05, 0.06); // tall, front left: the long gradient on the lenses
  box(1.1, 13, [9.5, 1.5, 4.5], white, 5.5, 0.6, 0.05); // thin strip, front right
  box(1.6, 12, [10, 2, -7], white, 4.4, 0.5); // rim, back right
  box(1.4, 10, [-10, 1.5, -7], [0.86, 0.92, 1], 3.6, 0.5); // rim, back left, a little cool
  box(18, 1.4, [0, 2.2, -11], white, 2.2, 0.8); // horizon behind
  box(9, 2.2, [1, -7, 5], [1, 0.82, 0.5], 0.9, 0.3); // warm light from the floor
  box(8, 10, [-10.5, 4, 0.6], white, 1.9, 0.08, 0.45); // broad and soft from the side: volume on black acetate
  box(16, 9, [2, 3.5, 11], white, 0.36, 0.12, 0.4); // a large dim one behind the camera: flat gold and black get a gradient
  box(12, 0.8, [0, 5, 11], white, 1.6, 0.5, 0.3); // a narrow one above it: a fine line of light on front and lenses seen straight on
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.012);
  pmrem.dispose();
  trash.forEach((t) => t.dispose());
  return rt;
}
