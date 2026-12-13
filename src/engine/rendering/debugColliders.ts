import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export interface ColliderDebugView {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  toggle: () => boolean;
  update: (world: RAPIER.World) => void;
  dispose: () => void;
}

export function createColliderDebugView(scene: THREE.Scene): ColliderDebugView {
  let enabled = false;
  const geometry = new THREE.BufferGeometry();
  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'collider-debug-lines';
  lines.visible = false;
  lines.frustumCulled = false;
  scene.add(lines);

  const setEnabled = (next: boolean): void => {
    enabled = next;
    lines.visible = enabled;
  };

  return {
    isEnabled: () => enabled,
    setEnabled,
    toggle: () => {
      setEnabled(!enabled);
      return enabled;
    },
    update: (world: RAPIER.World): void => {
      if (!enabled) {
        return;
      }
      const { vertices, colors } = world.debugRender();
      geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
      geometry.computeBoundingSphere();
    },
    dispose: () => {
      scene.remove(lines);
      geometry.dispose();
      material.dispose();
    },
  };
}
