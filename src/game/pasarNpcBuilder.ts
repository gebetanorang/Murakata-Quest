import * as THREE from 'three';
import type { PhysicsSystem } from './physics';
import { TerrainMath } from './terrain';

export type PasarNpcRoleId =
  | 'penjaga'
  | 'pedagang-sayur'
  | 'pedagang-ikan'
  | 'pedagang-warung'
  | 'petugas-distribusi'
  | 'pembeli';

export interface PasarNpcRef {
  id: string;
  name: string;
  roleLabel: string;
  roleId: PasarNpcRoleId;
  x: number;
  z: number;
  interactRadius: number;
  defaultFacing: number;
  dialogs: string[];
  isShopper: boolean;
  patrol?: {
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    speed: number;
    phase: number;
  };
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  markerDiamond: THREE.Mesh | null;
}

interface PasarNpcBlueprint {
  id: string;
  name: string;
  tagText: string;
  roleLabel: string;
  roleId: PasarNpcRoleId;
  x: number;
  z: number;
  facing: number;
  interactRadius: number;
  shirtHex: number;
  accentHex: number;
  pantsHex: number;
  hatStyle: 'peci' | 'tanggui' | 'cap' | 'scarf' | 'hair';
  hatHex: number;
  tagBg: string;
  tagBorder: string;
  isShopper: boolean;
  patrol?: {
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    speed: number;
    phase: number;
  };
  dialogs: string[];
}

const PASAR_NPC_BLUEPRINTS: PasarNpcBlueprint[] = [
  {
    id: 'pasar-penjaga',
    name: 'PENJAGA PASAR',
    tagText: 'PENJAGA PASAR',
    roleLabel: 'ZONA 1 — GERBANG PASAR MURAKATA',
    roleId: 'penjaga',
    x: -4.2,
    z: 16.5,
    facing: Math.PI * 0.24,
    interactRadius: 4.3,
    shirtHex: 0xb45309,
    accentHex: 0xfacc15,
    pantsHex: 0x334155,
    hatStyle: 'peci',
    hatHex: 0x1e293b,
    tagBg: 'rgba(120, 53, 15, 0.92)',
    tagBorder: '#fde047',
    isShopper: false,
    dialogs: [
      'Selamat datang di Pasar Murakata! Di sini kamu bisa mengenal berbagai kegiatan ekonomi masyarakat Banua. Ada pedagang, pembeli, hasil pertanian, hasil sungai, dan berbagai kebutuhan sehari-hari.',
      'Pasar Murakata memiliki lima zona: Zona 1 Gerbang Pasar di sini, Zona 2 Pasar Sayur & Buah di sisi Barat, Zona 3 Pasar Ikan & Hasil Bumi di Timur Laut, Zona 4 Warung Makan di Tenggara, dan Zona 5 Distribusi & Transaksi di Utara.',
      'Silakan jelajahi setiap zona dan ajak bicara para pedagang serta petugas pasar untuk mengenal proses produksi, distribusi, dan konsumsi di Bumi Murakata!'
    ]
  },
  {
    id: 'pasar-pedagang-sayur',
    name: 'PEDAGANG SAYUR DAN BUAH',
    tagText: 'PEDAGANG SAYUR',
    roleLabel: 'ZONA 2 — PASAR SAYUR & BUAH',
    roleId: 'pedagang-sayur',
    x: -13.5,
    z: -9.2,
    facing: 0,
    interactRadius: 4.2,
    shirtHex: 0x15803d,
    accentHex: 0x86efac,
    pantsHex: 0x422006,
    hatStyle: 'tanggui',
    hatHex: 0xd97706,
    tagBg: 'rgba(20, 83, 45, 0.92)',
    tagBorder: '#4ade80',
    isShopper: false,
    dialogs: [
      'Silakan lihat dagangan kami! Ada beras, cabai, tomat, jagung, pisang, jeruk, dan hasil pertanian lainnya. Sebagian barang ini berasal dari petani yang memasok kebutuhan pasar.',
      'Petani melakukan kegiatan produksi dengan menanam serta memanen hasil bumi. Pedagang lalu membantu menghubungkan hasil panen petani agar mudah diperoleh oleh masyarakat.'
    ]
  },
  {
    id: 'pasar-pedagang-ikan',
    name: 'PEDAGANG IKAN',
    tagText: 'PEDAGANG IKAN',
    roleLabel: 'ZONA 3 — PASAR IKAN & HASIL BUMI',
    roleId: 'pedagang-ikan',
    x: 13.8,
    z: -14.4,
    facing: 0,
    interactRadius: 4.2,
    shirtHex: 0x0369a1,
    accentHex: 0xbae6fd,
    pantsHex: 0x1e293b,
    hatStyle: 'cap',
    hatHex: 0x0c4a6e,
    tagBg: 'rgba(12, 74, 110, 0.92)',
    tagBorder: '#38bdf8',
    isShopper: false,
    dialogs: [
      'Selamat datang! Di sini tersedia hasil perikanan dan hasil bumi. Barang-barang ini didatangkan dari para pemasok agar bisa memenuhi kebutuhan masyarakat.',
      'Ikan sungai dan hasil alam harus didistribusikan dengan cepat supaya tetap segar. Kegiatan distribusi sangat penting agar kebutuhan masyarakat di berbagai daerah terpenuhi.'
    ]
  },
  {
    id: 'pasar-pedagang-warung',
    name: 'PEDAGANG WARUNG',
    tagText: 'PEDAGANG WARUNG',
    roleLabel: 'ZONA 4 — WARUNG MAKAN',
    roleId: 'pedagang-warung',
    x: 19.8,
    z: 6.2,
    facing: -Math.PI / 2,
    interactRadius: 4.2,
    shirtHex: 0xc2410c,
    accentHex: 0xfef3c7,
    pantsHex: 0x44403c,
    hatStyle: 'scarf',
    hatHex: 0xf59e0b,
    tagBg: 'rgba(154, 52, 18, 0.92)',
    tagBorder: '#fde047',
    isShopper: false,
    dialogs: [
      'Selamat datang di warung kami! Bahan makanan diolah menjadi makanan yang siap dinikmati oleh pembeli. Kegiatan ini merupakan bagian dari aktivitas ekonomi masyarakat.',
      'Mengolah beras, sayuran, dan ikan menjadi hidangan siap santap adalah contoh kegiatan produksi, sedangkan pembeli yang menikmati hidangan melakukan kegiatan konsumsi.'
    ]
  },
  {
    id: 'pasar-petugas-distribusi',
    name: 'PETUGAS GROSIR & DISTRIBUSI',
    tagText: 'GROSIR & DISTRIBUSI',
    roleLabel: 'ZONA 5 — GROSIR & DISTRIBUSI',
    roleId: 'petugas-distribusi',
    x: 4.5,
    z: -30.1,
    facing: 0,
    interactRadius: 4.3,
    shirtHex: 0x1d4ed8,
    accentHex: 0xfacc15,
    pantsHex: 0x1e293b,
    hatStyle: 'cap',
    hatHex: 0xd97706,
    tagBg: 'rgba(30, 58, 138, 0.92)',
    tagBorder: '#facc15',
    isShopper: false,
    dialogs: [
      'Selamat datang di area Grosir dan Distribusi! Di sini tersedia kebutuhan pokok seperti minyak goreng, gula pasir, dan telur, sekaligus pusat penyaluran barang ke seluruh kios pasar.',
      'Di area gudang dan bongkar muat ini, pemasok dan distributor bekerja sama mengatur pengiriman stok antarkios sehingga kegiatan ekonomi di Pasar Murakata terus berjalan lancar.'
    ]
  },
  {
    id: 'pasar-pembeli-1',
    name: 'PEMBELI PASAR',
    tagText: 'PEMBELI',
    roleLabel: 'PENGUNJUNG ZONA SAYUR & BUAH',
    roleId: 'pembeli',
    x: -18.5,
    z: -8.8,
    facing: Math.PI / 2,
    interactRadius: 3.3,
    shirtHex: 0x0d9488,
    accentHex: 0xfef9c3,
    pantsHex: 0x334155,
    hatStyle: 'scarf',
    hatHex: 0x10b981,
    tagBg: 'rgba(15, 118, 110, 0.88)',
    tagBorder: '#99f6e4',
    isShopper: true,
    patrol: {
      startX: -21.4,
      startZ: -8.8,
      endX: -16.0,
      endZ: -8.8,
      speed: 0.34,
      phase: 0.4
    },
    dialogs: [
      'Halo! Saya sedang berjalan-jalan melihat sayur segar, cabai, dan buah Banua di Zona 2. Suasana Pasar Murakata ramai dan tertata rapi!'
    ]
  },
  {
    id: 'pasar-pembeli-2',
    name: 'PEMBELI PASAR',
    tagText: 'PEMBELI',
    roleLabel: 'PENGUNJUNG ZONA PASAR IKAN',
    roleId: 'pembeli',
    x: 18.8,
    z: -13.1,
    facing: -Math.PI / 2,
    interactRadius: 3.3,
    shirtHex: 0x7c3aed,
    accentHex: 0xfde68a,
    pantsHex: 0x1f2937,
    hatStyle: 'hair',
    hatHex: 0x292524,
    tagBg: 'rgba(88, 28, 135, 0.88)',
    tagBorder: '#ddd6fe',
    isShopper: true,
    patrol: {
      startX: 16.6,
      startZ: -13.1,
      endX: 21.0,
      endZ: -13.1,
      speed: 0.3,
      phase: 2.1
    },
    dialogs: [
      'Ikan sungai dan hasil bumi di Zona 3 terlihat segar sekali! Senang rasanya melihat beragam hasil alam daerah Banua berkumpul di pasar ini.'
    ]
  },
  {
    id: 'pasar-pembeli-3',
    name: 'PEMBELI PASAR',
    tagText: 'PEMBELI',
    roleLabel: 'PENGUNJUNG WARUNG MAKAN',
    roleId: 'pembeli',
    x: 13.5,
    z: 4.3,
    facing: Math.PI * 0.42,
    interactRadius: 3.3,
    shirtHex: 0xe11d48,
    accentHex: 0xfef08a,
    pantsHex: 0x334155,
    hatStyle: 'hair',
    hatHex: 0x3f2e21,
    tagBg: 'rgba(136, 19, 55, 0.88)',
    tagBorder: '#fda4af',
    isShopper: true,
    dialogs: [
      'Aroma masakan dari Warung Makan di Zona 4 sangat menggugah selera! Di sini kita bisa melihat langsung contoh kegiatan produksi makanan dan konsumsi.'
    ]
  }
];

function createNpcNameSprite(
  label: string,
  bgColor: string,
  borderColor: string,
  maxAnisotropy: number
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 384, 84);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 376, 76);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 31px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 192, 44);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(2.35, 0.52, 1);
  sprite.position.set(0, 2.72, 0);
  return sprite;
}

/**
 * Membangun 8 NPC Pasar Murakata (5 NPC peran utama + 3 NPC pembeli pendukung)
 * dengan gaya low-poly/blocky konsisten dengan MURAKATA QUEST dan performa ringan.
 */
export function buildPasarNpcs(
  root: THREE.Group,
  physics: PhysicsSystem,
  maxAnisotropy = 4
): PasarNpcRef[] {
  const npcsGroup = new THREE.Group();
  npcsGroup.name = 'PasarMurakataNpcs';

  // Material bersama untuk kulit, mata, sepatu & penanda agar hemat memori GPU
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.74 });
  const darkEyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
  const diamondMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const diamondGeo = new THREE.OctahedronGeometry(0.21, 0);

  const npcs: PasarNpcRef[] = [];

  PASAR_NPC_BLUEPRINTS.forEach((bp) => {
    const baseY = TerrainMath.getPasarHeight(bp.x, bp.z) + 0.08;
    const group = new THREE.Group();
    group.name = `Npc_${bp.id}`;
    group.position.set(bp.x, baseY, bp.z);
    group.rotation.y = bp.facing;

    const shirtMat = new THREE.MeshStandardMaterial({ color: bp.shirtHex, roughness: 0.78 });
    const accentMat = new THREE.MeshStandardMaterial({ color: bp.accentHex, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: bp.pantsHex, roughness: 0.86 });
    const hatMat = new THREE.MeshStandardMaterial({ color: bp.hatHex, roughness: 0.76 });

    const bodyPivot = new THREE.Group();
    group.add(bodyPivot);

    // Badan + celemek/rompi aksen
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.42), shirtMat);
    torso.position.y = 1.04;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.46), accentMat);
    apron.position.y = 0.96;
    bodyPivot.add(apron);

    // Kepala & ekspresi ramah
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.46, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), skinMat);
    head.position.y = 0.27;
    head.castShadow = true;
    headPivot.add(head);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), darkEyeMat);
    eyeL.position.set(-0.11, 0.3, 0.27);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), darkEyeMat);
    eyeR.position.set(0.11, 0.3, 0.27);
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), darkEyeMat);
    smile.position.set(0, 0.17, 0.27);
    headPivot.add(eyeL, eyeR, smile);

    // Variasi penutup kepala / rambut khas warga pasar Banua
    if (bp.hatStyle === 'tanggui') {
      const coneHat = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.34, 6), hatMat);
      coneHat.position.y = 0.66;
      coneHat.castShadow = true;
      headPivot.add(coneHat);
    } else if (bp.hatStyle === 'peci') {
      const peci = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.58), hatMat);
      peci.position.y = 0.62;
      headPivot.add(peci);
    } else if (bp.hatStyle === 'cap') {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hatMat);
      crown.position.y = 0.6;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.26), hatMat);
      visor.position.set(0, 0.52, 0.34);
      headPivot.add(crown, visor);
    } else if (bp.hatStyle === 'scarf') {
      const wrapTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.58), hatMat);
      wrapTop.position.y = 0.56;
      const wrapBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.2), hatMat);
      wrapBack.position.set(0, 0.28, -0.22);
      headPivot.add(wrapTop, wrapBack);
    } else {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.58), hatMat);
      hair.position.y = 0.56;
      headPivot.add(hair);
    }
    bodyPivot.add(headPivot);

    // Lengan kiri & kanan
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.5, 1.36, 0);
    const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.24), shirtMat);
    lSleeve.position.y = -0.16;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.22), skinMat);
    lHand.position.y = -0.45;
    leftArmPivot.add(lSleeve, lHand);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.5, 1.36, 0);
    const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.24), shirtMat);
    rSleeve.position.y = -0.16;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.22), skinMat);
    rHand.position.y = -0.45;
    rightArmPivot.add(rSleeve, rHand);
    bodyPivot.add(rightArmPivot);

    // Kaki kiri & kanan
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.19, 0.65, 0);
    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.3), pantsMat);
    lLeg.position.y = -0.25;
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.34), shoeMat);
    lShoe.position.set(0, -0.57, 0.03);
    leftLegPivot.add(lLeg, lShoe);
    bodyPivot.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.19, 0.65, 0);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.3), pantsMat);
    rLeg.position.y = -0.25;
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.34), shoeMat);
    rShoe.position.set(0, -0.57, 0.03);
    rightLegPivot.add(rLeg, rShoe);
    bodyPivot.add(rightLegPivot);

    // Papan nama melayang (lebih kecil untuk pembeli agar visual pasar tetap lega)
    const nameSprite = createNpcNameSprite(bp.tagText, bp.tagBg, bp.tagBorder, maxAnisotropy);
    if (bp.isShopper) {
      nameSprite.scale.set(1.65, 0.38, 1);
      nameSprite.position.y = 2.55;
    }
    group.add(nameSprite);

    let markerDiamond: THREE.Mesh | null = null;
    if (!bp.isShopper) {
      markerDiamond = new THREE.Mesh(diamondGeo, diamondMat);
      markerDiamond.position.set(0, 3.22, 0);
      group.add(markerDiamond);
    }

    npcsGroup.add(group);

    // Collider silinder kompak hanya pada NPC statis agar pemain tidak menembus pedagang,
    // sementara pembeli berjalan tanpa collider bergerak supaya tidak pernah menyangkutkan pemain.
    if (!bp.patrol) {
      physics.addCylinder(bp.x, bp.z, 0.48, baseY - 0.3, baseY + 2.2);
    }

    npcs.push({
      id: bp.id,
      name: bp.name,
      roleLabel: bp.roleLabel,
      roleId: bp.roleId,
      x: bp.x,
      z: bp.z,
      interactRadius: bp.interactRadius,
      defaultFacing: bp.facing,
      dialogs: bp.dialogs,
      isShopper: bp.isShopper,
      patrol: bp.patrol,
      group,
      bodyPivot,
      headPivot,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      markerDiamond
    });
  });

  root.add(npcsGroup);
  return npcs;
}

/**
 * Animasi idle ringan & patroli jalur pendek bebas tabrakan (zero-GC) untuk NPC Pasar Murakata.
 */
export function updatePasarNpcs(
  npcs: PasarNpcRef[],
  dt: number,
  elapsed: number,
  playerPosRef: THREE.Vector3 | null
): void {
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const phase = i * 1.15;

    let playerNear = false;
    let targetYaw = npc.defaultFacing;

    if (playerPosRef) {
      const dx = playerPosRef.x - npc.x;
      const dz = playerPosRef.z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= npc.interactRadius + 1.2) {
        playerNear = true;
        targetYaw = Math.atan2(dx, dz);
      }
    }

    if (npc.patrol && !playerNear) {
      // Gerakan santai bolak-balik pada jalur lurus pendek yang sudah bebas tabrakan
      const p = npc.patrol;
      const wave = Math.sin(elapsed * p.speed + p.phase);
      const t = 0.5 + 0.5 * wave;
      const nextX = p.startX + (p.endX - p.startX) * t;
      const nextZ = p.startZ + (p.endZ - p.startZ) * t;
      const moveDx = nextX - npc.x;
      const moveDz = nextZ - npc.z;

      npc.x = nextX;
      npc.z = nextZ;
      npc.group.position.x = nextX;
      npc.group.position.z = nextZ;

      if (Math.abs(moveDx) + Math.abs(moveDz) > 0.0005) {
        targetYaw = Math.atan2(moveDx, moveDz);
      }

      const stride = Math.sin(elapsed * 5.2 + phase) * 0.42;
      npc.leftLegPivot.rotation.x = stride;
      npc.rightLegPivot.rotation.x = -stride;
      npc.leftArmPivot.rotation.x = -stride * 0.65;
      npc.rightArmPivot.rotation.x = stride * 0.65;
      npc.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5.2 + phase)) * 0.04;
    } else {
      // Idle ringan: napas halus, ayunan tangan kecil, kaki tenang
      npc.bodyPivot.position.y = Math.sin(elapsed * 2.1 + phase) * 0.025;
      npc.leftArmPivot.rotation.x = Math.sin(elapsed * 1.8 + phase) * 0.06;
      npc.rightArmPivot.rotation.x = -Math.sin(elapsed * 1.8 + phase) * 0.06;
      npc.leftLegPivot.rotation.x *= 0.85;
      npc.rightLegPivot.rotation.x *= 0.85;
    }

    // Putar tubuh menghadap target dengan interpolasi halus
    let diff = targetYaw - npc.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    npc.group.rotation.y += diff * Math.min(1, dt * 6.0);

    if (npc.markerDiamond) {
      npc.markerDiamond.rotation.y = elapsed * 1.8 + phase;
      npc.markerDiamond.position.y = 3.22 + Math.sin(elapsed * 2.8 + phase) * 0.1;
    }
  }
}
