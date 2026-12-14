import { expect, test } from '@playwright/test';

test('unlock once and reuse suspended ambience across muted reset', async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    let loops = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) document.body.dataset.loops = String(++loops);
      else document.body.dataset.effect = 'yes';
      start.apply(this, args);
    };
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        document.body.dataset.audio = this.state;
        this.onstatechange = () => { document.body.dataset.audio = this.state; };
      }
    };
  });
  await page.goto('/');
  const body = page.locator('body');
  const resume = page.locator('#resume-button');
  await expect(page.locator('#app')).toHaveAttribute('data-app-status', 'ready', { timeout: 30000 });
  expect(await body.getAttribute('data-audio')).toBeNull();
  await resume.click();
  await expect(page.locator('#crosshair')).toBeVisible();
  await page.keyboard.press('f');
  await expect(body).toHaveAttribute('data-effect', 'yes');
  await page.evaluate(() => document.exitPointerLock());
  await expect(body).toHaveAttribute('data-audio', 'suspended');
  await page.locator('#mute').check();
  await page.locator('#reset-button').click();
  await page.locator('#confirm-reset').click();
  await page.evaluate(() => delete document.body.dataset.effect);
  await resume.click();
  await expect(page.locator('#crosshair')).toBeVisible();
  await expect(body).toHaveAttribute('data-audio', 'running');
  await page.keyboard.press('f');
  await expect(body).toHaveAttribute('data-loops', '1');
  expect(await body.getAttribute('data-effect')).toBeNull();
});

test('play continues without Web Audio', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'AudioContext', { value: undefined }));
  await page.goto('/');
  await page.locator('#resume-button').click();
  await expect(page.locator('#crosshair')).toBeVisible();
  await page.keyboard.press('f');
  await page.keyboard.press('F3');
  await expect(page.locator('#debug-hud')).toContainText('Paused: no');
});
