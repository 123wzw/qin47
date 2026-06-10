import React, { useState } from "react";
import { TerrainGeneratorConfig, Biome } from "@terrain-forge/shared";
import "../Panel.css";

interface BiomePanelProps {
  config: TerrainGeneratorConfig;
  onConfigChange: (updates: Partial<TerrainGeneratorConfig>) => void;
}

const BiomePanel: React.FC<BiomePanelProps> = ({ config, onConfigChange }) => {
  const [selectedBiome, setSelectedBiome] = useState<string | null>(null);

  const handleBiomeSelect = (biomeId: string) => {
    setSelectedBiome(selectedBiome === biomeId ? null : biomeId);
  };

  const selected = config.biomes.find(b => b.id === selectedBiome);

  const updateBiome = (updates: Partial<Biome>) => {
    if (!selectedBiome) return;
    const newBiomes = config.biomes.map(b =>
      b.id === selectedBiome ? { ...b, ...updates } : b
    );
    onConfigChange({ biomes: newBiomes });
  };

  return (
    <div className="panel-content-inner">
      <div className="panel-section">
        <h3 className="section-title">生物群系列表</h3>
        <div className="biome-list">
          {config.biomes.map(biome => (
            <div
              key={biome.id}
              className={`biome-item ${selectedBiome === biome.id ? "selected" : ""}`}
              onClick={() => handleBiomeSelect(biome.id)}
            >
              <div
                className="biome-color"
                style={{
                  backgroundColor: `rgb(${biome.color.r * 255}, ${biome.color.g * 255}, ${biome.color.b * 255})`
                }}
              />
              <div className="biome-info">
                <div className="biome-name">{biome.name}</div>
                <div className="biome-range">
                  高度: {(biome.minHeight * 100).toFixed(0)}% - {(biome.maxHeight * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="panel-section">
          <h3 className="section-title">编辑: {selected.name}</h3>

          <div className="form-row">
            <label className="form-label">名称</label>
            <input
              type="text"
              className="form-input"
              value={selected.name}
              onChange={(e) => updateBiome({ name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="toggle-row">
              <label className="form-label" style={{ marginBottom: 0 }}>
                最小高度
              </label>
              <span className="slider-value">{(selected.minHeight * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              className="form-slider"
              min="0"
              max="1"
              step="0.01"
              value={selected.minHeight}
              onChange={(e) => updateBiome({ minHeight: parseFloat(e.target.value) })}
            />
          </div>

          <div className="form-row">
            <div className="toggle-row">
              <label className="form-label" style={{ marginBottom: 0 }}>
                最大高度
              </label>
              <span className="slider-value">{(selected.maxHeight * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              className="form-slider"
              min="0"
              max="1"
              step="0.01"
              value={selected.maxHeight}
              onChange={(e) => updateBiome({ maxHeight: parseFloat(e.target.value) })}
            />
          </div>

          <div className="form-row">
            <label className="form-label">颜色</label>
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <input
                type="color"
                value={`rgb(${Math.round(selected.color.r * 255)}, ${Math.round(selected.color.g * 255)}, ${Math.round(selected.color.b * 255)})`}
                onChange={(e) => {
                  const hex = e.target.value;
                  const r = parseInt(hex.slice(1, 3), 16) / 255;
                  const g = parseInt(hex.slice(3, 5), 16) / 255;
                  const b = parseInt(hex.slice(5, 7), 16) / 255;
                  updateBiome({ color: { r, g, b } });
                }}
                style={{ width: "40px", height: "30px", border: "none", borderRadius: "4px", cursor: "pointer" }}
              />
              <span style={{ fontSize: "11px", color: "#8899aa" }}>
                R:{(selected.color.r * 255).toFixed(0)} G:{(selected.color.g * 255).toFixed(0)} B:{(selected.color.b * 255).toFixed(0)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BiomePanel;
