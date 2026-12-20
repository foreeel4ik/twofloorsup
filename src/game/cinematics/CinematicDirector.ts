import Phaser from 'phaser';
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';

export class CinematicCancelledError extends Error {
  constructor() {
    super('Cinematic cancelled');
    this.name = 'CinematicCancelledError';
  }
}

/**
 * Reusable async cinematic sequence controller.
 * Provides safe timed waits, camera pans, zooms, fades, and subtle captions
 * that abort cleanly if a replay is skipped or the scene shuts down.
 */
export class CinematicDirector {
  private scene: Phaser.Scene;
  private cancelled = false;
  private activeTimers: Phaser.Time.TimerEvent[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public cancel(): void {
    this.cancelled = true;
    for (const t of this.activeTimers) {
      t.remove(false);
    }
    this.activeTimers = [];
  }

  public assertActive(): void {
    const status = this.scene.sys?.settings?.status;
    const stopped =
      status === Phaser.Scenes.SHUTDOWN ||
      status === Phaser.Scenes.DESTROYED ||
      status === Phaser.Scenes.SLEEPING;
    if (this.cancelled || !this.scene.sys || stopped) {
      throw new CinematicCancelledError();
    }
  }

  public wait(ms: number): Promise<void> {
    this.assertActive();
    return new Promise<void>((resolve, reject) => {
      const timer = this.scene.time.delayedCall(ms, () => {
        if (this.cancelled) {
          reject(new CinematicCancelledError());
        } else {
          resolve();
        }
      });
      this.activeTimers.push(timer);
    });
  }

  public fadeOut(durationMs = 600, r = 9, g = 11, b = 18): Promise<void> {
    this.assertActive();
    const cam = this.scene.cameras.main;
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.cancelled) reject(new CinematicCancelledError());
        else resolve();
      };
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, finish);
      const fallback = this.scene.time.delayedCall(durationMs + 180, finish);
      this.activeTimers.push(fallback);
      cam.fadeOut(durationMs, r, g, b);
    });
  }

  public fadeIn(durationMs = 600, r = 9, g = 11, b = 18): Promise<void> {
    this.assertActive();
    const cam = this.scene.cameras.main;
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.cancelled) reject(new CinematicCancelledError());
        else resolve();
      };
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, finish);
      const fallback = this.scene.time.delayedCall(durationMs + 180, finish);
      this.activeTimers.push(fallback);
      cam.fadeIn(durationMs, r, g, b);
    });
  }

  public panTo(x: number, y: number, durationMs = 1200, ease = 'Sine.easeInOut'): Promise<void> {
    this.assertActive();
    const cam = this.scene.cameras.main;
    cam.stopFollow();
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.cancelled) reject(new CinematicCancelledError());
        else resolve();
      };
      cam.once(Phaser.Cameras.Scene2D.Events.PAN_COMPLETE, finish);
      const fallback = this.scene.time.delayedCall(durationMs + 200, finish);
      this.activeTimers.push(fallback);
      cam.pan(x, y, durationMs, ease, true);
    });
  }

  public zoomTo(zoom: number, durationMs = 1200, ease = 'Sine.easeInOut'): Promise<void> {
    this.assertActive();
    const cam = this.scene.cameras.main;
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.cancelled) reject(new CinematicCancelledError());
        else resolve();
      };
      cam.once(Phaser.Cameras.Scene2D.Events.ZOOM_COMPLETE, finish);
      const fallback = this.scene.time.delayedCall(durationMs + 200, finish);
      this.activeTimers.push(fallback);
      cam.zoomTo(zoom, durationMs, ease, true);
    });
  }

  public showBanner(text: string, durationMs = 2000, y = 24): void {
    if (this.cancelled) return;
    const label = this.scene.add
      .text(GAME_WIDTH / 2, y, text, {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
        resolution: 3,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(8500);

    const bg = this.scene.add
      .rectangle(GAME_WIDTH / 2, y, label.width + 20, 17, 0x0b0e18, 0.84)
      .setStrokeStyle(1, 0xe2c799, 0.72)
      .setScrollFactor(0)
      .setDepth(8499);

    label.setAlpha(0);
    bg.setAlpha(0);

    this.scene.tweens.add({
      targets: [bg, label],
      alpha: 1,
      duration: 380,
      onComplete: () => {
        const t = this.scene.time.delayedCall(durationMs, () => {
          if (!label.active) return;
          this.scene.tweens.add({
            targets: [bg, label],
            alpha: 0,
            duration: 450,
            onComplete: () => {
              bg.destroy();
              label.destroy();
            },
          });
        });
        this.activeTimers.push(t);
      },
    });
  }

  public async showTitleCard(
    mainText: string,
    subText: string,
    holdMs = 2400,
    mainSize = '15px'
  ): Promise<void> {
    this.assertActive();

    const backdrop = this.scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090b12, 1)
      .setScrollFactor(0)
      .setDepth(9500)
      .setAlpha(0);

    const main = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 12, mainText, {
        fontFamily: FONT_FAMILY,
        fontSize: mainSize,
        color: '#f4eee1',
        resolution: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9502)
      .setAlpha(0);

    const rule = this.scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 5, 148, 1, 0xf2b866, 0.85)
      .setScrollFactor(0)
      .setDepth(9502)
      .setAlpha(0);

    const sub = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 18, subText, {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
        resolution: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9502)
      .setAlpha(0);

    this.scene.tweens.add({ targets: backdrop, alpha: 1, duration: 700 });
    await this.wait(480);
    this.scene.tweens.add({ targets: main, alpha: 1, duration: 800 });
    await this.wait(500);
    this.scene.tweens.add({ targets: [rule, sub], alpha: 1, duration: 700 });
    await this.wait(holdMs);

    this.scene.tweens.add({
      targets: [main, rule, sub],
      alpha: 0,
      duration: 650,
    });
    await this.wait(700);
    if (backdrop.active) backdrop.destroy();
    if (main.active) main.destroy();
    if (rule.active) rule.destroy();
    if (sub.active) sub.destroy();
  }
}
