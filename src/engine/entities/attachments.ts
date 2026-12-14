import * as THREE from 'three';
import type { EntityRegistry } from './registry';
import type { EntityRecord } from './types';

export interface Pose3D {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
}

export function worldToLocalPose(parent: Pose3D, child: Pose3D): Pose3D {
  const parentPos = new THREE.Vector3(parent.position.x, parent.position.y, parent.position.z);
  const parentQuat = new THREE.Quaternion(
    parent.rotation.x,
    parent.rotation.y,
    parent.rotation.z,
    parent.rotation.w,
  );
  const childPos = new THREE.Vector3(child.position.x, child.position.y, child.position.z);
  const childQuat = new THREE.Quaternion(
    child.rotation.x,
    child.rotation.y,
    child.rotation.z,
    child.rotation.w,
  );

  const invParentQuat = parentQuat.clone().invert();
  const localPos = childPos.sub(parentPos).applyQuaternion(invParentQuat);
  const localQuat = invParentQuat.multiply(childQuat);

  return {
    position: { x: localPos.x, y: localPos.y, z: localPos.z },
    rotation: { x: localQuat.x, y: localQuat.y, z: localQuat.z, w: localQuat.w },
  };
}

export function localToWorldPose(parent: Pose3D, local: Pose3D): Pose3D {
  const parentPos = new THREE.Vector3(parent.position.x, parent.position.y, parent.position.z);
  const parentQuat = new THREE.Quaternion(
    parent.rotation.x,
    parent.rotation.y,
    parent.rotation.z,
    parent.rotation.w,
  );
  const localPos = new THREE.Vector3(local.position.x, local.position.y, local.position.z);
  const localQuat = new THREE.Quaternion(
    local.rotation.x,
    local.rotation.y,
    local.rotation.z,
    local.rotation.w,
  );

  const worldPos = localPos.applyQuaternion(parentQuat).add(parentPos);
  const worldQuat = parentQuat.multiply(localQuat);

  return {
    position: { x: worldPos.x, y: worldPos.y, z: worldPos.z },
    rotation: { x: worldQuat.x, y: worldQuat.y, z: worldQuat.z, w: worldQuat.w },
  };
}

function getEntityWorldPose(entity: EntityRecord): Pose3D | null {
  const body = entity.physics?.body;
  if (body?.isValid()) {
    return {
      position: body.translation(),
      rotation: body.rotation(),
    };
  }
  const col = entity.physics?.colliders[0];
  if (col?.isValid()) {
    return {
      position: col.translation(),
      rotation: col.rotation(),
    };
  }
  const obj = entity.render?.object;
  if (obj) {
    return {
      position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
      rotation: { x: obj.quaternion.x, y: obj.quaternion.y, z: obj.quaternion.z, w: obj.quaternion.w },
    };
  }
  return null;
}

export function attachChild(parent: EntityRecord, child: EntityRecord): boolean {
  const parentPose = getEntityWorldPose(parent);
  const childPose = getEntityWorldPose(child);
  if (!parentPose || !childPose) {
    return false;
  }
  const local = worldToLocalPose(parentPose, childPose);
  child.attachment = {
    parentId: parent.id,
    localPosition: local.position,
    localRotation: local.rotation,
  };
  return true;
}

export function detachChild(entity: EntityRecord): void {
  entity.attachment = undefined;
}

export function syncAttachedChildren(registry: EntityRegistry): void {
  for (const entity of registry.getAll()) {
    const attachment = entity.attachment;
    if (!attachment || entity.damageState === 'broken') {
      continue;
    }
    const parent = registry.get(attachment.parentId);
    if (!parent) {
      continue;
    }
    const parentPose = getEntityWorldPose(parent);
    if (!parentPose) {
      continue;
    }
    const worldPose = localToWorldPose(parentPose, {
      position: attachment.localPosition,
      rotation: attachment.localRotation,
    });

    const body = entity.physics?.body;
    if (body?.isValid()) {
      body.setTranslation(worldPose.position, true);
      body.setRotation(worldPose.rotation, true);
    } else {
      const col = entity.physics?.colliders[0];
      if (col?.isValid()) {
        col.setTranslation(worldPose.position);
        col.setRotation(worldPose.rotation);
      }
    }

    const obj = entity.render?.object;
    if (obj) {
      obj.position.set(worldPose.position.x, worldPose.position.y, worldPose.position.z);
      obj.quaternion.set(
        worldPose.rotation.x,
        worldPose.rotation.y,
        worldPose.rotation.z,
        worldPose.rotation.w,
      );
    }
  }
}
