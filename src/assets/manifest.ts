export interface TextureAssetEntry {
  readonly id: string;
  readonly kind: 'procedural' | 'file';
  readonly colorSpace: 'srgb' | 'linear';
  readonly worldScaleMeters: number;
  readonly description: string;
  readonly license: string;
}

export const CORRIDOR_TEXTURE_MANIFEST: readonly TextureAssetEntry[] = [
  {
    id: 'floor-tile-albedo',
    kind: 'procedural',
    colorSpace: 'srgb',
    worldScaleMeters: 1.0,
    description: 'Neutral institutional tiled floor albedo with grout seams',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'floor-tile-roughness',
    kind: 'procedural',
    colorSpace: 'linear',
    worldScaleMeters: 1.0,
    description: 'Floor tile roughness map (matte grout, satin tile)',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'floor-tile-bump',
    kind: 'procedural',
    colorSpace: 'linear',
    worldScaleMeters: 1.0,
    description: 'Floor tile grout seam height/bump map',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'wall-panel-albedo',
    kind: 'procedural',
    colorSpace: 'srgb',
    worldScaleMeters: 2.0,
    description: 'Painted institutional wall panels with vertical seams',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'wall-panel-roughness',
    kind: 'procedural',
    colorSpace: 'linear',
    worldScaleMeters: 2.0,
    description: 'Wall panel matte-satin roughness map',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'ceiling-grid-albedo',
    kind: 'procedural',
    colorSpace: 'srgb',
    worldScaleMeters: 1.2,
    description: 'Acoustic suspended ceiling grid tiles',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'ceiling-grid-roughness',
    kind: 'procedural',
    colorSpace: 'linear',
    worldScaleMeters: 1.2,
    description: 'Ceiling grid matte roughness map',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'metal-trim-albedo',
    kind: 'procedural',
    colorSpace: 'srgb',
    worldScaleMeters: 1.0,
    description: 'Brushed metal trim albedo',
    license: 'CC0-1.0 (procedural)',
  },
  {
    id: 'metal-trim-roughness',
    kind: 'procedural',
    colorSpace: 'linear',
    worldScaleMeters: 1.0,
    description: 'Brushed metal trim anisotropic-style roughness map',
    license: 'CC0-1.0 (procedural)',
  },
];

export function validateAssetManifest(manifest: readonly TextureAssetEntry[]): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  if (manifest.length === 0) {
    errors.push('Manifest must not be empty.');
  }

  for (const entry of manifest) {
    if (!entry.id.trim()) {
      errors.push('Asset entry has empty id.');
    } else if (seenIds.has(entry.id)) {
      errors.push(`Duplicate asset id: "${entry.id}".`);
    } else {
      seenIds.add(entry.id);
    }

    if (entry.worldScaleMeters <= 0 || !Number.isFinite(entry.worldScaleMeters)) {
      errors.push(`Asset "${entry.id}" has invalid worldScaleMeters.`);
    }
    if (!entry.license.trim()) {
      errors.push(`Asset "${entry.id}" is missing license.`);
    }
  }

  return errors;
}
