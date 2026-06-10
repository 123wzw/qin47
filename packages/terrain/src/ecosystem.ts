import {
  PlantSpecies,
  PlantInstance,
  EnvironmentMap,
  EcosystemConfig,
  EcosystemState,
  EcosystemStats,
  clamp,
  lerp
} from "@terrain-forge/shared";
import { NoiseGenerator } from "@terrain-forge/noise";

export const DEFAULT_PLANT_SPECIES: PlantSpecies[] = [
  {
    id: "oak_tree",
    name: "橡树",
    type: "tree",
    height: 15,
    canopyRadius: 6,
    rootDepth: 5,
    growthRate: 0.02,
    maxAge: 300,
    seedSpread: 20,
    seedProductionRate: 0.05,
    color: { r: 0.2, g: 0.5, b: 0.15 },
    preferredBiomes: ["temperate_forest", "deciduous_forest"],
    minHeight: 0,
    maxHeight: 0.7,
    minMoisture: 0.3,
    maxMoisture: 1.0,
    minTemperature: 0.2,
    maxTemperature: 0.8,
    minSoilFertility: 0.3,
    shadeTolerance: 0.3,
    droughtTolerance: 0.4,
    frostTolerance: 0.6,
    competitiveStrength: 0.8
  },
  {
    id: "pine_tree",
    name: "松树",
    type: "tree",
    height: 18,
    canopyRadius: 4,
    rootDepth: 6,
    growthRate: 0.025,
    maxAge: 400,
    seedSpread: 15,
    seedProductionRate: 0.06,
    color: { r: 0.15, g: 0.4, b: 0.2 },
    preferredBiomes: ["boreal_forest", "taiga", "mountain_forest"],
    minHeight: 0.2,
    maxHeight: 1.0,
    minMoisture: 0.2,
    maxMoisture: 0.9,
    minTemperature: 0.0,
    maxTemperature: 0.6,
    minSoilFertility: 0.2,
    shadeTolerance: 0.4,
    droughtTolerance: 0.6,
    frostTolerance: 0.9,
    competitiveStrength: 0.7
  },
  {
    id: "palm_tree",
    name: "棕榈树",
    type: "tree",
    height: 12,
    canopyRadius: 5,
    rootDepth: 3,
    growthRate: 0.03,
    maxAge: 150,
    seedSpread: 10,
    seedProductionRate: 0.04,
    color: { r: 0.25, g: 0.55, b: 0.2 },
    preferredBiomes: ["tropical_rainforest", "jungle"],
    minHeight: 0,
    maxHeight: 0.5,
    minMoisture: 0.5,
    maxMoisture: 1.0,
    minTemperature: 0.6,
    maxTemperature: 1.0,
    minSoilFertility: 0.4,
    shadeTolerance: 0.5,
    droughtTolerance: 0.2,
    frostTolerance: 0.0,
    competitiveStrength: 0.6
  },
  {
    id: "cactus",
    name: "仙人掌",
    type: "shrub",
    height: 2,
    canopyRadius: 1,
    rootDepth: 8,
    growthRate: 0.01,
    maxAge: 200,
    seedSpread: 5,
    seedProductionRate: 0.02,
    color: { r: 0.3, g: 0.55, b: 0.25 },
    preferredBiomes: ["desert", "arid"],
    minHeight: 0,
    maxHeight: 0.8,
    minMoisture: 0.0,
    maxMoisture: 0.3,
    minTemperature: 0.3,
    maxTemperature: 1.0,
    minSoilFertility: 0.1,
    shadeTolerance: 0.1,
    droughtTolerance: 1.0,
    frostTolerance: 0.3,
    competitiveStrength: 0.3
  },
  {
    id: "grass",
    name: "草",
    type: "grass",
    height: 0.5,
    canopyRadius: 0.3,
    rootDepth: 1,
    growthRate: 0.1,
    maxAge: 5,
    seedSpread: 8,
    seedProductionRate: 0.3,
    color: { r: 0.4, g: 0.65, b: 0.2 },
    preferredBiomes: ["grassland", "savanna", "temperate_grassland"],
    minHeight: 0,
    maxHeight: 1.0,
    minMoisture: 0.1,
    maxMoisture: 0.9,
    minTemperature: 0.1,
    maxTemperature: 0.9,
    minSoilFertility: 0.2,
    shadeTolerance: 0.2,
    droughtTolerance: 0.5,
    frostTolerance: 0.7,
    competitiveStrength: 0.4
  },
  {
    id: "bush",
    name: "灌木",
    type: "shrub",
    height: 2,
    canopyRadius: 1.5,
    rootDepth: 2,
    growthRate: 0.04,
    maxAge: 50,
    seedSpread: 6,
    seedProductionRate: 0.1,
    color: { r: 0.25, g: 0.45, b: 0.2 },
    preferredBiomes: ["temperate_forest", "shrubland"],
    minHeight: 0,
    maxHeight: 0.8,
    minMoisture: 0.2,
    maxMoisture: 0.95,
    minTemperature: 0.1,
    maxTemperature: 0.85,
    minSoilFertility: 0.25,
    shadeTolerance: 0.6,
    droughtTolerance: 0.4,
    frostTolerance: 0.7,
    competitiveStrength: 0.5
  },
  {
    id: "fern",
    name: "蕨类",
    type: "fern",
    height: 0.8,
    canopyRadius: 0.5,
    rootDepth: 0.5,
    growthRate: 0.06,
    maxAge: 10,
    seedSpread: 3,
    seedProductionRate: 0.2,
    color: { r: 0.2, g: 0.5, b: 0.25 },
    preferredBiomes: ["temperate_forest", "rainforest"],
    minHeight: 0,
    maxHeight: 0.7,
    minMoisture: 0.4,
    maxMoisture: 1.0,
    minTemperature: 0.15,
    maxTemperature: 0.8,
    minSoilFertility: 0.35,
    shadeTolerance: 0.9,
    droughtTolerance: 0.2,
    frostTolerance: 0.5,
    competitiveStrength: 0.35
  },
  {
    id: "wildflower",
    name: "野花",
    type: "flower",
    height: 0.4,
    canopyRadius: 0.2,
    rootDepth: 0.3,
    growthRate: 0.08,
    maxAge: 2,
    seedSpread: 5,
    seedProductionRate: 0.5,
    color: { r: 0.8, g: 0.4, b: 0.6 },
    preferredBiomes: ["grassland", "meadow"],
    minHeight: 0,
    maxHeight: 0.9,
    minMoisture: 0.15,
    maxMoisture: 0.85,
    minTemperature: 0.2,
    maxTemperature: 0.85,
    minSoilFertility: 0.3,
    shadeTolerance: 0.3,
    droughtTolerance: 0.4,
    frostTolerance: 0.6,
    competitiveStrength: 0.25
  },
  {
    id: "sequoia",
    name: "红杉",
    type: "tree",
    height: 30,
    canopyRadius: 8,
    rootDepth: 10,
    growthRate: 0.015,
    maxAge: 1000,
    seedSpread: 25,
    seedProductionRate: 0.03,
    color: { r: 0.2, g: 0.45, b: 0.25 },
    preferredBiomes: ["temperate_rainforest"],
    minHeight: 0,
    maxHeight: 0.6,
    minMoisture: 0.6,
    maxMoisture: 1.0,
    minTemperature: 0.3,
    maxTemperature: 0.7,
    minSoilFertility: 0.5,
    shadeTolerance: 0.6,
    droughtTolerance: 0.3,
    frostTolerance: 0.5,
    competitiveStrength: 1.0
  },
  {
    id: "bamboo",
    name: "竹子",
    type: "grass",
    height: 8,
    canopyRadius: 1,
    rootDepth: 2,
    growthRate: 0.15,
    maxAge: 40,
    seedSpread: 10,
    seedProductionRate: 0.08,
    color: { r: 0.3, g: 0.65, b: 0.25 },
    preferredBiomes: ["tropical_rainforest", "subtropical"],
    minHeight: 0,
    maxHeight: 0.7,
    minMoisture: 0.5,
    maxMoisture: 1.0,
    minTemperature: 0.4,
    maxTemperature: 0.95,
    minSoilFertility: 0.4,
    shadeTolerance: 0.5,
    droughtTolerance: 0.3,
    frostTolerance: 0.2,
    competitiveStrength: 0.75
  }
];

export class EcosystemSimulator {
  private config: EcosystemConfig;
  private species: Map<string, PlantSpecies> = new Map();
  private state: EcosystemState;
  private width: number;
  private height: number;
  private noise: NoiseGenerator;
  private nextPlantId: number = 1;
  private gridSize: number = 8;
  private spatialGrid: Map<string, number[]> = new Map();

  constructor(
    width: number,
    height: number,
    config?: Partial<EcosystemConfig>
  ) {
    this.width = width;
    this.height = height;

    this.config = {
      enabled: true,
      simulationSpeed: 1,
      maxPlantCount: 5000,
      initialPlantDensity: 0.02,
      seedDispersalRate: 0.1,
      deathRate: 0.005,
      growthMultiplier: 1,
      competitionRadius: 5,
      ...config
    };

    this.noise = new NoiseGenerator(42);

    for (const species of DEFAULT_PLANT_SPECIES) {
      this.species.set(species.id, species);
    }

    const emptyEnvironment: EnvironmentMap = {
      sunlight: new Float32Array(width * height),
      moisture: new Float32Array(width * height),
      temperature: new Float32Array(width * height),
      soilFertility: new Float32Array(width * height),
      groundHeight: new Float32Array(width * height),
      slope: new Float32Array(width * height)
    };

    this.state = {
      plants: [],
      environment: emptyEnvironment,
      width,
      height,
      time: 0,
      generation: 0
    };
  }

  initialize(
    heightMap: Float32Array,
    moistureMap: Float32Array,
    temperatureMap: Float32Array
  ): void {
    this.updateEnvironment(heightMap, moistureMap, temperatureMap);
    this.spawnInitialPlants();
    this.rebuildSpatialGrid();
  }

  updateEnvironment(
    heightMap: Float32Array,
    moistureMap: Float32Array,
    temperatureMap: Float32Array
  ): void {
    const env = this.state.environment;

    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        const idx = z * this.width + x;

        env.groundHeight[idx] = heightMap[idx];
        env.moisture[idx] = moistureMap[idx];
        env.temperature[idx] = temperatureMap[idx];

        const slope = this.computeSlope(heightMap, x, z);
        env.slope[idx] = slope;

        const fertility = this.computeSoilFertility(heightMap, moistureMap, temperatureMap, x, z, slope);
        env.soilFertility[idx] = fertility;

        env.sunlight[idx] = 1 - slope * 0.5;
      }
    }
  }

  private computeSlope(heightMap: Float32Array, x: number, z: number): number {
    const idx = z * this.width + x;
    const h = heightMap[idx];

    let maxDiff = 0;
    const neighbors = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1]
    ];

    for (const [dx, dz] of neighbors) {
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nx >= this.width || nz < 0 || nz >= this.height) continue;

      const nIdx = nz * this.width + nx;
      const diff = Math.abs(heightMap[nIdx] - h);
      maxDiff = Math.max(maxDiff, diff);
    }

    return clamp(maxDiff / 10, 0, 1);
  }

  private computeSoilFertility(
    heightMap: Float32Array,
    moistureMap: Float32Array,
    temperatureMap: Float32Array,
    x: number, z: number,
    slope: number
  ): number {
    const idx = z * this.width + x;

    const moistureFactor = moistureMap[idx];
    const tempFactor = temperatureMap[idx] * (2 - temperatureMap[idx]);

    const heightFactor = 1 - clamp(heightMap[idx] / 100, 0, 1) * 0.5;
    const slopeFactor = 1 - slope * 0.8;

    const noiseVal = this.noise.fbm2D(
      x * 0.05, z * 0.05,
      "simplex",
      3, 0.5, 2
    );
    const noiseFactor = 0.7 + noiseVal * 0.3;

    const fertility = moistureFactor * 0.3 + tempFactor * 0.2 +
      heightFactor * 0.15 + slopeFactor * 0.25 + noiseFactor * 0.1;

    return clamp(fertility, 0, 1);
  }

  private spawnInitialPlants(): void {
    const totalCells = this.width * this.height;
    const targetCount = Math.floor(
      totalCells * this.config.initialPlantDensity * this.config.growthMultiplier
    );
    const maxPlants = Math.min(targetCount, this.config.maxPlantCount);

    const speciesList = Array.from(this.species.values());
    let attempts = 0;
    const maxAttempts = maxPlants * 10;

    while (this.state.plants.length < maxPlants && attempts < maxAttempts) {
      attempts++;

      const x = Math.floor(Math.random() * this.width);
      const z = Math.floor(Math.random() * this.height);

      const species = speciesList[Math.floor(Math.random() * speciesList.length)];
      const suitability = this.getHabitatSuitability(species, x, z);

      if (suitability < 0.3) continue;
      if (Math.random() > suitability) continue;

      const plant: PlantInstance = {
        id: this.nextPlantId++,
        speciesId: species.id,
        x: x + Math.random(),
        z: z + Math.random(),
        age: Math.random() * species.maxAge * 0.3,
        health: 0.5 + Math.random() * 0.5,
        size: 0.2 + Math.random() * 0.5,
        seedCooldown: 0
      };

      this.state.plants.push(plant);
    }
  }

  private rebuildSpatialGrid(): void {
    this.spatialGrid.clear();

    for (let i = 0; i < this.state.plants.length; i++) {
      const plant = this.state.plants[i];
      const key = this.getGridKey(plant.x, plant.z);

      if (!this.spatialGrid.has(key)) {
        this.spatialGrid.set(key, []);
      }
      this.spatialGrid.get(key)!.push(i);
    }
  }

  private getGridKey(x: number, z: number): string {
    const gx = Math.floor(x / this.gridSize);
    const gz = Math.floor(z / this.gridSize);
    return `${gx},${gz}`;
  }

  private getNeighborsInRadius(x: number, z: number, radius: number): number[] {
    const neighbors: number[] = [];
    const gridRadius = Math.ceil(radius / this.gridSize);
    const cx = Math.floor(x / this.gridSize);
    const cz = Math.floor(z / this.gridSize);

    for (let dz = -gridRadius; dz <= gridRadius; dz++) {
      for (let dx = -gridRadius; dx <= gridRadius; dx++) {
        const key = `${cx + dx},${cz + dz}`;
        const cell = this.spatialGrid.get(key);
        if (cell) {
          for (const idx of cell) {
            const plant = this.state.plants[idx];
            const dist = Math.sqrt((plant.x - x) ** 2 + (plant.z - z) ** 2);
            if (dist <= radius) {
              neighbors.push(idx);
            }
          }
        }
      }
    }

    return neighbors;
  }

  getHabitatSuitability(species: PlantSpecies, x: number, z: number): number {
    const ix = clamp(Math.floor(x), 0, this.width - 1);
    const iz = clamp(Math.floor(z), 0, this.height - 1);
    const idx = iz * this.width + ix;

    const env = this.state.environment;
    const h = env.groundHeight[idx] / 100;

    const heightScore = this.gaussianCurve(h, species.minHeight, species.maxHeight);
    const moistureScore = this.gaussianCurve(
      env.moisture[idx], species.minMoisture, species.maxMoisture
    );
    const tempScore = this.gaussianCurve(
      env.temperature[idx], species.minTemperature, species.maxTemperature
    );
    const fertilityScore = clamp(
      (env.soilFertility[idx] - species.minSoilFertility) /
      (1 - species.minSoilFertility),
      0, 1
    );

    const slopeFactor = 1 - env.slope[idx] * 0.7;

    const suitability = heightScore * 0.15 + moistureScore * 0.3 +
      tempScore * 0.25 + fertilityScore * 0.15 + slopeFactor * 0.15;

    return clamp(suitability, 0, 1);
  }

  private gaussianCurve(value: number, min: number, max: number): number {
    const center = (min + max) / 2;
    const range = (max - min) / 2;
    if (range <= 0) return value >= min && value <= max ? 1 : 0;

    const t = (value - center) / range;
    return Math.exp(-t * t * 2);
  }

  step(deltaTime: number = 1): void {
    if (!this.config.enabled) return;

    const dt = deltaTime * this.config.simulationSpeed;
    this.state.time += dt;

    for (const plant of this.state.plants) {
      this.updatePlant(plant, dt);
    }

    this.applyCompetition(dt);
    this.handleReproduction(dt);
    this.handleDeath(dt);
    this.cleanupDeadPlants();
    this.rebuildSpatialGrid();

    this.state.generation++;
  }

  private updatePlant(plant: PlantInstance, dt: number): void {
    const species = this.species.get(plant.speciesId);
    if (!species) return;

    const suitability = this.getHabitatSuitability(species, plant.x, plant.z);
    const env = this.state.environment;
    const ix = clamp(Math.floor(plant.x), 0, this.width - 1);
    const iz = clamp(Math.floor(plant.z), 0, this.height - 1);
    const idx = iz * this.width + ix;

    const sunlight = this.getSunlightAt(plant.x, plant.z, plant.id);
    const shadeFactor = sunlight * (1 - species.shadeTolerance) + species.shadeTolerance;

    const waterFactor = clamp(
      (env.moisture[idx] - (1 - species.droughtTolerance) * 0.5) /
      (species.droughtTolerance + 0.5),
      0, 1
    );

    const growthConditions = suitability * shadeFactor * 0.4 + waterFactor * 0.3 +
      env.soilFertility[idx] * 0.3;

    const growthAmount = species.growthRate * growthConditions * dt *
      this.config.growthMultiplier;

    const targetSize = clamp(plant.age / species.maxAge, 0, 1);
    if (plant.size < targetSize) {
      plant.size = Math.min(targetSize, plant.size + growthAmount);
    }

    const healthChange = (growthConditions - 0.3) * dt * 0.1;
    plant.health = clamp(plant.health + healthChange, 0, 1);

    plant.age += dt;
    plant.seedCooldown = Math.max(0, plant.seedCooldown - dt);
  }

  private getSunlightAt(x: number, z: number, excludeId: number): number {
    const env = this.state.environment;
    const ix = clamp(Math.floor(x), 0, this.width - 1);
    const iz = clamp(Math.floor(z), 0, this.height - 1);
    let sunlight = env.sunlight[iz * this.width + ix];

    const neighbors = this.getNeighborsInRadius(x, z, this.config.competitionRadius);

    for (const idx of neighbors) {
      const plant = this.state.plants[idx];
      if (plant.id === excludeId) continue;

      const species = this.species.get(plant.speciesId);
      if (!species) continue;

      const dist = Math.sqrt((plant.x - x) ** 2 + (plant.z - z) ** 2);
      const canopyRadius = species.canopyRadius * plant.size;

      if (dist < canopyRadius && species.height > this.species.get(excludeId)?.height! * 0.5) {
        const shadeAmount = (1 - dist / canopyRadius) * plant.size * 0.3;
        sunlight = Math.max(0.1, sunlight - shadeAmount);
      }
    }

    return sunlight;
  }

  private applyCompetition(dt: number): void {
    const toRemove: Set<number> = new Set();

    for (let i = 0; i < this.state.plants.length; i++) {
      const plant = this.state.plants[i];
      const species = this.species.get(plant.speciesId);
      if (!species) continue;

      const neighbors = this.getNeighborsInRadius(
        plant.x, plant.z,
        species.canopyRadius * plant.size * 1.5
      );

      let totalCompetition = 0;

      for (const j of neighbors) {
        if (j === i) continue;

        const other = this.state.plants[j];
        const otherSpecies = this.species.get(other.speciesId);
        if (!otherSpecies) continue;

        const dist = Math.sqrt((other.x - plant.x) ** 2 + (other.z - plant.z) ** 2);
        const overlapRadius = (species.canopyRadius * plant.size +
          otherSpecies.canopyRadius * other.size) * 0.5;

        if (dist < overlapRadius && dist > 0) {
          const intensity = (1 - dist / overlapRadius) *
            otherSpecies.competitiveStrength * other.size;
          totalCompetition += intensity * 0.1;
        }
      }

      if (totalCompetition > 0) {
        const competitionEffect = totalCompetition / (1 + species.competitiveStrength);
        plant.health = Math.max(0, plant.health - competitionEffect * dt * 0.05);
      }
    }
  }

  private handleReproduction(dt: number): void {
    if (this.state.plants.length >= this.config.maxPlantCount) return;

    const newPlants: PlantInstance[] = [];

    for (const plant of this.state.plants) {
      const species = this.species.get(plant.speciesId);
      if (!species) continue;

      if (plant.size < 0.5 || plant.health < 0.3) continue;
      if (plant.seedCooldown > 0) continue;

      const seedChance = species.seedProductionRate * plant.size *
        plant.health * dt * this.config.seedDispersalRate;

      if (Math.random() < seedChance) {
        plant.seedCooldown = 1 / species.seedProductionRate;

        const seedCount = Math.floor(1 + Math.random() * 3);
        for (let s = 0; s < seedCount; s++) {
          const angle = Math.random() * Math.PI * 2;
          const distance = Math.random() * species.seedSpread;
          const sx = plant.x + Math.cos(angle) * distance;
          const sz = plant.z + Math.sin(angle) * distance;

          if (sx < 0 || sx >= this.width || sz < 0 || sz >= this.height) continue;

          const suitability = this.getHabitatSuitability(species, sx, sz);
          const germinationChance = suitability * 0.5;

          if (Math.random() < germinationChance) {
            if (this.state.plants.length + newPlants.length >= this.config.maxPlantCount) break;

            newPlants.push({
              id: this.nextPlantId++,
              speciesId: species.id,
              x: sx,
              z: sz,
              age: 0,
              health: 0.5,
              size: 0.1,
              seedCooldown: 0
            });
          }
        }
      }
    }

    this.state.plants.push(...newPlants);
  }

  private handleDeath(dt: number): void {
    for (const plant of this.state.plants) {
      const species = this.species.get(plant.speciesId);
      if (!species) continue;

      if (plant.health <= 0.01) continue;

      const ageFactor = plant.age / species.maxAge;
      const ageDeathChance = ageFactor > 1
        ? (ageFactor - 1) * 0.1 * dt
        : 0;

      const baseDeathChance = this.config.deathRate * dt;
      const healthFactor = 1 - plant.health;

      const totalDeathChance = baseDeathChance + ageDeathChance + healthFactor * 0.05 * dt;

      if (Math.random() < totalDeathChance) {
        plant.health = 0;
      }
    }
  }

  private cleanupDeadPlants(): void {
    const alive: PlantInstance[] = [];
    for (const plant of this.state.plants) {
      if (plant.health > 0.01) {
        alive.push(plant);
      }
    }
    this.state.plants = alive;
  }

  getState(): EcosystemState {
    return this.state;
  }

  getStats(): EcosystemStats {
    const plants = this.state.plants;

    const speciesCounts: Record<string, number> = {};
    let totalHealth = 0;
    let totalAge = 0;
    let canopyCoverage = 0;

    for (const plant of plants) {
      speciesCounts[plant.speciesId] = (speciesCounts[plant.speciesId] || 0) + 1;
      totalHealth += plant.health;
      totalAge += plant.age;

      const species = this.species.get(plant.speciesId);
      if (species) {
        const area = Math.PI * (species.canopyRadius * plant.size) ** 2;
        canopyCoverage += area;
      }
    }

    const totalCells = this.width * this.height;
    const numSpecies = Object.keys(speciesCounts).length;

    let biodiversity = 0;
    if (plants.length > 0) {
      for (const count of Object.values(speciesCounts)) {
        const p = count / plants.length;
        if (p > 0) {
          biodiversity -= p * Math.log(p);
        }
      }
    }

    return {
      totalPlants: plants.length,
      speciesCounts,
      averageHealth: plants.length > 0 ? totalHealth / plants.length : 0,
      averageAge: plants.length > 0 ? totalAge / plants.length : 0,
      canopyCoverage: canopyCoverage / totalCells,
      biodiversity
    };
  }

  getSpecies(speciesId: string): PlantSpecies | undefined {
    return this.species.get(speciesId);
  }

  getAllSpecies(): PlantSpecies[] {
    return Array.from(this.species.values());
  }

  addSpecies(species: PlantSpecies): void {
    this.species.set(species.id, species);
  }

  removeSpecies(speciesId: string): boolean {
    return this.species.delete(speciesId);
  }

  getConfig(): EcosystemConfig {
    return { ...this.config };
  }

  setConfig(config: Partial<EcosystemConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getPlantAt(x: number, z: number, radius: number = 2): PlantInstance | null {
    const neighbors = this.getNeighborsInRadius(x, z, radius);
    if (neighbors.length === 0) return null;

    let closest = neighbors[0];
    let closestDist = Infinity;

    for (const idx of neighbors) {
      const plant = this.state.plants[idx];
      const dist = (plant.x - x) ** 2 + (plant.z - z) ** 2;
      if (dist < closestDist) {
        closestDist = dist;
        closest = idx;
      }
    }

    return this.state.plants[closest];
  }

  getPlantsInArea(x: number, z: number, radius: number): PlantInstance[] {
    const indices = this.getNeighborsInRadius(x, z, radius);
    return indices.map(i => this.state.plants[i]);
  }

  clear(): void {
    this.state.plants = [];
    this.spatialGrid.clear();
    this.nextPlantId = 1;
  }

  reset(): void {
    this.clear();
    this.state.time = 0;
    this.state.generation = 0;
  }
}
