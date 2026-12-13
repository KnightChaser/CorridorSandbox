import { expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

async function setup() {
  const rapier = await initRapier();
  const session = createWorldSession(rapier, null, CORRIDOR_WORLD_DESCRIPTOR);
  const world = session.getWorld();
  world.step();
  return { rapier, session, world, grab: session.getGrab() };
}

const view = (y: number, z: number, x = 0) => ({
  eyePosition: { x, y, z }, yaw: -Math.PI / 2, pitch: 0,
});

it('selects only in reach and stops at the first blocking surface', async () => {
  const { rapier, session, world, grab } = await setup();
  const aim = view(0.32, 1.8);
  expect(grab.target(aim)?.id).toBe('bin-01');
  expect(grab.target(view(0.32, 1.8, -1))).toBeUndefined();
  world.createCollider(rapier.ColliderDesc.cuboid(0.02, 1, 1).setTranslation(1, 1, 1.8));
  world.step();
  grab.toggle(aim);
  expect(grab.heldId()).toBeUndefined();
  session.dispose();
});

it('detaches once, drops, retrieves, throws and resets the mount', async () => {
  const { session, world, grab } = await setup();
  const aim = view(1.15, -1.6);
  const entity = session.getRegistry().get('extinguisher-01')!;
  const body = entity.physics!.body!;
  grab.toggle(aim);
  expect(entity.mobilityState).toBe('held');
  expect(body.isDynamic()).toBe(true);
  expect(grab.target(view(0.32, 1.8))).toBeUndefined();
  for (let i = 0; i < 60; i++) {
    grab.step(aim, world.timestep);
    world.step();
  }
  expect(body.translation().x).toBeCloseTo(1.5, 1);
  grab.toggle(aim);
  expect(entity.mobilityState).toBe('dynamic');
  expect(body.gravityScale()).toBe(1);
  grab.toggle(aim);
  grab.release(aim);
  expect(body.linvel().x).toBeCloseTo(8);
  grab.toggle(aim);
  expect(grab.heldId()).toBe(entity.id);
  session.reset();
  expect(grab.heldId()).toBeUndefined();
  expect(session.getGrab().heldId()).toBeUndefined();
  expect(session.getRegistry().get(entity.id)?.mobilityState).toBe('mounted');
  session.dispose();
});

it('keeps a compound chair inside the wall and lets it settle after release', async () => {
  const { session, world, grab } = await setup();
  const aim = view(0.45, 7.2);
  grab.toggle(aim);
  expect(grab.heldId()).toBe('chair-01');
  const body = session.getRegistry().get('chair-01')!.physics!.body!;
  for (let i = 0; i < 180; i++) {
    grab.step(view(1.4, 7.2, 1.9), world.timestep);
    world.step();
    expect(body.worldCom().x).toBeLessThan(2.5);
  }
  expect(grab.heldId()).toBe('chair-01');
  expect(body.worldCom().y).toBeGreaterThan(1);
  grab.release();
  for (let i = 0; i < 300; i++) world.step();
  expect(body.worldCom().y).toBeLessThan(0.7);
  expect(Math.abs(body.linvel().y)).toBeLessThan(0.05);
  session.dispose();
});
