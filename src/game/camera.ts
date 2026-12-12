import * as THREE from 'three';
import { GAME_CONFIG } from './config';
import { TerrainMath } from './terrain';

export class CameraController {
  private readonly camera: THREE.PerspectiveCamera;
  public distance: number = GAME_CONFIG.camera.distance;
  public yaw = Math.PI;
  public pitch: number = GAME_CONFIG.camera.defaultPitch;
  public readonly currentPos = new THREE.Vector3(0, 14, 28);
  public readonly currentLookAt = new THREE.Vector3(0, 2, 0);
  public isSplashOrbit = true;
  private splashAngle = 0.45;

  // Pre-allocated scratch vectors for zero per-frame allocations
  private readonly desiredLookAt = new THREE.Vector3();
  private readonly desiredPos = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  public rotate(deltaX: number, deltaY: number): void {
    const sens = GAME_CONFIG.camera.orbitSensitivity;
    this.yaw -= deltaX * sens;
    this.pitch = Math.max(
      GAME_CONFIG.camera.minPitch,
      Math.min(GAME_CONFIG.camera.maxPitch, this.pitch + deltaY * sens)
    );
  }

  public resetBehindPlayer(playerAngle: number): void {
    this.yaw = playerAngle + Math.PI;
    this.pitch = GAME_CONFIG.camera.defaultPitch;
  }

  public update(dt: number, targetPos: THREE.Vector3): void {
    if (this.isSplashOrbit) {
      this.splashAngle += dt * 0.16;
      const r = 34;
      this.camera.position.set(
        Math.sin(this.splashAngle) * r,
        16.5,
        Math.cos(this.splashAngle) * r
      );
      this.camera.lookAt(0, 3.0, -4);
      return;
    }

    const cfg = GAME_CONFIG.camera;
    this.desiredLookAt.set(targetPos.x, targetPos.y + cfg.heightOffset, targetPos.z);

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const desiredX = this.desiredLookAt.x + Math.sin(this.yaw) * horizDist;
    const desiredZ = this.desiredLookAt.z + Math.cos(this.yaw) * horizDist;
    let desiredY = this.desiredLookAt.y + vertDist;

    const camGroundY = TerrainMath.getHeight(desiredX, desiredZ);
    if (desiredY < camGroundY + 1.15) {
      desiredY = camGroundY + 1.15;
    }

    this.desiredPos.set(desiredX, desiredY, desiredZ);

    const smooth = 1 - Math.exp(-cfg.smoothFactor * dt);
    const lookSmooth = 1 - Math.exp(-(cfg.smoothFactor * 1.25) * dt);
    this.currentPos.lerp(this.desiredPos, smooth);
    this.currentLookAt.lerp(this.desiredLookAt, lookSmooth);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }
}
