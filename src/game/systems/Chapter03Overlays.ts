import Phaser from 'phaser';
import { audioSystem } from './AudioSystem';
import { mobileControls } from '../../ui/MobileControls';

export interface MontageStage {
  dateLabel: string;
  clockText: string;
  statusText: string;
  caption: string;
  burstCount: number;
}

export interface ArtMomentOptions {
  textureKey: string;
  kicker: string;
  caption: string;
  subcaption: string;
  buttonLabel?: string;
  posterAspect?: boolean;
}

/**
 * Chapter 03 UI Overlays:
 * 1) Month-Long Endless Texting Montage (abstract pixel message bars — NO message content!)
 * 2) Pixel-Art Close-Up Modal (e.g. comparing hands outside Park Bulvar, FNAF movie poster)
 */
export class Chapter03Overlays {
  private scene: Phaser.Scene;
  private activeTimers: Phaser.Time.TimerEvent[] = [];
  private closed = false;
  private artCleanup: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public closeAll(): void {
    this.closed = true;
    for (const t of this.activeTimers) {
      t.remove(false);
    }
    this.activeTimers = [];

    const montageEl = document.getElementById('montage-overlay');
    const streamEl = document.getElementById('montage-stream');
    if (montageEl) {
      montageEl.classList.remove('visible');
      montageEl.classList.add('hidden');
    }
    if (streamEl) {
      streamEl.innerHTML = '';
    }

    if (this.artCleanup) {
      this.artCleanup();
      this.artCleanup = null;
    }
    const artEl = document.getElementById('art-moment-overlay');
    if (artEl) {
      artEl.classList.add('hidden');
    }
    mobileControls.setModalHidden(false);
  }

  private wait(ms: number, isCancelled?: () => boolean): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (this.closed || isCancelled?.()) {
        resolve(false);
        return;
      }
      const t = this.scene.time.delayedCall(ms, () => {
        resolve(!this.closed && !isCancelled?.());
      });
      this.activeTimers.push(t);
    });
  }

  /**
   * Plays a month-long endless texting montage WITHOUT showing any message content —
   * pure abstract pixel bars, voice-note waves, typing statuses, and advancing dates
   * from November up to December 7.
   */
  public async playMonthTextingMontage(
    stages: MontageStage[],
    avatarKey: string,
    isCancelled?: () => boolean
  ): Promise<void> {
    this.closeAll();
    this.closed = false;
    mobileControls.setModalHidden(true);

    const overlay = document.getElementById('montage-overlay');
    const avatarEl = document.getElementById('montage-avatar') as HTMLImageElement | null;
    const dateEl = document.getElementById('montage-date-label');
    const clockEl = document.getElementById('montage-time-pill');
    const statusEl = document.getElementById('montage-status');
    const counterEl = document.getElementById('montage-counter');
    const streamEl = document.getElementById('montage-stream');
    const captionEl = document.getElementById('montage-caption');

    if (!overlay || !streamEl) return;

    if (avatarEl) {
      avatarEl.src = this.scene.textures.exists(avatarKey)
        ? this.scene.textures.getBase64(avatarKey)
        : 'assets/characters/girlfriend/portrait_mall_pink.png';
    }

    streamEl.innerHTML = '';
    overlay.classList.remove('hidden');
    void overlay.offsetWidth;
    overlay.classList.add('visible');

    let totalMsgs = 0;
    const widths = [
      [88, 62],
      [112],
      [74, 96, 48],
      [124, 54],
      [64],
      [98, 84],
    ];
    const reactIcons = ['', '', '♥', '', '✨', ''];

    if (!(await this.wait(420, isCancelled))) return;

    for (let sIdx = 0; sIdx < stages.length; sIdx++) {
      const stage = stages[sIdx];
      if (dateEl) dateEl.textContent = stage.dateLabel;
      if (clockEl) clockEl.textContent = stage.clockText;
      if (statusEl) statusEl.textContent = stage.statusText;
      if (captionEl) captionEl.textContent = stage.caption;

      for (let i = 0; i < stage.burstCount; i++) {
        if (!(await this.wait(i === 0 ? 320 : 210, isCancelled))) return;
        totalMsgs += 1 + Math.floor((sIdx + 1) * 18 + i * 7);
        if (counterEl) {
          counterEl.textContent = totalMsgs > 999 ? '999+ СООБЩ.' : `${totalMsgs} СООБЩ.`;
        }

        const isMe = (sIdx + i) % 2 === 0;
        const isVoice = (sIdx * 3 + i) % 5 === 2;
        const row = document.createElement('div');
        row.className = `montage-bubble-row ${isMe ? 'me' : 'ayla'}`;

        const bubble = document.createElement('div');
        bubble.className = 'montage-bubble';

        if (isVoice) {
          const wave = document.createElement('div');
          wave.className = 'montage-wave';
          const heights = [5, 11, 7, 13, 9, 6, 12, 8, 10, 5, 9, 6];
          for (const h of heights) {
            const bar = document.createElement('span');
            bar.style.height = `${h}px`;
            wave.appendChild(bar);
          }
          bubble.appendChild(wave);
        } else {
          const pattern = widths[(sIdx * 4 + i) % widths.length];
          for (const w of pattern) {
            const bar = document.createElement('div');
            bar.className = 'montage-bar';
            bar.style.width = `${w}px`;
            bubble.appendChild(bar);
          }
        }

        const meta = document.createElement('div');
        meta.className = 'montage-meta-dots';
        const react = reactIcons[(sIdx + i) % reactIcons.length];
        meta.innerHTML = `<span>${react}</span><span>${isMe ? '✓✓' : '••'}</span>`;
        bubble.appendChild(meta);

        row.appendChild(bubble);
        streamEl.appendChild(row);

        // Keep only the latest 7 bubbles visible so the chat scrolls crisply like a montage!
        while (streamEl.children.length > 7) {
          streamEl.removeChild(streamEl.firstElementChild!);
        }

        const pitch = 0.94 + ((sIdx + i) % 4) * 0.06;
        audioSystem.playSfx(isMe ? 'sfx_msg_send' : 'sfx_msg_recv', pitch, 0.34);

        requestAnimationFrame(() => {
          row.classList.add('show');
        });
      }

      if (!(await this.wait(640, isCancelled))) return;
    }

    if (!(await this.wait(950, isCancelled))) return;

    overlay.classList.remove('visible');
    await this.wait(420, isCancelled);
    this.closeAll();
  }

  /**
   * Displays a crisp framed pixel-art close-up modal (e.g. comparing hands outside Park Bulvar).
   */
  public showArtMoment(opts: ArtMomentOptions): Promise<void> {
    return new Promise<void>((resolve) => {
      const overlay = document.getElementById('art-moment-overlay');
      const kickerEl = document.getElementById('art-moment-kicker');
      const frameEl = document.getElementById('art-moment-frame');
      const imgEl = document.getElementById('art-moment-img') as HTMLImageElement | null;
      const captionEl = document.getElementById('art-moment-caption');
      const subEl = document.getElementById('art-moment-sub');
      const closeBtn = document.getElementById('art-moment-close');

      if (!overlay || !imgEl || !closeBtn) {
        resolve();
        return;
      }

      mobileControls.setModalHidden(true);
      if (kickerEl) kickerEl.textContent = opts.kicker;
      if (captionEl) captionEl.textContent = opts.caption;
      if (subEl) subEl.textContent = opts.subcaption;
      closeBtn.textContent = opts.buttonLabel ?? 'ПРОДОЛЖИТЬ';

      if (frameEl) {
        frameEl.classList.toggle('poster', Boolean(opts.posterAspect));
      }

      imgEl.src = this.scene.textures.exists(opts.textureKey)
        ? this.scene.textures.getBase64(opts.textureKey)
        : '';
      imgEl.alt = opts.caption;

      overlay.classList.remove('hidden');

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        cleanup();
        overlay.classList.add('hidden');
        mobileControls.setModalHidden(false);
        audioSystem.playSfx('sfx_select', 1.0, 0.7);
        resolve();
      };

      const onKey = (ev: KeyboardEvent) => {
        if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'KeyE' || ev.code === 'Escape') {
          ev.preventDefault();
          finish();
        }
      };

      const onBackdrop = (ev: MouseEvent) => {
        if (ev.target === overlay) finish();
      };

      const cleanup = () => {
        closeBtn.removeEventListener('click', finish);
        overlay.removeEventListener('click', onBackdrop);
        window.removeEventListener('keydown', onKey);
        this.artCleanup = null;
      };

      this.artCleanup = cleanup;
      closeBtn.addEventListener('click', finish);
      overlay.addEventListener('click', onBackdrop);
      window.addEventListener('keydown', onKey);
    });
  }
}
