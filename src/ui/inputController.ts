import type { PlayerInputState } from '../engine/physics/playerController';

export interface InputControllerOptions {
  canvas: HTMLCanvasElement;
  onReset: () => void;
  onEquip: () => void;
  onUse: () => void;
  onGrab: () => void;
  onFlashlight: () => void;
  onThrow: () => void;
  onLookDelta: (dx: number, dy: number) => void;
  onToggleDebugHud: () => void;
  onToggleColliderDebug: () => void;
  onPauseChange: (paused: boolean) => void;
}

export interface InputController {
  getInputState: () => PlayerInputState;
  isLocked: () => boolean;
  requestLock: () => void;
  dispose: () => void;
}

export function createInputController(options: InputControllerOptions): InputController {
  const { canvas, onLookDelta, onToggleDebugHud, onToggleColliderDebug, onPauseChange } = options;
  const pressedCodes = new Set<string>();

  const clearHeldKeys = (): void => {
    pressedCodes.clear();
  };

  const isLocked = (): boolean => document.pointerLockElement === canvas;

  const requestLock = (): void => {
    if (!isLocked() && typeof canvas.requestPointerLock === 'function') {
      canvas.focus();
      canvas.requestPointerLock();
    }
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'F3') {
      event.preventDefault();
      onToggleDebugHud();
      return;
    }
    if (event.code === 'F4') {
      event.preventDefault();
      onToggleColliderDebug();
      return;
    }
    if (!isLocked()) {
      return;
    }
    if (event.target instanceof HTMLElement && event.target.closest('button, input, textarea, select, [contenteditable]')) return;
    if (event.code === 'KeyR' && !event.repeat) {
      clearHeldKeys();
      onPauseChange(true);
      document.exitPointerLock();
      options.onReset();
      return;
    }
    if (event.code === 'KeyF' && !event.repeat) options.onFlashlight();
    if (event.code === 'KeyQ' && !event.repeat) options.onEquip();
    if (event.code === 'KeyE' && !event.repeat) options.onGrab();
    if (event.code === 'Space') {
      event.preventDefault();
    }
    pressedCodes.add(event.code);
  };

  const handleKeyUp = (event: KeyboardEvent): void => {
    pressedCodes.delete(event.code);
  };

  const handleMouseMove = (event: MouseEvent): void => {
    if (!isLocked()) {
      return;
    }
    onLookDelta(event.movementX, event.movementY);
  };

  const handlePointerLockChange = (): void => {
    const locked = isLocked();
    if (!locked) {
      clearHeldKeys();
    }
    onPauseChange(!locked);
  };

  const handleBlur = (): void => {
    clearHeldKeys();
    if (isLocked() && typeof document.exitPointerLock === 'function') {
      document.exitPointerLock();
    }
    onPauseChange(true);
  };

  const handleMouseDown = (event: MouseEvent): void => {
    if (isLocked() && event.button === 0) options.onUse();
    if (isLocked() && event.button === 2) options.onThrow();
  };

  const handleContextMenu = (event: MouseEvent): void => {
    if (isLocked()) {
      event.preventDefault();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  canvas.addEventListener('mousedown', handleMouseDown);
  canvas.addEventListener('contextmenu', handleContextMenu);

  return {
    getInputState: (): PlayerInputState => ({
      forward: pressedCodes.has('KeyW'),
      backward: pressedCodes.has('KeyS'),
      left: pressedCodes.has('KeyA'),
      right: pressedCodes.has('KeyD'),
      sprint: pressedCodes.has('ShiftLeft') || pressedCodes.has('ShiftRight'),
      jump: pressedCodes.has('Space'),
      crouch: pressedCodes.has('ControlLeft') || pressedCodes.has('ControlRight'),
    }),
    isLocked,
    requestLock,
    dispose: () => {
      clearHeldKeys();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('contextmenu', handleContextMenu);
    },
  };
}
