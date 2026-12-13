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
  readonly diffuserMesh: THREE.Mesh;
  readonly housingMesh: THREE.Mesh;
}

export interface CorridorLightingHandle {
  group: THREE.Group;
  fixtures: LightFixtureHandle[];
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

  const qualityCfg = QUALITY_SETTINGS[quality];
  const housingGeo = new THREE.BoxGeometry(0.42, 0.06, 1.35);
  const diffuserGeo = new THREE.BoxGeometry(0.32, 0.03, 1.24);
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x5c6470,
    roughness: 0.45,
    metalness: 0.6,
  });

  const fixtures: LightFixtureHandle[] = [];
  const materialsToDispose: THREE.Material[] = [housingMat];
  let shadowLightsUsed = 0;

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

    const diffuserMesh = new THREE.Mesh(diffuserGeo, diffuserMat);
    diffuserMesh.name = `${zone.id}-diffuser`;
    diffuserMesh.position.set(zone.position.x, zone.position.y, zone.position.z);

    const light = new THREE.PointLight(0xf4f7ff, zone.intensity, zone.distance, 2);
    light.name = `${zone.id}-point`;
    light.position.set(zone.position.x, zone.position.y - 0.14, zone.position.z);

    if (
      qualityCfg.shadowsEnabled &&
      zone.castShadow &&
      shadowLightsUsed < qualityCfg.maxShadowLights
    ) {
      light.castShadow = true;
      light.shadow.mapSize.set(qualityCfg.shadowMapSize, qualityCfg.shadowMapSize);
      light.shadow.bias = -0.0015;
      shadowLightsUsed += 1;
    }

    group.add(housingMesh, diffuserMesh, light);
    fixtures.push({
      id: zone.id,
      light,
      diffuserMesh,
      housingMesh,
    });
  }

  scene.add(group);

  return {
    group,
    fixtures,
    dispose: () => {
      scene.remove(group);
      housingGeo.dispose();
      diffuserGeo.dispose();
      for (const mat of materialsToDispose) {
        mat.dispose();
      }
    },
  };
}
