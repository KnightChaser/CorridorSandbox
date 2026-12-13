import type { PlayerState } from '../engine/physics/playerController';

export interface DebugHudSnapshot {
  fps: number;
  frameMs: number;
  player: PlayerState;
  droppedSteps: number;
  colliderDebug: boolean;
  paused: boolean;
}

export interface HudController {
  setPaused: (paused: boolean) => void;
  toggleDebug: () => boolean;
  isDebugVisible: () => boolean;
  updateDebug: (snapshot: DebugHudSnapshot) => void;
  dispose: () => void;
}

export function createHud(
  crosshairEl: HTMLElement,
  pauseOverlayEl: HTMLElement,
  resumeButtonEl: HTMLButtonElement,
  debugHudEl: HTMLElement,
  onResumeRequest: () => void,
): HudController {
  let debugVisible = false;
  debugHudEl.classList.add('is-hidden');

  const handleResumeClick = (): void => {
    onResumeRequest();
  };
  resumeButtonEl.addEventListener('click', handleResumeClick);

  return {
    setPaused: (paused: boolean) => {
      pauseOverlayEl.classList.toggle('is-hidden', !paused);
      crosshairEl.classList.toggle('is-hidden', paused);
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
      debugHudEl.textContent = [
        `FPS: ${snapshot.fps.toFixed(0)} (${snapshot.frameMs.toFixed(1)} ms)`,
        `Pos: (${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)})`,
        `Grounded: ${grounded ? 'yes' : 'no'} | Crouch: ${crouching ? 'yes' : 'no'}`,
        `Dropped steps: ${snapshot.droppedSteps} | Paused: ${snapshot.paused ? 'yes' : 'no'}`,
        `Colliders (F4): ${snapshot.colliderDebug ? 'ON' : 'OFF'}`,
      ].join('\n');
    },
    dispose: () => {
      resumeButtonEl.removeEventListener('click', handleResumeClick);
    },
  };
}
