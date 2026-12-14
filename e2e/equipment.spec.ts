import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('equip both tools from spawn, use handgun, pause and reset', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 900, height: 600 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-app-status', 'ready', { timeout: 30000 });
  await page.locator('#resume-button').click();
  const hint = page.locator('#crosshair');
  const look = async (movementX: number, movementY: number) => {
    await page.evaluate(args => window.dispatchEvent(new MouseEvent('mousemove', args)), { movementX, movementY });
  };
  await expect(hint).toBeVisible();
  await look(-670, 50);
  await expect(hint).toHaveAttribute('data-hint', 'Q Equip bat');
  await page.screenshot({ path: info.outputPath('rack.png') });
  await page.keyboard.press('q');
  await expect(hint).toHaveAttribute('data-hint', /Swing/);
  await page.screenshot({ path: info.outputPath('bat.png') });
  await look(670, -50);
  await page.keyboard.press('q');
  await look(-538, 91);
  await expect(hint).toHaveAttribute('data-hint', 'Q Equip handgun');
  await page.keyboard.press('q');
  await expect(hint).toHaveAttribute('data-hint', /Fire/);
  await look(325, -91);
  await page.screenshot({ path: info.outputPath('handgun.png') });
  await page.keyboard.press('F3');
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator('#debug-hud')).toContainText('handgun-01 → window-03:pane');
  await page.keyboard.press('r');
  await expect(page.locator('#reset-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#reset-dialog')).toBeHidden();
  await expect(page.locator('#debug-hud')).toContainText('Equipped: handgun-01');
  await expect(page.locator('#debug-hud')).toContainText('handgun-01 → window-03:pane');
  await expect(page.locator('#pause-overlay')).toBeVisible();
  const debug = page.locator('#debug-hud');
  await expect(debug).toContainText('Broken panes: 1');
  await page.locator('#reset-button').click();
  await page.locator('#cancel-reset').click();
  await page.locator('#resume-button').click();
  await expect(hint).toBeVisible();
  await expect(debug).toContainText('Paused: no');
  await expect(debug).toContainText('Broken panes: 1');
  await expect(debug).toContainText('Equipped: handgun-01');
  await page.evaluate(() => document.exitPointerLock());
  await page.locator('#reset-button').click();
  await page.locator('#confirm-reset').click();
  await expect(page.locator('#debug-hud')).not.toContainText('window-03:pane');
  await expect(debug).toContainText('Equipped: -');
  await expect(debug).toContainText('Marks: 0 | Broken panes: 0');
  await expect(debug).toContainText('Dropped steps: 0 | Paused: yes');
  expect(errors).toEqual([]);
});

test('capture the bat sweep at fixed animation ticks', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 960, height: 540 });
  // Isolate the production scene from the animation loop for repeatable frames.
  await page.route('**/swing-test', route => route.fulfill({
    contentType: 'text/html', body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas></body>',
  }));
  await page.goto('/swing-test');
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
    advance(3);
    const grab = session.getGrab();
    grab.equip({ eyePosition: { x: 0, y: 1.5, z: 9.79 }, yaw: Math.PI / 2, pitch: 0 });
    view.render(grab.overlay());
    grab.use(session.getPlayer().getState());
    const images: string[] = [];
    for (let i = 1; i <= 40; i++) {
      advance(1);
      if ([6, 11, 15, 20, 24, 40].includes(i)) {
        view.render(grab.overlay());
        images.push(canvas.toDataURL());
      }
    }
    session.dispose();
    view.dispose();
    return images;
  });
  expect(new Set(frames).size).toBe(6);
  for (const [i, png] of frames.entries()) {
    await writeFile(info.outputPath('swing-' + i + '.png'), Buffer.from(png.split(',')[1], 'base64'));
  }
});
