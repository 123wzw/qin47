import { OctreeNode, OctreeNodeData } from "./octreeNode";
import { Vector3, AABB } from "@terrain-forge/shared";

export interface LODOctreeConfig {
  worldSize: number;
  maxDepth: number;
  baseChunkSize: number;
  lodDistances: number[];
}

export interface ChunkData extends OctreeNodeData {
  needsRebuild: boolean;
  visible: boolean;
}

export class LODOctree {
  private root: OctreeNode<ChunkData>;
  private config: LODOctreeConfig;
  private cameraPosition: Vector3 = { x: 0, y: 0, z: 0 };
  private activeNodes: Map<string, OctreeNode<ChunkData>> = new Map();

  constructor(config: LODOctreeConfig) {
    this.config = config;
    this.root = new OctreeNode<ChunkData>(
      { x: 0, y: config.worldSize / 2, z: 0 },
      config.worldSize
    );
    this.root.data = {
      id: "root",
      lod: 0,
      position: { x: 0, y: config.worldSize / 2, z: 0 },
      size: config.worldSize,
      needsRebuild: false,
      visible: true
    };
  }

  update(cameraPosition: Vector3): {
    added: OctreeNode<ChunkData>[];
    removed: OctreeNode<ChunkData>[];
    updated: OctreeNode<ChunkData>[];
  } {
    this.cameraPosition = { ...cameraPosition };

    const previousNodes = new Set(this.activeNodes.keys());
    const currentNodes = new Set<string>();

    const added: OctreeNode<ChunkData>[] = [];
    const removed: OctreeNode<ChunkData>[] = [];
    const updated: OctreeNode<ChunkData>[] = [];

    this.traverseForLOD(this.root, cameraPosition, (node) => {
      const nodeId = this.getNodeId(node);
      currentNodes.add(nodeId);

      if (!previousNodes.has(nodeId)) {
        if (node.data) {
          node.data.needsRebuild = true;
        }
        added.push(node);
        this.activeNodes.set(nodeId, node);
      }
    });

    for (const nodeId of previousNodes) {
      if (!currentNodes.has(nodeId)) {
        const node = this.activeNodes.get(nodeId);
        if (node) {
          removed.push(node);
        }
        this.activeNodes.delete(nodeId);
      }
    }

    return { added, removed, updated };
  }

  private traverseForLOD(
    node: OctreeNode<ChunkData>,
    cameraPos: Vector3,
    callback: (node: OctreeNode<ChunkData>) => void
  ): void {
    const distance = node.distanceToPoint(cameraPos);
    const lodLevel = this.getLODLevel(distance, node.size);

    const targetDepth = Math.min(lodLevel, this.config.maxDepth);

    if (node.depth >= targetDepth) {
      if (!node.isLeaf) {
        node.merge();
        if (!node.data) {
          node.data = this.createChunkData(node);
        }
      }
      callback(node);
      return;
    }

    if (node.isLeaf && node.depth < this.config.maxDepth) {
      node.subdivide();
      for (const child of node.children) {
        child.data = this.createChunkData(child);
      }
    }

    for (const child of node.children) {
      this.traverseForLOD(child, cameraPos, callback);
    }
  }

  private getLODLevel(distance: number, nodeSize: number): number {
    for (let i = this.config.lodDistances.length - 1; i >= 0; i--) {
      if (distance > this.config.lodDistances[i]) {
        return Math.max(0, i);
      }
    }
    return this.config.lodDistances.length;
  }

  private createChunkData(node: OctreeNode<ChunkData>): ChunkData {
    return {
      id: this.getNodeId(node),
      lod: node.depth,
      position: { ...node.center },
      size: node.size,
      needsRebuild: true,
      visible: true
    };
  }

  private getNodeId(node: OctreeNode<ChunkData>): string {
    return `octree_${node.depth}_${Math.floor(node.center.x)}_${Math.floor(node.center.y)}_${Math.floor(node.center.z)}`;
  }

  getActiveNodes(): OctreeNode<ChunkData>[] {
    return Array.from(this.activeNodes.values());
  }

  getNodeCount(): number {
    return this.activeNodes.size;
  }

  getConfig(): LODOctreeConfig {
    return { ...this.config };
  }

  setConfig(config: LODOctreeConfig): void {
    this.config = config;
    this.root = new OctreeNode<ChunkData>(
      { x: 0, y: config.worldSize / 2, z: 0 },
      config.worldSize
    );
    this.root.data = {
      id: "root",
      lod: 0,
      position: { x: 0, y: config.worldSize / 2, z: 0 },
      size: config.worldSize,
      needsRebuild: false,
      visible: true
    };
    this.activeNodes.clear();
  }

  queryFrustum(frustumPlanes: any[]): OctreeNode<ChunkData>[] {
    const result: OctreeNode<ChunkData>[] = [];

    for (const node of this.activeNodes.values()) {
      if (this.nodeInFrustum(node, frustumPlanes)) {
        result.push(node);
      }
    }

    return result;
  }

  private nodeInFrustum(node: OctreeNode<ChunkData>, planes: any[]): boolean {
    const center = node.center;
    const halfSize = node.size / 2;

    for (const plane of planes) {
      const d = plane.x * center.x + plane.y * center.y + plane.z * center.z + plane.w;
      const r = Math.abs(plane.x) * halfSize + Math.abs(plane.y) * halfSize + Math.abs(plane.z) * halfSize;
      if (d + r < 0) return false;
    }

    return true;
  }

  getRoot(): OctreeNode<ChunkData> {
    return this.root;
  }
}
