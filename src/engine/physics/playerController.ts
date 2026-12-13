import { CollisionGroup, packCollisionGroups } from './collisionGroups';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Vec3 } from '../../worlds/corridor/config';

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  crouch: boolean;
}

export interface PlayerState {
  position: Vec3;
  eyePosition: Vec3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  crouching: boolean;
  verticalVelocity: number;
}

export interface PlayerController {
  step: (dt: number, input: PlayerInputState) => void;
  applyLookDelta: (deltaX: number, deltaY: number, sensitivity?: number) => void;
  getState: () => PlayerState;
  dispose: () => void;
}

const PLAYER_RADIUS = 0.35;
const STAND_HALF_HEIGHT = 0.55; // total height = 2*0.55 + 2*0.35 = 1.80 m
const CROUCH_HALF_HEIGHT = 0.2; // total height = 2*0.20 + 2*0.35 = 1.10 m
const STAND_EYE_OFFSET = 0.7; // relative to center (0.90 + 0.70 = 1.60 m)
const CROUCH_EYE_OFFSET = 0.4; // relative to center (0.55 + 0.40 = 0.95 m)

const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.5;
const CROUCH_SPEED = 2.2;
const JUMP_SPEED = 5.0;
const GRAVITY = -9.81;
const MAX_PITCH = (85 * Math.PI) / 180;

export function createPlayerController(
  rapier: typeof RAPIER,
  world: RAPIER.World,
  spawnFeetPosition: Vec3,
): PlayerController {
  let halfHeight = STAND_HALF_HEIGHT;
  let crouching = false;
  let yaw = 0;
  let pitch = 0;
  let verticalVelocity = 0;
  let grounded = false;

  const startCenterY = spawnFeetPosition.y + halfHeight + PLAYER_RADIUS;
  const bodyDesc = rapier.RigidBodyDesc.kinematicPositionBased().setTranslation(
    spawnFeetPosition.x,
    startCenterY,
    spawnFeetPosition.z,
  );
  const body = world.createRigidBody(bodyDesc);
  const collider = world.createCollider(
    rapier.ColliderDesc.capsule(halfHeight, PLAYER_RADIUS)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PLAYER, CollisionGroup.ALL)),
    body,
  );

  const controller = world.createCharacterController(0.02);
  controller.enableAutostep(0.3, 0.2, true);
  controller.enableSnapToGround(0.2);
  controller.setApplyImpulsesToDynamicBodies(false);

  const canStandUp = (): boolean => {
    const pos = body.translation();
    const feetY = pos.y - (halfHeight + PLAYER_RADIUS);
    const standTopY = feetY + (STAND_HALF_HEIGHT * 2 + PLAYER_RADIUS * 2);
    const currentTopY = pos.y + halfHeight + PLAYER_RADIUS;
    const neededClearance = standTopY - currentTopY;
    if (neededClearance <= 0) {
      return true;
    }

    const ray = new rapier.Ray(
      { x: pos.x, y: pos.y, z: pos.z },
      { x: 0, y: 1, z: 0 },
    );
    const maxToi = halfHeight + PLAYER_RADIUS + neededClearance + 0.02;
    const hit = world.castRay(ray, maxToi, true, undefined, undefined, collider);
    return hit === null;
  };

  const setCrouchState = (nextCrouch: boolean): void => {
    if (nextCrouch === crouching) {
      return;
    }
    const pos = body.translation();
    const feetY = pos.y - (halfHeight + PLAYER_RADIUS);
    crouching = nextCrouch;
    halfHeight = crouching ? CROUCH_HALF_HEIGHT : STAND_HALF_HEIGHT;
    collider.setHalfHeight(halfHeight);
    body.setNextKinematicTranslation({
      x: pos.x,
      y: feetY + halfHeight + PLAYER_RADIUS,
      z: pos.z,
    });
  };

  return {
    step: (dt: number, input: PlayerInputState): void => {
      if (input.crouch) {
        setCrouchState(true);
      } else if (crouching && canStandUp()) {
        setCrouchState(false);
      }

      const forwardInput = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const rightInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);

      let moveX = 0;
      let moveZ = 0;
      if (forwardInput !== 0 || rightInput !== 0) {
        const sinYaw = Math.sin(yaw);
        const cosYaw = Math.cos(yaw);
        // Forward is -Z when yaw = 0
        const fx = -sinYaw;
        const fz = -cosYaw;
        const rx = cosYaw;
        const rz = -sinYaw;

        const rawX = fx * forwardInput + rx * rightInput;
        const rawZ = fz * forwardInput + rz * rightInput;
        const len = Math.hypot(rawX, rawZ);
        if (len > 0) {
          const speed = crouching
            ? CROUCH_SPEED
            : input.sprint
              ? SPRINT_SPEED
              : WALK_SPEED;
          moveX = (rawX / len) * speed;
          moveZ = (rawZ / len) * speed;
        }
      }

      if (grounded && input.jump && !crouching) {
        verticalVelocity = JUMP_SPEED;
        grounded = false;
      } else {
        verticalVelocity += GRAVITY * dt;
      }

      const desiredTranslation = {
        x: moveX * dt,
        y: verticalVelocity * dt,
        z: moveZ * dt,
      };

      controller.computeColliderMovement(collider, desiredTranslation);
      const corrected = controller.computedMovement();
      grounded = controller.computedGrounded();

      if (grounded && verticalVelocity < 0) {
        verticalVelocity = 0;
      } else if (!grounded && verticalVelocity > 0 && corrected.y < desiredTranslation.y * 0.5) {
        // Hit ceiling during jump
        verticalVelocity = 0;
      }

      const currentPos = body.translation();
      body.setNextKinematicTranslation({
        x: currentPos.x + corrected.x,
        y: currentPos.y + corrected.y,
        z: currentPos.z + corrected.z,
      });
    },

    applyLookDelta: (deltaX: number, deltaY: number, sensitivity = 0.0022): void => {
      yaw -= deltaX * sensitivity;
      pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch - deltaY * sensitivity));
    },

    getState: (): PlayerState => {
      const pos = body.translation();
      const feetY = pos.y - (halfHeight + PLAYER_RADIUS);
      const eyeOffset = crouching ? CROUCH_EYE_OFFSET : STAND_EYE_OFFSET;
      return {
        position: { x: pos.x, y: feetY, z: pos.z },
        eyePosition: { x: pos.x, y: pos.y + eyeOffset, z: pos.z },
        yaw,
        pitch,
        grounded,
        crouching,
        verticalVelocity,
      };
    },

    dispose: () => {
      world.removeCharacterController(controller);
      world.removeRigidBody(body);
    },
  };
}
