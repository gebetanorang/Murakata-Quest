import type { PasarEconomyState, PasarLocationId } from './pasarEconomy';
import { DISTRIBUTION_PACKAGES, TRADING_BUYERS } from './pasarPaket3';

export type Paket4MissionStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED';

export type TrashCategoryId = 'organik' | 'plastik' | 'kertas';

export type PasarTrashId =
  | 'trash-sayur-organik'
  | 'trash-sayur-kertas'
  | 'trash-ikan-plastik'
  | 'trash-warung-organik'
  | 'trash-warung-plastik'
  | 'trash-grosir-kertas';

export type PasarBadgeId =
  | 'pembeli-cerdas'
  | 'pedagang-cilik'
  | 'distributor-andal'
  | 'sahabat-pasar'
  | 'pahlawan-murakata';

export type EconomyQuestionId = 'eco-q1' | 'eco-q2';

export interface TrashCategorySpec {
  id: TrashCategoryId;
  label: string;
  shortLabel: string;
  icon: string;
  colorHex: number;
  cssColor: string;
  description: string;
}

export const TRASH_CATEGORIES: readonly TrashCategorySpec[] = [
  {
    id: 'organik',
    label: 'ORGANIK',
    shortLabel: 'Organik',
    icon: '🥬',
    colorHex: 0x16a34a,
    cssColor: '#16a34a',
    description: 'Sisa sayuran, kulit buah, dan bahan makanan alami yang mudah terurai menjadi kompos.'
  },
  {
    id: 'plastik',
    label: 'PLASTIK',
    shortLabel: 'Plastik',
    icon: '🧴',
    colorHex: 0x0284c7,
    cssColor: '#0284c7',
    description: 'Kemasan plastik, kantong, dan botol minuman plastik yang sulit terurai dan dapat didaur ulang.'
  },
  {
    id: 'kertas',
    label: 'KERTAS',
    shortLabel: 'Kertas',
    icon: '📦',
    colorHex: 0xd97706,
    cssColor: '#d97706',
    description: 'Kertas pembungkus dagangan dan kardus bekas kemasan yang bisa dikumpulkan untuk didaur ulang.'
  }
];

export interface PasarTrashItemSpec {
  id: PasarTrashId;
  order: number;
  name: string;
  category: TrashCategoryId;
  zoneId: PasarLocationId;
  zoneLabel: string;
  x: number;
  z: number;
  description: string;
}

/**
 * 6 objek sampah 3D eksplisit tersebar rapi di 4 zona Pasar Murakata (2 Organik, 2 Plastik, 2 Kertas).
 * Koordinat ditempatkan pada tepi jalur terbuka yang bebas dari kios, NPC, dan titik Paket 3.
 */
export const PASAR_TRASH_ITEMS: readonly PasarTrashItemSpec[] = [
  {
    id: 'trash-sayur-organik',
    order: 1,
    name: 'Sisa Sayuran & Kulit Buah',
    category: 'organik',
    zoneId: 'sayur-buah',
    zoneLabel: 'Zona 2 — Pasar Sayur & Buah',
    x: -10.5,
    z: -2.5,
    description: 'Potongan daun sayur layu dan kulit buah segar di dekat lapak sayur.'
  },
  {
    id: 'trash-sayur-kertas',
    order: 2,
    name: 'Kertas Pembungkus Sayur',
    category: 'kertas',
    zoneId: 'sayur-buah',
    zoneLabel: 'Zona 2 — Pasar Sayur & Buah',
    x: -16.5,
    z: 0.2,
    description: 'Lembaran kertas cokelat bekas pembungkus sayur dan bumbu.'
  },
  {
    id: 'trash-ikan-plastik',
    order: 3,
    name: 'Kemasan Plastik Es & Ikan',
    category: 'plastik',
    zoneId: 'ikan-hasil-bumi',
    zoneLabel: 'Zona 3 — Pasar Ikan & Hasil Bumi',
    x: 11.5,
    z: -8.5,
    description: 'Kantong dan kemasan plastik bekas wadah es di tepi lapak ikan.'
  },
  {
    id: 'trash-warung-organik',
    order: 4,
    name: 'Sisa Bahan Makanan Warung',
    category: 'organik',
    zoneId: 'warung-makan',
    zoneLabel: 'Zona 4 — Warung Makan',
    x: 13.5,
    z: 4.5,
    description: 'Sisa bahan masakan alami dan potongan daun pisang di depan warung makan.'
  },
  {
    id: 'trash-warung-plastik',
    order: 5,
    name: 'Botol Plastik Minuman',
    category: 'plastik',
    zoneId: 'warung-makan',
    zoneLabel: 'Zona 4 — Warung Makan',
    x: 12.2,
    z: 9.2,
    description: 'Botol minuman plastik kosong yang tertinggal di dekat area makan.'
  },
  {
    id: 'trash-grosir-kertas',
    order: 6,
    name: 'Kardus Kemasan Grosir',
    category: 'kertas',
    zoneId: 'grosir-distribusi',
    zoneLabel: 'Zona 5 — Grosir & Distribusi',
    x: -5.5,
    z: -26.5,
    description: 'Kardus bekas kemasan pasokan sembako di tepi pelataran grosir.'
  }
];

export const SORTING_STATION_POS = {
  x: -6.8,
  z: 3.8,
  rotY: 0.45
} as const;

export const CLEANUP_MISSION_DIALOG =
  'Pasar yang baik bukan hanya tempat jual beli. Pasar juga harus bersih, sehat, dan nyaman. Sekarang bantu kami menjaga kebersihan Pasar Murakata agar pedagang dan pembeli merasa nyaman.';

export interface CleanupDecisionChallengeSpec {
  question: string;
  options: readonly string[];
  correctIndex: number;
  feedbackCorrect: string;
  feedbackRetry: string;
}

export const CLEANUP_DECISION_CHALLENGE: CleanupDecisionChallengeSpec = {
  question:
    'Seorang pedagang membuang sisa sayuran dan plastik ke saluran air. Apa tindakan paling tepat?',
  options: [
    'A. Membiarkannya karena bukan tanggung jawab kita.',
    'B. Memilah sampah sesuai kategori dan membuangnya ke tempat yang benar.',
    'C. Mendorong sampah ke selokan.',
    'D. Membakar seluruh sampah di sekitar pasar.'
  ],
  correctIndex: 1,
  feedbackCorrect:
    'Tepat sekali! Memilah sisa sayuran (organik) dan plastik sesuai kategori lalu membuangnya ke tempat sampah yang benar mencegah saluran air tersumbat, banjir, bau tak sedap, dan menjaga Pasar Murakata tetap bersih serta sehat.',
  feedbackRetry:
    'Kurang tepat. Membuang atau mendorong sampah ke saluran air dapat menyumbat aliran dan menyebabkan banjir, sedangkan membakar sampah menimbulkan asap polusi. Pilih tindakan memilah dan membuang sampah pada tempatnya!'
};

export interface EconomyQuestionSpec {
  id: EconomyQuestionId;
  order: number;
  points: number;
  question: string;
  options: readonly string[];
  correctIndex: number;
  feedbackCorrect: string;
  feedbackRetry: string;
}

export const ECONOMY_UNDERSTANDING_QUESTIONS: readonly EconomyQuestionSpec[] = [
  {
    id: 'eco-q1',
    order: 1,
    points: 5,
    question: 'Apa perbedaan pendapatan dan keuntungan dalam kegiatan perdagangan?',
    options: [
      'A. Pendapatan adalah seluruh uang yang diterima dari hasil penjualan, sedangkan keuntungan kotor adalah pendapatan dikurangi harga pokok (modal) barang yang terjual.',
      'B. Pendapatan dan keuntungan selalu bernilai sama persis tanpa perlu memperhitungkan modal pembelian barang.',
      'C. Keuntungan adalah seluruh uang yang dibayar pembeli sebelum dikurangi harga modal barang.',
      'D. Pendapatan adalah biaya yang dikeluarkan pedagang saat membeli barang di pasar.'
    ],
    correctIndex: 0,
    feedbackCorrect:
      'Benar sekali! Pendapatan mencakup seluruh uang yang masuk dari pembeli, sedangkan keuntungan kotor diperoleh setelah pendapatan dikurangi harga pokok (modal) barang yang terjual.',
    feedbackRetry:
      'Coba ingat kembali simulasi Kios Pedagang Cilik: seluruh uang yang diterima dari pembeli adalah pendapatan, lalu setelah dikurangi harga modal barang yang terjual barulah kita tahu keuntungan kotornya.'
  },
  {
    id: 'eco-q2',
    order: 2,
    points: 5,
    question: 'Mengapa distribusi diperlukan dalam kegiatan ekonomi?',
    options: [
      'A. Agar produsen tidak perlu lagi menghasilkan barang kebutuhan masyarakat.',
      'B. Karena distribusi menyalurkan barang dari produsen atau pemasok kepada pedagang dan konsumen sehingga barang tersedia di tempat yang membutuhkan.',
      'C. Karena distribusi hanya bertugas menyimpan barang di gudang tanpa dikirim ke kios.',
      'D. Agar semua barang di pasar diberikan gratis tanpa proses jual beli.'
    ],
    correctIndex: 1,
    feedbackCorrect:
      'Tepat! Distribusi menghubungkan produsen dan konsumen dengan menyalurkan barang ke zona pasar dan masyarakat yang membutuhkan secara tepat waktu.',
    feedbackRetry:
      'Ingat kembali Misi Distribusi yang baru kamu jalankan: tanpa penyaluran paket ke Zona Sayur, Ikan, Warung, dan Grosir, kios-kios tidak akan memiliki stok barang untuk pembeli.'
  }
];

export interface PasarReflectionPromptSpec {
  index: 0 | 1 | 2;
  question: string;
  placeholder: string;
  quickChips: readonly string[];
}

export const PASAR_REFLECTION_PROMPTS: readonly PasarReflectionPromptSpec[] = [
  {
    index: 0,
    question: '1. Apa yang kamu pelajari tentang kegiatan ekonomi di pasar?',
    placeholder: 'Tulis hal penting yang kamu pelajari tentang belanja, berdagang, dan distribusi...',
    quickChips: [
      'Mengatur anggaran belanja dengan cermat dan membandingkan harga.',
      'Memahami perbedaan modal, harga jual, pendapatan, dan keuntungan kotor.',
      'Memahami peran penting distribusi agar barang sampai ke kios dan pembeli.'
    ]
  },
  {
    index: 1,
    question: '2. Kesulitan apa yang kamu alami saat berbelanja atau berdagang?',
    placeholder: 'Ceritakan tantangan terbesar yang kamu hadapi saat mengatur anggaran atau harga...',
    quickChips: [
      'Menghabiskan anggaran Rp200.000 dengan pas tanpa melebihi batas.',
      'Menentukan tingkat harga jual yang disetujui pembeli hemat dan pembeli kualitas.',
      'Menghitung total belanja dan sisa dompet dengan teliti di setiap lokasi.'
    ]
  },
  {
    index: 2,
    question: '3. Bagaimana cara kamu membantu menjaga kebersihan pasar?',
    placeholder: 'Tuliskan langkah nyata yang bisa kamu lakukan untuk menjaga pasar tetap bersih...',
    quickChips: [
      'Membuang sampah pada tempatnya sesuai jenis organik, plastik, dan kertas.',
      'Tidak membuang sisa makanan atau plastik ke saluran air pasar.',
      'Mengajak teman dan pedagang menjaga kebersihan kios dan jalur pasar.'
    ]
  }
];

export interface PasarBadgeSpec {
  id: PasarBadgeId;
  icon: string;
  name: string;
  description: string;
}

export const PASAR_BADGE_SPECS: readonly PasarBadgeSpec[] = [
  {
    id: 'pembeli-cerdas',
    icon: '🛒',
    name: 'PEMBELI CERDAS',
    description:
      'Menyelesaikan Misi Belanja Cerdas Rp200.000 di 4 lokasi dengan pengaturan anggaran yang tepat.'
  },
  {
    id: 'pedagang-cilik',
    icon: '🏪',
    name: 'PEDAGANG CILIK',
    description:
      'Menyiapkan stok Kios Pedagang Cilik, menentukan harga jual, dan melayani seluruh pembeli.'
  },
  {
    id: 'distributor-andal',
    icon: '🚚',
    name: 'DISTRIBUTOR ANDAL',
    description:
      'Berhasil mengirimkan seluruh 4 paket distribusi ke zona pasar tujuan dengan tepat.'
  },
  {
    id: 'sahabat-pasar',
    icon: '♻️',
    name: 'SAHABAT PASAR',
    description:
      'Mengumpulkan 6/6 sampah, memilah 6/6 sesuai kategori, dan menuntaskan tantangan kebersihan pasar.'
  },
  {
    id: 'pahlawan-murakata',
    icon: '🏆',
    name: 'PAHLAWAN MURAKATA',
    description:
      'Menuntaskan seluruh rangkaian petualangan ekonomi dan kebersihan di dunia Pasar Murakata.'
  }
];

export interface PasarCleanupState {
  missionStatus: Paket4MissionStatus;
  collectedTrash: Record<PasarTrashId, boolean>;
  sortedTrash: Record<PasarTrashId, boolean>;
  sortingWrongAttempts: number;
  challengeSolved: boolean;
  challengeChoiceIndex: number | null;
  challengeAttempts: number;
  completedAtIso: string | null;
}

export interface PasarFinalEvaluationState {
  economyQuestions: Record<
    EconomyQuestionId,
    {
      solved: boolean;
      choiceIndex: number | null;
      attempts: number;
    }
  >;
  reflections: [string, string, string];
  reflectionsSavedAtIso: string | null;
  completedAtIso: string | null;
}

export interface PasarScoreComponent {
  id: 'belanja' | 'perdagangan' | 'distribusi' | 'kebersihan' | 'pemahaman';
  label: string;
  icon: string;
  score: number;
  maxScore: number;
  detail: string;
}

export interface PasarFinalScoreBreakdown {
  totalScore: number;
  maxScore: number;
  predicate: string;
  components: PasarScoreComponent[];
}

export interface PasarEarnedBadgeView {
  spec: PasarBadgeSpec;
  earned: boolean;
}

export interface PasarMissionStatusSummary {
  id: string;
  label: string;
  done: boolean;
  statusText: string;
}

export interface PasarFinalSummary {
  playerName: string;
  allMissionsComplete: boolean;
  score: PasarFinalScoreBreakdown;
  badges: PasarEarnedBadgeView[];
  earnedBadgeCount: number;
  totalTradingTransactions: number;
  totalTradingRevenue: number;
  totalTradingCogs: number;
  totalTradingGrossProfit: number;
  deliveredPackagesCount: number;
  totalPackagesCount: number;
  collectedTrashCount: number;
  sortedTrashCount: number;
  totalTrashCount: number;
  cleanupChallengeSolved: boolean;
  economyQuestionsSolvedCount: number;
  totalEconomyQuestionsCount: number;
  missions: PasarMissionStatusSummary[];
  reflections: [string, string, string];
  reflectionsSavedAtIso: string | null;
}

export function getTrashItemById(id: PasarTrashId): PasarTrashItemSpec | undefined {
  return PASAR_TRASH_ITEMS.find((item) => item.id === id);
}

export function getTrashCategorySpec(cat: TrashCategoryId): TrashCategorySpec {
  return TRASH_CATEGORIES.find((c) => c.id === cat) ?? TRASH_CATEGORIES[0];
}

export function createEmptyTrashFlags(): Record<PasarTrashId, boolean> {
  return {
    'trash-sayur-organik': false,
    'trash-sayur-kertas': false,
    'trash-ikan-plastik': false,
    'trash-warung-organik': false,
    'trash-warung-plastik': false,
    'trash-grosir-kertas': false
  };
}

export function createFreshCleanupState(distributionCompleted: boolean): PasarCleanupState {
  return {
    missionStatus: distributionCompleted ? 'AVAILABLE' : 'LOCKED',
    collectedTrash: createEmptyTrashFlags(),
    sortedTrash: createEmptyTrashFlags(),
    sortingWrongAttempts: 0,
    challengeSolved: false,
    challengeChoiceIndex: null,
    challengeAttempts: 0,
    completedAtIso: null
  };
}

export function createFreshFinalEvaluationState(): PasarFinalEvaluationState {
  return {
    economyQuestions: {
      'eco-q1': { solved: false, choiceIndex: null, attempts: 0 },
      'eco-q2': { solved: false, choiceIndex: null, attempts: 0 }
    },
    reflections: ['', '', ''],
    reflectionsSavedAtIso: null,
    completedAtIso: null
  };
}

export function countCollectedTrash(cleanup: PasarCleanupState): number {
  return PASAR_TRASH_ITEMS.reduce(
    (acc, item) => acc + (cleanup.collectedTrash[item.id] ? 1 : 0),
    0
  );
}

export function countSortedTrash(cleanup: PasarCleanupState): number {
  return PASAR_TRASH_ITEMS.reduce(
    (acc, item) => acc + (cleanup.sortedTrash[item.id] ? 1 : 0),
    0
  );
}

export function countSolvedEconomyQuestions(finalEval: PasarFinalEvaluationState): number {
  return ECONOMY_UNDERSTANDING_QUESTIONS.reduce(
    (acc, q) => acc + (finalEval.economyQuestions[q.id]?.solved ? 1 : 0),
    0
  );
}

export function isCleanupFullyComplete(cleanup: PasarCleanupState): boolean {
  return (
    countCollectedTrash(cleanup) === PASAR_TRASH_ITEMS.length &&
    countSortedTrash(cleanup) === PASAR_TRASH_ITEMS.length &&
    cleanup.challengeSolved === true
  );
}

export function isAllPasarMissionsComplete(state: PasarEconomyState): boolean {
  return (
    state.missionStatus === 'COMPLETED' &&
    state.trading.missionStatus === 'COMPLETED' &&
    state.distribution.missionStatus === 'COMPLETED' &&
    state.cleanup.missionStatus === 'COMPLETED' &&
    isCleanupFullyComplete(state.cleanup) &&
    countSolvedEconomyQuestions(state.finalEval) === ECONOMY_UNDERSTANDING_QUESTIONS.length
  );
}

/**
 * Perhitungan deterministik Skor Akhir Pasar Murakata (0–100 poin).
 * Murni berbasis data aktual Paket 2, Paket 3, dan Paket 4 (terpisah total dari Meratus).
 * Tidak pernah menghukum keuntungan kecil jika proses berdagang dilakukan dengan benar.
 */
export function computePasarFinalScore(state: PasarEconomyState): PasarFinalScoreBreakdown {
  // 1. BELANJA CERDAS (Maksimum 25 poin)
  const locIds: PasarLocationId[] = [
    'sayur-buah',
    'ikan-hasil-bumi',
    'warung-makan',
    'grosir-distribusi'
  ];
  const validCompletedLocs = locIds.filter((locId) => {
    if (!state.completedLocations[locId]) return false;
    const tx = state.transactions.find((t) => t.locationId === locId);
    return Boolean(tx && tx.totalPaid > 0 && tx.items.length > 0);
  }).length;
  const belanjaLocPts = validCompletedLocs * 4; // 0..16

  const solvedComparisons = locIds.filter((locId) => state.comparisons[locId]?.solved).length;
  const belanjaComparePts = solvedComparisons; // 0..4

  const completedNumeracy = locIds.filter((locId) => state.numeracyStats[locId]?.completed).length;
  const belanjaNumeracyPts = Math.round((completedNumeracy / 4) * 5); // 0..5

  const belanjaScore = Math.min(25, belanjaLocPts + belanjaComparePts + belanjaNumeracyPts);

  // 2. SIMULASI PERDAGANGAN (Maksimum 25 poin)
  // Tidak pernah menghukum keuntungan kecil selama stok, harga jual, 4 pembeli, dan pencatatan profit valid!
  const hasRealStockPrepared =
    Object.values(state.trading.kioskStock).some((e) => e.qty > 0 && e.unitCost > 0) ||
    state.trading.salesHistory.length > 0;
  const tradingStockPts = hasRealStockPrepared ? 5 : 0;

  const hasProperSellingPrice =
    Object.values(state.trading.kioskStock).some(
      (e) => e.unitCost > 0 && e.sellingPrice >= e.unitCost
    ) ||
    state.trading.salesHistory.some((s) => s.unitCost > 0 && s.unitSellPrice >= s.unitCost);
  const tradingPricePts = hasProperSellingPrice ? 5 : 0;

  const servedCount = TRADING_BUYERS.filter((b) => state.trading.servedBuyers[b.id]).length;
  const buyerScoreTable = [0, 2, 5, 7, 10] as const;
  const tradingBuyersPts = buyerScoreTable[Math.min(4, Math.max(0, servedCount))];

  const allSalesProfitVerified =
    state.trading.salesHistory.length > 0 &&
    state.trading.salesHistory.every((s) => s.grossProfit === s.revenue - s.cogs);
  let tradingProfitPts = 0;
  if (allSalesProfitVerified) {
    tradingProfitPts += 3;
    if (servedCount === TRADING_BUYERS.length || state.trading.reflectionAnswered) {
      tradingProfitPts += 2;
    }
  }
  const tradingScore = Math.min(
    25,
    tradingStockPts + tradingPricePts + tradingBuyersPts + tradingProfitPts
  );

  // 3. DISTRIBUSI BARANG (Maksimum 20 poin — 5 poin per paket terkirim ke zona tepat)
  const deliveredCount = DISTRIBUTION_PACKAGES.filter(
    (p) => state.distribution.deliveredPackages[p.id]
  ).length;
  const distributionScore = Math.min(20, deliveredCount * 5);

  // 4. KEBERSIHAN PASAR (Maksimum 20 poin)
  const collectedCount = countCollectedTrash(state.cleanup);
  const sortedCount = countSortedTrash(state.cleanup);
  const challengePts = state.cleanup.challengeSolved ? 4 : 0;
  const cleanupCompletePts =
    state.cleanup.missionStatus === 'COMPLETED' && isCleanupFullyComplete(state.cleanup) ? 4 : 0;
  const cleanupScore = Math.min(20, collectedCount + sortedCount + challengePts + cleanupCompletePts);

  // 5. PEMAHAMAN EKONOMI (Maksimum 10 poin — 2 pertanyaan × 5 poin)
  const economyScore = ECONOMY_UNDERSTANDING_QUESTIONS.reduce(
    (sum, q) => sum + (state.finalEval.economyQuestions[q.id]?.solved ? q.points : 0),
    0
  );

  const totalScore = Math.max(
    0,
    Math.min(100, belanjaScore + tradingScore + distributionScore + cleanupScore + economyScore)
  );

  let predicate = 'TERUS BELAJAR EKONOMI BANUA';
  if (totalScore >= 90) {
    predicate = 'PAHLAWAN EKONOMI PASAR MURAKATA';
  } else if (totalScore >= 80) {
    predicate = 'WIRAUSAHA CERDAS BANUA';
  } else if (totalScore >= 65) {
    predicate = 'PENJELAJAH PASAR TERAMPIL';
  }

  const components: PasarScoreComponent[] = [
    {
      id: 'belanja',
      label: 'Belanja Cerdas',
      icon: '🛒',
      score: belanjaScore,
      maxScore: 25,
      detail: `${validCompletedLocs}/4 lokasi • ${solvedComparisons}/4 banding harga • ${completedNumeracy}/4 numerasi`
    },
    {
      id: 'perdagangan',
      label: 'Simulasi Perdagangan',
      icon: '🏪',
      score: tradingScore,
      maxScore: 25,
      detail: `${servedCount}/4 pembeli dilayani • ${state.trading.salesHistory.length} penjualan tercatat`
    },
    {
      id: 'distribusi',
      label: 'Distribusi Barang',
      icon: '🚚',
      score: distributionScore,
      maxScore: 20,
      detail: `${deliveredCount}/4 paket terkirim ke zona tujuan tepat`
    },
    {
      id: 'kebersihan',
      label: 'Kebersihan Pasar',
      icon: '♻️',
      score: cleanupScore,
      maxScore: 20,
      detail: `Terkumpul ${collectedCount}/6 • Terpilah ${sortedCount}/6 • Tantangan: ${state.cleanup.challengeSolved ? 'Benar' : 'Belum'}`
    },
    {
      id: 'pemahaman',
      label: 'Pemahaman Ekonomi',
      icon: '📘',
      score: economyScore,
      maxScore: 10,
      detail: `${countSolvedEconomyQuestions(state.finalEval)}/${ECONOMY_UNDERSTANDING_QUESTIONS.length} soal evaluasi terjawab tepat`
    }
  ];

  return {
    totalScore,
    maxScore: 100,
    predicate,
    components
  };
}

/**
 * Menentukan 5 badge penghargaan Pasar Murakata secara deterministik dari progres aktual.
 * Setiap badge diberikan SATU KALI hanya ketika syarat nyatanya terpenuhi.
 */
export function computeEarnedPasarBadges(state: PasarEconomyState): PasarEarnedBadgeView[] {
  const earnedMap: Record<PasarBadgeId, boolean> = {
    'pembeli-cerdas': state.missionStatus === 'COMPLETED',
    'pedagang-cilik':
      state.trading.missionStatus === 'COMPLETED' &&
      TRADING_BUYERS.every((b) => state.trading.servedBuyers[b.id]),
    'distributor-andal':
      state.distribution.missionStatus === 'COMPLETED' &&
      DISTRIBUTION_PACKAGES.every((p) => state.distribution.deliveredPackages[p.id]),
    'sahabat-pasar':
      state.cleanup.missionStatus === 'COMPLETED' && isCleanupFullyComplete(state.cleanup),
    'pahlawan-murakata': isAllPasarMissionsComplete(state)
  };

  return PASAR_BADGE_SPECS.map((spec) => ({
    spec,
    earned: earnedMap[spec.id]
  }));
}

export function buildPasarFinalSummary(
  state: PasarEconomyState,
  playerName: string
): PasarFinalSummary {
  const score = computePasarFinalScore(state);
  const badges = computeEarnedPasarBadges(state);
  const earnedBadgeCount = badges.filter((b) => b.earned).length;
  const deliveredPackagesCount = DISTRIBUTION_PACKAGES.filter(
    (p) => state.distribution.deliveredPackages[p.id]
  ).length;
  const collectedTrashCount = countCollectedTrash(state.cleanup);
  const sortedTrashCount = countSortedTrash(state.cleanup);
  const ecoSolved = countSolvedEconomyQuestions(state.finalEval);
  const allComplete = isAllPasarMissionsComplete(state);

  const missions: PasarMissionStatusSummary[] = [
    {
      id: 'belanja',
      label: 'Misi Belanja Cerdas Rp200.000 (4 Lokasi)',
      done: state.missionStatus === 'COMPLETED',
      statusText: state.missionStatus === 'COMPLETED' ? 'SELESAI' : 'BELUM SELESAI'
    },
    {
      id: 'perdagangan',
      label: 'Simulasi Pedagang Cilik (4 Pembeli)',
      done: state.trading.missionStatus === 'COMPLETED',
      statusText:
        state.trading.missionStatus === 'COMPLETED'
          ? 'SELESAI'
          : `${TRADING_BUYERS.filter((b) => state.trading.servedBuyers[b.id]).length}/4 PEMBELI`
    },
    {
      id: 'distribusi',
      label: 'Misi Distribusi Barang (4 Paket)',
      done: state.distribution.missionStatus === 'COMPLETED',
      statusText:
        state.distribution.missionStatus === 'COMPLETED'
          ? 'SELESAI'
          : `${deliveredPackagesCount}/4 PAKET`
    },
    {
      id: 'kebersihan',
      label: 'Misi Pasar Bersih & Tertib (6 Sampah + Pemilahan + Keputusan)',
      done: state.cleanup.missionStatus === 'COMPLETED' && isCleanupFullyComplete(state.cleanup),
      statusText:
        state.cleanup.missionStatus === 'COMPLETED' && isCleanupFullyComplete(state.cleanup)
          ? 'SELESAI'
          : `KUMPUL ${collectedTrashCount}/6 • PILAH ${sortedTrashCount}/6`
    },
    {
      id: 'pemahaman',
      label: 'Evaluasi Pemahaman Ekonomi (2 Pertanyaan)',
      done: ecoSolved === ECONOMY_UNDERSTANDING_QUESTIONS.length,
      statusText:
        ecoSolved === ECONOMY_UNDERSTANDING_QUESTIONS.length
          ? 'SELESAI'
          : `${ecoSolved}/${ECONOMY_UNDERSTANDING_QUESTIONS.length} SOAL`
    }
  ];

  return {
    playerName: playerName.trim() || 'Penjelajah Murakata',
    allMissionsComplete: allComplete,
    score,
    badges,
    earnedBadgeCount,
    totalTradingTransactions: state.trading.salesHistory.length,
    totalTradingRevenue: state.trading.totalRevenue,
    totalTradingCogs: state.trading.totalCogs,
    totalTradingGrossProfit: state.trading.totalGrossProfit,
    deliveredPackagesCount,
    totalPackagesCount: DISTRIBUTION_PACKAGES.length,
    collectedTrashCount,
    sortedTrashCount,
    totalTrashCount: PASAR_TRASH_ITEMS.length,
    cleanupChallengeSolved: state.cleanup.challengeSolved,
    economyQuestionsSolvedCount: ecoSolved,
    totalEconomyQuestionsCount: ECONOMY_UNDERSTANDING_QUESTIONS.length,
    missions,
    reflections: [...state.finalEval.reflections] as [string, string, string],
    reflectionsSavedAtIso: state.finalEval.reflectionsSavedAtIso
  };
}
