import { expect, it, vi } from 'vitest';
import { createSoundRouter, hasRoom } from '../src/engine/audio/routing';

it('filters quiet and mirrored contacts and scales material impacts', () => {
  const play = vi.fn();
  const router = createSoundRouter(play, id => id === 'a' ? 'chair' : 'door');
  const point = { x: 1, y: 2, z: 3 };
  const hit = { point, normal: point, component: '', tick: 1, sourceId: 'a', targetId: 'b' };
  router.impact({ ...hit, severity: 2 });
  router.impact({ ...hit, severity: 6 });
  const reverse = { ...hit, sourceId: 'b', targetId: 'a', severity: 12 };
  router.impact(reverse);
  router.impact({ ...reverse, tick: 16 });
  expect(play.mock.calls).toEqual([['wood', point, 0.25], ['tap', point, 0.5]]);
});

it('reserves action voices and caps all one-shots', () => {
  expect(hasRoom(7, 'tin')).toBe(true);
  expect(hasRoom(8, 'tin')).toBe(false);
  expect(hasRoom(11, 'glass')).toBe(true);
  expect(hasRoom(12, 'glass')).toBe(false);
});

it('counts grounded travel only', () => {
  const play = vi.fn();
  const router = createSoundRouter(play, () => undefined);
  const move = (x: number, grounded = true) =>
    router.walk({ position: { x, y: 0, z: 0 }, grounded, crouching: false });
  move(0);
  move(0);
  move(2, false);
  move(4);
  expect(play).not.toHaveBeenCalled();
  move(5);
  expect(play).toHaveBeenCalledOnce();
});
