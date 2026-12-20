import Phaser from 'phaser';
import './ui/styles.css';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from './game/config/gameConfig';
import { BootScene } from './game/scenes/BootScene';
import { FirstMeetingScene } from './game/scenes/FirstMeetingScene';
import { FirstPlayableScene } from './game/scenes/FirstPlayableScene';
import { HomeAfterMeetupScene } from './game/scenes/HomeAfterMeetupScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { mobileControls } from './ui/MobileControls';
import { initOrientationGuard } from './ui/OrientationGuard';

mobileControls.init();
initOrientationGuard();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: PALETTE.darkBackdrop,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, MainMenuScene, FirstMeetingScene, FirstPlayableScene, HomeAfterMeetupScene],
};

export const game = new Phaser.Game(config);
