import { describe, expect, it } from 'vitest';
import { createPhysicsWorld, initRapier } from '../src/engine/physics/rapier';
import { createPlayerController, type PlayerInputState } from '../src/engine/physics/playerController';
import { buildCorridorColliders } from '../src/worlds/corridor/buildCorridor';
import { CORRIDOR_CONFIG, SIMULATION_CONFIG } from '../src/worlds/corridor/config';
import { CORRIDOR_SEGMENTS, CROUCH_TEST_OVERHANG_SEGMENT } from '../src/worlds/corridor/layout';

const IDLE_INPUT: PlayerInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  crouch: false,
};

describe('playerController in graybox corridor', () => {
  it('normalizes diagonal movement and blocks traversal through walls and static obstacles', async () => {
    const RAPIER = await initRapier();
    const world = createPhysicsWorld(RAPIER, SIMULATION_CONFIG.gravity);
    const dt = SIMULATION_CONFIG.fixedStepSeconds;
    world.timestep = dt;

    buildCorridorColliders(RAPIER, world);
    const player = createPlayerController(RAPIER, world, CORRIDOR_CONFIG.spawn.position);

    // Settle on floor
    for (let i = 0; i < 10; i += 1) {
      player.step(dt, IDLE_INPUT);
      world.step();
    }
    expect(player.getState().grounded).toBe(true);

    // Diagonal movement for 30 frames (0.5s): speed should be ~4.2 m/s, not 4.2 * sqrt(2)
    const start = player.getState().position;
    for (let i = 0; i < 30; i += 1) {
      player.step(dt, { ...IDLE_INPUT, forward: true, left: true });
      world.step();
    }
    const afterDiag = player.getState().position;
    const distDiag = Math.hypot(afterDiag.x - start.x, afterDiag.z - start.z);
    expect(distDiag).toBeGreaterThan(1.8);
    expect(distDiag).toBeLessThan(2.3);

    // Walk into east wall (x = +2.5): player capsule radius 0.35 keeps center x < 2.2
    for (let i = 0; i < 90; i += 1) {
      player.step(dt, { ...IDLE_INPUT, right: true });
      world.step();
    }
    expect(player.getState().position.x).toBeLessThan(2.2);

    // Jump and land
    player.step(dt, { ...IDLE_INPUT, jump: true });
    world.step();
    expect(player.getState().verticalVelocity).toBeGreaterThan(0);

    for (let i = 0; i < 90; i += 1) {
      player.step(dt, IDLE_INPUT);
      world.step();
    }
    expect(player.getState().grounded).toBe(true);
    expect(player.getState().position.y).toBeCloseTo(0, 1);

    player.dispose();
    world.free();
  });

  it('prevents standing up when crouched under the low overhang', async () => {
    const RAPIER = await initRapier();
    const world = createPhysicsWorld(RAPIER, SIMULATION_CONFIG.gravity);
    const dt = SIMULATION_CONFIG.fixedStepSeconds;
    world.timestep = dt;

    buildCorridorColliders(RAPIER, world, [...CORRIDOR_SEGMENTS, CROUCH_TEST_OVERHANG_SEGMENT]);
    // Spawn directly under the low overhang at (1.5, 0, -3.0) while crouching
    const player = createPlayerController(RAPIER, world, { x: 1.5, y: 0, z: -3.0 });

    for (let i = 0; i < 10; i += 1) {
      player.step(dt, { ...IDLE_INPUT, crouch: true });
      world.step();
    }
    expect(player.getState().crouching).toBe(true);

    // Release crouch while still under overhang: must remain crouched
    for (let i = 0; i < 10; i += 1) {
      player.step(dt, IDLE_INPUT);
      world.step();
    }
    expect(player.getState().crouching).toBe(true);

    player.dispose();
    world.free();
  });
});
