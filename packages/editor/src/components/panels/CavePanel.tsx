import React from "react";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import "../Panel.css";

interface CavePanelProps {
  config: TerrainGeneratorConfig;
  onConfigChange: (updates: Partial<TerrainGeneratorConfig>) => void;
}

const CavePanel: React.FC<CavePanelProps> = ({ config, onConfigChange }) => {
  const updateCave = (updates: Partial<typeof config.caveConfig>) => {
    onConfigChange({
      caveConfig: { ...config.caveConfig, ...updates }
    });
  };

  return (
    <div className="panel-content-inner">
      <div className="panel-section">
        <h3 className="section-title">洞穴系统</h3>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              启用洞穴
            </label>
            <div
              className={`toggle-switch ${config.caveConfig.enabled ? "active" : ""}`}
              onClick={() => updateCave({ enabled: !config.caveConfig.enabled })}
            />
          </div>
        </div>
      </div>

      <div className="panel-section">
        <h3 className="section-title">洞穴参数</h3>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              洞穴密度
            </label>
            <span className="slider-value">{(config.caveConfig.density * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.1"
            max="0.9"
            step="0.05"
            value={config.caveConfig.density}
            onChange={(e) => updateCave({ density: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              噪声频率
            </label>
            <span className="slider-value">{config.caveConfig.frequency.toFixed(3)}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.005"
            max="0.05"
            step="0.001"
            value={config.caveConfig.frequency}
            onChange={(e) => updateCave({ frequency: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              洞穴厚度
            </label>
            <span className="slider-value">{config.caveConfig.thickness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.05"
            max="0.3"
            step="0.01"
            value={config.caveConfig.thickness}
            onChange={(e) => updateCave({ thickness: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              最低高度
            </label>
            <span className="slider-value">{(config.caveConfig.minHeight * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0"
            max="0.5"
            step="0.05"
            value={config.caveConfig.minHeight}
            onChange={(e) => updateCave({ minHeight: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              最高高度
            </label>
            <span className="slider-value">{(config.caveConfig.maxHeight * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.5"
            max="1"
            step="0.05"
            value={config.caveConfig.maxHeight}
            onChange={(e) => updateCave({ maxHeight: parseFloat(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
};

export default CavePanel;
