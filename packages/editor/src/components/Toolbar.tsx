import React from "react";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import "./Toolbar.css";

interface ToolbarProps {
  config: TerrainGeneratorConfig;
  wireframe: boolean;
  onWireframeToggle: () => void;
  onRegenerate: () => void;
  onExport: (format: string) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  wireframe,
  onWireframeToggle,
  onRegenerate,
  onExport
}) => {
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <div className="toolbar-title">
          <span className="logo-icon">🏔️</span>
          <span className="title-text">Terrain Forge</span>
        </div>
      </div>

      <div className="toolbar-center">
        <button className="toolbar-btn primary" onClick={onRegenerate}>
          <span className="btn-icon">🎲</span>
          重新生成
        </button>
      </div>

      <div className="toolbar-right">
        <button
          className={`toolbar-btn ${wireframe ? "active" : ""}`}
          onClick={onWireframeToggle}
        >
          <span className="btn-icon">📐</span>
          线框模式
        </button>

        <div className="export-dropdown">
          <button className="toolbar-btn">
            <span className="btn-icon">💾</span>
            导出 ▾
          </button>
          <div className="dropdown-menu">
            <button onClick={() => onExport("png")}>导出 PNG 高度图</button>
            <button onClick={() => onExport("raw")}>导出 RAW 数据</button>
            <button onClick={() => onExport("terrain")}>导出地形文件</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
