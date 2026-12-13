import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { CORRIDOR_SEGMENTS, type CorridorSegment } from './layout';

export interface CorridorGrayboxHandle {
  group: THREE.Group;
  colliders: RAPIER.Collider[];
  dispose: () => void;
}

export function buildCorridorColliders(
  rapier: typeof RAPIER,
  world: RAPIER.World,
  segments: readonly CorridorSegment[] = CORRIDOR_SEGMENTS,
): RAPIER.Collider[] {
  return segments.map((seg) => {
    const desc = rapier.ColliderDesc.cuboid(seg.size.x / 2, seg.size.y / 2, seg.size.z / 2)
      .setTranslation(seg.center.x, seg.center.y, seg.center.z);
    return world.createCollider(desc);
  });
}

export function buildCorridorGraybox(
  scene: THREE.Scene,
  rapier: typeof RAPIER,
  world: RAPIER.World,
): CorridorGrayboxHandle {
  const group = new THREE.Group();
  group.name = 'corridor-graybox';

  const hemiLight = new THREE.HemisphereLight(0xdbe4f0, 0x262b33, 0.85);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(2, 6, 4);
  group.add(hemiLight, dirLight);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  for (const seg of CORRIDOR_SEGMENTS) {
    const geometry = new THREE.BoxGeometry(seg.size.x, seg.size.y, seg.size.z);
    const isTranslucent = seg.opacity !== undefined && seg.opacity < 1;
    const material = new THREE.MeshStandardMaterial({
      color: seg.color,
      roughness: 0.85,
      metalness: 0.05,
      transparent: isTranslucent,
      opacity: seg.opacity ?? 1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = seg.id;
    mesh.position.set(seg.center.x, seg.center.y, seg.center.z);
    group.add(mesh);

    geometries.push(geometry);
    materials.push(material);
  }

  scene.add(group);
  const colliders = buildCorridorColliders(rapier, world, CORRIDOR_SEGMENTS);

  return {
    group,
    colliders,
    dispose: () => {
      scene.remove(group);
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
    },
  };
}
