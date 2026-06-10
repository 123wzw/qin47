import { Biome, ColorRGB, clamp } from "@terrain-forge/shared";

export interface BiomeSample {
  biome: Biome;
  blendFactor: number;
}

export class BiomeSystem {
  private biomes: Biome[];

  constructor(biomes: Biome[] = []) {
    this.biomes = biomes.length > 0 ? biomes : this.getDefaultBiomes();
  }

  getBiomes(): Biome[] {
    return this.biomes;
  }

  addBiome(biome: Biome): void {
    this.biomes.push(biome);
  }

  removeBiome(id: string): void {
    const index = this.biomes.findIndex(b => b.id === id);
    if (index !== -1) {
      this.biomes.splice(index, 1);
    }
  }

  getBiomeAt(height: number, moisture: number, temperature: number, maxHeight: number): Biome {
    const normalizedHeight = clamp(height / maxHeight, 0, 1);

    let bestBiome = this.biomes[0];
    let bestScore = Infinity;

    for (const biome of this.biomes) {
      const heightScore = this.calculateDimensionScore(
        normalizedHeight,
        biome.minHeight,
        biome.maxHeight
      );
      const moistureScore = this.calculateDimensionScore(
        moisture,
        biome.minMoisture,
        biome.maxMoisture
      );
      const tempScore = this.calculateTemperatureScore(temperature, biome);

      const totalScore = heightScore * 2 + moistureScore * 1.5 + tempScore;

      if (totalScore < bestScore) {
        bestScore = totalScore;
        bestBiome = biome;
      }
    }

    return bestBiome;
  }

  getBlendedBiomes(
    height: number,
    moisture: number,
    temperature: number,
    maxHeight: number,
    blendRange: number = 0.1
  ): BiomeSample[] {
    const normalizedHeight = clamp(height / maxHeight, 0, 1);
    const results: BiomeSample[] = [];

    for (const biome of this.biomes) {
      const heightScore = this.calculateDimensionScore(
        normalizedHeight,
        biome.minHeight,
        biome.maxHeight
      );
      const moistureScore = this.calculateDimensionScore(
        moisture,
        biome.minMoisture,
        biome.maxMoisture
      );
      const tempScore = this.calculateTemperatureScore(temperature, biome);

      const totalScore = heightScore * 2 + moistureScore * 1.5 + tempScore;

      if (totalScore < blendRange * 3) {
        const factor = 1 - (totalScore / (blendRange * 3));
        results.push({ biome, blendFactor: factor });
      }
    }

    if (results.length === 0) {
      const best = this.getBiomeAt(height, moisture, temperature, maxHeight);
      results.push({ biome: best, blendFactor: 1 });
    }

    const totalFactor = results.reduce((sum, r) => sum + r.blendFactor, 0);
    results.forEach(r => r.blendFactor /= totalFactor);

    return results.sort((a, b) => b.blendFactor - a.blendFactor);
  }

  getBiomeColor(
    height: number,
    moisture: number,
    temperature: number,
    maxHeight: number
  ): ColorRGB {
    const biomes = this.getBlendedBiomes(height, moisture, temperature, maxHeight, 0.15);

    let r = 0, g = 0, b = 0;

    for (const sample of biomes) {
      r += sample.biome.color.r * sample.blendFactor;
      g += sample.biome.color.g * sample.blendFactor;
      b += sample.biome.color.b * sample.blendFactor;
    }

    return { r, g, b };
  }

  private calculateDimensionScore(value: number, min: number, max: number): number {
    if (value >= min && value <= max) {
      const mid = (min + max) / 2;
      return Math.abs(value - mid) / ((max - min) / 2 + 0.001);
    } else if (value < min) {
      return (min - value) + 1;
    } else {
      return (value - max) + 1;
    }
  }

  private calculateTemperatureScore(temperature: number, biome: Biome): number {
    const tempProperty = biome.properties.temperature;
    if (tempProperty === undefined) return 0.5;
    return Math.abs(temperature - tempProperty);
  }

  private getDefaultBiomes(): Biome[] {
    return [
      {
        id: "deep_ocean",
        name: "Deep Ocean",
        minHeight: 0,
        maxHeight: 0.25,
        minMoisture: 0,
        maxMoisture: 1,
        color: { r: 0.05, g: 0.15, b: 0.4 },
        properties: { temperature: 0.5 }
      },
      {
        id: "ocean",
        name: "Ocean",
        minHeight: 0.25,
        maxHeight: 0.4,
        minMoisture: 0,
        maxMoisture: 1,
        color: { r: 0.1, g: 0.3, b: 0.6 },
        properties: { temperature: 0.5 }
      },
      {
        id: "beach",
        name: "Beach",
        minHeight: 0.38,
        maxHeight: 0.45,
        minMoisture: 0.2,
        maxMoisture: 0.8,
        color: { r: 0.9, g: 0.85, b: 0.6 },
        properties: { temperature: 0.7 }
      },
      {
        id: "grassland",
        name: "Grassland",
        minHeight: 0.45,
        maxHeight: 0.65,
        minMoisture: 0.3,
        maxMoisture: 0.7,
        color: { r: 0.35, g: 0.6, b: 0.25 },
        properties: { temperature: 0.5 }
      },
      {
        id: "forest",
        name: "Forest",
        minHeight: 0.45,
        maxHeight: 0.7,
        minMoisture: 0.6,
        maxMoisture: 1,
        color: { r: 0.2, g: 0.5, b: 0.2 },
        properties: { temperature: 0.5 }
      },
      {
        id: "desert",
        name: "Desert",
        minHeight: 0.45,
        maxHeight: 0.65,
        minMoisture: 0,
        maxMoisture: 0.3,
        color: { r: 0.9, g: 0.75, b: 0.4 },
        properties: { temperature: 0.85 }
      },
      {
        id: "mountains",
        name: "Mountains",
        minHeight: 0.65,
        maxHeight: 0.85,
        minMoisture: 0,
        maxMoisture: 1,
        color: { r: 0.4, g: 0.4, b: 0.4 },
        properties: { temperature: 0.3 }
      },
      {
        id: "snow_peaks",
        name: "Snow Peaks",
        minHeight: 0.8,
        maxHeight: 1,
        minMoisture: 0,
        maxMoisture: 1,
        color: { r: 0.95, g: 0.95, b: 1 },
        properties: { temperature: 0.1 }
      },
      {
        id: "tundra",
        name: "Tundra",
        minHeight: 0.45,
        maxHeight: 0.65,
        minMoisture: 0.2,
        maxMoisture: 0.6,
        color: { r: 0.6, g: 0.65, b: 0.55 },
        properties: { temperature: 0.15 }
      },
      {
        id: "swamp",
        name: "Swamp",
        minHeight: 0.42,
        maxHeight: 0.55,
        minMoisture: 0.7,
        maxMoisture: 1,
        color: { r: 0.25, g: 0.4, b: 0.3 },
        properties: { temperature: 0.6 }
      }
    ];
  }
}
