import { TILE_SIZE } from '../../config/gameConfig';
import type { TiledCompatibleMap, TiledRectObject } from './phase01Maps';
import { TILES } from './tileIds';

function createGrid(w: number, h: number, fill = 0): number[] {
  return new Array<number>(w * h).fill(fill);
}

function setTile(grid: number[], w: number, x: number, y: number, tile: number): void {
  if (x < 0 || y < 0 || x >= w || y * w + x >= grid.length) return;
  grid[y * w + x] = tile;
}

function fillRect(
  grid: number[],
  w: number,
  x: number,
  y: number,
  rw: number,
  rh: number,
  tile: number
): void {
  for (let dy = 0; dy < rh; dy++) {
    for (let dx = 0; dx < rw; dx++) {
      setTile(grid, w, x + dx, y + dy, tile);
    }
  }
}

/**
 * CHAPTER 04 — BEAT 1: WINTER EVENING WALKS TOGETHER (34x16)
 * Frosted winter Baku evening street with warm glowing shop windows, evening benches,
 * streetlights, and the familiar "2F" Anti-Cafe building entrance on the right!
 */
export function buildWinterWalkMap(): TiledCompatibleMap {
  const w = 34;
  const h = 16;
  const ground = createGrid(w, h, TILES.SNOWY_PAVER);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Deep winter night sky & city building facades across top rows (y = 0..5)
  fillRect(ground, w, 0, 0, w, 2, TILES.NIGHT_SKY);
  fillRect(walls, w, 0, 1, w, 1, TILES.WALL_ROOF);
  fillRect(walls, w, 0, 2, w, 1, TILES.WALL_STONE_TOP);
  fillRect(walls, w, 0, 3, w, 1, TILES.WALL_STONE_MID);
  fillRect(walls, w, 0, 4, w, 1, TILES.WALL_STONE_BOT);

  // Warm lit apartment & cafe windows along the winter evening street
  for (const wx of [3, 5, 9, 13, 15, 19, 23, 27, 30]) {
    setTile(walls, w, wx, 2, TILES.WINDOW_LIT);
    setTile(walls, w, wx, 3, wx % 2 === 0 ? TILES.WINDOW_DARK : TILES.WINDOW_LIT);
  }
  for (const ax of [4, 5, 14, 15, 22, 23]) {
    setTile(walls, w, ax, 4, ax % 4 === 0 ? TILES.AWNING_RED : TILES.AWNING_TEAL);
  }

  // Familiar 2F Anti-Cafe building entrance at the right end of the street (x = 29..30, y = 4)!
  setTile(walls, w, 29, 4, TILES.BUILDING_DOOR_L);
  setTile(walls, w, 30, 4, TILES.BUILDING_DOOR_R);
  setTile(walls, w, 28, 3, TILES.DOOR_SIGN_2F);

  // Subtle stone promenade curb & evening asphalt street along bottom (y = 12..15)
  fillRect(ground, w, 0, 11, w, 1, TILES.SIDEWALK_CURB_B);
  fillRect(ground, w, 0, 12, w, 4, TILES.ASPHALT);
  for (let x = 2; x < w - 2; x += 3) {
    setTile(ground, w, x, 13, TILES.ASPHALT_DASH_H);
  }

  // Streetlamps, winter trees, benches & bushes along the walk
  for (const lx of [6, 12, 18, 25, 31]) {
    setTile(decor, w, lx, 6, TILES.LAMP_POST);
    setTile(overlay, w, lx, 5, TILES.LAMP_TOP);
  }
  for (const bx of [8, 20]) {
    setTile(decor, w, bx, 6, TILES.BOULEVARD_BENCH_L);
    setTile(decor, w, bx + 1, 6, TILES.BOULEVARD_BENCH_R);
  }
  for (const ex of [3, 15, 26]) {
    setTile(decor, w, ex, 10, TILES.EVENING_BUSH);
  }

  // Physics colliders
  objects.push(
    { id: 'ww_top', name: 'TopWall', type: 'collider', x: 0, y: 0, width: w * TILE_SIZE, height: 6 * TILE_SIZE },
    { id: 'ww_bot', name: 'BotCurb', type: 'collider', x: 0, y: 11 * TILE_SIZE, width: w * TILE_SIZE, height: 5 * TILE_SIZE },
    { id: 'ww_left', name: 'LeftWall', type: 'collider', x: 0, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'ww_right', name: 'RightWall', type: 'collider', x: (w - 1) * TILE_SIZE, y: 0, width: TILE_SIZE, height: h * TILE_SIZE }
  );

  // Warm golden evening streetlamp glow pools
  for (const lx of [6, 12, 18, 25, 30]) {
    objects.push({
      id: `ww_light_${lx}`,
      name: 'WinterLamp',
      type: 'light',
      x: lx * TILE_SIZE,
      y: 6 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 66, color: '#ffd27a', intensity: 0.22 },
    });
  }

  return {
    name: 'ch04_winter_walk',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 04 — BEAT 3: COZY WINTER MORNING APARTMENT STAIRWELL ("ПОДЪЕЗД", 24x16)
 * Classic two-tone apartment stairwell where they skipped cold winter morning classes:
 * - Heavy metal entrance door w/ intercom on bottom-left
 * - Metal apartment mailboxes & frosted winter windows showing cold morning sky
 * - Cozy concrete steps & warm cast-iron radiators where they sat, hugged, kissed & slept!
 * - Two school backpacks resting side-by-side on the landing!
 */
export function buildWinterEntranceMap(): TiledCompatibleMap {
  const w = 24;
  const h = 16;
  const ground = createGrid(w, h, TILES.ENTRANCE_FLOOR);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Perimeter classic two-tone stairwell walls
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 1, TILES.ENTRANCE_WALL_TOP);
  fillRect(walls, w, 0, 2, w, 1, TILES.ENTRANCE_WALL_BOT);
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.ENTRANCE_WALL_BOT);
    setTile(walls, w, w - 1, y, TILES.ENTRANCE_WALL_BOT);
  }
  fillRect(walls, w, 0, h - 1, w, 1, TILES.ENTRANCE_WALL_BOT);

  // Frosted winter morning windows along the upper wall (cold pale-blue morning light!)
  for (const wx of [4, 5, 11, 12, 18, 19]) {
    setTile(walls, w, wx, 1, TILES.WINTER_WINDOW);
  }

  // Warm cast-iron radiators mounted below the stairwell windows!
  setTile(walls, w, 11, 2, TILES.RADIATOR_WALL);
  setTile(walls, w, 12, 2, TILES.RADIATOR_WALL);
  setTile(walls, w, 18, 2, TILES.RADIATOR_WALL);

  // Metal apartment mailboxes near the entrance (left wall: x = 4..6, y = 2)
  setTile(walls, w, 4, 2, TILES.MAILBOX_WALL);
  setTile(walls, w, 5, 2, TILES.MAILBOX_WALL);
  setTile(walls, w, 6, 2, TILES.MAILBOX_WALL);

  // Heavy metal entrance door w/ intercom on bottom-left (x = 3..4, y = 15)
  setTile(walls, w, 3, h - 1, TILES.ENTRANCE_DOOR_METAL);
  setTile(walls, w, 4, h - 1, TILES.ENTRANCE_DOOR_METAL);

  // Staircase flights going up on the right side (x = 17..21, y = 5..11)
  for (let y = 5; y <= 10; y++) {
    setTile(ground, w, 17, y, TILES.RAIL_V);
    setTile(ground, w, 18, y, TILES.STAIR_STEP_UP);
    setTile(ground, w, 19, y, TILES.STAIR_STEP_UP);
    setTile(ground, w, 20, y, TILES.STAIR_STEP_UP);
    setTile(ground, w, 21, y, TILES.RAIL_V);
  }

  // Cozy sitting landing / concrete step right beside the warm radiator (x = 10..14, y = 5)
  for (let x = 10; x <= 14; x++) {
    setTile(ground, w, x, 5, TILES.ENTRANCE_BENCH_STEP);
  }

  // Two school backpacks resting side-by-side next to their favorite spot! (x = 9, y = 5)
  setTile(decor, w, 9, 5, TILES.SCHOOL_BACKPACK_TILE);

  // Floor badge "2F" near stairwell landing
  setTile(walls, w, 15, 2, TILES.SIGN_2F);

  // Physics colliders
  objects.push(
    { id: 'ent_top', name: 'TopWall', type: 'collider', x: 0, y: 0, width: w * TILE_SIZE, height: 3 * TILE_SIZE },
    { id: 'ent_bot', name: 'BotWall', type: 'collider', x: 0, y: (h - 1) * TILE_SIZE, width: w * TILE_SIZE, height: TILE_SIZE },
    { id: 'ent_left', name: 'LeftWall', type: 'collider', x: 0, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'ent_right', name: 'RightWall', type: 'collider', x: (w - 1) * TILE_SIZE, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'ent_stairs', name: 'StairRail', type: 'collider', x: 17 * TILE_SIZE, y: 5 * TILE_SIZE, width: 5 * TILE_SIZE, height: 6 * TILE_SIZE }
  );

  // Cold winter morning blue window shafts + warm golden glow near the cast-iron radiator!
  objects.push(
    {
      id: 'ent_cold_win_l',
      name: 'WinterLightL',
      type: 'light',
      x: 5 * TILE_SIZE,
      y: 3 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 64, color: '#9ed0ff', intensity: 0.2 },
    },
    {
      id: 'ent_warm_rad',
      name: 'RadiatorGlow',
      type: 'light',
      x: 12 * TILE_SIZE,
      y: 4 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 74, color: '#ffd485', intensity: 0.24 },
    },
    {
      id: 'ent_warm_lamp',
      name: 'LandingLamp',
      type: 'light',
      x: 12 * TILE_SIZE,
      y: 10 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 70, color: '#ffdf9e', intensity: 0.16 },
    }
  );

  return {
    name: 'ch04_winter_entrance',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}
