import React from "react";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import "../Panel.css";

interface RiverPanelProps {
  config: TerrainGeneratorConfig;
  onConfigChange: (updates: Partial<TerrainGeneratorConfig>) => void;
}

const RiverPanel: React.FC<RiverPanelProps> = ({ config, onConfigChange }) => {
  const updateRiver = (updates: Partial<typeof config.riverConfig>) => {
    onConfigChange({
      riverConfig: { ...config.riverConfig, ...updates }
    });
  };

  return (
    <div className="panel-content-inner">
      <div className="panel-section">
        <h3 className="section-title">河流系统</h3>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              启用河流
            </label>
            <div
              className={`toggle-switch ${config.riverConfig.enabled ? "active" : ""}`}
              onClick={() => updateRiver({ enabled: !config.riverConfig.enabled })}
            />
          </div>
        </div>
      </div>

      <div className="panel-section">
        <h3 className="section-title">河流参数</h3>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              河流数量
            </label>
            <span className="slider-value">{config.riverConfig.count}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="1"
            max="30"
            step="1"
            value={config.riverConfig.count}
            onChange={(e) => updateRiver({ count: parseInt(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              源头最低高度
            </label>
            <span className="slider-value">{(config.riverConfig.minSourceHeight * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.3"
            max="0.9"
            step="0.05"
            value={config.riverConfig.minSourceHeight}
            onChange={(e) => updateRiver({ minSourceHeight: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              侵蚀强度
            </label>
            <span className="slider-value">{(config.riverConfig.erosionStrength * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0.1"
            max="2"
            step="0.1"
            value={config.riverConfig.erosionStrength}
            onChange={(e) => updateRiver({ erosionStrength: parseFloat(e.target.value) })}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              沉积强度
            </label>
            <span className="slider-value">{(config.riverConfig.depositionStrength * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0"
            max="1"
            step="0.05"
            value={config.riverConfig.depositionStrength}
            onChange={(e) => updateRiver({ depositionStrength: parseFloat(e.target.value) })}
          />
        </div>
      </div>

      <div className="panel-section">
        <h3 className="section-title">说明</h3>
        <div className="info-text">
          <p>河流从高海拔处生成，沿地形向下流动，侵蚀河床并在岸边沉积泥沙。</p>
          <p>当河流遇到洼地时会形成湖泊。</p>
        </div>
      </div>
    </div>
  );
};

export default RiverPanel;
