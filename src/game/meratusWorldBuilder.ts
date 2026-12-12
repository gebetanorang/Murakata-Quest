import * as THREE from 'three';
import { GAME_CONFIG } from './config';
import type { CylinderCollider, PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';
import type { PortalZone } from './worldBuilder';

export type AreaKey = 'A' | 'B' | 'C';
export type PlantingPlotStatus =
  | 'KOSONG'
  | 'SUDAH DITANAMI'
  | 'PERLU AIR'
  | 'SUDAH DISIRAM'
  | 'TUMBUH';

export interface PlantingPlotRef {
  id: string;
  index: number;
  label: string;
  x: number;
  y: number;
  z: number;
  interactRadius: number;
  status: PlantingPlotStatus;
  group: THREE.Group;
  soilMesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
  emptyDot: THREE.Mesh;
  statusRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  sproutGroup: THREE.Group;
  thirstyGroup: THREE.Group;
  grownGroup: THREE.Group;
  animScale: number;
  targetScale: number;
  phase: number;
}

export interface RangerNpcRef {
  name: string;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  isMoving: boolean;
  atAreaA: boolean;
  interactRadius: number;
  defaultFacing: number;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  markerDiamond: THREE.Mesh;
  collider: CylinderCollider;
}

export interface LocationBoard {
  id: AreaKey;
  name: string;
  info: string;
  potential: string;
  x: number;
  z: number;
  interactRadius: number;
  beaconRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
}

export interface CollectibleItem {
  id: string;
  type: 'seed' | 'water';
  label: string;
  amount: number;
  x: number;
  z: number;
  baseY: number;
  interactRadius: number;
  phase: number;
  collected: boolean;
  group: THREE.Group;
  itemPivot: THREE.Group;
  ring: THREE.Mesh;
}

export type RiverTrashKind = 'bottle' | 'plastic_other' | 'paper';
export type TrashCategory = 'Plastik' | 'Kertas' | 'Organik';

export interface RiverTrashItem {
  id: string;
  name: string;
  kind: RiverTrashKind;
  category: TrashCategory;
  description: string;
  x: number;
  z: number;
  baseY: number;
  interactRadius: number;
  phase: number;
  collected: boolean;
  group: THREE.Group;
  itemPivot: THREE.Group;
  ring: THREE.Mesh;
}

export interface DegradedHabitatZone {
  id: string;
  x: number;
  z: number;
  baseY: number;
  interactRadius: number;
  restored: boolean;
  group: THREE.Group;
  degradedGroup: THREE.Group;
  restoredGroup: THREE.Group;
  beaconRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  signMesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  degradedSignTex: THREE.CanvasTexture;
  restoredSignTex: THREE.CanvasTexture;
}

export type RecoveryStage = 'RUSAK' | 'MULAI_PULIH' | 'PULIH';

interface MeratusPortalAnim {
  emblemPivot: THREE.Group;
  curtain: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  auraRing: THREE.Mesh;
  sparks: THREE.Mesh[];
  phase: number;
}

interface PickupAnim {
  group: THREE.Group;
  startY: number;
  elapsed: number;
  duration: number;
}

export class MeratusWorldBuilder {
  private physics: PhysicsSystem;
  private maxAnisotropy: number;

  public root: THREE.Group;
  public portalZones: PortalZone[] = [];
  public rangerNpc: RangerNpcRef | null = null;
  public plantingPlots: PlantingPlotRef[] = [];
  public plantingLocationBoards: LocationBoard[] = [];
  public seedPackets: CollectibleItem[] = [];
  public waterContainer: CollectibleItem | null = null;
  public riverTrashItems: RiverTrashItem[] = [];
  public degradedHabitatZone: DegradedHabitatZone | null = null;
  public _playerPosRef: THREE.Vector3 | null = null;

  private clouds: THREE.Group[] = [];
  private waterfallDrops: THREE.Mesh[] = [];
  private springDrops: THREE.Mesh[] = [];
  private portalAnimations: MeratusPortalAnim[] = [];
  private floatingMotes: THREE.Points | null = null;
  private floatingMotesMat: THREE.PointsMaterial | null = null;
  private riverMesh: THREE.Mesh | null = null;
  private riverMat: THREE.MeshStandardMaterial | null = null;
  private riverMurkyGroup: THREE.Group | null = null;
  private oceanMesh: THREE.Mesh | null = null;
  private pickupAnimations: PickupAnim[] = [];
  private recoveryCanopyMeshes: THREE.Mesh[] = [];
  private recoveryFloraObjects: THREE.Object3D[] = [];
  private appliedRecoveryKey = '';
  private waterDockTopY = 1.54;

  constructor(physics: PhysicsSystem, maxAnisotropy = 4) {
    this.physics = physics;
    this.maxAnisotropy = maxAnisotropy;
    this.root = new THREE.Group();
    this.root.name = 'MeratusAdventureRoot';
  }

  public buildAll(): void {
    const prevWorld = TerrainMath.activeWorld;
    TerrainMath.setActiveWorld('meratus');

    this.buildTerrain();
    this.buildRiverAndWaterfalls();
    this.buildMeratusMountains();
    this.buildReturnPortal();
    this.buildRangerPostAndNpcArea();
    this.buildRangerNpc();
    this.buildPlantingAreaAndNursery();
    this.buildWaterSourceArea();
    this.buildDecisionArea();
    this.buildThreePlantingLocations();
    this.buildCollectibleResources();
    this.buildRiverTrashItems();
    this.buildDegradedHabitatArea();
    this.buildBridgesAndRiverCrossing();
    this.buildMeratusForestAndNature();
    this.buildCloudsAndFireflies();
    this.applyEnvironmentalVisualStage('RUSAK', false, false);

    TerrainMath.setActiveWorld(prevWorld);
  }

  private createSignTexture(
    title: string,
    subtitle: string,
    bgHex: string,
    borderHex: string,
    titleHex: string,
    subHex: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 148;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 148);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 132);
      ctx.fillStyle = titleHex;
      ctx.font = 'bold 38px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 256, 70);
      ctx.fillStyle = subHex;
      ctx.font = 'bold 20px Nunito, sans-serif';
      ctx.fillText(subtitle, 256, 114);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private buildTerrain(): void {
    const size = 148;
    const segments = 112;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const colors: number[] = [];
    const color = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = TerrainMath.getMeratusHeight(x, z);
      posAttr.setY(i, y);

      const pathInf = TerrainMath.getMeratusPathInfluence(x, z);
      const distPlanting = Math.hypot(x - 19.0, z - 13.0);
      const distCenter = Math.hypot(x, z);

      if (y < 0.08) {
        color.setHex(0xb8a87e);
      } else if (y < 0.72 || distCenter > 55.0) {
        color.setHex(0xdfd0a1);
      } else if (distPlanting < 9.5) {
        color.setHex(0x74c65c);
      } else if (pathInf > 0.28 && y < 6.5) {
        color.setHex(0xc9a374);
      } else if (y > 9.2) {
        color.setHex(0x5b6d66);
      } else if (y > 4.4) {
        color.setHex(0x2f7d41);
      } else {
        const n = Math.sin(x * 0.25) * Math.cos(z * 0.25);
        if (n > 0.32) color.setHex(0x52b850);
        else if (n < -0.32) color.setHex(0x3f9643);
        else color.setHex(0x49a949);
      }

      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true
    });

    const terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    this.root.add(terrainMesh);
  }

  private buildRiverAndWaterfalls(): void {
    const riverGeo = new THREE.PlaneGeometry(134, 134, 24, 24);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0f766e,
      emissiveIntensity: 0.18,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.82,
      flatShading: true
    });
    this.riverMat = riverMat;
    this.riverMesh = new THREE.Mesh(riverGeo, riverMat);
    this.riverMesh.position.y = GAME_CONFIG.waterLevel;
    this.root.add(this.riverMesh);

    // BUILD 0.4H: Bercak kekeruhan ringan pre-built di aliran sungai (hanya tampil saat kondisi sungai kotor)
    const murkyGroup = new THREE.Group();
    murkyGroup.name = 'MeratusRiverMurkyOverlay';
    const murkyMat = new THREE.MeshStandardMaterial({
      color: 0x7c6a46,
      roughness: 0.9,
      transparent: true,
      opacity: 0.42
    });
    const murkyXs = [-16, -9.5, -3.5, 4.5, 10.5, 16];
    murkyXs.forEach((mx, idx) => {
      const mz = TerrainMath.getMeratusRiverCenterZ(mx) + (idx % 2 === 0 ? -0.9 : 0.85);
      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(2.6 + (idx % 2) * 0.8, 0.04, 1.35),
        murkyMat
      );
      patch.position.set(mx, GAME_CONFIG.waterLevel + 0.04, mz);
      patch.rotation.y = (idx - 2.5) * 0.12;
      murkyGroup.add(patch);
    });
    this.riverMurkyGroup = murkyGroup;
    this.root.add(murkyGroup);

    const oceanGeo = new THREE.PlaneGeometry(440, 440, 20, 20);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      emissive: 0x115e59,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      flatShading: true
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = GAME_CONFIG.oceanLevel;
    this.root.add(this.oceanMesh);

    const wfX = 37.5;
    const wfZ = -7.0;
    const wfMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.84
    });
    const wfCol = new THREE.Mesh(new THREE.BoxGeometry(2.0, 9.6, 5.0), wfMat);
    wfCol.position.set(wfX, 4.4, wfZ);
    this.root.add(wfCol);

    const dropGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xccfbf1 });
    for (let i = 0; i < 18; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.userData = {
        baseX: wfX - 0.8 - Math.random() * 1.1,
        baseZ: wfZ + (Math.random() - 0.5) * 4.2,
        speed: 3.8 + Math.random() * 2.6,
        maxY: 9.2
      };
      drop.position.set(
        drop.userData.baseX as number,
        0.5 + Math.random() * 8.5,
        drop.userData.baseZ as number
      );
      this.root.add(drop);
      this.waterfallDrops.push(drop);
    }
  }

  private buildMeratusMountains(): void {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x57666b,
      roughness: 0.95,
      flatShading: true
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x26733b,
      roughness: 0.9,
      flatShading: true
    });
    const peakMat = new THREE.MeshStandardMaterial({
      color: 0x14532d,
      roughness: 0.9,
      flatShading: true
    });

    const peaks = [
      { x: 0, z: -53, w: 18, h: 24.0, d: 14 },
      { x: -22, z: -50, w: 16, h: 20.0, d: 13 },
      { x: 24, z: -49, w: 16, h: 21.0, d: 13 },
      { x: 44, z: -31, w: 14, h: 16.5, d: 13 },
      { x: -44, z: -29, w: 14, h: 16.0, d: 13 },
      { x: 43, z: -8, w: 12, h: 12.5, d: 12 }
    ];

    peaks.forEach((p) => {
      const group = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.52, p.d), rockMat);
      base.position.y = p.h * 0.26;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const mid = new THREE.Mesh(
        new THREE.BoxGeometry(p.w * 0.72, p.h * 0.34, p.d * 0.72),
        mossMat
      );
      mid.position.y = p.h * 0.66;
      mid.castShadow = true;
      group.add(mid);

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(p.w * 0.44, p.h * 0.24, p.d * 0.44),
        peakMat
      );
      top.position.y = p.h * 0.92;
      group.add(top);

      group.position.set(p.x, 1.0, p.z);
      this.root.add(group);

      this.physics.addBox(
        p.x - p.w * 0.5,
        p.x + p.w * 0.5,
        0,
        p.h + 2,
        p.z - p.d * 0.5,
        p.z + p.d * 0.5,
        false
      );
    });

    const farMat = new THREE.MeshStandardMaterial({
      color: 0x2d7a64,
      roughness: 0.95,
      flatShading: true
    });
    const farPeaks = [
      { x: -120, z: -105, r: 28, h: 28 },
      { x: 120, z: -105, r: 30, h: 30 },
      { x: 0, z: -135, r: 34, h: 34 },
      { x: -135, z: 75, r: 22, h: 16 },
      { x: 135, z: 70, r: 22, h: 16 }
    ];
    farPeaks.forEach((fp) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(fp.r, fp.h, 6), farMat);
      cone.position.set(fp.x, fp.h * 0.35 - 2.6, fp.z);
      this.root.add(cone);
    });
  }

  private buildReturnPortal(): void {
    const px = 0;
    const pz = 33.0;
    const baseY = TerrainMath.getMeratusHeight(px, pz);

    const group = new THREE.Group();
    group.position.set(px, baseY, pz);
    group.rotation.y = Math.PI;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x784321, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.44, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    pad.position.y = 0.22;
    pad.receiveShadow = true;
    group.add(pad);
    this.physics.addBox(px - 4.5, px + 4.5, baseY - 0.5, baseY + 0.44, pz - 2.6, pz + 2.6, true);

    [-3.4, 3.4].forEach((lx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.0, 1.1), pillarMat);
      col.position.set(lx, 3.4, 0);
      col.castShadow = true;
      group.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.45, 1.36), trimMat);
      cap.position.set(lx, 6.25, 0);
      group.add(cap);

      this.physics.addCylinder(px - lx, pz, 0.75, baseY, baseY + 6.6);
    });

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.85, 1.3), pillarMat);
    lintel.position.set(0, 6.8, 0);
    lintel.castShadow = true;
    group.add(lintel);

    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.65, 2.2), roofMat);
    roof1.position.set(0, 7.5, 0);
    roof1.castShadow = true;
    group.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 1.4), trimMat);
    roof2.position.set(0, 8.05, 0);
    group.add(roof2);

    const emblemPivot = new THREE.Group();
    emblemPivot.position.set(0, 9.25, 0);
    const homeCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55
      })
    );
    emblemPivot.add(homeCrystal);
    group.add(emblemPivot);

    const signTex = this.createSignTexture(
      'KEMBALI KE HUB WORLD',
      'ALUN-ALUN MURAKATA',
      '#14532d',
      '#fde047',
      '#fef08a',
      '#bbf7d0'
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.55, 0.2), [
      pillarMat,
      pillarMat,
      pillarMat,
      pillarMat,
      signMat,
      signMat
    ]);
    signBoard.position.set(0, 6.05, 0.75);
    group.add(signBoard);

    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 5.5),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide
      })
    );
    curtain.position.set(0, 3.2, 0);
    group.add(curtain);

    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.13, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
    );
    auraRing.position.set(0, 3.25, 0.08);
    group.add(auraRing);

    const sparkGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const sparks: THREE.Mesh[] = [];
    for (let s = 0; s < 8; s++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      sp.position.set(
        (Math.random() - 0.5) * 4.8,
        0.6 + Math.random() * 4.8,
        (Math.random() - 0.5) * 1.1
      );
      sp.userData = { speed: 1.0 + Math.random() * 1.0 };
      group.add(sp);
      sparks.push(sp);
    }

    this.root.add(group);
    this.portalAnimations.push({ emblemPivot, curtain, auraRing, sparks, phase: 0.5 });
    this.portalZones.push({
      id: 'return_hub',
      name: 'HUB WORLD',
      x: px,
      z: pz,
      radius: 5.6,
      interactive: true,
      targetWorld: 'hub',
      interactTitle: 'KEMBALI KE HUB WORLD',
      interactSub: 'Sentuh / Tekan [E] ke Alun-Alun Murakata'
    });
  }

  private buildRangerPostAndNpcArea(): void {
    const hx = -16.5;
    const hz = 11.0;
    const baseY = TerrainMath.getMeratusHeight(hx, hz);

    const group = new THREE.Group();
    group.position.set(hx, baseY, hz);
    group.rotation.y = Math.PI / 2;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.88 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6b88e, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.72, 5.4), woodMat);
    base.position.y = 0.36;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.8, 4.0), wallMat);
    cabin.position.set(0, 2.1, -0.4);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    group.add(cabin);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, 0.14), woodMat);
    door.position.set(-0.9, 1.65, 1.62);
    group.add(door);

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.14), winMat);
    win.position.set(1.0, 2.15, 1.62);
    group.add(win);

    [-2.4, 2.4].forEach((tx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 0.28), woodMat);
      post.position.set(tx, 2.15, 2.3);
      post.castShadow = true;
      group.add(post);
    });

    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 6.4), roofMat);
    roof1.position.set(0, 3.75, 0.15);
    roof1.castShadow = true;
    group.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.8, 4.4), roofMat);
    roof2.position.set(0, 4.42, -0.1);
    roof2.castShadow = true;
    group.add(roof2);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.55), trimMat);
    ridge.position.set(0, 4.95, -0.1);
    group.add(ridge);

    const signTex = this.createSignTexture(
      'POS PENJAGA HUTAN',
      'KAWASAN MERATUS',
      '#14532d',
      '#fde047',
      '#fef08a',
      '#bbf7d0'
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.16), [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      signMat,
      signMat
    ]);
    sign.position.set(0, 3.3, 2.52);
    group.add(sign);

    this.root.add(group);
    this.physics.addBox(hx - 2.9, hx + 2.9, baseY - 0.5, baseY + 5.2, hz - 3.1, hz + 3.1, false);

    const npcX = -11.2;
    const npcZ = 11.0;
    const npcY = TerrainMath.getMeratusHeight(npcX, npcZ);

    const yard = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.6, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 })
    );
    yard.position.set(npcX, npcY + 0.05, npcZ);
    yard.receiveShadow = true;
    this.root.add(yard);

    const npcRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
    );
    npcRing.position.set(npcX, npcY + 0.09, npcZ);
    this.root.add(npcRing);

    this.createWoodSignpost(npcX, npcY, npcZ - 3.6, 'TITIK TEMU', 'PENJAGA HUTAN', '#166534');
  }

  private buildRangerNpc(): void {
    const npcX = -11.2;
    const npcZ = 11.0;
    const baseY = TerrainMath.getMeratusHeight(npcX, npcZ) + 0.16;
    const defaultFacing = Math.PI / 2;

    const npcGroup = new THREE.Group();
    npcGroup.name = 'NpcPenjagaHutan';
    npcGroup.position.set(npcX, baseY, npcZ);
    npcGroup.rotation.y = defaultFacing;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.72 });
    const uniformMat = new THREE.MeshStandardMaterial({ color: 0x2f6f3e, roughness: 0.78 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x5c7c3b, roughness: 0.76 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3f3326, roughness: 0.86 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x784321, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

    const bodyPivot = new THREE.Group();
    npcGroup.add(bodyPivot);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.8, 0.44), uniformMat);
    torso.position.y = 1.06;
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyPivot.add(torso);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.66, 0.47), vestMat);
    vest.position.y = 1.08;
    bodyPivot.add(vest);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.48), bootMat);
    belt.position.y = 0.74;
    bodyPivot.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.06), goldMat);
    buckle.position.set(0, 0.74, 0.24);
    bodyPivot.add(buckle);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.05), goldMat);
    badge.position.set(0.22, 1.24, 0.24);
    bodyPivot.add(badge);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.5, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), skinMat);
    head.position.y = 0.29;
    head.castShadow = true;
    headPivot.add(head);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), darkMat);
    eyeL.position.set(-0.12, 0.32, 0.29);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), darkMat);
    eyeR.position.set(0.12, 0.32, 0.29);
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), darkMat);
    smile.position.set(0, 0.19, 0.29);
    headPivot.add(eyeL, eyeR, smile);

    const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.88), hatMat);
    hatBrim.position.y = 0.57;
    hatBrim.castShadow = true;
    const hatCrown = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.58), hatMat);
    hatCrown.position.y = 0.72;
    hatCrown.castShadow = true;
    const hatStrap = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.07, 0.61), goldMat);
    hatStrap.position.y = 0.63;
    headPivot.add(hatBrim, hatCrown, hatStrap);
    bodyPivot.add(headPivot);

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.54, 1.4, 0);
    const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), uniformMat);
    leftSleeve.position.y = -0.17;
    leftSleeve.castShadow = true;
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.24), skinMat);
    leftHand.position.y = -0.49;
    leftArmPivot.add(leftSleeve, leftHand);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.54, 1.4, 0);
    const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), uniformMat);
    rightSleeve.position.y = -0.17;
    rightSleeve.castShadow = true;
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.24), skinMat);
    rightHand.position.y = -0.49;
    rightArmPivot.add(rightSleeve, rightHand);
    bodyPivot.add(rightArmPivot);

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.2, 0.68, 0);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.54, 0.32), pantsMat);
    leftLeg.position.y = -0.26;
    leftLeg.castShadow = true;
    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.38), bootMat);
    leftBoot.position.set(0, -0.6, 0.03);
    leftLegPivot.add(leftLeg, leftBoot);
    bodyPivot.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.2, 0.68, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.54, 0.32), pantsMat);
    rightLeg.position.y = -0.26;
    rightLeg.castShadow = true;
    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.38), bootMat);
    rightBoot.position.set(0, -0.6, 0.03);
    rightLegPivot.add(rightLeg, rightBoot);
    bodyPivot.add(rightLegPivot);

    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 384;
    tagCanvas.height = 84;
    const tctx = tagCanvas.getContext('2d');
    if (tctx) {
      tctx.fillStyle = 'rgba(15, 39, 34, 0.92)';
      tctx.fillRect(0, 0, 384, 84);
      tctx.strokeStyle = '#fde047';
      tctx.lineWidth = 6;
      tctx.strokeRect(4, 4, 376, 76);
      tctx.fillStyle = '#fef08a';
      tctx.font = 'bold 34px Fredoka, sans-serif';
      tctx.textAlign = 'center';
      tctx.fillText('PENJAGA HUTAN', 192, 54);
    }

    const nameTex = new THREE.CanvasTexture(tagCanvas);
    nameTex.colorSpace = THREE.SRGBColorSpace;
    const nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nameTex, transparent: true })
    );
    nameSprite.scale.set(2.55, 0.56, 1);
    nameSprite.position.set(0, 2.75, 0);
    npcGroup.add(nameSprite);

    const markerDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    markerDiamond.position.set(0, 3.3, 0);
    npcGroup.add(markerDiamond);

    this.root.add(npcGroup);
    const npcCollider = this.physics.addCylinder(npcX, npcZ, 0.58, baseY - 0.5, baseY + 2.3);

    this.rangerNpc = {
      name: 'PENJAGA HUTAN',
      x: npcX,
      z: npcZ,
      homeX: npcX,
      homeZ: npcZ,
      targetX: npcX,
      targetZ: npcZ,
      isMoving: false,
      atAreaA: false,
      interactRadius: 4.4,
      defaultFacing,
      group: npcGroup,
      bodyPivot,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      markerDiamond,
      collider: npcCollider
    };
  }

  public moveRangerNpcToAreaA(): void {
    if (!this.rangerNpc) return;
    // Titik penyambutan bebas tabrakan & bebas tumpang tindih interaksi di gerbang Area A / 6 Petak
    const destX = 13.8;
    const destZ = 3.8;
    if (this.rangerNpc.atAreaA && Math.hypot(this.rangerNpc.x - destX, this.rangerNpc.z - destZ) < 0.2) {
      return;
    }
    this.rangerNpc.targetX = destX;
    this.rangerNpc.targetZ = destZ;
    this.rangerNpc.interactRadius = 3.4;
    this.rangerNpc.defaultFacing = Math.PI * 0.15;
    this.rangerNpc.isMoving = true;
    this.rangerNpc.atAreaA = true;
  }

  private buildPlantingAreaAndNursery(): void {
    const centerX = 19.0;
    const centerZ = 13.0;
    const baseY = TerrainMath.getMeratusHeight(centerX, centerZ);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x784321, roughness: 0.88 });
    const markerMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.65 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    const sproutLeafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72 });
    const thirstyLeafMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.84 });
    const grownTrunkMat = new THREE.MeshStandardMaterial({ color: 0x784321, roughness: 0.88 });
    const grownLeafMainMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
    const grownLeafTopMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.68 });

    const saplingOffsets: [number, number][] = [
      [-0.68, -0.68],
      [0.68, -0.68],
      [-0.68, 0.68],
      [0.68, 0.68]
    ];

    this.createWoodSignpost(
      centerX,
      baseY,
      centerZ - 6.8,
      'AREA PENGHIJAUAN',
      '6 PETAK PENANAMAN',
      '#15803d'
    );

    const cols = [-4.6, 0, 4.6];
    const rows = [-3.0, 3.0];
    let plotIndex = 1;
    this.plantingPlots = [];

    rows.forEach((rz) => {
      cols.forEach((cx) => {
        const px = centerX + cx;
        const pz = centerZ + rz;
        const py = TerrainMath.getMeratusHeight(px, pz);
        const plotId = `plot-0${plotIndex}`;

        const plotGroup = new THREE.Group();
        plotGroup.name = plotId;
        plotGroup.position.set(px, py, pz);

        const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 3.2), frameMat);
        frame.position.y = 0.13;
        frame.receiveShadow = true;
        plotGroup.add(frame);

        const plotSoilMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.96 });
        const soil = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.28, 2.75), plotSoilMat);
        soil.position.y = 0.15;
        soil.receiveShadow = true;
        plotGroup.add(soil);

        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 8), markerMat);
        dot.position.y = 0.31;
        plotGroup.add(dot);

        // Cincin indikator status petak (aktif saat tahap penanaman)
        const statusRingMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.65
        });
        const statusRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.06, 8, 28),
          statusRingMat
        );
        statusRing.rotation.x = Math.PI / 2;
        statusRing.position.y = 0.14;
        statusRing.visible = false;
        plotGroup.add(statusRing);

        // Tahap Visual 1: SUDAH DITANAMI (4 tunas kecil blocky)
        const sproutGroup = new THREE.Group();
        sproutGroup.position.y = 0.29;
        sproutGroup.visible = false;
        saplingOffsets.forEach(([ox, oz]) => {
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), stemMat);
          stem.position.set(ox, 0.17, oz);
          const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.22), sproutLeafMat);
          leafL.position.set(ox - 0.11, 0.34, oz);
          const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.22), sproutLeafMat);
          leafR.position.set(ox + 0.11, 0.38, oz);
          sproutGroup.add(stem, leafL, leafR);
        });
        plotGroup.add(sproutGroup);

        // Tahap Visual 2: PERLU AIR (4 tunas belum berkembang / kering)
        const thirstyGroup = new THREE.Group();
        thirstyGroup.position.y = 0.29;
        thirstyGroup.visible = false;
        saplingOffsets.forEach(([ox, oz]) => {
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.11), stemMat);
          stem.position.set(ox, 0.13, oz);
          stem.rotation.z = 0.18;
          const dryLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.24), thirstyLeafMat);
          dryLeaf.position.set(ox + 0.06, 0.25, oz);
          dryLeaf.rotation.z = -0.2;
          thirstyGroup.add(stem, dryLeaf);
        });
        plotGroup.add(thirstyGroup);

        // Tahap Visual 3: TUMBUH (4 pohon muda blocky hijau rimbun)
        const grownGroup = new THREE.Group();
        grownGroup.position.y = 0.29;
        grownGroup.visible = false;
        saplingOffsets.forEach(([ox, oz], idx) => {
          const hBoost = (idx % 2) * 0.18;
          const trunk = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.85 + hBoost, 0.2),
            grownTrunkMat
          );
          trunk.position.set(ox, (0.85 + hBoost) * 0.5, oz);
          trunk.castShadow = true;

          const canopyLow = new THREE.Mesh(
            new THREE.BoxGeometry(0.86, 0.58, 0.86),
            grownLeafMainMat
          );
          canopyLow.position.set(ox, 1.0 + hBoost, oz);
          canopyLow.castShadow = true;

          const canopyHigh = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.44, 0.56),
            grownLeafTopMat
          );
          canopyHigh.position.set(ox, 1.44 + hBoost, oz);
          canopyHigh.castShadow = true;

          grownGroup.add(trunk, canopyLow, canopyHigh);
        });
        plotGroup.add(grownGroup);

        const tagPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), frameMat);
        tagPost.position.set(-1.35, 0.45, -1.35);
        plotGroup.add(tagPost);

        const numCanvas = document.createElement('canvas');
        numCanvas.width = 128;
        numCanvas.height = 64;
        const nctx = numCanvas.getContext('2d');
        if (nctx) {
          nctx.fillStyle = '#14532d';
          nctx.fillRect(0, 0, 128, 64);
          nctx.strokeStyle = '#fde047';
          nctx.lineWidth = 6;
          nctx.strokeRect(4, 4, 120, 56);
          nctx.fillStyle = '#fef08a';
          nctx.font = 'bold 28px Fredoka, sans-serif';
          nctx.textAlign = 'center';
          nctx.fillText(`PETAK ${plotIndex}`, 64, 42);
        }

        const numTex = new THREE.CanvasTexture(numCanvas);
        numTex.colorSpace = THREE.SRGBColorSpace;
        const numBoard = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.36, 0.08),
          new THREE.MeshBasicMaterial({ map: numTex })
        );
        numBoard.position.set(-1.35, 0.78, -1.35);
        plotGroup.add(numBoard);

        this.root.add(plotGroup);
        this.physics.addBox(px - 1.6, px + 1.6, py - 0.4, py + 0.3, pz - 1.6, pz + 1.6, true);

        this.plantingPlots.push({
          id: plotId,
          index: plotIndex,
          label: `PETAK ${plotIndex}`,
          x: px,
          y: py,
          z: pz,
          interactRadius: 2.55,
          status: 'KOSONG',
          group: plotGroup,
          soilMesh: soil,
          emptyDot: dot,
          statusRing,
          sproutGroup,
          thirstyGroup,
          grownGroup,
          animScale: 1,
          targetScale: 1,
          phase: plotIndex * 0.9
        });

        plotIndex++;
      });
    });

    // Persemaian Bibit (10.5, 20.5)
    const nx = 10.5;
    const nz = 20.5;
    const ny = TerrainMath.getMeratusHeight(nx, nz);

    const nursery = new THREE.Group();
    nursery.position.set(nx, ny, nz);

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const potMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const saplingMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });

    const table = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 2.0), tableMat);
    table.position.y = 0.48;
    table.castShadow = true;
    table.receiveShadow = true;
    nursery.add(table);

    for (let b = 0; b < 8; b++) {
      const bx = -1.55 + (b % 4) * 1.02;
      const bz = b < 4 ? -0.45 : 0.45;
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 6), potMat);
      pot.position.set(bx, 1.08, bz);
      nursery.add(pot);

      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 0.38), saplingMat);
      leaf.position.set(bx, 1.4, bz);
      nursery.add(leaf);
    }

    [
      [-2.0, -0.9],
      [2.0, -0.9],
      [-2.0, 0.9],
      [2.0, 0.9]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 0.2), frameMat);
      post.position.set(px, 1.4, pz);
      nursery.add(post);
    });

    const shade = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 2.7), roofMat);
    shade.position.y = 2.85;
    shade.rotation.x = 0.08;
    shade.castShadow = true;
    nursery.add(shade);

    const nurSignTex = this.createSignTexture(
      'PERSEMAIAN BIBIT',
      'AMBIL BIBIT POHON',
      '#065f46',
      '#4ade80',
      '#fef08a',
      '#d1fae5'
    );
    const nurSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 0.14),
      new THREE.MeshBasicMaterial({ map: nurSignTex })
    );
    nurSign.position.set(0, 2.55, 1.38);
    nursery.add(nurSign);

    this.root.add(nursery);
    this.physics.addBox(nx - 2.2, nx + 2.2, ny - 0.4, ny + 2.9, nz - 1.15, nz + 1.15, false);
  }

  /**
   * PERBAIKAN BUG #1: Dermaga Sumber Air Meratus selalu diletakkan DI ATAS permukaan tanah aktual
   * (dockY >= terrainY + 0.24) beserta tiang penyangga dan tangga landai agar wadah air +3 liter
   * terlihat utuh dan mudah dinaiki.
   */
  private buildWaterSourceArea(): void {
    const sx = -24.5;
    const sz = 1.5;
    const bankY = TerrainMath.getMeratusHeight(sx + 4.8, sz + 3.2);

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.92,
      flatShading: true
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.88 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361b, roughness: 0.92 });
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.78 });

    const dockX = sx + 3.6; // -20.9
    const dockZ = sz + 2.8; // 4.3
    const dockTerrainY = TerrainMath.getMeratusHeight(dockX, dockZ);
    const dockY = Math.max(1.38, dockTerrainY + 0.26);
    this.waterDockTopY = dockY + 0.14;

    const dock = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 3.2), woodMat);
    dock.position.set(dockX, dockY, dockZ);
    dock.castShadow = true;
    dock.receiveShadow = true;
    this.root.add(dock);

    // Tiang penyangga dermaga menancap ke tanah/kolam
    [
      [-1.7, -1.4],
      [1.7, -1.4],
      [-1.7, 1.4],
      [1.7, 1.4]
    ].forEach(([ox, oz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 0.24), darkWoodMat);
      post.position.set(dockX + ox, dockY - 0.85, dockZ + oz);
      this.root.add(post);
    });

    // Tangga landai di sisi darat timur dermaga agar pemain mudah naik
    const stepX = dockX + 2.3;
    const stepTopY = dockY - 0.04;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 2.6), darkWoodMat);
    stepMesh.position.set(stepX, stepTopY - 0.12, dockZ);
    stepMesh.receiveShadow = true;
    this.root.add(stepMesh);

    this.physics.addBox(
      dockX - 1.9,
      dockX + 1.9,
      -0.5,
      this.waterDockTopY,
      dockZ - 1.6,
      dockZ + 1.6,
      true
    );
    this.physics.addBox(
      stepX - 0.5,
      stepX + 0.5,
      -0.5,
      stepTopY,
      dockZ - 1.3,
      dockZ + 1.3,
      true
    );

    const springRock = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.0), rockMat);
    springRock.position.set(sx - 2.6, 1.2, sz - 1.8);
    springRock.castShadow = true;
    this.root.add(springRock);
    this.physics.addBox(sx - 4.2, sx - 1.0, -0.5, 2.6, sz - 3.3, sz - 0.3, false);

    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 6), bambooMat);
    spout.position.set(sx - 0.8, 1.75, sz - 0.6);
    spout.rotation.z = -1.15;
    spout.rotation.y = -0.6;
    this.root.add(spout);

    const dropGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x99f6e4 });
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(dropGeo, dropMat);
      d.userData = { originX: sx + 0.15, originZ: sz + 0.05, phase: i * 0.125 };
      this.root.add(d);
      this.springDrops.push(d);
    }

    this.createWoodSignpost(dockX + 2.8, bankY, dockZ + 1.8, 'SUMBER AIR', 'MATA AIR MERATUS', '#0e7490');
  }

  private buildDecisionArea(): void {
    const dx = 0;
    const dz = -21.0;
    const baseY = TerrainMath.getMeratusHeight(dx, dz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const logMat = new THREE.MeshStandardMaterial({ color: 0x784321, roughness: 0.9 });

    const circlePad = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.38, 12), stoneMat);
    circlePad.position.set(dx, baseY + 0.16, dz);
    circlePad.receiveShadow = true;
    this.root.add(circlePad);
    this.physics.addBox(dx - 6.2, dx + 6.2, baseY - 0.5, baseY + 0.35, dz - 6.2, dz + 6.2, true);

    const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.08, 8), accentMat);
    innerRing.position.set(dx, baseY + 0.38, dz);
    this.root.add(innerRing);

    const boardZ = dz - 5.2;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.42), logMat);
    postL.position.set(dx - 2.3, baseY + 2.2, boardZ);
    postL.castShadow = true;
    this.root.add(postL);
    this.physics.addCylinder(dx - 2.3, boardZ, 0.36, baseY, baseY + 4.4);

    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.42), logMat);
    postR.position.set(dx + 2.3, baseY + 2.2, boardZ);
    postR.castShadow = true;
    this.root.add(postR);
    this.physics.addCylinder(dx + 2.3, boardZ, 0.36, baseY, baseY + 4.4);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.45, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x15803d })
    );
    roof.position.set(dx, baseY + 4.35, boardZ);
    this.root.add(roof);

    const decTex = this.createSignTexture(
      'AREA KEPUTUSAN RIMBA',
      'LESTARIKAN HUTAN MERATUS',
      '#064e3b',
      '#facc15',
      '#fef08a',
      '#a7f3d0'
    );
    const decMat = new THREE.MeshBasicMaterial({ map: decTex });
    const decBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.45, 0.18), [
      logMat,
      logMat,
      logMat,
      logMat,
      decMat,
      decMat
    ]);
    decBoard.position.set(dx, baseY + 3.1, boardZ);
    this.root.add(decBoard);

    [-4.8, 4.8].forEach((ox) => {
      const logBench = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.8, 8), logMat);
      logBench.rotation.x = Math.PI / 2;
      logBench.position.set(dx + ox, baseY + 0.55, dz);
      logBench.castShadow = true;
      this.root.add(logBench);
      this.physics.addBox(
        dx + ox - 0.45,
        dx + ox + 0.45,
        baseY,
        baseY + 0.95,
        dz - 1.4,
        dz + 1.4,
        true
      );
    });

    [-3.4, 3.4].forEach((lx) => {
      const lampPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.9, 0.24), logMat);
      lampPost.position.set(dx + lx, baseY + 1.55, dz + 5.6);
      this.root.add(lampPost);
      const lampGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.48, 0.44),
        new THREE.MeshStandardMaterial({
          color: 0xfef9c3,
          emissive: 0xfbbf24,
          emissiveIntensity: 0.9
        })
      );
      lampGlow.position.set(dx + lx, baseY + 3.05, dz + 5.6);
      this.root.add(lampGlow);
      this.physics.addCylinder(dx + lx, dz + 5.6, 0.24, baseY, baseY + 3.3);
    });

    const hx = -25.0;
    const hz = -23.0;
    const hy = TerrainMath.getMeratusHeight(hx, hz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 4.8), logMat);
    deck.position.set(hx, hy + 0.2, hz);
    deck.receiveShadow = true;
    this.root.add(deck);
    this.physics.addBox(hx - 2.4, hx + 2.4, hy - 0.5, hy + 0.42, hz - 2.4, hz + 2.4, true);

    const cairn = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), goldMat);
    cairn.position.set(hx, hy + 1.3, hz);
    this.root.add(cairn);
  }

  /**
   * PERBAIKAN BUG #3: Area A (Lembah Hijau) digeser ke (8.2, 6.2) agar memiliki jarak aman
   * 7.27 unit dari Petak 1 (14.4, 10.0) dan bebas dari tumpang tindih visual.
   */
  private buildThreePlantingLocations(): void {
    // 1. AREA A — LEMBAH HIJAU (8.2, 6.2)
    const ax = 8.2;
    const az = 6.2;
    const ay = TerrainMath.getMeratusHeight(ax, az);
    const groupA = new THREE.Group();
    groupA.position.set(ax, ay, az);

    const fertilePad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.6, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0x3f7d34, roughness: 0.9 })
    );
    fertilePad.position.y = 0.08;
    fertilePad.receiveShadow = true;
    groupA.add(fertilePad);

    const streamStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.12, 5.2),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.3,
        roughness: 0.2
      })
    );
    streamStrip.position.set(-2.3, 0.1, -1.8);
    groupA.add(streamStrip);

    const lushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
    const flowerMatA = new THREE.MeshStandardMaterial({ color: 0xfef08a });
    [
      [-1.6, 1.8],
      [1.9, 1.5],
      [2.1, -1.4],
      [-1.2, -2.1]
    ].forEach(([sx, sz]) => {
      const shrub = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.95), lushMat);
      shrub.position.set(sx, 0.38, sz);
      shrub.castShadow = true;
      groupA.add(shrub);

      const bloom = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), flowerMatA);
      bloom.position.set(sx, 0.75, sz);
      groupA.add(bloom);
    });
    this.root.add(groupA);

    const boardA = this.createLocationInfoBoard(
      'A',
      'LEMBAH HIJAU',
      'Tanah subur, datar, dan dekat air.',
      'Mendukung kegiatan penanaman.',
      ax + 1.4,
      az - 1.2,
      '#14532d',
      0x4ade80
    );

    // 2. AREA B — LERENG MERATUS (23.5, -15.5)
    const bx = 23.5;
    const bz = -15.5;
    const by = TerrainMath.getMeratusHeight(bx, bz);
    const groupB = new THREE.Group();
    groupB.position.set(bx, by, bz);

    const slopeSoilMat = new THREE.MeshStandardMaterial({ color: 0x9a6b42, roughness: 0.94 });
    const runoffMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.85
    });
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });

    for (let step = 0; step < 3; step++) {
      const terrace = new THREE.Mesh(
        new THREE.BoxGeometry(4.6 - step * 0.4, 0.55, 1.6),
        slopeSoilMat
      );
      terrace.position.set(0, 0.25 + step * 0.48, 1.2 - step * 1.4);
      terrace.rotation.x = 0.26;
      terrace.castShadow = true;
      terrace.receiveShadow = true;
      groupB.add(terrace);
    }
    [-1.1, 1.1].forEach((rx) => {
      const streak = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 4.6), runoffMat);
      streak.position.set(rx, 0.85, -0.2);
      streak.rotation.x = 0.34;
      groupB.add(streak);
    });
    for (let g = 0; g < 6; g++) {
      const pebble = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.42), gravelMat);
      pebble.position.set(-1.8 + g * 0.72, 0.18, 2.3 + (g % 2) * 0.35);
      groupB.add(pebble);
    }
    this.root.add(groupB);

    const boardB = this.createLocationInfoBoard(
      'B',
      'LERENG MERATUS',
      'Lereng curam dan berisiko erosi.',
      'Memerlukan pengelolaan khusus untuk menjaga kestabilan tanah.',
      bx - 2.3,
      bz + 2.5,
      '#78350f',
      0xfb923c
    );

    // 3. AREA C — TANAH BERBATU (-21.5, 22.5)
    const cx = -21.5;
    const cz = 22.5;
    const cy = TerrainMath.getMeratusHeight(cx, cz);
    const groupC = new THREE.Group();
    groupC.position.set(cx, cy, cz);

    const dryEarthMat = new THREE.MeshStandardMaterial({ color: 0xa89f91, roughness: 0.98 });
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.95,
      flatShading: true
    });
    const dryTwigMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.95 });

    const dryPad = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.7, 0.14, 10), dryEarthMat);
    dryPad.position.y = 0.07;
    dryPad.receiveShadow = true;
    groupC.add(dryPad);

    const rocksC = [
      { x: -1.6, z: -1.2, w: 1.35, h: 0.95, d: 1.2 },
      { x: 1.5, z: -1.5, w: 1.5, h: 1.1, d: 1.35 },
      { x: -1.8, z: 1.4, w: 1.15, h: 0.8, d: 1.05 },
      { x: 0.4, z: -2.1, w: 0.95, h: 0.7, d: 0.9 },
      { x: 1.9, z: 1.1, w: 1.05, h: 0.75, d: 1.0 }
    ];
    rocksC.forEach((rk) => {
      const rock = new THREE.Mesh(new THREE.BoxGeometry(rk.w, rk.h, rk.d), boulderMat);
      rock.position.set(rk.x, rk.h * 0.45, rk.z);
      rock.castShadow = true;
      rock.receiveShadow = true;
      groupC.add(rock);
      this.physics.addBox(
        cx + rk.x - rk.w * 0.45,
        cx + rk.x + rk.w * 0.45,
        cy,
        cy + rk.h * 0.85,
        cz + rk.z - rk.d * 0.45,
        cz + rk.z + rk.d * 0.45,
        false
      );
    });

    [
      [-0.3, 0.4],
      [0.9, -0.3]
    ].forEach(([tx, tz]) => {
      const twig = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), dryTwigMat);
      twig.position.set(tx, 0.4, tz);
      twig.rotation.z = 0.28;
      groupC.add(twig);
    });
    this.root.add(groupC);

    const boardC = this.createLocationInfoBoard(
      'C',
      'TANAH BERBATU',
      'Tanah berbatu dan relatif kering.',
      'Membutuhkan persiapan tanah dan pengelolaan air terlebih dahulu.',
      cx + 1.8,
      cz - 2.3,
      '#334155',
      0x94a3b8
    );

    this.plantingLocationBoards = [boardA, boardB, boardC];
  }

  private createLocationInfoBoard(
    areaId: AreaKey,
    name: string,
    info: string,
    potential: string,
    x: number,
    z: number,
    bgHex: string,
    ringColorHex: number
  ): LocationBoard {
    const baseY = TerrainMath.getMeratusHeight(x, z);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.88 });

    const group = new THREE.Group();
    group.position.set(x, baseY, z);

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.2), woodMat);
    postL.position.set(-1.05, 1.15, 0);
    postL.castShadow = true;
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.2), woodMat);
    postR.position.set(1.05, 1.15, 0);
    postR.castShadow = true;
    group.add(postL, postR);

    const tex = this.createSignTexture(
      `AREA ${areaId}`,
      name,
      bgHex,
      '#fde047',
      '#fef08a',
      '#e2e8f0'
    );
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.92, 0.15), [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      faceMat,
      faceMat
    ]);
    board.position.set(0, 1.95, 0);
    board.castShadow = true;
    group.add(board);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: ringColorHex,
      transparent: true,
      opacity: 0.78
    });
    const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.1, 8, 24), beaconMat);
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.set(0, 0.14, 0);
    group.add(beaconRing);

    this.root.add(group);
    this.physics.addBox(x - 1.25, x + 1.25, baseY, baseY + 2.5, z - 0.25, z + 0.25, false);

    return {
      id: areaId,
      name,
      info,
      potential,
      x,
      z,
      interactRadius: 4.3,
      beaconRing
    };
  }

  private buildCollectibleResources(): void {
    const seedLocations = [
      { id: 'seed_1', label: 'Paket Bibit #1 (Pos Penjaga)', x: -6.8, z: 13.5 },
      { id: 'seed_2', label: 'Paket Bibit #2 (Jalan Setapak)', x: 3.2, z: 19.5 },
      { id: 'seed_3', label: 'Paket Bibit #3 (Pepohonan Hutan)', x: -8.5, z: 5.2 },
      { id: 'seed_4', label: 'Paket Bibit #4 (Dekat Jembatan)', x: 3.8, z: -7.8 },
      { id: 'seed_5', label: 'Paket Bibit #5 (Area Terbuka)', x: -7.8, z: -19.5 },
      { id: 'seed_6', label: 'Paket Bibit #6 (Jalur Lembah Hijau)', x: 6.2, z: 13.0 }
    ];

    this.seedPackets = seedLocations.map((loc, idx) =>
      this.createSeedPacketItem(loc.id, loc.label, loc.x, loc.z, idx)
    );

    // Wadah tambahan 3 liter air duduk tepat di atas permukaan dek Dermaga Sumber Air
    this.waterContainer = this.createWaterContainerItem(-20.9, 4.3, this.waterDockTopY + 0.02);
    this.syncCollectiblesVisibility(false, {}, false);
  }

  private createSeedPacketItem(
    id: string,
    label: string,
    x: number,
    z: number,
    index: number
  ): CollectibleItem {
    const baseY = TerrainMath.getMeratusHeight(x, z);
    const group = new THREE.Group();
    group.name = `Collectible_${id}`;
    group.position.set(x, baseY, z);

    const crateMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x16a34a,
      emissiveIntensity: 0.28,
      roughness: 0.65
    });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.07, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.82 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    const itemPivot = new THREE.Group();
    itemPivot.position.y = 0.45;

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.86), crateMat);
    crate.castShadow = true;
    itemPivot.add(crate);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), trimMat);
    band.position.y = 0.12;
    itemPivot.add(band);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.74), soilMat);
    soil.position.y = 0.24;
    itemPivot.add(soil);

    [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18]
    ].forEach(([sx, sz]) => {
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), stemMat);
      stem.position.set(sx, 0.42, sz);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), leafMat);
      crown.position.set(sx, 0.62, sz);
      itemPivot.add(stem, crown);
    });

    group.add(itemPivot);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, 248, 56);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 28px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BIBIT +4', 128, 42);
    }

    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTex, transparent: true })
    );
    sprite.scale.set(1.45, 0.36, 1);
    sprite.position.set(0, 1.55, 0);
    group.add(sprite);

    this.root.add(group);

    return {
      id,
      type: 'seed',
      label,
      amount: 4,
      x,
      z,
      baseY,
      interactRadius: 3.4,
      phase: index * 1.05,
      collected: false,
      group,
      itemPivot,
      ring
    };
  }

  private createWaterContainerItem(x: number, z: number, surfaceY: number): CollectibleItem {
    const group = new THREE.Group();
    group.name = 'Collectible_water_3L';
    group.position.set(x, surfaceY, z);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.32,
      roughness: 0.35
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.55,
      roughness: 0.2
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);

    const itemPivot = new THREE.Group();
    itemPivot.position.y = 0.52;

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.58), bodyMat);
    tank.castShadow = true;
    itemPivot.add(tank);

    const windowCore = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.62), coreMat);
    itemPivot.add(windowCore);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.18), capMat);
    handle.position.set(-0.14, 0.48, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 8), capMat);
    cap.position.set(0.2, 0.48, 0);
    itemPivot.add(handle, cap);

    group.add(itemPivot);

    const canvas = document.createElement('canvas');
    canvas.width = 288;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(12, 74, 110, 0.94)';
      ctx.fillRect(0, 0, 288, 64);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, 280, 56);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 26px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AIR +3 LITER', 144, 42);
    }

    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTex, transparent: true })
    );
    sprite.scale.set(1.65, 0.37, 1);
    sprite.position.set(0, 1.65, 0);
    group.add(sprite);

    this.root.add(group);

    return {
      id: 'water_3L',
      type: 'water',
      label: 'Wadah Air Tambahan (+3 Liter)',
      amount: 3,
      x,
      z,
      baseY: surfaceY,
      interactRadius: 3.6,
      phase: 0.4,
      collected: false,
      group,
      itemPivot,
      ring
    };
  }

  public syncCollectiblesVisibility(
    isUnlocked: boolean,
    collectedSeedIds: Record<string, boolean> = {},
    extraWaterCollected = false
  ): void {
    for (let i = 0; i < this.seedPackets.length; i++) {
      const sp = this.seedPackets[i];
      if (collectedSeedIds[sp.id]) {
        sp.collected = true;
      }
      sp.group.visible = isUnlocked && !sp.collected;
    }
    if (this.waterContainer) {
      if (extraWaterCollected) {
        this.waterContainer.collected = true;
      }
      this.waterContainer.group.visible = isUnlocked && !this.waterContainer.collected;
    }
  }

  public triggerCollectiblePickupAnim(itemObj: CollectibleItem): void {
    itemObj.group.visible = true;
    this.pickupAnimations.push({
      group: itemObj.group,
      startY: itemObj.baseY,
      elapsed: 0,
      duration: 0.32
    });
  }

  /* =================================================================
     BUILD 0.4G-1: LIMA OBJEK SAMPAH SUNGAI MERATUS (BLOCKY RINGAN)
     ================================================================= */
  private buildRiverTrashItems(): void {
    const specs: Array<{
      id: string;
      name: string;
      kind: RiverTrashKind;
      category: TrashCategory;
      description: string;
      x: number;
      side: 1 | -1;
      offset: number;
    }> = [
      {
        id: 'trash-01',
        name: 'Botol Plastik Biru',
        kind: 'bottle',
        category: 'Plastik',
        description: 'Botol minuman plastik bekas yang terdampar di tepi selatan Sungai Meratus.',
        x: -12.0,
        side: 1,
        offset: 1.75
      },
      {
        id: 'trash-02',
        name: 'Botol Plastik Bening',
        kind: 'bottle',
        category: 'Plastik',
        description: 'Botol air kemasan plastik yang tertinggal dekat jembatan Sungai Meratus.',
        x: -5.5,
        side: 1,
        offset: 1.8
      },
      {
        id: 'trash-03',
        name: 'Kantong Plastik',
        kind: 'plastic_other',
        category: 'Plastik',
        description: 'Kantong belanja plastik ringan yang tersangkut di tepian utara sungai.',
        x: 7.2,
        side: -1,
        offset: 1.8
      },
      {
        id: 'trash-04',
        name: 'Kemasan Plastik',
        kind: 'plastic_other',
        category: 'Plastik',
        description: 'Bungkus makanan berbahan plastik di pinggir aliran Sungai Meratus.',
        x: 13.5,
        side: -1,
        offset: 1.8
      },
      {
        id: 'trash-05',
        name: 'Sampah Kertas',
        kind: 'paper',
        category: 'Kertas',
        description: 'Gulungan kertas bekas yang basah di tepi barat laut Sungai Meratus.',
        x: -10.5,
        side: -1,
        offset: 1.8
      }
    ];

    this.riverTrashItems = specs.map((spec, idx) => {
      const riverCenterZ = TerrainMath.getMeratusRiverCenterZ(spec.x);
      const riverHalfW = TerrainMath.getMeratusRiverHalfWidth(spec.x);
      const z = riverCenterZ + spec.side * (riverHalfW + spec.offset);
      return this.createRiverTrashItem(spec, z, idx);
    });
  }

  private createRiverTrashItem(
    spec: {
      id: string;
      name: string;
      kind: RiverTrashKind;
      category: TrashCategory;
      description: string;
      x: number;
    },
    z: number,
    index: number
  ): RiverTrashItem {
    const baseY = TerrainMath.getMeratusHeight(spec.x, z);
    const group = new THREE.Group();
    group.name = `RiverTrash_${spec.id}`;
    group.position.set(spec.x, baseY, z);

    const ringColor = spec.category === 'Kertas' ? 0xfde047 : 0x38bdf8;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.055, 8, 20),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.07;
    group.add(ring);

    const itemPivot = new THREE.Group();
    itemPivot.position.y = 0.24;

    if (spec.kind === 'bottle') {
      const bottleColor = spec.id === 'trash-01' ? 0x38bdf8 : 0xbae6fd;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: bottleColor,
        roughness: 0.28,
        metalness: 0.08
      });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
      const labelMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.7 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.24), bodyMat);
      body.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.26), labelMat);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), bodyMat);
      neck.position.y = 0.27;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), capMat);
      cap.position.y = 0.36;
      itemPivot.add(body, band, neck, cap);
      itemPivot.rotation.z = 0.35;
    } else if (spec.kind === 'plastic_other') {
      const mainColor = spec.id === 'trash-03' ? 0xf472b6 : 0xfb923c;
      const wrapMat = new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.5 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.38), wrapMat);
      pouch.castShadow = true;
      const crinkle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), wrapMat);
      crinkle.position.set(0.06, 0.12, -0.03);
      crinkle.rotation.y = 0.45;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.12), stripeMat);
      stripe.position.y = 0.06;
      itemPivot.add(pouch, crinkle, stripe);
    } else {
      const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
      const inkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });

      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.36), paperMat);
      sheet.castShadow = true;
      const fold = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.26), paperMat);
      fold.position.set(-0.04, 0.1, 0.02);
      fold.rotation.set(0.18, 0.5, -0.14);
      const ink = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.06), inkMat);
      ink.position.set(0.04, 0.01, -0.06);
      itemPivot.add(sheet, fold, ink);
    }

    group.add(itemPivot);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 58;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(0, 0, 256, 58);
      ctx.strokeStyle = spec.category === 'Kertas' ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 250, 52);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(spec.name.toUpperCase(), 128, 36);
    }

    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTex, transparent: true })
    );
    sprite.scale.set(1.38, 0.31, 1);
    sprite.position.set(0, 1.05, 0);
    group.add(sprite);

    this.root.add(group);

    return {
      id: spec.id,
      name: spec.name,
      kind: spec.kind,
      category: spec.category,
      description: spec.description,
      x: spec.x,
      z,
      baseY,
      interactRadius: 2.9,
      phase: index * 1.15,
      collected: false,
      group,
      itemPivot,
      ring
    };
  }

  public syncRiverTrashVisibility(collectedIds: Record<string, boolean>): void {
    for (let i = 0; i < this.riverTrashItems.length; i++) {
      const tr = this.riverTrashItems[i];
      const isCollected = !!collectedIds[tr.id];
      tr.collected = isCollected;
      tr.group.visible = !isCollected;
      tr.ring.visible = !isCollected;
      if (!isCollected) {
        tr.group.position.set(tr.x, tr.baseY, tr.z);
        tr.group.scale.setScalar(1);
      }
    }
  }

  public triggerTrashPickupAnim(itemObj: RiverTrashItem): void {
    if (!itemObj || !itemObj.group) return;
    itemObj.ring.visible = false;
    this.pickupAnimations.push({
      group: itemObj.group,
      startY: itemObj.group.position.y,
      elapsed: 0,
      duration: 0.36
    });
  }

  /* =================================================================
     BUILD 0.4G-3: KAWASAN HABITAT HUTAN TERGANGGU (MERATUS ADVENTURE)
     ================================================================= */
  private createHabitatSignTexture(
    line1: string,
    line2: string,
    bgColor: string,
    borderColor: string,
    accentColor: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, 512, 200);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 184);
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 34px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(line1, 256, 78);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 24px Fredoka, sans-serif';
      ctx.fillText(line2, 256, 134);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildDegradedHabitatArea(): void {
    const hx = -15.0;
    const hz = -14.0;
    const hy = TerrainMath.getMeratusHeight(hx, hz);

    const group = new THREE.Group();
    group.name = 'MeratusDegradedHabitatZone';
    group.position.set(hx, hy, hz);

    // Tanah terbuka / gundul mudah terkikis
    const exposedSoilMat = new THREE.MeshStandardMaterial({ color: 0x9a6b43, roughness: 0.96 });
    const dryPatchMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.97 });
    const stumpBarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.94 });
    const stumpCutMat = new THREE.MeshStandardMaterial({ color: 0xd6b084, roughness: 0.88 });
    const dryLogMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.93 });
    const nestMat = new THREE.MeshStandardMaterial({ color: 0x855a32, roughness: 0.92 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });

    const clearingBase = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.2, 7.2), exposedSoilMat);
    clearingBase.position.y = -0.02;
    clearingBase.receiveShadow = true;
    group.add(clearingBase);

    const patch1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.8), dryPatchMat);
    patch1.position.set(-1.4, 0.08, 1.1);
    patch1.receiveShadow = true;
    const patch2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 2.4), dryPatchMat);
    patch2.position.set(1.8, 0.08, -1.2);
    patch2.receiveShadow = true;
    group.add(patch1, patch2);

    // Visual kondisi terganggu (aktif sebelum G-3 selesai)
    const degradedGroup = new THREE.Group();
    degradedGroup.name = 'HabitatDegradedVisual';

    const stumpCoords: Array<[number, number, number]> = [
      [-2.3, -1.8, 0.58],
      [2.2, -1.9, 0.5],
      [-2.4, 1.9, 0.62],
      [2.1, 1.6, 0.48]
    ];
    stumpCoords.forEach(([sx, sz, sh]) => {
      const stump = new THREE.Mesh(new THREE.BoxGeometry(0.62, sh, 0.62), stumpBarkMat);
      stump.position.set(sx, sh * 0.5 + 0.06, sz);
      stump.castShadow = true;
      stump.receiveShadow = true;
      const cutTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), stumpCutMat);
      cutTop.position.set(sx, sh + 0.08, sz);
      degradedGroup.add(stump, cutTop);
    });

    // Batang kayu rebah & ranting kering
    const log1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.36), dryLogMat);
    log1.position.set(-0.6, 0.24, -1.5);
    log1.rotation.y = 0.42;
    log1.castShadow = true;

    const log2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 0.3), dryLogMat);
    log2.position.set(1.2, 0.2, 1.8);
    log2.rotation.y = -0.68;
    log2.castShadow = true;
    degradedGroup.add(log1, log2);

    // Indikasi sarang satwa kecil yang terganggu (kosong di atas tunggul)
    const nestBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), nestMat);
    nestBase.position.set(-2.3, 0.72, -1.8);
    const nestRim1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.1), nestMat);
    nestRim1.position.set(-2.3, 0.82, -2.02);
    const nestRim2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.1), nestMat);
    nestRim2.position.set(-2.3, 0.82, -1.58);
    const looseRock = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.46), rockMat);
    looseRock.position.set(-0.3, 0.2, 1.4);
    looseRock.rotation.y = 0.3;
    degradedGroup.add(nestBase, nestRim1, nestRim2, looseRock);

    group.add(degradedGroup);

    // Visual kondisi habitat pulih (pre-built, visible = false sampai G-3 selesai)
    const restoredGroup = new THREE.Group();
    restoredGroup.name = 'HabitatRestoredVisual';
    restoredGroup.visible = false;

    const freshGrassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 });
    const youngTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.9 });
    const leafDarkMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.82,
      flatShading: true
    });
    const leafLightMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.78,
      flatShading: true
    });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
    const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.65 });
    const birdBeakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });

    const grassCover = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 6.6), freshGrassMat);
    grassCover.position.y = 0.08;
    grassCover.receiveShadow = true;
    restoredGroup.add(grassCover);

    const restoredTreeCoords: Array<[number, number, number]> = [
      [-2.3, -1.8, 1.45],
      [2.2, -1.9, 1.65],
      [-2.4, 1.9, 1.55],
      [2.1, 1.6, 1.35]
    ];
    restoredTreeCoords.forEach(([tx, tz, th], idx) => {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.32, th, 0.32), youngTrunkMat);
      trunk.position.set(tx, th * 0.5 + 0.12, tz);
      trunk.castShadow = true;

      const canopy1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.88, 1.45),
        idx % 2 === 0 ? leafDarkMat : leafLightMat
      );
      canopy1.position.set(tx, th + 0.42, tz);
      canopy1.castShadow = true;

      const canopy2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.66, 0.95), leafLightMat);
      canopy2.position.set(tx, th + 1.05, tz);
      canopy2.castShadow = true;

      const bush = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.75), leafDarkMat);
      bush.position.set(tx + (tx < 0 ? 0.85 : -0.85), 0.3, tz + (tz < 0 ? 0.6 : -0.6));
      const bloom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), flowerMat);
      bloom.position.set(bush.position.x, 0.56, bush.position.z);

      restoredGroup.add(trunk, canopy1, canopy2, bush, bloom);
    });

    // Satwa kecil kembali ke dahan saat habitat pulih
    const birdBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.32), birdBodyMat);
    birdBody.position.set(-2.3, 2.95, -1.8);
    const birdBeak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.14), birdBeakMat);
    birdBeak.position.set(-2.3, 2.95, -1.6);
    restoredGroup.add(birdBody, birdBeak);

    group.add(restoredGroup);

    // Papan penanda kawasan habitat
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.92 });
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.24), postMat);
    signPost.position.set(0, 1.15, -2.55);
    signPost.castShadow = true;
    group.add(signPost);

    const degradedSignTex = this.createHabitatSignTexture(
      'KAWASAN TERGANGGU',
      'TEKAN INTERACT: PULIHKAN HABITAT',
      '#431407',
      '#fb923c',
      '#fdba74'
    );
    const restoredSignTex = this.createHabitatSignTexture(
      'HABITAT MERATUS PULIH',
      'VEGETASI & SATWA TERJAGA',
      '#064e3b',
      '#4ade80',
      '#86efac'
    );

    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.05, 0.16),
      new THREE.MeshBasicMaterial({ map: degradedSignTex })
    );
    signMesh.position.set(0, 2.35, -2.55);
    group.add(signMesh);

    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.09, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 })
    );
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.set(0, 0.18, 0);
    group.add(beaconRing);

    this.root.add(group);
    // Collider ringan hanya untuk tiang papan agar pemain bebas berjalan di area
    this.physics.addCylinder(hx, hz - 2.55, 0.35, hy, hy + 2.6);

    this.degradedHabitatZone = {
      id: 'habitat-meratus-01',
      x: hx,
      z: hz,
      baseY: hy,
      interactRadius: 4.6,
      restored: false,
      group,
      degradedGroup,
      restoredGroup,
      beaconRing,
      signMesh,
      degradedSignTex,
      restoredSignTex
    };
  }

  public syncHabitatVisual(restored: boolean): void {
    const hz = this.degradedHabitatZone;
    if (!hz) return;
    hz.restored = restored;
    hz.degradedGroup.visible = !restored;
    hz.restoredGroup.visible = restored;
    hz.beaconRing.material.color.setHex(restored ? 0x4ade80 : 0xf97316);
    hz.beaconRing.material.opacity = restored ? 0.45 : 0.8;
    hz.signMesh.material.map = restored ? hz.restoredSignTex : hz.degradedSignTex;
    hz.signMesh.material.needsUpdate = true;
  }

  private createWoodSignpost(
    x: number,
    baseY: number,
    z: number,
    line1: string,
    line2: string,
    bgHex: string
  ): void {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.88 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.24), woodMat);
    post.position.set(x, baseY + 1.15, z);
    post.castShadow = true;
    this.root.add(post);

    const tex = this.createSignTexture(line1, line2, bgHex, '#fde047', '#fef9c3', '#d1fae5');
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.82, 0.14), [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      faceMat,
      faceMat
    ]);
    board.position.set(x, baseY + 2.05, z);
    this.root.add(board);

    this.physics.addCylinder(x, z, 0.25, baseY, baseY + 2.5);
  }

  private buildBridgesAndRiverCrossing(): void {
    const mainZ = TerrainMath.getMeratusRiverCenterZ(0);
    this.createWoodenBridge(0, mainZ, 12.6, 4.4, 2.02, 'NS');

    const eastZ = TerrainMath.getMeratusRiverCenterZ(20);
    this.createWoodenBridge(20, eastZ, 11.4, 3.6, 1.98, 'NS');

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.9,
      flatShading: true
    });
    const darkRockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.92,
      flatShading: true
    });

    const stepX = -12.0;
    const rZ = TerrainMath.getMeratusRiverCenterZ(stepX);
    [-2.6, -0.9, 0.9, 2.6].forEach((oz, i) => {
      const sx = stepX + (i % 2 === 0 ? 0.35 : -0.35);
      const sz = rZ + oz;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.92, 0.9, 7), rockMat);
      stone.position.set(sx, GAME_CONFIG.waterLevel - 0.15, sz);
      stone.receiveShadow = true;
      this.root.add(stone);
      this.physics.addBox(
        sx - 0.78,
        sx + 0.78,
        -0.6,
        GAME_CONFIG.waterLevel + 0.3,
        sz - 0.78,
        sz + 0.78,
        true
      );
    });

    const riverRockXs = [-32, -17, -7, 8, 14, 28, 33];
    riverRockXs.forEach((rx, idx) => {
      const side = idx % 2 === 0 ? -4.8 : 4.8;
      const rz = TerrainMath.getMeratusRiverCenterZ(rx) + side;
      const ry = TerrainMath.getMeratusHeight(rx, rz);
      const rw = 1.6 + (idx % 3) * 0.55;
      const rh = 1.0 + (idx % 2) * 0.6;
      const rd = 1.5 + (idx % 2) * 0.5;
      const rock = new THREE.Mesh(
        new THREE.BoxGeometry(rw, rh, rd),
        idx % 2 === 0 ? rockMat : darkRockMat
      );
      rock.position.set(rx, ry + rh * 0.4, rz);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.root.add(rock);
      this.physics.addBox(
        rx - rw / 2,
        rx + rw / 2,
        ry - 0.4,
        ry + rh * 0.9,
        rz - rd / 2,
        rz + rd / 2,
        true
      );
    });
  }

  private createWoodenBridge(
    cx: number,
    cz: number,
    length: number,
    width: number,
    deckY: number,
    orientation: 'EW' | 'NS'
  ): void {
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x9a5b2f, roughness: 0.85 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x61381b, roughness: 0.9 });
    const isEW = orientation === 'EW';

    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    if (!isEW) group.rotation.y = Math.PI / 2;

    const plankCount = Math.floor(length * 1.25);
    const plankW = length / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const px = -length / 2 + plankW * (i + 0.5);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(plankW - 0.08, 0.24, width), plankMat);
      plank.position.set(px, deckY - 0.12, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }

    [-length / 2 - 0.65, length / 2 + 0.65].forEach((rx) => {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, width), darkWoodMat);
      ramp.position.set(rx, deckY - 0.26, 0);
      ramp.receiveShadow = true;
      group.add(ramp);
    });

    const halfL = length / 2 - 0.5;
    const postSteps = [-halfL, -halfL * 0.35, halfL * 0.35, halfL];
    [-width / 2 + 0.16, width / 2 - 0.16].forEach((zOff) => {
      postSteps.forEach((xOff) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), darkWoodMat);
        post.position.set(xOff, deckY - 0.55, zOff);
        post.castShadow = true;
        group.add(post);
      });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.2, 0.22), darkWoodMat);
      rail.position.set(0, deckY + 0.96, zOff);
      rail.castShadow = true;
      group.add(rail);
    });

    this.root.add(group);

    if (isEW) {
      this.physics.addBox(
        cx - length / 2 - 1.3,
        cx + length / 2 + 1.3,
        deckY - 0.6,
        deckY - 0.14,
        cz - width / 2,
        cz + width / 2,
        true
      );
      this.physics.addBox(
        cx - length / 2,
        cx + length / 2,
        deckY - 0.5,
        deckY,
        cz - width / 2,
        cz + width / 2,
        true
      );
      [-width / 2 + 0.16, width / 2 - 0.16].forEach((zOff) => {
        this.physics.addBox(
          cx - length / 2,
          cx + length / 2,
          deckY,
          deckY + 1.25,
          cz + zOff - 0.16,
          cz + zOff + 0.16,
          false
        );
      });
    } else {
      this.physics.addBox(
        cx - width / 2,
        cx + width / 2,
        deckY - 0.6,
        deckY - 0.14,
        cz - length / 2 - 1.3,
        cz + length / 2 + 1.3,
        true
      );
      this.physics.addBox(
        cx - width / 2,
        cx + width / 2,
        deckY - 0.5,
        deckY,
        cz - length / 2,
        cz + length / 2,
        true
      );
      [-width / 2 + 0.16, width / 2 - 0.16].forEach((xOff) => {
        this.physics.addBox(
          cx + xOff - 0.16,
          cx + xOff + 0.16,
          deckY,
          deckY + 1.25,
          cz - length / 2,
          cz + length / 2,
          false
        );
      });
    }
  }

  private buildMeratusForestAndNature(): void {
    let seed = 20260717;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.92 });
    const darkTrunkMat = new THREE.MeshStandardMaterial({ color: 0x52311a, roughness: 0.94 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.82, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8, flatShading: true })
    ];

    const isClearZone = (tx: number, tz: number): boolean => {
      if (Math.hypot(tx, tz - 23.5) < 9.5) return true;
      if (Math.hypot(tx, tz - 33.0) < 9.5) return true;
      if (Math.hypot(tx - 19.0, tz - 13.0) < 12.2) return true;
      if (Math.hypot(tx - 8.2, tz - 6.2) < 6.4) return true;
      if (Math.hypot(tx - 10.5, tz - 20.5) < 6.5) return true;
      if (Math.hypot(tx + 14.5, tz - 11.0) < 9.8) return true;
      if (Math.hypot(tx + 24.5, tz - 1.5) < 8.4) return true;
      if (Math.hypot(tx, tz + 21.0) < 10.5) return true;
      if (Math.hypot(tx + 25.0, tz + 23.0) < 5.5) return true;
      if (Math.hypot(tx - 23.5, tz + 15.5) < 6.5) return true;
      if (Math.hypot(tx + 21.5, tz - 22.5) < 6.8) return true;
      if (Math.hypot(tx + 15.0, tz + 14.0) < 6.4) return true;
      const reservedItems: Array<[number, number]> = [
        [-6.8, 13.5],
        [3.2, 19.5],
        [-8.5, 5.2],
        [3.8, -7.8],
        [-7.8, -19.5],
        [6.2, 13.0],
        [-20.9, 4.3]
      ];
      for (let r = 0; r < reservedItems.length; r++) {
        if (Math.hypot(tx - reservedItems[r][0], tz - reservedItems[r][1]) < 2.8) return true;
      }
      if (
        Math.abs(tz - TerrainMath.getMeratusRiverCenterZ(tx)) <
        TerrainMath.getMeratusRiverHalfWidth(tx) + 3.0
      ) {
        return true;
      }
      if (TerrainMath.getMeratusPathInfluence(tx, tz) > 0.12) return true;
      if (tz < -39 || tz > 48 || Math.abs(tx) > 48) return true;
      return false;
    };

    let placed = 0;
    let attempts = 0;
    while (placed < 64 && attempts < 680) {
      attempts++;
      const tx = (rand() - 0.5) * 94;
      const tz = (rand() - 0.5) * 86;
      if (Math.hypot(tx, tz) > 51) continue;
      if (isClearZone(tx, tz)) continue;

      const ty = TerrainMath.getMeratusHeight(tx, tz);
      if (ty < 0.9 || ty > 6.6) continue;

      const scale = 0.92 + rand() * 0.65;
      const treeType = Math.floor(rand() * 3);
      const tMat = rand() > 0.5 ? trunkMat : darkTrunkMat;
      const lMat = leafMats[Math.floor(rand() * leafMats.length)];
      this.createMeratusTree(tx, ty, tz, scale, treeType, tMat, lMat);
      placed++;
    }

    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.78 });
    [-30, -18, 9, 28].forEach((bx, idx) => {
      const side = idx % 2 === 0 ? 6.2 : -6.2;
      const bz = TerrainMath.getMeratusRiverCenterZ(bx) + side;
      if (Math.hypot(bx - 8.2, bz - 6.2) < 5.2) return;
      const by = TerrainMath.getMeratusHeight(bx, bz);
      if (by < 0.6) return;
      for (let b = 0; b < 4; b++) {
        const ox = (rand() - 0.5) * 1.4;
        const oz = (rand() - 0.5) * 1.4;
        const bh = 4.2 + rand() * 2.4;
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.13, bh, 6),
          bambooMat
        );
        stalk.position.set(bx + ox, by + bh / 2 - 0.1, bz + oz);
        this.root.add(stalk);

        const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), leafMats[2]);
        tuft.position.set(bx + ox, by + bh - 0.2, bz + oz);
        this.root.add(tuft);
      }
      this.physics.addCylinder(bx, bz, 0.75, by, by + 5.0);
    });

    const bushGeo = new THREE.BoxGeometry(1.2, 0.72, 1.2);
    const flowerColors = [0xfef08a, 0xfb923c, 0xf472b6, 0xffffff, 0x38bdf8];
    const flowerMats = flowerColors.map((c) => new THREE.MeshStandardMaterial({ color: c }));
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
    const flowerGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const stemGeo = new THREE.BoxGeometry(0.08, 0.3, 0.08);

    for (let i = 0; i < 84; i++) {
      const fx = (rand() - 0.5) * 86;
      const fz = (rand() - 0.5) * 82;
      if (Math.hypot(fx - 19.0, fz - 13.0) < 10.0) continue;
      if (Math.hypot(fx - 8.2, fz - 6.2) < 5.0) continue;
      if (TerrainMath.getMeratusPathInfluence(fx, fz) > 0.22) continue;
      const fy = TerrainMath.getMeratusHeight(fx, fz);
      if (fy < 0.95 || fy > 5.8) continue;

      if (i < 30) {
        const bush = new THREE.Mesh(bushGeo, leafMats[i % leafMats.length]);
        bush.position.set(fx, fy + 0.3, fz);
        this.root.add(bush);
        this.recoveryFloraObjects.push(bush);
      } else {
        const flowerGroup = new THREE.Group();
        flowerGroup.position.set(fx, fy, fz);
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(0, 0.14, 0);
        flowerGroup.add(stem);

        const petal = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
        petal.position.set(0, 0.34, 0);
        flowerGroup.add(petal);
        this.root.add(flowerGroup);
        this.recoveryFloraObjects.push(flowerGroup);
      }
    }
  }

  private createMeratusTree(
    x: number,
    y: number,
    z: number,
    scale: number,
    type: number,
    trunkMat: THREE.Material,
    leafMat: THREE.Material
  ): void {
    const group = new THREE.Group();
    const trunkH = (type === 0 ? 4.2 : 3.0) * scale;
    const trunkW = (type === 0 ? 0.66 : 0.56) * scale;

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(trunkW, trunkH, trunkW), trunkMat);
    trunk.position.y = trunkH / 2 - 0.15;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    if (type === 0) {
      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.4 * scale, 1.5 * scale, 3.4 * scale),
        leafMat
      );
      c1.position.y = trunkH + 0.5 * scale;
      c1.castShadow = true;
      group.add(c1);

      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.3 * scale, 1.2 * scale, 2.3 * scale),
        leafMat
      );
      c2.position.y = trunkH + 1.75 * scale;
      group.add(c2);
      this.recoveryCanopyMeshes.push(c2);
    } else if (type === 1) {
      const t1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.0 * scale, 1.3 * scale, 3.0 * scale),
        leafMat
      );
      t1.position.y = trunkH + 0.25 * scale;
      t1.castShadow = true;
      group.add(t1);

      const t2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.1 * scale, 1.2 * scale, 2.1 * scale),
        leafMat
      );
      t2.position.y = trunkH + 1.4 * scale;
      group.add(t2);

      const t3 = new THREE.Mesh(
        new THREE.BoxGeometry(1.1 * scale, 1.0 * scale, 1.1 * scale),
        leafMat
      );
      t3.position.y = trunkH + 2.4 * scale;
      group.add(t3);
      this.recoveryCanopyMeshes.push(t3);
    } else {
      const mainCrown = new THREE.Mesh(
        new THREE.BoxGeometry(3.2 * scale, 2.2 * scale, 3.2 * scale),
        leafMat
      );
      mainCrown.position.y = trunkH + 0.85 * scale;
      mainCrown.castShadow = true;
      group.add(mainCrown);

      const topCrown = new THREE.Mesh(
        new THREE.BoxGeometry(1.8 * scale, 0.9 * scale, 1.8 * scale),
        leafMat
      );
      topCrown.position.y = trunkH + 2.15 * scale;
      group.add(topCrown);
      this.recoveryCanopyMeshes.push(topCrown);
    }

    group.position.set(x, y, z);
    this.root.add(group);
    this.physics.addCylinder(x, z, trunkW * 0.65, y - 0.5, y + trunkH + 1.2);
  }

  private buildCloudsAndFireflies(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      flatShading: true
    });
    for (let i = 0; i < 12; i++) {
      const cg = new THREE.Group();
      const blocks = 2 + Math.floor(Math.random() * 2);
      for (let b = 0; b < blocks; b++) {
        const puff = new THREE.Mesh(
          new THREE.BoxGeometry(
            6 + Math.random() * 6,
            1.8 + Math.random() * 1.4,
            4.5 + Math.random() * 3.5
          ),
          cloudMat
        );
        puff.position.set(
          (b - blocks / 2) * 3.8,
          Math.random() * 0.7,
          (Math.random() - 0.5) * 2.2
        );
        cg.add(puff);
      }
      cg.position.set(
        (Math.random() - 0.5) * 180,
        29 + Math.random() * 12,
        (Math.random() - 0.5) * 180
      );
      cg.userData.speed = 0.55 + Math.random() * 0.8;
      this.root.add(cg);
      this.clouds.push(cg);
    }

    const count = 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 84;
      positions[i * 3 + 1] = 2.2 + Math.random() * 5.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 84;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbef264,
      size: 0.28,
      transparent: true,
      opacity: 0.78
    });
    this.floatingMotesMat = mat;
    this.floatingMotes = new THREE.Points(geo, mat);
    this.root.add(this.floatingMotes);
  }

  public update(dt: number, elapsedTime: number): void {
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.position.x += (c.userData.speed as number) * dt;
      if (c.position.x > 105) c.position.x = -105;
    }

    if (this.riverMesh) {
      this.riverMesh.position.y = GAME_CONFIG.waterLevel + Math.sin(elapsedTime * 2.4) * 0.03;
    }
    if (this.oceanMesh) {
      this.oceanMesh.position.y = GAME_CONFIG.oceanLevel + Math.sin(elapsedTime * 1.4) * 0.07;
    }

    for (let i = 0; i < this.waterfallDrops.length; i++) {
      const d = this.waterfallDrops[i];
      d.position.y -= (d.userData.speed as number) * dt;
      if (d.position.y < GAME_CONFIG.waterLevel) d.position.y = d.userData.maxY as number;
    }

    for (let i = 0; i < this.springDrops.length; i++) {
      const sd = this.springDrops[i];
      const t = (elapsedTime * 1.35 + (sd.userData.phase as number)) % 1.0;
      sd.position.set(
        (sd.userData.originX as number) + t * 0.75,
        1.42 - t * t * 1.35,
        (sd.userData.originZ as number) + t * 0.45
      );
    }

    for (let i = 0; i < this.portalAnimations.length; i++) {
      const pa = this.portalAnimations[i];
      pa.emblemPivot.rotation.y = elapsedTime * 1.2 + pa.phase;
      pa.emblemPivot.position.y = 9.25 + Math.sin(elapsedTime * 2.2 + pa.phase) * 0.2;
      pa.auraRing.rotation.z = elapsedTime * 0.95 + pa.phase;
      pa.curtain.material.opacity = 0.34 + Math.sin(elapsedTime * 3.0 + pa.phase) * 0.12;
      for (let s = 0; s < pa.sparks.length; s++) {
        const sp = pa.sparks[s];
        sp.position.y += (sp.userData.speed as number) * dt;
        sp.rotation.y += 2.0 * dt;
        if (sp.position.y > 5.6) sp.position.y = 0.65;
      }
    }

    if (this.floatingMotes) {
      this.floatingMotes.position.y = Math.sin(elapsedTime * 0.95) * 0.35;
    }

    for (let i = 0; i < this.plantingLocationBoards.length; i++) {
      const lb = this.plantingLocationBoards[i];
      const pulse = 1 + Math.sin(elapsedTime * 2.8 + i * 1.4) * 0.08;
      lb.beaconRing.scale.set(pulse, pulse, 1);
    }

    for (let i = 0; i < this.seedPackets.length; i++) {
      const sp = this.seedPackets[i];
      if (!sp.collected && sp.group.visible) {
        sp.itemPivot.rotation.y = elapsedTime * 1.6 + sp.phase;
        sp.itemPivot.position.y = 0.45 + Math.sin(elapsedTime * 3.0 + sp.phase) * 0.09;
        const sPulse = 1 + Math.sin(elapsedTime * 3.2 + sp.phase) * 0.09;
        sp.ring.scale.set(sPulse, sPulse, 1);
      }
    }
    if (this.waterContainer && !this.waterContainer.collected && this.waterContainer.group.visible) {
      const wc = this.waterContainer;
      wc.itemPivot.rotation.y = elapsedTime * 1.5;
      wc.itemPivot.position.y = 0.52 + Math.sin(elapsedTime * 2.8) * 0.09;
      const wPulse = 1 + Math.sin(elapsedTime * 3.2) * 0.1;
      wc.ring.scale.set(wPulse, wPulse, 1);
    }

    for (let i = 0; i < this.riverTrashItems.length; i++) {
      const tr = this.riverTrashItems[i];
      if (!tr.group.visible || tr.collected) continue;
      tr.itemPivot.rotation.y = elapsedTime * 1.25 + tr.phase;
      tr.itemPivot.position.y = 0.26 + Math.sin(elapsedTime * 2.5 + tr.phase) * 0.05;
      const tPulse = 1 + Math.sin(elapsedTime * 3.1 + tr.phase) * 0.08;
      tr.ring.scale.set(tPulse, tPulse, 1);
    }

    if (this.degradedHabitatZone) {
      const hz = this.degradedHabitatZone;
      const hPulse = 1 + Math.sin(elapsedTime * 2.6) * 0.045;
      hz.beaconRing.scale.set(hPulse, hPulse, 1);
      if (hz.restoredGroup.visible) {
        hz.restoredGroup.rotation.y = Math.sin(elapsedTime * 0.9) * 0.008;
      }
    }

    for (let i = this.pickupAnimations.length - 1; i >= 0; i--) {
      const anim = this.pickupAnimations[i];
      anim.elapsed += dt;
      const t = Math.min(1, anim.elapsed / anim.duration);
      anim.group.position.y = anim.startY + t * 1.35;
      anim.group.rotation.y += dt * 10.0;
      const sc = Math.max(0.01, 1 - t * t);
      anim.group.scale.setScalar(sc);
      if (t >= 1) {
        anim.group.visible = false;
        anim.group.scale.setScalar(1);
        this.pickupAnimations.splice(i, 1);
      }
    }

    for (let i = 0; i < this.plantingPlots.length; i++) {
      const plot = this.plantingPlots[i];
      if (plot.animScale < 1) {
        plot.animScale = Math.min(1, plot.animScale + dt * 4.5);
        const ease = 0.25 + 0.75 * plot.animScale;
        if (plot.sproutGroup.visible) plot.sproutGroup.scale.setScalar(ease);
        if (plot.thirstyGroup.visible) plot.thirstyGroup.scale.setScalar(ease);
        if (plot.grownGroup.visible) {
          plot.grownGroup.scale.setScalar(plot.targetScale * ease);
        }
      } else if (plot.grownGroup.visible) {
        const curScale = plot.grownGroup.scale.x;
        if (Math.abs(curScale - plot.targetScale) > 0.004) {
          const nextScale = THREE.MathUtils.lerp(curScale, plot.targetScale, Math.min(1, dt * 6.5));
          plot.grownGroup.scale.setScalar(nextScale);
        }
      }
      if (plot.grownGroup.visible) {
        const swayAmp = plot.status === 'TUMBUH' ? 0.025 : 0.012;
        plot.grownGroup.rotation.z = Math.sin(elapsedTime * 1.8 + plot.phase) * swayAmp;
      }
      if (plot.statusRing.visible) {
        const rPulse = 1 + Math.sin(elapsedTime * 3.0 + plot.phase) * 0.04;
        plot.statusRing.scale.set(rPulse, rPulse, 1);
      }
    }

    if (this.rangerNpc) {
      const npc = this.rangerNpc;
      npc.markerDiamond.rotation.y = elapsedTime * 2.2;
      npc.markerDiamond.position.y = 3.3 + Math.sin(elapsedTime * 3.0) * 0.1;

      let walkedThisFrame = false;
      if (npc.isMoving) {
        const toTargetX = npc.targetX - npc.x;
        const toTargetZ = npc.targetZ - npc.z;
        const distToTarget = Math.hypot(toTargetX, toTargetZ);

        if (distToTarget <= 0.18) {
          npc.x = npc.targetX;
          npc.z = npc.targetZ;
          npc.isMoving = false;
        } else {
          const distToPlayer = this._playerPosRef
            ? Math.hypot(this._playerPosRef.x - npc.x, this._playerPosRef.z - npc.z)
            : 99;
          // Beri ruang agar pergerakan NPC tidak mendorong atau menghalangi karakter pemain
          if (distToPlayer > 1.35) {
            const step = Math.min(distToTarget, 3.8 * dt);
            npc.x += (toTargetX / distToTarget) * step;
            npc.z += (toTargetZ / distToTarget) * step;
            walkedThisFrame = true;

            const moveYaw = Math.atan2(toTargetX, toTargetZ);
            let mDiff = moveYaw - npc.group.rotation.y;
            while (mDiff > Math.PI) mDiff -= Math.PI * 2;
            while (mDiff < -Math.PI) mDiff += Math.PI * 2;
            npc.group.rotation.y += mDiff * Math.min(1, dt * 8.0);
          }
        }

        const npcY = TerrainMath.getMeratusHeight(npc.x, npc.z) + 0.04;
        npc.group.position.set(npc.x, npcY, npc.z);
        // Sinkronisasi collider silinder yang sama (tanpa membuat collider baru)
        npc.collider.x = npc.x;
        npc.collider.z = npc.z;
        npc.collider.minY = npcY - 0.5;
        npc.collider.maxY = npcY + 2.3;
      }

      if (walkedThisFrame) {
        const swing = Math.sin(elapsedTime * 10.0) * 0.55;
        npc.leftLegPivot.rotation.x = swing;
        npc.rightLegPivot.rotation.x = -swing;
        npc.leftArmPivot.rotation.x = -swing * 0.7;
        npc.rightArmPivot.rotation.x = swing * 0.7;
        npc.rightArmPivot.rotation.z = THREE.MathUtils.lerp(npc.rightArmPivot.rotation.z, 0, Math.min(1, dt * 8));
        npc.bodyPivot.position.y = Math.abs(Math.cos(elapsedTime * 10.0)) * 0.05;
      } else {
        npc.leftLegPivot.rotation.x = THREE.MathUtils.lerp(npc.leftLegPivot.rotation.x, 0, Math.min(1, dt * 10));
        npc.rightLegPivot.rotation.x = THREE.MathUtils.lerp(npc.rightLegPivot.rotation.x, 0, Math.min(1, dt * 10));
        npc.leftArmPivot.rotation.x = THREE.MathUtils.lerp(npc.leftArmPivot.rotation.x, 0, Math.min(1, dt * 10));
        npc.rightArmPivot.rotation.x = THREE.MathUtils.lerp(npc.rightArmPivot.rotation.x, 0, Math.min(1, dt * 10));
        npc.bodyPivot.position.y = Math.sin(elapsedTime * 2.4) * 0.03;

        if (this._playerPosRef) {
          const dx = this._playerPosRef.x - npc.x;
          const dz = this._playerPosRef.z - npc.z;
          const dist = Math.hypot(dx, dz);
          const targetYaw = dist < 9.0 ? Math.atan2(dx, dz) : npc.defaultFacing;
          let diff = targetYaw - npc.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.group.rotation.y += diff * Math.min(1, dt * 6.0);

          if (dist < 5.5) {
            npc.rightArmPivot.rotation.z = -2.35 + Math.sin(elapsedTime * 6.5) * 0.28;
          } else {
            npc.rightArmPivot.rotation.z = THREE.MathUtils.lerp(
              npc.rightArmPivot.rotation.z,
              0,
              Math.min(1, dt * 8)
            );
          }
        }
      }
    }
  }

  public syncPlantingPlotVisual(
    plotId: string,
    status: PlantingPlotStatus,
    plantingUnlocked = true,
    animatePop = false
  ): void {
    const plot = this.plantingPlots.find((p) => p.id === plotId);
    if (!plot) return;

    const prevStatus = plot.status;
    plot.status = status;
    plot.emptyDot.visible = status === 'KOSONG';
    plot.sproutGroup.visible = status === 'SUDAH DITANAMI';
    plot.thirstyGroup.visible = status === 'PERLU AIR';
    plot.grownGroup.visible = status === 'SUDAH DISIRAM' || status === 'TUMBUH';

    if (status === 'KOSONG') {
      plot.soilMesh.material.color.setHex(0x5c3a21);
      plot.statusRing.material.color.setHex(0xfacc15);
      plot.statusRing.visible = plantingUnlocked;
      plot.targetScale = 1;
    } else if (status === 'SUDAH DITANAMI') {
      // Baru ditanam: tunas kecil
      plot.soilMesh.material.color.setHex(0x4e321c);
      plot.statusRing.material.color.setHex(0x38bdf8);
      plot.statusRing.visible = plantingUnlocked;
      plot.targetScale = 1;
    } else if (status === 'PERLU AIR') {
      plot.soilMesh.material.color.setHex(0x7c5a38);
      plot.statusRing.material.color.setHex(0xf97316);
      plot.statusRing.visible = plantingUnlocked;
      plot.targetScale = 1;
    } else if (status === 'SUDAH DISIRAM') {
      // Sudah disiram: tanaman muda (menggunakan objek 3D yang sama dengan skala sedang)
      plot.soilMesh.material.color.setHex(0x3b2314);
      plot.statusRing.material.color.setHex(0x22c55e);
      plot.statusRing.visible = plantingUnlocked;
      plot.targetScale = 0.66;
    } else {
      // Sudah tumbuh: tanaman lebih besar (memperbesar objek 3D yang sama tanpa duplikasi)
      plot.soilMesh.material.color.setHex(0x362113);
      plot.statusRing.material.color.setHex(0x4ade80);
      plot.statusRing.visible = false;
      plot.targetScale = 1.18;
    }

    if (animatePop) {
      if (status === 'TUMBUH' && prevStatus === 'SUDAH DISIRAM') {
        // Transisi halus dari tanaman muda (0.66) ke tanaman lebih besar (1.18)
        plot.animScale = 1;
        plot.grownGroup.scale.setScalar(0.66);
      } else {
        plot.animScale = 0.05;
      }
    } else {
      plot.animScale = 1;
      plot.sproutGroup.scale.setScalar(1);
      plot.thirstyGroup.scale.setScalar(1);
      plot.grownGroup.scale.setScalar(plot.targetScale);
    }
  }

  public syncAllPlantingPlots(
    statusMap: Record<string, PlantingPlotStatus>,
    plantingUnlocked: boolean
  ): void {
    for (let i = 0; i < this.plantingPlots.length; i++) {
      const plot = this.plantingPlots[i];
      const st = statusMap[plot.id] || 'KOSONG';
      this.syncPlantingPlotVisual(plot.id, st, plantingUnlocked, false);
    }
  }

  /* =================================================================
     BUILD 0.4H: PERUBAHAN VISUAL LINGKUNGAN BERTAHAP (TANPA DUPLIKASI)
     ================================================================= */
  public applyEnvironmentalVisualStage(
    stage: RecoveryStage,
    riverCleaned: boolean,
    habitatRestored: boolean
  ): void {
    const nextKey = `${stage}|${riverCleaned ? 1 : 0}|${habitatRestored ? 1 : 0}`;
    if (this.appliedRecoveryKey === nextKey) return;
    this.appliedRecoveryKey = nextKey;

    // 1. Kerimbunan tajuk atas pohon hutan alami (tanpa mengubah posisi/collider & tanpa menyentuh 6 petak tanam)
    for (let i = 0; i < this.recoveryCanopyMeshes.length; i++) {
      const crown = this.recoveryCanopyMeshes[i];
      if (stage === 'RUSAK') {
        crown.visible = i % 2 === 0;
        crown.scale.setScalar(0.78);
      } else if (stage === 'MULAI_PULIH') {
        crown.visible = true;
        crown.scale.setScalar(0.96);
      } else {
        crown.visible = true;
        crown.scale.setScalar(1.12);
      }
    }

    // 2. Semak dan bunga bawah hutan yang sudah tersedia (tampil bertahap sesuai kondisi)
    for (let i = 0; i < this.recoveryFloraObjects.length; i++) {
      const flora = this.recoveryFloraObjects[i];
      if (stage === 'RUSAK') {
        flora.visible = i % 4 === 0;
      } else if (stage === 'MULAI_PULIH') {
        flora.visible = i % 5 < 3;
      } else {
        flora.visible = true;
      }
    }

    // 3. Kejernihan Sungai Meratus mengikuti progres pembersihan sungai & kondisi pemulihan
    if (this.riverMat) {
      if (stage === 'PULIH') {
        this.riverMat.color.setHex(0x06b6d4);
        this.riverMat.emissive.setHex(0x0e7490);
        this.riverMat.opacity = 0.78;
      } else if (riverCleaned || stage === 'MULAI_PULIH') {
        this.riverMat.color.setHex(0x14b8a6);
        this.riverMat.emissive.setHex(0x0f766e);
        this.riverMat.opacity = 0.82;
      } else {
        this.riverMat.color.setHex(0x4b7a6f);
        this.riverMat.emissive.setHex(0x2c4a42);
        this.riverMat.opacity = 0.88;
      }
    }
    if (this.riverMurkyGroup) {
      this.riverMurkyGroup.visible = !riverCleaned && stage === 'RUSAK';
    }

    // 4. Partikel ekosistem ringan (kunang-kunang hutan)
    if (this.floatingMotesMat) {
      this.floatingMotesMat.opacity =
        stage === 'PULIH' ? 0.86 : stage === 'MULAI_PULIH' ? 0.55 : 0.24;
    }

    // 5. Sinkronkan area habitat G-3 sesuai status pemulihan aktual
    this.syncHabitatVisual(habitatRestored);
  }
}
