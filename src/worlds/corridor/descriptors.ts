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

export type PropDescriptor =
  | { readonly id: string; readonly kind: 'tool-rack'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'test-panel'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'window'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'vending'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'chair'; readonly position: Vec3; readonly yaw?: number }
  | { readonly id: string; readonly kind: 'trash-bin'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'extinguisher'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'picture-frame'; readonly position: Vec3; readonly variant: number }
  | { readonly id: string; readonly kind: 'wall-clock'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'tv'; readonly position: Vec3 }
  | { readonly id: string; readonly kind: 'door'; readonly position: Vec3 };

export interface WorldDescriptor {
  readonly corridor: typeof CORRIDOR_CONFIG;
  readonly simulation: typeof SIMULATION_CONFIG;
  readonly segments: readonly CorridorSegment[];
  readonly fixtures: readonly DynamicFixtureDescriptor[];
  readonly props: readonly PropDescriptor[];
}

export const CORRIDOR_TEST_FIXTURES: readonly DynamicFixtureDescriptor[] = [];

export const CORRIDOR_PROP_DESCRIPTORS: readonly PropDescriptor[] = [
  { id: 'tool-rack-01', kind: 'tool-rack', position: { x: -2.24, y: 0.91, z: 9.45 } },
  // 3 West windows
  { id: 'window-01', kind: 'window', position: { x: -2.6, y: 1.7, z: -5.0 } },
  { id: 'window-02', kind: 'window', position: { x: -2.6, y: 1.7, z: 0.0 } },
  { id: 'window-03', kind: 'window', position: { x: -2.6, y: 1.7, z: 5.0 } },
  // Vending machine
  { id: 'vending-01', kind: 'vending', position: { x: 1.95, y: 0, z: 0.0 } },
  // 3 Chairs
  { id: 'chair-01', kind: 'chair', position: { x: 1.75, y: 0, z: 7.2 }, yaw: -Math.PI / 2 },
  { id: 'chair-02', kind: 'chair', position: { x: 1.75, y: 0, z: 5.4 }, yaw: -Math.PI / 2 },
  { id: 'chair-03', kind: 'chair', position: { x: -1.75, y: 0, z: 3.6 }, yaw: Math.PI / 2 },
  // 2 Trash bins
  { id: 'bin-01', kind: 'trash-bin', position: { x: 2.0, y: 0, z: 1.8 } },
  { id: 'bin-02', kind: 'trash-bin', position: { x: -2.0, y: 0, z: -2.4 } },
  // 1 Fire extinguisher
  { id: 'extinguisher-01', kind: 'extinguisher', position: { x: 2.34, y: 1.15, z: -1.6 } },
  // 3 Picture frames
  { id: 'frame-01', kind: 'picture-frame', position: { x: 2.45, y: 1.65, z: 8.0 }, variant: 0 },
  { id: 'frame-02', kind: 'picture-frame', position: { x: 2.45, y: 1.65, z: 4.2 }, variant: 1 },
  { id: 'frame-03', kind: 'picture-frame', position: { x: 2.45, y: 1.65, z: -4.5 }, variant: 2 },
  // 1 Analog wall clock
  { id: 'clock-01', kind: 'wall-clock', position: { x: 2.45, y: 2.35, z: -9.5 } },
  // 1 TV
  { id: 'tv-01', kind: 'tv', position: { x: 2.38, y: 1.85, z: -7.5 } },
  // 1 Far-end door
  { id: 'door-01', kind: 'door', position: { x: 0, y: 0, z: -12.55 } },
];

export const CORRIDOR_WORLD_DESCRIPTOR: WorldDescriptor = {
  corridor: CORRIDOR_CONFIG,
  simulation: SIMULATION_CONFIG,
  segments: CORRIDOR_SEGMENTS,
  fixtures: CORRIDOR_TEST_FIXTURES,
  props: CORRIDOR_PROP_DESCRIPTORS,
};
