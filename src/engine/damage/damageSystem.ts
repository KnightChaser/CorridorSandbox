import type { EntityRecord } from '../entities/types';
import type { ImpactEvent } from '../physics/impacts';

export type DamagePhase = 'intact' | 'scuffed' | 'damaged' | 'broken';

export interface DamageProfile {
  readonly id: string;
  readonly minSeverity: number;
  readonly damagedThreshold: number;
  readonly brokenThreshold: number;
  readonly immediateBreakSeverity?: number;
}

export interface ComponentDamageState {
  readonly profileId: string;
  accumulated: number;
  phase: DamagePhase;
  hitCount: number;
  lastTick: number;
}

export interface DamageTransitionEvent {
  readonly entityId: string;
  readonly component: string;
  readonly previousPhase: DamagePhase;
  readonly phase: DamagePhase;
  readonly accumulated: number;
  readonly impact: ImpactEvent;
}

export type DamageTransitionHandler = (event: DamageTransitionEvent) => void;

interface BoundDamageEntry {
  readonly profile: DamageProfile;
  readonly state: ComponentDamageState;
  readonly onTransition?: DamageTransitionHandler;
}

function computePhase(accumulated: number, profile: DamageProfile): DamagePhase {
  if (accumulated >= profile.brokenThreshold) return 'broken';
  if (accumulated >= profile.damagedThreshold) return 'damaged';
  if (accumulated > 0) return 'scuffed';
  return 'intact';
}

export function createDamageSystem() {
  const entries = new WeakMap<EntityRecord, Map<string, BoundDamageEntry>>();

  function bind(
    entity: EntityRecord,
    component: string,
    profile: DamageProfile,
    onTransition?: DamageTransitionHandler,
  ): void {
    const map = entries.get(entity) ?? new Map<string, BoundDamageEntry>();
    map.set(component, {
      profile,
      state: {
        profileId: profile.id,
        accumulated: 0,
        phase: 'intact',
        hitCount: 0,
        lastTick: -1,
      },
      onTransition,
    });
    entries.set(entity, map);
  }

  function evaluate(entity: EntityRecord, component: string, impact: ImpactEvent): DamageTransitionEvent | undefined {
    const entry = entries.get(entity)?.get(component);
    if (!entry) return undefined;

    const { profile, state } = entry;
    if (state.phase === 'broken') return undefined;
    if (impact.severity < profile.minSeverity) return undefined;

    const previousPhase = state.phase;
    if (profile.immediateBreakSeverity !== undefined && impact.severity >= profile.immediateBreakSeverity) {
      state.accumulated = Math.max(state.accumulated, profile.brokenThreshold);
    } else {
      state.accumulated += impact.severity;
    }

    state.hitCount += 1;
    state.lastTick = impact.tick;
    const nextPhase = computePhase(state.accumulated, profile);
    state.phase = nextPhase;

    if (nextPhase === 'broken') {
      entity.damageState = 'broken';
    } else if (nextPhase === 'damaged' && entity.damageState === 'intact') {
      entity.damageState = 'damaged';
    }

    if (nextPhase !== previousPhase) {
      const transition: DamageTransitionEvent = {
        entityId: entity.id,
        component,
        previousPhase,
        phase: nextPhase,
        accumulated: state.accumulated,
        impact,
      };
      entry.onTransition?.(transition);
      return transition;
    }

    return undefined;
  }

  function getState(entity: EntityRecord, component: string): Readonly<ComponentDamageState> | undefined {
    return entries.get(entity)?.get(component)?.state;
  }

  function getMinThreshold(entity: EntityRecord, component: string): number {
    return entries.get(entity)?.get(component)?.profile.minSeverity ?? Infinity;
  }

  return {
    bind,
    evaluate,
    getState,
    getMinThreshold,
  };
}
