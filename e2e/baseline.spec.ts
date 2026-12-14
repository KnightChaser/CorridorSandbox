import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { installFixture } from './corridorFixture';

test('record comparable corridor baselines', async ({ page, browser }, info) => {
  test.setTimeout(480000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => {
    // Observe the existing Web Audio calls without changing selection or playback.
    const start = AudioBufferSourceNode.prototype.start;
    const audio = window.__voiceStats = { started: 0, active: 0, peak: 0 };
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.loop) return;
      audio.started++;
      audio.peak = Math.max(audio.peak, ++audio.active);
      this.addEventListener('ended', () => audio.active--, { once: true });
    };
  });
  await page.goto('/?stress');
  await expect(page.locator('#app')).toHaveAttribute('data-app-status', 'ready', { timeout: 30000 });
  await expect(page.locator('#quality')).toHaveValue('medium');
  await page.evaluate(installFixture);
  const environment = await page.evaluate(() => {
    const { session, renderer } = window.__sandboxDebug;
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const device: string = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    return { device, viewport: [innerWidth, innerHeight], buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      quality: 'medium', baseline: session.getRegistry().getStats() };
  });
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(environment.device);
  const captureMs = software && !process.env.FULL_BASELINE ? 6000 : 30000;
  await page.locator('#resume-button').click();
  await expect(page.locator('#crosshair')).toBeVisible();
  console.log('Renderer', environment.device, 'capture ms per case', captureMs);
  const scenarios = [];
  for (const name of ['stationary', 'walk', 'burst', 'natural', 'forced']) {
    const report = await page.evaluate(async ({ name, captureMs }) => {
      const debug = window.__sandboxDebug;
      const { samples, fixedStep, renderer, session } = debug;
      const audio = window.__voiceStats;
      const next = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
      if (name === 'burst') session.reset();
      const registry = session.getRegistry();
      const loose = () => registry.getAll().filter(e => ['glass-shard', 'litter', 'vending-item',
        'diffuser-fragment'].includes(e.kind) && e.physics?.body?.isDynamic());
      // Advance to the same settling point even on a slow software renderer.
      if (name === 'natural') {
        const idle = { forward: false, backward: false, left: false, right: false,
          jump: false, crouch: false, sprint: false };
        for (let i = 0; i < 360; i++) session.step(1 / 60, idle);
      }
      const forced = name === 'forced' ? loose().slice(0, 60) : [];
      const wake = () => forced.forEach(e => e.physics!.body!.wakeUp());
      const warm = performance.now();
      do { wake(); await next(); } while (performance.now() - warm < 5000);
      for (const series of Object.values(samples)) series.length = 0;
      const dropped = fixedStep.getDroppedSteps();
      const requests = debug.audioRequests();
      const voices = audio.started;
      audio.peak = audio.active;
      const start = performance.now();
      debug.walk = name === 'walk';
      debug.recording = true;
      const burst = name === 'burst' ? debug.damage() : undefined;
      const burstMs = burst ? performance.now() - start : undefined;
      const items = loose();
      const z = () => session.getPlayer().getState().position.z;
      let minZ = z(), maxZ = minZ, minAwake = Infinity, maxAwake = 0;
      do {
        if (!document.pointerLockElement) throw new Error('Lost pointer lock during ' + name);
        wake();
        await next();
        const awake = items.reduce((n, e) => n + Number(!e.physics!.body!.isSleeping()), 0);
        minAwake = Math.min(minAwake, awake);
        maxAwake = Math.max(maxAwake, awake);
        minZ = Math.min(minZ, z());
        maxZ = Math.max(maxZ, z());
      } while (performance.now() - start < captureMs || samples.frame.length < 10);
      debug.recording = debug.walk = false;
      const durationMs = performance.now() - start;
      const summary = (values: number[]) => {
        const sorted = values.slice().sort((a, b) => a - b);
        const percentile = (p: number) => sorted[Math.ceil(sorted.length * p) - 1];
        return { n: values.length, median: percentile(0.5), p95: percentile(0.95) };
      };
      return { name, durationMs, burstMs, warmMs: start - warm, minZ, maxZ, minAwake, maxAwake,
        metrics: Object.fromEntries(Object.entries(samples).map(([key, series]) => [key, summary(series)])),
        dropped: fixedStep.getDroppedSteps() - dropped, errors: debug.errors(),
        requests: debug.audioRequests() - requests, voices: audio.started - voices, peak: audio.peak,
        stats: registry.getStats(), bodies: session.getWorld().bodies.len(),
        colliders: session.getWorld().colliders.len(), memory: { ...renderer.info.memory },
        panes: session.getGlassEvents().length, loose: items.length,
        stock: items.filter(e => e.kind === 'vending-item').length,
        retained: items.every(e => registry.get(e.id) === e && e.physics!.body!.isValid()) };
    }, { name, captureMs });
    console.log(name, report.metrics.frame.n, 'frames', report.metrics.step.n, 'steps');
    scenarios.push(report);
  }
  await page.evaluate(() => document.exitPointerLock());
  await expect(page.locator('#pause-overlay')).toBeVisible();
  const resets = await page.evaluate(async () => {
    const { session, renderer } = window.__sandboxDebug;
    const results = [];
    for (let i = 0; i < 10; i++) {
      session.reset();
      await new Promise(requestAnimationFrame);
      results.push({ stats: session.getRegistry().getStats(), memory: { ...renderer.info.memory },
        bodies: session.getWorld().bodies.len(), colliders: session.getWorld().colliders.len() });
    }
    return results;
  });
  const path = info.outputPath('baseline.json');
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const report = { revision, browser: browser.version(), ...environment, software, captureMs, scenarios, resets, errors };
  await writeFile(path, JSON.stringify(report, null, 2));
  console.log('Baseline report', path, environment.device);
  for (const s of scenarios) {
    expect(s.errors).toBe(0);
    expect(s.retained).toBe(true);
    expect(s.metrics.frame.n).toBeGreaterThanOrEqual(10);
    expect(s.metrics.step.n).toBeGreaterThan(0);
    for (const key of ['world', 'contacts', 'mutations', 'sync']) expect(s.metrics[key].n).toBe(s.metrics.step.n);
    for (const key of ['hud', 'submit', 'calls', 'triangles']) expect(s.metrics[key].n).toBe(s.metrics.frame.n);
    if (s.name === 'walk') expect(s.maxZ - s.minZ).toBeGreaterThan(0.5);
    if (['stationary', 'walk'].includes(s.name)) expect(s.panes).toBe(0);
    else {
      expect(s.panes).toBe(7);
      expect(s.stock).toBe(24);
      expect(s.loose).toBeGreaterThanOrEqual(250);
      expect(s.loose).toBe(scenarios[2].loose);
    }
    if (s.name === 'forced') expect(s.minAwake).toBeGreaterThanOrEqual(50);
  }
  for (const r of resets) {
    expect(r.stats).toEqual(environment.baseline);
    expect(r.bodies).toEqual(scenarios[0].bodies);
    expect(r.colliders).toEqual(scenarios[0].colliders);
    expect(r.memory).toEqual(resets[0].memory);
  }
  expect(errors).toEqual([]);
});
