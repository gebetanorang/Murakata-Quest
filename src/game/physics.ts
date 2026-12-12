import type * as THREE from 'three';
import { GAME_CONFIG } from './config';
import { TerrainMath } from './terrain';

export interface CylinderCollider {
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
}

interface BoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  walkable: boolean;
}

export class PhysicsSystem {
  public cylinders: CylinderCollider[] = [];
  public boxes: BoxCollider[] = [];

  public addCylinder(
    x: number,
    z: number,
    radius: number,
    minY: number,
    maxY: number
  ): CylinderCollider {
    const collider: CylinderCollider = { x, z, radius, minY, maxY };
    this.cylinders.push(collider);
    return collider;
  }

  public addBox(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    walkable = true
  ): void {
    this.boxes.push({ minX, maxX, minY, maxY, minZ, maxZ, walkable });
  }

  public getSupportHeight(
    x: number,
    z: number,
    currentFootY: number,
    playerRadius: number
  ): number {
    let supportY = TerrainMath.getHeight(x, z);
    const stepAllowance = GAME_CONFIG.player.stepHeight;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.walkable) continue;
      if (
        x + playerRadius * 0.75 > b.minX &&
        x - playerRadius * 0.75 < b.maxX &&
        z + playerRadius * 0.75 > b.minZ &&
        z - playerRadius * 0.75 < b.maxZ
      ) {
        if (currentFootY >= b.maxY - stepAllowance) {
          if (b.maxY > supportY) {
            supportY = b.maxY;
          }
        }
      }
    }
    return supportY;
  }

  public resolveHorizontalCollisions(
    pos: THREE.Vector3,
    radius: number,
    height: number
  ): void {
    const footY = pos.y;
    const headY = pos.y + height;
    const stepAllowance = GAME_CONFIG.player.stepHeight;

    // 1. Tabrakan silinder
    for (let i = 0; i < this.cylinders.length; i++) {
      const c = this.cylinders[i];
      if (headY <= c.minY || footY + stepAllowance >= c.maxY) continue;

      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const distSq = dx * dx + dz * dz;
      const minDist = radius + c.radius;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = minDist - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      }
    }

    // 2. Tabrakan kotak AABB
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (headY <= b.minY) continue;
      if (b.walkable && footY + stepAllowance >= b.maxY) continue;
      if (!b.walkable && footY >= b.maxY) continue;

      const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = Math.abs(pos.x - b.minX);
          const right = Math.abs(b.maxX - pos.x);
          const front = Math.abs(pos.z - b.minZ);
          const back = Math.abs(b.maxZ - pos.z);
          const m = Math.min(left, right, front, back);
          if (m === left) pos.x = b.minX - radius;
          else if (m === right) pos.x = b.maxX + radius;
          else if (m === front) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        }
      }
    }

    // 3. Cegah memanjat tebing gunung curam
    const slopeCheckDist = 0.7;
    const currTerrainY = TerrainMath.getHeight(pos.x, pos.z);
    if (currTerrainY > 6.8) {
      const gradX =
        TerrainMath.getHeight(pos.x + slopeCheckDist, pos.z) -
        TerrainMath.getHeight(pos.x - slopeCheckDist, pos.z);
      const gradZ =
        TerrainMath.getHeight(pos.x, pos.z + slopeCheckDist) -
        TerrainMath.getHeight(pos.x, pos.z - slopeCheckDist);
      const gradLen = Math.hypot(gradX, gradZ);
      if (gradLen > 0.9) {
        pos.x -= (gradX / gradLen) * 0.25;
        pos.z -= (gradZ / gradLen) * 0.25;
      }
    }

    // 4. Batas tepi area bermain
    const distFromOrigin = Math.hypot(pos.x, pos.z);
    const maxPlayable = TerrainMath.getActivePlayableRadius();
    if (distFromOrigin > maxPlayable) {
      const ratio = maxPlayable / distFromOrigin;
      pos.x *= ratio;
      pos.z *= ratio;
    }
  }
}
