import { describe, expect, it } from 'vitest';
import { createPhysicsWorld, initRapier } from '../src/engine/physics/rapier';
import { SIMULATION_CONFIG } from '../src/worlds/corridor/config';

describe('Rapier WASM smoke test', () => {
  it('initializes Rapier and steps a dynamic rigid body under gravity', async () => {
    const RAPIER = await initRapier();
    const world = createPhysicsWorld(RAPIER, SIMULATION_CONFIG.gravity);
    world.timestep = SIMULATION_CONFIG.fixedStepSeconds;

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 5, 0);
    const body = world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.ball(0.25);
    world.createCollider(colliderDesc, body);

    for (let i = 0; i < 30; i += 1) {
      world.step();
    }

    const pos = body.translation();
    expect(Number.isFinite(pos.y)).toBe(true);
    expect(pos.y).toBeLessThan(5);

    world.free();
  });
});
