import { makeScrap, scraps } from './litter';
import * as THREE from 'three';
import { bindGlass, type GlassContext } from '../engine/destruction/glass';
import type { EntityRecord } from '../engine/entities/types';
import type { CorridorLightingHandle } from '../engine/rendering/lighting';
import { CollisionGroup, packCollisionGroups } from '../engine/physics/collisionGroups';
import { enableContactEvents } from '../engine/physics/materials';

const limits = { mount: 14, screen: 9, light: 7, bin: 12 };

function doorMotion({ world, play }: GlassContext, entity: EntityRecord) {
  const body = entity.physics!.body!;
  const leaf = entity.physics!.colliders[0];
  const closed = body.translation();
  const state = { angle: 0, opening: false, toggle: () => { state.opening = !state.opening; } };
  entity.door = state;
  return (dt: number) => {
    const goal = state.opening ? Math.PI / 2 : 0;
    if (goal === state.angle || !body.isValid()) return;
    const delta = goal - state.angle;
    const angle = state.angle + Math.sign(delta) * Math.min(dt * 1.6, Math.abs(delta));
    const x = closed.x + 0.55 * (Math.cos(angle) - 1);
    const z = closed.z - 0.55 * Math.sin(angle);
    const rotation = { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) };
    // At 60 Hz the free edge advances less than half a leaf thickness.
    // Wait on opening and reopen on a blocked close.
    if (world.intersectionWithShape({ x, y: closed.y + 1.13, z }, rotation, leaf.shape,
      undefined, undefined, leaf)) {
      state.opening = true;
      return;
    }
    body.setNextKinematicTranslation({ x, y: closed.y, z });
    body.setNextKinematicRotation(rotation);
    if (state.angle === 0) play?.('open', leaf.translation());
    if (angle === 0) play?.('close', leaf.translation());
    state.angle = angle;
  };
}

function debris({ scene, registry, world, rapier }: GlassContext, parent: EntityRecord,
  kind: 'litter' | 'diffuser-fragment', positions: THREE.Vector3[]) {
  const paper = kind === 'litter';
  const geometry = paper ? null : new THREE.CylinderGeometry(0.018, 0.018, 0.265, 12).rotateX(Math.PI / 2);
  const material = paper ? null : new THREE.MeshStandardMaterial({ color: 0xcad7de });
  let remaining = positions.length;
  const motion = parent.physics?.body;
  positions.forEach((p, index) => {
    const velocity = new THREE.Vector3(index % 2 ? 0.42 : -0.42, -0.3, 0.15 * (index - 3));
    if (paper && motion) {
      velocity.set(velocity.x * 0.2, 3.8, velocity.z * 0.2)
        .applyQuaternion(new THREE.Quaternion().copy(motion.rotation())).add(motion.linvel());
    }
    const body = world.createRigidBody(rapier.RigidBodyDesc.dynamic()
      .setTranslation(p.x, p.y, p.z)
      .setLinvel(velocity.x, velocity.y, velocity.z)
      .setAngvel({ x: index - 2, y: 1, z: 2 }));
    const shape = paper ? rapier.ColliderDesc.ball(0.045) : rapier.ColliderDesc.cuboid(0.018, 0.018, 0.1325);
    const col = world.createCollider(shape.setMass(0.045).setFriction(0.75)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.FRAGMENT, CollisionGroup.ALL & ~CollisionGroup.PLAYER)), body);
    enableContactEvents(rapier, col, 12);
    const mesh = geometry && material ? new THREE.Mesh(geometry, material) : makeScrap(index);
    scene?.add(mesh);
    const debrisId = parent.id + ':' + kind + '-' + index;
    registry.register({
      id: debrisId, parentId: parent.id, kind, children: new Set(),
      damageState: 'intact', mobilityState: 'dynamic', physics: { body, colliders: [col] },
      render: { object: mesh, dispose: () => {
        scene?.remove(mesh);
        if (paper || --remaining === 0) { mesh.geometry.dispose(); mesh.material.dispose(); }
      } },
    });
    registry.registerCollider(col.handle, debrisId, {
      componentId: kind,
      surfaceMaterial: paper ? 'paper' : 'plastic',
    });
  });
}

export function createSpecialProps(ctx: GlassContext, lighting?: CorridorLightingHandle) {
  const { registry, impacts, rapier } = ctx;
  const doors: Array<(dt: number) => void> = [];
  const updates: Array<(seconds: number) => void> = [];
  let elapsed = 0;
  for (const entity of registry.getAll()) {
    const body = entity.physics?.body;
    const object = entity.render?.object;
    const detach = () => {
      if (entity.mobilityState !== 'mounted' || !body?.isValid()) return;
      body.setBodyType(rapier.RigidBodyType.Dynamic, true);
      body.setLinvel({ x: -0.6, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0.9 }, true);
      entity.mobilityState = 'dynamic';
    };
    switch (entity.kind) {
      case 'door':
        doors.push(doorMotion(ctx, entity));
        break;
      case 'extinguisher':
        impacts.bind(entity, entity.kind, { threshold: limits.mount, apply: detach });
        impacts.bindCumulative(
          entity,
          entity.kind,
          {
            id: 'extinguisher-body',
            minSeverity: 4,
            damagedThreshold: 12,
            brokenThreshold: 26,
            immediateBreakSeverity: 34,
          },
          (transition) => {
            const tank = object?.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined;
            if (!tank?.material) return;
            if (transition.phase === 'scuffed') {
              tank.material.color.setHex(0xb32425);
              tank.material.roughness = 0.55;
            } else if (transition.phase === 'damaged') {
              tank.material.color.setHex(0x8c1f20);
              tank.material.roughness = 0.72;
            } else if (transition.phase === 'broken') {
              tank.material.color.setHex(0x5a1819);
              tank.material.roughness = 0.88;
            }
          },
        );
        break;
      case 'picture-frame': {
        const cover = registry.get(entity.id + ':glass')!;
        const shatter = bindGlass(ctx, cover, hit => {
          if (hit.severity >= limits.mount) detach();
        });
        impacts.bind(entity, entity.kind, { threshold: limits.mount, apply: hit => {
          shatter({ ...hit, targetId: cover.id, component: 'glass' });
          detach();
        } });
        break;
      }
      case 'wall-clock':
      case 'tv': {
        const screen = object?.getObjectByName('screen') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> | undefined;
        const signal = screen?.getObjectByName('signal');
        const hands = ['hour', 'minute', 'second'].map(name => object?.getObjectByName(name));
        updates.push(seconds => {
          if (entity.damageState !== 'intact') return;
          if (signal) signal.position.x = ((seconds * 0.35) % 1.04) - 0.52;
          hands.forEach((hand, i) => {
            if (hand) hand.rotation.x = 2 * Math.PI * (seconds + 36600) / [43200, 3600, 60][i];
          });
        });
        impacts.bind(entity, entity.kind, { threshold: limits.screen, apply: hit => {
          entity.damageState = 'broken';
          if (screen) {
            screen.material.emissiveIntensity = 0;
            screen.material.color.setHex(0x000000);
            if (signal) signal.visible = false;
          }
          if (hit.severity >= limits.mount) detach();
          else impacts.bind(entity, entity.kind, { threshold: limits.mount, apply: detach });
        } });
        break;
      }
      case 'light-fixture': {
        const fixture = lighting?.fixtures.find(f => f.id === entity.id);
        impacts.bind(entity, entity.kind, { threshold: limits.light, apply: () => {
          entity.damageState = 'broken';
          if (fixture) {
            fixture.light.intensity = 0;
            fixture.light.castShadow = false;
            fixture.diffuserMesh.visible = false;
          }
          const center = entity.physics!.colliders[0].translation();
          ctx.play?.('failure', center);
          debris(ctx, entity, 'diffuser-fragment', Array.from({ length: 8 }, (_, i) =>
            new THREE.Vector3(center.x + (i % 2 ? 0.092 : -0.092), center.y - 0.105,
              center.z + (Math.floor(i / 2) - 1.5) * 0.3)));
        } });
        break;
      }
      case 'trash-bin': {
        let spilled = false;
        function spill() {
          if (spilled || !body?.isValid()) return;
          spilled = true;
          ctx.play?.('spill', body.translation());
          const contents = object?.getObjectByName('contents');
          if (contents) contents.visible = false;
          const rotation = new THREE.Quaternion().copy(body.rotation());
          const origin = body.translation();
          debris(ctx, entity, 'litter', scraps.map(([x, y, z]) => {
            const p = new THREE.Vector3(x, 0.03 + y, z);
            p.applyQuaternion(rotation).add(origin);
            p.y = Math.max(0.05, p.y);
            return p;
          }));
        }
        impacts.bind(entity, entity.kind, { threshold: limits.bin, apply: () => {
          entity.damageState = 'damaged';
          spill();
        } });
        updates.push(() => {
          if (spilled || !body?.isValid()) return;
          const { x, z } = body.rotation();
          if (1 - 2 * (x * x + z * z) < 0.5) spill();
        });
        break;
      }
    }
  }
  return {
    beforeStep: (dt: number) => doors.forEach(move => move(dt)),
    afterStep: (dt: number) => {
      elapsed += dt;
      updates.forEach(update => update(elapsed));
    },
  };
}
