export interface InputCallbacks {
  onJump?: () => void;
  onRunToggle?: (isOn: boolean) => void;
  onInteract?: () => void;
  onCameraDrag?: (dx: number, dy: number) => void;
  onPauseToggle?: () => void;
}

export class InputController {
  private readonly callbacks: InputCallbacks;
  private readonly cleanups: Array<() => void> = [];

  private joyPointerId: number | null = null;
  private readonly joyVector = { x: 0, y: 0 };
  private readonly joyCenter = { x: 0, y: 0 };
  private joyMaxRadius = 56;

  private jumpPointerId: number | null = null;
  private runToggleOn = false;

  private camPointerId: number | null = null;
  private readonly camLastPos = { x: 0, y: 0 };
  private hasUsedCameraDrag = false;

  private keys: Record<string, boolean> = {};

  private canvas: HTMLElement | null = null;
  private joyBase: HTMLElement | null = null;
  private joyKnob: HTMLElement | null = null;
  private btnJump: HTMLElement | null = null;
  private btnRun: HTMLElement | null = null;
  private btnInteract: HTMLElement | null = null;
  private runStateText: HTMLElement | null = null;
  private cameraHint: HTMLElement | null = null;

  constructor(callbacks: InputCallbacks) {
    this.callbacks = callbacks;

    this.bindElements();
    this.initJoystickEvents();
    this.initActionButtons();
    this.initCameraDragEvents();
    this.initKeyboardEvents();
  }

  private addListener<K extends keyof HTMLElementEventMap>(
    target: HTMLElement | null,
    type: K,
    listener: (ev: HTMLElementEventMap[K]) => void
  ): void {
    if (!target) return;
    target.addEventListener(type, listener);
    this.cleanups.push(() => target.removeEventListener(type, listener));
  }

  private addWindowListener<K extends keyof WindowEventMap>(
    type: K,
    listener: (ev: WindowEventMap[K]) => void
  ): void {
    window.addEventListener(type, listener);
    this.cleanups.push(() => window.removeEventListener(type, listener));
  }

  private bindElements(): void {
    this.canvas = document.getElementById('game-canvas');
    this.joyBase = document.getElementById('joystick-base');
    this.joyKnob = document.getElementById('joystick-knob');
    this.btnJump = document.getElementById('btn-jump');
    this.btnRun = document.getElementById('btn-run');
    this.btnInteract = document.getElementById('btn-interact');
    this.runStateText = document.getElementById('run-state-text');
    this.cameraHint = document.getElementById('camera-hint');
  }

  private initJoystickEvents(): void {
    if (!this.joyBase || !this.joyKnob) return;
    const joyBase = this.joyBase;
    const joyKnob = this.joyKnob;

    const updateJoystickFromPointer = (clientX: number, clientY: number) => {
      const dx = clientX - this.joyCenter.x;
      const dy = clientY - this.joyCenter.y;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, this.joyMaxRadius);
      const angle = Math.atan2(dy, dx);

      const knobX = Math.cos(angle) * clampedDist;
      const knobY = Math.sin(angle) * clampedDist;

      joyKnob.style.transform = `translate3d(${knobX}px, ${knobY}px, 0px)`;
      this.joyVector.x = knobX / this.joyMaxRadius;
      this.joyVector.y = -(knobY / this.joyMaxRadius);
    };

    const resetJoystick = () => {
      this.joyPointerId = null;
      this.joyVector.x = 0;
      this.joyVector.y = 0;
      joyBase.classList.remove('active');
      joyKnob.classList.add('returning');
      joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    };

    this.addListener(joyBase, 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.joyPointerId !== null) return;

      this.joyPointerId = e.pointerId;
      try {
        joyBase.setPointerCapture(e.pointerId);
      } catch {
        // Abaikan jika pointer capture tidak tersedia
      }

      const rect = joyBase.getBoundingClientRect();
      this.joyCenter.x = rect.left + rect.width / 2;
      this.joyCenter.y = rect.top + rect.height / 2;
      this.joyMaxRadius = rect.width * 0.34;

      joyBase.classList.add('active');
      joyKnob.classList.remove('returning');
      updateJoystickFromPointer(e.clientX, e.clientY);
    });

    this.addListener(joyBase, 'pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      updateJoystickFromPointer(e.clientX, e.clientY);
    });

    const endJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      try {
        joyBase.releasePointerCapture(e.pointerId);
      } catch {
        // Abaikan
      }
      resetJoystick();
    };

    this.addListener(joyBase, 'pointerup', endJoy);
    this.addListener(joyBase, 'pointercancel', endJoy);
  }

  private initActionButtons(): void {
    if (this.btnJump) {
      const btnJump = this.btnJump;
      this.addListener(btnJump, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.jumpPointerId !== null) return;

        this.jumpPointerId = e.pointerId;
        try {
          btnJump.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        btnJump.classList.add('pressed');
        this.callbacks.onJump?.();
      });

      const endJump = (e: PointerEvent) => {
        if (e.pointerId !== this.jumpPointerId) return;
        e.preventDefault();
        try {
          btnJump.releasePointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        this.jumpPointerId = null;
        btnJump.classList.remove('pressed');
      };

      this.addListener(btnJump, 'pointerup', endJump);
      this.addListener(btnJump, 'pointercancel', endJump);
    }

    if (this.btnRun) {
      const btnRun = this.btnRun;
      this.addListener(btnRun, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          btnRun.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        btnRun.classList.add('pressed');

        this.runToggleOn = !this.runToggleOn;
        this.syncRunVisuals();
        this.callbacks.onRunToggle?.(this.runToggleOn);
      });

      const endRun = (e: PointerEvent) => {
        e.preventDefault();
        try {
          btnRun.releasePointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        btnRun.classList.remove('pressed');
      };

      this.addListener(btnRun, 'pointerup', endRun);
      this.addListener(btnRun, 'pointercancel', endRun);
    }

    if (this.btnInteract) {
      const btnInteract = this.btnInteract;
      this.addListener(btnInteract, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          btnInteract.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        btnInteract.classList.add('pressed');
        this.callbacks.onInteract?.();
      });

      const endInteract = (e: PointerEvent) => {
        e.preventDefault();
        try {
          btnInteract.releasePointerCapture(e.pointerId);
        } catch {
          // Abaikan
        }
        btnInteract.classList.remove('pressed');
      };

      this.addListener(btnInteract, 'pointerup', endInteract);
      this.addListener(btnInteract, 'pointercancel', endInteract);
    }
  }

  private syncRunVisuals(): void {
    if (!this.btnRun) return;
    this.btnRun.classList.toggle('run-on', this.runToggleOn);
    this.btnRun.setAttribute('aria-pressed', this.runToggleOn ? 'true' : 'false');
    if (this.runStateText) {
      this.runStateText.textContent = this.runToggleOn ? 'RUN ON' : 'RUN OFF';
    }
  }

  private initCameraDragEvents(): void {
    if (!this.canvas) return;
    const canvas = this.canvas;

    this.addListener(canvas, 'pointerdown', (e) => {
      if (this.camPointerId !== null) return;
      if (e.pointerId === this.joyPointerId || e.pointerId === this.jumpPointerId) return;

      this.camPointerId = e.pointerId;
      this.camLastPos.x = e.clientX;
      this.camLastPos.y = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Abaikan
      }
    });

    this.addListener(canvas, 'pointermove', (e) => {
      if (e.pointerId !== this.camPointerId) return;
      const dx = e.clientX - this.camLastPos.x;
      const dy = e.clientY - this.camLastPos.y;
      this.camLastPos.x = e.clientX;
      this.camLastPos.y = e.clientY;

      if (Math.abs(dx) + Math.abs(dy) > 0.5) {
        if (!this.hasUsedCameraDrag && this.cameraHint) {
          this.hasUsedCameraDrag = true;
          this.cameraHint.classList.add('dimmed');
        }
        this.callbacks.onCameraDrag?.(dx, dy);
      }
    });

    const endCam = (e: PointerEvent) => {
      if (e.pointerId !== this.camPointerId) return;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Abaikan
      }
      this.camPointerId = null;
    };

    this.addListener(canvas, 'pointerup', endCam);
    this.addListener(canvas, 'pointercancel', endCam);
  }

  private initKeyboardEvents(): void {
    this.addWindowListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys[code]) {
        if (code === 'Space') {
          this.callbacks.onJump?.();
        } else if (code === 'KeyE' || code === 'Enter') {
          this.callbacks.onInteract?.();
        } else if (code === 'Escape' || code === 'KeyP') {
          this.callbacks.onPauseToggle?.();
        }
      }
      this.keys[code] = true;
    });

    this.addWindowListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    this.addWindowListener('blur', () => {
      this.keys = {};
    });
  }

  public getMoveVector(): { x: number; y: number } {
    let kx = 0;
    let ky = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) ky += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) ky -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) kx += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) kx -= 1;

    let x = this.joyVector.x + kx;
    let y = this.joyVector.y + ky;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  public isRunActive(): boolean {
    return this.runToggleOn || !!this.keys['ShiftLeft'] || !!this.keys['ShiftRight'];
  }

  public resetTransientInputs(): void {
    this.joyPointerId = null;
    this.joyVector.x = 0;
    this.joyVector.y = 0;
    if (this.joyBase) this.joyBase.classList.remove('active');
    if (this.joyKnob) {
      this.joyKnob.classList.add('returning');
      this.joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    this.jumpPointerId = null;
    if (this.btnJump) this.btnJump.classList.remove('pressed');
    this.camPointerId = null;
    this.keys = {};
  }

  public dispose(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups.length = 0;
  }
}
