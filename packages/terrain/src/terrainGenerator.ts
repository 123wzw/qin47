import { HeightMapGenerator } from "./heightMapGenerator";
import { BiomeSystem } from "./biomeSystem";
import { CaveSystem } from "./caveSystem";
import {
  TerrainTile,
  TerrainGeneratorConfig,
  HeightMapData,
  NormalMapData,
  ColorRGB,
  clamp
} from "@terrain-forge/shared";

export class TerrainGenerator {
  private config: TerrainGeneratorConfig;
  private heightMapGen: HeightMapGenerator;
  private biomeSystem: BiomeSystem;
  private caveSystem: CaveSystem;

  constructor(config: TerrainGeneratorConfig) {
    this.config = config;
    this.heightMapGen = new HeightMapGenerator(config);
    this.biomeSystem = new BiomeSystem(config.biomes);
    this.caveSystem = new CaveSystem(config.caveConfig, config.seed);
  }

  generateTile(tileX: number, tileZ: number, size: number, lod: number = 0): TerrainTile {
    const step = Math.pow(2, lod);
    const resolution = Math.floor(size / step) + 1;
    const worldSize = size;

    const heightMap = new Float32Array(resolution * resolution);
    const normalMap = new Float32Array(resolution * resolution * 3);
    const biomeMap = new Uint8Array(resolution * resolution);
    const waterMap = new Float32Array(resolution * resolution);
    const caveMap = new Uint8Array(resolution * resolution);

    const worldOffsetX = tileX * size;
    const worldOffsetZ = tileZ * size;

    for (let z = 0; z < resolution; z++) {
      for (let x = 0; x < resolution; x++) {
        const worldX = worldOffsetX + x * step;
        const worldZ = worldOffsetZ + z * step;
        const idx = z * resolution + x;

        const height = this.heightMapGen.generateHeight(worldX, worldZ);
        heightMap[idx] = height;

        const moisture = this.heightMapGen.generateMoisture(worldX, worldZ);
        const temperature = this.heightMapGen.generateTemperature(worldX, worldZ);

        const biome = this.biomeSystem.getBiomeAt(height, moisture, temperature, this.config.maxHeight);
        const biomeIndex = this.biomeSystem.getBiomes().findIndex(b => b.id === biome.id);
        biomeMap[idx] = Math.max(0, biomeIndex);

        const waterLevel = this.config.seaLevel;
        waterMap[idx] = Math.max(0, waterLevel - height);

        const caveDensity = this.caveSystem.getCaveDensity(worldX, height * 0.5, worldZ, height);
        caveMap[idx] = caveDensity > 0.5 ? 1 : 0;
      }
    }

    this.calculateNormals(heightMap, normalMap, resolution, step);

    return {
      x: tileX,
      z: tileZ,
      size: worldSize,
      lod,
      heightMap,
      normalMap,
      biomeMap,
      waterMap,
      caveMap,
      timestamp: Date.now()
    };
  }

  generateHeightMap(
    startX: number,
    startZ: number,
    width: number,
    height: number,
    scale: number = 1
  ): HeightMapData {
    const data = new Float32Array(width * height);

    for (let z = 0; z < height; z++) {
      for (let x = 0; x < width; x++) {
        const worldX = startX + x * scale;
        const worldZ = startZ + z * scale;
        const idx = z * width + x;
        data[idx] = this.heightMapGen.generateHeight(worldX, worldZ);
      }
    }

    return { width, height, scale, data };
  }

  generateNormalMap(heightMap: HeightMapData): NormalMapData {
    const { width, height, data, scale } = heightMap;
    const normalData = new Float32Array(width * height * 3);

    for (let z = 0; z < height; z++) {
      for (let x = 0; x < width; x++) {
        const idx = z * width + x;

        const hL = x > 0 ? data[idx - 1] : data[idx];
        const hR = x < width - 1 ? data[idx + 1] : data[idx];
        const hD = z > 0 ? data[idx - width] : data[idx];
        const hU = z < height - 1 ? data[idx + width] : data[idx];

        const dx = (hR - hL) / (2 * scale);
        const dz = (hU - hD) / (2 * scale);

        const nx = -dx;
        const ny = 1;
        const nz = -dz;

        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

        normalData[idx * 3] = nx / len;
        normalData[idx * 3 + 1] = ny / len;
        normalData[idx * 3 + 2] = nz / len;
      }
    }

    return { width, height, data: normalData };
  }

  generateColorMap(heightMap: HeightMapData): { width: number; height: number; data: Uint8ClampedArray } {
    const { width, height, data, scale } = heightMap;
    const colorData = new Uint8ClampedArray(width * height * 4);

    for (let z = 0; z < height; z++) {
      for (let x = 0; x < width; x++) {
        const worldX = x * scale;
        const worldZ = z * scale;
        const idx = z * width + x;
        const h = data[idx];

        const moisture = this.heightMapGen.generateMoisture(worldX, worldZ);
        const temperature = this.heightMapGen.generateTemperature(worldX, worldZ);
        const color = this.biomeSystem.getBiomeColor(h, moisture, temperature, this.config.maxHeight);

        colorData[idx * 4] = Math.floor(color.r * 255);
        colorData[idx * 4 + 1] = Math.floor(color.g * 255);
        colorData[idx * 4 + 2] = Math.floor(color.b * 255);
        colorData[idx * 4 + 3] = 255;
      }
    }

    return { width, height, data: colorData };
  }

  private calculateNormals(
    heightMap: Float32Array,
    normalMap: Float32Array,
    resolution: number,
    step: number
  ): void {
    for (let z = 0; z < resolution; z++) {
      for (let x = 0; x < resolution; x++) {
        const idx = z * resolution + x;

        const xMinus = x > 0 ? heightMap[idx - 1] : heightMap[idx];
        const xPlus = x < resolution - 1 ? heightMap[idx + 1] : heightMap[idx];
        const zMinus = z > 0 ? heightMap[idx - resolution] : heightMap[idx];
        const zPlus = z < resolution - 1 ? heightMap[idx + resolution] : heightMap[idx];

        const dx = (xPlus - xMinus) / (2 * step);
        const dz = (zPlus - zMinus) / (2 * step);

        const nx = -dx;
        const ny = 1.0;
        const nz = -dz;

        const length = Math.sqrt(nx * nx + ny * ny + nz * nz);

        normalMap[idx * 3] = nx / length;
        normalMap[idx * 3 + 1] = ny / length;
        normalMap[idx * 3 + 2] = nz / length;
      }
    }
  }

  getConfig(): TerrainGeneratorConfig {
    return this.config;
  }

  setConfig(config: TerrainGeneratorConfig): void {
    this.config = config;
    this.heightMapGen = new HeightMapGenerator(config);
    this.biomeSystem = new BiomeSystem(config.biomes);
    this.caveSystem = new CaveSystem(config.caveConfig, config.seed);
  }

  getHeightMapGenerator(): HeightMapGenerator {
    return this.heightMapGen;
  }

  getBiomeSystem(): BiomeSystem {
    return this.biomeSystem;
  }

  getCaveSystem(): CaveSystem {
    return this.caveSystem;
  }
}
