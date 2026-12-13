export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const CORRIDOR_CONFIG = {
  length: 25,
  width: 5,
  height: 3.5,
  floorY: 0,
  wallX: 2.5,
  endZ: 12.5,
  spawn: {
    position: { x: 0, y: 0, z: 10 } as Vec3,
    facing: { x: 0, y: 0, z: -1 } as Vec3,
  },
} as const;

export const SIMULATION_CONFIG = {
  fixedStepSeconds: 1 / 60,
  maxSubsteps: 5,
  gravity: { x: 0, y: -9.81, z: 0 } as Vec3,
} as const;
