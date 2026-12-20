import Phaser from 'phaser';
import { FONT_FAMILY } from '../config/gameConfig';
import { audioSystem, type SfxKey } from '../systems/AudioSystem';
import {
  characterAppearanceSystem,
  type CharacterId,
  type Direction,
} from '../systems/CharacterAppearanceSystem';

export interface CharacterSpawnOptions {
  scene: Phaser.Scene;
  characterId: CharacterId;
  x: number;
  y: number;
  facing?: Direction;
  outfitId?: string;
  enablePhysics?: boolean;
}

export class CharacterEntity {
  public readonly scene: Phaser.Scene;
  public readonly characterId: CharacterId;
  public readonly sprite: Phaser.GameObjects.Sprite;
  public textureKey: string;
  public facing: Direction;

  private labelContainer?: Phaser.GameObjects.Container;
  private reactionContainer?: Phaser.GameObjects.Container;
  private activeMoveTween?: Phaser.Tweens.Tween;
  private stepTimer?: Phaser.Time.TimerEvent;

  constructor(options: CharacterSpawnOptions) {
    this.scene = options.scene;
    this.characterId = options.characterId;
    this.facing = options.facing ?? 'down';

    const outfit = characterAppearanceSystem.resolveOutfit(options.characterId, options.outfitId);
    this.textureKey = outfit.textureKey;
    characterAppearanceSystem.ensureAnimations(this.scene.anims, this.textureKey);

    if (options.enablePhysics) {
      const physSprite = this.scene.physics.add.sprite(options.x, options.y, this.textureKey, 0);
      physSprite.setOrigin(0.5, 0.88);
      const body = physSprite.body as Phaser.Physics.Arcade.Body;
      body.setSize(12, 8);
      body.setOffset(6, 22);
      this.sprite = physSprite;
    } else {
      this.sprite = this.scene.add.sprite(options.x, options.y, this.textureKey, 0);
      this.sprite.setOrigin(0.5, 0.88);
    }

    this.playIdle(this.facing);
    this.syncDepth();
  }

  public setOutfit(outfitId: string): void {
    const outfit = characterAppearanceSystem.resolveOutfit(this.characterId, outfitId);
    this.textureKey = outfit.textureKey;
    characterAppearanceSystem.ensureAnimations(this.scene.anims, this.textureKey);
    this.playIdle(this.facing);
  }

  public playIdle(dir: Direction = this.facing): void {
    this.facing = dir;
    this.sprite.anims.play(`${this.textureKey}_idle_${dir}`, true);
  }

  public playWalk(dir: Direction): void {
    this.facing = dir;
    this.sprite.anims.play(`${this.textureKey}_walk_${dir}`, true);
  }

  public syncDepth(): void {
    this.sprite.setDepth(Math.round(this.sprite.y));
    if (this.labelContainer) {
      this.labelContainer.setPosition(Math.round(this.sprite.x), Math.round(this.sprite.y - 34));
      this.labelContainer.setDepth(5000);
    }
    if (this.reactionContainer) {
      this.reactionContainer.setPosition(Math.round(this.sprite.x), Math.round(this.sprite.y - 35));
      this.reactionContainer.setDepth(5100);
    }
  }

  public stopMovement(playIdleAfter = true): void {
    this.activeMoveTween?.stop();
    this.activeMoveTween = undefined;
    this.stepTimer?.remove(false);
    this.stepTimer = undefined;
    if (playIdleAfter && this.sprite?.active && this.sprite.anims) {
      this.playIdle(this.facing);
    }
  }

  public walkTo(
    targetX: number,
    targetY: number,
    speedPxPerSec = 52,
    stepSfx?: SfxKey,
    forcedDir?: Direction
  ): Promise<void> {
    this.stopMovement();

    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) {
      this.sprite.setPosition(targetX, targetY);
      this.syncDepth();
      return Promise.resolve();
    }

    const dir: Direction =
      forcedDir ??
      (Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up');
    this.playWalk(dir);

    const duration = Math.max(80, Math.round((distance / speedPxPerSec) * 1000));

    if (stepSfx) {
      this.stepTimer = this.scene.time.addEvent({
        delay: 250,
        loop: true,
        callback: () => {
          audioSystem.playSfx(stepSfx, 0.94 + Math.random() * 0.12, 0.42);
        },
      });
    }

    return new Promise<void>((resolve) => {
      this.activeMoveTween = this.scene.tweens.add({
        targets: this.sprite,
        x: targetX,
        y: targetY,
        duration,
        ease: 'Linear',
        onUpdate: () => {
          this.syncDepth();
        },
        onComplete: () => {
          this.stepTimer?.remove(false);
          this.stepTimer = undefined;
          this.activeMoveTween = undefined;
          this.playIdle(dir);
          this.syncDepth();
          resolve();
        },
      });
    });
  }

  public async walkPath(
    waypoints: Array<{ x: number; y: number; forcedDir?: Direction }>,
    speedPxPerSec = 52,
    stepSfx?: SfxKey
  ): Promise<void> {
    for (const wp of waypoints) {
      if (!this.sprite.active) return;
      await this.walkTo(wp.x, wp.y, speedPxPerSec, stepSfx, wp.forcedDir);
    }
  }

  /**
   * Subtle retro pixel-art floating label (e.g. UNAY introduction label).
   */
  public showFloatingLabel(text: string, durationMs = 2600): void {
    this.labelContainer?.destroy();

    const labelText = this.scene.add
      .text(0, 0, text, {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f4eee1',
        resolution: 3,
      })
      .setOrigin(0.5);

    const padW = labelText.width + 10;
    const bg = this.scene.add
      .rectangle(0, 0, padW, 13, 0x101424, 0.88)
      .setStrokeStyle(1, 0xe2c799, 0.9);

    this.labelContainer = this.scene.add.container(this.sprite.x, this.sprite.y - 34, [bg, labelText]);
    this.labelContainer.setDepth(5000);
    this.labelContainer.setAlpha(0);

    this.scene.tweens.add({
      targets: this.labelContainer,
      alpha: 1,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.scene.time.delayedCall(durationMs, () => {
          if (!this.labelContainer?.active) return;
          this.scene.tweens.add({
            targets: this.labelContainer,
            alpha: 0,
            duration: 500,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.labelContainer?.destroy();
              this.labelContainer = undefined;
            },
          });
        });
      },
    });
  }

  /**
   * Expressive small retro reaction bubble (e.g. "!" or "..." during First Sight).
   */
  public showReactionBubble(symbol: string, durationMs = 1200): void {
    this.reactionContainer?.destroy();

    const bg = this.scene.add
      .rectangle(0, 0, 14, 14, 0xf4eee1, 0.96)
      .setStrokeStyle(1, 0x141624, 1);
    const txt = this.scene.add
      .text(0, 0, symbol, {
        fontFamily: FONT_FAMILY,
        fontSize: '8px',
        color: '#1b1e30',
      })
      .setOrigin(0.5);

    this.reactionContainer = this.scene.add.container(this.sprite.x, this.sprite.y - 35, [bg, txt]);
    this.reactionContainer.setDepth(5100);
    this.reactionContainer.setScale(0.2);

    this.scene.tweens.add({
      targets: this.reactionContainer,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.time.delayedCall(durationMs, () => {
          if (!this.reactionContainer?.active) return;
          this.scene.tweens.add({
            targets: this.reactionContainer,
            alpha: 0,
            duration: 280,
            onComplete: () => {
              this.reactionContainer?.destroy();
              this.reactionContainer = undefined;
            },
          });
        });
      },
    });
  }

  public destroy(): void {
    this.stopMovement(false);
    if (this.labelContainer?.active) this.labelContainer.destroy();
    this.labelContainer = undefined;
    if (this.reactionContainer?.active) this.reactionContainer.destroy();
    this.reactionContainer = undefined;
    if (this.sprite?.active) this.sprite.destroy();
  }
}
