export type DeferredMutation = () => void;

export interface MutationQueue {
  enqueue: (fn: DeferredMutation) => void;
  flush: () => number;
  clear: () => void;
  size: () => number;
}

export function createMutationQueue(): MutationQueue {
  const queue: DeferredMutation[] = [];

  return {
    enqueue: (fn: DeferredMutation) => {
      queue.push(fn);
    },
    flush: (): number => {
      if (queue.length === 0) {
        return 0;
      }
      const batch = queue.splice(0, queue.length);
      for (const fn of batch) {
        fn();
      }
      return batch.length;
    },
    clear: () => {
      queue.length = 0;
    },
    size: () => queue.length,
  };
}
