import type { PasarNpcRoleId } from './pasarNpcBuilder';
import {
  DISTRIBUTION_IPS_REFLECTION,
  DISTRIBUTION_PACKAGES,
  PRICE_TIERS,
  TRADING_BUYERS,
  TRADING_IPS_REFLECTION,
  computeRoundedSellingPrice,
  createFreshDistributionState,
  createFreshTradingState,
  evaluateBuyerPriceAcceptance,
  getBuyerById,
  getDistributionPackageById,
  type DistributionDeliveryRecord,
  type DistributionPackageId,
  type KioskStockEntry,
  type Paket3MissionStatus,
  type PasarDistributionState,
  type PasarSaleRecord,
  type PasarTradingState,
  type PriceTierId,
  type TradingBuyerId
} from './pasarPaket3';
import {
  CLEANUP_DECISION_CHALLENGE,
  ECONOMY_UNDERSTANDING_QUESTIONS,
  PASAR_TRASH_ITEMS,
  buildPasarFinalSummary,
  countCollectedTrash,
  countSolvedEconomyQuestions,
  countSortedTrash,
  createFreshCleanupState,
  createFreshFinalEvaluationState,
  getTrashCategorySpec,
  getTrashItemById,
  isAllPasarMissionsComplete,
  isCleanupFullyComplete,
  type EconomyQuestionId,
  type PasarCleanupState,
  type PasarFinalEvaluationState,
  type PasarFinalSummary,
  type PasarTrashId,
  type TrashCategoryId
} from './pasarPaket4';

export type PasarLocationId =
  | 'sayur-buah'
  | 'ikan-hasil-bumi'
  | 'warung-makan'
  | 'grosir-distribusi';

export type PasarMissionStatus = 'NOT_STARTED' | 'ACTIVE' | 'COMPLETED';

export type PasarItemSubCategory =
  | 'sayuran'
  | 'buah'
  | 'ikan'
  | 'makanan'
  | 'minuman'
  | 'kebutuhan-pokok';

export interface PasarCatalogItem {
  id: string;
  name: string;
  unit: string;
  price: number;
  category: string;
  subCategory: PasarItemSubCategory;
  description: string;
  weightGrams?: number;
  qualityTag?: string;
  locationId: PasarLocationId;
  locationName: string;
  merchantRoleId: PasarNpcRoleId;
  maxQtyPerOrder: number;
}

export interface PasarPriceComparisonSpec {
  locationId: PasarLocationId;
  title: string;
  itemAId: string;
  itemBId: string;
  comparisonContext: string;
  unitBasisLabel: string;
  /** Harga pembanding pada basis satuan yang sama (misal per 1 kg atau per 2 kg) */
  priceAOnBasis: number;
  priceBOnBasis: number;
  cheaperOption: 'A' | 'B';
  priceDiffOnBasis: number;
  qualityQuestion: string;
  qualityOptions: readonly string[];
  correctQualityIndex: number;
  educationalFeedback: string;
}

export interface PasarLocationSpec {
  id: PasarLocationId;
  order: number;
  name: string;
  zoneLabel: string;
  merchantRoleId: PasarNpcRoleId;
  merchantName: string;
  npcMissionPrompt: string;
  requirementSummary: string;
  requirementBullets: readonly string[];
  minBudget: number;
  maxBudget: number;
  comparison: PasarPriceComparisonSpec;
}

export interface PasarCartLine {
  item: PasarCatalogItem;
  qty: number;
  subtotal: number;
}

export interface PasarRequirementCheck {
  label: string;
  met: boolean;
  detail: string;
}

export interface PasarLocationValidation {
  isValid: boolean;
  reasons: string[];
  budgetWarning: string | null;
  requirementChecks: PasarRequirementCheck[];
  withinLocationRange: boolean;
  meetsFutureBudgetFeasibility: boolean;
  distinctVegetableCount: number;
  distinctFruitCount: number;
  totalFishGrams: number;
  distinctFishCount: number;
  distinctFoodCount: number;
  distinctGroceryCount: number;
}

export interface PasarCartSummary {
  locationId: PasarLocationId | null;
  lines: PasarCartLine[];
  totalItemsCount: number;
  totalPrice: number;
  currentBalance: number;
  remainingAfterPayment: number;
  minBudget: number;
  maxBudget: number;
  isEmpty: boolean;
  hasSufficientBalance: boolean;
  validation: PasarLocationValidation;
  canProceedToNumeracy: boolean;
}

export interface PasarTransactionItem {
  itemId: string;
  name: string;
  unit: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
  subCategory?: PasarItemSubCategory;
  weightGrams?: number;
}

export interface PasarTransactionRecord {
  id: string;
  locationId: PasarLocationId;
  locationName: string;
  stageNumber: number;
  items: PasarTransactionItem[];
  totalPaid: number;
  balanceBefore: number;
  balanceAfter: number;
  timestampIso: string;
  /** Menandai transaksi memenuhi seluruh syarat kebutuhan lokasi */
  requirementsMet?: boolean;
}

export interface PasarNumeracyChallenge {
  stageNumber: number;
  locationId: PasarLocationId;
  locationName: string;
  balanceBefore: number;
  expectedTotalPrice: number;
  expectedRemaining: number;
  lines: Array<{
    name: string;
    unit: string;
    price: number;
    qty: number;
  }>;
  includePriceDiff: boolean;
  priceDiffQuestion?: string;
  expectedPriceDiff?: number;
}

export interface PasarComparisonProgress {
  solved: boolean;
  attempts: number;
  firstTryCorrect: boolean;
}

export interface PasarNumeracyLocationStat {
  completed: boolean;
  attempts: number;
  firstTryCorrect: boolean;
}

export interface PasarEvaluationCriterion {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  passed: boolean;
  note: string;
}

export interface PasarSmartEvaluation {
  totalScore: number;
  maxScore: number;
  predicate: string;
  completedAtIso: string;
  breakdown: PasarEvaluationCriterion[];
}

export interface PasarEconomyState {
  profileCreated: boolean;
  initialBalance: number;
  balance: number;
  totalSpent: number;
  missionStatus: PasarMissionStatus;
  completedLocations: Record<PasarLocationId, boolean>;
  locationSpent: Record<PasarLocationId, number>;
  comparisons: Record<PasarLocationId, PasarComparisonProgress>;
  numeracyStats: Record<PasarLocationId, PasarNumeracyLocationStat>;
  inventory: Record<string, number>;
  transactions: PasarTransactionRecord[];
  evaluation: PasarSmartEvaluation | null;
  trading: PasarTradingState;
  distribution: PasarDistributionState;
  cleanup: PasarCleanupState;
  finalEval: PasarFinalEvaluationState;
  storageBacked: boolean;
}

export interface PasarCheckoutResult {
  ok: boolean;
  error?: string;
  transaction?: PasarTransactionRecord;
  missionJustCompleted?: boolean;
}

export interface PasarSaleResult {
  ok: boolean;
  rejectedByBuyer?: boolean;
  error?: string;
  sale?: PasarSaleRecord;
  buyerMessage?: string;
  tradingJustCompleted?: boolean;
}

export interface PasarDeliveryResult {
  ok: boolean;
  error?: string;
  deliveredPackageName?: string;
  targetZoneName?: string;
  deliveredCount?: number;
  distributionJustCompleted?: boolean;
}

export const PASAR_INITIAL_BALANCE = 200_000;
export const PASAR_EXPECTED_TOTAL_BUDGET = 200_000;
export const PASAR_STORAGE_KEY = 'murakata_quest_05de_pasar_economy_v2';

export const PENJAGA_PASAR_MISSION_DIALOG =
  'Selamat datang di Pasar Murakata! Kamu mendapatkan anggaran Rp200.000 untuk memenuhi kebutuhan sebuah keluarga. Kamu bebas memilih barang yang tersedia di pasar. Namun, ada beberapa kebutuhan yang harus dipenuhi. Pilih barang dengan cermat, bandingkan harga, tentukan jumlah yang tepat, dan habiskan seluruh anggaranmu tanpa melebihi modal.';

/**
 * Katalog tunggal barang Pasar Murakata (harga simulasi edukasi).
 * Mempertahankan seluruh ID & harga lama agar riwayat transaksi dan inventaris lama tetap kompatibel,
 * sekaligus memperluas pilihan alternatif produk, satuan, dan kategori kualitas di keempat lokasi.
 */
export const PASAR_CATALOG: readonly PasarCatalogItem[] = [
  // =========================================================================
  // 1. PASAR SAYUR DAN BUAH (Rentang Anggaran: Rp45.000 – Rp60.000)
  //    Syarat: Min. 2 jenis sayuran berbeda + Min. 1 jenis buah
  // =========================================================================
  {
    id: 'tomat_1kg',
    name: 'Tomat Segar',
    unit: '1 kg',
    price: 10_000,
    category: 'Sayuran',
    subCategory: 'sayuran',
    description: 'Tomat merah segar harian dari kebun lokal, pas langsung diolah hari ini.',
    qualityTag: 'Ekonomis',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 8
  },
  {
    id: 'tomat_pilihan_1kg',
    name: 'Tomat Pilihan Super',
    unit: '1 kg',
    price: 13_000,
    category: 'Sayuran',
    subCategory: 'sayuran',
    description: 'Ukuran seragam, daging padat, dan lebih tahan simpan hingga 5 hari.',
    qualityTag: 'Pilihan',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 8
  },
  {
    id: 'cabai_250g',
    name: 'Cabai Merah',
    unit: '250 gram',
    price: 8_000,
    category: 'Sayuran & Bumbu',
    subCategory: 'sayuran',
    description: 'Cabai merah segar pedas dari petani Hulu Sungai untuk bumbu dapur.',
    qualityTag: 'Segar',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 8
  },
  {
    id: 'kangkung_1ikat',
    name: 'Kangkung Segar',
    unit: '1 ikat',
    price: 5_000,
    category: 'Sayuran',
    subCategory: 'sayuran',
    description: 'Daun hijau renyah petikan pagi, cocok untuk tumis sayur keluarga.',
    qualityTag: 'Ekonomis',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 10
  },
  {
    id: 'bayam_1ikat',
    name: 'Bayam Hijau',
    unit: '1 ikat',
    price: 6_000,
    category: 'Sayuran',
    subCategory: 'sayuran',
    description: 'Sayur daun kaya zat besi, cocok untuk sayur bening bergizi.',
    qualityTag: 'Segar',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 10
  },
  {
    id: 'timun_500g',
    name: 'Timun Lalap',
    unit: '500 gram',
    price: 5_000,
    category: 'Sayuran',
    subCategory: 'sayuran',
    description: 'Timun muda renyah untuk lalapan segar atau acar keluarga.',
    qualityTag: 'Ekonomis',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 10
  },
  {
    id: 'pisang_1sisir',
    name: 'Pisang Banjar',
    unit: '1 sisir',
    price: 12_000,
    category: 'Buah Segar',
    subCategory: 'buah',
    description: 'Pisang manis khas Banua, praktis untuk buah meja keluarga.',
    qualityTag: 'Ekonomis',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 6
  },
  {
    id: 'jeruk_1kg',
    name: 'Jeruk Barabai',
    unit: '1 kg',
    price: 15_000,
    category: 'Buah Segar',
    subCategory: 'buah',
    description: 'Jeruk segar manis-asam kaya vitamin C hasil kebun lokal.',
    qualityTag: 'Segar',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 6
  },
  {
    id: 'pisang_kepok_1sisir',
    name: 'Pisang Kepok Pilihan',
    unit: '1 sisir',
    price: 16_000,
    category: 'Buah Segar',
    subCategory: 'buah',
    description: 'Buah lebih padat dan matang merata, cocok dimakan langsung atau direbus.',
    qualityTag: 'Pilihan',
    locationId: 'sayur-buah',
    locationName: 'Pasar Sayur dan Buah',
    merchantRoleId: 'pedagang-sayur',
    maxQtyPerOrder: 6
  },

  // =========================================================================
  // 2. PASAR IKAN DAN HASIL BUMI (Rentang Anggaran: Rp40.000 – Rp55.000)
  //    Syarat: Total berat ikan minimal 1 kg (1000 gram), bebas 1 jenis atau campur
  // =========================================================================
  {
    id: 'ikan_air_tawar_1kg',
    name: 'Ikan Air Tawar Campur',
    unit: '1 kg',
    price: 36_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Paket hemat aneka ikan sungai segar tangkapan pagi.',
    weightGrams: 1000,
    qualityTag: 'Paket 1 kg',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 4
  },
  {
    id: 'ikan_haruan_500g',
    name: 'Ikan Haruan (Gabus)',
    unit: '500 gram',
    price: 24_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Ikan khas Banua tinggi protein albumin, daging tebal dan gurih.',
    weightGrams: 500,
    qualityTag: 'Khas Banua',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 6
  },
  {
    id: 'ikan_patin_500g',
    name: 'Ikan Patin Sungai (500 g)',
    unit: '500 gram',
    price: 18_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Potongan segar 500 g, pas jika ingin mencampur dengan ikan jenis lain.',
    weightGrams: 500,
    qualityTag: 'Satuan 500 g',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 6
  },
  {
    id: 'ikan_patin_1kg',
    name: 'Ikan Patin Sungai (1 kg)',
    unit: '1 kg',
    price: 34_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Paket 1 kg lebih hemat Rp2.000 dibanding beli dua paket 500 gram.',
    weightGrams: 1000,
    qualityTag: 'Hemat 1 kg',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 4
  },
  {
    id: 'ikan_nila_500g',
    name: 'Ikan Nila Segar',
    unit: '500 gram',
    price: 16_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Ikan nila budidaya bersih dan ekonomis, cocok digoreng atau dibakar.',
    weightGrams: 500,
    qualityTag: 'Ekonomis',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 6
  },
  {
    id: 'ikan_nila_super_1kg',
    name: 'Ikan Nila Besar Pilihan',
    unit: '1 kg',
    price: 42_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Ukuran besar berdaging tebal, sudah dibersihkan sisik dan insangnya.',
    weightGrams: 1000,
    qualityTag: 'Pilihan',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 4
  },
  {
    id: 'ikan_papuyu_250g',
    name: 'Ikan Papuyu (Betok)',
    unit: '250 gram',
    price: 11_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Ikan rawa favorit Hulu Sungai, enak dibakar untuk pelengkap berat ikan.',
    weightGrams: 250,
    qualityTag: 'Porsi 250 g',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 8
  },
  {
    id: 'ikan_saluang_250g',
    name: 'Ikan Saluang Sungai',
    unit: '250 gram',
    price: 9_000,
    category: 'Hasil Perikanan',
    subCategory: 'ikan',
    description: 'Ikan sungai kecil segar untuk digoreng renyah, ramah di kantong.',
    weightGrams: 250,
    qualityTag: 'Ekonomis',
    locationId: 'ikan-hasil-bumi',
    locationName: 'Pasar Ikan dan Hasil Bumi',
    merchantRoleId: 'pedagang-ikan',
    maxQtyPerOrder: 8
  },

  // =========================================================================
  // 3. WARUNG MAKAN (Rentang Anggaran: Rp25.000 – Rp40.000)
  //    Syarat: Min. 2 jenis makanan berbeda (+ boleh tambah minuman/makanan)
  // =========================================================================
  {
    id: 'nasi_kuning_1porsi',
    name: 'Nasi Kuning Banjar',
    unit: '1 porsi',
    price: 15_000,
    category: 'Makanan Siap Saji',
    subCategory: 'makanan',
    description: 'Nasi kuning harum santan lengkap dengan lauk masak habang dan serundeng.',
    qualityTag: 'Lengkap',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 6
  },
  {
    id: 'nasi_kuning_hemat_1porsi',
    name: 'Nasi Kuning Telur',
    unit: '1 porsi',
    price: 12_000,
    category: 'Makanan Siap Saji',
    subCategory: 'makanan',
    description: 'Porsi praktis lebih ekonomis dengan lauk telur masak habang.',
    qualityTag: 'Ekonomis',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 6
  },
  {
    id: 'soto_banjar_1porsi',
    name: 'Soto Banjar',
    unit: '1 porsi',
    price: 20_000,
    category: 'Makanan Siap Saji',
    subCategory: 'makanan',
    description: 'Soto ayam rempah khas Banua hangat lengkap dengan ketupat dan perkedel.',
    qualityTag: 'Khas Banua',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 5
  },
  {
    id: 'lontong_sayur_1porsi',
    name: 'Lontong Sayur Banjar',
    unit: '1 porsi',
    price: 13_000,
    category: 'Makanan Siap Saji',
    subCategory: 'makanan',
    description: 'Lontong lembut dengan kuah sayur nangka gurih dan taburan bawang goreng.',
    qualityTag: 'Favorit',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 6
  },
  {
    id: 'wadai_banjar_1kotak',
    name: 'Wadai Banjar (Isi 4)',
    unit: '1 kotak',
    price: 10_000,
    category: 'Makanan Tradisional',
    subCategory: 'makanan',
    description: 'Paket kue tradisional Banua (bingka & amparan tatak) untuk camilan keluarga.',
    qualityTag: 'Camilan',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 6
  },
  {
    id: 'teh_hangat_1gelas',
    name: 'Teh Hangat',
    unit: '1 gelas',
    price: 4_000,
    category: 'Minuman',
    subCategory: 'minuman',
    description: 'Minuman teh hangat ekonomis sebagai pendamping santap keluarga.',
    qualityTag: 'Minuman',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 8
  },
  {
    id: 'es_teh_manis_1gelas',
    name: 'Es Teh Manis',
    unit: '1 gelas',
    price: 5_000,
    category: 'Minuman',
    subCategory: 'minuman',
    description: 'Minuman dingin menyegarkan, pas menemani hidangan hangat.',
    qualityTag: 'Minuman',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 8
  },
  {
    id: 'es_jeruk_banua_1gelas',
    name: 'Es Jeruk Segar',
    unit: '1 gelas',
    price: 7_000,
    category: 'Minuman',
    subCategory: 'minuman',
    description: 'Perasan jeruk lokal segar kaya vitamin C tanpa pemanis buatan.',
    qualityTag: 'Minuman',
    locationId: 'warung-makan',
    locationName: 'Warung Makan',
    merchantRoleId: 'pedagang-warung',
    maxQtyPerOrder: 8
  },

  // =========================================================================
  // 4. GROSIR DAN DISTRIBUSI (Rentang Anggaran: Rp45.000 – Rp60.000)
  //    Syarat: Min. 3 jenis kebutuhan rumah tangga berbeda
  // =========================================================================
  {
    id: 'beras_2kg',
    name: 'Beras Banjar (2 kg)',
    unit: '2 kg',
    price: 30_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Beras pulen kemasan 2 kg (Rp15.000/kg), hemat untuk stok beberapa hari.',
    qualityTag: 'Hemat 2 kg',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 4
  },
  {
    id: 'beras_1kg',
    name: 'Beras Lokal (1 kg)',
    unit: '1 kg',
    price: 16_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Kemasan ringkas 1 kg, cocok bila anggaran perlu dibagi ke banyak kebutuhan.',
    qualityTag: 'Satuan 1 kg',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 6
  },
  {
    id: 'minyak_goreng_1l',
    name: 'Minyak Goreng (1 liter)',
    unit: '1 liter',
    price: 18_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Minyak goreng jernih 1 liter, lebih hemat per liter untuk masak harian.',
    qualityTag: 'Hemat 1 L',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 5
  },
  {
    id: 'minyak_goreng_500ml',
    name: 'Minyak Goreng Pouch (500 ml)',
    unit: '500 ml',
    price: 10_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Kemasan kecil praktis 500 ml, mudah menyesuaikan sisa anggaran belanja.',
    qualityTag: 'Pouch 500 ml',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 6
  },
  {
    id: 'gula_pasir_1kg',
    name: 'Gula Pasir',
    unit: '1 kg',
    price: 17_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Gula pasir putih bersih kemasan 1 kg untuk kebutuhan dapur keluarga.',
    qualityTag: 'Standar',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 5
  },
  {
    id: 'telur_500g',
    name: 'Telur Ayam (500 g)',
    unit: '500 gram',
    price: 10_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Sekitar 8 butir telur segar, sumber protein praktis sehari-hari.',
    qualityTag: 'Segar',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 6
  },
  {
    id: 'tepung_terigu_1kg',
    name: 'Tepung Terigu',
    unit: '1 kg',
    price: 12_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Tepung terigu serbaguna kemasan 1 kg untuk olahan kue dan lauk.',
    qualityTag: 'Serbaguna',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 6
  },
  {
    id: 'garam_dapur_250g',
    name: 'Garam Beryodium',
    unit: '250 gram',
    price: 4_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Garam dapur beryodium sehat, bumbu wajib setiap masakan rumah.',
    qualityTag: 'Ekonomis',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 8
  },
  {
    id: 'kecap_manis_1botol',
    name: 'Kecap Manis Banua',
    unit: '1 botol',
    price: 9_000,
    category: 'Kebutuhan Pokok',
    subCategory: 'kebutuhan-pokok',
    description: 'Kecap manis kental pelengkap tumisan, telur, dan ikan bakar.',
    qualityTag: 'Pelengkap',
    locationId: 'grosir-distribusi',
    locationName: 'Grosir dan Distribusi',
    merchantRoleId: 'petugas-distribusi',
    maxQtyPerOrder: 6
  }
];

export const PASAR_LOCATIONS: readonly PasarLocationSpec[] = [
  {
    id: 'sayur-buah',
    order: 1,
    name: 'Pasar Sayur dan Buah',
    zoneLabel: 'Zona 2 — Sisi Barat',
    merchantRoleId: 'pedagang-sayur',
    merchantName: 'Pedagang Sayur dan Buah',
    npcMissionPrompt:
      'Siapkan kebutuhan sayur dan buah untuk sebuah keluarga. Pilih bahan makanan dengan variasi yang cukup.',
    requirementSummary: 'Min. 2 jenis sayuran + min. 1 jenis buah • Rp45.000–Rp60.000',
    requirementBullets: [
      'Pilih minimal 2 jenis sayuran berbeda.',
      'Pilih minimal 1 jenis buah segar.',
      'Tentukan sendiri produk dan jumlahnya.',
      'Total belanja lokasi antara Rp45.000 sampai Rp60.000.'
    ],
    minBudget: 45_000,
    maxBudget: 60_000,
    comparison: {
      locationId: 'sayur-buah',
      title: 'Bandingkan Kualitas & Harga Tomat',
      itemAId: 'tomat_1kg',
      itemBId: 'tomat_pilihan_1kg',
      comparisonContext:
        'Kios ini menyediakan dua jenis tomat per 1 kg: Tomat Segar (Rp10.000/kg) untuk langsung dimasak hari ini, dan Tomat Pilihan Super (Rp13.000/kg) yang lebih padat dan tahan simpan hingga 5 hari.',
      unitBasisLabel: 'per 1 kg',
      priceAOnBasis: 10_000,
      priceBOnBasis: 13_000,
      cheaperOption: 'A',
      priceDiffOnBasis: 3_000,
      qualityQuestion:
        'Apakah harga termurah selalu menjadi pilihan terbaik untuk kebutuhan keluarga?',
      qualityOptions: [
        'Belum tentu — Tomat Segar lebih hemat untuk dimasak segera, sedangkan Tomat Pilihan Super tepat bila perlu disimpan lebih lama dan anggaran cukup.',
        'Ya, barang termurah selalu pasti lebih baik dalam semua kondisi tanpa melihat daya tahan.',
        'Tidak, barang termahal selalu wajib dibeli walau anggaran sudah sempit.'
      ],
      correctQualityIndex: 0,
      educationalFeedback:
        'Tepat! Tomat Segar memang lebih ekonomis Rp3.000 per kg, tetapi pilihan terbaik tetap bergantung pada rencana pemakaian, daya tahan bahan, dan sisa anggaranmu.'
    }
  },
  {
    id: 'ikan-hasil-bumi',
    order: 2,
    name: 'Pasar Ikan dan Hasil Bumi',
    zoneLabel: 'Zona 3 — Timur Laut',
    merchantRoleId: 'pedagang-ikan',
    merchantName: 'Pedagang Ikan',
    npcMissionPrompt:
      'Keluarga membutuhkan sumber protein dari hasil perikanan. Pilih ikan yang sesuai dengan kebutuhan dan anggaran.',
    requirementSummary: 'Total berat ikan min. 1 kg (bebas jenis) • Rp40.000–Rp55.000',
    requirementBullets: [
      'Pilih sendiri satu atau beberapa jenis ikan.',
      'Total berat pembelian ikan minimal 1 kg (1.000 gram).',
      'Bandingkan harga per satuan (250 g, 500 g, atau 1 kg).',
      'Total belanja lokasi antara Rp40.000 sampai Rp55.000.'
    ],
    minBudget: 40_000,
    maxBudget: 55_000,
    comparison: {
      locationId: 'ikan-hasil-bumi',
      title: 'Bandingkan Harga Satuan Ikan Patin',
      itemAId: 'ikan_patin_500g',
      itemBId: 'ikan_patin_1kg',
      comparisonContext:
        'Ikan Patin tersedia kemasan 500 gram seharga Rp18.000 (jika 2 × 500 g = Rp36.000 per 1 kg) dan Paket 1 kg seharga Rp34.000.',
      unitBasisLabel: 'per 1 kg',
      priceAOnBasis: 36_000,
      priceBOnBasis: 34_000,
      cheaperOption: 'B',
      priceDiffOnBasis: 2_000,
      qualityQuestion:
        'Mengapa pembeli yang cerdas terkadang tetap memilih kemasan 500 gram (Rp18.000)?',
      qualityOptions: [
        'Agar bisa memadukan 500 g Patin dengan 500 g ikan jenis lain (misal Haruan/Nila) sehingga gizi keluarga lebih bervariasi.',
        'Karena 2 × Rp18.000 lebih murah daripada Rp34.000.',
        'Karena 500 gram sama beratnya dengan 1 kg.'
      ],
      correctQualityIndex: 0,
      educationalFeedback:
        'Cerdas! Paket 1 kg lebih hemat Rp2.000 per kg, tetapi kemasan 500 g berguna bila kamu ingin mencampur beberapa jenis ikan sesuai selera dan anggaran.'
    }
  },
  {
    id: 'warung-makan',
    order: 3,
    name: 'Warung Makan',
    zoneLabel: 'Zona 4 — Tenggara',
    merchantRoleId: 'pedagang-warung',
    merchantName: 'Pedagang Warung',
    npcMissionPrompt:
      'Beberapa anggota keluarga membutuhkan makanan siap saji. Pilihkan menu yang bervariasi.',
    requirementSummary: 'Min. 2 jenis makanan berbeda (+ minuman opsional) • Rp25.000–Rp40.000',
    requirementBullets: [
      'Pilih minimal 2 jenis makanan berbeda.',
      'Tentukan sendiri menu dan jumlah porsi.',
      'Boleh menambah minuman atau camilan sesuai anggaran.',
      'Total belanja lokasi antara Rp25.000 sampai Rp40.000.'
    ],
    minBudget: 25_000,
    maxBudget: 40_000,
    comparison: {
      locationId: 'warung-makan',
      title: 'Bandingkan Porsi Menu Nasi Kuning',
      itemAId: 'nasi_kuning_hemat_1porsi',
      itemBId: 'nasi_kuning_1porsi',
      comparisonContext:
        'Warung menyediakan Nasi Kuning Telur (Rp12.000/porsi, lauk telur habang) dan Nasi Kuning Banjar Lengkap (Rp15.000/porsi, lauk habang lengkap + serundeng).',
      unitBasisLabel: 'per 1 porsi',
      priceAOnBasis: 12_000,
      priceBOnBasis: 15_000,
      cheaperOption: 'A',
      priceDiffOnBasis: 3_000,
      qualityQuestion:
        'Pertimbangan apa yang paling tepat saat memilih di antara kedua porsi Nasi Kuning tersebut?',
      qualityOptions: [
        'Mempertimbangkan kebutuhan gizi/kelengkapan lauk anggota keluarga sekaligus menyesuaikan batas anggaran Rp25.000–Rp40.000.',
        'Selalu memilih porsi termurah tanpa memperhatikan kelengkapan lauk.',
        'Selalu membeli sebanyak mungkin tanpa menghitung sisa saldo.'
      ],
      correctQualityIndex: 0,
      educationalFeedback:
        'Bagus! Selisihnya Rp3.000 per porsi. Memilih porsi hemat memberi ruang untuk menambah minuman, sedangkan porsi lengkap memberi lauk lebih beragam.'
    }
  },
  {
    id: 'grosir-distribusi',
    order: 4,
    name: 'Grosir dan Distribusi',
    zoneLabel: 'Zona 5 — Utara',
    merchantRoleId: 'petugas-distribusi',
    merchantName: 'Petugas Grosir & Distribusi',
    npcMissionPrompt:
      'Penuhi kebutuhan bahan pokok rumah tangga. Pilih barang yang paling diperlukan dan perhatikan jumlahnya.',
    requirementSummary: 'Min. 3 jenis kebutuhan pokok berbeda • Rp45.000–Rp60.000',
    requirementBullets: [
      'Pilih minimal 3 jenis kebutuhan rumah tangga berbeda.',
      'Tentukan sendiri jenis barang dan jumlahnya.',
      'Bandingkan harga berdasarkan satuan kemasan.',
      'Total belanja lokasi antara Rp45.000 sampai Rp60.000.'
    ],
    minBudget: 45_000,
    maxBudget: 60_000,
    comparison: {
      locationId: 'grosir-distribusi',
      title: 'Bandingkan Kemasan Beras 1 kg vs 2 kg',
      itemAId: 'beras_1kg',
      itemBId: 'beras_2kg',
      comparisonContext:
        'Beras Lokal 1 kg seharga Rp16.000 (untuk 2 kg = Rp32.000), sedangkan Beras Banjar kemasan 2 kg seharga Rp30.000 (Rp15.000/kg).',
      unitBasisLabel: 'per 2 kg',
      priceAOnBasis: 32_000,
      priceBOnBasis: 30_000,
      cheaperOption: 'B',
      priceDiffOnBasis: 2_000,
      qualityQuestion:
        'Kapan memilih kemasan 1 kg (Rp16.000) tetap merupakan keputusan belanja yang tepat?',
      qualityOptions: [
        'Ketika sisa anggaran perlu dibagi agar minimal 3 jenis kebutuhan pokok rumah tangga tetap terpenuhi.',
        'Karena Rp16.000 per kg lebih murah dibanding Rp30.000 untuk 2 kg.',
        'Karena kemasan lebih kecil selalu lebih hemat per kilogram.'
      ],
      correctQualityIndex: 0,
      educationalFeedback:
        'Tepat sekali! Kemasan 2 kg lebih hemat Rp2.000 per 2 kg, tetapi kemasan 1 kg membantumu mengatur variasi minimal 3 bahan pokok bila sisa anggaran terbatas.'
    }
  }
];

const CATALOG_MAP = new Map<string, PasarCatalogItem>(
  PASAR_CATALOG.map((item) => [item.id, item])
);

const LOCATION_MAP = new Map<PasarLocationId, PasarLocationSpec>(
  PASAR_LOCATIONS.map((loc) => [loc.id, loc])
);

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const absFormatted = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return safe < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    const kg = grams / 1000;
    const text = Number.isInteger(kg) ? String(kg) : kg.toFixed(2).replace(/\.?0+$/, '');
    return `${text} kg (${grams.toLocaleString('id-ID')} g)`;
  }
  return `${grams.toLocaleString('id-ID')} gram`;
}

export function getCatalogItemById(itemId: string): PasarCatalogItem | undefined {
  return CATALOG_MAP.get(itemId);
}

export function getLocationSpec(locationId: PasarLocationId): PasarLocationSpec | undefined {
  return LOCATION_MAP.get(locationId);
}

export function getLocationByMerchantRole(roleId: PasarNpcRoleId): PasarLocationSpec | null {
  for (let i = 0; i < PASAR_LOCATIONS.length; i++) {
    if (PASAR_LOCATIONS[i].merchantRoleId === roleId) {
      return PASAR_LOCATIONS[i];
    }
  }
  return null;
}

export function getCatalogItemsForLocation(locationId: PasarLocationId): PasarCatalogItem[] {
  return PASAR_CATALOG.filter((item) => item.locationId === locationId);
}

function createEmptyLocationFlags(): Record<PasarLocationId, boolean> {
  return {
    'sayur-buah': false,
    'ikan-hasil-bumi': false,
    'warung-makan': false,
    'grosir-distribusi': false
  };
}

function createEmptyLocationNumbers(): Record<PasarLocationId, number> {
  return {
    'sayur-buah': 0,
    'ikan-hasil-bumi': 0,
    'warung-makan': 0,
    'grosir-distribusi': 0
  };
}

function createEmptyComparisons(): Record<PasarLocationId, PasarComparisonProgress> {
  return {
    'sayur-buah': { solved: false, attempts: 0, firstTryCorrect: false },
    'ikan-hasil-bumi': { solved: false, attempts: 0, firstTryCorrect: false },
    'warung-makan': { solved: false, attempts: 0, firstTryCorrect: false },
    'grosir-distribusi': { solved: false, attempts: 0, firstTryCorrect: false }
  };
}

function createEmptyNumeracyStats(): Record<PasarLocationId, PasarNumeracyLocationStat> {
  return {
    'sayur-buah': { completed: false, attempts: 0, firstTryCorrect: false },
    'ikan-hasil-bumi': { completed: false, attempts: 0, firstTryCorrect: false },
    'warung-makan': { completed: false, attempts: 0, firstTryCorrect: false },
    'grosir-distribusi': { completed: false, attempts: 0, firstTryCorrect: false }
  };
}

function createFreshEconomyState(storageBacked: boolean): PasarEconomyState {
  return {
    profileCreated: true,
    initialBalance: PASAR_INITIAL_BALANCE,
    balance: PASAR_INITIAL_BALANCE,
    totalSpent: 0,
    missionStatus: 'NOT_STARTED',
    completedLocations: createEmptyLocationFlags(),
    locationSpent: createEmptyLocationNumbers(),
    comparisons: createEmptyComparisons(),
    numeracyStats: createEmptyNumeracyStats(),
    inventory: {},
    transactions: [],
    evaluation: null,
    trading: createFreshTradingState(false),
    distribution: createFreshDistributionState(false),
    cleanup: createFreshCleanupState(false),
    finalEval: createFreshFinalEvaluationState(),
    storageBacked
  };
}

/**
 * Menghitung harga modal per satuan (rata-rata tertimbang) secara deterministik
 * HANYA dari catatan riwayat transaksi pembelian aktual Paket 2.
 * Mengembalikan null bila tidak ditemukan catatan pembelian yang valid (TIDAK PERNAH mengarang harga modal).
 */
export function computeVerifiedUnitCostFromTransactions(
  transactions: readonly PasarTransactionRecord[],
  itemId: string
): number | null {
  let totalCost = 0;
  let totalQty = 0;

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    for (let j = 0; j < tx.items.length; j++) {
      const it = tx.items[j];
      if (it.itemId === itemId && it.qty > 0 && it.unitPrice > 0) {
        const lineSubtotal =
          typeof it.subtotal === 'number' && it.subtotal > 0 ? it.subtotal : it.unitPrice * it.qty;
        totalCost += lineSubtotal;
        totalQty += it.qty;
      }
    }
  }

  if (totalQty <= 0 || totalCost <= 0) return null;
  return Math.round(totalCost / totalQty);
}

function canUseLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__mq05d_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validasi kebutuhan kategori, berat, rentang anggaran lokasi, serta kelayakan anggaran tersisa.
 */
export function evaluateLocationCartRequirements(
  locationId: PasarLocationId,
  lines: PasarCartLine[],
  currentBalance: number,
  completedLocations: Record<PasarLocationId, boolean>
): PasarLocationValidation {
  const loc = LOCATION_MAP.get(locationId);
  if (!loc) {
    return {
      isValid: false,
      reasons: ['Lokasi belanja tidak valid.'],
      budgetWarning: null,
      requirementChecks: [],
      withinLocationRange: false,
      meetsFutureBudgetFeasibility: false,
      distinctVegetableCount: 0,
      distinctFruitCount: 0,
      totalFishGrams: 0,
      distinctFishCount: 0,
      distinctFoodCount: 0,
      distinctGroceryCount: 0
    };
  }

  let totalPrice = 0;
  const vegIds = new Set<string>();
  const fruitIds = new Set<string>();
  const fishIds = new Set<string>();
  const foodIds = new Set<string>();
  const groceryIds = new Set<string>();
  let totalFishGrams = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.qty <= 0) continue;
    totalPrice += line.subtotal;
    const item = line.item;
    if (item.subCategory === 'sayuran') vegIds.add(item.id);
    if (item.subCategory === 'buah') fruitIds.add(item.id);
    if (item.subCategory === 'ikan') {
      fishIds.add(item.id);
      totalFishGrams += (item.weightGrams ?? 0) * line.qty;
    }
    if (item.subCategory === 'makanan') foodIds.add(item.id);
    if (item.subCategory === 'kebutuhan-pokok') groceryIds.add(item.id);
  }

  const reasons: string[] = [];
  const requirementChecks: PasarRequirementCheck[] = [];

  if (locationId === 'sayur-buah') {
    const vegOk = vegIds.size >= 2;
    const fruitOk = fruitIds.size >= 1;
    requirementChecks.push({
      label: 'Minimal 2 jenis sayuran berbeda',
      met: vegOk,
      detail: `${vegIds.size} / 2 jenis`
    });
    requirementChecks.push({
      label: 'Minimal 1 jenis buah segar',
      met: fruitOk,
      detail: `${fruitIds.size} / 1 jenis`
    });
    if (!vegOk) {
      reasons.push(
        vegIds.size === 0
          ? 'Kebutuhan sayuran belum terpenuhi. Silakan pilih minimal dua jenis sayuran berbeda.'
          : 'Baru ada satu jenis sayuran. Silakan pilih minimal satu jenis sayuran lagi agar variasi cukup.'
      );
    }
    if (!fruitOk) {
      reasons.push('Kebutuhan buah belum terpenuhi. Silakan pilih minimal satu jenis buah.');
    }
  } else if (locationId === 'ikan-hasil-bumi') {
    const weightOk = totalFishGrams >= 1000;
    requirementChecks.push({
      label: 'Total berat ikan minimal 1 kg',
      met: weightOk,
      detail: `${formatWeight(totalFishGrams)} / 1 kg`
    });
    if (!weightOk) {
      reasons.push(
        `Jumlah ikan belum mencukupi kebutuhan minimal 1 kg (saat ini ${formatWeight(totalFishGrams)}).`
      );
    }
  } else if (locationId === 'warung-makan') {
    const foodOk = foodIds.size >= 2;
    requirementChecks.push({
      label: 'Minimal 2 jenis makanan berbeda',
      met: foodOk,
      detail: `${foodIds.size} / 2 jenis`
    });
    if (!foodOk) {
      reasons.push('Pilih minimal dua jenis makanan berbeda (minuman bersifat tambahan opsional).');
    }
  } else if (locationId === 'grosir-distribusi') {
    const groceryOk = groceryIds.size >= 3;
    requirementChecks.push({
      label: 'Minimal 3 jenis kebutuhan rumah tangga berbeda',
      met: groceryOk,
      detail: `${groceryIds.size} / 3 jenis`
    });
    if (!groceryOk) {
      const missing = 3 - groceryIds.size;
      reasons.push(
        missing === 1
          ? 'Masih diperlukan satu jenis kebutuhan rumah tangga lainnya.'
          : `Masih diperlukan ${missing} jenis kebutuhan rumah tangga berbeda lagi.`
      );
    }
  }

  // Rentang anggaran lokasi
  const withinLocationRange = totalPrice >= loc.minBudget && totalPrice <= loc.maxBudget;
  requirementChecks.push({
    label: `Rentang anggaran ${formatRupiah(loc.minBudget)} – ${formatRupiah(loc.maxBudget)}`,
    met: withinLocationRange,
    detail: formatRupiah(totalPrice)
  });

  if (totalPrice > 0 && totalPrice < loc.minBudget) {
    reasons.push(
      `Total belanja lokasi (${formatRupiah(totalPrice)}) masih di bawah batas minimal ${formatRupiah(loc.minBudget)}.`
    );
  } else if (totalPrice > loc.maxBudget) {
    reasons.push(
      `Total belanja lokasi (${formatRupiah(totalPrice)}) melebihi batas maksimal ${formatRupiah(loc.maxBudget)}.`
    );
  }

  // Periksa saldo & kelayakan untuk lokasi tersisa agar total akhir tepat Rp200.000 (sisa Rp0)
  const otherUncompleted = PASAR_LOCATIONS.filter(
    (other) => other.id !== locationId && !completedLocations[other.id]
  );
  const minForOthers = otherUncompleted.reduce((sum, other) => sum + other.minBudget, 0);
  const maxForOthers = otherUncompleted.reduce((sum, other) => sum + other.maxBudget, 0);
  const remainingAfter = currentBalance - totalPrice;

  let budgetWarning: string | null = null;
  let meetsFutureBudgetFeasibility = true;

  if (totalPrice > currentBalance) {
    meetsFutureBudgetFeasibility = false;
    budgetWarning = `Total belanja (${formatRupiah(totalPrice)}) melebihi sisa saldo dompetmu (${formatRupiah(currentBalance)}). Kurangi barang agar tidak melebihi modal.`;
  } else if (totalPrice > 0) {
    if (otherUncompleted.length === 0) {
      // Ini lokasi terakhir — seluruh sisa anggaran harus habis tepat Rp0!
      if (remainingAfter > 0) {
        meetsFutureBudgetFeasibility = false;
        budgetWarning = `Masih tersisa anggaran ${formatRupiah(remainingAfter)}. Karena ini lokasi terakhir, sesuaikan pilihan atau jumlah barang agar sisa saldo tepat Rp0.`;
      }
      requirementChecks.push({
        label: 'Habiskan sisa anggaran tepat Rp0 (lokasi terakhir)',
        met: remainingAfter === 0,
        detail: `Sisa: ${formatRupiah(remainingAfter)}`
      });
    } else if (remainingAfter < minForOthers) {
      meetsFutureBudgetFeasibility = false;
      budgetWarning = `Peringatan anggaran: Sisa saldo (${formatRupiah(remainingAfter)}) tidak akan cukup untuk kebutuhan minimal ${otherUncompleted.length} lokasi tersisa (${formatRupiah(minForOthers)}). Kurangi belanjaan di lokasi ini.`;
    } else if (remainingAfter > maxForOthers) {
      meetsFutureBudgetFeasibility = false;
      budgetWarning = `Peringatan anggaran: Sisa saldo (${formatRupiah(remainingAfter)}) terlalu besar untuk dihabiskan pada ${otherUncompleted.length} lokasi tersisa (maksimal gabungan ${formatRupiah(maxForOthers)}). Tambah kebutuhan relevan di lokasi ini agar total akhir bisa tepat Rp200.000.`;
    }
  }

  if (budgetWarning) {
    reasons.push(budgetWarning);
  }

  const isValid =
    lines.length > 0 &&
    totalPrice > 0 &&
    totalPrice <= currentBalance &&
    withinLocationRange &&
    meetsFutureBudgetFeasibility &&
    reasons.length === 0;

  return {
    isValid,
    reasons,
    budgetWarning,
    requirementChecks,
    withinLocationRange,
    meetsFutureBudgetFeasibility,
    distinctVegetableCount: vegIds.size,
    distinctFruitCount: fruitIds.size,
    totalFishGrams,
    distinctFishCount: fishIds.size,
    distinctFoodCount: foodIds.size,
    distinctGroceryCount: groceryIds.size
  };
}

/**
 * Memeriksa apakah catatan transaksi sebuah lokasi benar-benar memenuhi syarat kebutuhan kategori/berat & rentang.
 */
function doesTransactionMeetLocationRequirements(tx: PasarTransactionRecord): boolean {
  if (tx.requirementsMet === true) return true;
  const loc = LOCATION_MAP.get(tx.locationId);
  if (!loc) return false;
  if (tx.totalPaid < loc.minBudget || tx.totalPaid > loc.maxBudget) return false;

  const vegIds = new Set<string>();
  const fruitIds = new Set<string>();
  const foodIds = new Set<string>();
  const groceryIds = new Set<string>();
  let fishGrams = 0;

  for (let i = 0; i < tx.items.length; i++) {
    const it = tx.items[i];
    const cat = CATALOG_MAP.get(it.itemId);
    const sub = it.subCategory ?? cat?.subCategory;
    if (sub === 'sayuran') vegIds.add(it.itemId);
    if (sub === 'buah') fruitIds.add(it.itemId);
    if (sub === 'ikan') fishGrams += (it.weightGrams ?? cat?.weightGrams ?? 0) * it.qty;
    if (sub === 'makanan') foodIds.add(it.itemId);
    if (sub === 'kebutuhan-pokok') groceryIds.add(it.itemId);
  }

  if (tx.locationId === 'sayur-buah') return vegIds.size >= 2 && fruitIds.size >= 1;
  if (tx.locationId === 'ikan-hasil-bumi') return fishGrams >= 1000;
  if (tx.locationId === 'warung-makan') return foodIds.size >= 2;
  if (tx.locationId === 'grosir-distribusi') return groceryIds.size >= 3;
  return false;
}

export function isMissionFulfilled(state: PasarEconomyState): boolean {
  const allLocationsDone = PASAR_LOCATIONS.every((loc) => state.completedLocations[loc.id] === true);
  if (!allLocationsDone) return false;

  // Misi TIDAK selesai hanya karena saldo nol: keempat lokasi wajib punya transaksi yang memenuhi syarat!
  for (let i = 0; i < PASAR_LOCATIONS.length; i++) {
    const loc = PASAR_LOCATIONS[i];
    const locTx = state.transactions.find((t) => t.locationId === loc.id);
    if (!locTx || !doesTransactionMeetLocationRequirements(locTx)) {
      return false;
    }
  }

  const tradingRevenue = state.trading?.totalRevenue ?? 0;
  const expectedBalance = PASAR_INITIAL_BALANCE - state.totalSpent + tradingRevenue;

  return (
    state.totalSpent === PASAR_EXPECTED_TOTAL_BUDGET &&
    state.balance === expectedBalance
  );
}

export function computeSmartMissionEvaluation(state: PasarEconomyState): PasarSmartEvaluation {
  // 1. Memenuhi kebutuhan setiap lokasi (20 poin)
  let validLocCount = 0;
  for (let i = 0; i < PASAR_LOCATIONS.length; i++) {
    const loc = PASAR_LOCATIONS[i];
    const tx = state.transactions.find((t) => t.locationId === loc.id);
    if (state.completedLocations[loc.id] && tx && doesTransactionMeetLocationRequirements(tx)) {
      validLocCount += 1;
    }
  }
  const reqScore = Math.round((validLocCount / 4) * 20);

  // 2. Variasi produk yang sesuai (15 poin)
  const ownedDistinctIds = new Set<string>();
  Object.entries(state.inventory).forEach(([id, q]) => {
    if (q > 0) ownedDistinctIds.add(id);
  });
  Object.entries(state.trading?.kioskStock ?? {}).forEach(([id, entry]) => {
    if (entry && entry.qty > 0) ownedDistinctIds.add(id);
  });
  (state.trading?.salesHistory ?? []).forEach((s) => ownedDistinctIds.add(s.itemId));
  const ownedDistinctCount = ownedDistinctIds.size;
  // Minimal teoritis di 4 lokasi = 3 (sayur+buah) + 1 (ikan) + 2 (warung) + 3 (grosir) = 9 jenis
  const varietyScore =
    validLocCount === 4
      ? ownedDistinctCount >= 11
        ? 15
        : ownedDistinctCount >= 9
          ? 13
          : 10
      : Math.min(12, ownedDistinctCount);

  // 3. Membandingkan harga dengan tepat (15 poin)
  const compSolved = PASAR_LOCATIONS.filter((l) => state.comparisons[l.id]?.solved).length;
  const compFirstTry = PASAR_LOCATIONS.filter((l) => state.comparisons[l.id]?.firstTryCorrect).length;
  const compScore = Math.min(15, Math.round((compSolved / 4) * 12) + Math.min(3, compFirstTry));

  // 4. Mengelola anggaran tanpa melebihi modal & dalam rentang (15 poin)
  const inRangeCount = PASAR_LOCATIONS.filter((loc) => {
    const spent = state.locationSpent[loc.id] ?? 0;
    return spent >= loc.minBudget && spent <= loc.maxBudget;
  }).length;
  const budgetDisciplineOk = state.totalSpent <= PASAR_INITIAL_BALANCE && state.balance >= 0;
  const budgetScore = budgetDisciplineOk ? Math.round((inRangeCount / 4) * 15) : 0;

  // 5. Menyelesaikan perhitungan numerasi dengan benar (15 poin)
  const numDone = PASAR_LOCATIONS.filter((l) => state.numeracyStats[l.id]?.completed).length;
  const numFirstTry = PASAR_LOCATIONS.filter((l) => state.numeracyStats[l.id]?.firstTryCorrect).length;
  const numeracyScore = Math.min(15, Math.round((numDone / 4) * 11) + numFirstTry);

  // 6. Menggunakan seluruh Rp200.000 secara tepat (20 poin — hanya penuh bila syarat kebutuhan juga lengkap!)
  const expectedBalance =
    PASAR_INITIAL_BALANCE - state.totalSpent + (state.trading?.totalRevenue ?? 0);
  const exactBudgetAndNeeds =
    validLocCount === 4 &&
    state.totalSpent === PASAR_EXPECTED_TOTAL_BUDGET &&
    state.balance === expectedBalance;
  const exactScore = exactBudgetAndNeeds ? 20 : 0;

  const breakdown: PasarEvaluationCriterion[] = [
    {
      id: 'needs',
      label: 'Pemenuhan Kebutuhan 4 Lokasi',
      score: reqScore,
      maxScore: 20,
      passed: validLocCount === 4,
      note: `${validLocCount}/4 lokasi memenuhi syarat kategori & berat.`
    },
    {
      id: 'variety',
      label: 'Variasi Pilihan Produk',
      score: varietyScore,
      maxScore: 15,
      passed: ownedDistinctCount >= 9 && validLocCount === 4,
      note: `${ownedDistinctCount} jenis produk berbeda berhasil dipilih sendiri.`
    },
    {
      id: 'comparison',
      label: 'Perbandingan Harga & Kualitas',
      score: compScore,
      maxScore: 15,
      passed: compSolved >= 2,
      note: `${compSolved}/4 tantangan perbandingan harga diselesaikan (${compFirstTry} tepat percobaan pertama).`
    },
    {
      id: 'budget-control',
      label: 'Pengelolaan Rentang Anggaran',
      score: budgetScore,
      maxScore: 15,
      passed: inRangeCount === 4 && budgetDisciplineOk,
      note: `${inRangeCount}/4 lokasi berada di dalam rentang anggaran tanpa melebihi modal.`
    },
    {
      id: 'numeracy',
      label: 'Ketepatan Perhitungan Numerasi',
      score: numeracyScore,
      maxScore: 15,
      passed: numDone === 4,
      note: `${numDone}/4 tantangan hitung diselesaikan (${numFirstTry} tepat sekali coba).`
    },
    {
      id: 'exact-200k',
      label: 'Ketepatan Anggaran Rp200.000',
      score: exactScore,
      maxScore: 20,
      passed: exactBudgetAndNeeds,
      note: exactBudgetAndNeeds
        ? 'Seluruh Rp200.000 terpakai tepat (sisa Rp0) dengan semua kebutuhan terpenuhi.'
        : 'Memerlukan seluruh kebutuhan 4 lokasi terpenuhi dan saldo akhir tepat Rp0.'
    }
  ];

  const totalScore = breakdown.reduce((acc, c) => acc + c.score, 0);
  let predicate = 'Pembeli Berkembang';
  if (totalScore >= 92) {
    predicate = 'Perencana Belanja Cerdas Teladan';
  } else if (totalScore >= 80) {
    predicate = 'Pengelola Anggaran Banua Andal';
  } else if (totalScore >= 65) {
    predicate = 'Pembeli Cermat Pasar Murakata';
  }

  return {
    totalScore,
    maxScore: 100,
    predicate,
    completedAtIso: new Date().toISOString(),
    breakdown
  };
}

function sanitizeLoadedState(raw: unknown, storageBacked: boolean): PasarEconomyState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.profileCreated !== true) return null;

  const initialBalance = PASAR_INITIAL_BALANCE;

  const rawCompleted =
    obj.completedLocations && typeof obj.completedLocations === 'object'
      ? (obj.completedLocations as Record<string, unknown>)
      : {};

  const completedLocations: Record<PasarLocationId, boolean> = {
    'sayur-buah': rawCompleted['sayur-buah'] === true,
    'ikan-hasil-bumi': rawCompleted['ikan-hasil-bumi'] === true,
    'warung-makan': rawCompleted['warung-makan'] === true,
    'grosir-distribusi': rawCompleted['grosir-distribusi'] === true
  };

  // Pertahankan inventaris lama maupun baru tanpa mereset atau memotong kuantitas
  const inventory: Record<string, number> = {};
  if (obj.inventory && typeof obj.inventory === 'object') {
    const rawInv = obj.inventory as Record<string, unknown>;
    Object.keys(rawInv).forEach((itemId) => {
      const qty = rawInv[itemId];
      if (typeof qty === 'number' && Number.isInteger(qty) && qty > 0) {
        inventory[itemId] = qty;
      }
    });
  }

  // Pertahankan riwayat transaksi lama secara utuh (harga & item lama tidak diubah)
  const transactions: PasarTransactionRecord[] = [];
  const locationSpent = createEmptyLocationNumbers();
  if (Array.isArray(obj.transactions)) {
    obj.transactions.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const t = entry as Record<string, unknown>;
      const locId = t.locationId as PasarLocationId;
      const loc = LOCATION_MAP.get(locId);
      if (!loc || typeof t.id !== 'string' || typeof t.totalPaid !== 'number') return;
      const items: PasarTransactionItem[] = [];
      if (Array.isArray(t.items)) {
        t.items.forEach((it) => {
          if (!it || typeof it !== 'object') return;
          const ti = it as Record<string, unknown>;
          if (typeof ti.itemId === 'string' && typeof ti.qty === 'number') {
            const cat = CATALOG_MAP.get(ti.itemId);
            const qty = Math.max(1, Math.round(ti.qty));
            const unitPrice =
              typeof ti.unitPrice === 'number' && Number.isFinite(ti.unitPrice)
                ? Math.round(ti.unitPrice)
                : cat?.price ?? 0;
            const subtotal =
              typeof ti.subtotal === 'number' && Number.isFinite(ti.subtotal)
                ? Math.round(ti.subtotal)
                : unitPrice * qty;
            items.push({
              itemId: ti.itemId,
              name: typeof ti.name === 'string' ? ti.name : cat?.name ?? ti.itemId,
              unit: typeof ti.unit === 'string' ? ti.unit : cat?.unit ?? '1 pcs',
              unitPrice,
              qty,
              subtotal,
              subCategory: (ti.subCategory as PasarItemSubCategory | undefined) ?? cat?.subCategory,
              weightGrams:
                typeof ti.weightGrams === 'number' ? ti.weightGrams : cat?.weightGrams
            });
          }
        });
      }
      const totalPaid = Math.max(0, Math.round(t.totalPaid));
      locationSpent[locId] = (locationSpent[locId] ?? 0) + totalPaid;
      transactions.push({
        id: t.id,
        locationId: locId,
        locationName: typeof t.locationName === 'string' ? t.locationName : loc.name,
        stageNumber: typeof t.stageNumber === 'number' ? t.stageNumber : transactions.length + 1,
        items,
        totalPaid,
        balanceBefore:
          typeof t.balanceBefore === 'number' ? Math.max(0, Math.round(t.balanceBefore)) : 0,
        balanceAfter:
          typeof t.balanceAfter === 'number' ? Math.max(0, Math.round(t.balanceAfter)) : 0,
        timestampIso: typeof t.timestampIso === 'string' ? t.timestampIso : new Date().toISOString(),
        requirementsMet: t.requirementsMet === true ? true : undefined
      });
    });
  }

  const comparisons = createEmptyComparisons();
  if (obj.comparisons && typeof obj.comparisons === 'object') {
    const rawComp = obj.comparisons as Record<string, unknown>;
    PASAR_LOCATIONS.forEach((loc) => {
      const c = rawComp[loc.id];
      if (c && typeof c === 'object') {
        const co = c as Record<string, unknown>;
        comparisons[loc.id] = {
          solved: co.solved === true,
          attempts: typeof co.attempts === 'number' ? Math.max(0, Math.round(co.attempts)) : 0,
          firstTryCorrect: co.firstTryCorrect === true
        };
      }
    });
  }

  const numeracyStats = createEmptyNumeracyStats();
  if (obj.numeracyStats && typeof obj.numeracyStats === 'object') {
    const rawNum = obj.numeracyStats as Record<string, unknown>;
    PASAR_LOCATIONS.forEach((loc) => {
      const n = rawNum[loc.id];
      if (n && typeof n === 'object') {
        const no = n as Record<string, unknown>;
        numeracyStats[loc.id] = {
          completed: no.completed === true,
          attempts: typeof no.attempts === 'number' ? Math.max(0, Math.round(no.attempts)) : 0,
          firstTryCorrect: no.firstTryCorrect === true
        };
      }
    });
  }

  let missionStatus: PasarMissionStatus = 'NOT_STARTED';
  if (obj.missionStatus === 'ACTIVE' || obj.missionStatus === 'COMPLETED') {
    missionStatus = obj.missionStatus;
  }

  let evaluation: PasarSmartEvaluation | null = null;
  if (obj.evaluation && typeof obj.evaluation === 'object') {
    const ev = obj.evaluation as PasarSmartEvaluation;
    if (typeof ev.totalScore === 'number' && Array.isArray(ev.breakdown)) {
      evaluation = ev;
    }
  }

  // Sanitasi state Paket 3 — Trading (BUILD 0.5F)
  const trading: PasarTradingState = createFreshTradingState(missionStatus === 'COMPLETED');
  if (obj.trading && typeof obj.trading === 'object') {
    const tr = obj.trading as Record<string, unknown>;
    if (
      tr.missionStatus === 'LOCKED' ||
      tr.missionStatus === 'AVAILABLE' ||
      tr.missionStatus === 'ACTIVE' ||
      tr.missionStatus === 'COMPLETED'
    ) {
      trading.missionStatus = tr.missionStatus;
    }

    if (tr.kioskStock && typeof tr.kioskStock === 'object') {
      const rawStock = tr.kioskStock as Record<string, unknown>;
      Object.keys(rawStock).forEach((itemId) => {
        const entry = rawStock[itemId];
        if (!entry || typeof entry !== 'object') return;
        const e = entry as Record<string, unknown>;
        const qty = typeof e.qty === 'number' && Number.isInteger(e.qty) ? e.qty : 0;
        if (qty <= 0) return;
        const verifiedCost = computeVerifiedUnitCostFromTransactions(transactions, itemId);
        const unitCost =
          verifiedCost ??
          (typeof e.unitCost === 'number' && Number.isFinite(e.unitCost) && e.unitCost > 0
            ? Math.round(e.unitCost)
            : 0);
        if (unitCost <= 0) return;
        const tier: PriceTierId =
          e.priceTier === 'promo' || e.priceTier === 'standar' || e.priceTier === 'premium'
            ? e.priceTier
            : 'standar';
        const tierSpec = PRICE_TIERS.find((t) => t.id === tier) ?? PRICE_TIERS[1];
        const sellingPrice = computeRoundedSellingPrice(unitCost, tierSpec.markupPercent);
        trading.kioskStock[itemId] = {
          itemId,
          qty,
          unitCost,
          priceTier: tier,
          sellingPrice
        };
      });
    }

    if (tr.servedBuyers && typeof tr.servedBuyers === 'object') {
      const rawServed = tr.servedBuyers as Record<string, unknown>;
      TRADING_BUYERS.forEach((b) => {
        trading.servedBuyers[b.id] = rawServed[b.id] === true;
      });
    }

    if (Array.isArray(tr.salesHistory)) {
      tr.salesHistory.forEach((rec) => {
        if (!rec || typeof rec !== 'object') return;
        const s = rec as Record<string, unknown>;
        if (
          typeof s.id !== 'string' ||
          typeof s.buyerId !== 'string' ||
          typeof s.itemId !== 'string' ||
          typeof s.qty !== 'number' ||
          s.qty <= 0 ||
          typeof s.unitCost !== 'number' ||
          typeof s.unitSellPrice !== 'number'
        ) {
          return;
        }
        const qty = Math.round(s.qty);
        const unitCost = Math.max(0, Math.round(s.unitCost));
        const unitSellPrice = Math.max(unitCost, Math.round(s.unitSellPrice));
        const revenue = unitSellPrice * qty;
        const cogs = unitCost * qty;
        const grossProfit = revenue - cogs;
        const priceTier: PriceTierId =
          s.priceTier === 'promo' || s.priceTier === 'standar' || s.priceTier === 'premium'
            ? s.priceTier
            : 'standar';
        const buyer = getBuyerById(s.buyerId as TradingBuyerId);
        const cat = CATALOG_MAP.get(s.itemId);
        trading.salesHistory.push({
          id: s.id,
          buyerId: s.buyerId as TradingBuyerId,
          buyerName: typeof s.buyerName === 'string' ? s.buyerName : buyer?.name ?? s.buyerId,
          buyerBehavior: buyer?.behavior ?? 'umum',
          itemId: s.itemId,
          itemName: typeof s.itemName === 'string' ? s.itemName : cat?.name ?? s.itemId,
          unit: typeof s.unit === 'string' ? s.unit : cat?.unit ?? '1 pcs',
          categoryLabel:
            typeof s.categoryLabel === 'string' ? s.categoryLabel : buyer?.categoryLabel ?? 'Pasar',
          qty,
          unitCost,
          unitSellPrice,
          priceTier,
          revenue,
          cogs,
          grossProfit,
          balanceBefore:
            typeof s.balanceBefore === 'number' ? Math.max(0, Math.round(s.balanceBefore)) : 0,
          balanceAfter:
            typeof s.balanceAfter === 'number' ? Math.max(0, Math.round(s.balanceAfter)) : 0,
          timestampIso: typeof s.timestampIso === 'string' ? s.timestampIso : new Date().toISOString()
        });
        trading.totalRevenue += revenue;
        trading.totalCogs += cogs;
        trading.totalGrossProfit += grossProfit;
        trading.totalUnitsSold += qty;
      });
    }

    trading.reflectionAnswered = tr.reflectionAnswered === true;
    trading.reflectionChoiceIndex =
      typeof tr.reflectionChoiceIndex === 'number' && Number.isInteger(tr.reflectionChoiceIndex)
        ? tr.reflectionChoiceIndex
        : null;
  }

  const servedCount = TRADING_BUYERS.filter((b) => trading.servedBuyers[b.id]).length;
  if (servedCount === TRADING_BUYERS.length) {
    trading.missionStatus = 'COMPLETED';
  }

  // Sanitasi state Paket 3 — Distribution (BUILD 0.5G)
  const distribution: PasarDistributionState = createFreshDistributionState(
    trading.missionStatus === 'COMPLETED'
  );
  if (obj.distribution && typeof obj.distribution === 'object') {
    const dist = obj.distribution as Record<string, unknown>;
    if (
      dist.missionStatus === 'LOCKED' ||
      dist.missionStatus === 'AVAILABLE' ||
      dist.missionStatus === 'ACTIVE' ||
      dist.missionStatus === 'COMPLETED'
    ) {
      distribution.missionStatus = dist.missionStatus;
    }

    if (dist.deliveredPackages && typeof dist.deliveredPackages === 'object') {
      const rawDel = dist.deliveredPackages as Record<string, unknown>;
      DISTRIBUTION_PACKAGES.forEach((p) => {
        distribution.deliveredPackages[p.id] = rawDel[p.id] === true;
      });
    }

    if (
      typeof dist.carryingPackageId === 'string' &&
      getDistributionPackageById(dist.carryingPackageId as DistributionPackageId) &&
      !distribution.deliveredPackages[dist.carryingPackageId as DistributionPackageId]
    ) {
      distribution.carryingPackageId = dist.carryingPackageId as DistributionPackageId;
    }

    if (Array.isArray(dist.deliveryRecords)) {
      dist.deliveryRecords.forEach((r) => {
        if (!r || typeof r !== 'object') return;
        const rec = r as Record<string, unknown>;
        const pkg =
          typeof rec.packageId === 'string'
            ? getDistributionPackageById(rec.packageId as DistributionPackageId)
            : undefined;
        if (!pkg) return;
        distribution.deliveryRecords.push({
          packageId: pkg.id,
          packageName: typeof rec.packageName === 'string' ? rec.packageName : pkg.name,
          targetZoneId: pkg.targetZoneId,
          targetZoneName:
            typeof rec.targetZoneName === 'string' ? rec.targetZoneName : pkg.targetZoneName,
          deliveredAtIso:
            typeof rec.deliveredAtIso === 'string' ? rec.deliveredAtIso : new Date().toISOString()
        });
      });
    }

    distribution.reflectionAnswered = dist.reflectionAnswered === true;
    distribution.reflectionChoiceIndex =
      typeof dist.reflectionChoiceIndex === 'number' && Number.isInteger(dist.reflectionChoiceIndex)
        ? dist.reflectionChoiceIndex
        : null;
  }

  const deliveredCount = DISTRIBUTION_PACKAGES.filter((p) => distribution.deliveredPackages[p.id]).length;
  if (deliveredCount === DISTRIBUTION_PACKAGES.length) {
    distribution.missionStatus = 'COMPLETED';
    distribution.carryingPackageId = null;
  } else if (trading.missionStatus === 'COMPLETED' && distribution.missionStatus === 'LOCKED') {
    distribution.missionStatus = 'AVAILABLE';
  }

  // Sanitasi state Paket 4 — Cleanup / Pasar Bersih (BUILD 0.5H)
  const cleanup: PasarCleanupState = createFreshCleanupState(
    distribution.missionStatus === 'COMPLETED'
  );
  if (obj.cleanup && typeof obj.cleanup === 'object') {
    const cl = obj.cleanup as Record<string, unknown>;
    if (
      cl.missionStatus === 'LOCKED' ||
      cl.missionStatus === 'AVAILABLE' ||
      cl.missionStatus === 'ACTIVE' ||
      cl.missionStatus === 'COMPLETED'
    ) {
      cleanup.missionStatus = cl.missionStatus;
    }
    if (cl.collectedTrash && typeof cl.collectedTrash === 'object') {
      const rawCol = cl.collectedTrash as Record<string, unknown>;
      PASAR_TRASH_ITEMS.forEach((item) => {
        cleanup.collectedTrash[item.id] = rawCol[item.id] === true;
      });
    }
    if (cl.sortedTrash && typeof cl.sortedTrash === 'object') {
      const rawSort = cl.sortedTrash as Record<string, unknown>;
      PASAR_TRASH_ITEMS.forEach((item) => {
        // Hanya sah terpilah jika benar-benar sudah terkumpul
        cleanup.sortedTrash[item.id] =
          cleanup.collectedTrash[item.id] && rawSort[item.id] === true;
      });
    }
    cleanup.sortingWrongAttempts =
      typeof cl.sortingWrongAttempts === 'number' && Number.isFinite(cl.sortingWrongAttempts)
        ? Math.max(0, Math.round(cl.sortingWrongAttempts))
        : 0;
    cleanup.challengeSolved =
      countSortedTrash(cleanup) === PASAR_TRASH_ITEMS.length && cl.challengeSolved === true;
    cleanup.challengeChoiceIndex =
      typeof cl.challengeChoiceIndex === 'number' && Number.isInteger(cl.challengeChoiceIndex)
        ? cl.challengeChoiceIndex
        : null;
    cleanup.challengeAttempts =
      typeof cl.challengeAttempts === 'number' && Number.isFinite(cl.challengeAttempts)
        ? Math.max(0, Math.round(cl.challengeAttempts))
        : 0;
    cleanup.completedAtIso = typeof cl.completedAtIso === 'string' ? cl.completedAtIso : null;
  }

  if (isCleanupFullyComplete(cleanup)) {
    cleanup.missionStatus = 'COMPLETED';
  } else if (distribution.missionStatus === 'COMPLETED' && cleanup.missionStatus === 'LOCKED') {
    cleanup.missionStatus = 'AVAILABLE';
  }

  // Sanitasi state Paket 4 — Evaluasi Pemahaman Ekonomi & Refleksi (BUILD 0.5I)
  const finalEval: PasarFinalEvaluationState = createFreshFinalEvaluationState();
  if (obj.finalEval && typeof obj.finalEval === 'object') {
    const fe = obj.finalEval as Record<string, unknown>;
    if (fe.economyQuestions && typeof fe.economyQuestions === 'object') {
      const rawQ = fe.economyQuestions as Record<string, unknown>;
      ECONOMY_UNDERSTANDING_QUESTIONS.forEach((q) => {
        const entry = rawQ[q.id];
        if (!entry || typeof entry !== 'object') return;
        const e = entry as Record<string, unknown>;
        finalEval.economyQuestions[q.id] = {
          solved: e.solved === true,
          choiceIndex:
            typeof e.choiceIndex === 'number' && Number.isInteger(e.choiceIndex)
              ? e.choiceIndex
              : null,
          attempts:
            typeof e.attempts === 'number' && Number.isFinite(e.attempts)
              ? Math.max(0, Math.round(e.attempts))
              : 0
        };
      });
    }
    if (Array.isArray(fe.reflections)) {
      finalEval.reflections = [
        typeof fe.reflections[0] === 'string' ? fe.reflections[0].slice(0, 320) : '',
        typeof fe.reflections[1] === 'string' ? fe.reflections[1].slice(0, 320) : '',
        typeof fe.reflections[2] === 'string' ? fe.reflections[2].slice(0, 320) : ''
      ];
    }
    finalEval.reflectionsSavedAtIso =
      typeof fe.reflectionsSavedAtIso === 'string' ? fe.reflectionsSavedAtIso : null;
    finalEval.completedAtIso = typeof fe.completedAtIso === 'string' ? fe.completedAtIso : null;
  }

  // Rekonsiliasi saldo & totalSpent (TIDAK memotong saldo > Rp200.000 hasil pendapatan jualan Paket 3!)
  const txTotalSpent = transactions.reduce((sum, t) => sum + t.totalPaid, 0);
  const rawTotalSpent =
    transactions.length > 0
      ? Math.max(0, Math.min(initialBalance, txTotalSpent))
      : typeof obj.totalSpent === 'number' && Number.isFinite(obj.totalSpent)
        ? Math.max(0, Math.min(initialBalance, Math.round(obj.totalSpent)))
        : 0;
  const expectedBalance = Math.max(0, initialBalance - rawTotalSpent + trading.totalRevenue);
  const rawBalance =
    typeof obj.balance === 'number' && Number.isFinite(obj.balance)
      ? Math.max(0, Math.round(obj.balance))
      : expectedBalance;
  const reconciledBalance = rawBalance === expectedBalance ? rawBalance : expectedBalance;

  const state: PasarEconomyState = {
    profileCreated: true,
    initialBalance,
    balance: reconciledBalance,
    totalSpent: rawTotalSpent,
    missionStatus,
    completedLocations,
    locationSpent,
    comparisons,
    numeracyStats,
    inventory,
    transactions,
    evaluation,
    trading,
    distribution,
    cleanup,
    finalEval,
    storageBacked
  };

  if (isMissionFulfilled(state)) {
    state.missionStatus = 'COMPLETED';
    if (!state.evaluation) {
      state.evaluation = computeSmartMissionEvaluation(state);
    }
    if (state.trading.missionStatus === 'LOCKED') {
      state.trading.missionStatus = 'AVAILABLE';
    }
  }

  return state;
}

export class PasarEconomyManager {
  private state: PasarEconomyState;
  private activeLocationId: PasarLocationId | null = null;
  private cartQuantities: Record<string, number> = {};
  private isProcessingPayment = false;
  private isProcessingSale = false;
  private isProcessingDelivery = false;
  private isProcessingTrash = false;
  private listeners: Array<(state: PasarEconomyState) => void> = [];

  constructor() {
    const storageOk = canUseLocalStorage();
    let loaded: PasarEconomyState | null = null;
    if (storageOk) {
      try {
        const rawText = window.localStorage.getItem(PASAR_STORAGE_KEY);
        if (rawText) {
          loaded = sanitizeLoadedState(JSON.parse(rawText), true);
        }
      } catch {
        loaded = null;
      }
    }

    if (loaded) {
      this.state = loaded;
    } else {
      // Modal awal Rp200.000 diberikan SATU KALI saat profil ekonomi baru dibuat
      this.state = createFreshEconomyState(storageOk);
      this.persist();
    }
  }

  public subscribe(listener: (state: PasarEconomyState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== listener);
    };
  }

  private emit(): void {
    const snap = this.getState();
    for (let i = 0; i < this.listeners.length; i++) {
      this.listeners[i](snap);
    }
  }

  private persist(): void {
    if (!this.state.storageBacked) return;
    try {
      window.localStorage.setItem(PASAR_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      this.state.storageBacked = false;
    }
  }

  public getState(): PasarEconomyState {
    return {
      ...this.state,
      completedLocations: { ...this.state.completedLocations },
      locationSpent: { ...this.state.locationSpent },
      comparisons: {
        'sayur-buah': { ...this.state.comparisons['sayur-buah'] },
        'ikan-hasil-bumi': { ...this.state.comparisons['ikan-hasil-bumi'] },
        'warung-makan': { ...this.state.comparisons['warung-makan'] },
        'grosir-distribusi': { ...this.state.comparisons['grosir-distribusi'] }
      },
      numeracyStats: {
        'sayur-buah': { ...this.state.numeracyStats['sayur-buah'] },
        'ikan-hasil-bumi': { ...this.state.numeracyStats['ikan-hasil-bumi'] },
        'warung-makan': { ...this.state.numeracyStats['warung-makan'] },
        'grosir-distribusi': { ...this.state.numeracyStats['grosir-distribusi'] }
      },
      inventory: { ...this.state.inventory },
      transactions: this.state.transactions.map((t) => ({
        ...t,
        items: t.items.map((it) => ({ ...it }))
      })),
      evaluation: this.state.evaluation
        ? {
            ...this.state.evaluation,
            breakdown: this.state.evaluation.breakdown.map((b) => ({ ...b }))
          }
        : null,
      trading: {
        ...this.state.trading,
        kioskStock: Object.fromEntries(
          Object.entries(this.state.trading.kioskStock).map(([k, v]) => [k, { ...v }])
        ),
        servedBuyers: { ...this.state.trading.servedBuyers },
        salesHistory: this.state.trading.salesHistory.map((s) => ({ ...s }))
      },
      distribution: {
        ...this.state.distribution,
        deliveredPackages: { ...this.state.distribution.deliveredPackages },
        deliveryRecords: this.state.distribution.deliveryRecords.map((d) => ({ ...d }))
      },
      cleanup: {
        ...this.state.cleanup,
        collectedTrash: { ...this.state.cleanup.collectedTrash },
        sortedTrash: { ...this.state.cleanup.sortedTrash }
      },
      finalEval: {
        ...this.state.finalEval,
        economyQuestions: {
          'eco-q1': { ...this.state.finalEval.economyQuestions['eco-q1'] },
          'eco-q2': { ...this.state.finalEval.economyQuestions['eco-q2'] }
        },
        reflections: [...this.state.finalEval.reflections] as [string, string, string]
      }
    };
  }

  public getBalance(): number {
    return this.state.balance;
  }

  public getCompletedLocationCount(): number {
    return PASAR_LOCATIONS.reduce(
      (acc, loc) => acc + (this.state.completedLocations[loc.id] ? 1 : 0),
      0
    );
  }

  public isLocationCompleted(locationId: PasarLocationId): boolean {
    return this.state.completedLocations[locationId] === true;
  }

  public startMission(): boolean {
    if (this.state.missionStatus === 'NOT_STARTED') {
      this.state.missionStatus = 'ACTIVE';
      this.persist();
      this.emit();
      return true;
    }
    return false;
  }

  /**
   * Membuka kios suatu lokasi. Keranjang selalu dimulai kosong saat berpindah kios —
   * TIDAK PERNAH mengisi barang secara otomatis.
   */
  public openLocationCart(locationId: PasarLocationId): void {
    if (this.activeLocationId !== locationId) {
      this.activeLocationId = locationId;
      this.cartQuantities = {};
    }
  }

  public getActiveLocationId(): PasarLocationId | null {
    return this.activeLocationId;
  }

  public clearCart(): void {
    this.cartQuantities = {};
  }

  /**
   * Pemain menambahkan barang pilihan sendiri secara manual (+1).
   */
  public addItemToCart(itemId: string): { ok: boolean; reason?: string } {
    const item = CATALOG_MAP.get(itemId);
    if (!item) return { ok: false, reason: 'Barang tidak ditemukan di katalog.' };

    if (this.state.missionStatus === 'NOT_STARTED') {
      return {
        ok: false,
        reason:
          'Temui Penjaga Pasar di Zona 1 (Gerbang Pasar) untuk memulai Misi Belanja Cerdas terlebih dahulu.'
      };
    }

    if (this.state.missionStatus === 'COMPLETED') {
      return {
        ok: false,
        reason: 'Misi Belanja Cerdas Pasar Murakata sudah selesai.'
      };
    }

    if (this.state.completedLocations[item.locationId]) {
      return {
        ok: false,
        reason: `Transaksi di ${item.locationName} sudah selesai dan lunas.`
      };
    }

    if (this.activeLocationId !== item.locationId) {
      this.activeLocationId = item.locationId;
      this.cartQuantities = {};
    }

    const currentQty = this.cartQuantities[item.id] ?? 0;
    if (currentQty >= item.maxQtyPerOrder) {
      return {
        ok: false,
        reason: `Batas maksimal pembelian ${item.name} adalah ${item.maxQtyPerOrder} satuan.`
      };
    }

    // Cegah total keranjang melebihi sisa saldo dompet aktual
    const currentTotal = this.getCartSummary(item.locationId).totalPrice;
    if (currentTotal + item.price > this.state.balance) {
      return {
        ok: false,
        reason: `Saldo tidak cukup! Sisa dompetmu ${formatRupiah(this.state.balance)}, tidak boleh melebihi modal Rp200.000.`
      };
    }

    this.cartQuantities[item.id] = currentQty + 1;
    return { ok: true };
  }

  public removeItemFromCart(itemId: string): void {
    const currentQty = this.cartQuantities[itemId] ?? 0;
    if (currentQty <= 1) {
      delete this.cartQuantities[itemId];
    } else {
      this.cartQuantities[itemId] = currentQty - 1;
    }
  }

  public getCartQty(itemId: string): number {
    return this.cartQuantities[itemId] ?? 0;
  }

  /**
   * Merekam jawaban tantangan perbandingan harga pada lokasi tertentu.
   */
  public submitPriceComparison(
    locationId: PasarLocationId,
    chosenCheaper: 'A' | 'B',
    enteredDiff: number,
    chosenQualityIndex: number
  ): { ok: boolean; feedbackTitle: string; feedbackBody: string } {
    const loc = LOCATION_MAP.get(locationId);
    if (!loc) {
      return {
        ok: false,
        feedbackTitle: 'Lokasi Tidak Ditemukan',
        feedbackBody: 'Silakan buka kios yang sesuai.'
      };
    }

    const spec = loc.comparison;
    const prev = this.state.comparisons[locationId];
    const nextAttempts = (prev?.attempts ?? 0) + 1;

    const cheaperOk = chosenCheaper === spec.cheaperOption;
    const diffOk = Math.round(enteredDiff) === spec.priceDiffOnBasis;
    const qualityOk = chosenQualityIndex === spec.correctQualityIndex;

    if (cheaperOk && diffOk && qualityOk) {
      this.state.comparisons[locationId] = {
        solved: true,
        attempts: nextAttempts,
        firstTryCorrect: prev?.solved ? prev.firstTryCorrect : nextAttempts === 1
      };
      this.persist();
      this.emit();
      return {
        ok: true,
        feedbackTitle: 'Analisis Perbandingan Harga Tepat!',
        feedbackBody: spec.educationalFeedback
      };
    }

    this.state.comparisons[locationId] = {
      solved: prev?.solved ?? false,
      attempts: nextAttempts,
      firstTryCorrect: prev?.firstTryCorrect ?? false
    };
    this.persist();
    this.emit();

    const hints: string[] = [];
    if (!cheaperOk) {
      hints.push(`Periksa kembali harga ${spec.unitBasisLabel} untuk menentukan pilihan lebih ekonomis.`);
    }
    if (!diffOk) {
      hints.push(`Hitung kembali selisih harga ${spec.unitBasisLabel} antara kedua produk.`);
    }
    if (!qualityOk) {
      hints.push('Ingat: harga termurah belum tentu selalu terbaik—pertimbangkan kualitas dan kebutuhan.');
    }

    return {
      ok: false,
      feedbackTitle: 'Belum Tepat — Coba Bandingkan Ulang!',
      feedbackBody: hints.join(' ')
    };
  }

  /**
   * Menghitung ringkasan keranjang langsung dari katalog tunggal dan saldo dompet aktual.
   */
  public getCartSummary(locationId?: PasarLocationId | null): PasarCartSummary {
    const locId = locationId ?? this.activeLocationId;
    const loc = locId ? LOCATION_MAP.get(locId) : undefined;
    const currentBalance = this.state.balance;
    const lines: PasarCartLine[] = [];
    let totalItemsCount = 0;
    let totalPrice = 0;

    if (locId) {
      const locItems = getCatalogItemsForLocation(locId);
      for (let i = 0; i < locItems.length; i++) {
        const item = locItems[i];
        const qty = this.cartQuantities[item.id] ?? 0;
        if (qty > 0) {
          const subtotal = item.price * qty;
          lines.push({ item, qty, subtotal });
          totalItemsCount += qty;
          totalPrice += subtotal;
        }
      }
    }

    const validation: PasarLocationValidation = locId
      ? evaluateLocationCartRequirements(
          locId,
          lines,
          currentBalance,
          this.state.completedLocations
        )
      : {
          isValid: false,
          reasons: ['Pilih kios terlebih dahulu.'],
          budgetWarning: null,
          requirementChecks: [],
          withinLocationRange: false,
          meetsFutureBudgetFeasibility: false,
          distinctVegetableCount: 0,
          distinctFruitCount: 0,
          totalFishGrams: 0,
          distinctFishCount: 0,
          distinctFoodCount: 0,
          distinctGroceryCount: 0
        };

    const isEmpty = lines.length === 0 || totalPrice <= 0;
    const remainingAfterPayment = currentBalance - totalPrice;
    const hasSufficientBalance = currentBalance >= totalPrice;
    const canProceedToNumeracy = Boolean(
      locId &&
        this.state.missionStatus === 'ACTIVE' &&
        !this.state.completedLocations[locId] &&
        !isEmpty &&
        hasSufficientBalance &&
        validation.isValid
    );

    return {
      locationId: locId ?? null,
      lines,
      totalItemsCount,
      totalPrice,
      currentBalance,
      remainingAfterPayment,
      minBudget: loc?.minBudget ?? 0,
      maxBudget: loc?.maxBudget ?? 0,
      isEmpty,
      hasSufficientBalance,
      validation,
      canProceedToNumeracy
    };
  }

  /**
   * Membangun tantangan numerasi berbasis input mandiri (total belanja, sisa saldo, & selisih harga).
   */
  public buildNumeracyChallenge(locationId: PasarLocationId): PasarNumeracyChallenge | null {
    const loc = LOCATION_MAP.get(locationId);
    if (!loc) return null;
    const summary = this.getCartSummary(locationId);
    if (!summary.canProceedToNumeracy) return null;

    const stageNumber = this.getCompletedLocationCount() + 1;
    const balanceBefore = summary.currentBalance;
    const expectedTotalPrice = summary.totalPrice;
    const expectedRemaining = Math.max(0, balanceBefore - expectedTotalPrice);

    const compSolved = this.state.comparisons[locationId]?.solved === true;
    const comp = loc.comparison;
    const itemA = CATALOG_MAP.get(comp.itemAId);
    const itemB = CATALOG_MAP.get(comp.itemBId);

    return {
      stageNumber,
      locationId,
      locationName: loc.name,
      balanceBefore,
      expectedTotalPrice,
      expectedRemaining,
      lines: summary.lines.map((l) => ({
        name: l.item.name,
        unit: l.item.unit,
        price: l.item.price,
        qty: l.qty
      })),
      includePriceDiff: !compSolved && Boolean(itemA && itemB),
      priceDiffQuestion:
        !compSolved && itemA && itemB
          ? `Selisih harga ${comp.unitBasisLabel} antara ${itemA.name} (${formatRupiah(comp.priceAOnBasis)}) dan ${itemB.name} (${formatRupiah(comp.priceBOnBasis)}) adalah:`
          : undefined,
      expectedPriceDiff: !compSolved ? comp.priceDiffOnBasis : undefined
    };
  }

  /**
   * Memproses transaksi secara atomik dan idempoten (anti double-tap, anti transaksi Rp0, anti melebihi modal).
   */
  public confirmLocationPayment(
    locationId: PasarLocationId,
    numeracyVerified: boolean,
    numeracyAttempts = 1
  ): PasarCheckoutResult {
    if (this.isProcessingPayment) {
      return { ok: false, error: 'Transaksi sedang diproses. Mohon tunggu sebentar.' };
    }

    this.isProcessingPayment = true;
    try {
      if (this.state.missionStatus !== 'ACTIVE') {
        return {
          ok: false,
          error:
            this.state.missionStatus === 'COMPLETED'
              ? 'Seluruh Misi Belanja Cerdas Pasar Murakata sudah selesai.'
              : 'Temui Penjaga Pasar di Zona 1 terlebih dahulu untuk memulai Misi Belanja Cerdas.'
        };
      }

      const loc = LOCATION_MAP.get(locationId);
      if (!loc) {
        return { ok: false, error: 'Lokasi belanja tidak valid.' };
      }

      if (this.state.completedLocations[locationId]) {
        return { ok: false, error: `Belanja di ${loc.name} sudah selesai diproses sebelumnya.` };
      }

      if (!numeracyVerified) {
        return {
          ok: false,
          error: 'Selesaikan tantangan perhitungan numerasi dengan benar terlebih dahulu.'
        };
      }

      // 1. Hitung ulang langsung dari katalog tunggal (anti manipulasi & anti Rp0)
      const locItems = getCatalogItemsForLocation(locationId);
      const cartLines: PasarCartLine[] = [];
      const txItems: PasarTransactionItem[] = [];
      let recomputedTotal = 0;

      for (let i = 0; i < locItems.length; i++) {
        const catItem = locItems[i];
        const qtyInCart = this.cartQuantities[catItem.id] ?? 0;
        if (qtyInCart > 0) {
          const subtotal = catItem.price * qtyInCart;
          recomputedTotal += subtotal;
          cartLines.push({ item: catItem, qty: qtyInCart, subtotal });
          txItems.push({
            itemId: catItem.id,
            name: catItem.name,
            unit: catItem.unit,
            unitPrice: catItem.price,
            qty: qtyInCart,
            subtotal,
            subCategory: catItem.subCategory,
            weightGrams: catItem.weightGrams
          });
        }
      }

      if (txItems.length === 0 || recomputedTotal <= 0) {
        return { ok: false, error: 'Keranjang kosong. Tidak dapat memproses transaksi Rp0.' };
      }

      // 2. Validasi kebutuhan kategori/berat, rentang anggaran lokasi, & kelayakan sisa anggaran
      const balanceBefore = this.state.balance;
      const validation = evaluateLocationCartRequirements(
        locationId,
        cartLines,
        balanceBefore,
        this.state.completedLocations
      );
      if (!validation.isValid) {
        return {
          ok: false,
          error: validation.reasons[0] ?? 'Persyaratan kebutuhan belanja lokasi ini belum terpenuhi.'
        };
      }

      if (balanceBefore < recomputedTotal) {
        return {
          ok: false,
          error: `Saldo tidak mencukupi. Saldo saat ini ${formatRupiah(balanceBefore)}, total belanja ${formatRupiah(recomputedTotal)}.`
        };
      }

      // 3. Proses SATU KALI secara atomik
      const balanceAfter = balanceBefore - recomputedTotal;
      const stageNumber = this.getCompletedLocationCount() + 1;
      const txRecord: PasarTransactionRecord = {
        id: `tx_${locationId}_${Date.now()}`,
        locationId,
        locationName: loc.name,
        stageNumber,
        items: txItems,
        totalPaid: recomputedTotal,
        balanceBefore,
        balanceAfter,
        timestampIso: new Date().toISOString(),
        requirementsMet: true
      };

      this.state.balance = balanceAfter;
      this.state.totalSpent += recomputedTotal;
      this.state.completedLocations[locationId] = true;
      this.state.locationSpent[locationId] = recomputedTotal;
      this.state.numeracyStats[locationId] = {
        completed: true,
        attempts: Math.max(1, Math.round(numeracyAttempts)),
        firstTryCorrect: Math.max(1, Math.round(numeracyAttempts)) === 1
      };

      for (let i = 0; i < txItems.length; i++) {
        const it = txItems[i];
        this.state.inventory[it.itemId] = (this.state.inventory[it.itemId] ?? 0) + it.qty;
      }

      this.state.transactions.push(txRecord);
      this.cartQuantities = {};

      let missionJustCompleted = false;
      if (isMissionFulfilled(this.state)) {
        this.state.missionStatus = 'COMPLETED';
        this.state.evaluation = computeSmartMissionEvaluation(this.state);
        if (this.state.trading.missionStatus === 'LOCKED') {
          this.state.trading.missionStatus = 'AVAILABLE';
        }
        missionJustCompleted = true;
      }

      this.persist();
      this.emit();

      return {
        ok: true,
        transaction: txRecord,
        missionJustCompleted
      };
    } finally {
      this.isProcessingPayment = false;
    }
  }

  // =========================================================================
  // PAKET 3 — BABAK 1 (BUILD 0.5F): SIMULASI PERDAGANGAN / PEDAGANG CILIK
  // =========================================================================

  /**
   * Mengambil harga modal per satuan terverifikasi dari riwayat belanja aktual Paket 2.
   * Mengembalikan null bila barang tidak memiliki catatan pembelian aktual.
   */
  public getVerifiedUnitCost(itemId: string): number | null {
    return computeVerifiedUnitCostFromTransactions(this.state.transactions, itemId);
  }

  public getServedBuyerCount(): number {
    return TRADING_BUYERS.reduce(
      (acc, b) => acc + (this.state.trading.servedBuyers[b.id] ? 1 : 0),
      0
    );
  }

  public getTotalKioskUnits(): number {
    return Object.values(this.state.trading.kioskStock).reduce((sum, entry) => sum + entry.qty, 0);
  }

  public getDeliveredPackageCount(): number {
    return DISTRIBUTION_PACKAGES.reduce(
      (acc, p) => acc + (this.state.distribution.deliveredPackages[p.id] ? 1 : 0),
      0
    );
  }

  public startTradingMission(): { ok: boolean; error?: string } {
    if (this.state.missionStatus !== 'COMPLETED') {
      return {
        ok: false,
        error: 'Selesaikan Misi Belanja Cerdas (Rp200.000) terlebih dahulu untuk membuka Misi Pedagang Cilik.'
      };
    }
    if (this.state.trading.missionStatus === 'COMPLETED') {
      return { ok: false, error: 'Misi Pedagang Cilik sudah selesai.' };
    }
    if (this.state.trading.missionStatus === 'ACTIVE') {
      return { ok: true };
    }
    this.state.trading.missionStatus = 'ACTIVE';
    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Memindahkan barang nyata milik pemain dari inventaris ke stok Kios Pedagang Cilik.
   * Tidak menggandakan barang, tidak memberikan stok gratis, dan tidak mengubah saldo dompet.
   */
  public moveInventoryToKiosk(itemId: string, qty: number): { ok: boolean; error?: string } {
    if (this.state.trading.missionStatus !== 'ACTIVE') {
      return {
        ok: false,
        error:
          this.state.trading.missionStatus === 'COMPLETED'
            ? 'Misi Pedagang Cilik sudah selesai. Lanjutkan ke Misi Distribusi!'
            : 'Temui Penjaga Pasar di Zona 1 terlebih dahulu untuk memulai Misi Pedagang Cilik.'
      };
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: 'Jumlah barang yang dipindahkan minimal 1 satuan.' };
    }
    const item = CATALOG_MAP.get(itemId);
    if (!item) {
      return { ok: false, error: 'Barang tidak ditemukan di katalog Pasar Murakata.' };
    }

    const owned = this.state.inventory[itemId] ?? 0;
    if (owned < qty) {
      return {
        ok: false,
        error: `Stok ${item.name} di inventaris tidak mencukupi (tersedia: ${owned}).`
      };
    }

    const verifiedCost = this.getVerifiedUnitCost(itemId);
    if (verifiedCost === null || verifiedCost <= 0) {
      return {
        ok: false,
        error: `Harga beli aktual untuk ${item.name} tidak ditemukan dalam riwayat belanja Paket 2. Barang tidak dapat dijual tanpa dasar modal yang sah.`
      };
    }

    // Pindahkan secara atomik: inventaris berkurang, stok kios bertambah tepat sejumlah qty
    const nextInv = owned - qty;
    if (nextInv <= 0) {
      delete this.state.inventory[itemId];
    } else {
      this.state.inventory[itemId] = nextInv;
    }

    const existing = this.state.trading.kioskStock[itemId];
    if (existing) {
      existing.qty += qty;
      existing.unitCost = verifiedCost;
      const tierSpec = PRICE_TIERS.find((t) => t.id === existing.priceTier) ?? PRICE_TIERS[1];
      existing.sellingPrice = computeRoundedSellingPrice(verifiedCost, tierSpec.markupPercent);
    } else {
      const defaultTier: PriceTierId = 'standar';
      this.state.trading.kioskStock[itemId] = {
        itemId,
        qty,
        unitCost: verifiedCost,
        priceTier: defaultTier,
        sellingPrice: computeRoundedSellingPrice(verifiedCost, 15)
      };
    }

    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Mengembalikan barang yang BELUM terjual dari stok kios kembali ke inventaris pemain.
   * Tidak menggandakan barang dan tidak mengubah saldo dompet.
   */
  public returnKioskToInventory(itemId: string, qty: number): { ok: boolean; error?: string } {
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: 'Jumlah yang dikembalikan minimal 1 satuan.' };
    }
    const existing = this.state.trading.kioskStock[itemId];
    if (!existing || existing.qty < qty) {
      return { ok: false, error: 'Stok barang di kios tidak mencukupi untuk dikembalikan.' };
    }

    existing.qty -= qty;
    if (existing.qty <= 0) {
      delete this.state.trading.kioskStock[itemId];
    }
    this.state.inventory[itemId] = (this.state.inventory[itemId] ?? 0) + qty;

    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Mengatur tingkat harga jual (Promo +5%, Standar +15%, Premium +25%) dengan pembulatan ke atas Rp500.
   * Hanya berlaku untuk barang yang masih ada di stok kios (belum terjual). Modal tidak pernah diubah.
   */
  public setKioskItemPriceTier(itemId: string, tier: PriceTierId): { ok: boolean; error?: string } {
    const existing = this.state.trading.kioskStock[itemId];
    if (!existing || existing.qty <= 0) {
      return { ok: false, error: 'Barang sudah habis atau tidak berada di stok kios.' };
    }
    const tierSpec = PRICE_TIERS.find((t) => t.id === tier);
    if (!tierSpec) {
      return { ok: false, error: 'Pilihan tingkat harga jual tidak valid.' };
    }

    const sellingPrice = computeRoundedSellingPrice(existing.unitCost, tierSpec.markupPercent);
    if (sellingPrice < existing.unitCost) {
      return { ok: false, error: 'Harga jual tidak boleh lebih rendah dari harga modal.' };
    }

    existing.priceTier = tier;
    existing.sellingPrice = sellingPrice;

    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Mengambil daftar barang NYATA yang saat ini ada di stok kios sesuai kategori kebutuhan pembeli.
   */
  public getEligibleKioskItemsForBuyer(
    buyerId: TradingBuyerId
  ): Array<{ item: PasarCatalogItem; stock: KioskStockEntry }> {
    const buyer = getBuyerById(buyerId);
    if (!buyer) return [];
    const results: Array<{ item: PasarCatalogItem; stock: KioskStockEntry }> = [];
    Object.values(this.state.trading.kioskStock).forEach((stock) => {
      if (stock.qty <= 0) return;
      const item = CATALOG_MAP.get(stock.itemId);
      if (item && item.locationId === buyer.categoryLocationId) {
        results.push({ item, stock: { ...stock } });
      }
    });
    results.sort((a, b) => a.item.name.localeCompare(b.item.name, 'id'));
    return results;
  }

  /**
   * Melayani satu pembeli secara atomik dan deterministik.
   * Menambahkan HANYA pendapatan (revenue) SATU KALI ke dompet; modal tidak dipotong ulang.
   */
  public sellToBuyer(buyerId: TradingBuyerId, itemId: string, qty: number): PasarSaleResult {
    if (this.isProcessingSale) {
      return { ok: false, error: 'Transaksi penjualan sedang diproses. Mohon tunggu sebentar.' };
    }

    this.isProcessingSale = true;
    try {
      if (this.state.trading.missionStatus !== 'ACTIVE') {
        return {
          ok: false,
          error:
            this.state.trading.missionStatus === 'COMPLETED'
              ? 'Keempat pembeli sudah dilayani. Misi Pedagang Cilik selesai!'
              : 'Temui Penjaga Pasar di Zona 1 terlebih dahulu untuk membuka Kios Pedagang Cilik.'
        };
      }

      const buyer = getBuyerById(buyerId);
      if (!buyer) {
        return { ok: false, error: 'Data pembeli tidak ditemukan.' };
      }

      if (this.state.trading.servedBuyers[buyerId]) {
        return { ok: false, error: `${buyer.name} sudah selesai dilayani sebelumnya.` };
      }

      if (!Number.isInteger(qty) || qty <= 0) {
        return { ok: false, error: 'Jumlah penjualan minimal 1 satuan.' };
      }

      const item = CATALOG_MAP.get(itemId);
      if (!item) {
        return { ok: false, error: 'Barang tidak ditemukan dalam katalog.' };
      }

      if (item.locationId !== buyer.categoryLocationId) {
        return {
          ok: false,
          error: `${buyer.name} hanya membutuhkan barang kategori ${buyer.categoryLabel}.`
        };
      }

      const stockEntry = this.state.trading.kioskStock[itemId];
      if (!stockEntry || stockEntry.qty <= 0) {
        return {
          ok: false,
          error: `Stok ${item.name} di kios habis. Pindahkan stok dari inventaris terlebih dahulu.`
        };
      }

      if (stockEntry.qty < qty) {
        return {
          ok: false,
          error: `Stok ${item.name} di kios hanya tersisa ${stockEntry.qty} satuan.`
        };
      }

      const verifiedCost = this.getVerifiedUnitCost(itemId);
      if (verifiedCost === null || verifiedCost <= 0) {
        return {
          ok: false,
          error: `Harga beli aktual untuk ${item.name} tidak ditemukan dalam riwayat Paket 2.`
        };
      }

      // Evaluasi perilaku pembeli terhadap tingkat harga & atribut kualitas produk
      const decision = evaluateBuyerPriceAcceptance(buyer, item, stockEntry.priceTier);
      if (!decision.accepted) {
        // Pembeli menolak -> stok kios TIDAK berkurang, saldo TIDAK berubah, pembeli BELUM selesai
        return {
          ok: false,
          rejectedByBuyer: true,
          error: decision.reason
        };
      }

      const unitCost = verifiedCost;
      const unitSellPrice = stockEntry.sellingPrice;
      const revenue = unitSellPrice * qty;
      const cogs = unitCost * qty;
      const grossProfit = revenue - cogs;
      const balanceBefore = this.state.balance;
      // PENTING: Hanya pendapatan (revenue) yang ditambahkan SATU KALI ke dompet!
      const balanceAfter = balanceBefore + revenue;

      stockEntry.qty -= qty;
      if (stockEntry.qty <= 0) {
        delete this.state.trading.kioskStock[itemId];
      }

      this.state.balance = balanceAfter;
      this.state.trading.servedBuyers[buyerId] = true;
      this.state.trading.totalRevenue += revenue;
      this.state.trading.totalCogs += cogs;
      this.state.trading.totalGrossProfit += grossProfit;
      this.state.trading.totalUnitsSold += qty;

      const saleRecord: PasarSaleRecord = {
        id: `sale_${buyerId}_${Date.now()}`,
        buyerId,
        buyerName: buyer.name,
        buyerBehavior: buyer.behavior,
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        categoryLabel: buyer.categoryLabel,
        qty,
        unitCost,
        unitSellPrice,
        priceTier: stockEntry.priceTier,
        revenue,
        cogs,
        grossProfit,
        balanceBefore,
        balanceAfter,
        timestampIso: new Date().toISOString()
      };
      this.state.trading.salesHistory.push(saleRecord);

      let tradingJustCompleted = false;
      if (this.getServedBuyerCount() === TRADING_BUYERS.length) {
        this.state.trading.missionStatus = 'COMPLETED';
        tradingJustCompleted = true;
        if (this.state.distribution.missionStatus === 'LOCKED') {
          this.state.distribution.missionStatus = 'AVAILABLE';
        }
      }

      this.persist();
      this.emit();

      return {
        ok: true,
        sale: saleRecord,
        buyerMessage: buyer.thankYouDialog,
        tradingJustCompleted
      };
    } finally {
      this.isProcessingSale = false;
    }
  }

  public submitTradingReflection(
    choiceIndex: number
  ): { ok: boolean; correct: boolean; feedback: string } {
    if (choiceIndex < 0 || choiceIndex >= TRADING_IPS_REFLECTION.options.length) {
      return { ok: false, correct: false, feedback: 'Pilihan refleksi tidak valid.' };
    }
    const correct = choiceIndex === TRADING_IPS_REFLECTION.correctIndex;
    this.state.trading.reflectionChoiceIndex = choiceIndex;
    if (correct) {
      this.state.trading.reflectionAnswered = true;
    }
    this.persist();
    this.emit();
    return {
      ok: true,
      correct,
      feedback: correct
        ? TRADING_IPS_REFLECTION.feedbackCorrect
        : TRADING_IPS_REFLECTION.feedbackRetry
    };
  }

  // =========================================================================
  // PAKET 3 — BABAK 2 (BUILD 0.5G): PETUALANGAN DISTRIBUSI
  // =========================================================================

  public startDistributionMission(): { ok: boolean; error?: string } {
    if (this.state.trading.missionStatus !== 'COMPLETED') {
      return {
        ok: false,
        error:
          'Selesaikan Misi Pedagang Cilik (layani 4/4 pembeli) terlebih dahulu sebelum memulai Misi Distribusi.'
      };
    }
    if (this.state.distribution.missionStatus === 'COMPLETED') {
      return { ok: false, error: 'Misi Distribusi sudah selesai.' };
    }
    if (this.state.distribution.missionStatus === 'ACTIVE') {
      return { ok: true };
    }
    this.state.distribution.missionStatus = 'ACTIVE';
    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Mengambil 1 paket distribusi khusus dari Zona 5.
   * Maksimal 1 paket dibawa bersamaan; tidak pernah menambah uang atau barang dagangan.
   */
  public pickupDistributionPackage(pkgId: DistributionPackageId): {
    ok: boolean;
    error?: string;
    packageName?: string;
    targetZoneName?: string;
  } {
    if (this.state.distribution.missionStatus !== 'ACTIVE') {
      return {
        ok: false,
        error:
          this.state.distribution.missionStatus === 'COMPLETED'
            ? 'Keempat paket distribusi sudah terkirim.'
            : 'Temui Petugas Distribusi di Zona 5 terlebih dahulu untuk memulai Misi Distribusi.'
      };
    }

    const pkg = getDistributionPackageById(pkgId);
    if (!pkg) {
      return { ok: false, error: 'Paket distribusi tidak ditemukan.' };
    }

    if (this.state.distribution.deliveredPackages[pkgId]) {
      return { ok: false, error: `${pkg.name} sudah terkirim sebelumnya.` };
    }

    if (this.state.distribution.carryingPackageId !== null) {
      const carried = getDistributionPackageById(this.state.distribution.carryingPackageId);
      return {
        ok: false,
        error: `Kamu sedang membawa ${carried?.name ?? '1 paket'}. Antar paket tersebut ke ${carried?.targetZoneName ?? 'zona tujuan'} terlebih dahulu sebelum mengambil paket berikutnya.`
      };
    }

    this.state.distribution.carryingPackageId = pkgId;
    this.persist();
    this.emit();

    return {
      ok: true,
      packageName: pkg.name,
      targetZoneName: pkg.targetZoneName
    };
  }

  /**
   * Mengantar paket distribusi yang sedang dibawa ke zona tujuan.
   * Menolak zona salah; tidak memodifikasi dompet, inventaris belanja, stok kios, maupun riwayat penjualan.
   */
  public deliverDistributionPackage(targetZoneId: PasarLocationId): PasarDeliveryResult {
    if (this.isProcessingDelivery) {
      return { ok: false, error: 'Pengiriman sedang diproses. Mohon tunggu sebentar.' };
    }

    this.isProcessingDelivery = true;
    try {
      if (this.state.distribution.missionStatus !== 'ACTIVE') {
        return {
          ok: false,
          error:
            this.state.distribution.missionStatus === 'COMPLETED'
              ? 'Semua paket distribusi sudah selesai dikirim.'
              : 'Misi Distribusi belum aktif. Temui Petugas Distribusi di Zona 5.'
        };
      }

      const carriedId = this.state.distribution.carryingPackageId;
      if (!carriedId) {
        return {
          ok: false,
          error: 'Kamu belum membawa paket distribusi. Ambil 1 paket terlebih dahulu di area Gudang Zona 5.'
        };
      }

      const pkg = getDistributionPackageById(carriedId);
      if (!pkg) {
        return { ok: false, error: 'Data paket yang dibawa tidak valid.' };
      }

      if (this.state.distribution.deliveredPackages[pkg.id]) {
        this.state.distribution.carryingPackageId = null;
        this.persist();
        this.emit();
        return { ok: false, error: `${pkg.name} sudah terkirim sebelumnya.` };
      }

      if (pkg.targetZoneId !== targetZoneId) {
        const wrongLoc = LOCATION_MAP.get(targetZoneId);
        return {
          ok: false,
          error: `Zona tujuan salah! ${pkg.name} bukan untuk ${wrongLoc?.name ?? 'zona ini'}. Antar ke ${pkg.targetZoneName}.`
        };
      }

      // Pengiriman sah — tandai terkirim SATU KALI, tanpa mengubah saldo atau inventaris!
      this.state.distribution.deliveredPackages[pkg.id] = true;
      this.state.distribution.carryingPackageId = null;

      const record: DistributionDeliveryRecord = {
        packageId: pkg.id,
        packageName: pkg.name,
        targetZoneId: pkg.targetZoneId,
        targetZoneName: pkg.targetZoneName,
        deliveredAtIso: new Date().toISOString()
      };
      this.state.distribution.deliveryRecords.push(record);

      const deliveredCount = this.getDeliveredPackageCount();
      let distributionJustCompleted = false;
      if (deliveredCount === DISTRIBUTION_PACKAGES.length) {
        this.state.distribution.missionStatus = 'COMPLETED';
        distributionJustCompleted = true;
        if (this.state.cleanup.missionStatus === 'LOCKED') {
          this.state.cleanup.missionStatus = 'AVAILABLE';
        }
      }

      this.persist();
      this.emit();

      return {
        ok: true,
        deliveredPackageName: pkg.name,
        targetZoneName: pkg.targetZoneName,
        deliveredCount,
        distributionJustCompleted
      };
    } finally {
      this.isProcessingDelivery = false;
    }
  }

  public submitDistributionReflection(
    choiceIndex: number
  ): { ok: boolean; correct: boolean; feedback: string } {
    if (choiceIndex < 0 || choiceIndex >= DISTRIBUTION_IPS_REFLECTION.options.length) {
      return { ok: false, correct: false, feedback: 'Pilihan refleksi tidak valid.' };
    }
    const correct = choiceIndex === DISTRIBUTION_IPS_REFLECTION.correctIndex;
    this.state.distribution.reflectionChoiceIndex = choiceIndex;
    if (correct) {
      this.state.distribution.reflectionAnswered = true;
    }
    this.persist();
    this.emit();
    return {
      ok: true,
      correct,
      feedback: correct
        ? DISTRIBUTION_IPS_REFLECTION.feedbackCorrect
        : DISTRIBUTION_IPS_REFLECTION.feedbackRetry
    };
  }

  // =========================================================================
  // PAKET 4 — TAHAP 1 (BUILD 0.5H): MISI PASAR BERSIH DAN TERTIB
  // =========================================================================

  public getCollectedTrashCount(): number {
    return countCollectedTrash(this.state.cleanup);
  }

  public getSortedTrashCount(): number {
    return countSortedTrash(this.state.cleanup);
  }

  public getSolvedEconomyQuestionCount(): number {
    return countSolvedEconomyQuestions(this.state.finalEval);
  }

  public isAllPasarMissionsComplete(): boolean {
    return isAllPasarMissionsComplete(this.state);
  }

  public startCleanupMission(): { ok: boolean; error?: string } {
    if (this.state.distribution.missionStatus !== 'COMPLETED') {
      return {
        ok: false,
        error:
          'Selesaikan Misi Distribusi (4/4 paket terkirim) terlebih dahulu untuk membuka Misi Pasar Bersih.'
      };
    }
    if (this.state.cleanup.missionStatus === 'COMPLETED') {
      return { ok: false, error: 'Misi Pasar Bersih sudah selesai.' };
    }
    if (this.state.cleanup.missionStatus === 'ACTIVE') {
      return { ok: true };
    }
    this.state.cleanup.missionStatus = 'ACTIVE';
    this.persist();
    this.emit();
    return { ok: true };
  }

  /**
   * Mengumpulkan satu objek sampah 3D secara idempoten (maksimal satu kali per objek).
   * Tidak memodifikasi saldo dompet, inventaris belanja, stok kios, maupun progres Meratus.
   */
  public collectPasarTrash(trashId: PasarTrashId): {
    ok: boolean;
    error?: string;
    itemName?: string;
    collectedCount?: number;
    allCollected?: boolean;
  } {
    if (this.isProcessingTrash) {
      return { ok: false, error: 'Pengambilan sampah sedang diproses.' };
    }
    this.isProcessingTrash = true;
    try {
      if (this.state.cleanup.missionStatus !== 'ACTIVE') {
        return {
          ok: false,
          error:
            this.state.cleanup.missionStatus === 'COMPLETED'
              ? 'Seluruh sampah Pasar Murakata sudah dibersihkan.'
              : 'Temui Penjaga Pasar di Zona 1 terlebih dahulu untuk memulai Misi Pasar Bersih.'
        };
      }

      const spec = getTrashItemById(trashId);
      if (!spec) {
        return { ok: false, error: 'Objek sampah tidak ditemukan.' };
      }

      if (this.state.cleanup.collectedTrash[trashId]) {
        return { ok: false, error: `${spec.name} sudah dikumpulkan sebelumnya.` };
      }

      this.state.cleanup.collectedTrash[trashId] = true;
      const collectedCount = this.getCollectedTrashCount();
      this.persist();
      this.emit();

      return {
        ok: true,
        itemName: spec.name,
        collectedCount,
        allCollected: collectedCount === PASAR_TRASH_ITEMS.length
      };
    } finally {
      this.isProcessingTrash = false;
    }
  }

  /**
   * Memilah satu objek sampah ke tempat sampah kategori (Organik / Plastik / Kertas).
   * Tidak pernah memilah otomatis; pilihan salah memberi umpan balik edukatif tanpa menambah progres.
   */
  public sortPasarTrash(
    trashId: PasarTrashId,
    chosenCategory: TrashCategoryId
  ): {
    ok: boolean;
    correct: boolean;
    feedback: string;
    sortedCount: number;
    allSorted: boolean;
  } {
    const sortedNow = this.getSortedTrashCount();
    if (this.state.cleanup.missionStatus !== 'ACTIVE') {
      return {
        ok: false,
        correct: false,
        feedback:
          this.state.cleanup.missionStatus === 'COMPLETED'
            ? 'Semua sampah sudah selesai dipilah.'
            : 'Mulai Misi Pasar Bersih dari Penjaga Pasar terlebih dahulu.',
        sortedCount: sortedNow,
        allSorted: sortedNow === PASAR_TRASH_ITEMS.length
      };
    }

    if (this.getCollectedTrashCount() < PASAR_TRASH_ITEMS.length) {
      return {
        ok: false,
        correct: false,
        feedback: `Kumpulkan seluruh 6 sampah di pasar terlebih dahulu (${this.getCollectedTrashCount()}/6 terkumpul) sebelum memilah.`,
        sortedCount: sortedNow,
        allSorted: false
      };
    }

    const spec = getTrashItemById(trashId);
    if (!spec) {
      return {
        ok: false,
        correct: false,
        feedback: 'Item sampah tidak ditemukan.',
        sortedCount: sortedNow,
        allSorted: false
      };
    }

    if (this.state.cleanup.sortedTrash[trashId]) {
      return {
        ok: false,
        correct: true,
        feedback: `${spec.name} sudah terpilah ke tempat sampah ${getTrashCategorySpec(spec.category).label}.`,
        sortedCount: sortedNow,
        allSorted: sortedNow === PASAR_TRASH_ITEMS.length
      };
    }

    if (chosenCategory !== spec.category) {
      const chosenSpec = getTrashCategorySpec(chosenCategory);
      this.state.cleanup.sortingWrongAttempts += 1;
      this.persist();
      this.emit();
      return {
        ok: true,
        correct: false,
        feedback: `Belum tepat! "${spec.name}" bukan termasuk sampah ${chosenSpec.label}. Perhatikan bahan asalnya (sisa makanan/sayur = Organik, kemasan/botol plastik = Plastik, kertas/kardus = Kertas), lalu coba pilah lagi!`,
        sortedCount: sortedNow,
        allSorted: false
      };
    }

    this.state.cleanup.sortedTrash[trashId] = true;
    const nextSorted = this.getSortedTrashCount();
    const rightCat = getTrashCategorySpec(spec.category);
    this.persist();
    this.emit();

    return {
      ok: true,
      correct: true,
      feedback: `Benar! "${spec.name}" berhasil dimasukkan ke tempat sampah ${rightCat.label}. ${rightCat.description}`,
      sortedCount: nextSorted,
      allSorted: nextSorted === PASAR_TRASH_ITEMS.length
    };
  }

  /**
   * Menjawab tantangan keputusan kebersihan pasar (aktif setelah 6/6 sampah terpilah).
   * Jawaban salah memberi umpan balik edukatif dan dapat dicoba ulang tanpa menambah progres.
   */
  public submitCleanupChallenge(choiceIndex: number): {
    ok: boolean;
    correct: boolean;
    feedback: string;
    cleanupJustCompleted: boolean;
  } {
    if (choiceIndex < 0 || choiceIndex >= CLEANUP_DECISION_CHALLENGE.options.length) {
      return {
        ok: false,
        correct: false,
        feedback: 'Pilihan jawaban tidak valid.',
        cleanupJustCompleted: false
      };
    }

    if (this.state.cleanup.missionStatus === 'LOCKED' || this.state.cleanup.missionStatus === 'AVAILABLE') {
      return {
        ok: false,
        correct: false,
        feedback: 'Mulai Misi Pasar Bersih dan selesaikan pengumpulan serta pemilahan sampah terlebih dahulu.',
        cleanupJustCompleted: false
      };
    }

    if (this.getSortedTrashCount() < PASAR_TRASH_ITEMS.length) {
      return {
        ok: false,
        correct: false,
        feedback: `Pilah seluruh 6 sampah dengan benar terlebih dahulu (${this.getSortedTrashCount()}/6 terpilah) sebelum menjawab tantangan keputusan.`,
        cleanupJustCompleted: false
      };
    }

    const wasAlreadyCompleted = this.state.cleanup.missionStatus === 'COMPLETED';
    this.state.cleanup.challengeAttempts += 1;
    this.state.cleanup.challengeChoiceIndex = choiceIndex;

    const correct = choiceIndex === CLEANUP_DECISION_CHALLENGE.correctIndex;
    let cleanupJustCompleted = false;
    if (correct) {
      this.state.cleanup.challengeSolved = true;
      if (isCleanupFullyComplete(this.state.cleanup) && !wasAlreadyCompleted) {
        this.state.cleanup.missionStatus = 'COMPLETED';
        this.state.cleanup.completedAtIso = new Date().toISOString();
        cleanupJustCompleted = true;
      }
    }

    this.persist();
    this.emit();

    return {
      ok: true,
      correct,
      feedback: correct
        ? CLEANUP_DECISION_CHALLENGE.feedbackCorrect
        : CLEANUP_DECISION_CHALLENGE.feedbackRetry,
      cleanupJustCompleted
    };
  }

  // =========================================================================
  // PAKET 4 — TAHAP 2 (BUILD 0.5I): EVALUASI PEMAHAMAN EKONOMI, SKOR, BADGE, REFLEKSI
  // =========================================================================

  /**
   * Menjawab salah satu dari 2 pertanyaan Pemahaman Ekonomi (5 poin per soal, idempoten).
   */
  public submitEconomyQuestion(
    questionId: EconomyQuestionId,
    choiceIndex: number
  ): {
    ok: boolean;
    correct: boolean;
    feedback: string;
    allPasarJustCompleted: boolean;
  } {
    const qSpec = ECONOMY_UNDERSTANDING_QUESTIONS.find((q) => q.id === questionId);
    if (!qSpec) {
      return {
        ok: false,
        correct: false,
        feedback: 'Pertanyaan pemahaman ekonomi tidak ditemukan.',
        allPasarJustCompleted: false
      };
    }
    if (choiceIndex < 0 || choiceIndex >= qSpec.options.length) {
      return {
        ok: false,
        correct: false,
        feedback: 'Pilihan jawaban tidak valid.',
        allPasarJustCompleted: false
      };
    }
    if (this.state.cleanup.missionStatus !== 'COMPLETED') {
      return {
        ok: false,
        correct: false,
        feedback: 'Selesaikan Misi Pasar Bersih terlebih dahulu sebelum mengerjakan evaluasi pemahaman ekonomi.',
        allPasarJustCompleted: false
      };
    }

    const wasAllComplete = isAllPasarMissionsComplete(this.state);
    const entry = this.state.finalEval.economyQuestions[questionId];
    entry.attempts += 1;
    entry.choiceIndex = choiceIndex;

    const correct = choiceIndex === qSpec.correctIndex;
    if (correct) {
      entry.solved = true;
    }

    const nowAllComplete = isAllPasarMissionsComplete(this.state);
    let allPasarJustCompleted = false;
    if (nowAllComplete && !wasAllComplete) {
      this.state.finalEval.completedAtIso = new Date().toISOString();
      allPasarJustCompleted = true;
    }

    this.persist();
    this.emit();

    return {
      ok: true,
      correct,
      feedback: correct ? qSpec.feedbackCorrect : qSpec.feedbackRetry,
      allPasarJustCompleted
    };
  }

  /**
   * Menyimpan 3 jawaban refleksi pembelajaran IPS secara persisten.
   * Refleksi TIDAK menambah dan TIDAK mengurangi skor akhir.
   */
  public savePasarReflections(answers: [string, string, string]): { ok: boolean; savedAtIso: string } {
    this.state.finalEval.reflections = [
      (answers[0] ?? '').trim().slice(0, 320),
      (answers[1] ?? '').trim().slice(0, 320),
      (answers[2] ?? '').trim().slice(0, 320)
    ];
    const savedAtIso = new Date().toISOString();
    this.state.finalEval.reflectionsSavedAtIso = savedAtIso;
    this.persist();
    this.emit();
    return { ok: true, savedAtIso };
  }

  /**
   * Mengambil ringkasan deterministik skor (0–100), 5 badge, metrik transaksi/distribusi/kebersihan,
   * status seluruh misi, dan jawaban refleksi untuk Layar Hasil Akhir Pasar Murakata.
   */
  public getPasarFinalSummary(playerName: string): PasarFinalSummary {
    return buildPasarFinalSummary(this.state, playerName);
  }
}
