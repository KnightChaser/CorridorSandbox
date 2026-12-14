import { expect, test } from '@playwright/test';

test('equip both tools from spawn, use pulse, pause and reset', async ({ page }, info) => {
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
  await expect(hint).toHaveAttribute('data-hint', 'Q Equip pulse orb');
  await page.keyboard.press('q');
  await expect(hint).toHaveAttribute('data-hint', /Pulse/);
  await look(325, -91);
  await page.screenshot({ path: info.outputPath('pulse.png') });
  await page.keyboard.press('F3');
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator('#debug-hud')).toContainText('pulse-01 → window-03:pane');
  await page.evaluate(() => document.exitPointerLock());
  await expect(page.locator('#pause-overlay')).toBeVisible();
  await page.locator('#reset-button').click();
  await expect(page.locator('#debug-hud')).toContainText('Equipped: -');
  expect(errors).toEqual([]);
});
