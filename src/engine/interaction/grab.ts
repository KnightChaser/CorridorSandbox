import type RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 } from 'three';
import type { EntityRegistry } from '../entities/registry';
import type { EntityRecord } from '../entities/types';
import type { PlayerState } from '../physics/playerController';
import { CollisionGroup, packCollisionGroups } from '../physics/collisionGroups';

type View = Pick<PlayerState, 'eyePosition' | 'yaw' | 'pitch'>;

function forward({ yaw, pitch }: View): Vector3 {
  return new Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}

export function createGrabController(rapier: typeof RAPIER, world: RAPIER.World, registry: EntityRegistry) {
  let held: EntityRecord | undefined;
  const query = packCollisionGroups(CollisionGroup.ALL, CollisionGroup.WORLD | CollisionGroup.PROP);

  function target(view: View) {
    if (held) return;
    const hit = world.castRay(new rapier.Ray(view.eyePosition, forward(view)), 2.6, true, undefined, query);
    if (!hit) return;
    const mapping = registry.getByColliderHandle(hit.collider.handle);
    const entity = mapping && registry.get(mapping.entityId);
    if (entity?.door) return entity;
    if (!entity?.physics?.body || !['picture-frame', 'chair', 'trash-bin', 'extinguisher', 'vending-item'].includes(entity.kind)) return;
    if (entity.mobilityState === 'dynamic' ||
        (entity.kind === 'extinguisher' && entity.mobilityState === 'mounted')) return entity;
  }

  function release(throwView?: View) {
    if (!held) return;
    const entity = held;
    held = undefined;
    entity.mobilityState = 'dynamic';
    const body = entity.physics?.body;
    if (!body?.isValid()) return;
    for (const col of entity.physics!.colliders) {
      if (col.isValid()) col.setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL));
    }
    body.setGravityScale(1, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.enableCcd(!!throwView);
    if (throwView) body.applyImpulse(forward(throwView).multiplyScalar(Math.min(72, body.mass() * 8)), true);
  }

  function toggle(view: View) {
    if (held) return release();
    const entity = target(view);
    if (entity?.door) return entity.door.toggle();
    const body = entity?.physics?.body;
    if (!entity || !body) return;
    if (entity.mobilityState === 'mounted') body.setBodyType(rapier.RigidBodyType.Dynamic, true);
    held = entity;
    entity.mobilityState = 'held';
    for (const col of entity.physics!.colliders) {
      col.setCollisionGroups(packCollisionGroups(CollisionGroup.HELD, CollisionGroup.ALL));
    }
    body.enableCcd(true);
    body.setGravityScale(0, true);
    body.wakeUp();
  }

  function step(view: View, dt: number) {
    if (!held) return;
    const body = held.physics?.body;
    if (!body?.isValid() || registry.get(held.id) !== held || held.mobilityState !== 'held' ||
        held.physics!.colliders.some(col => !col.isValid())) return release();

    // Follow the center of mass, since chair and bin origins are at floor level.
    const eye = new Vector3().copy(view.eyePosition);
    const center = new Vector3().copy(body.worldCom());
    if (eye.distanceTo(center) > 3.4) return release();
    const dir = forward(view);
    const wall = world.castRay(new rapier.Ray(eye, dir), 1.9, true, undefined, query);
    const reach = wall ? Math.max(0.85, wall.timeOfImpact - 0.38) : 1.5;
    const desired = eye.addScaledVector(dir, reach).sub(center).multiplyScalar(12).clampLength(0, 7);
    const velocity = new Vector3().copy(body.linvel());
    const change = desired.sub(velocity).clampLength(0, 48 * dt);
    body.setLinvel(velocity.add(change).clampLength(0, 7), true);
    body.setAngvel(new Vector3().copy(body.angvel()).multiplyScalar(Math.exp(-16 * dt)).clampLength(0, 2), true);
  }

  return { target, toggle, release, step, heldId: () => held?.id };
}
