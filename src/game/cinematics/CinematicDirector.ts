import Phaser from 'phaser';
import { gameUI } from '../../ui/GameUI';

export class CinematicCancelledError extends Error {
  constructor() {
    super('Cinematic cancelled');
    this.name = 'CinematicCancelledError';
  }
}

/**
 * Reusable async cinematic sequence controller.
 * Provides safe timed waits, camera pans, zooms, fades, and crisp native-DPI banners/title cards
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
    gameUI.hideBanner();
    gameUI.hideTitleCard();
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

  public showBanner(text: string, durationMs = 2200): void {
    if (this.cancelled) return;
    gameUI.showBanner(text, durationMs);
  }

  public async showTitleCard(
    mainText: string,
    subText: string,
    holdMs = 2300
  ): Promise<void> {
    this.assertActive();
    gameUI.hideBanner();
    gameUI.showTitleCardElements(mainText, subText);
    await this.wait(450);
    gameUI.setTitleCardStage('main');
    await this.wait(500);
    gameUI.setTitleCardStage('sub');
    await this.wait(holdMs);
    gameUI.setTitleCardStage('fadeout');
    await this.wait(650);
    gameUI.hideTitleCard();
  }
}
