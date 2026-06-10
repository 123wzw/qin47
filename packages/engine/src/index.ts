export { Shader } from "./renderer/shader";
export { Geometry } from "./renderer/geometry";
export type { GeometryData, GeometryAttribute } from "./renderer/geometry";
export { VertexArray } from "./renderer/vertexArray";
export { Renderer } from "./renderer/renderer";
export type { RendererConfig } from "./renderer/renderer";
export { TerrainRenderer } from "./renderer/terrainRenderer";
export type { TerrainRenderOptions } from "./renderer/terrainRenderer";

export { Matrix4 } from "./math/matrix4";

export { PerspectiveCamera } from "./camera/perspectiveCamera";

export {
  TERRAIN_VERTEX_SHADER,
  TERRAIN_FRAGMENT_SHADER,
  WIREFRAME_VERTEX_SHADER,
  WIREFRAME_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
  SKY_FRAGMENT_SHADER,
  WATER_VERTEX_SHADER,
  WATER_FRAGMENT_SHADER
} from "./shaders/builtinShaders";
