export interface Vec2 {
  readonly u: number;
  readonly v: number;
}

export interface Fracture2DOptions {
  readonly halfU: number;
  readonly halfV: number;
  readonly impactU: number;
  readonly impactV: number;
  readonly targetCount: number;
  readonly seed: number;
}

export interface FractureCell {
  readonly vertices: readonly Vec2[];
  readonly centroid: Vec2;
  readonly area: number;
}

export interface Fracture2DResult {
  readonly cells: readonly FractureCell[];
  readonly totalArea: number;
  readonly seed: number;
  readonly impactLocal: Vec2;
}

export function hashSeed(...parts: Array<string | number>): number {
  let h = 2166136261 >>> 0;
  for (const part of parts) {
    const str = String(part);
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clipPolygonHalfPlane(
  poly: Vec2[],
  nx: number,
  ny: number,
  d: number,
): Vec2[] {
  if (poly.length === 0) return poly;
  const out: Vec2[] = [];
  const eps = 1e-7;

  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = nx * a.u + ny * a.v - d;
    const db = nx * b.u + ny * b.v - d;
    const aIn = da <= eps;
    const bIn = db <= eps;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({ u: a.u + t * (b.u - a.u), v: a.v + t * (b.v - a.v) });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({ u: a.u + t * (b.u - a.u), v: a.v + t * (b.v - a.v) });
      out.push(b);
    }
  }

  return out;
}

function polygonAreaAndCentroid(poly: readonly Vec2[]): { area: number; centroid: Vec2 } {
  let crossSum = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const cross = a.u * b.v - b.u * a.v;
    crossSum += cross;
    cx += (a.u + b.u) * cross;
    cy += (a.v + b.v) * cross;
  }

  const area = Math.abs(crossSum) * 0.5;
  if (area < 1e-8) {
    return { area: 0, centroid: { u: 0, v: 0 } };
  }
  const factor = 1 / (3 * crossSum);
  return {
    area,
    centroid: { u: cx * factor, v: cy * factor },
  };
}

export function generateFracture2D(options: Fracture2DOptions): Fracture2DResult {
  const halfU = Math.max(0.02, options.halfU);
  const halfV = Math.max(0.02, options.halfV);
  const impactU = Math.max(-halfU, Math.min(halfU, options.impactU));
  const impactV = Math.max(-halfV, Math.min(halfV, options.impactV));
  const count = Math.max(4, Math.floor(options.targetCount));
  const rand = createRng(options.seed);

  const sites: Vec2[] = [];
  const pushUniqueSite = (u: number, v: number): void => {
    for (const s of sites) {
      const du = s.u - u;
      const dv = s.v - v;
      if (du * du + dv * dv < 1e-5) return;
    }
    sites.push({ u, v });
  };

  const nearCount = Math.max(2, Math.floor(count * 0.6));
  const maxR = Math.hypot(halfU * 2, halfV * 2) * 0.75;

  for (let i = 0; i < nearCount; i += 1) {
    const angle = rand() * Math.PI * 2;
    const radius = maxR * Math.pow(rand(), 1.6);
    const u = Math.max(-halfU * 0.98, Math.min(halfU * 0.98, impactU + Math.cos(angle) * radius));
    const v = Math.max(-halfV * 0.98, Math.min(halfV * 0.98, impactV + Math.sin(angle) * radius));
    pushUniqueSite(u, v);
  }

  for (let i = nearCount; i < count; i += 1) {
    pushUniqueSite(
      (rand() * 2 - 1) * halfU * 0.98,
      (rand() * 2 - 1) * halfV * 0.98,
    );
  }

  const baseRect: Vec2[] = [
    { u: -halfU, v: -halfV },
    { u: halfU, v: -halfV },
    { u: halfU, v: halfV },
    { u: -halfU, v: halfV },
  ];

  const cells: FractureCell[] = [];
  let totalArea = 0;

  for (let i = 0; i < sites.length; i += 1) {
    const si = sites[i];
    let poly = baseRect;

    for (let j = 0; j < sites.length; j += 1) {
      if (i === j) continue;
      const sj = sites[j];
      const nx = sj.u - si.u;
      const ny = sj.v - si.v;
      const lenSq = nx * nx + ny * ny;
      if (lenSq < 1e-10) continue;
      const midU = (si.u + sj.u) * 0.5;
      const midV = (si.v + sj.v) * 0.5;
      const d = nx * midU + ny * midV;
      poly = clipPolygonHalfPlane(poly, nx, ny, d);
      if (poly.length < 3) break;
    }

    if (poly.length < 3) continue;
    const { area, centroid } = polygonAreaAndCentroid(poly);
    if (area < 1e-7) continue;

    const localVertices = poly.map((p) => ({
      u: p.u - centroid.u,
      v: p.v - centroid.v,
    }));

    cells.push({
      vertices: localVertices,
      centroid,
      area,
    });
    totalArea += area;
  }

  return {
    cells,
    totalArea,
    seed: options.seed,
    impactLocal: { u: impactU, v: impactV },
  };
}
