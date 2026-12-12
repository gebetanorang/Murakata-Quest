import type { WorldId } from './config';

export interface UICallbacks {
  onStartGame?: () => void;
  onTogglePause?: () => void;
  onResetPosition?: () => void;
  onToggleSound?: () => boolean;
  onToggleHubMusic?: () => void;
  onSetHubMusicVolume?: (volume01: number) => void;
}

export class UIManager {
  private readonly callbacks: UICallbacks;
  private readonly cleanups: Array<() => void> = [];
  private readonly timers = new Set<number>();
  private lastZone = '';
  private isInfoHudVisible = true;

  private hudLayer: HTMLElement | null = null;
  private splashOverlay: HTMLElement | null = null;
  private pauseOverlay: HTMLElement | null = null;
  private zoneLabel: HTMLElement | null = null;
  private worldTag: HTMLElement | null = null;
  private toastContainer: HTMLElement | null = null;

  private btnStart: HTMLElement | null = null;
  private hubMusicControl: HTMLElement | null = null;
  private btnHubMusic: HTMLElement | null = null;
  private iconHubMusicOn: HTMLElement | null = null;
  private iconHubMusicOff: HTMLElement | null = null;
  private hubMusicLabel: HTMLElement | null = null;
  private btnHubMusicVolToggle: HTMLElement | null = null;
  private hubMusicVolBadge: HTMLElement | null = null;
  private hubMusicPopover: HTMLElement | null = null;
  private hubMusicVolText: HTMLElement | null = null;
  private hubMusicSlider: HTMLInputElement | null = null;
  private btnHubMusicDown: HTMLElement | null = null;
  private btnHubMusicUp: HTMLElement | null = null;
  private isHubMusicPopoverOpen = false;
  private hubMusicVolumePercent = 25;

  private btnToggleHud: HTMLElement | null = null;
  private iconHudEyeOpen: HTMLElement | null = null;
  private iconHudEyeOff: HTMLElement | null = null;
  private hudToggleLabel: HTMLElement | null = null;
  private btnPauseTop: HTMLElement | null = null;
  private btnResume: HTMLElement | null = null;
  private btnResetTop: HTMLElement | null = null;
  private btnResetPause: HTMLElement | null = null;
  private btnFullscreenTop: HTMLElement | null = null;
  private btnFullscreenPause: HTMLElement | null = null;
  private iconFsEnter: HTMLElement | null = null;
  private iconFsExit: HTMLElement | null = null;
  private btnSoundToggle: HTMLElement | null = null;

  private btnInteract: HTMLElement | null = null;
  private interactTitle: HTMLElement | null = null;
  private interactSub: HTMLElement | null = null;

  private transitionOverlay: HTMLElement | null = null;
  private transitionTitle: HTMLElement | null = null;
  private transitionSub: HTMLElement | null = null;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.bindElements();
    this.bindEvents();
  }

  private addClick(target: HTMLElement | null, fn: () => void): void {
    if (!target) return;
    target.addEventListener('click', fn);
    this.cleanups.push(() => target.removeEventListener('click', fn));
  }

  private schedule(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  private bindElements(): void {
    this.hudLayer = document.getElementById('hud-layer');
    this.splashOverlay = document.getElementById('splash-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.zoneLabel = document.getElementById('zone-label');
    this.worldTag = document.getElementById('world-tag');
    this.toastContainer = document.getElementById('toast-container');

    this.btnStart = document.getElementById('btn-start-game');
    this.hubMusicControl = document.getElementById('hub-music-control');
    this.btnHubMusic = document.getElementById('btn-hub-music');
    this.iconHubMusicOn = document.getElementById('icon-hub-music-on');
    this.iconHubMusicOff = document.getElementById('icon-hub-music-off');
    this.hubMusicLabel = document.getElementById('hub-music-label');
    this.btnHubMusicVolToggle = document.getElementById('btn-hub-music-vol-toggle');
    this.hubMusicVolBadge = document.getElementById('hub-music-vol-badge');
    this.hubMusicPopover = document.getElementById('hub-music-popover');
    this.hubMusicVolText = document.getElementById('hub-music-vol-text');
    this.hubMusicSlider = document.getElementById(
      'hub-music-volume-slider'
    ) as HTMLInputElement | null;
    this.btnHubMusicDown = document.getElementById('btn-hub-music-down');
    this.btnHubMusicUp = document.getElementById('btn-hub-music-up');

    this.btnToggleHud = document.getElementById('btn-toggle-hud');
    this.iconHudEyeOpen = document.getElementById('icon-hud-eye-open');
    this.iconHudEyeOff = document.getElementById('icon-hud-eye-off');
    this.hudToggleLabel = document.getElementById('hud-toggle-label');
    this.btnPauseTop = document.getElementById('btn-pause-top');
    this.btnResume = document.getElementById('btn-resume');
    this.btnResetTop = document.getElementById('btn-reset-top');
    this.btnResetPause = document.getElementById('btn-reset-pause');
    this.btnFullscreenTop = document.getElementById('btn-fullscreen-top');
    this.btnFullscreenPause = document.getElementById('btn-fullscreen-pause');
    this.iconFsEnter = document.getElementById('icon-fs-enter');
    this.iconFsExit = document.getElementById('icon-fs-exit');
    this.btnSoundToggle = document.getElementById('btn-sound-toggle');

    this.btnInteract = document.getElementById('btn-interact');
    this.interactTitle = document.getElementById('interact-title');
    this.interactSub = document.getElementById('interact-sub');

    this.transitionOverlay = document.getElementById('world-transition-overlay');
    this.transitionTitle = document.getElementById('transition-title');
    this.transitionSub = document.getElementById('transition-sub');
  }

  private bindEvents(): void {
    this.addClick(this.btnStart, () => {
      this.splashOverlay?.classList.add('hidden');
      this.hudLayer?.classList.add('visible');
      this.callbacks.onStartGame?.();
    });

    this.addClick(this.btnToggleHud, () => {
      const visible = this.toggleInfoHud();
      this.showToast(
        visible
          ? '👁️ Info HUD ditampilkan kembali'
          : '👁️ Info HUD disembunyikan (tekan tombol mata untuk menampilkan)'
      );
    });

    this.addClick(this.btnPauseTop, () => {
      this.callbacks.onTogglePause?.();
    });

    this.addClick(this.btnResume, () => {
      this.callbacks.onTogglePause?.();
    });

    this.addClick(this.btnResetTop, () => {
      this.callbacks.onResetPosition?.();
    });

    this.addClick(this.btnResetPause, () => {
      this.callbacks.onResetPosition?.();
      this.callbacks.onTogglePause?.();
    });

    this.addClick(this.btnFullscreenTop, () => this.toggleFullscreen());
    this.addClick(this.btnFullscreenPause, () => this.toggleFullscreen());

    this.addClick(this.btnSoundToggle, () => {
      if (this.callbacks.onToggleSound && this.btnSoundToggle) {
        const active = this.callbacks.onToggleSound();
        this.btnSoundToggle.textContent = active ? '🔊 SUARA: AKTIF' : '🔇 SUARA: NONAKTIF';
      }
    });

    this.addClick(this.btnHubMusic, () => {
      this.callbacks.onToggleHubMusic?.();
    });

    this.addClick(this.btnHubMusicVolToggle, () => {
      this.setHubMusicPopoverOpen(!this.isHubMusicPopoverOpen);
    });

    this.addClick(this.btnHubMusicDown, () => {
      const next = Math.max(0, this.hubMusicVolumePercent - 5);
      this.callbacks.onSetHubMusicVolume?.(next / 100);
    });

    this.addClick(this.btnHubMusicUp, () => {
      const next = Math.min(100, this.hubMusicVolumePercent + 5);
      this.callbacks.onSetHubMusicVolume?.(next / 100);
    });

    if (this.hubMusicSlider) {
      const onSliderInput = () => {
        if (!this.hubMusicSlider) return;
        const pct = Math.max(0, Math.min(100, Number(this.hubMusicSlider.value) || 0));
        this.callbacks.onSetHubMusicVolume?.(pct / 100);
      };
      this.hubMusicSlider.addEventListener('input', onSliderInput);
      this.cleanups.push(() => this.hubMusicSlider?.removeEventListener('input', onSliderInput));
    }

    const onDocPointerDown = (ev: PointerEvent) => {
      if (!this.isHubMusicPopoverOpen) return;
      const target = ev.target as Node | null;
      if (target && this.hubMusicControl && !this.hubMusicControl.contains(target)) {
        this.setHubMusicPopoverOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocPointerDown, { passive: true });
    this.cleanups.push(() => document.removeEventListener('pointerdown', onDocPointerDown));

    const onFsChange = () => this.syncFullscreenIcons();
    document.addEventListener('fullscreenchange', onFsChange);
    this.cleanups.push(() => document.removeEventListener('fullscreenchange', onFsChange));
  }

  private setHubMusicPopoverOpen(open: boolean): void {
    this.isHubMusicPopoverOpen = open;
    this.hubMusicPopover?.classList.toggle('is-hidden', !open);
    this.btnHubMusicVolToggle?.classList.toggle('is-open', open);
    this.btnHubMusicVolToggle?.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  public syncHubMusicUI(muted: boolean, volume01: number, isInHubWorld: boolean): void {
    const pct = Math.round(Math.max(0, Math.min(1, volume01)) * 100);
    this.hubMusicVolumePercent = pct;

    if (this.hubMusicControl) {
      this.hubMusicControl.classList.toggle('is-hidden', !isInHubWorld);
    }
    if (!isInHubWorld && this.isHubMusicPopoverOpen) {
      this.setHubMusicPopoverOpen(false);
    }

    const effectivelyMuted = muted || pct === 0;
    if (this.btnHubMusic) {
      this.btnHubMusic.classList.toggle('is-muted', effectivelyMuted);
      this.btnHubMusic.setAttribute('aria-pressed', effectivelyMuted ? 'true' : 'false');
      this.btnHubMusic.setAttribute(
        'title',
        effectivelyMuted ? 'Nyalakan Musik Hub World' : 'Matikan Musik Hub World'
      );
    }
    if (this.iconHubMusicOn) {
      this.iconHubMusicOn.classList.toggle('is-hidden', effectivelyMuted);
    }
    if (this.iconHubMusicOff) {
      this.iconHubMusicOff.classList.toggle('is-hidden', !effectivelyMuted);
    }
    if (this.hubMusicLabel) {
      this.hubMusicLabel.textContent = effectivelyMuted ? 'BISU' : 'MUSIK';
    }

    const pctLabel = effectivelyMuted ? '0%' : `${pct}%`;
    if (this.hubMusicVolBadge) {
      this.hubMusicVolBadge.textContent = pctLabel;
    }
    if (this.hubMusicVolText) {
      this.hubMusicVolText.textContent = pctLabel;
    }
    if (this.hubMusicSlider) {
      this.hubMusicSlider.value = String(effectivelyMuted ? 0 : pct);
    }
  }

  public toggleFullscreen(): void {
    try {
      if (!document.fullscreenElement) {
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) {
          docEl.requestFullscreen().catch(() => {
            this.showToast('Mode layar penuh tidak didukung perangkat ini');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      this.showToast('Mode layar penuh tidak tersedia');
    }
  }

  private syncFullscreenIcons(): void {
    const isFs = !!document.fullscreenElement;
    if (this.iconFsEnter) this.iconFsEnter.style.display = isFs ? 'none' : 'block';
    if (this.iconFsExit) this.iconFsExit.style.display = isFs ? 'block' : 'none';
  }

  public setInfoHudVisible(visible: boolean): void {
    this.isInfoHudVisible = visible;
    this.hudLayer?.classList.toggle('hud-info-hidden', !visible);

    if (this.btnToggleHud) {
      this.btnToggleHud.classList.toggle('is-hud-hidden', !visible);
      this.btnToggleHud.setAttribute('aria-pressed', visible ? 'false' : 'true');
      this.btnToggleHud.setAttribute(
        'title',
        visible ? 'Sembunyikan Info HUD' : 'Tampilkan Info HUD'
      );
    }
    if (this.iconHudEyeOpen) {
      this.iconHudEyeOpen.classList.toggle('is-hidden', !visible);
    }
    if (this.iconHudEyeOff) {
      this.iconHudEyeOff.classList.toggle('is-hidden', visible);
    }
    if (this.hudToggleLabel) {
      this.hudToggleLabel.textContent = visible ? 'HUD' : 'TAMPIL';
    }
  }

  public toggleInfoHud(): boolean {
    this.setInfoHudVisible(!this.isInfoHudVisible);
    return this.isInfoHudVisible;
  }

  public setPausedUI(isPaused: boolean): void {
    if (this.pauseOverlay) {
      this.pauseOverlay.classList.toggle('hidden', !isPaused);
    }
  }

  public updateZone(zoneName: string): void {
    if (zoneName !== this.lastZone && this.zoneLabel) {
      this.lastZone = zoneName;
      this.zoneLabel.textContent = zoneName;
    }
  }

  public updateWorldHeader(worldId: WorldId, worldName: string): void {
    if (this.worldTag) {
      this.worldTag.textContent = worldName;
      this.worldTag.classList.toggle('meratus-mode', worldId === 'meratus');
      this.worldTag.classList.toggle('pasar-mode', worldId === 'pasar');
    }
    const isHub = worldId === 'hub';
    if (this.hubMusicControl) {
      this.hubMusicControl.classList.toggle('is-hidden', !isHub);
    }
    if (!isHub && this.isHubMusicPopoverOpen) {
      this.setHubMusicPopoverOpen(false);
    }
  }

  public setInteractPrompt(
    visible: boolean,
    title = 'INTERAKSI',
    sub = 'Sentuh / Tekan [E]'
  ): void {
    if (!this.btnInteract) return;
    if (visible) {
      if (this.interactTitle) this.interactTitle.textContent = title;
      if (this.interactSub) this.interactSub.textContent = sub;
      this.btnInteract.classList.add('visible');
    } else {
      this.btnInteract.classList.remove('visible');
    }
  }

  public playWorldTransition(
    title: string,
    sub: string,
    onMidpoint?: () => void,
    onComplete?: () => void
  ): void {
    if (!this.transitionOverlay) {
      onMidpoint?.();
      onComplete?.();
      return;
    }
    if (this.transitionTitle) this.transitionTitle.textContent = title;
    if (this.transitionSub) this.transitionSub.textContent = sub;
    this.transitionOverlay.classList.add('active');

    this.schedule(() => {
      onMidpoint?.();
    }, 380);

    this.schedule(() => {
      this.transitionOverlay?.classList.remove('active');
      onComplete?.();
    }, 780);
  }

  public showToast(message: string): void {
    if (!this.toastContainer) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = message;
    this.toastContainer.appendChild(el);
    this.schedule(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      this.schedule(() => el.remove(), 260);
    }, 2200);
  }

  public dispose(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups.length = 0;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
  }
}
