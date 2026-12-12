import * as THREE from 'three';
import type { PasarEconomyState } from './pasarEconomy';
import {
  PASAR_TRASH_ITEMS,
  SORTING_STATION_POS,
  TRASH_CATEGORIES,
  countCollectedTrash,
  countSortedTrash,
  type PasarTrashId,
  type TrashCategoryId
} from './pasarPaket4';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';

export interface PasarPaket4InteractivePoint {
  id: string;
  kind: 'trash' | 'sorting-bins';
  x: number;
  z: number;
  radius: number;
  title: string;
  subtitle: string;
  trashId?: PasarTrashId;
}

export interface PasarTrashVisual {
  trashId: PasarTrashId;
  group: THREE.Group;
  markerDiamond: THREE.Mesh;
  groundRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  phase: number;
}

export interface PasarPaket4Handles {
  trashVisuals: PasarTrashVisual[];
  sortingStationGroup: THREE.Group;
  sortingInteractRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  cleanBadgeEmblem: THREE.Mesh;
  cleanDecorGroup: THREE.Group;
  trashPoints: PasarPaket4InteractivePoint[];
  sortingPoint: PasarPaket4InteractivePoint;
}

function createHeaderTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  titleHex: string,
  subHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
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
    ctx.fillText(title, canvas.width / 2, 56);

    ctx.fillStyle = subHex;
    ctx.font = 'bold 22px Nunito, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 106);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBinFrontTexture(
  label: string,
  sub: string,
  bgHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 232);

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(24, 34, 208, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 70);

    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 22px Nunito, sans-serif';
    ctx.fillText(sub, 128, 152);

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 18px Nunito, sans-serif';
    ctx.fillText('PILAH DI SINI', 128, 204);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildTrashMeshByCategory(category: TrashCategoryId, variant: number): THREE.Group {
  const cluster = new THREE.Group();

  if (category === 'organik') {
    const leafDark = new THREE.MeshStandardMaterial({
      color: 0x3f6212,
      roughness: 0.9,
      flatShading: true
    });
    const leafBright = new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      roughness: 0.85,
      flatShading: true
    });
    const peelMat = new THREE.MeshStandardMaterial({
      color: variant % 2 === 0 ? 0xf59e0b : 0xea580c,
      roughness: 0.78,
      flatShading: true
    });
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.95,
      flatShading: true
    });

    const basePile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), leafDark);
    basePile.scale.set(1.25, 0.45, 1.15);
    basePile.position.set(0, 0.14, 0);
    basePile.castShadow = true;
    cluster.add(basePile);

    const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), leafBright);
    leaf1.position.set(-0.18, 0.24, 0.14);
    leaf1.rotation.set(0.25, 0.6, -0.18);
    cluster.add(leaf1);

    const peel1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.14), peelMat);
    peel1.position.set(0.18, 0.24, -0.08);
    peel1.rotation.set(-0.2, -0.5, 0.35);
    cluster.add(peel1);

    const crumb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.18), soilMat);
    crumb.position.set(0.05, 0.12, 0.24);
    crumb.rotation.y = 0.8;
    cluster.add(crumb);
  } else if (category === 'plastik') {
    const bottleMat = new THREE.MeshStandardMaterial({
      color: variant % 2 === 0 ? 0x38bdf8 : 0x7dd3fc,
      roughness: 0.28,
      metalness: 0.08,
      flatShading: true
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 });
    const pouchMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.42,
      flatShading: true
    });

    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.44, 8), bottleMat);
    bottle.position.set(-0.12, 0.13, 0.06);
    bottle.rotation.set(Math.PI * 0.46, 0.3, 0.5);
    bottle.castShadow = true;
    cluster.add(bottle);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 8), capMat);
    cap.position.set(-0.32, 0.16, 0.17);
    cap.rotation.set(Math.PI * 0.46, 0.3, 0.5);
    cluster.add(cap);

    const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), pouchMat);
    bag.scale.set(1.3, 0.52, 1.0);
    bag.position.set(0.18, 0.14, -0.08);
    bag.rotation.y = 0.7;
    bag.castShadow = true;
    cluster.add(bag);

    const bottle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.34, 8), bottleMat);
    bottle2.position.set(0.14, 0.19, 0.18);
    bottle2.rotation.set(0.4, 0.2, -1.1);
    cluster.add(bottle2);
  } else {
    // kertas / kardus
    const kraftMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.9,
      flatShading: true
    });
    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.88,
      flatShading: true
    });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.44), kraftMat);
    box.position.set(0, 0.13, 0);
    box.rotation.y = variant % 2 === 0 ? 0.38 : -0.45;
    box.castShadow = true;
    cluster.add(box);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.22), tapeMat);
    flap.position.set(0.04, 0.31, -0.16);
    flap.rotation.set(-0.48, variant % 2 === 0 ? 0.38 : -0.45, 0);
    cluster.add(flap);

    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.28), paperMat);
    sheet.position.set(-0.24, 0.05, 0.22);
    sheet.rotation.set(0.06, 0.85, 0.08);
    cluster.add(sheet);
  }

  return cluster;
}

function createCleanFlowerPlanter(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const y = TerrainMath.getPasarHeight(x, z);
  g.position.set(x, y, z);

  const potMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 });
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.82,
    flatShading: true
  });
  const flowerColors = [0xfacc15, 0xf43f5e, 0xfb923c];

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.56, 8), potMat);
  pot.position.y = 0.28;
  pot.castShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.12, 8), rimMat);
  rim.position.y = 0.58;
  g.add(rim);

  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), bushMat);
  bush.position.y = 0.88;
  bush.castShadow = true;
  g.add(bush);

  flowerColors.forEach((hex, i) => {
    const angle = (i / flowerColors.length) * Math.PI * 2;
    const bloom = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, flatShading: true })
    );
    bloom.position.set(Math.cos(angle) * 0.26, 1.18 + (i % 2) * 0.08, Math.sin(angle) * 0.26);
    g.add(bloom);
  });

  return g;
}

/**
 * Membangun seluruh properti 3D Paket 4 (BUILD 0.5H) di Pasar Murakata:
 * 1. 6 objek sampah 3D eksplisit (2 Organik, 2 Plastik, 2 Kertas) di 4 zona pasar.
 * 2. 3 tempat sampah pemilahan 3D berlabel jelas (ORGANIK, PLASTIK, KERTAS).
 * 3. Aksen visual bersih & asri ringan setelah Misi Pasar Bersih selesai.
 */
export function buildPasarPaket4Props(
  root: THREE.Group,
  physics: PhysicsSystem,
  maxAnisotropy = 4
): PasarPaket4Handles {
  // =========================================================================
  // 1. 6 OBJEK SAMPAH 3D DI 4 ZONA PASAR
  // =========================================================================
  const trashVisuals: PasarTrashVisual[] = [];
  const trashPoints: PasarPaket4InteractivePoint[] = [];

  PASAR_TRASH_ITEMS.forEach((item, idx) => {
    const ty = TerrainMath.getPasarHeight(item.x, item.z);
    const group = new THREE.Group();
    group.name = `PasarTrash_${item.id}`;
    group.position.set(item.x, ty, item.z);
    group.visible = false; // Hanya tampil saat Misi Pasar Bersih aktif & belum dikumpulkan

    const meshCluster = buildTrashMeshByCategory(item.category, idx);
    group.add(meshCluster);

    const catColor =
      item.category === 'organik' ? 0x22c55e : item.category === 'plastik' ? 0x38bdf8 : 0xf59e0b;

    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.82, 20),
      new THREE.MeshBasicMaterial({
        color: catColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const markerDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: catColor,
        emissiveIntensity: 0.55,
        roughness: 0.35
      })
    );
    markerDiamond.position.y = 1.25;
    group.add(markerDiamond);

    root.add(group);
    trashVisuals.push({
      trashId: item.id,
      group,
      markerDiamond,
      groundRing,
      phase: idx * 0.9
    });

    trashPoints.push({
      id: `paket4-trash-${item.id}`,
      kind: 'trash',
      x: item.x,
      z: item.z,
      radius: 3.1,
      title: `KUMPULKAN: ${item.name.toUpperCase()}`,
      subtitle: 'Sentuh / Tekan [E] untuk membersihkan sampah pasar',
      trashId: item.id
    });
  });

  // =========================================================================
  // 2. STASIUN 3 TEMPAT SAMPAH PEMILAHAN (ORGANIK • PLASTIK • KERTAS)
  // =========================================================================
  const sx = SORTING_STATION_POS.x;
  const sz = SORTING_STATION_POS.z;
  const sy = TerrainMath.getPasarHeight(sx, sz);

  const sortingStationGroup = new THREE.Group();
  sortingStationGroup.name = 'PasarSortingBinsStation';
  sortingStationGroup.position.set(sx, sy, sz);
  sortingStationGroup.rotation.y = SORTING_STATION_POS.rotY;

  const baseDeckMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
  const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.84 });
  const darkChuteMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.92 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.16, 1.55), baseDeckMat);
  deck.position.set(0, 0.08, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  sortingStationGroup.add(deck);

  // Dua tiang penyangga papan belakang
  [-1.95, 1.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.18), frameWoodMat);
    post.position.set(px, 1.35, -0.58);
    post.castShadow = true;
    sortingStationGroup.add(post);
  });

  // Papan judul stasiun pemilahan
  const headerTex = createHeaderTexture(
    'TEMPAT PEMILAHAN SAMPAH',
    'ORGANIK • PLASTIK • KERTAS',
    '#14532d',
    '#facc15',
    '#fef08a',
    '#bbf7d0',
    maxAnisotropy
  );
  const headerMat = new THREE.MeshBasicMaterial({ map: headerTex });
  const headerBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.88, 0.14), [
    frameWoodMat,
    frameWoodMat,
    frameWoodMat,
    frameWoodMat,
    headerMat,
    headerMat
  ]);
  headerBoard.position.set(0, 2.25, -0.58);
  headerBoard.castShadow = true;
  sortingStationGroup.add(headerBoard);

  // Bintang emas penanda "Pasar Bersih" di puncak papan (tampil saat cleanup selesai)
  const cleanBadgeEmblem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x22c55e,
      emissiveIntensity: 0.65,
      roughness: 0.3
    })
  );
  cleanBadgeEmblem.position.set(0, 2.95, -0.58);
  cleanBadgeEmblem.visible = false;
  sortingStationGroup.add(cleanBadgeEmblem);

  // 3 tempat sampah berdampingan dengan label jelas per kategori
  const binConfigs: Array<{ catId: TrashCategoryId; ox: number; sub: string; bgHex: string }> = [
    { catId: 'organik', ox: -1.28, sub: 'Sayur & Makanan', bgHex: '#15803d' },
    { catId: 'plastik', ox: 0.0, sub: 'Botol & Kemasan', bgHex: '#0369a1' },
    { catId: 'kertas', ox: 1.28, sub: 'Kertas & Kardus', bgHex: '#b45309' }
  ];

  binConfigs.forEach((cfg) => {
    const catSpec = TRASH_CATEGORIES.find((c) => c.id === cfg.catId)!;
    const binGroup = new THREE.Group();
    binGroup.position.set(cfg.ox, 0.16, 0.05);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: catSpec.colorHex,
      roughness: 0.56,
      flatShading: true
    });
    const frontTex = createBinFrontTexture(catSpec.label, cfg.sub, cfg.bgHex, maxAnisotropy);
    const frontMat = new THREE.MeshBasicMaterial({ map: frontTex });

    // Badan tong sampah
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.08, 0.84), [
      bodyMat,
      bodyMat,
      bodyMat,
      bodyMat,
      frontMat,
      bodyMat
    ]);
    body.position.y = 0.54;
    body.castShadow = true;
    body.receiveShadow = true;
    binGroup.add(body);

    // Tutup pelindung atas miring ringan
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.34, 0.9), bodyMat);
    hood.position.set(0, 1.24, -0.02);
    hood.castShadow = true;
    binGroup.add(hood);

    // Lubang masukkan sampah di bagian depan tutup
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.1), darkChuteMat);
    slot.position.set(0, 1.22, 0.43);
    binGroup.add(slot);

    sortingStationGroup.add(binGroup);
  });

  // Ring interaksi di depan stasiun pemilahan
  const sortingInteractRing = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.85, 28),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72
    })
  );
  sortingInteractRing.rotation.x = -Math.PI / 2;
  sortingInteractRing.position.set(0, 0.06, 1.75);
  sortingInteractRing.visible = false;
  sortingStationGroup.add(sortingInteractRing);

  root.add(sortingStationGroup);
  // Collider kompak pada stasiun tong sampah agar tidak ditembus karakter
  physics.addCylinder(sx, sz, 1.65, sy, sy + 2.8);

  // Titik interaksi tepat di depan stasiun pemilahan (mengikuti rotY)
  const frontDist = 1.85;
  const frontX = sx + Math.sin(SORTING_STATION_POS.rotY) * frontDist;
  const frontZ = sz + Math.cos(SORTING_STATION_POS.rotY) * frontDist;

  const sortingPoint: PasarPaket4InteractivePoint = {
    id: 'paket4-sorting-bins',
    kind: 'sorting-bins',
    x: frontX,
    z: frontZ,
    radius: 3.6,
    title: 'PILAH SAMPAH PASAR',
    subtitle: 'Sentuh / Tekan [E] untuk memilah Organik • Plastik • Kertas'
  };

  // =========================================================================
  // 3. AKSEN VISUAL PASAR BERSIH (POT BUNGA SEGAR DI 4 ZONA — RINGAN)
  // =========================================================================
  const cleanDecorGroup = new THREE.Group();
  cleanDecorGroup.name = 'PasarCleanBonusDecor';
  const cleanFlowerCoords: Array<[number, number]> = [
    [-9.4, -0.6],
    [10.2, -6.8],
    [11.8, 3.2],
    [-4.2, -24.5]
  ];
  cleanFlowerCoords.forEach(([fx, fz]) => {
    cleanDecorGroup.add(createCleanFlowerPlanter(fx, fz));
  });
  cleanDecorGroup.visible = false;
  root.add(cleanDecorGroup);

  return {
    trashVisuals,
    sortingStationGroup,
    sortingInteractRing,
    cleanBadgeEmblem,
    cleanDecorGroup,
    trashPoints,
    sortingPoint
  };
}

export function updatePasarPaket4Visuals(
  handles: PasarPaket4Handles,
  ecoState: PasarEconomyState | null,
  elapsed: number
): void {
  if (!ecoState) return;
  const cleanup = ecoState.cleanup;
  const isActive = cleanup.missionStatus === 'ACTIVE';
  const isCompleted = cleanup.missionStatus === 'COMPLETED';
  const collectedCount = countCollectedTrash(cleanup);
  const sortedCount = countSortedTrash(cleanup);

  // 1. Update visibilitas & animasi ringan 6 objek sampah 3D
  for (let i = 0; i < handles.trashVisuals.length; i++) {
    const tv = handles.trashVisuals[i];
    const shouldShow = isActive && !cleanup.collectedTrash[tv.trashId];
    tv.group.visible = shouldShow;
    if (shouldShow) {
      tv.markerDiamond.rotation.y = elapsed * 2.2 + tv.phase;
      tv.markerDiamond.position.y = 1.2 + Math.sin(elapsed * 3.0 + tv.phase) * 0.16;
      const pulse = 0.52 + Math.sin(elapsed * 3.2 + tv.phase) * 0.24;
      tv.groundRing.material.opacity = pulse;
    }
  }

  // 2. Ring interaksi stasiun pemilahan (aktif ketika misi bersih aktif/selesai; bersinar kuat saat 6/6 terkumpul!)
  const readyToSort = isActive && collectedCount === PASAR_TRASH_ITEMS.length && sortedCount < PASAR_TRASH_ITEMS.length;
  handles.sortingInteractRing.visible = isActive || isCompleted;
  if (handles.sortingInteractRing.visible) {
    handles.sortingInteractRing.material.color.setHex(
      readyToSort ? 0xfacc15 : isCompleted ? 0x34d399 : 0x4ade80
    );
    handles.sortingInteractRing.material.opacity = readyToSort
      ? 0.65 + Math.sin(elapsed * 4.2) * 0.28
      : 0.42 + Math.sin(elapsed * 2.0) * 0.16;
  }

  // 3. Aksen visual bersih & asri muncul setelah Misi Pasar Bersih selesai
  handles.cleanDecorGroup.visible = isCompleted;
  handles.cleanBadgeEmblem.visible = isCompleted;
  if (isCompleted) {
    handles.cleanBadgeEmblem.rotation.y = elapsed * 1.6;
    handles.cleanBadgeEmblem.position.y = 2.95 + Math.sin(elapsed * 2.4) * 0.1;
  }
}

export function getActivePasarPaket4Points(
  handles: PasarPaket4Handles | null,
  ecoState: PasarEconomyState | null
): PasarPaket4InteractivePoint[] {
  if (!handles || !ecoState) return [];
  const cleanup = ecoState.cleanup;
  const active: PasarPaket4InteractivePoint[] = [];

  if (cleanup.missionStatus === 'ACTIVE') {
    for (let i = 0; i < handles.trashPoints.length; i++) {
      const tp = handles.trashPoints[i];
      if (tp.trashId && !cleanup.collectedTrash[tp.trashId]) {
        active.push(tp);
      }
    }

    const collected = countCollectedTrash(cleanup);
    const sorted = countSortedTrash(cleanup);
    if (collected === PASAR_TRASH_ITEMS.length && sorted < PASAR_TRASH_ITEMS.length) {
      active.push({
        ...handles.sortingPoint,
        title: `PILAH SAMPAH (${sorted}/6 TERPILAH)`,
        subtitle: 'Sentuh / Tekan [E] untuk memilah ke Organik • Plastik • Kertas'
      });
    } else if (collected === PASAR_TRASH_ITEMS.length && !cleanup.challengeSolved) {
      active.push({
        ...handles.sortingPoint,
        title: 'TANTANGAN KEBERSIHAN PASAR',
        subtitle: 'Sentuh / Tekan [E] untuk menyelesaikan keputusan kebersihan'
      });
    } else {
      active.push({
        ...handles.sortingPoint,
        title: `TEMPAT PEMILAHAN (${collected}/6 TERKUMPUL)`,
        subtitle: 'Sentuh / Tekan [E] untuk melihat progres Pasar Bersih'
      });
    }
  } else if (cleanup.missionStatus === 'COMPLETED') {
    active.push({
      ...handles.sortingPoint,
      title: 'PASAR BERSIH SELESAI ✓',
      subtitle: 'Sentuh / Tekan [E] untuk membuka Evaluasi & Hasil Akhir Pasar'
    });
  }

  return active;
}
