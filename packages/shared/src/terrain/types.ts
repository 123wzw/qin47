import { Vector3, ColorRGB } from "../math";

export interface Biome {
  id: string;
  name: string;
  minHeight: number;
  maxHeight: number;
  minMoisture: number;
  maxMoisture: number;
  color: ColorRGB;
  properties: Record<string, any>;
}

export interface TerrainTile {
  x: number;
  z: number;
  size: number;
  lod: number;
  heightMap: Float32Array;
  normalMap: Float32Array;
  biomeMap: Uint8Array;
  waterMap: Float32Array;
  caveMap: Uint8Array;
  timestamp: number;
}

export interface TerrainChunk {
  position: Vector3;
  size: number;
  lod: number;
  vertices: Float32Array;
  indices: Uint32Array;
  normals: Float32Array;
  colors: Float32Array;
}

export interface TerrainGeneratorConfig {
  seed: number;
  worldSize: number;
  chunkSize: number;
  maxHeight: number;
  seaLevel: number;
  noiseLayers: NoiseLayerConfig[];
  biomes: Biome[];
  caveConfig: CaveConfig;
  riverConfig: RiverConfig;
}

export interface NoiseLayerConfig {
  type: "perlin" | "simplex" | "worley";
  frequency: number;
  amplitude: number;
  octaves: number;
  persistence: number;
  lacunarity: number;
  weight: number;
  offset?: number;
}

export interface CaveConfig {
  enabled: boolean;
  density: number;
  frequency: number;
  thickness: number;
  minHeight: number;
  maxHeight: number;
}

export interface RiverConfig {
  enabled: boolean;
  count: number;
  minSourceHeight: number;
  erosionStrength: number;
  depositionStrength: number;
}

export interface HeightMapData {
  width: number;
  height: number;
  scale: number;
  data: Float32Array;
}

export interface NormalMapData {
  width: number;
  height: number;
  data: Float32Array;
}

export interface GeologicalEra {
  id: string;
  name: string;
  timeStart: number;
  timeEnd: number;
  description: string;
  mountainBuilding: number;
  tectonicActivity: number;
  volcanicActivity: number;
  glacialCoverage: number;
  erosionRate: number;
  seaLevel: number;
  temperature: number;
}

export interface GeologicalTimeline {
  eras: GeologicalEra[];
  totalDuration: number;
  currentTime: number;
}

export interface TectonicPlate {
  id: string;
  centerX: number;
  centerZ: number;
  directionX: number;
  directionZ: number;
  speed: number;
  size: number;
  rotation: number;
}

export interface ErosionState {
  riverIncision: Float32Array;
  glacialErosion: Float32Array;
  sedimentDeposition: Float32Array;
}

export interface GeologicalState {
  time: number;
  eraIndex: number;
  eraProgress: number;
  heightMap: Float32Array;
  rockTypeMap: Uint8Array;
  erosionState: ErosionState;
  tectonicDisplacement: Float32Array;
}

export interface GeologicalSimulationConfig {
  totalDuration: number;
  timestep: number;
  erosionRate: number;
  mountainGrowthRate: number;
  glacialErosionRate: number;
  seaLevelChange: boolean;
  randomSeed: number;
}

export interface PlantSpecies {
  id: string;
  name: string;
  type: "tree" | "shrub" | "grass" | "flower" | "fern";
  height: number;
  canopyRadius: number;
  rootDepth: number;
  growthRate: number;
  maxAge: number;
  seedSpread: number;
  seedProductionRate: number;
  color: { r: number; g: number; b: number };
  preferredBiomes: string[];
  minHeight: number;
  maxHeight: number;
  minMoisture: number;
  maxMoisture: number;
  minTemperature: number;
  maxTemperature: number;
  minSoilFertility: number;
  shadeTolerance: number;
  droughtTolerance: number;
  frostTolerance: number;
  competitiveStrength: number;
}

export interface PlantInstance {
  id: number;
  speciesId: string;
  x: number;
  z: number;
  age: number;
  health: number;
  size: number;
  seedCooldown: number;
}

export interface EnvironmentMap {
  sunlight: Float32Array;
  moisture: Float32Array;
  temperature: Float32Array;
  soilFertility: Float32Array;
  groundHeight: Float32Array;
  slope: Float32Array;
}

export interface EcosystemConfig {
  enabled: boolean;
  simulationSpeed: number;
  maxPlantCount: number;
  initialPlantDensity: number;
  seedDispersalRate: number;
  deathRate: number;
  growthMultiplier: number;
  competitionRadius: number;
}

export interface EcosystemState {
  plants: PlantInstance[];
  environment: EnvironmentMap;
  width: number;
  height: number;
  time: number;
  generation: number;
}

export interface EcosystemStats {
  totalPlants: number;
  speciesCounts: Record<string, number>;
  averageHealth: number;
  averageAge: number;
  canopyCoverage: number;
  biodiversity: number;
}
