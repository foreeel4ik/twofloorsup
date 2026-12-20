import Phaser from 'phaser';
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, PALETTE, PIXEL_FONT_SMALL } from '../config/gameConfig';
import type { DialogueLine } from '../data/narrative';
import { mobileControls } from '../../ui/MobileControls';
import { audioSystem } from './AudioSystem';

export interface DialogueDisplayOptions {
  autoAdvanceMs?: number;
  allowManualAdvance?: boolean;
  charDelayMs?: number;
}

export class DialogueSystem {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private boxBg: Phaser.GameObjects.Rectangle;
  private boxOuterBorder: Phaser.GameObjects.Rectangle;
  private boxInnerBorder: Phaser.GameObjects.Rectangle;
  private speakerTagBg: Phaser.GameObjects.Rectangle;
  private speakerText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private continueIndicator: Phaser.GameObjects.Text;
  private portrait: Phaser.GameObjects.Image | null = null;
  private onPostUpdate: () => void;

  private active = false;
  private typing = false;
  private currentFullText = '';
  private typeTimer?: Phaser.Time.TimerEvent;
  private autoTimer?: Phaser.Time.TimerEvent;
  private resolveLine?: () => void;
  private allowManual = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // Position all elements relative to viewport center so inverse camera-zoom scaling keeps exact screen coords
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const boxW = GAME_WIDTH - 28;
    const boxH = 58;
    const boxRelX = 0;
    const boxRelY = GAME_HEIGHT - boxH / 2 - 10 - cy;

    this.boxOuterBorder = scene.add.rectangle(
      boxRelX,
      boxRelY,
      boxW + 4,
      boxH + 4,
      PALETTE.softGold,
      0.96
    );
    this.boxInnerBorder = scene.add.rectangle(
      boxRelX,
      boxRelY,
      boxW + 2,
      boxH + 2,
      PALETTE.inkDark,
      1
    );
    this.boxBg = scene.add.rectangle(boxRelX, boxRelY, boxW, boxH, 0x0f1422, 0.94);

    this.speakerTagBg = scene.add
      .rectangle(26 - cx, boxRelY - boxH / 2 - 7, 94, 14, 0x161c2e, 0.98)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, PALETTE.softGold, 0.9);

    this.speakerText = scene.add
      .text(32 - cx, boxRelY - boxH / 2 - 7, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
        resolution: 4,
        padding: { top: 2, bottom: 2 },
      })
      .setOrigin(0, 0.5);

    this.bodyText = scene.add.text(28 - cx, boxRelY - 22, '', {
      fontFamily: PIXEL_FONT_SMALL,
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#f4eee1',
      resolution: 4,
      padding: { top: 2, bottom: 2, left: 1, right: 1 },
      wordWrap: { width: boxW - 24 },
      lineSpacing: 3,
    });

    this.continueIndicator = scene.add
      .text(boxRelX + boxW / 2 - 12, boxRelY + boxH / 2 - 9, '▼', {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
        resolution: 4,
      })
      .setOrigin(0.5);

    scene.tweens.add({
      targets: this.continueIndicator,
      y: this.continueIndicator.y + 2,
      duration: 420,
      yoyo: true,
      repeat: -1,
    });

    this.container = scene.add.container(cx, cy, [
      this.boxOuterBorder,
      this.boxInnerBorder,
      this.boxBg,
      this.speakerTagBg,
      this.speakerText,
      this.bodyText,
      this.continueIndicator,
    ]);
    this.container.setScrollFactor(0);
    this.container.setDepth(9000);
    this.container.setVisible(false);

    this.onPostUpdate = () => {
      if (!this.active || !this.container.active) return;
      const zoom = this.scene.cameras?.main?.zoom ?? 1;
      const inv = zoom > 0 ? 1 / zoom : 1;
      this.container.setScale(inv);
    };
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    });
  }

  public isActive(): boolean {
    return this.active;
  }

  public async playLines(lines: DialogueLine[], options: DialogueDisplayOptions = {}): Promise<void> {
    this.active = true;
    this.allowManual = options.allowManualAdvance ?? true;
    mobileControls.setDialogueMode(true);
    this.onPostUpdate();
    this.container.setVisible(true);

    for (const line of lines) {
      if (!this.active) break;
      await this.showSingleLine(line, options);
    }

    this.close();
  }

  public handleAdvanceInput(): void {
    if (!this.active || !this.allowManual) return;

    if (this.typing) {
      this.finishTypingImmediately();
      return;
    }

    audioSystem.playSfx('sfx_select', 1.15, 0.45);
    const done = this.resolveLine;
    this.resolveLine = undefined;
    done?.();
  }

  public close(): void {
    this.active = false;
    this.typing = false;
    mobileControls.setDialogueMode(false);
    this.typeTimer?.remove(false);
    this.autoTimer?.remove(false);
    this.typeTimer = undefined;
    this.autoTimer = undefined;
    if (this.container?.active) {
      this.container.setVisible(false);
    }
    if (this.portrait?.active) {
      this.portrait.destroy();
    }
    this.portrait = null;
    const done = this.resolveLine;
    this.resolveLine = undefined;
    done?.();
  }

  private showSingleLine(line: DialogueLine, options: DialogueDisplayOptions): Promise<void> {
    return new Promise<void>((resolve) => {
      this.resolveLine = resolve;
      this.typeTimer?.remove(false);
      this.autoTimer?.remove(false);
      this.onPostUpdate();

      const cx = GAME_WIDTH / 2;
      const cy = GAME_HEIGHT / 2;
      const boxW = GAME_WIDTH - 28;
      const boxRelY = GAME_HEIGHT - 39 - cy;

      // Update portrait
      if (this.portrait?.active) {
        this.portrait.destroy();
      }
      this.portrait = null;

      let textRelX = 24 - cx;
      let wrapW = boxW - 24;

      if (line.portraitKey && this.scene.textures.exists(line.portraitKey)) {
        this.portrait = this.scene.add.image(44 - cx, boxRelY, line.portraitKey).setOrigin(0.5);
        this.container.add(this.portrait);
        textRelX = 76 - cx;
        wrapW = boxW - 76;
      }

      // Speaker tag
      const hasSpeaker = Boolean(line.speaker);
      this.speakerTagBg.setVisible(hasSpeaker);
      this.speakerText.setVisible(hasSpeaker);
      if (hasSpeaker && line.speaker) {
        this.speakerText.setText(line.speaker);
        const tagW = Math.max(52, this.speakerText.width + 14);
        this.speakerTagBg.setSize(tagW, 14);
      }

      // Styling for thoughts vs speech vs narration
      const color =
        line.style === 'thought' ? '#cdd7f4' : line.style === 'narration' ? '#e2c799' : '#f4eee1';
      this.bodyText.setPosition(textRelX, boxRelY - 20);
      this.bodyText.setColor(color);
      this.bodyText.setWordWrapWidth(wrapW);
      this.bodyText.setText('');

      this.continueIndicator.setVisible(false);
      this.currentFullText = line.text;
      this.typing = true;

      let charIndex = 0;
      const charDelay = options.charDelayMs ?? 30;

      this.typeTimer = this.scene.time.addEvent({
        delay: charDelay,
        loop: true,
        callback: () => {
          charIndex += 1;
          this.bodyText.setText(this.currentFullText.slice(0, charIndex));

          const ch = this.currentFullText[charIndex - 1];
          if (ch && ch !== ' ' && charIndex % 2 === 1) {
            audioSystem.playSfx('sfx_blip', line.style === 'thought' ? 0.92 : 1.05, 0.45);
          }

          if (charIndex >= this.currentFullText.length) {
            this.onLineTyped(options.autoAdvanceMs);
          }
        },
      });
    });
  }

  private finishTypingImmediately(): void {
    this.typeTimer?.remove(false);
    this.typeTimer = undefined;
    this.bodyText.setText(this.currentFullText);
    this.onLineTyped(undefined);
  }

  private onLineTyped(autoAdvanceMs?: number): void {
    this.typing = false;
    this.typeTimer?.remove(false);
    this.typeTimer = undefined;

    if (autoAdvanceMs !== undefined) {
      this.autoTimer = this.scene.time.delayedCall(autoAdvanceMs, () => {
        const done = this.resolveLine;
        this.resolveLine = undefined;
        done?.();
      });
    } else if (this.allowManual) {
      this.continueIndicator.setVisible(true);
    }
  }
}
