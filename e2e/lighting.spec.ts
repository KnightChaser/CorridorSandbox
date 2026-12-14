import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('fixture loss and flashlight change local illumination', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 800, height: 600 });
  // Isolate the production scene from the animation loop for repeatable frames.
  await page.route('**/lighting-test', route => route.fulfill({
    contentType: 'text/html', body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas></body>',
  }));
  await page.goto('/lighting-test');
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
    session.getPlayer().applyLookDelta(0, 75);
    advance(5);
    const player = session.getPlayer().getState();
    view.camera.position.copy(player.eyePosition);
    view.camera.rotation.x = player.pitch;
    const sample = () => {
      view.render();
      const gl = canvas.getContext('webgl2')!;
      const pixels = new Uint8Array(200 * 80 * 4);
      gl.readPixels(300, 65, 200, 80, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4) sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      return { png: canvas.toDataURL(), brightness: sum / 16000 };
    };
    const intact = sample();
    const prop = session.getRegistry().get('extinguisher-01');
    prop.mobilityState = 'dynamic';
    const body = prop.physics.body;
    body.setBodyType(rapier.RigidBodyType.Dynamic, true);
    body.setTranslation({ x: 0, y: 2.5, z: 5 }, true);
    body.setLinvel({ x: 0, y: 8, z: 0 }, true);
    advance(110);
    const broken = sample();
    session.toggleFlashlight();
    advance(1);
    const torch = sample();
    session.dispose();
    view.dispose();
    return { intact, broken, torch };
  });
  for (const [name, frame] of Object.entries(frames)) {
    await writeFile(info.outputPath(name + '.png'), Buffer.from(frame.png.split(',')[1], 'base64'));
    console.log(name, frame.brightness);
  }
  expect(frames.broken.brightness).toBeLessThan(frames.intact.brightness);
  expect(frames.torch.brightness).toBeGreaterThan(frames.broken.brightness);
});
