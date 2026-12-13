import * as THREE from 'three';
import { CollisionGroup, packCollisionGroups } from '../engine/physics/collisionGroups';
import { IMPACT, type createImpacts } from '../engine/physics/impacts';
import type { Vec3 } from '../worlds/corridor/config';
import type { PropSpawnContext } from './props';

export function spawnTestPanel({ rapier, world, registry, scene }: PropSpawnContext,
  id: string, position: Vec3, impacts: ReturnType<typeof createImpacts>) {
  const group = new THREE.Group();
  group.position.copy(position);
  const surface = new THREE.MeshStandardMaterial({ color: 0xe89730, roughness: 0.75 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x29343e, metalness: 0.45 });
  const box = new THREE.BoxGeometry();
  function part(x: number, y: number, z: number, depth: number, height: number, width: number,
    material: THREE.Material) {
    const mesh = new THREE.Mesh(box, material);
    mesh.scale.set(depth, height, width);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    const collider = world.createCollider(rapier.ColliderDesc.cuboid(depth / 2, height / 2, width / 2)
      .setTranslation(position.x + x, position.y + y, position.z + z)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)));
    return { mesh, collider };
  }
  const face = part(0, 0, 0, 0.08, 1.6, 1.8, surface);
  const frame = [-1, 1].flatMap(side => [
    part(-0.04, side * 0.84, 0, 0.16, 0.08, 1.96, trim),
    part(-0.04, 0, side * 0.94, 0.16, 1.6, 0.08, trim),
  ]);
  scene?.add(group);
  const colliders = [...frame.map(part => part.collider), face.collider];
  const entity = registry.register({
    id, kind: 'test-panel', damageState: 'intact', mobilityState: 'fixed',
    children: new Set(), physics: { colliders },
    render: { object: group, dispose: () => {
      scene?.remove(group);
      box.dispose();
      surface.dispose();
      trim.dispose();
    } },
  });
  for (const edge of frame) registry.registerCollider(edge.collider.handle, id, 'frame');
  registry.registerCollider(face.collider.handle, id, 'face');
  impacts.bind(entity, 'face', {
    threshold: IMPACT.panelBreak,
    apply: () => {
      registry.unregisterCollider(face.collider.handle);
      world.removeCollider(face.collider, true);
      colliders.splice(colliders.indexOf(face.collider), 1);
      face.mesh.visible = false;
      entity.damageState = 'broken';
    },
  });
}
