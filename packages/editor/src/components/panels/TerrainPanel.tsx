import React from "react";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import "./Panel.css";

interface TerrainPanelProps {
  config: TerrainGeneratorConfig;
  onConfigChange: (updates: Partial<TerrainGeneratorConfig>) => void;
}

const TerrainPanel: React.FC<TerrainPanelProps> = ({ config, onConfigChange }) => {
  const handleSeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onConfigChange({ seed: parseInt(e.target.value) || 0 });
  };

  const handleMaxHeightChange = (value: number) => {
    onConfigChange({ maxHeight: value });
  };

  const handleSeaLevelChange = (value: number) => {
    onConfigChange({ seaLevel: value });
  };

  const handleWorldSizeChange = (value: number) => {
    onConfigChange({ worldSize: value });
  };

  const randomizeSeed = () => {
    onConfigChange({ seed: Math.floor(Math.random() * 1000000) });
  };

  return (
    <div className="panel-content-inner">
      <div className="panel-section">
        <h3 className="section-title">基础设置</h3>

        <div className="form-row">
          <label className="form-label">种子 (Seed)</label>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type="number"
              className="form-input"
              value={config.seed}
              onChange={handleSeedChange}
            />
            <button
              className="form-btn"
              onClick={randomizeSeed}
              title="随机种子"
            >
              🎲
            </button>
          </div>
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              世界大小
            </label>
            <span className="slider-value">{config.worldSize}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="128"
            max="2048"
            step="64"
            value={config.worldSize}
            onChange={(e) => handleWorldSizeChange(parseInt(e.target.value))}
          />
        </div>
      </div>

      <div className="panel-section">
        <h3 className="section-title">高度设置</h3>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              最大高度
            </label>
            <span className="slider-value">{config.maxHeight}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="50"
            max="500"
            step="10"
            value={config.maxHeight}
            onChange={(e) => handleMaxHeightChange(parseFloat(e.target.value))}
          />
        </div>

        <div className="form-row">
          <div className="toggle-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              海平面
            </label>
            <span className="slider-value">{config.seaLevel.toFixed(1)}</span>
          </div>
          <input
            type="range"
            className="form-slider"
            min="0"
            max="100"
            step="1"
            value={config.seaLevel}
            onChange={(e) => handleSeaLevelChange(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="panel-section">
        <h3 className="section-title">地形预览</h3>
        <div className="preview-info">
          <div className="info-item">
            <span className="info-label">顶点数</span>
            <span className="info-value">{(config.worldSize + 1) ** 2}</span>
          </div>
          <div className="info-item">
            <span className="info-label">三角面</span>
            <span className="info-value">{config.worldSize ** 2 * 2}</span>
          </div>
          <div className="info-item">
            <span className="info-label">高度范围</span>
            <span className="info-value">0 - {config.maxHeight}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TerrainPanel;
