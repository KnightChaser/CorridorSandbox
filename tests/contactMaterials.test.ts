import { describe, expect, it } from 'vitest';
import { createImpacts, type CanonicalContactEvent, type ImpactEvent } from '../src/engine/physics/impacts';
import {
  auditUnclassifiedColliders,
  canonicalMaterialPair,
  enableContactEvents,
} from '../src/engine/physics/materials';
import { createMutationQueue } from '../src/engine/physics/mutationQueue';
import { initRapier } from '../src/engine/physics/rapier';
import { createEntityRegistry } from '../src/engine/entities/registry';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

describe('Task 17 — Material-aware contact pipeline', () => {
  it('computes order-insensitive canonical material pairs', () => {
    expect(canonicalMaterialPair('glass', 'ceramic')).toBe('ceramic:glass');
    expect(canonicalMaterialPair('ceramic', 'glass')).toBe('ceramic:glass');
    expect(canonicalMaterialPair('aluminum', 'steel')).toBe('aluminum:steel');
  });

  it('classifies every collider in CORRIDOR_WORLD_DESCRIPTOR with zero unknowns', async () => {
    const rapier = await initRapier();
    const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
    const registry = session.getRegistry();

    const audit = auditUnclassifiedColliders(registry);
    expect(audit).toEqual({ count: 0, entityIds: [] });

    // Part-level material distinction on chair (wood seat/back vs steel base)
    const chair = registry.get('chair-01')!;
    const chairMats = chair.physics!.colliders.map(
      (c) => registry.getByColliderHandle(c.handle)?.surfaceMaterial,
    );
    expect(chairMats).toEqual(['wood', 'wood', 'steel']);

    expect(
      registry.getByColliderHandle(registry.get('vending-01:item-01')!.physics!.colliders[0].handle)
        ?.surfaceMaterial,
    ).toBe('aluminum');
    expect(
      registry.getByColliderHandle(registry.get('corridor:floor')!.physics!.colliders[0].handle)
        ?.surfaceMaterial,
    ).toBe('ceramic');

    session.dispose();
  });

  it('emits one canonical contact event for dynamic-dynamic collisions and preserves material metadata', async () => {
    const rapier = await initRapier();
    const world = new rapier.World({ x: 0, y: 0, z: 0 });
    world.timestep = 1 / 60;
    const registry = createEntityRegistry();
    const mutations = createMutationQueue();
    const directed: ImpactEvent[] = [];
    const canonical: CanonicalContactEvent[] = [];

    const impacts = createImpacts(
      rapier,
      world,
      registry,
      mutations,
      (e) => directed.push(e),
      (c) => canonical.push(c),
    );

    const bodyA = world.createRigidBody(
      rapier.RigidBodyDesc.dynamic().setTranslation(-0.4, 1, 0).setLinvel(12, 0, 0),
    );
    const colA = world.createCollider(rapier.ColliderDesc.ball(0.2).setMass(2), bodyA);
    enableContactEvents(rapier, colA);
    registry.register({
      id: 'can-a',
      kind: 'vending-item',
      damageState: 'intact',
      mobilityState: 'dynamic',
      children: new Set(),
      physics: { body: bodyA, colliders: [colA] },
    });
    registry.registerCollider(colA.handle, 'can-a', { surfaceMaterial: 'aluminum' });

    const bodyB = world.createRigidBody(
      rapier.RigidBodyDesc.dynamic().setTranslation(0.4, 1, 0).setLinvel(-12, 0, 0),
    );
    const colB = world.createCollider(rapier.ColliderDesc.ball(0.2).setMass(2), bodyB);
    enableContactEvents(rapier, colB);
    registry.register({
      id: 'bin-b',
      kind: 'trash-bin',
      damageState: 'intact',
      mobilityState: 'dynamic',
      children: new Set(),
      physics: { body: bodyB, colliders: [colB] },
    });
    registry.registerCollider(colB.handle, 'bin-b', { surfaceMaterial: 'plastic' });

    for (let i = 0; i < 10 && canonical.length === 0; i += 1) {
      impacts.step();
    }

    expect(canonical).toHaveLength(1);
    expect(canonical[0].materialPair).toBe('aluminum:plastic');
    expect(canonical[0].cause).toBe('physical');
    expect(directed.length).toBeGreaterThanOrEqual(1);
    expect(directed[0].sourceMaterial).toBeDefined();
    expect(directed[0].targetMaterial).toBeDefined();
    expect(impacts.getDiagnostics().canonicalContacts).toBe(1);

    impacts.dispose();
    world.free();
  });
});
