export class Shader {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vertexShader: WebGLShader | null = null;
  private fragmentShader: WebGLShader | null = null;
  private uniforms: Map<string, WebGLUniformLocation | null> = new Map();
  private attributes: Map<string, number> = new Map();

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  compile(vertexSource: string, fragmentSource: string): boolean {
    this.vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexSource);
    if (!this.vertexShader) return false;

    this.fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, fragmentSource);
    if (!this.fragmentShader) return false;

    this.program = this.gl.createProgram();
    if (!this.program) {
      console.error("Failed to create shader program");
      return false;
    }

    this.gl.attachShader(this.program, this.vertexShader);
    this.gl.attachShader(this.program, this.fragmentShader);
    this.gl.linkProgram(this.program);

    if (!this.gl.getProgramParameter(this.program, this.gl.LINK_STATUS)) {
      console.error("Shader program link error:", this.gl.getProgramInfoLog(this.program));
      return false;
    }

    return true;
  }

  private createShader(type: number, source: string): WebGLShader | null {
    const shader = this.gl.createShader(type);
    if (!shader) {
      console.error("Failed to create shader");
      return null;
    }

    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);

    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      const typeName = type === this.gl.VERTEX_SHADER ? "Vertex" : "Fragment";
      console.error(`${typeName} shader compile error:`, this.gl.getShaderInfoLog(shader));
      return null;
    }

    return shader;
  }

  bind(): void {
    if (this.program) {
      this.gl.useProgram(this.program);
    }
  }

  unbind(): void {
    this.gl.useProgram(null);
  }

  getUniformLocation(name: string): WebGLUniformLocation | null {
    if (this.uniforms.has(name)) {
      return this.uniforms.get(name)!;
    }

    if (!this.program) return null;

    const location = this.gl.getUniformLocation(this.program, name);
    this.uniforms.set(name, location);
    return location;
  }

  getAttribLocation(name: string): number {
    if (this.attributes.has(name)) {
      return this.attributes.get(name)!;
    }

    if (!this.program) return -1;

    const location = this.gl.getAttribLocation(this.program, name);
    this.attributes.set(name, location);
    return location;
  }

  setFloat(name: string, value: number): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniform1f(location, value);
    }
  }

  setFloat2(name: string, x: number, y: number): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniform2f(location, x, y);
    }
  }

  setFloat3(name: string, x: number, y: number, z: number): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniform3f(location, x, y, z);
    }
  }

  setFloat4(name: string, x: number, y: number, z: number, w: number): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniform4f(location, x, y, z, w);
    }
  }

  setInt(name: string, value: number): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniform1i(location, value);
    }
  }

  setMatrix4(name: string, matrix: Float32Array): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniformMatrix4fv(location, false, matrix);
    }
  }

  setMatrix3(name: string, matrix: Float32Array): void {
    const location = this.getUniformLocation(name);
    if (location !== null) {
      this.gl.uniformMatrix3fv(location, false, matrix);
    }
  }

  dispose(): void {
    if (this.vertexShader) {
      this.gl.deleteShader(this.vertexShader);
      this.vertexShader = null;
    }
    if (this.fragmentShader) {
      this.gl.deleteShader(this.fragmentShader);
      this.fragmentShader = null;
    }
    if (this.program) {
      this.gl.deleteProgram(this.program);
      this.program = null;
    }
    this.uniforms.clear();
    this.attributes.clear();
  }

  isValid(): boolean {
    return this.program !== null;
  }
}
