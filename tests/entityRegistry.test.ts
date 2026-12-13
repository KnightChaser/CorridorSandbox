import { describe, expect, it } from 'vitest';
import { createEntityRegistry } from '../src/engine/entities/registry';
import { createMutationQueue } from '../src/engine/physics/mutationQueue';

describe('EntityRegistry and MutationQueue', () => {
  it('enforces unique IDs, tracks collider mappings, and cascades child removal', () => {
    const registry = createEntityRegistry();
    let parentDisposed = false;
    let childDisposed = false;

    registry.register({
      id: 'parent-1',
      kind: 'prop',
      damageState: 'intact',
      mobilityState: 'dynamic',
      children: new Set(),
      render: {
        object: {} as never,
        dispose: () => {
          parentDisposed = true;
        },
      },
    });

    registry.register({
      id: 'child-1',
      kind: 'shard',
      damageState: 'broken',
      mobilityState: 'held', // broken + held is legal
      parentId: 'parent-1',
      children: new Set(),
      render: {
        object: {} as never,
        dispose: () => {
          childDisposed = true;
        },
      },
    });

    expect(() =>
      registry.register({
        id: 'parent-1',
        kind: 'duplicate',
        damageState: 'intact',
        mobilityState: 'fixed',
        children: new Set(),
      }),
    ).toThrow(/Duplicate entity ID/);

    registry.registerCollider(42, 'child-1', 'pane');
    expect(registry.getByColliderHandle(42)).toEqual({
      entityId: 'child-1',
      componentId: 'pane',
    });

    expect(registry.get('child-1')?.damageState).toBe('broken');
    expect(registry.get('child-1')?.mobilityState).toBe('held');

    registry.remove('parent-1');
    expect(parentDisposed).toBe(true);
    expect(childDisposed).toBe(true);
    expect(registry.get('child-1')).toBeUndefined();
    expect(registry.getByColliderHandle(42)).toBeUndefined();
  });

  it('flushes deferred mutations in FIFO order', () => {
    const queue = createMutationQueue();
    const order: number[] = [];

    queue.enqueue(() => order.push(1));
    queue.enqueue(() => order.push(2));
    expect(queue.size()).toBe(2);

    const flushed = queue.flush();
    expect(flushed).toBe(2);
    expect(order).toEqual([1, 2]);
    expect(queue.size()).toBe(0);
  });
});
