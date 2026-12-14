import * as THREE from 'three';

export const scraps = [
  [-0.09, 0.06, 0.01], [0.01, 0.055, 0.09], [0.09, 0.06, -0.03],
  [-0.028, 0.065, -0.09], [0.015, 0.145, -0.018], [-0.082, 0.143, 0.074],
];

export function makeScrap(i: number) {
  const geometry = i === 4 ? new THREE.CylinderGeometry(0.041, 0.029, 0.095, 16, 1, true)
    : new THREE.IcosahedronGeometry(0.047, 1);
  const vertices = geometry.getAttribute('position');
  if (i !== 4) {
    for (let j = 0; j < vertices.count; j++) {
      const p = new THREE.Vector3().fromBufferAttribute(vertices, j);
      p.multiplyScalar(0.89 + 0.23 * Math.sin(131 * p.x + 75 * p.y + 96 * p.z + i));
      vertices.setXYZ(j, p.x * 1.13, p.y * 0.84, p.z);
    }
    geometry.computeVertexNormals();
  }
  const material = new THREE.MeshStandardMaterial({
    color: [0xe7dbcb, 0xc8d9eb, 0xddb981, 0xf5f1ed, 0xf27644, 0xf7eadb][i],
    roughness: 0.91, side: THREE.DoubleSide, flatShading: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.set(i * 0.61, i, i === 4 ? 1.19 : i * 0.32);
  return mesh;
}
