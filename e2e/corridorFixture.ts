import type { WebGLRenderer } from 'three';
import type { WorldSession } from '../src/engine/state/worldSession';
import type { FixedStepRunner } from '../src/engine/physics/fixedStep';

declare global {
  interface Window {
    __voiceStats: { started: number; active: number; peak: number };
    __sandboxDebug: {
      damage: () => { baseline: import('../src/engine/entities/types').RegistryStats; gpu: string;
        loose: string[]; stats: import('../src/engine/entities/types').RegistryStats; panes: number };
      session: WorldSession;
      renderer: WebGLRenderer;
      fixedStep: FixedStepRunner;
      recording: boolean;
      samples: import('../src/engine/diagnostics/samples').Samples;
      walk: boolean;
      audioRequests: () => number;
      errors: () => number;
    };
  }
}

export function installFixture() {
  window.__sandboxDebug.damage = damageCorridor;
  function damageCorridor() {
    const { session, renderer } = window.__sandboxDebug;
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const registry = session.getRegistry();
    const baseline = registry.getStats();
    for (const entity of registry.getAll()) {
      if (!['vending-housing', 'window-pane', 'picture-frame', 'tv', 'wall-clock',
        'extinguisher', 'trash-bin', 'light-fixture'].includes(entity.kind)) continue;
      const collider = entity.physics!.colliders[0];
      session.debugImpact!({ sourceId: 'stress', targetId: entity.id,
        component: registry.getByColliderHandle(collider.handle)?.componentId ?? entity.kind,
        point: collider.translation(), normal: { x: 0, y: 1, z: 0 }, tick: 0, severity: 40 }, collider);
    }
    session.getMutationQueue().flush();
    session.toggleFlashlight();
    const loose = registry.getAll().filter(e => ['glass-shard', 'litter', 'vending-item',
      'diffuser-fragment'].includes(e.kind) && e.physics?.body?.isDynamic()).map(e => e.id);
    return { baseline, gpu, loose, stats: registry.getStats(), panes: session.getGlassEvents().length };
  }
}
