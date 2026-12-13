import * as THREE from 'three';
import type { CorridorSegment } from '../../worlds/corridor/layout';

export interface CorridorMaterialSet {
  getMaterialForSegment: (seg: CorridorSegment) => THREE.MeshStandardMaterial;
  getTrimMaterial: () => THREE.MeshStandardMaterial;
  dispose: () => void;
}

interface TexturePair {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
}

function createCanvasTexture(
  size: number,
  colorSpace: THREE.ColorSpace,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = colorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function buildFloorTextures(): TexturePair | null {
  const map = createCanvasTexture(256, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#9aa1aa';
    ctx.fillRect(0, 0, s, s);
    const step = s / 2;
    for (let y = 0; y < 2; y += 1) {
      for (let x = 0; x < 2; x += 1) {
        const shade = (x + y) % 2 === 0 ? '#a1a8b0' : '#969da6';
        ctx.fillStyle = shade;
        ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      }
    }
    ctx.strokeStyle = '#6d737b';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, s, s);
    ctx.beginPath();
    ctx.moveTo(step, 0);
    ctx.lineTo(step, s);
    ctx.moveTo(0, step);
    ctx.lineTo(s, step);
    ctx.stroke();
  });

  const roughnessMap = createCanvasTexture(256, THREE.NoColorSpace, (ctx, s) => {
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#e6e6e6';
    ctx.lineWidth = 5;
    const step = s / 2;
    ctx.beginPath();
    ctx.moveTo(step, 0);
    ctx.lineTo(step, s);
    ctx.moveTo(0, step);
    ctx.lineTo(s, step);
    ctx.stroke();
  });

  const bumpMap = createCanvasTexture(256, THREE.NoColorSpace, (ctx, s) => {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#404040';
    ctx.lineWidth = 5;
    const step = s / 2;
    ctx.beginPath();
    ctx.moveTo(step, 0);
    ctx.lineTo(step, s);
    ctx.moveTo(0, step);
    ctx.lineTo(s, step);
    ctx.stroke();
  });

  if (!map || !roughnessMap || !bumpMap) {
    return null;
  }
  return { map, roughnessMap, bumpMap };
}

function buildWallTextures(): TexturePair | null {
  const map = createCanvasTexture(256, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#c8ced6';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#bec5ce';
    ctx.fillRect(0, 0, 4, s);
    ctx.fillRect(s / 2, 0, 3, s);
  });

  const roughnessMap = createCanvasTexture(256, THREE.NoColorSpace, (ctx, s) => {
    ctx.fillStyle = '#c4c4c4';
    ctx.fillRect(0, 0, s, s);
  });

  if (!map || !roughnessMap) {
    return null;
  }
  return { map, roughnessMap };
}

function buildCeilingTextures(): TexturePair | null {
  const map = createCanvasTexture(256, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#bcc3cc';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#8b939e';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
  });

  const roughnessMap = createCanvasTexture(256, THREE.NoColorSpace, (ctx, s) => {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, s, s);
  });

  if (!map || !roughnessMap) {
    return null;
  }
  return { map, roughnessMap };
}

export function createCorridorMaterials(): CorridorMaterialSet {
  const texturesToDispose: THREE.Texture[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const floorTex = buildFloorTextures();
  const wallTex = buildWallTextures();
  const ceilingTex = buildCeilingTextures();

  for (const pair of [floorTex, wallTex, ceilingTex]) {
    if (pair) {
      texturesToDispose.push(pair.map, pair.roughnessMap);
      if (pair.bumpMap) {
        texturesToDispose.push(pair.bumpMap);
      }
    }
  }

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x7c8694,
    roughness: 0.42,
    metalness: 0.65,
  });
  materialsToDispose.push(trimMaterial);

  const cloneWithRepeat = (
    pair: TexturePair | null,
    fallbackColor: number,
    repeatU: number,
    repeatV: number,
    roughness: number,
    bumpScale = 0.015,
  ): THREE.MeshStandardMaterial => {
    if (!pair) {
      const mat = new THREE.MeshStandardMaterial({
        color: fallbackColor,
        roughness,
        metalness: 0.05,
      });
      materialsToDispose.push(mat);
      return mat;
    }

    const map = pair.map.clone();
    map.repeat.set(repeatU, repeatV);
    map.needsUpdate = true;
    const roughnessMap = pair.roughnessMap.clone();
    roughnessMap.repeat.set(repeatU, repeatV);
    roughnessMap.needsUpdate = true;
    texturesToDispose.push(map, roughnessMap);

    let bumpMap: THREE.CanvasTexture | undefined;
    if (pair.bumpMap) {
      bumpMap = pair.bumpMap.clone();
      bumpMap.repeat.set(repeatU, repeatV);
      bumpMap.needsUpdate = true;
      texturesToDispose.push(bumpMap);
    }

    const mat = new THREE.MeshStandardMaterial({
      map,
      roughnessMap,
      bumpMap,
      bumpScale,
      roughness: 1.0,
      metalness: 0.04,
    });
    materialsToDispose.push(mat);
    return mat;
  };

  return {
    getMaterialForSegment: (seg: CorridorSegment): THREE.MeshStandardMaterial => {
      if (seg.kind !== 'shell') {
        const isTranslucent = seg.opacity !== undefined && seg.opacity < 1;
        const mat = new THREE.MeshStandardMaterial({
          color: seg.color,
          roughness: 0.65,
          metalness: 0.1,
          transparent: isTranslucent,
          opacity: seg.opacity ?? 1,
        });
        materialsToDispose.push(mat);
        return mat;
      }

      if (seg.id.includes('floor')) {
        return cloneWithRepeat(floorTex, seg.color, seg.size.x, seg.size.z, 0.72);
      }
      if (seg.id.includes('ceiling')) {
        return cloneWithRepeat(ceilingTex, seg.color, seg.size.x / 1.2, seg.size.z / 1.2, 0.9);
      }

      const spanU = Math.max(seg.size.x, seg.size.z) / 2.0;
      const spanV = seg.size.y / 2.0;
      return cloneWithRepeat(wallTex, seg.color, spanU, spanV, 0.85);
    },
    getTrimMaterial: () => trimMaterial,
    dispose: () => {
      for (const mat of materialsToDispose) {
        mat.dispose();
      }
      for (const tex of texturesToDispose) {
        tex.dispose();
      }
    },
  };
}
