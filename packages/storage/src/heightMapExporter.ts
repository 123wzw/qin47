import { HeightMapData, NormalMapData } from "@terrain-forge/shared";
import * as fs from "fs";
import * as path from "path";

export type HeightMapFormat = "raw" | "png" | "tiff";
export type NormalMapFormat = "raw" | "png" | "tiff";

export class HeightMapExporter {
  static exportRaw(heightMap: HeightMapData, outputPath: string): void {
    const buffer = Buffer.from(heightMap.data.buffer);
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, buffer);
  }

  static importRaw(inputPath: string, width: number, height: number, scale: number = 1): HeightMapData {
    const buffer = fs.readFileSync(inputPath);
    const data = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);

    if (data.length !== width * height) {
      throw new Error(`Data size mismatch: expected ${width * height}, got ${data.length}`);
    }

    return { width, height, scale, data };
  }

  static exportPNG(heightMap: HeightMapData, outputPath: string): void {
    const { width, height, data } = heightMap;

    const pixelData = Buffer.alloc(width * height * 4);

    for (let i = 0; i < width * height; i++) {
      const value = Math.max(0, Math.min(1, data[i] / 255));
      const pixel = Math.floor(value * 255);
      pixelData[i * 4] = pixel;
      pixelData[i * 4 + 1] = pixel;
      pixelData[i * 4 + 2] = pixel;
      pixelData[i * 4 + 3] = 255;
    }

    const pngData = this.createPNG(width, height, pixelData);
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, pngData);
  }

  static exportNormalMapPNG(normalMap: NormalMapData, outputPath: string): void {
    const { width, height, data } = normalMap;

    const pixelData = Buffer.alloc(width * height * 4);

    for (let i = 0; i < width * height; i++) {
      const nx = (data[i * 3] + 1) / 2;
      const ny = (data[i * 3 + 1] + 1) / 2;
      const nz = (data[i * 3 + 2] + 1) / 2;

      pixelData[i * 4] = Math.floor(nx * 255);
      pixelData[i * 4 + 1] = Math.floor(ny * 255);
      pixelData[i * 4 + 2] = Math.floor(nz * 255);
      pixelData[i * 4 + 3] = 255;
    }

    const pngData = this.createPNG(width, height, pixelData);
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, pngData);
  }

  private static createPNG(width: number, height: number, pixelData: Buffer): Buffer {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const ihdr = this.createChunk("IHDR", Buffer.concat([
      this.int32Buffer(width),
      this.int32Buffer(height),
      Buffer.from([8, 6, 0, 0, 0])
    ]));

    const rawData = Buffer.alloc(height * (1 + width * 4));
    for (let y = 0; y < height; y++) {
      rawData[y * (1 + width * 4)] = 0;
      pixelData.copy(rawData, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
    }

    const deflated = this.deflate(rawData);
    const idat = this.createChunk("IDAT", deflated);
    const iend = this.createChunk("IEND", Buffer.alloc(0));

    return Buffer.concat([signature, ihdr, idat, iend]);
  }

  private static createChunk(type: string, data: Buffer): Buffer {
    const length = this.int32Buffer(data.length);
    const typeBuffer = Buffer.from(type, "ascii");
    const crcData = Buffer.concat([typeBuffer, data]);
    const crc = this.int32Buffer(this.crc32(crcData));
    return Buffer.concat([length, typeBuffer, data, crc]);
  }

  private static int32Buffer(value: number): Buffer {
    const buf = Buffer.alloc(4);
    buf.writeUInt32BE(value, 0);
    return buf;
  }

  private static crc32(data: Buffer): number {
    let crc = 0xffffffff;
    const table = this.getCRCTable();
    for (let i = 0; i < data.length; i++) {
      crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xff];
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  private static crcTable: number[] | null = null;

  private static getCRCTable(): number[] {
    if (this.crcTable) return this.crcTable;

    const table: number[] = [];
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }

    this.crcTable = table;
    return table;
  }

  private static deflate(data: Buffer): Buffer {
    const zlib = require("zlib");
    return zlib.deflateSync(data);
  }

  static exportColorMap(
    colorData: { width: number; height: number; data: Uint8ClampedArray },
    outputPath: string
  ): void {
    const { width, height, data } = colorData;
    const buffer = Buffer.from(data.buffer);
    const pngData = this.createPNG(width, height, buffer);
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, pngData);
  }
}
