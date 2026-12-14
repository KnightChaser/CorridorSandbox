import type { ImpactEvent } from '../engine/physics/impacts';
import type { RegistryStats } from '../engine/entities/types';
import type { PlayerState } from '../engine/physics/playerController';

export interface DebugHudSnapshot {
  stepMs: number;
  errors: number;
  calls: number;
  triangles: number;
  broken: number;
  markCount: number;
  glassBreaks: number;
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
  requestReset: () => void;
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
  const dialog = document.querySelector<HTMLDialogElement>('#reset-dialog')!;
  const cancel = dialog.querySelector<HTMLButtonElement>('#cancel-reset')!;
  const handleResetClick = () => dialog.showModal();
  const dismiss = () => dialog.close();
  const confirm = (event: SubmitEvent) => {
    event.preventDefault();
    dialog.close();
    onResetRequest();
  };
  cancel.addEventListener('click', dismiss);
  dialog.addEventListener('submit', confirm);
  resumeButtonEl.addEventListener('click', handleResumeClick);
  resetButtonEl.addEventListener('click', handleResetClick);

  return {
    requestReset: handleResetClick,
    setPaused: (paused: boolean) => {
      pauseOverlayEl.classList.toggle('is-hidden', !paused);
      crosshairEl.classList.toggle('is-hidden', paused);
    },
    updateHint: (heldId, equippedId, blocked, kind) => {
      let hint = '';
      if (heldId) hint = 'E Drop  ·  RMB Throw';
      else if (equippedId) hint = blocked ? 'Move to clear space  ·  Q Retry drop'
        : 'LMB ' + (equippedId.startsWith('bat') ? 'Swing' : 'Fire') + '  ·  Q Drop';
      else if (kind === 'bat' || kind === 'handgun') hint = 'Q Equip ' + (kind === 'bat' ? 'bat' : 'handgun');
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
        `Step: ${snapshot.stepMs.toFixed(2)} ms | Awake: ${dynamicBodyCount - sleepingBodyCount} | Fixed: ${snapshot.stats.fixedBodyCount}`,
        `Calls: ${snapshot.calls} | Triangles: ${snapshot.triangles} | Errors: ${snapshot.errors} | Broken: ${snapshot.broken}`,
        `Marks: ${snapshot.markCount} | Broken panes: ${snapshot.glassBreaks}`,
        `Held: ${snapshot.heldId ?? '-'} | Equipped: ${snapshot.equippedId ?? '-'}`,
        `Dropped steps: ${snapshot.droppedSteps} | Paused: ${snapshot.paused ? 'yes' : 'no'}`,
        `Colliders (F4): ${snapshot.colliderDebug ? 'ON' : 'OFF'}`,
        ...snapshot.impacts.slice(0, 4).map(event =>
          `#${event.tick} ${event.sourceId} → ${event.targetId}.${event.component} (${event.severity.toFixed(1)})`),
      ].join('\n');
    },
    dispose: () => {
      cancel.removeEventListener('click', dismiss);
      dialog.removeEventListener('submit', confirm);
      resumeButtonEl.removeEventListener('click', handleResumeClick);
      resetButtonEl.removeEventListener('click', handleResetClick);
    },
  };
}
