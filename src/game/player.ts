import * as THREE from 'three';
import { GAME_CONFIG } from './config';
import type { PhysicsSystem } from './physics';
import type { SoundManager } from './sound';
import { TerrainMath } from './terrain';

interface ParticleUserData {
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class PlayerAvatar {
  private readonly scene: THREE.Scene;
  private physics: PhysicsSystem;
  private readonly sound: SoundManager;

  public readonly position = new THREE.Vector3(0, 2.2, 0);
  public readonly velocity = new THREE.Vector3(0, 0, 0);
  public facingAngle = Math.PI;
  public isGrounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private animTime = 0;
  private stepSoundTimer = 0;

  public root!: THREE.Group;
  private bodyPivot!: THREE.Group;
  private headPivot!: THREE.Group;
  private leftArmPivot!: THREE.Group;
  private rightArmPivot!: THREE.Group;
  private leftLegPivot!: THREE.Group;
  private rightLegPivot!: THREE.Group;
  private groundShadow!: THREE.Mesh;

  private particles: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[] = [];
  private particleIndex = 0;

  constructor(scene: THREE.Scene, physics: PhysicsSystem, sound: SoundManager) {
    this.scene = scene;
    this.physics = physics;
    this.sound = sound;

    this.buildMesh();
    this.initFootParticles();
    this.teleportTo(GAME_CONFIG.spawnPoint.x, GAME_CONFIG.spawnPoint.z, Math.PI);
  }

  public setPhysics(physics: PhysicsSystem): void {
    this.physics = physics;
  }

  private buildMesh(): void {
    this.root = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfad7b5, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    // Badan (Torso) + Syal Kuning Murakata
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.42), shirtMat);
    torso.position.y = 1.04;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.46), trimMat);
    scarf.position.y = 1.38;
    this.bodyPivot.add(scarf);

    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.58, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 })
    );
    backpack.position.set(0, 1.06, -0.32);
    backpack.castShadow = true;
    this.bodyPivot.add(backpack);

    // Kepala
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 1.48, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), skinMat);
    head.position.y = 0.28;
    head.castShadow = true;
    this.headPivot.add(head);

    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.6), hairMat);
    hairTop.position.y = 0.54;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.16), hairMat);
    hairBack.position.set(0, 0.38, -0.24);
    this.headPivot.add(hairTop, hairBack);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), eyeMat);
    eyeL.position.set(-0.12, 0.31, 0.28);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), eyeMat);
    eyeR.position.set(0.12, 0.31, 0.28);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), eyeMat);
    mouth.position.set(0, 0.18, 0.28);
    this.headPivot.add(eyeL, eyeR, mouth);

    this.bodyPivot.add(this.headPivot);

    // Tangan Kiri & Kanan
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.53, 1.38, 0);
    const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.26), shirtMat);
    lSleeve.position.y = -0.16;
    lSleeve.castShadow = true;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.24), skinMat);
    lHand.position.y = -0.47;
    this.leftArmPivot.add(lSleeve, lHand);
    this.bodyPivot.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.53, 1.38, 0);
    const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.26), shirtMat);
    rSleeve.position.y = -0.16;
    rSleeve.castShadow = true;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.24), skinMat);
    rHand.position.y = -0.47;
    this.rightArmPivot.add(rSleeve, rHand);
    this.bodyPivot.add(this.rightArmPivot);

    // Kaki Kiri & Kanan
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.19, 0.66, 0);
    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.3), pantsMat);
    lLeg.position.y = -0.25;
    lLeg.castShadow = true;
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.36), shoeMat);
    lShoe.position.set(0, -0.58, 0.03);
    this.leftLegPivot.add(lLeg, lShoe);
    this.bodyPivot.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.19, 0.66, 0);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.3), pantsMat);
    rLeg.position.y = -0.25;
    rLeg.castShadow = true;
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.36), shoeMat);
    rShoe.position.set(0, -0.58, 0.03);
    this.rightLegPivot.add(rLeg, rShoe);
    this.bodyPivot.add(this.rightLegPivot);

    this.scene.add(this.root);

    // Bayangan lingkaran lembut di bawah karakter
    this.groundShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 16),
      new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.groundShadow);
  }

  private initFootParticles(): void {
    this.particles = [];
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.85
      });
      const p = new THREE.Mesh(geo, mat);
      p.visible = false;
      p.userData = {
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45
      } satisfies ParticleUserData;
      this.scene.add(p);
      this.particles.push(p);
    }
    this.particleIndex = 0;
  }

  public spawnStepParticle(colorHex = 0xd6d3d1): void {
    const p = this.particles[this.particleIndex];
    this.particleIndex = (this.particleIndex + 1) % this.particles.length;
    const data = p.userData as ParticleUserData;
    p.material.color.setHex(colorHex);
    p.material.opacity = 0.82;
    p.position.set(
      this.position.x + (Math.random() - 0.5) * 0.4,
      this.position.y + 0.12,
      this.position.z + (Math.random() - 0.5) * 0.4
    );
    data.vel.set((Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.1, (Math.random() - 0.5) * 1.6);
    data.life = 0.38;
    data.maxLife = 0.38;
    p.scale.setScalar(1.0);
    p.visible = true;
  }

  public spawnBurstParticles(colorHex = 0x4ade80, count = 10): void {
    const total = Math.min(count, this.particles.length);
    for (let i = 0; i < total; i++) {
      const p = this.particles[this.particleIndex];
      this.particleIndex = (this.particleIndex + 1) % this.particles.length;
      const data = p.userData as ParticleUserData;
      const angle = (i / total) * Math.PI * 2;
      p.material.color.setHex(colorHex);
      p.material.opacity = 0.95;
      p.position.set(this.position.x, this.position.y + 1.0, this.position.z);
      data.vel.set(Math.cos(angle) * 2.6, 2.2 + Math.random() * 1.6, Math.sin(angle) * 2.6);
      data.life = 0.55;
      data.maxLife = 0.55;
      p.scale.setScalar(1.25);
      p.visible = true;
    }
  }

  public requestJump(): void {
    this.jumpBufferTimer = GAME_CONFIG.player.jumpBufferTime;
  }

  public teleportTo(x: number, z: number, facing = Math.PI): void {
    const supportY = this.physics
      ? this.physics.getSupportHeight(x, z, 20, GAME_CONFIG.player.radius)
      : TerrainMath.getHeight(x, z);
    this.position.set(x, supportY + 0.05, z);
    this.velocity.set(0, 0, 0);
    this.facingAngle = facing;
    this.isGrounded = true;
    this.root.position.copy(this.position);
    this.root.rotation.y = this.facingAngle;
    if (this.groundShadow) {
      this.groundShadow.position.set(x, supportY + 0.03, z);
    }
  }

  public resetPosition(): void {
    const activeCfg = GAME_CONFIG.worlds[TerrainMath.activeWorld] || GAME_CONFIG.worlds.hub;
    const sp = activeCfg.spawnPoint;
    this.teleportTo(sp.x, sp.z, activeCfg.spawnFacing);
  }

  public stopMotion(): void {
    this.velocity.x = 0;
    this.velocity.z = 0;
  }

  public update(
    dt: number,
    moveVec: { x: number; y: number },
    cameraYaw: number,
    wantsRun: boolean
  ): void {
    const cfg = GAME_CONFIG.player;

    const inputLen = Math.hypot(moveVec.x, moveVec.y);
    let moveDirX = 0;
    let moveDirZ = 0;

    if (inputLen > 0.04) {
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);

      moveDirX = forwardX * moveVec.y + rightX * moveVec.x;
      moveDirZ = forwardZ * moveVec.y + rightZ * moveVec.x;
      const norm = Math.hypot(moveDirX, moveDirZ) || 1;
      moveDirX /= norm;
      moveDirZ /= norm;

      const targetYaw = Math.atan2(moveDirX, moveDirZ);
      let diff = targetYaw - this.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingAngle += diff * Math.min(1, cfg.turnSpeed * dt);
    }

    const inWater = TerrainMath.isInWater(this.position.x, this.position.z, this.position.y);
    const isRunning = wantsRun && inputLen > 0.1;
    let targetSpeed = isRunning ? cfg.runSpeed : cfg.walkSpeed;
    if (inWater) targetSpeed *= cfg.waterSpeedFactor;

    const desiredVX = moveDirX * targetSpeed * Math.min(1, inputLen);
    const desiredVZ = moveDirZ * targetSpeed * Math.min(1, inputLen);

    const accel = this.isGrounded ? 18.0 : 8.0;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredVX, Math.min(1, accel * dt));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredVZ, Math.min(1, accel * dt));

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    if (this.physics) {
      this.physics.resolveHorizontalCollisions(this.position, cfg.radius, cfg.height);
    }

    if (this.isGrounded) {
      this.coyoteTimer = cfg.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.velocity.y = cfg.jumpVelocity;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.sound.playJump();
        this.spawnStepParticle(inWater ? 0x67e8f9 : 0xfef08a);
      }
    }

    this.velocity.y += cfg.gravity * dt;
    this.position.y += this.velocity.y * dt;

    const supportY = this.physics
      ? this.physics.getSupportHeight(
          this.position.x,
          this.position.z,
          this.position.y - this.velocity.y * dt,
          cfg.radius
        )
      : TerrainMath.getHeight(this.position.x, this.position.z);

    if (this.position.y <= supportY) {
      this.position.y = supportY;
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.root.position.copy(this.position);
    this.root.rotation.y = this.facingAngle;

    const heightAboveGround = Math.max(0, this.position.y - supportY);
    const shadowScale = Math.max(0.42, 1.0 - heightAboveGround * 0.14);
    this.groundShadow.position.set(this.position.x, supportY + 0.03, this.position.z);
    this.groundShadow.scale.setScalar(shadowScale);

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.animateAvatar(dt, horizSpeed, isRunning, inWater);
    this.updateParticles(dt);
  }

  private animateAvatar(dt: number, horizSpeed: number, isRunning: boolean, inWater: boolean): void {
    if (!this.isGrounded) {
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0.55, Math.min(1, dt * 12));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -0.45, Math.min(1, dt * 12));
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.75, Math.min(1, dt * 12));
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.75, Math.min(1, dt * 12));
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.04, Math.min(1, dt * 10));
      return;
    }

    if (horizSpeed > 0.35) {
      const freq = isRunning ? 15.5 : 10.0;
      const amp = isRunning ? 0.92 : 0.58;
      this.animTime += dt * freq;
      const swing = Math.sin(this.animTime) * amp;

      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.85;
      this.rightArmPivot.rotation.x = swing * 0.85;
      this.bodyPivot.position.y = Math.abs(Math.cos(this.animTime)) * (isRunning ? 0.1 : 0.05);
      this.bodyPivot.rotation.x = isRunning ? 0.12 : 0.04;

      this.stepSoundTimer -= dt * (isRunning ? 1.55 : 1.0);
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.36;
        this.sound.playStep(inWater, isRunning);
        if (isRunning || inWater) {
          this.spawnStepParticle(inWater ? 0x67e8f9 : 0x86efac);
        }
      }
    } else {
      this.animTime += dt * 2.4;
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, Math.min(1, dt * 12));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, Math.min(1, dt * 12));
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.leftArmPivot.rotation.x,
        Math.sin(this.animTime) * 0.05,
        Math.min(1, dt * 8)
      );
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.x,
        -Math.sin(this.animTime) * 0.05,
        Math.min(1, dt * 8)
      );
      this.bodyPivot.position.y = Math.sin(this.animTime) * 0.025;
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0, Math.min(1, dt * 10));
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.visible) continue;
      const data = p.userData as ParticleUserData;
      data.life -= dt;
      if (data.life <= 0) {
        p.visible = false;
        continue;
      }
      p.position.addScaledVector(data.vel, dt);
      data.vel.y -= 5.5 * dt;
      const ratio = data.life / data.maxLife;
      p.material.opacity = ratio * 0.85;
      p.scale.setScalar(ratio);
    }
  }

  public dispose(): void {
    this.scene.remove(this.root);
    this.scene.remove(this.groundShadow);
    this.particles.forEach((p) => {
      this.scene.remove(p);
      p.material.dispose();
    });
    if (this.particles[0]) {
      this.particles[0].geometry.dispose();
    }
    this.particles = [];
    this.groundShadow.geometry.dispose();
    if (Array.isArray(this.groundShadow.material)) {
      this.groundShadow.material.forEach((m) => m.dispose());
    } else {
      this.groundShadow.material.dispose();
    }
  }
}
