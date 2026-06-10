import { TerrainTile, Vector3, clamp, ColorRGB } from "@terrain-forge/shared";
import { BiomeSystem } from "./biomeSystem";

export interface MeshData {
  vertices: Float32Array;
  indices: Uint32Array;
  normals: Float32Array;
  colors: Float32Array;
  uvs: Float32Array;
  vertexCount: number;
  indexCount: number;
}

export interface MeshBuildOptions {
  skirts?: boolean;
  skirtHeight?: number;
  skirtDepth?: number;
}

export class TerrainMeshBuilder {
  private biomeSystem: BiomeSystem;
  private maxHeight: number;
  private seaLevel: number;
  private defaultOptions: Required<MeshBuildOptions> = {
    skirts: true,
    skirtHeight: 10,
    skirtDepth: 0.5
  };

  constructor(biomeSystem: BiomeSystem, maxHeight: number, seaLevel: number) {
    this.biomeSystem = biomeSystem;
    this.maxHeight = maxHeight;
    this.seaLevel = seaLevel;
  }

  buildMesh(
    tile: TerrainTile,
    basePosition: Vector3 = { x: 0, y: 0, z: 0 },
    options?: MeshBuildOptions
  ): MeshData {
    const opts = { ...this.defaultOptions, ...options };
    const { size, heightMap, normalMap, biomeMap, lod } = tile;
    const step = Math.pow(2, lod);
    const resolution = Math.floor(size / step) + 1;

    let vertexCount = resolution * resolution;
    let indexCount = (resolution - 1) * (resolution - 1) * 6;

    if (opts.skirts) {
      const skirtVerts = (resolution - 1) * 8 + 4;
      const skirtIndices = (resolution - 1) * 12;
      vertexCount += skirtVerts;
      indexCount += skirtIndices;
    }

    const vertices = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices = new Uint32Array(indexCount);

    for (let z = 0; z < resolution; z++) {
      for (let x = 0; x < resolution; x++) {
        const idx = z * resolution + x;
        const height = heightMap[idx];

        vertices[idx * 3] = basePosition.x + x * step;
        vertices[idx * 3 + 1] = basePosition.y + height;
        vertices[idx * 3 + 2] = basePosition.z + z * step;

        const normalIdx = idx * 3;
        normals[idx * 3] = normalMap[normalIdx];
        normals[idx * 3 + 1] = normalMap[normalIdx + 1];
        normals[idx * 3 + 2] = normalMap[normalIdx + 2];

        const biomeIndex = biomeMap[idx];
        const biome = this.biomeSystem.getBiomes()[biomeIndex] || this.biomeSystem.getBiomes()[0];

        const slope = 1 - normalMap[normalIdx + 1];
        const color = this.getVertexColor(biome.color, height, slope);

        colors[idx * 3] = color.r;
        colors[idx * 3 + 1] = color.g;
        colors[idx * 3 + 2] = color.b;

        uvs[idx * 2] = x / (resolution - 1);
        uvs[idx * 2 + 1] = z / (resolution - 1);
      }
    }

    let indexIdx = 0;
    for (let z = 0; z < resolution - 1; z++) {
      for (let x = 0; x < resolution - 1; x++) {
        const topLeft = z * resolution + x;
        const topRight = topLeft + 1;
        const bottomLeft = (z + 1) * resolution + x;
        const bottomRight = bottomLeft + 1;

        indices[indexIdx++] = topLeft;
        indices[indexIdx++] = bottomLeft;
        indices[indexIdx++] = topRight;

        indices[indexIdx++] = topRight;
        indices[indexIdx++] = bottomLeft;
        indices[indexIdx++] = bottomRight;
      }
    }

    if (opts.skirts) {
      this.buildSkirts(
        vertices,
        normals,
        colors,
        uvs,
        indices,
        resolution,
        step,
        indexIdx,
        heightMap,
        normalMap,
        biomeMap,
        opts.skirtHeight,
        opts.skirtDepth
      );
    }

    return {
      vertices,
      indices,
      normals,
      colors,
      uvs,
      vertexCount,
      indexCount
    };
  }

  buildWireframeMesh(tile: TerrainTile, basePosition: Vector3 = { x: 0, y: 0, z: 0 }): MeshData {
    const { size, heightMap, lod } = tile;
    const step = Math.pow(2, lod);
    const resolution = Math.floor(size / step) + 1;
    const vertexCount = resolution * resolution;

    const lineCount = (resolution - 1) * resolution * 2;
    const indices = new Uint32Array(lineCount * 2);
    const vertices = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);

    for (let z = 0; z < resolution; z++) {
      for (let x = 0; x < resolution; x++) {
        const idx = z * resolution + x;
        const height = heightMap[idx];

        vertices[idx * 3] = basePosition.x + x * step;
        vertices[idx * 3 + 1] = basePosition.y + height;
        vertices[idx * 3 + 2] = basePosition.z + z * step;

        const normalizedHeight = height / this.maxHeight;
        colors[idx * 3] = 0.5 + normalizedHeight * 0.5;
        colors[idx * 3 + 1] = 0.5;
        colors[idx * 3 + 2] = 0.5;
      }
    }

    let idx = 0;
    for (let z = 0; z < resolution; z++) {
      for (let x = 0; x < resolution - 1; x++) {
        indices[idx++] = z * resolution + x;
        indices[idx++] = z * resolution + x + 1;
      }
    }

    for (let x = 0; x < resolution; x++) {
      for (let z = 0; z < resolution - 1; z++) {
        indices[idx++] = z * resolution + x;
        indices[idx++] = (z + 1) * resolution + x;
      }
    }

    return {
      vertices,
      indices,
      normals: new Float32Array(0),
      colors,
      uvs: new Float32Array(0),
      vertexCount,
      indexCount: lineCount * 2
    };
  }

  private buildSkirts(
    vertices: Float32Array,
    normals: Float32Array,
    colors: Float32Array,
    uvs: Float32Array,
    indices: Uint32Array,
    resolution: number,
    step: number,
    startIndex: number,
    heightMap: Float32Array,
    normalMap: Float32Array,
    biomeMap: Uint8Array,
    skirtHeight: number,
    skirtDepth: number
  ): number {
    let idx = startIndex;
    let vertexIdx = resolution * resolution;

    const addSkirtVertex = (
      x: number, z: number,
      height: number,
      normalX: number, normalY: number, normalZ: number,
      colorR: number, colorG: number, colorB: number,
      u: number, v: number
    ) => {
      vertices[vertexIdx * 3] = x * step;
      vertices[vertexIdx * 3 + 1] = height;
      vertices[vertexIdx * 3 + 2] = z * step;

      normals[vertexIdx * 3] = normalX;
      normals[vertexIdx * 3 + 1] = normalY;
      normals[vertexIdx * 3 + 2] = normalZ;

      colors[vertexIdx * 3] = colorR;
      colors[vertexIdx * 3 + 1] = colorG;
      colors[vertexIdx * 3 + 2] = colorB;

      uvs[vertexIdx * 2] = u;
      uvs[vertexIdx * 2 + 1] = v;

      return vertexIdx++;
    };

    const addQuad = (i0: number, i1: number, i2: number, i3: number) => {
      indices[idx++] = i0;
      indices[idx++] = i2;
      indices[idx++] = i1;
      indices[idx++] = i1;
      indices[idx++] = i2;
      indices[idx++] = i3;
    };

    // 北边裙边 (z = 0)
    for (let x = 0; x < resolution - 1; x++) {
      const topIdx = x;
      const topHeight = heightMap[topIdx];
      const bottomHeight = topHeight - skirtHeight;

      const normalIdx = topIdx * 3;
      const normalY = normalMap[normalIdx + 1];
      const slope = 1 - normalY;

      const biomeIndex = biomeMap[topIdx];
      const biome = this.biomeSystem.getBiomes()[biomeIndex] || this.biomeSystem.getBiomes()[0];
      const color = this.getVertexColor(biome.color, topHeight, slope);

      const skirtBottomY = Math.max(0, bottomHeight);
      const darkFactor = 0.6;

      const i0 = addSkirtVertex(x, 0, topHeight,
        normalMap[normalIdx], normalMap[normalIdx + 1], normalMap[normalIdx + 2],
        color.r, color.g, color.b,
        x / (resolution - 1), 0);

      const i1 = addSkirtVertex(x, -skirtDepth, skirtBottomY,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        x / (resolution - 1), -0.1);

      const i2 = addSkirtVertex(x + 1, 0, heightMap[topIdx + 1],
        normalMap[(topIdx + 1) * 3], normalMap[(topIdx + 1) * 3 + 1], normalMap[(topIdx + 1) * 3 + 2],
        color.r, color.g, color.b,
        (x + 1) / (resolution - 1), 0);

      const topNextHeight = heightMap[topIdx + 1];
      const bottomNextHeight = Math.max(0, topNextHeight - skirtHeight);
      const i3 = addSkirtVertex(x + 1, -skirtDepth, bottomNextHeight,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        (x + 1) / (resolution - 1), -0.1);

      addQuad(i0, i1, i2, i3);
    }

    // 南边裙边 (z = resolution - 1)
    for (let x = 0; x < resolution - 1; x++) {
      const topIdx = (resolution - 1) * resolution + x;
      const topHeight = heightMap[topIdx];
      const bottomHeight = topHeight - skirtHeight;

      const normalIdx = topIdx * 3;
      const normalY = normalMap[normalIdx + 1];
      const slope = 1 - normalY;

      const biomeIndex = biomeMap[topIdx];
      const biome = this.biomeSystem.getBiomes()[biomeIndex] || this.biomeSystem.getBiomes()[0];
      const color = this.getVertexColor(biome.color, topHeight, slope);

      const skirtBottomY = Math.max(0, bottomHeight);
      const darkFactor = 0.6;

      const i0 = addSkirtVertex(x, resolution - 1, topHeight,
        normalMap[normalIdx], normalMap[normalIdx + 1], normalMap[normalIdx + 2],
        color.r, color.g, color.b,
        x / (resolution - 1), 1);

      const i1 = addSkirtVertex(x + 1, resolution - 1, heightMap[topIdx + 1],
        normalMap[(topIdx + 1) * 3], normalMap[(topIdx + 1) * 3 + 1], normalMap[(topIdx + 1) * 3 + 2],
        color.r, color.g, color.b,
        (x + 1) / (resolution - 1), 1);

      const i2 = addSkirtVertex(x, resolution - 1 + skirtDepth, skirtBottomY,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        x / (resolution - 1), 1.1);

      const topNextHeight = heightMap[topIdx + 1];
      const bottomNextHeight = Math.max(0, topNextHeight - skirtHeight);
      const i3 = addSkirtVertex(x + 1, resolution - 1 + skirtDepth, bottomNextHeight,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        (x + 1) / (resolution - 1), 1.1);

      addQuad(i0, i2, i1, i3);
    }

    // 西边裙边 (x = 0)
    for (let z = 0; z < resolution - 1; z++) {
      const leftIdx = z * resolution;
      const leftHeight = heightMap[leftIdx];
      const bottomHeight = leftHeight - skirtHeight;

      const normalIdx = leftIdx * 3;
      const normalY = normalMap[normalIdx + 1];
      const slope = 1 - normalY;

      const biomeIndex = biomeMap[leftIdx];
      const biome = this.biomeSystem.getBiomes()[biomeIndex] || this.biomeSystem.getBiomes()[0];
      const color = this.getVertexColor(biome.color, leftHeight, slope);

      const skirtBottomY = Math.max(0, bottomHeight);
      const darkFactor = 0.6;

      const i0 = addSkirtVertex(0, z, leftHeight,
        normalMap[normalIdx], normalMap[normalIdx + 1], normalMap[normalIdx + 2],
        color.r, color.g, color.b,
        0, z / (resolution - 1));

      const i1 = addSkirtVertex(-skirtDepth, z, skirtBottomY,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        -0.1, z / (resolution - 1));

      const nextIdx = (z + 1) * resolution;
      const nextHeight = heightMap[nextIdx];
      const i2 = addSkirtVertex(0, z + 1, nextHeight,
        normalMap[nextIdx * 3], normalMap[nextIdx * 3 + 1], normalMap[nextIdx * 3 + 2],
        color.r, color.g, color.b,
        0, (z + 1) / (resolution - 1));

      const bottomNextHeight = Math.max(0, nextHeight - skirtHeight);
      const i3 = addSkirtVertex(-skirtDepth, z + 1, bottomNextHeight,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        -0.1, (z + 1) / (resolution - 1));

      addQuad(i0, i2, i1, i3);
    }

    // 东边裙边 (x = resolution - 1)
    for (let z = 0; z < resolution - 1; z++) {
      const rightIdx = z * resolution + (resolution - 1);
      const rightHeight = heightMap[rightIdx];
      const bottomHeight = rightHeight - skirtHeight;

      const normalIdx = rightIdx * 3;
      const normalY = normalMap[normalIdx + 1];
      const slope = 1 - normalY;

      const biomeIndex = biomeMap[rightIdx];
      const biome = this.biomeSystem.getBiomes()[biomeIndex] || this.biomeSystem.getBiomes()[0];
      const color = this.getVertexColor(biome.color, rightHeight, slope);

      const skirtBottomY = Math.max(0, bottomHeight);
      const darkFactor = 0.6;

      const i0 = addSkirtVertex(resolution - 1, z, rightHeight,
        normalMap[normalIdx], normalMap[normalIdx + 1], normalMap[normalIdx + 2],
        color.r, color.g, color.b,
        1, z / (resolution - 1));

      const nextIdx = (z + 1) * resolution + (resolution - 1);
      const nextHeight = heightMap[nextIdx];
      const i1 = addSkirtVertex(resolution - 1, z + 1, nextHeight,
        normalMap[nextIdx * 3], normalMap[nextIdx * 3 + 1], normalMap[nextIdx * 3 + 2],
        color.r, color.g, color.b,
        1, (z + 1) / (resolution - 1));

      const i2 = addSkirtVertex(resolution - 1 + skirtDepth, z, skirtBottomY,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        1.1, z / (resolution - 1));

      const bottomNextHeight = Math.max(0, nextHeight - skirtHeight);
      const i3 = addSkirtVertex(resolution - 1 + skirtDepth, z + 1, bottomNextHeight,
        0, -1, 0,
        color.r * darkFactor, color.g * darkFactor, color.b * darkFactor,
        1.1, (z + 1) / (resolution - 1));

      addQuad(i0, i1, i2, i3);
    }

    return idx;
  }

  private getVertexColor(baseColor: ColorRGB, height: number, slope: number): ColorRGB {
    let { r, g, b } = baseColor;

    const heightFactor = clamp(height / this.maxHeight, 0, 1);
    const lightness = 0.7 + heightFactor * 0.3;
    r *= lightness;
    g *= lightness;
    b *= lightness;

    const rockColor = { r: 0.5, g: 0.5, b: 0.45 };
    const slopeFactor = smoothstep(0.3, 0.7, slope);
    r = r * (1 - slopeFactor) + rockColor.r * slopeFactor;
    g = g * (1 - slopeFactor) + rockColor.g * slopeFactor;
    b = b * (1 - slopeFactor) + rockColor.b * slopeFactor;

    if (height <= this.seaLevel) {
      const waterFactor = clamp((this.seaLevel - height) / 10, 0, 1);
      const waterColor = { r: 0.1, g: 0.3, b: 0.6 };
      r = r * (1 - waterFactor * 0.5) + waterColor.r * waterFactor * 0.5;
      g = g * (1 - waterFactor * 0.5) + waterColor.g * waterFactor * 0.5;
      b = b * (1 - waterFactor * 0.5) + waterColor.b * waterFactor * 0.5;
    }

    return {
      r: clamp(r, 0, 1),
      g: clamp(g, 0, 1),
      b: clamp(b, 0, 1)
    };
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
