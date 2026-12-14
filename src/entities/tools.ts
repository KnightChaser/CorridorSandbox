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
  part(rack.object, new THREE.BoxGeometry(0.03, 1, 1.54), 0x1c2b39).position.set(-0.23, 0.48, 0);
  part(rack.object, new THREE.BoxGeometry(0.01, 0.016, 1.5), 0x90efff, true).position.x = 0.251;
  const base = world.createCollider(rapier.ColliderDesc.cuboid(0.25, 0.04, 0.77)
    .setTranslation(pos.x, pos.y, pos.z).setCollisionGroups(groups));
  const back = world.createCollider(rapier.ColliderDesc.cuboid(0.015, 0.5, 0.77)
    .setTranslation(pos.x - 0.23, pos.y + 0.48, pos.z).setCollisionGroups(groups));
  registry.register({ id, kind: 'tool-rack', mobilityState: 'fixed', damageState: 'intact',
    children: new Set(), physics: { colliders: [base, back] }, render: rack });

  for (const kind of ['bat', 'pulse'] as const) {
    const bat = kind === 'bat';
    const tool = model(kind + '-01', pos.x + 0.05, pos.y + (bat ? 0.45 : 0.235), pos.z + (bat ? 0.34 : -0.34));
    const group = tool.object;
    if (bat) {
      part(group, new THREE.CylinderGeometry(0.082, 0.044, 0.49, 24), 0xf09b34).position.y = 0.105;
      const cap = part(group, new THREE.SphereGeometry(0.082, 24, 12), 0xffbb4c);
      cap.scale.y = 0.72;
      cap.position.y = 0.35;
      part(group, new THREE.CylinderGeometry(0.039, 0.039, 0.27, 20), 0x233548).position.y = -0.269;
      for (const y of [-0.39, -0.16, 0.24, 0.295]) {
        const r = y < 0 ? 0.046 : 0.064 + y * 0.07;
        part(group, new THREE.CylinderGeometry(r, r, 0.026, 24), 0xfff4ca).position.y = y;
      }
    } else {
      part(group, new THREE.IcosahedronGeometry(0.086, 1), 0x34efff, true);
      for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
        const ring = part(group, new THREE.TorusGeometry(0.164, 0.019, 10, 40), angle ? 0x257492 : 0x152b44);
        ring.rotation.y = angle;
      }
      part(group, new THREE.TorusGeometry(0.132, 0.006, 8, 40), 0x53ecff, true).rotation.x = Math.PI / 2;
      part(group, new THREE.CylinderGeometry(0.065, 0.087, 0.044, 16), 0x254365).position.y = -0.173;
    }
    const { x, y, z } = group.position;
    const body = world.createRigidBody(rapier.RigidBodyDesc.fixed().setTranslation(x, y, z));
    const shape = bat ? rapier.ColliderDesc.capsule(0.33, 0.08) : rapier.ColliderDesc.ball(0.195);
    const col = world.createCollider(shape.setMass(1).setFriction(0.85).setCollisionGroups(groups), body);
    registry.register({ id: group.name, kind, tool: kind, damageState: 'intact', mobilityState: 'mounted',
      children: new Set(), physics: { body, colliders: [col] }, render: tool });
  }
}
