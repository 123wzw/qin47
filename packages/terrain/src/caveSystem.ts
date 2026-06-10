import { NoiseGenerator } from "@terrain-forge/noise";
import { CaveConfig, clamp } from "@terrain-forge/shared";

export class CaveSystem {
  private noise: NoiseGenerator;
  private config: CaveConfig;

  constructor(config: CaveConfig, seed: number = 0) {
    this.config = config;
    this.noise = new NoiseGenerator(seed + 5000);
  }

  isCave(worldX: number, worldY: number, worldZ: number, surfaceHeight: number): boolean {
    if (!this.config.enabled) return false;

    const { minHeight, maxHeight, density, frequency, thickness } = this.config;

    const minY = surfaceHeight * minHeight;
    const maxY = surfaceHeight * maxHeight;

    if (worldY < minY || worldY > maxY) return false;

    const heightFactor = this.getHeightFactor(worldY, minY, maxY, surfaceHeight);

    const caveNoise = this.sampleCaveNoise(
      worldX * frequency,
      worldY * frequency,
      worldZ * frequency
    );

    const threshold = (1 - density) * heightFactor;

    return caveNoise > threshold && caveNoise < threshold + thickness;
  }

  getCaveDensity(worldX: number, worldY: number, worldZ: number, surfaceHeight: number): number {
    if (!this.config.enabled) return 0;

    const { minHeight, maxHeight, density, frequency } = this.config;

    const minY = surfaceHeight * minHeight;
    const maxY = surfaceHeight * maxHeight;

    if (worldY < minY || worldY > maxY) return 0;

    const heightFactor = this.getHeightFactor(worldY, minY, maxY, surfaceHeight);

    const caveNoise = this.sampleCaveNoise(
      worldX * frequency,
      worldY * frequency,
      worldZ * frequency
    );

    const threshold = 1 - density * heightFactor;
    const caveAmount = clamp((caveNoise - threshold) * 5, 0, 1);

    return caveAmount;
  }

  generateCaveColumn(
    worldX: number,
    worldZ: number,
    surfaceHeight: number,
    resolution: number = 1
  ): { heights: number[]; isCave: boolean[] } {
    const heights: number[] = [];
    const isCave: boolean[] = [];
    const steps = Math.ceil(surfaceHeight / resolution);

    for (let i = 0; i <= steps; i++) {
      const y = i * resolution;
      heights.push(y);
      isCave.push(this.isCave(worldX, y, worldZ, surfaceHeight));
    }

    return { heights, isCave };
  }

  private sampleCaveNoise(x: number, y: number, z: number): number {
    const noise1 = this.noise.fbm3D(x, y, z, "simplex", 4, 0.5, 2.0, 1.0, 1.0);

    const warpX = this.noise.fbm3D(x * 0.5, y * 0.5, z * 0.5, "perlin", 2, 0.5, 2.0) * 0.3;
    const warpY = this.noise.fbm3D(x * 0.5 + 100, y * 0.5 + 100, z * 0.5, "perlin", 2, 0.5, 2.0) * 0.3;
    const warpZ = this.noise.fbm3D(x * 0.5 + 200, y * 0.5 + 300, z * 0.5, "perlin", 2, 0.5, 2.0) * 0.3;

    const noise2 = this.noise.fbm3D(
      x * 2.5 + warpX,
      y * 2.5 + warpY,
      z * 2.5 + warpZ,
      "simplex",
      3,
      0.5,
      2.0,
      1.0,
      1.0
    );

    let combined = noise1 * 0.6 + noise2 * 0.4;
    combined = combined * 0.5 + 0.5;

    return clamp(combined, 0, 1);
  }

  private getHeightFactor(y: number, minY: number, maxY: number, surface: number): number {
    const upperZone = surface * 0.7;
    const lowerZone = surface * 0.3;

    if (y < lowerZone) {
      return clamp(y / lowerZone, 0.1, 1);
    } else if (y > upperZone) {
      return clamp(1 - (y - upperZone) / (surface - upperZone), 0.2, 1);
    }

    return 1;
  }

  getConfig(): CaveConfig {
    return this.config;
  }

  setConfig(config: CaveConfig): void {
    this.config = config;
  }
}
