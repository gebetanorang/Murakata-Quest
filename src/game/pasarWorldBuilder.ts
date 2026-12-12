import * as THREE from 'three';
import { GAME_CONFIG } from './config';
import type { PasarEconomyState } from './pasarEconomy';
import { buildPasarNpcs, updatePasarNpcs, type PasarNpcRef } from './pasarNpcBuilder';
import {
  buildPasarPaket3Props,
  updatePasarPaket3Visuals,
  type PasarPaket3Handles
} from './pasarPaket3Props';
import {
  buildPasarPaket4Props,
  updatePasarPaket4Visuals,
  type PasarPaket4Handles
} from './pasarPaket4Props';
import { buildPasarFiveZones, type PasarBuildStats } from './pasarZonesBuilder';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';
import type { PortalZone } from './worldBuilder';

interface PasarPortalAnim {
  emblemPivot: THREE.Group;
  curtain: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  auraRing: THREE.Mesh;
  sparks: THREE.Mesh[];
  phase: number;
}

/**
 * BUILD 0.5A — Kerangka Dasar Dunia PASAR MURAKATA (Pasar & Ekonomi Banua).
 * Gaya 3D low-poly/blocky konsisten dengan MURAKATA QUEST dengan suasana hangat pasar tradisional
 * Kalimantan Selatan. Menyediakan area lapang siap bangun untuk kios & misi pada build berikutnya.
 */
export class PasarWorldBuilder {
  private physics: PhysicsSystem;
  private maxAnisotropy: number;

  public root: THREE.Group;
  public portalZones: PortalZone[] = [];
  public zoneStats: PasarBuildStats | null = null;
  public npcs: PasarNpcRef[] = [];
  public paket3Handles: PasarPaket3Handles | null = null;
  public paket4Handles: PasarPaket4Handles | null = null;
  public _playerPosRef: THREE.Vector3 | null = null;
  public _economyStateRef: PasarEconomyState | null = null;

  private clouds: THREE.Group[] = [];
  private banners: THREE.Mesh[] = [];
  private portalAnimations: PasarPortalAnim[] = [];

  constructor(physics: PhysicsSystem, maxAnisotropy = 4) {
    this.physics = physics;
    this.maxAnisotropy = maxAnisotropy;
    this.root = new THREE.Group();
    this.root.name = 'PasarMurakataRoot';
  }

  public buildAll(): void {
    const prevWorld = TerrainMath.activeWorld;
    TerrainMath.setActiveWorld('pasar');

    this.buildTerrainAndWater();
    this.buildLocalLightingAccent();
    this.buildSpawnPlazaAndOpenLots();
    this.buildIdentityArchAndSignboard();
    this.buildReturnPortal();
    if (this.npcs.length === 0) {
      this.npcs = buildPasarNpcs(this.root, this.physics, this.maxAnisotropy);
    }
    if (!this.paket3Handles) {
      this.paket3Handles = buildPasarPaket3Props(this.root, this.physics, this.maxAnisotropy);
    }
    if (!this.paket4Handles) {
      this.paket4Handles = buildPasarPaket4Props(this.root, this.physics, this.maxAnisotropy);
    }
    this.buildPerimeterAndBackdrop();
    this.buildClouds();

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
    canvas.width = 640;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

      ctx.fillStyle = titleHex;
      ctx.font = 'bold 46px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, canvas.width / 2, 72);

      ctx.fillStyle = subHex;
      ctx.font = 'bold 26px Nunito, sans-serif';
      ctx.fillText(subtitle, canvas.width / 2, 128);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private buildTerrainAndWater(): void {
    const size = 148;
    const segments = 96;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const colors: number[] = [];
    const color = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = TerrainMath.getPasarHeight(x, z);
      posAttr.setY(i, y);

      const distCenter = Math.hypot(x, z);
      const pathInf = TerrainMath.getPasarPathInfluence(x, z);
      const inCentralPlaza = Math.hypot(x, z + 4) < 10.5;
      const inArrivalPlaza = Math.hypot(x, z - 22.0) < 6.8;

      if (y < 0.25 || distCenter > 57.0) {
        // Tepian tanah pasir/tanggul sungai Banua
        color.setHex(0xdcc592);
      } else if (inCentralPlaza || inArrivalPlaza) {
        // Pelataran utama terakota hangat
        const checker = (Math.floor(x * 0.5) + Math.floor(z * 0.5)) % 2 === 0;
        color.setHex(checker ? 0xe5c38b : 0xdcb478);
      } else if (pathInf > 0.28) {
        // Jalur koridor utama pasar
        color.setHex(0xd4ad76);
      } else if (distCenter < 42.0) {
        // Lahan lapang siap bangun pasar tradisional (tanah padat bersih)
        const subtle = Math.sin(x * 0.22) * Math.cos(z * 0.22);
        color.setHex(subtle > 0.25 ? 0xcab082 : subtle < -0.25 ? 0xbfa374 : 0xc5aa7b);
      } else {
        // Sabuk hijau rumput tropis di sekeliling perimeter luar
        const n = Math.sin(x * 0.24) * Math.cos(z * 0.24);
        color.setHex(n > 0 ? 0x67b859 : 0x56a34b);
      }

      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.root.add(terrainMesh);

    // Perairan kanal/sungai luas di sekeliling batas luar pulau pasar
    const waterGeo = new THREE.PlaneGeometry(420, 420, 16, 16);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.08,
      flatShading: true
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = GAME_CONFIG.oceanLevel;
    this.root.add(waterMesh);
  }

  private buildLocalLightingAccent(): void {
    // Aksen cahaya terang & hangat khusus Pasar Murakata (ditempatkan di root agar tidak memengaruhi Hub World / Meratus)
    const warmFill = new THREE.HemisphereLight(0xfffbeb, 0xa16207, 0.32);
    warmFill.position.set(0, 42, 0);
    this.root.add(warmFill);
  }

  private buildSpawnPlazaAndOpenLots(): void {
    const baseY = TerrainMath.getPasarHeight(0, 22.0);

    // 1. Pelataran Kedatangan (Area Spawn di x=0, z=22.0 — berjarak 11 unit dari portal kembali)
    const plazaGroup = new THREE.Group();
    plazaGroup.position.set(0, baseY, 22.0);

    const outerApron = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.0, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82, flatShading: true })
    );
    outerApron.position.y = 0.06;
    outerApron.receiveShadow = true;
    plazaGroup.add(outerApron);

    const innerTile = new THREE.Mesh(
      new THREE.CylinderGeometry(4.75, 4.95, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78, flatShading: true })
    );
    innerTile.position.y = 0.08;
    innerTile.receiveShadow = true;
    plazaGroup.add(innerTile);

    const centerEmblem = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.16, 8),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.52,
        metalness: 0.15,
        flatShading: true
      })
    );
    centerEmblem.position.y = 0.09;
    centerEmblem.receiveShadow = true;
    plazaGroup.add(centerEmblem);

    this.root.add(plazaGroup);

    // 2. Batu tapak penanda jalur dari Portal Kembali (z=33) menuju Pelataran Kedatangan (z=22) dan Gapura (z=12.5)
    const stepMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    const stepZs = [28.5, 26.8, 17.2, 15.2];
    stepZs.forEach((sz) => {
      const sy = TerrainMath.getPasarHeight(0, sz);
      const stone = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 1.15), stepMat);
      stone.position.set(0, sy + 0.04, sz);
      stone.receiveShadow = true;
      this.root.add(stone);
    });

    // 3. BUILD 0.5B: Pengembangan 5 Zona Fisik Pasar Murakata di atas lahan siap bangun 0.5A
    this.zoneStats = buildPasarFiveZones(this.root, this.physics, this.maxAnisotropy);

    // 4. Penanda pusat lapangan pasar (Bundaran Datar di x=0, z=-4 — ruang terbuka)
    const centerY = TerrainMath.getPasarHeight(0, -4);
    const centerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.5, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.78, flatShading: true })
    );
    centerRing.position.set(0, centerY + 0.05, -4);
    centerRing.receiveShadow = true;
    this.root.add(centerRing);

    const centerInner = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.3, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, flatShading: true })
    );
    centerInner.position.set(0, centerY + 0.06, -4);
    centerInner.receiveShadow = true;
    this.root.add(centerInner);
  }

  private buildIdentityArchAndSignboard(): void {
    // Gapura Identitas Utama tepat di depan area spawn (x=0, z=12.5) menghadap Selatan (ke arah pemain spawn)
    const gx = 0;
    const gz = 12.5;
    const baseY = TerrainMath.getPasarHeight(gx, gz);

    const group = new THREE.Group();
    group.name = 'PasarIdentityLandmark';
    group.position.set(gx, baseY, gz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
      metalness: 0.28
    });
    const roofPrimaryMat = new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      roughness: 0.72,
      flatShading: true
    });
    const roofTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.65,
      flatShading: true
    });
    const bannerYellowMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    const bannerRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.7,
      side: THREE.DoubleSide
    });

    // Pilar kiri & kanan dengan lebar lintasan lega (7.8 unit)
    [-4.3, 4.3].forEach((px, idx) => {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 1.75), stoneMat);
      plinth.position.set(px, 0.425, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const column = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1), woodMat);
      column.position.set(px, 3.8, 0);
      column.castShadow = true;
      group.add(column);

      const collar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 1.42), goldMat);
      collar.position.set(px, 6.8, 0);
      group.add(collar);

      // Lentera gantung kuning hangat pada sisi dalam pilar
      const lanternBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.62, 0.46),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.45,
          roughness: 0.35
        })
      );
      lanternBody.position.set(px + (px < 0 ? 0.86 : -0.86), 5.3, 0);
      group.add(lanternBody);

      // Umbul-umbul tradisional khas Banua (kuning & merah) di sisi luar pilar
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 2.35),
        idx === 0 ? bannerYellowMat : bannerRedMat
      );
      banner.position.set(px + (px < 0 ? -0.98 : 0.98), 4.7, 0);
      banner.userData = { phase: idx * 1.4 };
      group.add(banner);
      this.banners.push(banner);

      // Collider hanya pada tiang pilar agar lorong tengah dapat dilewati bebas
      this.physics.addCylinder(gx + px, gz, 0.9, baseY, baseY + 7.2);
    });

    // Balok atas & atap bertingkat bergaya tradisional Banjar/Banua
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.9, 1.5), woodMat);
    beam.position.set(0, 7.25, 0);
    beam.castShadow = true;
    group.add(beam);

    const roofLower = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.72, 2.8), roofPrimaryMat);
    roofLower.position.set(0, 8.0, 0);
    roofLower.castShadow = true;
    group.add(roofLower);

    const roofUpper = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.72, 2.0), roofTrimMat);
    roofUpper.position.set(0, 8.72, 0);
    roofUpper.castShadow = true;
    group.add(roofUpper);

    // Puncak bubungan tradisional mini (ornamen silang emas)
    const crest = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.9), goldMat);
    crest.position.set(0, 9.3, 0);
    group.add(crest);

    const spireLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.28), goldMat);
    spireLeft.position.set(-0.35, 9.95, 0);
    spireLeft.rotation.z = -0.35;
    group.add(spireLeft);

    const spireRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.28), goldMat);
    spireRight.position.set(0.35, 9.95, 0);
    spireRight.rotation.z = 0.35;
    group.add(spireRight);

    // Papan Identitas Utama dua sisi: "PASAR MURAKATA" / "Pasar & Ekonomi Banua"
    const signTex = this.createSignTexture(
      'PASAR MURAKATA',
      'Pasar & Ekonomi Banua',
      '#78350f',
      '#facc15',
      '#fef08a',
      '#fde68a'
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.05, 0.26), [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      signMat,
      signMat
    ]);
    signBoard.position.set(0, 6.25, 0.0);
    group.add(signBoard);

    this.root.add(group);
  }

  private buildReturnPortal(): void {
    const px = 0;
    const pz = 33.0;
    const baseY = TerrainMath.getPasarHeight(px, pz);

    const group = new THREE.Group();
    group.name = 'PasarReturnHubPortal';
    group.position.set(px, baseY, pz);
    group.rotation.y = Math.PI;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.84 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
      metalness: 0.22
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.42, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    pad.position.y = 0.21;
    pad.receiveShadow = true;
    group.add(pad);
    this.physics.addBox(px - 4.5, px + 4.5, baseY - 0.5, baseY + 0.42, pz - 2.6, pz + 2.6, true);

    [-3.4, 3.4].forEach((lx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.0, 1.1), pillarMat);
      col.position.set(lx, 3.4, 0);
      col.castShadow = true;
      group.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.45, 1.38), trimMat);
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
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.6, 0.22), [
      pillarMat,
      pillarMat,
      pillarMat,
      pillarMat,
      signMat,
      signMat
    ]);
    signBoard.position.set(0, 6.05, 0.76);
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
    this.portalAnimations.push({
      emblemPivot,
      curtain,
      auraRing,
      sparks,
      phase: 0.5
    });

    this.portalZones.push({
      id: 'return-hub-from-pasar',
      name: 'HUB WORLD — ALUN-ALUN MURAKATA',
      x: px,
      z: pz,
      radius: 5.4,
      interactive: true,
      targetWorld: 'hub',
      interactTitle: 'KEMBALI KE HUB WORLD',
      interactSub: 'Sentuh / Tekan [E] untuk kembali ke Alun-Alun Murakata'
    });
  }

  private buildPerimeterAndBackdrop(): void {
    // 1. Pagar pembatas kayu tradisional rendah di sekeliling batas luar area permainan (r = 52.5)
    const postCount = 36;
    const fenceRadius = 52.5;
    const postGeo = new THREE.BoxGeometry(0.45, 1.45, 0.45);
    const capGeo = new THREE.BoxGeometry(0.58, 0.2, 0.58);
    const railGeo = new THREE.BoxGeometry(9.2, 0.18, 0.16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 });

    for (let i = 0; i < postCount; i++) {
      const angle = (i / postCount) * Math.PI * 2;
      const x = Math.cos(angle) * fenceRadius;
      const z = Math.sin(angle) * fenceRadius;
      const y = TerrainMath.getPasarHeight(x, z);

      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, y + 0.72, z);
      post.castShadow = true;
      this.root.add(post);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(x, y + 1.5, z);
      this.root.add(cap);

      const nextAngle = ((i + 1) / postCount) * Math.PI * 2;
      const nx = Math.cos(nextAngle) * fenceRadius;
      const nz = Math.sin(nextAngle) * fenceRadius;
      const mx = (x + nx) * 0.5;
      const mz = (z + nz) * 0.5;
      const my = TerrainMath.getPasarHeight(mx, mz);
      const railRot = -Math.atan2(nz - z, nx - x);

      const railTop = new THREE.Mesh(railGeo, railMat);
      railTop.position.set(mx, my + 1.05, mz);
      railTop.rotation.y = railRot;
      this.root.add(railTop);

      const railBot = new THREE.Mesh(railGeo, railMat);
      railBot.position.set(mx, my + 0.52, mz);
      railBot.rotation.y = railRot;
      this.root.add(railBot);
    }

    // 2. Pepohonan peneduh low-poly di luar pagar (r = 55..60) agar batas lingkungan terasa alami
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.92 });
    const leafMatA = new THREE.MeshStandardMaterial({
      color: 0x2e8b47,
      roughness: 0.84,
      flatShading: true
    });
    const leafMatB = new THREE.MeshStandardMaterial({
      color: 0x3ea654,
      roughness: 0.84,
      flatShading: true
    });

    const treeAngles = [
      0.15, 0.45, 0.8, 1.15, 1.95, 2.35, 2.75, 3.15, 3.55, 3.95, 4.35, 4.75, 5.15, 5.55, 5.9
    ];
    treeAngles.forEach((ang, idx) => {
      const r = 55.2 + (idx % 3) * 1.4;
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      const ty = TerrainMath.getPasarHeight(tx, tz);
      if (ty < 0.2) return;

      const treeGroup = new THREE.Group();
      treeGroup.position.set(tx, ty, tz);

      const h = 3.2 + (idx % 3) * 0.55;
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.65, h, 0.65), trunkMat);
      trunk.position.y = h * 0.5;
      trunk.castShadow = true;
      treeGroup.add(trunk);

      const crown1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.7, 3.2),
        idx % 2 === 0 ? leafMatA : leafMatB
      );
      crown1.position.y = h + 0.6;
      crown1.castShadow = true;
      treeGroup.add(crown1);

      const crown2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.25, 2.1),
        idx % 2 === 0 ? leafMatB : leafMatA
      );
      crown2.position.y = h + 1.85;
      treeGroup.add(crown2);

      this.root.add(treeGroup);
    });

    // 3. Siluet perbukitan Banua di cakrawala jauh
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x4d9b6a,
      roughness: 0.95,
      flatShading: true
    });
    const farHills = [
      { x: -118, z: -115, r: 28, h: 22 },
      { x: 0, z: -135, r: 36, h: 25 },
      { x: 118, z: -110, r: 30, h: 21 },
      { x: -130, z: 40, r: 24, h: 15 },
      { x: 132, z: 48, r: 26, h: 16 }
    ];
    farHills.forEach((fh) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(fh.r, fh.h, 6), hillMat);
      cone.position.set(fh.x, fh.h * 0.34 - 2.6, fh.z);
      this.root.add(cone);
    });
  }

  private buildClouds(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.92,
      flatShading: true
    });
    const configs = [
      { x: -45, y: 34, z: -38, s: 1.2, speed: 0.55 },
      { x: 24, y: 38, z: -48, s: 1.4, speed: 0.42 },
      { x: 52, y: 32, z: 12, s: 1.1, speed: 0.6 },
      { x: -55, y: 36, z: 26, s: 1.25, speed: 0.48 }
    ];

    configs.forEach((cfg) => {
      const cg = new THREE.Group();
      const main = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.2, 5.2), cloudMat);
      const puff1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.9, 4.2), cloudMat);
      puff1.position.set(-2.5, 1.2, 0.3);
      const puff2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.6, 3.8), cloudMat);
      puff2.position.set(2.4, 0.9, -0.3);
      cg.add(main, puff1, puff2);
      cg.scale.setScalar(cfg.s);
      cg.position.set(cfg.x, cfg.y, cfg.z);
      cg.userData = { speed: cfg.speed };
      this.root.add(cg);
      this.clouds.push(cg);
    });
  }

  public update(dt: number, elapsed: number): void {
    // 1. Animasi halus portal kembali ke Hub World
    for (let i = 0; i < this.portalAnimations.length; i++) {
      const pa = this.portalAnimations[i];
      pa.emblemPivot.rotation.y += dt * 1.1;
      pa.emblemPivot.position.y = 9.25 + Math.sin(elapsed * 2.2 + pa.phase) * 0.22;
      pa.auraRing.rotation.z = elapsed * 0.65;
      pa.curtain.material.opacity = 0.36 + Math.sin(elapsed * 2.6 + pa.phase) * 0.08;

      for (let s = 0; s < pa.sparks.length; s++) {
        const sp = pa.sparks[s];
        const spd = (sp.userData.speed as number) || 1.2;
        sp.position.y += dt * spd;
        sp.rotation.y += dt * 1.6;
        if (sp.position.y > 5.7) {
          sp.position.y = 0.6;
        }
      }
    }

    // 2. Lambaian lembut umbul-umbul di Gapura Identitas Pasar Murakata
    for (let i = 0; i < this.banners.length; i++) {
      const b = this.banners[i];
      const phase = (b.userData.phase as number) || 0;
      b.rotation.y = Math.sin(elapsed * 2.1 + phase) * 0.16;
    }

    // 3. Awan blocky melayang pelan
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      const spd = (c.userData.speed as number) || 0.5;
      c.position.x += dt * spd;
      if (c.position.x > 110) {
        c.position.x = -110;
      }
    }

    // 4. BUILD 0.5C: Animasi idle & jalan singkat ringan untuk NPC Pasar Murakata
    if (this.npcs.length > 0) {
      updatePasarNpcs(this.npcs, dt, elapsed, this._playerPosRef);
    }

    // 5. PAKET 3 (BUILD 0.5F + 0.5G): Update visual Kios Pedagang Cilik & Paket Distribusi
    if (this.paket3Handles) {
      updatePasarPaket3Visuals(this.paket3Handles, this._economyStateRef, elapsed);
    }

    // 6. PAKET 4 (BUILD 0.5H): Update visual 6 sampah 3D, stasiun 3 tempat sampah, & aksen Pasar Bersih
    if (this.paket4Handles) {
      updatePasarPaket4Visuals(this.paket4Handles, this._economyStateRef, elapsed);
    }
  }
}
