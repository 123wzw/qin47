import { Matrix4 } from "./matrix4";
import { Vector3 } from "@terrain-forge/shared";

export class PerspectiveCamera {
  public fov: number;
  public aspect: number;
  public near: number;
  public far: number;
  public position: Vector3;
  public target: Vector3;
  public up: Vector3;

  public projectionMatrix: Matrix4;
  public viewMatrix: Matrix4;
  public viewProjectionMatrix: Matrix4;

  private yaw: number = 0;
  private pitch: number = -0.5;
  private distance: number = 200;

  constructor(fov: number = 60, aspect: number = 1, near: number = 0.1, far: number = 10000) {
    this.fov = fov * Math.PI / 180;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
    this.position = { x: 0, y: 100, z: 200 };
    this.target = { x: 0, y: 0, z: 0 };
    this.up = { x: 0, y: 1, z: 0 };

    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this.viewProjectionMatrix = new Matrix4();

    this.updateProjectionMatrix();
  }

  updateProjectionMatrix(): void {
    this.projectionMatrix.perspective(this.fov, this.aspect, this.near, this.far);
  }

  updateViewMatrix(): void {
    this.viewMatrix.lookAt(this.position, this.target, this.up);
    this.viewProjectionMatrix.copy(this.projectionMatrix).multiply(this.viewMatrix);
  }

  setAspect(aspect: number): void {
    this.aspect = aspect;
    this.updateProjectionMatrix();
  }

  setFOV(degrees: number): void {
    this.fov = degrees * Math.PI / 180;
    this.updateProjectionMatrix();
  }

  orbit(deltaYaw: number, deltaPitch: number): void {
    this.yaw += deltaYaw;
    this.pitch += deltaPitch;

    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));

    this.updatePositionFromOrbit();
  }

  zoom(delta: number): void {
    this.distance = Math.max(10, Math.min(5000, this.distance * (1 + delta * 0.1)));
    this.updatePositionFromOrbit();
  }

  pan(deltaX: number, deltaY: number): void {
    const right = this.getRightVector();
    const up = this.getUpVector();

    const panSpeed = this.distance * 0.001;

    this.target.x += right.x * deltaX * panSpeed;
    this.target.y += up.y * deltaY * panSpeed;
    this.target.z += right.z * deltaX * panSpeed;

    this.updatePositionFromOrbit();
  }

  private updatePositionFromOrbit(): void {
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);

    this.position.x = this.target.x + this.distance * cosPitch * sinYaw;
    this.position.y = this.target.y + this.distance * sinPitch;
    this.position.z = this.target.z + this.distance * cosPitch * cosYaw;

    this.updateViewMatrix();
  }

  private getRightVector(): Vector3 {
    const forward = {
      x: this.target.x - this.position.x,
      y: this.target.y - this.position.y,
      z: this.target.z - this.position.z
    };

    const len = Math.sqrt(forward.x ** 2 + forward.y ** 2 + forward.z ** 2);
    forward.x /= len; forward.y /= len; forward.z /= len;

    const right = {
      x: forward.y * this.up.z - forward.z * this.up.y,
      y: forward.z * this.up.x - forward.x * this.up.z,
      z: forward.x * this.up.y - forward.y * this.up.x
    };

    const rlen = Math.sqrt(right.x ** 2 + right.y ** 2 + right.z ** 2);
    right.x /= rlen; right.y /= rlen; right.z /= rlen;

    return right;
  }

  private getUpVector(): Vector3 {
    return { ...this.up };
  }

  setTarget(target: Vector3): void {
    this.target = { ...target };
    this.updatePositionFromOrbit();
  }

  setDistance(distance: number): void {
    this.distance = Math.max(10, distance);
    this.updatePositionFromOrbit();
  }

  getDistance(): number {
    return this.distance;
  }

  getYaw(): number { return this.yaw; }
  getPitch(): number { return this.pitch; }
}
