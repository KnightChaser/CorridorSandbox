import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec3 } from '../../worlds/corridor/config';

let rapierInitPromise: Promise<typeof RAPIER> | null = null;

export async function initRapier(): Promise<typeof RAPIER> {
  if (!rapierInitPromise) {
    rapierInitPromise = RAPIER.init().then(() => RAPIER);
  }
  return rapierInitPromise;
}

export function createPhysicsWorld(
  rapier: typeof RAPIER,
  gravity: Vec3,
): RAPIER.World {
  return new rapier.World(gravity);
}
