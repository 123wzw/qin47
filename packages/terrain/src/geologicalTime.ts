import {
  GeologicalEra,
  GeologicalTimeline,
  TectonicPlate,
  GeologicalState,
  GeologicalSimulationConfig,
  ErosionState,
  clamp,
  lerp,
  smoothstep
} from "@terrain-forge/shared";
import { NoiseGenerator } from "@terrain-forge/noise";

export const PREHISTORIC_ERAS: GeologicalEra[] = [
  {
    id: "archean",
    name: "太古宙",
    timeStart: 4000,
    timeEnd: 2500,
    description: "地球早期，火山活动频繁，原始海洋形成",
    mountainBuilding: 0.2,
    tectonicActivity: 1.0,
    volcanicActivity: 1.0,
    glacialCoverage: 0.0,
    erosionRate: 0.3,
    seaLevel: 0.8,
    temperature: 0.9
  },
  {
    id: "proterozoic",
    name: "元古宙",
    timeStart: 2500,
    timeEnd: 541,
    description: "大陆地壳形成，出现第一次冰河期",
    mountainBuilding: 0.5,
    tectonicActivity: 0.7,
    volcanicActivity: 0.5,
    glacialCoverage: 0.6,
    erosionRate: 0.5,
    seaLevel: 0.6,
    temperature: 0.3
  },
  {
    id: "paleozoic",
    name: "古生代",
    timeStart: 541,
    timeEnd: 252,
    description: "生命大爆发，造山运动频繁",
    mountainBuilding: 0.8,
    tectonicActivity: 0.8,
    volcanicActivity: 0.4,
    glacialCoverage: 0.3,
    erosionRate: 0.7,
    seaLevel: 0.7,
    temperature: 0.7
  },
  {
    id: "mesozoic",
    name: "中生代",
    timeStart: 252,
    timeEnd: 66,
    description: "恐龙时代，板块剧烈运动，火山活动活跃",
    mountainBuilding: 1.0,
    tectonicActivity: 1.0,
    volcanicActivity: 0.8,
    glacialCoverage: 0.1,
    erosionRate: 0.6,
    seaLevel: 0.9,
    temperature: 0.85
  },
  {
    id: "paleogene",
    name: "古近纪",
    timeStart: 66,
    timeEnd: 23,
    description: "哺乳动物崛起，喜马拉雅山脉开始形成",
    mountainBuilding: 0.9,
    tectonicActivity: 0.9,
    volcanicActivity: 0.5,
    glacialCoverage: 0.0,
    erosionRate: 0.7,
    seaLevel: 0.6,
    temperature: 0.8
  },
  {
    id: "neogene",
    name: "新近纪",
    timeStart: 23,
    timeEnd: 2.6,
    description: "山脉隆起，气候变冷，草原扩张",
    mountainBuilding: 1.0,
    tectonicActivity: 0.8,
    volcanicActivity: 0.4,
    glacialCoverage: 0.2,
    erosionRate: 0.8,
    seaLevel: 0.4,
    temperature: 0.5
  },
  {
    id: "quaternary",
    name: "第四纪",
    timeStart: 2.6,
    timeEnd: 0,
    description: "冰河时期，人类出现",
    mountainBuilding: 0.5,
    tectonicActivity: 0.5,
    volcanicActivity: 0.3,
    glacialCoverage: 0.8,
    erosionRate: 1.0,
    seaLevel: 0.3,
    temperature: 0.2
  },
  {
    id: "modern",
    name: "现代",
    timeStart: 0,
    timeEnd: 0,
    description: "当前地质时期",
    mountainBuilding: 0.1,
    tectonicActivity: 0.2,
    volcanicActivity: 0.2,
    glacialCoverage: 0.3,
    erosionRate: 0.5,
    seaLevel: 0.5,
    temperature: 0.4
  }
];

const ROCK_TYPES = [
  { id: 0, name: "火成岩", color: { r: 0.5, g: 0.4, b: 0.35 }, hardness: 0.9 },
  { id: 1, name: "花岗岩", color: { r: 0.6, g: 0.55, b: 0.5 }, hardness: 0.95 },
  { id: 2, name: "玄武岩", color: { r: 0.3, g: 0.28, b: 0.35 }, hardness: 0.85 },
  { id: 3, name: "沉积岩", color: { r: 0.7, g: 0.6, b: 0.45 }, hardness: 0.5 },
  { id: 4, name: "石灰岩", color: { r: 0.85, g: 0.8, b: 0.7 }, hardness: 0.55 },
  { id: 5, name: "砂岩", color: { r: 0.75, g: 0.65, b: 0.4 }, hardness: 0.6 },
  { id: 6, name: "变质岩", color: { r: 0.55, g: 0.5, b: 0.45 }, hardness: 0.8 },
  { id: 7, name: "片麻岩", color: { r: 0.45, g: 0.4, b: 0.35 }, hardness: 0.9 }
];

export class GeologicalTimeSimulator {
  private config: GeologicalSimulationConfig;
  private timeline: GeologicalTimeline;
  private noise: NoiseGenerator;
  private plates: TectonicPlate[] = [];
  private keyframes: Map<number, GeologicalState> = new Map();
  private width: number;
  private height: number;
  private baseHeightMap: Float32Array;
  private isSimulating: boolean = false;

  constructor(
    baseHeightMap: Float32Array,
    width: number,
    height: number,
    config?: Partial<GeologicalSimulationConfig>
  ) {
    this.width = width;
    this.height = height;
    this.baseHeightMap = new Float32Array(baseHeightMap);

    this.config = {
      totalDuration: 4000,
      timestep: 10,
      erosionRate: 0.5,
      mountainGrowthRate: 0.3,
      glacialErosionRate: 0.4,
      seaLevelChange: true,
      randomSeed: 12345,
      ...config
    };

    this.noise = new NoiseGenerator(this.config.randomSeed);
    this.timeline = this.buildTimeline();
    this.initTectonicPlates();
  }

  private buildTimeline(): GeologicalTimeline {
    const eras = [...PREHISTORIC_ERAS];
    let totalDuration = 0;
    for (const era of eras) {
      totalDuration = Math.max(totalDuration, era.timeStart);
    }
    return {
      eras,
      totalDuration,
      currentTime: totalDuration
    };
  }

  private initTectonicPlates(): void {
    const plateCount = 5;
    this.plates = [];

    for (let i = 0; i < plateCount; i++) {
      const angle = (i / plateCount) * Math.PI * 2;
      const cx = this.width * 0.5 + Math.cos(angle) * this.width * 0.2;
      const cz = this.height * 0.5 + Math.sin(angle) * this.height * 0.2;

      this.plates.push({
        id: `plate_${i}`,
        centerX: cx,
        centerZ: cz,
        directionX: Math.cos(angle + Math.PI * 0.25),
        directionZ: Math.sin(angle + Math.PI * 0.25),
        speed: 0.3 + Math.random() * 0.5,
        size: Math.min(this.width, this.height) * (0.2 + Math.random() * 0.15),
        rotation: (Math.random() - 0.5) * 0.1
      });
    }
  }

  getEraAtTime(time: number): { era: GeologicalEra; progress: number; index: number } {
    const eras = this.timeline.eras;
    for (let i = 0; i < eras.length; i++) {
      const era = eras[i];
      if (time <= era.timeStart && time >= era.timeEnd) {
        const span = era.timeStart - era.timeEnd;
        const progress = span > 0 ? (era.timeStart - time) / span : 0;
        return { era, progress, index: i };
      }
    }
    return { era: eras[eras.length - 1], progress: 0, index: eras.length - 1 };
  }

  getInterpolatedEraParams(time: number): GeologicalEra {
    const { era, progress, index } = this.getEraAtTime(time);

    if (progress <= 0 || index >= this.timeline.eras.length - 1) {
      return { ...era };
    }

    const nextEra = this.timeline.eras[index + 1];
    const t = progress;

    return {
      id: era.id,
      name: era.name,
      timeStart: era.timeStart,
      timeEnd: era.timeEnd,
      description: era.description,
      mountainBuilding: lerp(nextEra.mountainBuilding, era.mountainBuilding, t),
      tectonicActivity: lerp(nextEra.tectonicActivity, era.tectonicActivity, t),
      volcanicActivity: lerp(nextEra.volcanicActivity, era.volcanicActivity, t),
      glacialCoverage: lerp(nextEra.glacialCoverage, era.glacialCoverage, t),
      erosionRate: lerp(nextEra.erosionRate, era.erosionRate, t),
      seaLevel: lerp(nextEra.seaLevel, era.seaLevel, t),
      temperature: lerp(nextEra.temperature, era.temperature, t)
    };
  }

  simulateFullTimeline(keyframeInterval: number = 100): void {
    this.keyframes.clear();
    const startTime = this.timeline.totalDuration;
    const endTime = 0;

    for (let time = startTime; time >= endTime; time -= keyframeInterval) {
      const state = this.computeStateAtTime(time);
      this.keyframes.set(Math.round(time), state);
    }

    const finalState = this.computeStateAtTime(0);
    this.keyframes.set(0, finalState);
  }

  getStateAtTime(time: number): GeologicalState {
    const clampedTime = clamp(time, 0, this.timeline.totalDuration);

    if (this.keyframes.has(Math.round(clampedTime))) {
      return this.keyframes.get(Math.round(clampedTime))!;
    }

    const keys = Array.from(this.keyframes.keys()).sort((a, b) => b - a);

    let prevKey = keys[0];
    let nextKey = keys[keys.length - 1];

    for (let i = 0; i < keys.length - 1; i++) {
      if (keys[i] >= clampedTime && keys[i + 1] <= clampedTime) {
        prevKey = keys[i];
        nextKey = keys[i + 1];
        break;
      }
    }

    const prevState = this.keyframes.get(prevKey);
    const nextState = this.keyframes.get(nextKey);

    if (!prevState || !nextState) {
      return this.computeStateAtTime(clampedTime);
    }

    const span = prevKey - nextKey;
    const t = span > 0 ? (prevKey - clampedTime) / span : 0;

    return this.interpolateStates(prevState, nextState, t);
  }

  private computeStateAtTime(time: number): GeologicalState {
    const eraParams = this.getInterpolatedEraParams(time);
    const relativeProgress = 1 - time / this.timeline.totalDuration;

    const heightMap = new Float32Array(this.baseHeightMap);

    this.applyTectonicUplift(heightMap, time, eraParams);
    this.applyVolcanicActivity(heightMap, time, eraParams);

    const erosionState: ErosionState = {
      riverIncision: new Float32Array(this.width * this.height),
      glacialErosion: new Float32Array(this.width * this.height),
      sedimentDeposition: new Float32Array(this.width * this.height)
    };

    this.applyRiverIncision(heightMap, erosionState, time, eraParams);
    this.applyGlacialErosion(heightMap, erosionState, time, eraParams);
    this.applySedimentDeposition(heightMap, erosionState, time, eraParams);

    const rockTypeMap = this.generateRockTypeMap(time, eraParams);
    const tectonicDisplacement = this.computeTectonicDisplacement(time);

    return {
      time,
      eraIndex: this.getEraAtTime(time).index,
      eraProgress: this.getEraAtTime(time).progress,
      heightMap,
      rockTypeMap,
      erosionState,
      tectonicDisplacement
    };
  }

  private applyTectonicUplift(
    heightMap: Float32Array,
    time: number,
    eraParams: GeologicalEra
  ): void {
    const intensity = eraParams.mountainBuilding * this.config.mountainGrowthRate;
    const timeFactor = time / this.timeline.totalDuration;

    for (const plate of this.plates) {
      const plateProgress = (time / this.timeline.totalDuration) * plate.speed;

      for (let z = 0; z < this.height; z++) {
        for (let x = 0; x < this.width; x++) {
          const idx = z * this.width + x;

          const dx = x - plate.centerX;
          const dz = z - plate.centerZ;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const plateInfluence = Math.max(0, 1 - dist / plate.size);

          if (plateInfluence <= 0) continue;

          const edgeFactor = this.computePlateEdgeFactor(x, z, plate, dist);

          const uplift = edgeFactor * plateInfluence * intensity * 50 * (1 - timeFactor * 0.5);

          const noiseVal = this.noise.fbm2D(
            x * 0.02 + time * 0.001,
            z * 0.02 + time * 0.001,
            "simplex",
            4, 0.5, 2.0
          );

          heightMap[idx] += uplift * (0.7 + noiseVal * 0.3);
        }
      }
    }
  }

  private computePlateEdgeFactor(x: number, z: number, plate: TectonicPlate, dist: number): number {
    const angle = Math.atan2(z - plate.centerZ, x - plate.centerX);
    const rotatedAngle = angle - plate.rotation;

    const edgeWave = Math.sin(rotatedAngle * 3) * 0.5 + 0.5;

    const edgeZone = smoothstep(0.5, 0.9, dist / plate.size);

    return edgeZone * (0.5 + edgeWave * 0.5);
  }

  private applyVolcanicActivity(
    heightMap: Float32Array,
    time: number,
    eraParams: GeologicalEra
  ): void {
    if (eraParams.volcanicActivity <= 0) return;

    const volcanoCount = Math.floor(eraParams.volcanicActivity * 8);
    const timeOffset = time * 0.1;

    for (let i = 0; i < volcanoCount; i++) {
      const seed = i * 1000 + timeOffset;
      const vx = this.noise.fbm2D(seed * 0.01, 0, "perlin", 2, 0.5, 2) * this.width;
      const vz = this.noise.fbm2D(0, seed * 0.01, "simplex", 2, 0.5, 2) * this.height;

      const volcanoX = clamp(vx, 10, this.width - 10);
      const volcanoZ = clamp(vz, 10, this.height - 10);

      const height = 30 + Math.random() * 50;
      const radius = 8 + Math.random() * 12;

      this.addVolcano(heightMap, volcanoX, volcanoZ, height, radius);
    }
  }

  private addVolcano(
    heightMap: Float32Array,
    cx: number,
    cz: number,
    height: number,
    radius: number
  ): void {
    const r = Math.ceil(radius * 1.5);
    const cxInt = Math.floor(cx);
    const czInt = Math.floor(cz);

    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cxInt + dx;
        const z = czInt + dz;

        if (x < 0 || x >= this.width || z < 0 || z >= this.height) continue;

        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > radius * 1.5) continue;

        const idx = z * this.width + x;
        const t = dist / radius;

        let coneHeight = 0;
        if (t < 0.3) {
          coneHeight = height * (1 - t * 0.5);
        } else if (t < 1) {
          coneHeight = height * (1 - t) * 0.7;
        } else {
          coneHeight = height * 0.1 * (1.5 - t);
        }

        const noiseVal = this.noise.fbm2D(
          x * 0.3 + cx * 0.01,
          z * 0.3 + cz * 0.01,
          "simplex",
          3, 0.5, 2
        );

        heightMap[idx] += Math.max(0, coneHeight * (0.85 + noiseVal * 0.15));
      }
    }
  }

  private applyRiverIncision(
    heightMap: Float32Array,
    erosionState: ErosionState,
    time: number,
    eraParams: GeologicalEra
  ): void {
    const intensity = eraParams.erosionRate * this.config.erosionRate;
    const timeFactor = time / this.timeline.totalDuration;

    const riverCount = Math.floor(5 + eraParams.erosionRate * 10);
    const step = Math.max(1, Math.floor(this.width / 30));

    for (let r = 0; r < riverCount; r++) {
      const seed = r * 137 + time * 0.01;

      let rx = Math.floor(this.noise.fbm2D(seed * 0.1, 0, "perlin", 2, 0.5, 2) * this.width);
      let rz = 0;

      rx = clamp(rx, step, this.width - step - 1);

      let depth = 0;
      let totalErosion = 0;

      for (let z = 0; z < this.height - step; z += step) {
        const idx = z * this.width + rx;

        const currentHeight = heightMap[idx];
        const incisionDepth = intensity * 8 * timeFactor * (1 + r * 0.1);

        const noiseVal = this.noise.fbm2D(
          rx * 0.05 + time * 0.001,
          z * 0.05,
          "simplex",
          3, 0.5, 2
        );

        const actualIncision = Math.max(0, incisionDepth * (0.7 + noiseVal * 0.6));
        const eroded = Math.min(actualIncision, currentHeight * 0.3);

        this.erodeRiverChannel(heightMap, rx, z, eroded, 3 + r * 0.5);

        erosionState.riverIncision[idx] += eroded;
        totalErosion += eroded;

        depth += eroded;

        const gradL = heightMap[z * this.width + Math.max(0, rx - step)] - currentHeight;
        const gradR = heightMap[z * this.width + Math.min(this.width - 1, rx + step)] - currentHeight;

        if (gradL > gradR * 1.2) {
          rx -= step;
        } else if (gradR > gradL * 1.2) {
          rx += step;
        }

        rx = clamp(rx, step, this.width - step - 1);
      }
    }
  }

  private erodeRiverChannel(
    heightMap: Float32Array,
    cx: number,
    cz: number,
    depth: number,
    width: number
  ): void {
    const cxInt = Math.floor(cx);
    const czInt = Math.floor(cz);
    const r = Math.ceil(width);

    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cxInt + dx;
        const z = czInt + dz;

        if (x < 0 || x >= this.width || z < 0 || z >= this.height) continue;

        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > width) continue;

        const idx = z * this.width + x;
        const falloff = 1 - dist / width;
        const falloffSq = falloff * falloff;

        heightMap[idx] -= depth * falloffSq;
      }
    }
  }

  private applyGlacialErosion(
    heightMap: Float32Array,
    erosionState: ErosionState,
    time: number,
    eraParams: GeologicalEra
  ): void {
    if (eraParams.glacialCoverage <= 0) return;

    const intensity = eraParams.glacialCoverage * this.config.glacialErosionRate;
    const timeFactor = time / this.timeline.totalDuration;

    const glacierLine = this.height * (1 - eraParams.glacialCoverage * 0.6);

    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        const idx = z * this.width + x;
        const height = heightMap[idx];

        const heightFactor = height / 100;
        const latitudeFactor = z < glacierLine ? 1 - z / glacierLine : 0;

        const glacialAmount = intensity * heightFactor * (0.3 + latitudeFactor * 0.7) * timeFactor;

        if (glacialAmount <= 0) continue;

        const noiseVal = this.noise.fbm2D(
          x * 0.03 + time * 0.0005,
          z * 0.03,
          "simplex",
          4, 0.5, 2
        );

        const actualErosion = glacialAmount * (0.6 + noiseVal * 0.4);

        if (height > 30) {
          const uShapeFactor = this.computeUShapeFactor(heightMap, x, z);
          heightMap[idx] -= actualErosion * (0.5 + uShapeFactor * 0.5);
          erosionState.glacialErosion[idx] += actualErosion;
        }

        if (height < 30 && z > glacierLine * 0.5) {
          const moraineDeposit = glacialAmount * 0.3;
          heightMap[idx] += moraineDeposit;
          erosionState.sedimentDeposition[idx] += moraineDeposit;
        }
      }
    }
  }

  private computeUShapeFactor(heightMap: Float32Array, x: number, z: number): number {
    const idx = z * this.width + x;
    const h = heightMap[idx];

    let valleyDepth = 0;
    const samples = 8;
    const radius = 5;

    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2;
      const sx = Math.floor(x + Math.cos(angle) * radius);
      const sz = Math.floor(z + Math.sin(angle) * radius);

      if (sx < 0 || sx >= this.width || sz < 0 || sz >= this.height) continue;

      const sIdx = sz * this.width + sx;
      valleyDepth = Math.max(valleyDepth, heightMap[sIdx] - h);
    }

    return clamp(valleyDepth / 50, 0, 1);
  }

  private applySedimentDeposition(
    heightMap: Float32Array,
    erosionState: ErosionState,
    time: number,
    eraParams: GeologicalEra
  ): void {
    const depositionAmount = eraParams.erosionRate * this.config.erosionRate * 2;
    const timeFactor = time / this.timeline.totalDuration;

    for (let z = 1; z < this.height - 1; z++) {
      for (let x = 1; x < this.width - 1; x++) {
        const idx = z * this.width + x;
        const h = heightMap[idx];

        const hL = heightMap[idx - 1];
        const hR = heightMap[idx + 1];
        const hD = heightMap[idx - this.width];
        const hU = heightMap[idx + this.width];

        const avgNeighbor = (hL + hR + hD + hU) * 0.25;

        if (h < avgNeighbor * 0.8) {
          const deposit = depositionAmount * timeFactor * 0.1;
          heightMap[idx] += deposit;
          erosionState.sedimentDeposition[idx] += deposit;
        }
      }
    }
  }

  private generateRockTypeMap(time: number, eraParams: GeologicalEra): Uint8Array {
    const rockMap = new Uint8Array(this.width * this.height);

    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        const idx = z * this.width + x;

        const tectonicNoise = this.noise.fbm2D(
          x * 0.01 + time * 0.001,
          z * 0.01,
          "perlin",
          4, 0.5, 2
        );

        let rockType: number;

        if (tectonicNoise > 0.4) {
          rockType = eraParams.volcanicActivity > 0.5 ? 1 : 6;
        } else if (tectonicNoise > 0) {
          rockType = 2;
        } else if (tectonicNoise > -0.3) {
          rockType = 4;
        } else {
          rockType = 5;
        }

        const detailNoise = this.noise.fbm2D(
          x * 0.1, z * 0.1,
          "simplex",
          3, 0.5, 2
        );

        if (detailNoise > 0.6) {
          rockType = (rockType + 1) % ROCK_TYPES.length;
        }

        rockMap[idx] = rockType;
      }
    }

    return rockMap;
  }

  private computeTectonicDisplacement(time: number): Float32Array {
    const displacement = new Float32Array(this.width * this.height * 2);

    const timeFactor = time / this.timeline.totalDuration;

    for (const plate of this.plates) {
      const moveX = plate.directionX * plate.speed * timeFactor * 100;
      const moveZ = plate.directionZ * plate.speed * timeFactor * 100;

      for (let z = 0; z < this.height; z++) {
        for (let x = 0; x < this.width; x++) {
          const idx = (z * this.width + x) * 2;

          const dx = x - plate.centerX;
          const dz = z - plate.centerZ;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const influence = Math.max(0, 1 - dist / (plate.size * 1.5));

          if (influence > 0) {
            displacement[idx] += moveX * influence;
            displacement[idx + 1] += moveZ * influence;
          }
        }
      }
    }

    return displacement;
  }

  private interpolateStates(stateA: GeologicalState, stateB: GeologicalState, t: number): GeologicalState {
    const heightMap = new Float32Array(stateA.heightMap.length);
    for (let i = 0; i < heightMap.length; i++) {
      heightMap[i] = lerp(stateA.heightMap[i], stateB.heightMap[i], t);
    }

    const riverIncision = new Float32Array(stateA.erosionState.riverIncision.length);
    const glacialErosion = new Float32Array(stateA.erosionState.glacialErosion.length);
    const sedimentDeposition = new Float32Array(stateA.erosionState.sedimentDeposition.length);

    for (let i = 0; i < riverIncision.length; i++) {
      riverIncision[i] = lerp(stateA.erosionState.riverIncision[i], stateB.erosionState.riverIncision[i], t);
      glacialErosion[i] = lerp(stateA.erosionState.glacialErosion[i], stateB.erosionState.glacialErosion[i], t);
      sedimentDeposition[i] = lerp(stateA.erosionState.sedimentDeposition[i], stateB.erosionState.sedimentDeposition[i], t);
    }

    const tectonicDisplacement = new Float32Array(stateA.tectonicDisplacement.length);
    for (let i = 0; i < tectonicDisplacement.length; i++) {
      tectonicDisplacement[i] = lerp(stateA.tectonicDisplacement[i], stateB.tectonicDisplacement[i], t);
    }

    return {
      time: lerp(stateA.time, stateB.time, t),
      eraIndex: t < 0.5 ? stateA.eraIndex : stateB.eraIndex,
      eraProgress: lerp(stateA.eraProgress, stateB.eraProgress, t),
      heightMap,
      rockTypeMap: t < 0.5 ? stateA.rockTypeMap : stateB.rockTypeMap,
      erosionState: {
        riverIncision,
        glacialErosion,
        sedimentDeposition
      },
      tectonicDisplacement
    };
  }

  getTimeline(): GeologicalTimeline {
    return this.timeline;
  }

  getPlates(): TectonicPlate[] {
    return [...this.plates];
  }

  getKeyframeTimes(): number[] {
    return Array.from(this.keyframes.keys()).sort((a, b) => b - a);
  }

  getConfig(): GeologicalSimulationConfig {
    return { ...this.config };
  }

  setConfig(config: Partial<GeologicalSimulationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  static getRockTypes(): typeof ROCK_TYPES {
    return ROCK_TYPES;
  }

  static getPrehistoricEras(): GeologicalEra[] {
    return PREHISTORIC_ERAS;
  }
}
