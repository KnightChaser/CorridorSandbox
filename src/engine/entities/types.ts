import type RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';

export type EntityDamageState = 'intact' | 'damaged' | 'broken';
export type EntityMobilityState = 'fixed' | 'dynamic' | 'mounted' | 'held' | 'equipped';

export interface EntityRenderComponent {
  object: THREE.Object3D;
  dispose: () => void;
}

export interface EntityPhysicsComponent {
  body?: RAPIER.RigidBody;
  colliders: RAPIER.Collider[];
}

export interface EntityPersistenceMetadata {
  transient: boolean;
}

export interface EntityRecord {
  readonly id: string;
  readonly kind: string;
  damageState: EntityDamageState;
  mobilityState: EntityMobilityState;
  tool?: 'bat' | 'handgun';
  door?: { angle: number; opening: boolean; toggle: () => void };
  parentId?: string;
  readonly children: Set<string>;
  render?: EntityRenderComponent;
  physics?: EntityPhysicsComponent;
  persistence?: EntityPersistenceMetadata;
}

export interface ColliderMapping {
  readonly entityId: string;
  readonly componentId?: string;
}

export interface RegistryStats {
  entityCount: number;
  fixedBodyCount: number;
  dynamicBodyCount: number;
  sleepingBodyCount: number;
  colliderCount: number;
}
