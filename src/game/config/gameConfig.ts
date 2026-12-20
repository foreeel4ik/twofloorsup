export const GAME_WIDTH = 384;
export const GAME_HEIGHT = 216;
export const TILE_SIZE = 16;

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  MAIN_MENU: 'MainMenuScene',
  FIRST_MEETING: 'FirstMeetingScene',
  FIRST_PLAYABLE: 'FirstPlayableScene',
} as const;

export const FONT_FAMILY = '"Press Start 2P", "Silkscreen", monospace';
export const PIXEL_FONT_SMALL = '"Silkscreen", "Press Start 2P", monospace';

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
