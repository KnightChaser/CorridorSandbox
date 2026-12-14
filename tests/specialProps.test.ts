import { expect, it } from 'vitest';
import * as THREE from 'three';
import { initRapier } from '../src/engine/physics/rapier';
import { createWorldSession } from '../src/engine/state/worldSession';
import { CORRIDOR_WORLD_DESCRIPTOR } from '../src/worlds/corridor/descriptors';

const idle = { forward: false, backward: false, left: false, right: false,
  jump: false, crouch: false, sprint: false };

async function setup() {
  const rapier = await initRapier();
  const scene = new THREE.Scene();
  const session = createWorldSession(rapier, scene, CORRIDOR_WORLD_DESCRIPTOR);
  const get = (id: string) => session.getRegistry().get(id)!;
  const advance = (steps: number) => {
    for (let i = 0; i < steps; i++) session.step(1 / 60, idle);
  };
  advance(2);
  const source = get('extinguisher-01').physics!.body!;
  source.setBodyType(rapier.RigidBodyType.Dynamic, true);
  get('extinguisher-01').mobilityState = 'dynamic';
  const hit = (y: number, z: number) => {
    source.setTranslation({ x: 1.65, y, z }, true);
    source.setLinvel({ x: 8, y: 0, z: 0 }, true);
    advance(9);
  };
  return { session, get, advance, source, hit, scene };
}

it('moves the clock and TV independently and stops each on impact', async () => {
  const { session, get, advance, hit } = await setup();
  const hand = get('clock-01').render!.object.getObjectByName('second')!;
  const screen = get('tv-01').render!.object.getObjectByName('screen') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  const initial = hand.rotation.x;
  const signal = screen.children[0];
  const x = signal.position.x;
  advance(15);
  expect(hand.rotation.x).toBeGreaterThan(initial);
  expect(signal.position.x).not.toBe(x);
  hit(2.35, -9.5);
  expect(get('clock-01').damageState).toBe('broken');
  expect(get('clock-01').mobilityState).toBe('dynamic');
  const stopped = hand.rotation.x;
  expect(signal.visible).toBe(true);
  hit(1.85, -7.5);
  expect(get('tv-01').mobilityState).toBe('dynamic');
  expect(screen.material.emissiveIntensity).toBe(0);
  expect(signal.visible).toBe(false);
  advance(30);
  expect(hand.rotation.x).toBe(stopped);
  session.reset();
  expect(get('clock-01').damageState).toBe('intact');
  expect(get('tv-01').mobilityState).toBe('mounted');
  session.dispose();
});

it('shatters only the struck cover and leaves its backing grabbable', async () => {
  const { session, hit, get, advance, source } = await setup();
  hit(1.65, 8);
  expect(get('frame-01:glass').damageState).toBe('broken');
  expect(get('frame-02:glass').damageState).toBe('intact');
  expect(get('frame-01').mobilityState).toBe('dynamic');
  source.setTranslation({ x: 0, y: 1, z: 3 }, true);
  advance(2);
  session.getGrab().toggle({ eyePosition: { x: 1, y: 1.65, z: 8 }, yaw: -Math.PI / 2, pitch: 0 });
  expect(session.getGrab().heldId()).toBe('frame-01');
  session.dispose();
});

it('spills litter once when tilted and clears it on reset', async () => {
  const { session, get, advance } = await setup();
  const rapier = await initRapier();
  const world = session.getWorld();
  const probe = world.createRigidBody(rapier.RigidBodyDesc.dynamic().setTranslation(2, 0.95, 1.8));
  world.createCollider(rapier.ColliderDesc.ball(0.045).setMass(0.01), probe);
  advance(60);
  expect(probe.translation().y).toBeCloseTo(0.075, 2);
  world.removeRigidBody(probe);
  const bin = get('bin-01');
  bin.physics!.body!.setRotation({ x: 1, y: 0, z: 0, w: 0 }, true);
  bin.physics!.body!.setTranslation({ x: 1, y: 1.5, z: 2 }, true);
  advance(90);
  expect(bin.children.size).toBe(6);
  expect(bin.render!.object.getObjectByName('contents')!.visible).toBe(false);
  expect(get('bin-02').children.size).toBe(0);
  session.reset();
  expect(get('bin-01').children.size).toBe(0);
  session.dispose();
});

it('darkens only one fixture and resets its fragments and flashlight', async () => {
  const { scene, get, session, source, advance } = await setup();
  const light = (id: string) => scene.getObjectByName('light-fixture-' + id + '-point') as THREE.PointLight;
  source.setTranslation({ x: 0, y: 2.5, z: 5 }, true);
  source.setLinvel({ x: 0, y: 8, z: 0 }, true);
  advance(15);
  expect(light('04').intensity).toBe(0);
  session.getLighting()!.setQuality('high');
  expect(light('04').castShadow).toBe(false);
  expect(light('02').castShadow).toBe(true);
  const tubes = scene.getObjectByName('light-fixture-04-diffuser')!;
  expect(tubes.children).toHaveLength(2);
  expect(tubes.visible).toBe(false);
  expect(light('03').intensity).toBeGreaterThan(0);
  expect(get('light-fixture-04').children.size).toBe(8);
  session.toggleFlashlight();
  expect(scene.getObjectByName('flashlight')!.visible).toBe(true);
  session.reset();
  expect(scene.getObjectByName('flashlight')!.visible).toBe(false);
  expect(light('04').intensity).toBeGreaterThan(0);
  expect(get('light-fixture-04').children.size).toBe(0);
  session.dispose();
});

it('opens via the interaction ray, reopens on obstruction and closes when clear', async () => {
  const { session, get, source, advance } = await setup();
  const door = get('door-01').door!;
  session.getGrab().toggle({ eyePosition: { x: 0, y: 1.6, z: -11 }, yaw: 0, pitch: 0 });
  advance(70);
  expect(door.angle).toBeCloseTo(Math.PI / 2);
  source.setTranslation({ x: 0, y: 0.32, z: -13 }, true);
  door.toggle();
  advance(120);
  expect(door.angle).toBeCloseTo(Math.PI / 2);
  source.setTranslation({ x: 1, y: 1, z: -11 }, true);
  door.toggle();
  advance(70);
  expect(door.angle).toBe(0);
  session.dispose();
});
