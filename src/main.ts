import Phaser from 'phaser';
import './ui/styles.css';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from './game/config/gameConfig';
import { BootScene } from './game/scenes/BootScene';
import { Chapter02MallScene } from './game/scenes/Chapter02MallScene';
import { Chapter03FnafScene } from './game/scenes/Chapter03FnafScene';
import { Chapter04WinterScene } from './game/scenes/Chapter04WinterScene';
import { FirstMeetingScene } from './game/scenes/FirstMeetingScene';
import { FirstPlayableScene } from './game/scenes/FirstPlayableScene';
import { HomeAfterMeetupScene } from './game/scenes/HomeAfterMeetupScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { gameUI } from './ui/GameUI';
import { mobileControls } from './ui/MobileControls';
import { initOrientationGuard } from './ui/OrientationGuard';

gameUI.init();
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
    expandParent: true,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    MainMenuScene,
    FirstMeetingScene,
    FirstPlayableScene,
    HomeAfterMeetupScene,
    Chapter02MallScene,
    Chapter03FnafScene,
    Chapter04WinterScene,
  ],
};

export const game = new Phaser.Game(config);

// Keep viewport cleanly fitted on mobile browser bar show/hide, resize, and device rotation
const refreshScale = () => {
  window.requestAnimationFrame(() => {
    game.scale.refresh();
  });
};

window.addEventListener('resize', refreshScale);
window.addEventListener('orientationchange', () => {
  window.setTimeout(refreshScale, 120);
});
window.visualViewport?.addEventListener('resize', refreshScale);
