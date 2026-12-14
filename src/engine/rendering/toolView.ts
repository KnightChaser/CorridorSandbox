import { poseBat } from './batSwing';
import * as THREE from 'three';
import type { EntityRecord } from '../entities/types';

export function createToolView(scene: THREE.Scene | null) {
  const overlay = new THREE.Scene();
  const fill = new THREE.DirectionalLight(0xfff5dd, 2);
  fill.position.set(2, 3, 2);
  overlay.add(fill, new THREE.HemisphereLight(0xeefaff, 0x556688, 1.8));
  const flash = new THREE.Mesh(new THREE.RingGeometry(0.76, 1, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe5a6, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  flash.visible = false;
  scene?.add(flash);

  function showHit(point: THREE.Vector3, normal: THREE.Vector3, bat: boolean) {
    flash.position.copy(point).addScaledVector(normal, 0.012);
    flash.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    flash.material.color.setHex(bat ? 0xffbf55 : 0xffe5a6);
    flash.visible = true;
  }

  function pose(active: EntityRecord, cooldown: number, duration: number) {
    const obj = active?.render?.object;
    if (!obj) return;
    const progress = cooldown > 0 ? 1 - cooldown / duration : 1;
    const swing = Math.sin(Math.PI * progress);
    if (active?.tool === 'bat') {
      poseBat(obj, progress, overlay.userData.aspect ?? 16 / 9);
    } else {
      obj.position.set(0.21, -0.248 + 0.018 * swing, -0.54 + 0.035 * swing);
      obj.rotation.set(0.12 + swing * 0.15, 0.29, -0.035);
    }
    if (flash.visible) {
      flash.scale.setScalar(0.045 + 0.17 * progress);
      flash.material.opacity = 1 - progress;
      if (!cooldown) flash.visible = false;
    }
  }

  return {
    overlay, pose, showHit,
    clear() { flash.visible = false; },
    dispose() {
      flash.removeFromParent();
      flash.geometry.dispose();
      flash.material.dispose();
    },
  };
}
