import type RAPIER from '@dimforge/rapier3d-compat';
import type { EntityRegistry } from '../entities/registry';

export type SurfaceMaterial =
  | 'glass'
  | 'steel'
  | 'aluminum'
  | 'plastic'
  | 'rubber'
  | 'wood'
  | 'ceramic'
  | 'paper'
  | 'unknown';

export function canonicalMaterialPair(a: SurfaceMaterial, b: SurfaceMaterial): string {
  return a <= b ? `${a}:${b}` : `${b}:${a}`;
}

export function inferDefaultMaterial(kind: string): SurfaceMaterial {
  switch (kind) {
    case 'shell':
    case 'temporary-barrier':
    case 'test-obstacle':
      return 'ceramic';
    case 'window-pane':
    case 'vending-glass':
    case 'frame-glass':
    case 'glass-shard':
      return 'glass';
    case 'vending-item':
      return 'aluminum';
    case 'chair':
    case 'bat':
    case 'door':
    case 'picture-frame':
      return 'wood';
    case 'trash-bin':
    case 'tv':
    case 'wall-clock':
    case 'light-fixture':
    case 'diffuser-fragment':
      return 'plastic';
    case 'extinguisher':
    case 'vending-housing':
    case 'window-frame':
    case 'tool-rack':
    case 'handgun':
      return 'steel';
    case 'litter':
      return 'paper';
    default:
      return 'unknown';
  }
}

export function enableContactEvents(
  rapier: typeof RAPIER,
  collider: RAPIER.Collider,
  forceThreshold = 15,
): void {
  collider.setActiveEvents(collider.activeEvents() | rapier.ActiveEvents.CONTACT_FORCE_EVENTS);
  if (typeof collider.setContactForceEventThreshold === 'function') {
    collider.setContactForceEventThreshold(forceThreshold);
  }
}

export function auditUnclassifiedColliders(registry: EntityRegistry): {
  count: number;
  entityIds: string[];
} {
  const missing: string[] = [];
  for (const entity of registry.getAll()) {
    if (!entity.physics) continue;
    for (const col of entity.physics.colliders) {
      const mapping = registry.getByColliderHandle(col.handle);
      if (!mapping?.surfaceMaterial || mapping.surfaceMaterial === 'unknown') {
        missing.push(entity.id);
        break;
      }
    }
  }
  return { count: missing.length, entityIds: missing };
}
