export type QualityPreset = 'low' | 'medium' | 'high';

export interface QualityConfig {
  readonly maxPixelRatio: number;
  readonly shadowsEnabled: boolean;
  readonly shadowMapSize: number;
  readonly maxShadowLights: number;
}

export const QUALITY_SETTINGS: Record<QualityPreset, QualityConfig> = {
  low: {
    maxPixelRatio: 1,
    shadowsEnabled: false,
    shadowMapSize: 512,
    maxShadowLights: 0,
  },
  medium: {
    maxPixelRatio: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    maxShadowLights: 2,
  },
  high: {
    maxPixelRatio: 2,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    maxShadowLights: 5,
  },
};
