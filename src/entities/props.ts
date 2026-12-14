import { dressMachine } from './vendingDetails';
import type { ImpactEvent } from '../engine/physics/impacts';
import { makeScrap, scraps } from './litter';
import { bindGlass, type GlassContext } from '../engine/destruction/glass';
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { attachChild } from '../engine/entities/attachments';
import type { EntityRegistry } from '../engine/entities/registry';
import { CollisionGroup, packCollisionGroups } from '../engine/physics/collisionGroups';
import type { Vec3 } from '../worlds/corridor/config';
import {
  createClockFaceTexture,
  createFrameArtTexture,
  createTvScreenTexture,
  createVendingMarqueeTexture,
} from './canvasLabels';

export interface PropSpawnContext {
  rapier: typeof RAPIER;
  world: RAPIER.World;
  scene: THREE.Scene | null;
  registry: EntityRegistry;
}

function addMeshGroup(
  scene: THREE.Scene | null,
  group: THREE.Group,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  textures: THREE.Texture[] = [],
): { object: THREE.Object3D; dispose: () => void } | undefined {
  if (!scene) {
    return undefined;
  }
  scene.add(group);
  return {
    object: group,
    dispose: () => {
      scene.remove(group);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}

export function spawnChair(
  ctx: PropSpawnContext,
  id: string,
  position: Vec3,
  yaw = 0,
): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }),
  );

  const propGroup = packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL);
  const seatCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.24, 0.03, 0.24)
      .setTranslation(0, 0.45, 0)
      .setMass(4.0)
      .setFriction(0.65)
      .setCollisionGroups(propGroup),
    body,
  );
  const backCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.24, 0.24, 0.03)
      .setTranslation(0, 0.72, -0.21)
      .setMass(2.0)
      .setFriction(0.65)
      .setCollisionGroups(propGroup),
    body,
  );
  const baseCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.22, 0.21, 0.22)
      .setTranslation(0, 0.21, 0)
      .setMass(3.0)
      .setFriction(0.7)
      .setCollisionGroups(propGroup),
    body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  group.rotation.y = yaw;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  if (scene) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3f5e7a, roughness: 0.65, metalness: 0.08 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x565f6b, roughness: 0.4, metalness: 0.75 });
    mats.push(woodMat, metalMat);

    const seatGeo = new THREE.BoxGeometry(0.48, 0.06, 0.48);
    const backGeo = new THREE.BoxGeometry(0.48, 0.48, 0.06);
    const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8);
    geos.push(seatGeo, backGeo, legGeo);

    const seat = new THREE.Mesh(seatGeo, woodMat);
    seat.position.set(0, 0.45, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;

    const back = new THREE.Mesh(backGeo, woodMat);
    back.position.set(0, 0.72, -0.21);
    back.castShadow = true;
    back.receiveShadow = true;

    group.add(seat, back);
    for (const [lx, lz] of [
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ]) {
      const leg = new THREE.Mesh(legGeo, metalMat);
      leg.position.set(lx, 0.21, lz);
      leg.castShadow = true;
      group.add(leg);
    }
  }

  registry.register({
    id,
    kind: 'chair',
    damageState: 'intact',
    mobilityState: 'dynamic',
    capabilities: { grabbable: true, throwable: true },
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats),
    physics: { body, colliders: [seatCol, backCol, baseCol] },
  });
}

export function spawnTrashBin(ctx: PropSpawnContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.dynamic().setTranslation(position.x, position.y, position.z),
  );
  const mask = packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL);
  const bottom = rapier.ColliderDesc.cylinder(0.015, 0.18).setTranslation(0, 0.015, 0).setMass(1.1);
  const colliders = [world.createCollider(bottom.setCollisionGroups(mask).setFriction(0.7), body)];
  // Tangential plates approximate the taper and leave the mouth open.
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.046, angle, 0, 'YXZ'));
    const plate = rapier.ColliderDesc.cuboid(0.041, 0.313, 0.007)
      .setTranslation(0.19 * Math.sin(angle), 0.33, 0.19 * Math.cos(angle))
      .setRotation(rotation).setMass(0.15).setFriction(0.6).setCollisionGroups(mask);
    colliders.push(world.createCollider(plate, body));
  }

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  if (scene) {
    const binMat = new THREE.MeshStandardMaterial({ color: 0x667787, roughness: 0.55, metalness: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.45, metalness: 0.4 });
    mats.push(binMat, rimMat);

    const profile = [[0, 0], [0.17, 0], [0.181, 0.014], [0.184, 0.055], [0.21, 0.63],
      [0.21, 0.64], [0.198, 0.64], [0.17, 0.03], [0, 0.03]];
    const shell = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 48);
    geos.push(shell);
    const basket = new THREE.Mesh(shell, binMat);
    basket.castShadow = basket.receiveShadow = true;
    group.add(basket);
    for (const [radius, tube, height] of [[0.205, 0.012, 0.64], [0.18, 0.007, 0.023], [0.208, 0.003, 0.59]]) {
      const geo = new THREE.TorusGeometry(radius, tube, 10, 48);
      geos.push(geo);
      const ring = new THREE.Mesh(geo, rimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height;
      group.add(ring);
    }
    const contents = new THREE.Group();
    contents.name = 'contents';
    scraps.forEach(([x, y, z], i) => {
      const piece = makeScrap(i);
      piece.position.set(x, y + 0.03, z);
      geos.push(piece.geometry);
      mats.push(piece.material);
      contents.add(piece);
    });
    group.add(contents);
  }

  registry.register({
    id,
    kind: 'trash-bin',
    damageState: 'intact',
    mobilityState: 'dynamic',
    capabilities: { grabbable: true, throwable: true },
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats),
    physics: { body, colliders },
  });
}

export function spawnExtinguisher(ctx: PropSpawnContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(position.x, position.y, position.z),
  );
  const col = world.createCollider(
    rapier.ColliderDesc.cylinder(0.28, 0.09)
      .setMass(4)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
    body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  if (scene) {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc82829, roughness: 0.35, metalness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.5, metalness: 0.6 });
    mats.push(redMat, darkMat);

    const tankGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.5, 16);
    const nozzleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.05);
    geos.push(tankGeo, nozzleGeo);

    const tank = new THREE.Mesh(tankGeo, redMat);
    tank.castShadow = true;
    const nozzle = new THREE.Mesh(nozzleGeo, darkMat);
    nozzle.position.set(0, 0.28, 0);
    group.add(tank, nozzle);
  }

  registry.register({
    id,
    kind: 'extinguisher',
    damageState: 'intact',
    mobilityState: 'mounted',
    capabilities: { grabbable: true, detachOnGrab: true, throwable: true },
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats),
    physics: { body, colliders: [col] },
  });
}

export function spawnPictureFrame(
  ctx: PropSpawnContext,
  id: string,
  position: Vec3,
  variant: number,
): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(position.x, position.y, position.z),
  );
  const frameCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.02, 0.42, 0.34)
      .setMass(2)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
    body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  if (scene) {
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.5, metalness: 0.2 });
    const artTex = createFrameArtTexture(variant);
    const artMat = new THREE.MeshStandardMaterial({
      map: artTex ?? undefined,
      color: artTex ? 0xffffff : 0x64748b,
      roughness: 0.6,
    });
    mats.push(borderMat, artMat);
    if (artTex) texs.push(artTex);

    const borderGeo = new THREE.BoxGeometry(0.04, 0.84, 0.68);
    const artGeo = new THREE.PlaneGeometry(0.58, 0.74);
    geos.push(borderGeo, artGeo);

    const border = new THREE.Mesh(borderGeo, borderMat);
    const art = new THREE.Mesh(artGeo, artMat);
    art.rotation.y = -Math.PI / 2;
    art.position.set(-0.022, 0, 0);
    group.add(border, art);
  }

  const frame = registry.register({
    id,
    kind: 'picture-frame',
    damageState: 'intact',
    mobilityState: 'mounted',
    capabilities: { grabbable: true, throwable: true },
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats, texs),
    physics: { body, colliders: [frameCol] },
  });

  // The cover is an independent target in front of the backing.
  const cover = new THREE.Group();
  cover.position.set(position.x - 0.036, position.y, position.z);
  const glassGeo = new THREE.BoxGeometry(0.016, 0.74, 0.58);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbee6fa, transparent: true, opacity: 0.18, roughness: 0.09,
  });
  cover.add(new THREE.Mesh(glassGeo, glassMat));
  const glassCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.008, 0.37, 0.29)
      .setTranslation(position.x - 0.036, position.y, position.z)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
  );
  const glass = registry.register({
    id: `${id}:glass`,
    kind: 'frame-glass',
    render: addMeshGroup(scene, cover, [glassGeo], [glassMat]),
    damageState: 'intact',
    mobilityState: 'mounted',
    parentId: id,
    children: new Set(),
    physics: { colliders: [glassCol] },
  });
  attachChild(frame, glass);
}

export function spawnWallClock(ctx: PropSpawnContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(position.x, position.y, position.z),
  );
  const col = world.createCollider(
    rapier.ColliderDesc.cylinder(0.04, 0.24)
      .setMass(1.4)
      .setRotation({ x: 0, y: 0, z: Math.sin(Math.PI / 4), w: Math.cos(Math.PI / 4) })
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
    body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  if (scene) {
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.4, metalness: 0.6 });
    const faceTex = createClockFaceTexture();
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex ?? undefined,
      color: faceTex ? 0xffffff : 0xf1f5f9,
      roughness: 0.5,
    });
    const handMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });
    mats.push(bezelMat, faceMat, handMat);
    if (faceTex) texs.push(faceTex);

    const bezelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24);
    const faceGeo = new THREE.CircleGeometry(0.21, 24);
    const handGeo = new THREE.BoxGeometry().translate(0, 0.5, 0);
    geos.push(bezelGeo, faceGeo, handGeo);

    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.rotation.z = Math.PI / 2;

    const face = new THREE.Mesh(faceGeo, faceMat);
    face.rotation.y = -Math.PI / 2;
    face.position.set(-0.032, 0, 0);

    const red = new THREE.MeshStandardMaterial({ color: 0xcb3026 });
    mats.push(red);
    group.add(bezel, face);
    [0.102, 0.15, 0.19].forEach((length, i) => {
      const hand = new THREE.Mesh(handGeo, i === 2 ? red : handMat);
      hand.name = ['hour', 'minute', 'second'][i];
      hand.position.x = -0.037 - i * 0.005;
      hand.scale.set(0.004, length, [0.016, 0.01, 0.005][i]);
      group.add(hand);
    });
  }

  registry.register({
    id,
    kind: 'wall-clock',
    damageState: 'intact',
    mobilityState: 'mounted',
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats, texs),
    physics: { body, colliders: [col] },
  });
}

export function spawnTv(ctx: PropSpawnContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(position.x, position.y, position.z),
  );
  const col = world.createCollider(
    rapier.ColliderDesc.cuboid(0.06, 0.42, 0.72)
      .setMass(9)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
    body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  if (scene) {
    const casingMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.45, metalness: 0.4 });
    const screenTex = createTvScreenTexture();
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex ?? undefined,
      emissiveMap: screenTex ?? undefined,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    mats.push(casingMat, screenMat);
    if (screenTex) texs.push(screenTex);

    const casingGeo = new THREE.BoxGeometry(0.08, 0.84, 1.44);
    const screenGeo = new THREE.PlaneGeometry(1.32, 0.72);
    geos.push(casingGeo, screenGeo);

    const casing = new THREE.Mesh(casingGeo, casingMat);
    casing.castShadow = true;
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.rotation.y = -Math.PI / 2;
    screen.position.set(-0.042, 0, 0);
    screen.name = 'screen';
    const pulseGeo = new THREE.PlaneGeometry(0.14, 0.013);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0x47e2e8 });
    geos.push(pulseGeo);
    mats.push(pulseMat);
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    pulse.name = 'signal';
    pulse.position.set(0, -0.24, 0.002);
    screen.add(pulse);
    group.add(casing, screen);
  }

  registry.register({
    id,
    kind: 'tv',
    damageState: 'intact',
    mobilityState: 'mounted',
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats, texs),
    physics: { body, colliders: [col] },
  });
}

export function spawnDoor(ctx: PropSpawnContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const body = world.createRigidBody(rapier.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(position.x, position.y, position.z));
  const col = world.createCollider(
    rapier.ColliderDesc.cuboid(0.58, 1.11, 0.04)
      .setTranslation(0, 1.13, 0)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)), body,
  );

  const group = new THREE.Group();
  group.name = id;
  group.position.set(position.x, position.y, position.z);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  if (scene) {
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x526071, roughness: 0.6, metalness: 0.2 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.3, metalness: 0.85 });
    mats.push(doorMat, handleMat);

    const leafGeo = new THREE.BoxGeometry(1.16, 2.22, 0.07);
    const handleGeo = new THREE.BoxGeometry(0.14, 0.03, 0.008);
    geos.push(leafGeo, handleGeo);

    const leaf = new THREE.Mesh(leafGeo, doorMat);
    leaf.position.set(0, 1.13, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;

    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.set(0.45, 1.02, 0.036);
    group.add(leaf, handle);
  }

  registry.register({
    id,
    kind: 'door',
    damageState: 'intact',
    mobilityState: 'fixed',
    capabilities: { interactable: true },
    children: new Set(),
    render: addMeshGroup(scene, group, geos, mats),
    physics: { body, colliders: [col] },
  });
}

export function spawnWindowAssembly(ctx: GlassContext, id: string, position: Vec3): void {
  const { rapier, world, scene, registry } = ctx;
  const frameGroups = packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL);
  const frameGroup = new THREE.Group();
  frameGroup.name = `${id}:frame`;
  frameGroup.position.set(position.x, position.y, position.z);

  const frameGeos: THREE.BufferGeometry[] = [];
  const frameMats: THREE.Material[] = [];
  if (scene) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.45, metalness: 0.7 });
    frameMats.push(mat);
    const barV = new THREE.BoxGeometry(0.08, 1.4, 0.06);
    const barH = new THREE.BoxGeometry(0.08, 0.06, 2.4);
    frameGeos.push(barV, barH);

    const left = new THREE.Mesh(barV, mat);
    left.position.set(0, 0, -1.17);
    const right = new THREE.Mesh(barV, mat);
    right.position.set(0, 0, 1.17);
    const top = new THREE.Mesh(barH, mat);
    top.position.set(0, 0.67, 0);
    const bottom = new THREE.Mesh(barH, mat);
    bottom.position.set(0, -0.67, 0);
    frameGroup.add(left, right, top, bottom);
  }

  registry.register({
    id: `${id}:frame`,
    kind: 'window-frame',
    damageState: 'intact',
    mobilityState: 'fixed',
    children: new Set(),
    render: addMeshGroup(scene, frameGroup, frameGeos, frameMats),
    physics: { colliders: [-1, 1].flatMap(side => [
      world.createCollider(rapier.ColliderDesc.cuboid(0.04, 0.7, 0.03)
        .setTranslation(position.x, position.y, position.z + side * 1.17).setCollisionGroups(frameGroups)),
      world.createCollider(rapier.ColliderDesc.cuboid(0.04, 0.03, 1.14)
        .setTranslation(position.x, position.y + side * 0.67, position.z).setCollisionGroups(frameGroups)),
    ]) },
  });

  const paneCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.015, 0.64, 1.14)
      .setTranslation(position.x, position.y, position.z)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
  );
  const paneGroup = new THREE.Group();
  paneGroup.name = `${id}:pane`;
  paneGroup.position.set(position.x, position.y, position.z);
  const paneGeos: THREE.BufferGeometry[] = [];
  const paneMats: THREE.Material[] = [];
  if (scene) {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaad4f5,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
    });
    const glassGeo = new THREE.BoxGeometry(0.02, 1.28, 2.28);
    paneGeos.push(glassGeo);
    paneMats.push(glassMat);
    paneGroup.add(new THREE.Mesh(glassGeo, glassMat));
  }

  const pane = registry.register({
    id: `${id}:pane`,
    kind: 'window-pane',
    damageState: 'intact',
    mobilityState: 'fixed',
    parentId: `${id}:frame`,
    children: new Set(),
    render: addMeshGroup(scene, paneGroup, paneGeos, paneMats),
    physics: { colliders: [paneCol] },
  });
  bindGlass(ctx, pane);
}

// Release 4–6 columns to keep a majority of the stock in play.
const VENDING_RELEASE_COLUMNS = 6;

export function spawnVendingMachine(ctx: GlassContext, id: string, position: Vec3) {
  const { rapier, world, scene, registry } = ctx;
  const cabinet = world.createRigidBody(rapier.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(position.x, position.y, position.z));
  const housingCols: RAPIER.Collider[] = [];
  const slope = 0.32;
  const rotation = { x: 0, y: 0, z: Math.sin(slope / 2), w: Math.cos(slope / 2) };
  const shelfY = (row: number) => 0.48 + row * 0.32;
  const items: { body: RAPIER.RigidBody; id: string }[] = [];
  let display: THREE.MeshStandardMaterial | undefined;

  const housingGroup = new THREE.Group();
  housingGroup.name = `${id}:housing`;
  housingGroup.position.set(position.x, position.y, position.z);
  const hGeos: THREE.BufferGeometry[] = [];
  const hMats: THREE.Material[] = [];
  const hTexs: THREE.Texture[] = [];

  const casing = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45, metalness: 0.45 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.6 });
  const box = new THREE.BoxGeometry();
  hGeos.push(box);
  hMats.push(casing, shelfMat);
  function part(x: number, y: number, z: number, depth: number, height: number, width: number, shelf = false) {
    const desc = rapier.ColliderDesc.cuboid(depth / 2, height / 2, width / 2)
      .setTranslation(x, y, z)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL));
    if (shelf) desc.setRotation(rotation).setFriction(0.04);
    housingCols.push(world.createCollider(desc, cabinet));
    if (!scene) return;
    const mesh = new THREE.Mesh(box, shelf ? shelfMat : casing);
    mesh.scale.set(depth, height, width);
    mesh.position.set(x, y, z);
    if (shelf) mesh.rotation.z = slope;
    housingGroup.add(mesh);
  }
  part(0, 1, 0.675, 0.9, 2, 0.25);
  part(0.4, 1, 0, 0.1, 2, 1.1);
  for (const side of [-1, 1]) part(0, 1, side * 0.51, 0.9, 2, 0.08);
  part(0, 1.95, 0, 0.9, 0.1, 1.1);
  part(0, 0.165, 0, 0.9, 0.33, 1.1);
  part(-0.4, 1.835, 0, 0.1, 0.13, 0.94);
  for (let row = 0; row < 4; row++) part(-0.12, shelfY(row), 0, 0.6, 0.03, 0.94, true);

  if (scene) {
    const texture = createVendingMarqueeTexture();
    display = new THREE.MeshStandardMaterial({
      map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.4,
    });
    if (texture) hTexs.push(texture);
    hMats.push(display);
    const marqueeGeo = new THREE.PlaneGeometry(0.86, 0.2);
    hGeos.push(marqueeGeo);
    const marquee = new THREE.Mesh(marqueeGeo, display);
    marquee.rotation.y = -Math.PI / 2;
    marquee.position.set(-0.455, 1.875, 0);
    housingGroup.add(marquee);
  }

  const details = scene ? dressMachine(housingGroup, hGeos, hMats, hTexs) : undefined;
  const housing = registry.register({
    id: `${id}:housing`,
    kind: 'vending-housing',
    damageState: 'intact',
    mobilityState: 'fixed',
    children: new Set(),
    render: addMeshGroup(scene, housingGroup, hGeos, hMats, hTexs),
    physics: { body: cabinet, colliders: housingCols },
  });

  // Independent front glass pane
  const glassCol = world.createCollider(
    rapier.ColliderDesc.cuboid(0.015, 0.72, 0.46)
      .setTranslation(position.x - 0.44, position.y + 1.05, position.z)
      .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)),
  );
  const glassGroup = new THREE.Group();
  glassGroup.name = `${id}:glass`;
  glassGroup.position.set(position.x - 0.44, position.y + 1.05, position.z);
  const gGeos: THREE.BufferGeometry[] = [];
  const gMats: THREE.Material[] = [];
  if (scene) {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbfe3ff,
      roughness: 0.1,
      transparent: true,
      opacity: 0.15,
    });
    const glassGeo = new THREE.BoxGeometry(0.02, 1.44, 0.92);
    gGeos.push(glassGeo);
    gMats.push(glassMat);
    glassGroup.add(new THREE.Mesh(glassGeo, glassMat));
  }

  const glass = registry.register({
    id: `${id}:glass`,
    kind: 'vending-glass',
    damageState: 'intact',
    mobilityState: 'fixed',
    parentId: `${id}:housing`,
    children: new Set(),
    render: addMeshGroup(scene, glassGroup, gGeos, gMats),
    physics: { colliders: [glassCol] },
  });

  // 24 visible bottles/cans (4 shelves x 6 items)
  let itemIndex = 1;
  for (let shelf = 0; shelf < 4; shelf += 1) {
    // Place cans on the sloped support, with their bases parallel to it.
    const sy = position.y + shelfY(shelf) - 0.10 * Math.sin(slope) + 0.086 * Math.cos(slope);
    for (let slot = 0; slot < 6; slot += 1) {
      const sz = position.z - 0.35 + slot * 0.14;
      const sx = position.x - 0.12 - 0.10 * Math.cos(slope) - 0.086 * Math.sin(slope);
      const itemId = `${id}:item-${String(itemIndex).padStart(2, '0')}`;
      itemIndex += 1;

      const itemGroup = new THREE.Group();
      itemGroup.name = itemId;
      itemGroup.position.set(sx, sy, sz);
      itemGroup.rotation.z = slope;
      const body = world.createRigidBody(rapier.RigidBodyDesc.fixed()
        .setTranslation(sx, sy, sz).setRotation(rotation));
      const can = world.createCollider(rapier.ColliderDesc.cylinder(0.07, 0.032)
        .setMass(0.35).setFriction(0.08)
        .setCollisionGroups(packCollisionGroups(CollisionGroup.PROP, CollisionGroup.ALL)), body);
      if (slot < VENDING_RELEASE_COLUMNS) items.push({ id: itemId, body });
      details?.stock(itemGroup, shelf + slot);

      registry.register({
        id: itemId,
        kind: 'vending-item',
        damageState: 'intact',
        mobilityState: 'mounted',
        capabilities: { grabbable: true, throwable: true },
        parentId: `${id}:housing`,
        children: new Set(),
        physics: { body, colliders: [can] },
        render: addMeshGroup(scene, itemGroup, [], []),
      });
    }
  }

  // Pivot about the rear foot. At 0.04 radians the top moves 8 cm
  // into the existing 10 cm wall clearance. A single hit sets the limit.
  const crushThreshold = 24;
  let elapsed = 0;
  function crush(hit: ImpactEvent) {
    if (housing.damageState !== 'intact' || hit.severity < crushThreshold) return;
    housing.damageState = 'damaged';
    details?.crush(hit.point.y - position.y);
  }
  const falling = new Set<RAPIER.RigidBody>();
  const shatter = bindGlass(ctx, glass, hit => {
    crush(hit);
    details?.powerOff();
    if (display) {
      display.emissiveIntensity = 0;
      display.color.setHex(0x353535);
    }
    // Unlock the stock in place. Gravity and the incline supply all motion.
    for (const item of items) {
      const entity = registry.get(item.id);
      if (!entity || !item.body.isValid()) continue;
      falling.add(item.body);
      item.body.setBodyType(rapier.RigidBodyType.Dynamic, true);
      entity.mobilityState = 'dynamic';
    }
  });
  ctx.impacts.bind(housing, housing.kind, {
    threshold: crushThreshold,
    apply: hit => {
      crush(hit);
      shatter({ ...hit, targetId: glass.id, component: 'glass' });
    },
  });

  return (dt: number) => {
    // Combine cans reaching the floor together into one clatter per step.
    let landing;
    for (const body of falling) {
      if (!body.isValid() || body.isSleeping()) falling.delete(body);
      else if (body.translation().y < 0.09) {
        falling.delete(body);
        landing = body.translation();
      }
    }
    if (landing) ctx.play?.('tin', landing, 0.32);
    if (housing.damageState !== 'damaged' || elapsed >= 0.34 || !cabinet.isValid()) return;
    elapsed = Math.min(0.34, elapsed + dt);
    const t = elapsed / 0.34;
    const angle = -0.04 * t * t * (3 - 2 * t);
    cabinet.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) });
    cabinet.setNextKinematicTranslation({
      x: position.x + 0.45 * (1 - Math.cos(angle)),
      y: position.y - 0.45 * Math.sin(angle),
      z: position.z,
    });
  };
}
