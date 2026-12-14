import { Scene } from 'three';
import { createImpactMarks } from '../src/engine/rendering/impactMarks';
import { expect, it } from 'vitest';
import { initRapier } from '../src/engine/physics/rapier';
import { IMPACT } from '../src/engine/physics/impacts';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const idle = { forward: false, backward: false, left: false, right: false,
  jump: false, crouch: false, sprint: false };
const aim = { eyePosition: { x: 1.7, y: 1.45, z: -8 }, yaw: Math.PI / 2, pitch: 0 };

async function setup(kind: 'chair' | 'extinguisher', z = -8) {
  const rapier = await initRapier();
  const session = createWorldSession(rapier, null, {
    ...CORRIDOR_WORLD_DESCRIPTOR,
    props: [
      { id: 'panel-01', kind: 'test-panel', position: { x: -2.38, y: 1.45, z: -8.0 } },
      { id: 'source', kind, position: { x: 0.2, y: kind === 'chair' ? 1 : 1.45, z } },
    ],
  });
  const registry = session.getRegistry();
  const panel = registry.get('panel-01')!;
  const face = panel.physics!.colliders.find(c => registry.getByColliderHandle(c.handle)?.componentId === 'face')!;
  const body = registry.get('source')!.physics!.body!;
  const advance = (steps: number) => {
    for (let i = 0; i < steps; i++) session.step(1 / 60, idle);
  };
  advance(1);
  const view = { ...aim, eyePosition: { ...aim.eyePosition, z } };
  session.getGrab().toggle(view);
  expect(session.getGrab().heldId()).toBe('source');
  session.getGrab().release(view);
  return { session, registry, panel, body, face, advance };
}

it.each(['chair', 'extinguisher'] as const)('breaks the face once with a thrown %s and resets', async kind => {
  const { session, registry, panel, face, advance } = await setup(kind);
  const handle = face.handle;
  advance(30);
  const hits = session.getImpacts().filter(hit => hit.targetId === panel.id && hit.component === 'face');
  expect(hits).toHaveLength(1);
  expect(hits[0]).toMatchObject({ sourceId: 'source', component: 'face' });
  expect(hits[0].severity).toBeGreaterThanOrEqual(IMPACT.panelBreak);
  expect(hits[0].point.x).toBeCloseTo(-2.34, 1);
  expect(hits[0].normal.x).toBeCloseTo(1);
  expect(panel.damageState).toBe('broken');
  expect(face.isValid()).toBe(false);
  expect(registry.getByColliderHandle(handle)).toBeUndefined();
  expect(panel.physics!.colliders).toHaveLength(4);
  advance(180);
  expect(panel.physics!.colliders).toHaveLength(4);
  const history = [...session.getImpacts()];
  advance(120);
  expect(session.getImpacts()).toEqual(history);
  session.reset();
  expect(session.getImpacts()).toHaveLength(0);
  expect(session.getRegistry().get(panel.id)?.damageState).toBe('intact');
  expect(session.getRegistry().get(panel.id)?.physics?.colliders).toHaveLength(5);
  session.dispose();
});

it('logs a light bump without breaking the face', async () => {
  const { session, panel, body, face, advance } = await setup('extinguisher');
  body.setTranslation({ x: -2.18, y: 1.45, z: -8 }, true);
  body.setLinvel({ x: -1, y: 0, z: 0 }, true);
  advance(12);
  const hits = session.getImpacts().filter(hit => hit.targetId === panel.id);
  expect(hits).toHaveLength(1);
  expect(hits[0].severity).toBeLessThan(IMPACT.panelBreak);
  expect(panel.damageState).toBe('intact');
  expect(face.isValid()).toBe(true);
  session.dispose();
});

it('keeps the frame independent of face damage', async () => {
  const { session, panel, advance } = await setup('extinguisher', -7);
  advance(30);
  expect(session.getImpacts().some(hit => hit.component === 'frame')).toBe(true);
  expect(panel.damageState).toBe('intact');
  session.dispose();
});

it('skips invalidated queued commands', async () => {
  const { session, registry, panel, face, advance } = await setup('chair');
  const queue = session.getMutationQueue();
  // This command runs before any break queued by the same physics tick.
  for (let i = 0; i < 30 && face.isValid(); i++) {
    queue.enqueue(() => {
      if (!session.getImpacts().some(hit => hit.targetId === panel.id)) return;
      expect(face.isValid()).toBe(true);
      expect(panel.damageState).toBe('intact');
      registry.remove(panel.id, session.getWorld());
    });
    advance(1);
  }
  expect(face.isValid()).toBe(false);
  expect(panel.damageState).toBe('intact');
  expect(queue.size()).toBe(0);
  session.dispose();
});

it('ignores an unmapped collider even during a hard hit', async () => {
  const { session, registry, panel, face, advance } = await setup('extinguisher');
  registry.unregisterCollider(face.handle);
  advance(30);
  expect(session.getImpacts().some(hit => hit.targetId === panel.id)).toBe(false);
  expect(panel.damageState).toBe('intact');
  session.dispose();
});

it('retains old shell marks across instance batches until teardown', () => {
  const scene = new Scene();
  const marks = createImpactMarks(scene);
  const hit = { sourceId: 'source', targetId: 'wall', component: 'shell',
    point: { x: 0, y: 1, z: 0 }, normal: { x: 1, y: 0, z: 0 }, severity: IMPACT.mark, tick: 1 };
  marks.add({ ...hit, severity: IMPACT.mark - 1 });
  expect(scene.children).toHaveLength(0);
  for (let i = 0; i < 129; i++) marks.add(hit);
  expect(scene.children).toHaveLength(2);
  expect(scene.children[0]).toMatchObject({ count: 128 });
  expect(marks.count()).toBe(129);
  marks.dispose();
  expect(marks.count()).toBe(0);
  expect(scene.children).toHaveLength(0);
});
