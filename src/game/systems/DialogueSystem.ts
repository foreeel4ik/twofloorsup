import Phaser from 'phaser';
import type { DialogueLine } from '../data/narrative';
import { mobileControls } from '../../ui/MobileControls';
import { audioSystem } from './AudioSystem';

export interface DialogueDisplayOptions {
  autoAdvanceMs?: number;
  allowManualAdvance?: boolean;
  charDelayMs?: number;
}

/**
 * Razor-sharp native-DPI retro RPG DialogueSystem.
 * Renders Cyrillic dialogue text at full screen resolution over the Phaser canvas
 * (so lowercase letters like "а" are crystal clear on every desktop & phone),
 * displays pixel portraits via Phaser getBase64(), and auto-hides the mobile joystick.
 */
export class DialogueSystem {
  private scene: Phaser.Scene;

  private active = false;
  private typing = false;
  private currentFullText = '';
  private typeTimer?: Phaser.Time.TimerEvent;
  private autoTimer?: Phaser.Time.TimerEvent;
  private resolveLine?: () => void;
  private allowManual = true;
  private clickHandler: () => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.clickHandler = () => {
      this.handleAdvanceInput();
    };

    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.close();
    });
  }

  public isActive(): boolean {
    return this.active;
  }

  public async playLines(lines: DialogueLine[], options: DialogueDisplayOptions = {}): Promise<void> {
    this.active = true;
    this.allowManual = options.allowManualAdvance ?? true;
    mobileControls.setDialogueMode(true);

    const overlay = document.getElementById('dialogue-overlay');
    const box = document.getElementById('dlg-box');
    overlay?.classList.remove('hidden');
    if (overlay) {
      overlay.style.pointerEvents = this.allowManual ? 'auto' : 'none';
    }
    box?.addEventListener('click', this.clickHandler);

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

    const overlay = document.getElementById('dialogue-overlay');
    const box = document.getElementById('dlg-box');
    box?.removeEventListener('click', this.clickHandler);
    overlay?.classList.add('hidden');

    const done = this.resolveLine;
    this.resolveLine = undefined;
    done?.();
  }

  private showSingleLine(line: DialogueLine, options: DialogueDisplayOptions): Promise<void> {
    return new Promise<void>((resolve) => {
      this.resolveLine = resolve;
      this.typeTimer?.remove(false);
      this.autoTimer?.remove(false);

      const speakerEl = document.getElementById('dlg-speaker');
      const portraitEl = document.getElementById('dlg-portrait') as HTMLImageElement | null;
      const bodyEl = document.getElementById('dlg-body');
      const nextEl = document.getElementById('dlg-next');

      if (speakerEl) {
        const hasSpeaker = Boolean(line.speaker);
        speakerEl.textContent = line.speaker ?? '';
        speakerEl.classList.toggle('hidden', !hasSpeaker);
      }

      if (portraitEl) {
        if (line.portraitKey && this.scene.textures.exists(line.portraitKey)) {
          portraitEl.src = this.scene.textures.getBase64(line.portraitKey);
          portraitEl.alt = line.speaker ?? '';
          portraitEl.classList.remove('hidden');
        } else {
          portraitEl.classList.add('hidden');
        }
      }

      if (bodyEl) {
        bodyEl.className = `dlg-body style-${line.style ?? 'speech'}`;
        bodyEl.textContent = '';
      }

      nextEl?.classList.add('hidden');

      this.currentFullText = line.text;
      this.typing = true;

      let charIndex = 0;
      const charDelay = options.charDelayMs ?? 26;

      this.typeTimer = this.scene.time.addEvent({
        delay: charDelay,
        loop: true,
        callback: () => {
          charIndex += 1;
          if (bodyEl) {
            bodyEl.textContent = this.currentFullText.slice(0, charIndex);
          }

          const ch = this.currentFullText[charIndex - 1];
          if (ch && ch !== ' ' && charIndex % 2 === 1) {
            audioSystem.playSfx('sfx_blip', line.style === 'thought' ? 0.92 : 1.05, 0.42);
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
    const bodyEl = document.getElementById('dlg-body');
    if (bodyEl) {
      bodyEl.textContent = this.currentFullText;
    }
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
      document.getElementById('dlg-next')?.classList.remove('hidden');
    }
  }
}
