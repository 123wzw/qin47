export interface GeometryAttribute {
  name: string;
  itemSize: number;
  data: Float32Array | Uint32Array | Uint16Array | Uint8Array;
  normalized?: boolean;
  divisor?: number;
}

export interface GeometryData {
  attributes: GeometryAttribute[];
  indices?: Uint32Array | Uint16Array;
  drawMode?: number;
  vertexCount: number;
}

export class Geometry {
  public attributes: Map<string, GeometryAttribute> = new Map();
  public indices: Uint32Array | Uint16Array | null = null;
  public drawMode: number;
  public vertexCount: number = 0;

  constructor(data?: GeometryData) {
    this.drawMode = data?.drawMode || 4;
    if (data) {
      this.setData(data);
    }
  }

  setData(data: GeometryData): void {
    this.attributes.clear();
    for (const attr of data.attributes) {
      this.attributes.set(attr.name, attr);
    }
    this.indices = data.indices || null;
    this.vertexCount = data.vertexCount;
    this.drawMode = data.drawMode || 4;
  }

  getAttribute(name: string): GeometryAttribute | undefined {
    return this.attributes.get(name);
  }

  setAttribute(name: string, attribute: GeometryAttribute): void {
    this.attributes.set(name, attribute);
  }

  getIndexCount(): number {
    if (this.indices) {
      return this.indices.length;
    }
    return this.vertexCount;
  }

  dispose(): void {
    this.attributes.clear();
    this.indices = null;
  }
}
