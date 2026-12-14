import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Original, nonfunctional game prop. Local -Z points toward the scene.
export function buildSidearm(group: THREE.Group) {
  const graphite = 0x303844;
  const steel = 0x687481;
  const dark = 0x171c24;
  const walnut = 0x87462c;
  function block(x: number, y: number, z: number, w: number, h: number, d: number,
    color: number, radius = 0.004, angle = 0) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius),
      new THREE.MeshStandardMaterial({ color, metalness: color === walnut ? 0 : 0.4, roughness: 0.44 }));
    mesh.position.set(x, y, z);
    mesh.rotation.x = angle;
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  }
  block(0, 0.088, 0, 0.103, 0.086, 0.402, graphite, 0.014);
  block(0, 0.042, 0.002, 0.095, 0.036, 0.375, dark);
  block(0, -0.064, 0.123, 0.09, 0.211, 0.128, dark, 0.016, -0.22);
  block(0, -0.167, 0.146, 0.105, 0.032, 0.142, graphite, 0.008, -0.17);
  block(0, 0.128, -0.003, 0.068, 0.012, 0.365, steel);
  block(0, 0.142, 0.154, 0.082, 0.022, 0.039, dark);
  block(0, 0.142, -0.169, 0.013, 0.022, 0.034, dark);
  block(0, 0.143, -0.151, 0.009, 0.012, 0.004, 0xffad43);
  block(0, 0.088, 0.201, 0.065, 0.049, 0.007, dark);
  block(0, 0.076, 0.206, 0.041, 0.006, 0.003, steel);
  block(0, -0.065, 0.184, 0.065, 0.16, 0.016, walnut, 0.006, -0.22);
  for (const s of [-1, 1]) {
    block(s * 0.045, -0.064, 0.122, 0.012, 0.159, 0.101, walnut, 0.006, -0.22);
    block(s * 0.051, 0.089, -0.055, 0.004, 0.013, 0.22, steel);
    block(s * 0.026, 0.143, 0.175, 0.009, 0.009, 0.004, 0xffcf75);
    for (let i = 0; i < 6; i++) {
      block(s * 0.051, 0.087, 0.081 + i * 0.016, 0.005, 0.055, 0.007, dark, 0.001, -0.22);
    }
  }
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.009, 8, 32),
    new THREE.MeshStandardMaterial({ color: graphite }));
  loop.rotation.y = Math.PI / 2;
  loop.scale.set(1.36, 0.87, 1);
  loop.position.set(0, -0.012, -0.008);
  group.add(loop);
}
