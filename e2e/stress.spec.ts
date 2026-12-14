import { test, expect } from '@playwright/test';
import { installFixture } from './corridorFixture';

test('profile a damaged corridor and verify ten resets', async ({ page, browser }) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/?stress');
  await expect(page.locator('#app')).toHaveAttribute('data-app-status', 'ready', { timeout: 30000 });
  for (const [preset, size] of [['low', 0], ['high', 2048], ['medium', 1024]] as const) {
    await page.selectOption('#quality', preset);
    expect(await page.evaluate(() => {
      const { renderer, session } = window.__sandboxDebug;
      const lamp = session.getLighting()!.fixtures.find(f => f.light.castShadow);
      return renderer.shadowMap.enabled && lamp ? lamp.light.shadow.mapSize.x : 0;
    })).toBe(size);
  }
  await page.evaluate(installFixture);
  const initial = await page.evaluate(() => window.__sandboxDebug.damage());
  expect(initial.panes).toBe(7);
  expect(initial.loose.length).toBeGreaterThanOrEqual(250);
  await page.locator('#resume-button').click();
  await expect(page.locator('#crosshair')).toBeVisible();
  const result = await page.evaluate(async ids => {
    const { session, renderer, fixedStep, samples: { frame: frames, step: steps } } = window.__sandboxDebug;
    const registry = session.getRegistry();
    const bodies = ids.map(id => registry.get(id)!.physics!.body!);
    frames.length = steps.length = 0;
    const dropped = fixedStep.getDroppedSteps();
    window.__sandboxDebug.recording = true;
    const start = performance.now();
    let minAwake = Infinity;
    do {
      bodies.slice(0, 60).forEach(body => body.wakeUp());
      await new Promise(requestAnimationFrame);
      minAwake = Math.min(minAwake, bodies.filter(body => !body.isSleeping()).length);
    } while (performance.now() - start < 15000 || frames.length < 12);
    window.__sandboxDebug.recording = false;
    const summary = (values: number[]) => {
      const sorted = [...values].sort((a, b) => a - b);
      return [sorted.length, sorted[Math.floor(sorted.length / 2)], sorted[Math.floor(sorted.length * 0.95)]];
    };
    return { duration: performance.now() - start, frames: summary(frames), steps: summary(steps),
      minAwake, dropped: fixedStep.getDroppedSteps() - dropped, stats: registry.getStats(),
      memory: { ...renderer.info.memory }, calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      retained: ids.every(id => registry.get(id)?.physics?.body?.isValid()) };
  }, initial.loose);
  console.log(browser.version(), initial.gpu, initial.baseline, initial.loose.length, result);
  expect(result.retained).toBe(true);
  expect(result.minAwake).toBeGreaterThanOrEqual(50);
  await page.evaluate(() => document.exitPointerLock());
  await expect(page.locator('#pause-overlay')).toBeVisible();
  const resets = await page.evaluate(async () => {
    const { session, renderer } = window.__sandboxDebug;
    const samples = [];
    for (let i = 0; i < 10; i++) {
      session.reset();
      await new Promise(requestAnimationFrame);
      samples.push({ stats: session.getRegistry().getStats(), ...renderer.info.memory });
    }
    return samples;
  });
  console.log('reset geometry/texture counts', resets.map(r => [r.geometries, r.textures]));
  for (const reset of resets) expect(reset.stats).toEqual(initial.baseline);
  expect(resets.at(-1)).toEqual(resets[0]);
  expect(errors).toEqual([]);
});
