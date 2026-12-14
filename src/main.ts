import './style.css';
import { createSamples } from './engine/diagnostics/samples';
import { QUALITY_SETTINGS, type QualityPreset } from './engine/rendering/quality';
import { createAudio } from './engine/audio/sound';
import { initRapier } from './engine/physics/rapier';
import { createFixedStepRunner } from './engine/physics/fixedStep';
import { createRenderer } from './engine/rendering/renderer';
import { createColliderDebugView } from './engine/rendering/debugColliders';
import { createWorldSession } from './engine/state/worldSession';
import { createStatusOverlay } from './ui/statusOverlay';
import { createInputController } from './ui/inputController';
import { createHud } from './ui/hud';
import { CORRIDOR_WORLD_DESCRIPTOR } from './worlds/corridor/descriptors';

async function bootstrap(): Promise<void> {
  const appEl = document.getElementById('app');
  const canvas = document.getElementById('viewport');
  const overlayEl = document.getElementById('status-overlay');
  const crosshairEl = document.getElementById('crosshair');
  const pauseOverlayEl = document.getElementById('pause-overlay');
  const resumeButtonEl = document.getElementById('resume-button');
  const resetButtonEl = document.getElementById('reset-button');
  const debugHudEl = document.getElementById('debug-hud');

  if (
    !appEl ||
    !(canvas instanceof HTMLCanvasElement) ||
    !overlayEl ||
    !crosshairEl ||
    !pauseOverlayEl ||
    !(resumeButtonEl instanceof HTMLButtonElement) ||
    !(resetButtonEl instanceof HTMLButtonElement) ||
    !debugHudEl
  ) {
    throw new Error('Required DOM elements are missing.');
  }

  const overlay = createStatusOverlay(overlayEl);
  overlay.showLoading('Loading physics (Rapier WASM) and world session...');

  try {
    const rapier = await initRapier();
    const rendererHandle = createRenderer(canvas);
    const audio = createAudio();
    const volume = document.querySelector<HTMLInputElement>('#volume')!;
    const mute = document.querySelector<HTMLInputElement>('#mute')!;
    const updateVolume = () => audio.volume(mute.checked ? 0 : volume.valueAsNumber);
    volume.oninput = mute.onchange = updateVolume;
    updateVolume();
    const profiling = import.meta.env.DEV && new URLSearchParams(location.search).has('stress');
    let requests = 0;
    const play: typeof audio.play = profiling ? (...args) => {
      requests++;
      audio.play(...args);
    } : audio.play;
    const session = createWorldSession(rapier, rendererHandle.scene, CORRIDOR_WORLD_DESCRIPTOR, play);
    const { renderer } = rendererHandle;
    const quality = document.querySelector<HTMLSelectElement>('#quality')!;
    const sensitivity = document.querySelector<HTMLInputElement>('#sensitivity')!;
    const applyQuality = () => {
      const preset = quality.value as QualityPreset;
      const config = QUALITY_SETTINGS[preset];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.maxPixelRatio));
      renderer.shadowMap.enabled = config.shadowsEnabled;
      session.getLighting()?.setQuality(preset);
    };
    quality.onchange = applyQuality;
    applyQuality();
    const colliderDebug = createColliderDebugView(rendererHandle.scene);
    const fixedStep = createFixedStepRunner(
      CORRIDOR_WORLD_DESCRIPTOR.simulation.fixedStepSeconds,
      CORRIDOR_WORLD_DESCRIPTOR.simulation.maxSubsteps,
    );

    let paused = true;

    const syncCamera = (): void => {
      const state = session.getPlayer().getState();
      rendererHandle.camera.position.set(
        state.eyePosition.x,
        state.eyePosition.y,
        state.eyePosition.z,
      );
      rendererHandle.camera.rotation.order = 'YXZ';
      rendererHandle.camera.rotation.y = state.yaw;
      rendererHandle.camera.rotation.x = state.pitch;
      audio.listen(rendererHandle.camera);
    };

    const hud = createHud(
      crosshairEl,
      pauseOverlayEl,
      resumeButtonEl,
      resetButtonEl,
      debugHudEl,
      () => { audio.unlock(); input.requestLock(); },
      () => {
        session.reset();
        applyQuality();
        fixedStep.reset();
        syncCamera();
      },
    );

    const input = createInputController({
      canvas,
      onReset: hud.requestReset,
      onFlashlight: () => {
        if (!paused) {
          session.toggleFlashlight();
          audio.play('click');
        }
      },
      onEquip: () => {
        if (!paused) session.getGrab().equip(session.getPlayer().getState());
      },
      onUse: () => {
        if (!paused) session.getGrab().use(session.getPlayer().getState());
      },
      onGrab: () => {
        if (!paused) session.getGrab().toggle(session.getPlayer().getState());
      },
      onThrow: () => {
        if (!paused) session.getGrab().release(session.getPlayer().getState());
      },
      onLookDelta: (dx, dy) => session.getPlayer().applyLookDelta(dx, dy, sensitivity.valueAsNumber * 0.0022),
      onToggleDebugHud: () => hud.toggleDebug(),
      onToggleColliderDebug: () => colliderDebug.toggle(),
      onPauseChange: (nextPaused) => {
        paused = nextPaused;
        audio.pause(paused);
        session.getGrab().pause(paused);
        fixedStep.resetAccumulator();
        hud.setPaused(paused);
      },
    });

    hud.setPaused(true);
    syncCamera();

    let rafId = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let smoothedFrameMs = 16.7;
    let stepMs = 0;
    let errors = 0;
    const recordError = () => { errors++; };
    window.addEventListener('error', recordError);
    window.addEventListener('unhandledrejection', recordError);
    const debug = profiling
      ? { session, renderer, fixedStep, recording: false, samples: createSamples(),
          walk: false, audioRequests: () => requests, errors: () => errors }
      : undefined;
    if (debug) Object.assign(window, { __sandboxDebug: debug });

    const frame = (nowMs: number): void => {
      if (disposed) {
        return;
      }

      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const frameMs = Math.max(0.1, rawDt * 1000);
      smoothedFrameMs = smoothedFrameMs * 0.9 + frameMs * 0.1;

      const samples = debug?.recording && !paused ? debug.samples : undefined;
      if (!paused) {
        fixedStep.advance(rawDt, (dt) => {
          const start = performance.now();
          const controls = input.getInputState();
          if (debug?.walk) {
            controls.forward = debug.samples.step.length % 480 < 240;
            controls.backward = !controls.forward;
          }
          session.step(dt, controls, samples);
          stepMs = performance.now() - start;
          samples?.step.push(stepMs);
        });
        samples?.frame.push(frameMs);
        syncCamera();
      }

      colliderDebug.update(session.getWorld());
      const submitStart = samples ? performance.now() : 0;
      rendererHandle.render(session.getGrab().overlay());
      const hudStart = samples ? performance.now() : 0;

      const grab = session.getGrab();
      hud.updateHint(grab.heldId(), grab.equippedId(), grab.dropBlocked(),
        paused ? undefined : grab.target(session.getPlayer().getState())?.kind);
      hud.updateDebug({
        stepMs, errors, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
        broken: hud.isDebugVisible() ? session.getRegistry().getAll().filter(e => e.damageState === 'broken').length : 0,
        heldId: grab.heldId(),
        equippedId: grab.equippedId(),
        markCount: session.getMarkCount(),
        glassBreaks: session.getGlassEvents().length,
        impacts: session.getImpacts(),
        fps: 1000 / Math.max(smoothedFrameMs, 0.1),
        frameMs: smoothedFrameMs,
        player: session.getPlayer().getState(),
        stats: session.getRegistry().getStats(),
        droppedSteps: fixedStep.getDroppedSteps(),
        colliderDebug: colliderDebug.isEnabled(),
        paused,
      });

      if (samples) {
        samples.hud.push(performance.now() - hudStart);
        samples.submit.push(hudStart - submitStart);
        samples.calls.push(renderer.info.render.calls);
        samples.triangles.push(renderer.info.render.triangles);
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    const cleanup = (): void => {
      if (disposed) {
        return;
      }
      disposed = true;
      window.cancelAnimationFrame(rafId);
      input.dispose();
      quality.onchange = null;
      window.removeEventListener('error', recordError);
      window.removeEventListener('unhandledrejection', recordError);
      volume.oninput = mute.onchange = null;
      audio.dispose();
      hud.dispose();
      colliderDebug.dispose();
      session.dispose();
      rendererHandle.dispose();
    };

    window.addEventListener('beforeunload', cleanup, { once: true });

    appEl.setAttribute('data-app-status', 'ready');
    overlayEl.classList.add('is-hidden');
  } catch (error) {
    appEl.setAttribute('data-app-status', 'error');
    const message = error instanceof Error ? error.message : String(error);
    overlay.showError('Startup Error', message);
  }
}

void bootstrap();
