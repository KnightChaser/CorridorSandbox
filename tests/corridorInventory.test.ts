import { describe, expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

describe('Corridor mandatory prop inventory', () => {
  it('spawns exact counts of all independent props and maps every collider', async () => {
    const RAPIER = await initRapier();
    const session = createWorldSession(RAPIER, null, CORRIDOR_WORLD_DESCRIPTOR);
    const registry = session.getRegistry();
    const all = registry.getAll();

    const countByKind = (kind: string): number => all.filter((e) => e.kind === kind).length;

    expect(countByKind('test-panel')).toBe(0);
    expect(countByKind('chair')).toBe(3);
    expect(countByKind('trash-bin')).toBe(2);
    expect(countByKind('extinguisher')).toBe(1);
    expect(countByKind('picture-frame')).toBe(3);
    expect(countByKind('frame-glass')).toBe(3);
    expect(countByKind('wall-clock')).toBe(1);
    expect(countByKind('tv')).toBe(1);
    expect(countByKind('window-frame')).toBe(3);
    expect(countByKind('window-pane')).toBe(3);
    expect(countByKind('vending-housing')).toBe(1);
    expect(countByKind('vending-glass')).toBe(1);
    expect(countByKind('vending-item')).toBe(24);
    expect(countByKind('door')).toBe(1);
    expect(countByKind('light-fixture')).toBe(5);

    for (const entity of all) {
      if (entity.physics) {
        for (const col of entity.physics.colliders) {
          expect(registry.getByColliderHandle(col.handle)?.entityId).toBe(entity.id);
        }
      }
    }

    session.dispose();
  });
});
