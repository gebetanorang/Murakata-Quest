import * as THREE from 'three';
import type { PasarEconomyState, PasarLocationId } from './pasarEconomy';
import {
  DISTRIBUTION_PACKAGES,
  type DistributionPackageId
} from './pasarPaket3';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';

export interface PasarInteractivePoint {
  id: string;
  kind: 'kiosk' | 'pickup' | 'dropoff';
  x: number;
  z: number;
  radius: number;
  title: string;
  subtitle: string;
  packageId?: DistributionPackageId;
  zoneId?: PasarLocationId;
}

export interface PasarPackageVisual {
  packageId: DistributionPackageId;
  group: THREE.Group;
  floatCube: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface PasarDropoffVisual {
  packageId: DistributionPackageId;
  zoneId: PasarLocationId;
  group: THREE.Group;
  ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  beacon: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  diamond: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshStandardMaterial>;
  phase: number;
}

export interface PasarPaket3Handles {
  kioskGroup: THREE.Group;
  kioskInteractRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  kioskStockCrates: THREE.Mesh[];
  kioskPoint: PasarInteractivePoint;
  packageVisuals: PasarPackageVisual[];
  dropoffVisuals: PasarDropoffVisual[];
  pickupPoints: PasarInteractivePoint[];
  dropoffPoints: PasarInteractivePoint[];
}

function createBoardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  titleHex: string,
  subHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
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
    ctx.fillText(title, canvas.width / 2, 62);

    ctx.fillStyle = subHex;
    ctx.font = 'bold 22px Nunito, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPriceBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAPAN HARGA', canvas.width / 2, 58);

    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 21px Nunito, sans-serif';
    ctx.fillText('KIOS PEDAGANG CILIK', canvas.width / 2, 92);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(28, 114, canvas.width - 56, 3);

    const lines = [
      { label: 'Promo (+5%)', sub: 'Ramah Hemat', y: 162, col: '#86efac' },
      { label: 'Standar (+15%)', sub: 'Wajar Pasar', y: 236, col: '#fde68a' },
      { label: 'Premium (+25%)', sub: 'Kualitas Khusus', y: 310, col: '#fdba74' }
    ];
    lines.forEach((ln) => {
      ctx.fillStyle = ln.col;
      ctx.font = 'bold 26px Fredoka, sans-serif';
      ctx.fillText(ln.label, canvas.width / 2, ln.y);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '19px Nunito, sans-serif';
      ctx.fillText(ln.sub, canvas.width / 2, ln.y + 28);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Membangun objek 3D Paket 3 di dalam area Pasar Murakata yang sudah ada:
 * 1. KIOS PEDAGANG CILIK di Zona 5 (Distribusi & Transaksi) — x=-1.6, z=-33.0
 * 2. 4 Paket Distribusi Khusus di loading bay Zona 5
 * 3. 4 Titik Tujuan Distribusi di Zona 2, 3, 4, dan 5
 */
export function buildPasarPaket3Props(
  root: THREE.Group,
  physics: PhysicsSystem,
  maxAnisotropy = 4
): PasarPaket3Handles {
  // =========================================================================
  // 1. KIOS PEDAGANG CILIK (Zona 5 — ruang terbuka antara Gudang & Meja Transaksi)
  // =========================================================================
  const kx = -1.6;
  const kz = -33.0;
  const ky = TerrainMath.getPasarHeight(kx, kz);

  const kioskGroup = new THREE.Group();
  kioskGroup.name = 'KiosPedagangCilik';
  kioskGroup.position.set(kx, ky, kz);

  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 });
  const woodLightMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.62 });
  const canopyPrimaryMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.68,
    flatShading: true
  });
  const canopyStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.62,
    flatShading: true
  });

  // Lantai panggung kios
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 3.0), woodDarkMat);
  deck.position.set(0, 0.11, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  kioskGroup.add(deck);

  // Meja penjualan depan (menghadap Selatan +Z)
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.05, 0.92), woodLightMat);
  counterBody.position.set(0, 0.74, 0.88);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  kioskGroup.add(counterBody);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.14, 1.12), counterTopMat);
  counterTop.position.set(0, 1.32, 0.88);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  kioskGroup.add(counterTop);

  // Lis dekoratif depan meja
  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.22, 0.08), canopyStripeMat);
  counterTrim.position.set(0, 1.02, 1.36);
  kioskGroup.add(counterTrim);

  // Rak barang belakang 3 tingkat
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.35, 0.56), woodDarkMat);
  shelfFrame.position.set(0, 1.4, -1.05);
  shelfFrame.castShadow = true;
  kioskGroup.add(shelfFrame);

  [0.85, 1.48, 2.1].forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 0.68), counterTopMat);
    plank.position.set(0, sy, -0.98);
    kioskGroup.add(plank);
  });

  // 4 Tiang penyangga kanopi
  [
    [-2.05, -1.25],
    [2.05, -1.25],
    [-2.05, 1.25],
    [2.05, 1.25]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 0.22), woodDarkMat);
    post.position.set(px, 1.84, pz);
    post.castShadow = true;
    kioskGroup.add(post);
  });

  // Atap kanopi pelindung bergaris teal & emas
  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.28, 3.55), canopyPrimaryMat);
  roofBase.position.set(0, 3.56, 0.08);
  roofBase.rotation.x = 0.08;
  roofBase.castShadow = true;
  kioskGroup.add(roofBase);

  [-1.6, 0, 1.6].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.3, 3.58), canopyStripeMat);
    stripe.position.set(sx, 3.58, 0.08);
    stripe.rotation.x = 0.08;
    kioskGroup.add(stripe);
  });

  // Papan nama KIOS PEDAGANG CILIK di bagian atas depan
  const signTex = createBoardTexture(
    'KIOS PEDAGANG CILIK',
    'Jual Barang • Atur Harga • Hitung Untung',
    '#134e4a',
    '#fbbf24',
    '#fef08a',
    '#ccfbf1'
  );
  signTex.anisotropy = maxAnisotropy;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.35, 1.05, 0.16), [
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    signMat,
    signMat
  ]);
  signBoard.position.set(0, 4.22, 1.32);
  kioskGroup.add(signBoard);

  // Papan harga berdiri di sisi kanan depan kios
  const priceBoardGroup = new THREE.Group();
  priceBoardGroup.position.set(2.72, 0, 1.2);
  priceBoardGroup.rotation.y = -0.28;

  const standLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodDarkMat);
  standLegL.position.set(-0.42, 0.7, 0);
  const standLegR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodDarkMat);
  standLegR.position.set(0.42, 0.7, 0);
  priceBoardGroup.add(standLegL, standLegR);

  const priceTex = createPriceBoardTexture();
  priceTex.anisotropy = maxAnisotropy;
  const priceMat = new THREE.MeshBasicMaterial({ map: priceTex });
  const pricePanel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.38, 0.12), [
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    priceMat,
    priceMat
  ]);
  pricePanel.position.set(0, 1.18, 0);
  pricePanel.castShadow = true;
  priceBoardGroup.add(pricePanel);
  kioskGroup.add(priceBoardGroup);

  // Indikator stok barang 3D (6 peti/keranjang yang tampil dinamis mengikuti isi kioskStock)
  const crateSpecs: Array<{ x: number; y: number; z: number; color: number }> = [
    { x: -1.25, y: 1.56, z: 0.85, color: 0x22c55e },
    { x: 0.0, y: 1.56, z: 0.85, color: 0x0ea5e9 },
    { x: 1.25, y: 1.56, z: 0.85, color: 0xf97316 },
    { x: -1.1, y: 1.14, z: -0.96, color: 0xeab308 },
    { x: 0.0, y: 1.76, z: -0.96, color: 0x10b981 },
    { x: 1.1, y: 2.38, z: -0.96, color: 0xf43f5e }
  ];
  const kioskStockCrates: THREE.Mesh[] = [];
  crateSpecs.forEach((cs) => {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.4, 0.52),
      new THREE.MeshStandardMaterial({
        color: cs.color,
        roughness: 0.62,
        flatShading: true
      })
    );
    crate.position.set(cs.x, cs.y, cs.z);
    crate.castShadow = true;
    crate.visible = false;
    kioskGroup.add(crate);
    kioskStockCrates.push(crate);
  });

  // Ring area interaksi pembeli di depan meja penjualan
  const kioskInteractRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.48, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    })
  );
  kioskInteractRing.rotation.x = -Math.PI / 2;
  kioskInteractRing.position.set(0, 0.08, 2.75);
  kioskGroup.add(kioskInteractRing);

  root.add(kioskGroup);

  // Collider padat pada bangunan kios (menyisakan area interaksi depan z = -30.25 bebas dilewati)
  physics.addBox(kx - 2.35, kx + 2.35, ky - 0.5, ky + 4.4, kz - 1.55, kz + 1.45, false);

  const kioskPoint: PasarInteractivePoint = {
    id: 'kios-pedagang-cilik',
    kind: 'kiosk',
    x: kx,
    z: kz + 2.75,
    radius: 3.4,
    title: 'KIOS PEDAGANG CILIK',
    subtitle: 'Kelola stok, atur harga jual, dan layani 4 pembeli'
  };

  // =========================================================================
  // 2. 4 PAKET DISTRIBUSI KHUSUS DI ZONA 5 (Loading Bay)
  // =========================================================================
  const packageVisuals: PasarPackageVisual[] = [];
  const pickupPoints: PasarInteractivePoint[] = [];

  DISTRIBUTION_PACKAGES.forEach((pkg, idx) => {
    const py = TerrainMath.getPasarHeight(pkg.pickupX, pkg.pickupZ);
    const group = new THREE.Group();
    group.name = `DistPackage_${pkg.id}`;
    group.position.set(pkg.pickupX, py, pkg.pickupZ);

    // Alas palet kayu kecil
    const pallet = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.14, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 })
    );
    pallet.position.y = 0.07;
    pallet.receiveShadow = true;
    group.add(pallet);

    // Peti paket berwarna sesuai zona tujuan
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.72, 0.86),
      new THREE.MeshStandardMaterial({
        color: pkg.colorHex,
        roughness: 0.52,
        flatShading: true
      })
    );
    box.position.y = 0.5;
    box.castShadow = true;
    group.add(box);

    // Pita pengikat silang
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    const strapA = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.74, 0.14), strapMat);
    strapA.position.y = 0.5;
    const strapB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.9), strapMat);
    strapB.position.y = 0.5;
    group.add(strapA, strapB);

    // Penanda melayang di atas paket
    const floatCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: pkg.colorHex,
        emissiveIntensity: 0.55
      })
    );
    floatCube.position.y = 1.42;
    group.add(floatCube);

    group.visible = false;
    root.add(group);

    packageVisuals.push({
      packageId: pkg.id,
      group,
      floatCube,
      baseY: py,
      phase: idx * 1.1
    });

    pickupPoints.push({
      id: `pickup-${pkg.id}`,
      kind: 'pickup',
      x: pkg.pickupX,
      z: pkg.pickupZ,
      radius: 2.35,
      packageId: pkg.id,
      title: `AMBIL ${pkg.name.toUpperCase()}`,
      subtitle: `Tujuan: ${pkg.targetZoneName}`
    });
  });

  // =========================================================================
  // 3. 4 TITIK DROP-OFF DISTRIBUSI (Zona 2, 3, 4, dan 5)
  // =========================================================================
  const dropoffVisuals: PasarDropoffVisual[] = [];
  const dropoffPoints: PasarInteractivePoint[] = [];

  DISTRIBUTION_PACKAGES.forEach((pkg, idx) => {
    const dy = TerrainMath.getPasarHeight(pkg.dropoffX, pkg.dropoffZ);
    const group = new THREE.Group();
    group.name = `DistDropoff_${pkg.targetZoneId}`;
    group.position.set(pkg.dropoffX, dy, pkg.dropoffZ);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 24),
      new THREE.MeshBasicMaterial({
        color: pkg.colorHex,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.1, 3.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: pkg.colorHex,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beacon.position.y = 1.65;
    group.add(beacon);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: pkg.colorHex,
        emissiveIntensity: 0.65
      })
    );
    diamond.position.y = 2.6;
    group.add(diamond);

    group.visible = false;
    root.add(group);

    dropoffVisuals.push({
      packageId: pkg.id,
      zoneId: pkg.targetZoneId,
      group,
      ring,
      beacon,
      diamond,
      phase: idx * 0.9
    });

    dropoffPoints.push({
      id: `dropoff-${pkg.targetZoneId}`,
      kind: 'dropoff',
      x: pkg.dropoffX,
      z: pkg.dropoffZ,
      radius: 3.1,
      zoneId: pkg.targetZoneId,
      title: `SERAHKAN PAKET • ${pkg.targetZoneName.split('(')[0].trim().toUpperCase()}`,
      subtitle: 'Tekan INTERAKSI untuk menyerahkan paket distribusi yang dibawa'
    });
  });

  return {
    kioskGroup,
    kioskInteractRing,
    kioskStockCrates,
    kioskPoint,
    packageVisuals,
    dropoffVisuals,
    pickupPoints,
    dropoffPoints
  };
}

/**
 * Memperbarui animasi & visibilitas visual 3D Paket 3 setiap frame berdasarkan state ekonomi aktual.
 */
export function updatePasarPaket3Visuals(
  handles: PasarPaket3Handles,
  ecoState: PasarEconomyState | null,
  elapsed: number
): void {
  const tradingStatus = ecoState?.trading?.missionStatus ?? 'LOCKED';
  const distStatus = ecoState?.distribution?.missionStatus ?? 'LOCKED';

  // 1. Indikator stok 3D & ring interaksi Kios Pedagang Cilik
  const totalKioskUnits = ecoState
    ? Object.values(ecoState.trading.kioskStock).reduce((sum, e) => sum + e.qty, 0)
    : 0;
  for (let i = 0; i < handles.kioskStockCrates.length; i++) {
    handles.kioskStockCrates[i].visible = i < totalKioskUnits;
  }

  const kioskHighlighted = tradingStatus === 'ACTIVE' || tradingStatus === 'AVAILABLE';
  handles.kioskInteractRing.visible = tradingStatus !== 'LOCKED';
  handles.kioskInteractRing.material.opacity = kioskHighlighted
    ? 0.48 + Math.sin(elapsed * 3.0) * 0.22
    : 0.22;
  handles.kioskInteractRing.material.color.setHex(
    tradingStatus === 'ACTIVE' ? 0x34d399 : 0xfbbf24
  );

  // 2. Paket distribusi di area gudang Zona 5
  const distShowCrates = distStatus === 'ACTIVE' || distStatus === 'AVAILABLE';
  const carriedId = ecoState?.distribution?.carryingPackageId ?? null;

  for (let i = 0; i < handles.packageVisuals.length; i++) {
    const pv = handles.packageVisuals[i];
    const isDelivered = ecoState?.distribution?.deliveredPackages[pv.packageId] === true;
    const isCarried = carriedId === pv.packageId;
    const visible = distShowCrates && !isDelivered && !isCarried;
    pv.group.visible = visible;
    if (visible) {
      pv.floatCube.visible = distStatus === 'ACTIVE' && carriedId === null;
      pv.floatCube.position.y = 1.42 + Math.sin(elapsed * 2.8 + pv.phase) * 0.16;
      pv.floatCube.rotation.y = elapsed * 1.9 + pv.phase;
    }
  }

  // 3. Beacon drop-off di 4 zona
  const showDropoffs = distStatus === 'ACTIVE' && carriedId !== null;
  for (let i = 0; i < handles.dropoffVisuals.length; i++) {
    const dv = handles.dropoffVisuals[i];
    const isDelivered = ecoState?.distribution?.deliveredPackages[dv.packageId] === true;
    const isCurrentTarget = carriedId === dv.packageId;
    // Tampilkan semua zona yang belum terkirim saat membawa paket agar pemain memilih zona yang tepat
    const visible = showDropoffs && !isDelivered;
    dv.group.visible = visible;
    if (visible) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + dv.phase);
      dv.ring.material.opacity = isCurrentTarget ? 0.65 + pulse * 0.3 : 0.38;
      dv.beacon.material.opacity = isCurrentTarget ? 0.22 + pulse * 0.14 : 0.1;
      dv.diamond.position.y = 2.55 + Math.sin(elapsed * 2.6 + dv.phase) * 0.22;
      dv.diamond.rotation.y = elapsed * 2.0 + dv.phase;
      dv.diamond.scale.setScalar(isCurrentTarget ? 1.12 : 0.78);
    }
  }
}

/**
 * Mengembalikan daftar titik interaksi Paket 3 yang saat ini relevan untuk dideteksi di engine.
 */
export function getActivePasarInteractivePoints(
  handles: PasarPaket3Handles,
  ecoState: PasarEconomyState | null
): PasarInteractivePoint[] {
  if (!ecoState) return [];
  const active: PasarInteractivePoint[] = [];

  // Kios Pedagang Cilik dapat diakses ketika Paket 2 sudah selesai (trading !== LOCKED)
  if (ecoState.trading.missionStatus !== 'LOCKED') {
    active.push(handles.kioskPoint);
  }

  // Titik ambil & antar paket distribusi hanya aktif saat Misi Distribusi berjalan
  if (ecoState.distribution.missionStatus === 'ACTIVE') {
    const carriedId = ecoState.distribution.carryingPackageId;
    if (carriedId === null) {
      for (let i = 0; i < handles.pickupPoints.length; i++) {
        const pt = handles.pickupPoints[i];
        if (pt.packageId && !ecoState.distribution.deliveredPackages[pt.packageId]) {
          active.push(pt);
        }
      }
    } else {
      // Pemain sedang membawa 1 paket: tampilkan titik drop-off untuk semua zona (zona salah akan menolak dengan edukatif!)
      for (let i = 0; i < handles.dropoffPoints.length; i++) {
        const pt = handles.dropoffPoints[i];
        const matchingPkg = DISTRIBUTION_PACKAGES.find((p) => p.targetZoneId === pt.zoneId);
        if (matchingPkg && !ecoState.distribution.deliveredPackages[matchingPkg.id]) {
          active.push(pt);
        }
      }
    }
  }

  return active;
}
