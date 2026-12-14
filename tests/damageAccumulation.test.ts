import { describe, expect, it } from 'vitest';
import { createDamageSystem } from '../src/engine/damage/damageSystem';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const idle = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  crouch: false,
};

describe('Task 15 — Cumulative damage and state transitions', () => {
  it('ignores sub-minimum hits, accumulates moderate hits, and is idempotent at broken', () => {
    const damage = createDamageSystem();
    const entity = {
      id: 'ext-test',
      kind: 'extinguisher',
      damageState: 'intact' as const,
      mobilityState: 'dynamic' as const,
      children: new Set<string>(),
    };
    const transitions: string[] = [];
    damage.bind(
      entity,
      'extinguisher',
      { id: 'ext-body', minSeverity: 4, damagedThreshold: 12, brokenThreshold: 26, immediateBreakSeverity: 34 },
      (t) => transitions.push(t.phase),
    );

    const makeImpact = (severity: number, tick: number) => ({
      sourceId: 'src',
      targetId: entity.id,
      component: 'extinguisher',
      point: { x: 0, y: 1, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
      severity,
      tick,
    });

    // Below minSeverity: no accumulation
    damage.evaluate(entity, 'extinguisher', makeImpact(3.9, 1));
    expect(damage.getState(entity, 'extinguisher')?.accumulated).toBe(0);
    expect(damage.getState(entity, 'extinguisher')?.phase).toBe('intact');

    // Moderate hits accumulate: 6 -> scuffed, +7 (13) -> damaged, +14 (27) -> broken
    damage.evaluate(entity, 'extinguisher', makeImpact(6, 2));
    expect(damage.getState(entity, 'extinguisher')?.phase).toBe('scuffed');
    expect(entity.damageState).toBe('intact');

    damage.evaluate(entity, 'extinguisher', makeImpact(7, 3));
    expect(damage.getState(entity, 'extinguisher')?.phase).toBe('damaged');
    expect(entity.damageState).toBe('damaged');

    damage.evaluate(entity, 'extinguisher', makeImpact(14, 4));
    expect(damage.getState(entity, 'extinguisher')?.phase).toBe('broken');
    expect(entity.damageState).toBe('broken');

    // Extra hits after terminal broken state do not emit duplicate transitions
    damage.evaluate(entity, 'extinguisher', makeImpact(20, 5));
    expect(transitions).toEqual(['scuffed', 'damaged', 'broken']);
  });

  it('supports immediate break on severe single hit', () => {
    const damage = createDamageSystem();
    const entity = {
      id: 'ext-severe',
      kind: 'extinguisher',
      damageState: 'intact' as const,
      mobilityState: 'dynamic' as const,
      children: new Set<string>(),
    };
    const transitions: string[] = [];
    damage.bind(
      entity,
      'extinguisher',
      { id: 'ext-body', minSeverity: 4, damagedThreshold: 12, brokenThreshold: 26, immediateBreakSeverity: 34 },
      (t) => transitions.push(t.phase),
    );

    damage.evaluate(entity, 'extinguisher', {
      sourceId: 'src',
      targetId: entity.id,
      component: 'extinguisher',
      point: { x: 0, y: 1, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
      severity: 35,
      tick: 1,
    });

    expect(entity.damageState).toBe('broken');
    expect(transitions).toEqual(['broken']);
  });

  it('preserves extinguisher damage across pickup/drop, discards invalidated mutations, and resets cleanly', async () => {
    const rapier = await initRapier();
    const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
    const registry = session.getRegistry();
    const ext = registry.get('extinguisher-01')!;
    const col = ext.physics!.colliders[0];

    // Queue a severe hit via debugImpact, then remove entity before flush -> must not throw
    session.debugImpact?.(
      {
        sourceId: 'chair-01',
        targetId: ext.id,
        component: 'extinguisher',
        point: { x: 2.34, y: 1.15, z: -1.6 },
        normal: { x: -1, y: 0, z: 0 },
        severity: 15,
        tick: 1,
      },
      col,
    );
    session.step(1 / 60, idle);
    expect(ext.damageState).toBe('damaged');

    // Pickup and drop must not repair damage (held + damaged)
    const aim = { eyePosition: { x: 1.4, y: 1.15, z: -1.6 }, yaw: -Math.PI / 2, pitch: 0 };
    session.getGrab().toggle(aim);
    expect(ext.mobilityState).toBe('held');
    expect(ext.damageState).toBe('damaged');
    session.getGrab().release();
    expect(ext.mobilityState).toBe('dynamic');
    expect(ext.damageState).toBe('damaged');

    // Reset restores intact state
    session.reset();
    expect(session.getRegistry().get('extinguisher-01')?.damageState).toBe('intact');

    // Invalidated mutation: enqueue hit then remove entity before step flushes queue
    const ext2 = session.getRegistry().get('extinguisher-01')!;
    const col2 = ext2.physics!.colliders[0];
    session.debugImpact?.(
      {
        sourceId: 'chair-01',
        targetId: ext2.id,
        component: 'extinguisher',
        point: { x: 2.34, y: 1.15, z: -1.6 },
        normal: { x: -1, y: 0, z: 0 },
        severity: 40,
        tick: 2,
      },
      col2,
    );
    session.getRegistry().remove(ext2.id, session.getWorld());
    session.step(1 / 60, idle);
    expect(ext2.damageState).toBe('intact');

    session.dispose();
  });
});
