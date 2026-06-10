import { mulberry32 } from "./noiseUtils";

export interface WorleyResult {
  f1: number;
  f2: number;
  f3: number;
  cellX: number;
  cellY: number;
  cellZ: number;
  cellId: number;
}

export class WorleyNoise {
  private seed: number;
  private random: () => number;

  constructor(seed: number = 0) {
    this.seed = seed;
    this.random = mulberry32(seed);
  }

  reseed(seed: number): void {
    this.seed = seed;
    this.random = mulberry32(seed);
  }

  noise2D(x: number, y: number, distanceType: "euclidean" | "manhattan" | "chebyshev" = "euclidean"): number {
    return this.voronoi2D(x, y, 1, distanceType).f1;
  }

  noise3D(x: number, y: number, z: number): number {
    return this.voronoi3D(x, y, z, 1).f1;
  }

  voronoi2D(
    x: number,
    y: number,
    jitter: number = 1.0,
    distanceType: "euclidean" | "manhattan" | "chebyshev" = "euclidean"
  ): WorleyResult {
    const result: WorleyResult = {
      f1: Infinity,
      f2: Infinity,
      f3: Infinity,
      cellX: 0,
      cellY: 0,
      cellZ: 0,
      cellId: 0
    };

    const cellX = Math.floor(x);
    const cellY = Math.floor(y);

    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const cx = cellX + i;
        const cy = cellY + j;

        const pointX = cx + this.hash2(cx, cy, 0) * jitter;
        const pointY = cy + this.hash2(cx, cy, 1) * jitter;

        let dist: number;
        switch (distanceType) {
          case "manhattan":
            dist = Math.abs(x - pointX) + Math.abs(y - pointY);
            break;
          case "chebyshev":
            dist = Math.max(Math.abs(x - pointX), Math.abs(y - pointY));
            break;
          default:
            dist = Math.sqrt((x - pointX) ** 2 + (y - pointY) ** 2);
        }

        if (dist < result.f1) {
          result.f3 = result.f2;
          result.f2 = result.f1;
          result.f1 = dist;
          result.cellX = pointX;
          result.cellY = pointY;
          result.cellId = this.cellId(cx, cy);
        } else if (dist < result.f2) {
          result.f3 = result.f2;
          result.f2 = dist;
        } else if (dist < result.f3) {
          result.f3 = dist;
        }
      }
    }

    return result;
  }

  voronoi3D(
    x: number,
    y: number,
    z: number,
    jitter: number = 1.0
  ): WorleyResult {
    const result: WorleyResult = {
      f1: Infinity,
      f2: Infinity,
      f3: Infinity,
      cellX: 0,
      cellY: 0,
      cellZ: 0,
      cellId: 0
    };

    const cellX = Math.floor(x);
    const cellY = Math.floor(y);
    const cellZ = Math.floor(z);

    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const cx = cellX + i;
          const cy = cellY + j;
          const cz = cellZ + k;

          const pointX = cx + this.hash3(cx, cy, cz, 0) * jitter;
          const pointY = cy + this.hash3(cx, cy, cz, 1) * jitter;
          const pointZ = cz + this.hash3(cx, cy, cz, 2) * jitter;

          const dist = Math.sqrt(
            (x - pointX) ** 2 +
            (y - pointY) ** 2 +
            (z - pointZ) ** 2
          );

          if (dist < result.f1) {
            result.f3 = result.f2;
            result.f2 = result.f1;
            result.f1 = dist;
            result.cellX = pointX;
            result.cellY = pointY;
            result.cellZ = pointZ;
            result.cellId = this.cellId3(cx, cy, cz);
          } else if (dist < result.f2) {
            result.f3 = result.f2;
            result.f2 = dist;
          } else if (dist < result.f3) {
            result.f3 = dist;
          }
        }
      }
    }

    return result;
  }

  fbm2D(
    x: number,
    y: number,
    octaves: number,
    persistence: number = 0.5,
    lacunarity: number = 2.0
  ): number {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      value += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return value / maxValue;
  }

  cellular2D(x: number, y: number, jitter: number = 1.0): number {
    const v = this.voronoi2D(x, y, jitter);
    return v.f2 - v.f1;
  }

  private hash2(x: number, y: number, channel: number): number {
    let h = x * 374761393 + y * 668265263 + this.seed * 2147483647 + channel * 1274126177;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return ((h >>> 0) % 10000) / 10000;
  }

  private hash3(x: number, y: number, z: number, channel: number): number {
    let h = x * 374761393 + y * 668265263 + z * 2246822519 + this.seed * 2147483647 + channel * 1274126177;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return ((h >>> 0) % 10000) / 10000;
  }

  private cellId(x: number, y: number): number {
    let h = x * 374761393 + y * 668265263 + this.seed * 2147483647;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return h >>> 0;
  }

  private cellId3(x: number, y: number, z: number): number {
    let h = x * 374761393 + y * 668265263 + z * 2246822519 + this.seed * 2147483647;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return h >>> 0;
  }
}
