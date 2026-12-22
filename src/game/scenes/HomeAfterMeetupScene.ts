import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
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
import { gameUI } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

/**
 * PHASE 01 EPILOGUE — 2 НОЯБРЯ 2025 (ДОМА В КРОВАТИ)
 */
export class HomeAfterMeetupScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private telegram!: TelegramOverlay;
  private mapBuilt?: BuiltTilemap;

  constructor() {
    super(SCENE_KEYS.HOME_AFTER_MEETUP);
  }

  public create(): void {
    mobileControls.setEnabled(false);
    gameUI.hideMenu();
    gameUI.hideHud();
    gameUI.hideBanner();
    gameUI.hideTitleCard();

    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.telegram = new TelegramOverlay(this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.director.cancel();
      this.dialogue.close();
      this.telegram.close();
      gameUI.hideMenu();
      gameUI.hideBanner();
      gameUI.hideTitleCard();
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

      this.director.showBanner(epi.roomCaption, 2800);

      await Promise.all([
        this.director.panTo(14.5 * TILE_SIZE, 5.8 * TILE_SIZE, 1300, 'Sine.easeInOut'),
        this.director.zoomTo(1.22, 1300, 'Sine.easeInOut'),
      ]);
      this.director.assertActive();

      await this.dialogue.playLines(epi.thoughtsInBed, {
        allowManualAdvance: false,
        autoAdvanceMs: 1500,
        charDelayMs: 26,
      });
      this.director.assertActive();

      await this.director.zoomTo(1.0, 500, 'Sine.easeOut');
      this.director.assertActive();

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

      await this.dialogue.playLines(epi.closingThought, {
        allowManualAdvance: false,
        autoAdvanceMs: 2000,
        charDelayMs: 28,
      });
      this.director.assertActive();

      saveSystem.markEpilogueCompleted();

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

    gameUI.showMenu({
      kicker: epi.dailyTalkCaption,
      title: epi.endCardMain,
      subtitle: epi.endCardSub,
      showRule: true,
      boxed: false,
      solidBackdrop: true,
      options: [
        {
          id: 'chapter_02',
          label: epi.btnNextChapter02,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.CHAPTER_02_MALL);
          },
        },
        {
          id: 'room',
          label: epi.btnBackToRoom,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.FIRST_PLAYABLE);
          },
        },
        {
          id: 'replay',
          label: epi.btnReplayAll,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.FIRST_MEETING);
          },
        },
        {
          id: 'menu',
          label: epi.btnMainMenu,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.MAIN_MENU);
          },
        },
      ],
    });
  }
}
