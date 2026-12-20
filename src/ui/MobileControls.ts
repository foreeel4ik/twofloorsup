export interface VirtualInputState {
  moveX: number;
  moveY: number;
  interactPressed: boolean;
  pausePressed: boolean;
}

class MobileControlsController {
  private container: HTMLElement | null = null;
  private joystickBase: HTMLElement | null = null;
  private joystickKnob: HTMLElement | null = null;
  private interactBtn: HTMLButtonElement | null = null;
  private pauseBtn: HTMLButtonElement | null = null;

  private activePointerId: number | null = null;
  private moveX = 0;
  private moveY = 0;
  private interactQueued = false;
  private pauseQueued = false;
  private enabled = false;
  private initialized = false;

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;

    this.container = document.getElementById('mobile-controls');
    this.joystickBase = document.getElementById('joystick-base');
    this.joystickKnob = document.getElementById('joystick-knob');
    this.interactBtn = document.getElementById('btn-interact') as HTMLButtonElement | null;
    this.pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement | null;

    this.bindJoystick();
    this.bindButtons();
    window.addEventListener('resize', () => this.syncVisibility());
  }

  public isTouchDevice(): boolean {
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    );
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.resetStick();
      this.interactQueued = false;
      this.pauseQueued = false;
    }
    this.syncVisibility();
  }

  public consumeState(): VirtualInputState {
    const state: VirtualInputState = {
      moveX: this.moveX,
      moveY: this.moveY,
      interactPressed: this.interactQueued,
      pausePressed: this.pauseQueued,
    };
    this.interactQueued = false;
    this.pauseQueued = false;
    return state;
  }

  private syncVisibility(): void {
    if (!this.container) return;
    const shouldShow = this.enabled && (this.isTouchDevice() || window.innerWidth <= 900);
    this.container.classList.toggle('hidden', !shouldShow);
    this.container.setAttribute('aria-hidden', String(!shouldShow));
  }

  private bindJoystick(): void {
    const zone = document.getElementById('joystick-zone');
    if (!zone || !this.joystickBase) return;

    const maxRadius = 32;

    const updateFromClientPoint = (clientX: number, clientY: number) => {
      if (!this.joystickBase || !this.joystickKnob) return;
      const rect = this.joystickBase.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }

      const deadzone = 6;
      if (dist < deadzone) {
        this.moveX = 0;
        this.moveY = 0;
      } else {
        this.moveX = dx / maxRadius;
        this.moveY = dy / maxRadius;
      }

      this.joystickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    };

    zone.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      this.activePointerId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      updateFromClientPoint(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId) return;
      updateFromClientPoint(e.clientX, e.clientY);
    });

    const release = (e: PointerEvent) => {
      if (this.activePointerId !== e.pointerId) return;
      this.activePointerId = null;
      this.resetStick();
    };

    zone.addEventListener('pointerup', release);
    zone.addEventListener('pointercancel', release);
  }

  private bindButtons(): void {
    this.interactBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this.enabled) return;
      this.interactQueued = true;
    });

    this.pauseBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this.enabled) return;
      this.pauseQueued = true;
    });
  }

  private resetStick(): void {
    this.moveX = 0;
    this.moveY = 0;
    if (this.joystickKnob) {
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
    }
  }
}

export const mobileControls = new MobileControlsController();
