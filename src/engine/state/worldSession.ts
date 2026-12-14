import type { Samples } from '../diagnostics/samples';
import { createSoundRouter, type Play } from '../audio/routing';
import { spawnToolRack } from '../../entities/tools';
import { createSpecialProps } from '../../entities/specialProps';
import type { GlassBreakEvent, GlassContext } from '../destruction/glass';
import { createImpacts, type ImpactEvent } from '../physics/impacts';
import { createImpactMarks } from '../rendering/impactMarks';
import { spawnTestPanel } from '../../entities/testPanel';
import { createGrabController } from '../interaction/grab';
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { syncAttachedChildren } from '../entities/attachments';
import { createEntityRegistry, type EntityRegistry } from '../entities/registry';
import { CollisionGroup, packCollisionGroups } from '../physics/collisionGroups';
import { enableContactEvents, inferDefaultMaterial } from '../physics/materials';
import { createMutationQueue, type MutationQueue } from '../physics/mutationQueue';
import { createPlayerController, type PlayerController, type PlayerInputState } from '../physics/playerController';
import { createPhysicsWorld } from '../physics/rapier';
import { buildCorridorColliders, buildCorridorGraybox, type CorridorGrayboxHandle } from '../../worlds/corridor/buildCorridor';
import type { DynamicFixtureDescriptor, PropDescriptor, WorldDescriptor } from '../../worlds/corridor/descriptors';
import {
  spawnChair,
  spawnDoor,
  spawnExtinguisher,
  spawnPictureFrame,
  spawnTrashBin,
  spawnTv,
  spawnVendingMachine,
  spawnWallClock,
  spawnWindowAssembly,
} from '../../entities/props';
import { CORRIDOR_LIGHT_ZONES } from '../rendering/lighting';

export interface WorldSession {
  getWorld: () => RAPIER.World;
  debugImpact?: ReturnType<typeof createImpacts>['debugImpact'];
  getLighting: () => CorridorGrayboxHandle['lighting'] | undefined;
  getRegistry: () => EntityRegistry;
  getMutationQueue: () => MutationQueue;
  toggleFlashlight: () => void;
  getGlassEvents: () => readonly GlassBreakEvent[];
  getMarkCount: () => number;
  getImpacts: () => readonly ImpactEvent[];
  getGrab: () => ReturnType<typeof createGrabController>;
  getPlayer: () => PlayerController;
  step: (dt: number, input: PlayerInputState, samples?: Samples) => void;
  reset: () => void;
  dispose: () => void;
}

function spawnDynamicFixture(
  rapier: typeof RAPIER,
  world: RAPIER.World,
  scene: THREE.Scene | null,
  registry: EntityRegistry,
  fixture: DynamicFixtureDescriptor,
): void {
  const bodyDesc = rapier.RigidBodyDesc.dynamic().setTranslation(
    fixture.position.x,
    fixture.position.y,
    fixture.position.z,
  );
  const body = world.createRigidBody(bodyDesc);

  const colliderDesc =
    fixture.shape === 'box'
      ? rapier.ColliderDesc.cuboid(fixture.size.x / 2, fixture.size.y / 2, fixture.size.z / 2)
      : rapier.ColliderDesc.cylinder(fixture.height / 2, fixture.radius);

  colliderDesc
    .setMass(fixture.mass)
    .setFriction(0.6)
    .setRestitution(0.15)
    .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL));

  const collider = world.createCollider(colliderDesc, body);

  let renderComponent: { object: THREE.Object3D; dispose: () => void } | undefined;
  if (scene) {
    const geometry =
      fixture.shape === 'box'
        ? new THREE.BoxGeometry(fixture.size.x, fixture.size.y, fixture.size.z)
        : new THREE.CylinderGeometry(fixture.radius, fixture.radius, fixture.height, 20);
    const material = new THREE.MeshStandardMaterial({
      color: fixture.color,
      roughness: 0.65,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = fixture.id;
    mesh.position.set(fixture.position.x, fixture.position.y, fixture.position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    renderComponent = {
      object: mesh,
      dispose: () => {
        scene.remove(mesh);
        geometry.dispose();
        material.dispose();
      },
    };
  }

  registry.register({
    id: fixture.id,
    kind: `test-fixture-${fixture.shape}`,
    damageState: 'intact',
    mobilityState: 'dynamic',
    children: new Set(),
    render: renderComponent,
    physics: {
      body,
      colliders: [collider],
    },
    persistence: {
      transient: false,
    },
  });
}

export function createWorldSession(
  rapier: typeof RAPIER,
  scene: THREE.Scene | null,
  descriptor: WorldDescriptor,
  play: Play = () => {},
): WorldSession {
  let world: RAPIER.World;
  let registry: EntityRegistry;
  let mutationQueue: MutationQueue;
  let corridorHandle: CorridorGrayboxHandle | null = null;
  const cabinets: Array<(dt: number) => void> = [];
  let special: ReturnType<typeof createSpecialProps>;
  let flashlight: THREE.SpotLight;
  let glassEvents: GlassBreakEvent[];
  let sounds: ReturnType<typeof createSoundRouter>;
  let impacts: ReturnType<typeof createImpacts>;
  let marks: ReturnType<typeof createImpactMarks>;
  let grab: ReturnType<typeof createGrabController>;
  let player: PlayerController;

  const buildRuntime = (): void => {
    world = createPhysicsWorld(rapier, descriptor.simulation.gravity);
    world.timestep = descriptor.simulation.fixedStepSeconds;
    registry = createEntityRegistry();
    mutationQueue = createMutationQueue();
    marks = createImpactMarks(scene);
    sounds = createSoundRouter(play, id => registry.get(id)?.kind);
    impacts = createImpacts(
      rapier,
      world,
      registry,
      mutationQueue,
      (event) => {
        marks.add(event);
      },
      (contact) => {
        sounds.canonicalContact(contact);
      },
    );

    let shellColliders: RAPIER.Collider[];
    if (scene) {
      corridorHandle = buildCorridorGraybox(scene, rapier, world);
      shellColliders = corridorHandle.colliders;
    } else {
      corridorHandle = null;
      shellColliders = buildCorridorColliders(rapier, world, descriptor.segments);
    }

    const shellGroup = packCollisionGroups(CollisionGroup.WORLD, CollisionGroup.ALL);
    shellColliders.forEach((collider, index) => {
      collider.setCollisionGroups(shellGroup);
      const seg = descriptor.segments[index];
      if (seg) {
        registry.register({
          id: `corridor:${seg.id}`,
          kind: seg.kind,
          damageState: 'intact',
          mobilityState: 'fixed',
          children: new Set(),
          physics: { colliders: [collider] },
        });
      }
    });

    grab = createGrabController(rapier, world, registry, impacts, scene, play);
    player = createPlayerController(rapier, world, descriptor.corridor.spawn.position);

    for (const fixture of descriptor.fixtures) {
      spawnDynamicFixture(rapier, world, scene, registry, fixture);
    }

    glassEvents = [];
    const sessionSeed = Math.floor(Math.random() * 0xffffffff) >>> 0;
    const propCtx: GlassContext = {
      rapier,
      world,
      scene,
      registry,
      impacts,
      play,
      events: glassEvents,
      sessionSeed,
    };
    for (const prop of descriptor.props) {
      spawnPropFromDescriptor(propCtx, prop);
    }

    for (const zone of CORRIDOR_LIGHT_ZONES) {
      if (zone.id === 'light-fixture-alcove') {
        continue;
      }
      const lightCol = world.createCollider(
        rapier.ColliderDesc.cuboid(0.21, 0.063, 0.67)
          .setTranslation(zone.position.x, zone.position.y - 0.003, zone.position.z)
          .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
      );
      registry.register({
        id: zone.id,
        kind: 'light-fixture',
        damageState: 'intact',
        mobilityState: 'fixed',
        children: new Set(),
        physics: { colliders: [lightCol] },
      });
    }
    special = createSpecialProps(propCtx, corridorHandle?.lighting);
    // Include initially mounted bodies that can become dynamic on pickup,
    // and assign explicit surfaceMaterial metadata to all registered colliders.
    for (const entity of registry.getAll()) {
      if (!entity.physics) continue;
      entity.physics.colliders.forEach((collider, idx) => {
        const existing = registry.getByColliderHandle(collider.handle);
        const surfaceMaterial =
          entity.kind === 'chair' && idx === 2
            ? 'steel'
            : (existing?.surfaceMaterial ?? inferDefaultMaterial(entity.kind));
        registry.registerCollider(collider.handle, entity.id, {
          ...existing,
          surfaceMaterial,
        });
        if (entity.physics?.body) {
          const threshold = entity.kind === 'vending-item' ? 2 : 10;
          enableContactEvents(rapier, collider, threshold);
        }
      });
    }
    flashlight = new THREE.SpotLight(0xfff4dd, 32, 14, 0.43, 0.55, 2);
    flashlight.name = 'flashlight';
    flashlight.visible = false;
    scene?.add(flashlight, flashlight.target);
  };

  function spawnPropFromDescriptor(ctx: GlassContext, prop: PropDescriptor): void {
    switch (prop.kind) {
      case 'tool-rack':
        spawnToolRack(ctx, prop.id, prop.position);
        break;
      case 'test-panel':
        spawnTestPanel(ctx, prop.id, prop.position, impacts);
        break;
      case 'window':
        spawnWindowAssembly(ctx, prop.id, prop.position);
        break;
      case 'vending':
        cabinets.push(spawnVendingMachine(ctx, prop.id, prop.position));
        break;
      case 'chair':
        spawnChair(ctx, prop.id, prop.position, prop.yaw);
        break;
      case 'trash-bin':
        spawnTrashBin(ctx, prop.id, prop.position);
        break;
      case 'extinguisher':
        spawnExtinguisher(ctx, prop.id, prop.position);
        break;
      case 'picture-frame':
        spawnPictureFrame(ctx, prop.id, prop.position, prop.variant);
        break;
      case 'wall-clock':
        spawnWallClock(ctx, prop.id, prop.position);
        break;
      case 'tv':
        spawnTv(ctx, prop.id, prop.position);
        break;
      case 'door':
        spawnDoor(ctx, prop.id, prop.position);
        break;
    }
  }

  const syncRender = (): void => {
    if (!scene) {
      return;
    }
    const { eyePosition, yaw, pitch } = player.getState();
    flashlight.position.copy(eyePosition);
    flashlight.target.position.set(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).add(eyePosition);
    for (const entity of registry.getAll()) {
      const body = entity.physics?.body;
      const obj = entity.render?.object;
      if (body && obj && !body.isFixed() && entity.mobilityState !== 'equipped') {
        const t = body.translation();
        const r = body.rotation();
        obj.position.set(t.x, t.y, t.z);
        obj.quaternion.set(r.x, r.y, r.z, r.w);
      }
    }
  };

  const teardownRuntime = (): void => {
    grab.release();
    grab.dispose();
    cabinets.length = 0;
    mutationQueue.clear();
    scene?.remove(flashlight, flashlight.target);
    flashlight.dispose();
    impacts.dispose();
    marks.dispose();
    player.dispose();
    registry.clear(world);
    corridorHandle?.dispose();
    corridorHandle = null;
    world.free();
  };

  buildRuntime();

  return {
    getWorld: () => world,
    get debugImpact() { return impacts.debugImpact; },
    getLighting: () => corridorHandle?.lighting,
    getRegistry: () => registry,
    getMutationQueue: () => mutationQueue,
    getGrab: () => grab,
    toggleFlashlight: () => { flashlight.visible = !flashlight.visible; },
    getGlassEvents: () => glassEvents,
    getMarkCount: () => marks.count(),
    getImpacts: () => impacts.history(),
    getPlayer: () => player,
    step: (dt: number, input: PlayerInputState, samples?: Samples) => {
      player.step(dt, input);
      grab.step(player.getState(), dt);
      cabinets.forEach(update => update(dt));
      special.beforeStep(dt);
      impacts.step(samples);
      const mutationStart = samples ? performance.now() : 0;
      mutationQueue.flush();
      if (samples) samples.mutations.push(performance.now() - mutationStart);
      special.afterStep(dt);
      syncAttachedChildren(registry);
      sounds.walk(player.getState());
      const syncStart = samples ? performance.now() : 0;
      syncRender();
      if (samples) samples.sync.push(performance.now() - syncStart);
    },
    reset: () => {
      teardownRuntime();
      buildRuntime();
    },
    dispose: () => {
      teardownRuntime();
    },
  };
}
