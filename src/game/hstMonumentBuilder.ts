import * as THREE from 'three';
import type { PhysicsSystem } from './physics';

// Koordinat penempatan hasil audit Alun-Alun Murakata (bebas portal, spawn, bangku, lampu & air mancur)
// Tinggi total ~7.55 unit (~3.9x tinggi karakter pemain 1.92 unit) agar menjulang megah sebagai landmark utama.
export const HST_MONUMENT_PLACEMENT = {
  x: -6.5,
  z: -3.5,
  rotY: 0.56,
  colliderRadius: 1.96,
  totalHeight: 7.55
} as const;

export interface HstMonumentHandle {
  group: THREE.Group;
  finialMesh: THREE.Mesh;
  lanternGlows: THREE.Mesh[];
  logoMesh: THREE.Object3D;
  birdGroup: THREE.Group;
}

interface MonumentMaterials {
  lightStone: THREE.MeshStandardMaterial;
  midStone: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
  archBlue: THREE.MeshStandardMaterial;
  archBlueDeep: THREE.MeshStandardMaterial;
  archBlueCap: THREE.MeshStandardMaterial;
  steelBar: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  shrubA: THREE.MeshStandardMaterial;
  shrubB: THREE.MeshStandardMaterial;
  flowerYellow: THREE.MeshStandardMaterial;
  flowerWhite: THREE.MeshStandardMaterial;
  birdBlack: THREE.MeshStandardMaterial;
  birdSlate: THREE.MeshStandardMaterial;
  birdWhite: THREE.MeshStandardMaterial;
  birdChestGold: THREE.MeshStandardMaterial;
  birdChestCream: THREE.MeshStandardMaterial;
  beakYellow: THREE.MeshStandardMaterial;
  beakTip: THREE.MeshStandardMaterial;
  beakSeam: THREE.MeshStandardMaterial;
  casqueOrange: THREE.MeshStandardMaterial;
  casqueRed: THREE.MeshStandardMaterial;
  eyeRingRed: THREE.MeshStandardMaterial;
  eyeDark: THREE.MeshStandardMaterial;
  talonGold: THREE.MeshStandardMaterial;
}

function createMonumentMaterials(): MonumentMaterials {
  return {
    // Podium, batu & fondasi
    lightStone: new THREE.MeshStandardMaterial({
      color: 0xdcd9d2,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true
    }),
    midStone: new THREE.MeshStandardMaterial({
      color: 0xb4b8be,
      roughness: 0.86,
      metalness: 0.05,
      flatShading: true
    }),
    darkStone: new THREE.MeshStandardMaterial({
      color: 0x7b8490,
      roughness: 0.9,
      metalness: 0.06,
      flatShading: true
    }),

    // Lengkungan biru khas Tugu Burung Anggang Barabai (sesuai referensi PNG)
    archBlue: new THREE.MeshStandardMaterial({
      color: 0x2b99d8,
      roughness: 0.46,
      metalness: 0.14,
      flatShading: true
    }),
    archBlueDeep: new THREE.MeshStandardMaterial({
      color: 0x1b6db2,
      roughness: 0.52,
      metalness: 0.16,
      flatShading: true
    }),
    archBlueCap: new THREE.MeshStandardMaterial({
      color: 0x52bdf0,
      roughness: 0.36,
      metalness: 0.18,
      flatShading: true
    }),
    steelBar: new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.28,
      metalness: 0.65,
      flatShading: true
    }),

    // Tumpuan kayu pahat & pilar kayu Banua
    woodWarm: new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      roughness: 0.82,
      metalness: 0.04,
      flatShading: true
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x563219,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true
    }),

    // Ukiran emas khas Banua
    gold: new THREE.MeshStandardMaterial({
      color: 0xf5be2e,
      roughness: 0.3,
      metalness: 0.52,
      flatShading: true
    }),

    // Taman & bunga dekoratif
    soil: new THREE.MeshStandardMaterial({
      color: 0x5c3d22,
      roughness: 0.95,
      flatShading: true
    }),
    shrubA: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.82,
      flatShading: true
    }),
    shrubB: new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.84,
      flatShading: true
    }),
    flowerYellow: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.62,
      flatShading: true
    }),
    flowerWhite: new THREE.MeshStandardMaterial({
      color: 0xfafaf9,
      roughness: 0.66,
      flatShading: true
    }),

    // Palet material 3D Patung Burung Anggang (sesuai warna referensi PNG)
    birdBlack: new THREE.MeshStandardMaterial({
      color: 0x1f242c,
      roughness: 0.62,
      metalness: 0.08,
      flatShading: true
    }),
    birdSlate: new THREE.MeshStandardMaterial({
      color: 0x313946,
      roughness: 0.58,
      metalness: 0.1,
      flatShading: true
    }),
    birdWhite: new THREE.MeshStandardMaterial({
      color: 0xf1ece0,
      roughness: 0.7,
      metalness: 0.03,
      flatShading: true
    }),
    birdChestGold: new THREE.MeshStandardMaterial({
      color: 0xd4a55f,
      roughness: 0.66,
      metalness: 0.06,
      flatShading: true
    }),
    birdChestCream: new THREE.MeshStandardMaterial({
      color: 0xeed7aa,
      roughness: 0.68,
      metalness: 0.04,
      flatShading: true
    }),
    beakYellow: new THREE.MeshStandardMaterial({
      color: 0xf2c85b,
      roughness: 0.34,
      metalness: 0.12,
      flatShading: true
    }),
    beakTip: new THREE.MeshStandardMaterial({
      color: 0xf8e5b6,
      roughness: 0.3,
      metalness: 0.1,
      flatShading: true
    }),
    beakSeam: new THREE.MeshStandardMaterial({
      color: 0x3c2718,
      roughness: 0.72,
      metalness: 0.05,
      flatShading: true
    }),
    casqueOrange: new THREE.MeshStandardMaterial({
      color: 0xf07a32,
      roughness: 0.32,
      metalness: 0.14,
      flatShading: true
    }),
    casqueRed: new THREE.MeshStandardMaterial({
      color: 0xd94626,
      roughness: 0.34,
      metalness: 0.12,
      flatShading: true
    }),
    eyeRingRed: new THREE.MeshStandardMaterial({
      color: 0xc83728,
      roughness: 0.42,
      metalness: 0.05,
      flatShading: true
    }),
    eyeDark: new THREE.MeshStandardMaterial({
      color: 0x0b0e14,
      roughness: 0.14,
      metalness: 0.25
    }),
    talonGold: new THREE.MeshStandardMaterial({
      color: 0xc98b34,
      roughness: 0.46,
      metalness: 0.22,
      flatShading: true
    })
  };
}

function createPlaqueTexture(
  line1: string,
  line2: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#144e85');
    grad.addColorStop(1, '#0f365c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#f5be2e';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 976, 208);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#fde047';
    ctx.font = '700 44px Fredoka, Nunito, sans-serif';
    ctx.fillText(line1, 512, 86);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px Fredoka, Nunito, sans-serif';
    ctx.fillText(line2, 512, 168);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Membangun satu sayap 3D Burung Anggang yang memiliki ketebalan, bahu, lapisan bulu hitam,
 * pita tengah putih gading, sub-pita gelap, dan ujung bulu primer berkipas (kiri atau kanan).
 */
function buildHornbillWing3D(side: -1 | 1, mat: MonumentMaterials): THREE.Group {
  const wing = new THREE.Group();
  wing.name = side === -1 ? 'AnggangWingLeft' : 'AnggangWingRight';

  // Bahu sayap bervolume yang menyatu langsung ke badan burung
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.42), mat.birdBlack);
  shoulder.position.set(side * 0.22, 0.04, -0.02);
  shoulder.rotation.z = side * 0.26;
  shoulder.castShadow = true;
  wing.add(shoulder);

  // Lengan sayap atas (upper wing covert) bervolume 3D tebal
  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.48), mat.birdBlack);
  upperArm.position.set(side * 0.62, 0.28, -0.08);
  upperArm.rotation.set(-0.14, -side * 0.16, side * 0.44);
  upperArm.castShadow = true;
  wing.add(upperArm);

  // Barisan bulu penutup atas (covert ridge) berwarna slate gelap untuk kedalaman 3D
  const covertRidge = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.15, 0.32), mat.birdSlate);
  covertRidge.position.set(side * 0.66, 0.41, -0.03);
  covertRidge.rotation.set(-0.1, -side * 0.15, side * 0.46);
  wing.add(covertRidge);

  // Tepi depan sayap atas melengkung ke ujung sayap (carpal bend)
  const carpalJoint = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.34), mat.birdBlack);
  carpalJoint.position.set(side * 1.06, 0.56, -0.16);
  carpalJoint.rotation.set(-0.16, -side * 0.22, side * 0.34);
  carpalJoint.castShadow = true;
  wing.add(carpalJoint);

  // 7 helai bulu terbang primer & sekunder 3D bervolume:
  // pola khas Burung Anggang (pangkal hitam -> pita tengah putih -> pita hitam -> ujung putih gading)
  const featherCount = 7;
  for (let i = 0; i < featherCount; i++) {
    const t = i / (featherCount - 1); // 0 = dalam (sekunder), 1 = luar (primer paling panjang)
    const fGroup = new THREE.Group();

    const baseX = side * (0.34 + t * 0.86);
    const baseY = 0.08 + t * 0.52;
    const baseZ = -0.14 - t * 0.1;

    fGroup.position.set(baseX, baseY, baseZ);
    // Kipas bulu menyebar ke samping & sedikit ke belakang seperti pose membentang pada referensi PNG
    fGroup.rotation.set(-0.18 + t * 0.08, -side * (0.28 - t * 0.16), side * (-0.58 + t * 0.72));

    const length = 0.68 + t * 0.38;
    const width = 0.165 - t * 0.025;
    const thickness = 0.068;

    // Segmen 1: Pangkal hitam gelap
    const seg1Len = length * 0.34;
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(seg1Len, width, thickness), mat.birdBlack);
    seg1.position.x = side * (seg1Len * 0.5);
    seg1.castShadow = true;
    fGroup.add(seg1);

    // Segmen 2: Pita putih gading khas sayap Burung Anggang
    const seg2Len = length * 0.24;
    const seg2 = new THREE.Mesh(
      new THREE.BoxGeometry(seg2Len, width * 0.94, thickness * 0.92),
      mat.birdWhite
    );
    seg2.position.x = side * (seg1Len + seg2Len * 0.5 - 0.01);
    fGroup.add(seg2);

    // Segmen 3: Pita hitam sebelum ujung
    const seg3Len = length * 0.2;
    const seg3 = new THREE.Mesh(
      new THREE.BoxGeometry(seg3Len, width * 0.86, thickness * 0.84),
      mat.birdSlate
    );
    seg3.position.x = side * (seg1Len + seg2Len + seg3Len * 0.5 - 0.02);
    fGroup.add(seg3);

    // Segmen 4: Ujung bulu putih gading meruncing
    const seg4Len = length * 0.24;
    const seg4 = new THREE.Mesh(
      new THREE.BoxGeometry(seg4Len, width * 0.72, thickness * 0.72),
      mat.birdWhite
    );
    seg4.position.x = side * (seg1Len + seg2Len + seg3Len + seg4Len * 0.5 - 0.03);
    fGroup.add(seg4);

    wing.add(fGroup);
  }

  return wing;
}

/**
 * Membangun patung 3D Burung Anggang (Rangkong Badak / Enggang khas Barabai)
 * dengan kepala, paruh besar melengkung, cula oranye-merah melengkung ke atas,
 * dada berbulu emas-krem, sayap kiri-kanan bervolume, ekor berpita hitam-putih, dan cakar mencengkeram.
 * Pivot terletak di titik cengkeram cakar (y = 0) agar duduk tepat di atas tumpuan kayu.
 */
function buildBurungAnggang3D(mat: MonumentMaterials): THREE.Group {
  const bird = new THREE.Group();
  bird.name = 'BurungAnggang3DSculpture';

  // -----------------------------------------------------------------
  // 1. KAKI, PAHA BERBULU & CAKAR EMAS MENCENGKERAM TUMPUAN (y = 0..0.44)
  // -----------------------------------------------------------------
  [-0.22, 0.22].forEach((lx) => {
    // Paha atas berbulu krem-putih
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.28, 7), mat.birdWhite);
    thigh.position.set(lx, 0.34, 0.06);
    thigh.rotation.x = 0.18;
    thigh.castShadow = true;
    bird.add(thigh);

    // Betis / pergelangan kaki
    const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.26, 6), mat.talonGold);
    tarsus.position.set(lx, 0.14, 0.08);
    tarsus.castShadow = true;
    bird.add(tarsus);

    // 3 jari cakar depan mencengkeram tepi kayu + 1 cakar belakang
    [-0.075, 0, 0.075].forEach((tx, idx) => {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.2), mat.talonGold);
      toe.position.set(lx + tx, 0.03, 0.18 + (idx === 1 ? 0.025 : 0));
      toe.rotation.x = 0.32;
      bird.add(toe);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.11, 5), mat.beakSeam);
      claw.position.set(lx + tx, -0.02, 0.27 + (idx === 1 ? 0.02 : 0));
      claw.rotation.x = Math.PI * 0.78;
      bird.add(claw);
    });

    const backToe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.15), mat.talonGold);
    backToe.position.set(lx, 0.03, -0.02);
    backToe.rotation.x = -0.28;
    bird.add(backToe);
  });

  // -----------------------------------------------------------------
  // 2. BADAN BERVOLUME 3D & BULU DADA EMAS-KREM (y = 0.42..1.42)
  // -----------------------------------------------------------------
  const torsoProfile = [
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.38, 0.14),
    new THREE.Vector2(0.54, 0.42),
    new THREE.Vector2(0.52, 0.74),
    new THREE.Vector2(0.38, 0.98),
    new THREE.Vector2(0.24, 1.12)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 10);
  const torso = new THREE.Mesh(torsoGeo, mat.birdBlack);
  torso.position.set(0, 0.36, 0.0);
  torso.scale.set(0.94, 1.0, 1.12);
  torso.rotation.x = 0.24; // Postur gagah sedikit condong ke depan sesuai referensi PNG
  torso.castShadow = true;
  torso.receiveShadow = true;
  bird.add(torso);

  // Punggung bervolume (mantle) berwarna slate gelap
  const backMantle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mat.birdSlate);
  backMantle.position.set(0, 1.02, -0.14);
  backMantle.scale.set(0.95, 1.08, 0.9);
  backMantle.castShadow = true;
  bird.add(backMantle);

  // Perut bawah putih gading sesuai referensi
  const lowerBelly = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat.birdWhite);
  lowerBelly.position.set(0, 0.56, 0.18);
  lowerBelly.scale.set(0.98, 0.85, 0.95);
  bird.add(lowerBelly);

  // Lapisan bulu dada krem-emas bertingkat (ciri khas tampilan pada referensi PNG)
  const chestLayers: Array<{ y: number; z: number; sx: number; sy: number; sz: number; gold: boolean }> = [
    { y: 1.24, z: 0.35, sx: 0.28, sy: 0.17, sz: 0.2, gold: false },
    { y: 1.07, z: 0.42, sx: 0.36, sy: 0.2, sz: 0.22, gold: true },
    { y: 0.89, z: 0.43, sx: 0.38, sy: 0.2, sz: 0.2, gold: false },
    { y: 0.74, z: 0.37, sx: 0.32, sy: 0.16, sz: 0.18, gold: true }
  ];
  chestLayers.forEach((cl) => {
    const patch = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.92, 0),
      cl.gold ? mat.birdChestGold : mat.birdChestCream
    );
    patch.position.set(0, cl.y, cl.z);
    patch.scale.set(cl.sx, cl.sy, cl.sz);
    bird.add(patch);
  });

  // -----------------------------------------------------------------
  // 3. LEHER, KEPALA, JAMBUL, MATA, PARUH BESAR & CULA KHAS ANGGANG
  // -----------------------------------------------------------------
  const headAssembly = new THREE.Group();
  headAssembly.name = 'AnggangHeadAndBeak';
  headAssembly.position.set(0, 1.44, 0.24);
  // Menoleh sedikit gagah ke depan-kiri agar siluet paruh & cula langsung terbaca dari spawn
  headAssembly.rotation.set(-0.04, 0.28, 0);

  // Leher kokoh menyambung langsung dari bahu badan
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.44, 8), mat.birdBlack);
  neck.position.set(0, 0.08, -0.02);
  neck.rotation.x = 0.12;
  neck.castShadow = true;
  headAssembly.add(neck);

  // Kerah bulu leher depan krem-emas
  const throatPlume = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.26, 7), mat.birdChestCream);
  throatPlume.position.set(0, -0.02, 0.09);
  headAssembly.add(throatPlume);

  // Tengkorak / kepala utama bervolume 3D
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.31, 1), mat.birdBlack);
  skull.position.set(0, 0.34, 0.03);
  skull.scale.set(0.92, 0.96, 1.12);
  skull.castShadow = true;
  headAssembly.add(skull);

  // Jambul bulu tengkuk belakang khas Burung Anggang
  for (let c = 0; c < 3; c++) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08 - c * 0.012, 0.26, 5), mat.birdSlate);
    crest.position.set(0, 0.52 - c * 0.09, -0.16 - c * 0.06);
    crest.rotation.x = -0.95 - c * 0.14;
    headAssembly.add(crest);
  }

  // Sepasang mata kiri & kanan bervolume (cincin mata merah khas Enggang + pupil hitam + kilau putih)
  [-1, 1].forEach((side) => {
    const eyeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 10), mat.eyeRingRed);
    eyeRing.position.set(side * 0.255, 0.37, 0.13);
    eyeRing.rotation.z = Math.PI / 2;
    headAssembly.add(eyeRing);

    const sclera = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.052, 10), mat.birdWhite);
    sclera.position.set(side * 0.265, 0.37, 0.135);
    sclera.rotation.z = Math.PI / 2;
    headAssembly.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), mat.eyeDark);
    pupil.position.set(side * 0.285, 0.37, 0.145);
    headAssembly.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), mat.flowerWhite);
    glint.position.set(side * 0.315, 0.392, 0.168);
    headAssembly.add(glint);
  });

  // PARUH ATAS MELENGKUNG (ExtrudeGeometry bervolume 3D tebal, meruncing ke ujung)
  const upperBeakShape = new THREE.Shape();
  upperBeakShape.moveTo(0.0, 0.02);
  upperBeakShape.quadraticCurveTo(0.42, 0.12, 0.88, -0.14);
  upperBeakShape.lineTo(0.94, -0.2);
  upperBeakShape.quadraticCurveTo(0.44, -0.02, 0.0, -0.05);
  upperBeakShape.closePath();

  const upperBeakGeo = new THREE.ExtrudeGeometry(upperBeakShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 8
  });
  upperBeakGeo.translate(0, 0, -0.1);
  upperBeakGeo.rotateY(-Math.PI / 2); // Arahkan dari +X ke +Z (maju ke depan kepala)

  const upperBeak = new THREE.Mesh(upperBeakGeo, mat.beakYellow);
  upperBeak.position.set(0, 0.36, 0.22);
  upperBeak.castShadow = true;
  headAssembly.add(upperBeak);

  // Ujung paruh gading cerah untuk gradasi warna khas referensi
  const beakTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 6), mat.beakTip);
  beakTipMesh.position.set(0, 0.21, 1.04);
  beakTipMesh.rotation.x = Math.PI * 0.62;
  beakTipMesh.scale.set(0.85, 1.0, 1.15);
  headAssembly.add(beakTipMesh);

  // Garis pemisah paruh (beak seam) gelap
  const beakSeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.74), mat.beakSeam);
  beakSeam.position.set(0, 0.27, 0.56);
  beakSeam.rotation.x = 0.16;
  headAssembly.add(beakSeam);

  // PARUH BAWAH MELENGKUNG (ExtrudeGeometry bervolume 3D)
  const lowerBeakShape = new THREE.Shape();
  lowerBeakShape.moveTo(0.0, 0.0);
  lowerBeakShape.quadraticCurveTo(0.38, -0.02, 0.78, -0.19);
  lowerBeakShape.quadraticCurveTo(0.34, -0.16, 0.0, -0.13);
  lowerBeakShape.closePath();

  const lowerBeakGeo = new THREE.ExtrudeGeometry(lowerBeakShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8
  });
  lowerBeakGeo.translate(0, 0, -0.08);
  lowerBeakGeo.rotateY(-Math.PI / 2);

  const lowerBeak = new THREE.Mesh(lowerBeakGeo, mat.beakTip);
  lowerBeak.position.set(0, 0.26, 0.2);
  lowerBeak.castShadow = true;
  headAssembly.add(lowerBeak);

  // CULA / TANDUK PARUH KHAS BURUNG ANGGANG (Casque oranye-merah melengkung ke atas di atas paruh!)
  const casqueShape = new THREE.Shape();
  casqueShape.moveTo(-0.04, 0.0);
  casqueShape.quadraticCurveTo(0.18, 0.05, 0.44, 0.08);
  casqueShape.quadraticCurveTo(0.56, 0.16, 0.52, 0.34);
  casqueShape.quadraticCurveTo(0.46, 0.44, 0.36, 0.38);
  casqueShape.quadraticCurveTo(0.32, 0.24, 0.06, 0.18);
  casqueShape.lineTo(-0.06, 0.1);
  casqueShape.closePath();

  const casqueGeo = new THREE.ExtrudeGeometry(casqueShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8
  });
  casqueGeo.translate(0, 0, -0.08);
  casqueGeo.rotateY(-Math.PI / 2);

  const casqueMain = new THREE.Mesh(casqueGeo, mat.casqueOrange);
  casqueMain.position.set(0, 0.45, 0.14);
  casqueMain.castShadow = true;
  headAssembly.add(casqueMain);

  // Pita pangkal cula merah menyala di dekat dahi (kontras kuat seperti referensi PNG)
  const casqueBaseAccent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), mat.casqueRed);
  casqueBaseAccent.position.set(0, 0.5, 0.22);
  casqueBaseAccent.rotation.x = -0.18;
  headAssembly.add(casqueBaseAccent);

  bird.add(headAssembly);

  // -----------------------------------------------------------------
  // 4. SAYAP KIRI & KANAN 3D BERBENTANG GAGAH
  // -----------------------------------------------------------------
  const leftWing = buildHornbillWing3D(-1, mat);
  leftWing.position.set(-0.34, 1.14, -0.04);
  // Sayap kiri terangkat mantap mengikuti komposisi dinamis referensi PNG
  leftWing.rotation.set(0.06, 0.22, -0.12);
  bird.add(leftWing);

  const rightWing = buildHornbillWing3D(1, mat);
  rightWing.position.set(0.34, 1.14, -0.04);
  // Sayap kanan terbentang lebar dan tegas
  rightWing.rotation.set(0.04, -0.16, 0.12);
  bird.add(rightWing);

  // -----------------------------------------------------------------
  // 5. EKOR PANJANG 3D BERTINGKAT (PUTIH — PITA HITAM — PUTIH)
  // -----------------------------------------------------------------
  const tailGroup = new THREE.Group();
  tailGroup.name = 'AnggangTail3D';
  tailGroup.position.set(0, 0.48, -0.34);
  tailGroup.rotation.x = 0.62; // Mengarah ke belakang-bawah di belakang tumpuan kayu

  const tailFeathers = [-0.14, -0.05, 0.05, 0.14];
  tailFeathers.forEach((tx, idx) => {
    const isCenter = idx === 1 || idx === 2;
    const fLen = isCenter ? 1.16 : 1.02;
    const fGroup = new THREE.Group();
    fGroup.position.set(tx, 0, isCenter ? -0.02 : 0.02);
    fGroup.rotation.z = -tx * 0.65;

    // Bagian atas ekor: putih gading
    const upperSeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, fLen * 0.44, 0.065), mat.birdWhite);
    upperSeg.position.y = -(fLen * 0.22);
    upperSeg.castShadow = true;
    fGroup.add(upperSeg);

    // Pita hitam melintang khas ekor Burung Anggang
    const bandSeg = new THREE.Mesh(new THREE.BoxGeometry(0.115, fLen * 0.26, 0.068), mat.birdBlack);
    bandSeg.position.y = -(fLen * 0.56);
    bandSeg.castShadow = true;
    fGroup.add(bandSeg);

    // Ujung ekor: putih gading
    const tipSeg = new THREE.Mesh(new THREE.BoxGeometry(0.105, fLen * 0.3, 0.06), mat.birdWhite);
    tipSeg.position.y = -(fLen * 0.84);
    fGroup.add(tipSeg);

    tailGroup.add(fGroup);
  });

  bird.add(tailGroup);

  return bird;
}

/**
 * Membangun lengkungan biru utama Tugu Burung Anggang Barabai (ExtrudeGeometry 3D)
 * beserta tumpuan kayu pahat di puncaknya yang menyangga patung burung.
 */
function buildCurvedArchAndPerch(mat: MonumentMaterials): {
  archGroup: THREE.Group;
  perchTopY: number;
  perchZ: number;
} {
  const archGroup = new THREE.Group();
  archGroup.name = 'CurvedBlueArchPillar';

  // Kurva lengkung khas Tugu Barabai: naik dari fondasi belakang (z = -0.35)
  // lalu melengkung anggun ke atas-depan hingga y = 4.35, z = 0.28
  const mainProfile = new THREE.Shape();
  mainProfile.moveTo(-0.42, 0.56);
  mainProfile.quadraticCurveTo(-0.56, 2.55, 0.02, 4.32);
  mainProfile.lineTo(0.68, 4.32);
  mainProfile.quadraticCurveTo(0.26, 2.55, 0.34, 0.56);
  mainProfile.closePath();

  const archDepth = 0.86;
  const mainArchGeo = new THREE.ExtrudeGeometry(mainProfile, {
    depth: archDepth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 12
  });
  mainArchGeo.translate(0, 0, -archDepth * 0.5);
  mainArchGeo.rotateY(-Math.PI / 2); // Pindahkan bidang lengkung ke bidang Y-Z (maju ke +Z)

  const mainArch = new THREE.Mesh(mainArchGeo, mat.archBlue);
  mainArch.castShadow = true;
  mainArch.receiveShadow = true;
  archGroup.add(mainArch);

  // Rusuk samping kiri-kanan berwarna biru tua untuk kedalaman arsitektural (sesuai detail lengkungan PNG)
  const ribProfile = new THREE.Shape();
  ribProfile.moveTo(-0.28, 0.56);
  ribProfile.quadraticCurveTo(-0.4, 2.52, 0.14, 4.24);
  ribProfile.lineTo(0.52, 4.24);
  ribProfile.quadraticCurveTo(0.14, 2.52, 0.2, 0.56);
  ribProfile.closePath();

  const ribGeo = new THREE.ExtrudeGeometry(ribProfile, {
    depth: 1.06,
    bevelEnabled: false,
    curveSegments: 10
  });
  ribGeo.translate(0, 0, -0.53);
  ribGeo.rotateY(-Math.PI / 2);

  const sideRibs = new THREE.Mesh(ribGeo, mat.archBlueDeep);
  sideRibs.castShadow = true;
  archGroup.add(sideRibs);

  // Kepala / mahkota tumpuan biru bertingkat di puncak lengkungan (y = 4.32..4.58)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.94), mat.archBlueDeep);
  capLower.position.set(0, 4.36, 0.33);
  capLower.castShadow = true;
  archGroup.add(capLower);

  const capUpper = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 1.04), mat.archBlueCap);
  capUpper.position.set(0, 4.5, 0.34);
  capUpper.castShadow = true;
  capUpper.receiveShadow = true;
  archGroup.add(capUpper);

  // Tumpuan kayu pahat bertingkat di puncak lengkungan biru (dudukan cakar Burung Anggang)
  const perchBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.84), mat.woodDark);
  perchBase.position.set(0, 4.68, 0.34);
  perchBase.castShadow = true;
  perchBase.receiveShadow = true;
  archGroup.add(perchBase);

  const perchMid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.72), mat.woodWarm);
  perchMid.position.set(0, 4.88, 0.35);
  perchMid.rotation.y = 0.08;
  perchMid.castShadow = true;
  archGroup.add(perchMid);

  const perchCrest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.56), mat.woodWarm);
  perchCrest.position.set(0, 5.02, 0.36);
  perchCrest.castShadow = true;
  archGroup.add(perchCrest);

  return {
    archGroup,
    perchTopY: 5.08,
    perchZ: 0.35
  };
}

/**
 * Membangun bingkai gerbang biru samping & palang belakang bergaya arsitektur Tugu Barabai
 * dalam skala ringkas sehingga menyatu di atas podium melingkar tanpa memperbesar collider.
 */
function buildFlankingBlueFrames(mat: MonumentMaterials): THREE.Group {
  const frames = new THREE.Group();
  frames.name = 'BarabaiBlueSideFrames';

  // Dua bingkai gerbang biru kiri-kanan dengan jeruji besi perak vertikal (referensi PNG)
  [-1.08, 1.08].forEach((sideX) => {
    const frameGroup = new THREE.Group();
    frameGroup.position.set(sideX, 0.56, -0.34);
    frameGroup.rotation.y = sideX < 0 ? 0.24 : -0.24;

    const outerPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.28), mat.archBlue);
    outerPillar.position.set(sideX < 0 ? -0.36 : 0.36, 1.275, 0);
    outerPillar.castShadow = true;
    frameGroup.add(outerPillar);

    const innerPillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.55, 0.28), mat.archBlueDeep);
    innerPillar.position.set(sideX < 0 ? 0.34 : -0.34, 1.275, 0);
    innerPillar.castShadow = true;
    frameGroup.add(innerPillar);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.32), mat.archBlue);
    topBeam.position.set(0, 2.42, 0);
    topBeam.castShadow = true;
    frameGroup.add(topBeam);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.36), mat.archBlueCap);
    topCap.position.set(0, 2.62, 0);
    frameGroup.add(topCap);

    // 4 jeruji vertikal dekoratif di bukaan bingkai biru
    for (let r = 0; r < 4; r++) {
      const rx = -0.18 + r * 0.12;
      const rodH = 1.45 + (sideX > 0 ? r * 0.14 : (3 - r) * 0.12);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, rodH, 6), mat.steelBar);
      rod.position.set(rx, rodH * 0.5, 0);
      frameGroup.add(rod);
    }

    frames.add(frameGroup);
  });

  // Balok penghubung biru atas di bagian belakang (menghubungkan bingkai kiri-kanan)
  const rearBeam = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.38, 0.28), mat.archBlueDeep);
  rearBeam.position.set(0, 3.16, -0.58);
  rearBeam.castShadow = true;
  frames.add(rearBeam);

  const rearCap = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.09, 0.34), mat.archBlueCap);
  rearCap.position.set(0, 3.38, -0.58);
  frames.add(rearCap);

  return frames;
}

/**
 * Membangun aksen kayu & ukiran emas Banua di bagian depan bawah tugu (di bawah lengkungan,
 * tidak menutupi patung Burung Anggang) sesuai komposisi referensi PNG.
 */
function buildFrontBanuaAccent(mat: MonumentMaterials): {
  accentGroup: THREE.Group;
  finialMesh: THREE.Mesh;
} {
  const accentGroup = new THREE.Group();
  accentGroup.name = 'FrontBanuaWoodGoldAccent';
  accentGroup.position.set(0, 0.56, 0.96);

  // Sepasang tiang kayu pendek kokoh dengan alas batu
  [-0.44, 0.44].forEach((px) => {
    const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 8), mat.midStone);
    postBase.position.set(px, 0.05, 0);
    accentGroup.add(postBase);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 1.04, 8), mat.woodWarm);
    post.position.set(px, 0.58, 0);
    post.castShadow = true;
    accentGroup.add(post);

    const postCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.08, 8), mat.gold);
    postCap.position.set(px, 1.12, 0);
    accentGroup.add(postCap);
  });

  // Palang kayu horizontal penghubung
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 0.12), mat.woodDark);
  crossBar.position.set(0, 0.78, 0);
  crossBar.castShadow = true;
  accentGroup.add(crossBar);

  // Ukiran sayap emas 3D kiri & kanan (ExtrudeGeometry low-poly mengacu ornamen emas PNG)
  const scrollShape = new THREE.Shape();
  scrollShape.moveTo(0, 0);
  scrollShape.quadraticCurveTo(0.24, 0.04, 0.42, 0.24);
  scrollShape.quadraticCurveTo(0.48, 0.38, 0.36, 0.44);
  scrollShape.quadraticCurveTo(0.24, 0.34, 0.18, 0.22);
  scrollShape.quadraticCurveTo(0.1, 0.28, 0.0, 0.22);
  scrollShape.closePath();

  const scrollGeo = new THREE.ExtrudeGeometry(scrollShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 6
  });
  scrollGeo.translate(0, 0, -0.035);

  [-1, 1].forEach((side) => {
    const scroll = new THREE.Mesh(scrollGeo, mat.gold);
    scroll.position.set(side * 0.5, 0.76, 0.02);
    scroll.scale.set(side, 1, 1);
    scroll.castShadow = true;
    accentGroup.add(scroll);
  });

  // Perisai 3D berlapis di tengah palang kayu
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.34);
  shieldShape.lineTo(0.24, 0.26);
  shieldShape.lineTo(0.22, -0.08);
  shieldShape.quadraticCurveTo(0.14, -0.26, 0, -0.34);
  shieldShape.quadraticCurveTo(-0.14, -0.26, -0.22, -0.08);
  shieldShape.lineTo(-0.24, 0.26);
  shieldShape.closePath();

  const shieldOuterGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 6
  });
  shieldOuterGeo.translate(0, 0, -0.045);

  const shieldOuter = new THREE.Mesh(shieldOuterGeo, mat.birdBlack);
  shieldOuter.position.set(0, 0.88, 0.06);
  shieldOuter.castShadow = true;
  accentGroup.add(shieldOuter);

  const shieldInner = new THREE.Mesh(shieldOuterGeo, mat.gold);
  shieldInner.position.set(0, 0.88, 0.09);
  shieldInner.scale.set(0.76, 0.76, 0.55);
  accentGroup.add(shieldInner);

  // Permata aksen emas kecil berputar halus di atas perisai (kompatibel animasi worldBuilder.ts)
  const finialMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.48
    })
  );
  finialMesh.position.set(0, 1.38, 0.06);
  accentGroup.add(finialMesh);

  return { accentGroup, finialMesh };
}

/**
 * Membangun Monumen Tugu Burung Anggang 3D Barabai di tengah MURAKATA HUB WORLD.
 * Seluruh struktur utama (patung burung, paruh, cula, sayap, ekor, lengkungan biru,
 * tumpuan kayu, aksen Banua, dan podium bertingkat) menggunakan geometri 3D bervolume.
 */
export function buildHstIdentityMonument(
  parent: THREE.Object3D,
  physics: PhysicsSystem,
  plazaTopY: number,
  maxAnisotropy = 4
): HstMonumentHandle {
  const { x, z, rotY, colliderRadius, totalHeight } = HST_MONUMENT_PLACEMENT;
  const mat = createMonumentMaterials();

  const group = new THREE.Group();
  group.name = 'HstIdentityMonument';
  group.position.set(x, plazaTopY, z);
  group.rotation.y = rotY;

  // -----------------------------------------------------------------
  // 1. FONDASI & PODIUM BERTINGKAT MELINGKAR + TAMAN KECIL
  // -----------------------------------------------------------------
  const baseStep1 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 2.0, 0.24, 14),
    mat.lightStone
  );
  baseStep1.position.y = 0.12;
  baseStep1.castShadow = true;
  baseStep1.receiveShadow = true;
  group.add(baseStep1);

  const curbTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.96, 1.98, 0.06, 14),
    mat.darkStone
  );
  curbTrim.position.y = 0.24;
  group.add(curbTrim);

  // Ring taman tanah & semak bunga rendah di sisi samping dan belakang podium
  const gardenSoil = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.8, 0.08, 14),
    mat.soil
  );
  gardenSoil.position.y = 0.27;
  gardenSoil.receiveShadow = true;
  group.add(gardenSoil);

  const baseStep2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.6, 0.3, 12),
    mat.midStone
  );
  baseStep2.position.y = 0.41;
  baseStep2.castShadow = true;
  baseStep2.receiveShadow = true;
  group.add(baseStep2);

  const podiumBlueTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.53, 1.55, 0.07, 12),
    mat.archBlueDeep
  );
  podiumBlueTrim.position.y = 0.56;
  group.add(podiumBlueTrim);

  // Tanaman hias & bunga di sisi samping dan belakang (depan tetap terbuka)
  const shrubAngles = [
    Math.PI * 0.34,
    Math.PI * 0.58,
    Math.PI * 0.84,
    Math.PI * 1.16,
    Math.PI * 1.42,
    Math.PI * 1.66
  ];
  shrubAngles.forEach((ang, idx) => {
    const sr = 1.64;
    const sx = Math.sin(ang) * sr;
    const sz = Math.cos(ang) * sr;
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22 + (idx % 2) * 0.04, 0),
      idx % 2 === 0 ? mat.shrubA : mat.shrubB
    );
    bush.position.set(sx, 0.42, sz);
    bush.scale.set(1.15, 0.78, 1.15);
    bush.castShadow = true;
    group.add(bush);

    const bloom = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      idx % 2 === 0 ? mat.flowerYellow : mat.flowerWhite
    );
    bloom.position.set(sx * 0.96, 0.56, sz * 0.96);
    bloom.rotation.y = ang;
    group.add(bloom);
  });

  // -----------------------------------------------------------------
  // 2. PAPAN IDENTITAS KABUPATEN HULU SUNGAI TENGAH DI FONDASI DEPAN BAWAH
  //    (Diposisikan rendah di podium sehingga tidak menutupi patung maupun lengkungan)
  // -----------------------------------------------------------------
  const plaqueTex = createPlaqueTexture(
    'KABUPATEN HULU SUNGAI TENGAH',
    'TUGU BURUNG ANGGANG BARABAI',
    maxAnisotropy
  );
  const plaqueFaceMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
  const plaqueMesh = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.44, 0.1), [
    mat.gold,
    mat.gold,
    mat.gold,
    mat.gold,
    plaqueFaceMat,
    mat.archBlueDeep
  ]);
  plaqueMesh.position.set(0, 0.36, 1.66);
  plaqueMesh.rotation.x = -0.26; // Miring ergonomis ke atas agar mudah dibaca pemain
  plaqueMesh.castShadow = true;
  group.add(plaqueMesh);

  // -----------------------------------------------------------------
  // 3. STRUKTUR ARSITEKTUR BIRU KHAS BARABAI + LENGKUNGAN + TUMPUAN KAYU
  // -----------------------------------------------------------------
  const blueFrames = buildFlankingBlueFrames(mat);
  group.add(blueFrames);

  const { archGroup, perchTopY, perchZ } = buildCurvedArchAndPerch(mat);
  group.add(archGroup);

  const { accentGroup, finialMesh } = buildFrontBanuaAccent(mat);
  group.add(accentGroup);

  // -----------------------------------------------------------------
  // 4. PATUNG 3D BURUNG ANGGANG (HERO SCULPTURE DI PUNCAK MONUMEN)
  // -----------------------------------------------------------------
  const birdGroup = buildBurungAnggang3D(mat);
  // Skala 1.08 membuat tinggi total ~7.55 unit (~3.9x tinggi pemain 1.92), proporsional & menjulang
  birdGroup.scale.setScalar(1.08);
  birdGroup.position.set(0, perchTopY, perchZ);
  group.add(birdGroup);

  // -----------------------------------------------------------------
  // 5. LAMPU TAMAN & PENCAHAYAAN DEKORATIF RINGAN (OPTIMAL UNTUK PID)
  // -----------------------------------------------------------------
  const lanternGlows: THREE.Mesh[] = [];
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.88,
    roughness: 0.25
  });

  [
    { lx: -1.44, lz: 1.06 },
    { lx: 1.44, lz: 1.06 },
    { lx: -1.48, lz: -1.04 },
    { lx: 1.48, lz: -1.04 }
  ].forEach(({ lx, lz }) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.58, 0.15), mat.woodDark);
    post.position.set(lx, 0.52, lz);
    post.castShadow = true;
    group.add(post);

    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), lanternGlowMat);
    lampHead.position.set(lx, 0.9, lz);
    group.add(lampHead);
    lanternGlows.push(lampHead);

    const lampCap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.3), mat.woodDark);
    lampCap.position.set(lx, 1.05, lz);
    group.add(lampCap);
  });

  // Lampu sorot lembut tanpa bayangan untuk menonjolkan lengkungan biru & patung Burung Anggang
  const monumentLight = new THREE.PointLight(0xfff4cc, 1.85, 11.5, 1.8);
  monumentLight.position.set(0, 4.4, 2.25);
  group.add(monumentLight);

  parent.add(group);
  physics.addCylinder(x, z, colliderRadius, plazaTopY, plazaTopY + totalHeight);

  return { group, finialMesh, lanternGlows, logoMesh: birdGroup, birdGroup };
}
