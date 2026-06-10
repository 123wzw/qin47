import { clamp, RiverConfig } from "@terrain-forge/shared";
import { NoiseGenerator } from "@terrain-forge/noise";

export interface RiverPath {
  points: { x: number; z: number; width: number; depth: number; discharge: number }[];
  length: number;
  totalDischarge: number;
}

export interface Lake {
  x: number;
  z: number;
  radius: number;
  waterLevel: number;
  maxDepth: number;
  volume: number;
}

export interface RiverErosionResult {
  heightMap: Float32Array;
  waterMap: Float32Array;
  rivers: RiverPath[];
  lakes: Lake[];
  width: number;
  height: number;
}

interface FlowCell {
  x: number;
  z: number;
  height: number;
  discharge: number;
  visited: boolean;
  sink: boolean;
}

export class RiverSystem {
  private config: RiverConfig;
  private noise: NoiseGenerator;
  private seed: number;

  constructor(config: RiverConfig, seed: number = 0) {
    this.config = config;
    this.seed = seed;
    this.noise = new NoiseGenerator(seed + 8000);
  }

  applyRiverErosion(
    heightMap: Float32Array,
    width: number,
    height: number,
    maxHeight: number,
    seaLevel: number
  ): RiverErosionResult {
    const result: RiverErosionResult = {
      heightMap: new Float32Array(heightMap),
      waterMap: new Float32Array(width * height),
      rivers: [],
      lakes: [],
      width,
      height
    };

    if (!this.config.enabled || this.config.count <= 0) {
      return result;
    }

    const flowField = this.computeFlowField(result.heightMap, width, height, seaLevel);
    const sources = this.findRiverSources(result.heightMap, flowField, width, height, maxHeight);

    const riverCount = Math.min(this.config.count, sources.length);
    for (let i = 0; i < riverCount; i++) {
      const source = sources[i];
      const river = this.traceRiverDownhill(
        result.heightMap,
        result.waterMap,
        flowField,
        source.x,
        source.z,
        width,
        height,
        seaLevel
      );

      if (river.length > 5) {
        result.rivers.push(river);
        this.applyRiverErosionToTerrain(result, river, seaLevel);
      }
    }

    this.formLakes(result, seaLevel);

    return result;
  }

  private computeFlowField(
    heightMap: Float32Array,
    width: number,
    height: number,
    seaLevel: number
  ): Int32Array {
    const flowDir = new Int32Array(width * height);
    const DIR_OFFSETS = [
      { dx: 0, dz: -1 },
      { dx: 1, dz: -1 },
      { dx: 1, dz: 0 },
      { dx: 1, dz: 1 },
      { dx: 0, dz: 1 },
      { dx: -1, dz: 1 },
      { dx: -1, dz: 0 },
      { dx: -1, dz: -1 }
    ];
    const DIR_WEIGHTS = [1, 1.414, 1, 1.414, 1, 1.414, 1, 1.414];

    const cells: FlowCell[] = [];
    for (let z = 0; z < height; z++) {
      for (let x = 0; x < width; x++) {
        const idx = z * width + x;
        cells.push({
          x, z,
          height: heightMap[idx],
          discharge: 0,
          visited: false,
          sink: false
        });
      }
    }

    const sortedIndices = new Array(width * height);
    for (let i = 0; i < sortedIndices.length; i++) sortedIndices[i] = i;
    sortedIndices.sort((a, b) => cells[b].height - cells[a].height);

    for (const idx of sortedIndices) {
      const cell = cells[idx];
      if (cell.height <= seaLevel) {
        cell.sink = true;
        flowDir[idx] = -1;
        continue;
      }

      let lowestDir = -1;
      let lowestDrop = 0;

      for (let d = 0; d < 8; d++) {
        const nx = cell.x + DIR_OFFSETS[d].dx;
        const nz = cell.z + DIR_OFFSETS[d].dz;

        if (nx < 0 || nx >= width || nz < 0 || nz >= height) continue;

        const nIdx = nz * width + nx;
        const neighbor = cells[nIdx];
        const drop = (cell.height - neighbor.height) / DIR_WEIGHTS[d];

        if (drop > lowestDrop) {
          lowestDrop = drop;
          lowestDir = d;
        }
      }

      if (lowestDir === -1) {
        cell.sink = true;
        flowDir[idx] = -1;
      } else {
        flowDir[idx] = lowestDir;
        cell.discharge += 1;
      }
    }

    for (const idx of sortedIndices) {
      const cell = cells[idx];
      if (flowDir[idx] === -1) continue;

      const d = flowDir[idx];
      const nx = cell.x + DIR_OFFSETS[d].dx;
      const nz = cell.z + DIR_OFFSETS[d].dz;
      const nIdx = nz * width + nx;

      if (nIdx >= 0 && nIdx < cells.length) {
        cells[nIdx].discharge += cell.discharge;
      }
    }

    return flowDir;
  }

  private findRiverSources(
    heightMap: Float32Array,
    flowField: Int32Array,
    width: number,
    height: number,
    maxHeight: number
  ): { x: number; z: number; priority: number }[] {
    const sources: { x: number; z: number; priority: number }[] = [];
    const minSourceHeight = maxHeight * this.config.minSourceHeight;
    const step = Math.max(2, Math.floor(width / 30));

    for (let z = step; z < height - step; z += step) {
      for (let x = step; x < width - step; x += step) {
        const idx = z * width + x;
        const h = heightMap[idx];

        if (h < minSourceHeight) continue;
        if (flowField[idx] === -1) continue;

        const isPeak = this.isDivergencePoint(heightMap, flowField, x, z, width, height);
        if (!isPeak) continue;

        const noiseVal = this.noise.fbm2D(x * 0.01, z * 0.01, "simplex", 2, 0.5, 2.0);
        const priority = h + noiseVal * 10;

        sources.push({ x, z, priority });
      }
    }

    return sources.sort((a, b) => b.priority - a.priority);
  }

  private isDivergencePoint(
    heightMap: Float32Array,
    flowField: Int32Array,
    x: number,
    z: number,
    width: number,
    height: number
  ): boolean {
    const idx = z * width + x;
    const h = heightMap[idx];

    let higherNeighbors = 0;
    let totalNeighbors = 0;

    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nx = x + dx;
        const nz = z + dz;
        if (nx < 0 || nx >= width || nz < 0 || nz >= height) continue;
        totalNeighbors++;
        if (heightMap[nz * width + nx] > h) {
          higherNeighbors++;
        }
      }
    }

    return higherNeighbors / totalNeighbors > 0.6;
  }

  private traceRiverDownhill(
    heightMap: Float32Array,
    waterMap: Float32Array,
    flowField: Int32Array,
    startX: number,
    startZ: number,
    width: number,
    height: number,
    seaLevel: number
  ): RiverPath {
    const points: { x: number; z: number; width: number; depth: number; discharge: number }[] = [];
    const DIR_OFFSETS = [
      { dx: 0, dz: -1 },
      { dx: 1, dz: -1 },
      { dx: 1, dz: 0 },
      { dx: 1, dz: 1 },
      { dx: 0, dz: 1 },
      { dx: -1, dz: 1 },
      { dx: -1, dz: 0 },
      { dx: -1, dz: -1 }
    ];

    let x = startX;
    let z = startZ;
    let discharge = 10;
    let currentWidth = 1.5;
    let currentDepth = 0.5;
    const maxSteps = Math.max(width, height) * 2;
    const visited = new Set<number>();
    let totalDischarge = 0;
    let lastHeight = Infinity;

    for (let step = 0; step < maxSteps; step++) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const key = iz * width + ix;

      if (ix < 0 || ix >= width || iz < 0 || iz >= height) break;
      if (visited.has(key)) break;
      visited.add(key);

      const currentHeight = heightMap[key];

      if (currentHeight <= seaLevel) break;

      if (currentHeight >= lastHeight) {
        break;
      }
      lastHeight = currentHeight;

      discharge += 5;
      currentWidth = Math.min(2 + Math.sqrt(discharge) * 0.3, 12);
      currentDepth = Math.min(0.3 + Math.sqrt(discharge) * 0.08, 5);

      points.push({
        x, z,
        width: currentWidth,
        depth: currentDepth,
        discharge
      });

      totalDischarge += discharge;

      const dir = flowField[key];
      if (dir === -1 || dir < 0 || dir >= 8) {
        break;
      }

      const offset = DIR_OFFSETS[dir];
      const nextX = ix + offset.dx;
      const nextZ = iz + offset.dz;

      if (nextX < 0 || nextX >= width || nextZ < 0 || nextZ >= height) break;

      const nextHeight = heightMap[nextZ * width + nextX];
      if (nextHeight >= currentHeight) break;

      x = nextX + 0.5;
      z = nextZ + 0.5;
    }

    return {
      points,
      length: points.length,
      totalDischarge
    };
  }

  private applyRiverErosionToTerrain(
    result: RiverErosionResult,
    river: RiverPath,
    seaLevel: number
  ): void {
    const { heightMap, waterMap, width, height } = result;
    const { erosionStrength, depositionStrength } = this.config;

    for (let i = 0; i < river.points.length; i++) {
      const point = river.points[i];
      const cx = Math.floor(point.x);
      const cz = Math.floor(point.z);
      const radius = Math.ceil(point.width);

      const erosionRate = point.depth * erosionStrength * 0.3;
      const transportCapacity = point.discharge * erosionStrength;

      let sedimentLoad = 0;

      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = cx + dx;
          const z = cz + dz;

          if (x < 0 || x >= width || z < 0 || z >= height) continue;

          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist > point.width) continue;

          const idx = z * width + x;
          const falloff = 1 - dist / point.width;
          const falloffSq = falloff * falloff;

          const erosionAmount = erosionRate * falloffSq;
          const currentH = heightMap[idx];

          if (currentH > seaLevel) {
            const eroded = Math.min(erosionAmount, currentH - seaLevel + 2);
            heightMap[idx] = Math.max(seaLevel - 5, currentH - eroded);
            sedimentLoad += eroded;
          }

          waterMap[idx] = Math.max(waterMap[idx], point.depth * falloffSq);
        }
      }

      if (depositionStrength > 0 && sedimentLoad > 0) {
        const depositAmount = sedimentLoad * depositionStrength * 0.1;
        const depositRadius = radius + 2;

        for (let dz = -depositRadius; dz <= depositRadius; dz++) {
          for (let dx = -depositRadius; dx <= depositRadius; dx++) {
            const x = cx + dx;
            const z = cz + dz;

            if (x < 0 || x >= width || z < 0 || z >= height) continue;

            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < point.width || dist > depositRadius) continue;

            const idx = z * width + x;
            const distFactor = 1 - (dist - point.width) / (depositRadius - point.width);

            if (distFactor > 0) {
              heightMap[idx] += depositAmount * distFactor * 0.1;
            }
          }
        }
      }
    }
  }

  private formLakes(result: RiverErosionResult, seaLevel: number): void {
    const { heightMap, waterMap, width, height } = result;
    const visited = new Set<number>();

    for (let z = 1; z < height - 1; z++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = z * width + x;
        if (visited.has(idx)) continue;

        const w = waterMap[idx];
        const h = heightMap[idx];

        if (w <= 0.2 || h >= seaLevel) continue;

        const lake = this.floodFillLake(heightMap, waterMap, x, z, width, height, visited, seaLevel);

        if (lake && lake.radius > 4) {
          result.lakes.push(lake);
        }
      }
    }
  }

  private floodFillLake(
    heightMap: Float32Array,
    waterMap: Float32Array,
    startX: number,
    startZ: number,
    width: number,
    height: number,
    visited: Set<number>,
    seaLevel: number
  ): Lake | null {
    const stack: { x: number; z: number }[] = [{ x: startX, z: startZ }];
    const lakeCells: { x: number; z: number; h: number }[] = [];

    let minHeight = Infinity;
    let maxHeight = -Infinity;
    let sumX = 0;
    let sumZ = 0;
    let hasOutlet = false;

    while (stack.length > 0) {
      const { x, z } = stack.pop()!;
      const idx = z * width + x;

      if (x < 0 || x >= width || z < 0 || z >= height) {
        hasOutlet = true;
        continue;
      }
      if (visited.has(idx)) continue;

      const h = heightMap[idx];
      const w = waterMap[idx];

      if (w < 0.2 || h > seaLevel + 5) continue;

      visited.add(idx);
      lakeCells.push({ x, z, h });

      minHeight = Math.min(minHeight, h);
      maxHeight = Math.max(maxHeight, h);
      sumX += x;
      sumZ += z;

      if (x === 0 || x === width - 1 || z === 0 || z === height - 1) {
        hasOutlet = true;
      }

      stack.push({ x: x + 1, z });
      stack.push({ x: x - 1, z });
      stack.push({ x, z: z + 1 });
      stack.push({ x, z: z - 1 });
    }

    if (lakeCells.length < 15) return null;
    if (hasOutlet) return null;

    const centerX = sumX / lakeCells.length;
    const centerZ = sumZ / lakeCells.length;

    let maxDist = 0;
    let volume = 0;
    for (const cell of lakeCells) {
      const dist = Math.sqrt((cell.x - centerX) ** 2 + (cell.z - centerZ) ** 2);
      maxDist = Math.max(maxDist, dist);
      volume += Math.max(0, seaLevel - cell.h);
    }

    const waterLevel = Math.min(seaLevel, maxHeight + 1);

    return {
      x: centerX,
      z: centerZ,
      radius: maxDist,
      waterLevel,
      maxDepth: waterLevel - minHeight,
      volume
    };
  }

  fastErode(
    heightMap: Float32Array,
    width: number,
    height: number,
    iterations: number = 50
  ): void {
    const rainAmount = 0.1;
    const erosionRate = this.config.erosionStrength * 0.1;
    const depositionRate = this.config.depositionStrength * 0.1;
    const minSlope = 0.01;
    const inertia = 0.05;

    const particleCount = Math.floor(width * height * 0.02);

    for (let iter = 0; iter < iterations; iter++) {
      for (let p = 0; p < particleCount; p++) {
        const px = Math.random() * (width - 2) + 1;
        const pz = Math.random() * (height - 2) + 1;

        this.simulateDroplet(
          heightMap,
          width,
          height,
          px, pz,
          rainAmount,
          erosionRate,
          depositionRate,
          minSlope,
          inertia
        );
      }
    }
  }

  private simulateDroplet(
    heightMap: Float32Array,
    width: number,
    height: number,
    startX: number,
    startZ: number,
    initialWater: number,
    erosionRate: number,
    depositionRate: number,
    minSlope: number,
    inertia: number
  ): void {
    let x = startX;
    let z = startZ;
    let water = initialWater;
    let sediment = 0;
    let dirX = 0;
    let dirZ = 0;

    const maxSteps = 64;
    const minWater = 0.01;

    for (let step = 0; step < maxSteps; step++) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const idx = iz * width + ix;

      if (ix < 1 || ix >= width - 1 || iz < 1 || iz >= height - 1) break;
      if (water < minWater) break;

      const currentHeight = heightMap[idx];

      const gradX = (heightMap[iz * width + ix + 1] - heightMap[iz * width + ix - 1]) * 0.5;
      const gradZ = (heightMap[(iz + 1) * width + ix] - heightMap[(iz - 1) * width + ix]) * 0.5;

      dirX = dirX * inertia - gradX * (1 - inertia);
      dirZ = dirZ * inertia - gradZ * (1 - inertia);

      const dirLen = Math.sqrt(dirX * dirX + dirZ * dirZ);
      if (dirLen > 0.001) {
        dirX /= dirLen;
        dirZ /= dirLen;
      } else {
        const angle = Math.random() * Math.PI * 2;
        dirX = Math.cos(angle);
        dirZ = Math.sin(angle);
      }

      const nextX = x + dirX;
      const nextZ = z + dirZ;

      const nix = Math.floor(nextX);
      const niz = Math.floor(nextZ);

      if (nix < 0 || nix >= width || niz < 0 || niz >= height) break;

      const nextHeight = heightMap[niz * width + nix];
      const deltaHeight = nextHeight - currentHeight;

      const transportCapacity = Math.max(-deltaHeight, minSlope) * water * 4;

      if (sediment > transportCapacity || deltaHeight > 0) {
        const depositAmount = deltaHeight > 0
          ? Math.min(deltaHeight, sediment)
          : (sediment - transportCapacity) * depositionRate;

        heightMap[idx] += depositAmount;
        sediment -= depositAmount;
      } else {
        const erosionAmount = Math.min(
          (transportCapacity - sediment) * erosionRate,
          currentHeight - 0.1
        );

        if (erosionAmount > 0) {
          heightMap[idx] -= erosionAmount;
          sediment += erosionAmount;
        }
      }

      water *= 0.98;

      x = nextX;
      z = nextZ;
    }
  }

  getConfig(): RiverConfig {
    return this.config;
  }

  setConfig(config: RiverConfig): void {
    this.config = config;
  }
}
