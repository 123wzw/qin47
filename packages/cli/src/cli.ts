import { Command } from "commander";
import { TerrainGenerator } from "@terrain-forge/terrain";
import { HeightMapExporter, TerrainDatabase, TerrainBinaryFormat } from "@terrain-forge/storage";
import { ModManager } from "@terrain-forge/modding";
import { TerrainGeneratorConfig, Biome } from "@terrain-forge/shared";
import * as path from "path";
import * as fs from "fs";
import chalk from "chalk";

const program = new Command();

program
  .name("terrain-forge")
  .description("Procedural terrain generation engine CLI")
  .version("0.1.0");

interface GenerateOptions {
  seed?: number;
  width?: number;
  height?: number;
  scale?: number;
  output?: string;
  format?: string;
  maxHeight?: number;
  seaLevel?: number;
  modDir?: string;
  config?: string;
}

program
  .command("generate")
  .description("Generate terrain heightmaps and normal maps")
  .option("-s, --seed <number>", "Random seed", "12345")
  .option("-w, --width <number>", "Heightmap width in pixels", "1024")
  .option("-h, --height <number>", "Heightmap height in pixels", "1024")
  .option("--scale <number>", "World scale", "1")
  .option("-o, --output <path>", "Output directory", "./output")
  .option("-f, --format <format>", "Output format: png, raw", "png")
  .option("--max-height <number>", "Maximum terrain height", "200")
  .option("--sea-level <number>", "Sea level", "40")
  .option("--mod-dir <path>", "Mods directory")
  .option("-c, --config <path>", "Config JSON file")
  .action(async (options: GenerateOptions) => {
    console.log(chalk.blue.bold("Terrain Forge - Generating Terrain\n"));

    try {
      const seed = parseInt(options.seed || "12345");
      const width = parseInt(options.width || "1024");
      const height = parseInt(options.height || "1024");
      const scale = parseFloat(options.scale || "1");
      const maxHeight = parseFloat(options.maxHeight || "200");
      const seaLevel = parseFloat(options.seaLevel || "40");
      const format = options.format || "png";
      const outputDir = options.output || "./output";

      console.log(chalk.cyan("Parameters:"));
      console.log(`  Seed: ${seed}`);
      console.log(`  Size: ${width}x${height}`);
      console.log(`  Scale: ${scale}`);
      console.log(`  Max Height: ${maxHeight}`);
      console.log(`  Sea Level: ${seaLevel}`);
      console.log(`  Format: ${format}`);
      console.log(`  Output: ${outputDir}\n`);

      let config: TerrainGeneratorConfig;

      if (options.config && fs.existsSync(options.config)) {
        console.log(chalk.cyan(`Loading config from: ${options.config}`));
        const configData = fs.readFileSync(options.config, "utf-8");
        config = JSON.parse(configData);
      } else {
        config = createDefaultConfig(seed, maxHeight, seaLevel);
      }

      if (options.modDir) {
        console.log(chalk.cyan(`Loading mods from: ${options.modDir}`));
        const modManager = new ModManager(options.modDir);
        const results = modManager.loadAllMods();
        const loaded = results.filter(r => r.success).length;
        console.log(chalk.green(`  Loaded ${loaded} mod(s)\n`));
        config = modManager.applyModsToConfig(config);
      }

      const generator = new TerrainGenerator(config);

      console.log(chalk.yellow("Generating heightmap..."));
      const startTime = Date.now();

      const heightMap = generator.generateHeightMap(0, 0, width, height, scale);

      const heightTime = Date.now();
      console.log(chalk.green(`  Done in ${(heightTime - startTime) / 1000}s\n`));

      console.log(chalk.yellow("Generating normal map..."));
      const normalMap = generator.generateNormalMap(heightMap);
      console.log(chalk.green(`  Done in ${(Date.now() - heightTime) / 1000}s\n`));

      console.log(chalk.yellow("Generating color map..."));
      const colorMap = generator.generateColorMap(heightMap);
      console.log(chalk.green(`  Done in ${(Date.now() - heightTime) / 1000}s\n`));

      console.log(chalk.yellow(`Exporting to ${format} format...`));

      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      if (format === "png") {
        HeightMapExporter.exportPNG(heightMap, path.join(outputDir, "heightmap.png"));
        HeightMapExporter.exportNormalMapPNG(normalMap, path.join(outputDir, "normalmap.png"));
        HeightMapExporter.exportColorMap(colorMap, path.join(outputDir, "colormap.png"));
      } else if (format === "raw") {
        HeightMapExporter.exportRaw(heightMap, path.join(outputDir, "heightmap.raw"));
      }

      const totalTime = (Date.now() - startTime) / 1000;
      console.log(chalk.green.bold(`\n✓ Terrain generation complete! (${totalTime}s)`));
      console.log(chalk.cyan(`  Heightmap: ${path.join(outputDir, 'heightmap.' + format)}`));
      console.log(chalk.cyan(`  Normal map: ${path.join(outputDir, 'normalmap.png')}`));
      console.log(chalk.cyan(`  Color map: ${path.join(outputDir, 'colormap.png')}`));

    } catch (error: any) {
      console.error(chalk.red.bold("\n✗ Error:"), error.message);
      process.exit(1);
    }
  });

interface BatchOptions {
  count?: number;
  output?: string;
  width?: number;
  height?: number;
  format?: string;
  baseSeed?: number;
  config?: string;
}

program
  .command("batch")
  .description("Batch generate multiple terrains with different seeds")
  .option("-n, --count <number>", "Number of terrains to generate", "10")
  .option("-o, --output <path>", "Output directory", "./batch_output")
  .option("-w, --width <number>", "Heightmap width", "512")
  .option("-h, --height <number>", "Heightmap height", "512")
  .option("-f, --format <format>", "Output format", "png")
  .option("--base-seed <number>", "Base seed value", "1000")
  .option("-c, --config <path>", "Config JSON file")
  .action(async (options: BatchOptions) => {
    console.log(chalk.blue.bold("Terrain Forge - Batch Generation\n"));

    const count = parseInt(options.count || "10");
    const baseSeed = parseInt(options.baseSeed || "1000");
    const outputDir = options.output || "./batch_output";
    const width = parseInt(options.width || "512");
    const height = parseInt(options.height || "512");

    console.log(chalk.cyan(`Generating ${count} terrains...\n`));

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const startTime = Date.now();
    let successCount = 0;

    for (let i = 0; i < count; i++) {
      const seed = baseSeed + i;
      try {
        const config = createDefaultConfig(seed, 200, 40);
        const generator = new TerrainGenerator(config);
        const heightMap = generator.generateHeightMap(0, 0, width, height, 1);
        const normalMap = generator.generateNormalMap(heightMap);
        const colorMap = generator.generateColorMap(heightMap);

        const terrainDir = path.join(outputDir, `terrain_${seed}`);
        if (!fs.existsSync(terrainDir)) {
          fs.mkdirSync(terrainDir, { recursive: true });
        }

        HeightMapExporter.exportPNG(heightMap, path.join(terrainDir, "heightmap.png"));
        HeightMapExporter.exportNormalMapPNG(normalMap, path.join(terrainDir, "normalmap.png"));
        HeightMapExporter.exportColorMap(colorMap, path.join(terrainDir, "colormap.png"));

        console.log(chalk.green(`  [${i + 1}/${count}] Terrain ${seed} - OK`));
        successCount++;
      } catch (e: any) {
        console.log(chalk.red(`  [${i + 1}/${count}] Terrain ${seed} - FAILED: ${e.message}`));
      }
    }

    const totalTime = (Date.now() - startTime) / 1000;
    console.log(chalk.green.bold(`\n✓ Batch complete! ${successCount}/${count} succeeded in ${totalTime}s`));
  });

function createDefaultConfig(seed: number, maxHeight: number, seaLevel: number): TerrainGeneratorConfig {
  const defaultBiomes: Biome[] = [
    {
      id: "deep_ocean",
      name: "Deep Ocean",
      minHeight: 0,
      maxHeight: 0.25,
      minMoisture: 0,
      maxMoisture: 1,
      color: { r: 0.05, g: 0.15, b: 0.4 },
      properties: { temperature: 0.5 }
    },
    {
      id: "ocean",
      name: "Ocean",
      minHeight: 0.25,
      maxHeight: 0.4,
      minMoisture: 0,
      maxMoisture: 1,
      color: { r: 0.1, g: 0.3, b: 0.6 },
      properties: { temperature: 0.5 }
    },
    {
      id: "beach",
      name: "Beach",
      minHeight: 0.38,
      maxHeight: 0.45,
      minMoisture: 0.2,
      maxMoisture: 0.8,
      color: { r: 0.9, g: 0.85, b: 0.6 },
      properties: { temperature: 0.7 }
    },
    {
      id: "grassland",
      name: "Grassland",
      minHeight: 0.45,
      maxHeight: 0.65,
      minMoisture: 0.3,
      maxMoisture: 0.7,
      color: { r: 0.35, g: 0.6, b: 0.25 },
      properties: { temperature: 0.5 }
    },
    {
      id: "forest",
      name: "Forest",
      minHeight: 0.45,
      maxHeight: 0.7,
      minMoisture: 0.6,
      maxMoisture: 1,
      color: { r: 0.2, g: 0.5, b: 0.2 },
      properties: { temperature: 0.5 }
    },
    {
      id: "desert",
      name: "Desert",
      minHeight: 0.45,
      maxHeight: 0.65,
      minMoisture: 0,
      maxMoisture: 0.3,
      color: { r: 0.9, g: 0.75, b: 0.4 },
      properties: { temperature: 0.85 }
    },
    {
      id: "mountains",
      name: "Mountains",
      minHeight: 0.65,
      maxHeight: 0.85,
      minMoisture: 0,
      maxMoisture: 1,
      color: { r: 0.4, g: 0.4, b: 0.4 },
      properties: { temperature: 0.3 }
    },
    {
      id: "snow_peaks",
      name: "Snow Peaks",
      minHeight: 0.8,
      maxHeight: 1,
      minMoisture: 0,
      maxMoisture: 1,
      color: { r: 0.95, g: 0.95, b: 1 },
      properties: { temperature: 0.1 }
    }
  ];

  return {
    seed,
    worldSize: 1024,
    chunkSize: 64,
    maxHeight,
    seaLevel,
    noiseLayers: [],
    biomes: defaultBiomes,
    caveConfig: {
      enabled: true,
      density: 0.5,
      frequency: 0.02,
      thickness: 0.15,
      minHeight: 0.2,
      maxHeight: 0.8
    },
    riverConfig: {
      enabled: true,
      count: 10,
      minSourceHeight: 0.6,
      erosionStrength: 0.8,
      depositionStrength: 0.3
    }
  };
}

program.parse();
