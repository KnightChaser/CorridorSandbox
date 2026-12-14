import { Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import type { PlayerInputState } from '../src/engine/physics/playerController';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const IDLE_INPUT: PlayerInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  crouch: false,
};

describe('WorldSession lifecycle and reset', () => {
  it('steps dynamic props to rest and restores baseline across 10 repeated resets', async () => {
    const RAPIER = await initRapier();
    const session = createWorldSession(RAPIER, null, CORRIDOR_WORLD_DESCRIPTOR);
    const dt = CORRIDOR_WORLD_DESCRIPTOR.simulation.fixedStepSeconds;

    const inventory = () => session.getRegistry().getAll().map(entity => [
      entity.id, entity.damageState, entity.mobilityState, entity.physics?.body?.translation(),
      entity.physics?.body?.rotation(), [...entity.children],
    ]);
    const initial = inventory();
    const counts = () => [session.getWorld().bodies.len(), session.getWorld().colliders.len()];
    const baseline = counts();
    const spawn = session.getPlayer().getState();
    const baselineStats = session.getRegistry().getStats();
    // 3 chairs + 2 trash bins = 5 dynamic bodies
    expect(baselineStats.dynamicBodyCount).toBe(5);

    const chair = session.getRegistry().get('chair-01')!;
    const initialChairPos = chair.physics!.body!.translation();

    for (let i = 0; i < 60; i += 1) {
      session.step(dt, IDLE_INPUT);
    }

    const settledChairPos = session
      .getRegistry()
      .get('chair-01')!
      .physics!.body!.translation();
    expect(Number.isFinite(settledChairPos.y)).toBe(true);
    expect(settledChairPos.y).toBeCloseTo(0, 1);

    // Run 10 repeated resets and verify counts and positions match baseline
    for (let r = 0; r < 10; r += 1) {
      const old = session.getRegistry();
      old.get('door-01')!.door!.toggle();
      const bin = old.get('bin-01')!.physics!.body!;
      bin.setTranslation({ x: 1, y: 1.5, z: 2 }, true);
      bin.setRotation({ x: 1, y: 0, z: 0, w: 0 }, true);
      session.step(dt, { ...IDLE_INPUT, forward: true });
      expect(old.get('bin-01')!.children.size).toBe(6);
      expect(old.get('door-01')!.door!.angle).toBeGreaterThan(0);
      session.reset();
      expect(old.getAll()).toHaveLength(0);
      expect(counts()).toEqual(baseline);
      expect(inventory()).toEqual(initial);
      expect(session.getPlayer().getState()).toEqual(spawn);
      expect(session.getRegistry().get('door-01')!.door!.angle).toBe(0);
      expect(session.getImpacts()).toHaveLength(0);
      const stats = session.getRegistry().getStats();
      expect(stats).toEqual(baselineStats);

      const resetChairPos = session
        .getRegistry()
        .get('chair-01')!
        .physics!.body!.translation();
      expect(resetChairPos.y).toBeCloseTo(initialChairPos.y, 4);
    }

    session.dispose();
  });
});

it('retains visible shards during a round trip and wakes settled debris on contact', async () => {
  const rapier = await initRapier();
  const scene = new Scene();
  const session = createWorldSession(rapier, scene, CORRIDOR_WORLD_DESCRIPTOR);
  const registry = session.getRegistry();
  const advance = (ticks: number, input = IDLE_INPUT) => {
    for (let i = 0; i < ticks; i++) session.step(1 / 60, input);
  };
  const source = registry.get('extinguisher-01')!;
  const body = source.physics!.body!;
  body.setBodyType(rapier.RigidBodyType.Dynamic, true);
  source.mobilityState = 'dynamic';
  body.setTranslation({ x: 1.65, y: 1.65, z: 8 }, true);
  body.setLinvel({ x: 8, y: 0, z: 0 }, true);
  advance(300);
  const pane = registry.get('frame-01:glass')!;
  expect(pane.damageState).toBe('broken');
  const shard = registry.getAll().find(e => e.kind === 'glass-shard' && e.physics!.body!.isSleeping())!;
  const fragment = shard.physics!.body!;
  const pose = fragment.translation();
  const start = session.getPlayer().getState().position.z;
  advance(90, { ...IDLE_INPUT, forward: true });
  expect(session.getPlayer().getState().position.z).toBeLessThan(start - 2);
  advance(90, { ...IDLE_INPUT, backward: true });
  expect(session.getPlayer().getState().position.z).toBeCloseTo(start, 0);
  expect(registry.get(shard.id)).toBe(shard);
  expect(fragment.translation()).toEqual(pose);
  expect(shard.render!.object.parent).toBe(scene);
  expect(shard.render!.object.visible).toBe(true);
  const world = session.getWorld();
  const probe = world.createRigidBody(rapier.RigidBodyDesc.dynamic()
    .setTranslation(pose.x, pose.y + 0.3, pose.z).setLinvel(0, -2, 0));
  world.createCollider(rapier.ColliderDesc.ball(0.06).setMass(1), probe);
  advance(15);
  expect(fragment.isSleeping()).toBe(false);
  expect(fragment.translation()).not.toEqual(pose);
  session.reset();
  expect(shard.render!.object.parent).toBeNull();
  expect(session.getRegistry().get(shard.id)).toBeUndefined();
  expect(session.getMarkCount()).toBe(0);
  session.dispose();
});
