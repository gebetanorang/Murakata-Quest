import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CameraController } from './camera';
import { GAME_CONFIG, type WorldId } from './config';
import { InputController } from './input';
import {
  MeratusWorldBuilder,
  type AreaKey,
  type CollectibleItem,
  type LocationBoard,
  type PlantingPlotRef,
  type PlantingPlotStatus,
  type RecoveryStage,
  type RiverTrashItem
} from './meratusWorldBuilder';
import { HubMusicController } from './hubMusic';
import {
  PENJAGA_PASAR_MISSION_DIALOG,
  PasarEconomyManager,
  formatRupiah,
  getLocationByMerchantRole
} from './pasarEconomy';
import { PasarEconomyUI } from './pasarEconomyUI';
import type { PasarNpcRef } from './pasarNpcBuilder';
import {
  DISTRIBUTION_MISSION_DIALOG,
  TRADING_MISSION_DIALOG,
  getBuyerByLinkedNpcId
} from './pasarPaket3';
import {
  getActivePasarInteractivePoints,
  type PasarInteractivePoint
} from './pasarPaket3Props';
import { CLEANUP_MISSION_DIALOG } from './pasarPaket4';
import {
  getActivePasarPaket4Points,
  type PasarPaket4InteractivePoint
} from './pasarPaket4Props';
import { PasarWorldBuilder } from './pasarWorldBuilder';
import { PhysicsSystem } from './physics';
import { PlayerAvatar } from './player';
import { SoundManager } from './sound';
import { TerrainMath } from './terrain';
import { UIManager } from './uiManager';
import { WorldBuilder, type PortalZone } from './worldBuilder';
import {
  isWorldFeatureAllowed,
  resolveWorldMissionVisibility,
  type WorldMissionVisibility
} from './worldMissionScope';
import {
  DEFAULT_PLAYER_NAME,
  REFLECTION_QUESTIONS,
  buildGameResultRecord,
  loadStoredEvaluationRecord,
  sanitizePlayerName,
  saveEvaluationRecord,
  type BadgeId,
  type EvaluationSnapshotInput,
  type GameResultRecord,
  type ReflectionAnswers
} from './evaluationSystem';

type ActiveWorldBuilder = WorldBuilder | MeratusWorldBuilder | PasarWorldBuilder;

interface WorldEntry {
  id: WorldId;
  builder: ActiveWorldBuilder;
  physics: PhysicsSystem;
}

interface MissionState {
  status: 'NOT_STARTED' | 'ACCEPTED';
  missionName: string;
  npcMissionGiven: boolean;
  literacyScore: number;
  numeracyScore: number;
  build04bCompleted: boolean;
  visitedLocations: Record<AreaKey, boolean>;
  criticalQuizScore: number;
  selectedPlantingArea: AreaKey | null;
  build04cCompleted: boolean;
  seeds: number;
  water: number;
  seedPacketsCollected: number;
  extraWaterCollected: boolean;
  collectedSeedIds: Record<string, boolean>;
  build04dCompleted: boolean;
  plantingPlots: Record<string, PlantingPlotStatus>;
  plantedPlotsCount: number;
  wateredPlotsCount: number;
  grownPlotsCount: number;
  caredPlotsCount: number;
  build04eCompleted: boolean;
  build04fCompleted: boolean;
}

interface EnvMissionState {
  collectedTrashIds: Record<string, boolean>;
  trashCollectedCount: number;
  g1Completed: boolean;
  sortingCompleted: boolean;
  sortingCorrectCount: number;
  envLiteracyScore: number;
  envLiteracyMax: number;
  envNumeracyScore: number;
  envNumeracyMax: number;
  g2Completed: boolean;
  habitatIdentificationDone: boolean;
  habitatDecisionChoice: 'A' | 'B' | 'C' | null;
  habitatInitialDecisionChoice: 'A' | 'B' | 'C' | null;
  habitatDecisionLabel: string;
  habitatDecisionResponsible: boolean;
  g3Completed: boolean;
  build04gCompleted: boolean;
}

interface MeratusRecoveryState {
  plantingScore: number;
  careScore: number;
  riverScore: number;
  understandingScore: number;
  totalScore: number;
  stage: RecoveryStage;
  stageLabel: 'Rusak' | 'Mulai Pulih' | 'Pulih';
  message: string;
  plantedCount: number;
  wateredOnlyCount: number;
  grownCount: number;
  trashCount: number;
  sortingCount: number;
}

interface ChallengeQuestion {
  id: string;
  stage: 'literacy' | 'numeracy';
  stageLabel: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint1: string;
  hint2: string;
  explanation: string;
}

interface CriticalQuestion {
  id: string;
  stageLabel: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint1: string;
  hint2: string;
  explanation: string;
}

interface QuestionAttemptState {
  answeredCorrectly: boolean;
  wrongAttempts: number;
  wrongOptions: Record<number, boolean>;
}

interface EnvEduQuestion {
  id: string;
  stage: 'sorting' | 'literacy' | 'numeracy';
  stageLabel: string;
  refTitle: string;
  refBody: string;
  showDataGrid?: boolean;
  question: string;
  options: string[];
  correctIndex: number;
  wrongFeedbacks: string[];
  correctExplanation: string;
}

interface PlantInspectionRecord {
  plotId: string;
  plantNumber: string;
  plantName: string;
  plotName: string;
  plantingStatus: PlantingPlotStatus;
  plantingStatusLabel: string;
  conditionLabel: string;
  waterNeedStatusLabel: string;
  waterNeededLiters: number;
  waterAvailableLiters: number;
  careInfo: string;
  actionHint: string;
  canWater: boolean;
  canCompleteGrowth: boolean;
  needsWaterCare: boolean;
  waterCareAmount: number;
  growthStage: 'EMPTY' | 'SPROUT' | 'THIRSTY' | 'YOUNG_TREE' | 'GROWN_TREE';
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  } catch {
    return false;
  }
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh | THREE.Points | THREE.Line;
    if (meshLike.geometry) {
      geometries.add(meshLike.geometry);
    }
    const mat = meshLike.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((mat) => {
    const record = mat as unknown as Record<string, unknown>;
    const texKeys = [
      'map',
      'alphaMap',
      'aoMap',
      'bumpMap',
      'emissiveMap',
      'envMap',
      'lightMap',
      'metalnessMap',
      'normalMap',
      'roughnessMap'
    ];
    for (const key of texKeys) {
      const candidate = record[key];
      if (candidate instanceof THREE.Texture) {
        textures.add(candidate);
      }
    }
    mat.dispose();
  });

  textures.forEach((tex) => tex.dispose());
  geometries.forEach((geo) => geo.dispose());
}

export class MurakataQuestGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly cleanups: Array<() => void> = [];
  private readonly timers = new Set<number>();

  private isDisposed = false;
  private isContextLost = false;
  private isSoftwareGl = false;
  private maxAnisotropy = 4;
  private rafId: number | null = null;
  private gl2: WebGL2RenderingContext | null = null;

  private isStarted = false;
  private isPaused = false;
  private isTransitioning = false;
  private elapsedTime = 0;
  private lastFrameTime = performance.now();

  private activePortalId: string | null = null;
  private nearbyInteractivePortal: PortalZone | null = null;
  private nearbyNpc = false;
  private nearbyPasarNpc: PasarNpcRef | null = null;
  private nearbyPasarPoint: PasarInteractivePoint | PasarPaket4InteractivePoint | null = null;
  private nearbyLocationBoard: LocationBoard | null = null;
  private nearbyCollectible: CollectibleItem | null = null;
  private nearbyPlantingPlot: PlantingPlotRef | null = null;
  private nearbyRiverTrash: RiverTrashItem | null = null;
  private nearbyHabitatZone = false;
  private isProcessingPlotAction = false;
  private isProcessingCareAction = false;
  private isProcessingTrashAction = false;
  private readonly seedsPerPlot = 4;
  private readonly waterPerPlant = 2;

  private activeWorldId: WorldId = 'hub';
  private worlds: Partial<Record<WorldId, WorldEntry>> = {};
  private world!: ActiveWorldBuilder;
  private physics!: PhysicsSystem;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private sound!: SoundManager;
  private hubMusic!: HubMusicController;
  private player!: PlayerAvatar;
  private cameraCtrl!: CameraController;
  private ui!: UIManager;
  private input!: InputController;

  // BUILD 0.4A, 0.4B, 0.4C, 0.4D & 0.4E: State Misi Penyelamat Hutan Meratus
  private readonly missionState: MissionState = {
    status: 'NOT_STARTED',
    missionName: 'PENYELAMAT HUTAN MERATUS',
    npcMissionGiven: false,
    literacyScore: 0,
    numeracyScore: 0,
    build04bCompleted: false,
    visitedLocations: { A: false, B: false, C: false },
    criticalQuizScore: 0,
    selectedPlantingArea: null,
    build04cCompleted: false,
    seeds: 0,
    water: 15,
    seedPacketsCollected: 0,
    extraWaterCollected: false,
    collectedSeedIds: {},
    build04dCompleted: false,
    plantingPlots: {
      'plot-01': 'KOSONG',
      'plot-02': 'KOSONG',
      'plot-03': 'KOSONG',
      'plot-04': 'KOSONG',
      'plot-05': 'KOSONG',
      'plot-06': 'KOSONG'
    },
    plantedPlotsCount: 0,
    wateredPlotsCount: 0,
    grownPlotsCount: 0,
    caredPlotsCount: 0,
    build04eCompleted: false,
    build04fCompleted: false
  };

  // BUILD 0.4G: State Misi Menjaga Keseimbangan Lingkungan (terpisah dari inventaris 0.4D-0.4F)
  private readonly envMissionState: EnvMissionState = {
    collectedTrashIds: {},
    trashCollectedCount: 0,
    g1Completed: false,
    sortingCompleted: false,
    sortingCorrectCount: 0,
    envLiteracyScore: 0,
    envLiteracyMax: 3,
    envNumeracyScore: 0,
    envNumeracyMax: 4,
    g2Completed: false,
    habitatIdentificationDone: false,
    habitatDecisionChoice: null,
    habitatInitialDecisionChoice: null,
    habitatDecisionLabel: '',
    habitatDecisionResponsible: false,
    g3Completed: false,
    build04gCompleted: false
  };

  // BUILD 0.4H: State Skor & Kondisi Pemulihan Lingkungan Meratus (dihitung aktual dari progres misi)
  private meratusRecoveryState: MeratusRecoveryState = {
    plantingScore: 0,
    careScore: 0,
    riverScore: 0,
    understandingScore: 0,
    totalScore: 0,
    stage: 'RUSAK',
    stageLabel: 'Rusak',
    message:
      'Kawasan Meratus masih membutuhkan bantuanmu. Mulailah menanam pohon, merawat tanaman, membersihkan sungai, dan memulihkan habitat!',
    plantedCount: 0,
    wateredOnlyCount: 0,
    grownCount: 0,
    trashCount: 0,
    sortingCount: 0
  };
  private lastNotifiedRecoveryStage: RecoveryStage = 'RUSAK';

  private isDialogOpen = false;
  private isChallengeOpen = false;
  private isLocationPanelOpen = false;
  private isDecisionPanelOpen = false;
  private isPlantPanelOpen = false;
  private isEnvEduOpen = false;
  private isHabitatPanelOpen = false;
  private isEnvStatusOpen = false;
  private isResultPanelOpen = false;
  private pendingAutoOpenResult = false;
  private inspectedPlotId: string | null = null;
  private dialogStep = 0;
  private interactLockUntil = 0;

  // BUILD 0.4I: State Evaluasi Akhir, Badge & Refleksi Pembelajaran
  private playerName = DEFAULT_PLAYER_NAME;
  private finalAreaDecisionWrongAttempts = 0;
  private habitatIdWrongAttempts = 0;
  private adventureCompleted = false;
  private adventureCompletedAt: string | null = null;
  private earnedBadgeTimestamps: Partial<Record<BadgeId, string>> = {};
  private reflectionAnswers: ReflectionAnswers = {
    newKnowledge: '',
    hardestChallenge: '',
    realAction: '',
    updatedAt: null
  };
  private latestResultRecord: GameResultRecord | null = null;
  private activeResultSubview: 'summary' | 'badges' | 'reflection' = 'summary';

  private readonly npcStoryDialogs: string[] = [
    'Halo, selamat datang di kawasan Hutan Meratus!',
    'Saya adalah Penjaga Hutan di kawasan ini. Saya sedang membutuhkan bantuan untuk memulihkan beberapa bagian hutan yang rusak.',
    'Kami memiliki sejumlah bibit pohon. Namun, sebelum melakukan penanaman, kita harus menghitung kebutuhan sumber daya dan menentukan lokasi yang paling tepat.',
    'Apakah kamu bersedia membantu saya menyelamatkan Hutan Meratus?'
  ];

  // Build 0.4A DOM refs (juga dipakai ulang untuk dialog edukatif NPC Pasar Murakata 0.5C & 0.5D/0.5E)
  private activePasarNpcDialog: PasarNpcRef | null = null;
  private activePasarDialogLines: string[] = [];
  private pasarEconomy!: PasarEconomyManager;
  private pasarEconomyUI!: PasarEconomyUI;
  private btnDialogPasarActionEl: HTMLElement | null = null;
  private dialogOverlay: HTMLElement | null = null;
  private dialogNameEl: HTMLElement | null = null;
  private dialogRoleEl: HTMLElement | null = null;
  private dialogStepEl: HTMLElement | null = null;
  private dialogTextEl: HTMLElement | null = null;
  private btnDialogNext: HTMLElement | null = null;
  private btnDialogAccept: HTMLElement | null = null;
  private btnDialogLater: HTMLElement | null = null;
  private btnDialogClose: HTMLElement | null = null;
  private btnDialogStartChallenge: HTMLElement | null = null;
  private missionHudEl: HTMLElement | null = null;
  private missionHudTextEl: HTMLElement | null = null;
  private hudProgressEl: HTMLElement | null = null;
  private btnHudStartChallenge: HTMLElement | null = null;

  // Build 0.4B state & DOM refs
  private challengeStoryText = '';
  private challengeQuestions: ChallengeQuestion[] = [];
  private questionStates: QuestionAttemptState[] = [];
  private currentQuestionIndex = 0;

  private challengeOverlay: HTMLElement | null = null;
  private challengeStagePill: HTMLElement | null = null;
  private challengeStageTitle: HTMLElement | null = null;
  private progLitEl: HTMLElement | null = null;
  private progNumEl: HTMLElement | null = null;
  private progTotEl: HTMLElement | null = null;
  private quizViewEl: HTMLElement | null = null;
  private summaryViewEl: HTMLElement | null = null;
  private refTitleEl: HTMLElement | null = null;
  private refStoryEl: HTMLElement | null = null;
  private dataGridEl: HTMLElement | null = null;
  private questionBoxEl: HTMLElement | null = null;
  private questionTextEl: HTMLElement | null = null;
  private optionsListEl: HTMLElement | null = null;
  private feedbackEl: HTMLElement | null = null;
  private feedbackTitleEl: HTMLElement | null = null;
  private feedbackBodyEl: HTMLElement | null = null;
  private btnChallengeClose: HTMLElement | null = null;
  private btnChallengeNext: HTMLElement | null = null;
  private btnChallengeFinish: HTMLElement | null = null;

  // Build 0.4C state & DOM refs
  private criticalQuestions: CriticalQuestion[] = [];
  private criticalQuestionStates: QuestionAttemptState[] = [];
  private currentCriticalIndex = 0;

  private hud04cGroupEl: HTMLElement | null = null;
  private hud04cVisitEl: HTMLElement | null = null;
  private hud04cQuizEl: HTMLElement | null = null;
  private hud04cDecisionEl: HTMLElement | null = null;
  private btnHud04cEl: HTMLElement | null = null;
  private locationOverlay: HTMLElement | null = null;
  private locBadgeEl: HTMLElement | null = null;
  private locVisitCountEl: HTMLElement | null = null;
  private locTitleEl: HTMLElement | null = null;
  private locInfoEl: HTMLElement | null = null;
  private locPotentialEl: HTMLElement | null = null;
  private btnLocClose: HTMLElement | null = null;
  private decisionOverlay: HTMLElement | null = null;
  private decStagePillEl: HTMLElement | null = null;
  private decStageTitleEl: HTMLElement | null = null;
  private decProgVisitEl: HTMLElement | null = null;
  private decProgQuizEl: HTMLElement | null = null;
  private decProgFinalEl: HTMLElement | null = null;
  private decQuizViewEl: HTMLElement | null = null;
  private decQuestionBoxEl: HTMLElement | null = null;
  private decQuestionTextEl: HTMLElement | null = null;
  private decOptionsListEl: HTMLElement | null = null;
  private decQuizFeedbackEl: HTMLElement | null = null;
  private decQuizFeedbackTitleEl: HTMLElement | null = null;
  private decQuizFeedbackBodyEl: HTMLElement | null = null;
  private btnDecQuizClose: HTMLElement | null = null;
  private btnDecQuizNext: HTMLElement | null = null;
  private decFinalViewEl: HTMLElement | null = null;
  private decFinalFeedbackEl: HTMLElement | null = null;
  private decFinalFeedbackTitleEl: HTMLElement | null = null;
  private decFinalFeedbackBodyEl: HTMLElement | null = null;
  private btnDecFinalClose: HTMLElement | null = null;
  private btnDecFinalSummary: HTMLElement | null = null;
  private decSummaryViewEl: HTMLElement | null = null;
  private btnDecSummaryFinish: HTMLElement | null = null;

  // Build 0.4D DOM refs
  private invPanelEl: HTMLElement | null = null;
  private invStageBadgeEl: HTMLElement | null = null;
  private invSeedCountEl: HTMLElement | null = null;
  private invPacketSubEl: HTMLElement | null = null;
  private invPacketCountEl: HTMLElement | null = null;
  private invSeedBarEl: HTMLElement | null = null;
  private invWaterCountEl: HTMLElement | null = null;
  private invWaterSubEl: HTMLElement | null = null;
  private invWaterStatusEl: HTMLElement | null = null;
  private invWaterBarEl: HTMLElement | null = null;
  private invGoal1El: HTMLElement | null = null;
  private invGoal1TextEl: HTMLElement | null = null;
  private invGoal2El: HTMLElement | null = null;
  private invGoal2TextEl: HTMLElement | null = null;
  private invNextStepEl: HTMLElement | null = null;

  // Build 0.4E & 0.4F-3 DOM refs (progres penanaman & perawatan di dalam #mq04d-inventory-hud)
  private invPlantingCountEl: HTMLElement | null = null;
  private invPlantingDetailEl: HTMLElement | null = null;
  private invPlantingBarEl: HTMLElement | null = null;
  private invGoal3El: HTMLElement | null = null;
  private invGoal3TextEl: HTMLElement | null = null;
  private invCareCountEl: HTMLElement | null = null;
  private invCareDetailEl: HTMLElement | null = null;
  private invCareBarEl: HTMLElement | null = null;
  private invGoal4El: HTMLElement | null = null;
  private invGoal4TextEl: HTMLElement | null = null;

  // Build 0.4F-1 & 0.4F-2 DOM refs (panel pemeriksaan & perawatan tanaman)
  private plantOverlayEl: HTMLElement | null = null;
  private plantBadgeEl: HTMLElement | null = null;
  private plantNumberEl: HTMLElement | null = null;
  private plantTitleEl: HTMLElement | null = null;
  private plantPlotNameEl: HTMLElement | null = null;
  private plantStatusEl: HTMLElement | null = null;
  private plantConditionEl: HTMLElement | null = null;
  private plantWaterNeedEl: HTMLElement | null = null;
  private plantWaterNeededEl: HTMLElement | null = null;
  private plantWaterAvailableEl: HTMLElement | null = null;
  private plantCareInfoEl: HTMLElement | null = null;
  private plantActionHintEl: HTMLElement | null = null;
  private plantCareSlotEl: HTMLElement | null = null;
  private btnPlantWaterEl: HTMLButtonElement | null = null;
  private btnPlantGrowEl: HTMLButtonElement | null = null;
  private btnPlantCloseEl: HTMLElement | null = null;

  // Build 0.4G DOM refs (HUD lingkungan & Panel G-2)
  private envHudEl: HTMLElement | null = null;
  private envG1PillEl: HTMLElement | null = null;
  private envTrashCountEl: HTMLElement | null = null;
  private envG2PillEl: HTMLElement | null = null;
  private envG2StatusEl: HTMLElement | null = null;
  private envG3PillEl: HTMLElement | null = null;
  private envG3StatusEl: HTMLElement | null = null;
  private envDonePillEl: HTMLElement | null = null;
  private btnEnvHudActionEl: HTMLElement | null = null;

  private envEduQuestions: EnvEduQuestion[] = [];
  private envEduStates: QuestionAttemptState[] = [];
  private currentEnvEduIndex = 0;

  private envEduOverlayEl: HTMLElement | null = null;
  private envEduStagePillEl: HTMLElement | null = null;
  private envEduStageTitleEl: HTMLElement | null = null;
  private envProgSortEl: HTMLElement | null = null;
  private envProgLitEl: HTMLElement | null = null;
  private envProgNumEl: HTMLElement | null = null;
  private envEduQuizViewEl: HTMLElement | null = null;
  private envEduSummaryViewEl: HTMLElement | null = null;
  private envEduRefTitleEl: HTMLElement | null = null;
  private envEduRefBodyEl: HTMLElement | null = null;
  private envEduDataGridEl: HTMLElement | null = null;
  private envEduQuestionBoxEl: HTMLElement | null = null;
  private envEduQuestionTextEl: HTMLElement | null = null;
  private envEduOptionsListEl: HTMLElement | null = null;
  private envEduFeedbackEl: HTMLElement | null = null;
  private envEduFeedbackTitleEl: HTMLElement | null = null;
  private envEduFeedbackBodyEl: HTMLElement | null = null;
  private btnEnvEduCloseEl: HTMLElement | null = null;
  private btnEnvEduNextEl: HTMLElement | null = null;
  private btnEnvEduFinishEl: HTMLElement | null = null;

  // Build 0.4G-3 DOM refs (Panel Memulihkan Habitat)
  private habOverlayEl: HTMLElement | null = null;
  private habStageTitleEl: HTMLElement | null = null;
  private habProgIdEl: HTMLElement | null = null;
  private habProgDecEl: HTMLElement | null = null;
  private habIdViewEl: HTMLElement | null = null;
  private habDecViewEl: HTMLElement | null = null;
  private habSummaryViewEl: HTMLElement | null = null;
  private habIdOptionsEl: HTMLElement | null = null;
  private habIdFeedbackEl: HTMLElement | null = null;
  private habIdFbTitleEl: HTMLElement | null = null;
  private habIdFbBodyEl: HTMLElement | null = null;
  private habDecOptionsEl: HTMLElement | null = null;
  private habDecFeedbackEl: HTMLElement | null = null;
  private habDecFbTitleEl: HTMLElement | null = null;
  private habDecFbBodyEl: HTMLElement | null = null;
  private btnHabClose1El: HTMLElement | null = null;
  private btnHabClose2El: HTMLElement | null = null;
  private btnHabToDecEl: HTMLElement | null = null;
  private btnHabCompleteEl: HTMLElement | null = null;
  private btnHabFinishEl: HTMLElement | null = null;
  private habSumDecisionEl: HTMLElement | null = null;

  // Build 0.4H DOM refs (Panel Status Lingkungan Meratus)
  private btnDialogEnvStatusEl: HTMLElement | null = null;
  private btnHudEnvStatusEl: HTMLElement | null = null;
  private envStatusOverlayEl: HTMLElement | null = null;
  private envStatusBadgeEl: HTMLElement | null = null;
  private envStatusTotalScoreEl: HTMLElement | null = null;
  private envStatusTotalBarEl: HTMLElement | null = null;
  private envStatusPlantingEl: HTMLElement | null = null;
  private envStatusSubPlantingEl: HTMLElement | null = null;
  private envStatusCareEl: HTMLElement | null = null;
  private envStatusSubCareEl: HTMLElement | null = null;
  private envStatusRiverEl: HTMLElement | null = null;
  private envStatusSubRiverEl: HTMLElement | null = null;
  private envStatusUnderstandingEl: HTMLElement | null = null;
  private envStatusSubUnderstandingEl: HTMLElement | null = null;
  private envStatusMessageEl: HTMLElement | null = null;
  private btnEnvStatusCloseEl: HTMLElement | null = null;

  // Build 0.4I DOM refs (Layar Hasil, Badge & Refleksi)
  private playerNameInputEl: HTMLInputElement | null = null;
  private btnHudResultEl: HTMLElement | null = null;
  private btnDialogResultEl: HTMLElement | null = null;
  private resultOverlayEl: HTMLElement | null = null;
  private resultViewSummaryEl: HTMLElement | null = null;
  private resultViewBadgesEl: HTMLElement | null = null;
  private resultViewReflectionEl: HTMLElement | null = null;
  private resPlayerNameEl: HTMLElement | null = null;
  private resBadgeCountEl: HTMLElement | null = null;
  private resTotalScoreEl: HTMLElement | null = null;
  private resTotalBarEl: HTMLElement | null = null;
  private resScoreLitEl: HTMLElement | null = null;
  private resSubLitEl: HTMLElement | null = null;
  private resScoreNumEl: HTMLElement | null = null;
  private resSubNumEl: HTMLElement | null = null;
  private resScoreCritEl: HTMLElement | null = null;
  private resSubCritEl: HTMLElement | null = null;
  private resScorePlantEl: HTMLElement | null = null;
  private resSubPlantEl: HTMLElement | null = null;
  private resScoreEnvEl: HTMLElement | null = null;
  private resSubEnvEl: HTMLElement | null = null;
  private resEnvBadgeEl: HTMLElement | null = null;
  private resEnvScoreEl: HTMLElement | null = null;
  private resEnvMsgEl: HTMLElement | null = null;
  private resBadgesStripEl: HTMLElement | null = null;
  private resMissionsListEl: HTMLElement | null = null;
  private badgesCountPillEl: HTMLElement | null = null;
  private badgesGridEl: HTMLElement | null = null;
  private refStatusEl: HTMLElement | null = null;
  private refQ1El: HTMLTextAreaElement | null = null;
  private refQ2El: HTMLTextAreaElement | null = null;
  private refQ3El: HTMLTextAreaElement | null = null;
  private refQ1PresetsEl: HTMLElement | null = null;
  private refQ2PresetsEl: HTMLElement | null = null;
  private refQ3PresetsEl: HTMLElement | null = null;
  private btnToBadgesEl: HTMLElement | null = null;
  private btnToReflectionEl: HTMLElement | null = null;
  private btnBackGameEl: HTMLElement | null = null;
  private btnBadgesBackEl: HTMLElement | null = null;
  private btnBadgesReflectionEl: HTMLElement | null = null;
  private btnBadgesGameEl: HTMLElement | null = null;
  private btnRefBackEl: HTMLElement | null = null;
  private btnSaveReflectionEl: HTMLElement | null = null;
  private btnRefGameEl: HTMLElement | null = null;

  constructor(canvas: HTMLCanvasElement, onWebGLError?: (msg: string) => void) {
    this.canvas = canvas;

    try {
      this.initRendererAndScene();
    } catch {
      onWebGLError?.(
        'Perangkat atau browser Anda belum mendukung akselerasi WebGL 3D untuk menjalankan MURAKATA QUEST.'
      );
      throw new Error('WebGL initialization failed');
    }

    this.sound = new SoundManager();

    const hubPhysics = new PhysicsSystem();
    const hubBuilder = new WorldBuilder(this.scene, hubPhysics, this.maxAnisotropy);
    hubBuilder.buildAll();
    this.worlds.hub = { id: 'hub', builder: hubBuilder, physics: hubPhysics };
    this.world = hubBuilder;
    this.physics = hubPhysics;
    TerrainMath.setActiveWorld('hub');

    this.player = new PlayerAvatar(this.scene, this.physics, this.sound);
    this.cameraCtrl = new CameraController(this.camera);

    this.hubMusic = new HubMusicController((state) => {
      this.ui?.syncHubMusicUI(state.muted, state.volume, state.isInHubWorld);
    });

    this.ui = new UIManager({
      onStartGame: () => this.startGame(),
      onTogglePause: () => this.togglePause(),
      onResetPosition: () => this.resetPlayer(),
      onToggleSound: () => this.toggleSound(),
      onToggleHubMusic: () => {
        const muted = this.hubMusic.toggleMute();
        this.ui.showToast(
          muted ? '🔇 Musik Hub World dimatikan' : '🎵 Musik Hub World aktif'
        );
      },
      onSetHubMusicVolume: (vol01) => {
        this.hubMusic.setVolume(vol01);
      }
    });
    const initMusicState = this.hubMusic.getState();
    this.ui.syncHubMusicUI(initMusicState.muted, initMusicState.volume, true);

    this.input = new InputController({
      onJump: () => {
        if (
          this.isStarted &&
          !this.isPaused &&
          !this.isTransitioning &&
          !this.isDialogOpen &&
          !this.isChallengeOpen &&
          !this.isLocationPanelOpen &&
          !this.isDecisionPanelOpen &&
          !this.isPlantPanelOpen &&
          !this.isEnvEduOpen &&
          !this.isHabitatPanelOpen &&
          !this.isEnvStatusOpen &&
          !this.isResultPanelOpen &&
          !this.pasarEconomyUI?.isOpen
        ) {
          this.sound.init();
          this.player.requestJump();
        }
      },
      onRunToggle: (isOn) => {
        this.sound.init();
        this.sound.playRunToggle(isOn);
        this.ui.showToast(isOn ? '⚡ Mode Lari: ON' : '🚶 Mode Lari: OFF');
      },
      onInteract: () => {
        if (
          !this.isStarted ||
          this.isPaused ||
          this.isTransitioning ||
          this.isDialogOpen ||
          this.isChallengeOpen ||
          this.isLocationPanelOpen ||
          this.isDecisionPanelOpen ||
          this.isPlantPanelOpen ||
          this.isEnvEduOpen ||
          this.isHabitatPanelOpen ||
          this.isEnvStatusOpen ||
          this.isResultPanelOpen ||
          this.pasarEconomyUI?.isOpen
        ) {
          return;
        }
        const now = performance.now();
        if (now < this.interactLockUntil) return;
        this.interactLockUntil = now + 320;

        if (this.nearbyNpc) {
          this.openRangerDialog();
        } else if (this.nearbyCollectible) {
          this.collectResourceItem(this.nearbyCollectible);
        } else if (this.nearbyPlantingPlot) {
          this.interactWithPlantingPlot(this.nearbyPlantingPlot);
        } else if (this.nearbyLocationBoard) {
          this.openLocationInfoPanel(this.nearbyLocationBoard);
        } else if (this.nearbyRiverTrash) {
          this.collectRiverTrashItem(this.nearbyRiverTrash);
        } else if (this.nearbyHabitatZone) {
          this.openHabitatPanel();
        } else if (this.nearbyPasarPoint) {
          this.interactWithPasarPoint(this.nearbyPasarPoint);
        } else if (this.nearbyPasarNpc) {
          this.openPasarNpcDialog(this.nearbyPasarNpc);
        } else if (this.nearbyInteractivePortal) {
          this.triggerPortalTravel(this.nearbyInteractivePortal);
        }
      },
      onCameraDrag: (dx, dy) => {
        if (
          this.isStarted &&
          !this.isPaused &&
          !this.isTransitioning &&
          !this.isDialogOpen &&
          !this.isChallengeOpen &&
          !this.isLocationPanelOpen &&
          !this.isDecisionPanelOpen &&
          !this.isPlantPanelOpen &&
          !this.isEnvEduOpen &&
          !this.isHabitatPanelOpen &&
          !this.isEnvStatusOpen &&
          !this.isResultPanelOpen &&
          !this.pasarEconomyUI?.isOpen
        ) {
          this.cameraCtrl.rotate(dx, dy);
        }
      },
      onPauseToggle: () => {
        if (this.pasarEconomyUI?.isOpen) {
          this.pasarEconomyUI.close();
          return;
        }
        if (this.isResultPanelOpen) {
          this.closeResultScreen();
          return;
        }
        if (this.isEnvStatusOpen) {
          this.closeEnvStatusPanel();
          return;
        }
        if (this.isHabitatPanelOpen) {
          this.closeHabitatPanel();
          return;
        }
        if (this.isEnvEduOpen) {
          this.closeEnvEduPanel();
          return;
        }
        if (this.isPlantPanelOpen) {
          this.closePlantInspectionPanel();
          return;
        }
        if (this.isDecisionPanelOpen) {
          this.closeCriticalDecisionPanel();
          return;
        }
        if (this.isLocationPanelOpen) {
          this.closeLocationInfoPanel();
          return;
        }
        if (this.isChallengeOpen) {
          this.closeChallengePanel();
          return;
        }
        if (this.isDialogOpen) {
          this.closeRangerDialog();
          return;
        }
        if (this.isStarted && !this.isTransitioning) {
          this.togglePause();
        }
      }
    });

    this.initDialogUI();
    this.initChallengeSystem();
    this.initCriticalThinkingSystem();
    this.initInventorySystem();
    this.initPlantInspectionSystem();
    this.initEnvMissionSystem();
    this.initEvaluationSystem();
    this.initPasarEconomySystem();
    this.handleResize();

    const onResize = () => this.handleResize();
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener('resize', onResize);
    window.addEventListener('contextmenu', onContextMenu);
    this.cleanups.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('contextmenu', onContextMenu);
    });
  }

  private addElListener<K extends keyof HTMLElementEventMap>(
    el: HTMLElement | null,
    type: K,
    listener: (ev: HTMLElementEventMap[K]) => void
  ): void {
    if (!el) return;
    el.addEventListener(type, listener);
    this.cleanups.push(() => el.removeEventListener(type, listener));
  }

  private schedule(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (!this.isDisposed) fn();
    }, ms);
    this.timers.add(id);
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      500
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;

    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 4);

    const ctx = this.renderer.getContext();
    if (typeof WebGL2RenderingContext !== 'undefined' && ctx instanceof WebGL2RenderingContext) {
      this.gl2 = ctx;
    }

    // Subtle procedural IBL via RoomEnvironment so PBR metals/leaves catch warm ambient reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.isContextLost = true;
    };
    const onContextRestored = () => {
      this.isContextLost = false;
      this.lastFrameTime = performance.now();
      this.scheduleNextFrame();
    };
    this.canvas.addEventListener('webglcontextlost', onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', onContextRestored, false);
    this.cleanups.push(() => {
      this.canvas.removeEventListener('webglcontextlost', onContextLost, false);
      this.canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
    });
  }

  /* =================================================================
     BUILD 0.4A: DIALOG NPC PENJAGA HUTAN
     ================================================================= */
  private initDialogUI(): void {
    this.dialogOverlay = document.getElementById('mq04a-dialog-overlay');
    this.dialogNameEl = document.getElementById('mq04a-npc-name');
    this.dialogRoleEl = document.getElementById('mq04a-npc-role');
    this.dialogStepEl = document.getElementById('mq04a-dialog-step');
    this.dialogTextEl = document.getElementById('mq04a-dialog-text');
    this.btnDialogNext = document.getElementById('mq04a-btn-next');
    this.btnDialogAccept = document.getElementById('mq04a-btn-accept');
    this.btnDialogLater = document.getElementById('mq04a-btn-later');
    this.btnDialogClose = document.getElementById('mq04a-btn-close');
    this.btnDialogStartChallenge = document.getElementById('mq04b-btn-dialog-start');
    this.btnDialogEnvStatusEl = document.getElementById('mq04h-btn-dialog-status');
    this.btnDialogPasarActionEl = document.getElementById('mq05d-btn-dialog-action');
    this.missionHudEl = document.getElementById('mq04a-mission-hud');
    this.missionHudTextEl = document.getElementById('mq04a-mission-hud-text');
    this.hudProgressEl = document.getElementById('mq04b-hud-progress');
    this.btnHudStartChallenge = document.getElementById('mq04b-hud-start-btn');

    this.addElListener(this.dialogOverlay, 'pointerdown', (e) => e.stopPropagation());

    this.addElListener(this.btnDialogNext, 'click', (e) => {
      e.stopPropagation();
      this.sound.init();
      this.sound.playChime();
      if (this.activePasarNpcDialog) {
        if (this.dialogStep < this.activePasarDialogLines.length - 1) {
          this.dialogStep++;
          this.renderPasarNpcDialog();
        }
        return;
      }
      if (this.dialogStep < this.npcStoryDialogs.length - 1) {
        this.dialogStep++;
        this.renderRangerDialog();
      }
    });

    this.addElListener(this.btnDialogPasarActionEl, 'click', (e) => {
      e.stopPropagation();
      const npc = this.activePasarNpcDialog;
      if (!npc) return;
      this.sound.init();
      this.closeRangerDialog();

      const ecoState = this.pasarEconomy.getState();

      if (npc.roleId === 'penjaga') {
        if (ecoState.missionStatus === 'NOT_STARTED') {
          const startedNow = this.pasarEconomy.startMission();
          if (startedNow) {
            this.sound.playChime();
            this.player.spawnBurstParticles(0xfacc15, 16);
            this.ui.showToast('🛒 Misi Belanja Cerdas Pasar Murakata dimulai! Modal: Rp200.000');
          }
          this.pasarEconomyUI.openTab('mission');
          return;
        }
        if (ecoState.missionStatus === 'ACTIVE') {
          this.pasarEconomyUI.openTab('mission');
          return;
        }
        // Paket 2 COMPLETED -> transisi ke Paket 3 (Pedagang Cilik)
        if (ecoState.trading.missionStatus === 'AVAILABLE') {
          const res = this.pasarEconomy.startTradingMission();
          if (res.ok) {
            this.sound.playChime();
            this.player.spawnBurstParticles(0x34d399, 18);
            this.ui.showToast(
              '🏪 Misi Pedagang Cilik dimulai! Kunjungi Kios Pedagang Cilik di Zona 5.'
            );
          }
          this.pasarEconomyUI.openTradingPanel('stock');
          return;
        }
        if (ecoState.trading.missionStatus === 'ACTIVE') {
          this.pasarEconomyUI.openTradingPanel('stock');
          return;
        }
        if (ecoState.distribution.missionStatus === 'COMPLETED') {
          if (ecoState.cleanup.missionStatus === 'AVAILABLE') {
            const res = this.pasarEconomy.startCleanupMission();
            if (res.ok) {
              this.sound.playChime();
              this.player.spawnBurstParticles(0x4ade80, 18);
              this.ui.showToast(
                '♻️ Misi Pasar Bersih dimulai! Kumpulkan 6 sampah di 4 zona Pasar Murakata.'
              );
            }
            this.pasarEconomyUI.openCleanupPanel();
            return;
          }
          if (ecoState.cleanup.missionStatus === 'ACTIVE') {
            this.pasarEconomyUI.openCleanupPanel();
            return;
          }
          if (ecoState.cleanup.missionStatus === 'COMPLETED') {
            this.pasarEconomyUI.openResultPanel();
            return;
          }
          this.pasarEconomyUI.openDistributionPanel();
          return;
        }
        this.pasarEconomyUI.openTradingPanel('report');
        return;
      }

      if (npc.roleId === 'petugas-distribusi' && ecoState.trading.missionStatus === 'COMPLETED') {
        if (ecoState.distribution.missionStatus === 'AVAILABLE') {
          const res = this.pasarEconomy.startDistributionMission();
          if (res.ok) {
            this.sound.playChime();
            this.player.spawnBurstParticles(0xfbbf24, 18);
            this.ui.showToast(
              '🚚 Misi Distribusi dimulai! Ambil 1 paket di area Gudang Zona 5.'
            );
          }
          this.pasarEconomyUI.openDistributionPanel();
          return;
        }
        this.pasarEconomyUI.openDistributionPanel();
        return;
      }

      if (npc.roleId === 'pembeli' && ecoState.trading.missionStatus === 'ACTIVE') {
        const linkedBuyer = getBuyerByLinkedNpcId(npc.id);
        if (linkedBuyer) {
          const served = ecoState.trading.servedBuyers[linkedBuyer.id];
          this.pasarEconomyUI.openTradingPanel(served ? 'report' : 'buyers', linkedBuyer.id);
          return;
        }
      }

      const loc = getLocationByMerchantRole(npc.roleId);
      if (loc) {
        this.pasarEconomyUI.openMerchantShop(loc.id);
      }
    });

    this.addElListener(this.btnDialogAccept, 'click', (e) => {
      e.stopPropagation();
      this.sound.init();
      this.acceptMeratusMission();
    });

    this.addElListener(this.btnDialogLater, 'click', (e) => {
      e.stopPropagation();
      this.closeRangerDialog();
      this.ui.showToast('Kamu dapat berbicara lagi dengan Penjaga Hutan kapan saja.');
    });

    this.addElListener(this.btnDialogClose, 'click', (e) => {
      e.stopPropagation();
      this.closeRangerDialog();
    });

    this.addElListener(this.btnDialogEnvStatusEl, 'click', (e) => {
      e.stopPropagation();
      this.closeRangerDialog();
      this.openEnvStatusPanel();
    });

    this.addElListener(this.btnDialogStartChallenge, 'click', (e) => {
      e.stopPropagation();
      this.closeRangerDialog();
      if (this.missionState.build04bCompleted) {
        this.openCriticalDecisionPanel();
      } else {
        this.openChallengePanel();
      }
    });

    this.addElListener(this.btnHudStartChallenge, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHudStartChallenge, 'click', (e) => {
      e.stopPropagation();
      if (this.isDialogOpen) this.closeRangerDialog();
      this.openChallengePanel();
    });
  }

  private initPasarEconomySystem(): void {
    this.pasarEconomy = new PasarEconomyManager();
    this.pasarEconomyUI = new PasarEconomyUI(this.pasarEconomy, {
      onOpen: () => {
        this.sound.init();
        this.input.resetTransientInputs();
        this.player.stopMotion();
        this.ui.setInteractPrompt(false);
      },
      onClose: () => {
        this.interactLockUntil = performance.now() + 260;
        this.input.resetTransientInputs();
      },
      onPlayChime: () => {
        this.sound.init();
        this.sound.playChime();
      },
      onShowToast: (msg) => {
        this.ui.showToast(msg);
      },
      onCelebratePurchase: (missionCompleted) => {
        this.sound.init();
        this.sound.playChime();
        this.player.spawnBurstParticles(missionCompleted ? 0xfacc15 : 0x4ade80, missionCompleted ? 24 : 14);
      },
      getPlayerName: () => this.playerName
    });
    this.pasarEconomyUI.setWorldVisibility(this.activeWorldId === 'pasar');
    this.syncActiveWorldMissionHUDs();
  }

  private getActiveWorldMissionVisibility(): WorldMissionVisibility {
    return resolveWorldMissionVisibility(this.activeWorldId, {
      meratusMissionAccepted: this.missionState.status === 'ACCEPTED',
      meratusBuild04bCompleted: this.missionState.build04bCompleted,
      meratusBuild04dUnlocked: this.isBuild04dUnlocked(),
      meratusAdventureCompleted: this.adventureCompleted
    });
  }

  private openRangerDialog(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }
    this.sound.init();
    this.sound.playChime();
    this.activePasarNpcDialog = null;
    this.activePasarDialogLines = [];
    this.isDialogOpen = true;
    this.dialogStep = 0;

    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    this.renderRangerDialog();
    this.dialogOverlay?.classList.remove('hidden');
  }

  private renderRangerDialog(): void {
    if (!this.dialogTextEl || !this.dialogStepEl) return;

    if (this.btnDialogPasarActionEl) {
      this.btnDialogPasarActionEl.classList.add('is-hidden');
      this.btnDialogPasarActionEl.style.display = 'none';
    }

    if (this.dialogNameEl) {
      this.dialogNameEl.textContent = 'PENJAGA HUTAN';
    }
    if (this.dialogRoleEl) {
      this.dialogRoleEl.textContent = 'PETUGAS KAWASAN MERATUS';
    }
    if (this.btnDialogEnvStatusEl) {
      this.btnDialogEnvStatusEl.style.display = '';
    }
    if (this.btnDialogResultEl) {
      this.btnDialogResultEl.classList.toggle('is-hidden', !this.adventureCompleted);
    }

    if (this.missionState.status === 'ACCEPTED' && this.missionState.npcMissionGiven) {
      const totalDone = this.missionState.literacyScore + this.missionState.numeracyScore;
      if (this.missionState.build04bCompleted) {
        const visitedCount = this.getVisitedLocationCount();
        if (this.missionState.build04cCompleted) {
          if (this.missionState.build04fCompleted) {
            if (this.envMissionState.build04gCompleted) {
              this.dialogStepEl.textContent = 'MERATUS LESTARI (0.4F & 0.4G SELESAI)';
              this.dialogTextEl.textContent =
                'Luar biasa, Penjaga Keseimbangan Meratus! Keenam pohon sudah tumbuh subur, sungai bersih dari sampah, edukasi lingkungan tuntas, dan habitat hutan berhasil dipulihkan!';
            } else {
              this.dialogStepEl.textContent = 'PERAWATAN SELESAI (6/6 TANAMAN DIRAWAT)';
              this.dialogTextEl.textContent =
                'Terima kasih, Penyelamat Hutan Meratus! Seluruh 6 tanaman di Area A telah ditanam, disiram, dan dirawat hingga tumbuh besar serta hijau subur. Jangan lupa jaga keseimbangan sungai dan pulihkan habitat hutan di barat laut sungai!';
            }
          } else if (this.missionState.build04eCompleted) {
            this.dialogStepEl.textContent = `PERAWATAN TANAMAN (${this.missionState.caredPlotsCount}/6 DIRAWAT)`;
            this.dialogTextEl.textContent =
              'Enam petak sudah selesai ditanami! Sekarang periksa setiap tanaman di Area A, siram dengan 2 liter air, lalu selesaikan tahap pertumbuhannya hingga semua pohon tumbuh besar.';
          } else if (this.missionState.build04dCompleted) {
            this.dialogStepEl.textContent = `PENANAMAN AREA A (${this.missionState.plantedPlotsCount}/6 DITANAMI)`;
            this.dialogTextEl.textContent =
              'Luar biasa! Sumber daya sudah lengkap. Sekarang dekati keenam petak penanaman di Area A, tanam bibit pohon, lalu periksa dan rawat setiap tanaman hingga tumbuh besar!';
          } else {
            this.dialogStepEl.textContent = `PENGUMPULAN (${this.missionState.seedPacketsCollected}/6 PAKET • ${this.missionState.water}/18L)`;
            this.dialogTextEl.textContent =
              'Lembah Hijau (Area A) sudah terpilih! Sekarang jelajahi Hutan Meratus untuk mengumpulkan 6 paket bibit pohon (+4 bibit tiap paket) dan 1 wadah tambahan 3 liter air di Sumber Air.';
          }
          if (this.btnDialogStartChallenge) {
            this.btnDialogStartChallenge.textContent = 'LIHAT RINGKASAN KEPUTUSAN';
            this.btnDialogStartChallenge.style.display = 'inline-flex';
          }
        } else if (visitedCount < 3) {
          this.dialogStepEl.textContent = `KUNJUNGAN LOKASI (${visitedCount}/3)`;
          const missing = (['A', 'B', 'C'] as AreaKey[])
            .filter((k) => !this.missionState.visitedLocations[k])
            .map((k) => `Area ${k}`)
            .join(', ');
          this.dialogTextEl.textContent = `Hebat! Kamu sudah menyelesaikan Literasi & Numerasi. Sekarang kunjungi dan baca papan informasi di ketiga lokasi penanaman terlebih dahulu (Belum dikunjungi: ${missing}).`;
          if (this.btnDialogStartChallenge) {
            this.btnDialogStartChallenge.style.display = 'none';
          }
        } else {
          this.dialogStepEl.textContent = 'BERPIKIR KRITIS & KEPUTUSAN (3/3 LOKASI)';
          this.dialogTextEl.textContent =
            'Bagus! Kamu telah mengunjungi ketiga lokasi penanaman. Sekarang mari kita analisis kondisi setiap area dan tentukan lokasi terbaik untuk menanam pohon!';
          if (this.btnDialogStartChallenge) {
            this.btnDialogStartChallenge.textContent =
              this.missionState.criticalQuizScore > 0
                ? 'LANJUTKAN BERPIKIR KRITIS'
                : 'MULAI BERPIKIR KRITIS';
            this.btnDialogStartChallenge.style.display = 'inline-flex';
          }
        }
      } else {
        this.dialogStepEl.textContent = `MISI AKTIF (${totalDone}/6)`;
        this.dialogTextEl.textContent =
          'Bagus! Misi Penyelamat Hutan Meratus sudah aktif. Ayo selesaikan tantangan Literasi dan Numerasi untuk menghitung kebutuhan bibit serta air sebelum menanam.';
        if (this.btnDialogStartChallenge) {
          this.btnDialogStartChallenge.textContent =
            totalDone > 0 ? 'LANJUTKAN TANTANGAN' : 'MULAI TANTANGAN';
          this.btnDialogStartChallenge.style.display = 'inline-flex';
        }
      }
      if (this.btnDialogNext) this.btnDialogNext.style.display = 'none';
      if (this.btnDialogAccept) this.btnDialogAccept.style.display = 'none';
      if (this.btnDialogLater) this.btnDialogLater.style.display = 'none';
      if (this.btnDialogClose) this.btnDialogClose.style.display = 'inline-flex';
      return;
    }

    if (this.btnDialogStartChallenge) {
      this.btnDialogStartChallenge.style.display = 'none';
    }

    const total = this.npcStoryDialogs.length;
    const isLast = this.dialogStep >= total - 1;
    this.dialogStepEl.textContent = `DIALOG ${this.dialogStep + 1} / ${total}`;
    this.dialogTextEl.textContent = this.npcStoryDialogs[this.dialogStep];

    if (this.btnDialogNext) this.btnDialogNext.style.display = isLast ? 'none' : 'inline-flex';
    if (this.btnDialogAccept) this.btnDialogAccept.style.display = isLast ? 'inline-flex' : 'none';
    if (this.btnDialogLater) this.btnDialogLater.style.display = isLast ? 'inline-flex' : 'none';
    if (this.btnDialogClose) this.btnDialogClose.style.display = 'inline-flex';
  }

  private acceptMeratusMission(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    this.missionState.status = 'ACCEPTED';
    this.missionState.npcMissionGiven = true;
    this.sound.playChime();
    this.player.spawnBurstParticles(0x4ade80, 12);

    if (this.missionHudTextEl) {
      this.missionHudTextEl.textContent = `MISI: ${this.missionState.missionName}`;
    }
    this.syncMissionProgressUI();

    this.closeRangerDialog();
    this.ui.showToast('MISI DITERIMA: PENYELAMAT HUTAN MERATUS');
  }

  private openPasarNpcDialog(npc: PasarNpcRef): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'pasar')) return;
    if (
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }
    this.sound.init();
    this.sound.playChime();
    this.activePasarNpcDialog = npc;
    this.isDialogOpen = true;
    this.dialogStep = 0;

    const ecoState = this.pasarEconomy.getState();
    if (npc.roleId === 'penjaga') {
      if (ecoState.missionStatus === 'NOT_STARTED') {
        this.activePasarDialogLines = [
          PENJAGA_PASAR_MISSION_DIALOG,
          ...npc.dialogs.slice(1)
        ];
      } else if (ecoState.missionStatus === 'COMPLETED') {
        if (ecoState.trading.missionStatus === 'AVAILABLE') {
          this.activePasarDialogLines = [
            TRADING_MISSION_DIALOG,
            'Kios Pedagang Cilik sudah disiapkan di Zona 5 (samping Gudang dan Meja Transaksi). Pindahkan barang yang sudah kamu beli dari inventaris, atur harga jual, lalu layani keempat pembeli!'
          ];
        } else if (ecoState.trading.missionStatus === 'ACTIVE') {
          const served = this.pasarEconomy.getServedBuyerCount();
          this.activePasarDialogLines = [
            `Misi Pedagang Cilik sedang aktif! Progres: ${served}/4 pembeli sudah dilayani. Saldo dompetmu saat ini ${formatRupiah(ecoState.balance)}. Kelola stok dan layani pembeli di Kios Pedagang Cilik Zona 5!`,
            ...npc.dialogs.slice(1)
          ];
        } else if (ecoState.distribution.missionStatus === 'COMPLETED') {
          if (ecoState.cleanup.missionStatus === 'AVAILABLE') {
            this.activePasarDialogLines = [
              CLEANUP_MISSION_DIALOG,
              'Kumpulkan 6 sampah yang tersebar di Zona Sayur & Buah, Zona Ikan, Warung Makan, dan Grosir, lalu pilah di 3 tempat sampah (ORGANIK, PLASTIK, KERTAS) di tepi alun-alun pasar!'
            ];
          } else if (ecoState.cleanup.missionStatus === 'ACTIVE') {
            const col = this.pasarEconomy.getCollectedTrashCount();
            const srt = this.pasarEconomy.getSortedTrashCount();
            this.activePasarDialogLines = [
              col < 6
                ? `Misi Pasar Bersih sedang aktif! Sampah terkumpul: ${col}/6. Jelajahi keempat zona pasar, dekati sampah yang berkilau, lalu tekan INTERACT.`
                : srt < 6
                  ? `Bagus! Semua 6/6 sampah sudah terkumpul! Sekarang bawa ke Tempat Pemilahan Sampah (Organik, Plastik, Kertas) — saat ini ${srt}/6 terpilah.`
                  : 'Semua 6/6 sampah sudah terpilah dengan benar! Selesaikan tantangan keputusan kebersihan untuk menuntaskan Misi Pasar Bersih.',
              ...npc.dialogs.slice(1)
            ];
          } else if (ecoState.cleanup.missionStatus === 'COMPLETED') {
            const allDone = this.pasarEconomy.isAllPasarMissionsComplete();
            this.activePasarDialogLines = [
              allDone
                ? `Luar biasa! Kamu telah menuntaskan seluruh rangkaian Pasar Murakata: Belanja Cerdas, Pedagang Cilik (Untung Kotor ${formatRupiah(ecoState.trading.totalGrossProfit)}), Distribusi 4/4, Pasar Bersih 6/6, dan Evaluasi Ekonomi! Buka Layar Hasil Akhir Pasar untuk melihat skor & 5 badgemu.`
                : 'Terima kasih! Pasar Murakata kini bersih, sehat, dan nyaman. Jawab 2 pertanyaan Evaluasi Pemahaman Ekonomi untuk membuka Layar Hasil Akhir, Skor 100 Poin, dan 5 Badge Penghargaan Pasar Murakata!',
              ...npc.dialogs.slice(1)
            ];
          } else {
            this.activePasarDialogLines = [
              `Luar biasa! Kamu telah menyelesaikan Misi Distribusi 4/4 paket. Sekarang bantu menjaga kebersihan Pasar Murakata!`,
              ...npc.dialogs.slice(1)
            ];
          }
        } else {
          this.activePasarDialogLines = [
            `Selamat! Keempat pembeli di Kios Pedagang Cilik sudah terlayani dengan total pendapatan ${formatRupiah(ecoState.trading.totalRevenue)} dan keuntungan kotor ${formatRupiah(ecoState.trading.totalGrossProfit)}. Sekarang temui Petugas Distribusi di Zona 5 untuk misi berikutnya!`,
            ...npc.dialogs.slice(1)
          ];
        }
      } else {
        const doneCount = this.pasarEconomy.getCompletedLocationCount();
        this.activePasarDialogLines = [
          `Misi Belanja Cerdas sedang aktif! Progres saat ini: ${doneCount}/4 lokasi selesai. Saldo dompetmu saat ini ${formatRupiah(ecoState.balance)}. Bandingkan harga, pilih sendiri produk serta jumlahnya di setiap kios, dan habiskan tepat Rp200.000!`,
          ...npc.dialogs.slice(1)
        ];
      }
    } else if (
      npc.roleId === 'petugas-distribusi' &&
      ecoState.trading.missionStatus === 'COMPLETED'
    ) {
      if (ecoState.distribution.missionStatus === 'AVAILABLE') {
        this.activePasarDialogLines = [
          DISTRIBUTION_MISSION_DIALOG,
          'Ada 4 paket pasokan khusus di area Loading Bay Zona 5: Paket Sayur dan Buah, Paket Ikan dan Hasil Bumi, Paket Warung Makan, serta Paket Kebutuhan Pokok. Bawa satu paket setiap perjalanan dan antar ke zona yang tepat!'
        ];
      } else if (ecoState.distribution.missionStatus === 'ACTIVE') {
        const delivered = this.pasarEconomy.getDeliveredPackageCount();
        this.activePasarDialogLines = [
          `Misi Distribusi sedang berlangsung! Paket terkirim: ${delivered}/4. Ambil 1 paket di peti warna area Loading Bay Zona 5 lalu antar ke penanda cahaya di zona tujuannya.`,
          ...npc.dialogs.slice(1)
        ];
      } else {
        this.activePasarDialogLines = [
          'SELAMAT! MISI DISTRIBUSI SELESAI! Keempat paket pasokan sudah diterima kios-kios Pasar Murakata. Sekarang temui Penjaga Pasar di Zona 1 untuk Misi Pasar Bersih dan evaluasi akhir!',
          ...npc.dialogs.slice(1)
        ];
      }
    } else if (npc.roleId === 'pembeli' && ecoState.trading.missionStatus === 'ACTIVE') {
      const linkedBuyer = getBuyerByLinkedNpcId(npc.id);
      if (linkedBuyer) {
        const served = ecoState.trading.servedBuyers[linkedBuyer.id];
        this.activePasarDialogLines = served
          ? [linkedBuyer.thankYouDialog, ...npc.dialogs]
          : [
              linkedBuyer.greetingDialog,
              `(${linkedBuyer.behaviorLabel} • Kebutuhan: ${linkedBuyer.categoryLabel}. ${linkedBuyer.behaviorHint})`
            ];
      } else {
        this.activePasarDialogLines = [...npc.dialogs];
      }
    } else {
      const loc = getLocationByMerchantRole(npc.roleId);
      if (loc) {
        this.activePasarDialogLines = [
          `${loc.npcMissionPrompt} (Pedoman anggaran lokasi: ${formatRupiah(loc.minBudget)} – ${formatRupiah(loc.maxBudget)}.)`,
          ...npc.dialogs
        ];
      } else {
        this.activePasarDialogLines = [...npc.dialogs];
      }
    }

    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    this.renderPasarNpcDialog();
    this.dialogOverlay?.classList.remove('hidden');
  }

  private interactWithPasarPoint(pt: PasarInteractivePoint | PasarPaket4InteractivePoint): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'pasar')) return;
    this.sound.init();

    if (pt.kind === 'trash' && pt.trashId) {
      const res = this.pasarEconomy.collectPasarTrash(pt.trashId);
      if (!res.ok) {
        this.ui.showToast(res.error ?? 'Sampah sudah dikumpulkan.');
        return;
      }
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 14);
      if (res.allCollected) {
        this.ui.showToast(
          `♻️ 6/6 sampah terkumpul (${res.itemName})! Sekarang pilah di Tempat Pemilahan Sampah.`
        );
      } else {
        this.ui.showToast(
          `♻️ Sampah terkumpul: ${res.collectedCount}/6 (${res.itemName})`
        );
      }
      return;
    }

    if (pt.kind === 'sorting-bins') {
      const ecoState = this.pasarEconomy.getState();
      if (ecoState.cleanup.missionStatus === 'COMPLETED') {
        this.pasarEconomyUI.openResultPanel();
      } else {
        this.pasarEconomyUI.openCleanupPanel();
      }
      return;
    }

    if (pt.kind === 'kiosk') {
      const ecoState = this.pasarEconomy.getState();
      if (ecoState.trading.missionStatus === 'AVAILABLE') {
        this.ui.showToast(
          '💬 Temui Penjaga Pasar di Zona 1 terlebih dahulu untuk menerima Misi Pedagang Cilik!'
        );
      }
      this.pasarEconomyUI.openTradingPanel('stock');
      return;
    }

    if (pt.kind === 'pickup' && pt.packageId) {
      const res = this.pasarEconomy.pickupDistributionPackage(pt.packageId);
      if (!res.ok) {
        this.ui.showToast(res.error ?? 'Gagal mengambil paket distribusi.');
        return;
      }
      this.sound.playChime();
      this.player.spawnBurstParticles(0xfbbf24, 14);
      this.ui.showToast(
        `📦 Mengambil ${res.packageName}! Antar ke ${res.targetZoneName}.`
      );
      return;
    }

    if (pt.kind === 'dropoff' && pt.zoneId) {
      const res = this.pasarEconomy.deliverDistributionPackage(pt.zoneId);
      if (!res.ok) {
        this.ui.showToast(res.error ?? 'Zona tujuan tidak cocok.');
        return;
      }
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 18);
      if (res.distributionJustCompleted) {
        this.ui.showToast(
          '🎉 SELAMAT! MISI DISTRIBUSI SELESAI (4/4)! Temui Penjaga Pasar di Zona 1 untuk Misi Pasar Bersih.'
        );
        this.pasarEconomyUI.openDistributionPanel();
      } else {
        this.ui.showToast(
          `✅ ${res.deliveredPackageName} terkirim! (${res.deliveredCount}/4) Kembali ke Zona 5 untuk paket berikutnya.`
        );
      }
    }
  }

  private renderPasarNpcDialog(): void {
    const npc = this.activePasarNpcDialog;
    if (!npc || !this.dialogTextEl || !this.dialogStepEl) return;

    const lines = this.activePasarDialogLines.length > 0 ? this.activePasarDialogLines : npc.dialogs;
    const total = Math.max(1, lines.length);
    const step = Math.min(this.dialogStep, total - 1);
    const isLast = step >= total - 1;

    if (this.dialogNameEl) {
      this.dialogNameEl.textContent = npc.name;
    }
    if (this.dialogRoleEl) {
      this.dialogRoleEl.textContent = npc.roleLabel;
    }
    this.dialogStepEl.textContent = `DIALOG ${step + 1} / ${total}`;
    this.dialogTextEl.textContent = lines[step] ?? '';

    if (this.btnDialogNext) this.btnDialogNext.style.display = isLast ? 'none' : 'inline-flex';
    if (this.btnDialogAccept) this.btnDialogAccept.style.display = 'none';
    if (this.btnDialogLater) this.btnDialogLater.style.display = 'none';
    if (this.btnDialogStartChallenge) this.btnDialogStartChallenge.style.display = 'none';
    if (this.btnDialogEnvStatusEl) this.btnDialogEnvStatusEl.style.display = 'none';
    if (this.btnDialogResultEl) this.btnDialogResultEl.classList.add('is-hidden');
    if (this.btnDialogClose) this.btnDialogClose.style.display = 'inline-flex';

    if (this.btnDialogPasarActionEl) {
      const ecoState = this.pasarEconomy.getState();
      if (npc.roleId === 'penjaga') {
        this.btnDialogPasarActionEl.classList.remove('is-hidden');
        this.btnDialogPasarActionEl.style.display = 'inline-flex';
        if (ecoState.missionStatus === 'NOT_STARTED') {
          this.btnDialogPasarActionEl.textContent = '🎯 TERIMA MISI BELANJA CERDAS';
        } else if (ecoState.missionStatus === 'ACTIVE') {
          this.btnDialogPasarActionEl.textContent = '🎯 LIHAT MISI BELANJA CERDAS';
        } else if (ecoState.trading.missionStatus === 'AVAILABLE') {
          this.btnDialogPasarActionEl.textContent = '🏪 TERIMA MISI PEDAGANG CILIK';
        } else if (ecoState.trading.missionStatus === 'ACTIVE') {
          this.btnDialogPasarActionEl.textContent = '🏪 BUKA KIOS PEDAGANG CILIK';
        } else if (ecoState.distribution.missionStatus === 'COMPLETED') {
          if (ecoState.cleanup.missionStatus === 'AVAILABLE') {
            this.btnDialogPasarActionEl.textContent = '♻️ TERIMA MISI PASAR BERSIH';
          } else if (ecoState.cleanup.missionStatus === 'ACTIVE') {
            this.btnDialogPasarActionEl.textContent = '♻️ LIHAT MISI PASAR BERSIH';
          } else if (ecoState.cleanup.missionStatus === 'COMPLETED') {
            this.btnDialogPasarActionEl.textContent = '🏆 HASIL & EVALUASI PASAR';
          } else {
            this.btnDialogPasarActionEl.textContent = '🚚 RINGKASAN MISI DISTRIBUSI';
          }
        } else {
          this.btnDialogPasarActionEl.textContent = '📊 LIHAT LAPORAN USAHA KIOS';
        }
      } else if (
        npc.roleId === 'petugas-distribusi' &&
        ecoState.trading.missionStatus === 'COMPLETED'
      ) {
        this.btnDialogPasarActionEl.classList.remove('is-hidden');
        this.btnDialogPasarActionEl.style.display = 'inline-flex';
        if (ecoState.distribution.missionStatus === 'AVAILABLE') {
          this.btnDialogPasarActionEl.textContent = '🚚 TERIMA MISI DISTRIBUSI';
        } else if (ecoState.distribution.missionStatus === 'ACTIVE') {
          this.btnDialogPasarActionEl.textContent = '🚚 LIHAT STATUS DISTRIBUSI';
        } else {
          this.btnDialogPasarActionEl.textContent = '🚚 LIHAT REFLEKSI DISTRIBUSI';
        }
      } else if (npc.roleId === 'pembeli' && ecoState.trading.missionStatus === 'ACTIVE') {
        const linkedBuyer = getBuyerByLinkedNpcId(npc.id);
        if (linkedBuyer) {
          this.btnDialogPasarActionEl.classList.remove('is-hidden');
          this.btnDialogPasarActionEl.style.display = 'inline-flex';
          const served = ecoState.trading.servedBuyers[linkedBuyer.id];
          this.btnDialogPasarActionEl.textContent = served
            ? '📊 LIHAT LAPORAN USAHA KIOS'
            : '🏪 LAYANI DI KIOS PEDAGANG CILIK';
        } else {
          this.btnDialogPasarActionEl.classList.add('is-hidden');
          this.btnDialogPasarActionEl.style.display = 'none';
        }
      } else {
        const loc = getLocationByMerchantRole(npc.roleId);
        if (loc) {
          this.btnDialogPasarActionEl.classList.remove('is-hidden');
          this.btnDialogPasarActionEl.style.display = 'inline-flex';
          const done = ecoState.completedLocations[loc.id];
          this.btnDialogPasarActionEl.textContent = done
            ? '✓ LIHAT KIOS (SUDAH LUNAS)'
            : '🛒 BUKA KATALOG & BELANJA';
        } else {
          this.btnDialogPasarActionEl.classList.add('is-hidden');
          this.btnDialogPasarActionEl.style.display = 'none';
        }
      }
    }
  }

  private closeRangerDialog(): void {
    this.isDialogOpen = false;
    this.activePasarNpcDialog = null;
    this.activePasarDialogLines = [];
    if (this.btnDialogPasarActionEl) {
      this.btnDialogPasarActionEl.classList.add('is-hidden');
      this.btnDialogPasarActionEl.style.display = 'none';
    }
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.dialogOverlay?.classList.add('hidden');
  }

  /* =================================================================
     BUILD 0.4B: SISTEM TANTANGAN LITERASI DAN NUMERASI
     ================================================================= */
  private initChallengeSystem(): void {
    this.challengeStoryText =
      'Beberapa bagian hutan Meratus mengalami kerusakan. Kita perlu memulihkan kawasan tersebut agar lingkungan tetap terjaga. ' +
      'Pos penjagaan memiliki 24 bibit pohon. Setiap petak penanaman membutuhkan 4 bibit. ' +
      'Setiap petak juga membutuhkan 3 liter air. Namun, persediaan air saat ini hanya 15 liter. ' +
      'Kita mempunyai tiga lokasi yang bisa dipilih untuk penanaman.';

    this.challengeQuestions = [
      {
        id: 'lit_1',
        stage: 'literacy',
        stageLabel: 'TAHAP LITERASI • SOAL 1/3',
        question: 'Berapa jumlah bibit pohon yang tersedia di pos penjagaan?',
        options: ['15 bibit', '24 bibit', '18 bibit'],
        correctIndex: 1,
        hint1: 'Bacalah kembali informasi tentang jumlah bibit yang dimiliki pos penjagaan.',
        hint2: 'Perhatikan kalimat: "Pos penjagaan memiliki 24 bibit pohon."',
        explanation:
          'Benar! Pos penjagaan memiliki 24 bibit pohon yang siap direncanakan untuk penanaman.'
      },
      {
        id: 'lit_2',
        stage: 'literacy',
        stageLabel: 'TAHAP LITERASI • SOAL 2/3',
        question: 'Berapa bibit yang diperlukan untuk setiap petak penanaman?',
        options: ['3 bibit', '4 bibit', '6 bibit'],
        correctIndex: 1,
        hint1: 'Cari informasi kebutuhan bibit untuk satu petak penanaman pada bacaan.',
        hint2: 'Perhatikan bagian: "Setiap petak penanaman membutuhkan 4 bibit."',
        explanation:
          'Tepat! Setiap satu petak penanaman membutuhkan 4 bibit pohon agar dapat tumbuh dengan baik.'
      },
      {
        id: 'lit_3',
        stage: 'literacy',
        stageLabel: 'TAHAP LITERASI • SOAL 3/3',
        question: 'Mengapa kita harus menghitung kebutuhan air sebelum mulai menanam?',
        options: [
          'Agar mengetahui apakah persediaan air cukup untuk seluruh penanaman.',
          'Agar jumlah bibit menjadi bertambah.',
          'Agar jumlah petak menjadi berkurang.'
        ],
        correctIndex: 0,
        hint1: 'Pikirkan hubungan antara kebutuhan air tiap petak dan persediaan air yang tersedia.',
        hint2: 'Menghitung kebutuhan air membantu kita memastikan air mencukupi sebelum menanam semua petak.',
        explanation:
          'Benar! Menghitung kebutuhan air memastikan persediaan air cukup untuk seluruh petak yang ditanami.'
      },
      {
        id: 'num_1',
        stage: 'numeracy',
        stageLabel: 'TAHAP NUMERASI • SOAL 1/3 (JUMLAH PETAK)',
        question:
          'Pos penjagaan memiliki 24 bibit pohon. Setiap petak membutuhkan 4 bibit. Berapa petak yang dapat ditanami?',
        options: ['4 petak', '5 petak', '6 petak'],
        correctIndex: 2,
        hint1: 'Pikirkan cara membagi seluruh bibit ke dalam kelompok yang sama banyak.',
        hint2: 'Coba hitung berapa kelompok berisi masing-masing 4 bibit dari total 24.',
        explanation:
          '24 ÷ 4 = 6 petak. Dengan 24 bibit dan 4 bibit setiap petak, kita dapat menanami 6 petak.'
      },
      {
        id: 'num_2',
        stage: 'numeracy',
        stageLabel: 'TAHAP NUMERASI • SOAL 2/3 (KEBUTUHAN AIR)',
        question:
          'Setiap petak membutuhkan 3 liter air. Kita akan menanam 6 petak. Berapa total air yang dibutuhkan?',
        options: ['12 liter', '18 liter', '24 liter'],
        correctIndex: 1,
        hint1: 'Setiap petak membutuhkan jumlah air yang sama.',
        hint2: 'Jumlah seluruh petak dikalikan kebutuhan air untuk satu petak.',
        explanation:
          '6 × 3 = 18 liter. Untuk menyiram 6 petak dengan kebutuhan 3 liter setiap petak, diperlukan 18 liter air.'
      },
      {
        id: 'num_3',
        stage: 'numeracy',
        stageLabel: 'TAHAP NUMERASI • SOAL 3/3 (KEKURANGAN AIR)',
        question:
          'Total kebutuhan air adalah 18 liter. Persediaan air hanya 15 liter. Berapa tambahan air yang diperlukan?',
        options: ['2 liter', '3 liter', '5 liter'],
        correctIndex: 1,
        hint1: 'Bandingkan kebutuhan air dengan air yang sudah tersedia.',
        hint2: 'Cari selisih antara 18 liter dan 15 liter.',
        explanation:
          '18 − 15 = 3 liter. Karena persediaan baru 15 liter, kita memerlukan tambahan 3 liter air.'
      }
    ];

    this.questionStates = this.challengeQuestions.map(() => ({
      answeredCorrectly: false,
      wrongAttempts: 0,
      wrongOptions: {}
    }));
    this.currentQuestionIndex = 0;

    this.challengeOverlay = document.getElementById('mq04b-challenge-overlay');
    this.challengeStagePill = document.getElementById('mq04b-stage-pill');
    this.challengeStageTitle = document.getElementById('mq04b-stage-title');
    this.progLitEl = document.getElementById('mq04b-prog-lit');
    this.progNumEl = document.getElementById('mq04b-prog-num');
    this.progTotEl = document.getElementById('mq04b-prog-tot');

    this.quizViewEl = document.getElementById('mq04b-quiz-view');
    this.summaryViewEl = document.getElementById('mq04b-summary-view');
    this.refTitleEl = document.getElementById('mq04b-ref-title');
    this.refStoryEl = document.getElementById('mq04b-ref-story');
    this.dataGridEl = document.getElementById('mq04b-data-grid');
    this.questionBoxEl = document.getElementById('mq04b-question-box');
    this.questionTextEl = document.getElementById('mq04b-question-text');
    this.optionsListEl = document.getElementById('mq04b-options-list');
    this.feedbackEl = document.getElementById('mq04b-feedback');
    this.feedbackTitleEl = document.getElementById('mq04b-feedback-title');
    this.feedbackBodyEl = document.getElementById('mq04b-feedback-body');

    this.btnChallengeClose = document.getElementById('mq04b-btn-close');
    this.btnChallengeNext = document.getElementById('mq04b-btn-next');
    this.btnChallengeFinish = document.getElementById('mq04b-btn-finish');

    this.addElListener(this.challengeOverlay, 'pointerdown', (e) => e.stopPropagation());

    this.addElListener(this.btnChallengeClose, 'click', (e) => {
      e.stopPropagation();
      this.closeChallengePanel();
    });

    this.addElListener(this.btnChallengeNext, 'click', (e) => {
      e.stopPropagation();
      this.advanceChallengeStep();
    });

    this.addElListener(this.btnChallengeFinish, 'click', (e) => {
      e.stopPropagation();
      this.closeChallengePanel();
      this.ui.showToast('🎉 Tantangan 6/6 Selesai! Kunjungi 3 Papan Lokasi di Meratus.');
    });
  }

  private openChallengePanel(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (this.missionState.status !== 'ACCEPTED') {
      this.ui.showToast('Terima misi dari Penjaga Hutan terlebih dahulu!');
      return;
    }
    if (
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isChallengeOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);
    this.syncMissionProgressUI();

    if (this.missionState.build04bCompleted) {
      this.renderChallengeSummary();
    } else {
      const nextUnsolved = this.questionStates.findIndex((st) => !st.answeredCorrectly);
      this.currentQuestionIndex = nextUnsolved >= 0 ? nextUnsolved : 0;
      this.renderChallengeQuestion();
    }

    this.challengeOverlay?.classList.remove('hidden');
  }

  private closeChallengePanel(): void {
    this.isChallengeOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.challengeOverlay?.classList.add('hidden');
  }

  private renderChallengeQuestion(): void {
    const q = this.challengeQuestions[this.currentQuestionIndex];
    const qState = this.questionStates[this.currentQuestionIndex];
    if (!q || !qState) return;

    if (this.quizViewEl) this.quizViewEl.style.display = 'block';
    if (this.summaryViewEl) this.summaryViewEl.style.display = 'none';

    this.challengeStagePill?.classList.toggle('numeracy', q.stage === 'numeracy');
    if (this.challengeStageTitle) this.challengeStageTitle.textContent = q.stageLabel;

    if (q.stage === 'literacy') {
      if (this.refTitleEl) this.refTitleEl.textContent = 'INFORMASI MISI HUTAN MERATUS';
      if (this.refStoryEl) {
        this.refStoryEl.style.display = 'block';
        this.refStoryEl.textContent = this.challengeStoryText;
      }
      if (this.dataGridEl) this.dataGridEl.style.display = 'none';
    } else {
      if (this.refTitleEl) this.refTitleEl.textContent = 'PAPAN INFORMASI SUMBER DAYA MERATUS';
      if (this.refStoryEl) this.refStoryEl.style.display = 'none';
      if (this.dataGridEl) this.dataGridEl.style.display = 'grid';
    }

    if (this.questionBoxEl) {
      this.questionBoxEl.style.animation = 'none';
      void this.questionBoxEl.offsetWidth;
      this.questionBoxEl.style.animation = 'mq04bFadeSlide 0.28s ease';
    }

    if (this.questionTextEl) this.questionTextEl.textContent = q.question;
    if (this.optionsListEl) {
      this.optionsListEl.innerHTML = '';
      const letters = ['A', 'B', 'C'];

      q.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mq04b-option-btn';

        if (qState.answeredCorrectly) {
          btn.disabled = true;
          if (idx === q.correctIndex) btn.classList.add('mq04b-opt-correct');
        } else if (qState.wrongOptions[idx]) {
          btn.classList.add('mq04b-opt-wrong');
        }

        const badge = document.createElement('span');
        badge.className = 'mq04b-option-letter';
        badge.textContent = letters[idx];

        const label = document.createElement('span');
        label.textContent = optText;

        btn.appendChild(badge);
        btn.appendChild(label);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleChallengeOptionSelect(idx);
        });
        this.optionsListEl?.appendChild(btn);
      });
    }

    if (this.feedbackEl && this.feedbackTitleEl && this.feedbackBodyEl && this.btnChallengeNext) {
      if (qState.answeredCorrectly) {
        this.feedbackEl.className = 'mq04b-feedback visible correct';
        this.feedbackTitleEl.textContent = '✓ BENAR!';
        this.feedbackBodyEl.textContent = q.explanation;
        this.btnChallengeNext.textContent =
          this.currentQuestionIndex === this.challengeQuestions.length - 1
            ? 'LIHAT HASIL ▶'
            : 'LANJUT ▶';
        this.btnChallengeNext.style.display = 'inline-flex';
      } else if (qState.wrongAttempts > 0) {
        const hintMsg =
          qState.wrongAttempts === 1 ? `PETUNJUK 1: ${q.hint1}` : `PETUNJUK 2: ${q.hint2}`;
        this.feedbackEl.className = 'mq04b-feedback visible wrong';
        this.feedbackTitleEl.textContent = '↻ COBA LAGI!';
        this.feedbackBodyEl.textContent = hintMsg;
        this.btnChallengeNext.style.display = 'none';
      } else {
        this.feedbackEl.className = 'mq04b-feedback';
        this.btnChallengeNext.style.display = 'none';
      }
    }
  }

  private handleChallengeOptionSelect(selectedIndex: number): void {
    const q = this.challengeQuestions[this.currentQuestionIndex];
    const qState = this.questionStates[this.currentQuestionIndex];
    if (!q || !qState || qState.answeredCorrectly) return;

    if (selectedIndex === q.correctIndex) {
      qState.answeredCorrectly = true;
      if (q.stage === 'literacy' && this.missionState.literacyScore < 3) {
        this.missionState.literacyScore++;
      } else if (q.stage === 'numeracy' && this.missionState.numeracyScore < 3) {
        this.missionState.numeracyScore++;
      }
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 10);
      this.syncMissionProgressUI();
      this.renderChallengeQuestion();
    } else {
      qState.wrongAttempts++;
      qState.wrongOptions[selectedIndex] = true;
      this.renderChallengeQuestion();
    }
  }

  private advanceChallengeStep(): void {
    const qState = this.questionStates[this.currentQuestionIndex];
    if (!qState || !qState.answeredCorrectly) return;

    this.sound.playChime();
    if (this.currentQuestionIndex < this.challengeQuestions.length - 1) {
      this.currentQuestionIndex++;
      this.renderChallengeQuestion();
    } else {
      this.missionState.build04bCompleted = true;
      this.player.spawnBurstParticles(0xfacc15, 16);
      this.syncMissionProgressUI();
      this.syncEvaluationProgress(true);
      this.renderChallengeSummary();
    }
  }

  private renderChallengeSummary(): void {
    if (this.quizViewEl) this.quizViewEl.style.display = 'none';
    if (this.summaryViewEl) this.summaryViewEl.style.display = 'block';

    this.challengeStagePill?.classList.remove('numeracy');
    if (this.challengeStageTitle) {
      this.challengeStageTitle.textContent = 'TANTANGAN LITERASI & NUMERASI SELESAI';
    }

    const lit = this.missionState.literacyScore;
    const num = this.missionState.numeracyScore;
    const tot = lit + num;

    const sumLitEl = document.getElementById('mq04b-sum-lit');
    const sumNumEl = document.getElementById('mq04b-sum-num');
    const sumTotEl = document.getElementById('mq04b-sum-tot');
    if (sumLitEl) sumLitEl.textContent = `${lit}/3`;
    if (sumNumEl) sumNumEl.textContent = `${num}/3`;
    if (sumTotEl) sumTotEl.textContent = `${tot}/6`;
  }

  /* =================================================================
     BUILD 0.4C: SISTEM BERPIKIR KRITIS DAN PENGAMBILAN KEPUTUSAN
     ================================================================= */
  private getVisitedLocationCount(): number {
    const v = this.missionState.visitedLocations;
    return (v.A ? 1 : 0) + (v.B ? 1 : 0) + (v.C ? 1 : 0);
  }

  private initCriticalThinkingSystem(): void {
    this.criticalQuestions = [
      {
        id: 'ct_1',
        stageLabel: 'BERPIKIR KRITIS • PERTANYAAN 1/3',
        question: 'Lokasi mana yang mempunyai kondisi tanah paling mendukung penanaman pohon?',
        options: ['Lembah Hijau.', 'Lereng Meratus.', 'Tanah Berbatu.'],
        correctIndex: 0,
        hint1:
          'Bandingkan kondisi tanah, kemiringan lahan, dan ketersediaan air pada ketiga papan informasi.',
        hint2: 'Pilih lokasi yang bertanah subur, permukaannya datar, dan dekat dengan sumber air.',
        explanation:
          'Sebab dan Akibat: Lembah Hijau memiliki tanah yang subur, permukaan datar, dan dekat sumber air sehingga akar bibit pohon dapat menyerap air dan nutrisi dengan baik.'
      },
      {
        id: 'ct_2',
        stageLabel: 'BERPIKIR KRITIS • PERTANYAAN 2/3',
        question:
          'Apa risiko utama jika menanam pohon pada lereng yang terlalu curam tanpa pengelolaan yang tepat?',
        options: [
          'Tanah berisiko mengalami erosi.',
          'Persediaan bibit bertambah.',
          'Tanah menjadi lebih datar.'
        ],
        correctIndex: 0,
        hint1: 'Ingat kembali kondisi Lereng Meratus saat air mengalir dari tempat tinggi ke rendah.',
        hint2: 'Pada lereng curam, aliran air yang cepat dapat mengikis lapisan tanah di permukaan.',
        explanation:
          'Sebab dan Akibat: Permukaan lereng yang curam membuat air mengalir dengan sangat cepat sehingga berisiko mengikis tanah (erosi) dan menghanyutkan bibit yang baru ditanam.'
      },
      {
        id: 'ct_3',
        stageLabel: 'BERPIKIR KRITIS • PERTANYAAN 3/3',
        question: 'Mengapa Tanah Berbatu membutuhkan persiapan lebih dahulu sebelum ditanami?',
        options: [
          'Karena kondisi tanah dan air perlu diperbaiki atau dikelola.',
          'Karena pohon tidak membutuhkan air.',
          'Karena semua tanah berbatu selalu subur.'
        ],
        correctIndex: 0,
        hint1: 'Perhatikan kondisi batu, kelembapan tanah, dan ketersediaan air pada papan Area C.',
        hint2:
          'Tanah yang berbatu dan kering tidak langsung siap ditanami tanpa memperbaiki tanah dan pengairannya.',
        explanation:
          'Sebab dan Akibat: Karena banyak batu, tanah kering, dan air terbatas, bibit akan sulit tumbuh jika kondisi tanah dan pasokan air tidak disiapkan serta dikelola lebih dahulu.'
      }
    ];

    this.criticalQuestionStates = this.criticalQuestions.map(() => ({
      answeredCorrectly: false,
      wrongAttempts: 0,
      wrongOptions: {}
    }));
    this.currentCriticalIndex = 0;

    this.hud04cGroupEl = document.getElementById('mq04c-hud-group');
    this.hud04cVisitEl = document.getElementById('mq04c-hud-visit');
    this.hud04cQuizEl = document.getElementById('mq04c-hud-quiz');
    this.hud04cDecisionEl = document.getElementById('mq04c-hud-decision');
    this.btnHud04cEl = document.getElementById('mq04c-hud-btn');

    this.locationOverlay = document.getElementById('mq04c-location-overlay');
    this.locBadgeEl = document.getElementById('mq04c-loc-badge');
    this.locVisitCountEl = document.getElementById('mq04c-loc-visit-count');
    this.locTitleEl = document.getElementById('mq04c-loc-title');
    this.locInfoEl = document.getElementById('mq04c-loc-info');
    this.locPotentialEl = document.getElementById('mq04c-loc-potential');
    this.btnLocClose = document.getElementById('mq04c-loc-btn-close');

    this.decisionOverlay = document.getElementById('mq04c-decision-overlay');
    this.decStagePillEl = document.getElementById('mq04c-dec-stage-pill');
    this.decStageTitleEl = document.getElementById('mq04c-dec-stage-title');
    this.decProgVisitEl = document.getElementById('mq04c-dec-prog-visit');
    this.decProgQuizEl = document.getElementById('mq04c-dec-prog-quiz');
    this.decProgFinalEl = document.getElementById('mq04c-dec-prog-final');

    this.decQuizViewEl = document.getElementById('mq04c-quiz-view');
    this.decQuestionBoxEl = document.getElementById('mq04c-question-box');
    this.decQuestionTextEl = document.getElementById('mq04c-question-text');
    this.decOptionsListEl = document.getElementById('mq04c-options-list');
    this.decQuizFeedbackEl = document.getElementById('mq04c-quiz-feedback');
    this.decQuizFeedbackTitleEl = document.getElementById('mq04c-quiz-feedback-title');
    this.decQuizFeedbackBodyEl = document.getElementById('mq04c-quiz-feedback-body');
    this.btnDecQuizClose = document.getElementById('mq04c-quiz-btn-close');
    this.btnDecQuizNext = document.getElementById('mq04c-quiz-btn-next');

    this.decFinalViewEl = document.getElementById('mq04c-final-view');
    this.decFinalFeedbackEl = document.getElementById('mq04c-final-feedback');
    this.decFinalFeedbackTitleEl = document.getElementById('mq04c-final-feedback-title');
    this.decFinalFeedbackBodyEl = document.getElementById('mq04c-final-feedback-body');
    this.btnDecFinalClose = document.getElementById('mq04c-final-btn-close');
    this.btnDecFinalSummary = document.getElementById('mq04c-final-btn-summary');

    this.decSummaryViewEl = document.getElementById('mq04c-summary-view');
    this.btnDecSummaryFinish = document.getElementById('mq04c-summary-btn-finish');

    this.addElListener(this.locationOverlay, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.decisionOverlay, 'pointerdown', (e) => e.stopPropagation());

    this.addElListener(this.btnLocClose, 'click', (e) => {
      e.stopPropagation();
      this.closeLocationInfoPanel();
    });

    this.addElListener(this.btnHud04cEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHud04cEl, 'click', (e) => {
      e.stopPropagation();
      if (this.isDialogOpen) this.closeRangerDialog();
      if (this.missionState.build04cCompleted || this.getVisitedLocationCount() === 3) {
        this.openCriticalDecisionPanel();
      } else {
        this.openLocationStatusOverview();
      }
    });

    this.addElListener(this.btnDecQuizClose, 'click', (e) => {
      e.stopPropagation();
      this.closeCriticalDecisionPanel();
    });

    this.addElListener(this.btnDecQuizNext, 'click', (e) => {
      e.stopPropagation();
      this.advanceCriticalQuestion();
    });

    (['A', 'B', 'C'] as AreaKey[]).forEach((areaKey) => {
      const btn = document.getElementById(`mq04c-choose-${areaKey}`);
      this.addElListener(btn, 'click', (e) => {
        e.stopPropagation();
        this.handleFinalAreaChoice(areaKey);
      });
    });

    this.addElListener(this.btnDecFinalClose, 'click', (e) => {
      e.stopPropagation();
      this.closeCriticalDecisionPanel();
    });

    this.addElListener(this.btnDecFinalSummary, 'click', (e) => {
      e.stopPropagation();
      this.sound.playChime();
      this.renderCriticalSummaryView();
    });

    this.addElListener(this.btnDecSummaryFinish, 'click', (e) => {
      e.stopPropagation();
      this.closeCriticalDecisionPanel();
      this.activateBuild04dResources();
      this.ui.showToast('🌱 Tahap Pengumpulan Aktif! Kumpulkan 6 paket bibit & 3L air.');
    });
  }

  private syncVisitChecklistUI(): void {
    const vCount = this.getVisitedLocationCount();
    if (this.locVisitCountEl) this.locVisitCountEl.textContent = `${vCount}/3`;

    (['A', 'B', 'C'] as AreaKey[]).forEach((k) => {
      const done = !!this.missionState.visitedLocations[k];
      const itemEl = document.getElementById(`mq04c-visit-item-${k}`);
      const statusEl = document.getElementById(`mq04c-visit-status-${k}`);
      if (itemEl) itemEl.classList.toggle('done', done);
      if (statusEl) statusEl.textContent = done ? 'SELESAI ✓' : 'BELUM DIKUNJUNGI';
    });
  }

  private openLocationInfoPanel(board: LocationBoard): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (this.missionState.status !== 'ACCEPTED' || !this.missionState.build04bCompleted) {
      this.ui.showToast('Selesaikan dulu Tantangan Literasi & Numerasi (6/6)!');
      return;
    }
    if (
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    )
      return;

    this.sound.init();
    this.sound.playChime();
    this.isLocationPanelOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    const firstVisit = !this.missionState.visitedLocations[board.id];
    if (firstVisit) {
      this.missionState.visitedLocations[board.id] = true;
      this.player.spawnBurstParticles(0x4ade80, 10);
      board.beaconRing.material.color.setHex(0x4ade80);
    }

    if (this.locBadgeEl) {
      this.locBadgeEl.textContent = `PAPAN INFORMASI LOKASI • AREA ${board.id}`;
      this.locBadgeEl.className =
        'mq04c-loc-badge' +
        (board.id === 'B' ? ' area-b' : board.id === 'C' ? ' area-c' : '');
    }
    if (this.locTitleEl) this.locTitleEl.textContent = board.name;
    if (this.locInfoEl) this.locInfoEl.textContent = board.info;
    if (this.locPotentialEl) this.locPotentialEl.textContent = board.potential;

    this.syncVisitChecklistUI();
    this.syncMissionProgressUI();
    this.locationOverlay?.classList.remove('hidden');

    if (firstVisit) {
      const totalV = this.getVisitedLocationCount();
      if (totalV === 3) {
        this.ui.showToast('🌟 Ketiga lokasi selesai dikunjungi (3/3)! Temui Penjaga Hutan.');
      } else {
        this.ui.showToast(`📍 Area ${board.id} (${board.name}) dikunjungi (${totalV}/3)`);
      }
    }
  }

  private openLocationStatusOverview(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    )
      return;
    this.sound.init();
    this.isLocationPanelOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    if (this.locBadgeEl) {
      this.locBadgeEl.textContent = 'PANDUAN EKSPLORASI LOKASI';
      this.locBadgeEl.className = 'mq04c-loc-badge';
    }
    if (this.locTitleEl) this.locTitleEl.textContent = 'KUNJUNGI KETIGA LOKASI PENANAMAN';
    if (this.locInfoEl) {
      this.locInfoEl.textContent =
        'Jelajahi Area A (Lembah Hijau), Area B (Lereng Meratus), dan Area C (Tanah Berbatu) lalu baca papan informasinya.';
    }
    if (this.locPotentialEl) {
      this.locPotentialEl.textContent =
        'Setelah ketiga lokasi selesai dikunjungi (3/3), kembali temui Penjaga Hutan.';
    }

    this.syncVisitChecklistUI();
    this.locationOverlay?.classList.remove('hidden');
  }

  private closeLocationInfoPanel(): void {
    this.isLocationPanelOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.locationOverlay?.classList.add('hidden');
  }

  private openCriticalDecisionPanel(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (this.missionState.status !== 'ACCEPTED' || !this.missionState.build04bCompleted) {
      this.ui.showToast('Selesaikan dulu Tantangan Literasi & Numerasi (6/6)!');
      return;
    }
    if (this.getVisitedLocationCount() < 3) {
      this.ui.showToast('Kunjungi ketiga lokasi penanaman (3/3) terlebih dahulu!');
      return;
    }
    if (
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    )
      return;

    this.sound.init();
    this.sound.playChime();
    this.isDecisionPanelOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);
    this.syncMissionProgressUI();

    if (this.missionState.build04cCompleted) {
      this.renderCriticalSummaryView();
    } else if (this.missionState.criticalQuizScore >= 3) {
      this.renderCriticalFinalView();
    } else {
      const nextUnsolved = this.criticalQuestionStates.findIndex((st) => !st.answeredCorrectly);
      this.currentCriticalIndex = nextUnsolved >= 0 ? nextUnsolved : 0;
      this.renderCriticalQuestionView();
    }

    this.decisionOverlay?.classList.remove('hidden');
  }

  private closeCriticalDecisionPanel(): void {
    this.isDecisionPanelOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.decisionOverlay?.classList.add('hidden');
  }

  private renderCriticalQuestionView(): void {
    const q = this.criticalQuestions[this.currentCriticalIndex];
    const qState = this.criticalQuestionStates[this.currentCriticalIndex];
    if (!q || !qState) return;

    if (this.decQuizViewEl) this.decQuizViewEl.style.display = 'block';
    if (this.decFinalViewEl) this.decFinalViewEl.style.display = 'none';
    if (this.decSummaryViewEl) this.decSummaryViewEl.style.display = 'none';

    this.decStagePillEl?.classList.remove('numeracy');
    if (this.decStageTitleEl) this.decStageTitleEl.textContent = q.stageLabel;

    if (this.decQuestionBoxEl) {
      this.decQuestionBoxEl.style.animation = 'none';
      void this.decQuestionBoxEl.offsetWidth;
      this.decQuestionBoxEl.style.animation = 'mq04bFadeSlide 0.28s ease';
    }

    if (this.decQuestionTextEl) this.decQuestionTextEl.textContent = q.question;
    if (this.decOptionsListEl) {
      this.decOptionsListEl.innerHTML = '';
      const letters = ['A', 'B', 'C'];

      q.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mq04b-option-btn';

        if (qState.answeredCorrectly) {
          btn.disabled = true;
          if (idx === q.correctIndex) btn.classList.add('mq04b-opt-correct');
        } else if (qState.wrongOptions[idx]) {
          btn.classList.add('mq04b-opt-wrong');
        }

        const badge = document.createElement('span');
        badge.className = 'mq04b-option-letter';
        badge.textContent = letters[idx];

        const label = document.createElement('span');
        label.textContent = optText;

        btn.appendChild(badge);
        btn.appendChild(label);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleCriticalOptionSelect(idx);
        });
        this.decOptionsListEl?.appendChild(btn);
      });
    }

    if (
      this.decQuizFeedbackEl &&
      this.decQuizFeedbackTitleEl &&
      this.decQuizFeedbackBodyEl &&
      this.btnDecQuizNext
    ) {
      if (qState.answeredCorrectly) {
        this.decQuizFeedbackEl.className = 'mq04b-feedback visible correct';
        this.decQuizFeedbackTitleEl.textContent = '✓ ANALISIS TEPAT!';
        this.decQuizFeedbackBodyEl.textContent = q.explanation;
        this.btnDecQuizNext.textContent =
          this.currentCriticalIndex === this.criticalQuestions.length - 1
            ? 'KEPUTUSAN AKHIR ▶'
            : 'LANJUT ▶';
        this.btnDecQuizNext.style.display = 'inline-flex';
      } else if (qState.wrongAttempts > 0) {
        const hintMsg =
          qState.wrongAttempts === 1 ? `PETUNJUK 1: ${q.hint1}` : `PETUNJUK 2: ${q.hint2}`;
        this.decQuizFeedbackEl.className = 'mq04b-feedback visible wrong';
        this.decQuizFeedbackTitleEl.textContent = '↻ COBA LAGI!';
        this.decQuizFeedbackBodyEl.textContent = hintMsg;
        this.btnDecQuizNext.style.display = 'none';
      } else {
        this.decQuizFeedbackEl.className = 'mq04b-feedback';
        this.btnDecQuizNext.style.display = 'none';
      }
    }
  }

  private handleCriticalOptionSelect(selectedIndex: number): void {
    const q = this.criticalQuestions[this.currentCriticalIndex];
    const qState = this.criticalQuestionStates[this.currentCriticalIndex];
    if (!q || !qState || qState.answeredCorrectly) return;

    if (selectedIndex === q.correctIndex) {
      qState.answeredCorrectly = true;
      if (this.missionState.criticalQuizScore < 3) {
        this.missionState.criticalQuizScore++;
      }
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 10);
      this.syncMissionProgressUI();
      this.renderCriticalQuestionView();
    } else {
      qState.wrongAttempts++;
      qState.wrongOptions[selectedIndex] = true;
      this.renderCriticalQuestionView();
    }
  }

  private advanceCriticalQuestion(): void {
    const qState = this.criticalQuestionStates[this.currentCriticalIndex];
    if (!qState || !qState.answeredCorrectly) return;

    this.sound.playChime();
    if (this.currentCriticalIndex < this.criticalQuestions.length - 1) {
      this.currentCriticalIndex++;
      this.renderCriticalQuestionView();
    } else {
      this.renderCriticalFinalView();
    }
  }

  private renderCriticalFinalView(): void {
    if (this.decQuizViewEl) this.decQuizViewEl.style.display = 'none';
    if (this.decFinalViewEl) this.decFinalViewEl.style.display = 'block';
    if (this.decSummaryViewEl) this.decSummaryViewEl.style.display = 'none';

    this.decStagePillEl?.classList.add('numeracy');
    if (this.decStageTitleEl) {
      this.decStageTitleEl.textContent = 'KEPUTUSAN AKHIR • PILIH LOKASI TERBAIK';
    }

    (['A', 'B', 'C'] as AreaKey[]).forEach((k) => {
      const btn = document.getElementById(`mq04c-choose-${k}`);
      if (!btn) return;
      btn.classList.remove('selected-best', 'selected-risk');
      if (this.missionState.selectedPlantingArea === 'A' && k === 'A') {
        btn.classList.add('selected-best');
      }
    });

    if (
      this.decFinalFeedbackEl &&
      this.decFinalFeedbackTitleEl &&
      this.decFinalFeedbackBodyEl &&
      this.btnDecFinalSummary
    ) {
      if (this.missionState.selectedPlantingArea === 'A') {
        this.decFinalFeedbackEl.className = 'mq04b-feedback visible correct';
        this.decFinalFeedbackTitleEl.textContent = '✓ KEPUTUSAN TEPAT — LEMBAH HIJAU (AREA A)';
        this.decFinalFeedbackBodyEl.textContent =
          'Lembah Hijau adalah lokasi paling tepat karena tanahnya subur, permukaannya relatif datar sehingga tidak rawan erosi, dan lokasinya dekat dengan sumber air.';
        this.btnDecFinalSummary.style.display = 'inline-flex';
      } else {
        this.decFinalFeedbackEl.className = 'mq04b-feedback';
        this.btnDecFinalSummary.style.display = 'none';
      }
    }
  }

  private handleFinalAreaChoice(areaKey: AreaKey): void {
    (['A', 'B', 'C'] as AreaKey[]).forEach((k) => {
      const btn = document.getElementById(`mq04c-choose-${k}`);
      btn?.classList.remove('selected-best', 'selected-risk');
    });

    const chosenBtn = document.getElementById(`mq04c-choose-${areaKey}`);
    if (
      !this.decFinalFeedbackEl ||
      !this.decFinalFeedbackTitleEl ||
      !this.decFinalFeedbackBodyEl ||
      !this.btnDecFinalSummary
    ) {
      return;
    }

    if (areaKey === 'A') {
      chosenBtn?.classList.add('selected-best');
      this.missionState.selectedPlantingArea = 'A';
      this.missionState.build04cCompleted = true;
      this.sound.playChime();
      this.player.spawnBurstParticles(0xfacc15, 16);
      this.activateBuild04dResources();
      this.syncMissionProgressUI();
      this.syncEvaluationProgress(true);

      this.decFinalFeedbackEl.className = 'mq04b-feedback visible correct';
      this.decFinalFeedbackTitleEl.textContent = '✓ KEPUTUSAN TEPAT — LEMBAH HIJAU (AREA A)';
      this.decFinalFeedbackBodyEl.textContent =
        'Lembah Hijau adalah pilihan terbaik! Tanah yang subur, permukaan lahan yang datar, dan ketersediaan air di dekat sungai sangat mendukung pertumbuhan bibit pohon secara optimal.';
      this.btnDecFinalSummary.style.display = 'inline-flex';
    } else if (areaKey === 'B') {
      if (!this.missionState.build04cCompleted) {
        this.finalAreaDecisionWrongAttempts++;
      }
      chosenBtn?.classList.add('selected-risk');
      this.decFinalFeedbackEl.className = 'mq04b-feedback visible wrong';
      this.decFinalFeedbackTitleEl.textContent =
        '⚠ PERTIMBANGKAN KEMBALI — KONSEKUENSI LERENG MERATUS';
      this.decFinalFeedbackBodyEl.textContent =
        'Konsekuensi: Permukaan Lereng Meratus cukup curam sehingga air mengalir terlalu cepat dan tanah berisiko mengalami erosi. Petunjuk: Cari area yang permukaannya lebih datar, subur, dan dekat sumber air!';
      this.btnDecFinalSummary.style.display = 'none';
    } else {
      if (!this.missionState.build04cCompleted) {
        this.finalAreaDecisionWrongAttempts++;
      }
      chosenBtn?.classList.add('selected-risk');
      this.decFinalFeedbackEl.className = 'mq04b-feedback visible wrong';
      this.decFinalFeedbackTitleEl.textContent =
        '⚠ PERTIMBANGKAN KEMBALI — KONSEKUENSI TANAH BERBATU';
      this.decFinalFeedbackBodyEl.textContent =
        'Konsekuensi: Tanah Berbatu memiliki banyak batu, kondisi kering, dan air terbatas sehingga memerlukan pengolahan tanah terlebih dahulu. Petunjuk: Pilih area yang sudah subur dan dekat sumber air!';
      this.btnDecFinalSummary.style.display = 'none';
    }
  }

  private renderCriticalSummaryView(): void {
    if (this.decQuizViewEl) this.decQuizViewEl.style.display = 'none';
    if (this.decFinalViewEl) this.decFinalViewEl.style.display = 'none';
    if (this.decSummaryViewEl) this.decSummaryViewEl.style.display = 'block';

    this.decStagePillEl?.classList.remove('numeracy');
    if (this.decStageTitleEl) {
      this.decStageTitleEl.textContent = 'BERPIKIR KRITIS & KEPUTUSAN SELESAI';
    }
  }

  private syncMissionProgressUI(): void {
    const vis = this.getActiveWorldMissionVisibility();
    if (this.missionHudEl) {
      this.missionHudEl.classList.toggle('visible', vis.showMeratusMissionHud);
    }
    if (this.missionHudTextEl) {
      this.missionHudTextEl.textContent = `MISI: ${this.missionState.missionName}`;
    }

    const lit = this.missionState.literacyScore;
    const num = this.missionState.numeracyScore;
    const tot = lit + num;

    if (this.progLitEl) this.progLitEl.textContent = `${lit}/3`;
    if (this.progNumEl) this.progNumEl.textContent = `${num}/3`;
    if (this.progTotEl) this.progTotEl.textContent = `${tot}/6`;

    if (this.hudProgressEl) {
      this.hudProgressEl.textContent = `Literasi: ${lit}/3 • Numerasi: ${num}/3`;
    }
    if (this.btnHudStartChallenge) {
      if (this.missionState.build04bCompleted) {
        this.btnHudStartChallenge.textContent = 'HASIL 6/6 ✓';
      } else if (tot > 0) {
        this.btnHudStartChallenge.textContent = `LANJUT (${tot}/6)`;
      } else {
        this.btnHudStartChallenge.textContent = 'MULAI TANTANGAN';
      }
    }

    const vCount = this.getVisitedLocationCount();
    const qCount = this.missionState.criticalQuizScore;
    const decDone =
      this.missionState.build04cCompleted && this.missionState.selectedPlantingArea === 'A';
    const decText = decDone ? 'SELESAI (AREA A)' : 'BELUM SELESAI';

    if (this.hud04cGroupEl) {
      this.hud04cGroupEl.classList.toggle('visible', vis.showMeratus04cGroup);
    }
    if (this.hud04cVisitEl) this.hud04cVisitEl.textContent = `${vCount}/3`;
    if (this.hud04cQuizEl) this.hud04cQuizEl.textContent = `${qCount}/3`;
    if (this.hud04cDecisionEl) this.hud04cDecisionEl.textContent = decText;
    if (this.btnHud04cEl) {
      if (decDone) {
        this.btnHud04cEl.textContent = 'HASIL AREA A ✓';
      } else if (vCount === 3) {
        this.btnHud04cEl.textContent = 'BERPIKIR KRITIS';
      } else {
        this.btnHud04cEl.textContent = `LOKASI (${vCount}/3)`;
      }
    }

    if (this.decProgVisitEl) this.decProgVisitEl.textContent = `${vCount}/3`;
    if (this.decProgQuizEl) this.decProgQuizEl.textContent = `${qCount}/3`;
    if (this.decProgFinalEl) this.decProgFinalEl.textContent = decText;

    this.syncInventoryHUD();
  }

  /* =================================================================
     BUILD 0.4D: PENGUMPULAN BIBIT, AIR, DAN SISTEM INVENTARIS
     ================================================================= */
  private isBuild04dUnlocked(): boolean {
    return (
      this.missionState.status === 'ACCEPTED' &&
      this.missionState.build04bCompleted &&
      this.missionState.build04cCompleted &&
      this.missionState.selectedPlantingArea === 'A'
    );
  }

  private initInventorySystem(): void {
    this.invPanelEl = document.getElementById('mq04d-inventory-hud');
    this.invStageBadgeEl = document.getElementById('mq04d-inv-stage-badge');
    this.invSeedCountEl = document.getElementById('mq04d-seed-count');
    this.invPacketSubEl = document.getElementById('mq04d-packet-sub');
    this.invPacketCountEl = document.getElementById('mq04d-packet-count');
    this.invSeedBarEl = document.getElementById('mq04d-seed-bar');

    this.invWaterCountEl = document.getElementById('mq04d-water-count');
    this.invWaterSubEl = document.getElementById('mq04d-water-sub');
    this.invWaterStatusEl = document.getElementById('mq04d-water-status');
    this.invWaterBarEl = document.getElementById('mq04d-water-bar');

    this.invGoal1El = document.getElementById('mq04d-goal-1');
    this.invGoal1TextEl = document.getElementById('mq04d-goal-1-text');
    this.invGoal2El = document.getElementById('mq04d-goal-2');
    this.invGoal2TextEl = document.getElementById('mq04d-goal-2-text');
    this.invNextStepEl = document.getElementById('mq04d-next-step');

    this.invPlantingCountEl = document.getElementById('mq04e-planting-count');
    this.invPlantingDetailEl = document.getElementById('mq04e-planting-detail');
    this.invPlantingBarEl = document.getElementById('mq04e-planting-bar');
    this.invGoal3El = document.getElementById('mq04e-goal-3');
    this.invGoal3TextEl = document.getElementById('mq04e-goal-3-text');

    this.invCareCountEl = document.getElementById('mq04f3-care-count');
    this.invCareDetailEl = document.getElementById('mq04f3-care-detail');
    this.invCareBarEl = document.getElementById('mq04f3-care-bar');
    this.invGoal4El = document.getElementById('mq04f3-goal-4');
    this.invGoal4TextEl = document.getElementById('mq04f3-goal-4-text');

    this.addElListener(this.invPanelEl, 'pointerdown', (e) => e.stopPropagation());
  }

  private activateBuild04dResources(): void {
    if (!this.isBuild04dUnlocked()) return;
    const meratusBuilder = this.worlds.meratus?.builder;
    if (meratusBuilder instanceof MeratusWorldBuilder) {
      meratusBuilder.syncCollectiblesVisibility(
        true,
        this.missionState.collectedSeedIds,
        this.missionState.extraWaterCollected
      );
      meratusBuilder.syncAllPlantingPlots(this.missionState.plantingPlots, true);
    }
    this.syncInventoryHUD();
  }

  private recomputePlantingCounts(): { planted: number; watered: number; grown: number } {
    const statuses = Object.values(this.missionState.plantingPlots);
    let planted = 0;
    let watered = 0;
    let grown = 0;
    for (let i = 0; i < statuses.length; i++) {
      const st = statuses[i];
      if (st !== 'KOSONG') planted++;
      if (st === 'SUDAH DISIRAM' || st === 'TUMBUH') watered++;
      if (st === 'TUMBUH') grown++;
    }
    this.missionState.plantedPlotsCount = planted;
    this.missionState.wateredPlotsCount = watered;
    this.missionState.grownPlotsCount = grown;
    this.missionState.caredPlotsCount = grown;
    return { planted, watered, grown };
  }

  private syncInventoryHUD(): void {
    if (!this.invPanelEl) return;
    const vis = this.getActiveWorldMissionVisibility();
    const unlocked = this.isBuild04dUnlocked();
    // Panel inventaris Meratus hanya ditampilkan saat berada di dunia Meratus Adventure
    this.invPanelEl.classList.toggle('visible', vis.showMeratusInventoryHud);
    if (!unlocked) return;

    const seeds = Math.min(24, Math.max(0, this.missionState.seeds));
    const packets = Math.min(6, Math.max(0, this.missionState.seedPacketsCollected));
    const water = Math.min(18, Math.max(0, this.missionState.water));
    const extraWaterDone = !!this.missionState.extraWaterCollected;
    const { planted, watered, grown } = this.recomputePlantingCounts();

    if (this.invSeedCountEl) this.invSeedCountEl.textContent = `${seeds}/24`;
    if (this.invPacketCountEl) this.invPacketCountEl.textContent = `${packets}/6`;
    if (this.invPacketSubEl) this.invPacketSubEl.classList.toggle('done', packets >= 6);
    if (this.invSeedBarEl) this.invSeedBarEl.style.width = `${(seeds / 24) * 100}%`;

    if (this.invWaterCountEl) this.invWaterCountEl.textContent = `${water}/18 liter`;
    if (this.invWaterStatusEl) {
      this.invWaterStatusEl.textContent = extraWaterDone ? 'TERKUMPUL ✓' : 'BELUM DIAMBIL';
    }
    if (this.invWaterSubEl) {
      this.invWaterSubEl.classList.toggle('done', extraWaterDone);
      this.invWaterSubEl.classList.toggle('water-sub', !extraWaterDone);
    }
    if (this.invWaterBarEl) this.invWaterBarEl.style.width = `${(water / 18) * 100}%`;

    if (this.invPlantingCountEl) {
      this.invPlantingCountEl.textContent = `${planted}/6`;
    }
    if (this.invPlantingDetailEl) {
      this.invPlantingDetailEl.textContent = `Ditanami: ${planted}/6 • Disiram: ${watered}/6`;
    }
    if (this.invPlantingBarEl) {
      this.invPlantingBarEl.style.width = `${(planted / 6) * 100}%`;
    }

    if (this.invCareCountEl) {
      this.invCareCountEl.textContent = `${grown}/6`;
    }
    if (this.invCareDetailEl) {
      this.invCareDetailEl.textContent = `Disiram: ${watered}/6 • Tumbuh: ${grown}/6`;
    }
    if (this.invCareBarEl) {
      this.invCareBarEl.style.width = `${(grown / 6) * 100}%`;
    }

    if (this.invGoal1El && this.invGoal1TextEl) {
      this.invGoal1El.classList.toggle('done', packets >= 6);
      this.invGoal1TextEl.textContent =
        packets >= 6
          ? `✓ TUJUAN 1: Paket bibit lengkap (${packets}/6)`
          : `TUJUAN 1: Kumpulkan enam paket bibit (${packets}/6)`;
    }

    if (this.invGoal2El && this.invGoal2TextEl) {
      this.invGoal2El.classList.toggle('done', extraWaterDone);
      this.invGoal2TextEl.textContent = extraWaterDone
        ? '✓ TUJUAN 2: Tambahan 3 liter air (TERKUMPUL)'
        : 'TUJUAN 2: Temukan tambahan 3 liter air (BELUM TERKUMPUL)';
    }

    if (this.invGoal3El && this.invGoal3TextEl) {
      const donePlanting = planted >= 6;
      this.invGoal3El.classList.toggle('done', donePlanting);
      this.invGoal3TextEl.textContent = donePlanting
        ? '✓ TUJUAN 3: 6 petak selesai ditanami (6/6)'
        : `TUJUAN 3: Tanam 6 petak penanaman (${planted}/6)`;
    }

    if (this.invGoal4El && this.invGoal4TextEl) {
      const doneCare = grown >= 6;
      this.invGoal4El.classList.toggle('done', doneCare);
      this.invGoal4TextEl.textContent = doneCare
        ? '✓ TUJUAN 4: Semua tanaman dirawat & tumbuh (6/6)'
        : `TUJUAN 4: Rawat & tumbuhkan 6 tanaman (${grown}/6)`;
    }

    const resourcesCollected = packets >= 6 && extraWaterDone;
    if (resourcesCollected && !this.missionState.build04dCompleted) {
      this.missionState.build04dCompleted = true;
    }

    if (this.invStageBadgeEl) {
      if (this.missionState.build04fCompleted) {
        this.invStageBadgeEl.textContent = 'PERAWATAN 6/6 ✓';
      } else if (this.missionState.build04eCompleted) {
        this.invStageBadgeEl.textContent = 'RAWAT TANAMAN';
      } else if (this.missionState.build04dCompleted) {
        this.invStageBadgeEl.textContent = 'TANAM 6 PETAK';
      } else {
        this.invStageBadgeEl.textContent = 'KUMPULKAN';
      }
    }

    if (this.invNextStepEl) {
      if (this.missionState.build04fCompleted) {
        this.invNextStepEl.style.display = 'block';
        this.invNextStepEl.textContent =
          '🎉 MISI PERAWATAN SELESAI (6/6)! Semua pohon di Hutan Meratus telah disiram dan tumbuh besar.';
      } else if (this.missionState.build04eCompleted) {
        this.invNextStepEl.style.display = 'block';
        this.invNextStepEl.textContent =
          '6 PETAK DITANAMI! Periksa tiap tanaman, siram 2L air, lalu selesaikan tahap pertumbuhannya.';
      } else if (this.missionState.build04dCompleted) {
        this.invNextStepEl.style.display = 'block';
        this.invNextStepEl.textContent =
          'SUMBER DAYA LENGKAP! Dekati 6 petak di Area A untuk menanam, menyiram (2L), dan menumbuhkan pohon.';
      } else {
        this.invNextStepEl.style.display = 'none';
      }
    }
  }

  private collectResourceItem(itemObj: CollectibleItem): void {
    if (!itemObj || !this.isBuild04dUnlocked()) return;
    if (itemObj.collected) return;

    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;

    if (itemObj.type === 'seed') {
      if (
        this.missionState.collectedSeedIds[itemObj.id] ||
        this.missionState.seedPacketsCollected >= 6
      ) {
        itemObj.collected = true;
        itemObj.group.visible = false;
        return;
      }
      itemObj.collected = true;
      this.missionState.collectedSeedIds[itemObj.id] = true;
      this.missionState.seedPacketsCollected = Math.min(
        6,
        this.missionState.seedPacketsCollected + 1
      );
      this.missionState.seeds = Math.min(24, this.missionState.seeds + 4);

      this.sound.init();
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 12);
      meratusWorld?.triggerCollectiblePickupAnim(itemObj);

      const pk = this.missionState.seedPacketsCollected;
      const sd = this.missionState.seeds;
      if (pk >= 6) {
        this.ui.showToast(`🌱 SEMUA PAKET BIBIT TERKUMPUL! (${sd} Bibit • 6/6 Paket)`);
      } else {
        this.ui.showToast(`🌱 +4 Bibit Pohon! (${sd} Bibit • ${pk}/6 Paket)`);
      }
    } else if (itemObj.type === 'water') {
      if (this.missionState.extraWaterCollected) {
        itemObj.collected = true;
        itemObj.group.visible = false;
        return;
      }
      itemObj.collected = true;
      this.missionState.extraWaterCollected = true;
      this.missionState.water = Math.min(18, this.missionState.water + 3);

      this.sound.init();
      this.sound.playChime();
      this.player.spawnBurstParticles(0x38bdf8, 14);
      meratusWorld?.triggerCollectiblePickupAnim(itemObj);

      this.ui.showToast(`💧 AIR TAMBAHAN DIAMBIL! (+3 Liter • ${this.missionState.water}/18 Liter)`);
    }

    const wasCompleted = this.missionState.build04dCompleted;
    this.syncInventoryHUD();

    if (!wasCompleted && this.missionState.build04dCompleted) {
      if (meratusWorld) {
        const areaABoard = meratusWorld.plantingLocationBoards.find((b) => b.id === 'A');
        areaABoard?.beaconRing.material.color.setHex(0xfacc15);
        meratusWorld.moveRangerNpcToAreaA();
      }
      this.schedule(() => {
        this.ui.showToast('🎉 SUMBER DAYA LENGKAP! Penjaga Hutan menunggumu di Area A untuk menanam.');
      }, 900);
    }
  }

  /* =================================================================
     BUILD 0.4E, 0.4F-1 & 0.4F-2: INTERAKSI PETAK, PEMERIKSAAN & PENYIRAMAN
     ================================================================= */
  private initPlantInspectionSystem(): void {
    this.plantOverlayEl = document.getElementById('mq04f1-plant-overlay');
    this.plantBadgeEl = document.getElementById('mq04f1-plant-badge');
    this.plantNumberEl = document.getElementById('mq04f1-plant-number');
    this.plantTitleEl = document.getElementById('mq04f1-plant-title');
    this.plantPlotNameEl = document.getElementById('mq04f1-plot-name');
    this.plantStatusEl = document.getElementById('mq04f1-plant-status');
    this.plantConditionEl = document.getElementById('mq04f1-plant-condition');
    this.plantWaterNeedEl = document.getElementById('mq04f2-water-need-status');
    this.plantWaterNeededEl = document.getElementById('mq04f2-water-needed');
    this.plantWaterAvailableEl = document.getElementById('mq04f2-water-available');
    this.plantCareInfoEl = document.getElementById('mq04f1-plant-care-info');
    this.plantActionHintEl = document.getElementById('mq04f2-action-hint');
    this.plantCareSlotEl = document.getElementById('mq04f1-care-actions-slot');
    this.btnPlantWaterEl = document.getElementById('mq04f2-btn-water') as HTMLButtonElement | null;
    this.btnPlantGrowEl = document.getElementById('mq04f3-btn-grow') as HTMLButtonElement | null;
    this.btnPlantCloseEl = document.getElementById('mq04f1-plant-btn-close');

    this.addElListener(this.plantOverlayEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.plantOverlayEl, 'click', (e) => {
      if (e.target === this.plantOverlayEl) {
        this.closePlantInspectionPanel();
      }
    });
    this.addElListener(this.btnPlantWaterEl, 'click', (e) => {
      e.stopPropagation();
      this.waterInspectedPlant();
    });
    this.addElListener(this.btnPlantGrowEl, 'click', (e) => {
      e.stopPropagation();
      this.completeInspectedPlantGrowth();
    });
    this.addElListener(this.btnPlantCloseEl, 'click', (e) => {
      e.stopPropagation();
      this.closePlantInspectionPanel();
    });
  }

  private getPlantInspectionData(plot: PlantingPlotRef): PlantInspectionRecord {
    const status = this.missionState.plantingPlots[plot.id] || 'KOSONG';
    const plantNumber = String(plot.index).padStart(2, '0');
    const plantName = `POHON ${plantNumber}`;
    const plotName = `${plot.label} • AREA A (LEMBAH HIJAU)`;
    const waterAvailable = Math.max(0, this.missionState.water);
    const reqWater = this.waterPerPlant;

    if (status === 'KOSONG') {
      const unlocked = this.isBuild04dUnlocked();
      const careInfo = !unlocked
        ? 'Petak masih kosong. Selesaikan tahap pemilihan lokasi Area A dan kumpulkan bibit pohon untuk mulai menanam.'
        : this.missionState.seeds < this.seedsPerPlot
          ? `Petak masih kosong. Kumpulkan paket bibit pohon (butuh ${this.seedsPerPlot} bibit, tersedia ${this.missionState.seeds} bibit) untuk menanami petak ini.`
          : 'Petak masih kosong dan siap ditanami menggunakan bibit pohon yang sudah kamu kumpulkan.';
      return {
        plotId: plot.id,
        plantNumber,
        plantName,
        plotName,
        plantingStatus: status,
        plantingStatusLabel: 'Belum ditanami (Kosong)',
        conditionLabel: 'Petak tanah masih kosong',
        waterNeedStatusLabel: 'Belum perlu disiram',
        waterNeededLiters: 0,
        waterAvailableLiters: waterAvailable,
        careInfo,
        actionHint: 'Tindakan: Tanam bibit pohon terlebih dahulu sebelum melakukan penyiraman.',
        canWater: false,
        canCompleteGrowth: false,
        needsWaterCare: false,
        waterCareAmount: 0,
        growthStage: 'EMPTY'
      };
    }

    if (status === 'SUDAH DITANAMI' || status === 'PERLU AIR') {
      const hasEnoughWater = waterAvailable >= reqWater;
      const isThirsty = status === 'PERLU AIR' || !hasEnoughWater;
      return {
        plotId: plot.id,
        plantNumber,
        plantName,
        plotName,
        plantingStatus: status,
        plantingStatusLabel: 'Sudah ditanam',
        conditionLabel: isThirsty ? 'Tunas perlu air segera' : 'Tunas kecil (baru ditanam)',
        waterNeedStatusLabel: hasEnoughWater ? 'Membutuhkan air' : 'Air tidak mencukupi',
        waterNeededLiters: reqWater,
        waterAvailableLiters: waterAvailable,
        careInfo: hasEnoughWater
          ? `Tanaman membutuhkan penyiraman sebesar ${reqWater} liter air agar dapat berkembang menjadi tanaman muda.`
          : `Air tidak mencukupi! Dibutuhkan ${reqWater} liter air, sementara persediaan air tersisa ${waterAvailable} liter.`,
        actionHint: hasEnoughWater
          ? `Tindakan: Tekan tombol SIRAM TANAMAN untuk menyiram (-${reqWater} liter air).`
          : 'Tindakan: Kumpulkan tambahan air terlebih dahulu sebelum menyiram tanaman ini.',
        canWater: true,
        canCompleteGrowth: false,
        needsWaterCare: true,
        waterCareAmount: reqWater,
        growthStage: isThirsty ? 'THIRSTY' : 'SPROUT'
      };
    }

    if (status === 'SUDAH DISIRAM') {
      return {
        plotId: plot.id,
        plantNumber,
        plantName,
        plotName,
        plantingStatus: status,
        plantingStatusLabel: 'Sudah disiram',
        conditionLabel: 'Tanaman muda (segar)',
        waterNeedStatusLabel: 'Sudah disiram ✓',
        waterNeededLiters: 0,
        waterAvailableLiters: waterAvailable,
        careInfo:
          'Tanaman ini sudah disiram dan mulai menjadi tanaman muda yang segar. Lanjutkan satu tahap perawatan lagi untuk menyelesaikan pertumbuhannya.',
        actionHint: 'Tindakan: Siap melanjutkan tahap pertumbuhan tanaman.',
        canWater: false,
        canCompleteGrowth: true,
        needsWaterCare: false,
        waterCareAmount: 0,
        growthStage: 'YOUNG_TREE'
      };
    }

    return {
      plotId: plot.id,
      plantNumber,
      plantName,
      plotName,
      plantingStatus: status,
      plantingStatusLabel: 'Sudah tumbuh ✓',
      conditionLabel: 'Tanaman besar & rimbun',
      waterNeedStatusLabel: 'Perawatan selesai ✓',
      waterNeededLiters: 0,
      waterAvailableLiters: waterAvailable,
      careInfo:
        'Tanaman ini sudah disiram dan berhasil tumbuh besar serta hijau subur di Area A (Lembah Hijau).',
      actionHint: 'Tindakan: Tidak perlu penyiraman lagi. Periksa petak tanaman lainnya!',
      canWater: false,
      canCompleteGrowth: false,
      needsWaterCare: false,
      waterCareAmount: 0,
      growthStage: 'GROWN_TREE'
    };
  }

  private renderPlantInspectionPanel(plot: PlantingPlotRef): void {
    const record = this.getPlantInspectionData(plot);

    if (this.plantBadgeEl) {
      this.plantBadgeEl.textContent = `PEMERIKSAAN TANAMAN • ${record.plotId.toUpperCase()}`;
      this.plantBadgeEl.className =
        'mq04c-loc-badge' +
        (record.plantingStatus === 'PERLU AIR' || record.plantingStatus === 'SUDAH DITANAMI'
          ? ' area-b'
          : record.plantingStatus === 'KOSONG'
            ? ' area-c'
            : '');
    }
    if (this.plantNumberEl) {
      this.plantNumberEl.textContent = `${record.plantNumber} / 06`;
    }
    if (this.plantTitleEl) {
      this.plantTitleEl.textContent = record.plantName;
    }
    if (this.plantPlotNameEl) {
      this.plantPlotNameEl.textContent = record.plotName;
    }
    if (this.plantStatusEl) {
      this.plantStatusEl.textContent = record.plantingStatusLabel;
    }
    if (this.plantConditionEl) {
      this.plantConditionEl.textContent = record.conditionLabel;
    }
    if (this.plantWaterNeedEl) {
      this.plantWaterNeedEl.textContent = record.waterNeedStatusLabel;
    }
    if (this.plantWaterNeededEl) {
      this.plantWaterNeededEl.textContent =
        record.waterNeededLiters > 0 ? `${record.waterNeededLiters} liter` : '0 liter';
    }
    if (this.plantWaterAvailableEl) {
      this.plantWaterAvailableEl.textContent = `${record.waterAvailableLiters} liter`;
    }
    if (this.plantCareInfoEl) {
      this.plantCareInfoEl.textContent = record.careInfo;
    }
    if (this.plantActionHintEl) {
      this.plantActionHintEl.textContent = record.actionHint;
    }

    const showWaterBtn = record.canWater;
    const showGrowBtn = record.canCompleteGrowth;
    const showCareSlot = showWaterBtn || showGrowBtn;

    this.plantCareSlotEl?.classList.toggle('is-hidden', !showCareSlot);
    if (this.btnPlantWaterEl) {
      this.btnPlantWaterEl.classList.toggle('is-hidden', !showWaterBtn);
      this.btnPlantWaterEl.disabled = this.isProcessingCareAction;
      this.btnPlantWaterEl.textContent = `💧 SIRAM TANAMAN (-${this.waterPerPlant} LITER)`;
    }
    if (this.btnPlantGrowEl) {
      this.btnPlantGrowEl.classList.toggle('is-hidden', !showGrowBtn);
      this.btnPlantGrowEl.disabled = this.isProcessingCareAction;
    }
  }

  private openPlantInspectionPanel(plot: PlantingPlotRef): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (
      !plot ||
      this.isPlantPanelOpen ||
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isPlantPanelOpen = true;
    this.inspectedPlotId = plot.id;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    this.renderPlantInspectionPanel(plot);
    this.plantOverlayEl?.classList.remove('hidden');
  }

  private closePlantInspectionPanel(): void {
    if (!this.isPlantPanelOpen && !this.inspectedPlotId) return;
    this.isPlantPanelOpen = false;
    this.inspectedPlotId = null;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.plantOverlayEl?.classList.add('hidden');
    this.tryOpenPendingResultScreen();
  }

  private waterInspectedPlant(): void {
    if (!this.isPlantPanelOpen || !this.inspectedPlotId) return;
    if (this.isProcessingCareAction) return;

    const now = performance.now();
    if (now < this.interactLockUntil) return;

    this.isProcessingCareAction = true;
    this.interactLockUntil = now + 450;

    try {
      const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
      const plot = meratusWorld?.plantingPlots.find((p) => p.id === this.inspectedPlotId) || null;
      if (!plot) return;

      const currentStatus = this.missionState.plantingPlots[plot.id] || 'KOSONG';

      // Pengaman: Jangan kurangi air jika tanaman belum ditanam atau sudah disiram/tumbuh
      if (currentStatus === 'KOSONG') {
        this.ui.showToast('🌱 Petak masih kosong. Tanam bibit terlebih dahulu!');
        this.renderPlantInspectionPanel(plot);
        return;
      }
      if (currentStatus === 'SUDAH DISIRAM' || currentStatus === 'TUMBUH') {
        this.ui.showToast(`💧 ${plot.label} sudah disiram! Air tidak dikurangi.`);
        this.renderPlantInspectionPanel(plot);
        return;
      }

      // Pengaman: Periksa kecukupan persediaan air (tepat 2 liter per tanaman)
      if (this.missionState.water < this.waterPerPlant) {
        if (currentStatus !== 'PERLU AIR') {
          this.missionState.plantingPlots[plot.id] = 'PERLU AIR';
          meratusWorld?.syncPlantingPlotVisual(plot.id, 'PERLU AIR', true, true);
        }
        this.ui.showToast(
          `💧 Air tidak mencukupi! Butuh ${this.waterPerPlant} liter (tersedia ${this.missionState.water} liter).`
        );
        this.syncInventoryHUD();
        this.renderPlantInspectionPanel(plot);
        return;
      }

      // Kurangi air tepat 2 liter dari inventaris yang sudah ada
      this.missionState.water = Math.max(0, this.missionState.water - this.waterPerPlant);
      this.missionState.plantingPlots[plot.id] = 'SUDAH DISIRAM';
      meratusWorld?.syncPlantingPlotVisual(plot.id, 'SUDAH DISIRAM', true, true);

      this.sound.init();
      this.sound.playChime();
      this.player.spawnBurstParticles(0x38bdf8, 12);
      this.syncInventoryHUD();
      this.refreshEnvironmentalRecovery();
      this.renderPlantInspectionPanel(plot);

      const plantNum = String(plot.index).padStart(2, '0');
      this.ui.showToast(
        `💧 POHON ${plantNum} berhasil disiram (-${this.waterPerPlant}L)! Sisa air: ${this.missionState.water} liter.`
      );
    } finally {
      this.isProcessingCareAction = false;
      if (this.btnPlantWaterEl) this.btnPlantWaterEl.disabled = false;
    }
  }

  private completeInspectedPlantGrowth(): void {
    if (!this.isPlantPanelOpen || !this.inspectedPlotId) return;
    if (this.isProcessingCareAction) return;

    const now = performance.now();
    if (now < this.interactLockUntil) return;

    this.isProcessingCareAction = true;
    this.interactLockUntil = now + 450;

    try {
      const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
      const plot = meratusWorld?.plantingPlots.find((p) => p.id === this.inspectedPlotId) || null;
      if (!plot) return;

      const currentStatus = this.missionState.plantingPlots[plot.id] || 'KOSONG';

      // Pengaman: Hanya tanaman yang SUDAH DISIRAM yang bisa melanjutkan tahap pertumbuhan (anti pertumbuhan ganda)
      if (currentStatus === 'TUMBUH') {
        this.ui.showToast(`🌳 ${plot.label} sudah tumbuh besar!`);
        this.renderPlantInspectionPanel(plot);
        return;
      }
      if (currentStatus !== 'SUDAH DISIRAM') {
        this.ui.showToast('💧 Siram tanaman terlebih dahulu sebelum menyelesaikan pertumbuhan.');
        this.renderPlantInspectionPanel(plot);
        return;
      }

      // Selesaikan tahap pertumbuhan tanpa mengurangi air atau benih
      this.missionState.plantingPlots[plot.id] = 'TUMBUH';
      meratusWorld?.syncPlantingPlotVisual(plot.id, 'TUMBUH', true, true);

      this.sound.init();
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 14);
      this.syncInventoryHUD();
      this.refreshEnvironmentalRecovery();
      this.renderPlantInspectionPanel(plot);

      const { grown } = this.recomputePlantingCounts();
      const plantNum = String(plot.index).padStart(2, '0');
      this.ui.showToast(`🌳 POHON ${plantNum} berhasil tumbuh besar! (TANAMAN DIRAWAT: ${grown}/6)`);

      if (grown >= 6) {
        this.completeBuild04fCareMission();
      }
    } finally {
      this.isProcessingCareAction = false;
      if (this.btnPlantGrowEl) this.btnPlantGrowEl.disabled = false;
    }
  }

  private interactWithPlantingPlot(plot: PlantingPlotRef): void {
    if (!plot) return;
    if (this.isProcessingPlotAction || this.isPlantPanelOpen) return;

    this.isProcessingPlotAction = true;
    this.interactLockUntil = performance.now() + 420;

    try {
      const currentStatus = this.missionState.plantingPlots[plot.id] || 'KOSONG';
      const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;

      // Sebelum tahap pengumpulan sumber daya 0.4D terbuka, interaksi petak hanya membuka pemeriksaan kondisi
      if (!this.isBuild04dUnlocked()) {
        this.openPlantInspectionPanel(plot);
        return;
      }

      this.sound.init();

      if (currentStatus === 'KOSONG') {
        // FITUR 2 (0.4E): Periksa ketersediaan benih sebelum menanam
        if (this.missionState.seeds < this.seedsPerPlot) {
          this.ui.showToast(
            `🌱 Benih tidak mencukupi! Butuh ${this.seedsPerPlot} bibit (tersedia ${this.missionState.seeds} bibit).`
          );
          this.openPlantInspectionPanel(plot);
          return;
        }

        this.missionState.seeds = Math.max(0, this.missionState.seeds - this.seedsPerPlot);
        this.missionState.plantingPlots[plot.id] = 'SUDAH DITANAMI';
        meratusWorld?.syncPlantingPlotVisual(plot.id, 'SUDAH DITANAMI', true, true);

        this.sound.playChime();
        this.player.spawnBurstParticles(0x4ade80, 12);
        this.syncInventoryHUD();
        this.refreshEnvironmentalRecovery();
        const { planted } = this.recomputePlantingCounts();
        this.ui.showToast(
          `🌱 ${plot.label} sudah ditanami (-${this.seedsPerPlot} Bibit • ${planted}/6)! Periksa untuk menyiram.`
        );
        if (planted >= 6) {
          this.completeBuild04eMission();
        }
        return;
      }

      // BUILD 0.4F-1, 0.4F-2 & 0.4F-3: Semua petak yang sudah ditanam membuka Panel Pemeriksaan & Perawatan
      this.openPlantInspectionPanel(plot);
    } finally {
      this.isProcessingPlotAction = false;
    }
  }

  private completeBuild04eMission(): void {
    // FITUR 7 (0.4E): Penyelesaian tahap penanaman 6/6 hanya terjadi satu kali
    if (this.missionState.build04eCompleted) return;
    this.missionState.build04eCompleted = true;

    const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
    meratusWorld?.moveRangerNpcToAreaA();

    this.sound.playChime();
    this.player.spawnBurstParticles(0xfacc15, 16);
    this.syncInventoryHUD();
    this.syncEvaluationProgress(true);

    this.schedule(() => {
      this.ui.showToast('🎉 PROGRES PENANAMAN 6/6! Rawat dan siram setiap tanaman agar tumbuh besar.');
    }, 550);
  }

  private completeBuild04fCareMission(): void {
    // FITUR 4 (0.4F-3): Penyelesaian misi perawatan 6/6 hanya terjadi satu kali
    if (this.missionState.build04fCompleted) return;
    this.missionState.build04fCompleted = true;
    this.missionState.build04eCompleted = true;

    const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
    meratusWorld?.moveRangerNpcToAreaA();

    this.sound.playChime();
    this.player.spawnBurstParticles(0xfacc15, 22);
    this.syncInventoryHUD();
    this.refreshEnvironmentalRecovery();
    this.syncEvaluationProgress(true);

    if (this.missionHudTextEl) {
      this.missionHudTextEl.textContent = `MISI PERAWATAN SELESAI: ${this.missionState.missionName} (6/6 ✓)`;
    }

    this.schedule(() => {
      this.ui.showToast('🎉 TANAMAN DIRAWAT: 6/6! Semua pohon di Hutan Meratus berhasil tumbuh besar!');
    }, 550);

    this.schedule(() => {
      this.ui.showToast('🌟 Terima kasih, Penyelamat Hutan Meratus! Misi perawatan selesai!');
    }, 2400);
  }

  /* =================================================================
     BUILD 0.4G: MENJAGA KESEIMBANGAN LINGKUNGAN (G-1 & G-2)
     ================================================================= */
  private initEnvMissionSystem(): void {
    this.envHudEl = document.getElementById('mq04g-env-hud');
    this.envG1PillEl = document.getElementById('mq04g-g1-pill');
    this.envTrashCountEl = document.getElementById('mq04g-trash-count');
    this.envG2PillEl = document.getElementById('mq04g-g2-pill');
    this.envG2StatusEl = document.getElementById('mq04g-g2-status');
    this.envG3PillEl = document.getElementById('mq04g-g3-pill');
    this.envG3StatusEl = document.getElementById('mq04g-g3-status');
    this.envDonePillEl = document.getElementById('mq04g-done-pill');
    this.btnEnvHudActionEl = document.getElementById('mq04g-hud-action-btn');

    this.addElListener(this.envHudEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnEnvHudActionEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnEnvHudActionEl, 'click', (e) => {
      e.stopPropagation();
      this.openEnvEduPanel();
    });

    this.initEnvEduSystem();
    this.initHabitatMissionSystem();
    this.initEnvStatusSystem();
    this.syncEnvMissionHUD();
    this.refreshEnvironmentalRecovery(false);
  }

  private initEnvEduSystem(): void {
    // 5 item sesuai persis dengan 5 objek sampah nyata di Sungai Meratus (G-1)
    const sortingQuestions: EnvEduQuestion[] = [
      {
        id: 'sort_1',
        stage: 'sorting',
        stageLabel: 'MEMILAH SAMPAH • ITEM 1/5',
        refTitle: 'SAMPAH TERKUMPUL #1: BOTOL PLASTIK BIRU',
        refBody: 'Botol minuman plastik bekas yang kamu ambil dari tepi selatan Sungai Meratus.',
        question: 'Termasuk kategori sampah apakah "Botol Plastik Biru"?',
        options: ['Plastik', 'Kertas', 'Organik'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Kertas berasal dari serat kayu dan mudah hancur di air, sedangkan botol minuman ini terbuat dari bahan plastik.',
          'Belum tepat. Sampah organik berasal dari sisa makhluk hidup seperti daun atau sisa makanan, bukan botol plastik.'
        ],
        correctExplanation:
          'Benar! Botol minuman bekas berbahan plastik termasuk kategori Plastik dan sebaiknya dipilah untuk didaur ulang.'
      },
      {
        id: 'sort_2',
        stage: 'sorting',
        stageLabel: 'MEMILAH SAMPAH • ITEM 2/5',
        refTitle: 'SAMPAH TERKUMPUL #2: BOTOL PLASTIK BENING',
        refBody: 'Botol air kemasan plastik yang tertinggal dekat jembatan Sungai Meratus.',
        question: 'Termasuk kategori sampah apakah "Botol Plastik Bening"?',
        options: ['Plastik', 'Kertas', 'Organik'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Botol bening ini tidak terbuat dari kertas, melainkan dari bahan plastik kemasan.',
          'Belum tepat. Sampah organik dapat membusuk alami dengan cepat, sedangkan botol plastik membutuhkan waktu sangat lama untuk terurai.'
        ],
        correctExplanation:
          'Tepat! Botol Plastik Bening termasuk kategori Plastik yang dapat dikumpulkan dan didaur ulang.'
      },
      {
        id: 'sort_3',
        stage: 'sorting',
        stageLabel: 'MEMILAH SAMPAH • ITEM 3/5',
        refTitle: 'SAMPAH TERKUMPUL #3: KANTONG PLASTIK',
        refBody: 'Kantong belanja plastik ringan yang tersangkut di tepian utara sungai.',
        question: 'Termasuk kategori sampah apakah "Kantong Plastik"?',
        options: ['Plastik', 'Kertas', 'Organik'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Kantong belanja ini tahan air dan terbuat dari polimer plastik, bukan kertas.',
          'Belum tepat. Kantong plastik bukan berasal dari tumbuhan atau hewan, jadi bukan sampah organik.'
        ],
        correctExplanation:
          'Benar! Kantong plastik adalah sampah Plastik yang ringan namun berbahaya bila terbawa arus sungai.'
      },
      {
        id: 'sort_4',
        stage: 'sorting',
        stageLabel: 'MEMILAH SAMPAH • ITEM 4/5',
        refTitle: 'SAMPAH TERKUMPUL #4: KEMASAN PLASTIK',
        refBody: 'Bungkus makanan berbahan plastik yang ditemukan di pinggir aliran Sungai Meratus.',
        question: 'Termasuk kategori sampah apakah "Kemasan Plastik"?',
        options: ['Plastik', 'Kertas', 'Organik'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Bungkus makanan ini berlapis plastik, bukan lembaran kertas biasa.',
          'Belum tepat. Kemasan plastik tidak dapat dijadikan kompos alami seperti sampah organik.'
        ],
        correctExplanation:
          'Benar! Kemasan makanan berbahan plastik termasuk kategori Plastik.'
      },
      {
        id: 'sort_5',
        stage: 'sorting',
        stageLabel: 'MEMILAH SAMPAH • ITEM 5/5',
        refTitle: 'SAMPAH TERKUMPUL #5: SAMPAH KERTAS',
        refBody: 'Gulungan kertas bekas yang basah di tepi barat laut Sungai Meratus.',
        question: 'Termasuk kategori sampah apakah "Sampah Kertas"?',
        options: ['Plastik', 'Kertas', 'Organik'],
        correctIndex: 1,
        wrongFeedbacks: [
          'Belum tepat. Lembaran kertas bukan terbuat dari plastik sintetis.',
          '',
          'Hampir! Kertas memang berasal dari serat kayu, tetapi dalam pemilahan sampah harian kertas dikelompokkan khusus pada kategori Kertas agar mudah didaur ulang.'
        ],
        correctExplanation:
          'Tepat! Sampah kertas masuk kategori Kertas sehingga bisa dipisahkan dan didaur ulang menjadi kertas baru.'
      }
    ];

    const literacyQuestions: EnvEduQuestion[] = [
      {
        id: 'env_lit_1',
        stage: 'literacy',
        stageLabel: 'LITERASI LINGKUNGAN • SOAL 1/3',
        refTitle: 'MENJAGA EKOSISTEM SUNGAI MERATUS',
        refBody:
          'Sungai Meratus adalah sumber air dan tempat hidup berbagai ikan serta satwa air. Sampah plastik sangat sulit terurai di alam.',
        question: 'Mengapa membuang sampah plastik ke sungai dapat membahayakan ikan?',
        options: [
          'Karena plastik sulit terurai, mencemari air, dan dapat tertelan oleh ikan.',
          'Karena plastik membuat air sungai menjadi lebih jernih dan segar.',
          'Karena ikan membutuhkan plastik sebagai makanan utama.'
        ],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Plastik justru mengotori air sungai dan dapat terpecah menjadi serpihan kecil yang mencemari habitat air.',
          'Belum tepat. Ikan tidak dapat mencerna plastik; jika tertelan, plastik dapat membahayakan kesehatan dan kelangsungan hidup ikan.'
        ],
        correctExplanation:
          'Benar! Plastik sulit terurai, mencemari kualitas air sungai, dan serpihannya berbahaya bila tertelan oleh ikan.'
      },
      {
        id: 'env_lit_2',
        stage: 'literacy',
        stageLabel: 'LITERASI LINGKUNGAN • SOAL 2/3',
        refTitle: 'MANFAAT MEMILAH SAMPAH',
        refBody:
          'Setiap jenis sampah memiliki cara pengolahan yang berbeda. Plastik dan kertas dapat didaur ulang jika dipisahkan dengan benar.',
        question: 'Mengapa sampah perlu dipilah sebelum dibuang?',
        options: [
          'Agar semua sampah bisa langsung dibuang bersama ke sungai.',
          'Agar sampah seperti plastik dan kertas mudah didaur ulang serta tidak mencemari lingkungan.',
          'Agar timbunan sampah di alam semakin bertambah banyak.'
        ],
        correctIndex: 1,
        wrongFeedbacks: [
          'Belum tepat. Membuang sampah ke sungai justru merusak ekosistem dan mencemari sumber air.',
          '',
          'Belum tepat. Memilah sampah justru membantu mengurangi timbunan sampah karena bahan yang layak bisa didaur ulang.'
        ],
        correctExplanation:
          'Tepat! Memilah sampah memudahkan proses daur ulang plastik dan kertas serta mengurangi pencemaran lingkungan.'
      },
      {
        id: 'env_lit_3',
        stage: 'literacy',
        stageLabel: 'LITERASI LINGKUNGAN • SOAL 3/3',
        refTitle: 'SUNGAI DAN KEHIDUPAN MASYARAKAT',
        refBody:
          'Masyarakat di sekitar Sungai Meratus memanfaatkan sungai untuk kebutuhan sehari-hari, pertanian, dan menjaga keseimbangan alam.',
        question: 'Apa dampak penumpukan sampah terhadap kehidupan masyarakat di sekitar sungai?',
        options: [
          'Aliran sungai menjadi semakin lancar dan bebas banjir.',
          'Air sungai menjadi kotor, menimbulkan bau, dan berisiko menyumbat aliran air.',
          'Pasokan air bersih siap minum warga bertambah banyak.'
        ],
        correctIndex: 1,
        wrongFeedbacks: [
          'Belum tepat. Tumpukan sampah justru menghambat aliran air dan meningkatkan risiko luapan air saat hujan deras.',
          '',
          'Belum tepat. Sampah menurunkan kualitas air sehingga air sungai tidak sehat digunakan masyarakat.'
        ],
        correctExplanation:
          'Benar! Penumpukan sampah mengotori air, menimbulkan bau tidak sedap, dan dapat menyumbat aliran sungai.'
      }
    ];

    const numeracyQuestions: EnvEduQuestion[] = [
      {
        id: 'env_num_1',
        stage: 'numeracy',
        stageLabel: 'NUMERASI LINGKUNGAN • SOAL 1/4',
        refTitle: 'DATA SAMPAH NYATA DARI SUNGAI MERATUS',
        refBody: 'Gunakan data 5 objek sampah yang benar-benar kamu kumpulkan pada Bagian G-1.',
        showDataGrid: true,
        question:
          'Berapa jumlah seluruh sampah plastik yang kamu kumpulkan (2 botol plastik + 2 plastik lainnya)?',
        options: ['2 sampah plastik', '4 sampah plastik', '5 sampah plastik'],
        correctIndex: 1,
        wrongFeedbacks: [
          'Belum tepat. 2 adalah jumlah botol plastik saja; tambahkan juga 2 sampah plastik lainnya (2 + 2).',
          '',
          'Belum tepat. 5 adalah total semua sampah termasuk 1 kertas. Hitung khusus kategori plastik: 2 + 2 = 4.'
        ],
        correctExplanation:
          'Benar! 2 botol plastik + 2 sampah plastik lainnya = 4 sampah plastik.'
      },
      {
        id: 'env_num_2',
        stage: 'numeracy',
        stageLabel: 'NUMERASI LINGKUNGAN • SOAL 2/4',
        refTitle: 'DATA SAMPAH NYATA DARI SUNGAI MERATUS',
        refBody: 'Perhatikan jumlah sampah kertas yang terkumpul dari tepi Sungai Meratus.',
        showDataGrid: true,
        question: 'Berapa jumlah sampah kertas yang berhasil kamu kumpulkan?',
        options: ['1 sampah kertas', '2 sampah kertas', '3 sampah kertas'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Periksa kembali data sampah nyata di atas: hanya ada 1 objek Sampah Kertas.',
          'Belum tepat. Dari 5 sampah yang dikumpulkan, 4 adalah plastik dan hanya 1 adalah kertas.'
        ],
        correctExplanation:
          'Tepat! Jumlah sampah kertas yang dikumpulkan dari Sungai Meratus adalah 1 buah.'
      },
      {
        id: 'env_num_3',
        stage: 'numeracy',
        stageLabel: 'NUMERASI LINGKUNGAN • SOAL 3/4',
        refTitle: 'DATA SAMPAH NYATA DARI SUNGAI MERATUS',
        refBody: 'Bandingkan jumlah kategori Plastik (4), Kertas (1), dan Organik (0).',
        showDataGrid: true,
        question: 'Kategori sampah manakah yang jumlahnya paling banyak ditemukan di sungai?',
        options: ['Plastik (4 buah)', 'Kertas (1 buah)', 'Organik (0 buah)'],
        correctIndex: 0,
        wrongFeedbacks: [
          '',
          'Belum tepat. Kertas hanya berjumlah 1 buah, lebih sedikit dibandingkan Plastik yang berjumlah 4 buah.',
          'Belum tepat. Tidak ada sampah organik (0 buah) di antara 5 sampah yang dikumpulkan.'
        ],
        correctExplanation:
          'Benar! Plastik adalah kategori terbanyak dengan jumlah 4 buah (lebih banyak dari Kertas 1 buah dan Organik 0 buah).'
      },
      {
        id: 'env_num_4',
        stage: 'numeracy',
        stageLabel: 'NUMERASI LINGKUNGAN • SOAL 4/4',
        refTitle: 'DATA SAMPAH NYATA DARI SUNGAI MERATUS',
        refBody: 'Jumlahkan seluruh sampah dari semua kategori (Plastik 4 + Kertas 1 + Organik 0).',
        showDataGrid: true,
        question: 'Berapa jumlah keseluruhan sampah yang telah kamu kumpulkan dari Sungai Meratus?',
        options: ['4 sampah', '5 sampah', '6 sampah'],
        correctIndex: 1,
        wrongFeedbacks: [
          'Belum tepat. 4 hanya jumlah sampah plastik; jangan lupa menambahkan 1 sampah kertas (4 + 1).',
          '',
          'Belum tepat. Hitung ulang jumlah data: 2 botol plastik + 2 plastik lainnya + 1 kertas = 5 sampah.'
        ],
        correctExplanation:
          'Tepat! 4 sampah plastik + 1 sampah kertas + 0 organik = 5 sampah keseluruhan.'
      }
    ];

    this.envEduQuestions = [...sortingQuestions, ...literacyQuestions, ...numeracyQuestions];
    this.envEduStates = this.envEduQuestions.map(() => ({
      answeredCorrectly: false,
      wrongAttempts: 0,
      wrongOptions: {}
    }));
    this.currentEnvEduIndex = 0;

    this.envEduOverlayEl = document.getElementById('mq04g-edu-overlay');
    this.envEduStagePillEl = document.getElementById('mq04g-edu-stage-pill');
    this.envEduStageTitleEl = document.getElementById('mq04g-edu-stage-title');
    this.envProgSortEl = document.getElementById('mq04g-prog-sort');
    this.envProgLitEl = document.getElementById('mq04g-prog-lit');
    this.envProgNumEl = document.getElementById('mq04g-prog-num');
    this.envEduQuizViewEl = document.getElementById('mq04g-edu-quiz-view');
    this.envEduSummaryViewEl = document.getElementById('mq04g-edu-summary-view');
    this.envEduRefTitleEl = document.getElementById('mq04g-edu-ref-title');
    this.envEduRefBodyEl = document.getElementById('mq04g-edu-ref-body');
    this.envEduDataGridEl = document.getElementById('mq04g-edu-data-grid');
    this.envEduQuestionBoxEl = document.getElementById('mq04g-edu-question-box');
    this.envEduQuestionTextEl = document.getElementById('mq04g-edu-question-text');
    this.envEduOptionsListEl = document.getElementById('mq04g-edu-options-list');
    this.envEduFeedbackEl = document.getElementById('mq04g-edu-feedback');
    this.envEduFeedbackTitleEl = document.getElementById('mq04g-edu-feedback-title');
    this.envEduFeedbackBodyEl = document.getElementById('mq04g-edu-feedback-body');
    this.btnEnvEduCloseEl = document.getElementById('mq04g-edu-btn-close');
    this.btnEnvEduNextEl = document.getElementById('mq04g-edu-btn-next');
    this.btnEnvEduFinishEl = document.getElementById('mq04g-edu-btn-finish');

    this.addElListener(this.envEduOverlayEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnEnvEduCloseEl, 'click', (e) => {
      e.stopPropagation();
      this.closeEnvEduPanel();
    });
    this.addElListener(this.btnEnvEduNextEl, 'click', (e) => {
      e.stopPropagation();
      this.advanceEnvEduStep();
    });
    this.addElListener(this.btnEnvEduFinishEl, 'click', (e) => {
      e.stopPropagation();
      this.closeEnvEduPanel();
      this.ui.showToast('🌿 Kunjungi Kawasan Hutan Terganggu di barat laut sungai untuk Bagian G-3!');
    });
  }

  private openEnvEduPanel(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (!this.envMissionState.g1Completed) {
      this.ui.showToast(
        `🧹 Kumpulkan dulu seluruh 5 sampah sungai (${this.envMissionState.trashCollectedCount}/5)!`
      );
      return;
    }
    if (
      this.isEnvEduOpen ||
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isEnvEduOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    if (this.envMissionState.g2Completed) {
      this.renderEnvEduSummary();
    } else {
      const nextUnsolved = this.envEduStates.findIndex((st) => !st.answeredCorrectly);
      this.currentEnvEduIndex = nextUnsolved >= 0 ? nextUnsolved : 0;
      this.renderEnvEduQuestion();
    }

    this.envEduOverlayEl?.classList.remove('hidden');
  }

  private closeEnvEduPanel(): void {
    if (!this.isEnvEduOpen) return;
    this.isEnvEduOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.envEduOverlayEl?.classList.add('hidden');
    this.tryOpenPendingResultScreen();
  }

  private syncEnvEduProgressBadges(): void {
    if (this.envProgSortEl) {
      this.envProgSortEl.textContent = `${this.envMissionState.sortingCorrectCount}/5`;
    }
    if (this.envProgLitEl) {
      this.envProgLitEl.textContent = `${this.envMissionState.envLiteracyScore}/${this.envMissionState.envLiteracyMax}`;
    }
    if (this.envProgNumEl) {
      this.envProgNumEl.textContent = `${this.envMissionState.envNumeracyScore}/${this.envMissionState.envNumeracyMax}`;
    }
  }

  private renderEnvEduQuestion(lastWrongIdx?: number): void {
    const q = this.envEduQuestions[this.currentEnvEduIndex];
    const qState = this.envEduStates[this.currentEnvEduIndex];
    if (!q || !qState) return;

    this.syncEnvEduProgressBadges();

    if (this.envEduQuizViewEl) this.envEduQuizViewEl.style.display = 'block';
    if (this.envEduSummaryViewEl) this.envEduSummaryViewEl.style.display = 'none';

    this.envEduStagePillEl?.classList.toggle('numeracy', q.stage === 'numeracy');
    if (this.envEduStageTitleEl) this.envEduStageTitleEl.textContent = q.stageLabel;
    if (this.envEduRefTitleEl) this.envEduRefTitleEl.textContent = q.refTitle;
    if (this.envEduRefBodyEl) this.envEduRefBodyEl.textContent = q.refBody;
    if (this.envEduDataGridEl) {
      this.envEduDataGridEl.classList.toggle('is-hidden', !q.showDataGrid);
    }

    if (this.envEduQuestionBoxEl) {
      this.envEduQuestionBoxEl.style.animation = 'none';
      void this.envEduQuestionBoxEl.offsetWidth;
      this.envEduQuestionBoxEl.style.animation = 'mq04bFadeSlide 0.25s ease';
    }

    if (this.envEduQuestionTextEl) this.envEduQuestionTextEl.textContent = q.question;
    if (this.envEduOptionsListEl) {
      this.envEduOptionsListEl.innerHTML = '';
      const letters = ['A', 'B', 'C'];
      q.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mq04b-option-btn';

        if (qState.answeredCorrectly) {
          btn.disabled = true;
          if (idx === q.correctIndex) btn.classList.add('mq04b-opt-correct');
        } else if (qState.wrongOptions[idx]) {
          btn.classList.add('mq04b-opt-wrong');
        }

        const badge = document.createElement('span');
        badge.className = 'mq04b-option-letter';
        badge.textContent = letters[idx] || String(idx + 1);

        const label = document.createElement('span');
        label.textContent = optText;

        btn.appendChild(badge);
        btn.appendChild(label);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleEnvEduOptionSelect(idx);
        });
        this.envEduOptionsListEl?.appendChild(btn);
      });
    }

    if (
      this.envEduFeedbackEl &&
      this.envEduFeedbackTitleEl &&
      this.envEduFeedbackBodyEl &&
      this.btnEnvEduNextEl
    ) {
      if (qState.answeredCorrectly) {
        this.envEduFeedbackEl.className = 'mq04b-feedback visible correct';
        this.envEduFeedbackTitleEl.textContent = '✓ JAWABAN TEPAT!';
        this.envEduFeedbackBodyEl.textContent = q.correctExplanation;
        this.btnEnvEduNextEl.textContent =
          this.currentEnvEduIndex === this.envEduQuestions.length - 1
            ? 'LIHAT RINGKASAN ▶'
            : 'LANJUT ▶';
        this.btnEnvEduNextEl.style.display = 'inline-flex';
      } else if (qState.wrongAttempts > 0) {
        const msg =
          (typeof lastWrongIdx === 'number' && q.wrongFeedbacks[lastWrongIdx]) ||
          'Belum tepat. Coba perhatikan kembali informasi dan data sampah di atas!';
        this.envEduFeedbackEl.className = 'mq04b-feedback visible wrong';
        this.envEduFeedbackTitleEl.textContent = '💡 MARI BELAJAR & COBA LAGI';
        this.envEduFeedbackBodyEl.textContent = msg;
        this.btnEnvEduNextEl.style.display = 'none';
      } else {
        this.envEduFeedbackEl.className = 'mq04b-feedback';
        this.btnEnvEduNextEl.style.display = 'none';
      }
    }
  }

  private handleEnvEduOptionSelect(selectedIndex: number): void {
    const q = this.envEduQuestions[this.currentEnvEduIndex];
    const qState = this.envEduStates[this.currentEnvEduIndex];
    if (!q || !qState || qState.answeredCorrectly) return;

    if (selectedIndex === q.correctIndex) {
      qState.answeredCorrectly = true;
      if (q.stage === 'sorting' && this.envMissionState.sortingCorrectCount < 5) {
        this.envMissionState.sortingCorrectCount++;
        if (this.envMissionState.sortingCorrectCount >= 5) {
          this.envMissionState.sortingCompleted = true;
        }
      } else if (
        q.stage === 'literacy' &&
        this.envMissionState.envLiteracyScore < this.envMissionState.envLiteracyMax
      ) {
        this.envMissionState.envLiteracyScore++;
      } else if (
        q.stage === 'numeracy' &&
        this.envMissionState.envNumeracyScore < this.envMissionState.envNumeracyMax
      ) {
        this.envMissionState.envNumeracyScore++;
      }

      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 10);
      this.syncEnvMissionHUD();
      this.refreshEnvironmentalRecovery();
      this.renderEnvEduQuestion();
    } else {
      qState.wrongAttempts++;
      qState.wrongOptions[selectedIndex] = true;
      this.renderEnvEduQuestion(selectedIndex);
    }
  }

  private advanceEnvEduStep(): void {
    const qState = this.envEduStates[this.currentEnvEduIndex];
    if (!qState || !qState.answeredCorrectly) return;

    this.sound.playChime();
    if (this.currentEnvEduIndex < this.envEduQuestions.length - 1) {
      this.currentEnvEduIndex++;
      this.renderEnvEduQuestion();
    } else {
      this.envMissionState.sortingCompleted = true;
      this.envMissionState.g2Completed = true;
      this.player.spawnBurstParticles(0xfacc15, 16);
      this.syncEnvMissionHUD();
      this.refreshEnvironmentalRecovery();
      this.renderEnvEduSummary();
      this.checkBuild04gCompletion();
      this.syncEvaluationProgress(true);
    }
  }

  private renderEnvEduSummary(): void {
    if (this.envEduQuizViewEl) this.envEduQuizViewEl.style.display = 'none';
    if (this.envEduSummaryViewEl) this.envEduSummaryViewEl.style.display = 'block';

    this.syncEnvEduProgressBadges();
    this.envEduStagePillEl?.classList.remove('numeracy');
    if (this.envEduStageTitleEl) {
      this.envEduStageTitleEl.textContent = 'EDUKASI LINGKUNGAN SELESAI ✓';
    }

    const sumSort = document.getElementById('mq04g-sum-sort');
    const sumLit = document.getElementById('mq04g-sum-lit');
    const sumNum = document.getElementById('mq04g-sum-num');
    if (sumSort) sumSort.textContent = `${this.envMissionState.sortingCorrectCount}/5`;
    if (sumLit) {
      sumLit.textContent = `${this.envMissionState.envLiteracyScore}/${this.envMissionState.envLiteracyMax}`;
    }
    if (sumNum) {
      sumNum.textContent = `${this.envMissionState.envNumeracyScore}/${this.envMissionState.envNumeracyMax}`;
    }
  }

  private recomputeRiverTrashCount(): number {
    const ids = Object.keys(this.envMissionState.collectedTrashIds);
    let count = 0;
    for (let i = 0; i < ids.length; i++) {
      if (this.envMissionState.collectedTrashIds[ids[i]]) count++;
    }
    this.envMissionState.trashCollectedCount = count;
    return count;
  }

  private syncEnvMissionHUD(): void {
    if (!this.envHudEl) return;
    const vis = this.getActiveWorldMissionVisibility();
    this.envHudEl.classList.toggle('visible', vis.showMeratusEnvHud);

    const count = this.recomputeRiverTrashCount();
    if (this.envTrashCountEl) {
      this.envTrashCountEl.textContent = `${count}/5`;
    }
    if (this.envG1PillEl) {
      this.envG1PillEl.classList.toggle('done', this.envMissionState.g1Completed);
    }

    if (this.envG2StatusEl) {
      if (this.envMissionState.g2Completed) {
        this.envG2StatusEl.textContent = `SELESAI ✓ (L:${this.envMissionState.envLiteracyScore}/${this.envMissionState.envLiteracyMax} • N:${this.envMissionState.envNumeracyScore}/${this.envMissionState.envNumeracyMax})`;
      } else if (this.envMissionState.g1Completed) {
        const hasProgress =
          this.envMissionState.sortingCorrectCount > 0 ||
          this.envMissionState.envLiteracyScore > 0 ||
          this.envMissionState.envNumeracyScore > 0;
        this.envG2StatusEl.textContent = hasProgress
          ? `PILAH ${this.envMissionState.sortingCorrectCount}/5 • L:${this.envMissionState.envLiteracyScore}/${this.envMissionState.envLiteracyMax} • N:${this.envMissionState.envNumeracyScore}/${this.envMissionState.envNumeracyMax}`
          : 'SIAP';
      } else {
        this.envG2StatusEl.textContent = 'BELUM';
      }
    }
    if (this.envG2PillEl) {
      this.envG2PillEl.classList.toggle('done', this.envMissionState.g2Completed);
    }

    if (this.envG3StatusEl) {
      if (this.envMissionState.g3Completed) {
        this.envG3StatusEl.textContent = 'SELESAI ✓';
      } else if (this.envMissionState.habitatIdentificationDone) {
        this.envG3StatusEl.textContent = 'IDENTIFIKASI ✓';
      } else {
        this.envG3StatusEl.textContent = 'BELUM';
      }
    }
    if (this.envG3PillEl) {
      this.envG3PillEl.classList.toggle('done', this.envMissionState.g3Completed);
    }

    if (this.envDonePillEl) {
      this.envDonePillEl.classList.toggle('is-hidden', !this.envMissionState.build04gCompleted);
    }

    if (this.btnEnvHudActionEl) {
      const showBtn = this.envMissionState.g1Completed;
      this.btnEnvHudActionEl.classList.toggle('is-hidden', !showBtn);
      if (this.envMissionState.g2Completed) {
        this.btnEnvHudActionEl.textContent = 'HASIL EDUKASI ✓';
      } else {
        this.btnEnvHudActionEl.textContent = 'MULAI EDUKASI G-2';
      }
    }
  }

  private checkBuild04gCompletion(): void {
    if (this.envMissionState.build04gCompleted) return;

    const riverCleaned =
      this.recomputeRiverTrashCount() >= 5 && this.envMissionState.g1Completed;
    const sortingDone =
      this.envMissionState.sortingCompleted && this.envMissionState.sortingCorrectCount >= 5;
    const litNumDone =
      this.envMissionState.g2Completed &&
      this.envMissionState.envLiteracyScore >= this.envMissionState.envLiteracyMax &&
      this.envMissionState.envNumeracyScore >= this.envMissionState.envNumeracyMax;
    const habitatDone =
      this.envMissionState.g3Completed &&
      this.envMissionState.habitatIdentificationDone &&
      this.envMissionState.habitatDecisionChoice !== null;

    if (!riverCleaned || !sortingDone || !litNumDone || !habitatDone) {
      return;
    }

    this.envMissionState.build04gCompleted = true;
    this.syncEnvMissionHUD();
    this.refreshEnvironmentalRecovery();
    this.syncEvaluationProgress(true);
    this.sound.playChime();
    this.player.spawnBurstParticles(0xfacc15, 22);
    this.schedule(() => {
      this.ui.showToast(
        '🏆 MISI MENJAGA KESEIMBANGAN LINGKUNGAN SELESAI! Sungai bersih, edukasi tuntas, dan habitat Meratus pulih!'
      );
    }, 650);
  }

  private collectRiverTrashItem(itemObj: RiverTrashItem): void {
    if (!itemObj) return;
    if (this.isProcessingTrashAction) return;
    if (itemObj.collected || this.envMissionState.collectedTrashIds[itemObj.id]) {
      itemObj.collected = true;
      itemObj.group.visible = false;
      return;
    }

    this.isProcessingTrashAction = true;
    this.interactLockUntil = performance.now() + 380;

    try {
      this.input.resetTransientInputs();
      this.player.stopMotion();
      this.ui.setInteractPrompt(false);

      itemObj.collected = true;
      this.envMissionState.collectedTrashIds[itemObj.id] = true;
      const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
      meratusWorld?.triggerTrashPickupAnim(itemObj);

      this.sound.init();
      this.sound.playChime();
      this.player.spawnBurstParticles(0x38bdf8, 12);

      const total = this.recomputeRiverTrashCount();
      this.syncEnvMissionHUD();
      this.refreshEnvironmentalRecovery();

      if (total >= 5 && !this.envMissionState.g1Completed) {
        this.envMissionState.g1Completed = true;
        this.syncEnvMissionHUD();
        this.refreshEnvironmentalRecovery();
        this.checkBuild04gCompletion();
        this.ui.showToast(`🧹 ${itemObj.name} diambil! (SAMPAH TERKUMPUL: 5/5)`);
        this.schedule(() => {
          this.ui.showToast(
            '🎉 Misi Pembersihan Sungai berhasil! Membuka Tantangan Edukasi Lingkungan...'
          );
        }, 550);
        this.schedule(() => {
          if (this.activeWorldId === 'meratus' && !this.isEnvEduOpen) {
            this.openEnvEduPanel();
          }
        }, 1250);
      } else {
        this.ui.showToast(`🧹 ${itemObj.name} dikumpulkan! (SAMPAH TERKUMPUL: ${total}/5)`);
      }
    } finally {
      this.isProcessingTrashAction = false;
    }
  }

  /* =================================================================
     BUILD 0.4G-3: SISTEM MEMULIHKAN HABITAT (IDENTIFIKASI & KEPUTUSAN)
     ================================================================= */
  private initHabitatMissionSystem(): void {
    this.habOverlayEl = document.getElementById('mq04g-habitat-overlay');
    this.habStageTitleEl = document.getElementById('mq04g-hab-stage-title');
    this.habProgIdEl = document.getElementById('mq04g-hab-prog-id');
    this.habProgDecEl = document.getElementById('mq04g-hab-prog-dec');
    this.habIdViewEl = document.getElementById('mq04g-hab-id-view');
    this.habDecViewEl = document.getElementById('mq04g-hab-dec-view');
    this.habSummaryViewEl = document.getElementById('mq04g-hab-summary-view');
    this.habIdOptionsEl = document.getElementById('mq04g-hab-id-options');
    this.habIdFeedbackEl = document.getElementById('mq04g-hab-id-feedback');
    this.habIdFbTitleEl = document.getElementById('mq04g-hab-id-fb-title');
    this.habIdFbBodyEl = document.getElementById('mq04g-hab-id-fb-body');
    this.habDecOptionsEl = document.getElementById('mq04g-hab-dec-options');
    this.habDecFeedbackEl = document.getElementById('mq04g-hab-dec-feedback');
    this.habDecFbTitleEl = document.getElementById('mq04g-hab-dec-fb-title');
    this.habDecFbBodyEl = document.getElementById('mq04g-hab-dec-fb-body');
    this.btnHabClose1El = document.getElementById('mq04g-hab-btn-close-1');
    this.btnHabClose2El = document.getElementById('mq04g-hab-btn-close-2');
    this.btnHabToDecEl = document.getElementById('mq04g-hab-btn-to-dec');
    this.btnHabCompleteEl = document.getElementById('mq04g-hab-btn-complete');
    this.btnHabFinishEl = document.getElementById('mq04g-hab-btn-finish');
    this.habSumDecisionEl = document.getElementById('mq04g-hab-sum-decision');

    this.addElListener(this.habOverlayEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHabClose1El, 'click', (e) => {
      e.stopPropagation();
      this.closeHabitatPanel();
    });
    this.addElListener(this.btnHabClose2El, 'click', (e) => {
      e.stopPropagation();
      this.closeHabitatPanel();
    });
    this.addElListener(this.btnHabToDecEl, 'click', (e) => {
      e.stopPropagation();
      this.sound.playChime();
      this.renderHabitatDecisionView();
    });
    this.addElListener(this.btnHabCompleteEl, 'click', (e) => {
      e.stopPropagation();
      this.completeHabitatRestoration();
    });
    this.addElListener(this.btnHabFinishEl, 'click', (e) => {
      e.stopPropagation();
      this.closeHabitatPanel();
    });

    if (this.habIdOptionsEl) {
      const idBtns = this.habIdOptionsEl.querySelectorAll<HTMLButtonElement>('[data-hab-id]');
      idBtns.forEach((btn) => {
        this.addElListener(btn, 'click', (e) => {
          e.stopPropagation();
          const key = btn.getAttribute('data-hab-id') as 'A' | 'B' | 'C' | 'D' | null;
          if (key) this.handleHabitatIdentificationChoice(key);
        });
      });
    }

    if (this.habDecOptionsEl) {
      const decBtns = this.habDecOptionsEl.querySelectorAll<HTMLButtonElement>('[data-hab-dec]');
      decBtns.forEach((btn) => {
        this.addElListener(btn, 'click', (e) => {
          e.stopPropagation();
          const key = btn.getAttribute('data-hab-dec') as 'A' | 'B' | 'C' | null;
          if (key) this.handleHabitatDecisionChoice(key);
        });
      });
    }
  }

  private syncHabitatProgressBadges(): void {
    if (this.habProgIdEl) {
      this.habProgIdEl.textContent = this.envMissionState.habitatIdentificationDone ? '1/1' : '0/1';
    }
    if (this.habProgDecEl) {
      this.habProgDecEl.textContent = this.envMissionState.g3Completed ? '1/1' : '0/1';
    }
  }

  private openHabitatPanel(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (
      this.isHabitatPanelOpen ||
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isHabitatPanelOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    if (this.envMissionState.g3Completed) {
      this.renderHabitatSummaryView();
    } else if (this.envMissionState.habitatIdentificationDone) {
      this.renderHabitatDecisionView();
    } else {
      this.renderHabitatIdentificationView();
    }

    this.habOverlayEl?.classList.remove('hidden');
  }

  private closeHabitatPanel(): void {
    if (!this.isHabitatPanelOpen) return;
    this.isHabitatPanelOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.habOverlayEl?.classList.add('hidden');
    this.tryOpenPendingResultScreen();
  }

  private renderHabitatIdentificationView(): void {
    this.syncHabitatProgressBadges();
    if (this.habStageTitleEl) {
      this.habStageTitleEl.textContent = 'MEMULIHKAN HABITAT • IDENTIFIKASI';
    }
    if (this.habIdViewEl) this.habIdViewEl.style.display = 'block';
    if (this.habDecViewEl) this.habDecViewEl.style.display = 'none';
    if (this.habSummaryViewEl) this.habSummaryViewEl.style.display = 'none';
  }

  private handleHabitatIdentificationChoice(choice: 'A' | 'B' | 'C' | 'D'): void {
    if (this.envMissionState.habitatIdentificationDone) return;
    this.sound.init();

    const explanations: Record<'A' | 'B' | 'C' | 'D', { ok: boolean; title: string; body: string }> =
      {
        A: {
          ok: false,
          title: 'Kurang Tepat — Mari Kita Pikirkan Lagi',
          body: 'Jika kawasan dibiarkan terbuka tanpa pohon, air hujan akan terus mengikis lapisan tanah dan satwa tetap kehilangan tempat berlindung. Coba pilih tindakan yang membantu pemulihan vegetasi.'
        },
        B: {
          ok: true,
          title: 'Tepat Sekali! Menanam Kembali Vegetasi & Menjaga Habitat',
          body: 'Akar pepohonan menahan tanah agar tidak mudah terkikis saat hujan, sementara tajuk pohon dan semak mengembalikan tempat tinggal serta sumber makanan bagi satwa Meratus.'
        },
        C: {
          ok: false,
          title: 'Kurang Tepat — Berisiko Memperparah Kerusakan',
          body: 'Membuka lahan lebih luas tanpa rencana akan menghilangkan lebih banyak pepohonan dan mempercepat erosi tanah. Pilih tindakan yang memulihkan ekosistem hutan.'
        },
        D: {
          ok: false,
          title: 'Kurang Tepat — Sampah Mencemari Habitat',
          body: 'Membuang sampah di area kosong justru mencemari tanah dan membahayakan satwa di sekitar hutan. Coba pilih langkah pemulihan alam yang tepat.'
        }
      };

    const res = explanations[choice];
    if (this.habIdOptionsEl) {
      const btns = this.habIdOptionsEl.querySelectorAll<HTMLButtonElement>('[data-hab-id]');
      btns.forEach((btn) => {
        const key = btn.getAttribute('data-hab-id');
        if (res.ok) {
          btn.disabled = true;
          if (key === 'B') btn.classList.add('is-correct');
        } else if (key === choice) {
          btn.classList.add('is-wrong');
        }
      });
    }

    if (this.habIdFeedbackEl && this.habIdFbTitleEl && this.habIdFbBodyEl) {
      this.habIdFeedbackEl.className = `mq04b-feedback show ${res.ok ? 'correct' : 'wrong'}`;
      this.habIdFbTitleEl.textContent = res.title;
      this.habIdFbBodyEl.textContent = res.body;
    }

    if (res.ok) {
      this.envMissionState.habitatIdentificationDone = true;
      this.sound.playChime();
      this.player.spawnBurstParticles(0x4ade80, 12);
      this.syncHabitatProgressBadges();
      this.refreshEnvironmentalRecovery();
      if (this.btnHabToDecEl) {
        this.btnHabToDecEl.classList.remove('is-hidden');
        this.btnHabToDecEl.style.display = 'inline-flex';
      }
    } else {
      this.habitatIdWrongAttempts++;
    }
  }

  private renderHabitatDecisionView(): void {
    this.syncHabitatProgressBadges();
    if (this.habStageTitleEl) {
      this.habStageTitleEl.textContent = 'MEMULIHKAN HABITAT • KEPUTUSAN';
    }
    if (this.habIdViewEl) this.habIdViewEl.style.display = 'none';
    if (this.habDecViewEl) this.habDecViewEl.style.display = 'block';
    if (this.habSummaryViewEl) this.habSummaryViewEl.style.display = 'none';
  }

  private handleHabitatDecisionChoice(choice: 'A' | 'B' | 'C'): void {
    this.sound.init();

    const decisionCatalog: Record<
      'A' | 'B' | 'C',
      { responsible: boolean; label: string; title: string; body: string }
    > = {
      A: {
        responsible: true,
        label: 'Pemanfaatan terencana disertai penanaman kembali dan perlindungan habitat satwa',
        title: 'Keputusan Sangat Bijak & Seimbang!',
        body: 'Memanfaatkan hasil hutan secukupnya sambil menanam kembali pohon menjaga keseimbangan antara kebutuhan masyarakat dan kelestarian habitat satwa Meratus. Kamu dapat langsung menyimpan keputusan ini!'
      },
      B: {
        responsible: false,
        label: 'Penebangan penuh tanpa penanaman ulang',
        title: 'Catatan Edukatif: Dampak bagi Masa Depan',
        body: 'Tidak apa-apa untuk mempertimbangkan kebutuhan cepat, namun menebang seluruh pohon tanpa menanam ulang akan membuat tanah mudah longsor dan sumber kayu habis di masa depan. Kamu boleh memilih opsi lain yang lebih seimbang, atau tetap menyimpan keputusanmu sebagai bahan refleksi.'
      },
      C: {
        responsible: false,
        label: 'Membiarkan lahan terganggu tanpa pemulihan dan musyawarah',
        title: 'Catatan Edukatif: Pentingnya Aksi & Kerja Sama',
        body: 'Membiarkan lahan rusak tanpa pemulihan tidak membantu tanah maupun warga sekitar. Kerja sama dan pemulihan vegetasi secara terencana jauh lebih bermanfaat bagi manusia dan satwa. Kamu boleh mencoba pilihan A atau menyimpan keputusanmu sekarang.'
      }
    };

    const chosen = decisionCatalog[choice];
    if (!this.envMissionState.habitatInitialDecisionChoice) {
      this.envMissionState.habitatInitialDecisionChoice = choice;
    }
    this.envMissionState.habitatDecisionChoice = choice;
    this.envMissionState.habitatDecisionLabel = chosen.label;
    this.envMissionState.habitatDecisionResponsible = chosen.responsible;

    if (this.habDecOptionsEl) {
      const btns = this.habDecOptionsEl.querySelectorAll<HTMLButtonElement>('[data-hab-dec]');
      btns.forEach((btn) => {
        const key = btn.getAttribute('data-hab-dec');
        btn.classList.remove('is-correct', 'is-wrong');
        if (key === choice) {
          btn.classList.add(chosen.responsible ? 'is-correct' : 'is-wrong');
        }
      });
    }

    if (this.habDecFeedbackEl && this.habDecFbTitleEl && this.habDecFbBodyEl) {
      this.habDecFeedbackEl.className = `mq04b-feedback show ${chosen.responsible ? 'correct' : 'wrong'}`;
      this.habDecFbTitleEl.textContent = chosen.title;
      this.habDecFbBodyEl.textContent = chosen.body;
    }

    if (this.btnHabCompleteEl) {
      this.btnHabCompleteEl.classList.remove('is-hidden');
      this.btnHabCompleteEl.style.display = 'inline-flex';
    }
    if (chosen.responsible) {
      this.sound.playChime();
    }
  }

  private completeHabitatRestoration(): void {
    if (!this.envMissionState.habitatDecisionChoice) return;

    this.envMissionState.g3Completed = true;
    if (this.world instanceof MeratusWorldBuilder) {
      this.world.syncHabitatVisual(true);
    }

    this.sound.playChime();
    this.player.spawnBurstParticles(0x4ade80, 18);
    this.syncEnvMissionHUD();
    this.refreshEnvironmentalRecovery();
    this.renderHabitatSummaryView();
    this.ui.showToast('🌿 Habitat Hutan Meratus berhasil dipulihkan!');
    this.checkBuild04gCompletion();
    this.syncEvaluationProgress(true);
  }

  private renderHabitatSummaryView(): void {
    this.syncHabitatProgressBadges();
    if (this.habStageTitleEl) {
      this.habStageTitleEl.textContent = 'HABITAT MERATUS PULIH ✓';
    }
    if (this.habIdViewEl) this.habIdViewEl.style.display = 'none';
    if (this.habDecViewEl) this.habDecViewEl.style.display = 'none';
    if (this.habSummaryViewEl) this.habSummaryViewEl.style.display = 'block';

    if (this.habSumDecisionEl) {
      const decLabel =
        this.envMissionState.habitatDecisionLabel ||
        'Menjaga keseimbangan manusia dan lingkungan Meratus';
      const statusText = this.envMissionState.habitatDecisionResponsible
        ? 'Keputusanmu menunjukkan tanggung jawab lingkungan yang tinggi.'
        : 'Keputusanmu telah dicatat sebagai bahan refleksi keseimbangan lingkungan pada tahap berikutnya.';
      this.habSumDecisionEl.textContent = `Keputusan tersimpan: ${decLabel}. ${statusText}`;
    }
  }

  /* =================================================================
     BUILD 0.4H: MERATUS RECOVERY — SKOR, KONDISI & PANEL STATUS
     ================================================================= */
  private initEnvStatusSystem(): void {
    this.btnHudEnvStatusEl = document.getElementById('mq04h-hud-status-btn');
    this.envStatusOverlayEl = document.getElementById('mq04h-status-overlay');
    this.envStatusBadgeEl = document.getElementById('mq04h-status-badge');
    this.envStatusTotalScoreEl = document.getElementById('mq04h-total-score');
    this.envStatusTotalBarEl = document.getElementById('mq04h-total-bar');
    this.envStatusPlantingEl = document.getElementById('mq04h-score-planting');
    this.envStatusSubPlantingEl = document.getElementById('mq04h-sub-planting');
    this.envStatusCareEl = document.getElementById('mq04h-score-care');
    this.envStatusSubCareEl = document.getElementById('mq04h-sub-care');
    this.envStatusRiverEl = document.getElementById('mq04h-score-river');
    this.envStatusSubRiverEl = document.getElementById('mq04h-sub-river');
    this.envStatusUnderstandingEl = document.getElementById('mq04h-score-understanding');
    this.envStatusSubUnderstandingEl = document.getElementById('mq04h-sub-understanding');
    this.envStatusMessageEl = document.getElementById('mq04h-status-message');
    this.btnEnvStatusCloseEl = document.getElementById('mq04h-btn-close');

    this.addElListener(this.envStatusOverlayEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHudEnvStatusEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHudEnvStatusEl, 'click', (e) => {
      e.stopPropagation();
      this.openEnvStatusPanel();
    });
    this.addElListener(this.btnEnvStatusCloseEl, 'click', (e) => {
      e.stopPropagation();
      this.closeEnvStatusPanel();
    });
  }

  // Fungsi utama murni (idempotent) untuk menghitung skor pemulihan lingkungan Meratus (maks 100)
  private calculateMeratusRecoveryState(): MeratusRecoveryState {
    // 1. Penanaman pohon (maks 30 poin: 5 poin per petak yang sudah ditanami dari 6 petak)
    // 2. Perawatan tanaman (maks 30 poin: 2.5 poin untuk SUDAH DISIRAM, 5 poin untuk TUMBUH)
    const plotStatuses = Object.values(this.missionState.plantingPlots);
    let plantedCount = 0;
    let wateredOnlyCount = 0;
    let grownCount = 0;
    for (let i = 0; i < plotStatuses.length; i++) {
      const st = plotStatuses[i];
      if (st !== 'KOSONG') plantedCount++;
      if (st === 'SUDAH DISIRAM') wateredOnlyCount++;
      if (st === 'TUMBUH') grownCount++;
    }
    const plantingScore = Math.min(30, plantedCount * 5);
    const careScore = Math.min(30, Math.round(wateredOnlyCount * 2.5 + grownCount * 5));

    // 3. Kebersihan sungai (maks 20 poin: 3 poin per sampah sungai [maks 15] + 1 poin per item pilah [maks 5])
    const trashCount = this.recomputeRiverTrashCount();
    const sortingCount = Math.min(5, Math.max(0, this.envMissionState.sortingCorrectCount));
    const riverScore = Math.min(20, trashCount * 3 + sortingCount);

    // 4. Pemahaman lingkungan (maks 20 poin: Literasi G-2 [maks 6] + Numerasi G-2 [maks 8] + Identifikasi G-3 [3] + Keputusan G-3 [3 bijak / 1 refleksi])
    const envLit = Math.min(
      this.envMissionState.envLiteracyMax,
      Math.max(0, this.envMissionState.envLiteracyScore)
    );
    const envNum = Math.min(
      this.envMissionState.envNumeracyMax,
      Math.max(0, this.envMissionState.envNumeracyScore)
    );
    const habIdPoints = this.envMissionState.habitatIdentificationDone ? 3 : 0;
    const habDecPoints =
      this.envMissionState.g3Completed && this.envMissionState.habitatDecisionChoice !== null
        ? this.envMissionState.habitatDecisionResponsible
          ? 3
          : 1
        : 0;
    const understandingScore = Math.min(20, envLit * 2 + envNum * 2 + habIdPoints + habDecPoints);

    const totalScore = Math.max(
      0,
      Math.min(100, plantingScore + careScore + riverScore + understandingScore)
    );

    let stage: RecoveryStage = 'RUSAK';
    let stageLabel: 'Rusak' | 'Mulai Pulih' | 'Pulih' = 'Rusak';
    let message =
      'Kawasan Meratus masih membutuhkan bantuanmu. Mulailah menanam pohon, merawat tanaman, membersihkan sungai, dan memulihkan habitat!';

    if (totalScore >= 70) {
      stage = 'PULIH';
      stageLabel = 'Pulih';
      message =
        'Luar biasa! Lingkungan Meratus kini pulih dan lestari. Pepohonan tumbuh rimbun, sungai kembali bersih, dan habitat satwa terjaga!';
    } else if (totalScore >= 40) {
      stage = 'MULAI_PULIH';
      stageLabel = 'Mulai Pulih';
      message =
        'Meratus mulai pulih! Setiap tindakan kecilmu membantu menjaga hutan dan sungai. Lanjutkan perawatan agar Meratus pulih sepenuhnya!';
    }

    return {
      plantingScore,
      careScore,
      riverScore,
      understandingScore,
      totalScore,
      stage,
      stageLabel,
      message,
      plantedCount,
      wateredOnlyCount,
      grownCount,
      trashCount,
      sortingCount
    };
  }

  private refreshEnvironmentalRecovery(notifyStageChange = true): MeratusRecoveryState {
    const next = this.calculateMeratusRecoveryState();
    const prevStage = this.lastNotifiedRecoveryStage;
    this.meratusRecoveryState = next;

    if (this.btnHudEnvStatusEl) {
      this.btnHudEnvStatusEl.textContent = `🌍 STATUS: ${next.stageLabel.toUpperCase()} (${next.totalScore}/100)`;
    }

    if (this.activeWorldId === 'meratus' && this.world instanceof MeratusWorldBuilder) {
      this.world.applyEnvironmentalVisualStage(
        next.stage,
        this.envMissionState.g1Completed,
        this.envMissionState.g3Completed
      );
    }

    if (notifyStageChange && next.stage !== prevStage) {
      const rank: Record<RecoveryStage, number> = { RUSAK: 0, MULAI_PULIH: 1, PULIH: 2 };
      if (rank[next.stage] > rank[prevStage]) {
        this.lastNotifiedRecoveryStage = next.stage;
        if (next.stage === 'MULAI_PULIH') {
          this.schedule(() => {
            this.ui.showToast(
              `🌿 Meratus Mulai Pulih! (Skor Pemulihan: ${next.totalScore}/100) — Vegetasi & sungai membaik!`
            );
          }, 500);
        } else if (next.stage === 'PULIH') {
          this.schedule(() => {
            this.ui.showToast(
              `🌟 Meratus Pulih & Lestari! (Skor Pemulihan: ${next.totalScore}/100) — Hutan rimbun & sungai jernih!`
            );
          }, 500);
        }
      }
    }

    if (this.isEnvStatusOpen) {
      this.renderEnvStatusPanel();
    }

    return next;
  }

  private openEnvStatusPanel(): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    if (
      this.isEnvStatusOpen ||
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isResultPanelOpen ||
      this.pasarEconomyUI?.isOpen
    ) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isEnvStatusOpen = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    // Hitung ulang secara murni (tanpa menambah nilai ganda) lalu tampilkan
    this.meratusRecoveryState = this.calculateMeratusRecoveryState();
    this.renderEnvStatusPanel();
    this.envStatusOverlayEl?.classList.remove('hidden');
  }

  private closeEnvStatusPanel(): void {
    if (!this.isEnvStatusOpen) return;
    this.isEnvStatusOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.envStatusOverlayEl?.classList.add('hidden');
  }

  private renderEnvStatusPanel(): void {
    const st = this.meratusRecoveryState;
    const statusClass =
      st.stage === 'PULIH' ? 'is-pulih' : st.stage === 'MULAI_PULIH' ? 'is-mulai' : 'is-rusak';

    if (this.envStatusBadgeEl) {
      this.envStatusBadgeEl.textContent = st.stageLabel.toUpperCase();
      this.envStatusBadgeEl.className = `mq04h-status-badge ${statusClass}`;
    }
    if (this.envStatusTotalScoreEl) {
      this.envStatusTotalScoreEl.textContent = `${st.totalScore}/100`;
    }
    if (this.envStatusTotalBarEl) {
      this.envStatusTotalBarEl.style.width = `${st.totalScore}%`;
      this.envStatusTotalBarEl.className = `mq04h-bar-fill ${statusClass}`;
    }
    if (this.envStatusPlantingEl) {
      this.envStatusPlantingEl.textContent = `${st.plantingScore}/30`;
    }
    if (this.envStatusSubPlantingEl) {
      this.envStatusSubPlantingEl.textContent = `${st.plantedCount}/6 petak ditanami`;
    }
    if (this.envStatusCareEl) {
      this.envStatusCareEl.textContent = `${st.careScore}/30`;
    }
    if (this.envStatusSubCareEl) {
      this.envStatusSubCareEl.textContent =
        st.wateredOnlyCount > 0
          ? `Tumbuh: ${st.grownCount}/6 • Disiram: ${st.wateredOnlyCount}`
          : `${st.grownCount}/6 tanaman tumbuh`;
    }
    if (this.envStatusRiverEl) {
      this.envStatusRiverEl.textContent = `${st.riverScore}/20`;
    }
    if (this.envStatusSubRiverEl) {
      this.envStatusSubRiverEl.textContent = `Sampah: ${st.trashCount}/5 • Pilah: ${st.sortingCount}/5`;
    }
    if (this.envStatusUnderstandingEl) {
      this.envStatusUnderstandingEl.textContent = `${st.understandingScore}/20`;
    }
    if (this.envStatusSubUnderstandingEl) {
      this.envStatusSubUnderstandingEl.textContent = `L:${this.envMissionState.envLiteracyScore}/${this.envMissionState.envLiteracyMax} • N:${this.envMissionState.envNumeracyScore}/${this.envMissionState.envNumeracyMax} • Habitat: ${this.envMissionState.g3Completed ? 'Pulih' : 'Belum'}`;
    }
    if (this.envStatusMessageEl) {
      this.envStatusMessageEl.textContent = st.message;
    }
  }

  /* =================================================================
     BUILD 0.4I: REWARDS, EVALUASI AKHIR, BADGE & REFLEKSI PEMBELAJARAN
     ================================================================= */
  private initEvaluationSystem(): void {
    this.playerNameInputEl = document.getElementById(
      'mq04i-player-name-input'
    ) as HTMLInputElement | null;
    this.btnHudResultEl = document.getElementById('mq04i-hud-result-btn');
    this.btnDialogResultEl = document.getElementById('mq04i-btn-dialog-result');
    this.resultOverlayEl = document.getElementById('mq04i-result-overlay');
    this.resultViewSummaryEl = document.getElementById('mq04i-view-summary');
    this.resultViewBadgesEl = document.getElementById('mq04i-view-badges');
    this.resultViewReflectionEl = document.getElementById('mq04i-view-reflection');
    this.resPlayerNameEl = document.getElementById('mq04i-res-player-name');
    this.resBadgeCountEl = document.getElementById('mq04i-res-badge-count');
    this.resTotalScoreEl = document.getElementById('mq04i-res-total-score');
    this.resTotalBarEl = document.getElementById('mq04i-res-total-bar');
    this.resScoreLitEl = document.getElementById('mq04i-score-literacy');
    this.resSubLitEl = document.getElementById('mq04i-sub-literacy');
    this.resScoreNumEl = document.getElementById('mq04i-score-numeracy');
    this.resSubNumEl = document.getElementById('mq04i-sub-numeracy');
    this.resScoreCritEl = document.getElementById('mq04i-score-critical');
    this.resSubCritEl = document.getElementById('mq04i-sub-critical');
    this.resScorePlantEl = document.getElementById('mq04i-score-planting');
    this.resSubPlantEl = document.getElementById('mq04i-sub-planting');
    this.resScoreEnvEl = document.getElementById('mq04i-score-envcare');
    this.resSubEnvEl = document.getElementById('mq04i-sub-envcare');
    this.resEnvBadgeEl = document.getElementById('mq04i-res-env-badge');
    this.resEnvScoreEl = document.getElementById('mq04i-res-env-score');
    this.resEnvMsgEl = document.getElementById('mq04i-res-env-msg');
    this.resBadgesStripEl = document.getElementById('mq04i-res-badges-strip');
    this.resMissionsListEl = document.getElementById('mq04i-res-missions-list');
    this.badgesCountPillEl = document.getElementById('mq04i-badges-count-pill');
    this.badgesGridEl = document.getElementById('mq04i-badges-grid');
    this.refStatusEl = document.getElementById('mq04i-ref-status');
    this.refQ1El = document.getElementById('mq04i-ref-q1') as HTMLTextAreaElement | null;
    this.refQ2El = document.getElementById('mq04i-ref-q2') as HTMLTextAreaElement | null;
    this.refQ3El = document.getElementById('mq04i-ref-q3') as HTMLTextAreaElement | null;
    this.refQ1PresetsEl = document.getElementById('mq04i-ref-q1-presets');
    this.refQ2PresetsEl = document.getElementById('mq04i-ref-q2-presets');
    this.refQ3PresetsEl = document.getElementById('mq04i-ref-q3-presets');
    this.btnToBadgesEl = document.getElementById('mq04i-btn-to-badges');
    this.btnToReflectionEl = document.getElementById('mq04i-btn-to-reflection');
    this.btnBackGameEl = document.getElementById('mq04i-btn-back-game');
    this.btnBadgesBackEl = document.getElementById('mq04i-btn-badges-back');
    this.btnBadgesReflectionEl = document.getElementById('mq04i-btn-badges-reflection');
    this.btnBadgesGameEl = document.getElementById('mq04i-btn-badges-game');
    this.btnRefBackEl = document.getElementById('mq04i-btn-ref-back');
    this.btnSaveReflectionEl = document.getElementById('mq04i-btn-save-reflection');
    this.btnRefGameEl = document.getElementById('mq04i-btn-ref-game');

    // Muat nama pemain & jawaban refleksi sebelumnya secara aman (tanpa memalsukan progres misi sesi ini)
    const stored = loadStoredEvaluationRecord();
    if (stored) {
      this.playerName = sanitizePlayerName(stored.playerName);
      if (this.playerNameInputEl && this.playerName !== DEFAULT_PLAYER_NAME) {
        this.playerNameInputEl.value = this.playerName;
      }
      this.reflectionAnswers = { ...stored.reflection };
    }

    // Lindungi input teks agar tombol Space/WASD/P/E tidak dibajak saat mengetik
    const textInputs: Array<HTMLElement | null> = [
      this.playerNameInputEl,
      this.refQ1El,
      this.refQ2El,
      this.refQ3El
    ];
    textInputs.forEach((el) => {
      this.addElListener(el, 'keydown', (e) => e.stopPropagation());
      this.addElListener(el, 'keyup', (e) => e.stopPropagation());
      this.addElListener(el, 'pointerdown', (e) => e.stopPropagation());
    });

    this.addElListener(this.resultOverlayEl, 'pointerdown', (e) => e.stopPropagation());

    this.addElListener(this.btnHudResultEl, 'pointerdown', (e) => e.stopPropagation());
    this.addElListener(this.btnHudResultEl, 'click', (e) => {
      e.stopPropagation();
      this.openResultScreen('summary');
    });

    this.addElListener(this.btnDialogResultEl, 'click', (e) => {
      e.stopPropagation();
      this.closeRangerDialog();
      this.openResultScreen('summary');
    });

    this.addElListener(this.btnToBadgesEl, 'click', (e) => {
      e.stopPropagation();
      this.switchResultSubview('badges');
    });
    this.addElListener(this.btnToReflectionEl, 'click', (e) => {
      e.stopPropagation();
      this.switchResultSubview('reflection');
    });
    this.addElListener(this.btnBackGameEl, 'click', (e) => {
      e.stopPropagation();
      this.closeResultScreen();
    });

    this.addElListener(this.btnBadgesBackEl, 'click', (e) => {
      e.stopPropagation();
      this.switchResultSubview('summary');
    });
    this.addElListener(this.btnBadgesReflectionEl, 'click', (e) => {
      e.stopPropagation();
      this.switchResultSubview('reflection');
    });
    this.addElListener(this.btnBadgesGameEl, 'click', (e) => {
      e.stopPropagation();
      this.closeResultScreen();
    });

    this.addElListener(this.btnRefBackEl, 'click', (e) => {
      e.stopPropagation();
      this.captureReflectionDraftFromInputs();
      this.switchResultSubview('summary');
    });
    this.addElListener(this.btnSaveReflectionEl, 'click', (e) => {
      e.stopPropagation();
      this.saveReflectionAnswers();
    });
    this.addElListener(this.btnRefGameEl, 'click', (e) => {
      e.stopPropagation();
      this.captureReflectionDraftFromInputs();
      this.closeResultScreen();
    });

    // Render tombol pilihan cepat refleksi (nyaman disentuh di PID) sekali saja saat inisialisasi
    this.initReflectionPresetChips();
  }

  private initReflectionPresetChips(): void {
    const containers: Record<'q1' | 'q2' | 'q3', HTMLElement | null> = {
      q1: this.refQ1PresetsEl,
      q2: this.refQ2PresetsEl,
      q3: this.refQ3PresetsEl
    };
    const inputs: Record<'q1' | 'q2' | 'q3', HTMLTextAreaElement | null> = {
      q1: this.refQ1El,
      q2: this.refQ2El,
      q3: this.refQ3El
    };

    REFLECTION_QUESTIONS.forEach((qCfg) => {
      const box = containers[qCfg.id];
      const textarea = inputs[qCfg.id];
      if (!box || !textarea) return;
      box.innerHTML = '';

      qCfg.presets.forEach((presetText) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mq04i-preset-btn';
        btn.textContent = presetText;
        this.addElListener(btn, 'click', (e) => {
          e.stopPropagation();
          this.sound.init();
          this.sound.playChime();
          textarea.value = presetText;
          this.reflectionAnswers[qCfg.field] = presetText;
          this.syncReflectionPresetHighlight();
        });
        box.appendChild(btn);
      });

      this.addElListener(textarea, 'input', () => {
        this.reflectionAnswers[qCfg.field] = textarea.value;
        this.syncReflectionPresetHighlight();
      });
    });
  }

  private buildEvaluationSnapshot(): EvaluationSnapshotInput {
    const recovery = this.calculateMeratusRecoveryState();
    this.meratusRecoveryState = recovery;

    const lit04b = this.challengeQuestions
      .map((q, idx) => ({ q, st: this.questionStates[idx] }))
      .filter((x) => x.q.stage === 'literacy' && x.st)
      .map((x) => ({
        answeredCorrectly: x.st.answeredCorrectly,
        wrongAttempts: x.st.wrongAttempts
      }));

    const num04b = this.challengeQuestions
      .map((q, idx) => ({ q, st: this.questionStates[idx] }))
      .filter((x) => x.q.stage === 'numeracy' && x.st)
      .map((x) => ({
        answeredCorrectly: x.st.answeredCorrectly,
        wrongAttempts: x.st.wrongAttempts
      }));

    const ct04c = this.criticalQuestionStates.map((st) => ({
      answeredCorrectly: st.answeredCorrectly,
      wrongAttempts: st.wrongAttempts
    }));

    const envSort = this.envEduQuestions
      .map((q, idx) => ({ q, st: this.envEduStates[idx] }))
      .filter((x) => x.q.stage === 'sorting' && x.st)
      .map((x) => ({
        answeredCorrectly: x.st.answeredCorrectly,
        wrongAttempts: x.st.wrongAttempts
      }));

    const envLit = this.envEduQuestions
      .map((q, idx) => ({ q, st: this.envEduStates[idx] }))
      .filter((x) => x.q.stage === 'literacy' && x.st)
      .map((x) => ({
        answeredCorrectly: x.st.answeredCorrectly,
        wrongAttempts: x.st.wrongAttempts
      }));

    const envNum = this.envEduQuestions
      .map((q, idx) => ({ q, st: this.envEduStates[idx] }))
      .filter((x) => x.q.stage === 'numeracy' && x.st)
      .map((x) => ({
        answeredCorrectly: x.st.answeredCorrectly,
        wrongAttempts: x.st.wrongAttempts
      }));

    return {
      playerName: this.playerName,
      missionAccepted: this.missionState.status === 'ACCEPTED',
      build04bCompleted: this.missionState.build04bCompleted,
      build04cCompleted: this.missionState.build04cCompleted,
      selectedPlantingAreaIsA: this.missionState.selectedPlantingArea === 'A',
      build04dCompleted: this.missionState.build04dCompleted,
      build04eCompleted: this.missionState.build04eCompleted,
      build04fCompleted: this.missionState.build04fCompleted,
      plantedPlotsCount: recovery.plantedCount,
      grownPlotsCount: recovery.grownCount,
      recoveryPlantingScore: recovery.plantingScore,
      recoveryCareScore: recovery.careScore,
      recoveryTotalScore: recovery.totalScore,
      recoveryStage: recovery.stage,
      recoveryStageLabel: recovery.stageLabel,
      recoveryMessage: recovery.message,
      challenge04bLiteracyAttempts: lit04b,
      challenge04bNumeracyAttempts: num04b,
      critical04cAttempts: ct04c,
      finalAreaDecisionWrongAttempts: this.finalAreaDecisionWrongAttempts,
      g1Completed: this.envMissionState.g1Completed,
      trashCollectedCount: recovery.trashCount,
      sortingCompleted: this.envMissionState.sortingCompleted,
      sortingCorrectCount: this.envMissionState.sortingCorrectCount,
      g2Completed: this.envMissionState.g2Completed,
      envSortingAttempts: envSort,
      envLiteracyAttempts: envLit,
      envNumeracyAttempts: envNum,
      habitatIdentificationDone: this.envMissionState.habitatIdentificationDone,
      habitatIdWrongAttempts: this.habitatIdWrongAttempts,
      habitatDecisionChoice: this.envMissionState.habitatDecisionChoice,
      habitatInitialDecisionChoice: this.envMissionState.habitatInitialDecisionChoice,
      habitatDecisionResponsible: this.envMissionState.habitatDecisionResponsible,
      g3Completed: this.envMissionState.g3Completed,
      build04gCompleted: this.envMissionState.build04gCompleted
    };
  }

  private hasAnyBlockingModalOpen(): boolean {
    return (
      this.isDialogOpen ||
      this.isChallengeOpen ||
      this.isLocationPanelOpen ||
      this.isDecisionPanelOpen ||
      this.isPlantPanelOpen ||
      this.isEnvEduOpen ||
      this.isHabitatPanelOpen ||
      this.isEnvStatusOpen ||
      this.isResultPanelOpen ||
      Boolean(this.pasarEconomyUI?.isOpen)
    );
  }

  private syncEvaluationProgress(notifyMilestones = false): GameResultRecord {
    const snapshot = this.buildEvaluationSnapshot();
    const { record, newlyEarned } = buildGameResultRecord(
      snapshot,
      this.earnedBadgeTimestamps,
      this.reflectionAnswers,
      this.adventureCompletedAt
    );

    const allDoneNow = record.missionStatus.allMainMissionsCompleted;
    const justFinishedAdventure = allDoneNow && !this.adventureCompleted;

    if (justFinishedAdventure) {
      this.adventureCompleted = true;
      this.adventureCompletedAt = new Date().toISOString();
      record.completedAt = this.adventureCompletedAt;
      this.pendingAutoOpenResult = true;
    }

    this.latestResultRecord = record;
    if (this.adventureCompleted || newlyEarned.length > 0) {
      saveEvaluationRecord(record);
    }

    const vis = this.getActiveWorldMissionVisibility();
    if (this.btnHudResultEl) {
      this.btnHudResultEl.classList.toggle('is-hidden', !vis.showMeratusResultButton);
    }
    if (this.btnDialogResultEl) {
      this.btnDialogResultEl.classList.toggle('is-hidden', !vis.showMeratusResultButton);
    }

    if (notifyMilestones && newlyEarned.length > 0) {
      newlyEarned.forEach((badge, idx) => {
        this.schedule(() => {
          this.ui.showToast(`🏅 Badge Baru Diperoleh: ${badge.name}!`);
        }, 750 + idx * 900);
      });
    }

    if (justFinishedAdventure) {
      this.sound.playChime();
      this.player.spawnBurstParticles(0xfacc15, 28);
      if (this.activeWorldId === 'meratus' && !this.hasAnyBlockingModalOpen()) {
        this.schedule(() => {
          this.tryOpenPendingResultScreen();
        }, 900);
      }
    } else if (this.isResultPanelOpen) {
      this.renderResultSummary();
      this.renderBadgesView();
    }

    return record;
  }

  private tryOpenPendingResultScreen(): void {
    if (this.activeWorldId !== 'meratus') return;
    if (!this.pendingAutoOpenResult || !this.adventureCompleted) return;
    if (this.hasAnyBlockingModalOpen()) return;
    this.pendingAutoOpenResult = false;
    this.schedule(() => {
      if (
        this.activeWorldId === 'meratus' &&
        this.adventureCompleted &&
        !this.hasAnyBlockingModalOpen()
      ) {
        this.openResultScreen('summary');
      }
    }, 280);
  }

  private openResultScreen(subview: 'summary' | 'badges' | 'reflection' = 'summary'): void {
    if (!isWorldFeatureAllowed(this.activeWorldId, 'meratus')) return;
    // Pengaman ketat (Aturan A.9 & G.5): Layar hasil hanya muncul bila seluruh misi utama selesai
    if (!this.adventureCompleted) {
      const fresh = this.syncEvaluationProgress(false);
      if (!fresh.missionStatus.allMainMissionsCompleted) {
        this.ui.showToast('Selesaikan seluruh misi utama terlebih dahulu untuk melihat hasil akhir!');
        return;
      }
    }
    if (this.hasAnyBlockingModalOpen()) {
      return;
    }

    this.sound.init();
    this.sound.playChime();
    this.isResultPanelOpen = true;
    this.pendingAutoOpenResult = false;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.ui.setInteractPrompt(false);

    // Hitung ulang secara murni tanpa menggandakan poin atau badge
    this.syncEvaluationProgress(false);
    this.renderResultSummary();
    this.renderBadgesView();
    this.renderReflectionView();
    this.switchResultSubview(subview);

    this.resultOverlayEl?.classList.remove('hidden');
  }

  private closeResultScreen(): void {
    if (!this.isResultPanelOpen) return;
    this.captureReflectionDraftFromInputs();
    this.isResultPanelOpen = false;
    this.interactLockUntil = performance.now() + 260;
    this.input.resetTransientInputs();
    this.resultOverlayEl?.classList.add('hidden');
  }

  private switchResultSubview(subview: 'summary' | 'badges' | 'reflection'): void {
    this.activeResultSubview = subview;
    this.resultViewSummaryEl?.classList.toggle('is-hidden', subview !== 'summary');
    this.resultViewBadgesEl?.classList.toggle('is-hidden', subview !== 'badges');
    this.resultViewReflectionEl?.classList.toggle('is-hidden', subview !== 'reflection');

    if (subview === 'summary') {
      this.renderResultSummary();
    } else if (subview === 'badges') {
      this.renderBadgesView();
    } else {
      this.renderReflectionView();
    }
  }

  private renderResultSummary(): void {
    const rec = this.latestResultRecord;
    if (!rec) return;

    const sb = rec.scoreBreakdown;
    const d = sb.details;

    if (this.resPlayerNameEl) this.resPlayerNameEl.textContent = rec.playerName;
    if (this.resBadgeCountEl) {
      this.resBadgeCountEl.textContent = `${rec.earnedBadgeIds.length}/${rec.badges.length}`;
    }
    if (this.resTotalScoreEl) this.resTotalScoreEl.textContent = `${rec.finalScore}/100`;
    if (this.resTotalBarEl) {
      this.resTotalBarEl.style.width = `${rec.finalScore}%`;
      const scoreClass =
        rec.finalScore >= 70 ? 'is-pulih' : rec.finalScore >= 40 ? 'is-mulai' : 'is-rusak';
      this.resTotalBarEl.className = `mq04h-bar-fill ${scoreClass}`;
    }

    if (this.resScoreLitEl) this.resScoreLitEl.textContent = `${sb.literacy}/20`;
    if (this.resSubLitEl) {
      this.resSubLitEl.textContent = `${d.literacyFirstTry}/${d.literacyTotal} soal tepat langsung`;
    }
    if (this.resScoreNumEl) this.resScoreNumEl.textContent = `${sb.numeracy}/20`;
    if (this.resSubNumEl) {
      this.resSubNumEl.textContent = `${d.numeracyFirstTry}/${d.numeracyTotal} soal tepat langsung`;
    }
    if (this.resScoreCritEl) this.resScoreCritEl.textContent = `${sb.criticalThinking}/20`;
    if (this.resSubCritEl) {
      this.resSubCritEl.textContent = `Analisis & keputusan (${sb.criticalThinking}/20 poin)`;
    }
    if (this.resScorePlantEl) this.resScorePlantEl.textContent = `${sb.plantingCare}/20`;
    if (this.resSubPlantEl) {
      this.resSubPlantEl.textContent = `Tanam: ${d.plantedCount}/6 • Tumbuh: ${d.grownCount}/6`;
    }
    if (this.resScoreEnvEl) this.resScoreEnvEl.textContent = `${sb.environmentalCare}/20`;
    if (this.resSubEnvEl) {
      this.resSubEnvEl.textContent = `Sungai: ${d.trashCount}/5 • Pilah tepat: ${d.sortingFirstTry}/5 • Habitat: ${d.habitatRestored ? 'Pulih' : 'Belum'}`;
    }

    const env = rec.finalEnvironmentStatus;
    const envClass =
      env.stage === 'PULIH' ? 'is-pulih' : env.stage === 'MULAI_PULIH' ? 'is-mulai' : 'is-rusak';
    if (this.resEnvBadgeEl) {
      this.resEnvBadgeEl.textContent = env.stageLabel.toUpperCase();
      this.resEnvBadgeEl.className = `mq04h-status-badge ${envClass}`;
    }
    if (this.resEnvScoreEl) this.resEnvScoreEl.textContent = `${env.recoveryScore}/100`;
    if (this.resEnvMsgEl) this.resEnvMsgEl.textContent = env.message;

    if (this.resBadgesStripEl) {
      this.resBadgesStripEl.innerHTML = '';
      rec.badges.forEach((b) => {
        const chip = document.createElement('span');
        chip.className = `mq04i-badge-chip${b.earned ? '' : ' locked'}`;
        chip.textContent = `${b.icon} ${b.name}`;
        this.resBadgesStripEl?.appendChild(chip);
      });
    }

    if (this.resMissionsListEl) {
      const ms = rec.missionStatus;
      const items: Array<{ label: string; done: boolean }> = [
        { label: 'Tantangan Literasi & Numerasi Awal (0.4B)', done: ms.literacyNumeracy04b },
        { label: 'Analisis Lokasi & Keputusan Area A (0.4C)', done: ms.criticalDecision04c },
        { label: 'Pengumpulan Bibit & Air Meratus (0.4D)', done: ms.resourceCollection04d },
        { label: 'Penanaman 6 Petak Pohon (0.4E)', done: ms.treePlanting04e },
        { label: 'Perawatan & Pertumbuhan 6 Tanaman (0.4F)', done: ms.plantCare04f },
        { label: 'Pembersihan 5 Sampah Sungai (G-1)', done: ms.riverCleaningG1 },
        { label: 'Pemilahan Sampah & Edukasi Lingkungan (G-2)', done: ms.wasteSortingAndEduG2 },
        { label: 'Pemulihan Habitat Hutan Meratus (G-3)', done: ms.habitatRestorationG3 }
      ];
      this.resMissionsListEl.innerHTML = '';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = `mq04i-mission-item${item.done ? '' : ' pending'}`;
        li.textContent = `${item.done ? '✓' : '○'} ${item.label}`;
        this.resMissionsListEl?.appendChild(li);
      });
    }
  }

  private renderBadgesView(): void {
    const rec = this.latestResultRecord;
    if (!rec) return;

    if (this.badgesCountPillEl) {
      this.badgesCountPillEl.textContent = `${rec.earnedBadgeIds.length}/${rec.badges.length}`;
    }

    if (!this.badgesGridEl) return;
    this.badgesGridEl.innerHTML = '';

    rec.badges.forEach((badge) => {
      const card = document.createElement('div');
      card.className = `mq04i-badge-card${badge.earned ? '' : ' is-locked'}`;

      const iconEl = document.createElement('div');
      iconEl.className = 'mq04i-badge-icon';
      iconEl.textContent = badge.icon;

      const infoEl = document.createElement('div');
      infoEl.className = 'mq04i-badge-info';

      const nameEl = document.createElement('div');
      nameEl.className = 'mq04i-badge-name';
      nameEl.textContent = badge.name;

      const statusEl = document.createElement('span');
      statusEl.className = 'mq04i-badge-status';
      statusEl.textContent = badge.earned ? '✓ DIPEROLEH' : `BELUM TERBUKA • ${badge.requirementLabel}`;

      const descEl = document.createElement('p');
      descEl.className = 'mq04i-badge-desc';
      descEl.textContent = badge.description;

      infoEl.appendChild(nameEl);
      infoEl.appendChild(statusEl);
      infoEl.appendChild(descEl);
      card.appendChild(iconEl);
      card.appendChild(infoEl);
      this.badgesGridEl?.appendChild(card);
    });
  }

  private renderReflectionView(): void {
    if (this.refQ1El) this.refQ1El.value = this.reflectionAnswers.newKnowledge;
    if (this.refQ2El) this.refQ2El.value = this.reflectionAnswers.hardestChallenge;
    if (this.refQ3El) this.refQ3El.value = this.reflectionAnswers.realAction;

    this.syncReflectionPresetHighlight();
    this.syncReflectionStatusBadge();
  }

  private captureReflectionDraftFromInputs(): void {
    if (this.refQ1El) this.reflectionAnswers.newKnowledge = this.refQ1El.value;
    if (this.refQ2El) this.reflectionAnswers.hardestChallenge = this.refQ2El.value;
    if (this.refQ3El) this.reflectionAnswers.realAction = this.refQ3El.value;
  }

  private syncReflectionPresetHighlight(): void {
    const pairs: Array<{ box: HTMLElement | null; val: string }> = [
      { box: this.refQ1PresetsEl, val: (this.refQ1El?.value ?? '').trim() },
      { box: this.refQ2PresetsEl, val: (this.refQ2El?.value ?? '').trim() },
      { box: this.refQ3PresetsEl, val: (this.refQ3El?.value ?? '').trim() }
    ];
    pairs.forEach(({ box, val }) => {
      if (!box) return;
      const btns = box.querySelectorAll<HTMLButtonElement>('.mq04i-preset-btn');
      btns.forEach((btn) => {
        btn.classList.toggle('selected', val.length > 0 && btn.textContent === val);
      });
    });
  }

  private syncReflectionStatusBadge(): void {
    if (!this.refStatusEl) return;
    const hasSaved = Boolean(this.reflectionAnswers.updatedAt);
    this.refStatusEl.textContent = hasSaved ? '✓ REFLEKSI TERSIMPAN' : 'BELUM DISIMPAN';
    this.refStatusEl.classList.toggle('saved', hasSaved);
  }

  private saveReflectionAnswers(): void {
    this.captureReflectionDraftFromInputs();
    const q1 = this.reflectionAnswers.newKnowledge.trim();
    const q2 = this.reflectionAnswers.hardestChallenge.trim();
    const q3 = this.reflectionAnswers.realAction.trim();

    if (!q1 && !q2 && !q3) {
      this.ui.showToast('📝 Pilih atau tulis minimal satu jawaban refleksi terlebih dahulu.');
      return;
    }

    this.reflectionAnswers = {
      newKnowledge: q1,
      hardestChallenge: q2,
      realAction: q3,
      updatedAt: new Date().toISOString()
    };

    const rec = this.syncEvaluationProgress(false);
    const persisted = saveEvaluationRecord(rec);
    this.syncReflectionStatusBadge();
    this.sound.init();
    this.sound.playChime();
    this.ui.showToast(
      persisted
        ? '💾 Refleksi berhasil disimpan ke penyimpanan lokal!'
        : '💾 Refleksi tersimpan di sesi ini (penyimpanan lokal browser tidak tersedia).'
    );
  }

  /* =================================================================
     MANAJEMEN PERPINDAHAN DUNIA (HUB WORLD <-> MERATUS <-> PASAR MURAKATA)
     ================================================================= */
  private ensureMeratusWorld(): WorldEntry {
    if (!this.worlds.meratus) {
      const meratusPhysics = new PhysicsSystem();
      const meratusBuilder = new MeratusWorldBuilder(meratusPhysics, this.maxAnisotropy);
      meratusBuilder.buildAll();
      meratusBuilder._playerPosRef = this.player.position;
      this.worlds.meratus = {
        id: 'meratus',
        builder: meratusBuilder,
        physics: meratusPhysics
      };
    }
    return this.worlds.meratus;
  }

  private ensurePasarWorld(): WorldEntry {
    if (!this.worlds.pasar) {
      const pasarPhysics = new PhysicsSystem();
      const pasarBuilder = new PasarWorldBuilder(pasarPhysics, this.maxAnisotropy);
      pasarBuilder.buildAll();
      pasarBuilder._playerPosRef = this.player.position;
      this.worlds.pasar = {
        id: 'pasar',
        builder: pasarBuilder,
        physics: pasarPhysics
      };
    }
    return this.worlds.pasar;
  }

  private closeAllWorldMissionPanels(): void {
    if (this.isDialogOpen) this.closeRangerDialog();
    if (this.isChallengeOpen) this.closeChallengePanel();
    if (this.isLocationPanelOpen) this.closeLocationInfoPanel();
    if (this.isDecisionPanelOpen) this.closeCriticalDecisionPanel();
    if (this.isPlantPanelOpen) this.closePlantInspectionPanel();
    if (this.isEnvEduOpen) this.closeEnvEduPanel();
    if (this.isHabitatPanelOpen) this.closeHabitatPanel();
    if (this.isEnvStatusOpen) this.closeEnvStatusPanel();
    if (this.isResultPanelOpen) this.closeResultScreen();
    if (this.pasarEconomyUI?.isOpen) this.pasarEconomyUI.close();
    this.inspectedPlotId = null;
  }

  private clearWorldInteractTargets(): void {
    this.activePortalId = null;
    this.nearbyInteractivePortal = null;
    this.nearbyNpc = false;
    this.nearbyPasarNpc = null;
    this.nearbyPasarPoint = null;
    this.nearbyLocationBoard = null;
    this.nearbyCollectible = null;
    this.nearbyPlantingPlot = null;
    this.nearbyRiverTrash = null;
    this.nearbyHabitatZone = false;
    this.ui.setInteractPrompt(false);
  }

  private syncActiveWorldMissionHUDs(): void {
    const vis = this.getActiveWorldMissionVisibility();
    this.syncMissionProgressUI();
    this.syncInventoryHUD();
    this.syncEnvMissionHUD();
    this.refreshEnvironmentalRecovery(false);
    if (this.btnHudResultEl) {
      this.btnHudResultEl.classList.toggle('is-hidden', !vis.showMeratusResultButton);
    }
    if (this.btnDialogResultEl) {
      this.btnDialogResultEl.classList.toggle('is-hidden', !vis.showMeratusResultButton);
    }
    this.pasarEconomyUI?.setWorldVisibility(vis.showPasarEconomyHud);
  }

  /**
   * TAHAP 1 — KELUAR DARI DUNIA LAMA:
   * Simpan progres dunia asal (tanpa reset), tutup seluruh panel sementara,
   * bersihkan target INTERACT, dan sembunyikan HUD misi dunia asal.
   */
  private exitWorldMissionScope(prevWorldId: WorldId): void {
    if (prevWorldId === 'meratus') {
      // Pastikan rekaman evaluasi Meratus terbaru tersimpan tanpa mengubah progres atau menggandakan skor
      this.syncEvaluationProgress(false);
    }
    this.closeAllWorldMissionPanels();
    this.clearWorldInteractTargets();

    if (prevWorldId === 'meratus') {
      this.missionHudEl?.classList.remove('visible');
      this.hud04cGroupEl?.classList.remove('visible');
      this.invPanelEl?.classList.remove('visible');
      this.envHudEl?.classList.remove('visible');
    } else if (prevWorldId === 'pasar') {
      this.pasarEconomyUI?.setWorldVisibility(false);
    }
  }

  /**
   * TAHAP 2 — MASUK KE DUNIA BARU:
   * Muat ulang visual & progres milik dunia tujuan lalu tampilkan hanya HUD dunia aktif.
   */
  private enterWorldMissionScope(targetId: WorldId): void {
    if (targetId === 'meratus' && this.world instanceof MeratusWorldBuilder) {
      const unlocked = this.isBuild04dUnlocked();
      this.world.syncCollectiblesVisibility(
        unlocked,
        this.missionState.collectedSeedIds,
        this.missionState.extraWaterCollected
      );
      this.world.syncAllPlantingPlots(this.missionState.plantingPlots, unlocked);
      this.world.syncRiverTrashVisibility(this.envMissionState.collectedTrashIds);
      this.world.syncHabitatVisual(this.envMissionState.g3Completed);
      if (this.missionState.build04dCompleted || this.missionState.build04eCompleted) {
        this.world.moveRangerNpcToAreaA();
      }
    }
    this.syncActiveWorldMissionHUDs();
  }

  /**
   * TAHAP 3 — VALIDASI ISOLASI DUNIA AKTIF:
   * Pastikan tidak ada HUD, panel, atau petunjuk interaksi dunia lain yang tersisa.
   */
  private validateWorldMissionIsolation(targetId: WorldId): void {
    const vis = this.getActiveWorldMissionVisibility();
    if (!vis.showMeratusMissionHud) {
      this.missionHudEl?.classList.remove('visible');
      this.hud04cGroupEl?.classList.remove('visible');
    }
    if (!vis.showMeratusInventoryHud) {
      this.invPanelEl?.classList.remove('visible');
    }
    if (!vis.showMeratusEnvHud) {
      this.envHudEl?.classList.remove('visible');
    }
    if (!vis.showPasarEconomyHud) {
      this.pasarEconomyUI?.setWorldVisibility(false);
    }
    if (targetId !== 'meratus') {
      this.nearbyNpc = false;
      this.nearbyLocationBoard = null;
      this.nearbyCollectible = null;
      this.nearbyPlantingPlot = null;
      this.nearbyRiverTrash = null;
      this.nearbyHabitatZone = false;
    }
    if (targetId !== 'pasar') {
      this.nearbyPasarNpc = null;
    }
    this.ui.setInteractPrompt(false);
  }

  private triggerPortalTravel(portalZone: PortalZone): void {
    if (!portalZone || !portalZone.targetWorld || this.isTransitioning) return;
    const targetId = portalZone.targetWorld;
    const targetCfg = GAME_CONFIG.worlds[targetId];
    if (!targetCfg) return;

    this.isTransitioning = true;
    this.input.resetTransientInputs();
    this.player.stopMotion();
    this.closeAllWorldMissionPanels();
    this.clearWorldInteractTargets();
    this.sound.init();
    this.sound.playChime();

    // BUILD 0.4J: Mulai fade-out musik Hub World tepat saat meninggalkan Hub
    if (this.activeWorldId === 'hub' && targetId !== 'hub') {
      this.hubMusic.leaveHubWorld(340);
    }

    this.ui.playWorldTransition(
      targetCfg.fullTitle,
      targetCfg.transitionSub,
      () => {
        this.switchWorldNow(targetId);
      },
      () => {
        this.isTransitioning = false;
        this.interactLockUntil = performance.now() + 450;
        this.ui.showToast(`🌍 Kamu berada di ${targetCfg.name}`);
      }
    );
  }

  private switchWorldNow(targetId: WorldId): void {
    if (targetId === 'meratus') {
      this.ensureMeratusWorld();
    } else if (targetId === 'pasar') {
      this.ensurePasarWorld();
    }

    const prevWorldId = this.activeWorldId;
    const oldWorld = this.worlds[prevWorldId];
    const nextWorld = this.worlds[targetId];
    if (!nextWorld) return;

    // TAHAP 1: Keluar bersih dari sistem misi dunia lama (progres tetap tersimpan)
    this.exitWorldMissionScope(prevWorldId);

    if (oldWorld?.builder.root) {
      this.scene.remove(oldWorld.builder.root);
    }

    this.activeWorldId = targetId;
    TerrainMath.setActiveWorld(targetId);
    this.world = nextWorld.builder;
    this.physics = nextWorld.physics;
    this.scene.add(this.world.root);

    const wCfg = GAME_CONFIG.worlds[targetId];
    if (wCfg) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(wCfg.skyColor);
      } else {
        this.scene.background = new THREE.Color(wCfg.skyColor);
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(wCfg.fogColor);
        this.scene.fog.density = wCfg.fogDensity;
      } else {
        this.scene.fog = new THREE.FogExp2(wCfg.fogColor, wCfg.fogDensity);
      }
    }

    let spawnX = wCfg.spawnPoint.x;
    let spawnZ = wCfg.spawnPoint.z;
    let spawnFacing = wCfg.spawnFacing;

    if (targetId === 'hub') {
      if (prevWorldId === 'pasar' && wCfg.returnFromPasar) {
        spawnX = wCfg.returnFromPasar.x;
        spawnZ = wCfg.returnFromPasar.z;
        spawnFacing = wCfg.returnFromPasar.facing;
      } else if (prevWorldId === 'meratus' && wCfg.returnFromMeratus) {
        spawnX = wCfg.returnFromMeratus.x;
        spawnZ = wCfg.returnFromMeratus.z;
        spawnFacing = wCfg.returnFromMeratus.facing;
      }
    }

    this.player.setPhysics(this.physics);
    this.player.teleportTo(spawnX, spawnZ, spawnFacing);
    this.cameraCtrl.resetBehindPlayer(spawnFacing);
    this.ui.updateWorldHeader(targetId, wCfg.name);
    this.ui.updateZone(TerrainMath.getZoneName(spawnX, spawnZ, wCfg.spawnPoint.y));

    // BUILD 0.4J: Musik latar hanya aktif di Hub World (event-driven saat pindah dunia)
    if (targetId === 'hub') {
      this.hubMusic.enterHubWorld(650);
    } else {
      this.hubMusic.leaveHubWorld(180);
    }

    // TAHAP 2: Aktifkan sistem misi & muat progres dunia tujuan
    this.enterWorldMissionScope(targetId);

    // TAHAP 3: Validasi isolasi tampilan dan target interaksi dunia aktif
    this.validateWorldMissionIsolation(targetId);
  }

  /* =================================================================
     KONTROL SESI & LOOP UTAMA
     ================================================================= */
  private startGame(): void {
    this.sound.init();
    this.sound.playChime();
    if (this.playerNameInputEl) {
      this.playerName = sanitizePlayerName(this.playerNameInputEl.value || this.playerName);
    }
    this.isStarted = true;
    this.cameraCtrl.isSplashOrbit = false;
    this.cameraCtrl.resetBehindPlayer(this.player.facingAngle);
    this.hubMusic.beginSession();
    this.ui.showToast(`✨ Selamat datang, ${this.playerName}, di MURAKATA QUEST!`);
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.input.resetTransientInputs();
      this.player.stopMotion();
    }
    this.ui.setPausedUI(this.isPaused);
  }

  private resetPlayer(): void {
    if (this.isDialogOpen) this.closeRangerDialog();
    if (this.isChallengeOpen) this.closeChallengePanel();
    if (this.isLocationPanelOpen) this.closeLocationInfoPanel();
    if (this.isDecisionPanelOpen) this.closeCriticalDecisionPanel();
    if (this.isPlantPanelOpen) this.closePlantInspectionPanel();
    if (this.isEnvEduOpen) this.closeEnvEduPanel();
    if (this.isHabitatPanelOpen) this.closeHabitatPanel();
    if (this.isEnvStatusOpen) this.closeEnvStatusPanel();
    if (this.isResultPanelOpen) this.closeResultScreen();
    if (this.pasarEconomyUI?.isOpen) this.pasarEconomyUI.close();

    this.sound.init();
    this.input.resetTransientInputs();
    this.player.resetPosition();
    this.cameraCtrl.resetBehindPlayer(this.player.facingAngle);
    this.ui.showToast('↺ Posisi karakter dikembalikan ke titik awal');
  }

  private toggleSound(): boolean {
    this.sound.init();
    const nextState = !this.sound.enabled;
    this.sound.setEnabled(nextState);
    if (nextState) this.sound.playChime();
    return nextState;
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(fn: () => void): void {
    if (!this.isSoftwareGl || !this.gl2) {
      this.rafId = requestAnimationFrame(() => fn());
      return;
    }
    const gl = this.gl2;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.schedule(fn, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.isDisposed || this.isContextLost) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
        gl.deleteSync(sync);
        this.schedule(fn, 80);
      } else if (status === gl.WAIT_FAILED) {
        gl.deleteSync(sync);
        this.schedule(fn, 80);
      } else {
        this.schedule(poll, 16);
      }
    };
    this.schedule(poll, 0);
  }

  private scheduleNextFrame(): void {
    if (this.isDisposed || this.isContextLost) return;
    this.afterDraw(() => this.tick());
  }

  public startLoop(): void {
    this.lastFrameTime = performance.now();
    this.tick();
  }

  private tick(): void {
    if (this.isDisposed || this.isContextLost) return;

    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (!this.isPaused) {
      this.elapsedTime += dt;
      if (this.world instanceof PasarWorldBuilder) {
        this.world._economyStateRef = this.pasarEconomy.getState();
      }
      this.world.update(dt, this.elapsedTime);

      if (this.isPlantPanelOpen && this.inspectedPlotId) {
        const meratusCheck = this.world instanceof MeratusWorldBuilder ? this.world : null;
        const inspectedPlot = meratusCheck?.plantingPlots.find((p) => p.id === this.inspectedPlotId);
        if (
          this.activeWorldId !== 'meratus' ||
          !inspectedPlot ||
          Math.hypot(
            this.player.position.x - inspectedPlot.x,
            this.player.position.z - inspectedPlot.z
          ) >
            inspectedPlot.interactRadius + 2.5
        ) {
          this.closePlantInspectionPanel();
        }
      }

      const modalBlocking =
        this.isDialogOpen ||
        this.isChallengeOpen ||
        this.isLocationPanelOpen ||
        this.isDecisionPanelOpen ||
        this.isPlantPanelOpen ||
        this.isEnvEduOpen ||
        this.isHabitatPanelOpen ||
        this.isEnvStatusOpen ||
        this.isResultPanelOpen ||
        Boolean(this.pasarEconomyUI?.isOpen);

      if (this.isStarted && !this.isTransitioning && !modalBlocking) {
        const moveVec = this.input.getMoveVector();
        const wantsRun = this.input.isRunActive();
        this.player.update(dt, moveVec, this.cameraCtrl.yaw, wantsRun);

        const px = this.player.position.x;
        const pz = this.player.position.z;
        const py = this.player.position.y;
        this.ui.updateZone(TerrainMath.getZoneName(px, pz, py));

        // Resolver Interaksi Terpadu (NPC -> Paket Bibit/Air -> 6 Petak -> Papan Lokasi A/B/C -> Sampah Sungai -> Kawasan Habitat -> Titik/NPC Pasar -> Portal)
        let foundNpc = false;
        let foundPasarNpc: PasarNpcRef | null = null;
        let foundPasarPoint: PasarInteractivePoint | PasarPaket4InteractivePoint | null = null;
        let foundCollectible: CollectibleItem | null = null;
        let foundPlot: PlantingPlotRef | null = null;
        let foundBoard: LocationBoard | null = null;
        let foundTrash: RiverTrashItem | null = null;
        let foundHabitatZone = false;
        let foundPortal: PortalZone | null = null;

        const meratusWorld = this.world instanceof MeratusWorldBuilder ? this.world : null;
        const pasarWorld = this.world instanceof PasarWorldBuilder ? this.world : null;

        if (this.activeWorldId === 'meratus' && meratusWorld?.rangerNpc) {
          const npc = meratusWorld.rangerNpc;
          if (Math.hypot(px - npc.x, pz - npc.z) <= npc.interactRadius) {
            foundNpc = true;
          }
        }

        if (!foundNpc && this.activeWorldId === 'pasar' && pasarWorld) {
          let bestPasarNpcDist = Infinity;
          for (let i = 0; i < pasarWorld.npcs.length; i++) {
            const pNpc = pasarWorld.npcs[i];
            const d = Math.hypot(px - pNpc.x, pz - pNpc.z);
            if (d <= pNpc.interactRadius && d < bestPasarNpcDist) {
              bestPasarNpcDist = d;
              foundPasarNpc = pNpc;
            }
          }

          const ecoSnapshot = this.pasarEconomy.getState();
          const activePts: Array<PasarInteractivePoint | PasarPaket4InteractivePoint> = [
            ...(pasarWorld.paket3Handles
              ? getActivePasarInteractivePoints(pasarWorld.paket3Handles, ecoSnapshot)
              : []),
            ...(pasarWorld.paket4Handles
              ? getActivePasarPaket4Points(pasarWorld.paket4Handles, ecoSnapshot)
              : [])
          ];
          if (activePts.length > 0) {
            let bestPointDist = Infinity;
            for (let i = 0; i < activePts.length; i++) {
              const pt = activePts[i];
              const d = Math.hypot(px - pt.x, pz - pt.z);
              if (d <= pt.radius && d < bestPointDist) {
                bestPointDist = d;
                foundPasarPoint = pt;
              }
            }
            if (foundPasarPoint && foundPasarNpc) {
              if (bestPointDist <= bestPasarNpcDist) {
                foundPasarNpc = null;
              } else {
                foundPasarPoint = null;
              }
            }
          }
        }

        if (!foundNpc && this.activeWorldId === 'meratus' && meratusWorld && this.isBuild04dUnlocked()) {
          let bestItemDist = Infinity;
          for (let i = 0; i < meratusWorld.seedPackets.length; i++) {
            const sp = meratusWorld.seedPackets[i];
            if (sp.collected || !sp.group.visible) continue;
            const d = Math.hypot(px - sp.x, pz - sp.z);
            if (d <= sp.interactRadius && d < bestItemDist) {
              bestItemDist = d;
              foundCollectible = sp;
            }
          }
          if (
            meratusWorld.waterContainer &&
            !meratusWorld.waterContainer.collected &&
            meratusWorld.waterContainer.group.visible
          ) {
            const wc = meratusWorld.waterContainer;
            const d = Math.hypot(px - wc.x, pz - wc.z);
            if (d <= wc.interactRadius && d < bestItemDist) {
              bestItemDist = d;
              foundCollectible = wc;
            }
          }
        }

        if (
          !foundNpc &&
          !foundCollectible &&
          this.activeWorldId === 'meratus' &&
          meratusWorld
        ) {
          let bestPlotDist = Infinity;
          for (let i = 0; i < meratusWorld.plantingPlots.length; i++) {
            const pl = meratusWorld.plantingPlots[i];
            const d = Math.hypot(px - pl.x, pz - pl.z);
            if (d <= pl.interactRadius && d < bestPlotDist) {
              bestPlotDist = d;
              foundPlot = pl;
            }
          }
        }

        if (
          !foundNpc &&
          !foundCollectible &&
          !foundPlot &&
          this.activeWorldId === 'meratus' &&
          meratusWorld
        ) {
          let bestBoardDist = Infinity;
          for (let i = 0; i < meratusWorld.plantingLocationBoards.length; i++) {
            const b = meratusWorld.plantingLocationBoards[i];
            const d = Math.hypot(px - b.x, pz - b.z);
            if (d <= b.interactRadius && d < bestBoardDist) {
              bestBoardDist = d;
              foundBoard = b;
            }
          }
        }

        if (
          !foundNpc &&
          !foundCollectible &&
          !foundPlot &&
          !foundBoard &&
          this.activeWorldId === 'meratus' &&
          meratusWorld
        ) {
          let bestTrashDist = Infinity;
          for (let i = 0; i < meratusWorld.riverTrashItems.length; i++) {
            const tr = meratusWorld.riverTrashItems[i];
            if (tr.collected || !tr.group.visible) continue;
            const d = Math.hypot(px - tr.x, pz - tr.z);
            if (d <= tr.interactRadius && d < bestTrashDist) {
              bestTrashDist = d;
              foundTrash = tr;
            }
          }
        }

        if (
          !foundNpc &&
          !foundCollectible &&
          !foundPlot &&
          !foundBoard &&
          !foundTrash &&
          this.activeWorldId === 'meratus' &&
          meratusWorld?.degradedHabitatZone
        ) {
          const hz = meratusWorld.degradedHabitatZone;
          if (Math.hypot(px - hz.x, pz - hz.z) <= hz.interactRadius) {
            foundHabitatZone = true;
          }
        }

        if (
          !foundNpc &&
          !foundPasarNpc &&
          !foundPasarPoint &&
          !foundCollectible &&
          !foundPlot &&
          !foundBoard &&
          !foundTrash &&
          !foundHabitatZone &&
          this.world.portalZones
        ) {
          let bestPortalDist = Infinity;
          for (let i = 0; i < this.world.portalZones.length; i++) {
            const pZone = this.world.portalZones[i];
            const d = Math.hypot(px - pZone.x, pz - pZone.z);
            if (d <= pZone.radius && d < bestPortalDist) {
              bestPortalDist = d;
              foundPortal = pZone;
            }
          }
        }

        this.nearbyPasarPoint = null;

        if (foundNpc) {
          this.nearbyNpc = true;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(
            true,
            'BICARA: PENJAGA HUTAN',
            'Sentuh / Tekan [E] untuk berinteraksi'
          );
        } else if (foundPasarPoint) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyPasarPoint = foundPasarPoint;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(
            true,
            foundPasarPoint.title,
            `${foundPasarPoint.subtitle} • [E]`
          );
        } else if (foundPasarNpc) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = foundPasarNpc;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(
            true,
            `BICARA: ${foundPasarNpc.name}`,
            'Sentuh / Tekan [E] untuk berbicara'
          );
        } else if (foundCollectible) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = foundCollectible;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          if (foundCollectible.type === 'seed') {
            this.ui.setInteractPrompt(
              true,
              'AMBIL BIBIT',
              `${foundCollectible.label} (+4 Bibit) • [E]`
            );
          } else {
            this.ui.setInteractPrompt(
              true,
              'AMBIL AIR +3 LITER',
              'Tambahan Air Meratus (+3 Liter) • [E]'
            );
          }
        } else if (foundPlot) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = foundPlot;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          const plotStatus = this.missionState.plantingPlots[foundPlot.id] || 'KOSONG';
          const plantNum = String(foundPlot.index).padStart(2, '0');
          const unlocked04d = this.isBuild04dUnlocked();

          if (!unlocked04d) {
            this.ui.setInteractPrompt(
              true,
              `PERIKSA: ${foundPlot.label}`,
              'Lihat kondisi petak (Kosong) • [E]'
            );
          } else if (plotStatus === 'KOSONG') {
            if (this.missionState.seeds >= this.seedsPerPlot) {
              this.ui.setInteractPrompt(
                true,
                `TANAM: ${foundPlot.label}`,
                `Petak siap ditanami (${this.seedsPerPlot} Bibit) • [E]`
              );
            } else {
              this.ui.setInteractPrompt(
                true,
                `PERIKSA: ${foundPlot.label}`,
                'Petak kosong • Lihat info petak • [E]'
              );
            }
          } else if (plotStatus === 'SUDAH DITANAMI' || plotStatus === 'PERLU AIR') {
            this.ui.setInteractPrompt(
              true,
              `PERIKSA & SIRAM: POHON ${plantNum}`,
              `Perlu ${this.waterPerPlant}L air • Buka panel tanaman • [E]`
            );
          } else if (plotStatus === 'SUDAH DISIRAM') {
            this.ui.setInteractPrompt(
              true,
              `RAWAT: POHON ${plantNum}`,
              'Sudah disiram • Lanjutkan pertumbuhan • [E]'
            );
          } else {
            this.ui.setInteractPrompt(
              true,
              `PERIKSA: POHON ${plantNum}`,
              `Sudah tumbuh (${foundPlot.label}) • [E]`
            );
          }
        } else if (foundBoard) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = foundBoard;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(
            true,
            `INFO LOKASI: AREA ${foundBoard.id}`,
            `${foundBoard.name} • Sentuh / Tekan [E]`
          );
        } else if (foundTrash) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = foundTrash;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(
            true,
            `AMBIL SAMPAH: ${foundTrash.name.toUpperCase()}`,
            `Bersihkan Sungai Meratus (${this.envMissionState.trashCollectedCount}/5) • [E]`
          );
        } else if (foundHabitatZone) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = true;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          if (this.envMissionState.g3Completed) {
            this.ui.setInteractPrompt(
              true,
              'HABITAT MERATUS PULIH',
              'Lihat ringkasan pemulihan & keputusan • [E]'
            );
          } else {
            this.ui.setInteractPrompt(
              true,
              'PULIHKAN HABITAT HUTAN',
              'Identifikasi kondisi & ambil keputusan bijak • [E]'
            );
          }
        } else if (foundPortal) {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          if (foundPortal.interactive) {
            this.nearbyInteractivePortal = foundPortal;
            this.activePortalId = foundPortal.id;
            this.ui.setInteractPrompt(true, foundPortal.interactTitle, foundPortal.interactSub);
          } else {
            this.nearbyInteractivePortal = null;
            this.ui.setInteractPrompt(false);
            if (this.activePortalId !== foundPortal.id) {
              this.activePortalId = foundPortal.id;
              this.ui.showToast(`🚪 Gerbang ${foundPortal.name} (Segera Hadir)`);
            }
          }
        } else {
          this.nearbyNpc = false;
          this.nearbyPasarNpc = null;
          this.nearbyCollectible = null;
          this.nearbyPlantingPlot = null;
          this.nearbyLocationBoard = null;
          this.nearbyRiverTrash = null;
          this.nearbyHabitatZone = false;
          this.nearbyInteractivePortal = null;
          this.activePortalId = null;
          this.ui.setInteractPrompt(false);
        }
      } else if (this.isStarted) {
        this.player.update(dt, { x: 0, y: 0 }, this.cameraCtrl.yaw, false);
        this.ui.setInteractPrompt(false);
      }

      this.cameraCtrl.update(dt, this.player.position);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();

    this.cleanups.forEach((fn) => fn());
    this.cleanups.length = 0;

    this.pasarEconomyUI?.dispose();
    this.input?.dispose();
    this.ui?.dispose();
    this.hubMusic?.dispose();
    this.sound?.dispose();
    this.player?.dispose();

    Object.values(this.worlds).forEach((entry) => {
      if (entry?.builder.root) {
        this.scene.remove(entry.builder.root);
        disposeObjectTree(entry.builder.root);
      }
    });
    this.worlds = {};

    if (this.envRenderTarget) {
      this.scene.environment = null;
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }

    this.renderer?.dispose();
  }
}
