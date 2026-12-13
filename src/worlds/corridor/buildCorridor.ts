import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { buildCorridorLighting, type CorridorLightingHandle } from '../../engine/rendering/lighting';
import { createCorridorMaterials } from '../../engine/rendering/proceduralTextures';
import { CORRIDOR_CONFIG } from './config';
import { CORRIDOR_SEGMENTS, type CorridorSegment } from './layout';

export interface CorridorGrayboxHandle {
  group: THREE.Group;
  colliders: RAPIER.Collider[];
  lighting: CorridorLightingHandle;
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

function addArchitecturalTrim(
  group: THREE.Group,
  trimMat: THREE.MeshStandardMaterial,
  geometries: THREE.BufferGeometry[],
): void {
  const halfW = CORRIDOR_CONFIG.width / 2;
  const halfL = CORRIDOR_CONFIG.length / 2;
  const skirtingH = 0.12;
  const skirtingDepth = 0.025;

  const eastSkirtGeo = new THREE.BoxGeometry(skirtingDepth, skirtingH, CORRIDOR_CONFIG.length);
  const eastSkirt = new THREE.Mesh(eastSkirtGeo, trimMat);
  eastSkirt.position.set(halfW - skirtingDepth / 2, skirtingH / 2, 0);

  const westSkirtGeo = new THREE.BoxGeometry(skirtingDepth, skirtingH, CORRIDOR_CONFIG.length);
  const westSkirt = new THREE.Mesh(westSkirtGeo, trimMat);
  westSkirt.position.set(-halfW + skirtingDepth / 2, skirtingH / 2, 0);

  const nearSkirtGeo = new THREE.BoxGeometry(CORRIDOR_CONFIG.width, skirtingH, skirtingDepth);
  const nearSkirt = new THREE.Mesh(nearSkirtGeo, trimMat);
  nearSkirt.position.set(0, skirtingH / 2, halfL - skirtingDepth / 2);

  geometries.push(eastSkirtGeo, westSkirtGeo, nearSkirtGeo);
  group.add(eastSkirt, westSkirt, nearSkirt);

  // Window frame trim around the 3 west apertures
  const windowZ = [-5, 0, 5];
  const frameDepth = 0.06;
  const frameThickness = 0.05;
  const sillGeo = new THREE.BoxGeometry(frameDepth, frameThickness, 2.48);
  geometries.push(sillGeo);

  for (const wz of windowZ) {
    const sill = new THREE.Mesh(sillGeo, trimMat);
    sill.position.set(-halfW + 0.01, 1.0, wz);
    const header = new THREE.Mesh(sillGeo, trimMat);
    header.position.set(-halfW + 0.01, 2.4, wz);
    group.add(sill, header);
  }
}

export function buildCorridorGraybox(
  scene: THREE.Scene,
  rapier: typeof RAPIER,
  world: RAPIER.World,
): CorridorGrayboxHandle {
  const group = new THREE.Group();
  group.name = 'corridor-pbr';

  const materialSet = createCorridorMaterials();
  const lighting = buildCorridorLighting(scene, 'medium');
  const geometries: THREE.BufferGeometry[] = [];

  for (const seg of CORRIDOR_SEGMENTS) {
    const geometry = new THREE.BoxGeometry(seg.size.x, seg.size.y, seg.size.z);
    const material = materialSet.getMaterialForSegment(seg);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = seg.id;
    mesh.position.set(seg.center.x, seg.center.y, seg.center.z);
    mesh.receiveShadow = true;
    mesh.castShadow = seg.kind === 'test-obstacle';
    group.add(mesh);

    geometries.push(geometry);
  }

  addArchitecturalTrim(group, materialSet.getTrimMaterial(), geometries);

  scene.add(group);
  const colliders = buildCorridorColliders(rapier, world, CORRIDOR_SEGMENTS);

  return {
    group,
    colliders,
    lighting,
    dispose: () => {
      scene.remove(group);
      lighting.dispose();
      for (const geo of geometries) {
        geo.dispose();
      }
      materialSet.dispose();
    },
  };
}
