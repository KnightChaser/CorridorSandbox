import { describe, expect, it } from 'vitest';
import { generateFracture2D } from '../src/engine/destruction/fracture2d';

describe('Task 16 — Pure 2D Voronoi glass fracture', () => {
  it('conserves pane area within 1% and keeps all vertices finite and within bounds', () => {
    const cases = [
      { halfU: 1.14, halfV: 0.64, impactU: 0, impactV: 0, targetCount: 42, seed: 101 },
      { halfU: 0.46, halfV: 0.72, impactU: 0.45, impactV: -0.7, targetCount: 26, seed: 202 },
      { halfU: 0.29, halfV: 0.37, impactU: -2.0, impactV: 2.0, targetCount: 16, seed: 303 },
    ];

    for (const c of cases) {
      const res = generateFracture2D(c);
      const expectedArea = 4 * c.halfU * c.halfV;
      expect(res.cells.length).toBeGreaterThanOrEqual(8);
      expect(Math.abs(res.totalArea - expectedArea) / expectedArea).toBeLessThan(0.01);

      for (const cell of res.cells) {
        expect(cell.area).toBeGreaterThan(0);
        expect(cell.vertices.length).toBeGreaterThanOrEqual(3);
        for (const v of cell.vertices) {
          const worldU = cell.centroid.u + v.u;
          const worldV = cell.centroid.v + v.v;
          expect(Number.isFinite(worldU)).toBe(true);
          expect(Number.isFinite(worldV)).toBe(true);
          expect(Math.abs(worldU)).toBeLessThanOrEqual(c.halfU + 1e-5);
          expect(Math.abs(worldV)).toBeLessThanOrEqual(c.halfV + 1e-5);
        }
      }
    }
  });

  it('is deterministic for identical inputs and varies with seed and impact point', () => {
    const base = { halfU: 1.14, halfV: 0.64, impactU: 0, impactV: 0, targetCount: 42, seed: 4242 };
    const a = generateFracture2D(base);
    const b = generateFracture2D(base);
    expect(a).toEqual(b);

    const diffSeed = generateFracture2D({ ...base, seed: 9999 });
    expect(diffSeed.cells.map((c) => c.centroid)).not.toEqual(a.cells.map((c) => c.centroid));

    const diffImpact = generateFracture2D({ ...base, impactU: 0.9, impactV: 0.5 });
    expect(diffImpact.cells.map((c) => c.centroid)).not.toEqual(a.cells.map((c) => c.centroid));
  });

  it('produces statistically smaller cells near the impact point than far from it', () => {
    let nearSum = 0;
    let nearCount = 0;
    let farSum = 0;
    let farCount = 0;

    for (let seed = 1; seed <= 10; seed += 1) {
      const res = generateFracture2D({
        halfU: 1.14,
        halfV: 0.64,
        impactU: -0.6,
        impactV: 0.2,
        targetCount: 42,
        seed,
      });

      for (const cell of res.cells) {
        const dist = Math.hypot(
          cell.centroid.u - res.impactLocal.u,
          cell.centroid.v - res.impactLocal.v,
        );
        if (dist < 0.45) {
          nearSum += cell.area;
          nearCount += 1;
        } else if (dist > 0.9) {
          farSum += cell.area;
          farCount += 1;
        }
      }
    }

    expect(nearCount).toBeGreaterThan(0);
    expect(farCount).toBeGreaterThan(0);
    expect(nearSum / nearCount).toBeLessThan(farSum / farCount);
  });
});
