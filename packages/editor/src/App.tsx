import React, { useState, useEffect, useRef, useCallback } from "react";
import TerrainView from "./components/TerrainView";
import ParameterPanel from "./components/ParameterPanel";
import Toolbar from "./components/Toolbar";
import StatusBar from "./components/StatusBar";
import { TerrainGeneratorConfig, Biome } from "@terrain-forge/shared";
import "./App.css";

const defaultBiomes: Biome[] = [
  {
    id: "deep_ocean",
    name: "深海",
    minHeight: 0,
    maxHeight: 0.25,
    minMoisture: 0,
    maxMoisture: 1,
    color: { r: 0.05, g: 0.15, b: 0.4 },
    properties: { temperature: 0.5 }
  },
  {
    id: "ocean",
    name: "海洋",
    minHeight: 0.25,
    maxHeight: 0.4,
    minMoisture: 0,
    maxMoisture: 1,
    color: { r: 0.1, g: 0.3, b: 0.6 },
    properties: { temperature: 0.5 }
  },
  {
    id: "beach",
    name: "沙滩",
    minHeight: 0.38,
    maxHeight: 0.45,
    minMoisture: 0.2,
    maxMoisture: 0.8,
    color: { r: 0.9, g: 0.85, b: 0.6 },
    properties: { temperature: 0.7 }
  },
  {
    id: "grassland",
    name: "草原",
    minHeight: 0.45,
    maxHeight: 0.65,
    minMoisture: 0.3,
    maxMoisture: 0.7,
    color: { r: 0.35, g: 0.6, b: 0.25 },
    properties: { temperature: 0.5 }
  },
  {
    id: "forest",
    name: "森林",
    minHeight: 0.45,
    maxHeight: 0.7,
    minMoisture: 0.6,
    maxMoisture: 1,
    color: { r: 0.2, g: 0.5, b: 0.2 },
    properties: { temperature: 0.5 }
  },
  {
    id: "desert",
    name: "沙漠",
    minHeight: 0.45,
    maxHeight: 0.65,
    minMoisture: 0,
    maxMoisture: 0.3,
    color: { r: 0.9, g: 0.75, b: 0.4 },
    properties: { temperature: 0.85 }
  },
  {
    id: "mountains",
    name: "山脉",
    minHeight: 0.65,
    maxHeight: 0.85,
    minMoisture: 0,
    maxMoisture: 1,
    color: { r: 0.4, g: 0.4, b: 0.4 },
    properties: { temperature: 0.3 }
  },
  {
    id: "snow_peaks",
    name: "雪峰",
    minHeight: 0.8,
    maxHeight: 1,
    minMoisture: 0,
    maxMoisture: 1,
    color: { r: 0.95, g: 0.95, b: 1 },
    properties: { temperature: 0.1 }
  }
];

const defaultConfig: TerrainGeneratorConfig = {
  seed: 12345,
  worldSize: 512,
  chunkSize: 64,
  maxHeight: 200,
  seaLevel: 40,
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
    count: 8,
    minSourceHeight: 0.6,
    erosionStrength: 0.8,
    depositionStrength: 0.3
  }
};

const App: React.FC = () => {
  const [config, setConfig] = useState<TerrainGeneratorConfig>(defaultConfig);
  const [wireframe, setWireframe] = useState(false);
  const [stats, setStats] = useState({
    fps: 0,
    triangles: 0,
    chunks: 0
  });
  const [activeTab, setActiveTab] = useState<"terrain" | "biomes" | "caves" | "rivers">("terrain");

  const handleConfigChange = useCallback((updates: Partial<TerrainGeneratorConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  const handleRegenerate = useCallback(() => {
    setConfig(prev => ({ ...prev, seed: Math.floor(Math.random() * 100000) }));
  }, []);

  const handleExport = useCallback((format: string) => {
    console.log(`Exporting terrain as ${format}...`);
  }, []);

  return (
    <div className="app-container">
      <Toolbar
        config={config}
        wireframe={wireframe}
        onWireframeToggle={() => setWireframe(!wireframe)}
        onRegenerate={handleRegenerate}
        onExport={handleExport}
      />

      <div className="main-content">
        <ParameterPanel
          config={config}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onConfigChange={handleConfigChange}
        />

        <div className="view-container">
          <TerrainView
            config={config}
            wireframe={wireframe}
            onStatsUpdate={setStats}
          />
        </div>
      </div>

      <StatusBar
        seed={config.seed}
        fps={stats.fps}
        triangles={stats.triangles}
        chunks={stats.chunks}
        maxHeight={config.maxHeight}
        seaLevel={config.seaLevel}
      />
    </div>
  );
};

export default App;
