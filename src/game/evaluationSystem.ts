import type { RecoveryStage } from './meratusWorldBuilder';

export const EVALUATION_STORAGE_KEY = 'murakata_quest_04i_evaluation_v1';
export const DEFAULT_PLAYER_NAME = 'Petualang Murakata';

export type BadgeId =
  | 'PENANAM_POHON'
  | 'SAHABAT_HUTAN'
  | 'PENJAGA_SUNGAI'
  | 'PEMIKIR_CERDAS'
  | 'PAHLAWAN_MURAKATA';

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  icon: string;
  description: string;
  requirementLabel: string;
}

export interface BadgeRecord extends BadgeDefinition {
  earned: boolean;
  earnedAt: string | null;
}

export interface EvaluationScores {
  literacy: number;
  numeracy: number;
  criticalThinking: number;
  plantingCare: number;
  environmentalCare: number;
  total: number;
  details: {
    literacyFirstTry: number;
    literacyTotal: number;
    numeracyFirstTry: number;
    numeracyTotal: number;
    criticalPointsRaw: number;
    criticalMax: number;
    plantedCount: number;
    grownCount: number;
    trashCount: number;
    sortingFirstTry: number;
    habitatRestored: boolean;
    habitatResponsible: boolean;
  };
}

export interface ReflectionAnswers {
  newKnowledge: string;
  hardestChallenge: string;
  realAction: string;
  updatedAt: string | null;
}

export interface MissionCompletionSummary {
  missionAccepted: boolean;
  literacyNumeracy04b: boolean;
  criticalDecision04c: boolean;
  resourceCollection04d: boolean;
  treePlanting04e: boolean;
  plantCare04f: boolean;
  riverCleaningG1: boolean;
  wasteSortingAndEduG2: boolean;
  habitatRestorationG3: boolean;
  allMainMissionsCompleted: boolean;
}

export interface GameResultRecord {
  version: string;
  playerName: string;
  finalScore: number;
  scoreBreakdown: EvaluationScores;
  badges: BadgeRecord[];
  earnedBadgeIds: BadgeId[];
  missionStatus: MissionCompletionSummary;
  finalEnvironmentStatus: {
    stage: RecoveryStage;
    stageLabel: 'Rusak' | 'Mulai Pulih' | 'Pulih';
    recoveryScore: number;
    message: string;
  };
  reflection: ReflectionAnswers;
  completedAt: string | null;
  updatedAt: string;
}

export interface QuestionAttemptSnapshot {
  answeredCorrectly: boolean;
  wrongAttempts: number;
}

export interface EvaluationSnapshotInput {
  playerName: string;
  missionAccepted: boolean;
  build04bCompleted: boolean;
  build04cCompleted: boolean;
  selectedPlantingAreaIsA: boolean;
  build04dCompleted: boolean;
  build04eCompleted: boolean;
  build04fCompleted: boolean;
  plantedPlotsCount: number;
  grownPlotsCount: number;
  recoveryPlantingScore: number; // 0..30 dari BUILD 0.4H
  recoveryCareScore: number; // 0..30 dari BUILD 0.4H
  recoveryTotalScore: number; // 0..100 dari BUILD 0.4H
  recoveryStage: RecoveryStage;
  recoveryStageLabel: 'Rusak' | 'Mulai Pulih' | 'Pulih';
  recoveryMessage: string;
  challenge04bLiteracyAttempts: QuestionAttemptSnapshot[]; // 3 soal
  challenge04bNumeracyAttempts: QuestionAttemptSnapshot[]; // 3 soal
  critical04cAttempts: QuestionAttemptSnapshot[]; // 3 soal
  finalAreaDecisionWrongAttempts: number;
  g1Completed: boolean;
  trashCollectedCount: number;
  sortingCompleted: boolean;
  sortingCorrectCount: number;
  g2Completed: boolean;
  envSortingAttempts: QuestionAttemptSnapshot[]; // 5 item
  envLiteracyAttempts: QuestionAttemptSnapshot[]; // 3 soal
  envNumeracyAttempts: QuestionAttemptSnapshot[]; // 4 soal
  habitatIdentificationDone: boolean;
  habitatIdWrongAttempts: number;
  habitatDecisionChoice: 'A' | 'B' | 'C' | 'D' | null;
  habitatInitialDecisionChoice: 'A' | 'B' | 'C' | 'D' | null;
  habitatDecisionResponsible: boolean;
  g3Completed: boolean;
  build04gCompleted: boolean;
}

export const BADGE_CATALOG: readonly BadgeDefinition[] = [
  {
    id: 'PENANAM_POHON',
    name: 'PENANAM POHON',
    icon: '🌱',
    description: 'Berhasil menanam seluruh 6 petak pohon di Lembah Hijau (Area A) Meratus.',
    requirementLabel: 'Selesaikan misi penanaman 6 petak pohon'
  },
  {
    id: 'SAHABAT_HUTAN',
    name: 'SAHABAT HUTAN',
    icon: '🌳',
    description: 'Berhasil menyiram dan merawat seluruh 6 tanaman hingga tumbuh besar dan subur.',
    requirementLabel: 'Selesaikan misi perawatan 6 tanaman'
  },
  {
    id: 'PENJAGA_SUNGAI',
    name: 'PENJAGA SUNGAI',
    icon: '💧',
    description: 'Berhasil membersihkan 5 sampah Sungai Meratus dan memilahnya dengan tepat.',
    requirementLabel: 'Selesaikan pembersihan sungai & pemilahan sampah'
  },
  {
    id: 'PEMIKIR_CERDAS',
    name: 'PEMIKIR CERDAS',
    icon: '🧠',
    description:
      'Berhasil menuntaskan tantangan literasi, numerasi, dan berpikir kritis Bumi Murakata.',
    requirementLabel: 'Selesaikan tantangan literasi, numerasi & berpikir kritis'
  },
  {
    id: 'PAHLAWAN_MURAKATA',
    name: 'PAHLAWAN MURAKATA',
    icon: '🏆',
    description:
      'Menuntaskan seluruh rangkaian misi utama untuk menjaga kelestarian alam Meratus.',
    requirementLabel: 'Selesaikan seluruh rangkaian misi utama'
  }
];

export interface ReflectionQuestionConfig {
  id: 'q1' | 'q2' | 'q3';
  field: 'newKnowledge' | 'hardestChallenge' | 'realAction';
  question: string;
  presets: string[];
}

export const REFLECTION_QUESTIONS: readonly ReflectionQuestionConfig[] = [
  {
    id: 'q1',
    field: 'newKnowledge',
    question: '1. Apa pengetahuan baru yang kamu dapatkan tentang lingkungan Meratus?',
    presets: [
      'Pohon dan akar membantu mencegah erosi serta menjaga ketersediaan air.',
      'Sampah plastik sulit terurai dan dapat mencemari Sungai Meratus.',
      'Pemilihan lokasi tanam yang subur, datar, dan dekat air sangat penting.'
    ]
  },
  {
    id: 'q2',
    field: 'hardestChallenge',
    question: '2. Tantangan apa yang paling sulit kamu selesaikan?',
    presets: [
      'Menghitung kebutuhan bibit dan air pada tantangan numerasi.',
      'Menemukan seluruh paket bibit, air tambahan, dan sampah di sekitar Meratus.',
      'Menganalisis lokasi terbaik dan mengambil keputusan pemulihan habitat.'
    ]
  },
  {
    id: 'q3',
    field: 'realAction',
    question: '3. Apa tindakan nyata yang bisa kamu lakukan untuk menjaga lingkungan di sekitarmu?',
    presets: [
      'Memilah sampah plastik, kertas, dan organik serta tidak membuang sampah ke sungai.',
      'Menanam dan merawat tanaman di rumah atau sekolah secara rutin.',
      'Mengajak teman dan keluarga menghemat air serta menjaga kebersihan lingkungan.'
    ]
  }
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function countFirstTryCorrect(attempts: QuestionAttemptSnapshot[]): number {
  let count = 0;
  for (let i = 0; i < attempts.length; i++) {
    if (attempts[i].answeredCorrectly && attempts[i].wrongAttempts === 0) {
      count++;
    }
  }
  return count;
}

export function sanitizePlayerName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return cleaned || DEFAULT_PLAYER_NAME;
}

export function buildMissionCompletionSummary(
  input: EvaluationSnapshotInput
): MissionCompletionSummary {
  const treePlanting04e = input.build04eCompleted && input.plantedPlotsCount >= 6;
  const plantCare04f = input.build04fCompleted && input.grownPlotsCount >= 6;
  const riverCleaningG1 = input.g1Completed && input.trashCollectedCount >= 5;
  const wasteSortingAndEduG2 =
    input.g2Completed && input.sortingCompleted && input.sortingCorrectCount >= 5;
  const habitatRestorationG3 =
    input.g3Completed && input.habitatIdentificationDone && input.habitatDecisionChoice !== null;

  const allMainMissionsCompleted =
    input.missionAccepted &&
    input.build04bCompleted &&
    input.build04cCompleted &&
    input.selectedPlantingAreaIsA &&
    input.build04dCompleted &&
    treePlanting04e &&
    plantCare04f &&
    riverCleaningG1 &&
    wasteSortingAndEduG2 &&
    habitatRestorationG3 &&
    input.build04gCompleted;

  return {
    missionAccepted: input.missionAccepted,
    literacyNumeracy04b: input.build04bCompleted,
    criticalDecision04c: input.build04cCompleted && input.selectedPlantingAreaIsA,
    resourceCollection04d: input.build04dCompleted,
    treePlanting04e,
    plantCare04f,
    riverCleaningG1,
    wasteSortingAndEduG2,
    habitatRestorationG3,
    allMainMissionsCompleted
  };
}

export function areAllMainMissionsCompleted(input: EvaluationSnapshotInput): boolean {
  return buildMissionCompletionSummary(input).allMainMissionsCompleted;
}

/**
 * Fungsi murni & idempoten untuk menghitung Skor Akhir (maks 100 poin):
 * 1. Literasi (maks 20): 6 soal aktual (3 soal 0.4B + 3 soal G-2), dihitung dari jawaban benar tanpa salah.
 * 2. Numerasi (maks 20): 7 soal aktual (3 soal 0.4B + 4 soal G-2), dihitung dari jawaban benar tanpa salah.
 * 3. Berpikir Kritis (maks 20): 3 soal 0.4C (x4 = 12) + Keputusan Area A 0.4C (4) + Identifikasi Habitat G-3 (2) + Keputusan Bijak G-3 (2).
 * 4. Penanaman & Perawatan (maks 20): Dikonversi langsung dari skor aktual BUILD 0.4H (plantingScore 0..30 + careScore 0..30 = 0..60).
 * 5. Kepedulian Lingkungan (maks 20): Sampah sungai (5 x 2 = 10) + Pemilahan benar percobaan pertama (5 x 1 = 5) + Pemulihan habitat G-3 (3) + Keputusan ramah lingkungan (2).
 */
export function calculateFinalEvaluationScores(input: EvaluationSnapshotInput): EvaluationScores {
  // 1. Literasi (maks 20)
  const litAttempts = [...input.challenge04bLiteracyAttempts, ...input.envLiteracyAttempts];
  const literacyTotal = Math.max(1, litAttempts.length); // 6 soal
  const literacyFirstTry = countFirstTryCorrect(litAttempts);
  const literacy = clamp(Math.round((literacyFirstTry / literacyTotal) * 20), 0, 20);

  // 2. Numerasi (maks 20)
  const numAttempts = [...input.challenge04bNumeracyAttempts, ...input.envNumeracyAttempts];
  const numeracyTotal = Math.max(1, numAttempts.length); // 7 soal
  const numeracyFirstTry = countFirstTryCorrect(numAttempts);
  const numeracy = clamp(Math.round((numeracyFirstTry / numeracyTotal) * 20), 0, 20);

  // 3. Berpikir Kritis (maks 20)
  const ctQuizFirstTry = countFirstTryCorrect(input.critical04cAttempts); // 0..3 -> x4 = 0..12
  const areaDecisionPts =
    input.build04cCompleted &&
    input.selectedPlantingAreaIsA &&
    input.finalAreaDecisionWrongAttempts === 0
      ? 4
      : 0;
  const habitatIdPts =
    input.habitatIdentificationDone && input.habitatIdWrongAttempts === 0 ? 2 : 0;
  const habitatDecisionPts =
    input.g3Completed &&
    input.habitatInitialDecisionChoice === 'B' &&
    input.habitatDecisionResponsible
      ? 2
      : 0;
  const criticalPointsRaw = ctQuizFirstTry * 4 + areaDecisionPts + habitatIdPts + habitatDecisionPts;
  const criticalThinking = clamp(criticalPointsRaw, 0, 20);

  // 4. Penanaman dan Perawatan (maks 20 — menggunakan skor komponen BUILD 0.4H tanpa sistem paralel)
  const recoveryPlantCareRaw =
    clamp(input.recoveryPlantingScore, 0, 30) + clamp(input.recoveryCareScore, 0, 30);
  const plantingCare = clamp(Math.round((recoveryPlantCareRaw / 60) * 20), 0, 20);

  // 5. Kepedulian Lingkungan (maks 20)
  const trashCount = clamp(input.trashCollectedCount, 0, 5);
  const sortingFirstTry = countFirstTryCorrect(input.envSortingAttempts);
  const trashPts = trashCount * 2; // maks 10
  const sortingPts = clamp(sortingFirstTry, 0, 5); // maks 5
  const habitatRestorePts = input.g3Completed ? 3 : 0; // maks 3
  const habitatStewardPts = input.g3Completed && input.habitatDecisionResponsible ? 2 : 0; // maks 2
  const environmentalCare = clamp(trashPts + sortingPts + habitatRestorePts + habitatStewardPts, 0, 20);

  const total = clamp(
    literacy + numeracy + criticalThinking + plantingCare + environmentalCare,
    0,
    100
  );

  return {
    literacy,
    numeracy,
    criticalThinking,
    plantingCare,
    environmentalCare,
    total,
    details: {
      literacyFirstTry,
      literacyTotal: litAttempts.length,
      numeracyFirstTry,
      numeracyTotal: numAttempts.length,
      criticalPointsRaw,
      criticalMax: 20,
      plantedCount: clamp(input.plantedPlotsCount, 0, 6),
      grownCount: clamp(input.grownPlotsCount, 0, 6),
      trashCount,
      sortingFirstTry,
      habitatRestored: input.g3Completed,
      habitatResponsible: input.g3Completed && input.habitatDecisionResponsible
    }
  };
}

/**
 * Evaluasi 5 badge secara deterministik & anti-duplikasi.
 * Badge hanya diberikan ketika syarat aktual terpenuhi dan tiap badge hanya dicatat satu kali.
 */
export function evaluateBadges(
  input: EvaluationSnapshotInput,
  earnedTimestamps: Partial<Record<BadgeId, string>>
): {
  badges: BadgeRecord[];
  earnedBadgeIds: BadgeId[];
  newlyEarned: BadgeDefinition[];
} {
  const summary = buildMissionCompletionSummary(input);

  const conditionMap: Record<BadgeId, boolean> = {
    PENANAM_POHON: summary.treePlanting04e,
    SAHABAT_HUTAN: summary.plantCare04f,
    PENJAGA_SUNGAI: summary.riverCleaningG1 && summary.wasteSortingAndEduG2,
    PEMIKIR_CERDAS:
      summary.literacyNumeracy04b &&
      summary.criticalDecision04c &&
      summary.wasteSortingAndEduG2 &&
      summary.habitatRestorationG3,
    PAHLAWAN_MURAKATA: summary.allMainMissionsCompleted
  };

  const nowIso = new Date().toISOString();
  const badges: BadgeRecord[] = [];
  const earnedBadgeIds: BadgeId[] = [];
  const newlyEarned: BadgeDefinition[] = [];

  for (let i = 0; i < BADGE_CATALOG.length; i++) {
    const def = BADGE_CATALOG[i];
    const unlocked = conditionMap[def.id];
    let earnedAt: string | null = null;

    if (unlocked) {
      if (!earnedTimestamps[def.id]) {
        earnedTimestamps[def.id] = nowIso;
        newlyEarned.push(def);
      }
      earnedAt = earnedTimestamps[def.id] || nowIso;
      earnedBadgeIds.push(def.id);
    }

    badges.push({
      ...def,
      earned: unlocked,
      earnedAt
    });
  }

  return { badges, earnedBadgeIds, newlyEarned };
}

export function buildGameResultRecord(
  input: EvaluationSnapshotInput,
  earnedTimestamps: Partial<Record<BadgeId, string>>,
  reflection: ReflectionAnswers,
  completedAt: string | null
): {
  record: GameResultRecord;
  newlyEarned: BadgeDefinition[];
} {
  const scoreBreakdown = calculateFinalEvaluationScores(input);
  const missionStatus = buildMissionCompletionSummary(input);
  const { badges, earnedBadgeIds, newlyEarned } = evaluateBadges(input, earnedTimestamps);

  const record: GameResultRecord = {
    version: '0.4I',
    playerName: sanitizePlayerName(input.playerName),
    finalScore: scoreBreakdown.total,
    scoreBreakdown,
    badges,
    earnedBadgeIds,
    missionStatus,
    finalEnvironmentStatus: {
      stage: input.recoveryStage,
      stageLabel: input.recoveryStageLabel,
      recoveryScore: clamp(input.recoveryTotalScore, 0, 100),
      message: input.recoveryMessage
    },
    reflection: {
      newKnowledge: reflection.newKnowledge.trim(),
      hardestChallenge: reflection.hardestChallenge.trim(),
      realAction: reflection.realAction.trim(),
      updatedAt: reflection.updatedAt
    },
    completedAt,
    updatedAt: new Date().toISOString()
  };

  return { record, newlyEarned };
}

export function loadStoredEvaluationRecord(): GameResultRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(EVALUATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameResultRecord> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const reflectionRaw = parsed.reflection;
    const safeReflection: ReflectionAnswers = {
      newKnowledge: typeof reflectionRaw?.newKnowledge === 'string' ? reflectionRaw.newKnowledge : '',
      hardestChallenge:
        typeof reflectionRaw?.hardestChallenge === 'string' ? reflectionRaw.hardestChallenge : '',
      realAction: typeof reflectionRaw?.realAction === 'string' ? reflectionRaw.realAction : '',
      updatedAt: typeof reflectionRaw?.updatedAt === 'string' ? reflectionRaw.updatedAt : null
    };

    const safeBadges: BadgeRecord[] = BADGE_CATALOG.map((def) => {
      const saved = Array.isArray(parsed.badges)
        ? parsed.badges.find((b) => b && b.id === def.id)
        : undefined;
      return {
        ...def,
        earned: Boolean(saved?.earned),
        earnedAt: typeof saved?.earnedAt === 'string' ? saved.earnedAt : null
      };
    });

    const earnedBadgeIds = safeBadges.filter((b) => b.earned).map((b) => b.id);

    const sb = parsed.scoreBreakdown;
    const safeScores: EvaluationScores = {
      literacy: clamp(Number(sb?.literacy) || 0, 0, 20),
      numeracy: clamp(Number(sb?.numeracy) || 0, 0, 20),
      criticalThinking: clamp(Number(sb?.criticalThinking) || 0, 0, 20),
      plantingCare: clamp(Number(sb?.plantingCare) || 0, 0, 20),
      environmentalCare: clamp(Number(sb?.environmentalCare) || 0, 0, 20),
      total: clamp(Number(parsed.finalScore) || 0, 0, 100),
      details: {
        literacyFirstTry: Number(sb?.details?.literacyFirstTry) || 0,
        literacyTotal: Number(sb?.details?.literacyTotal) || 6,
        numeracyFirstTry: Number(sb?.details?.numeracyFirstTry) || 0,
        numeracyTotal: Number(sb?.details?.numeracyTotal) || 7,
        criticalPointsRaw: Number(sb?.details?.criticalPointsRaw) || 0,
        criticalMax: 20,
        plantedCount: Number(sb?.details?.plantedCount) || 0,
        grownCount: Number(sb?.details?.grownCount) || 0,
        trashCount: Number(sb?.details?.trashCount) || 0,
        sortingFirstTry: Number(sb?.details?.sortingFirstTry) || 0,
        habitatRestored: Boolean(sb?.details?.habitatRestored),
        habitatResponsible: Boolean(sb?.details?.habitatResponsible)
      }
    };

    const ms = parsed.missionStatus;
    const envSt = parsed.finalEnvironmentStatus;
    const stage: RecoveryStage =
      envSt?.stage === 'PULIH' || envSt?.stage === 'MULAI_PULIH' ? envSt.stage : 'RUSAK';
    const stageLabel: 'Rusak' | 'Mulai Pulih' | 'Pulih' =
      stage === 'PULIH' ? 'Pulih' : stage === 'MULAI_PULIH' ? 'Mulai Pulih' : 'Rusak';

    return {
      version: typeof parsed.version === 'string' ? parsed.version : '0.4I',
      playerName: sanitizePlayerName(parsed.playerName),
      finalScore: safeScores.total,
      scoreBreakdown: safeScores,
      badges: safeBadges,
      earnedBadgeIds,
      missionStatus: {
        missionAccepted: Boolean(ms?.missionAccepted),
        literacyNumeracy04b: Boolean(ms?.literacyNumeracy04b),
        criticalDecision04c: Boolean(ms?.criticalDecision04c),
        resourceCollection04d: Boolean(ms?.resourceCollection04d),
        treePlanting04e: Boolean(ms?.treePlanting04e),
        plantCare04f: Boolean(ms?.plantCare04f),
        riverCleaningG1: Boolean(ms?.riverCleaningG1),
        wasteSortingAndEduG2: Boolean(ms?.wasteSortingAndEduG2),
        habitatRestorationG3: Boolean(ms?.habitatRestorationG3),
        allMainMissionsCompleted: Boolean(ms?.allMainMissionsCompleted)
      },
      finalEnvironmentStatus: {
        stage,
        stageLabel,
        recoveryScore: clamp(Number(envSt?.recoveryScore) || 0, 0, 100),
        message: typeof envSt?.message === 'string' ? envSt.message : ''
      },
      reflection: safeReflection,
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
    };
  } catch {
    return null;
  }
}

export function saveEvaluationRecord(record: GameResultRecord): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(EVALUATION_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
