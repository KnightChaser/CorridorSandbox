export interface FixedStepRunner {
  advance: (rawDeltaSeconds: number, onStep: (dt: number) => void) => number;
  reset: () => void;
  resetAccumulator: () => void;
  getDroppedSteps: () => number;
}

export function createFixedStepRunner(
  fixedStepSeconds: number,
  maxSubsteps: number,
): FixedStepRunner {
  let accumulator = 0;
  let droppedSteps = 0;
  const maxAccumulated = fixedStepSeconds * maxSubsteps;

  return {
    advance: (rawDeltaSeconds: number, onStep: (dt: number) => void): number => {
      const clampedDelta = Math.max(0, Math.min(rawDeltaSeconds, 0.25));
      accumulator += clampedDelta;

      if (accumulator > maxAccumulated) {
        const excess = accumulator - maxAccumulated;
        droppedSteps += Math.floor(excess / fixedStepSeconds);
        accumulator = maxAccumulated;
      }

      let steps = 0;
      while (accumulator >= fixedStepSeconds && steps < maxSubsteps) {
        onStep(fixedStepSeconds);
        accumulator -= fixedStepSeconds;
        steps += 1;
      }
      return steps;
    },
    reset: () => {
      accumulator = droppedSteps = 0;
    },
    resetAccumulator: () => {
      accumulator = 0;
    },
    getDroppedSteps: () => droppedSteps,
  };
}
