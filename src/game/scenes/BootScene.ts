import Phaser from 'phaser';
import {
  ASSET_VERSION,
  FONT_FAMILY,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  SCENE_KEYS,
} from '../config/gameConfig';
import { getNarrative, setLocale } from '../data/narrative';
import { audioSystem } from '../systems/AudioSystem';
import { characterAppearanceSystem } from '../systems/CharacterAppearanceSystem';
import { saveSystem } from '../systems/SaveSystem';

const withVer = (url: string): string => `${url}?v=${ASSET_VERSION}`;

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  public preload(): void {
    const saved = saveSystem.load();
    setLocale(saved.locale);
    const nar = getNarrative();

    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);

    const barW = 160;
    const barH = 10;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add
      .text(cx, cy - 18, nar.ui.loadingText, {
        fontFamily: FONT_FAMILY,
        fontSize: '8px',
        color: '#e2c799',
        resolution: 3,
      })
      .setOrigin(0.5);

    this.add.rectangle(cx, cy, barW + 4, barH + 4, 0xe2c799, 0.9);
    this.add.rectangle(cx, cy, barW, barH, 0x0f1422, 1);
    const fill = this.add.rectangle(cx - barW / 2, cy, 2, barH - 2, 0xf2b866, 1).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      fill.width = Math.max(2, Math.round(barW * value));
    });

    // Core 16x16 tileset (cache-busted so new chapter rows never serve stale cached PNGs!)
    this.load.image('tileset_main', withVer('assets/tilesets/twofloorsup_tileset.png'));

    // Special story assets (hero lying in bed with phone + "япи." sticker)
    this.load.spritesheet('protagonist_in_bed', withVer('assets/characters/protagonist/in_bed.png'), {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.image('yapi_sticker', withVer('assets/ui/yapi_sticker.png'));

    // Chapter 02 special story & mini-game assets
    this.load.image('miniso_panda_photo', withVer('assets/ui/miniso_panda_photo.png'));
    this.load.image('icherisheher_pyramid', withVer('assets/environments/icherisheher_pyramid.png'));
    this.load.spritesheet('first_hug', withVer('assets/characters/special/first_hug.png'), {
      frameWidth: 36,
      frameHeight: 34,
    });
    this.load.image('boni_hug', withVer('assets/characters/special/boni_hug.png'));
    this.load.image('nima_hug', withVer('assets/characters/special/nima_hug.png'));
    this.load.image('validol_hug', withVer('assets/characters/special/validol_hug.png'));
    this.load.image('panda_plush', withVer('assets/ui/panda_plush.png'));
    this.load.image('panda_gold', withVer('assets/ui/panda_gold.png'));
    this.load.image('neck_pillow', withVer('assets/ui/neck_pillow.png'));

    // Chapter 03 special story & landmark assets (7 Dec — Sahil -> Park Bulvar -> FNAF Movie)
    this.load.image('hands_compare', withVer('assets/ui/hands_compare.png'));
    this.load.image('park_bulvar_facade', withVer('assets/environments/park_bulvar_facade.png'));
    this.load.image('sahil_metro', withVer('assets/environments/sahil_metro.png'));
    this.load.image('fnaf_movie_poster', withVer('assets/ui/fnaf_movie_poster.png'));
    this.load.image('cinema_first_kiss', withVer('assets/ui/cinema_first_kiss.png'));

    // Chapter 04 special story illustrations (Winter walks, anti-cafe corridor kiss & morning stairwell)
    this.load.image('anticafe_corridor_kiss', withVer('assets/ui/anticafe_corridor_kiss.png'));
    this.load.image('stairwell_cozy_sleep', withVer('assets/ui/stairwell_cozy_sleep.png'));

    // All character spritesheets & portraits via appearance system
    characterAppearanceSystem.preloadAllAssets(this.load);
  }

  public create(): void {
    const saved = saveSystem.load();
    setLocale(saved.locale);
    characterAppearanceSystem.setChapter(saved.activeChapter);
    audioSystem.init();

    const goNext = () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 500)),
      ]).finally(goNext);
    } else {
      goNext();
    }
  }
}
