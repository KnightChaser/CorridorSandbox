import type { Play } from '../audio/routing';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { EntityRegistry } from '../entities/registry';
import type { EntityRecord } from '../entities/types';
import { CollisionGroup, packCollisionGroups } from '../physics/collisionGroups';
import type { createImpacts, ImpactEvent } from '../physics/impacts';

export interface GlassBreakEvent {
  readonly type: 'glass-break';
  readonly impact: ImpactEvent;
  readonly shardCount: number;
}

export interface GlassContext {
  rapier: typeof RAPIER;
  world: RAPIER.World;
  registry: EntityRegistry;
  scene: THREE.Scene | null;
  impacts: ReturnType<typeof createImpacts>;
  play?: Play;
  events: GlassBreakEvent[];
}

const BREAK_THRESHOLD = 10;

export function bindGlass(ctx: GlassContext, pane: EntityRecord, onBreak?: (impact: ImpactEvent) => void) {
  const collider = pane.physics!.colliders[0];
  const center = collider.translation();
  const half = collider.halfExtents()!;
  ctx.registry.registerCollider(collider.handle, pane.id, 'glass');
  const breakPane = (impact: ImpactEvent) => {
    if (pane.damageState === 'broken' || !collider.isValid()) return;
    ctx.registry.unregisterCollider(collider.handle);
    ctx.world.removeCollider(collider, true);
    pane.physics!.colliders.length = 0;
    if (pane.render) pane.render.object.visible = false;
    pane.damageState = 'broken';
    const shardCount = fracture(ctx, pane.id, center, half);
    onBreak?.(impact);
    ctx.play?.('glass', impact.point);
    ctx.events.push({ type: 'glass-break', impact, shardCount });
  };
  ctx.impacts.bind(pane, 'glass', { threshold: BREAK_THRESHOLD, apply: breakPane });
  return breakPane;
}

// Two matching triangular prisms per cell. The pane ID seeds the diagonal
// direction and the small initial separation velocities for repeatable resets.
function fracture({ rapier, world, registry, scene }: GlassContext, id: string,
  center: RAPIER.Vector, half: RAPIER.Vector) {
  let seed = 1;
  for (const char of id) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rows = 4;
  const columns = half.z > 1 ? 6 : 3;
  const w = half.z / columns;
  const h = half.y / rows;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -h);
  shape.lineTo(w, -h);
  shape.lineTo(-w, h);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  geometry.translate(0, 0, -0.01).rotateY(Math.PI / 2).scale(1, 0.97, 0.97);
  const vertices = new Float32Array(geometry.getAttribute('position').array);
  const material = new THREE.MeshStandardMaterial({
    color: 0x9acfea, roughness: 0.18, transparent: true, opacity: 0.64, depthWrite: false,
  });
  let remaining = rows * columns * 2;
  function disposeShared() {
    geometry.dispose();
    material.dispose();
  }
  let index = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const flip = random() < 0.5;
      for (const opposite of [false, true]) {
        const rotation = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(opposite ? Math.PI : 0, flip ? Math.PI : 0, 0));
        const body = world.createRigidBody(rapier.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y - half.y + (2 * row + 1) * h,
            center.z - half.z + (2 * column + 1) * w)
          .setRotation(rotation)
          .setLinvel((random() - 0.5) * 1.4, random() * 0.3, (random() - 0.5) * 0.4)
          .setAngvel({ x: random() - 0.5, y: random() * 4 - 2, z: random() * 4 - 2 })
          .setCcdEnabled(true));
        const hull = rapier.ColliderDesc.convexHull(vertices)!;
        const collider = world.createCollider(hull.setMass(0.06).setFriction(0.65)
          .setCollisionGroups(packCollisionGroups(CollisionGroup.FRAGMENT,
            CollisionGroup.ALL & ~CollisionGroup.PLAYER)), body);
        const mesh = scene ? new THREE.Mesh(geometry, material) : undefined;
        if (mesh) scene?.add(mesh);
        registry.register({
          id: id + ':shard-' + index++, kind: 'glass-shard', parentId: id,
          children: new Set(), damageState: 'broken', mobilityState: 'dynamic',
          physics: { body, colliders: [collider] },
          render: mesh && { object: mesh, dispose: () => {
            scene?.remove(mesh);
            if (--remaining === 0) disposeShared();
          } },
        });
      }
    }
  }
  if (!scene) disposeShared();
  return index;
}
