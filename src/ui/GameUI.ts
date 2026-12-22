export interface MenuOption {
  id: string;
  label: string;
  action: () => void;
}

export interface MenuModalConfig {
  title: string;
  subtitle?: string;
  kicker?: string;
  footer?: string;
  boxed?: boolean;
  solidBackdrop?: boolean;
  showRule?: boolean;
  options: MenuOption[];
  onCancel?: () => void;
}

/**
 * Crisp native-DPI retro DOM UI manager for HUD, banners, title cards, and menus.
 * Keeps all Cyrillic typography razor-sharp on desktop & mobile while the 8-bit
 * game world renders smoothly inside Phaser 4.
 */
class GameUIController {
  private menuActive = false;
  private menuSelectedIndex = 0;
  private menuOptions: MenuOption[] = [];
  private menuButtons: HTMLButtonElement[] = [];
  private menuOnCancel?: () => void;
  private menuLockUntil = 0;

  private bannerTimer?: number;
  private keyListenerBound = false;

  public init(): void {
    if (this.keyListenerBound) return;
    this.keyListenerBound = true;

    window.addEventListener('keydown', (e) => {
      if (!this.menuActive) return;
      if (performance.now() < this.menuLockUntil) return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'ц' || e.key === 'Ц') {
        e.preventDefault();
        this.moveSelection(-1);
      } else if (
        e.key === 'ArrowDown' ||
        e.key === 's' ||
        e.key === 'S' ||
        e.key === 'ы' ||
        e.key === 'Ы'
      ) {
        e.preventDefault();
        this.moveSelection(1);
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
        e.preventDefault();
        this.triggerSelected();
      } else if (e.key === 'Escape' && this.menuOnCancel) {
        e.preventDefault();
        this.menuOnCancel();
      }
    });
  }

  public isMenuOpen(): boolean {
    return this.menuActive;
  }

  // --- HUD (Zone Badge, Controls Hint, Skip Button) ---
  public showHud(zoneText: string, controlsText: string): void {
    const hud = document.getElementById('hud-overlay');
    const zoneEl = document.getElementById('hud-zone');
    const ctrlEl = document.getElementById('hud-controls');
    if (!hud) return;
    if (zoneEl) {
      zoneEl.textContent = zoneText;
      zoneEl.classList.toggle('hidden', !zoneText);
    }
    if (ctrlEl) {
      ctrlEl.textContent = controlsText;
      ctrlEl.classList.toggle('hidden', !controlsText);
    }
    hud.classList.remove('hidden');
  }

  public updateHudZone(zoneText: string): void {
    const zoneEl = document.getElementById('hud-zone');
    if (zoneEl && zoneEl.textContent !== zoneText) {
      zoneEl.textContent = zoneText;
    }
  }

  public showSkipButton(label: string, onClick: () => void): void {
    const hud = document.getElementById('hud-overlay');
    const zoneEl = document.getElementById('hud-zone');
    const ctrlEl = document.getElementById('hud-controls');
    const skipBtn = document.getElementById('hud-skip') as HTMLButtonElement | null;
    if (!hud || !skipBtn) return;

    zoneEl?.classList.add('hidden');
    ctrlEl?.classList.add('hidden');
    hud.classList.remove('hidden');
    skipBtn.textContent = label;
    skipBtn.classList.remove('hidden');
    skipBtn.onclick = () => onClick();
  }

  public hideHud(): void {
    const hud = document.getElementById('hud-overlay');
    const skipBtn = document.getElementById('hud-skip') as HTMLButtonElement | null;
    if (skipBtn) {
      skipBtn.onclick = null;
      skipBtn.classList.add('hidden');
    }
    hud?.classList.add('hidden');
  }

  // --- Top Location / Date Banner ---
  public showBanner(text: string, durationMs = 2200): void {
    const el = document.getElementById('banner-overlay');
    const txt = document.getElementById('banner-text');
    if (!el || !txt) return;

    if (this.bannerTimer) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = undefined;
    }

    txt.textContent = text;
    el.classList.remove('hidden');
    void el.offsetWidth;
    el.classList.add('visible');

    this.bannerTimer = window.setTimeout(() => {
      el.classList.remove('visible');
      this.bannerTimer = window.setTimeout(() => {
        el.classList.add('hidden');
      }, 380);
    }, durationMs);
  }

  public hideBanner(): void {
    if (this.bannerTimer) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = undefined;
    }
    const el = document.getElementById('banner-overlay');
    el?.classList.remove('visible');
    el?.classList.add('hidden');
  }

  // --- Full-Screen Title Cards ---
  public showTitleCardElements(mainText: string, subText: string, quoteText?: string): void {
    const ov = document.getElementById('titlecard-overlay');
    const quoteEl = document.getElementById('tc-quote');
    const mainEl = document.getElementById('tc-main');
    const ruleEl = document.getElementById('tc-rule');
    const subEl = document.getElementById('tc-sub');
    if (!ov || !mainEl || !ruleEl || !subEl) return;

    if (quoteEl) {
      quoteEl.textContent = quoteText ?? '';
      quoteEl.classList.toggle('hidden', !quoteText);
    }
    mainEl.textContent = mainText;
    subEl.textContent = subText;
    mainEl.classList.remove('visible');
    ruleEl.classList.remove('visible');
    subEl.classList.remove('visible');

    ov.classList.remove('hidden');
    void ov.offsetWidth;
    ov.classList.add('visible');
  }

  public setTitleCardStage(stage: 'main' | 'sub' | 'fadeout'): void {
    const mainEl = document.getElementById('tc-main');
    const ruleEl = document.getElementById('tc-rule');
    const subEl = document.getElementById('tc-sub');
    if (stage === 'main') {
      mainEl?.classList.add('visible');
    } else if (stage === 'sub') {
      ruleEl?.classList.add('visible');
      subEl?.classList.add('visible');
    } else {
      mainEl?.classList.remove('visible');
      ruleEl?.classList.remove('visible');
      subEl?.classList.remove('visible');
    }
  }

  public hideTitleCard(): void {
    const ov = document.getElementById('titlecard-overlay');
    ov?.classList.remove('visible');
    ov?.classList.add('hidden');
  }

  // --- Menus & Modals ---
  public showMenu(cfg: MenuModalConfig, lockMs = 160): void {
    this.init();
    const ov = document.getElementById('menu-overlay');
    const card = document.getElementById('menu-card');
    const kickerEl = document.getElementById('menu-kicker');
    const titleEl = document.getElementById('menu-title');
    const ruleEl = document.getElementById('menu-rule');
    const subEl = document.getElementById('menu-subtitle');
    const btnsEl = document.getElementById('menu-buttons');
    const footerEl = document.getElementById('menu-footer');
    if (!ov || !card || !titleEl || !btnsEl) return;

    this.menuActive = true;
    this.menuSelectedIndex = 0;
    this.menuOptions = cfg.options;
    this.menuOnCancel = cfg.onCancel;
    this.menuLockUntil = performance.now() + lockMs;

    ov.classList.toggle('solid', Boolean(cfg.solidBackdrop));
    card.classList.toggle('boxed', Boolean(cfg.boxed));

    if (kickerEl) {
      kickerEl.textContent = cfg.kicker ?? '';
      kickerEl.classList.toggle('hidden', !cfg.kicker);
    }
    titleEl.textContent = cfg.title;
    if (ruleEl) ruleEl.classList.toggle('hidden', !cfg.showRule);
    if (subEl) {
      subEl.textContent = cfg.subtitle ?? '';
      subEl.classList.toggle('hidden', !cfg.subtitle);
    }
    if (footerEl) {
      footerEl.textContent = cfg.footer ?? '';
      footerEl.classList.toggle('hidden', !cfg.footer);
    }

    btnsEl.innerHTML = '';
    this.menuButtons = [];

    cfg.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-btn';
      btn.textContent = opt.label;
      btn.addEventListener('mouseenter', () => {
        this.menuSelectedIndex = idx;
        this.refreshMenuButtons();
      });
      btn.addEventListener('click', () => {
        this.menuSelectedIndex = idx;
        this.refreshMenuButtons();
        opt.action();
      });
      btnsEl.appendChild(btn);
      this.menuButtons.push(btn);
    });

    this.refreshMenuButtons();
    ov.classList.remove('hidden');
  }

  public updateMenuOptionLabel(id: string, newLabel: string): void {
    const idx = this.menuOptions.findIndex((o) => o.id === id);
    if (idx === -1) return;
    this.menuOptions[idx].label = newLabel;
    this.refreshMenuButtons();
  }

  public hideMenu(): void {
    this.menuActive = false;
    this.menuOptions = [];
    this.menuButtons = [];
    this.menuOnCancel = undefined;
    document.getElementById('menu-overlay')?.classList.add('hidden');
  }

  private moveSelection(delta: number): void {
    if (!this.menuOptions.length) return;
    this.menuSelectedIndex =
      (this.menuSelectedIndex + delta + this.menuOptions.length) % this.menuOptions.length;
    this.refreshMenuButtons();
  }

  private triggerSelected(): void {
    const opt = this.menuOptions[this.menuSelectedIndex];
    opt?.action();
  }

  private refreshMenuButtons(): void {
    this.menuButtons.forEach((btn, idx) => {
      const selected = idx === this.menuSelectedIndex;
      btn.classList.toggle('selected', selected);
      btn.textContent = selected ? `▶ ${this.menuOptions[idx].label}` : this.menuOptions[idx].label;
    });
  }
}

export const gameUI = new GameUIController();
