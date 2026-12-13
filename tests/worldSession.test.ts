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
  it('steps dynamic fixtures to rest and restores baseline across 10 repeated resets', async () => {
    const RAPIER = await initRapier();
    const session = createWorldSession(RAPIER, null, CORRIDOR_WORLD_DESCRIPTOR);
    const dt = CORRIDOR_WORLD_DESCRIPTOR.simulation.fixedStepSeconds;

    const baselineStats = session.getRegistry().getStats();
    expect(baselineStats.dynamicBodyCount).toBe(CORRIDOR_WORLD_DESCRIPTOR.fixtures.length);
    expect(baselineStats.entityCount).toBe(
      CORRIDOR_WORLD_DESCRIPTOR.segments.length + CORRIDOR_WORLD_DESCRIPTOR.fixtures.length,
    );

    const initialBoxPos = session
      .getRegistry()
      .get('fixture-box-01')!
      .physics!.body!.translation();

    // Step 120 frames (2s) so dynamic fixtures fall and settle on floor
    for (let i = 0; i < 120; i += 1) {
      session.step(dt, IDLE_INPUT);
    }

    const settledBoxPos = session
      .getRegistry()
      .get('fixture-box-01')!
      .physics!.body!.translation();
    expect(Number.isFinite(settledBoxPos.y)).toBe(true);
    expect(settledBoxPos.y).toBeLessThan(initialBoxPos.y);
    expect(settledBoxPos.y).toBeGreaterThan(0.15);

    // Run 10 repeated resets and verify counts and positions match baseline
    for (let r = 0; r < 10; r += 1) {
      session.reset();
      const stats = session.getRegistry().getStats();
      expect(stats).toEqual(baselineStats);

      const resetBoxPos = session
        .getRegistry()
        .get('fixture-box-01')!
        .physics!.body!.translation();
      expect(resetBoxPos.y).toBeCloseTo(initialBoxPos.y, 4);
    }

    session.dispose();
  });
});
