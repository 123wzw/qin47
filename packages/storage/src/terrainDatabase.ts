import Database from "better-sqlite3";
import { TerrainGeneratorConfig, Biome } from "@terrain-forge/shared";
import * as fs from "fs";
import * as path from "path";

export interface TerrainMetadata {
  id: string;
  name: string;
  seed: number;
  worldSize: number;
  chunkSize: number;
  maxHeight: number;
  seaLevel: number;
  createdAt: number;
  updatedAt: number;
  description?: string;
  config: TerrainGeneratorConfig;
}

export interface ModInfo {
  id: string;
  name: string;
  version: string;
  author?: string;
  description?: string;
  path: string;
  enabled: number;
  loadOrder: number;
}

export class TerrainDatabase {
  private db: Database.Database;
  private dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new Database(dbPath);
    this.initialize();
  }

  private initialize(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS terrain_metadata (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        seed INTEGER NOT NULL,
        world_size INTEGER NOT NULL,
        chunk_size INTEGER NOT NULL,
        max_height REAL NOT NULL,
        sea_level REAL NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        description TEXT,
        config TEXT
      );

      CREATE TABLE IF NOT EXISTS biomes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        min_height REAL NOT NULL,
        max_height REAL NOT NULL,
        min_moisture REAL NOT NULL,
        max_moisture REAL NOT NULL,
        color_r REAL NOT NULL,
        color_g REAL NOT NULL,
        color_b REAL NOT NULL,
        properties TEXT
      );

      CREATE TABLE IF NOT EXISTS terrain_chunks (
        id TEXT PRIMARY KEY,
        terrain_id TEXT NOT NULL,
        chunk_x INTEGER NOT NULL,
        chunk_z INTEGER NOT NULL,
        lod INTEGER NOT NULL,
        file_path TEXT,
        file_size INTEGER,
        timestamp INTEGER,
        FOREIGN KEY (terrain_id) REFERENCES terrain_metadata(id)
      );

      CREATE TABLE IF NOT EXISTS mods (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        version TEXT NOT NULL,
        author TEXT,
        description TEXT,
        path TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        load_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_chunks_terrain ON terrain_chunks(terrain_id);
      CREATE INDEX IF NOT EXISTS idx_chunks_position ON terrain_chunks(chunk_x, chunk_z);
    `);
  }

  addTerrain(metadata: TerrainMetadata): void {
    const stmt = this.db.prepare(`
      INSERT INTO terrain_metadata
      (id, name, seed, world_size, chunk_size, max_height, sea_level,
       created_at, updated_at, description, config)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      metadata.id,
      metadata.name,
      metadata.seed,
      metadata.worldSize,
      metadata.chunkSize,
      metadata.maxHeight,
      metadata.seaLevel,
      metadata.createdAt,
      metadata.updatedAt,
      metadata.description || null,
      JSON.stringify(metadata.config)
    );
  }

  updateTerrain(metadata: Partial<TerrainMetadata> & { id: string }): void {
    const updates: string[] = [];
    const values: any[] = [];

    if (metadata.name !== undefined) {
      updates.push("name = ?");
      values.push(metadata.name);
    }
    if (metadata.seed !== undefined) {
      updates.push("seed = ?");
      values.push(metadata.seed);
    }
    if (metadata.updatedAt !== undefined) {
      updates.push("updated_at = ?");
      values.push(metadata.updatedAt);
    }
    if (metadata.description !== undefined) {
      updates.push("description = ?");
      values.push(metadata.description);
    }
    if (metadata.config !== undefined) {
      updates.push("config = ?");
      values.push(JSON.stringify(metadata.config));
    }

    if (updates.length === 0) return;

    values.push(metadata.id);
    const stmt = this.db.prepare(`
      UPDATE terrain_metadata SET ${updates.join(", ")} WHERE id = ?
    `);
    stmt.run(...values);
  }

  getTerrain(id: string): TerrainMetadata | null {
    const stmt = this.db.prepare("SELECT * FROM terrain_metadata WHERE id = ?");
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      seed: row.seed,
      worldSize: row.world_size,
      chunkSize: row.chunk_size,
      maxHeight: row.max_height,
      seaLevel: row.sea_level,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      description: row.description || undefined,
      config: row.config ? JSON.parse(row.config) : null
    };
  }

  deleteTerrain(id: string): void {
    const stmt = this.db.prepare("DELETE FROM terrain_metadata WHERE id = ?");
    stmt.run(id);
  }

  listTerrains(): TerrainMetadata[] {
    const stmt = this.db.prepare("SELECT * FROM terrain_metadata ORDER BY created_at DESC");
    const rows = stmt.all() as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      seed: row.seed,
      worldSize: row.world_size,
      chunkSize: row.chunk_size,
      maxHeight: row.max_height,
      seaLevel: row.sea_level,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      description: row.description || undefined,
      config: row.config ? JSON.parse(row.config) : null
    }));
  }

  addBiome(biome: Biome): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO biomes
      (id, name, min_height, max_height, min_moisture, max_moisture,
       color_r, color_g, color_b, properties)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      biome.id,
      biome.name,
      biome.minHeight,
      biome.maxHeight,
      biome.minMoisture,
      biome.maxMoisture,
      biome.color.r,
      biome.color.g,
      biome.color.b,
      JSON.stringify(biome.properties)
    );
  }

  getBiomes(): Biome[] {
    const stmt = this.db.prepare("SELECT * FROM biomes");
    const rows = stmt.all() as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      minHeight: row.min_height,
      maxHeight: row.max_height,
      minMoisture: row.min_moisture,
      maxMoisture: row.max_moisture,
      color: {
        r: row.color_r,
        g: row.color_g,
        b: row.color_b
      },
      properties: row.properties ? JSON.parse(row.properties) : {}
    }));
  }

  addChunk(
    terrainId: string,
    chunkX: number,
    chunkZ: number,
    lod: number,
    filePath: string,
    fileSize: number,
    timestamp: number
  ): void {
    const id = `${terrainId}_${chunkX}_${chunkZ}_${lod}`;
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO terrain_chunks
      (id, terrain_id, chunk_x, chunk_z, lod, file_path, file_size, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, terrainId, chunkX, chunkZ, lod, filePath, fileSize, timestamp);
  }

  getChunk(terrainId: string, chunkX: number, chunkZ: number, lod: number): any | null {
    const stmt = this.db.prepare(`
      SELECT * FROM terrain_chunks
      WHERE terrain_id = ? AND chunk_x = ? AND chunk_z = ? AND lod = ?
    `);
    const row = stmt.get(terrainId, chunkX, chunkZ, lod) as any;

    return row || null;
  }

  listChunks(terrainId: string): any[] {
    const stmt = this.db.prepare(`
      SELECT * FROM terrain_chunks WHERE terrain_id = ? ORDER BY chunk_x, chunk_z, lod
    `);
    return stmt.all(terrainId);
  }

  deleteChunk(terrainId: string, chunkX: number, chunkZ: number, lod: number): void {
    const stmt = this.db.prepare(`
      DELETE FROM terrain_chunks
      WHERE terrain_id = ? AND chunk_x = ? AND chunk_z = ? AND lod = ?
    `);
    stmt.run(terrainId, chunkX, chunkZ, lod);
  }

  addMod(mod: ModInfo): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO mods
      (id, name, version, author, description, path, enabled, load_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      mod.id,
      mod.name,
      mod.version,
      mod.author || null,
      mod.description || null,
      mod.path,
      mod.enabled ? 1 : 0,
      mod.loadOrder
    );
  }

  getMods(): ModInfo[] {
    const stmt = this.db.prepare("SELECT * FROM mods ORDER BY load_order, name");
    const rows = stmt.all() as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      version: row.version,
      author: row.author || undefined,
      description: row.description || undefined,
      path: row.path,
      enabled: row.enabled,
      loadOrder: row.load_order
    }));
  }

  setModEnabled(modId: string, enabled: boolean): void {
    const stmt = this.db.prepare("UPDATE mods SET enabled = ? WHERE id = ?");
    stmt.run(enabled ? 1 : 0, modId);
  }

  getDatabase(): Database.Database {
    return this.db;
  }

  getPath(): string {
    return this.dbPath;
  }

  close(): void {
    this.db.close();
  }
}
