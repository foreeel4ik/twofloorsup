import Phaser from 'phaser';
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, PALETTE, SCENE_KEYS } from '../config/gameConfig';
import { setLocale } from '../data/narrative';
import { audioSystem } from '../systems/AudioSystem';
import { characterAppearanceSystem } from '../systems/CharacterAppearanceSystem';
import { saveSystem } from '../systems/SaveSystem';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  public preload(): void {
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    // Retro loading bar
    const barW = 160;
    const barH = 10;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add
      .text(cx, cy - 18, 'LOADING...', {
        fontFamily: FONT_FAMILY,
        fontSize: '8px',
        color: '#e2c799',
      })
      .setOrigin(0.5);

    this.add.rectangle(cx, cy, barW + 4, barH + 4, 0xe2c799, 0.9);
    this.add.rectangle(cx, cy, barW, barH, 0x0f1422, 1);
    const fill = this.add.rectangle(cx - barW / 2, cy, 2, barH - 2, 0xf2b866, 1).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      fill.width = Math.max(2, Math.round(barW * value));
    });

    // Core 16x16 tileset
    this.load.image('tileset_main', 'assets/tilesets/twofloorsup_tileset.png');

    // All character spritesheets & portraits via appearance system
    characterAppearanceSystem.preloadAllAssets(this.load);
  }

  public create(): void {
    const saved = saveSystem.load();
    setLocale(saved.locale);
    characterAppearanceSystem.setChapter(saved.activeChapter);
    audioSystem.init();

    // Ensure web fonts have a moment to load without blocking offline play
    const goNext = () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 400)),
      ]).finally(goNext);
    } else {
      goNext();
    }
  }
}
