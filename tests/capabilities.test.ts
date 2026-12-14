import { describe, expect, it } from 'vitest';
import { attachChild, detachChild, syncAttachedChildren } from '../src/engine/entities/attachments';
import { CollisionGroup, packCollisionGroups } from '../src/engine/physics/collisionGroups';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

describe('Task 14 — Entity capabilities, metadata, and attachments', () => {
  it('allows grabbing an unknown kind with grabbable capability, but blocks fixed objects and occluded targets', async () => {
    const rapier = await initRapier();
    const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
    const world = session.getWorld();
    const registry = session.getRegistry();
    const grab = session.getGrab();

    const propGroups = packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL);

    // Unknown kind with grabbable + throwable capabilities
    const dynBody = world.createRigidBody(rapier.RigidBodyDesc.dynamic().setTranslation(0, 1.2, 8));
    const dynCol = world.createCollider(
      rapier.ColliderDesc.cuboid(0.2, 0.2, 0.2).setMass(2).setCollisionGroups(propGroups),
      dynBody,
    );
    registry.register({
      id: 'custom-crate-01',
      kind: 'custom-crate',
      damageState: 'intact',
      mobilityState: 'dynamic',
      capabilities: { grabbable: true, throwable: true },
      children: new Set(),
      physics: { body: dynBody, colliders: [dynCol] },
    });

    // Fixed object with grabbable flag must still NOT be grabbable
    const fixedBody = world.createRigidBody(rapier.RigidBodyDesc.fixed().setTranslation(0, 1.2, 6));
    const fixedCol = world.createCollider(
      rapier.ColliderDesc.cuboid(0.2, 0.2, 0.2).setCollisionGroups(propGroups),
      fixedBody,
    );
    registry.register({
      id: 'fixed-crate-01',
      kind: 'custom-crate',
      damageState: 'intact',
      mobilityState: 'fixed',
      capabilities: { grabbable: true },
      children: new Set(),
      physics: { body: fixedBody, colliders: [fixedCol] },
    });

    world.step();

    const aimAtCustom = { eyePosition: { x: 0, y: 1.2, z: 9.2 }, yaw: 0, pitch: 0 };
    expect(grab.target(aimAtCustom)?.id).toBe('custom-crate-01');
    grab.toggle(aimAtCustom);
    expect(grab.heldId()).toBe('custom-crate-01');
    grab.release(aimAtCustom);
    expect(dynBody.linvel().z).toBeLessThan(-1);

    const aimAtFixed = { eyePosition: { x: 0, y: 1.2, z: 7.2 }, yaw: 0, pitch: 0 };
    expect(grab.target(aimAtFixed)).toBeUndefined();

    // Occlude custom-crate-01 with a wall collider
    world.createCollider(rapier.ColliderDesc.cuboid(1, 1, 0.05).setTranslation(0, 1.2, 8.6));
    world.step();
    expect(grab.target(aimAtCustom)).toBeUndefined();

    session.dispose();
  });

  it('registers collider metadata via attachCollider and cleans up on remove', async () => {
    const rapier = await initRapier();
    const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
    const world = session.getWorld();
    const registry = session.getRegistry();

    const body = world.createRigidBody(rapier.RigidBodyDesc.dynamic().setTranslation(0, 2, 0));
    registry.register({
      id: 'meta-prop-01',
      kind: 'test-meta',
      damageState: 'intact',
      mobilityState: 'dynamic',
      children: new Set(),
      physics: { body, colliders: [] },
    });

    const col = world.createCollider(rapier.ColliderDesc.ball(0.15), body);
    registry.attachCollider('meta-prop-01', col, {
      componentId: 'shell',
      surfaceMaterial: 'steel',
      damageProfileId: 'metal-light',
    });

    expect(registry.getByColliderHandle(col.handle)).toEqual({
      entityId: 'meta-prop-01',
      componentId: 'shell',
      surfaceMaterial: 'steel',
      damageProfileId: 'metal-light',
    });

    registry.remove('meta-prop-01', world);
    expect(registry.getByColliderHandle(col.handle)).toBeUndefined();
    session.dispose();
  });

  it('keeps attached child aligned with moved parent and preserves world pose on detach', async () => {
    const rapier = await initRapier();
    const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
    const world = session.getWorld();
    const registry = session.getRegistry();

    const parentBody = world.createRigidBody(rapier.RigidBodyDesc.dynamic().setTranslation(1, 1, 1));
    const parentCol = world.createCollider(rapier.ColliderDesc.cuboid(0.2, 0.2, 0.2), parentBody);
    const parent = registry.register({
      id: 'attach-parent',
      kind: 'frame',
      damageState: 'intact',
      mobilityState: 'dynamic',
      children: new Set(),
      physics: { body: parentBody, colliders: [parentCol] },
    });

    const childCol = world.createCollider(
      rapier.ColliderDesc.cuboid(0.05, 0.15, 0.15).setTranslation(0.8, 1, 1),
    );
    const child = registry.register({
      id: 'attach-child',
      kind: 'frame-glass',
      damageState: 'intact',
      mobilityState: 'mounted',
      parentId: parent.id,
      children: new Set(),
      physics: { colliders: [childCol] },
    });

    expect(attachChild(parent, child)).toBe(true);

    // Move parent by (+2, +0.5, -1)
    parentBody.setTranslation({ x: 3, y: 1.5, z: 0 }, true);
    syncAttachedChildren(registry);

    expect(childCol.translation().x).toBeCloseTo(2.8, 4);
    expect(childCol.translation().y).toBeCloseTo(1.5, 4);
    expect(childCol.translation().z).toBeCloseTo(0, 4);

    // Detach and move parent again: child must retain its world pose
    detachChild(child);
    parentBody.setTranslation({ x: 0, y: 1, z: 0 }, true);
    syncAttachedChildren(registry);

    expect(childCol.translation().x).toBeCloseTo(2.8, 4);
    expect(registry.get('attach-child')?.id).toBe('attach-child');

    session.dispose();
  });
});
