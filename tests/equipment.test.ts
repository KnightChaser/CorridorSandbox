import { expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const idle = { forward: false, backward: false, left: false, right: false,
  jump: false, crouch: false, sprint: false };
const left = (x: number, y: number, z: number) => ({
  eyePosition: { x, y, z }, yaw: Math.PI / 2, pitch: 0,
});

async function setup() {
  const rapier = await initRapier();
  const scene = new THREE.Scene();
  const session = createWorldSession(rapier, scene, CORRIDOR_WORLD_DESCRIPTOR);
  const advance = (n: number) => {
    for (let i = 0; i < n; i++) session.step(1 / 60, idle);
  };
  advance(3);
  return { session, scene, advance, grab: session.getGrab(), registry: session.getRegistry(), rapier };
}

it.each(['bat', 'handgun'])('keeps one %s across equip, pause, blocked drop, retrieval and reset', async kind => {
  const { session, scene, advance, grab, registry } = await setup();
  const id = kind + '-01';
  const item = registry.get(id)!;
  const body = item.physics!.body!;
  const p = body.translation();
  const aim = left(0, p.y, p.z);
  const count = registry.getAll().length;
  grab.toggle(aim);
  expect(grab.heldId()).toBeUndefined();
  grab.equip(aim);
  advance(2);
  expect(grab.equippedId()).toBe(id);
  expect(body.isEnabled()).toBe(false);
  expect(scene.getObjectByName(id)).toBeUndefined();
  expect(grab.overlay()?.getObjectByName(id) === item.render?.object).toBe(true);
  grab.toggle({ ...left(0, 0.3, 1.8), yaw: -Math.PI / 2 });
  expect(grab.heldId()).toBeUndefined();
  grab.pause(true);
  grab.equip(aim);
  grab.use(left(-1.5, 1.65, 0));
  expect(session.getImpacts()).toHaveLength(0);
  grab.pause(false);
  grab.equip(left(-2, 1.5, 0));
  expect(grab.dropBlocked()).toBe(true);
  expect(grab.equippedId()).toBe(id);
  const clear = left(0, 1.6, 2.5);
  grab.equip(clear);
  advance(90);
  expect(body.isEnabled()).toBe(true);
  expect(body.isDynamic()).toBe(true);
  expect(grab.equippedId()).toBeUndefined();
  expect(scene.getObjectByName(id) === item.render?.object).toBe(true);
  const rest = body.translation();
  expect(rest.y).toBeGreaterThan(0);
  grab.equip(left(rest.x + 1, rest.y, rest.z));
  expect(grab.equippedId()).toBe(id);
  expect(registry.getAll()).toHaveLength(count);
  session.reset();
  expect(grab.equippedId()).toBeUndefined();
  expect(session.getRegistry().get(id)!.physics!.body!.translation()).toEqual(p);
  expect(session.getRegistry().getAll()).toHaveLength(count);
  session.dispose();
});

it.each(['bat', 'handgun'])('routes %s use through first-hit impact and deferred glass damage', async kind => {
  const { session, advance, grab, registry, rapier } = await setup();
  const tool = registry.get(kind + '-01')!;
  const p = tool.physics!.body!.translation();
  const view = left(-1.3, 1.65, 0);
  const player = session.getPlayer();
  const initial = player.getState();
  const camera = vi.spyOn(player, 'getState').mockReturnValue({ ...initial, ...view });
  grab.use(view);
  expect(session.getImpacts()).toHaveLength(0);
  const world = session.getWorld();
  const blocker = world.createCollider(rapier.ColliderDesc.cuboid(0.05, 0.5, 0.5).setTranslation(-1.8, 1.65, 0));
  advance(1);
  grab.equip(left(0, p.y, p.z));
  grab.use(view);
  advance(42);
  expect(session.getGlassEvents()).toHaveLength(0);
  world.removeCollider(blocker, true);
  advance(1);
  camera.mockReturnValue({ ...initial, ...left(0, 1.65, 0) });
  grab.use(left(0, 1.65, 0));
  if (kind === 'bat') {
    expect(session.getGlassEvents()).toHaveLength(0);
    advance(42);
    expect(session.getGlassEvents()).toHaveLength(0);
    grab.use(left(0, 1.65, 0));
    camera.mockReturnValue({ ...initial, ...view });
    advance(14);
    expect(session.getGlassEvents()).toHaveLength(0);
    grab.use(view);
    advance(2);
  } else {
    expect(session.getMutationQueue().size()).toBe(1);
    grab.use(view);
    expect(session.getMutationQueue().size()).toBe(1);
    advance(1);
  }
  expect(session.getImpacts()[0]).toMatchObject({ sourceId: tool.id, targetId: 'window-02:pane' });
  expect(session.getGlassEvents()).toHaveLength(1);
  expect(registry.get('window-02:pane')!.damageState).toBe('broken');
  session.dispose();
});

it('blocks pickup through a solid collider and while carrying an ordinary prop', async () => {
  const { session, advance, grab, rapier } = await setup();
  const view = left(0, 1.36, 9.79);
  const world = session.getWorld();
  const wall = world.createCollider(rapier.ColliderDesc.cuboid(0.1, 1, 1).setTranslation(-1, 1.36, 9.79));
  advance(1);
  grab.equip(view);
  expect(grab.equippedId()).toBeUndefined();
  world.removeCollider(wall, true);
  advance(1);
  grab.toggle({ ...left(0, 0.32, 1.8), yaw: -Math.PI / 2 });
  grab.equip(view);
  expect(grab.heldId()).toBe('bin-01');
  expect(grab.equippedId()).toBeUndefined();
  session.dispose();
});

it('allows repeat use after cooldown without spawning extra bodies', async () => {
  const { session, grab, advance, registry } = await setup();
  grab.equip(left(0, 1.145, 9.11));
  const before = registry.getStats();
  const wall = left(0, 1.65, -8);
  for (let i = 0; i < 3; i++) {
    grab.use(wall);
    grab.use(wall);
    advance(20);
  }
  expect(session.getImpacts().filter(hit => hit.sourceId === 'handgun-01')).toHaveLength(3);
  expect(registry.getStats().colliderCount).toBe(before.colliderCount);
  expect(registry.getStats().entityCount).toBe(before.entityCount);
  session.dispose();
});

it('projects the long bat across the upper arc in landscape views', async () => {
  const { grab, registry, session, advance } = await setup();
  const obj = registry.get('bat-01')!.render!.object;
  grab.equip(left(0, 1.5, 9.79));
  for (const aspect of [1.5, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(70, aspect, 0.01, 3);
    grab.overlay()!.userData.aspect = aspect;
    grab.use(left(0, 1.5, 9.79));
    const points: THREE.Vector3[] = [];
    for (let i = 1; i <= 40; i++) {
      advance(1);
      if (i >= 6 && i <= 24) {
        points.push(obj.localToWorld(new THREE.Vector3(0, 0.55, 0)).project(camera));
      }
    }
    expect(points[0].x).toBeGreaterThan(0.9);
    expect(points[9].x).toBeCloseTo(0, 1);
    expect(points[9].y).toBeGreaterThan(0.35);
    expect(points[18].x).toBeLessThan(-0.9);
    expect(points.every((p, i) => p.y > -0.03 && (!i || p.x < points[i - 1].x))).toBe(true);
  }
  session.dispose();
});

it('cancels bat contact if paused or dropped during wind-up', async () => {
  const { grab, advance, session } = await setup();
  const view = left(-1.3, 1.65, 0);
  const player = session.getPlayer();
  vi.spyOn(player, 'getState').mockReturnValue({ ...player.getState(), ...view });
  grab.equip(left(0, 1.5, 9.79));
  grab.use(view);
  advance(4);
  grab.pause(true);
  grab.pause(false);
  advance(40);
  grab.use(view);
  advance(3);
  grab.equip(left(0, 1.6, 2.5));
  advance(20);
  expect(grab.equippedId()).toBeUndefined();
  expect(session.getGlassEvents()).toHaveLength(0);
  session.dispose();
});
