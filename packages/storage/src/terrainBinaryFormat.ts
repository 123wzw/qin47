import { TerrainTile } from "@terrain-forge/shared";

const TERRAIN_MAGIC = 0x5445524E;
const VERSION = 1;

export interface TerrainTileHeader {
  magic: number;
  version: number;
  tileX: number;
  tileZ: number;
  size: number;
  lod: number;
  resolution: number;
  timestamp: number;
  heightMapOffset: number;
  normalMapOffset: number;
  biomeMapOffset: number;
  waterMapOffset: number;
  caveMapOffset: number;
  totalSize: number;
}

export class TerrainBinaryFormat {
  static encode(tile: TerrainTile): Buffer {
    const step = Math.pow(2, tile.lod);
    const resolution = Math.floor(tile.size / step) + 1;

    const heightMapSize = resolution * resolution * 4;
    const normalMapSize = resolution * resolution * 3 * 4;
    const biomeMapSize = resolution * resolution;
    const waterMapSize = resolution * resolution * 4;
    const caveMapSize = resolution * resolution;

    const headerSize = 56;

    let offset = headerSize;
    const heightMapOffset = offset;
    offset += heightMapSize;
    const normalMapOffset = offset;
    offset += normalMapSize;
    const biomeMapOffset = offset;
    offset += biomeMapSize;
    const waterMapOffset = offset;
    offset += waterMapSize;
    const caveMapOffset = offset;
    offset += caveMapSize;

    const buffer = Buffer.alloc(offset);

    buffer.writeUInt32LE(TERRAIN_MAGIC, 0);
    buffer.writeUInt32LE(VERSION, 4);
    buffer.writeInt32LE(tile.x, 8);
    buffer.writeInt32LE(tile.z, 12);
    buffer.writeUInt32LE(tile.size, 16);
    buffer.writeUInt32LE(tile.lod, 20);
    buffer.writeUInt32LE(resolution, 24);
    buffer.writeBigUInt64LE(BigInt(tile.timestamp), 28);
    buffer.writeUInt32LE(heightMapOffset, 36);
    buffer.writeUInt32LE(normalMapOffset, 40);
    buffer.writeUInt32LE(biomeMapOffset, 44);
    buffer.writeUInt32LE(waterMapOffset, 48);
    buffer.writeUInt32LE(caveMapOffset, 52);

    const heightData = Buffer.from(tile.heightMap.buffer);
    heightData.copy(buffer, heightMapOffset);

    const normalData = Buffer.from(tile.normalMap.buffer);
    normalData.copy(buffer, normalMapOffset);

    const biomeData = Buffer.from(tile.biomeMap.buffer);
    biomeData.copy(buffer, biomeMapOffset);

    const waterData = Buffer.from(tile.waterMap.buffer);
    waterData.copy(buffer, waterMapOffset);

    const caveData = Buffer.from(tile.caveMap.buffer);
    caveData.copy(buffer, caveMapOffset);

    return buffer;
  }

  static decode(buffer: Buffer): TerrainTile {
    const magic = buffer.readUInt32LE(0);
    if (magic !== TERRAIN_MAGIC) {
      throw new Error("Invalid terrain file magic number");
    }

    const version = buffer.readUInt32LE(4);
    if (version !== VERSION) {
      throw new Error(`Unsupported terrain file version: ${version}`);
    }

    const tileX = buffer.readInt32LE(8);
    const tileZ = buffer.readInt32LE(12);
    const size = buffer.readUInt32LE(16);
    const lod = buffer.readUInt32LE(20);
    const resolution = buffer.readUInt32LE(24);
    const timestamp = Number(buffer.readBigUInt64LE(28));

    const heightMapOffset = buffer.readUInt32LE(36);
    const normalMapOffset = buffer.readUInt32LE(40);
    const biomeMapOffset = buffer.readUInt32LE(44);
    const waterMapOffset = buffer.readUInt32LE(48);
    const caveMapOffset = buffer.readUInt32LE(52);

    const pixelCount = resolution * resolution;

    const heightMap = new Float32Array(
      buffer.slice(heightMapOffset, heightMapOffset + pixelCount * 4).buffer
    );

    const normalMap = new Float32Array(
      buffer.slice(normalMapOffset, normalMapOffset + pixelCount * 3 * 4).buffer
    );

    const biomeMap = new Uint8Array(
      buffer.slice(biomeMapOffset, biomeMapOffset + pixelCount).buffer
    );

    const waterMap = new Float32Array(
      buffer.slice(waterMapOffset, waterMapOffset + pixelCount * 4).buffer
    );

    const caveMap = new Uint8Array(
      buffer.slice(caveMapOffset, caveMapOffset + pixelCount).buffer
    );

    return {
      x: tileX,
      z: tileZ,
      size,
      lod,
      heightMap,
      normalMap,
      biomeMap,
      waterMap,
      caveMap,
      timestamp
    };
  }

  static readHeader(buffer: Buffer): TerrainTileHeader {
    const magic = buffer.readUInt32LE(0);
    if (magic !== TERRAIN_MAGIC) {
      throw new Error("Invalid terrain file magic number");
    }

    return {
      magic,
      version: buffer.readUInt32LE(4),
      tileX: buffer.readInt32LE(8),
      tileZ: buffer.readInt32LE(12),
      size: buffer.readUInt32LE(16),
      lod: buffer.readUInt32LE(20),
      resolution: buffer.readUInt32LE(24),
      timestamp: Number(buffer.readBigUInt64LE(28)),
      heightMapOffset: buffer.readUInt32LE(36),
      normalMapOffset: buffer.readUInt32LE(40),
      biomeMapOffset: buffer.readUInt32LE(44),
      waterMapOffset: buffer.readUInt32LE(48),
      caveMapOffset: buffer.readUInt32LE(52),
      totalSize: buffer.length
    };
  }

  static getMagicNumber(): number {
    return TERRAIN_MAGIC;
  }

  static getVersion(): number {
    return VERSION;
  }
}
