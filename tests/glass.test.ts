import { expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const idle = { forward: false, backward: false, left: false, right: false,
  jump: false, crouch: false, sprint: false };

async function setup(machine: boolean, kind: 'chair' | 'extinguisher' = 'extinguisher') {
  const rapier = await initRapier();
  const direction = machine ? 1 : -1;
  const y = machine ? 1.27 : 1.85;
  const session = createWorldSession(rapier, null, {
    ...CORRIDOR_WORLD_DESCRIPTOR,
    props: [...CORRIDOR_WORLD_DESCRIPTOR.props, {
      kind, id: 'test-source', position: { x: 0, y: y - (kind === 'chair' ? 0.45 : 0), z: 0 },
    }],
  });
  const registry = session.getRegistry();
  const world = session.getWorld();
  const advance = (ticks: number) => {
    for (let i = 0; i < ticks; i++) session.step(1 / 60, idle);
  };
  const aim = { eyePosition: { x: -direction, y, z: 0 }, yaw: -direction * Math.PI / 2, pitch: 0 };
  advance(1);
  session.getGrab().toggle(aim);
  expect(session.getGrab().heldId()).toBe('test-source');
  session.getGrab().release(aim);
  const pane = registry.get(machine ? 'vending-01:glass' : 'window-02:pane')!;
  const original = pane.physics!.colliders[0];
  const handle = original.handle;
  const stock = registry.getAll().filter(entity => entity.kind === 'vending-item');
  const shards = () => registry.getAll().filter(entity => entity.kind === 'glass-shard');
  const breakPane = () => {
    for (let i = 0; i < 45 && !session.getGlassEvents().length; i++) advance(1);
    expect(pane.damageState).toBe('broken');
    expect(registry.getByColliderHandle(handle)).toBeUndefined();
    expect(original.isValid()).toBe(false);
    expect(session.getGlassEvents()).toHaveLength(1);
    expect(session.getGlassEvents()[0].impact.targetId).toBe(pane.id);
    expect(shards()).toHaveLength(session.getGlassEvents()[0].shardCount);
  };
  return { session, registry, world, advance, pane, stock, shards, breakPane, rapier };
}

it('opens only the hit window, preserves its frame and keeps the lightwell sealed', async () => {
  const { session, registry, world, advance, pane, stock, shards, breakPane, rapier } = await setup(false);
  breakPane();
  const windowShardCount = shards().length;
  expect(windowShardCount).toBeGreaterThanOrEqual(32);
  expect(windowShardCount).toBeLessThanOrEqual(64);
  expect(registry.get('window-02:frame')!.physics!.colliders.every(c => c.isValid())).toBe(true);
  expect(registry.get('window-01:pane')!.damageState).toBe('intact');
  expect(stock.every(item => item.mobilityState === 'mounted')).toBe(true);
  advance(120);
  const ray = new rapier.Ray({ x: -2, y: 1.7, z: 0 }, { x: -1, y: 0, z: 0 });
  const hit = world.castRay(ray, 3, true, rapier.QueryFilterFlags.ONLY_FIXED);
  expect(registry.getByColliderHandle(hit!.collider.handle)?.entityId).toBe('corridor:lightwell-back');
  expect(shards().every(s => s.parentId === pane.id && s.physics!.body!.isValid())).toBe(true);
  // Throw through the same aperture again. The projectile must enter the
  // lightwell without creating another fracture or passing the outer wall.
  const source = registry.get('test-source')!.physics!.body!;
  source.setTranslation({ x: -1.5, y: 1.7, z: 0 }, true);
  source.setLinvel({ x: -8, y: 0, z: 0 }, true);
  advance(12);
  expect(source.translation().x).toBeLessThan(-2.7);
  advance(20);
  expect(source.translation().x).toBeGreaterThan(-3.9);
  expect(shards()).toHaveLength(windowShardCount);
  expect(session.getGlassEvents()).toHaveLength(1);
  session.dispose();
});

it.each(['extinguisher', 'chair'] as const)('spills existing stock after throwing the %s and restores it on reset', async kind => {
  const { session, registry, advance, pane, stock, shards, breakPane } = await setup(true, kind);
  const before = stock.map(item => item.physics!.body!.translation());
  expect(stock).toHaveLength(24);
  breakPane();
  const vendingShardCount = shards().length;
  expect(vendingShardCount).toBeGreaterThanOrEqual(18);
  expect(vendingShardCount).toBeLessThanOrEqual(36);
  expect(stock.map(item => item.physics!.body!.translation())).toEqual(before);
  const housing = registry.get('vending-01:housing')!;
  expect(housing.damageState).toBe('damaged');
  expect(housing.mobilityState).toBe('fixed');
  const cabinet = housing.physics!.body!;
  expect(cabinet.rotation().z).toBeCloseTo(0);
  advance(240);
  expect(cabinet.rotation().z).toBeCloseTo(Math.sin(-0.02), 4);
  expect(cabinet.translation().x + 0.45 + 2 * Math.sin(0.04)).toBeLessThan(2.5);
  expect(housing.physics!.colliders.every(c => c.isValid())).toBe(true);
  const outside = stock.filter(item => item.physics!.body!.translation().x < 1.46);
  expect(outside.length).toBeGreaterThan(12);
  for (const item of stock) {
    expect(registry.get(item.id)).toBe(item);
    expect(item.physics!.body!.isDynamic()).toBe(true);
    expect(item.physics!.body!.translation().y).toBeGreaterThan(0);
  }
  const grab = session.getGrab();
  for (const item of outside) {
    const p = item.physics!.body!.translation();
    const view = { eyePosition: { x: p.x, y: p.y + 1.3, z: p.z }, yaw: 0, pitch: -Math.PI / 2 };
    if (grab.target(view) !== item) continue;
    grab.toggle(view);
    expect(grab.heldId()).toBe(item.id);
    grab.release({ ...view, pitch: 0 });
    expect(item.physics!.body!.linvel().z).toBeCloseTo(-8);
    break;
  }
  expect(outside.some(item => item.physics!.body!.linvel().z < -7.9)).toBe(true);
  const source = registry.get('test-source')!.physics!.body!;
  source.setTranslation({ x: 0, y: 1.27, z: 0 }, true);
  source.setLinvel({ x: 8, y: 0, z: 0 }, true);
  advance(30);
  expect(registry.getAll().filter(e => e.kind === 'vending-item')).toHaveLength(24);
  expect(shards()).toHaveLength(vendingShardCount);
  expect(session.getGlassEvents()).toHaveLength(1);
  session.reset();
  const reset = session.getRegistry();
  expect(reset.get(housing.id)?.damageState).toBe('intact');
  expect(reset.get(housing.id)?.physics?.body?.rotation().z).toBe(0);
  expect(reset.get(pane.id)?.damageState).toBe('intact');
  expect(reset.get(pane.id)?.physics?.colliders).toHaveLength(1);
  expect(reset.getAll().filter(e => e.kind === 'glass-shard')).toHaveLength(0);
  expect(session.getGlassEvents()).toHaveLength(0);
  expect(stock.map(item => reset.get(item.id)?.physics?.body?.translation())).toEqual(before);
  expect(stock.every(item => reset.get(item.id)?.mobilityState === 'mounted')).toBe(true);
  session.dispose();
});
