import type { CanonicalContactEvent, ImpactEvent } from '../physics/impacts';
import type { PlayerState } from '../physics/playerController';
import { resolveMaterialPairCue } from './manifest';

export const clips = {
  'step': [
    'footstep_concrete_000',
    'footstep_concrete_001',
    'footstep_concrete_002'
  ],
  'metal': [
    'impactMetal_medium_000',
    'impactMetal_medium_001'
  ],
  'wood': [
    'impactWood_medium_000',
    'impactWood_medium_001'
  ],
  'glass': [
    'impactGlass_heavy_000',
    'impactGlass_heavy_001'
  ],
  'tin': [
    'impactTin_medium_000',
    'impactTin_medium_001'
  ],
  'thud': [
    'impactSoft_heavy_000',
    'impactSoft_heavy_001'
  ],
  'tap': [
    'impactGeneric_light_000',
    'impactGeneric_light_001'
  ],
  'pickup': [
    'beltHandle1'
  ],
  'spill': [
    'cloth1'
  ],
  'open': [
    'doorOpen_1'
  ],
  'close': [
    'doorClose_1'
  ]
} as const;

export type Cue = keyof typeof clips | 'swing' | 'pop' | 'failure' | 'click' | 'heavyMetal';
type Point = { x: number; y: number; z: number };
export type Play = (cue: Cue, point?: Point, level?: number) => void;

// Keep four of twelve one-shot slots available for actions during debris bursts.
export function hasRoom(count: number, cue: Cue) {
  return count < (['metal', 'tin', 'wood', 'thud', 'tap'].includes(cue) ? 8 : 12);
}

function material(kind?: string): Cue | undefined {
  switch (kind) {
    case 'vending-item': return 'tin';
    case 'chair': case 'trash-bin': return 'tap';
    case 'door': case 'picture-frame': case 'bat': return 'wood';
    case 'extinguisher': case 'vending-housing': case 'handgun': return 'metal';
  }
}

export function createSoundRouter(play: Play, kind: (id: string) => string | undefined) {
  const recent = new Map<string, number>();
  let previous: Point | undefined;
  let distance = 0;
  return {
    impact(event: ImpactEvent) {
      const { sourceId, targetId, tick, severity, point } = event;
      if (severity < 3) return;
      for (const [pair, until] of recent) if (until <= tick) recent.delete(pair);
      const pair = [sourceId, targetId].sort().join('|');
      if (recent.has(pair)) return;
      recent.set(pair, tick + 14);
      play(material(kind(targetId)) ?? material(kind(sourceId)) ?? 'thud', point,
        Math.min(0.8, severity / 24));
    },
    canonicalContact(contact: CanonicalContactEvent) {
      const { entityA, entityB, materialA, materialB, tick, severity, point } = contact;
      const isLightDebris =
        materialA === 'aluminum' ||
        materialB === 'aluminum' ||
        materialA === 'glass' ||
        materialB === 'glass';
      const minSeverity = isLightDebris ? 0.45 : 2.5;
      if (severity < minSeverity) return;
      for (const [pair, until] of recent) if (until <= tick) recent.delete(pair);
      const pair = [entityA, entityB].sort().join('|');
      if (recent.has(pair)) return;
      recent.set(pair, tick + (isLightDebris ? 5 : 14));
      let cue = resolveMaterialPairCue(materialA, materialB, severity);
      if (
        cue === 'metal' &&
        (kind(entityA) === 'vending-housing' || kind(entityB) === 'vending-housing')
      ) {
        cue = 'heavyMetal';
      }
      const level = isLightDebris
        ? Math.min(0.95, Math.max(0.28, severity / 10))
        : Math.min(0.9, Math.max(0.35, severity / 20));
      play(cue, point, level);
    },
    walk({ position, grounded, crouching }: Pick<PlayerState, 'position' | 'grounded' | 'crouching'>) {
      if (previous && grounded) {
        distance += Math.hypot(position.x - previous.x, position.z - previous.z);
        const stride = crouching ? 0.65 : 0.92;
        if (distance >= stride) {
          play('step', position, crouching ? 0.22 : 0.46);
          distance %= stride;
        }
      } else distance = 0;
      previous = grounded ? { ...position } : undefined;
    },
  };
}
