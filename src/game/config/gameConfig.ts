import Phaser from 'phaser';

export const GAME_WIDTH = 384;
export const GAME_HEIGHT = 216;
export const TILE_SIZE = 16;
export const ASSET_VERSION = 'ch04v1';

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  MAIN_MENU: 'MainMenuScene',
  FIRST_MEETING: 'FirstMeetingScene',
  FIRST_PLAYABLE: 'FirstPlayableScene',
  HOME_AFTER_MEETUP: 'HomeAfterMeetupScene',
  CHAPTER_02_MALL: 'Chapter02MallScene',
  CHAPTER_03_FNAF: 'Chapter03FnafScene',
  CHAPTER_04_WINTER: 'Chapter04WinterScene',
} as const;

export const FONT_FAMILY = '"Press Start 2P", "JetBrains Mono", monospace';
export const PIXEL_FONT_SMALL = '"JetBrains Mono", "Press Start 2P", monospace';
export const TEXT_RESOLUTION = 4;

export const PALETTE = {
  bgNight: 0x0b0e18,
  inkDark: 0x101320,
  parchment: 0xf4eee1,
  warmAmber: 0xf2b866,
  softGold: 0xe2c799,
  mutedSlate: 0x9ba3bc,
  deepPlum: 0x261d34,
  lampGlow: 0xffcf7a,
  darkBackdrop: '#0b0e18',
} as const;

/**
 * Helper to create crisp, uniform high-resolution Cyrillic text on the 384x216 viewport.
 */
export function crispTextStyle(
  overrides: Phaser.Types.GameObjects.Text.TextStyle = {}
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: PIXEL_FONT_SMALL,
    fontSize: '9px',
    fontStyle: 'bold',
    color: '#f4eee1',
    resolution: TEXT_RESOLUTION,
    padding: { top: 2, bottom: 2, left: 1, right: 1 },
    ...overrides,
  };
}
