import * as THREE from 'three';
import type { Vec3 } from '../../worlds/corridor/config';
import { QUALITY_SETTINGS, type QualityPreset } from './quality';

export interface LightZoneDescriptor {
  readonly id: string;
  readonly position: Vec3;
  readonly intensity: number;
  readonly distance: number;
  readonly castShadow: boolean;
}

export interface LightFixtureHandle {
  readonly id: string;
  readonly light: THREE.PointLight;
  readonly diffuserMesh: THREE.Group;
  readonly housingMesh: THREE.Mesh;
}

export interface CorridorLightingHandle {
  group: THREE.Group;
  fixtures: LightFixtureHandle[];
  setQuality: (preset: QualityPreset) => void;
  dispose: () => void;
}

export const CORRIDOR_LIGHT_ZONES: readonly LightZoneDescriptor[] = [
  { id: 'light-fixture-01', position: { x: 0, y: 3.42, z: -10 }, intensity: 7.5, distance: 9.5, castShadow: false },
  { id: 'light-fixture-02', position: { x: 0, y: 3.42, z: -5 }, intensity: 7.5, distance: 9.5, castShadow: true },
  { id: 'light-fixture-03', position: { x: 0, y: 3.42, z: 0 }, intensity: 7.5, distance: 9.5, castShadow: false },
  { id: 'light-fixture-04', position: { x: 0, y: 3.42, z: 5 }, intensity: 7.5, distance: 9.5, castShadow: true },
  { id: 'light-fixture-05', position: { x: 0, y: 3.42, z: 10 }, intensity: 7.5, distance: 9.5, castShadow: false },
  { id: 'light-fixture-alcove', position: { x: 0, y: 2.72, z: -13.75 }, intensity: 4.5, distance: 6.0, castShadow: false },
];

export function buildCorridorLighting(
  scene: THREE.Scene,
  quality: QualityPreset = 'medium',
): CorridorLightingHandle {
  const group = new THREE.Group();
  group.name = 'corridor-lighting';

  // Restrained ambient fill so local fixture contrast remains clear
  const hemiLight = new THREE.HemisphereLight(0xd6e0ec, 0x20252d, 0.2);
  group.add(hemiLight);

  const housingGeo = new THREE.BoxGeometry(0.42, 0.06, 1.35);
  const tubeGeo = new THREE.CylinderGeometry(0.019, 0.019, 1.16, 20).rotateX(Math.PI / 2);
  const metalCap = new THREE.CylinderGeometry(0.021, 0.021, 0.026, 20).rotateX(Math.PI / 2);
  const trim = new THREE.BoxGeometry();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xdbdcd3, roughness: 0.42 });
  const reflector = new THREE.MeshStandardMaterial({ color: 0x8895a5, metalness: 0.36, roughness: 0.46 });
  const socket = new THREE.MeshStandardMaterial({ color: 0x303a47, metalness: 0.55 });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x5c6470,
    roughness: 0.45,
    metalness: 0.6,
  });

  const fixtures: LightFixtureHandle[] = [];
  const materialsToDispose: THREE.Material[] = [housingMat, ceramic, reflector, socket];
  const setQuality = (preset: QualityPreset) => {
    const config = QUALITY_SETTINGS[preset];
    let used = 0;
    for (const { light } of fixtures) {
      const zone = CORRIDOR_LIGHT_ZONES.find(zone => zone.id + '-point' === light.name);
      const enabled = light.intensity > 0 && !!zone?.castShadow && config.shadowsEnabled && used < config.maxShadowLights;
      if (enabled) used++;
      if (light.shadow.map && (!enabled || light.shadow.mapSize.x !== config.shadowMapSize)) {
        light.shadow.map.dispose();
        light.shadow.map = null;
      }
      light.castShadow = enabled;
      light.shadow.mapSize.setScalar(config.shadowMapSize);
      light.shadow.bias = -0.0015;
    }
  };

  for (const zone of CORRIDOR_LIGHT_ZONES) {
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeaf2ff,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    materialsToDispose.push(diffuserMat);

    const housingMesh = new THREE.Mesh(housingGeo, housingMat);
    housingMesh.name = `${zone.id}-housing`;
    housingMesh.position.set(zone.position.x, zone.position.y + 0.03, zone.position.z);

    const diffuserMesh = new THREE.Group();
    diffuserMesh.name = `${zone.id}-diffuser`;
    diffuserMesh.position.set(zone.position.x, zone.position.y, zone.position.z);

    const bar = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const piece = new THREE.Mesh(trim, mat);
      piece.position.set(x, y, z);
      piece.scale.set(w, h, d);
      housingMesh.add(piece);
      return piece;
    };
    bar(0, -0.045, 0, 0.056, 0.03, 1.22, socket);
    for (const side of [-1, 1]) {
      const x = side * 0.092;
      bar(side * 0.19, -0.059, 0, 0.012, 0.074, 1.32, reflector).rotation.z = side * 0.36;
      bar(0, -0.055, side * 0.645, 0.41, 0.055, 0.039, housingMat);
      const tube = new THREE.Mesh(tubeGeo, diffuserMat);
      tube.position.set(x, -0.045, 0);
      diffuserMesh.add(tube);
      for (const end of [-1, 1]) {
        const cap = new THREE.Mesh(metalCap, socket);
        cap.position.set(x, -0.075, end * 0.59);
        housingMesh.add(cap);
        bar(x, -0.062, end * 0.614, 0.059, 0.068, 0.026, ceramic);
      }
    }
    const light = new THREE.PointLight(0xf4f7ff, zone.intensity, zone.distance, 2);
    light.name = `${zone.id}-point`;
    light.position.set(zone.position.x, zone.position.y - 0.14, zone.position.z);


    group.add(housingMesh, diffuserMesh, light);
    fixtures.push({
      id: zone.id,
      light,
      diffuserMesh,
      housingMesh,
    });
  }

  setQuality(quality);
  scene.add(group);

  return {
    group,
    fixtures,
    setQuality,
    dispose: () => {
      scene.remove(group);
      for (const { light } of fixtures) light.dispose();
      housingGeo.dispose();
      tubeGeo.dispose();
      metalCap.dispose();
      trim.dispose();
      for (const mat of materialsToDispose) {
        mat.dispose();
      }
    },
  };
}
