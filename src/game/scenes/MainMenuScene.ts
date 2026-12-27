import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE, SCENE_KEYS } from '../config/gameConfig';
import { buildStreetMap } from '../data/maps/phase01Maps';
import { getNarrative } from '../data/narrative';
import { audioSystem } from '../systems/AudioSystem';
import { characterAppearanceSystem } from '../systems/CharacterAppearanceSystem';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI, type MenuOption } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

export class MainMenuScene extends Phaser.Scene {
  private backdropMap?: BuiltTilemap;
  private transitioning = false;

  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  public create(): void {
    this.transitioning = false;
    mobileControls.setEnabled(false);
    gameUI.hideHud();
    gameUI.hideBanner();
    gameUI.hideTitleCard();

    const nar = getNarrative();
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    const street = buildStreetMap();
    this.backdropMap = buildPhaserMap(this, street);
    this.cameras.main.centerOn(13 * 16, 8.5 * 16);

    for (let i = 0; i < 14; i++) {
      const mote = this.add
        .rectangle(
          Phaser.Math.Between(16, GAME_WIDTH - 16),
          Phaser.Math.Between(14, GAME_HEIGHT - 14),
          1,
          1,
          0xffdf9a,
          Phaser.Math.FloatBetween(0.25, 0.65)
        )
        .setScrollFactor(0)
        .setDepth(7100);
      this.tweens.add({
        targets: mote,
        y: mote.y - Phaser.Math.Between(6, 16),
        alpha: { from: mote.alpha, to: 0.08 },
        duration: Phaser.Math.Between(2400, 4400),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const options: MenuOption[] = [];
    const hasCompleted = saveSystem.hasCompletedIntro();
    if (hasCompleted) {
      options.push({
        id: 'continue',
        label: nar.ui.menuContinue,
        action: () => {
          characterAppearanceSystem.setChapter('chapter_01');
          this.launchScene(SCENE_KEYS.FIRST_PLAYABLE);
        },
      });
      options.push({
        id: 'replay',
        label: nar.ui.menuReplayIntro,
        action: () => {
          characterAppearanceSystem.setChapter('chapter_01');
          this.launchScene(SCENE_KEYS.FIRST_MEETING);
        },
      });
      if (saveSystem.hasCompletedEpilogue()) {
        options.push({
          id: 'nov2',
          label: nar.ui.menuPlayNov2,
          action: () => {
            characterAppearanceSystem.setChapter('chapter_01');
            this.launchScene(SCENE_KEYS.HOME_AFTER_MEETUP);
          },
        });
      }
    } else {
      options.push({
        id: 'begin',
        label: nar.ui.menuNewStory,
        action: () => {
          characterAppearanceSystem.setChapter('chapter_01');
          this.launchScene(SCENE_KEYS.FIRST_MEETING);
        },
      });
    }

    // Chapter 02 & Chapter 03 directly accessible from the Main Menu!
    options.push({
      id: 'chapter_02',
      label: nar.ui.menuChapter02,
      action: () => {
        characterAppearanceSystem.setChapter('chapter_02');
        this.launchScene(SCENE_KEYS.CHAPTER_02_MALL);
      },
    });
    options.push({
      id: 'chapter_03',
      label: nar.ui.menuChapter03,
      action: () => {
        characterAppearanceSystem.setChapter('chapter_03');
        this.launchScene(SCENE_KEYS.CHAPTER_03_FNAF);
      },
    });
    options.push({
      id: 'chapter_04',
      label: nar.ui.menuChapter04,
      action: () => {
        characterAppearanceSystem.setChapter('chapter_04');
        this.launchScene(SCENE_KEYS.CHAPTER_04_WINTER);
      },
    });

    options.push({
      id: 'audio',
      label: audioSystem.isMuted() ? nar.ui.menuSoundOff : nar.ui.menuSoundOn,
      action: () => {
        const muted = audioSystem.toggleMute();
        gameUI.updateMenuOptionLabel('audio', muted ? nar.ui.menuSoundOff : nar.ui.menuSoundOn);
        if (!muted) {
          audioSystem.playBgm('bgm_menu', 600);
          audioSystem.playSfx('sfx_select');
        }
      },
    });

    gameUI.showMenu({
      title: nar.ui.gameTitle,
      subtitle: nar.ui.phaseSubtitle,
      footer: nar.ui.menuFooterHint,
      showRule: true,
      boxed: false,
      solidBackdrop: false,
      options,
    });

    const unlock = () => {
      if (!audioSystem.isMuted()) {
        audioSystem.playBgm('bgm_menu', 500);
      }
    };
    this.input.once('pointerdown', unlock);
    this.input.keyboard?.once('keydown', unlock);
    audioSystem.playBgm('bgm_menu', 900);

    this.cameras.main.fadeIn(650, 9, 11, 18);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameUI.hideMenu();
      this.backdropMap?.destroy();
      this.backdropMap = undefined;
    });
  }

  private launchScene(sceneKey: string): void {
    if (this.transitioning) return;
    this.transitioning = true;
    audioSystem.playSfx('sfx_select');
    gameUI.hideMenu();
    this.cameras.main.fadeOut(500, 9, 11, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey);
    });
  }
}
