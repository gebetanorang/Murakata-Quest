import type { PasarCatalogItem, PasarLocationId } from './pasarEconomy';

export type PriceTierId = 'promo' | 'standar' | 'premium';
export type BuyerBehaviorType = 'hemat' | 'umum' | 'kualitas';
export type TradingBuyerId = 'pembeli-1' | 'pembeli-2' | 'pembeli-3' | 'pembeli-4';
export type DistributionPackageId =
  | 'pkg-sayur'
  | 'pkg-ikan'
  | 'pkg-warung'
  | 'pkg-grosir';
export type Paket3MissionStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED';

export interface PriceTierSpec {
  id: PriceTierId;
  label: string;
  markupPercent: number;
  shortDesc: string;
}

export const PRICE_TIERS: readonly PriceTierSpec[] = [
  {
    id: 'promo',
    label: 'Harga Promo (+5%)',
    markupPercent: 5,
    shortDesc: 'Ramah pembeli hemat, cepat laku dengan margin tipis.'
  },
  {
    id: 'standar',
    label: 'Harga Standar (+15%)',
    markupPercent: 15,
    shortDesc: 'Harga wajar pasar, diterima pembeli umum dan kualitas.'
  },
  {
    id: 'premium',
    label: 'Harga Premium (+25%)',
    markupPercent: 25,
    shortDesc: 'Margin tinggi, hanya diterima Pembeli Kualitas untuk produk berlabel kualitas khusus.'
  }
];

/**
 * Rumus Paket 3 (Section D.4):
 * Harga Jual = pembulatan ke atas dari (Modal × (1 + persentase markup)) ke kelipatan Rp500 terdekat.
 * Menggunakan aritmetika integer persentase agar bebas galat floating-point IEEE-754.
 */
export function computeRoundedSellingPrice(unitCost: number, markupPercent: number): number {
  const safeCost = Math.max(0, Math.round(unitCost));
  if (safeCost === 0) return 0;
  // Hitung raw secara presisi hingga satuan rupiah
  const raw = Math.ceil((safeCost * (100 + markupPercent)) / 100);
  const roundedUp = Math.ceil(raw / 500) * 500;
  return Math.max(safeCost, roundedUp);
}

export function getPriceOptionsForCost(unitCost: number): Record<PriceTierId, number> {
  return {
    promo: computeRoundedSellingPrice(unitCost, 5),
    standar: computeRoundedSellingPrice(unitCost, 15),
    premium: computeRoundedSellingPrice(unitCost, 25)
  };
}

/**
 * Menentukan secara deterministik berdasarkan atribut katalog aktual apakah suatu produk
 * memiliki pendukung kualitas untuk diterima pada Harga Premium oleh Pembeli Kualitas.
 * Tidak menganggap semua produk otomatis premium.
 */
const PREMIUM_QUALITY_TAGS = new Set<string>([
  'Pilihan',
  'Khas Banua',
  'Lengkap',
  'Segar',
  'Favorit',
  'Hemat 1 kg',
  'Hemat 2 kg',
  'Hemat 1 L'
]);

export function hasPremiumQualityAttribute(item: PasarCatalogItem): boolean {
  if (!item.qualityTag) return false;
  return PREMIUM_QUALITY_TAGS.has(item.qualityTag);
}

export interface TradingBuyerSpec {
  id: TradingBuyerId;
  order: number;
  name: string;
  needTitle: string;
  categoryLocationId: PasarLocationId;
  categoryLabel: string;
  behavior: BuyerBehaviorType;
  behaviorLabel: string;
  behaviorHint: string;
  greetingDialog: string;
  thankYouDialog: string;
  linkedNpcId?: string;
}

export const TRADING_BUYERS: readonly TradingBuyerSpec[] = [
  {
    id: 'pembeli-1',
    order: 1,
    name: 'Ibu Sari — Kebutuhan Dapur',
    needTitle: 'PEMBELI 1 • KEBUTUHAN DAPUR',
    categoryLocationId: 'sayur-buah',
    categoryLabel: 'Sayur dan Buah',
    behavior: 'hemat',
    behaviorLabel: 'Pembeli Hemat',
    behaviorHint: 'Mengutamakan harga ekonomis. Hanya menerima Harga Promo (+5%).',
    greetingDialog:
      'Halo Pedagang Cilik! Saya sedang mencari sayur atau buah untuk masak di rumah. Saya sangat memperhatikan harga agar belanja dapur tetap hemat.',
    thankYouDialog:
      'Terima kasih banyak! Harganya sangat ramah di kantong dan bahannya segar. Semoga kiosmu makin laris!',
    linkedNpcId: 'pasar-pembeli-1'
  },
  {
    id: 'pembeli-2',
    order: 2,
    name: 'Pak Rahmat — Kebutuhan Ikan',
    needTitle: 'PEMBELI 2 • KEBUTUHAN IKAN',
    categoryLocationId: 'ikan-hasil-bumi',
    categoryLabel: 'Hasil Perikanan',
    behavior: 'kualitas',
    behaviorLabel: 'Pembeli Kualitas',
    behaviorHint:
      'Bersedia membayar Harga Premium (+25%) HANYA untuk produk berlabel kualitas khusus (Pilihan / Khas Banua / Segar / Hemat 1 kg). Untuk produk standar/ekonomis, maksimal Harga Standar (+15%).',
    greetingDialog:
      'Selamat siang! Saya mencari ikan segar untuk lauk keluarga. Kalau kualitasnya memang pilihan atau khas Banua, saya siap membayar harga premium.',
    thankYouDialog:
      'Mantap! Ikannya sesuai dengan kualitas yang saya harapkan. Terima kasih atas pelayanannya yang jujur!',
    linkedNpcId: 'pasar-pembeli-2'
  },
  {
    id: 'pembeli-3',
    order: 3,
    name: 'Kak Nadia — Makanan Siap Saji',
    needTitle: 'PEMBELI 3 • MAKANAN SIAP SAJI',
    categoryLocationId: 'warung-makan',
    categoryLabel: 'Warung Makan',
    behavior: 'umum',
    behaviorLabel: 'Pembeli Umum',
    behaviorHint:
      'Mempertimbangkan harga dan kebutuhan. Menerima Harga Promo (+5%) hingga Harga Standar (+15%).',
    greetingDialog:
      'Permisi, saya butuh makanan atau sajian siap santap dari kiosmu. Asal harganya wajar sesuai harga pasar, saya langsung beli.',
    thankYouDialog:
      'Wah, praktis dan harganya pas! Terima kasih ya, saya bawa pulang sekarang.',
    linkedNpcId: 'pasar-pembeli-3'
  },
  {
    id: 'pembeli-4',
    order: 4,
    name: 'Pak Hendra — Kebutuhan Rumah Tangga',
    needTitle: 'PEMBELI 4 • KEBUTUHAN RUMAH TANGGA',
    categoryLocationId: 'grosir-distribusi',
    categoryLabel: 'Kebutuhan Pokok / Grosir',
    behavior: 'umum',
    behaviorLabel: 'Pembeli Umum',
    behaviorHint:
      'Mempertimbangkan harga dan kebutuhan. Menerima Harga Promo (+5%) hingga Harga Standar (+15%).',
    greetingDialog:
      'Halo! Stok bahan pokok di rumah saya menipis. Saya perlu salah satu barang kebutuhan rumah tangga dengan harga yang wajar.',
    thankYouDialog:
      'Terima kasih! Sangat terbantu dengan pelayanan Kios Pedagang Cilik. Sukses terus usahanya!'
  }
];

export interface BuyerPriceDecision {
  accepted: boolean;
  reason: string;
}

/**
 * Evaluasi deterministik penerimaan harga oleh pembeli berdasarkan perilaku & atribut kualitas produk.
 */
export function evaluateBuyerPriceAcceptance(
  buyer: TradingBuyerSpec,
  item: PasarCatalogItem,
  tier: PriceTierId
): BuyerPriceDecision {
  if (buyer.behavior === 'hemat') {
    if (tier === 'promo') {
      return {
        accepted: true,
        reason: 'Harga Promo (+5%) sesuai dengan anggaran Pembeli Hemat.'
      };
    }
    return {
      accepted: false,
      reason: `Ditolak oleh ${buyer.name} (Pembeli Hemat): Harga terlalu tinggi. Pembeli Hemat hanya bersedia membeli pada Harga Promo (+5%). Ubah harga jual produk ini terlebih dahulu.`
    };
  }

  if (buyer.behavior === 'umum') {
    if (tier === 'promo' || tier === 'standar') {
      return {
        accepted: true,
        reason: 'Harga sesuai dengan standar pasar bagi Pembeli Umum.'
      };
    }
    return {
      accepted: false,
      reason: `Ditolak oleh ${buyer.name} (Pembeli Umum): Harga Premium (+25%) melebihi batas wajar pembeli umum. Gunakan Harga Standar (+15%) atau Harga Promo (+5%).`
    };
  }

  // buyer.behavior === 'kualitas'
  if (tier === 'promo' || tier === 'standar') {
    return {
      accepted: true,
      reason: 'Harga diterima oleh Pembeli Kualitas.'
    };
  }

  // tier === 'premium'
  if (hasPremiumQualityAttribute(item)) {
    return {
      accepted: true,
      reason: `Harga Premium (+25%) diterima karena ${item.name} memiliki atribut kualitas pendukung (${item.qualityTag}).`
    };
  }

  return {
    accepted: false,
    reason: `Ditolak oleh ${buyer.name} (Pembeli Kualitas): ${item.name} berlabel "${item.qualityTag ?? 'Standar'}" sehingga tidak memenuhi syarat Harga Premium (+25%). Gunakan Harga Standar (+15%) atau tawarkan produk berlabel kualitas khusus (Pilihan / Khas Banua / Segar / Hemat 1 kg).`
  };
}

export interface KioskStockEntry {
  itemId: string;
  qty: number;
  unitCost: number;
  priceTier: PriceTierId;
  sellingPrice: number;
}

export interface PasarSaleRecord {
  id: string;
  buyerId: TradingBuyerId;
  buyerName: string;
  buyerBehavior: BuyerBehaviorType;
  itemId: string;
  itemName: string;
  unit: string;
  categoryLabel: string;
  qty: number;
  unitCost: number;
  unitSellPrice: number;
  priceTier: PriceTierId;
  revenue: number;
  cogs: number;
  grossProfit: number;
  balanceBefore: number;
  balanceAfter: number;
  timestampIso: string;
}

export interface PasarTradingState {
  missionStatus: Paket3MissionStatus;
  kioskStock: Record<string, KioskStockEntry>;
  servedBuyers: Record<TradingBuyerId, boolean>;
  salesHistory: PasarSaleRecord[];
  totalRevenue: number;
  totalCogs: number;
  totalGrossProfit: number;
  totalUnitsSold: number;
  reflectionAnswered: boolean;
  reflectionChoiceIndex: number | null;
}

export interface DistributionPackageSpec {
  id: DistributionPackageId;
  order: number;
  name: string;
  targetZoneId: PasarLocationId;
  targetZoneName: string;
  colorHex: number;
  pickupX: number;
  pickupZ: number;
  dropoffX: number;
  dropoffZ: number;
  description: string;
}

export const DISTRIBUTION_PACKAGES: readonly DistributionPackageSpec[] = [
  {
    id: 'pkg-sayur',
    order: 1,
    name: 'Paket Sayur dan Buah',
    targetZoneId: 'sayur-buah',
    targetZoneName: 'Zona Pasar Sayur dan Buah (Zona 2 — Barat)',
    colorHex: 0x22c55e,
    pickupX: 8.6,
    pickupZ: -25.2,
    dropoffX: -13.5,
    dropoffZ: -6.4,
    description: 'Pasokan keranjang sayur dan buah segar dari pemasok untuk kios Zona 2.'
  },
  {
    id: 'pkg-ikan',
    order: 2,
    name: 'Paket Ikan dan Hasil Bumi',
    targetZoneId: 'ikan-hasil-bumi',
    targetZoneName: 'Zona Pasar Ikan dan Hasil Bumi (Zona 3 — Timur Laut)',
    colorHex: 0x0ea5e9,
    pickupX: 10.2,
    pickupZ: -25.2,
    dropoffX: 13.8,
    dropoffZ: -11.4,
    description: 'Peti dingin pasokan hasil perikanan untuk lapak Zona 3.'
  },
  {
    id: 'pkg-warung',
    order: 3,
    name: 'Paket Warung Makan',
    targetZoneId: 'warung-makan',
    targetZoneName: 'Zona Warung Makan (Zona 4 — Tenggara)',
    colorHex: 0xf97316,
    pickupX: 8.6,
    pickupZ: -28.4,
    dropoffX: 17.8,
    dropoffZ: 6.2,
    description: 'Pasokan bumbu dan bahan olahan siap masak untuk Warung Makan Zona 4.'
  },
  {
    id: 'pkg-grosir',
    order: 4,
    name: 'Paket Kebutuhan Pokok',
    targetZoneId: 'grosir-distribusi',
    targetZoneName: 'Zona Grosir dan Distribusi (Zona 5 — Meja Transaksi Utara)',
    colorHex: 0xeab308,
    pickupX: 10.2,
    pickupZ: -28.4,
    dropoffX: 4.5,
    dropoffZ: -28.6,
    description: 'Paket stok sembako rumah tangga untuk pos Grosir dan Distribusi Zona 5.'
  }
];

export interface DistributionDeliveryRecord {
  packageId: DistributionPackageId;
  packageName: string;
  targetZoneId: PasarLocationId;
  targetZoneName: string;
  deliveredAtIso: string;
}

export interface PasarDistributionState {
  missionStatus: Paket3MissionStatus;
  carryingPackageId: DistributionPackageId | null;
  deliveredPackages: Record<DistributionPackageId, boolean>;
  deliveryRecords: DistributionDeliveryRecord[];
  reflectionAnswered: boolean;
  reflectionChoiceIndex: number | null;
}

export const TRADING_MISSION_DIALOG =
  'Kamu sudah berhasil memenuhi kebutuhan belanja di Pasar Murakata. Sekarang cobalah menjadi seorang pedagang. Gunakan barang yang sudah kamu beli untuk mengisi kiosmu. Tentukan harga jual, layani pembeli, dan hitung keuntungan dari kegiatan usahamu.';

export const DISTRIBUTION_MISSION_DIALOG =
  'Barang yang tersedia di pasar harus disalurkan ke tempat yang membutuhkan. Beberapa kios sedang menunggu pasokan. Bisakah kamu membantu mengantar paket ke lokasi yang tepat?';

export interface IpsReflectionSpec {
  question: string;
  options: readonly string[];
  correctIndex: number;
  feedbackCorrect: string;
  feedbackRetry: string;
}

export const TRADING_IPS_REFLECTION: IpsReflectionSpec = {
  question:
    'Mengapa pedagang harus mempertimbangkan modal dan kemampuan membeli konsumen ketika menentukan harga?',
  options: [
    'Agar harga jual dapat menutup biaya modal sehingga usaha memperoleh keuntungan wajar, sekaligus tetap terjangkau oleh daya beli konsumen agar barang laku terjual.',
    'Agar pedagang selalu menjual barang di bawah harga modal supaya cepat habis meski merugi.',
    'Karena harga jual tidak berhubungan dengan modal maupun minat pembeli di pasar.'
  ],
  correctIndex: 0,
  feedbackCorrect:
    'Tepat sekali! Dalam ilmu ekonomi IPS, harga jual yang bijak menyeimbangkan biaya modal (untuk memperoleh keuntungan kotor yang sehat) dan daya beli konsumen agar terjadi transaksi yang saling menguntungkan.',
  feedbackRetry:
    'Coba pikirkan kembali peran modal dan daya beli konsumen: jika terlalu murah di bawah modal pedagang merugi, tetapi jika terlalu mahal konsumen akan menolak membeli.'
};

export const DISTRIBUTION_IPS_REFLECTION: IpsReflectionSpec = {
  question: 'Mengapa distribusi penting agar barang tersedia di berbagai tempat?',
  options: [
    'Karena distribusi menyalurkan barang dari produsen atau pemasok ke pedagang dan konsumen di berbagai zona sehingga kebutuhan masyarakat dapat terpenuhi tepat waktu.',
    'Karena distribusi bertujuan menggandakan barang secara gratis tanpa produsen.',
    'Karena barang dapat berpindah sendiri ke tangan konsumen tanpa kegiatan penyaluran.'
  ],
  correctIndex: 0,
  feedbackCorrect:
    'Benar sekali! Distribusi adalah jembatan antara kegiatan produksi dan konsumsi. Tanpa distributor yang menyalurkan pasokan ke setiap kios, masyarakat akan kesulitan memperoleh barang kebutuhan.',
  feedbackRetry:
    'Ingat peran distributor dalam rantai ekonomi: produsen menghasilkan barang, distributor menyalurkannya ke kios/pasar, dan konsumen memanfaatkannya.'
};

export const IPS_KEY_CONCEPTS: readonly string[] = [
  'Modal adalah biaya yang dikeluarkan untuk memperoleh barang yang akan dijual.',
  'Harga jual adalah harga yang ditetapkan pedagang kepada pembeli.',
  'Pendapatan adalah seluruh uang yang diterima pedagang dari hasil penjualan.',
  'Keuntungan kotor adalah selisih antara pendapatan dengan harga pokok barang terjual.',
  'Distribusi adalah kegiatan menyalurkan barang dari produsen atau pemasok ke pedagang dan konsumen.',
  'Produsen, distributor, pedagang, dan konsumen memiliki peran berbeda yang saling melengkapi dalam kegiatan ekonomi.'
];

export function createFreshTradingState(paket2Completed: boolean): PasarTradingState {
  return {
    missionStatus: paket2Completed ? 'AVAILABLE' : 'LOCKED',
    kioskStock: {},
    servedBuyers: {
      'pembeli-1': false,
      'pembeli-2': false,
      'pembeli-3': false,
      'pembeli-4': false
    },
    salesHistory: [],
    totalRevenue: 0,
    totalCogs: 0,
    totalGrossProfit: 0,
    totalUnitsSold: 0,
    reflectionAnswered: false,
    reflectionChoiceIndex: null
  };
}

export function createFreshDistributionState(tradingCompleted: boolean): PasarDistributionState {
  return {
    missionStatus: tradingCompleted ? 'AVAILABLE' : 'LOCKED',
    carryingPackageId: null,
    deliveredPackages: {
      'pkg-sayur': false,
      'pkg-ikan': false,
      'pkg-warung': false,
      'pkg-grosir': false
    },
    deliveryRecords: [],
    reflectionAnswered: false,
    reflectionChoiceIndex: null
  };
}

export function getBuyerById(buyerId: TradingBuyerId): TradingBuyerSpec | undefined {
  return TRADING_BUYERS.find((b) => b.id === buyerId);
}

export function getBuyerByLinkedNpcId(npcId: string): TradingBuyerSpec | undefined {
  return TRADING_BUYERS.find((b) => b.linkedNpcId === npcId);
}

export function getDistributionPackageById(
  pkgId: DistributionPackageId
): DistributionPackageSpec | undefined {
  return DISTRIBUTION_PACKAGES.find((p) => p.id === pkgId);
}

export function getDistributionPackageByZone(
  zoneId: PasarLocationId
): DistributionPackageSpec | undefined {
  return DISTRIBUTION_PACKAGES.find((p) => p.targetZoneId === zoneId);
}
