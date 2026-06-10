import { NoiseGenerator } from "@terrain-forge/noise";
import { smoothstep, clamp, lerp, TerrainGeneratorConfig } from "@terrain-forge/shared";

export class HeightMapGenerator {
  private noise: NoiseGenerator;
  private config: TerrainGeneratorConfig;

  constructor(config: TerrainGeneratorConfig) {
    this.config = config;
    this.noise = new NoiseGenerator(config.seed);
  }

  generateHeight(worldX: number, worldZ: number): number {
    const { maxHeight, seaLevel } = this.config;

    const continentNoise = this.generateContinentNoise(worldX, worldZ);
    const mountainNoise = this.generateMountainNoise(worldX, worldZ);
    const detailNoise = this.generateDetailNoise(worldX, worldZ);

    let height = continentNoise;

    const mountainMask = this.getMountainMask(continentNoise);
    height = lerp(height, mountainNoise, mountainMask);

    height += detailNoise * 0.1;
    height = smoothstep(seaLevel / maxHeight * 0.5, 1.0, height);

    const shelfFactor = this.getContinentShelfFactor(continentNoise);
    height = lerp(seaLevel / maxHeight * 0.3, height, shelfFactor);

    return clamp(height * maxHeight, 0, maxHeight);
  }

  generateMoisture(worldX: number, worldZ: number): number {
    return this.noise.fbm2D(
      worldX * 0.002,
      worldZ * 0.002,
      "simplex",
      4,
      0.5,
      2.0,
      1.0,
      1.0
    ) * 0.5 + 0.5;
  }

  generateTemperature(worldX: number, worldZ: number): number {
    const latitudeNoise = this.noise.fbm2D(worldX * 0.0005, worldZ * 0.0005, "simplex", 1);
    const baseTemp = 0.5 + latitudeNoise * 0.3;
    return clamp(baseTemp, 0, 1);
  }

  private generateContinentNoise(x: number, z: number): number {
    const largeScale = this.noise.fbm2D(
      x * 0.0008,
      z * 0.0008,
      "simplex",
      4,
      0.5,
      2.0,
      1.0,
      1.0
    );

    const mediumScale = this.noise.fbm2D(
      x * 0.003,
      z * 0.003,
      "perlin",
      3,
      0.6,
      2.0,
      1.0,
      0.5
    );

    let value = largeScale * 0.7 + mediumScale * 0.3;
    value = value * 0.5 + 0.5;
    value = Math.pow(value, 1.3);

    return clamp(value, 0, 1);
  }

  private generateMountainNoise(x: number, z: number): number {
    const ridgeNoise = this.noise.ridge2D(
      x * 0.008,
      z * 0.008,
      "simplex",
      6,
      0.5,
      2.1,
      1.0,
      1.0,
      0.9,
      2.0
    );

    const warpX = this.noise.fbm2D(x * 0.002, z * 0.002, "perlin", 3, 0.5, 2.0) * 100;
    const warpZ = this.noise.fbm2D(x * 0.002 + 100, z * 0.002 + 100, "perlin", 3, 0.5, 2.0) * 100;

    const detailedMountain = this.noise.ridge2D(
      (x + warpX) * 0.02,
      (z + warpZ) * 0.02,
      "simplex",
      5,
      0.55,
      2.0,
      1.0,
      1.0,
      0.8,
      2.2
    );

    let value = ridgeNoise * 0.6 + detailedMountain * 0.4;
    return clamp(value, 0, 1);
  }

  private generateDetailNoise(x: number, z: number): number {
    return this.noise.fbm2D(
      x * 0.05,
      z * 0.05,
      "simplex",
      4,
      0.5,
      2.0,
      1.0,
      1.0
    );
  }

  private getMountainMask(continentHeight: number): number {
    return smoothstep(0.45, 0.8, continentHeight);
  }

  private getContinentShelfFactor(height: number): number {
    const { seaLevel, maxHeight } = this.config;
    const normalizedSeaLevel = seaLevel / maxHeight;
    return smoothstep(normalizedSeaLevel * 0.3, normalizedSeaLevel * 0.8, height);
  }

  getNoiseGenerator(): NoiseGenerator {
    return this.noise;
  }

  getConfig(): TerrainGeneratorConfig {
    return this.config;
  }
}
