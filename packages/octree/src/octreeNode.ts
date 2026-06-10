import { Vector3, AABB, clamp } from "@terrain-forge/shared";

export interface OctreeNodeData {
  id: string;
  lod: number;
  position: Vector3;
  size: number;
}

export class OctreeNode<T extends OctreeNodeData> {
  public bounds: AABB;
  public data: T | null = null;
  public children: OctreeNode<T>[] = [];
  public isLeaf: boolean = true;
  public depth: number;

  constructor(center: Vector3, size: number, depth: number = 0) {
    this.bounds = {
      min: {
        x: center.x - size / 2,
        y: center.y - size / 2,
        z: center.z - size / 2
      },
      max: {
        x: center.x + size / 2,
        y: center.y + size / 2,
        z: center.z + size / 2
      }
    };
    this.depth = depth;
  }

  get center(): Vector3 {
    return {
      x: (this.bounds.min.x + this.bounds.max.x) / 2,
      y: (this.bounds.min.y + this.bounds.max.y) / 2,
      z: (this.bounds.min.z + this.bounds.max.z) / 2
    };
  }

  get size(): number {
    return this.bounds.max.x - this.bounds.min.x;
  }

  subdivide(): void {
    if (!this.isLeaf) return;

    const halfSize = this.size / 2;
    const quarterSize = halfSize / 2;
    const center = this.center;
    const newDepth = this.depth + 1;

    const offsets = [
      { x: -quarterSize, y: -quarterSize, z: -quarterSize },
      { x: quarterSize, y: -quarterSize, z: -quarterSize },
      { x: -quarterSize, y: quarterSize, z: -quarterSize },
      { x: quarterSize, y: quarterSize, z: -quarterSize },
      { x: -quarterSize, y: -quarterSize, z: quarterSize },
      { x: quarterSize, y: -quarterSize, z: quarterSize },
      { x: -quarterSize, y: quarterSize, z: quarterSize },
      { x: quarterSize, y: quarterSize, z: quarterSize }
    ];

    for (const offset of offsets) {
      const child = new OctreeNode<T>(
        {
          x: center.x + offset.x,
          y: center.y + offset.y,
          z: center.z + offset.z
        },
        halfSize,
        newDepth
      );
      this.children.push(child);
    }

    this.isLeaf = false;
  }

  merge(): void {
    if (this.isLeaf) return;
    this.children = [];
    this.isLeaf = true;
  }

  containsPoint(point: Vector3): boolean {
    return (
      point.x >= this.bounds.min.x && point.x < this.bounds.max.x &&
      point.y >= this.bounds.min.y && point.y < this.bounds.max.y &&
      point.z >= this.bounds.min.z && point.z < this.bounds.max.z
    );
  }

  distanceToPoint(point: Vector3): number {
    const center = this.center;
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const dz = point.z - center.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  distanceSquaredToPoint(point: Vector3): number {
    const center = this.center;
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const dz = point.z - center.z;
    return dx * dx + dy * dy + dz * dz;
  }

  intersectsAABB(other: AABB): boolean {
    return (
      this.bounds.min.x <= other.max.x && this.bounds.max.x >= other.min.x &&
      this.bounds.min.y <= other.max.y && this.bounds.max.y >= other.min.y &&
      this.bounds.min.z <= other.max.z && this.bounds.max.z >= other.min.z
    );
  }
}
