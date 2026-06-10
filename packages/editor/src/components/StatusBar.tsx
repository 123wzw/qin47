import React from "react";
import "./StatusBar.css";

interface StatusBarProps {
  seed: number;
  fps: number;
  triangles: number;
  chunks: number;
  maxHeight: number;
  seaLevel: number;
}

const StatusBar: React.FC<StatusBarProps> = ({
  seed,
  fps,
  triangles,
  chunks,
  maxHeight,
  seaLevel
}) => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K";
    }
    return num.toString();
  };

  return (
    <div className="status-bar">
      <div className="status-left">
        <div className="status-item">
          <span className="status-icon">🎲</span>
          <span className="status-label">种子</span>
          <span className="status-value">{seed}</span>
        </div>
        <div className="status-divider" />
        <div className="status-item">
          <span className="status-icon">🏔️</span>
          <span className="status-label">最高</span>
          <span className="status-value">{maxHeight}</span>
        </div>
        <div className="status-divider" />
        <div className="status-item">
          <span className="status-icon">🌊</span>
          <span className="status-label">海平面</span>
          <span className="status-value">{seaLevel}</span>
        </div>
      </div>

      <div className="status-right">
        <div className="status-item">
          <span className="status-icon">📦</span>
          <span className="status-label">区块</span>
          <span className="status-value">{chunks}</span>
        </div>
        <div className="status-divider" />
        <div className="status-item">
          <span className="status-icon">🔺</span>
          <span className="status-label">三角面</span>
          <span className="status-value">{formatNumber(triangles)}</span>
        </div>
        <div className="status-divider" />
        <div className="status-item">
          <span className="status-icon">⚡</span>
          <span className="status-label">FPS</span>
          <span className={`status-value fps ${fps >= 50 ? "good" : fps >= 30 ? "warn" : "bad"}`}>
            {fps.toFixed(0)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default StatusBar;
