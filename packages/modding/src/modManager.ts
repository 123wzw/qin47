import { LuaRuntime } from "./luaRuntime";
import { Biome, TerrainGeneratorConfig, NoiseLayerConfig } from "@terrain-forge/shared";
import * as fs from "fs";
import * as path from "path";

export interface Mod {
  id: string;
  name: string;
  version: string;
  author?: string;
  description?: string;
  path: string;
  enabled: boolean;
  biomes: Biome[];
  noiseLayers: NoiseLayerConfig[];
  scriptPath: string;
  luaRuntime?: LuaRuntime;
  loadTime: number;
}

export interface ModLoadResult {
  success: boolean;
  mod?: Mod;
  error?: string;
}

export class ModManager {
  private mods: Map<string, Mod> = new Map();
  private modsDirectory: string;
  private sharedAPIs: Map<string, any> = new Map();

  constructor(modsDirectory: string) {
    this.modsDirectory = modsDirectory;
    this.registerSharedAPI("log", (message: string) => console.log("[Mod]", message));
  }

  private registerSharedAPI(name: string, fn: any): void {
    this.sharedAPIs.set(name, fn);
  }

  private createSandboxedRuntime(modId: string): LuaRuntime {
    const runtime = new LuaRuntime();

    const modAPI: Record<string, any> = {
      addBiome: () => {},
      addNoiseLayer: () => {},
      log: (msg: string) => console.log(`[${modId}]`, msg)
    };

    runtime.registerTable("terrain", modAPI);
    runtime.registerTable("mod", {
      id: modId,
      getID: () => modId
    });

    return runtime;
  }

  private extractModData(runtime: LuaRuntime, modId: string): { biomes: Biome[]; noiseLayers: NoiseLayerConfig[] } {
    const biomes: Biome[] = [];
    const noiseLayers: NoiseLayerConfig[] = [];

    const biomesGlobal = runtime.getGlobal("biomes");
    if (biomesGlobal && Array.isArray(biomesGlobal)) {
      for (const b of biomesGlobal) {
        if (b && b.id) {
          const prefixedId = `${modId}:${b.id}`;
          biomes.push({
            id: prefixedId,
            name: b.name || b.id,
            minHeight: b.minHeight ?? 0,
            maxHeight: b.maxHeight ?? 1,
            minMoisture: b.minMoisture ?? 0,
            maxMoisture: b.maxMoisture ?? 1,
            color: {
              r: b.color?.r ?? 0.5,
              g: b.color?.g ?? 0.5,
              b: b.color?.b ?? 0.5
            },
            properties: { ...(b.properties || {}), sourceMod: modId }
          });
        }
      }
    }

    const noiseLayersGlobal = runtime.getGlobal("noiseLayers");
    if (noiseLayersGlobal && Array.isArray(noiseLayersGlobal)) {
      for (const nl of noiseLayersGlobal) {
        if (nl) {
          noiseLayers.push({
            type: nl.type || "simplex",
            frequency: nl.frequency ?? 1,
            amplitude: nl.amplitude ?? 1,
            octaves: nl.octaves ?? 4,
            persistence: nl.persistence ?? 0.5,
            lacunarity: nl.lacunarity ?? 2,
            weight: nl.weight ?? 1,
            offset: nl.offset ?? 0
          });
        }
      }
    }

    return { biomes, noiseLayers };
  }

  loadMod(modPath: string): ModLoadResult {
    try {
      const mainScript = path.join(modPath, "main.lua");
      const modJson = path.join(modPath, "mod.json");

      if (!fs.existsSync(mainScript)) {
        return { success: false, error: "main.lua not found" };
      }

      let modInfo: any = {};
      if (fs.existsSync(modJson)) {
        modInfo = JSON.parse(fs.readFileSync(modJson, "utf-8"));
      }

      const modId = modInfo.id || path.basename(modPath);

      if (this.mods.has(modId)) {
        return this.reloadMod(modId);
      }

      const runtime = this.createSandboxedRuntime(modId);

      const code = fs.readFileSync(mainScript, "utf-8");
      runtime.executeScript(code);

      const { biomes, noiseLayers } = this.extractModData(runtime, modId);

      const mod: Mod = {
        id: modId,
        name: modInfo.name || modId,
        version: modInfo.version || "1.0.0",
        author: modInfo.author,
        description: modInfo.description,
        path: modPath,
        enabled: true,
        biomes,
        noiseLayers,
        scriptPath: mainScript,
        luaRuntime: runtime,
        loadTime: Date.now()
      };

      this.mods.set(modId, mod);
      console.log(`[ModManager] Loaded mod: ${mod.name} v${mod.version} (${biomes.length} biomes, ${noiseLayers.length} noise layers)`);

      return { success: true, mod };
    } catch (e: any) {
      console.error(`[ModManager] Failed to load mod:`, e.message);
      return { success: false, error: e.message };
    }
  }

  reloadMod(modId: string): ModLoadResult {
    try {
      const existingMod = this.mods.get(modId);
      if (!existingMod) {
        return { success: false, error: `Mod '${modId}' not found` };
      }

      if (existingMod.luaRuntime) {
        existingMod.luaRuntime.dispose();
        existingMod.luaRuntime = undefined;
      }

      existingMod.biomes = [];
      existingMod.noiseLayers = [];

      const runtime = this.createSandboxedRuntime(modId);

      const code = fs.readFileSync(existingMod.scriptPath, "utf-8");
      runtime.executeScript(code);

      const { biomes, noiseLayers } = this.extractModData(runtime, modId);

      existingMod.biomes = biomes;
      existingMod.noiseLayers = noiseLayers;
      existingMod.luaRuntime = runtime;
      existingMod.loadTime = Date.now();

      console.log(`[ModManager] Reloaded mod: ${existingMod.name} (${biomes.length} biomes, ${noiseLayers.length} noise layers)`);

      return { success: true, mod: existingMod };
    } catch (e: any) {
      console.error(`[ModManager] Failed to reload mod '${modId}':`, e.message);
      return { success: false, error: e.message };
    }
  }

  reloadAllMods(): ModLoadResult[] {
    const results: ModLoadResult[] = [];
    const modIds = Array.from(this.mods.keys());

    for (const modId of modIds) {
      const result = this.reloadMod(modId);
      results.push(result);
    }

    return results;
  }

  unloadMod(modId: string): boolean {
    const mod = this.mods.get(modId);
    if (!mod) return false;

    if (mod.luaRuntime) {
      mod.luaRuntime.dispose();
    }

    this.mods.delete(modId);
    console.log(`[ModManager] Unloaded mod: ${mod.name}`);
    return true;
  }

  loadAllMods(): ModLoadResult[] {
    const results: ModLoadResult[] = [];

    if (!fs.existsSync(this.modsDirectory)) {
      return results;
    }

    const entries = fs.readdirSync(this.modsDirectory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const modPath = path.join(this.modsDirectory, entry.name);
        const result = this.loadMod(modPath);
        results.push(result);
      }
    }

    return results;
  }

  getMods(): Mod[] {
    return Array.from(this.mods.values());
  }

  getMod(id: string): Mod | undefined {
    return this.mods.get(id);
  }

  getEnabledMods(): Mod[] {
    return this.getMods().filter(m => m.enabled);
  }

  enableMod(id: string): boolean {
    const mod = this.mods.get(id);
    if (mod) {
      mod.enabled = true;
      return true;
    }
    return false;
  }

  disableMod(id: string): boolean {
    const mod = this.mods.get(id);
    if (mod) {
      mod.enabled = false;
      return true;
    }
    return false;
  }

  getCustomBiomes(): Biome[] {
    const biomes: Biome[] = [];
    for (const mod of this.getEnabledMods()) {
      biomes.push(...mod.biomes);
    }
    return biomes;
  }

  getCustomNoiseLayers(): NoiseLayerConfig[] {
    const layers: NoiseLayerConfig[] = [];
    for (const mod of this.getEnabledMods()) {
      layers.push(...mod.noiseLayers);
    }
    return layers;
  }

  applyModsToConfig(config: TerrainGeneratorConfig): TerrainGeneratorConfig {
    const customBiomes = this.getCustomBiomes();
    const customLayers = this.getCustomNoiseLayers();

    return {
      ...config,
      biomes: [...config.biomes, ...customBiomes],
      noiseLayers: [...config.noiseLayers, ...customLayers]
    };
  }

  getModRuntime(modId: string): LuaRuntime | undefined {
    return this.mods.get(modId)?.luaRuntime;
  }

  getModsDirectory(): string {
    return this.modsDirectory;
  }

  dispose(): void {
    for (const mod of this.mods.values()) {
      if (mod.luaRuntime) {
        mod.luaRuntime.dispose();
      }
    }
    this.mods.clear();
  }
}
