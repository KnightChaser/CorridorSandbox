import type { ImpactEvent } from '../engine/physics/impacts';
import type { RegistryStats } from '../engine/entities/types';
import type { PlayerState } from '../engine/physics/playerController';

export interface DebugHudSnapshot {
  impacts: readonly ImpactEvent[];
  heldId: string | undefined;
  equippedId: string | undefined;
  fps: number;
  frameMs: number;
  player: PlayerState;
  stats: RegistryStats;
  droppedSteps: number;
  colliderDebug: boolean;
  paused: boolean;
}

export interface HudController {
  setPaused: (paused: boolean) => void;
  toggleDebug: () => boolean;
  isDebugVisible: () => boolean;
  updateHint: (heldId: string | undefined, equippedId: string | undefined, blocked: boolean, kind?: string) => void;
  updateDebug: (snapshot: DebugHudSnapshot) => void;
  dispose: () => void;
}

export function createHud(
  crosshairEl: HTMLElement,
  pauseOverlayEl: HTMLElement,
  resumeButtonEl: HTMLButtonElement,
  resetButtonEl: HTMLButtonElement,
  debugHudEl: HTMLElement,
  onResumeRequest: () => void,
  onResetRequest: () => void,
): HudController {
  let debugVisible = false;
  debugHudEl.classList.add('is-hidden');

  const handleResumeClick = (): void => {
    onResumeRequest();
  };
  const handleResetClick = (): void => {
    onResetRequest();
  };
  resumeButtonEl.addEventListener('click', handleResumeClick);
  resetButtonEl.addEventListener('click', handleResetClick);

  return {
    setPaused: (paused: boolean) => {
      pauseOverlayEl.classList.toggle('is-hidden', !paused);
      crosshairEl.classList.toggle('is-hidden', paused);
    },
    updateHint: (heldId, equippedId, blocked, kind) => {
      let hint = '';
      if (heldId) hint = 'E Drop  ·  RMB Throw';
      else if (equippedId) hint = blocked ? 'Move to clear space  ·  Q Retry drop'
        : 'LMB ' + (equippedId.startsWith('bat') ? 'Swing' : 'Pulse') + '  ·  Q Drop';
      else if (kind === 'bat' || kind === 'pulse') hint = 'Q Equip ' + (kind === 'bat' ? 'bat' : 'pulse orb');
      else if (kind === 'door') hint = 'E Open / close door';
      else if (kind) hint = 'E Pick up ' + kind.replace('-', ' ');
      if (crosshairEl.dataset.hint !== hint) crosshairEl.dataset.hint = hint;
    },
    toggleDebug: () => {
      debugVisible = !debugVisible;
      debugHudEl.classList.toggle('is-hidden', !debugVisible);
      return debugVisible;
    },
    isDebugVisible: () => debugVisible,
    updateDebug: (snapshot: DebugHudSnapshot) => {
      if (!debugVisible) {
        return;
      }
      const { position, grounded, crouching } = snapshot.player;
      const { entityCount, dynamicBodyCount, sleepingBodyCount, colliderCount } = snapshot.stats;
      debugHudEl.textContent = [
        `FPS: ${snapshot.fps.toFixed(0)} (${snapshot.frameMs.toFixed(1)} ms)`,
        `Pos: (${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)})`,
        `Grounded: ${grounded ? 'yes' : 'no'} | Crouch: ${crouching ? 'yes' : 'no'}`,
        `Entities: ${entityCount} | DynBodies: ${dynamicBodyCount} (sleep: ${sleepingBodyCount}) | Colliders: ${colliderCount}`,
        `Held: ${snapshot.heldId ?? '-'} | Equipped: ${snapshot.equippedId ?? '-'}`,
        `Dropped steps: ${snapshot.droppedSteps} | Paused: ${snapshot.paused ? 'yes' : 'no'}`,
        `Colliders (F4): ${snapshot.colliderDebug ? 'ON' : 'OFF'}`,
        ...snapshot.impacts.slice(0, 4).map(event =>
          `#${event.tick} ${event.sourceId} → ${event.targetId}.${event.component} (${event.severity.toFixed(1)})`),
      ].join('\n');
    },
    dispose: () => {
      resumeButtonEl.removeEventListener('click', handleResumeClick);
      resetButtonEl.removeEventListener('click', handleResetClick);
    },
  };
}
