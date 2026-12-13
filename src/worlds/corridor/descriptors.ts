import { CORRIDOR_CONFIG, SIMULATION_CONFIG, type Vec3 } from './config';
import { CORRIDOR_SEGMENTS, type CorridorSegment } from './layout';

export type DynamicFixtureDescriptor =
  | {
      readonly id: string;
      readonly shape: 'box';
      readonly position: Vec3;
      readonly size: Vec3;
      readonly mass: number;
      readonly color: number;
    }
  | {
      readonly id: string;
      readonly shape: 'cylinder';
      readonly position: Vec3;
      readonly radius: number;
      readonly height: number;
      readonly mass: number;
      readonly color: number;
    };

export interface WorldDescriptor {
  readonly corridor: typeof CORRIDOR_CONFIG;
  readonly simulation: typeof SIMULATION_CONFIG;
  readonly segments: readonly CorridorSegment[];
  readonly fixtures: readonly DynamicFixtureDescriptor[];
}

export const CORRIDOR_TEST_FIXTURES: readonly DynamicFixtureDescriptor[] = [
  {
    id: 'fixture-box-01',
    shape: 'box',
    position: { x: -1.1, y: 1.4, z: 4.5 },
    size: { x: 0.5, y: 0.5, z: 0.5 },
    mass: 4.0,
    color: 0xd97742,
  },
  {
    id: 'fixture-box-02',
    shape: 'box',
    position: { x: -0.9, y: 2.1, z: 4.6 },
    size: { x: 0.4, y: 0.4, z: 0.4 },
    mass: 2.5,
    color: 0x5da9e9,
  },
  {
    id: 'fixture-cyl-01',
    shape: 'cylinder',
    position: { x: 0.8, y: 1.5, z: -1.0 },
    radius: 0.22,
    height: 0.65,
    mass: 3.0,
    color: 0x73c26d,
  },
  {
    id: 'fixture-cyl-02',
    shape: 'cylinder',
    position: { x: -1.2, y: 1.8, z: -5.5 },
    radius: 0.18,
    height: 0.55,
    mass: 2.0,
    color: 0xe0b646,
  },
];

export const CORRIDOR_WORLD_DESCRIPTOR: WorldDescriptor = {
  corridor: CORRIDOR_CONFIG,
  simulation: SIMULATION_CONFIG,
  segments: CORRIDOR_SEGMENTS,
  fixtures: CORRIDOR_TEST_FIXTURES,
};
