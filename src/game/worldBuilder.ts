import * as THREE from 'three';
import { GAME_CONFIG, type WorldId } from './config';
import { buildHstIdentityMonument, type HstMonumentHandle } from './hstMonumentBuilder';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';

export interface PortalZone {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  interactive: boolean;
  targetWorld: WorldId | null;
  interactTitle: string;
  interactSub: string;
}

interface PortalAnimation {
  emblemPivot: THREE.Group;
  curtain: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  auraRing: THREE.Mesh;
  sparks: THREE.Mesh[];
  phase: number;
}

export class WorldBuilder {
  private scene: THREE.Scene;
  private buildTarget: THREE.Object3D;
  private physics: PhysicsSystem;
  private maxAnisotropy: number;

  public root: THREE.Group;
  public portalZones: PortalZone[] = [];

  private clouds: THREE.Group[] = [];
  private waterfallDrops: THREE.Mesh[] = [];
  private fountainDrops: THREE.Mesh[] = [];
  private portalAnimations: PortalAnimation[] = [];
  private banners: THREE.Mesh[] = [];
  private floatingMotes: THREE.Points | null = null;
  private riverMesh: THREE.Mesh | null = null;
  private oceanMesh: THREE.Mesh | null = null;
  private fountainCrystal: THREE.Mesh | null = null;
  private hstMonument: HstMonumentHandle | null = null;

  constructor(scene: THREE.Scene, physics: PhysicsSystem, maxAnisotropy = 4) {
    this.scene = scene;
    this.physics = physics;
    this.maxAnisotropy = maxAnisotropy;
    this.root = new THREE.Group();
    this.root.name = 'HubWorldRoot';
    this.buildTarget = this.root;
  }

  public buildAll(): void {
    TerrainMath.setActiveWorld('hub');
    this.setupSkyAndLighting();
    this.buildTarget = this.root;
    this.buildTerrain();
    this.buildWaterAndWaterfall();
    this.buildMeratusPeaks();
    this.buildMurakataPlaza();
    this.buildFourAdventurePortals();
    this.buildBridges();
    this.buildBanuaHousesAndMarket();
    this.buildLookoutHillGazebo();
    this.buildForestAndNature();
    this.buildSteppingRocksAndDecor();
    this.buildCloudsAndAtmosphere();
    this.scene.add(this.root);
  }

  private setupSkyAndLighting(): void {
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0x9ee0f8, 0.0052);

    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 64;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#1d8cd8');
      grad.addColorStop(0.45, '#5cc8fa');
      grad.addColorStop(0.76, '#bae6fd');
      grad.addColorStop(1.0, '#fef9c3');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 64, 256);
    }

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    const sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(13, 13, 13),
      new THREE.MeshBasicMaterial({ color: 0xfff59d, fog: false })
    );
    sunMesh.position.set(78, 92, -88);
    this.scene.add(sunMesh);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3b7a47, 0.85);
    hemiLight.position.set(0, 65, 0);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    dirLight.position.set(46, 68, 38);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 185;
    const d = 62;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    this.scene.add(dirLight);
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
      const y = TerrainMath.getHeight(x, z);
      posAttr.setY(i, y);

      const pathInf = TerrainMath.getPathInfluence(x, z);
      const distCenter = Math.hypot(x, z);

      if (y < 0.05) {
        color.setHex(0xc2b280);
      } else if (y < 0.72 || distCenter > 55.5) {
        color.setHex(0xead6a4);
      } else if (pathInf > 0.28 && y < 6.4) {
        color.setHex(0xd4b083);
      } else if (y > 9.0) {
        color.setHex(0x647470);
      } else if (y > 4.6) {
        color.setHex(0x3a8b44);
      } else {
        const n = Math.sin(x * 0.28) * Math.cos(z * 0.28);
        if (n > 0.35) color.setHex(0x68c75b);
        else if (n < -0.35) color.setHex(0x4ba84b);
        else color.setHex(0x58ba54);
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
    this.buildTarget.add(terrainMesh);
  }

  private buildWaterAndWaterfall(): void {
    const riverGeo = new THREE.PlaneGeometry(136, 136, 28, 28);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0e7490,
      emissiveIntensity: 0.16,
      roughness: 0.18,
      metalness: 0.12,
      transparent: true,
      opacity: 0.78,
      flatShading: true
    });
    this.riverMesh = new THREE.Mesh(riverGeo, riverMat);
    this.riverMesh.position.y = GAME_CONFIG.waterLevel;
    this.buildTarget.add(this.riverMesh);

    const oceanGeo = new THREE.PlaneGeometry(460, 460, 28, 28);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.2,
      roughness: 0.24,
      metalness: 0.15,
      flatShading: true
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = GAME_CONFIG.oceanLevel;
    this.buildTarget.add(this.oceanMesh);

    const wfX = -24.5;
    const wfZ = -44.0;
    const wfMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.84
    });
    const wfColumn = new THREE.Mesh(new THREE.BoxGeometry(4.4, 10.5, 1.5), wfMat);
    wfColumn.position.set(wfX, 4.8, wfZ);
    this.buildTarget.add(wfColumn);

    const wfSide = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.0, 1.2), wfMat);
    wfSide.position.set(-14.5, 3.6, -47.0);
    this.buildTarget.add(wfSide);

    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const dropGeo = new THREE.BoxGeometry(0.52, 0.52, 0.52);
    for (let i = 0; i < 20; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.userData = {
        baseX: wfX + (Math.random() - 0.5) * 3.8,
        baseZ: wfZ + 0.7 + Math.random() * 1.1,
        speed: 4.0 + Math.random() * 2.8,
        maxY: 9.8
      };
      drop.position.set(
        drop.userData.baseX as number,
        0.5 + Math.random() * 9.0,
        drop.userData.baseZ as number
      );
      this.buildTarget.add(drop);
      this.waterfallDrops.push(drop);
    }
  }

  private buildMeratusPeaks(): void {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.95,
      flatShading: true
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x2f7d44,
      roughness: 0.9,
      flatShading: true
    });
    const darkGreenMat = new THREE.MeshStandardMaterial({
      color: 0x1b5e35,
      roughness: 0.9,
      flatShading: true
    });

    const peaks = [
      { x: -2, z: -57, w: 16, h: 21.0, d: 13 },
      { x: 17, z: -53, w: 14, h: 16.5, d: 12 },
      { x: -21, z: -52, w: 15, h: 17.5, d: 12 },
      { x: -37, z: -46, w: 13, h: 14.5, d: 11 },
      { x: 35, z: -45, w: 13, h: 14.0, d: 11 },
      { x: -11, z: -50, w: 11, h: 12.0, d: 10 }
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
        new THREE.BoxGeometry(p.w * 0.44, p.h * 0.22, p.d * 0.44),
        darkGreenMat
      );
      top.position.y = p.h * 0.91;
      top.castShadow = true;
      group.add(top);

      group.position.set(p.x, 1.0, p.z);
      this.buildTarget.add(group);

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
      color: 0x3b8c6e,
      roughness: 0.95,
      flatShading: true
    });
    const farIslands = [
      { x: -125, z: -95, r: 24, h: 20 },
      { x: 130, z: -90, r: 26, h: 22 },
      { x: 122, z: 105, r: 22, h: 13 },
      { x: -125, z: 98, r: 24, h: 15 },
      { x: 0, z: 140, r: 28, h: 14 }
    ];
    farIslands.forEach((fi) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(fi.r, fi.h, 6), farMat);
      cone.position.set(fi.x, fi.h * 0.35 - 2.8, fi.z);
      this.buildTarget.add(cone);
    });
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
      ctx.font = 'bold 42px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 256, 72);
      ctx.fillStyle = subHex;
      ctx.font = 'bold 21px Nunito, sans-serif';
      ctx.fillText(subtitle, 256, 114);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private buildMurakataPlaza(): void {
    const groundY = TerrainMath.getHeight(0, 0);
    const plazaTopY = groundY + 0.22;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.85 });
    const borderStoneMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.88 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.35,
      metalness: 0.25
    });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.82 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361b, roughness: 0.88 });
    const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });

    const mainPlaza = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.44, 24.5), stoneMat);
    mainPlaza.position.set(0, groundY, 0);
    mainPlaza.receiveShadow = true;
    this.buildTarget.add(mainPlaza);
    this.physics.addBox(-12.25, 12.25, groundY - 0.5, plazaTopY, -12.25, 12.25, true);

    const crossNS = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 29.6), borderStoneMat);
    crossNS.position.set(0, groundY - 0.02, 0);
    crossNS.receiveShadow = true;
    this.buildTarget.add(crossNS);

    const crossEW = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.4, 6.2), borderStoneMat);
    crossEW.position.set(0, groundY - 0.02, 0);
    crossEW.receiveShadow = true;
    this.buildTarget.add(crossEW);

    const spawnRing = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.06, 8), emeraldMat);
    spawnRing.position.set(0, plazaTopY + 0.03, 0);
    spawnRing.receiveShadow = true;
    this.buildTarget.add(spawnRing);

    const spawnStar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 3.2), goldMat);
    spawnStar.position.set(0, plazaTopY + 0.06, 0);
    spawnStar.rotation.y = Math.PI / 4;
    spawnStar.receiveShadow = true;
    this.buildTarget.add(spawnStar);

    const spawnInner = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 2.1), stoneMat);
    spawnInner.position.set(0, plazaTopY + 0.085, 0);
    spawnInner.receiveShadow = true;
    this.buildTarget.add(spawnInner);

    // Air Mancur Alun-Alun Murakata
    const fx = 0;
    const fz = -7.8;
    const fGroup = new THREE.Group();
    fGroup.position.set(fx, plazaTopY, fz);

    const basinOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.85, 0.65, 8),
      borderStoneMat
    );
    basinOuter.position.y = 0.32;
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    fGroup.add(basinOuter);

    const basinWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.25, 0.14, 8),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.15
      })
    );
    basinWater.position.y = 0.58;
    fGroup.add(basinWater);

    const ped1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 1.1), stoneMat);
    ped1.position.y = 1.05;
    ped1.castShadow = true;
    fGroup.add(ped1);

    const basinMid = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 0.32, 8), goldMat);
    basinMid.position.y = 1.82;
    basinMid.castShadow = true;
    fGroup.add(basinMid);

    const ped2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.25, 0.62), emeraldMat);
    ped2.position.y = 2.55;
    ped2.castShadow = true;
    fGroup.add(ped2);

    this.fountainCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.3
      })
    );
    this.fountainCrystal.position.y = 3.65;
    this.fountainCrystal.castShadow = true;
    fGroup.add(this.fountainCrystal);

    this.buildTarget.add(fGroup);
    this.physics.addCylinder(fx, fz, 2.75, plazaTopY, plazaTopY + 4.2);

    const fDropGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const fDropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const drop = new THREE.Mesh(fDropGeo, fDropMat);
      drop.userData = {
        originX: fx,
        originZ: fz,
        baseY: plazaTopY + 2.0,
        angle,
        phase: (i % 4) * 0.25
      };
      this.buildTarget.add(drop);
      this.fountainDrops.push(drop);
    }

    // Gapura Selamat Datang Alun-Alun
    const archZ = -13.6;
    [-3.8, 3.8].forEach((offsetX) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 5.8, 0.82), woodMat);
      pillar.position.set(offsetX, plazaTopY + 2.9, archZ);
      pillar.castShadow = true;
      this.buildTarget.add(pillar);

      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 1.15), borderStoneMat);
      baseBlock.position.set(offsetX, plazaTopY + 0.45, archZ);
      this.buildTarget.add(baseBlock);

      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.96), goldMat);
      goldBand.position.set(offsetX, plazaTopY + 1.5, archZ);
      this.buildTarget.add(goldBand);

      this.physics.addCylinder(offsetX, archZ, 0.62, plazaTopY, plazaTopY + 6.0);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.72, 1.0), woodMat);
    beam.position.set(0, plazaTopY + 5.6, archZ);
    beam.castShadow = true;
    this.buildTarget.add(beam);

    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.56, 2.4), greenRoofMat);
    roof1.position.set(0, plazaTopY + 6.18, archZ);
    roof1.castShadow = true;
    this.buildTarget.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.54, 1.5), greenRoofMat);
    roof2.position.set(0, plazaTopY + 6.7, archZ);
    roof2.castShadow = true;
    this.buildTarget.add(roof2);

    const roofCrest = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 0.55), goldMat);
    roofCrest.position.set(0, plazaTopY + 7.12, archZ);
    this.buildTarget.add(roofCrest);

    const mainSignTex = this.createSignTexture(
      'MURAKATA QUEST',
      'PETUALANGAN BUMI MURAKATA',
      '#14532d',
      '#fde047',
      '#fef08a',
      '#a7f3d0'
    );
    const mainSignMat = new THREE.MeshBasicMaterial({ map: mainSignTex });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.55, 0.18), [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      mainSignMat,
      mainSignMat
    ]);
    signBoard.position.set(0, plazaTopY + 4.95, archZ + 0.55);
    this.buildTarget.add(signBoard);

    this.buildWayfinderSignpost(4.8, plazaTopY, -4.4, darkWoodMat, goldMat);

    // BUILD 0.4K: Tugu Identitas Kabupaten Hulu Sungai Tengah di tengah Hub World
    if (!this.hstMonument) {
      this.hstMonument = buildHstIdentityMonument(
        this.buildTarget,
        this.physics,
        plazaTopY,
        this.maxAnisotropy
      );
    }

    const benchConfigs = [
      { x: -7.5, z: -7.5, rotY: Math.PI / 4 },
      { x: 7.5, z: -7.5, rotY: -Math.PI / 4 },
      { x: -7.5, z: 7.5, rotY: (3 * Math.PI) / 4 },
      { x: 7.5, z: 7.5, rotY: -(3 * Math.PI) / 4 },
      { x: -9.5, z: 3.6, rotY: 0 },
      { x: 9.5, z: 3.6, rotY: 0 }
    ];
    benchConfigs.forEach((bc) =>
      this.createParkBench(bc.x, plazaTopY, bc.z, bc.rotY, woodMat, darkWoodMat)
    );

    const lampCorners = [
      { x: -11.0, z: -11.0 },
      { x: 11.0, z: -11.0 },
      { x: -11.0, z: 11.0 },
      { x: 11.0, z: 11.0 },
      { x: -4.2, z: 11.5 },
      { x: 4.2, z: 11.5 },
      { x: -11.5, z: -4.2 },
      { x: -11.5, z: 4.2 },
      { x: 11.5, z: -4.2 },
      { x: 11.5, z: 4.2 }
    ];
    lampCorners.forEach((lc, idx) => {
      this.createGardenLamp(lc.x, plazaTopY, lc.z, darkWoodMat);
      if (idx < 4) {
        this.createHstBanner(
          lc.x * 1.18,
          groundY,
          lc.z * 1.18,
          idx % 2 === 0 ? 0x22c55e : 0xfacc15
        );
      }
    });

    const plazaTrees = [
      { x: -13.8, z: -9.5 },
      { x: 13.8, z: -9.5 },
      { x: -13.8, z: 9.5 },
      { x: 13.8, z: 9.5 },
      { x: -9.5, z: 13.8 },
      { x: 9.5, z: 13.8 }
    ];
    const plazaLeafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.8,
      flatShading: true
    });
    plazaTrees.forEach((pt) => {
      const ty = TerrainMath.getHeight(pt.x, pt.z);
      this.createBlockyTree(pt.x, ty, pt.z, 1.05, false, woodMat, plazaLeafMat);
    });
  }

  private buildWayfinderSignpost(
    x: number,
    baseY: number,
    z: number,
    woodMat: THREE.Material,
    goldMat: THREE.Material
  ): void {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), woodMat);
    post.position.y = 1.8;
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), goldMat);
    cap.position.y = 3.65;
    group.add(cap);

    const directions = [
      { label: '▲ UTARA: MERATUS ADVENTURE', bg: '#166534', y: 3.15, rotY: 0 },
      { label: '◀ BARAT: SUNGAI BANUA', bg: '#0369a1', y: 2.65, rotY: Math.PI / 2 },
      { label: '▶ TIMUR: PASAR MURAKATA', bg: '#b45309', y: 2.15, rotY: -Math.PI / 2 },
      { label: '▼ SELATAN: CHALLENGE ISLAND', bg: '#6d28d9', y: 1.65, rotY: Math.PI }
    ];

    directions.forEach((dir) => {
      const c = document.createElement('canvas');
      c.width = 384;
      c.height = 68;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = dir.bg;
        ctx.fillRect(0, 0, 384, 68);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 5;
        ctx.strokeRect(4, 4, 376, 60);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 21px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(dir.label, 192, 42);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAnisotropy;
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.4, 0.1), [
        woodMat,
        woodMat,
        woodMat,
        woodMat,
        faceMat,
        faceMat
      ]);
      board.position.y = dir.y;
      board.rotation.y = dir.rotY;
      group.add(board);
    });

    this.buildTarget.add(group);
    this.physics.addCylinder(x, z, 0.35, baseY, baseY + 3.8);
  }

  private createParkBench(
    x: number,
    baseY: number,
    z: number,
    rotY: number,
    woodMat: THREE.Material,
    legMat: THREE.Material
  ): void {
    const bench = new THREE.Group();
    bench.position.set(x, baseY, z);
    bench.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.68), woodMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    seat.receiveShadow = true;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.14), woodMat);
    back.position.set(0, 0.84, -0.28);
    back.castShadow = true;
    bench.add(back);

    [-0.82, 0.82].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.58), legMat);
      leg.position.set(lx, 0.26, 0);
      bench.add(leg);
    });

    this.buildTarget.add(bench);
    this.physics.addCylinder(x, z, 0.85, baseY, baseY + 1.0);
  }

  private createGardenLamp(
    x: number,
    baseY: number,
    z: number,
    postMat: THREE.Material
  ): void {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 0.24), postMat);
    pole.position.set(x, baseY + 1.55, z);
    pole.castShadow = true;
    this.buildTarget.add(pole);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.62), postMat);
    cap.position.set(x, baseY + 3.45, z);
    this.buildTarget.add(cap);

    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.52, 0.46),
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.9
      })
    );
    glow.position.set(x, baseY + 3.12, z);
    this.buildTarget.add(glow);

    this.physics.addCylinder(x, z, 0.24, baseY, baseY + 3.5);
  }

  private createHstBanner(x: number, baseY: number, z: number, flagHex: number): void {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 6), poleMat);
    pole.position.set(x, baseY + 2.6, z);
    this.buildTarget.add(pole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.5, 0.82),
      new THREE.MeshStandardMaterial({
        color: flagHex,
        roughness: 0.6,
        side: THREE.DoubleSide
      })
    );
    flag.position.set(x, baseY + 3.6, z + 0.45);
    flag.userData = { phase: Math.random() * Math.PI * 2 };
    this.buildTarget.add(flag);
    this.banners.push(flag);

    this.physics.addCylinder(x, z, 0.18, baseY, baseY + 5.2);
  }

  private buildFourAdventurePortals(): void {
    const portalConfigs: Array<{
      id: string;
      name: string;
      subtitle: string;
      x: number;
      z: number;
      rotY: number;
      interactive?: boolean;
      targetWorld?: WorldId;
      interactTitle?: string;
      interactSub?: string;
      pillarColor: number;
      trimColor: number;
      roofColor: number;
      portalColor: number;
      signBg: string;
      signBorder: string;
      signTitle: string;
      signSub: string;
      theme: 'meratus' | 'sungai' | 'pasar' | 'challenge';
    }> = [
      {
        id: 'meratus',
        name: 'MERATUS ADVENTURE',
        subtitle: 'HUTAN & PEGUNUNGAN MERATUS',
        x: 0,
        z: -40,
        rotY: 0,
        interactive: true,
        targetWorld: 'meratus',
        interactTitle: 'MASUK MERATUS ADVENTURE',
        interactSub: 'Sentuh / Tekan [E] untuk masuk portal',
        pillarColor: 0x475569,
        trimColor: 0x22c55e,
        roofColor: 0x15803d,
        portalColor: 0x34d399,
        signBg: '#14532d',
        signBorder: '#4ade80',
        signTitle: '#fef08a',
        signSub: '#bbf7d0',
        theme: 'meratus'
      },
      {
        id: 'sungai',
        name: 'SUNGAI BANUA',
        subtitle: 'SUNGAI & LINGKUNGAN ALAM',
        x: -39,
        z: 0,
        rotY: Math.PI / 2,
        pillarColor: 0x854d0e,
        trimColor: 0x38bdf8,
        roofColor: 0x0284c7,
        portalColor: 0x22d3ee,
        signBg: '#0c4a6e',
        signBorder: '#38bdf8',
        signTitle: '#e0f2fe',
        signSub: '#7dd3fc',
        theme: 'sungai'
      },
      {
        id: 'pasar',
        name: 'PASAR MURAKATA',
        subtitle: 'PASAR & EKONOMI BANUA',
        x: 40,
        z: 0,
        rotY: -Math.PI / 2,
        interactive: true,
        targetWorld: 'pasar',
        interactTitle: 'MASUK PASAR MURAKATA',
        interactSub: 'Sentuh / Tekan [E] untuk masuk portal',
        pillarColor: 0x9a3412,
        trimColor: 0xfacc15,
        roofColor: 0xd97706,
        portalColor: 0xfbbf24,
        signBg: '#78350f',
        signBorder: '#facc15',
        signTitle: '#fef08a',
        signSub: '#fde68a',
        theme: 'pasar'
      },
      {
        id: 'challenge',
        name: 'CHALLENGE ISLAND',
        subtitle: 'TEKA-TEKI & RINTANGAN',
        x: 0,
        z: 41,
        rotY: Math.PI,
        pillarColor: 0x312e81,
        trimColor: 0xf97316,
        roofColor: 0x7c3aed,
        portalColor: 0xc084fc,
        signBg: '#3b0764',
        signBorder: '#f97316',
        signTitle: '#fde047',
        signSub: '#e9d5ff',
        theme: 'challenge'
      }
    ];

    portalConfigs.forEach((cfg) => this.createAdventurePortal(cfg));
  }

  private createAdventurePortal(cfg: {
    id: string;
    name: string;
    subtitle: string;
    x: number;
    z: number;
    rotY: number;
    interactive?: boolean;
    targetWorld?: WorldId;
    interactTitle?: string;
    interactSub?: string;
    pillarColor: number;
    trimColor: number;
    roofColor: number;
    portalColor: number;
    signBg: string;
    signBorder: string;
    signTitle: string;
    signSub: string;
    theme: 'meratus' | 'sungai' | 'pasar' | 'challenge';
  }): void {
    const baseY = TerrainMath.getHeight(cfg.x, cfg.z);
    const group = new THREE.Group();
    group.position.set(cfg.x, baseY, cfg.z);
    group.rotation.y = cfg.rotY;

    const pillarMat = new THREE.MeshStandardMaterial({
      color: cfg.pillarColor,
      roughness: 0.82
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: cfg.trimColor, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: cfg.roofColor, roughness: 0.72 });

    const pad = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.45, 5.2), pillarMat);
    pad.position.y = 0.22;
    pad.receiveShadow = true;
    group.add(pad);

    const padAccent = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 2.8), trimMat);
    padAccent.position.y = 0.46;
    group.add(padAccent);

    const isEW = Math.abs(Math.sin(cfg.rotY)) > 0.5;
    const halfX = isEW ? 2.7 : 4.6;
    const halfZ = isEW ? 4.6 : 2.7;
    this.physics.addBox(
      cfg.x - halfX,
      cfg.x + halfX,
      baseY - 0.5,
      baseY + 0.46,
      cfg.z - halfZ,
      cfg.z + halfZ,
      true
    );

    [-3.4, 3.4].forEach((lx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.2, 1.15), pillarMat);
      col.position.set(lx, 3.5, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 1.42), trimMat);
      cap.position.set(lx, 6.4, 0);
      group.add(cap);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.7, 1.42), trimMat);
      foot.position.set(lx, 0.8, 0);
      group.add(foot);

      const wx = cfg.x + lx * Math.cos(cfg.rotY);
      const wz = cfg.z - lx * Math.sin(cfg.rotY);
      this.physics.addCylinder(wx, wz, 0.78, baseY, baseY + 6.8);
    });

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.9, 1.4), pillarMat);
    lintel.position.set(0, 6.95, 0);
    lintel.castShadow = true;
    group.add(lintel);

    const emblemPivot = new THREE.Group();
    emblemPivot.position.set(0, 9.25, 0);

    if (cfg.theme === 'meratus') {
      const foliage1 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.75, 2.2), roofMat);
      foliage1.position.set(0, 7.65, 0);
      foliage1.castShadow = true;
      group.add(foliage1);

      [-2.75, 2.75].forEach((vx) => {
        const vine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.42), trimMat);
        vine.position.set(vx, 5.2, 0.55);
        group.add(vine);
      });

      const m1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.8, 4), roofMat);
      m1.position.set(-0.55, 0, 0);
      const m2 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.35, 4), trimMat);
      m2.position.set(0.65, -0.2, 0);
      emblemPivot.add(m1, m2);
    } else if (cfg.theme === 'sungai') {
      const waveRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.6, 2.1), roofMat);
      waveRoof.position.set(0, 7.55, 0);
      waveRoof.castShadow = true;
      group.add(waveRoof);

      [-2.8, 0, 2.8].forEach((wx) => {
        const crest = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 1.4), trimMat);
        crest.position.set(wx, 8.0, 0);
        group.add(crest);
      });

      const dropIcon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45
        })
      );
      dropIcon.scale.set(0.85, 1.25, 0.85);
      emblemPivot.add(dropIcon);
    } else if (cfg.theme === 'pasar') {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 2.4), roofMat);
      r1.position.set(0, 7.55, 0);
      r1.castShadow = true;
      group.add(r1);

      const r2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 1.6), trimMat);
      r2.position.set(0, 8.08, 0);
      group.add(r2);

      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.28, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 0.4,
          metalness: 0.35
        })
      );
      coin.rotation.x = Math.PI / 2;
      emblemPivot.add(coin);
    } else {
      const fort = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.7, 2.1), roofMat);
      fort.position.set(0, 7.6, 0);
      fort.castShadow = true;
      group.add(fort);

      [-3.6, -1.2, 1.2, 3.6].forEach((bx) => {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 1.3), trimMat);
        merlon.position.set(bx, 8.2, 0);
        group.add(merlon);
      });

      const cubeIcon = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.15, 1.15),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xc084fc,
          emissiveIntensity: 0.5
        })
      );
      cubeIcon.rotation.set(0.6, 0.6, 0);
      emblemPivot.add(cubeIcon);
    }

    group.add(emblemPivot);

    const signTex = this.createSignTexture(
      cfg.name,
      cfg.subtitle,
      cfg.signBg,
      cfg.signBorder,
      cfg.signTitle,
      cfg.signSub
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.6, 0.2), [
      pillarMat,
      pillarMat,
      pillarMat,
      pillarMat,
      signMat,
      signMat
    ]);
    signMesh.position.set(0, 6.2, 0.78);
    group.add(signMesh);

    const curtainMat = new THREE.MeshStandardMaterial({
      color: cfg.portalColor,
      emissive: cfg.portalColor,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.7), curtainMat);
    curtain.position.set(0, 3.3, 0);
    group.add(curtain);

    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.14, 8, 24),
      new THREE.MeshBasicMaterial({ color: cfg.trimColor, transparent: true, opacity: 0.8 })
    );
    auraRing.position.set(0, 3.35, 0.08);
    group.add(auraRing);

    const sparkGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const sparkMat = new THREE.MeshBasicMaterial({ color: cfg.trimColor });
    const sparks: THREE.Mesh[] = [];
    for (let s = 0; s < 8; s++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      sp.position.set(
        (Math.random() - 0.5) * 4.8,
        0.6 + Math.random() * 5.0,
        (Math.random() - 0.5) * 1.2
      );
      sp.userData = { speed: 1.0 + Math.random() * 1.1 };
      group.add(sp);
      sparks.push(sp);
    }

    this.buildTarget.add(group);
    this.portalAnimations.push({
      emblemPivot,
      curtain,
      auraRing,
      sparks,
      phase: Math.random() * Math.PI * 2
    });
    this.portalZones.push({
      id: cfg.id,
      name: cfg.name,
      x: cfg.x,
      z: cfg.z,
      radius: 5.4,
      interactive: !!cfg.interactive,
      targetWorld: cfg.targetWorld ?? null,
      interactTitle: cfg.interactTitle ?? cfg.name,
      interactSub: cfg.interactSub ?? 'Portal Segera Hadir'
    });
  }

  private buildBridges(): void {
    const riverX = TerrainMath.getRiverCenterX(0);
    this.createWoodenBridge(riverX, 0, 12.4, 4.4, 1.98, 'EW');

    const northRiverX = TerrainMath.getRiverCenterX(-22);
    this.createWoodenBridge(northRiverX, -22, 11.4, 3.4, 1.96, 'EW');

    this.createWoodenBridge(0, 29.0, 12.6, 4.4, 2.04, 'NS');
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
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361b, roughness: 0.9 });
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

    // Tanjakan dua tahap landai agar langkah karakter < stepHeight (0.58)
    [-length / 2 - 0.65, length / 2 + 0.65].forEach((rx) => {
      const rampUpper = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, width), darkWoodMat);
      rampUpper.position.set(rx, deckY - 0.24, 0);
      rampUpper.receiveShadow = true;
      group.add(rampUpper);
    });
    [-length / 2 - 1.65, length / 2 + 1.65].forEach((rx) => {
      const rampLower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, width), darkWoodMat);
      rampLower.position.set(rx, deckY - 0.42, 0);
      rampLower.receiveShadow = true;
      group.add(rampLower);
    });

    const halfL = length / 2 - 0.5;
    const postSteps = [-halfL, -halfL * 0.35, halfL * 0.35, halfL];
    [-width / 2 + 0.16, width / 2 - 0.16].forEach((zOff) => {
      postSteps.forEach((xOff) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.3, 0.3), darkWoodMat);
        post.position.set(xOff, deckY - 0.55, zOff);
        post.castShadow = true;
        group.add(post);
      });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.2, 0.22), darkWoodMat);
      rail.position.set(0, deckY + 0.96, zOff);
      rail.castShadow = true;
      group.add(rail);
    });

    this.buildTarget.add(group);

    if (isEW) {
      this.physics.addBox(
        cx - length / 2 - 2.2,
        cx + length / 2 + 2.2,
        deckY - 0.8,
        deckY - 0.31,
        cz - width / 2,
        cz + width / 2,
        true
      );
      this.physics.addBox(
        cx - length / 2 - 1.3,
        cx + length / 2 + 1.3,
        deckY - 0.6,
        deckY - 0.12,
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
        deckY - 0.8,
        deckY - 0.31,
        cz - length / 2 - 2.2,
        cz + length / 2 + 2.2,
        true
      );
      this.physics.addBox(
        cx - width / 2,
        cx + width / 2,
        deckY - 0.6,
        deckY - 0.12,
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

  private buildBanuaHousesAndMarket(): void {
    const houses = [
      { x: 24.5, z: 22.0, rotY: -Math.PI * 0.75, roofColor: 0x15803d, wallColor: 0xfef3c7 },
      { x: 16.5, z: 26.5, rotY: -Math.PI * 0.85, roofColor: 0xb45309, wallColor: 0xfde68a },
      { x: 31.5, z: 14.5, rotY: -Math.PI * 0.55, roofColor: 0x0f766e, wallColor: 0xe7e5e4 },
      { x: -16.0, z: 22.5, rotY: Math.PI * 0.75, roofColor: 0x166534, wallColor: 0xfef3c7 }
    ];
    houses.forEach((h) => this.createBanuaHouse(h.x, h.z, h.rotY, h.roofColor, h.wallColor));

    const stalls = [
      { x: 22.5, z: -6.4, rotY: 0, canopyColor: 0xef4444 },
      { x: 29.5, z: -6.4, rotY: 0, canopyColor: 0xf59e0b },
      { x: 22.5, z: 6.4, rotY: Math.PI, canopyColor: 0x10b981 },
      { x: 29.5, z: 6.4, rotY: Math.PI, canopyColor: 0x3b82f6 }
    ];
    stalls.forEach((s) => this.createMarketStall(s.x, s.z, s.rotY, s.canopyColor));
  }

  private createBanuaHouse(
    x: number,
    z: number,
    rotY: number,
    roofHex: number,
    wallHex: number
  ): void {
    const baseY = TerrainMath.getHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    group.rotation.y = rotY;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.9 });
    const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.82 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.74 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35
    });

    const stiltBase = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.9, 5.4), woodMat);
    stiltBase.position.y = 0.45;
    stiltBase.castShadow = true;
    stiltBase.receiveShadow = true;
    group.add(stiltBase);

    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.0, 4.6), wallMat);
    body.position.y = 2.4;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.14), woodMat);
    door.position.set(0, 1.85, 2.34);
    group.add(door);

    [-1.7, 1.7].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.14), winMat);
      win.position.set(wx, 2.45, 2.34);
      group.add(win);
    });

    const lowerRoof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.55, 6.0), roofMat);
    lowerRoof.position.y = 4.1;
    lowerRoof.castShadow = true;
    group.add(lowerRoof);

    const midRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.1, 4.2), roofMat);
    midRoof.position.y = 4.9;
    midRoof.castShadow = true;
    group.add(midRoof);

    const highRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 2.4), roofMat);
    highRoof.position.y = 6.05;
    highRoof.castShadow = true;
    group.add(highRoof);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 0.45), goldMat);
    crest.position.y = 6.85;
    group.add(crest);

    this.buildTarget.add(group);
    this.physics.addBox(x - 3.2, x + 3.2, baseY - 0.5, baseY + 6.8, z - 3.0, z + 3.0, false);
  }

  private createMarketStall(x: number, z: number, rotY: number, canopyHex: number): void {
    const baseY = TerrainMath.getHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    group.rotation.y = rotY;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.88 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.7 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.72 });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.8), woodMat);
    counter.position.y = 0.5;
    counter.castShadow = true;
    counter.receiveShadow = true;
    group.add(counter);

    const goodsColors = [0xfacc15, 0x22c55e, 0xf97316, 0xef4444];
    for (let i = 0; i < 4; i++) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.38, 0.62),
        new THREE.MeshStandardMaterial({ color: goodsColors[i] })
      );
      crate.position.set(-1.2 + i * 0.8, 1.18, 0);
      group.add(crate);
    }

    [
      [-1.75, -0.78],
      [1.75, -0.78],
      [-1.75, 0.78],
      [1.75, 0.78]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.18), woodMat);
      post.position.set(px, 1.38, pz);
      group.add(post);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.25, 2.4), canopyMat);
    roof.position.y = 2.82;
    roof.rotation.x = 0.08;
    roof.castShadow = true;
    group.add(roof);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.18, 0.5), stripeMat);
    stripe.position.set(0, 2.75, 1.05);
    group.add(stripe);

    this.buildTarget.add(group);
    this.physics.addBox(x - 2.0, x + 2.0, baseY - 0.4, baseY + 2.8, z - 1.1, z + 1.1, false);
  }

  private buildLookoutHillGazebo(): void {
    const gx = 26.5;
    const gz = -24.5;
    const baseY = TerrainMath.getHeight(gx, gz);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.86 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });

    const group = new THREE.Group();
    group.position.set(gx, baseY, gz);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.44, 5.6), woodMat);
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    group.add(deck);
    this.physics.addBox(gx - 2.8, gx + 2.8, baseY - 0.5, baseY + 0.44, gz - 2.8, gz + 2.8, true);

    [
      [-2.35, -2.35],
      [2.35, -2.35],
      [-2.35, 2.35],
      [2.35, 2.35]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), woodMat);
      post.position.set(px, 2.2, pz);
      post.castShadow = true;
      group.add(post);
      this.physics.addCylinder(gx + px, gz + pz, 0.28, baseY, baseY + 4.0);
    });

    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.52, 6.6), roofMat);
    roof1.position.y = 4.15;
    roof1.castShadow = true;
    group.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.65, 4.0), roofMat);
    roof2.position.y = 4.7;
    group.add(roof2);

    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), goldMat);
    finial.position.y = 5.28;
    group.add(finial);

    this.buildTarget.add(group);
  }

  private buildForestAndNature(): void {
    let seed = 19591224;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x784726, roughness: 0.92 });
    const darkTrunkMat = new THREE.MeshStandardMaterial({ color: 0x57331a, roughness: 0.94 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.82, flatShading: true })
    ];

    const isBlocked = (tx: number, tz: number): boolean => {
      if (Math.hypot(tx, tz) < 16.5) return true;
      if (Math.hypot(tx, tz + 40) < 9.5) return true;
      if (Math.hypot(tx + 39, tz) < 9.5) return true;
      if (Math.hypot(tx - 40, tz) < 10.5) return true;
      if (Math.hypot(tx, tz - 41) < 9.5) return true;
      if (Math.hypot(tx - 26.5, tz + 24.5) < 6.5) return true;
      if (Math.hypot(tx - 24.0, tz - 22.0) < 12.0) return true;
      if (Math.hypot(tx + 16.0, tz - 22.5) < 6.5) return true;
      if (tx > 16 && tx < 35 && Math.abs(tz) < 10.5) return true;
      if (
        Math.abs(tx - TerrainMath.getRiverCenterX(tz)) <
        TerrainMath.getRiverHalfWidth(tz) + 2.8
      ) {
        return true;
      }
      if (TerrainMath.getPathInfluence(tx, tz) > 0.14) return true;
      return false;
    };

    let count = 0;
    let tries = 0;
    while (count < 56 && tries < 650) {
      tries++;
      const tx = (rand() - 0.5) * 98;
      const tz = (rand() - 0.5) * 94;
      if (Math.hypot(tx, tz) > 51.5) continue;
      if (tz < -42) continue;
      if (isBlocked(tx, tz)) continue;

      const ty = TerrainMath.getHeight(tx, tz);
      if (ty < 0.9 || ty > 6.4) continue;

      const scale = 0.88 + rand() * 0.62;
      const tall = rand() > 0.55;
      const tMat = rand() > 0.5 ? trunkMat : darkTrunkMat;
      const lMat = leafMats[Math.floor(rand() * leafMats.length)];
      this.createBlockyTree(tx, ty, tz, scale, tall, tMat, lMat);
      count++;
    }

    const palmAngles = [0.45, 0.95, 1.85, 2.45, 3.65, 4.25, 5.25, 5.85];
    palmAngles.forEach((ang) => {
      const pr = 52.5;
      const px = Math.cos(ang) * pr;
      const pz = Math.sin(ang) * pr;
      if (pz < -34) return;
      const py = TerrainMath.getHeight(px, pz);
      if (py > 0.5) this.createPalmTree(px, py, pz, trunkMat, leafMats[1]);
    });

    const bushGeo = new THREE.BoxGeometry(1.15, 0.68, 1.15);
    const flowerColors = [0xfef08a, 0xf97316, 0xf472b6, 0xffffff, 0x38bdf8];
    const flowerMats = flowerColors.map((c) => new THREE.MeshStandardMaterial({ color: c }));
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
    const flowerGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const stemGeo = new THREE.BoxGeometry(0.08, 0.28, 0.08);

    for (let i = 0; i < 72; i++) {
      const fx = (rand() - 0.5) * 90;
      const fz = (rand() - 0.5) * 86;
      if (Math.hypot(fx, fz) < 15.0 || Math.hypot(fx, fz) > 51.0) continue;
      if (TerrainMath.getPathInfluence(fx, fz) > 0.2) continue;
      const fy = TerrainMath.getHeight(fx, fz);
      if (fy < 0.9 || fy > 5.8) continue;

      if (i < 24) {
        const bush = new THREE.Mesh(bushGeo, leafMats[i % leafMats.length]);
        bush.position.set(fx, fy + 0.28, fz);
        this.buildTarget.add(bush);
      } else {
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(fx, fy + 0.14, fz);
        this.buildTarget.add(stem);

        const petal = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
        petal.position.set(fx, fy + 0.32, fz);
        this.buildTarget.add(petal);
      }
    }
  }

  private createBlockyTree(
    x: number,
    y: number,
    z: number,
    scale: number,
    isTall: boolean,
    trunkMat: THREE.Material,
    leafMat: THREE.Material
  ): void {
    const group = new THREE.Group();
    const trunkH = (isTall ? 4.0 : 2.9) * scale;
    const trunkW = (isTall ? 0.64 : 0.55) * scale;

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(trunkW, trunkH, trunkW), trunkMat);
    trunk.position.y = trunkH / 2 - 0.15;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    const crown1 = new THREE.Mesh(
      new THREE.BoxGeometry(3.1 * scale, 1.8 * scale, 3.1 * scale),
      leafMat
    );
    crown1.position.y = trunkH + 0.65 * scale;
    crown1.castShadow = true;
    group.add(crown1);

    const crown2 = new THREE.Mesh(
      new THREE.BoxGeometry(2.0 * scale, 1.15 * scale, 2.0 * scale),
      leafMat
    );
    crown2.position.y = trunkH + 1.85 * scale;
    group.add(crown2);

    group.position.set(x, y, z);
    this.buildTarget.add(group);
    this.physics.addCylinder(x, z, trunkW * 0.65, y - 0.5, y + trunkH + 1.0);
  }

  private createPalmTree(
    x: number,
    y: number,
    z: number,
    trunkMat: THREE.Material,
    leafMat: THREE.Material
  ): void {
    const group = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.46 - s * 0.04, 1.05, 0.46 - s * 0.04),
        trunkMat
      );
      seg.position.set(s * 0.16, 0.5 + s * 0.95, 0);
      seg.castShadow = true;
      group.add(seg);
    }
    const topX = 0.72;
    const topY = 5.1;
    for (let f = 0; f < 4; f++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 0.75), leafMat);
      const ang = (f * Math.PI) / 2;
      frond.position.set(topX + Math.cos(ang) * 1.1, topY, Math.sin(ang) * 1.1);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.22;
      group.add(frond);
    }
    group.position.set(x, y, z);
    this.buildTarget.add(group);
    this.physics.addCylinder(x, z, 0.4, y - 0.5, y + 5.0);
  }

  private buildSteppingRocksAndDecor(): void {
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
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.88 });

    const rz = 14.0;
    const rCenterX = TerrainMath.getRiverCenterX(rz);
    [-2.5, -0.8, 0.9, 2.5].forEach((ox, idx) => {
      const sx = rCenterX + ox;
      const sz = rz + (idx % 2 === 0 ? 0.35 : -0.35);
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.9, 0.88, 7), rockMat);
      stone.position.set(sx, GAME_CONFIG.waterLevel - 0.14, sz);
      stone.receiveShadow = true;
      this.buildTarget.add(stone);
      this.physics.addBox(
        sx - 0.75,
        sx + 0.75,
        -0.5,
        GAME_CONFIG.waterLevel + 0.3,
        sz - 0.75,
        sz + 0.75,
        true
      );
    });

    const dockZ = -11.0;
    const dockX = TerrainMath.getRiverCenterX(dockZ) + 4.4;
    const dockGroundY = TerrainMath.getHeight(dockX, dockZ);
    const dockY = Math.max(0.86, dockGroundY + 0.16);
    const dock = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 3.2), woodMat);
    dock.position.set(dockX, dockY, dockZ);
    dock.castShadow = true;
    dock.receiveShadow = true;
    this.buildTarget.add(dock);
    this.physics.addBox(
      dockX - 1.8,
      dockX + 1.8,
      -0.5,
      dockY + 0.13,
      dockZ - 1.6,
      dockZ + 1.6,
      true
    );

    const jukung = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.45, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x9a3412 })
    );
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.14, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15 })
    );
    trim.position.y = 0.24;
    jukung.add(hull, trim);
    jukung.position.set(dockX - 3.1, GAME_CONFIG.waterLevel + 0.15, dockZ);
    jukung.rotation.y = 0.18;
    this.buildTarget.add(jukung);

    const boulders = [
      { x: -16, z: -28, w: 2.2, h: 1.5, d: 2.0 },
      { x: -29, z: -14, w: 2.4, h: 1.7, d: 2.2 },
      { x: 15, z: -30, w: 2.1, h: 1.4, d: 1.9 },
      { x: -14, z: 32, w: 2.2, h: 1.5, d: 2.1 },
      { x: 14, z: 34, w: 2.0, h: 1.3, d: 1.9 }
    ];
    boulders.forEach((b, idx) => {
      const by = TerrainMath.getHeight(b.x, b.z);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        idx % 2 === 0 ? rockMat : darkRockMat
      );
      mesh.position.set(b.x, by + b.h * 0.4, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.buildTarget.add(mesh);
      this.physics.addBox(
        b.x - b.w / 2,
        b.x + b.w / 2,
        by - 0.5,
        by + b.h * 0.9,
        b.z - b.d / 2,
        b.z + b.d / 2,
        true
      );
    });
  }

  private buildCloudsAndAtmosphere(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      flatShading: true
    });

    for (let i = 0; i < 14; i++) {
      const cloudGroup = new THREE.Group();
      const blocks = 2 + Math.floor(Math.random() * 3);
      for (let b = 0; b < blocks; b++) {
        const w = 5.5 + Math.random() * 6.5;
        const h = 1.8 + Math.random() * 1.5;
        const d = 4.0 + Math.random() * 4.0;
        const puff = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cloudMat);
        puff.position.set(
          (b - blocks / 2) * 3.8,
          Math.random() * 0.8,
          (Math.random() - 0.5) * 2.4
        );
        cloudGroup.add(puff);
      }
      cloudGroup.position.set(
        (Math.random() - 0.5) * 190,
        28 + Math.random() * 14,
        (Math.random() - 0.5) * 190
      );
      cloudGroup.userData.speed = 0.6 + Math.random() * 0.9;
      this.buildTarget.add(cloudGroup);
      this.clouds.push(cloudGroup);
    }

    const count = 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 1] = 2.4 + Math.random() * 6.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 86;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.26,
      transparent: true,
      opacity: 0.72
    });
    this.floatingMotes = new THREE.Points(moteGeo, moteMat);
    this.buildTarget.add(this.floatingMotes);
  }

  public update(dt: number, elapsedTime: number): void {
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.position.x += (c.userData.speed as number) * dt;
      if (c.position.x > 110) c.position.x = -110;
    }

    if (this.riverMesh) {
      this.riverMesh.position.y = GAME_CONFIG.waterLevel + Math.sin(elapsedTime * 2.2) * 0.03;
    }
    if (this.oceanMesh) {
      this.oceanMesh.position.y = GAME_CONFIG.oceanLevel + Math.sin(elapsedTime * 1.4) * 0.08;
    }

    for (let i = 0; i < this.waterfallDrops.length; i++) {
      const d = this.waterfallDrops[i];
      d.position.y -= (d.userData.speed as number) * dt;
      if (d.position.y < GAME_CONFIG.waterLevel) {
        d.position.y = d.userData.maxY as number;
      }
    }

    if (this.fountainCrystal) {
      this.fountainCrystal.rotation.y = elapsedTime * 1.3;
      this.fountainCrystal.position.y = 3.65 + Math.sin(elapsedTime * 2.5) * 0.14;
    }
    if (this.hstMonument) {
      this.hstMonument.finialMesh.rotation.y = elapsedTime * 0.75;
    }
    for (let i = 0; i < this.fountainDrops.length; i++) {
      const fd = this.fountainDrops[i];
      const t = (elapsedTime * 1.2 + (fd.userData.phase as number)) % 1.0;
      const r = 0.25 + t * 1.65;
      const arcY = (fd.userData.baseY as number) + (4.2 * t - 5.4 * t * t);
      fd.position.set(
        (fd.userData.originX as number) + Math.cos(fd.userData.angle as number) * r,
        arcY,
        (fd.userData.originZ as number) + Math.sin(fd.userData.angle as number) * r
      );
    }

    for (let i = 0; i < this.portalAnimations.length; i++) {
      const pa = this.portalAnimations[i];
      pa.emblemPivot.rotation.y = elapsedTime * 1.15 + pa.phase;
      pa.emblemPivot.position.y = 9.25 + Math.sin(elapsedTime * 2.2 + pa.phase) * 0.2;
      pa.auraRing.rotation.z = elapsedTime * 0.9 + pa.phase;
      pa.curtain.material.opacity = 0.34 + Math.sin(elapsedTime * 3.0 + pa.phase) * 0.12;

      for (let s = 0; s < pa.sparks.length; s++) {
        const sp = pa.sparks[s];
        sp.position.y += (sp.userData.speed as number) * dt;
        sp.rotation.y += 2.0 * dt;
        if (sp.position.y > 5.8) sp.position.y = 0.65;
      }
    }

    for (let i = 0; i < this.banners.length; i++) {
      const b = this.banners[i];
      b.rotation.y = Math.sin(elapsedTime * 2.4 + (b.userData.phase as number)) * 0.22;
    }

    if (this.floatingMotes) {
      this.floatingMotes.position.y = Math.sin(elapsedTime * 0.9) * 0.35;
    }
  }
}
