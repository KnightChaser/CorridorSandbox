import { describe, expect, it } from 'vitest';
import { CORRIDOR_TEXTURE_MANIFEST, validateAssetManifest } from '../src/assets/manifest';
import { CORRIDOR_LIGHT_ZONES } from '../src/engine/rendering/lighting';
import { QUALITY_SETTINGS } from '../src/engine/rendering/quality';

describe('Asset manifest and lighting zones', () => {
  it('validates CORRIDOR_TEXTURE_MANIFEST entries and color spaces', () => {
    const errors = validateAssetManifest(CORRIDOR_TEXTURE_MANIFEST);
    expect(errors).toEqual([]);

    const albedoEntries = CORRIDOR_TEXTURE_MANIFEST.filter((e) => e.id.endsWith('-albedo'));
    const dataEntries = CORRIDOR_TEXTURE_MANIFEST.filter(
      (e) => e.id.endsWith('-roughness') || e.id.endsWith('-bump'),
    );
    expect(albedoEntries.every((e) => e.colorSpace === 'srgb')).toBe(true);
    expect(dataEntries.every((e) => e.colorSpace === 'linear')).toBe(true);
  });

  it('defines 5 spaced main corridor light zones plus alcove and quality presets', () => {
    const mainZones = CORRIDOR_LIGHT_ZONES.filter((z) => z.id !== 'light-fixture-alcove');
    expect(mainZones).toHaveLength(5);

    const zPositions = new Set(mainZones.map((z) => z.position.z));
    expect(zPositions.size).toBe(5);

    expect(QUALITY_SETTINGS.low.shadowsEnabled).toBe(false);
    expect(QUALITY_SETTINGS.medium.shadowsEnabled).toBe(true);
    expect(QUALITY_SETTINGS.high.shadowsEnabled).toBe(true);
  });
});
