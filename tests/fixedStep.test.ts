import { describe, expect, it } from 'vitest';
import { createFixedStepRunner } from '../src/engine/physics/fixedStep';

describe('createFixedStepRunner', () => {
  it('runs fixed 1/60s steps and caps substeps on large deltas', () => {
    const runner = createFixedStepRunner(1 / 60, 5);
    let steps = 0;

    // 0.05s = 3 steps at 1/60s
    const ran1 = runner.advance(0.05, () => {
      steps += 1;
    });
    expect(ran1).toBe(3);
    expect(steps).toBe(3);
    expect(runner.getDroppedSteps()).toBe(0);

    // 0.25s = 15 steps, capped at 5 substeps -> 10 dropped
    const ran2 = runner.advance(0.25, () => {
      steps += 1;
    });
    expect(ran2).toBe(5);
    expect(steps).toBe(8);
    expect(runner.getDroppedSteps()).toBeGreaterThanOrEqual(9);

    runner.resetAccumulator();
    const ran3 = runner.advance(0.005, () => {
      steps += 1;
    });
    expect(ran3).toBe(0);
  });
});
