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
 * CHAPTER 03 — SCENE 01: REAL BAKU ROUTE FROM SAHIL METRO TO PARK BULVAR MALL (42x18)
 * West (x=1..8):  Sahil Metro ("SAHİL") stone pavilion & plaza
 * Mid-W (x=9..17): Sahil Garden ("Sahil Bağı") green park & central limestone fountain
 * Center (x=18..22): Neftchilar Avenue ("Neftçilər pr.") crosswalk & underpass stairs
 * Mid-E (x=23..30): Baku Boulevard ("Dənizkənarı Bulvar") palms, lamps & Caspian Sea edge
 * East (x=31..40): Wide illuminated plaza right in front of Park Bulvar Mall!
 */
export function buildSahilToParkBulvarMap(): TiledCompatibleMap {
  const w = 42;
  const h = 18;
  const ground = createGrid(w, h, TILES.BAKU_PAVER);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Checkerboard Baku evening stone pavers along main walking corridor
  for (let y = 5; y <= 14; y++) {
    for (let x = 1; x < w - 1; x++) {
      if ((x + y) % 2 === 0) {
        setTile(ground, w, x, y, TILES.BAKU_PAVER_ALT);
      }
    }
  }

  // Deep December evening sky strip across top rows (y = 0..4)
  fillRect(ground, w, 0, 0, w, 5, TILES.NIGHT_SKY);

  // --- ZONE 1: SAHIL METRO ("SAHİL", x = 1..8) ---
  fillRect(ground, w, 1, 5, 8, 9, TILES.METRO_PLAZA_TILE);
  setTile(decor, w, 2, 6, TILES.METRO_SIGN_POST);
  setTile(decor, w, 8, 6, TILES.LAMP_POST);
  setTile(overlay, w, 8, 5, TILES.LAMP_TOP);
  setTile(decor, w, 3, 13, TILES.BOULEVARD_BENCH_L);
  setTile(decor, w, 4, 13, TILES.BOULEVARD_BENCH_R);

  // --- ZONE 2: SAHIL GARDEN ("Sahil Bağı", x = 9..17) ---
  // North park lawn with central Sahil Garden stone fountain!
  fillRect(ground, w, 9, 5, 9, 4, TILES.GRASS_DARK);
  fillRect(ground, w, 12, 6, 3, 2, TILES.COURTYARD_STONE);
  setTile(decor, w, 13, 6, TILES.SAHIL_FOUNTAIN);
  setTile(decor, w, 10, 6, TILES.TREE_TRUNK);
  setTile(overlay, w, 9, 4, TILES.TREE_CANOPY_TL);
  setTile(overlay, w, 10, 4, TILES.TREE_CANOPY_TR);
  setTile(overlay, w, 9, 5, TILES.TREE_CANOPY_BL);
  setTile(overlay, w, 10, 5, TILES.TREE_CANOPY_BR);

  setTile(decor, w, 16, 6, TILES.TREE_TRUNK);
  setTile(overlay, w, 15, 4, TILES.TREE_CANOPY_TL);
  setTile(overlay, w, 16, 4, TILES.TREE_CANOPY_TR);
  setTile(overlay, w, 15, 5, TILES.TREE_CANOPY_BL);
  setTile(overlay, w, 16, 5, TILES.TREE_CANOPY_BR);

  // Southern park lawn strip + evening fairy-light bushes
  fillRect(ground, w, 9, 13, 9, 5, TILES.GRASS_DARK);
  setTile(decor, w, 11, 13, TILES.EVENING_BUSH);
  setTile(decor, w, 14, 13, TILES.BOULEVARD_BENCH_L);
  setTile(decor, w, 15, 13, TILES.BOULEVARD_BENCH_R);
  setTile(decor, w, 16, 8, TILES.LAMP_POST);
  setTile(overlay, w, 16, 7, TILES.LAMP_TOP);

  // --- ZONE 3: NEFTCHILAR AVENUE (x = 18..22) ---
  fillRect(ground, w, 18, 4, 5, 14, TILES.ASPHALT);
  for (let y = 4; y < h; y++) {
    setTile(ground, w, 20, y, TILES.ASPHALT_DASH_V);
  }
  // Crosswalk & Baku pedestrian underpass entrance across Neftchilar Ave (y = 9..11)
  for (let x = 18; x <= 22; x++) {
    setTile(ground, w, x, 9, TILES.CROSSWALK);
    setTile(ground, w, x, 10, TILES.CROSSWALK);
    setTile(ground, w, x, 11, TILES.CROSSWALK);
  }
  setTile(decor, w, 18, 7, TILES.UNDERPASS_STAIRS);
  setTile(decor, w, 22, 7, TILES.UNDERPASS_STAIRS);

  // --- ZONE 4: BAKU BOULEVARD ("Dənizkənarı Bulvar", x = 23..30) ---
  // Evening Boulevard palms, stone planters, and Caspian Sea shimmering along south edge!
  for (const px of [24, 27, 30]) {
    setTile(decor, w, px, 6, TILES.BOULEVARD_PALM);
  }
  setTile(decor, w, 25, 6, TILES.LAMP_POST);
  setTile(overlay, w, 25, 5, TILES.LAMP_TOP);
  setTile(decor, w, 29, 6, TILES.LAMP_POST);
  setTile(overlay, w, 29, 5, TILES.LAMP_TOP);

  setTile(decor, w, 24, 13, TILES.EVENING_BUSH);
  setTile(decor, w, 26, 13, TILES.BOULEVARD_BENCH_L);
  setTile(decor, w, 27, 13, TILES.BOULEVARD_BENCH_R);
  setTile(decor, w, 29, 13, TILES.EVENING_BUSH);

  // Caspian Sea water along the southern Baku Boulevard waterfront (y = 15..17, x = 23..41)
  fillRect(ground, w, 23, 14, 19, 1, TILES.SIDEWALK_CURB_B);
  fillRect(ground, w, 23, 15, 19, 3, TILES.CASPIAN_WATER);
  // Subtle seawall railing along promenade edge
  for (let x = 23; x <= 40; x++) {
    setTile(walls, w, x, 14, TILES.MALL_RAILING);
  }

  // --- ZONE 5: PARK BULVAR MALL PLAZA (x = 31..40) ---
  fillRect(ground, w, 31, 6, 10, 8, TILES.METRO_PLAZA_TILE);
  // Subtle inlaid golden plaza welcome carpet directly in front of Park Bulvar entrance
  fillRect(ground, w, 34, 8, 4, 4, TILES.MALL_FLOOR_ACCENT);
  setTile(decor, w, 32, 7, TILES.BOULEVARD_PALM);
  setTile(decor, w, 39, 7, TILES.BOULEVARD_PALM);
  setTile(decor, w, 32, 12, TILES.LAMP_POST);
  setTile(overlay, w, 32, 11, TILES.LAMP_TOP);
  setTile(decor, w, 39, 12, TILES.LAMP_POST);
  setTile(overlay, w, 39, 11, TILES.LAMP_TOP);

  // Colliders: outer bounds + top park/facade line + southern edge
  objects.push(
    { id: 'c_top_metro', name: 'TopMetro', type: 'collider', x: 0, y: 0, width: 9 * TILE_SIZE, height: 6 * TILE_SIZE },
    { id: 'c_top_garden', name: 'TopGarden', type: 'collider', x: 9 * TILE_SIZE, y: 0, width: 9 * TILE_SIZE, height: 8 * TILE_SIZE },
    { id: 'c_top_ave', name: 'TopAve', type: 'collider', x: 18 * TILE_SIZE, y: 0, width: 5 * TILE_SIZE, height: 8 * TILE_SIZE },
    { id: 'c_top_blvd', name: 'TopBlvd', type: 'collider', x: 23 * TILE_SIZE, y: 0, width: 8 * TILE_SIZE, height: 7 * TILE_SIZE },
    { id: 'c_top_pb', name: 'TopParkBulvar', type: 'collider', x: 31 * TILE_SIZE, y: 0, width: 11 * TILE_SIZE, height: 7 * TILE_SIZE },
    { id: 'c_bot_all', name: 'BottomWall', type: 'collider', x: 0, y: 13 * TILE_SIZE, width: w * TILE_SIZE, height: 5 * TILE_SIZE },
    { id: 'c_left', name: 'LeftWall', type: 'collider', x: 0, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'c_right', name: 'RightWall', type: 'collider', x: (w - 1) * TILE_SIZE, y: 0, width: TILE_SIZE, height: h * TILE_SIZE }
  );

  // Warm December evening streetlamp & Park Bulvar facade glow pools
  for (const [lx, ly, col, radius] of [
    [5, 6, '#ffd27a', 68],
    [13, 7, '#7ec4ff', 58],
    [16, 8, '#ffd27a', 60],
    [25, 6, '#ffd27a', 60],
    [29, 6, '#ffd27a', 60],
    [36, 7, '#8ad4ff', 88],
    [36, 9, '#ffe2a6', 76],
  ] as [number, number, string, number][]) {
    objects.push({
      id: `ch03_ext_light_${lx}_${ly}`,
      name: 'EveningGlow',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius, color: col, intensity: 0.2 },
    });
  }

  return {
    name: 'ch03_sahil_to_park_bulvar',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 03 — SCENE 02: PARK BULVAR (-1 FLOOR) SUPERMARKET (22x15)
 * Bright supermarket aisles with chips shelves, chilled drinks fridges,
 * checkout conveyor belt, and Park Bulvar glass elevator up to 4F Park Cinema!
 */
export function buildSupermarketMap(): TiledCompatibleMap {
  const w = 22;
  const h = 15;
  const ground = createGrid(w, h, TILES.SUPERMARKET_FLOOR);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Perimeter walls
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 2, TILES.SUPERMARKET_WALL);
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.SUPERMARKET_WALL);
    setTile(walls, w, w - 1, y, TILES.SUPERMARKET_WALL);
  }
  fillRect(walls, w, 0, h - 1, w, 1, TILES.SUPERMARKET_WALL);

  // Entry escalator from ground floor (top-left x=2..3, y=1..2)
  setTile(walls, w, 2, 1, TILES.ESCALATOR_STEP);
  setTile(walls, w, 3, 1, TILES.ESCALATOR_STEP);
  setTile(walls, w, 2, 2, TILES.ESCALATOR_STEP);
  setTile(walls, w, 3, 2, TILES.ESCALATOR_STEP);

  // Park Bulvar panoramic glass elevator to 4F Park Cinema (top-right x=18..19, y=2)
  setTile(walls, w, 18, 2, TILES.GLASS_ELEVATOR);
  setTile(walls, w, 19, 2, TILES.GLASS_ELEVATOR);

  // CHIPS AISLE (left/center snack island: x=4..8, y=5..6)
  for (let x = 4; x <= 8; x++) {
    setTile(decor, w, x, 5, TILES.SHELF_CHIPS);
    setTile(decor, w, x, 6, TILES.SHELF_CHIPS);
  }

  // CHILLED DRINKS FRIDGE WALL (right aisle: x=14..18, y=5..6 + back fridge along x=13..16, y=2)
  for (let x = 13; x <= 16; x++) {
    setTile(decor, w, x, 2, TILES.FRIDGE_DRINKS);
  }
  for (let x = 14; x <= 18; x++) {
    setTile(decor, w, x, 6, TILES.FRIDGE_DRINKS);
  }

  // EXTRA SNACK SHELF (back-left x=6..9, y=2)
  for (let x = 6; x <= 9; x++) {
    setTile(decor, w, x, 2, TILES.SHELF_CHIPS);
  }

  // SUPERMARKET CHECKOUT COUNTERS (bottom center-left x=6..9, y=11)
  for (let x = 6; x <= 9; x++) {
    setTile(decor, w, x, 11, TILES.SUPERMARKET_CHECKOUT);
  }

  // Baskets & store planters
  setTile(decor, w, 2, 12, TILES.MINISO_BASKET);
  setTile(decor, w, 19, 12, TILES.MALL_PLANTER);

  // Physics colliders
  objects.push(
    { id: 'sm_top', name: 'TopWall', type: 'collider', x: 0, y: 0, width: w * TILE_SIZE, height: 3 * TILE_SIZE },
    { id: 'sm_bot', name: 'BotWall', type: 'collider', x: 0, y: (h - 1) * TILE_SIZE, width: w * TILE_SIZE, height: TILE_SIZE },
    { id: 'sm_left', name: 'LeftWall', type: 'collider', x: 0, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'sm_right', name: 'RightWall', type: 'collider', x: (w - 1) * TILE_SIZE, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'sm_chips', name: 'ChipsShelf', type: 'collider', x: 4 * TILE_SIZE, y: 5 * TILE_SIZE, width: 5 * TILE_SIZE, height: 2 * TILE_SIZE },
    { id: 'sm_drinks', name: 'DrinksFridge', type: 'collider', x: 14 * TILE_SIZE, y: 6 * TILE_SIZE, width: 5 * TILE_SIZE, height: TILE_SIZE },
    { id: 'sm_checkout', name: 'Checkout', type: 'collider', x: 6 * TILE_SIZE, y: 11 * TILE_SIZE, width: 4 * TILE_SIZE, height: TILE_SIZE }
  );

  // Crisp bright supermarket ceiling lights
  for (const [lx, ly] of [
    [6, 4],
    [16, 4],
    [11, 9],
  ]) {
    objects.push({
      id: `sm_light_${lx}_${ly}`,
      name: 'MarketLight',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 84, color: '#f2f9ff', intensity: 0.14 },
    });
  }

  return {
    name: 'ch03_supermarket',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * CHAPTER 03 — SCENE 03: PARK BULVAR TOP FLOOR (4F) — PARK CINEMA LOBBY & FNAF HALL (24x19)
 * Bottom half (y=12..17): Park Cinema 4F Lobby w/ glass elevator, popcorn bar & FNAF movie poster
 * Top half    (y=1..10):  Dark crimson Park Cinema Theater Hall w/ wide glowing FNAF screen & 3 rows of seats!
 */
export function buildParkCinemaMap(): TiledCompatibleMap {
  const w = 24;
  const h = 19;
  const ground = createGrid(w, h, TILES.CINEMA_CARPET);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Perimeter walls
  fillRect(walls, w, 0, 0, w, 1, TILES.WALL_VOID);
  fillRect(walls, w, 0, 1, w, 2, TILES.CINEMA_WALL);
  for (let y = 1; y < h; y++) {
    setTile(walls, w, 0, y, TILES.CINEMA_WALL);
    setTile(walls, w, w - 1, y, TILES.CINEMA_WALL);
  }
  fillRect(walls, w, 0, h - 1, w, 1, TILES.CINEMA_WALL);

  // --- UPPER HALF: THEATER HALL (y = 1..10) ---
  // Big glowing FNAF Cinema Screen across north wall (x = 5..18, y = 2)
  for (let x = 5; x <= 18; x++) {
    setTile(walls, w, x, 2, TILES.CINEMA_SCREEN);
  }

  // 3 rows of plush red cinema seats (y = 5, 7, 9; x = 6..17) with clear side aisles!
  for (const rowY of [5, 7, 9]) {
    for (let x = 6; x <= 17; x++) {
      setTile(decor, w, x, rowY, TILES.CINEMA_SEAT);
    }
  }

  // Dividing wall between Cinema Hall and 4F Lobby (y = 11), with wide central theater entrance (x = 10..13)
  for (let x = 1; x < w - 1; x++) {
    if (x < 10 || x > 13) {
      setTile(walls, w, x, 11, TILES.CINEMA_WALL);
    }
  }
  // Glowing FNAF Movie Poster mounted on lobby-side dividing wall! (x = 7 and x = 16, y = 11)
  setTile(walls, w, 7, 11, TILES.CINEMA_POSTER_TILE);
  setTile(walls, w, 16, 11, TILES.CINEMA_POSTER_TILE);

  // --- LOWER HALF: PARK CINEMA 4F LOBBY (y = 12..17) ---
  // Glass elevator arrival shaft on left wall (x = 2..3, y = 12)
  setTile(walls, w, 2, 11, TILES.GLASS_ELEVATOR);
  setTile(walls, w, 3, 11, TILES.GLASS_ELEVATOR);

  // Popcorn & Concession bar along right lobby (x = 18..21, y = 14)
  for (let x = 18; x <= 21; x++) {
    setTile(decor, w, x, 14, TILES.POPCORN_COUNTER);
  }

  // Cozy lobby lounge sofa on bottom-left (x = 3..5, y = 16)
  setTile(decor, w, 3, 16, TILES.SOFA_L);
  setTile(decor, w, 4, 16, TILES.SOFA_M);
  setTile(decor, w, 5, 16, TILES.SOFA_R);

  // Colliders for lobby exploration (before seating sequence)
  objects.push(
    { id: 'cin_top', name: 'TopWall', type: 'collider', x: 0, y: 0, width: w * TILE_SIZE, height: 3 * TILE_SIZE },
    { id: 'cin_bot', name: 'BotWall', type: 'collider', x: 0, y: (h - 1) * TILE_SIZE, width: w * TILE_SIZE, height: TILE_SIZE },
    { id: 'cin_left', name: 'LeftWall', type: 'collider', x: 0, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'cin_right', name: 'RightWall', type: 'collider', x: (w - 1) * TILE_SIZE, y: 0, width: TILE_SIZE, height: h * TILE_SIZE },
    { id: 'cin_div_l', name: 'DivL', type: 'collider', x: TILE_SIZE, y: 11 * TILE_SIZE, width: 9 * TILE_SIZE, height: TILE_SIZE },
    { id: 'cin_div_r', name: 'DivR', type: 'collider', x: 14 * TILE_SIZE, y: 11 * TILE_SIZE, width: 9 * TILE_SIZE, height: TILE_SIZE },
    { id: 'cin_popcorn', name: 'PopcornBar', type: 'collider', x: 18 * TILE_SIZE, y: 14 * TILE_SIZE, width: 4 * TILE_SIZE, height: TILE_SIZE },
    { id: 'cin_sofa', name: 'LobbySofa', type: 'collider', x: 3 * TILE_SIZE, y: 16 * TILE_SIZE, width: 3 * TILE_SIZE, height: TILE_SIZE }
  );

  // Warm cinema lobby sconces + soft screen glow in hall
  for (const [lx, ly, col, radius] of [
    [12, 3, '#b8c8ff', 105],
    [7, 13, '#ffd27a', 64],
    [16, 13, '#ffd27a', 64],
    [19, 15, '#ffbe6b', 60],
  ] as [number, number, string, number][]) {
    objects.push({
      id: `cin_light_${lx}_${ly}`,
      name: 'CinemaLight',
      type: 'light',
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius, color: col, intensity: 0.2 },
    });
  }

  return {
    name: 'ch03_park_cinema',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}
