import { createToolView } from '../rendering/toolView';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { EntityRegistry } from '../entities/registry';
import type { EntityRecord } from '../entities/types';
import type { createImpacts } from '../physics/impacts';
import { CollisionGroup, packCollisionGroups } from '../physics/collisionGroups';
import type { PlayerState } from '../physics/playerController';

export type View = Pick<PlayerState, 'eyePosition' | 'yaw' | 'pitch'>;

export function forward({ yaw, pitch }: View): THREE.Vector3 {
  return new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}

export function createEquipment(rapier: typeof RAPIER, world: RAPIER.World, registry: EntityRegistry,
  impacts: ReturnType<typeof createImpacts>, scene: THREE.Scene | null) {
  let active: EntityRecord | undefined;
  let paused = false;
  let cooldown = 0;
  let duration = 0;
  let blocked = false;
  let pendingSwing = false;
  const query = packCollisionGroups(CollisionGroup.ALL, CollisionGroup.ALL & ~CollisionGroup.PLAYER);
  const visuals = createToolView(scene);

  function toggle(view: View, candidate?: EntityRecord) {
    if (paused) return;
    const item = active ?? candidate;
    const body = item?.physics?.body;
    if (!item?.tool || !body?.isValid()) return;
    const obj = item.render?.object;
    if (!active) {
      active = item;
      item.mobilityState = 'equipped';
      body.setEnabled(false);
      if (obj) visuals.overlay.add(obj);
      visuals.pose(active, cooldown, duration);
      return;
    }
    // Sweep the entire upright tool out from the player before restoring physics.
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const start = new THREE.Vector3().copy(view.eyePosition);
    start.y -= 0.29;
    const travel = forward({ ...view, pitch: 0 }).multiplyScalar(0.83);
    const shape = item.physics!.colliders[0].shape;
    if (world.castShape(start, rotation, travel, shape, 0.01, 1, true, undefined, query, undefined, body)) {
      blocked = true;
      return;
    }
    const end = start.add(travel);
    body.setBodyType(rapier.RigidBodyType.Dynamic, true);
    body.setTranslation(end, true);
    body.setRotation(rotation, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    body.setEnabled(true);
    body.wakeUp();
    item.mobilityState = 'dynamic';
    if (obj) {
      obj.position.copy(end);
      obj.quaternion.identity();
      obj.scale.setScalar(1);
      scene?.add(obj);
    }
    active = undefined;
    pendingSwing = false;
    blocked = false;
    visuals.clear();
    cooldown = 0;
  }

  function use(view: View) {
    if (paused || !active || cooldown > 0 || !active.physics?.body?.isValid()) return;
    const bat = active.tool === 'bat';
    duration = cooldown = bat ? 0.66 : 0.28;
    if (bat) pendingSwing = true;
    else interact(view);
    return bat ? 'swing' : 'pop';
  }

  function interact(view: View) {
    if (!active?.physics?.body?.isValid()) return;
    const bat = active.tool === 'bat';
    const direction = forward(view);
    const ray = new rapier.Ray(view.eyePosition, direction);
    const hit = world.castRayAndGetNormal(ray, bat ? 1.85 : 28, true, undefined, query,
      undefined, active.physics.body);
    if (!hit) return;
    const point = ray.pointAt(hit.timeOfImpact);
    impacts.toolHit(active, hit.collider, point, hit.normal, bat ? 26 : 18);
    const body = hit.collider.parent();
    if (body?.isDynamic()) {
      body.applyImpulseAtPoint(direction.multiplyScalar(Math.min(10, body.mass() * 4)), point, true);
    }
    visuals.showHit(new THREE.Vector3().copy(point), new THREE.Vector3().copy(hit.normal), bat);
  }

  return {
    toggle, use,
    id: () => active?.id,
    layer: () => active ? visuals.overlay : undefined,
    blocked: () => blocked,
    pause(value: boolean) {
      paused = value;
      if (value) pendingSwing = false;
    },
    step(dt: number, view: View) {
      if (paused || !active) return;
      if (registry.get(active.id) !== active || !active.physics?.body?.isValid()) {
        active = undefined;
        pendingSwing = false;
        visuals.clear();
        cooldown = 0;
        blocked = false;
        return;
      }
      cooldown = Math.max(0, cooldown - dt);
      if (pendingSwing && cooldown <= duration * 0.62) {
        interact(view);
        pendingSwing = false;
      }
      visuals.pose(active, cooldown, duration);
    },
    dispose() {
      active = undefined;
      visuals.dispose();
    },
  };
}
