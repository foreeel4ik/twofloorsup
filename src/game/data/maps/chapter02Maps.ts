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
 * CHAPTER 02 — SCENE 01: MALL ATRIUM, ESCALATOR & WHITE STONE BENCH (26x18)
 * Everyone (Ayla in pink, Boni in light sweatshirt, Validol in dark jacket) is already
 * sitting on the sculptural white stone bench island while protagonist rides up the escalator.
 */
export function buildMallAtriumMap(): TiledCompatibleMap {
  const w = 26;
  const h = 18;
  const ground = createGrid(w, h, TILES.MALL_FLOOR);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Elegant inlaid mall atrium marble border around the white stone bench island
  fillRect(ground, w, 7, 5, 12, 5, TILES.MALL_FLOOR_ACCENT);
  fillRect(ground, w, 8, 6, 10, 3, TILES.MALL_FLOOR);

  // Top mall facade & glass storefronts (y = 0..3)
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 1, TILES.MALL_WALL_TOP);
  fillRect(walls, w, 0, 2, w, 1, TILES.MALL_WALL_MID);
  fillRect(walls, w, 0, 3, w, 1, TILES.MALL_WALL_BOT);

  // Left & right mall atrium walls
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.MALL_WALL_BOT);
    setTile(walls, w, w - 1, y, TILES.MALL_WALL_BOT);
  }

  // Bottom atrium balcony glass railing flanking the escalator
  for (let x = 1; x < w - 1; x++) {
    if (x < 11 || x > 14) {
      setTile(walls, w, x, 13, TILES.MALL_RAILING);
      fillRect(ground, w, x, 14, 1, 4, TILES.WALL_VOID);
    }
  }

  // Escalator shaft leading up into the atrium (x = 12..13, y = 12..17)
  for (let y = 12; y <= 17; y++) {
    setTile(ground, w, 11, y, TILES.ESCALATOR_RAIL_L);
    setTile(ground, w, 12, y, TILES.ESCALATOR_STEP);
    setTile(ground, w, 13, y, TILES.ESCALATOR_STEP);
    setTile(ground, w, 14, y, TILES.ESCALATOR_RAIL_R);
  }

  // Sculptural WHITE STONE BENCH ("белая скамейкообразная каменная лавка", x = 9..16, y = 6..7)
  setTile(decor, w, 9, 6, TILES.STONE_BENCH_TL);
  for (let x = 10; x <= 15; x++) {
    setTile(decor, w, x, 6, TILES.STONE_BENCH_TM);
  }
  setTile(decor, w, 16, 6, TILES.STONE_BENCH_TR);

  setTile(decor, w, 9, 7, TILES.STONE_BENCH_BL);
  for (let x = 10; x <= 15; x++) {
    setTile(decor, w, x, 7, TILES.STONE_BENCH_BM);
  }
  setTile(decor, w, 16, 7, TILES.STONE_BENCH_BR);

  // Modern white mall planters flanking the atrium
  for (const [px, py] of [
    [3, 4],
    [22, 4],
    [4, 11],
    [21, 11],
    [8, 12],
    [17, 12],
  ]) {
    setTile(decor, w, px, py, TILES.MALL_PLANTER);
  }

  // Warm mall skylights / ambient pools
  for (const [lx, ly] of [
    [6, 5],
    [13, 5],
    [20, 5],
    [13, 10],
  ]) {
    objects.push({
      id: `mall_light_${lx}_${ly}`,
      name: 'MallSkylight',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 74, color: '#fff3d6', intensity: 0.14 },
    });
  }

  return {
    name: 'ch02_mall_atrium',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 02 — SCENE 02: SQUARE FOOD COURT (24x20)
 * Perimeter lined with lively fast-food / restaurant stalls (Burger, Noodles, Pizza, Coffee)
 * and a bustling central square filled with mall food-court tables & diners.
 */
export function buildFoodCourtMap(): TiledCompatibleMap {
  const w = 24;
  const h = 20;
  const ground = createGrid(w, h, TILES.FC_FLOOR);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Top & perimeter walls
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 1, TILES.MALL_WALL_TOP);

  // 4 distinct restaurants across the north wall of the square food court!
  // 1) BURGER (x = 2..6)
  for (let x = 2; x <= 6; x++) {
    setTile(walls, w, x, 2, x === 4 ? TILES.FC_SIGN_BURGER : TILES.MALL_WALL_MID);
    setTile(walls, w, x, 3, TILES.FC_COUNTER_RED);
  }
  // 2) NOODLES (x = 8..11)
  for (let x = 8; x <= 11; x++) {
    setTile(walls, w, x, 2, x === 9 ? TILES.FC_SIGN_NOODLE : TILES.MALL_WALL_MID);
    setTile(walls, w, x, 3, TILES.FC_COUNTER_TEAL);
  }
  // 3) PIZZA (x = 13..16)
  for (let x = 13; x <= 16; x++) {
    setTile(walls, w, x, 2, x === 14 ? TILES.FC_SIGN_PIZZA : TILES.MALL_WALL_MID);
    setTile(walls, w, x, 3, TILES.FC_COUNTER_GOLD);
  }
  // 4) COFFEE (x = 18..21)
  for (let x = 18; x <= 21; x++) {
    setTile(walls, w, x, 2, x === 19 ? TILES.FC_SIGN_COFFEE : TILES.MALL_WALL_MID);
    setTile(walls, w, x, 3, TILES.FC_COUNTER_BROWN);
  }

  // Pillars between restaurants
  for (const px of [1, 7, 12, 17, 22]) {
    setTile(walls, w, px, 2, TILES.MALL_WALL_BOT);
    setTile(walls, w, px, 3, TILES.MALL_WALL_BOT);
  }

  // Side walls with perimeter restaurant counters & tray return bins (true square food court!)
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.MALL_WALL_BOT);
    setTile(walls, w, w - 1, y, TILES.MALL_WALL_BOT);
  }
  for (let y = 5; y <= 14; y++) {
    if (y === 9 || y === 10) {
      setTile(decor, w, 1, y, TILES.FC_TRASH_BIN);
      setTile(decor, w, w - 2, y, TILES.FC_TRASH_BIN);
    } else if (y < 9) {
      setTile(walls, w, 1, y, TILES.FC_COUNTER_GOLD);
      setTile(walls, w, w - 2, y, TILES.FC_COUNTER_TEAL);
    } else {
      setTile(walls, w, 1, y, TILES.FC_COUNTER_BROWN);
      setTile(walls, w, w - 2, y, TILES.FC_COUNTER_RED);
    }
  }

  // Bottom food-court railing & planters
  for (let x = 1; x < w - 1; x++) {
    setTile(walls, w, x, h - 1, TILES.MALL_RAILING);
  }
  setTile(decor, w, 3, 17, TILES.MALL_PLANTER);
  setTile(decor, w, 20, 17, TILES.MALL_PLANTER);

  // Central square food-court tables (leaving clear central & left/right walking aisles!)
  const tableClusters: Array<{ x: number; y: number; hasFood: boolean; wide?: boolean }> = [
    // Top row tables
    { x: 5, y: 7, hasFood: true },
    { x: 11, y: 7, hasFood: true },
    { x: 17, y: 7, hasFood: true },
    // Middle-left & middle-right tables
    { x: 5, y: 12, hasFood: true },
    { x: 17, y: 12, hasFood: true },
    // Our group's central table (wide 2-tile table at x=11..12, y=12!)
    { x: 11, y: 12, hasFood: false, wide: true },
    // Bottom row tables
    { x: 6, y: 16, hasFood: true },
    { x: 16, y: 16, hasFood: true },
  ];

  for (const t of tableClusters) {
    if (t.wide) {
      setTile(decor, w, t.x, t.y, TILES.FC_TABLE);
      setTile(decor, w, t.x + 1, t.y, TILES.FC_TABLE_FOOD);
      setTile(decor, w, t.x, t.y - 1, TILES.FC_CHAIR);
      setTile(decor, w, t.x + 1, t.y - 1, TILES.FC_CHAIR);
      setTile(decor, w, t.x, t.y + 1, TILES.FC_CHAIR);
      setTile(decor, w, t.x + 1, t.y + 1, TILES.FC_CHAIR);
    } else {
      setTile(decor, w, t.x, t.y, t.hasFood ? TILES.FC_TABLE_FOOD : TILES.FC_TABLE);
      setTile(decor, w, t.x - 1, t.y, TILES.FC_CHAIR);
      setTile(decor, w, t.x + 1, t.y, TILES.FC_CHAIR);
    }
  }

  for (const [lx, ly] of [
    [4, 4],
    [10, 4],
    [15, 4],
    [20, 4],
    [12, 12],
  ]) {
    objects.push({
      id: `fc_light_${lx}_${ly}`,
      name: 'FoodCourtLamp',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 66, color: '#ffe5b0', intensity: 0.16 },
    });
  }

  return {
    name: 'ch02_food_court',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 02 — SCENE 03: MINISO PLUSH & NECK PILLOW STORE (22x15)
 * Bright pastel-oak shop packed with plush panda shelves, colorful neck pillows,
 * display bins, and checkout counter — fully explorable with physics colliders!
 */
export function buildMinisoMap(): TiledCompatibleMap {
  const w = 22;
  const h = 15;
  const ground = createGrid(w, h, TILES.MINISO_FLOOR);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Perimeter Miniso walls
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 1, TILES.MINISO_WALL);
  fillRect(walls, w, 0, 2, w, 1, TILES.MINISO_WALL);

  // Iconic red MINISO sign centered on top wall (x = 10..11, y = 1)
  setTile(walls, w, 10, 1, TILES.MINISO_SIGN_L);
  setTile(walls, w, 11, 1, TILES.MINISO_SIGN_R);

  // Top shelves: Left = Plush Pandas & Bears (x=2..8), Center-Right = Colorful Neck Pillows (x=13..19)
  for (let x = 2; x <= 8; x++) {
    setTile(walls, w, x, 2, TILES.MINISO_SHELF_PLUSH);
  }
  setTile(walls, w, 9, 2, TILES.MINISO_SHELF_PLUSH);
  setTile(walls, w, 12, 2, TILES.MINISO_SHELF_PILLOW);
  for (let x = 13; x <= 19; x++) {
    setTile(walls, w, x, 2, TILES.MINISO_SHELF_PILLOW);
  }
  // Hero Panda photo alcove right under the MINISO sign (x = 10..11, y = 2 = plush panda showcase!)
  setTile(walls, w, 10, 2, TILES.MINISO_SHELF_PLUSH);
  setTile(walls, w, 11, 2, TILES.MINISO_SHELF_PILLOW);

  // Side walls lined with plush & pillow racks
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.MINISO_WALL);
    setTile(walls, w, w - 1, y, TILES.MINISO_WALL);
  }
  for (let y = 4; y <= 11; y++) {
    setTile(decor, w, 1, y, y % 2 === 0 ? TILES.MINISO_SHELF_PLUSH : TILES.MINISO_SHELF_PILLOW);
    setTile(decor, w, w - 2, y, y % 2 === 0 ? TILES.MINISO_SHELF_PILLOW : TILES.MINISO_SHELF_PLUSH);
  }

  // Bottom entrance glass wall with open doorway in center (x = 9..12)
  for (let x = 1; x < w - 1; x++) {
    if (x < 9 || x > 12) {
      setTile(walls, w, x, h - 1, TILES.MALL_RAILING);
    }
  }

  // Central Miniso display islands (leaving generous walkways!)
  // Left plushie display island (x = 5..6, y = 6..7)
  setTile(decor, w, 5, 6, TILES.MINISO_BASKET);
  setTile(decor, w, 6, 6, TILES.MINISO_SHELF_PLUSH);
  setTile(decor, w, 5, 7, TILES.MINISO_SHELF_PILLOW);
  setTile(decor, w, 6, 7, TILES.MINISO_BASKET);

  // Right plushie display island (x = 15..16, y = 6..7)
  setTile(decor, w, 15, 6, TILES.MINISO_SHELF_PILLOW);
  setTile(decor, w, 16, 6, TILES.MINISO_BASKET);
  setTile(decor, w, 15, 7, TILES.MINISO_BASKET);
  setTile(decor, w, 16, 7, TILES.MINISO_SHELF_PLUSH);

  // Checkout register bottom-right (x = 15..18, y = 11)
  setTile(decor, w, 16, 11, TILES.MINISO_REGISTER);
  setTile(decor, w, 17, 11, TILES.MINISO_REGISTER);

  // Decorative plants by entrance
  setTile(decor, w, 7, 12, TILES.MALL_PLANTER);
  setTile(decor, w, 14, 12, TILES.MALL_PLANTER);

  // Physics Colliders
  const addCol = (id: string, tx: number, ty: number, tw: number, th: number) => {
    objects.push({
      id,
      name: id,
      type: 'collider',
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      width: tw * TILE_SIZE,
      height: th * TILE_SIZE,
    });
  };
  addCol('miniso_wall_top', 0, 0, w, 3);
  addCol('miniso_wall_left', 0, 3, 2, h - 3);
  addCol('miniso_wall_right', w - 2, 3, 2, h - 3);
  addCol('miniso_wall_bot_l', 1, h - 1, 8, 1);
  addCol('miniso_wall_bot_r', 13, h - 1, 8, 1);
  addCol('miniso_island_l', 5, 6, 2, 2);
  addCol('miniso_island_r', 15, 6, 2, 2);
  addCol('miniso_register', 16, 11, 2, 1);

  for (const [lx, ly] of [
    [6, 4],
    [11, 4],
    [16, 4],
    [11, 9],
  ]) {
    objects.push({
      id: `miniso_light_${lx}_${ly}`,
      name: 'MinisoLight',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 74, color: '#fff2ea', intensity: 0.14 },
    });
  }

  return {
    name: 'ch02_miniso',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 02 — SCENE 04: EVENING BAKU WALK & ICHERISHEHER METRO PYRAMID (34x16)
 * Golden-uplighted Old City limestone fortress walls along an evening Baku promenade,
 * opening onto the granite plaza of Icherisheher Metro with its iconic glowing Glass Pyramid!
 */
export function buildIcherisheherWalkMap(): TiledCompatibleMap {
  const w = 34;
  const h = 16;
  const ground = createGrid(w, h, TILES.BAKU_PAVER);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Deep evening sky along the very top
  fillRect(ground, w, 0, 0, w, 5, TILES.NIGHT_SKY);

  // Patterned evening promenade stripe
  for (let x = 0; x < 22; x += 2) {
    setTile(ground, w, x, 8, TILES.BAKU_PAVER_ALT);
    setTile(ground, w, x, 10, TILES.BAKU_PAVER_ALT);
  }

  // Granite Metro Plaza on the right side (x = 22..33, y = 5..14)
  fillRect(ground, w, 22, 5, 12, 10, TILES.METRO_PLAZA_TILE);
  // Subtle dark asphalt evening avenue along very bottom edge
  fillRect(ground, w, 0, 14, w, 2, TILES.ASPHALT);
  for (let x = 1; x < w; x += 3) {
    setTile(ground, w, x, 15, TILES.ASPHALT_DASH_H);
  }
  for (let x = 0; x < w; x++) {
    setTile(ground, w, x, 13, TILES.SIDEWALK_CURB_B);
  }

  // --- ICHERISHEHER OLD CITY FORTRESS WALLS (x = 0..21, y = 2..4) ---
  for (let x = 0; x <= 21; x++) {
    setTile(walls, w, x, 2, TILES.OLD_CITY_WALL_TOP);
    setTile(walls, w, x, 3, x === 6 || x === 14 ? TILES.OLD_CITY_ARCH : TILES.OLD_CITY_WALL_MID);
    setTile(walls, w, x, 4, TILES.OLD_CITY_WALL_BOT);
  }

  // Evening Baku boulevard streetlamps, benches & fairy-lit hedges
  for (const bx of [3, 10, 17]) {
    setTile(decor, w, bx, 5, TILES.BOULEVARD_BENCH_L);
    setTile(decor, w, bx + 1, 5, TILES.BOULEVARD_BENCH_R);
  }

  for (const hx of [1, 8, 15, 20]) {
    setTile(decor, w, hx, 5, TILES.EVENING_BUSH);
  }

  // Warm boulevard streetlamps along top & bottom of promenade
  for (const lx of [5, 12, 19, 23, 32]) {
    setTile(decor, w, lx, 6, TILES.LAMP_POST);
    setTile(overlay, w, lx, 5, TILES.LAMP_TOP);
    objects.push({
      id: `baku_lamp_${lx}`,
      name: 'BakuLamp',
      type: 'light',
      x: lx * TILE_SIZE + 8,
      y: 6 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 68, color: '#ffcf7a', intensity: 0.25 },
    });
  }

  // Baku Metro "M" pylon sign standing beside the glass pyramid plaza
  setTile(decor, w, 24, 7, TILES.METRO_SIGN_POST);

  // Subtle ambient glow from the Icherisheher Glass Pyramid landmark (centered at x=28.5, y=5.5)
  objects.push({
    id: 'pyramid_glow_core',
    name: 'PyramidGlow',
    type: 'light',
    x: 28.5 * TILE_SIZE,
    y: 6.5 * TILE_SIZE,
    width: 16,
    height: 16,
    properties: { radius: 112, color: '#a8dcff', intensity: 0.26 },
  });
  objects.push({
    id: 'pyramid_door_warmth',
    name: 'PyramidDoorLight',
    type: 'light',
    x: 28.5 * TILE_SIZE,
    y: 8 * TILE_SIZE,
    width: 16,
    height: 16,
    properties: { radius: 74, color: '#ffd98a', intensity: 0.28 },
  });

  // Physics Colliders for the playable evening walk
  const addCol = (id: string, tx: number, ty: number, tw: number, th: number) => {
    objects.push({
      id,
      name: id,
      type: 'collider',
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      width: tw * TILE_SIZE,
      height: th * TILE_SIZE,
    });
  };
  addCol('baku_top_wall', 0, 0, 22, 6);
  addCol('baku_pyramid_col', 25, 2, 7, 6);
  addCol('baku_bottom_road', 0, 13, w, 3);
  addCol('baku_left_bound', -1, 0, 1, h);
  addCol('baku_right_bound', w, 0, 1, h);

  return {
    name: 'ch02_icherisheher_walk',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}
