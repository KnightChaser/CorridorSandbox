import type { Play } from '../audio/routing';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { EntityRegistry } from '../entities/registry';
import type { EntityRecord } from '../entities/types';
import { CollisionGroup, packCollisionGroups } from '../physics/collisionGroups';
import { enableContactEvents } from '../physics/materials';
import type { createImpacts, ImpactEvent } from '../physics/impacts';
import { generateFracture2D, hashSeed } from './fracture2d';

export interface GlassProfile {
  readonly id: 'window' | 'vending' | 'frame';
  readonly targetCount: number;
  readonly thickness: number;
  readonly density: number;
}

export const GLASS_PROFILES: Record<GlassProfile['id'], GlassProfile> = {
  window: { id: 'window', targetCount: 42, thickness: 0.02, density: 2.5 },
  vending: { id: 'vending', targetCount: 26, thickness: 0.018, density: 2.5 },
  frame: { id: 'frame', targetCount: 16, thickness: 0.012, density: 2.2 },
};

export interface GlassBreakEvent {
  readonly type: 'glass-break';
  readonly impact: ImpactEvent;
  readonly shardCount: number;
  readonly seed: number;
  readonly profile: GlassProfile['id'];
  readonly impactLocal: { readonly u: number; readonly v: number };
}

export interface GlassContext {
  rapier: typeof RAPIER;
  world: RAPIER.World;
  registry: EntityRegistry;
  scene: THREE.Scene | null;
  impacts: ReturnType<typeof createImpacts>;
  play?: Play;
  events: GlassBreakEvent[];
  sessionSeed?: number;
}

const BREAK_THRESHOLD = 10;

function resolveProfile(kind: string): GlassProfile {
  if (kind === 'vending-glass') return GLASS_PROFILES.vending;
  if (kind === 'frame-glass') return GLASS_PROFILES.frame;
  return GLASS_PROFILES.window;
}

function derivePaneBasis(half: RAPIER.Vector, rotation: RAPIER.Rotation) {
  const quat = new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
  let localU: THREE.Vector3;
  let localV: THREE.Vector3;
  let localN: THREE.Vector3;
  let halfU: number;
  let halfV: number;

  if (half.x <= half.y && half.x <= half.z) {
    localN = new THREE.Vector3(1, 0, 0);
    localU = new THREE.Vector3(0, 0, 1);
    localV = new THREE.Vector3(0, 1, 0);
    halfU = half.z;
    halfV = half.y;
  } else if (half.y <= half.x && half.y <= half.z) {
    localN = new THREE.Vector3(0, 1, 0);
    localU = new THREE.Vector3(1, 0, 0);
    localV = new THREE.Vector3(0, 0, 1);
    halfU = half.x;
    halfV = half.z;
  } else {
    localN = new THREE.Vector3(0, 0, 1);
    localU = new THREE.Vector3(1, 0, 0);
    localV = new THREE.Vector3(0, 1, 0);
    halfU = half.x;
    halfV = half.y;
  }

  const axisU = localU.applyQuaternion(quat).normalize();
  const axisV = localV.applyQuaternion(quat).normalize();
  const axisN = localN.applyQuaternion(quat).normalize();
  const basisMatrix = new THREE.Matrix4().makeBasis(axisU, axisV, axisN);
  const shardQuat = new THREE.Quaternion().setFromRotationMatrix(basisMatrix);

  return { axisU, axisV, axisN, halfU, halfV, shardQuat };
}

export function bindGlass(ctx: GlassContext, pane: EntityRecord, onBreak?: (impact: ImpactEvent) => void) {
  const collider = pane.physics!.colliders[0];
  ctx.registry.registerCollider(collider.handle, pane.id, 'glass');

  const breakPane = (impact: ImpactEvent) => {
    if (pane.damageState === 'broken' || !collider.isValid()) return;

    // Read current pose at break time (supports moved/rotated panes)
    const center = collider.translation();
    const rotation = collider.rotation();
    const half = collider.halfExtents()!;
    const profile = resolveProfile(pane.kind);

    ctx.registry.unregisterCollider(collider.handle);
    ctx.world.removeCollider(collider, true);
    pane.physics!.colliders.length = 0;
    if (pane.render) pane.render.object.visible = false;
    pane.damageState = 'broken';

    const basis = derivePaneBasis(half, rotation);
    const delta = new THREE.Vector3(
      impact.point.x - center.x,
      impact.point.y - center.y,
      impact.point.z - center.z,
    );
    const impactU = delta.dot(basis.axisU);
    const impactV = delta.dot(basis.axisV);
    const eventOrdinal = ctx.events.length;
    const seed = hashSeed(
      ctx.sessionSeed ?? 0x517cc1b7,
      pane.id,
      eventOrdinal,
      Math.round(impactU * 100),
      Math.round(impactV * 100),
    );

    const result = generateFracture2D({
      halfU: basis.halfU,
      halfV: basis.halfV,
      impactU,
      impactV,
      targetCount: profile.targetCount,
      seed,
    });

    const shardCount = spawnShards(ctx, pane.id, center, basis, profile, result, impact);
    onBreak?.(impact);
    ctx.play?.('glass', impact.point);
    ctx.events.push({
      type: 'glass-break',
      impact,
      shardCount,
      seed,
      profile: profile.id,
      impactLocal: result.impactLocal,
    });
  };

  ctx.impacts.bind(pane, 'glass', { threshold: BREAK_THRESHOLD, apply: breakPane });
  return breakPane;
}

function spawnShards(
  { rapier, world, registry, scene }: GlassContext,
  id: string,
  center: RAPIER.Vector,
  basis: ReturnType<typeof derivePaneBasis>,
  profile: GlassProfile,
  fractureResult: ReturnType<typeof generateFracture2D>,
  impact: ImpactEvent,
): number {
  const material = new THREE.MeshStandardMaterial({
    color: 0x9acfea,
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });

  let remaining = fractureResult.cells.length;
  const centerVec = new THREE.Vector3(center.x, center.y, center.z);
  const outNormal = new THREE.Vector3(impact.normal.x, impact.normal.y, impact.normal.z);
  if (outNormal.lengthSq() < 1e-4) outNormal.copy(basis.axisN);
  outNormal.normalize();

  let index = 0;
  for (const cell of fractureResult.cells) {
    const shape = new THREE.Shape();
    cell.vertices.forEach((v, i) => {
      if (i === 0) shape.moveTo(v.u, v.v);
      else shape.lineTo(v.u, v.v);
    });
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: profile.thickness,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, -profile.thickness / 2);
    geometry.scale(0.96, 0.96, 1);

    const worldPos = centerVec
      .clone()
      .addScaledVector(basis.axisU, cell.centroid.u)
      .addScaledVector(basis.axisV, cell.centroid.v);

    const du = cell.centroid.u - fractureResult.impactLocal.u;
    const dv = cell.centroid.v - fractureResult.impactLocal.v;
    const radial = new THREE.Vector3()
      .addScaledVector(basis.axisU, du)
      .addScaledVector(basis.axisV, dv);
    if (radial.lengthSq() > 1e-5) radial.normalize();

    const pushSpeed = 0.6 + Math.min(1.6, impact.severity * 0.04);
    const linvel = radial
      .multiplyScalar(pushSpeed * 0.65)
      .addScaledVector(outNormal, -pushSpeed * 0.5);

    const body = world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(worldPos.x, worldPos.y, worldPos.z)
        .setRotation({
          x: basis.shardQuat.x,
          y: basis.shardQuat.y,
          z: basis.shardQuat.z,
          w: basis.shardQuat.w,
        })
        .setLinvel(linvel.x, linvel.y, linvel.z)
        .setAngvel({
          x: (index % 3) - 1,
          y: ((index + 1) % 3) - 1,
          z: ((index + 2) % 3) - 1,
        })
        .setCcdEnabled(true),
    );

    const verts = new Float32Array(geometry.getAttribute('position').array);
    const hull =
      rapier.ColliderDesc.convexHull(verts) ??
      rapier.ColliderDesc.cuboid(0.03, 0.03, profile.thickness / 2);

    const mass = Math.max(0.035, cell.area * profile.thickness * profile.density);
    const collider = world.createCollider(
      hull
        .setMass(mass)
        .setFriction(0.65)
        .setCollisionGroups(
          packCollisionGroups(CollisionGroup.FRAGMENT, CollisionGroup.ALL & ~CollisionGroup.PLAYER),
        ),
      body,
    );
    enableContactEvents(rapier, collider, 20);

    const mesh = scene ? new THREE.Mesh(geometry, material) : undefined;
    if (mesh) {
      scene?.add(mesh);
    } else {
      geometry.dispose();
    }

    const shardId = `${id}:shard-${index++}`;
    registry.register({
      id: shardId,
      kind: 'glass-shard',
      parentId: id,
      children: new Set(),
      damageState: 'broken',
      mobilityState: 'dynamic',
      physics: { body, colliders: [collider] },
      render: mesh && {
        object: mesh,
        dispose: () => {
          scene?.remove(mesh);
          geometry.dispose();
          if (--remaining === 0) {
            material.dispose();
          }
        },
      },
    });
    registry.registerCollider(collider.handle, shardId, {
      componentId: 'shard',
      surfaceMaterial: 'glass',
    });
  }

  if (!scene || remaining === 0) {
    material.dispose();
  }
  return index;
}
