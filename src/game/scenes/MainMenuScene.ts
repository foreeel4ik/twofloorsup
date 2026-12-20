import Phaser from 'phaser';
import {
  FONT_FAMILY,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  PIXEL_FONT_SMALL,
  SCENE_KEYS,
} from '../config/gameConfig';
import { buildStreetMap } from '../data/maps/phase01Maps';
import { getNarrative } from '../data/narrative';
import { audioSystem } from '../systems/AudioSystem';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { mobileControls } from '../../ui/MobileControls';

interface MenuEntry {
  id: string;
  label: string;
  action: () => void;
  textObj?: Phaser.GameObjects.Text;
}

export class MainMenuScene extends Phaser.Scene {
  private backdropMap?: BuiltTilemap;
  private entries: MenuEntry[] = [];
  private selectedIndex = 0;
  private cursorObj?: Phaser.GameObjects.Text;
  private transitioning = false;

  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  public create(): void {
    this.transitioning = false;
    this.entries = [];
    this.selectedIndex = 0;
    mobileControls.setEnabled(false);

    const nar = getNarrative();
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    // Live evening street backdrop (framed on the cozy building & glowing streetlamps!)
    const street = buildStreetMap();
    this.backdropMap = buildPhaserMap(this, street);
    this.cameras.main.centerOn(13 * 16, 8.5 * 16);

    // Soft dark evening vignette so menu typography reads clearly
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090b14, 0.58)
      .setScrollFactor(0)
      .setDepth(7000);

    // Gentle drifting ambient evening light motes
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

    // Title plaque
    const titleY = 56;
    const titleShadow = this.add
      .text(GAME_WIDTH / 2 + 1, titleY + 1, nar.ui.gameTitle, {
        fontFamily: FONT_FAMILY,
        fontSize: '18px',
        color: '#090b12',
        letterSpacing: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7500);

    const title = this.add
      .text(GAME_WIDTH / 2, titleY, nar.ui.gameTitle, {
        fontFamily: FONT_FAMILY,
        fontSize: '18px',
        color: '#f4eee1',
        letterSpacing: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7501);

    this.tweens.add({
      targets: [title, titleShadow],
      y: '+=2',
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .rectangle(GAME_WIDTH / 2, titleY + 17, 174, 1, 0xf2b866, 0.85)
      .setScrollFactor(0)
      .setDepth(7501);

    this.add
      .text(GAME_WIDTH / 2, titleY + 26, nar.ui.phaseSubtitle, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '8px',
        color: '#e2c799',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7501);

    // Build menu options depending on whether intro has been completed
    const hasCompleted = saveSystem.hasCompletedIntro();
    if (hasCompleted) {
      this.entries.push({
        id: 'continue',
        label: nar.ui.menuContinue,
        action: () => this.launchScene(SCENE_KEYS.FIRST_PLAYABLE),
      });
      this.entries.push({
        id: 'replay',
        label: nar.ui.menuReplayIntro,
        action: () => this.launchScene(SCENE_KEYS.FIRST_MEETING),
      });
    } else {
      this.entries.push({
        id: 'begin',
        label: nar.ui.menuNewStory,
        action: () => this.launchScene(SCENE_KEYS.FIRST_MEETING),
      });
    }

    this.entries.push({
      id: 'audio',
      label: audioSystem.isMuted() ? nar.ui.menuSoundOff : nar.ui.menuSoundOn,
      action: () => {
        const muted = audioSystem.toggleMute();
        const entry = this.entries.find((e) => e.id === 'audio');
        if (entry?.textObj) {
          entry.label = muted ? nar.ui.menuSoundOff : nar.ui.menuSoundOn;
          entry.textObj.setText(entry.label);
        }
        if (!muted) {
          audioSystem.playBgm('bgm_menu', 600);
          audioSystem.playSfx('sfx_select');
        }
      },
    });

    // Menu panel frame
    const panelH = this.entries.length * 22 + 18;
    const panelY = 128 + Math.round((this.entries.length - 2) * 8);
    this.add
      .rectangle(GAME_WIDTH / 2, panelY, 172, panelH, 0x0d1220, 0.86)
      .setStrokeStyle(1, 0xe2c799, 0.8)
      .setScrollFactor(0)
      .setDepth(7490);

    const startY = panelY - panelH / 2 + 18;
    this.entries.forEach((entry, idx) => {
      const y = startY + idx * 22;
      const txt = this.add
        .text(GAME_WIDTH / 2, y, entry.label, {
          fontFamily: FONT_FAMILY,
          fontSize: '8px',
          color: '#cfd6ea',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(7510)
        .setInteractive({ useHandCursor: true });

      txt.on('pointerover', () => {
        this.selectedIndex = idx;
        this.refreshSelection();
      });
      txt.on('pointerdown', () => {
        this.unlockAudio();
        this.selectedIndex = idx;
        this.refreshSelection();
        entry.action();
      });

      entry.textObj = txt;
    });

    this.cursorObj = this.add
      .text(GAME_WIDTH / 2 - 70, startY, '▶', {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7511);

    this.refreshSelection();

    // Footer hint
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, '↑/↓ SELECT   ENTER / TAP START', {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '7px',
        color: '#8f99b5',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7500);

    // Keyboard navigation
    this.input.keyboard?.on('keydown-UP', () => this.moveCursor(-1));
    this.input.keyboard?.on('keydown-W', () => this.moveCursor(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveCursor(1));
    this.input.keyboard?.on('keydown-S', () => this.moveCursor(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.triggerSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.triggerSelected());

    // Start menu music on first user gesture (or immediately if unlocked)
    this.input.once('pointerdown', () => this.unlockAudio());
    this.input.keyboard?.once('keydown', () => this.unlockAudio());
    audioSystem.playBgm('bgm_menu', 900);

    this.cameras.main.fadeIn(700, 9, 11, 18);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.backdropMap?.destroy();
      this.backdropMap = undefined;
    });
  }

  private unlockAudio(): void {
    if (!audioSystem.isMuted()) {
      audioSystem.playBgm('bgm_menu', 500);
    }
  }

  private moveCursor(delta: number): void {
    if (this.transitioning) return;
    this.selectedIndex = (this.selectedIndex + delta + this.entries.length) % this.entries.length;
    audioSystem.playSfx('sfx_blip', 1.15, 0.45);
    this.refreshSelection();
  }

  private refreshSelection(): void {
    this.entries.forEach((entry, idx) => {
      const isSelected = idx === this.selectedIndex;
      entry.textObj?.setColor(isSelected ? '#f2b866' : '#cfd6ea');
      if (isSelected && this.cursorObj && entry.textObj) {
        this.cursorObj.setPosition(
          Math.round(entry.textObj.x - entry.textObj.width / 2 - 12),
          entry.textObj.y
        );
      }
    });
  }

  private triggerSelected(): void {
    if (this.transitioning) return;
    this.unlockAudio();
    const entry = this.entries[this.selectedIndex];
    entry?.action();
  }

  private launchScene(sceneKey: string): void {
    if (this.transitioning) return;
    this.transitioning = true;
    audioSystem.playSfx('sfx_select');
    this.cameras.main.fadeOut(550, 9, 11, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey);
    });
  }
}
