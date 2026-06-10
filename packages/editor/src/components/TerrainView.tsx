import React, { useEffect, useRef, useCallback } from "react";
import { Renderer } from "@terrain-forge/engine";
import { TerrainGenerator, TerrainMeshBuilder } from "@terrain-forge/terrain";
import { TerrainQuadtree } from "@terrain-forge/octree";
import { TerrainGeneratorConfig } from "@terrain-forge/shared";
import "./TerrainView.css";

interface TerrainViewProps {
  config: TerrainGeneratorConfig;
  wireframe: boolean;
  onStatsUpdate: (stats: { fps: number; triangles: number; chunks: number }) => void;
}

const TerrainView: React.FC<TerrainViewProps> = ({
  config,
  wireframe,
  onStatsUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const terrainGeneratorRef = useRef<TerrainGenerator | null>(null);
  const meshBuilderRef = useRef<TerrainMeshBuilder | null>(null);
  const quadtreeRef = useRef<TerrainQuadtree | null>(null);
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const animationFrameRef = useRef<number>();

  const initRenderer = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    try {
      const renderer = new Renderer(canvas, {
        width: rect.width,
        height: rect.height,
        clearColor: { r: 0.53, g: 0.6, b: 0.7, a: 1 }
      });

      const terrainGenerator = new TerrainGenerator(config);
      const meshBuilder = new TerrainMeshBuilder(
        terrainGenerator.getBiomeSystem(),
        config.maxHeight,
        config.seaLevel
      );

      const quadtree = new TerrainQuadtree({
        worldSize: config.worldSize,
        maxDepth: 5,
        baseChunkSize: 64,
        lodDistances: [50, 100, 200, 400, 800]
      });

      renderer.initTerrainRenderer(meshBuilder, {
        wireframe,
        seaLevel: config.seaLevel,
        maxHeight: config.maxHeight
      });

      const camera = renderer.getCamera();
      camera.setTarget({ x: 0, y: config.maxHeight * 0.3, z: 0 });
      camera.setDistance(config.worldSize * 0.8);

      rendererRef.current = renderer;
      terrainGeneratorRef.current = terrainGenerator;
      meshBuilderRef.current = meshBuilder;
      quadtreeRef.current = quadtree;

      generateVisibleChunks();
      startAnimationLoop();
    } catch (e) {
      console.error("Failed to init renderer:", e);
    }
  }, [config, wireframe]);

  const generateVisibleChunks = useCallback(() => {
    if (!rendererRef.current || !terrainGeneratorRef.current || !quadtreeRef.current) return;

    const renderer = rendererRef.current;
    const terrainGen = terrainGeneratorRef.current;
    const quadtree = quadtreeRef.current;
    const camera = renderer.getCamera();

    const { added, removed } = quadtree.update(camera.position);

    for (const chunk of removed) {
      renderer.removeTerrainTile(chunk.x, chunk.z, chunk.lod);
    }

    for (const chunk of added) {
      const tile = terrainGen.generateTile(
        Math.floor(chunk.x / chunk.size),
        Math.floor(chunk.z / chunk.size),
        chunk.size,
        chunk.lod
      );
      renderer.addTerrainTile(tile);
    }
  }, []);

  const startAnimationLoop = useCallback(() => {
    const animate = () => {
      if (!rendererRef.current) return;

      const renderer = rendererRef.current;
      const quadtree = quadtreeRef.current;

      if (quadtree) {
        const camera = renderer.getCamera();
        const { added, removed } = quadtree.update(camera.position);

        const terrainRenderer = renderer.getTerrainRenderer();
        const terrainGen = terrainGeneratorRef.current;

        if (terrainRenderer && terrainGen) {
          for (const chunk of removed) {
            renderer.removeTerrainTile(chunk.x, chunk.z, chunk.lod);
          }
          for (const chunk of added) {
            const tile = terrainGen.generateTile(
              Math.floor(chunk.x / chunk.size),
              Math.floor(chunk.z / chunk.size),
              chunk.size,
              chunk.lod
            );
            renderer.addTerrainTile(tile);
          }
        }
      }

      renderer.render();

      frameCountRef.current++;
      const now = performance.now();
      if (now - lastTimeRef.current >= 1000) {
        const fps = frameCountRef.current * 1000 / (now - lastTimeRef.current);
        const terrainRenderer = renderer.getTerrainRenderer();
        const chunks = terrainRenderer?.getChunkCount() || 0;
        const triangles = chunks * 2 * 64 * 64;

        onStatsUpdate({
          fps,
          triangles,
          chunks
        });

        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, [onStatsUpdate]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDraggingRef.current || !rendererRef.current) return;

    const dx = e.clientX - lastMousePosRef.current.x;
    const dy = e.clientY - lastMousePosRef.current.y;

    const camera = rendererRef.current.getCamera();

    if (e.buttons === 1) {
      camera.orbit(dx * 0.01, dy * 0.01);
    } else if (e.buttons === 2) {
      camera.pan(-dx, dy);
    }

    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (!rendererRef.current) return;

    const camera = rendererRef.current.getCamera();
    camera.zoom(e.deltaY > 0 ? 1 : -1);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  const handleResize = useCallback(() => {
    if (!rendererRef.current || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    rendererRef.current.resize(rect.width, rect.height);
  }, []);

  useEffect(() => {
    initRenderer();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, []);

  useEffect(() => {
    if (!terrainGeneratorRef.current || !rendererRef.current) return;

    terrainGeneratorRef.current.setConfig(config);
    rendererRef.current.clearTerrain();

    if (quadtreeRef.current) {
      quadtreeRef.current.setConfig({
        worldSize: config.worldSize,
        maxDepth: 5,
        baseChunkSize: 64,
        lodDistances: [50, 100, 200, 400, 800]
      });
    }

    const terrainRenderer = rendererRef.current.getTerrainRenderer();
    if (terrainRenderer) {
      terrainRenderer.setOptions({
        wireframe,
        seaLevel: config.seaLevel,
        maxHeight: config.maxHeight
      });
    }

    generateVisibleChunks();
  }, [config, wireframe, generateVisibleChunks]);

  return (
    <div className="terrain-view">
      <canvas
        ref={canvasRef}
        className="terrain-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={handleContextMenu}
      />

      <div className="view-controls-hint">
        <div className="hint-item">
          <span className="hint-key">左键拖动</span>
          <span className="hint-text">旋转视角</span>
        </div>
        <div className="hint-item">
          <span className="hint-key">右键拖动</span>
          <span className="hint-text">平移</span>
        </div>
        <div className="hint-item">
          <span className="hint-key">滚轮</span>
          <span className="hint-text">缩放</span>
        </div>
      </div>
    </div>
  );
};

export default TerrainView;
