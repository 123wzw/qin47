import { Shader } from "./shader";
import { VertexArray } from "./vertexArray";
import { Geometry } from "./geometry";
import { Matrix4 } from "../math/matrix4";
import { PerspectiveCamera } from "../camera/perspectiveCamera";
import {
  TERRAIN_VERTEX_SHADER,
  TERRAIN_FRAGMENT_SHADER,
  WIREFRAME_VERTEX_SHADER,
  WIREFRAME_FRAGMENT_SHADER
} from "../shaders/builtinShaders";
import { TerrainMeshBuilder, MeshData } from "@terrain-forge/terrain";
import { TerrainTile, Vector3 } from "@terrain-forge/shared";

export interface TerrainRenderOptions {
  wireframe?: boolean;
  showNormals?: boolean;
  seaLevel?: number;
  maxHeight?: number;
}

export class TerrainRenderer {
  private gl: WebGL2RenderingContext;
  private terrainShader: Shader;
  private wireframeShader: Shader;
  private meshBuilder: TerrainMeshBuilder;
  private chunks: Map<string, { vao: VertexArray; tile: TerrainTile }> = new Map();
  private options: TerrainRenderOptions;

  constructor(
    gl: WebGL2RenderingContext,
    meshBuilder: TerrainMeshBuilder,
    options: TerrainRenderOptions = {}
  ) {
    this.gl = gl;
    this.meshBuilder = meshBuilder;
    this.options = {
      wireframe: false,
      showNormals: false,
      seaLevel: 40,
      maxHeight: 200,
      ...options
    };

    this.terrainShader = new Shader(gl);
    this.terrainShader.compile(TERRAIN_VERTEX_SHADER, TERRAIN_FRAGMENT_SHADER);

    this.wireframeShader = new Shader(gl);
    this.wireframeShader.compile(WIREFRAME_VERTEX_SHADER, WIREFRAME_FRAGMENT_SHADER);
  }

  addTerrainTile(tile: TerrainTile, position: Vector3 = { x: 0, y: 0, z: 0 }): void {
    const id = `${tile.x}_${tile.z}_${tile.lod}`;

    const meshData = this.options.wireframe
      ? this.meshBuilder.buildWireframeMesh(tile, position)
      : this.meshBuilder.buildMesh(tile, position);

    const geometry = this.createGeometry(meshData, this.options.wireframe || false);
    const vao = new VertexArray(this.gl, geometry);

    if (this.options.wireframe) {
      vao.setupAttributes(this.wireframeShader);
    } else {
      vao.setupAttributes(this.terrainShader);
    }

    this.chunks.set(id, { vao, tile });
  }

  removeTerrainTile(tileX: number, tileZ: number, lod: number): void {
    const id = `${tileX}_${tileZ}_${lod}`;
    const chunk = this.chunks.get(id);
    if (chunk) {
      chunk.vao.dispose();
      this.chunks.delete(id);
    }
  }

  clear(): void {
    for (const chunk of this.chunks.values()) {
      chunk.vao.dispose();
    }
    this.chunks.clear();
  }

  render(camera: PerspectiveCamera): void {
    const shader = this.options.wireframe ? this.wireframeShader : this.terrainShader;

    if (!shader.isValid()) return;

    shader.bind();

    if (!this.options.wireframe) {
      this.setupTerrainUniforms(shader, camera);
    } else {
      this.setupWireframeUniforms(shader, camera);
    }

    const modelMatrix = new Matrix4();

    for (const chunk of this.chunks.values()) {
      const { vao, tile } = chunk;

      modelMatrix.identity();
      modelMatrix.translate(tile.x * tile.size, 0, tile.z * tile.size);
      shader.setMatrix4("u_modelMatrix", modelMatrix.elements);

      vao.bind();

      if (this.options.wireframe) {
        vao.draw(this.gl.LINES);
      } else {
        vao.draw(this.gl.TRIANGLES);
      }

      vao.unbind();
    }

    shader.unbind();
  }

  private setupTerrainUniforms(shader: Shader, camera: PerspectiveCamera): void {
    shader.setMatrix4("u_viewMatrix", camera.viewMatrix.elements);
    shader.setMatrix4("u_projectionMatrix", camera.projectionMatrix.elements);

    const normalMatrix = new Matrix4();
    normalMatrix.copy(camera.viewMatrix);
    shader.setMatrix4("u_normalMatrix", normalMatrix.elements);

    const lightDir = { x: 0.5, y: 0.8, z: 0.3 };
    const len = Math.sqrt(lightDir.x ** 2 + lightDir.y ** 2 + lightDir.z ** 2);
    shader.setFloat3("u_lightDirection", lightDir.x / len, lightDir.y / len, lightDir.z / len);
    shader.setFloat3("u_lightColor", 1.0, 0.95, 0.9);
    shader.setFloat3("u_ambientColor", 0.5, 0.55, 0.6);
    shader.setFloat("u_ambientStrength", 0.4);
    shader.setFloat("u_seaLevel", this.options.seaLevel || 40);
    shader.setFloat("u_maxHeight", this.options.maxHeight || 200);
  }

  private setupWireframeUniforms(shader: Shader, camera: PerspectiveCamera): void {
    shader.setMatrix4("u_viewMatrix", camera.viewMatrix.elements);
    shader.setMatrix4("u_projectionMatrix", camera.projectionMatrix.elements);
    shader.setFloat3("u_lineColor", 0.2, 0.8, 0.4);
  }

  private createGeometry(meshData: MeshData, wireframe: boolean): Geometry {
    const attributes = [
      {
        name: "a_position",
        itemSize: 3,
        data: meshData.vertices
      }
    ];

    if (!wireframe) {
      attributes.push({
        name: "a_normal",
        itemSize: 3,
        data: meshData.normals
      });
      attributes.push({
        name: "a_color",
        itemSize: 3,
        data: meshData.colors
      });
      attributes.push({
        name: "a_uv",
        itemSize: 2,
        data: meshData.uvs
      });
    } else {
      attributes.push({
        name: "a_color",
        itemSize: 3,
        data: meshData.colors
      });
    }

    return new Geometry({
      attributes,
      indices: meshData.indices,
      vertexCount: meshData.vertexCount,
      drawMode: wireframe ? 1 : 4
    });
  }

  setOptions(options: Partial<TerrainRenderOptions>): void {
    this.options = { ...this.options, ...options };
  }

  getOptions(): TerrainRenderOptions {
    return { ...this.options };
  }

  getChunkCount(): number {
    return this.chunks.size;
  }

  dispose(): void {
    this.clear();
    this.terrainShader.dispose();
    this.wireframeShader.dispose();
  }
}
