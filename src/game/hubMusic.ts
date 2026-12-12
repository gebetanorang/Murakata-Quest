export const HUB_MUSIC_ASSET_URL = '/assets/aistudio/happy_adveture_50aa6a32.mp3';
export const HUB_MUSIC_DEFAULT_VOLUME = 0.25;

export interface HubMusicState {
  muted: boolean;
  volume: number;
  isInHubWorld: boolean;
  isPlaying: boolean;
  hasError: boolean;
}

/**
 * Pengelola Background Music khusus MURAKATA HUB WORLD (BUILD 0.4J).
 * - Menggunakan SATU objek HTMLAudioElement yang dipakai ulang sepanjang sesi.
 * - Mode loop aktif, volume awal 25%, dengan transisi fade-in & fade-out halus.
 * - Hanya aktif di Hub World; otomatis fade-out & berhenti di Meratus dan Pasar Murakata.
 * - Menghormati kebijakan autoplay browser dan visibility tab (document.hidden).
 */
export class HubMusicController {
  private audio: HTMLAudioElement | null = null;
  private targetVolume = HUB_MUSIC_DEFAULT_VOLUME;
  private lastNonZeroVolume = HUB_MUSIC_DEFAULT_VOLUME;
  private muted = false;
  private isInHubWorld = true;
  private hasStarted = false;
  private userUnlocked = false;
  private pausedByVisibility = false;
  private hasError = false;
  private isDisposed = false;

  private fadeIntervalId: number | null = null;
  private unlockListenerAttached = false;
  private readonly onStateChange?: (state: HubMusicState) => void;

  private readonly boundVisibilityHandler: () => void;
  private readonly boundUnlockHandler: () => void;
  private readonly boundAudioErrorHandler: () => void;

  constructor(onStateChange?: (state: HubMusicState) => void) {
    this.onStateChange = onStateChange;

    this.boundVisibilityHandler = () => this.handleVisibilityChange();
    this.boundUnlockHandler = () => this.handleDeferredUserGesture();
    this.boundAudioErrorHandler = () => {
      this.hasError = true;
      this.cancelFade();
      this.emitState();
    };

    this.initAudioOnce();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.boundVisibilityHandler);
    }
  }

  private initAudioOnce(): void {
    if (this.audio || typeof Audio === 'undefined') return;
    try {
      const audio = new Audio(HUB_MUSIC_ASSET_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio.addEventListener('error', this.boundAudioErrorHandler);
      this.audio = audio;
    } catch {
      this.hasError = true;
    }
  }

  public getState(): HubMusicState {
    return {
      muted: this.muted,
      volume: this.targetVolume,
      isInHubWorld: this.isInHubWorld,
      isPlaying: !!this.audio && !this.audio.paused && !this.muted && this.isInHubWorld,
      hasError: this.hasError
    };
  }

  private emitState(): void {
    this.onStateChange?.(this.getState());
  }

  private cancelFade(): void {
    if (this.fadeIntervalId !== null) {
      window.clearInterval(this.fadeIntervalId);
      this.fadeIntervalId = null;
    }
  }

  private fadeVolumeTo(target: number, durationMs: number, onComplete?: () => void): void {
    this.cancelFade();
    const audio = this.audio;
    if (!audio || this.isDisposed) {
      onComplete?.();
      return;
    }

    const clampedTarget = Math.max(0, Math.min(1, target));
    const startVol = Math.max(0, Math.min(1, audio.volume));
    if (durationMs <= 20 || Math.abs(clampedTarget - startVol) < 0.002) {
      audio.volume = clampedTarget;
      onComplete?.();
      return;
    }

    const stepMs = 30;
    const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
    let step = 0;

    this.fadeIntervalId = window.setInterval(() => {
      if (this.isDisposed || !this.audio) {
        this.cancelFade();
        return;
      }
      step += 1;
      const t = Math.min(1, step / totalSteps);
      const nextVol = startVol + (clampedTarget - startVol) * t;
      this.audio.volume = Math.max(0, Math.min(1, nextVol));

      if (t >= 1) {
        this.cancelFade();
        this.audio.volume = clampedTarget;
        onComplete?.();
      }
    }, stepMs);
  }

  private attachDeferredUnlockListener(): void {
    if (this.unlockListenerAttached || this.isDisposed || typeof window === 'undefined') return;
    this.unlockListenerAttached = true;
    window.addEventListener('pointerdown', this.boundUnlockHandler, { passive: true });
    window.addEventListener('keydown', this.boundUnlockHandler, { passive: true });
  }

  private detachDeferredUnlockListener(): void {
    if (!this.unlockListenerAttached || typeof window === 'undefined') return;
    this.unlockListenerAttached = false;
    window.removeEventListener('pointerdown', this.boundUnlockHandler);
    window.removeEventListener('keydown', this.boundUnlockHandler);
  }

  private handleDeferredUserGesture(): void {
    this.detachDeferredUnlockListener();
    this.userUnlocked = true;
    if (this.hasStarted && this.isInHubWorld && !this.muted && !this.isTabHidden()) {
      this.playWithFadeIn(600);
    }
  }

  private isTabHidden(): boolean {
    return typeof document !== 'undefined' && document.hidden;
  }

  private playWithFadeIn(durationMs = 650): void {
    if (this.isDisposed || this.hasError || !this.audio) return;
    if (!this.isInHubWorld || this.muted || !this.hasStarted || this.isTabHidden()) return;
    if (this.targetVolume <= 0) return;

    this.cancelFade();
    const audio = this.audio;

    // Jika sebelumnya paused, mulai dari 0 agar fade-in terasa halus
    if (audio.paused) {
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (this.isDisposed || !this.isInHubWorld || this.muted || this.isTabHidden()) {
              audio.pause();
              audio.volume = 0;
              this.emitState();
              return;
            }
            this.userUnlocked = true;
            this.detachDeferredUnlockListener();
            this.fadeVolumeTo(this.targetVolume, durationMs);
            this.emitState();
          })
          .catch(() => {
            // Browser menunda autoplay: tunggu interaksi pengguna berikutnya tanpa error berulang
            audio.volume = 0;
            this.attachDeferredUnlockListener();
            this.emitState();
          });
      } else {
        this.userUnlocked = true;
        this.fadeVolumeTo(this.targetVolume, durationMs);
        this.emitState();
      }
    } else {
      // Sudah berjalan (mis. dibatalkan di tengah fade-out): naikkan halus ke targetVolume
      this.fadeVolumeTo(this.targetVolume, durationMs);
      this.emitState();
    }
  }

  /**
   * Dipanggil saat pemain menekan tombol mulai permainan (interaksi sah pertama).
   */
  public beginSession(): void {
    this.hasStarted = true;
    this.userUnlocked = true;
    if (this.isInHubWorld && !this.muted && !this.isTabHidden()) {
      this.playWithFadeIn(750);
    } else {
      this.emitState();
    }
  }

  /**
   * Dipanggil saat dunia aktif berubah menjadi Hub World (atau kembali ke Hub World).
   * Melanjutkan dari posisi audio.currentTime sebelumnya dengan fade-in halus.
   */
  public enterHubWorld(fadeDurationMs = 650): void {
    this.isInHubWorld = true;
    this.pausedByVisibility = false;
    if (this.hasStarted && !this.muted && !this.isTabHidden()) {
      this.playWithFadeIn(fadeDurationMs);
    } else {
      this.emitState();
    }
  }

  /**
   * Dipanggil saat meninggalkan Hub World menuju Meratus Adventure atau Pasar Murakata.
   * Melakukan fade-out halus lalu pause (tanpa reset currentTime & tanpa menghapus elemen audio).
   */
  public leaveHubWorld(fadeDurationMs = 340): void {
    this.isInHubWorld = false;
    this.pausedByVisibility = false;
    this.cancelFade();

    const audio = this.audio;
    if (!audio) {
      this.emitState();
      return;
    }

    if (audio.paused) {
      audio.volume = 0;
      this.emitState();
      return;
    }

    this.fadeVolumeTo(0, fadeDurationMs, () => {
      if (!this.isInHubWorld && this.audio) {
        this.audio.pause();
        this.audio.volume = 0;
      }
      this.emitState();
    });
    this.emitState();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    const audio = this.audio;

    if (this.muted) {
      this.cancelFade();
      if (audio && !audio.paused) {
        this.fadeVolumeTo(0, 160, () => {
          if (this.muted && this.audio) {
            this.audio.pause();
            this.audio.volume = 0;
          }
          this.emitState();
        });
      } else if (audio) {
        audio.volume = 0;
      }
      this.emitState();
      return;
    }

    // Unmute: jika volume tersimpan 0, kembalikan ke volume terakhir yang terdengar
    if (this.targetVolume <= 0) {
      this.targetVolume = this.lastNonZeroVolume > 0 ? this.lastNonZeroVolume : HUB_MUSIC_DEFAULT_VOLUME;
    }
    this.userUnlocked = true;
    if (this.hasStarted && this.isInHubWorld && !this.isTabHidden()) {
      this.playWithFadeIn(320);
    } else {
      this.emitState();
    }
  }

  public setVolume(vol01: number): number {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol01) ? vol01 : HUB_MUSIC_DEFAULT_VOLUME));
    this.targetVolume = clamped;

    if (clamped > 0) {
      this.lastNonZeroVolume = clamped;
    }

    if (clamped <= 0) {
      this.muted = true;
      this.cancelFade();
      if (this.audio) {
        this.audio.pause();
        this.audio.volume = 0;
      }
      this.emitState();
      return 0;
    }

    const wasMuted = this.muted;
    this.muted = false;
    this.userUnlocked = true;

    if (this.hasStarted && this.isInHubWorld && !this.isTabHidden()) {
      if (this.audio && !this.audio.paused && !wasMuted) {
        this.cancelFade();
        this.audio.volume = this.targetVolume;
        this.emitState();
      } else {
        this.playWithFadeIn(260);
      }
    } else {
      this.emitState();
    }
    return this.targetVolume;
  }

  private handleVisibilityChange(): void {
    if (this.isDisposed || !this.audio) return;

    if (document.hidden) {
      if (!this.audio.paused) {
        this.cancelFade();
        this.audio.pause();
        this.audio.volume = 0;
        this.pausedByVisibility = true;
        this.emitState();
      }
    } else {
      if (this.pausedByVisibility) {
        this.pausedByVisibility = false;
        if (this.hasStarted && this.isInHubWorld && !this.muted) {
          this.playWithFadeIn(450);
        }
      }
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    this.cancelFade();
    this.detachDeferredUnlockListener();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.boundVisibilityHandler);
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.removeEventListener('error', this.boundAudioErrorHandler);
      this.audio.src = '';
      this.audio = null;
    }
  }
}
