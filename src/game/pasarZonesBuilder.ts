import * as THREE from 'three';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';

export interface PasarBuildStats {
  zoneGroups: string[];
  produceStalls: number;
  fishStalls: number;
  warungBuildings: number;
  distributionBuildings: number;
  signBoards: number;
  lamps: number;
  colliderBoxes: number;
}

/**
 * Palet material & geometri ringan yang dipakai ulang di seluruh 5 zona Pasar Murakata (BUILD 0.5B).
 * Menghindari duplikasi material dan menjaga performa stabil di layar sentuh PID.
 */
interface PasarPalette {
  wood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  lightWood: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  pavingLight: THREE.MeshStandardMaterial;
  pavingWarm: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  creamWall: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofAmber: THREE.MeshStandardMaterial;
  roofGreen: THREE.MeshStandardMaterial;
  roofTeal: THREE.MeshStandardMaterial;
  roofBlue: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  stripeCream: THREE.MeshStandardMaterial;
  sackBeige: THREE.MeshStandardMaterial;
  riceWhite: THREE.MeshStandardMaterial;
  crateWood: THREE.MeshStandardMaterial;
  basketTan: THREE.MeshStandardMaterial;
  chiliRed: THREE.MeshStandardMaterial;
  tomatoRed: THREE.MeshStandardMaterial;
  cornYellow: THREE.MeshStandardMaterial;
  bananaYellow: THREE.MeshStandardMaterial;
  orangeFruit: THREE.MeshStandardMaterial;
  veggieGreen: THREE.MeshStandardMaterial;
  veggieDarkGreen: THREE.MeshStandardMaterial;
  fishSilver: THREE.MeshStandardMaterial;
  fishBlue: THREE.MeshStandardMaterial;
  iceTray: THREE.MeshStandardMaterial;
  tubBlue: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshStandardMaterial;
  foodWarm: THREE.MeshStandardMaterial;
  foodBrown: THREE.MeshStandardMaterial;
  potClay: THREE.MeshStandardMaterial;
  leafBright: THREE.MeshStandardMaterial;
  trashGreen: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  loadingStripe: THREE.MeshStandardMaterial;
}

function createPasarPalette(): PasarPalette {
  return {
    wood: new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.86, flatShading: true }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.9, flatShading: true }),
    lightWood: new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.84, flatShading: true }),
    stone: new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88, flatShading: true }),
    pavingLight: new THREE.MeshStandardMaterial({ color: 0xe7d3ad, roughness: 0.88, flatShading: true }),
    pavingWarm: new THREE.MeshStandardMaterial({ color: 0xd9b882, roughness: 0.88, flatShading: true }),
    curb: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88, flatShading: true }),
    creamWall: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, flatShading: true }),
    gold: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.25 }),
    roofTerracotta: new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.74, flatShading: true }),
    roofAmber: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.74, flatShading: true }),
    roofGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75, flatShading: true }),
    roofTeal: new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.74, flatShading: true }),
    roofBlue: new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.74, flatShading: true }),
    roofRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.74, flatShading: true }),
    stripeCream: new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.76 }),
    sackBeige: new THREE.MeshStandardMaterial({ color: 0xd6bfa0, roughness: 0.92, flatShading: true }),
    riceWhite: new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.85, flatShading: true }),
    crateWood: new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.88, flatShading: true }),
    basketTan: new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.88, flatShading: true }),
    chiliRed: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55, flatShading: true }),
    tomatoRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, flatShading: true }),
    cornYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, flatShading: true }),
    bananaYellow: new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.58, flatShading: true }),
    orangeFruit: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55, flatShading: true }),
    veggieGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, flatShading: true }),
    veggieDarkGreen: new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8, flatShading: true }),
    fishSilver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.35, flatShading: true }),
    fishBlue: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.25, flatShading: true }),
    iceTray: new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.25, flatShading: true }),
    tubBlue: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6, flatShading: true }),
    glassPanel: new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.15,
      transparent: true,
      opacity: 0.48
    }),
    foodWarm: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65, flatShading: true }),
    foodBrown: new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7, flatShading: true }),
    potClay: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85, flatShading: true }),
    leafBright: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8, flatShading: true }),
    trashGreen: new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72, flatShading: true }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.85,
      roughness: 0.3
    }),
    loadingStripe: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 })
  };
}

function createZoneSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  titleHex: string,
  subHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = titleHex;
    ctx.font = 'bold 36px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, 58);

    ctx.fillStyle = subHex;
    ctx.font = 'bold 21px Nunito, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 108);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStandingZoneSign(
  x: number,
  z: number,
  rotY: number,
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  pal: PasarPalette,
  maxAnisotropy: number
): THREE.Group {
  const y = TerrainMath.getPasarHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Dua tiang penyangga kayu
  [-1.35, 1.35].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.85, 0.2), pal.darkWood);
    post.position.set(px, 1.425, 0);
    g.add(post);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.36), pal.stone);
    foot.position.set(px, 0.11, 0);
    g.add(foot);
  });

  // Atap kecil pelindung papan nama
  const capRoof = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.22, 0.62), pal.roofTerracotta);
  capRoof.position.set(0, 2.95, 0);
  g.add(capRoof);

  const tex = createZoneSignTexture(title, subtitle, bgHex, borderHex, '#fef08a', '#ffffff', maxAnisotropy);
  const faceMat = new THREE.MeshBasicMaterial({ map: tex });
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.94, 0.16), [
    pal.darkWood,
    pal.darkWood,
    pal.darkWood,
    pal.darkWood,
    faceMat,
    faceMat
  ]);
  board.position.set(0, 2.32, 0);
  g.add(board);

  return g;
}

function createPottedPlant(x: number, z: number, pal: PasarPalette): THREE.Group {
  const y = TerrainMath.getPasarHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.56, 7), pal.potClay);
  pot.position.y = 0.28;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.1, 7), pal.curb);
  rim.position.y = 0.56;
  g.add(rim);

  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), pal.leafBright);
  bush.position.y = 0.92;
  bush.scale.set(1.0, 1.15, 1.0);
  g.add(bush);

  return g;
}

function createMarketLamp(x: number, z: number, pal: PasarPalette): THREE.Group {
  const y = TerrainMath.getPasarHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.48), pal.stone);
  base.position.y = 0.17;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.2), pal.darkWood);
  pole.position.y = 1.95;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.16), pal.darkWood);
  arm.position.set(0.28, 3.52, 0);
  g.add(arm);

  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.38), pal.lampGlow);
  lantern.position.set(0.56, 3.24, 0);
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.52), pal.roofTerracotta);
  cap.position.set(0.56, 3.5, 0);
  g.add(cap);

  return g;
}

function createTrashBin(x: number, z: number, pal: PasarPalette): THREE.Group {
  const y = TerrainMath.getPasarHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.72, 8), pal.trashGreen);
  body.position.y = 0.36;
  g.add(body);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 8), pal.darkWood);
  lid.position.y = 0.75;
  g.add(lid);

  return g;
}

function createRiceSack(x: number, y: number, z: number, scale: number, pal: PasarPalette): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.72, 7), pal.sackBeige);
  bag.position.y = 0.36;
  g.add(bag);

  const topRice = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 7), pal.riceWhite);
  topRice.position.y = 0.72;
  g.add(topRice);

  return g;
}

function createCrateWithGoods(
  x: number,
  y: number,
  z: number,
  goodsMat: THREE.MeshStandardMaterial,
  pal: PasarPalette
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.62), pal.crateWood);
  crate.position.y = 0.21;
  g.add(crate);

  // Tumpukan barang low-poly di dalam peti
  for (let i = 0; i < 4; i++) {
    const item = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), goodsMat);
    item.position.set(-0.18 + (i % 2) * 0.34, 0.45, -0.12 + Math.floor(i / 2) * 0.24);
    g.add(item);
  }
  return g;
}

/**
 * Helper menambahkan collider AABB dengan mempertimbangkan rotasi 0 / 90 / 180 / 270 derajat.
 */
function addRotatedBoxCollider(
  physics: PhysicsSystem,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  rotY: number,
  minY: number,
  maxY: number
): void {
  const isSideways = Math.abs(Math.sin(rotY)) > 0.7;
  const halfX = (isSideways ? depth : width) * 0.5;
  const halfZ = (isSideways ? width : depth) * 0.5;
  physics.addBox(cx - halfX, cx + halfX, minY, maxY, cz - halfZ, cz + halfZ, false);
}

/**
 * Membangun seluruh 5 Zona Lingkungan Fisik PASAR MURAKATA (BUILD 0.5B).
 * Semua objek dekoratif murni statis (tanpa NPC, transaksi, atau interaksi ekonomi).
 */
export function buildPasarFiveZones(
  root: THREE.Group,
  physics: PhysicsSystem,
  maxAnisotropy: number
): PasarBuildStats {
  const pal = createPasarPalette();
  const baseY = TerrainMath.getPasarHeight(0, 0);

  const stats: PasarBuildStats = {
    zoneGroups: [],
    produceStalls: 0,
    fishStalls: 0,
    warungBuildings: 0,
    distributionBuildings: 0,
    signBoards: 0,
    lamps: 0,
    colliderBoxes: 0
  };

  // ===================================================================
  // JALAN UTAMA & SIRKULASI PENGHUBUNG 5 ZONA
  // ===================================================================
  const roadGroup = new THREE.Group();
  roadGroup.name = 'PasarJalanDanDekorasi';

  // Jalan Utama Utara–Selatan (menghubungkan Zona 1 Gerbang -> Bundaran -> Zona 5 Distribusi)
  const mainAve = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 36.0), pal.pavingLight);
  mainAve.position.set(0, baseY + 0.03, -6.5);
  mainAve.receiveShadow = true;
  roadGroup.add(mainAve);

  // Jalan Lintang Barat–Timur (menghubungkan Zona 2 Sayur/Buah <-> Bundaran <-> Zona 3 & Zona 4)
  const crossAve = new THREE.Mesh(new THREE.BoxGeometry(58.0, 0.054, 5.8), pal.pavingLight);
  crossAve.position.set(0, baseY + 0.027, -4.0);
  crossAve.receiveShadow = true;
  roadGroup.add(crossAve);

  // Jalur cabang bersih menuju Zona 3 (Timur Laut) dan Zona 4 (Tenggara)
  const eastBranch = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.046, 22.0), pal.pavingWarm);
  eastBranch.position.set(17.5, baseY + 0.023, -4.0);
  eastBranch.receiveShadow = true;
  roadGroup.add(eastBranch);

  // Jalur cabang bersih di dalam Zona 2 (Barat)
  const westBranch = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.046, 18.0), pal.pavingWarm);
  westBranch.position.set(-18.0, baseY + 0.023, -4.0);
  westBranch.receiveShadow = true;
  roadGroup.add(westBranch);

  // Lampu pasar dan tempat sampah dekoratif ditempatkan rapi di tepi jalan (tidak di tengah jalur)
  const lampCoords: Array<[number, number]> = [
    [-4.8, 17.8],
    [4.8, 17.8],
    [-4.8, 7.2],
    [4.8, 7.2],
    [-7.2, -0.4],
    [7.2, -0.4],
    [-7.2, -7.8],
    [7.2, -7.8],
    [-4.8, -18.5],
    [4.8, -18.5]
  ];
  lampCoords.forEach(([lx, lz]) => {
    roadGroup.add(createMarketLamp(lx, lz, pal));
    stats.lamps += 1;
  });

  const trashCoords: Array<[number, number]> = [
    [-5.8, 10.2],
    [5.8, 10.2],
    [-8.2, -8.2],
    [8.2, -8.2],
    [-6.2, -21.0]
  ];
  trashCoords.forEach(([tx, tz]) => {
    roadGroup.add(createTrashBin(tx, tz, pal));
  });

  root.add(roadGroup);
  stats.zoneGroups.push(roadGroup.name);

  // ===================================================================
  // ZONA 1 — GERBANG PASAR (Melengkapi Gapura & Pelataran Kedatangan 0.5A)
  // ===================================================================
  const zone1 = new THREE.Group();
  zone1.name = 'Zone1_GerbangPasar';

  const z1Pots: Array<[number, number]> = [
    [-6.2, 19.5],
    [6.2, 19.5],
    [-6.6, 12.5],
    [6.6, 12.5],
    [-6.2, 9.2],
    [6.2, 9.2]
  ];
  z1Pots.forEach(([px, pz]) => {
    zone1.add(createPottedPlant(px, pz, pal));
  });

  // Dua papan petunjuk arah pasar sederhana di samping jalan masuk (tidak menghalangi jalan)
  zone1.add(
    createStandingZoneSign(
      -7.6,
      15.2,
      0.35,
      'GERBANG PASAR',
      'Kiri: Sayur & Buah • Depan: Distribusi',
      '#78350f',
      '#facc15',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  zone1.add(
    createStandingZoneSign(
      7.6,
      15.2,
      -0.35,
      'SELAMAT DATANG',
      'Kanan: Warung Makan & Pasar Ikan',
      '#78350f',
      '#facc15',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  root.add(zone1);
  stats.zoneGroups.push(zone1.name);

  // ===================================================================
  // ZONA 2 — PASAR SAYUR & BUAH (Sektor Barat: x = -27..-10, z = -15..+7)
  // ===================================================================
  const zone2 = new THREE.Group();
  zone2.name = 'Zone2_PasarSayurBuah';

  // Alas pelataran zona sayur & buah
  const z2NorthPad = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.06, 9.2), pal.pavingWarm);
  z2NorthPad.position.set(-18.5, baseY + 0.03, -12.2);
  z2NorthPad.receiveShadow = true;
  zone2.add(z2NorthPad);

  const z2SouthPad = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.06, 9.2), pal.pavingWarm);
  z2SouthPad.position.set(-18.5, baseY + 0.03, 4.2);
  z2SouthPad.receiveShadow = true;
  zone2.add(z2SouthPad);

  // Papan Penanda Zona 2 menghadap Bundaran Pusat
  zone2.add(
    createStandingZoneSign(
      -9.8,
      -8.2,
      Math.PI * 0.38,
      'PASAR SAYUR & BUAH',
      'Sayuran Segar, Beras & Buah Banua',
      '#14532d',
      '#4ade80',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  const produceStallSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    roofMat: THREE.MeshStandardMaterial;
    kiosName: string;
    goods: Array<THREE.MeshStandardMaterial>;
    hasRiceSacks: boolean;
  }> = [
    {
      x: -13.5,
      z: -11.6,
      rotY: 0,
      roofMat: pal.roofGreen,
      kiosName: 'KIOS SAYUR SEGAR',
      goods: [pal.veggieGreen, pal.chiliRed, pal.tomatoRed, pal.veggieDarkGreen],
      hasRiceSacks: false
    },
    {
      x: -22.5,
      z: -11.6,
      rotY: 0,
      roofMat: pal.roofAmber,
      kiosName: 'KIOS BERAS & PALAWIJA',
      goods: [pal.cornYellow, pal.riceWhite, pal.chiliRed, pal.cornYellow],
      hasRiceSacks: true
    },
    {
      x: -13.5,
      z: 3.8,
      rotY: Math.PI,
      roofMat: pal.roofRed,
      kiosName: 'KIOS BUAH BANUA',
      goods: [pal.bananaYellow, pal.orangeFruit, pal.tomatoRed, pal.bananaYellow],
      hasRiceSacks: false
    },
    {
      x: -22.5,
      z: 3.8,
      rotY: Math.PI,
      roofMat: pal.roofTerracotta,
      kiosName: 'KIOS CABAI & BUMBU',
      goods: [pal.chiliRed, pal.tomatoRed, pal.veggieGreen, pal.orangeFruit],
      hasRiceSacks: true
    }
  ];

  produceStallSpecs.forEach((spec) => {
    const sy = TerrainMath.getPasarHeight(spec.x, spec.z);
    const stall = new THREE.Group();
    stall.position.set(spec.x, sy, spec.z);
    stall.rotation.y = spec.rotY;

    // Lantai kayu kios
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 3.0), pal.lightWood);
    deck.position.y = 0.08;
    deck.receiveShadow = true;
    stall.add(deck);

    // Meja dagangan depan
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.92, 1.35), pal.wood);
    counter.position.set(0, 0.62, 0.55);
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    // 4 tiang penyangga kayu
    [
      [-2.35, -1.25],
      [2.35, -1.25],
      [-2.35, 1.25],
      [2.35, 1.25]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 0.22), pal.darkWood);
      post.position.set(px, 1.62, pz);
      stall.add(post);
    });

    // Atap miring tradisional bervariasi warna + lis krem
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 3.6), spec.roofMat);
    roof.position.set(0, 3.22, 0);
    roof.rotation.x = 0.1;
    roof.castShadow = true;
    stall.add(roof);

    const valance = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.24, 0.2), pal.stripeCream);
    valance.position.set(0, 2.98, 1.72);
    stall.add(valance);

    // Papan nama kios mini di bawah atap depan
    const kTex = createZoneSignTexture(
      spec.kiosName,
      'Pasar Sayur & Buah',
      '#14532d',
      '#facc15',
      '#fef08a',
      '#bbf7d0',
      maxAnisotropy
    );
    const kBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.54, 0.1),
      new THREE.MeshBasicMaterial({ map: kTex })
    );
    kBoard.position.set(0, 2.66, 1.36);
    stall.add(kBoard);

    // Tampilan dagangan statis di atas meja (keranjang, peti cabai/tomat/jagung/pisang/jeruk/sayur)
    spec.goods.forEach((gMat, idx) => {
      const gx = -1.6 + idx * 1.06;
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.24, 7), pal.basketTan);
      basket.position.set(gx, 1.2, 0.55);
      stall.add(basket);

      // Isi dagangan bervariasi bentuk (buah/sayur/jagung/pisang)
      for (let b = 0; b < 3; b++) {
        const piece = new THREE.Mesh(
          idx % 2 === 0
            ? new THREE.DodecahedronGeometry(0.14, 0)
            : new THREE.BoxGeometry(0.22, 0.14, 0.14),
          gMat
        );
        piece.position.set(gx + (b - 1) * 0.13, 1.36 + (b === 1 ? 0.07 : 0), 0.55 + (b - 1) * 0.08);
        piece.rotation.y = b * 0.7;
        stall.add(piece);
      }
    });

    // Karung beras & peti kayu dekoratif di sisi dalam/samping kios (tidak menjorok ke jalan)
    if (spec.hasRiceSacks) {
      stall.add(createRiceSack(-1.6, 0.16, -0.75, 1.05, pal));
      stall.add(createRiceSack(-0.85, 0.16, -0.85, 0.92, pal));
      stall.add(createCrateWithGoods(1.45, 0.16, -0.7, pal.cornYellow, pal));
    } else {
      stall.add(createCrateWithGoods(-1.5, 0.16, -0.75, spec.goods[0], pal));
      stall.add(createCrateWithGoods(1.45, 0.16, -0.75, spec.goods[1], pal));
    }

    zone2.add(stall);
    // Collider rapi hanya pada badan kios agar pemain tidak tersangkut ornamen kecil
    addRotatedBoxCollider(physics, spec.x, spec.z, 5.2, 2.8, spec.rotY, sy, sy + 3.4);
    stats.produceStalls += 1;
    stats.colliderBoxes += 1;
  });

  // Dekorasi pot tanaman di ujung barat zona sayur & buah
  zone2.add(createPottedPlant(-28.0, -8.2, pal));
  zone2.add(createPottedPlant(-28.0, 0.2, pal));

  root.add(zone2);
  stats.zoneGroups.push(zone2.name);

  // ===================================================================
  // ZONA 3 — PASAR IKAN & HASIL BUMI (Sektor Timur Laut: x = +10..+27, z = -19..-8)
  // ===================================================================
  const zone3 = new THREE.Group();
  zone3.name = 'Zone3_PasarIkanHasilBumi';

  // Alas ubin batu bersih bernuansa sejuk untuk zona ikan & hasil bumi
  const z3Pad = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.06, 12.2), pal.stone);
  z3Pad.position.set(18.5, baseY + 0.03, -14.2);
  z3Pad.receiveShadow = true;
  zone3.add(z3Pad);

  // Papan Penanda Zona 3
  zone3.add(
    createStandingZoneSign(
      10.2,
      -8.4,
      -Math.PI * 0.28,
      'PASAR IKAN & HASIL BUMI',
      'Ikan Sungai Banua & Hasil Panen Lokal',
      '#0c4a6e',
      '#38bdf8',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  const fishStallSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    roofMat: THREE.MeshStandardMaterial;
    kiosName: string;
    isFishPrimary: boolean;
  }> = [
    {
      x: 13.8,
      z: -16.8,
      rotY: 0,
      roofMat: pal.roofBlue,
      kiosName: 'LAPAK IKAN SUNGAI',
      isFishPrimary: true
    },
    {
      x: 23.0,
      z: -16.8,
      rotY: 0,
      roofMat: pal.roofTeal,
      kiosName: 'LAPAK IKAN SEGAR',
      isFishPrimary: true
    },
    {
      x: 24.8,
      z: -10.5,
      rotY: -Math.PI / 2,
      roofMat: pal.roofGreen,
      kiosName: 'HASIL BUMI MERATUS',
      isFishPrimary: false
    }
  ];

  fishStallSpecs.forEach((spec) => {
    const sy = TerrainMath.getPasarHeight(spec.x, spec.z);
    const stall = new THREE.Group();
    stall.position.set(spec.x, sy, spec.z);
    stall.rotation.y = spec.rotY;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 3.0), pal.stone);
    deck.position.y = 0.08;
    deck.receiveShadow = true;
    stall.add(deck);

    // Meja lapak berbingkai kayu + alas lapak
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 1.45), pal.darkWood);
    table.position.set(0, 0.61, 0.5);
    table.castShadow = true;
    table.receiveShadow = true;
    stall.add(table);

    [
      [-2.35, -1.25],
      [2.35, -1.25],
      [-2.35, 1.25],
      [2.35, 1.25]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 0.22), pal.darkWood);
      post.position.set(px, 1.62, pz);
      stall.add(post);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 3.6), spec.roofMat);
    roof.position.set(0, 3.22, 0);
    roof.rotation.x = 0.1;
    roof.castShadow = true;
    stall.add(roof);

    const valance = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.22, 0.2), pal.iceTray);
    valance.position.set(0, 2.98, 1.72);
    stall.add(valance);

    const kTex = createZoneSignTexture(
      spec.kiosName,
      'Pasar Ikan & Hasil Bumi',
      '#0c4a6e',
      '#7dd3fc',
      '#e0f2fe',
      '#bae6fd',
      maxAnisotropy
    );
    const kBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.54, 0.1),
      new THREE.MeshBasicMaterial({ map: kTex })
    );
    kBoard.position.set(0, 2.66, 1.36);
    stall.add(kBoard);

    if (spec.isFishPrimary) {
      // Nampan es & ikan dekoratif low-poly
      [-1.15, 1.15].forEach((tx, tIdx) => {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.05), pal.iceTray);
        tray.position.set(tx, 1.14, 0.5);
        stall.add(tray);

        for (let f = 0; f < 3; f++) {
          const fishGroup = new THREE.Group();
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.14, 0.2),
            (f + tIdx) % 2 === 0 ? pal.fishSilver : pal.fishBlue
          );
          const tail = new THREE.Mesh(
            new THREE.ConeGeometry(0.12, 0.2, 4),
            (f + tIdx) % 2 === 0 ? pal.fishBlue : pal.fishSilver
          );
          tail.rotation.z = -Math.PI / 2;
          tail.position.x = -0.3;
          fishGroup.add(body, tail);
          fishGroup.position.set(tx - 0.5 + f * 0.5, 1.28, 0.5 + (f % 2 === 0 ? -0.16 : 0.16));
          fishGroup.rotation.y = (f - 1) * 0.25;
          stall.add(fishGroup);
        }
      });

      // Wadah ember biru & peti penyimpanan di belakang meja
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.36, 0.52, 8), pal.tubBlue);
      tub.position.set(-1.55, 0.42, -0.75);
      stall.add(tub);
      stall.add(createCrateWithGoods(1.4, 0.16, -0.75, pal.fishSilver, pal));
    } else {
      // Keranjang hasil bumi (umbi, rempah, jagung, beras)
      [-1.5, -0.5, 0.5, 1.5].forEach((bx, idx) => {
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.26, 7), pal.basketTan);
        basket.position.set(bx, 1.18, 0.5);
        stall.add(basket);
        const content = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.22, 0),
          idx % 2 === 0 ? pal.foodBrown : pal.cornYellow
        );
        content.position.set(bx, 1.36, 0.5);
        stall.add(content);
      });
      stall.add(createRiceSack(-1.55, 0.16, -0.75, 1.0, pal));
      stall.add(createRiceSack(-0.8, 0.16, -0.75, 0.9, pal));
      stall.add(createCrateWithGoods(1.4, 0.16, -0.75, pal.veggieDarkGreen, pal));
    }

    zone3.add(stall);
    addRotatedBoxCollider(physics, spec.x, spec.z, 5.2, 2.8, spec.rotY, sy, sy + 3.4);
    stats.fishStalls += 1;
    stats.colliderBoxes += 1;
  });

  root.add(zone3);
  stats.zoneGroups.push(zone3.name);

  // ===================================================================
  // ZONA 4 — WARUNG MAKAN (Sektor Tenggara: x = +10..+27, z = +0.5..+11.5)
  // ===================================================================
  const zone4 = new THREE.Group();
  zone4.name = 'Zone4_WarungMakan';

  const wCx = 18.5;
  const wCz = 6.2;
  const wY = TerrainMath.getPasarHeight(wCx, wCz);

  // Pelataran hangat area makan
  const warungPatio = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.08, 11.4), pal.pavingWarm);
  warungPatio.position.set(wCx, wY + 0.04, wCz);
  warungPatio.receiveShadow = true;
  zone4.add(warungPatio);

  // Papan Nama Zona 4 menghadap simpang pusat
  zone4.add(
    createStandingZoneSign(
      10.6,
      1.6,
      -Math.PI * 0.65,
      'WARUNG MAKAN',
      'Kuliner Hangat & Sajian Khas Banua',
      '#9a3412',
      '#fde047',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  // Bangunan utama Warung Makan Banua di sisi belakang pelataran (x = 22.8, z = 6.2, menghadap Barat)
  const wx = 23.0;
  const wz = 6.2;
  const warungHouse = new THREE.Group();
  warungHouse.position.set(wx, wY, wz);
  warungHouse.rotation.y = -Math.PI / 2;

  const wFloor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 4.4), pal.wood);
  wFloor.position.y = 0.12;
  wFloor.receiveShadow = true;
  warungHouse.add(wFloor);

  // Dinding belakang & samping separuh terbuka (konsep warung rakyat)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.1, 0.28), pal.creamWall);
  backWall.position.set(0, 1.75, -1.95);
  backWall.castShadow = true;
  warungHouse.add(backWall);

  [-3.8, 3.8].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 4.0), pal.creamWall);
    sideWall.position.set(sx, 1.75, 0);
    sideWall.castShadow = true;
    warungHouse.add(sideWall);
  });

  // Tiang depan warung
  [-3.8, -1.2, 1.2, 3.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), pal.darkWood);
    post.position.set(px, 1.8, 1.95);
    warungHouse.add(post);
  });

  // Atap bertingkat khas Banua yang hangat
  const wRoof1 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.45, 5.6), pal.roofTerracotta);
  wRoof1.position.set(0, 3.55, 0.15);
  wRoof1.castShadow = true;
  warungHouse.add(wRoof1);

  const wRoof2 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.52, 3.6), pal.roofAmber);
  wRoof2.position.set(0, 4.02, 0);
  wRoof2.castShadow = true;
  warungHouse.add(wRoof2);

  const wCrest = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.55), pal.gold);
  wCrest.position.set(0, 4.4, 0);
  warungHouse.add(wCrest);

  // Papan nama "WARUNG MAKAN" di atas serambi depan
  const wSignTex = createZoneSignTexture(
    'WARUNG MAKAN',
    'Sajian Tradisional Bumi Murakata',
    '#7c2d12',
    '#facc15',
    '#fef08a',
    '#fed7aa',
    maxAnisotropy
  );
  const wSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.92, 0.16),
    new THREE.MeshBasicMaterial({ map: wSignTex })
  );
  wSignBoard.position.set(0, 3.05, 2.25);
  warungHouse.add(wSignBoard);

  // Meja penyajian panjang di depan warung
  const servingCounter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.98, 1.15), pal.lightWood);
  servingCounter.position.set(0, 0.72, 1.15);
  servingCounter.castShadow = true;
  warungHouse.add(servingCounter);

  // Etalase makanan dekoratif (lemari kaca sederhana + lauk/nasi low-poly)
  const showcaseFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.82, 0.85), pal.glassPanel);
  showcaseFrame.position.set(-1.35, 1.62, 1.15);
  warungHouse.add(showcaseFrame);

  const showcaseTop = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.08, 0.9), pal.darkWood);
  showcaseTop.position.set(-1.35, 2.05, 1.15);
  warungHouse.add(showcaseTop);

  // Piring sajian dekoratif di dalam etalase
  [-2.0, -1.35, -0.7].forEach((fx, fIdx) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 8), pal.riceWhite);
    plate.position.set(fx, 1.25, 1.15);
    warungHouse.add(plate);

    const dish = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.24),
      fIdx === 0 ? pal.foodWarm : fIdx === 1 ? pal.foodBrown : pal.veggieGreen
    );
    dish.position.set(fx, 1.35, 1.15);
    warungHouse.add(dish);
  });

  // Panci/kendil & termos dekoratif di sisi kanan meja penyajian
  const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.36, 8), pal.stone);
  pot1.position.set(1.25, 1.4, 1.15);
  warungHouse.add(pot1);

  const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 8), pal.roofAmber);
  pot2.position.set(2.05, 1.43, 1.15);
  warungHouse.add(pot2);

  // Lampu gantung hangat di bawah kanopi warung + 1 cahaya hangat lokal non-shadow
  [-2.1, 2.1].forEach((lx) => {
    const hangLamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.32), pal.lampGlow);
    hangLamp.position.set(lx, 2.8, 1.6);
    warungHouse.add(hangLamp);
  });

  const warungWarmLight = new THREE.PointLight(0xffedd5, 1.2, 14.0, 2);
  warungWarmLight.position.set(0, 2.7, 3.2);
  warungHouse.add(warungWarmLight);

  zone4.add(warungHouse);
  addRotatedBoxCollider(physics, wx, wz, 8.2, 4.4, -Math.PI / 2, wY, wY + 4.4);
  stats.warungBuildings += 1;
  stats.colliderBoxes += 1;

  // 3 Set Meja & Kursi Makan Kayu di area serambi terbuka (berjarak lega agar pemain bebas lewat)
  const diningTables: Array<[number, number]> = [
    [15.4, 3.2],
    [15.4, 8.8],
    [11.4, 6.2]
  ];
  diningTables.forEach(([tx, tz]) => {
    const tg = new THREE.Group();
    tg.position.set(tx, wY + 0.08, tz);

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.2), pal.lightWood);
    top.position.y = 0.76;
    top.castShadow = true;
    tg.add(top);

    [
      [-0.78, -0.45],
      [0.78, -0.45],
      [-0.78, 0.45],
      [0.78, 0.45]
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), pal.darkWood);
      leg.position.set(lx, 0.36, lz);
      tg.add(leg);
    });

    // Dua bangku kayu mengapit meja (tanpa collider sempit agar pemain tidak tersangkut)
    [-0.92, 0.92].forEach((bz) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.36), pal.wood);
      bench.position.set(0, 0.46, bz);
      tg.add(bench);

      [-0.62, 0.62].forEach((blx) => {
        const bleg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.3), pal.darkWood);
        bleg.position.set(blx, 0.22, bz);
        tg.add(bleg);
      });
    });

    // Mangkuk dekoratif kecil di atas meja
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.12, 8), pal.riceWhite);
    bowl.position.set(-0.35, 0.89, 0);
    tg.add(bowl);

    zone4.add(tg);
    // Collider kompak hanya pada inti meja (jarak antar meja > 3.5 unit)
    physics.addBox(tx - 0.95, tx + 0.95, wY, wY + 1.0, tz - 0.65, tz + 0.65, false);
    stats.colliderBoxes += 1;
  });

  zone4.add(createPottedPlant(25.8, 1.4, pal));
  zone4.add(createPottedPlant(25.8, 11.0, pal));

  root.add(zone4);
  stats.zoneGroups.push(zone4.name);

  // ===================================================================
  // ZONA 5 — AREA DISTRIBUSI & TRANSAKSI (Sektor Utara: x = -16..+16, z = -37..-22)
  // ===================================================================
  const zone5 = new THREE.Group();
  zone5.name = 'Zone5_DistribusiTransaksi';

  const dY = TerrainMath.getPasarHeight(0, -30);

  // Pelataran terbuka luas untuk pengembangan sistem ekonomi & pengiriman barang
  const distCourtyard = new THREE.Mesh(new THREE.BoxGeometry(31.0, 0.08, 15.5), pal.stone);
  distCourtyard.position.set(0, dY + 0.04, -29.8);
  distCourtyard.receiveShadow = true;
  zone5.add(distCourtyard);

  // Papan Penanda Zona 5 di pintu masuk pelataran utara
  zone5.add(
    createStandingZoneSign(
      -7.4,
      -21.6,
      0.22,
      'DISTRIBUSI & TRANSAKSI',
      'Gudang Penyimpanan & Bongkar Muat',
      '#78350f',
      '#facc15',
      pal,
      maxAnisotropy
    )
  );
  stats.signBoards += 1;

  // 1. Bangunan Ruang Penyimpanan / Gudang Pasar di sisi barat laut (x = -8.5, z = -33.2)
  const gx = -8.5;
  const gz = -33.2;
  const warehouse = new THREE.Group();
  warehouse.position.set(gx, dY + 0.08, gz);

  const whBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 4.8), pal.creamWall);
  whBody.position.y = 1.8;
  whBody.castShadow = true;
  whBody.receiveShadow = true;
  warehouse.add(whBody);

  // Pintu gudang terbuka dekoratif & bingkai kayu
  const whDoorRecess = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 0.16), pal.darkWood);
  whDoorRecess.position.set(0, 1.25, 2.38);
  warehouse.add(whDoorRecess);

  const whRoof1 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 6.0), pal.roofGreen);
  whRoof1.position.y = 3.85;
  whRoof1.castShadow = true;
  warehouse.add(whRoof1);

  const whRoof2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 3.8), pal.roofAmber);
  whRoof2.position.y = 4.35;
  warehouse.add(whRoof2);

  const whSignTex = createZoneSignTexture(
    'GUDANG PASAR',
    'Penyimpanan Hasil Bumi & Stok',
    '#14532d',
    '#facc15',
    '#fef08a',
    '#bbf7d0',
    maxAnisotropy
  );
  const whSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.84, 0.14),
    new THREE.MeshBasicMaterial({ map: whSignTex })
  );
  whSign.position.set(0, 3.1, 2.52);
  warehouse.add(whSign);

  // Rak penyimpanan kayu di sisi depan gudang (menempel dinding, tidak menghalangi pelataran)
  [-3.2, 3.2].forEach((rx) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0, 2.75);
    [-0.75, 0.75].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), pal.darkWood);
      post.position.set(px, 0.95, 0);
      rack.add(post);
    });
    [0.55, 1.2, 1.82].forEach((sy) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.62), pal.lightWood);
      shelf.position.set(0, sy, 0);
      rack.add(shelf);
    });
    rack.add(createCrateWithGoods(-0.38, 0.6, 0, pal.orangeFruit, pal));
    rack.add(createCrateWithGoods(0.4, 1.25, 0, pal.cornYellow, pal));
    warehouse.add(rack);
  });

  zone5.add(warehouse);
  physics.addBox(gx - 4.7, gx + 4.7, dY, dY + 4.6, gz - 2.6, gz + 3.2, false);
  stats.distributionBuildings += 1;
  stats.colliderBoxes += 1;

  // 2. Paviliun Meja Transaksi Dekoratif di sisi tengah-timur utara (x = 4.5, z = -33.0)
  const tx = 4.5;
  const tz = -33.0;
  const txDeskGroup = new THREE.Group();
  txDeskGroup.position.set(tx, dY + 0.08, tz);

  const txPlatform = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.18, 3.8), pal.lightWood);
  txPlatform.position.y = 0.09;
  txPlatform.receiveShadow = true;
  txDeskGroup.add(txPlatform);

  [
    [-2.7, -1.6],
    [2.7, -1.6],
    [-2.7, 1.6],
    [2.7, 1.6]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), pal.darkWood);
    post.position.set(px, 1.72, pz);
    txDeskGroup.add(post);
  });

  const txRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 4.6), pal.roofAmber);
  txRoof.position.y = 3.45;
  txRoof.castShadow = true;
  txDeskGroup.add(txRoof);

  const txCrest = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.5), pal.gold);
  txCrest.position.y = 3.74;
  txDeskGroup.add(txCrest);

  // Meja transaksi dekoratif (statis, belum interaktif pada BUILD 0.5B)
  const txCounter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.1), pal.wood);
  txCounter.position.set(0, 0.68, 0.55);
  txCounter.castShadow = true;
  txDeskGroup.add(txCounter);

  // Buku catatan & timbangan dekoratif mini di atas meja
  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.42), pal.riceWhite);
  ledger.position.set(-0.9, 1.22, 0.55);
  txDeskGroup.add(ledger);

  const scaleBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.44), pal.gold);
  scaleBase.position.set(0.95, 1.31, 0.55);
  txDeskGroup.add(scaleBase);

  const txSignTex = createZoneSignTexture(
    'MEJA TRANSAKSI',
    'Pusat Pencatatan & Distribusi',
    '#78350f',
    '#fde047',
    '#fef08a',
    '#fde68a',
    maxAnisotropy
  );
  const txSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.72, 0.12),
    new THREE.MeshBasicMaterial({ map: txSignTex })
  );
  txSign.position.set(0, 2.88, 1.72);
  txDeskGroup.add(txSign);

  zone5.add(txDeskGroup);
  physics.addBox(tx - 3.0, tx + 3.0, dY, dY + 3.8, tz - 1.9, tz + 1.9, false);
  stats.distributionBuildings += 1;
  stats.colliderBoxes += 1;

  // 3. Area Bongkar Muat Barang terbuka di sisi timur pelataran utara (x = 11.8, z = -28.0)
  const loadBayX = 11.4;
  const loadBayZ = -27.2;
  const loadBay = new THREE.Group();
  loadBay.position.set(loadBayX, dY + 0.09, loadBayZ);

  // Garis tepi area bongkar muat (datar, bebas dilewati)
  const bayBorderN = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 0.24), pal.loadingStripe);
  bayBorderN.position.set(0, 0.02, -3.0);
  const bayBorderS = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 0.24), pal.loadingStripe);
  bayBorderS.position.set(0, 0.02, 3.0);
  const bayBorderE = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 6.2), pal.loadingStripe);
  bayBorderE.position.set(3.1, 0.02, 0);
  loadBay.add(bayBorderN, bayBorderS, bayBorderE);

  // Tumpukan peti barang & karung rapi di sisi pinggir bongkar muat
  const pallet1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.5), pal.lightWood);
  pallet1.position.set(1.6, 0.08, -1.4);
  loadBay.add(pallet1);

  loadBay.add(createCrateWithGoods(1.2, 0.16, -1.4, pal.orangeFruit, pal));
  loadBay.add(createCrateWithGoods(2.0, 0.16, -1.4, pal.veggieGreen, pal));
  loadBay.add(createCrateWithGoods(1.6, 0.58, -1.4, pal.cornYellow, pal));

  loadBay.add(createRiceSack(1.9, 0.0, 1.1, 1.15, pal));
  loadBay.add(createRiceSack(1.15, 0.0, 1.35, 1.05, pal));
  loadBay.add(createRiceSack(2.1, 0.0, 1.85, 0.95, pal));

  zone5.add(loadBay);

  // Tumpukan karung & peti tambahan di samping kiri gudang (hiasan tepi, ruang tengah tetap lega)
  zone5.add(createRiceSack(-14.2, dY + 0.08, -31.8, 1.12, pal));
  zone5.add(createRiceSack(-14.1, dY + 0.08, -30.8, 1.0, pal));
  zone5.add(createCrateWithGoods(-14.2, dY + 0.08, -29.4, pal.tomatoRed, pal));
  zone5.add(createPottedPlant(-14.4, -23.0, pal));
  zone5.add(createPottedPlant(14.4, -23.0, pal));

  root.add(zone5);
  stats.zoneGroups.push(zone5.name);

  return stats;
}
