import type RAPIER from '@dimforge/rapier3d-compat';
import type {
  ColliderMapping,
  EntityRecord,
  RegistryStats,
} from './types';

export type ColliderMetadataInput = string | Omit<ColliderMapping, 'entityId'>;

export interface EntityRegistry {
  register: (entity: EntityRecord) => EntityRecord;
  get: (id: string) => EntityRecord | undefined;
  getAll: () => EntityRecord[];
  registerCollider: (handle: number, entityId: string, metadata?: ColliderMetadataInput) => void;
  attachCollider: (
    entityId: string,
    collider: RAPIER.Collider,
    metadata?: Omit<ColliderMapping, 'entityId'>,
  ) => void;
  unregisterCollider: (handle: number) => void;
  getByColliderHandle: (handle: number) => ColliderMapping | undefined;
  remove: (id: string, world?: RAPIER.World) => boolean;
  clear: (world?: RAPIER.World) => void;
  getStats: () => RegistryStats;
}

export function createEntityRegistry(): EntityRegistry {
  const entities = new Map<string, EntityRecord>();
  const colliderToEntity = new Map<number, ColliderMapping>();

  const remove = (id: string, world?: RAPIER.World): boolean => {
    const entity = entities.get(id);
    if (!entity) {
      return false;
    }

    // Cascade remove owned children first
    for (const childId of Array.from(entity.children)) {
      remove(childId, world);
    }

    if (entity.parentId) {
      const parent = entities.get(entity.parentId);
      parent?.children.delete(id);
    }

    if (entity.physics) {
      for (const collider of entity.physics.colliders) {
        colliderToEntity.delete(collider.handle);
        if (world && world.getCollider(collider.handle)) {
          world.removeCollider(collider, false);
        }
      }
      if (entity.physics.body && world && world.getRigidBody(entity.physics.body.handle)) {
        world.removeRigidBody(entity.physics.body);
      }
    }

    for (const [handle, mapping] of colliderToEntity.entries()) {
      if (mapping.entityId === id) {
        colliderToEntity.delete(handle);
      }
    }

    entity.render?.dispose();
    entities.delete(id);
    return true;
  };

  return {
    register: (entity: EntityRecord): EntityRecord => {
      if (entities.has(entity.id)) {
        throw new Error(`Duplicate entity ID: "${entity.id}"`);
      }
      entities.set(entity.id, entity);
      if (entity.parentId) {
        const parent = entities.get(entity.parentId);
        parent?.children.add(entity.id);
      }
      if (entity.physics) {
        for (const collider of entity.physics.colliders) {
          colliderToEntity.set(collider.handle, { entityId: entity.id });
        }
      }
      return entity;
    },

    get: (id: string) => entities.get(id),

    getAll: () => Array.from(entities.values()),

    registerCollider: (handle: number, entityId: string, metadata?: ColliderMetadataInput) => {
      if (typeof metadata === 'string') {
        colliderToEntity.set(handle, { entityId, componentId: metadata });
      } else {
        colliderToEntity.set(handle, { entityId, ...metadata });
      }
    },

    attachCollider: (
      entityId: string,
      collider: RAPIER.Collider,
      metadata?: Omit<ColliderMapping, 'entityId'>,
    ) => {
      const entity = entities.get(entityId);
      if (!entity) {
        throw new Error(`Cannot attach collider to unknown entity: "${entityId}"`);
      }
      if (!entity.physics) {
        entity.physics = { colliders: [collider] };
      } else if (!entity.physics.colliders.includes(collider)) {
        entity.physics.colliders.push(collider);
      }
      colliderToEntity.set(collider.handle, { entityId, ...metadata });
    },

    unregisterCollider: (handle: number) => {
      colliderToEntity.delete(handle);
    },

    getByColliderHandle: (handle: number) => colliderToEntity.get(handle),

    remove,

    clear: (world?: RAPIER.World) => {
      for (const id of Array.from(entities.keys())) {
        remove(id, world);
      }
      colliderToEntity.clear();
    },

    getStats: (): RegistryStats => {
      let fixedBodyCount = 0;
      let dynamicBodyCount = 0;
      let sleepingBodyCount = 0;
      let colliderCount = 0;

      for (const entity of entities.values()) {
        if (!entity.physics) {
          continue;
        }
        colliderCount += entity.physics.colliders.length;
        const body = entity.physics.body;
        if (body) {
          if (body.isFixed()) {
            fixedBodyCount += 1;
          } else if (body.isDynamic()) {
            dynamicBodyCount += 1;
            if (body.isSleeping()) {
              sleepingBodyCount += 1;
            }
          }
        }
      }

      return {
        entityCount: entities.size,
        fixedBodyCount,
        dynamicBodyCount,
        sleepingBodyCount,
        colliderCount,
      };
    },
  };
}
