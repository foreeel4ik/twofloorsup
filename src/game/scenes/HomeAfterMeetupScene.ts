import Phaser from 'phaser';
import {
  FONT_FAMILY,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  PIXEL_FONT_SMALL,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { CinematicCancelledError, CinematicDirector } from '../cinematics/CinematicDirector';
import { buildBedroomMap } from '../data/maps/phase01Maps';
import { getNarrative } from '../data/narrative';
import { audioSystem } from '../systems/AudioSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { TelegramOverlay } from '../systems/TelegramOverlay';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { mobileControls } from '../../ui/MobileControls';

/**
 * PHASE 01 EPILOGUE — 2 НОЯБРЯ 2025 (ДОМА В КРОВАТИ)
 *
 * Protagonist lies in bed at home thinking about the meetup,
 * opens Telegram on November 2, 2025, and sends Ayla the real messages
 * ("приятно было познакомиться...", "все было шикарно...", voice reply,
 * "вы все очень красивые йоу , лучшая сходка в моей жизни").
 * Closes with "С этого дня мы начали общаться каждый день." and Phase 01 end card.
 */
export class HomeAfterMeetupScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private telegram!: TelegramOverlay;
  private mapBuilt?: BuiltTilemap;
  private endButtons: Array<{ label: string; text: Phaser.GameObjects.Text; action: () => void }> =
    [];
  private endIdx = 0;
  private endCardActive = false;

  constructor() {
    super(SCENE_KEYS.HOME_AFTER_MEETUP);
  }

  public create(): void {
    mobileControls.setEnabled(false);
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.telegram = new TelegramOverlay(this);
    this.endButtons = [];
    this.endIdx = 0;
    this.endCardActive = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.director.cancel();
      this.dialogue.close();
      this.telegram.close();
      try {
        this.mapBuilt?.destroy();
      } catch {
        // Already destroyed on shutdown
      }
      this.mapBuilt = undefined;
    });

    this.time.delayedCall(20, () => {
      void this.runEpilogueSequence();
    });
  }

  private async runEpilogueSequence(): Promise<void> {
    try {
      const nar = getNarrative();
      const epi = nar.epilogueNov2;

      this.mapBuilt = buildPhaserMap(this, buildBedroomMap('day'), { withPhysicsColliders: false });

      // Animated protagonist lying in bed holding his glowing phone
      if (!this.anims.exists('hero_in_bed_anim')) {
        this.anims.create({
          key: 'hero_in_bed_anim',
          frames: [
            { key: 'protagonist_in_bed', frame: 0 },
            { key: 'protagonist_in_bed', frame: 1 },
          ],
          frameRate: 2.2,
          repeat: -1,
        });
      }

      const bedSprite = this.add
        .sprite(15 * TILE_SIZE, 5 * TILE_SIZE, 'protagonist_in_bed', 0)
        .setDepth(200);
      bedSprite.anims.play('hero_in_bed_anim');

      // Soft blue phone screen glow above the bed
      const phoneGlow = this.add
        .circle(bedSprite.x, bedSprite.y + 4, 24, 0x8cc9ff, 0.16)
        .setDepth(4250)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: phoneGlow,
        alpha: 0.28,
        duration: 1100,
        yoyo: true,
        repeat: -1,
      });

      // Cinema letterbox bars
      const lbTop = this.add
        .rectangle(GAME_WIDTH / 2, 7, GAME_WIDTH, 14, 0x06070d, 0.94)
        .setScrollFactor(0)
        .setDepth(8200);
      const lbBot = this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 7, GAME_WIDTH, 14, 0x06070d, 0.94)
        .setScrollFactor(0)
        .setDepth(8200);

      const cam = this.cameras.main;
      cam.setBounds(0, 0, this.mapBuilt.worldWidth, this.mapBuilt.worldHeight);
      cam.centerOn(13 * TILE_SIZE, 6.4 * TILE_SIZE);

      audioSystem.playBgm('bgm_first_sight', 1100, 0.42);
      await this.director.fadeIn(800);

      // Date badge banner: "2 НОЯБРЯ 2025 — ДОМА"
      this.director.showBanner(epi.roomCaption, 2800, 26);

      // Gently pan/zoom slightly closer to him lying in bed
      await Promise.all([
        this.director.panTo(14.5 * TILE_SIZE, 5.8 * TILE_SIZE, 1300, 'Sine.easeInOut'),
        this.director.zoomTo(1.22, 1300, 'Sine.easeInOut'),
      ]);
      this.director.assertActive();

      // Inner thoughts lying in bed
      await this.dialogue.playLines(epi.thoughtsInBed, {
        allowManualAdvance: false,
        autoAdvanceMs: 1500,
        charDelayMs: 28,
      });
      this.director.assertActive();

      // Zoom cleanly to 1.0 right before opening the crisp 8-bit Telegram screen
      await this.director.zoomTo(1.0, 500, 'Sine.easeOut');
      this.director.assertActive();

      // Play the authentic November 2, 2025 Telegram exchange with Ayla!
      await this.telegram.playSequence({
        dateBadge: epi.dateBadge,
        contactName: epi.chatHeaderName,
        contactStatus: epi.chatHeaderStatus,
        avatarKey: 'portrait_girlfriend_ch01',
        messages: epi.messages,
        holdAfterLastMs: 2800,
        isCancelled: () => !this.sys.isActive(),
      });
      this.director.assertActive();

      // Closing warm reflection
      await this.dialogue.playLines(epi.closingThought, {
        allowManualAdvance: false,
        autoAdvanceMs: 2000,
        charDelayMs: 30,
      });
      this.director.assertActive();

      saveSystem.markEpilogueCompleted();

      // Hide letterbox and show interactive Phase 01 Finale Screen
      lbTop.setAlpha(0);
      lbBot.setAlpha(0);
      this.showPhase01Finale();
    } catch (err) {
      if (err instanceof CinematicCancelledError) return;
      throw err;
    }
  }

  private showPhase01Finale(): void {
    const epi = getNarrative().epilogueNov2;

    const backdrop = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090b12, 1)
      .setScrollFactor(0)
      .setDepth(9400)
      .setAlpha(0);

    const quote = this.add
      .text(GAME_WIDTH / 2, 46, epi.dailyTalkCaption, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#e2c799',
        resolution: 4,
        padding: { top: 2, bottom: 2 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9402)
      .setAlpha(0);

    const mainTitle = this.add
      .text(GAME_WIDTH / 2, 76, epi.endCardMain, {
        fontFamily: FONT_FAMILY,
        fontSize: '15px',
        color: '#f4eee1',
        resolution: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9402)
      .setAlpha(0);

    const rule = this.add
      .rectangle(GAME_WIDTH / 2, 92, 178, 1, 0xf2b866, 0.85)
      .setScrollFactor(0)
      .setDepth(9402)
      .setAlpha(0);

    const subTitle = this.add
      .text(GAME_WIDTH / 2, 107, epi.endCardSub, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f2b866',
        resolution: 4,
        padding: { top: 2, bottom: 2 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9402)
      .setAlpha(0);

    const actions = [
      {
        label: epi.btnBackToRoom,
        action: () => this.scene.start(SCENE_KEYS.FIRST_PLAYABLE),
      },
      {
        label: epi.btnReplayAll,
        action: () => this.scene.start(SCENE_KEYS.FIRST_MEETING),
      },
      {
        label: epi.btnMainMenu,
        action: () => this.scene.start(SCENE_KEYS.MAIN_MENU),
      },
    ];

    this.endButtons = [];
    const btnObjs: Phaser.GameObjects.Text[] = [];

    actions.forEach((a, idx) => {
      const y = 136 + idx * 20;
      const txt = this.add
        .text(GAME_WIDTH / 2, y, a.label, {
          fontFamily: FONT_FAMILY,
          fontSize: '7px',
          color: '#cfd6ea',
          resolution: 3,
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(9405)
        .setAlpha(0)
        .setInteractive({ useHandCursor: true });

      txt.on('pointerover', () => {
        this.endIdx = idx;
        this.refreshEndSelection();
      });
      txt.on('pointerdown', () => {
        audioSystem.playSfx('sfx_select');
        a.action();
      });

      this.endButtons.push({ label: a.label, text: txt, action: a.action });
      btnObjs.push(txt);
    });

    this.tweens.add({ targets: backdrop, alpha: 1, duration: 700 });
    this.tweens.add({ targets: quote, alpha: 1, duration: 900, delay: 400 });
    this.tweens.add({ targets: [mainTitle, rule, subTitle], alpha: 1, duration: 900, delay: 1100 });
    this.tweens.add({
      targets: btnObjs,
      alpha: 1,
      duration: 600,
      delay: 1700,
      onComplete: () => {
        this.endCardActive = true;
        this.refreshEndSelection();
      },
    });

    this.input.keyboard?.on('keydown-UP', () => this.moveEndCursor(-1));
    this.input.keyboard?.on('keydown-W', () => this.moveEndCursor(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveEndCursor(1));
    this.input.keyboard?.on('keydown-S', () => this.moveEndCursor(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.confirmEndCursor());
    this.input.keyboard?.on('keydown-SPACE', () => this.confirmEndCursor());
  }

  private moveEndCursor(delta: number): void {
    if (!this.endCardActive) return;
    this.endIdx = (this.endIdx + delta + this.endButtons.length) % this.endButtons.length;
    audioSystem.playSfx('sfx_blip', 1.1, 0.4);
    this.refreshEndSelection();
  }

  private confirmEndCursor(): void {
    if (!this.endCardActive) return;
    audioSystem.playSfx('sfx_select');
    this.endButtons[this.endIdx]?.action();
  }

  private refreshEndSelection(): void {
    this.endButtons.forEach((b, idx) => {
      b.text.setColor(idx === this.endIdx ? '#f2b866' : '#cfd6ea');
      b.text.setText(idx === this.endIdx ? `▶ ${b.label}` : b.label);
    });
  }
}
