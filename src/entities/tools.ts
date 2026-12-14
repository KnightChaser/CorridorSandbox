import { buildSidearm } from './sidearm';
import * as THREE from 'three';
import type { PropSpawnContext } from './props';
import type { Vec3 } from '../worlds/corridor/config';
import { CollisionGroup, packCollisionGroups } from '../engine/physics/collisionGroups';

export function spawnToolRack({ rapier, world, registry, scene }: PropSpawnContext, id: string, pos: Vec3) {
  const groups = packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL);
  function model(name: string, x: number, y: number, z: number) {
    const object = new THREE.Group();
    object.name = name;
    object.position.set(x, y, z);
    scene?.add(object);
    return { object, dispose: () => {
      object.removeFromParent();
      object.traverse(child => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
    } };
  }

  function part(group: THREE.Group, geometry: THREE.BufferGeometry, color: number, glow = false) {
    const material = new THREE.MeshStandardMaterial({
      color, emissive: glow ? color : 0, emissiveIntensity: 1.4, roughness: 0.38, metalness: 0.18,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  }

  const rack = model(id, pos.x, pos.y, pos.z);
  part(rack.object, new THREE.BoxGeometry(0.5, 0.08, 1.54), 0x344355);
  part(rack.object, new THREE.BoxGeometry(0.03, 1.25, 1.54), 0x8195a3).position.set(-0.23, 0.605, 0);
  part(rack.object, new THREE.BoxGeometry(0.01, 0.016, 1.5), 0x90efff, true).position.x = 0.251;
  const base = world.createCollider(rapier.ColliderDesc.cuboid(0.25, 0.04, 0.77)
    .setTranslation(pos.x, pos.y, pos.z).setCollisionGroups(groups));
  const back = world.createCollider(rapier.ColliderDesc.cuboid(0.015, 0.625, 0.77)
    .setTranslation(pos.x - 0.23, pos.y + 0.605, pos.z).setCollisionGroups(groups));
  registry.register({ id, kind: 'tool-rack', mobilityState: 'fixed', damageState: 'intact',
    children: new Set(), physics: { colliders: [base, back] }, render: rack });

  for (const kind of ['bat', 'handgun'] as const) {
    const bat = kind === 'bat';
    const tool = model(kind + '-01', pos.x + 0.05, pos.y + (bat ? 0.59 : 0.235), pos.z + (bat ? 0.34 : -0.34));
    const group = tool.object;
    if (bat) {
      const profile = [[0, -0.55], [0.046, -0.55], [0.047, -0.525], [0.029, -0.51],
        [0.029, -0.18], [0.035, -0.13], [0.058, 0.17], [0.064, 0.49],
        [0.061, 0.525], [0.047, 0.544], [0.021, 0.55], [0, 0.55]];
      part(group, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32), 0xc37c38);
      part(group, new THREE.CylinderGeometry(0.032, 0.032, 0.32, 20), 0x242d38).position.y = -0.35;
      for (const y of [-0.495, -0.205, 0.375, 0.43]) {
        const r = y < 0 ? 0.033 : 0.064;
        part(group, new THREE.CylinderGeometry(r, r, 0.022, 32), 0xffedbd).position.y = y;
      }
    } else {
      buildSidearm(group);
    }
    const { x, y, z } = group.position;
    const body = world.createRigidBody(rapier.RigidBodyDesc.fixed().setTranslation(x, y, z));
    const shape = bat ? rapier.ColliderDesc.capsule(0.486, 0.064) : rapier.ColliderDesc.cuboid(0.054, 0.195, 0.216);
    const col = world.createCollider(shape.setMass(1).setFriction(0.85).setCollisionGroups(groups), body);
    registry.register({ id: group.name, kind, tool: kind, damageState: 'intact', mobilityState: 'mounted',
      capabilities: { equippable: true },
      children: new Set(), physics: { body, colliders: [col] }, render: tool });
  }
}
