export const CollisionGroup = {
  WORLD: 1 << 0,
  PLAYER: 1 << 1,
  PROP: 1 << 2,
  HELD: 1 << 3,
  FRAGMENT: 1 << 4,
  QUERY_HELPER: 1 << 5,
  ALL: 0xffff,
} as const;

/**
 * Packs 16-bit membership and filter bitmasks into Rapier's 32-bit collisionGroups integer.
 */
export function packCollisionGroups(membership: number, filter: number): number {
  return ((membership & 0xffff) << 16) | (filter & 0xffff);
}
