import { Vector3 } from "@terrain-forge/shared";

export interface QuadtreeConfig {
  worldSize: number;
  maxDepth: number;
  baseChunkSize: number;
  lodDistances: number[];
}

export interface TerrainChunkData {
  id: string;
  lod: number;
  x: number;
  z: number;
  size: number;
  needsRebuild: boolean;
  visible: boolean;
  dataVersion: number;
}

export class TerrainQuadtree {
  private config: QuadtreeConfig;
  private cameraPosition: Vector3 = { x: 0, y: 0, z: 0 };
  private activeChunks: Map<string, TerrainChunkData> = new Map();

  constructor(config: QuadtreeConfig) {
    this.config = config;
  }

  update(cameraPosition: Vector3): {
    added: TerrainChunkData[];
    removed: TerrainChunkData[];
  } {
    this.cameraPosition = { ...cameraPosition };

    const previousChunks = new Set(this.activeChunks.keys());
    const currentChunks = new Set<string>();

    const added: TerrainChunkData[] = [];
    const removed: TerrainChunkData[] = [];

    const halfWorld = this.config.worldSize / 2;
    this.subdivideChunk(
      0,
      -halfWorld,
      -halfWorld,
      this.config.worldSize,
      0,
      currentChunks,
      added
    );

    for (const chunkId of previousChunks) {
      if (!currentChunks.has(chunkId)) {
        const chunk = this.activeChunks.get(chunkId);
        if (chunk) {
          removed.push(chunk);
        }
        this.activeChunks.delete(chunkId);
      }
    }

    return { added, removed };
  }

  private subdivideChunk(
    depth: number,
    x: number,
    z: number,
    size: number,
    lod: number,
    currentChunks: Set<string>,
    added: TerrainChunkData[]
  ): void {
    const chunkId = this.getChunkId(depth, x, z, size);
    const centerX = x + size / 2;
    const centerZ = z + size / 2;

    const distance = this.getDistance(centerX, centerZ);

    const targetLOD = this.getLODLevel(distance);

    if (depth >= this.config.maxDepth || targetLOD <= lod) {
      const chunk = this.getOrCreateChunk(depth, x, z, size, lod);
      currentChunks.add(chunkId);

      if (!this.activeChunks.has(chunkId)) {
        chunk.needsRebuild = true;
        added.push(chunk);
        this.activeChunks.set(chunkId, chunk);
      }
      return;
    }

    const childSize = size / 2;
    const childDepth = depth + 1;
    const childLOD = lod + 1;

    this.subdivideChunk(childDepth, x, z, childSize, childLOD, currentChunks, added);
    this.subdivideChunk(childDepth, x + childSize, z, childSize, childLOD, currentChunks, added);
    this.subdivideChunk(childDepth, x, z + childSize, childSize, childLOD, currentChunks, added);
    this.subdivideChunk(childDepth, x + childSize, z + childSize, childSize, childLOD, currentChunks, added);
  }

  private getDistance(centerX: number, centerZ: number): number {
    const dx = centerX - this.cameraPosition.x;
    const dz = centerZ - this.cameraPosition.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  private getLODLevel(distance: number): number {
    for (let i = this.config.lodDistances.length - 1; i >= 0; i--) {
      if (distance > this.config.lodDistances[i]) {
        return Math.max(0, i);
      }
    }
    return this.config.lodDistances.length;
  }

  private getOrCreateChunk(
    depth: number,
    x: number,
    z: number,
    size: number,
    lod: number
  ): TerrainChunkData {
    const id = this.getChunkId(depth, x, z, size);
    let chunk = this.activeChunks.get(id);

    if (!chunk) {
      chunk = {
        id,
        lod,
        x,
        z,
        size,
        needsRebuild: true,
        visible: true,
        dataVersion: 0
      };
    }

    return chunk;
  }

  private getChunkId(depth: number, x: number, z: number, size: number): string {
    return `chunk_${depth}_${Math.floor(x)}_${Math.floor(z)}_${size}`;
  }

  getActiveChunks(): TerrainChunkData[] {
    return Array.from(this.activeChunks.values());
  }

  getChunkCount(): number {
    return this.activeChunks.size;
  }

  getConfig(): QuadtreeConfig {
    return { ...this.config };
  }

  setConfig(config: QuadtreeConfig): void {
    this.config = config;
    this.activeChunks.clear();
  }

  markChunkForRebuild(chunkId: string): void {
    const chunk = this.activeChunks.get(chunkId);
    if (chunk) {
      chunk.needsRebuild = true;
    }
  }

  getChunkAtPosition(worldX: number, worldZ: number): TerrainChunkData | null {
    for (const chunk of this.activeChunks.values()) {
      if (
        worldX >= chunk.x && worldX < chunk.x + chunk.size &&
        worldZ >= chunk.z && worldZ < chunk.z + chunk.size
      ) {
        return chunk;
      }
    }
    return null;
  }

  getNeighbors(chunk: TerrainChunkData): {
    north: TerrainChunkData | null;
    south: TerrainChunkData | null;
    east: TerrainChunkData | null;
    west: TerrainChunkData | null;
    northeast: TerrainChunkData | null;
    northwest: TerrainChunkData | null;
    southeast: TerrainChunkData | null;
    southwest: TerrainChunkData | null;
  } {
    const { x, z, size } = chunk;

    return {
      north: this.findChunkAt(x + size / 2, z - size / 2),
      south: this.findChunkAt(x + size / 2, z + size + size / 2),
      east: this.findChunkAt(x + size + size / 2, z + size / 2),
      west: this.findChunkAt(x - size / 2, z + size / 2),
      northeast: this.findChunkAt(x + size + size / 2, z - size / 2),
      northwest: this.findChunkAt(x - size / 2, z - size / 2),
      southeast: this.findChunkAt(x + size + size / 2, z + size + size / 2),
      southwest: this.findChunkAt(x - size / 2, z + size + size / 2)
    };
  }

  private findChunkAt(worldX: number, worldZ: number): TerrainChunkData | null {
    let bestChunk: TerrainChunkData | null = null;
    let bestSize = Infinity;

    for (const chunk of this.activeChunks.values()) {
      if (
        worldX >= chunk.x && worldX < chunk.x + chunk.size &&
        worldZ >= chunk.z && worldZ < chunk.z + chunk.size
      ) {
        if (chunk.size < bestSize) {
          bestSize = chunk.size;
          bestChunk = chunk;
        }
      }
    }

    return bestChunk;
  }

  getLODDifference(neighbor: TerrainChunkData | null, currentLOD: number): number {
    if (!neighbor) return 0;
    return Math.abs(neighbor.lod - currentLOD);
  }
}
