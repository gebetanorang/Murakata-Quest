import { GAME_CONFIG, type WorldId } from './config';

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Fungsi elevasi medan deterministik untuk visual & fisika pada Hub World dan Meratus Adventure.
 * Mencakup perbaikan:
 * 1. Perataan Gerbang Meratus (Hub World) diterapkan setelah gunung utara agar tidak miring.
 * 2. Perataan tepi kedua ujung Jembatan Sungai Barabai (z=0) & Jembatan Utara (z=-22) agar mulus dinaiki.
 * 3. Perataan Lembah Hijau (Area A) di posisi terpisah (8.2, 6.2) bebas tabrakan dengan 6 Petak Penanaman.
 */
export const TerrainMath = {
  activeWorld: 'hub' as WorldId,

  setActiveWorld(worldId: WorldId): void {
    this.activeWorld = worldId;
  },

  getActivePlayableRadius(): number {
    const w = GAME_CONFIG.worlds[this.activeWorld];
    return w ? w.playableRadius : GAME_CONFIG.playableRadius;
  },

  /** Jalur sungai HUB WORLD yang berkelok alami di sektor barat */
  getRiverCenterX(z: number): number {
    return -21.5 + Math.sin(z * 0.068) * 3.8 + z * 0.05;
  },

  getRiverHalfWidth(z: number): number {
    return 3.5 + Math.sin(z * 0.11) * 0.5;
  },

  /** Jalur sungai MERATUS ADVENTURE yang mengalir melintang Barat-Timur */
  getMeratusRiverCenterZ(x: number): number {
    return -2.2 + Math.sin(x * 0.065) * 3.2 - x * 0.04;
  },

  getMeratusRiverHalfWidth(x: number): number {
    return 3.6 + Math.cos(x * 0.1) * 0.55;
  },

  /** Jalur setapak di MERATUS ADVENTURE */
  getMeratusPathInfluence(x: number, z: number): number {
    const dMain = z <= 34 && z >= -24 ? Math.abs(x - Math.sin(z * 0.1) * 0.55) : 99;

    const tPost = Math.max(
      0,
      Math.min(1, ((x - 0) * -14 + (z - 14) * -3) / (14 * 14 + 3 * 3))
    );
    const dPost = Math.hypot(x - -14 * tPost, z - (14 - 3 * tPost));

    const tPlant = Math.max(
      0,
      Math.min(1, ((x - 0) * 19 + (z - 15) * -2) / (19 * 19 + 2 * 2))
    );
    const dPlant = Math.hypot(x - 19 * tPlant, z - (15 - 2 * tPlant));

    const tAreaA = Math.max(
      0,
      Math.min(1, ((x - 2) * 6.2 + (z - 11) * -4.8) / (6.2 * 6.2 + 4.8 * 4.8))
    );
    const dAreaA = Math.hypot(x - (2 + 6.2 * tAreaA), z - (11 - 4.8 * tAreaA));

    const tSeed = Math.max(
      0,
      Math.min(1, ((x - 2) * 9 + (z - 21) * -1) / (9 * 9 + 1))
    );
    const dSeed = Math.hypot(x - (2 + 9 * tSeed), z - (21 - 1 * tSeed));

    const tWater = Math.max(
      0,
      Math.min(1, ((x + 12) * -12 + (z - 10) * -6) / (12 * 12 + 6 * 6))
    );
    const dWater = Math.hypot(x - (-12 - 12 * tWater), z - (10 - 6 * tWater));

    const tWestHill = Math.max(
      0,
      Math.min(1, ((x - 0) * -22 + (z + 21) * -1) / (22 * 22 + 1))
    );
    const dWestHill = Math.hypot(x - -22 * tWestHill, z - (-21 - 1 * tWestHill));

    const tEastHill = Math.max(
      0,
      Math.min(1, ((x - 0) * 23 + (z + 21) * -2) / (23 * 23 + 4))
    );
    const dEastHill = Math.hypot(x - 23 * tEastHill, z - (-21 - 2 * tEastHill));

    const minDist = Math.min(
      dMain,
      dPost,
      dPlant,
      dAreaA,
      dSeed,
      dWater,
      dWestHill,
      dEastHill
    );
    const halfRoad = 2.3;
    if (minDist < halfRoad) {
      return 1.0 - minDist / halfRoad;
    }
    return 0;
  },

  /** Ketinggian permukaan tanah MERATUS ADVENTURE */
  getMeratusHeight(x: number, z: number): number {
    const distFromCenter = Math.hypot(x, z);

    let h = 1.75;
    h += Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.72;
    h += Math.sin(x * 0.14 - z * 0.11) * 0.18;

    // 1. Datarkan area Spawn Point terbuka (0, 23.5) & Portal Kembali (0, 33)
    const distSpawn = Math.hypot(x, z - 24.5);
    if (distSpawn < 13.5) {
      const s = smoothstep01(1 - distSpawn / 13.5);
      h = h * (1 - s) + 1.72 * s;
    }
    const distReturnPortal = Math.hypot(x, z - 33.0);
    if (distReturnPortal < 10.5) {
      const s = smoothstep01(1 - distReturnPortal / 10.5);
      h = h * (1 - s) + 1.72 * s;
    }

    // 2. Datarkan Area Penanaman 6 Petak (19, 13), Area A Lembah Hijau (8.2, 6.2) & Persemaian (10.5, 20.5)
    const distPlanting = Math.hypot(x - 19.0, z - 13.0);
    if (distPlanting < 13.5) {
      const s = smoothstep01(1 - distPlanting / 13.5);
      h = h * (1 - s) + 1.75 * s;
    }
    const distAreaA = Math.hypot(x - 8.2, z - 6.2);
    if (distAreaA < 6.4) {
      const s = smoothstep01(1 - distAreaA / 6.4);
      h = h * (1 - s) + 1.74 * s;
    }
    const distNursery = Math.hypot(x - 10.5, z - 20.5);
    if (distNursery < 7.5) {
      const s = smoothstep01(1 - distNursery / 7.5);
      h = h * (1 - s) + 1.74 * s;
    }

    // 3. Datarkan Area Pos Penjaga Hutan & Ruang NPC (-14, 11)
    const distRanger = Math.hypot(x + 14.0, z - 11.0);
    if (distRanger < 11.5) {
      const s = smoothstep01(1 - distRanger / 11.5);
      h = h * (1 - s) + 1.82 * s;
    }

    // 4. Dataran Tinggi Halus: Area Pengambilan Keputusan Rimba (0, -21)
    const distDecision = Math.hypot(x, z + 21.0);
    if (distDecision < 13.0) {
      const s = smoothstep01(1 - distDecision / 13.0);
      h = h * (1 - s) + 2.65 * s;
    } else if (Math.abs(x) < 5.5 && z < -6 && z > -21) {
      const rb = 1 - Math.abs(x) / 5.5;
      const prog = (-6 - z) / 15.0;
      const targetH = 1.75 + prog * 0.9;
      h = h * (1 - rb * 0.8) + targetH * (rb * 0.8);
    }

    // 5. Perbukitan Hijau Eksplorasi
    const distNWHill = Math.hypot(x + 25.0, z + 23.0);
    if (distNWHill < 17.5) {
      h += smoothstep01(1 - distNWHill / 17.5) * 3.85;
    }
    const distNEHill = Math.hypot(x - 26.0, z + 24.0);
    if (distNEHill < 17.0) {
      h += smoothstep01(1 - distNEHill / 17.0) * 3.6;
    }
    const distSWHill = Math.hypot(x + 36.0, z - 24.0);
    if (distSWHill < 16.0) {
      h += smoothstep01(1 - distSWHill / 16.0) * 3.2;
    }

    // 6. Jajaran Pegunungan Meratus Megah di Latar Belakang Utara & Sisi Tebing
    const meratusPeaks = [
      { cx: 0, cz: -52, rad: 23, amp: 16.0 },
      { cx: -22, cz: -49, rad: 21, amp: 14.5 },
      { cx: 24, cz: -48, rad: 22, amp: 15.0 },
      { cx: 44, cz: -30, rad: 19, amp: 12.2 },
      { cx: -44, cz: -28, rad: 19, amp: 11.8 },
      { cx: 42, cz: -8, rad: 15, amp: 9.2 }
    ];
    for (let i = 0; i < meratusPeaks.length; i++) {
      const mp = meratusPeaks[i];
      const dm = Math.hypot(x - mp.cx, z - mp.cz);
      if (dm < mp.rad) {
        const t = 1 - dm / mp.rad;
        h += Math.pow(t, 1.5) * mp.amp;
      }
    }

    // 7. Ukiran Alur Sungai Meratus (mengalir melintang Barat-Timur)
    const riverCenterZ = this.getMeratusRiverCenterZ(x);
    const riverHalfW = this.getMeratusRiverHalfWidth(x);
    const distToRiver = Math.abs(z - riverCenterZ);
    if (distToRiver < riverHalfW + 3.6 && x > -52 && x < 42) {
      const smoothBank = smoothstep01(1 - distToRiver / (riverHalfW + 3.6));
      h = h * (1 - smoothBank) + -0.52 * smoothBank;
    }

    // 8. Kolam Sumber Air Jernih di Barat (-24.5, 1.5)
    const distSpring = Math.hypot(x + 24.5, z - 1.5);
    if (distSpring < 5.2) {
      const sm = smoothstep01(1 - distSpring / 5.2);
      h = h * (1 - sm) + -0.36 * sm;
    }

    // 9. Tepian lembah/pulau di batas luar
    const edgeStart = 53.5;
    if (distFromCenter > edgeStart) {
      const drop = smoothstep01(
        (distFromCenter - edgeStart) / (GAME_CONFIG.islandRadius - edgeStart)
      );
      h = h * (1 - drop) + -2.8 * drop;
    }

    return h;
  },

  /** Jalur utama & koridor pasar di PASAR MURAKATA */
  getPasarPathInfluence(x: number, z: number): number {
    const dNorthSouth = z <= 36 && z >= -46 ? Math.abs(x) : 99;
    const dEastWest = Math.abs(x) <= 44 ? Math.abs(z + 4) : 99;
    const dRing = Math.abs(Math.hypot(x, z + 4) - 29.0);
    const minDist = Math.min(dNorthSouth, dEastWest, dRing * 1.15);
    const halfWidth = 3.2;
    if (minDist < halfWidth) {
      return 1.0 - minDist / halfWidth;
    }
    return 0;
  },

  /** Ketinggian permukaan tanah PASAR MURAKATA (datar luas untuk pasar tradisional & tepian kanal) */
  getPasarHeight(x: number, z: number): number {
    const distFromCenter = Math.hypot(x, z);
    let h = 1.72;

    // Sedikit kontur alami sangat halus di tepi luar lapangan pasar agar tidak monoton
    if (distFromCenter > 42.0) {
      h += Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.14;
    }

    // Tepian kanal/sungai Banua di luar batas area permainan (r > 56.5)
    const edgeStart = 56.5;
    if (distFromCenter > edgeStart) {
      const drop = smoothstep01(
        (distFromCenter - edgeStart) / (GAME_CONFIG.islandRadius - edgeStart)
      );
      h = h * (1 - drop) + -2.4 * drop;
    }

    return h;
  },

  /** Menghitung pengaruh jalan setapak & jalur penghubung antarlokasi */
  getPathInfluence(x: number, z: number): number {
    if (this.activeWorld === 'meratus') {
      return this.getMeratusPathInfluence(x, z);
    }
    if (this.activeWorld === 'pasar') {
      return this.getPasarPathInfluence(x, z);
    }
    const dNorth = z <= -10 && z >= -44 ? Math.abs(x - Math.sin(z * 0.12) * 0.6) : 99;
    const dSouth = z >= 10 && z <= 45 ? Math.abs(x - Math.sin(z * 0.12) * 0.6) : 99;
    const dWest = x <= -10 && x >= -44 ? Math.abs(z - Math.sin(x * 0.1) * 0.5) : 99;
    const dEast = x >= 10 && x <= 45 ? Math.abs(z - Math.sin(x * 0.1) * 0.5) : 99;

    const tHill = Math.max(
      0,
      Math.min(1, ((x - 10) * 16 + (z + 10) * -14) / (16 * 16 + 14 * 14))
    );
    const hx = 10 + tHill * 16;
    const hz = -10 - tHill * 14;
    const dHill = Math.hypot(x - hx, z - hz);

    const tVillage = Math.max(
      0,
      Math.min(1, ((x - 12) * 14 + (z - 10) * 12) / (14 * 14 + 12 * 12))
    );
    const vx = 12 + tVillage * 14;
    const vz = 10 + tVillage * 12;
    const dVillage = Math.hypot(x - vx, z - vz);

    const rDist = Math.abs(Math.hypot(x, z) - 28.0);
    const dRing = z > -32 && z < 34 ? rDist * 1.15 : 99;

    const minDist = Math.min(dNorth, dSouth, dWest, dEast, dHill, dVillage, dRing);
    const halfRoadWidth = 2.35;
    if (minDist < halfRoadWidth) {
      return 1.0 - minDist / halfRoadWidth;
    }
    return 0;
  },

  /** Menghitung ketinggian permukaan tanah (Y) pada koordinat (x, z) */
  getHeight(x: number, z: number): number {
    if (this.activeWorld === 'meratus') {
      return this.getMeratusHeight(x, z);
    }
    if (this.activeWorld === 'pasar') {
      return this.getPasarHeight(x, z);
    }
    const distFromCenter = Math.hypot(x, z);

    let h = 1.65;
    h += Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.62;
    h += Math.sin(x * 0.15 + z * 0.12) * 0.16;

    // 1. Datarkan area Alun-Alun Murakata di pusat dunia (0, 0)
    if (distFromCenter < 17.5) {
      const smoothFlat = smoothstep01(1 - distFromCenter / 17.5);
      h = h * (1 - smoothFlat) + 1.65 * smoothFlat;
    }

    // 2. Dataran rata Gerbang 2: Sungai Banua (-39, 0)
    const distWestGate = Math.hypot(x + 39.0, z);
    if (distWestGate < 11.5) {
      const s = smoothstep01(1 - distWestGate / 11.5);
      h = h * (1 - s) + 1.68 * s;
    }

    // 3. Dataran rata Gerbang 3: Pasar Murakata (40, 0) & Jalan Niaga Timur
    const distEastGate = Math.hypot(x - 40.0, z);
    if (distEastGate < 13.0) {
      const s = smoothstep01(1 - distEastGate / 13.0);
      h = h * (1 - s) + 1.72 * s;
    }
    if (x > 13 && x < 42 && Math.abs(z) < 8.5) {
      const eb = 1 - Math.abs(z) / 8.5;
      h = h * (1 - eb * 0.75) + 1.7 * (eb * 0.75);
    }

    // 4. Teras Gerbang 4: Challenge Island (0, 41) & Teluk Dekoratif Selatan (z ~ 29)
    const distSouthGate = Math.hypot(x, z - 41.0);
    if (distSouthGate < 11.5) {
      const s = smoothstep01(1 - distSouthGate / 11.5);
      h = h * (1 - s) + 2.05 * s;
    }
    const distCove = Math.hypot(x * 0.55, z - 29.0);
    if (distCove < 6.2) {
      const s = smoothstep01(1 - distCove / 6.2);
      h = h * (1 - s) + -0.42 * s;
    }

    // 5. Bukit Pandang Meratus (Timur Laut, dapat didaki)
    const distNEHill = Math.hypot(x - 26.5, z + 24.5);
    if (distNEHill < 16.5) {
      h += smoothstep01(1 - distNEHill / 16.5) * 4.1;
      if (distNEHill < 5.2) {
        const tb = 1 - distNEHill / 5.2;
        h = h * (1 - tb * 0.6) + 5.55 * (tb * 0.6);
      }
    }

    // 6. Perbukitan Hijau Barat Daya & Barat Laut
    const distSWHill = Math.hypot(x + 36.0, z - 26.0);
    if (distSWHill < 15.0) {
      h += smoothstep01(1 - distSWHill / 15.0) * 3.1;
    }
    const distNWHill = Math.hypot(x + 39.5, z + 30.5);
    if (distNWHill < 14.5) {
      h += smoothstep01(1 - distNWHill / 14.5) * 3.6;
    }

    // 7. Datarkan Kampung Banua Tenggara
    const distVillage = Math.hypot(x - 24.0, z - 22.0);
    if (distVillage < 11.5) {
      const s = smoothstep01(1 - distVillage / 11.5);
      h = h * (1 - s) + 1.75 * s;
    }

    // 8. Pegunungan Meratus di Latar Belakang Utara (dihitung SEBELUM perataan Gerbang Meratus)
    const mtnPeaks = [
      { cx: -2.0, cz: -56.0, rad: 21.0, amp: 14.5 },
      { cx: 18.0, cz: -52.0, rad: 18.0, amp: 11.8 },
      { cx: -22.0, cz: -51.0, rad: 19.0, amp: 12.2 },
      { cx: -38.0, cz: -45.0, rad: 17.0, amp: 10.5 },
      { cx: 36.0, cz: -44.0, rad: 17.5, amp: 10.0 }
    ];
    for (let i = 0; i < mtnPeaks.length; i++) {
      const mp = mtnPeaks[i];
      const dm = Math.hypot(x - mp.cx, z - mp.cz);
      if (dm < mp.rad) {
        const t = 1 - dm / mp.rad;
        h += Math.pow(t, 1.55) * mp.amp;
      }
    }

    // 9. PERBAIKAN BUG #4: Lereng landai & dataran Gerbang 1 Meratus Adventure (0, -40)
    // Diterapkan SETELAH pegunungan utara agar pad gerbang duduk rata di y = 2.75
    const distNorthGate = Math.hypot(x, z + 40.0);
    if (distNorthGate < 13.5) {
      const s = smoothstep01(1 - distNorthGate / 13.5);
      h = h * (1 - s) + 2.75 * s;
    } else if (Math.abs(x) < 6.0 && z < -15 && z > -40) {
      const roadBlend = 1 - Math.abs(x) / 6.0;
      const prog = (-15 - z) / 25.0;
      const targetH = 1.65 + prog * 1.1;
      h = h * (1 - roadBlend * 0.85) + targetH * (roadBlend * 0.85);
    }

    // 10. Ukiran alur Sungai Banua di sektor barat
    const riverCenterX = this.getRiverCenterX(z);
    const riverHalfW = this.getRiverHalfWidth(z);
    const distToRiver = Math.abs(x - riverCenterX);
    if (distToRiver < riverHalfW + 3.6 && z > -46) {
      const smoothBank = smoothstep01(1 - distToRiver / (riverHalfW + 3.6));
      const riverBedY = -0.52;
      h = h * (1 - smoothBank) + riverBedY * smoothBank;
    }

    // 11. PERBAIKAN BUG #2: Tepi akses Jembatan Sungai Barabai (z=0) & Jembatan Utara (z=-22)
    // Menjaga kedua ujung jembatan rata di ~1.65 agar pemain naik tanpa tersangkut atau tertimbun bukit
    const b1RiverX = this.getRiverCenterX(0);
    const dB1Left = Math.hypot(x - (b1RiverX - 7.1), z);
    const dB1Right = Math.hypot(x - (b1RiverX + 7.1), z);
    if (dB1Left < 4.2) {
      const s = smoothstep01(1 - dB1Left / 4.2);
      h = h * (1 - s) + 1.65 * s;
    }
    if (dB1Right < 4.2) {
      const s = smoothstep01(1 - dB1Right / 4.2);
      h = h * (1 - s) + 1.65 * s;
    }

    const b2RiverX = this.getRiverCenterX(-22);
    const dB2Left = Math.hypot(x - (b2RiverX - 6.6), z + 22);
    const dB2Right = Math.hypot(x - (b2RiverX + 6.6), z + 22);
    if (dB2Left < 4.8) {
      const s = smoothstep01(1 - dB2Left / 4.8);
      h = h * (1 - s) + 1.68 * s;
    }
    if (dB2Right < 4.2) {
      const s = smoothstep01(1 - dB2Right / 4.2);
      h = h * (1 - s) + 1.68 * s;
    }

    // 12. Tepi pantai pulau melandai ke lautan biru
    const edgeStart = 54.0;
    if (distFromCenter > edgeStart) {
      const drop = smoothstep01(
        (distFromCenter - edgeStart) / (GAME_CONFIG.islandRadius - edgeStart)
      );
      h = h * (1 - drop) + -2.8 * drop;
    }

    return h;
  },

  isInWater(_x: number, _z: number, y: number): boolean {
    return y < GAME_CONFIG.waterLevel + 0.08;
  },

  getZoneName(x: number, z: number, y: number): string {
    if (this.activeWorld === 'meratus') {
      return this.getMeratusZoneName(x, z, y);
    }
    if (this.activeWorld === 'pasar') {
      return this.getPasarZoneName(x, z);
    }
    if (Math.hypot(x, z + 40.0) < 9.5) return 'Gerbang Meratus Adventure';
    if (Math.hypot(x + 39.0, z) < 9.5) return 'Gerbang Sungai Banua';
    if (Math.hypot(x - 40.0, z) < 10.0) return 'Gerbang Pasar Murakata';
    if (Math.hypot(x, z - 41.0) < 9.5) return 'Gerbang Challenge Island';
    if (Math.hypot(x, z) < 15.5) return 'Alun-Alun Murakata';
    if (Math.hypot(x + 21.5, z) < 6.5) return 'Jembatan Sungai Barabai';
    if (Math.hypot(x, z - 29.0) < 6.5) return 'Jembatan Teluk Tantangan';
    if (Math.hypot(x - 26.5, z + 24.5) < 12.0) return 'Bukit Pandang Meratus';
    if (Math.hypot(x - 24.0, z - 22.0) < 12.0) return 'Kampung Banua Murakata';
    if (x > 16 && Math.abs(z) < 11) return 'Jalan Niaga Pasar Murakata';
    if (Math.abs(x - this.getRiverCenterX(z)) < this.getRiverHalfWidth(z) + 3.0) {
      return 'Tepi Sungai Banua';
    }
    if (z < -26) return 'Hutan Kaki Meratus';
    if (Math.hypot(x, z) > 51) return 'Pesisir Pulau Murakata';
    return 'Hub World Bumi Murakata';
  },

  getMeratusZoneName(x: number, z: number, _y: number): string {
    if (Math.hypot(x, z - 33.0) < 8.5) return 'Portal Kembali ke Hub World';
    if (Math.hypot(x + 15.0, z - 11.0) < 9.5) return 'Pos Penjaga Hutan';
    if (Math.hypot(x - 8.2, z - 6.2) < 5.2) return 'Area A — Lembah Hijau';
    if (Math.hypot(x - 23.5, z + 15.5) < 5.6) return 'Area B — Lereng Meratus';
    if (Math.hypot(x + 21.5, z - 22.5) < 5.6) return 'Area C — Tanah Berbatu';
    if (Math.hypot(x - 19.0, z - 13.0) < 10.5) return 'Area Penanaman (6 Petak)';
    if (Math.hypot(x - 10.5, z - 20.5) < 6.5) return 'Persemaian Bibit Meratus';
    if (Math.hypot(x + 24.5, z - 1.5) < 7.5) return 'Sumber Air Meratus';
    if (Math.hypot(x, z + 2.2) < 6.5) return 'Jembatan Sungai Meratus';
    if (Math.hypot(x, z + 21.0) < 10.0) return 'Area Keputusan Rimba';
    if (Math.hypot(x + 15.0, z + 14.0) < 6.0) return 'Kawasan Habitat Meratus';
    if (Math.hypot(x + 25.0, z + 23.0) < 13.5) return 'Bukit Pandang Barat Meratus';
    if (Math.hypot(x - 26.0, z + 24.0) < 13.5) return 'Perbukitan Timur Meratus';
    if (
      Math.abs(z - this.getMeratusRiverCenterZ(x)) <
      this.getMeratusRiverHalfWidth(x) + 3.2
    ) {
      return 'Tepian Sungai Meratus';
    }
    if (z < -28) return 'Kaki Pegunungan Meratus';
    return 'Hutan Tropis Meratus';
  },

  getPasarZoneName(x: number, z: number): string {
    if (Math.hypot(x, z - 33.0) < 8.5) return 'Portal Kembali ke Hub World';
    if (Math.hypot(x, z - 22.0) < 7.0) return 'Zona 1 — Gerbang Pasar Murakata';
    if (Math.hypot(x, z - 12.5) < 6.5) return 'Zona 1 — Gerbang Pasar Murakata';
    if (Math.hypot(x, z + 4.0) < 6.2) return 'Bundaran Pusat Pasar Murakata';
    if (x <= -8.5 && z >= -18.5 && z <= 10.0) return 'Zona 2 — Pasar Sayur & Buah';
    if (x >= 8.5 && z >= -21.0 && z <= -6.8) return 'Zona 3 — Pasar Ikan & Hasil Bumi';
    if (x >= 8.5 && z >= -0.5 && z <= 13.0) return 'Zona 4 — Warung Makan';
    if (z <= -20.5 && Math.abs(x) <= 18.0) return 'Zona 5 — Distribusi & Transaksi';
    return 'Pasar Murakata — Pasar & Ekonomi Banua';
  }
};
