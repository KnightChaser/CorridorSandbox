import * as THREE from 'three';

// Normalized viewport coordinates of the end of the bat. The follow-through
// dips below the frame so the return never retraces the striking arc.
export function batTip(t: number): [number, number, number] {
  const ease = (v: number) => v * v * (3 - 2 * v);
  if (t < 0.14) {
    const u = ease(t / 0.14);
    return [0.72 + 0.25 * u, 0.29 + 0.22 * u, 0.86 - 0.1 * u];
  }
  if (t < 0.62) {
    const u = ease((t - 0.14) / 0.48);
    const arch = 4 * u * (1 - u);
    return [0.97 - 0.95 * u, 0.51 - 0.04 * u - 0.19 * arch, 0.76 + 0.28 * arch];
  }
  if (t < 0.78) {
    const u = ease((t - 0.62) / 0.16);
    return [0.02 - 0.15 * u, 0.47 + 0.73 * u, 0.76];
  }
  const u = ease((t - 0.78) / 0.22);
  return [-0.13 + 0.85 * Math.min(1, u * 1.8), 1.2 - 0.91 * ease(Math.max(0, 2 * u - 1)), 0.76 + 0.1 * u];
}

export function poseBat(obj: THREE.Object3D, t: number, aspect: number) {
  const [x, y, depth] = batTip(t);
  const halfHeight = depth * Math.tan(THREE.MathUtils.degToRad(35));
  const tip = new THREE.Vector3((2 * x - 1) * halfHeight * aspect, (1 - 2 * y) * halfHeight, -depth);
  const grip = new THREE.Vector3(0.16 + 0.38 * x, -0.48, -0.22);
  const axis = tip.clone().sub(grip).normalize();
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  obj.position.copy(tip).addScaledVector(axis, -0.55);
}
