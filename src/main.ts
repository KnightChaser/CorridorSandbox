import './style.css';
import { initRapier, createPhysicsWorld } from './engine/physics/rapier';
import { createRenderer } from './engine/rendering/renderer';
import { createStatusOverlay } from './ui/statusOverlay';
import { SIMULATION_CONFIG } from './worlds/corridor/config';

async function bootstrap(): Promise<void> {
  const appEl = document.getElementById('app');
  const canvas = document.getElementById('viewport');
  const overlayEl = document.getElementById('status-overlay');

  if (!appEl || !(canvas instanceof HTMLCanvasElement) || !overlayEl) {
    throw new Error('Required DOM elements (#app, #viewport, #status-overlay) are missing.');
  }

  const overlay = createStatusOverlay(overlayEl);
  overlay.showLoading('Loading physics (Rapier WASM) and WebGL 2 renderer...');

  try {
    const rapier = await initRapier();
    const physicsWorld = createPhysicsWorld(rapier, SIMULATION_CONFIG.gravity);
    const rendererHandle = createRenderer(canvas);

    let rafId = 0;
    let disposed = false;

    const frame = (): void => {
      if (disposed) {
        return;
      }
      rendererHandle.render();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    const cleanup = (): void => {
      if (disposed) {
        return;
      }
      disposed = true;
      window.cancelAnimationFrame(rafId);
      rendererHandle.dispose();
      physicsWorld.free();
    };

    window.addEventListener('beforeunload', cleanup, { once: true });

    appEl.setAttribute('data-app-status', 'ready');
    overlay.showReady('Blank scene initialized (Task 00 bootstrap).');
  } catch (error) {
    appEl.setAttribute('data-app-status', 'error');
    const message = error instanceof Error ? error.message : String(error);
    overlay.showError('Startup Error', message);
  }
}

void bootstrap();
