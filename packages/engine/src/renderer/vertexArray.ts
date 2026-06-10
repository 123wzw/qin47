import { Geometry, GeometryAttribute } from "./geometry";
import { Shader } from "./shader";

export class VertexArray {
  private gl: WebGL2RenderingContext;
  private vao: WebGLVertexArrayObject | null = null;
  private buffers: Map<string, WebGLBuffer> = new Map();
  private indexBuffer: WebGLBuffer | null = null;
  private indexCount: number = 0;
  private indexType: number = 0;
  private geometry: Geometry;

  constructor(gl: WebGL2RenderingContext, geometry: Geometry) {
    this.gl = gl;
    this.geometry = geometry;
    this.build();
  }

  private build(): void {
    this.vao = this.gl.createVertexArray();
    if (!this.vao) {
      console.error("Failed to create VAO");
      return;
    }

    this.gl.bindVertexArray(this.vao);

    for (const [name, attribute] of this.geometry.attributes) {
      const buffer = this.createAttributeBuffer(attribute);
      this.buffers.set(name, buffer);
    }

    if (this.geometry.indices) {
      this.indexBuffer = this.gl.createBuffer();
      if (this.indexBuffer) {
        this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
        this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, this.geometry.indices, this.gl.STATIC_DRAW);
        this.indexCount = this.geometry.indices.length;
        this.indexType = this.geometry.indices instanceof Uint32Array
          ? this.gl.UNSIGNED_INT
          : this.gl.UNSIGNED_SHORT;
      }
    }

    this.gl.bindVertexArray(null);
  }

  private createAttributeBuffer(attribute: GeometryAttribute): WebGLBuffer {
    const buffer = this.gl.createBuffer();
    if (!buffer) {
      throw new Error("Failed to create buffer");
    }

    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, attribute.data, this.gl.STATIC_DRAW);

    return buffer;
  }

  setupAttributes(shader: Shader): void {
    this.gl.bindVertexArray(this.vao);

    for (const [name, attribute] of this.geometry.attributes) {
      const location = shader.getAttribLocation(name);
      if (location >= 0) {
        const buffer = this.buffers.get(name);
        if (buffer) {
          this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
          this.gl.enableVertexAttribArray(location);

          const type = this.getGlType(attribute.data);
          this.gl.vertexAttribPointer(
            location,
            attribute.itemSize,
            type,
            attribute.normalized || false,
            0,
            0
          );

          if (attribute.divisor !== undefined) {
            this.gl.vertexAttribDivisor(location, attribute.divisor);
          }
        }
      }
    }

    this.gl.bindVertexArray(null);
  }

  private getGlType(data: ArrayBufferView): number {
    if (data instanceof Float32Array) return this.gl.FLOAT;
    if (data instanceof Uint32Array) return this.gl.UNSIGNED_INT;
    if (data instanceof Uint16Array) return this.gl.UNSIGNED_SHORT;
    if (data instanceof Uint8Array) return this.gl.UNSIGNED_BYTE;
    return this.gl.FLOAT;
  }

  bind(): void {
    this.gl.bindVertexArray(this.vao);
  }

  unbind(): void {
    this.gl.bindVertexArray(null);
  }

  draw(mode?: number): void {
    const drawMode = mode !== undefined ? mode : this.geometry.drawMode;

    if (this.indexBuffer) {
      this.gl.drawElements(drawMode, this.indexCount, this.indexType, 0);
    } else {
      this.gl.drawArrays(drawMode, 0, this.geometry.vertexCount);
    }
  }

  drawInstanced(instanceCount: number, mode?: number): void {
    const drawMode = mode !== undefined ? mode : this.geometry.drawMode;

    if (this.indexBuffer) {
      this.gl.drawElementsInstanced(drawMode, this.indexCount, this.indexType, 0, instanceCount);
    } else {
      this.gl.drawArraysInstanced(drawMode, 0, this.geometry.vertexCount, instanceCount);
    }
  }

  updateAttribute(name: string, data: Float32Array): void {
    const buffer = this.buffers.get(name);
    if (buffer) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, data);
    }
  }

  dispose(): void {
    if (this.vao) {
      this.gl.deleteVertexArray(this.vao);
      this.vao = null;
    }

    for (const buffer of this.buffers.values()) {
      this.gl.deleteBuffer(buffer);
    }
    this.buffers.clear();

    if (this.indexBuffer) {
      this.gl.deleteBuffer(this.indexBuffer);
      this.indexBuffer = null;
    }
  }

  getIndexCount(): number {
    return this.indexCount;
  }

  hasIndices(): boolean {
    return this.indexBuffer !== null;
  }
}
