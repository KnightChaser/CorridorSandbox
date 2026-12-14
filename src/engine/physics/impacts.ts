import type { Samples } from '../diagnostics/samples';
import {
  createDamageSystem,
  type DamageProfile,
  type DamageTransitionHandler,
} from '../damage/damageSystem';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { EntityRegistry } from '../entities/registry';
import type { EntityRecord } from '../entities/types';
import { canonicalMaterialPair, inferDefaultMaterial, type SurfaceMaterial } from './materials';
import type { MutationQueue } from './mutationQueue';

export const IMPACT = {
  minimum: 2,
  audioMinimum: 0.45,
  panelBreak: 16,
  mark: 12,
  cooldownTicks: 8,
  history: 8,
} as const;

export interface ImpactEvent {
  readonly sourceId: string;
  readonly targetId: string;
  readonly component: string;
  readonly sourceMaterial?: SurfaceMaterial;
  readonly targetMaterial?: SurfaceMaterial;
  readonly cause?: 'physical' | 'tool';
  readonly contactId?: string;
  readonly point: RAPIER.Vector;
  readonly normal: RAPIER.Vector; // outward from the target
  readonly severity: number;
  readonly tick: number;
}

export interface CanonicalContactEvent {
  readonly contactId: string;
  readonly entityA: string;
  readonly entityB: string;
  readonly materialA: SurfaceMaterial;
  readonly materialB: SurfaceMaterial;
  readonly materialPair: string;
  readonly point: RAPIER.Vector;
  readonly severity: number;
  readonly cause: 'physical' | 'tool';
  readonly tick: number;
}

export interface ImpactDiagnostics {
  produced: number;
  suppressed: number;
  merged: number;
  canonicalContacts: number;
}

interface DamageRule {
  threshold: number;
  apply: (event: ImpactEvent) => void;
}

export function createImpacts(rapier: typeof RAPIER, world: RAPIER.World, registry: EntityRegistry,
  mutations: MutationQueue, onImpact: (event: ImpactEvent) => void,
  onCanonicalContact?: (contact: CanonicalContactEvent) => void) {
  const queue = new rapier.EventQueue(true);
  const history: ImpactEvent[] = [];
  const cooldown = new Map<string, { until: number; severity: number }>();
  const rules = new WeakMap<EntityRecord, Map<string, DamageRule>>();
  const damage = createDamageSystem();
  const diagnostics: ImpactDiagnostics = {
    produced: 0,
    suppressed: 0,
    merged: 0,
    canonicalContacts: 0,
  };
  let tick = 0;

  function bind(entity: EntityRecord, component: string, rule: DamageRule) {
    const components = rules.get(entity) ?? new Map<string, DamageRule>();
    components.set(component, rule);
    rules.set(entity, components);
  }

  function bindCumulative(
    entity: EntityRecord,
    component: string,
    profile: DamageProfile,
    onTransition?: DamageTransitionHandler,
  ) {
    damage.bind(entity, component, profile, onTransition);
  }

  function route(event: ImpactEvent, collider: RAPIER.Collider) {
    diagnostics.produced += 1;
    history.unshift(event);
    if (history.length > IMPACT.history) history.pop();
    onImpact(event);
    const target = registry.get(event.targetId);
    if (!target) return;
    const components = rules.get(target);
    const rule = components?.get(event.component);
    if (rule && event.severity >= rule.threshold) {
      mutations.enqueue(() => {
        // Another command may have removed or replaced this component.
        if (registry.get(target.id) !== target || !collider.isValid() ||
            components?.get(event.component) !== rule) return;
        components.delete(event.component);
        rule.apply(event);
      });
    }

    if (damage.getState(target, event.component) && event.severity >= damage.getMinThreshold(target, event.component)) {
      mutations.enqueue(() => {
        if (registry.get(target.id) !== target || !collider.isValid()) return;
        damage.evaluate(target, event.component, event);
      });
    }
  }

  function step(samples?: Samples) {
    tick++;
    for (const [key, entry] of cooldown) if (entry.until <= tick) cooldown.delete(key);
    const strongest = new Map<string, { event: ImpactEvent; collider: RAPIER.Collider }>();
    const canonical = new Map<string, CanonicalContactEvent>();
    const start = samples ? performance.now() : 0;
    world.step(queue);
    const routedFrom = samples ? performance.now() : 0;
    samples?.world.push(routedFrom - start);
    queue.drainContactForceEvents(contact => {
      // Rapier reports summed contact force magnitudes (N). One game point
      // approximates 1 N·s over the fixed step, not a material strength model.
      const severity = contact.totalForceMagnitude() * world.timestep;
      if (!Number.isFinite(severity) || severity < IMPACT.audioMinimum) {
        diagnostics.suppressed += 1;
        return;
      }
      const a = contact.collider1();
      const b = contact.collider2();
      const first = registry.getByColliderHandle(a);
      const second = registry.getByColliderHandle(b);
      if (!first || !second || first.entityId === second.entityId) return;
      const c1 = world.getCollider(a);
      const c2 = world.getCollider(b);
      if (!c1 || !c2) return;
      const left = registry.get(first.entityId);
      const right = registry.get(second.entityId);
      if (!left || !right || left.mobilityState === 'held' || right.mobilityState === 'held') {
        diagnostics.suppressed += 1;
        return;
      }

      const matLeft = first.surfaceMaterial ?? inferDefaultMaterial(left.kind);
      const matRight = second.surfaceMaterial ?? inferDefaultMaterial(right.kind);
      const pairKey = a < b ? `${a}:${b}` : `${b}:${a}`;
      const contactId = `${tick}:${pairKey}`;

      function collect(source: EntityRecord, target: EntityRecord, component: string,
        sourceMaterial: SurfaceMaterial, targetMaterial: SurfaceMaterial,
        from: RAPIER.Collider, to: RAPIER.Collider) {
        if (!source.physics?.body?.isDynamic()) return;
        const key = JSON.stringify([source.id, target.id, component]);
        if ((strongest.get(key)?.event.severity ?? 0) >= severity) {
          diagnostics.merged += 1;
          return;
        }
        const previous = cooldown.get(key);
        // A light tap must never mask a later threshold crossing.
        const legacyThreshold = rules.get(target)?.get(component)?.threshold ?? Infinity;
        const threshold = Math.min(legacyThreshold, damage.getMinThreshold(target, component));
        if (previous && !(previous.severity < threshold && severity >= threshold)) {
          diagnostics.suppressed += 1;
          return;
        }
        world.contactPair(to, from, (manifold, flipped) => {
          if (!manifold.numSolverContacts() || strongest.get(key)?.event.severity === severity) return;
          const point = manifold.solverContactPoint(0);
          if (!point) return;
          const n = manifold.normal();
          const sign = flipped ? -1 : 1;
          const normal = { x: sign * n.x, y: sign * n.y, z: sign * n.z };
          const event: ImpactEvent = {
            sourceId: source.id,
            targetId: target.id,
            component,
            sourceMaterial,
            targetMaterial,
            cause: 'physical',
            contactId,
            point: { x: point.x, y: point.y, z: point.z },
            normal,
            severity,
            tick,
          };
          strongest.set(key, { event, collider: to });
          if ((canonical.get(pairKey)?.severity ?? 0) < severity) {
            canonical.set(pairKey, {
              contactId,
              entityA: left!.id,
              entityB: right!.id,
              materialA: matLeft,
              materialB: matRight,
              materialPair: canonicalMaterialPair(matLeft, matRight),
              point: event.point,
              severity,
              cause: 'physical',
              tick,
            });
          }
        });
      }

      if (severity >= IMPACT.minimum) {
        collect(left, right, second.componentId ?? right.kind, matLeft, matRight, c1, c2);
        collect(right, left, first.componentId ?? left.kind, matRight, matLeft, c2, c1);
      } else if ((canonical.get(pairKey)?.severity ?? 0) < severity) {
        // Light debris/can contacts below damage threshold still produce canonical audio events.
        world.contactPair(c1, c2, (manifold) => {
          if (!manifold.numSolverContacts()) return;
          const point = manifold.solverContactPoint(0);
          if (!point) return;
          canonical.set(pairKey, {
            contactId,
            entityA: left.id,
            entityB: right.id,
            materialA: matLeft,
            materialB: matRight,
            materialPair: canonicalMaterialPair(matLeft, matRight),
            point: { x: point.x, y: point.y, z: point.z },
            severity,
            cause: 'physical',
            tick,
          });
        });
      }
    });
    for (const contact of canonical.values()) {
      diagnostics.canonicalContacts += 1;
      onCanonicalContact?.(contact);
    }
    for (const [key, { event, collider }] of strongest) {
      cooldown.set(key, { until: tick + IMPACT.cooldownTicks, severity: event.severity });
      // Solver points can sit inside a penetrated surface. Project back to
      // the target boundary so the mark remains visible after separation.
      const surface = collider.projectPoint(event.point, false);
      route(surface ? { ...event, point: surface.point } : event, collider);
    }
    if (samples) samples.contacts.push(performance.now() - routedFrom);
  }

  function toolHit(source: EntityRecord, collider: RAPIER.Collider,
    point: RAPIER.Vector, normal: RAPIER.Vector, severity: number) {
    const mapping = registry.getByColliderHandle(collider.handle);
    const target = mapping && registry.get(mapping.entityId);
    if (!mapping || !target || source === target || source.mobilityState !== 'equipped') return;
    const sourceMaterial = inferDefaultMaterial(source.kind);
    const targetMaterial = mapping.surfaceMaterial ?? inferDefaultMaterial(target.kind);
    const contactId = `${tick}:tool:${source.id}:${collider.handle}`;
    route({
      sourceId: source.id,
      targetId: target.id,
      component: mapping.componentId ?? target.kind,
      sourceMaterial,
      targetMaterial,
      cause: 'tool',
      contactId,
      point,
      normal,
      severity,
      tick,
    }, collider);
    diagnostics.canonicalContacts += 1;
    onCanonicalContact?.({
      contactId,
      entityA: source.id,
      entityB: target.id,
      materialA: sourceMaterial,
      materialB: targetMaterial,
      materialPair: canonicalMaterialPair(sourceMaterial, targetMaterial),
      point,
      severity,
      cause: 'tool',
      tick,
    });
  }

  return {
    debugImpact: import.meta.env.DEV ? route : undefined,
    bind,
    bindCumulative,
    getDamageState: damage.getState,
    getDiagnostics: (): Readonly<ImpactDiagnostics> => ({ ...diagnostics }),
    step,
    toolHit,
    history: (): readonly ImpactEvent[] => history,
    dispose: () => queue.free(),
  };
}
