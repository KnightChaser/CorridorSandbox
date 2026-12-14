import * as THREE from 'three';
import { IMPACT, type ImpactEvent } from '../physics/impacts';

export function createImpactMarks(scene: THREE.Scene | null) {
  const batches: THREE.InstancedMesh[] = [];
  const geometry = new THREE.CircleGeometry(1, 9);
  const material = new THREE.MeshBasicMaterial({
    color: 0x242020, transparent: true, opacity: 0.46, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const transform = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 0, 1);

  function add(event: ImpactEvent) {
    if (!scene || event.component !== 'shell' || event.severity < IMPACT.mark) return;
    let batch = batches.at(-1);
    if (!batch || batch.count === 128) {
      batch = new THREE.InstancedMesh(geometry, material, 128);
      batch.count = 0;
      batches.push(batch);
      scene.add(batch);
    }
    const normal = new THREE.Vector3().copy(event.normal);
    transform.position.copy(event.point).addScaledVector(normal, 0.003);
    transform.quaternion.setFromUnitVectors(axis, normal);
    const radius = Math.min(0.08, event.severity * 0.002);
    transform.scale.set(radius, radius * 0.72, 1);
    transform.updateMatrix();
    batch.setMatrixAt(batch.count++, transform.matrix);
    batch.instanceMatrix.needsUpdate = true;
    batch.boundingSphere = null;
  }

  function dispose() {
    for (const batch of batches) {
      scene?.remove(batch);
      batch.dispose();
    }
    batches.length = 0;
    geometry.dispose();
    material.dispose();
  }

  const count = () => batches.length ? (batches.length - 1) * 128 + batches.at(-1)!.count : 0;
  return { add, count, dispose };
}
