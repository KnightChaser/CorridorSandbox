import { describe, expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import type { PlayerInputState } from '../src/engine/physics/playerController';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const IDLE_INPUT: PlayerInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  crouch: false,
};

describe('WorldSession lifecycle and reset', () => {
  it('steps dynamic props to rest and restores baseline across 10 repeated resets', async () => {
    const RAPIER = await initRapier();
    const session = createWorldSession(RAPIER, null, CORRIDOR_WORLD_DESCRIPTOR);
    const dt = CORRIDOR_WORLD_DESCRIPTOR.simulation.fixedStepSeconds;

    const baselineStats = session.getRegistry().getStats();
    // 3 chairs + 2 trash bins = 5 dynamic bodies
    expect(baselineStats.dynamicBodyCount).toBe(5);

    const chair = session.getRegistry().get('chair-01')!;
    const initialChairPos = chair.physics!.body!.translation();

    for (let i = 0; i < 60; i += 1) {
      session.step(dt, IDLE_INPUT);
    }

    const settledChairPos = session
      .getRegistry()
      .get('chair-01')!
      .physics!.body!.translation();
    expect(Number.isFinite(settledChairPos.y)).toBe(true);
    expect(settledChairPos.y).toBeCloseTo(0, 1);

    // Run 10 repeated resets and verify counts and positions match baseline
    for (let r = 0; r < 10; r += 1) {
      session.reset();
      const stats = session.getRegistry().getStats();
      expect(stats).toEqual(baselineStats);

      const resetChairPos = session
        .getRegistry()
        .get('chair-01')!
        .physics!.body!.translation();
      expect(resetChairPos.y).toBeCloseTo(initialChairPos.y, 4);
    }

    session.dispose();
  });
});
