import { CORRIDOR_CONFIG, type Vec3 } from './config';

export type CorridorSegmentKind = 'shell' | 'temporary-barrier' | 'test-obstacle';

export interface CorridorSegment {
  readonly id: string;
  readonly kind: CorridorSegmentKind;
  readonly center: Vec3;
  readonly size: Vec3;
  readonly color: number;
  readonly opacity?: number;
}

const WALL_THICKNESS = 0.2;
const HALF_W = CORRIDOR_CONFIG.width / 2; // 2.5
const HALF_L = CORRIDOR_CONFIG.length / 2; // 12.5
const H = CORRIDOR_CONFIG.height; // 3.5

// Window apertures along the west wall (x = -2.5): 3 openings at z = -5, 0, +5
const WINDOW_Z_CENTERS = [-5, 0, 5] as const;
const WINDOW_WIDTH = 2.4;
const WINDOW_SILL_Y = 1.0;
const WINDOW_TOP_Y = 2.4;

// Door aperture at far end (z = -12.5): x in [-0.6, +0.6], y in [0, 2.3]
const DOOR_WIDTH = 1.2;
const DOOR_HEIGHT = 2.3;

// Bounded alcove behind far end: z in [-12.5, -15.0], x in [-1.5, +1.5], y in [0, 2.8]
const ALCOVE_DEPTH = 2.5;
const ALCOVE_WIDTH = 3.0;
const ALCOVE_HEIGHT = 2.8;

function buildWestWallSegments(): CorridorSegment[] {
  const segments: CorridorSegment[] = [];
  const westX = -HALF_W - WALL_THICKNESS / 2;

  // Lower sill band below windows (y: 0 -> 1.0)
  segments.push({
    id: 'wall-west-sill',
    kind: 'shell',
    center: { x: westX, y: WINDOW_SILL_Y / 2, z: 0 },
    size: { x: WALL_THICKNESS, y: WINDOW_SILL_Y, z: CORRIDOR_CONFIG.length },
    color: 0x6c7583,
  });

  // Upper header band above windows (y: 2.4 -> 3.5)
  const headerH = H - WINDOW_TOP_Y;
  segments.push({
    id: 'wall-west-header',
    kind: 'shell',
    center: { x: westX, y: WINDOW_TOP_Y + headerH / 2, z: 0 },
    size: { x: WALL_THICKNESS, y: headerH, z: CORRIDOR_CONFIG.length },
    color: 0x6c7583,
  });

  // Pillars between windows and ends
  const pillarEdges: Array<[number, number]> = [
    [-HALF_L, WINDOW_Z_CENTERS[0] - WINDOW_WIDTH / 2],
    [WINDOW_Z_CENTERS[0] + WINDOW_WIDTH / 2, WINDOW_Z_CENTERS[1] - WINDOW_WIDTH / 2],
    [WINDOW_Z_CENTERS[1] + WINDOW_WIDTH / 2, WINDOW_Z_CENTERS[2] - WINDOW_WIDTH / 2],
    [WINDOW_Z_CENTERS[2] + WINDOW_WIDTH / 2, HALF_L],
  ];

  const windowH = WINDOW_TOP_Y - WINDOW_SILL_Y;
  const windowMidY = WINDOW_SILL_Y + windowH / 2;

  pillarEdges.forEach(([z0, z1], idx) => {
    const len = z1 - z0;
    segments.push({
      id: `wall-west-pillar-${idx}`,
      kind: 'shell',
      center: { x: westX, y: windowMidY, z: (z0 + z1) / 2 },
      size: { x: WALL_THICKNESS, y: windowH, z: len },
      color: 0x6c7583,
    });
  });

  return segments;
}

function buildFarEndAndAlcoveSegments(): CorridorSegment[] {
  const farZ = -HALF_L - WALL_THICKNESS / 2;
  const sideWidth = (CORRIDOR_CONFIG.width - DOOR_WIDTH) / 2; // 1.9
  const sideCenterOffset = DOOR_WIDTH / 2 + sideWidth / 2; // 1.55
  const headerH = H - DOOR_HEIGHT;

  const alcoveFarZ = -HALF_L - ALCOVE_DEPTH - WALL_THICKNESS / 2;
  const alcoveMidZ = -HALF_L - ALCOVE_DEPTH / 2;
  const alcoveHalfW = ALCOVE_WIDTH / 2;

  return [
    {
      id: 'wall-far-left',
      kind: 'shell',
      center: { x: -sideCenterOffset, y: H / 2, z: farZ },
      size: { x: sideWidth, y: H, z: WALL_THICKNESS },
      color: 0x626b78,
    },
    {
      id: 'wall-far-right',
      kind: 'shell',
      center: { x: sideCenterOffset, y: H / 2, z: farZ },
      size: { x: sideWidth, y: H, z: WALL_THICKNESS },
      color: 0x626b78,
    },
    {
      id: 'wall-far-door-header',
      kind: 'shell',
      center: { x: 0, y: DOOR_HEIGHT + headerH / 2, z: farZ },
      size: { x: DOOR_WIDTH, y: headerH, z: WALL_THICKNESS },
      color: 0x626b78,
    },
    // Bounded alcove
    {
      id: 'alcove-floor',
      kind: 'shell',
      center: { x: 0, y: -WALL_THICKNESS / 2, z: alcoveMidZ },
      size: { x: ALCOVE_WIDTH + WALL_THICKNESS * 2, y: WALL_THICKNESS, z: ALCOVE_DEPTH + WALL_THICKNESS },
      color: 0x3b424d,
    },
    {
      id: 'alcove-ceiling',
      kind: 'shell',
      center: { x: 0, y: ALCOVE_HEIGHT + WALL_THICKNESS / 2, z: alcoveMidZ },
      size: { x: ALCOVE_WIDTH + WALL_THICKNESS * 2, y: WALL_THICKNESS, z: ALCOVE_DEPTH + WALL_THICKNESS },
      color: 0x525a66,
    },
    {
      id: 'alcove-back',
      kind: 'shell',
      center: { x: 0, y: ALCOVE_HEIGHT / 2, z: alcoveFarZ },
      size: { x: ALCOVE_WIDTH + WALL_THICKNESS * 2, y: ALCOVE_HEIGHT, z: WALL_THICKNESS },
      color: 0x5a6370,
    },
    {
      id: 'alcove-west',
      kind: 'shell',
      center: { x: -alcoveHalfW - WALL_THICKNESS / 2, y: ALCOVE_HEIGHT / 2, z: alcoveMidZ },
      size: { x: WALL_THICKNESS, y: ALCOVE_HEIGHT, z: ALCOVE_DEPTH },
      color: 0x5a6370,
    },
    {
      id: 'alcove-east',
      kind: 'shell',
      center: { x: alcoveHalfW + WALL_THICKNESS / 2, y: ALCOVE_HEIGHT / 2, z: alcoveMidZ },
      size: { x: WALL_THICKNESS, y: ALCOVE_HEIGHT, z: ALCOVE_DEPTH },
      color: 0x5a6370,
    },
  ];
}

function buildLightwellSegments(): CorridorSegment[] {
  // Shallow sealed exterior lightwell outside west windows (x in [-2.7, -3.9])
  const wellBackX = -3.9;
  const wellMidX = -3.3;
  const wellWidth = 1.2;
  const wellLength = 15.0;
  return [
    {
      id: 'lightwell-back',
      kind: 'shell',
      center: { x: wellBackX, y: H / 2, z: 0 },
      size: { x: WALL_THICKNESS, y: H, z: wellLength },
      color: 0x263140,
    },
    {
      id: 'lightwell-floor',
      kind: 'shell',
      center: { x: wellMidX, y: -WALL_THICKNESS / 2, z: 0 },
      size: { x: wellWidth, y: WALL_THICKNESS, z: wellLength },
      color: 0x2d3540,
    },
    {
      id: 'lightwell-ceiling',
      kind: 'shell',
      center: { x: wellMidX, y: H + WALL_THICKNESS / 2, z: 0 },
      size: { x: wellWidth, y: WALL_THICKNESS, z: wellLength },
      color: 0x3b4554,
    },
    {
      id: 'lightwell-north',
      kind: 'shell',
      center: { x: wellMidX, y: H / 2, z: -wellLength / 2 },
      size: { x: wellWidth, y: H, z: WALL_THICKNESS },
      color: 0x263140,
    },
    {
      id: 'lightwell-south',
      kind: 'shell',
      center: { x: wellMidX, y: H / 2, z: wellLength / 2 },
      size: { x: wellWidth, y: H, z: WALL_THICKNESS },
      color: 0x263140,
    },
  ];
}

export const CROUCH_TEST_OVERHANG_SEGMENT: CorridorSegment = {
  id: 'test-obstacle-overhang',
  kind: 'test-obstacle',
  center: { x: 1.5, y: 2.425, z: -3.0 },
  size: { x: 1.6, y: 2.15, z: 1.4 },
  color: 0x4c7a9b,
};

export const CORRIDOR_SEGMENTS: readonly CorridorSegment[] = [
  // Floor (top at y = 0)
  {
    id: 'floor',
    kind: 'shell',
    center: { x: 0, y: -WALL_THICKNESS / 2, z: 0 },
    size: { x: CORRIDOR_CONFIG.width + WALL_THICKNESS * 2, y: WALL_THICKNESS, z: CORRIDOR_CONFIG.length + WALL_THICKNESS * 2 },
    color: 0x3d4450,
  },
  // Ceiling (bottom at y = 3.5)
  {
    id: 'ceiling',
    kind: 'shell',
    center: { x: 0, y: H + WALL_THICKNESS / 2, z: 0 },
    size: { x: CORRIDOR_CONFIG.width + WALL_THICKNESS * 2, y: WALL_THICKNESS, z: CORRIDOR_CONFIG.length + WALL_THICKNESS * 2 },
    color: 0x555e6b,
  },
  // Near end wall (z = +12.5)
  {
    id: 'wall-near',
    kind: 'shell',
    center: { x: 0, y: H / 2, z: HALF_L + WALL_THICKNESS / 2 },
    size: { x: CORRIDOR_CONFIG.width + WALL_THICKNESS * 2, y: H, z: WALL_THICKNESS },
    color: 0x626b78,
  },
  // East wall (x = +2.5)
  {
    id: 'wall-east',
    kind: 'shell',
    center: { x: HALF_W + WALL_THICKNESS / 2, y: H / 2, z: 0 },
    size: { x: WALL_THICKNESS, y: H, z: CORRIDOR_CONFIG.length },
    color: 0x6c7583,
  },
  ...buildWestWallSegments(),
  ...buildFarEndAndAlcoveSegments(),
  ...buildLightwellSegments(),
];
