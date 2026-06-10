import React from "react";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import TerrainPanel from "./panels/TerrainPanel";
import BiomePanel from "./panels/BiomePanel";
import CavePanel from "./panels/CavePanel";
import RiverPanel from "./panels/RiverPanel";
import "./ParameterPanel.css";

type TabType = "terrain" | "biomes" | "caves" | "rivers";

interface ParameterPanelProps {
  config: TerrainGeneratorConfig;
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  onConfigChange: (updates: Partial<TerrainGeneratorConfig>) => void;
}

const tabs: { id: TabType; label: string; icon: string }[] = [
  { id: "terrain", label: "地形", icon: "🏔️" },
  { id: "biomes", label: "生物群系", icon: "🌿" },
  { id: "rivers", label: "河流", icon: "🌊" },
  { id: "caves", label: "洞穴", icon: "🕳️" }
];

const ParameterPanel: React.FC<ParameterPanelProps> = ({
  config,
  activeTab,
  onTabChange,
  onConfigChange
}) => {
  return (
    <div className="parameter-panel">
      <div className="panel-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => onTabChange(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="panel-content">
        {activeTab === "terrain" && (
          <TerrainPanel config={config} onConfigChange={onConfigChange} />
        )}
        {activeTab === "biomes" && (
          <BiomePanel config={config} onConfigChange={onConfigChange} />
        )}
        {activeTab === "rivers" && (
          <RiverPanel config={config} onConfigChange={onConfigChange} />
        )}
        {activeTab === "caves" && (
          <CavePanel config={config} onConfigChange={onConfigChange} />
        )}
      </div>
    </div>
  );
};

export default ParameterPanel;
