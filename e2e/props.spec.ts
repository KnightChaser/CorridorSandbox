import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('inspect corridor props before and after a heavy collision', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 800, height: 600 });
  // Isolate the production scene from the animation loop for repeatable frames.
  await page.route('**/props-test', route => route.fulfill({
    contentType: 'text/html', body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas></body>',
  }));
  await page.goto('/props-test');
  const frames = await page.evaluate(async () => {
    const load = (path: string) => import(path);
    const { initRapier } = await load('/src/engine/physics/rapier.ts');
    const { createWorldSession } = await load('/src/engine/state/worldSession.ts');
    const { createRenderer } = await load('/src/engine/rendering/renderer.ts');
    const { CORRIDOR_WORLD_DESCRIPTOR } = await load('/src/worlds/corridor/descriptors.ts');
    const canvas = document.querySelector('canvas')!;
    const view = createRenderer(canvas);
    const rapier = await initRapier();
    const session = createWorldSession(rapier, view.scene, CORRIDOR_WORLD_DESCRIPTOR);
    const advance = (n: number) => {
      for (let i = 0; i < n; i++) session.step(1 / 60, {
        forward: false, backward: false, left: false, right: false, jump: false, crouch: false, sprint: false,
      });
    };
    advance(5);
    const shot = (x: number, y: number, z: number, tx: number, ty: number, tz: number) => {
      view.camera.position.set(x, y, z);
      view.camera.lookAt(tx, ty, tz);
      view.render();
      return canvas.toDataURL();
    };
    const bin = shot(1.74, 1.15, 1.83, 2, 0.47, 1.8);
    const lamp = shot(0.56, 2.55, 5.35, 0, 3.4, 5);
    const vending = shot(-0.2, 1.22, 0.78, 1.52, 1.02, 0.13);
    const labels = shot(0.97, 1.36, 0.1, 1.65, 1.32, 0.22);
    const prop = session.getRegistry().get('extinguisher-01');
    prop.mobilityState = 'dynamic';
    const body = prop.physics.body;
    body.setBodyType(rapier.RigidBodyType.Dynamic, true);
    body.setTranslation({ x: 0, y: 1.27, z: 0 }, true);
    body.setLinvel({ x: 8, y: 0, z: 0 }, true);
    advance(150);
    const crushed = shot(-0.2, 1.22, 0.78, 1.52, 1.02, 0.13);
    const cabinet = session.getRegistry().get('vending-01:housing');
    const tilt = cabinet.render.object.rotation.z;
    const outside = session.getRegistry().getAll().filter((e: {kind: string; render: {object: {position: {x: number}}}}) =>
      e.kind === 'vending-item' && e.render.object.position.x < 1.46).length;
    session.dispose();
    view.dispose();
    return { images: { bin, lamp, vending, labels, crushed }, tilt, outside };
  });
  for (const [name, url] of Object.entries(frames.images)) {
    await writeFile(info.outputPath(name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  expect(frames.tilt).toBeCloseTo(-0.04, 3);
  expect(frames.outside).toBeGreaterThan(12);
});
