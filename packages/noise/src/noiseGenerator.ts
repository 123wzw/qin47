import { PerlinNoise } from "./perlin";
import { SimplexNoise } from "./simplex";
import { WorleyNoise } from "./worley";
import { NoiseLayerConfig } from "@terrain-forge/shared";

export type NoiseType = "perlin" | "simplex" | "worley";

export interface NoiseSample2D {
  value: number;
  perlin: number;
  simplex: number;
  worley: number;
}

export class NoiseGenerator {
  private perlin: PerlinNoise;
  private simplex: SimplexNoise;
  private worley: WorleyNoise;
  private seed: number;

  constructor(seed: number = 0) {
    this.seed = seed;
    this.perlin = new PerlinNoise(seed);
    this.simplex = new SimplexNoise(seed + 1000);
    this.worley = new WorleyNoise(seed + 2000);
  }

  reseed(seed: number): void {
    this.seed = seed;
    this.perlin.reseed(seed);
    this.simplex.reseed(seed + 1000);
    this.worley.reseed(seed + 2000);
  }

  getSeed(): number {
    return this.seed;
  }

  sample2D(x: number, y: number): NoiseSample2D {
    return {
      value: this.simplex.noise2D(x, y),
      perlin: this.perlin.noise2D(x, y),
      simplex: this.simplex.noise2D(x, y),
      worley: this.worley.noise2D(x, y)
    };
  }

  fbm2D(
    x: number,
    y: number,
    type: NoiseType,
    octaves: number,
    persistence: number = 0.5,
    lacunarity: number = 2.0,
    frequency: number = 1.0,
    amplitude: number = 1.0
  ): number {
    switch (type) {
      case "perlin":
        return this.perlin.fbm2D(x * frequency, y * frequency, octaves, persistence, lacunarity) * amplitude;
      case "simplex":
        return this.simplex.fbm2D(x * frequency, y * frequency, octaves, persistence, lacunarity) * amplitude;
      case "worley":
        return this.worley.fbm2D(x * frequency, y * frequency, octaves, persistence, lacunarity) * amplitude;
      default:
        return 0;
    }
  }

  fbm3D(
    x: number,
    y: number,
    z: number,
    type: NoiseType,
    octaves: number,
    persistence: number = 0.5,
    lacunarity: number = 2.0,
    frequency: number = 1.0,
    amplitude: number = 1.0
  ): number {
    switch (type) {
      case "perlin":
        return this.perlin.fbm3D(x * frequency, y * frequency, z * frequency, octaves, persistence, lacunarity) * amplitude;
      case "simplex":
        return this.simplex.fbm3D(x * frequency, y * frequency, z * frequency, octaves, persistence, lacunarity) * amplitude;
      case "worley":
        return 0;
      default:
        return 0;
    }
  }

  ridge2D(
    x: number,
    y: number,
    type: NoiseType,
    octaves: number,
    persistence: number = 0.5,
    lacunarity: number = 2.0,
    frequency: number = 1.0,
    amplitude: number = 1.0,
    offset: number = 1.0,
    gain: number = 2.0
  ): number {
    let value = 0;
    let amp = amplitude;
    let freq = frequency;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      let noiseVal = this.singleNoise2D(x * freq, y * freq, type);
      noiseVal = Math.abs(noiseVal);
      noiseVal = offset - noiseVal;
      noiseVal = Math.pow(noiseVal, gain);
      value += noiseVal * amp;
      maxValue += amp;
      amp *= persistence;
      freq *= lacunarity;
    }

    return value / maxValue;
  }

  billow2D(
    x: number,
    y: number,
    type: NoiseType,
    octaves: number,
    persistence: number = 0.5,
    lacunarity: number = 2.0,
    frequency: number = 1.0,
    amplitude: number = 1.0
  ): number {
    let value = 0;
    let amp = amplitude;
    let freq = frequency;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      let noiseVal = this.singleNoise2D(x * freq, y * freq, type);
      noiseVal = Math.abs(noiseVal) * 2 - 1;
      value += noiseVal * amp;
      maxValue += amp;
      amp *= persistence;
      freq *= lacunarity;
    }

    return value / maxValue;
  }

  layeredNoise2D(
    x: number,
    y: number,
    layers: NoiseLayerConfig[]
  ): number {
    let totalValue = 0;
    let totalWeight = 0;

    for (const layer of layers) {
      const value = this.fbm2D(
        x,
        y,
        layer.type as NoiseType,
        layer.octaves,
        layer.persistence,
        layer.lacunarity,
        layer.frequency,
        layer.amplitude
      );
      const offset = layer.offset || 0;
      totalValue += (value + offset) * layer.weight;
      totalWeight += layer.weight;
    }

    if (totalWeight === 0) return 0;
    return totalValue / totalWeight;
  }

  worleyVoronoi2D(x: number, y: number, jitter: number = 1.0) {
    return this.worley.voronoi2D(x, y, jitter);
  }

  worleyVoronoi3D(x: number, y: number, z: number, jitter: number = 1.0) {
    return this.worley.voronoi3D(x, y, z, jitter);
  }

  cellular2D(x: number, y: number, jitter: number = 1.0): number {
    return this.worley.cellular2D(x, y, jitter);
  }

  private singleNoise2D(x: number, y: number, type: NoiseType): number {
    switch (type) {
      case "perlin":
        return this.perlin.noise2D(x, y);
      case "simplex":
        return this.simplex.noise2D(x, y);
      case "worley":
        return this.worley.noise2D(x, y);
      default:
        return 0;
    }
  }
}
