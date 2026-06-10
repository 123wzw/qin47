import { PerspectiveCamera } from "../camera/perspectiveCamera";
import { TerrainRenderer, TerrainRenderOptions } from "./terrainRenderer";
import { TerrainMeshBuilder } from "@terrain-forge/terrain";
import { TerrainTile, Vector3 } from "@terrain-forge/shared";

export interface RendererConfig {
  clearColor?: { r: number; g: number; b: number; a: number };
  antialias?: boolean;
  width: number;
  height: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private config: RendererConfig;
  private camera: PerspectiveCamera;
  private terrainRenderer: TerrainRenderer | null = null;

  constructor(canvas: HTMLCanvasElement, config: RendererConfig) {
    this.canvas = canvas;
    this.config = {
      clearColor: { r: 0.5, g: 0.6, b: 0.7, a: 1 },
      antialias: true,
      ...config
    };

    const gl = canvas.getContext("webgl2", {
      antialias: this.config.antialias,
      alpha: false
    });

    if (!gl) {
      throw new Error("WebGL2 is not supported by your browser");
    }

    this.gl = gl;

    this.camera = new PerspectiveCamera(
      60,
      config.width / config.height,
      0.1,
      5000
    );

    this.initGL();
    this.resize(config.width, config.height);
  }

  private initGL(): void {
    const { clearColor } = this.config;
    this.gl.clearColor(clearColor!.r, clearColor!.g, clearColor!.b, clearColor!.a);
    this.gl.enable(this.gl.DEPTH_TEST);
    this.gl.enable(this.gl.CULL_FACE);
    this.gl.cullFace(this.gl.BACK);
    this.gl.frontFace(this.gl.CCW);
    this.gl.enable(this.gl.BLEND);
    this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
  }

  initTerrainRenderer(meshBuilder: TerrainMeshBuilder, options?: TerrainRenderOptions): void {
    this.terrainRenderer = new TerrainRenderer(this.gl, meshBuilder, options);
  }

  getTerrainRenderer(): TerrainRenderer | null {
    return this.terrainRenderer;
  }

  addTerrainTile(tile: TerrainTile, position?: Vector3): void {
    if (this.terrainRenderer) {
      this.terrainRenderer.addTerrainTile(tile, position);
    }
  }

  removeTerrainTile(tileX: number, tileZ: number, lod: number): void {
    if (this.terrainRenderer) {
      this.terrainRenderer.removeTerrainTile(tileX, tileZ, lod);
    }
  }

  clearTerrain(): void {
    if (this.terrainRenderer) {
      this.terrainRenderer.clear();
    }
  }

  render(): void {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);

    if (this.terrainRenderer) {
      this.terrainRenderer.render(this.camera);
    }
  }

  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
    this.camera.setAspect(width / height);
    this.config.width = width;
    this.config.height = height;
  }

  getCamera(): PerspectiveCamera {
    return this.camera;
  }

  getGL(): WebGL2RenderingContext {
    return this.gl;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  getWidth(): number {
    return this.config.width;
  }

  getHeight(): number {
    return this.config.height;
  }

  setClearColor(r: number, g: number, b: number, a: number = 1): void {
    this.gl.clearColor(r, g, b, a);
    this.config.clearColor = { r, g, b, a };
  }

  setWireframe(wireframe: boolean): void {
    if (this.terrainRenderer) {
      const options = this.terrainRenderer.getOptions();
      options.wireframe = wireframe;
    }
  }

  dispose(): void {
    if (this.terrainRenderer) {
      this.terrainRenderer.dispose();
    }
  }
}
