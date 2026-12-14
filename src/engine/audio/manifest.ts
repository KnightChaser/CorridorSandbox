import type { SurfaceMaterial } from '../physics/materials';
import type { Cue } from './routing';

export type AudioBus = 'ambience' | 'impacts' | 'actions' | 'footsteps';
export type AudioPriority = 'low' | 'normal' | 'high' | 'critical';

export interface CueSpec {
  readonly bus: AudioBus;
  readonly priority: AudioPriority;
  readonly pitchRange: readonly [number, number];
  readonly spatial: boolean;
}

export const AUDIO_MANIFEST: Record<Cue, CueSpec> = {
  glass: { bus: 'impacts', priority: 'critical', pitchRange: [0.92, 1.08], spatial: true },
  failure: { bus: 'actions', priority: 'critical', pitchRange: [0.95, 1.05], spatial: true },
  pickup: { bus: 'actions', priority: 'high', pitchRange: [0.96, 1.04], spatial: true },
  spill: { bus: 'impacts', priority: 'high', pitchRange: [0.94, 1.06], spatial: true },
  open: { bus: 'actions', priority: 'high', pitchRange: [0.97, 1.03], spatial: true },
  close: { bus: 'actions', priority: 'high', pitchRange: [0.97, 1.03], spatial: true },
  swing: { bus: 'actions', priority: 'high', pitchRange: [0.95, 1.08], spatial: false },
  pop: { bus: 'actions', priority: 'high', pitchRange: [0.94, 1.06], spatial: false },
  click: { bus: 'actions', priority: 'high', pitchRange: [0.98, 1.02], spatial: false },
  step: { bus: 'footsteps', priority: 'normal', pitchRange: [0.93, 1.07], spatial: true },
  metal: { bus: 'impacts', priority: 'low', pitchRange: [0.92, 1.08], spatial: true },
  heavyMetal: { bus: 'impacts', priority: 'high', pitchRange: [0.65, 0.78], spatial: true },
  tin: { bus: 'impacts', priority: 'low', pitchRange: [0.94, 1.12], spatial: true },
  wood: { bus: 'impacts', priority: 'low', pitchRange: [0.93, 1.07], spatial: true },
  thud: { bus: 'impacts', priority: 'low', pitchRange: [0.9, 1.05], spatial: true },
  tap: { bus: 'impacts', priority: 'low', pitchRange: [0.94, 1.1], spatial: true },
};

export function canAllocateVoice(
  activeCount: number,
  priority: AudioPriority,
  maxVoices = 24,
  reservedHighSlots = 8,
): boolean {
  if (activeCount >= maxVoices) return false;
  if (priority === 'critical' || priority === 'high') return true;
  return activeCount < maxVoices - reservedHighSlots;
}

export function resolveMaterialPairCue(
  materialA: SurfaceMaterial,
  materialB: SurfaceMaterial,
  severity: number,
): Cue {
  if (materialA === 'glass' || materialB === 'glass') {
    return severity >= 10 ? 'glass' : 'tap';
  }
  if (materialA === 'aluminum' || materialB === 'aluminum') return 'tin';
  if (materialA === 'steel' || materialB === 'steel') return 'metal';
  if (materialA === 'wood' || materialB === 'wood') return 'wood';
  if (materialA === 'paper' || materialB === 'paper') return 'spill';
  return severity >= 8 ? 'thud' : 'tap';
}
