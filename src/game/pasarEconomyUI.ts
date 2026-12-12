import {
  PASAR_CATALOG,
  PASAR_LOCATIONS,
  formatRupiah,
  formatWeight,
  getCatalogItemById,
  getCatalogItemsForLocation,
  getLocationSpec,
  type PasarEconomyManager,
  type PasarEconomyState,
  type PasarLocationId,
  type PasarNumeracyChallenge
} from './pasarEconomy';
import {
  getDistributionPackageById,
  type TradingBuyerId
} from './pasarPaket3';
import {
  renderDistributionTabView,
  renderTradingTabView,
  type Paket3UiContext,
  type TradingSubView
} from './pasarPaket3UI';
import type { EconomyQuestionId, PasarTrashId } from './pasarPaket4';
import {
  renderCleanupTabView,
  renderPasarResultTabView,
  type Paket4UiContext
} from './pasarPaket4UI';

export type PasarModalTab =
  | 'shop'
  | 'mission'
  | 'inventory'
  | 'history'
  | 'trading'
  | 'distribution'
  | 'cleanup'
  | 'result';

export interface PasarEconomyUICallbacks {
  onOpen: () => void;
  onClose: () => void;
  onPlayChime: () => void;
  onShowToast: (msg: string) => void;
  onCelebratePurchase: (missionCompleted: boolean) => void;
  getPlayerName?: () => string;
}

type NumeracyFieldKey = 'total' | 'remaining' | 'priceDiff';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function parseDigits(raw: string): number {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return NaN;
  return Number.parseInt(cleaned, 10);
}

function formatInputPreview(raw: string): string {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return 'Rp0 (ketuk angka)';
  return formatRupiah(Number.parseInt(cleaned, 10));
}

export class PasarEconomyUI {
  private economy: PasarEconomyManager;
  private callbacks: PasarEconomyUICallbacks;
  private cleanups: Array<() => void> = [];
  private unsubscribeEconomy: (() => void) | null = null;

  private _isOpen = false;
  private activeTab: PasarModalTab = 'mission';
  private activeShopLocationId: PasarLocationId | null = null;
  private isInConfirmStep = false;
  private activeNumeracy: PasarNumeracyChallenge | null = null;
  private numeracyAnsweredCorrectly = false;
  private numeracyAttempts = 0;
  private numeracyFeedback: { kind: 'correct' | 'wrong'; title: string; body: string } | null = null;
  private numeracyInputs: Record<NumeracyFieldKey, string> = {
    total: '',
    remaining: '',
    priceDiff: ''
  };
  private activeNumeracyField: NumeracyFieldKey = 'total';
  private isSubmittingCheckout = false;
  private isInPasarWorld = false;

  // State UI Tantangan Perbandingan Harga per kios
  private isComparisonOpen = false;
  private compCheaperChoice: 'A' | 'B' | null = null;
  private compDiffInput = '';
  private compQualityChoice: number | null = null;
  private compFeedback: { kind: 'correct' | 'wrong'; title: string; body: string } | null = null;

  // State UI Paket 3 (BUILD 0.5F Trading + BUILD 0.5G Distribution)
  private tradingSubView: TradingSubView = 'stock';
  private focusedBuyerId: TradingBuyerId | null = null;
  private moveQtyByItem: Record<string, number> = {};
  private buyerSelectedItem: Record<TradingBuyerId, string> = {
    'pembeli-1': '',
    'pembeli-2': '',
    'pembeli-3': '',
    'pembeli-4': ''
  };
  private buyerSelectedQty: Record<TradingBuyerId, number> = {
    'pembeli-1': 1,
    'pembeli-2': 1,
    'pembeli-3': 1,
    'pembeli-4': 1
  };
  private buyerFeedback: Record<TradingBuyerId, { kind: 'ok' | 'err'; text: string } | null> = {
    'pembeli-1': null,
    'pembeli-2': null,
    'pembeli-3': null,
    'pembeli-4': null
  };
  private tradingReflectionFeedback: { kind: 'ok' | 'err'; text: string } | null = null;
  private distributionReflectionFeedback: { kind: 'ok' | 'err'; text: string } | null = null;

  // State UI Paket 4 (BUILD 0.5H Cleanup + BUILD 0.5I Evaluasi & Hasil Akhir)
  private selectedTrashId: PasarTrashId | null = null;
  private sortingFeedback: { kind: 'ok' | 'err'; text: string } | null = null;
  private cleanupChallengeFeedback: { kind: 'ok' | 'err'; text: string } | null = null;
  private economyQuestionFeedback: Record<
    EconomyQuestionId,
    { kind: 'ok' | 'err'; text: string } | null
  > = {
    'eco-q1': null,
    'eco-q2': null
  };
  private reflectionDraft: [string, string, string] = ['', '', ''];
  private reflectionDraftLoaded = false;
  private reflectionSavedBanner: string | null = null;

  // HUD elements
  private hudRootEl: HTMLElement | null = null;
  private hudTitleTextEl: HTMLElement | null = null;
  private hudInitialEl: HTMLElement | null = null;
  private hudWalletEl: HTMLElement | null = null;
  private hudProgressEl: HTMLElement | null = null;
  private hudCarryEl: HTMLElement | null = null;
  private hudLocBadgesEl: HTMLElement | null = null;
  private btnHudMissionEl: HTMLElement | null = null;
  private btnHudInventoryEl: HTMLElement | null = null;
  private btnHudHistoryEl: HTMLElement | null = null;
  private btnHudTradingEl: HTMLElement | null = null;
  private btnHudDistributionEl: HTMLElement | null = null;
  private btnHudCleanupEl: HTMLElement | null = null;
  private btnHudResultEl: HTMLElement | null = null;

  // Modal elements
  private overlayEl: HTMLElement | null = null;
  private cardEl: HTMLElement | null = null;
  private modalTitleEl: HTMLElement | null = null;
  private modalWalletEl: HTMLElement | null = null;
  private modalProgressEl: HTMLElement | null = null;
  private btnCloseEl: HTMLElement | null = null;
  private tabShopBtnEl: HTMLElement | null = null;
  private tabMissionBtnEl: HTMLElement | null = null;
  private tabInventoryBtnEl: HTMLElement | null = null;
  private tabHistoryBtnEl: HTMLElement | null = null;
  private tabTradingBtnEl: HTMLElement | null = null;
  private tabDistributionBtnEl: HTMLElement | null = null;
  private tabCleanupBtnEl: HTMLElement | null = null;
  private tabResultBtnEl: HTMLElement | null = null;
  private contentBodyEl: HTMLElement | null = null;

  constructor(economy: PasarEconomyManager, callbacks: PasarEconomyUICallbacks) {
    this.economy = economy;
    this.callbacks = callbacks;

    this.bindElements();
    this.unsubscribeEconomy = this.economy.subscribe((state) => {
      this.syncHud(state);
      if (this._isOpen) {
        this.renderModal(state);
      }
    });

    this.syncHud(this.economy.getState());
  }

  public get isOpen(): boolean {
    return this._isOpen;
  }

  private addListener(
    target: EventTarget | null,
    type: string,
    listener: EventListenerOrEventListenerObject
  ): void {
    if (!target) return;
    target.addEventListener(type, listener);
    this.cleanups.push(() => target.removeEventListener(type, listener));
  }

  private bindElements(): void {
    this.hudRootEl = document.getElementById('mq05d-pasar-hud');
    this.hudTitleTextEl = document.getElementById('mq05d-hud-title-text');
    this.hudInitialEl = document.getElementById('mq05d-hud-initial');
    this.hudWalletEl = document.getElementById('mq05d-hud-wallet');
    this.hudProgressEl = document.getElementById('mq05d-hud-progress');
    this.hudCarryEl = document.getElementById('mq05d-hud-carry');
    this.hudLocBadgesEl = document.getElementById('mq05d-hud-loc-badges');
    this.btnHudMissionEl = document.getElementById('mq05d-hud-btn-mission');
    this.btnHudInventoryEl = document.getElementById('mq05d-hud-btn-inventory');
    this.btnHudHistoryEl = document.getElementById('mq05d-hud-btn-history');
    this.btnHudTradingEl = document.getElementById('mq05d-hud-btn-trading');
    this.btnHudDistributionEl = document.getElementById('mq05d-hud-btn-distribution');
    this.btnHudCleanupEl = document.getElementById('mq05d-hud-btn-cleanup');
    this.btnHudResultEl = document.getElementById('mq05d-hud-btn-result');

    this.overlayEl = document.getElementById('mq05d-economy-overlay');
    this.cardEl = document.getElementById('mq05d-economy-card');
    this.modalTitleEl = document.getElementById('mq05d-modal-title');
    this.modalWalletEl = document.getElementById('mq05d-modal-wallet');
    this.modalProgressEl = document.getElementById('mq05d-modal-progress');
    this.btnCloseEl = document.getElementById('mq05d-btn-close');
    this.tabShopBtnEl = document.getElementById('mq05d-tab-shop');
    this.tabMissionBtnEl = document.getElementById('mq05d-tab-mission');
    this.tabInventoryBtnEl = document.getElementById('mq05d-tab-inventory');
    this.tabHistoryBtnEl = document.getElementById('mq05d-tab-history');
    this.tabTradingBtnEl = document.getElementById('mq05d-tab-trading');
    this.tabDistributionBtnEl = document.getElementById('mq05d-tab-distribution');
    this.tabCleanupBtnEl = document.getElementById('mq05d-tab-cleanup');
    this.tabResultBtnEl = document.getElementById('mq05d-tab-result');
    this.contentBodyEl = document.getElementById('mq05d-modal-body');

    this.addListener(this.hudRootEl, 'pointerdown', (e) => e.stopPropagation());
    this.addListener(this.overlayEl, 'pointerdown', (e) => e.stopPropagation());

    this.addListener(this.btnHudMissionEl, 'click', (e) => {
      e.stopPropagation();
      this.openTab('mission');
    });
    this.addListener(this.btnHudInventoryEl, 'click', (e) => {
      e.stopPropagation();
      this.openTab('inventory');
    });
    this.addListener(this.btnHudHistoryEl, 'click', (e) => {
      e.stopPropagation();
      this.openTab('history');
    });
    this.addListener(this.btnHudTradingEl, 'click', (e) => {
      e.stopPropagation();
      this.openTradingPanel('stock');
    });
    this.addListener(this.btnHudDistributionEl, 'click', (e) => {
      e.stopPropagation();
      this.openDistributionPanel();
    });
    this.addListener(this.btnHudCleanupEl, 'click', (e) => {
      e.stopPropagation();
      this.openCleanupPanel();
    });
    this.addListener(this.btnHudResultEl, 'click', (e) => {
      e.stopPropagation();
      this.openResultPanel();
    });

    this.addListener(this.btnCloseEl, 'click', (e) => {
      e.stopPropagation();
      this.close();
    });

    this.addListener(this.tabShopBtnEl, 'click', (e) => {
      e.stopPropagation();
      if (!this.activeShopLocationId) return;
      this.activeTab = 'shop';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabMissionBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'mission';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabInventoryBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'inventory';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabHistoryBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'history';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabTradingBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'trading';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabDistributionBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'distribution';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabCleanupBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'cleanup';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });
    this.addListener(this.tabResultBtnEl, 'click', (e) => {
      e.stopPropagation();
      this.activeTab = 'result';
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });

    // Dukungan keyboard angka opsional di samping PID touchscreen keypad
    this.addListener(window, 'keydown', (ev) => {
      const ke = ev as KeyboardEvent;
      if (!this._isOpen || this.activeTab !== 'shop') return;
      if (!this.isInConfirmStep || this.numeracyAnsweredCorrectly) return;
      if (ke.key >= '0' && ke.key <= '9') {
        ke.preventDefault();
        this.appendNumeracyDigits(ke.key);
      } else if (ke.key === 'Backspace') {
        ke.preventDefault();
        this.backspaceNumeracyDigit();
      } else if (ke.key === 'Escape') {
        return;
      }
    });
  }

  public setWorldVisibility(isPasarWorld: boolean): void {
    this.isInPasarWorld = isPasarWorld;
    if (this.hudRootEl) {
      this.hudRootEl.classList.toggle('is-hidden', !isPasarWorld);
    }
    if (!isPasarWorld && this._isOpen) {
      this.close();
    }
    this.syncHud(this.economy.getState());
  }

  public syncHud(state: PasarEconomyState): void {
    if (this.hudRootEl) {
      this.hudRootEl.classList.toggle('is-hidden', !this.isInPasarWorld);
    }
    if (this.hudInitialEl) {
      this.hudInitialEl.textContent = formatRupiah(state.initialBalance);
    }
    if (this.hudWalletEl) {
      this.hudWalletEl.textContent = formatRupiah(state.balance);
    }

    const tradingUnlocked = state.trading.missionStatus !== 'LOCKED';
    const distUnlocked = state.distribution.missionStatus !== 'LOCKED';
    const cleanupUnlocked = state.cleanup.missionStatus !== 'LOCKED';
    const resultUnlocked = state.cleanup.missionStatus === 'COMPLETED';
    const servedCount = this.economy.getServedBuyerCount();
    const deliveredCount = this.economy.getDeliveredPackageCount();
    const collectedTrash = this.economy.getCollectedTrashCount();
    const sortedTrash = this.economy.getSortedTrashCount();
    const allPasarComplete = this.economy.isAllPasarMissionsComplete();

    if (this.hudTitleTextEl) {
      if (allPasarComplete) {
        this.hudTitleTextEl.textContent = 'PASAR MURAKATA SELESAI';
      } else if (state.cleanup.missionStatus === 'ACTIVE' || state.cleanup.missionStatus === 'COMPLETED') {
        this.hudTitleTextEl.textContent = 'MISI PASAR BERSIH';
      } else if (state.distribution.missionStatus === 'ACTIVE' || state.distribution.missionStatus === 'COMPLETED') {
        this.hudTitleTextEl.textContent = 'MISI DISTRIBUSI';
      } else if (state.trading.missionStatus === 'ACTIVE' || state.trading.missionStatus === 'COMPLETED') {
        this.hudTitleTextEl.textContent = 'PEDAGANG CILIK';
      } else {
        this.hudTitleTextEl.textContent = 'MISI BELANJA CERDAS';
      }
    }

    if (this.hudProgressEl) {
      if (allPasarComplete) {
        this.hudProgressEl.textContent = 'SEMUA MISI SELESAI ✓ • BUKA HASIL';
      } else if (state.cleanup.missionStatus === 'COMPLETED') {
        this.hudProgressEl.textContent = `PASAR BERSIH ✓ • EVALUASI ${this.economy.getSolvedEconomyQuestionCount()}/2`;
      } else if (state.cleanup.missionStatus === 'ACTIVE') {
        if (collectedTrash < 6) {
          this.hudProgressEl.textContent = `SAMPAH TERKUMPUL: ${collectedTrash}/6`;
        } else if (sortedTrash < 6) {
          this.hudProgressEl.textContent = `SAMPAH TERPILAH: ${sortedTrash}/6`;
        } else {
          this.hudProgressEl.textContent = 'JAWAB TANTANGAN KEBERSIHAN';
        }
      } else if (state.distribution.missionStatus === 'COMPLETED') {
        this.hudProgressEl.textContent = '4/4 PAKET ✓ • TEMUI PENJAGA PASAR';
      } else if (state.distribution.missionStatus === 'ACTIVE') {
        this.hudProgressEl.textContent = `PAKET TERKIRIM: ${deliveredCount}/4`;
      } else if (state.trading.missionStatus === 'COMPLETED') {
        this.hudProgressEl.textContent = '4/4 PEMBELI • TEMUI PETUGAS DISTRIBUSI';
      } else if (state.trading.missionStatus === 'ACTIVE') {
        this.hudProgressEl.textContent = `PEMBELI: ${servedCount}/4`;
      } else if (state.missionStatus === 'COMPLETED') {
        this.hudProgressEl.textContent = '4/4 BELANJA ✓ • TEMUI PENJAGA PASAR';
      } else if (state.missionStatus === 'ACTIVE') {
        this.hudProgressEl.textContent = `${this.economy.getCompletedLocationCount()}/4 LOKASI`;
      } else {
        this.hudProgressEl.textContent = 'BELUM MULAI';
      }
    }

    // Indikator bawaan paket distribusi / petunjuk pemilahan sampah (ringkas)
    if (this.hudCarryEl) {
      if (state.distribution.missionStatus === 'ACTIVE') {
        const carried = state.distribution.carryingPackageId
          ? getDistributionPackageById(state.distribution.carryingPackageId)
          : null;
        this.hudCarryEl.classList.remove('is-hidden');
        this.hudCarryEl.textContent = carried
          ? `📦 BAWA: ${carried.name} → ${carried.targetZoneName.split('(')[0].trim()}`
          : '📦 AMBIL PAKET DI GUDANG ZONA 5';
      } else if (state.cleanup.missionStatus === 'ACTIVE') {
        this.hudCarryEl.classList.remove('is-hidden');
        this.hudCarryEl.textContent =
          collectedTrash < 6
            ? `♻️ SAMPAH TERKUMPUL: ${collectedTrash}/6`
            : sortedTrash < 6
              ? `♻️ SAMPAH TERPILAH: ${sortedTrash}/6 (KE TEMPAT PEMILAHAN)`
              : '♻️ 6/6 TERPILAH • SELESAIKAN KEPUTUSAN';
      } else {
        this.hudCarryEl.classList.add('is-hidden');
        this.hudCarryEl.textContent = '';
      }
    }

    this.btnHudTradingEl?.classList.toggle('is-hidden', !tradingUnlocked);
    this.btnHudDistributionEl?.classList.toggle('is-hidden', !distUnlocked);
    this.btnHudCleanupEl?.classList.toggle('is-hidden', !cleanupUnlocked);
    this.btnHudResultEl?.classList.toggle('is-hidden', !resultUnlocked);

    if (this.hudLocBadgesEl) {
      // Sembunyikan chip 4 lokasi belanja jika sudah masuk fase aktif Paket 3/4 agar HUD tetap ringkas
      const hideLocChips =
        state.trading.missionStatus === 'ACTIVE' ||
        state.trading.missionStatus === 'COMPLETED' ||
        state.distribution.missionStatus === 'ACTIVE' ||
        state.distribution.missionStatus === 'COMPLETED' ||
        state.cleanup.missionStatus === 'ACTIVE' ||
        state.cleanup.missionStatus === 'COMPLETED';
      this.hudLocBadgesEl.classList.toggle('is-hidden', hideLocChips);
      if (!hideLocChips) {
        const shortLabels: Record<PasarLocationId, string> = {
          'sayur-buah': 'Sayur',
          'ikan-hasil-bumi': 'Ikan',
          'warung-makan': 'Warung',
          'grosir-distribusi': 'Grosir'
        };
        this.hudLocBadgesEl.replaceChildren();
        PASAR_LOCATIONS.forEach((loc) => {
          const done = state.completedLocations[loc.id];
          const chip = el(
            'span',
            `mq05d-hud-loc-chip ${done ? 'is-done' : ''}`,
            `${done ? '✓' : '○'} ${shortLabels[loc.id]}`
          );
          chip.title = `${loc.name}: ${loc.requirementSummary}`;
          this.hudLocBadgesEl?.append(chip);
        });
      }
    }
  }

  public openMerchantShop(locationId: PasarLocationId): void {
    if (!this.isInPasarWorld) return;
    const switchedLocation = this.activeShopLocationId !== locationId;
    this.activeShopLocationId = locationId;
    this.economy.openLocationCart(locationId);
    this.activeTab = 'shop';
    this.resetConfirmStep();
    if (switchedLocation) {
      this.resetComparisonUi();
    }
    this.openOverlay();
  }

  public openTab(tab: PasarModalTab): void {
    if (!this.isInPasarWorld) return;
    if (tab === 'shop' && !this.activeShopLocationId) {
      this.activeTab = 'mission';
    } else {
      this.activeTab = tab;
    }
    this.resetConfirmStep();
    this.openOverlay();
  }

  public openTradingPanel(subView: TradingSubView = 'stock', buyerId?: TradingBuyerId): void {
    if (!this.isInPasarWorld) return;
    this.tradingSubView = subView;
    this.focusedBuyerId = buyerId ?? null;
    this.activeTab = 'trading';
    this.resetConfirmStep();
    this.openOverlay();
  }

  public openDistributionPanel(): void {
    if (!this.isInPasarWorld) return;
    this.activeTab = 'distribution';
    this.resetConfirmStep();
    this.openOverlay();
  }

  public openCleanupPanel(): void {
    if (!this.isInPasarWorld) return;
    this.activeTab = 'cleanup';
    this.resetConfirmStep();
    this.openOverlay();
  }

  public openResultPanel(): void {
    if (!this.isInPasarWorld) return;
    this.activeTab = 'result';
    this.reflectionDraftLoaded = false;
    this.resetConfirmStep();
    this.openOverlay();
  }

  private openOverlay(): void {
    this._isOpen = true;
    this.callbacks.onPlayChime();
    this.callbacks.onOpen();
    this.renderModal(this.economy.getState());
    this.overlayEl?.classList.remove('hidden');
    if (this.cardEl) {
      this.cardEl.scrollTop = 0;
    }
  }

  public close(): void {
    if (!this._isOpen) return;
    this._isOpen = false;
    this.resetConfirmStep();
    this.overlayEl?.classList.add('hidden');
    this.callbacks.onClose();
  }

  private resetConfirmStep(): void {
    this.isInConfirmStep = false;
    this.activeNumeracy = null;
    this.numeracyAnsweredCorrectly = false;
    this.numeracyAttempts = 0;
    this.numeracyFeedback = null;
    this.numeracyInputs = { total: '', remaining: '', priceDiff: '' };
    this.activeNumeracyField = 'total';
    this.isSubmittingCheckout = false;
  }

  private resetComparisonUi(): void {
    this.isComparisonOpen = false;
    this.compCheaperChoice = null;
    this.compDiffInput = '';
    this.compQualityChoice = null;
    this.compFeedback = null;
  }

  private appendNumeracyDigits(digits: string): void {
    const cur = this.numeracyInputs[this.activeNumeracyField] ?? '';
    if (cur.length + digits.length > 7) return;
    const next = (cur + digits).replace(/^0+(\d)/, '$1');
    this.numeracyInputs[this.activeNumeracyField] = next;
    this.renderModal(this.economy.getState());
  }

  private backspaceNumeracyDigit(): void {
    const cur = this.numeracyInputs[this.activeNumeracyField] ?? '';
    this.numeracyInputs[this.activeNumeracyField] = cur.slice(0, -1);
    this.renderModal(this.economy.getState());
  }

  private clearNumeracyField(): void {
    this.numeracyInputs[this.activeNumeracyField] = '';
    this.renderModal(this.economy.getState());
  }

  private renderModal(state: PasarEconomyState): void {
    if (this.modalWalletEl) {
      this.modalWalletEl.textContent = formatRupiah(state.balance);
    }
    if (this.modalProgressEl) {
      if (this.activeTab === 'trading') {
        this.modalProgressEl.textContent = `${this.economy.getServedBuyerCount()}/4 Pembeli`;
      } else if (this.activeTab === 'distribution') {
        this.modalProgressEl.textContent = `${this.economy.getDeliveredPackageCount()}/4 Paket`;
      } else if (this.activeTab === 'cleanup') {
        this.modalProgressEl.textContent = `Kumpul ${this.economy.getCollectedTrashCount()}/6 • Pilah ${this.economy.getSortedTrashCount()}/6`;
      } else if (this.activeTab === 'result') {
        const sum = this.economy.getPasarFinalSummary(this.callbacks.getPlayerName?.() ?? '');
        this.modalProgressEl.textContent = `Skor ${sum.score.totalScore}/100 • ${sum.earnedBadgeCount}/5 Badge`;
      } else {
        const done = this.economy.getCompletedLocationCount();
        this.modalProgressEl.textContent = `${done}/4 Lokasi`;
      }
    }

    if (this.modalTitleEl) {
      if (this.activeTab === 'shop' && this.activeShopLocationId) {
        const loc = getLocationSpec(this.activeShopLocationId);
        this.modalTitleEl.textContent = loc
          ? `🛒 ${loc.name.toUpperCase()}`
          : '🛒 KIOS PASAR MURAKATA';
      } else if (this.activeTab === 'mission') {
        this.modalTitleEl.textContent = '🎯 MISI BELANJA CERDAS • Rp200.000';
      } else if (this.activeTab === 'inventory') {
        this.modalTitleEl.textContent = '🎒 INVENTARIS PASAR MURAKATA';
      } else if (this.activeTab === 'trading') {
        this.modalTitleEl.textContent = '🏪 KIOS PEDAGANG CILIK • PASAR MURAKATA';
      } else if (this.activeTab === 'distribution') {
        this.modalTitleEl.textContent = '🚚 MISI DISTRIBUSI • PASAR MURAKATA';
      } else if (this.activeTab === 'cleanup') {
        this.modalTitleEl.textContent = '♻️ MISI PASAR BERSIH & TERTIB';
      } else if (this.activeTab === 'result') {
        this.modalTitleEl.textContent = '🏆 HASIL AKHIR & EVALUASI • PASAR MURAKATA';
      } else {
        this.modalTitleEl.textContent = '🧾 RIWAYAT TRANSAKSI PASAR';
      }
    }

    const tradingUnlocked = state.trading.missionStatus !== 'LOCKED';
    const distUnlocked = state.distribution.missionStatus !== 'LOCKED';
    const cleanupUnlocked = state.cleanup.missionStatus !== 'LOCKED';
    const resultUnlocked = state.cleanup.missionStatus === 'COMPLETED';

    if (this.tabShopBtnEl) {
      this.tabShopBtnEl.classList.toggle('is-hidden', !this.activeShopLocationId);
      this.tabShopBtnEl.classList.toggle('is-active', this.activeTab === 'shop');
    }
    this.tabMissionBtnEl?.classList.toggle('is-active', this.activeTab === 'mission');
    this.tabInventoryBtnEl?.classList.toggle('is-active', this.activeTab === 'inventory');
    this.tabHistoryBtnEl?.classList.toggle('is-active', this.activeTab === 'history');
    if (this.tabTradingBtnEl) {
      this.tabTradingBtnEl.classList.toggle('is-hidden', !tradingUnlocked);
      this.tabTradingBtnEl.classList.toggle('is-active', this.activeTab === 'trading');
    }
    if (this.tabDistributionBtnEl) {
      this.tabDistributionBtnEl.classList.toggle('is-hidden', !distUnlocked);
      this.tabDistributionBtnEl.classList.toggle('is-active', this.activeTab === 'distribution');
    }
    if (this.tabCleanupBtnEl) {
      this.tabCleanupBtnEl.classList.toggle('is-hidden', !cleanupUnlocked);
      this.tabCleanupBtnEl.classList.toggle('is-active', this.activeTab === 'cleanup');
    }
    if (this.tabResultBtnEl) {
      this.tabResultBtnEl.classList.toggle('is-hidden', !resultUnlocked);
      this.tabResultBtnEl.classList.toggle('is-active', this.activeTab === 'result');
    }

    if (!this.contentBodyEl) return;
    this.contentBodyEl.replaceChildren();

    const p3Ctx: Paket3UiContext = {
      economy: this.economy,
      tradingSubView: this.tradingSubView,
      focusedBuyerId: this.focusedBuyerId,
      moveQtyByItem: this.moveQtyByItem,
      buyerSelectedItem: this.buyerSelectedItem,
      buyerSelectedQty: this.buyerSelectedQty,
      buyerFeedback: this.buyerFeedback,
      tradingReflectionFeedback: this.tradingReflectionFeedback,
      distributionReflectionFeedback: this.distributionReflectionFeedback,
      setTradingSubView: (view) => {
        this.tradingSubView = view;
      },
      setFocusedBuyerId: (id) => {
        this.focusedBuyerId = id;
      },
      setTradingReflectionFeedback: (fb) => {
        this.tradingReflectionFeedback = fb;
      },
      setDistributionReflectionFeedback: (fb) => {
        this.distributionReflectionFeedback = fb;
      },
      onPlayChime: () => this.callbacks.onPlayChime(),
      onShowToast: (msg) => this.callbacks.onShowToast(msg),
      onRerender: () => this.renderModal(this.economy.getState())
    };

    const p4Ctx: Paket4UiContext = {
      economy: this.economy,
      getPlayerName: () => this.callbacks.getPlayerName?.() ?? 'Penjelajah Murakata',
      selectedTrashId: this.selectedTrashId,
      sortingFeedback: this.sortingFeedback,
      cleanupChallengeFeedback: this.cleanupChallengeFeedback,
      economyQuestionFeedback: this.economyQuestionFeedback,
      reflectionDraft: this.reflectionDraft,
      reflectionDraftLoaded: this.reflectionDraftLoaded,
      reflectionSavedBanner: this.reflectionSavedBanner,
      setSelectedTrashId: (id) => {
        this.selectedTrashId = id;
      },
      setSortingFeedback: (fb) => {
        this.sortingFeedback = fb;
      },
      setCleanupChallengeFeedback: (fb) => {
        this.cleanupChallengeFeedback = fb;
      },
      setEconomyQuestionFeedback: (qId, fb) => {
        this.economyQuestionFeedback[qId] = fb;
      },
      setReflectionDraftValue: (index, value) => {
        this.reflectionDraft[index] = value;
      },
      syncReflectionDraftFromState: (values) => {
        this.reflectionDraft = [values[0], values[1], values[2]];
        this.reflectionDraftLoaded = true;
      },
      setReflectionSavedBanner: (msg) => {
        this.reflectionSavedBanner = msg;
      },
      onSwitchToResultTab: () => {
        this.activeTab = 'result';
        this.reflectionDraftLoaded = false;
        this.renderModal(this.economy.getState());
        if (this.cardEl) this.cardEl.scrollTop = 0;
      },
      onPlayChime: () => this.callbacks.onPlayChime(),
      onShowToast: (msg) => this.callbacks.onShowToast(msg),
      onCelebrateClean: () => this.callbacks.onCelebratePurchase(true),
      onRerender: () => this.renderModal(this.economy.getState())
    };

    if (this.activeTab === 'shop' && this.activeShopLocationId) {
      this.renderShopTab(this.contentBodyEl, state, this.activeShopLocationId);
    } else if (this.activeTab === 'mission') {
      this.renderMissionTab(this.contentBodyEl, state);
    } else if (this.activeTab === 'inventory') {
      this.renderInventoryTab(this.contentBodyEl, state);
    } else if (this.activeTab === 'trading') {
      renderTradingTabView(this.contentBodyEl, state, p3Ctx);
    } else if (this.activeTab === 'distribution') {
      renderDistributionTabView(this.contentBodyEl, state, p3Ctx);
    } else if (this.activeTab === 'cleanup') {
      renderCleanupTabView(this.contentBodyEl, state, p4Ctx);
    } else if (this.activeTab === 'result') {
      renderPasarResultTabView(this.contentBodyEl, state, p4Ctx);
    } else {
      this.renderHistoryTab(this.contentBodyEl, state);
    }
  }

  private renderShopTab(
    container: HTMLElement,
    state: PasarEconomyState,
    locationId: PasarLocationId
  ): void {
    const loc = getLocationSpec(locationId);
    if (!loc) return;

    const isDone = state.completedLocations[locationId];
    const items = getCatalogItemsForLocation(locationId);
    const summary = this.economy.getCartSummary(locationId);
    const compProgress = state.comparisons[locationId];

    // Banner lokasi, misi NPC, & rentang anggaran (bukan daftar barang pasti!)
    const banner = el('div', 'mq05d-loc-banner');
    const bannerLeft = el('div', 'mq05d-loc-banner-left');
    bannerLeft.append(
      el('div', 'mq05d-loc-zone', `${loc.zoneLabel} • ${loc.merchantName}`),
      el('div', 'mq05d-loc-prompt', `“${loc.npcMissionPrompt}”`),
      el(
        'div',
        'mq05d-loc-budget',
        `Pedoman Anggaran Lokasi: ${formatRupiah(loc.minBudget)} – ${formatRupiah(loc.maxBudget)} • Pilih barang & jumlah sendiri`
      )
    );
    const bannerRight = el('div', 'mq05d-loc-banner-right');
    const statusChip = el(
      'span',
      `mq05d-status-chip ${isDone ? 'is-done' : 'is-pending'}`,
      isDone ? `✓ LUNAS (${formatRupiah(state.locationSpent[locationId])})` : 'BELUM SELESAI'
    );
    bannerRight.append(statusChip);

    if (!this.isInConfirmStep) {
      const btnCompare = el(
        'button',
        `mq05d-mini-btn ${compProgress?.solved ? 'is-solved' : 'is-accent'}`,
        compProgress?.solved
          ? '⚖️ PERBANDINGAN SELESAI ✓'
          : this.isComparisonOpen
            ? '⚖️ TUTUP PERBANDINGAN'
            : '⚖️ BANDINGKAN HARGA'
      );
      btnCompare.type = 'button';
      btnCompare.addEventListener('click', (e) => {
        e.stopPropagation();
        this.isComparisonOpen = !this.isComparisonOpen;
        this.renderModal(this.economy.getState());
      });
      bannerRight.append(btnCompare);
    }

    banner.append(bannerLeft, bannerRight);
    container.append(banner);

    // Jika misi belum dimulai dari Penjaga Pasar
    if (state.missionStatus === 'NOT_STARTED') {
      const notice = el('div', 'mq05d-alert is-warn');
      notice.append(
        el('strong', undefined, 'Misi Belanja Cerdas Belum Aktif'),
        el(
          'p',
          undefined,
          'Temui NPC Penjaga Pasar di Zona 1 (Gerbang Pasar) untuk memulai Misi Belanja Cerdas Rp200.000 terlebih dahulu. Kamu tetap bisa melihat-lihat katalog dan membandingkan harga.'
        )
      );
      container.append(notice);
    }

    // Panel Tantangan Perbandingan Harga (Section F)
    if (this.isComparisonOpen && !this.isInConfirmStep) {
      this.renderPriceComparisonBox(container, state, locationId);
    }

    // Tahap Konfirmasi Pembayaran & Tantangan Numerasi Input Mandiri (Section I)
    if (this.isInConfirmStep && this.activeNumeracy && !isDone) {
      this.renderConfirmAndNumeracyView(container, state, loc.id, this.activeNumeracy);
      return;
    }

    // Layout 2 kolom (Katalog Pilihan | Keranjang & Validasi Kebutuhan)
    const grid = el('div', 'mq05d-shop-grid');

    // KOLOM 1: KATALOG BARANG (Pemain memilih sendiri — TANPA tombol Tambah Semua!)
    const catalogCard = el('div', 'mq05d-panel-box');
    const catalogHead = el('div', 'mq05d-panel-head');
    catalogHead.append(
      el('h3', 'mq05d-panel-title', `KATALOG KIOS (${items.length} PILIHAN PRODUK)`),
      el('span', 'mq05d-panel-subtag', 'Pilih & atur jumlah sendiri')
    );
    catalogCard.append(catalogHead);

    const listEl = el('div', 'mq05d-catalog-list');
    items.forEach((item) => {
      const cartQty = this.economy.getCartQty(item.id);
      const row = el('div', `mq05d-catalog-row ${cartQty > 0 ? 'is-selected' : ''}`);

      const info = el('div', 'mq05d-item-info');
      const titleRow = el('div', 'mq05d-item-title-row');
      titleRow.append(el('span', 'mq05d-item-name', `${item.name} (${item.unit})`));
      if (item.qualityTag) {
        titleRow.append(el('span', 'mq05d-quality-tag', item.qualityTag));
      }
      const metaLine = el(
        'div',
        'mq05d-item-meta',
        item.weightGrams
          ? `${item.category} • Berat ${formatWeight(item.weightGrams)}`
          : item.category
      );
      const descLine = el('div', 'mq05d-item-desc', item.description);
      const priceLine = el('div', 'mq05d-item-price', `${formatRupiah(item.price)} / ${item.unit}`);
      info.append(titleRow, metaLine, descLine, priceLine);

      const controls = el('div', 'mq05d-item-controls');
      if (isDone) {
        const ownedQty = state.inventory[item.id] ?? 0;
        controls.append(
          el(
            'span',
            `mq05d-owned-tag ${ownedQty > 0 ? '' : 'is-muted'}`,
            ownedQty > 0 ? `✓ DIBELI ×${ownedQty}` : 'TIDAK DIPILIH'
          )
        );
      } else {
        const canEdit = state.missionStatus === 'ACTIVE';
        const btnMinus = el('button', 'mq05d-qty-btn', '−');
        btnMinus.type = 'button';
        btnMinus.disabled = !canEdit || cartQty <= 0;
        btnMinus.addEventListener('click', (e) => {
          e.stopPropagation();
          this.economy.removeItemFromCart(item.id);
          this.renderModal(this.economy.getState());
        });

        const qtyBadge = el('span', 'mq05d-qty-val', String(cartQty));

        const btnPlus = el('button', 'mq05d-qty-btn is-add', '+');
        btnPlus.type = 'button';
        btnPlus.disabled =
          !canEdit ||
          cartQty >= item.maxQtyPerOrder ||
          summary.totalPrice + item.price > state.balance;
        btnPlus.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = this.economy.addItemToCart(item.id);
          if (!res.ok && res.reason) {
            this.callbacks.onShowToast(res.reason);
          } else {
            this.callbacks.onPlayChime();
          }
          this.renderModal(this.economy.getState());
        });

        controls.append(btnMinus, qtyBadge, btnPlus);
      }

      row.append(info, controls);
      listEl.append(row);
    });
    catalogCard.append(listEl);

    // KOLOM 2: KERANJANG, VALIDASI KEBUTUHAN, & ANGGARAN
    const cartCard = el('div', 'mq05d-panel-box mq05d-cart-box');
    const cartHead = el('div', 'mq05d-panel-head');
    cartHead.append(el('h3', 'mq05d-panel-title', 'KERANJANG & SYARAT LOKASI'));
    if (!summary.isEmpty && !isDone) {
      const btnClear = el('button', 'mq05d-mini-btn', 'KOSONGKAN');
      btnClear.type = 'button';
      btnClear.addEventListener('click', (e) => {
        e.stopPropagation();
        this.economy.clearCart();
        this.renderModal(this.economy.getState());
      });
      cartHead.append(btnClear);
    }
    cartCard.append(cartHead);

    // Checklist Kebutuhan Lokasi secara langsung (TANPA menyebut nama produk wajib!)
    if (!isDone) {
      const reqBox = el('div', 'mq05d-req-checklist');
      summary.validation.requirementChecks.forEach((chk) => {
        const row = el('div', `mq05d-req-row ${chk.met ? 'is-met' : 'is-unmet'}`);
        row.append(
          el('span', 'mq05d-req-label', `${chk.met ? '☑' : '☐'} ${chk.label}`),
          el('strong', 'mq05d-req-detail', chk.detail)
        );
        reqBox.append(row);
      });
      cartCard.append(reqBox);
    }

    if (isDone) {
      const doneNotice = el('div', 'mq05d-alert is-success');
      doneNotice.append(
        el('strong', undefined, `Belanja di ${loc.name} Sudah Lunas`),
        el(
          'p',
          undefined,
          `Total belanja tercatat: ${formatRupiah(state.locationSpent[locationId])}. Saldo dompetmu saat ini ${formatRupiah(state.balance)}. Kamu masih dapat meninjau katalog dan perbandingan harga di kios ini.`
        )
      );
      cartCard.append(doneNotice);
    } else {
      if (summary.isEmpty) {
        const emptyBox = el('div', 'mq05d-cart-empty');
        emptyBox.append(
          el('strong', undefined, 'Keranjang belanja masih kosong.'),
          el(
            'p',
            undefined,
            'Pilih sendiri produk dan atur jumlahnya di katalog sebelah kiri hingga memenuhi seluruh persyaratan kebutuhan dan rentang anggaran.'
          )
        );
        cartCard.append(emptyBox);
      } else {
        const linesWrap = el('div', 'mq05d-cart-lines');
        summary.lines.forEach((line) => {
          const lineEl = el('div', 'mq05d-cart-line');
          const left = el('div', 'mq05d-cart-line-left');
          left.append(
            el('div', 'mq05d-cart-line-name', `${line.item.name} (${line.item.unit})`),
            el(
              'div',
              'mq05d-cart-line-calc',
              `${formatRupiah(line.item.price)} × ${line.qty}`
            )
          );
          const right = el('div', 'mq05d-cart-line-sub', formatRupiah(line.subtotal));
          lineEl.append(left, right);
          linesWrap.append(lineEl);
        });
        cartCard.append(linesWrap);
      }

      // Ringkasan saldo aktual
      const totalsBox = el('div', 'mq05d-totals-box');
      totalsBox.append(
        this.makeTotalRow('TOTAL BELANJA LOKASI', formatRupiah(summary.totalPrice), 'is-total'),
        this.makeTotalRow(
          'SALDO DOMPET SAAT INI',
          formatRupiah(summary.currentBalance),
          'is-balance'
        ),
        this.makeTotalRow(
          'ESTIMASI SISA ANGGARAN',
          formatRupiah(summary.remainingAfterPayment),
          summary.hasSufficientBalance && summary.validation.meetsFutureBudgetFeasibility
            ? 'is-remain'
            : 'is-deficit'
        )
      );
      cartCard.append(totalsBox);

      // Pesan Validasi Kebutuhan & Peringatan Anggaran (Section G & H)
      if (!summary.isEmpty && !summary.validation.isValid && summary.validation.reasons.length > 0) {
        const warnList = el('div', 'mq05d-validation-list');
        summary.validation.reasons.forEach((msg) => {
          const isBudgetDanger = msg.includes('melebihi') || msg.includes('tidak akan cukup');
          warnList.append(
            el(
              'div',
              `mq05d-missing-hint ${isBudgetDanger ? 'is-danger' : ''}`,
              `⚠ ${msg}`
            )
          );
        });
        cartCard.append(warnList);
      }

      const btnProceed = el('button', 'mq04a-btn mq04a-btn-accept mq05d-pay-btn');
      btnProceed.type = 'button';
      btnProceed.textContent = summary.isEmpty
        ? 'PILIH BARANG TERLEBIH DAHULU'
        : summary.canProceedToNumeracy
          ? 'LANJUT KE TANTANGAN HITUNG ▶'
          : 'PENUHI PERSYARATAN DAHULU';
      btnProceed.disabled = !summary.canProceedToNumeracy;

      btnProceed.addEventListener('click', (e) => {
        e.stopPropagation();
        if (btnProceed.disabled) return;
        const challenge = this.economy.buildNumeracyChallenge(locationId);
        if (!challenge) {
          this.callbacks.onShowToast(
            summary.validation.reasons[0] ?? 'Penuhi seluruh persyaratan lokasi terlebih dahulu.'
          );
          return;
        }
        this.callbacks.onPlayChime();
        this.isInConfirmStep = true;
        this.isComparisonOpen = false;
        this.activeNumeracy = challenge;
        this.numeracyAnsweredCorrectly = false;
        this.numeracyAttempts = 0;
        this.numeracyFeedback = null;
        this.numeracyInputs = { total: '', remaining: '', priceDiff: '' };
        this.activeNumeracyField = 'total';
        this.renderModal(this.economy.getState());
        if (this.cardEl) this.cardEl.scrollTop = 0;
      });
      cartCard.append(btnProceed);
    }

    grid.append(catalogCard, cartCard);
    container.append(grid);
  }

  private renderPriceComparisonBox(
    container: HTMLElement,
    state: PasarEconomyState,
    locationId: PasarLocationId
  ): void {
    const loc = getLocationSpec(locationId);
    if (!loc) return;
    const spec = loc.comparison;
    const itemA = getCatalogItemById(spec.itemAId);
    const itemB = getCatalogItemById(spec.itemBId);
    if (!itemA || !itemB) return;

    const progress = state.comparisons[locationId];
    const box = el('div', 'mq05d-panel-box mq05d-compare-box');
    const head = el('div', 'mq05d-panel-head');
    head.append(
      el('h3', 'mq05d-panel-title', `⚖️ TANTANGAN PERBANDINGAN HARGA — ${spec.title.toUpperCase()}`),
      el(
        'span',
        `mq05d-status-chip ${progress?.solved ? 'is-done' : 'is-pending'}`,
        progress?.solved ? '✓ SUDAH DIANALISIS' : 'OPSIONAL & DINILAI'
      )
    );
    box.append(head);
    box.append(el('p', 'mq05d-compare-context', spec.comparisonContext));

    // Kartu Produk A vs Produk B
    const pairGrid = el('div', 'mq05d-compare-pair');
    const cardA = el('div', 'mq05d-compare-item');
    cardA.append(
      el('div', 'mq05d-compare-label', 'PILIHAN A'),
      el('strong', undefined, `${itemA.name} (${itemA.unit})`),
      el('div', 'mq05d-compare-price', `${formatRupiah(itemA.price)} (${formatRupiah(spec.priceAOnBasis)} ${spec.unitBasisLabel})`),
      el('p', undefined, itemA.description)
    );
    const cardB = el('div', 'mq05d-compare-item');
    cardB.append(
      el('div', 'mq05d-compare-label', 'PILIHAN B'),
      el('strong', undefined, `${itemB.name} (${itemB.unit})`),
      el('div', 'mq05d-compare-price', `${formatRupiah(itemB.price)} (${formatRupiah(spec.priceBOnBasis)} ${spec.unitBasisLabel})`),
      el('p', undefined, itemB.description)
    );
    pairGrid.append(cardA, cardB);
    box.append(pairGrid);

    if (progress?.solved) {
      const solvedBox = el('div', 'mq04b-feedback visible correct');
      solvedBox.append(
        el('div', 'mq04b-feedback-title', '✓ Analisis Perbandingan Harga Selesai'),
        el('div', undefined, spec.educationalFeedback)
      );
      box.append(solvedBox);
      container.append(box);
      return;
    }

    // Pertanyaan 1: Mana lebih ekonomis?
    const q1 = el('div', 'mq05d-compare-q');
    q1.append(el('div', 'mq05d-compare-q-title', `1. Pilihan mana yang lebih ekonomis ${spec.unitBasisLabel}?`));
    const q1Btns = el('div', 'mq05d-compare-btn-row');
    (
      [
        { key: 'A' as const, label: `A. ${itemA.name}` },
        { key: 'B' as const, label: `B. ${itemB.name}` }
      ] as const
    ).forEach((opt) => {
      const btn = el(
        'button',
        `mq05d-choice-btn ${this.compCheaperChoice === opt.key ? 'is-active' : ''}`,
        opt.label
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.compCheaperChoice = opt.key;
        this.renderModal(this.economy.getState());
      });
      q1Btns.append(btn);
    });
    q1.append(q1Btns);
    box.append(q1);

    // Pertanyaan 2: Berapa selisih harganya? (Pilihan angka cepat + input ramah sentuh)
    const q2 = el('div', 'mq05d-compare-q');
    q2.append(
      el(
        'div',
        'mq05d-compare-q-title',
        `2. Berapa selisih harga ${spec.unitBasisLabel} antara Pilihan A dan Pilihan B?`
      )
    );
    const diffRow = el('div', 'mq05d-compare-diff-row');
    const diffInput = el('input', 'mq05d-diff-input') as HTMLInputElement;
    diffInput.type = 'text';
    diffInput.inputMode = 'numeric';
    diffInput.placeholder = 'Masukkan angka selisih (mis. 2000)';
    diffInput.value = this.compDiffInput;
    diffInput.addEventListener('input', (e) => {
      e.stopPropagation();
      const target = e.target as HTMLInputElement;
      this.compDiffInput = target.value.replace(/[^\d]/g, '').slice(0, 6);
      target.value = this.compDiffInput;
    });
    diffRow.append(diffInput);

    // Tombol cepat ramah layar sentuh PID untuk selisih
    const quickVals = [1000, 2000, 3000, 4000, 5000];
    const quickWrap = el('div', 'mq05d-quick-diffs');
    quickVals.forEach((val) => {
      const qBtn = el(
        'button',
        `mq05d-mini-btn ${this.compDiffInput === String(val) ? 'is-accent' : ''}`,
        formatRupiah(val)
      );
      qBtn.type = 'button';
      qBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.compDiffInput = String(val);
        this.renderModal(this.economy.getState());
      });
      quickWrap.append(qBtn);
    });
    q2.append(diffRow, quickWrap);
    box.append(q2);

    // Pertanyaan 3: Pertimbangan kualitas & kebutuhan
    const q3 = el('div', 'mq05d-compare-q');
    q3.append(el('div', 'mq05d-compare-q-title', `3. ${spec.qualityQuestion}`));
    const q3Opts = el('div', 'mq05d-compare-quality-list');
    spec.qualityOptions.forEach((optText, idx) => {
      const btn = el(
        'button',
        `mq05d-choice-btn is-full ${this.compQualityChoice === idx ? 'is-active' : ''}`,
        optText
      );
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.compQualityChoice = idx;
        this.renderModal(this.economy.getState());
      });
      q3Opts.append(btn);
    });
    q3.append(q3Opts);
    box.append(q3);

    if (this.compFeedback) {
      const fb = el('div', `mq04b-feedback visible ${this.compFeedback.kind}`);
      fb.append(
        el('div', 'mq04b-feedback-title', this.compFeedback.title),
        el('div', undefined, this.compFeedback.body)
      );
      box.append(fb);
    }

    const submitBtn = el('button', 'mq04a-btn mq04a-btn-accept', '✓ PERIKSA PERBANDINGAN HARGA');
    submitBtn.type = 'button';
    submitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.compCheaperChoice || this.compQualityChoice === null || !this.compDiffInput) {
        this.callbacks.onShowToast('Lengkapi ketiga jawaban perbandingan harga terlebih dahulu.');
        return;
      }
      const res = this.economy.submitPriceComparison(
        locationId,
        this.compCheaperChoice,
        parseDigits(this.compDiffInput),
        this.compQualityChoice
      );
      this.compFeedback = {
        kind: res.ok ? 'correct' : 'wrong',
        title: res.feedbackTitle,
        body: res.feedbackBody
      };
      if (res.ok) {
        this.callbacks.onPlayChime();
      }
      this.renderModal(this.economy.getState());
    });
    box.append(submitBtn);

    container.append(box);
  }

  /**
   * Section I: Tantangan Numerasi Input Mandiri dengan PID Touchscreen Keypad.
   * Tidak langsung menampilkan jawaban sebelum pemain mencoba!
   */
  private renderConfirmAndNumeracyView(
    container: HTMLElement,
    state: PasarEconomyState,
    locationId: PasarLocationId,
    challenge: PasarNumeracyChallenge
  ): void {
    const summary = this.economy.getCartSummary(locationId);
    const wrap = el('div', 'mq05d-confirm-wrap');

    // Panel 1: Rincian Barang Pilihan Pemain (TANPA membocorkan total sebelum pemain menghitung!)
    const recapCard = el('div', 'mq05d-panel-box');
    recapCard.append(
      el(
        'h3',
        'mq05d-panel-title',
        `🧾 RINCIAN BELANJA • TAHAP ${challenge.stageNumber}/4 (${challenge.locationName.toUpperCase()})`
      )
    );

    const linesWrap = el('div', 'mq05d-cart-lines');
    challenge.lines.forEach((line) => {
      const row = el('div', 'mq05d-cart-line');
      row.append(
        el(
          'div',
          'mq05d-cart-line-name',
          `${line.name} (${line.unit}) — ${formatRupiah(line.price)} × ${line.qty}`
        ),
        el(
          'div',
          'mq05d-cart-line-sub',
          this.numeracyAnsweredCorrectly
            ? formatRupiah(line.price * line.qty)
            : 'Hitung sendiri'
        )
      );
      linesWrap.append(row);
    });
    recapCard.append(linesWrap);

    const totalsBox = el('div', 'mq05d-totals-box');
    totalsBox.append(
      this.makeTotalRow('SALDO DOMPET SAAT INI', formatRupiah(challenge.balanceBefore), 'is-balance'),
      this.makeTotalRow(
        'TOTAL BELANJA LOKASI INI',
        this.numeracyAnsweredCorrectly
          ? formatRupiah(challenge.expectedTotalPrice)
          : 'Masukkan hasil hitungmu di bawah',
        'is-total'
      ),
      this.makeTotalRow(
        'SISA ANGGARAN SETELAH BAYAR',
        this.numeracyAnsweredCorrectly
          ? formatRupiah(challenge.expectedRemaining)
          : 'Masukkan hasil hitungmu di bawah',
        'is-remain'
      )
    );
    recapCard.append(totalsBox);
    wrap.append(recapCard);

    // Panel 2: Tantangan Numerasi + PID Touchscreen Keypad
    const quizCard = el('div', 'mq05d-panel-box mq05d-quiz-box');
    quizCard.append(
      el(
        'h3',
        'mq05d-panel-title',
        `🧮 TANTANGAN NUMERASI MANDIRI • TAHAP ${challenge.stageNumber}/4`
      ),
      el(
        'p',
        'mq05d-quiz-question',
        'Ketuk kotak jawaban di bawah lalu gunakan papan angka layar sentuh (PID) untuk memasukkan hasil perhitunganmu.'
      )
    );

    const fieldsGrid = el('div', 'mq05d-num-fields');

    const makeInputField = (
      key: NumeracyFieldKey,
      label: string,
      helper: string
    ): HTMLElement => {
      const isActive = this.activeNumeracyField === key && !this.numeracyAnsweredCorrectly;
      const box = el(
        'button',
        `mq05d-num-field ${isActive ? 'is-active' : ''} ${this.numeracyAnsweredCorrectly ? 'is-correct' : ''}`
      );
      box.type = 'button';
      box.disabled = this.numeracyAnsweredCorrectly;
      box.append(
        el('span', 'mq05d-num-field-label', label),
        el('span', 'mq05d-num-field-helper', helper),
        el('strong', 'mq05d-num-field-val', formatInputPreview(this.numeracyInputs[key]))
      );
      box.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.numeracyAnsweredCorrectly) return;
        this.activeNumeracyField = key;
        this.renderModal(this.economy.getState());
      });
      return box;
    };

    fieldsGrid.append(
      makeInputField(
        'total',
        '1. Total Belanja Lokasi Ini',
        'Jumlahkan (harga × jumlah) seluruh barang di atas'
      ),
      makeInputField(
        'remaining',
        '2. Sisa Saldo Setelah Pembayaran',
        `${formatRupiah(challenge.balanceBefore)} dikurangi total belanjamu`
      )
    );

    if (challenge.includePriceDiff && challenge.priceDiffQuestion) {
      fieldsGrid.append(
        makeInputField('priceDiff', '3. Selisih Harga Perbandingan', challenge.priceDiffQuestion)
      );
    }

    quizCard.append(fieldsGrid);

    // PID Touchscreen Numeric Keypad (tombol besar >= 52px, anti salah pencet)
    if (!this.numeracyAnsweredCorrectly) {
      const keypad = el('div', 'mq05d-pid-keypad');
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'];
      keys.forEach((k) => {
        const keyBtn = el(
          'button',
          `mq05d-key-btn ${k === '⌫' ? 'is-del' : k === '000' ? 'is-triple' : ''}`,
          k
        );
        keyBtn.type = 'button';
        keyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (k === '⌫') {
            this.backspaceNumeracyDigit();
          } else {
            this.appendNumeracyDigits(k);
          }
        });
        keypad.append(keyBtn);
      });

      const keypadTools = el('div', 'mq05d-keypad-tools');
      const btnClearField = el('button', 'mq05d-mini-btn', 'C BERSIHKAN KOTAK AKTIF');
      btnClearField.type = 'button';
      btnClearField.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearNumeracyField();
      });

      const btnCheck = el('button', 'mq04a-btn mq04a-btn-accept', '✓ PERIKSA PERHITUNGAN');
      btnCheck.type = 'button';
      btnCheck.addEventListener('click', (e) => {
        e.stopPropagation();
        this.verifyNumeracyInputs(challenge);
      });

      keypadTools.append(btnClearField, btnCheck);
      quizCard.append(keypad, keypadTools);
    }

    if (this.numeracyFeedback) {
      const fb = el('div', `mq04b-feedback visible ${this.numeracyFeedback.kind}`);
      fb.append(
        el('div', 'mq04b-feedback-title', this.numeracyFeedback.title),
        el('div', undefined, this.numeracyFeedback.body)
      );
      quizCard.append(fb);
    }

    const actionRow = el('div', 'mq05d-confirm-actions');
    const btnBack = el('button', 'mq04a-btn mq04a-btn-close', '⬅ KEMBALI KE KERANJANG');
    btnBack.type = 'button';
    btnBack.disabled = this.isSubmittingCheckout;
    btnBack.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetConfirmStep();
      this.renderModal(this.economy.getState());
    });

    const btnConfirm = el('button', 'mq04a-btn mq04a-btn-accept', '✓ KONFIRMASI BAYAR SEKARANG');
    btnConfirm.type = 'button';
    btnConfirm.disabled =
      !this.numeracyAnsweredCorrectly ||
      this.isSubmittingCheckout ||
      summary.isEmpty ||
      !summary.hasSufficientBalance;

    btnConfirm.addEventListener('click', (e) => {
      e.stopPropagation();
      if (btnConfirm.disabled || this.isSubmittingCheckout) return;

      this.isSubmittingCheckout = true;
      btnConfirm.disabled = true;

      const result = this.economy.confirmLocationPayment(
        locationId,
        this.numeracyAnsweredCorrectly,
        Math.max(1, this.numeracyAttempts)
      );
      if (!result.ok || !result.transaction) {
        this.isSubmittingCheckout = false;
        this.callbacks.onShowToast(result.error ?? 'Transaksi gagal diproses.');
        this.renderModal(this.economy.getState());
        return;
      }

      const tx = result.transaction;
      this.resetConfirmStep();
      this.callbacks.onCelebratePurchase(Boolean(result.missionJustCompleted));
      this.callbacks.onShowToast(
        `✅ Bayar ${formatRupiah(tx.totalPaid)} di ${tx.locationName}! Sisa saldo: ${formatRupiah(tx.balanceAfter)}`
      );

      if (result.missionJustCompleted) {
        this.activeTab = 'mission';
      }
      this.renderModal(this.economy.getState());
      if (this.cardEl) this.cardEl.scrollTop = 0;
    });

    actionRow.append(btnBack, btnConfirm);
    quizCard.append(actionRow);
    wrap.append(quizCard);

    container.append(wrap);
  }

  private verifyNumeracyInputs(challenge: PasarNumeracyChallenge): void {
    const enteredTotal = parseDigits(this.numeracyInputs.total);
    const enteredRemain = parseDigits(this.numeracyInputs.remaining);
    const enteredDiff = challenge.includePriceDiff
      ? parseDigits(this.numeracyInputs.priceDiff)
      : 0;

    if (
      Number.isNaN(enteredTotal) ||
      Number.isNaN(enteredRemain) ||
      (challenge.includePriceDiff && Number.isNaN(enteredDiff))
    ) {
      this.numeracyFeedback = {
        kind: 'wrong',
        title: 'Lengkapi Semua Kotak Perhitungan',
        body: 'Isi semua kotak jawaban angka terlebih dahulu menggunakan papan angka sebelum memeriksa jawaban. Saldo belum berkurang.'
      };
      this.renderModal(this.economy.getState());
      return;
    }

    this.numeracyAttempts += 1;

    const totalOk = enteredTotal === challenge.expectedTotalPrice;
    const remainOk = enteredRemain === challenge.expectedRemaining;
    const diffOk = !challenge.includePriceDiff || enteredDiff === challenge.expectedPriceDiff;

    if (totalOk && remainOk && diffOk) {
      this.numeracyAnsweredCorrectly = true;
      this.numeracyFeedback = {
        kind: 'correct',
        title: 'Perhitunganmu Tepat Sekali!',
        body: `Total belanja ${formatRupiah(challenge.expectedTotalPrice)} dan sisa saldo ${formatRupiah(challenge.balanceBefore)} − ${formatRupiah(challenge.expectedTotalPrice)} = ${formatRupiah(challenge.expectedRemaining)}. Silakan tekan tombol KONFIRMASI BAYAR SEKARANG.`
      };
      this.callbacks.onPlayChime();
    } else {
      const guides: string[] = [];
      if (!totalOk) {
        guides.push(
          '• Total belanja belum tepat: kalikan harga tiap produk dengan jumlahnya lalu jumlahkan semua.'
        );
        this.activeNumeracyField = 'total';
      }
      if (!remainOk) {
        guides.push(
          `• Sisa saldo belum tepat: kurangkan saldo dompet (${formatRupiah(challenge.balanceBefore)}) dengan total belanjamu.`
        );
        if (totalOk) this.activeNumeracyField = 'remaining';
      }
      if (!diffOk) {
        guides.push(
          '• Selisih harga belum tepat: kurangkan harga produk yang lebih tinggi dengan harga yang lebih rendah pada satuan yang sama.'
        );
        if (totalOk && remainOk) this.activeNumeracyField = 'priceDiff';
      }

      this.numeracyFeedback = {
        kind: 'wrong',
        title: `Perhitungan Belum Tepat (Percobaan ke-${this.numeracyAttempts})`,
        body: `${guides.join(' ')} Saldo dompetmu tidak berkurang dan transaksi belum diproses — silakan perbaiki lalu coba lagi!`
      };
    }

    this.renderModal(this.economy.getState());
  }

  private renderMissionTab(container: HTMLElement, state: PasarEconomyState): void {
    // Layar Penyelesaian & Evaluasi 6 Kriteria (Section J)
    if (state.missionStatus === 'COMPLETED') {
      const evalData = state.evaluation;
      const celebration = el('div', 'mq05d-complete-banner');
      celebration.append(
        el('div', 'mq05d-complete-badge', '🏆 MISI BELANJA CERDAS PASAR MURAKATA TUNTAS'),
        el('h2', 'mq05d-complete-title', evalData ? `${evalData.predicate.toUpperCase()}!` : 'SELAMAT! MISI BELANJA CERDAS SELESAI!'),
        el(
          'p',
          'mq05d-complete-desc',
          'Kamu berhasil menentukan sendiri pilihan barang, membandingkan harga, memenuhi kebutuhan seluruh lokasi, dan menghabiskan tepat Rp200.000!'
        )
      );

      const metrics = el('div', 'mq05d-complete-metrics');
      metrics.append(
        this.makeMetricCard('Modal Awal', formatRupiah(state.initialBalance)),
        this.makeMetricCard('Total Belanja', formatRupiah(state.totalSpent)),
        this.makeMetricCard('Sisa Saldo', formatRupiah(state.balance))
      );
      if (evalData) {
        metrics.append(
          this.makeMetricCard('Skor Evaluasi', `${evalData.totalScore} / ${evalData.maxScore}`)
        );
      }
      celebration.append(metrics);
      container.append(celebration);

      if (evalData) {
        const evalCard = el('div', 'mq05d-panel-box mq05d-eval-box');
        evalCard.append(
          el('h3', 'mq05d-panel-title', '📊 RINCIAN EVALUASI MISI BELANJA CERDAS (TERPISAH DARI MERATUS)')
        );
        const evalList = el('div', 'mq05d-eval-list');
        evalData.breakdown.forEach((item) => {
          const row = el('div', `mq05d-eval-row ${item.passed ? 'is-pass' : 'is-warn'}`);
          const left = el('div');
          left.append(
            el('strong', undefined, `${item.passed ? '✓' : '•'} ${item.label}`),
            el('div', 'mq05d-eval-note', item.note)
          );
          const right = el('span', 'mq05d-eval-score', `${item.score}/${item.maxScore}`);
          row.append(left, right);
          evalList.append(row);
        });
        evalCard.append(evalList);
        container.append(evalCard);
      }
    } else if (state.missionStatus === 'NOT_STARTED') {
      const startHint = el('div', 'mq05d-alert is-info');
      startHint.append(
        el('strong', undefined, 'Temui Penjaga Pasar di Zona 1 (Gerbang Pasar)'),
        el(
          'p',
          undefined,
          'Bicaralah dengan Penjaga Pasar untuk memulai Misi Belanja Cerdas dengan anggaran Rp200.000. Tidak ada daftar produk pasti—kamu sendiri yang memilih barang, jumlah, dan mengatur anggaran di 4 lokasi!'
        )
      );
      container.append(startHint);
    } else {
      const activeHint = el('div', 'mq05d-alert is-info');
      activeHint.append(
        el('strong', undefined, 'Tantangan Anggaran Rp200.000 Sedang Aktif'),
        el(
          'p',
          undefined,
          `Kunjungi langsung 4 lokasi pedagang, bandingkan harga & kualitas, pilih produk serta jumlahnya sendiri sesuai persyaratan kebutuhan, dan habiskan tepat Rp200.000 (sisa saat ini: ${formatRupiah(state.balance)}).`
        )
      );
      container.append(activeHint);
    }

    // Ringkasan Anggaran
    const summaryStrip = el('div', 'mq05d-budget-strip');
    summaryStrip.append(
      this.makeMetricCard('Modal Awal', formatRupiah(state.initialBalance)),
      this.makeMetricCard('Total Belanja', formatRupiah(state.totalSpent)),
      this.makeMetricCard('Saldo Saat Ini', formatRupiah(state.balance)),
      this.makeMetricCard('Progres Lokasi', `${this.economy.getCompletedLocationCount()} / 4`)
    );
    container.append(summaryStrip);

    // Status Kebutuhan 4 Lokasi (BUKAN daftar produk otomatis!)
    const locGrid = el('div', 'mq05d-mission-grid');
    PASAR_LOCATIONS.forEach((loc) => {
      const done = state.completedLocations[loc.id];
      const spent = state.locationSpent[loc.id] ?? 0;
      const compSolved = state.comparisons[loc.id]?.solved === true;
      const card = el('div', `mq05d-mission-card ${done ? 'is-done' : ''}`);

      const head = el('div', 'mq05d-mission-card-head');
      const headLeft = el('div');
      headLeft.append(
        el('div', 'mq05d-mission-loc-name', `${loc.order}. ${loc.name}`),
        el('div', 'mq05d-mission-loc-sub', `${loc.zoneLabel} • ${loc.merchantName}`)
      );
      const badge = el(
        'span',
        `mq05d-status-chip ${done ? 'is-done' : 'is-pending'}`,
        done ? `✓ ${formatRupiah(spent)}` : `${formatRupiah(loc.minBudget)}–${formatRupiah(loc.maxBudget)}`
      );
      head.append(headLeft, badge);
      card.append(head);

      card.append(el('div', 'mq05d-mission-quote', `“${loc.npcMissionPrompt}”`));

      const ul = el('ul', 'mq05d-mission-items');
      loc.requirementBullets.forEach((bullet) => {
        const li = el('li', `mq05d-mission-item ${done ? 'is-owned' : ''}`);
        li.append(el('span', undefined, `${done ? '☑' : '☐'} ${bullet}`));
        ul.append(li);
      });
      card.append(ul);

      const foot = el('div', 'mq05d-mission-card-foot');
      foot.append(
        el('span', undefined, compSolved ? '⚖️ Perbandingan Harga: Selesai ✓' : '⚖️ Perbandingan Harga: Tersedia di kios'),
        el(
          'strong',
          undefined,
          done ? `Terpakai ${formatRupiah(spent)}` : `${formatRupiah(loc.minBudget)} – ${formatRupiah(loc.maxBudget)}`
        )
      );
      card.append(foot);

      locGrid.append(card);
    });
    container.append(locGrid);
  }

  private renderInventoryTab(container: HTMLElement, state: PasarEconomyState): void {
    const ownedEntries = Object.entries(state.inventory).filter(([, qty]) => qty > 0);

    const intro = el('div', 'mq05d-inv-head');
    intro.append(
      el(
        'div',
        undefined,
        `Barang di Inventaris Pasar: ${ownedEntries.length} jenis dipilih (Terpisah dari Inventaris Meratus Adventure)`
      ),
      el('strong', undefined, `Saldo Dompet: ${formatRupiah(state.balance)}`)
    );
    container.append(intro);

    if (ownedEntries.length === 0) {
      const empty = el('div', 'mq05d-cart-empty');
      empty.append(
        el('strong', undefined, 'Inventaris Pasar Murakata masih kosong.'),
        el(
          'p',
          undefined,
          'Kunjungi pedagang di empat lokasi pasar, pilih sendiri barang kebutuhan keluarga, dan selesaikan transaksi.'
        )
      );
      container.append(empty);
      return;
    }

    const grid = el('div', 'mq05d-inv-grid');
    ownedEntries.forEach(([itemId, qty]) => {
      const item = PASAR_CATALOG.find((c) => c.id === itemId);
      const name = item ? `${item.name} (${item.unit})` : itemId;
      const meta = item ? `${item.category} • ${item.locationName}` : 'Produk Pasar Murakata';
      const valueText = item
        ? `Jumlah: ${qty} • Nilai: ${formatRupiah(item.price * qty)}`
        : `Jumlah: ${qty}`;

      const card = el('div', 'mq05d-inv-card');
      card.append(
        el('div', 'mq05d-inv-name', name),
        el('div', 'mq05d-inv-meta', meta),
        el('div', 'mq05d-inv-foot', valueText)
      );
      grid.append(card);
    });
    container.append(grid);
  }

  private renderHistoryTab(container: HTMLElement, state: PasarEconomyState): void {
    const topStrip = el('div', 'mq05d-inv-head');
    topStrip.append(
      el('div', undefined, `Total Transaksi Berhasil: ${state.transactions.length}`),
      el(
        'strong',
        undefined,
        `Total Belanja: ${formatRupiah(state.totalSpent)} • Sisa Saldo: ${formatRupiah(state.balance)}`
      )
    );
    container.append(topStrip);

    if (state.transactions.length === 0) {
      const empty = el('div', 'mq05d-cart-empty');
      empty.append(
        el('strong', undefined, 'Belum ada riwayat transaksi.'),
        el(
          'p',
          undefined,
          'Setiap transaksi pembayaran yang berhasil di empat lokasi pasar akan tercatat rapi di sini.'
        )
      );
      container.append(empty);
      return;
    }

    const list = el('div', 'mq05d-history-list');
    state.transactions.forEach((tx) => {
      const card = el('div', 'mq05d-history-card');
      const head = el('div', 'mq05d-history-head');
      head.append(
        el('strong', undefined, `Tahap ${tx.stageNumber} — ${tx.locationName}`),
        el('span', 'mq05d-history-paid', `−${formatRupiah(tx.totalPaid)}`)
      );
      card.append(head);

      const itemsText = tx.items
        .map((it) => `${it.name} ${it.unit} ×${it.qty} (${formatRupiah(it.subtotal)})`)
        .join(' • ');
      card.append(el('div', 'mq05d-history-items', itemsText));

      const balanceLine = el(
        'div',
        'mq05d-history-balance',
        `Saldo Sebelum: ${formatRupiah(tx.balanceBefore)}  →  Saldo Sesudah: ${formatRupiah(tx.balanceAfter)}`
      );
      card.append(balanceLine);

      list.append(card);
    });
    container.append(list);
  }

  private makeTotalRow(label: string, value: string, extraClass: string): HTMLElement {
    const row = el('div', `mq05d-total-row ${extraClass}`);
    row.append(el('span', undefined, label), el('strong', undefined, value));
    return row;
  }

  private makeMetricCard(label: string, value: string): HTMLElement {
    const box = el('div', 'mq05d-metric-box');
    box.append(el('span', 'mq05d-metric-label', label), el('strong', 'mq05d-metric-val', value));
    return box;
  }

  public dispose(): void {
    if (this.unsubscribeEconomy) {
      this.unsubscribeEconomy();
      this.unsubscribeEconomy = null;
    }
    this.cleanups.forEach((fn) => fn());
    this.cleanups.length = 0;
  }
}
