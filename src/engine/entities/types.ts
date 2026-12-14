import type RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';
import type { SurfaceMaterial } from '../physics/materials';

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

export interface InteractionCapabilities {
  grabbable?: boolean;
  detachOnGrab?: boolean;
  throwable?: boolean;
  equippable?: boolean;
  interactable?: boolean;
}

export interface AttachmentMetadata {
  readonly parentId: string;
  readonly localPosition: { x: number; y: number; z: number };
  readonly localRotation: { x: number; y: number; z: number; w: number };
}

export interface EntityRecord {
  readonly id: string;
  readonly kind: string;
  damageState: EntityDamageState;
  mobilityState: EntityMobilityState;
  capabilities?: InteractionCapabilities;
  attachment?: AttachmentMetadata;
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
  readonly surfaceMaterial?: SurfaceMaterial;
  readonly damageProfileId?: string;
}

export interface RegistryStats {
  entityCount: number;
  fixedBodyCount: number;
  dynamicBodyCount: number;
  sleepingBodyCount: number;
  colliderCount: number;
}
