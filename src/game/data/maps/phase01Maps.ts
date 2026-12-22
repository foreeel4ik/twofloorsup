import { TILE_SIZE } from '../../config/gameConfig';
import { TILES } from './tileIds';

export interface TiledRectObject {
  id: string;
  name: string;
  type: 'collider' | 'interactable' | 'light' | 'waypoint';
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: Record<string, string | number | boolean>;
}

export interface TiledCompatibleMap {
  name: string;
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: {
    ground: number[];
    walls: number[];
    decor: number[];
    overlay: number[];
  };
  objects: TiledRectObject[];
}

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
 * SCENE 01 & 02 — EVENING STREET & BUILDING ENTRANCE (32x22 tiles)
 * Route: Walk UP along evening boulevard sidewalk -> TURN LEFT onto cross-street -> Building Entrance (2F sign)
 */
export function buildStreetMap(): TiledCompatibleMap {
  const w = 32;
  const h = 22;
  const ground = createGrid(w, h, TILES.SIDEWALK);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Night sky top band
  fillRect(ground, w, 0, 0, w, 2, TILES.NIGHT_SKY);

  // Horizontal cross-street asphalt (y = 10..12, x = 0..24)
  fillRect(ground, w, 0, 10, 24, 3, TILES.ASPHALT);
  for (let x = 1; x < 23; x += 3) {
    setTile(ground, w, x, 11, TILES.ASPHALT_DASH_H);
  }

  // Vertical evening boulevard asphalt (x = 24..29, y = 0..22)
  fillRect(ground, w, 24, 0, 6, h, TILES.ASPHALT);
  for (let y = 1; y < h; y += 3) {
    setTile(ground, w, 26, y, TILES.ASPHALT_DASH_V);
  }
  // Crosswalk stripes at intersection
  for (let y = 10; y <= 12; y++) {
    setTile(ground, w, 23, y, TILES.CROSSWALK);
  }

  // Sidewalk curbs
  for (let y = 0; y < h; y++) {
    setTile(ground, w, 23, y, y >= 10 && y <= 12 ? TILES.CROSSWALK : TILES.SIDEWALK_CURB_R);
  }
  for (let x = 0; x < 23; x++) {
    setTile(ground, w, x, 9, TILES.SIDEWALK_CURB_B);
    setTile(ground, w, x, 13, TILES.SIDEWALK_CURB_T);
  }

  // Courtyard paving right in front of the building entrance
  fillRect(ground, w, 4, 7, 5, 2, TILES.COURTYARD_STONE);

  // --- UPPER CITY BUILDING FACADE (x = 0..22, y = 1..6) ---
  fillRect(walls, w, 0, 1, 23, 1, TILES.WALL_ROOF);
  fillRect(walls, w, 0, 2, 23, 1, TILES.WALL_STONE_TOP);
  fillRect(walls, w, 0, 3, 23, 2, TILES.WALL_STONE_MID);
  fillRect(walls, w, 0, 5, 23, 2, TILES.WALL_STONE_BOT);

  // Windows across upper stories
  const litCols = [2, 5, 6, 9, 13, 16, 19, 21];
  const darkCols = [3, 11, 14, 18];
  for (const col of litCols) {
    setTile(walls, w, col, 3, TILES.WINDOW_LIT);
  }
  for (const col of darkCols) {
    setTile(walls, w, col, 3, TILES.WINDOW_DARK);
  }
  for (let x = 1; x <= 21; x += 3) {
    setTile(walls, w, x, 4, x % 2 === 1 ? TILES.WINDOW_LIT : TILES.WINDOW_DARK);
  }

  // Ground-floor shop awnings
  for (let x = 10; x <= 14; x++) setTile(walls, w, x, 5, TILES.AWNING_TEAL);
  for (let x = 17; x <= 20; x++) setTile(walls, w, x, 5, TILES.AWNING_RED);

  // TARGET BUILDING ENTRANCE + "2F" SIGN at x = 5..6, y = 6
  setTile(walls, w, 5, 6, TILES.BUILDING_DOOR_L);
  setTile(walls, w, 6, 6, TILES.BUILDING_DOOR_R);
  setTile(walls, w, 5, 5, TILES.DOOR_SIGN_2F);
  setTile(walls, w, 6, 5, TILES.WINDOW_LIT);

  // --- LOWER-LEFT CITY BLOCK (x = 0..17, y = 14..21) ---
  fillRect(walls, w, 0, 14, 18, 1, TILES.WALL_ROOF);
  fillRect(walls, w, 0, 15, 18, 1, TILES.WALL_STONE_TOP);
  fillRect(walls, w, 0, 16, 18, 3, TILES.WALL_STONE_MID);
  fillRect(walls, w, 0, 19, 18, 3, TILES.WALL_STONE_BOT);
  for (let x = 2; x <= 16; x += 3) {
    setTile(walls, w, x, 16, x % 2 === 0 ? TILES.WINDOW_LIT : TILES.WINDOW_DARK);
    setTile(walls, w, x, 18, x % 2 === 1 ? TILES.WINDOW_LIT : TILES.WINDOW_DARK);
  }

  // Right-side building edge across avenue
  fillRect(walls, w, 30, 0, 2, h, TILES.WALL_STONE_MID);
  for (let y = 3; y < h - 2; y += 4) {
    setTile(walls, w, 30, y, TILES.WINDOW_LIT);
  }

  // --- STREET PROPS: Streetlamps, Benches, Planters, Evening Trees ---
  const lampPositions = [
    { x: 3, y: 7 },
    { x: 11, y: 7 },
    { x: 18, y: 7 },
    { x: 22, y: 14 },
    { x: 22, y: 19 },
  ];
  for (const lp of lampPositions) {
    setTile(decor, w, lp.x, lp.y, TILES.LAMP_POST);
    setTile(overlay, w, lp.x, lp.y - 1, TILES.LAMP_TOP);
    objects.push({
      id: `lamp_${lp.x}_${lp.y}`,
      name: 'Streetlamp',
      type: 'light',
      x: lp.x * TILE_SIZE + 8,
      y: lp.y * TILE_SIZE - 4,
      width: 16,
      height: 16,
      properties: { radius: 46, color: 0xffc970, alpha: 0.2 },
    });
  }

  // Entrance warm doorway glow
  objects.push({
    id: 'door_glow',
    name: 'Building Entrance Glow',
    type: 'light',
    x: 6 * TILE_SIZE,
    y: 6.5 * TILE_SIZE,
    width: 16,
    height: 16,
    properties: { radius: 38, color: 0xffb85c, alpha: 0.24 },
  });

  // Benches & planters
  setTile(decor, w, 14, 7, TILES.BENCH_L);
  setTile(decor, w, 15, 7, TILES.BENCH_R);
  setTile(decor, w, 8, 7, TILES.PLANTER_BOX);
  setTile(decor, w, 19, 15, TILES.PLANTER_BOX);

  // Evening trees along street edges
  const trees = [
    { x: 1, y: 8 },
    { x: 18, y: 18 },
  ];
  for (const t of trees) {
    setTile(decor, w, t.x, t.y, TILES.TREE_TRUNK);
    setTile(overlay, w, t.x - 1, t.y - 2, TILES.TREE_CANOPY_TL);
    setTile(overlay, w, t.x, t.y - 2, TILES.TREE_CANOPY_TR);
    setTile(overlay, w, t.x - 1, t.y - 1, TILES.TREE_CANOPY_BL);
    setTile(overlay, w, t.x, t.y - 1, TILES.TREE_CANOPY_BR);
  }

  return {
    name: 'street',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * SCENE 03 — TWO-FLOOR STAIRCASE (24x30 tiles)
 * Clearly shows Ground Lobby -> Flight 1 -> FLOOR 1 Landing -> Flight 2 -> FLOOR 2 Landing -> Turn RIGHT to Anti-Cafe Door
 */
export function buildStaircaseMap(): TiledCompatibleMap {
  const w = 24;
  const h = 30;
  const ground = createGrid(w, h, TILES.WALL_VOID);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Outer stairwell enclosure walls (x = 5..18, y = 2..28)
  fillRect(walls, w, 5, 2, 14, 1, TILES.STAIR_WALL_TOP);
  fillRect(walls, w, 5, 3, 14, 1, TILES.STAIR_WALL_MID);
  fillRect(walls, w, 5, 4, 14, 1, TILES.STAIR_WALL_BOT);

  // Side bounding walls
  for (let y = 3; y <= 28; y++) {
    setTile(walls, w, 5, y, TILES.STAIR_WALL_BOT);
    setTile(walls, w, 18, y, TILES.STAIR_WALL_BOT);
  }
  fillRect(walls, w, 5, 28, 14, 1, TILES.STAIR_WALL_TOP);

  // --- GROUND LOBBY (y = 24..27, x = 6..17) ---
  fillRect(ground, w, 6, 24, 12, 4, TILES.LOBBY_TILE);
  // Bottom entrance doorway
  setTile(walls, w, 11, 28, TILES.INTERIOR_DOOR_H);
  setTile(walls, w, 12, 28, TILES.INTERIOR_DOOR_H);

  // --- FLIGHT 1: Ground -> Floor 1 (Left stairs: x = 7..10, y = 18..23) ---
  fillRect(ground, w, 6, 18, 12, 6, TILES.WALL_VOID);
  fillRect(ground, w, 7, 18, 4, 6, TILES.STAIR_STEP_UP);
  for (let y = 18; y <= 23; y++) {
    setTile(decor, w, 6, y, TILES.RAIL_V);
    setTile(decor, w, 11, y, TILES.RAIL_V);
  }
  // Stairwell shaft wall behind right side of Flight 1
  fillRect(walls, w, 12, 18, 6, 6, TILES.STAIR_WALL_MID);

  // --- FLOOR 1 LANDING (y = 14..17, x = 6..17) ---
  fillRect(ground, w, 6, 14, 12, 4, TILES.STAIR_LANDING);
  fillRect(walls, w, 6, 13, 7, 1, TILES.STAIR_WALL_MID);
  setTile(walls, w, 8, 13, TILES.STAIR_WINDOW);
  setTile(walls, w, 11, 13, TILES.SIGN_1F);

  // --- FLIGHT 2: Floor 1 -> Floor 2 (Right stairs: x = 13..16, y = 8..13) ---
  fillRect(ground, w, 6, 8, 12, 6, TILES.WALL_VOID);
  fillRect(ground, w, 13, 8, 4, 6, TILES.STAIR_STEP_UP);
  for (let y = 8; y <= 13; y++) {
    setTile(decor, w, 12, y, TILES.RAIL_V);
    setTile(decor, w, 17, y, TILES.RAIL_V);
  }
  // Stairwell shaft wall behind left side of Flight 2
  fillRect(walls, w, 6, 8, 6, 5, TILES.STAIR_WALL_MID);

  // --- FLOOR 2 LANDING (y = 5..7, x = 6..17) ---
  fillRect(ground, w, 6, 5, 12, 3, TILES.STAIR_LANDING);
  setTile(walls, w, 9, 3, TILES.STAIR_WINDOW);
  setTile(walls, w, 11, 3, TILES.SIGN_2F);
  setTile(walls, w, 14, 3, TILES.STAIR_WINDOW);

  // Anti-Cafe entrance door on the RIGHT wall of Floor 2!
  setTile(walls, w, 18, 6, 0);
  setTile(ground, w, 18, 6, TILES.INTERIOR_DOOR_V);

  // Warm stairwell ceiling lights
  const lights = [
    { id: 'stair_light_0', x: 11.5 * TILE_SIZE, y: 25 * TILE_SIZE, r: 44 },
    { id: 'stair_light_1', x: 11.5 * TILE_SIZE, y: 15.5 * TILE_SIZE, r: 48 },
    { id: 'stair_light_2', x: 12 * TILE_SIZE, y: 6 * TILE_SIZE, r: 48 },
    { id: 'anticafe_door_glow', x: 18 * TILE_SIZE, y: 6.5 * TILE_SIZE, r: 34 },
  ];
  for (const l of lights) {
    objects.push({
      id: l.id,
      name: l.id,
      type: 'light',
      x: l.x,
      y: l.y,
      width: 16,
      height: 16,
      properties: { radius: l.r, color: 0xffcc75, alpha: 0.2 },
    });
  }

  return {
    name: 'staircase',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * UNIFIED 6-ZONE ANTI-CAFE MAP (44x23 tiles) — Built 1:1 from the user's floorplan sketch:
 *  1. Main Hall (top-left) + entry door top-left + L-shaped reception right in front of entry
 *  2. Long Corridor (bottom) with evening windows along the bottom wall, connecting 1, 3, 4, and 6
 *  3. Main Group Room (center-top) with chat members & Ayla; door at lower-left into Corridor 2
 *  4. Vertical Corridor (between 3 and 5) leading up to Kitchen 5
 *  5. Kitchen (top-right) — counter, sink, stove/kettle, fridge, water cooler, tea table
 *  6. Toilet (bottom-right) — furnished inside (tiles, mirror, sink, toilet), door locked by default
 */
export function buildAntiCafeFullMap(options: { bathroomUnlocked?: boolean } = {}): TiledCompatibleMap {
  const bathroomUnlocked = options.bathroomUnlocked ?? false;
  const w = 44;
  const h = 23;
  const ground = createGrid(w, h, TILES.WALL_VOID);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  const paintWood = (x0: number, y0: number, rw: number, rh: number) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) {
        setTile(ground, w, x, y, (x + y) % 2 === 0 ? TILES.WOOD_FLOOR : TILES.WOOD_FLOOR_ALT);
      }
    }
  };

  // --- ZONE 1: MAIN HALL & L-SHAPED RECEPTION (x = 2..10, y = 4..13) ---
  paintWood(2, 4, 9, 10);
  fillRect(walls, w, 1, 1, 11, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 1, 2, 11, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 1, 3, 11, 1, TILES.CAFE_WALL_BOT);
  setTile(walls, w, 4, 2, TILES.CAFE_WALL_LIGHTS);
  setTile(walls, w, 7, 2, TILES.CHALKBOARD);
  setTile(walls, w, 8, 2, TILES.CHALKBOARD);
  setTile(walls, w, 10, 2, TILES.CAFE_WALL_LIGHTS);

  // Left outer wall of Hall 1 + Corridor 2 (x = 1, y = 2..20)
  for (let y = 2; y <= 20; y++) {
    setTile(walls, w, 1, y, TILES.CAFE_WALL_BOT);
  }
  // Entry door from 2F stairwell at top-left of Hall 1 (x = 1, y = 5..6)
  setTile(walls, w, 1, 5, 0);
  setTile(walls, w, 1, 6, 0);
  setTile(ground, w, 1, 5, TILES.GROUP_DOOR_OPEN);
  setTile(ground, w, 1, 6, TILES.GROUP_DOOR_OPEN);

  // L-shaped reception desk right in front of the entrance (matching sketch!)
  setTile(decor, w, 7, 6, TILES.COUNTER_TOP);
  setTile(decor, w, 8, 6, TILES.COUNTER_TEA);
  setTile(decor, w, 9, 6, TILES.COUNTER_TOP);
  setTile(decor, w, 10, 6, TILES.COUNTER_FRONT);
  setTile(decor, w, 7, 7, TILES.COUNTER_FRONT);
  setTile(decor, w, 7, 8, TILES.COUNTER_FRONT);
  setTile(decor, w, 7, 9, TILES.COUNTER_FRONT);
  setTile(decor, w, 3, 4, TILES.PLANT_POT);
  setTile(decor, w, 2, 11, TILES.SOFA_V);
  setTile(decor, w, 2, 12, TILES.SOFA_V);

  // --- ZONE 3: MAIN GROUP ROOM — AYLA & CHAT MEMBERS (x = 12..25, y = 4..13) ---
  paintWood(12, 4, 14, 10);
  fillRect(ground, w, 14, 6, 10, 6, TILES.CARPET_GROUP);
  fillRect(walls, w, 11, 1, 16, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 11, 2, 16, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 11, 3, 16, 1, TILES.CAFE_WALL_BOT);

  for (let x = 13; x <= 25; x += 2) {
    setTile(walls, w, x, 2, TILES.CAFE_WALL_LIGHTS);
  }
  setTile(walls, w, 13, 2, TILES.BOOKSHELF_TOP);
  setTile(walls, w, 13, 3, TILES.BOOKSHELF_BOT);
  setTile(walls, w, 17, 2, TILES.POSTER_WALL);
  setTile(walls, w, 21, 2, TILES.WALL_POSTER_MUSIC);
  setTile(walls, w, 24, 2, TILES.POSTER_WALL);

  // Vertical divider walls: 1|3 (x = 11) and 3|4 (x = 26)
  for (let y = 2; y <= 14; y++) {
    setTile(walls, w, 11, y, TILES.CAFE_WALL_BOT);
    setTile(walls, w, 26, y, TILES.CAFE_WALL_BOT);
  }

  // Room 3 furniture
  setTile(decor, w, 16, 4, TILES.TABLE_TEA);
  setTile(decor, w, 17, 4, TILES.TABLE_WOOD);
  setTile(decor, w, 21, 4, TILES.SOFA_L);
  setTile(decor, w, 22, 4, TILES.SOFA_M);
  setTile(decor, w, 23, 4, TILES.SOFA_R);
  setTile(decor, w, 25, 4, TILES.LAMP_FLOOR);

  setTile(decor, w, 17, 8, TILES.CHAIR_WOOD);
  setTile(decor, w, 18, 8, TILES.TABLE_GAMES);
  setTile(decor, w, 19, 8, TILES.TABLE_TEA);
  setTile(decor, w, 20, 8, TILES.TABLE_GAMES);
  setTile(decor, w, 21, 8, TILES.CHAIR_WOOD);

  setTile(decor, w, 19, 10, TILES.POUF_BLUE);
  setTile(decor, w, 23, 11, TILES.POUF_PLUM);
  setTile(decor, w, 12, 4, TILES.PLANT_POT);
  setTile(decor, w, 25, 12, TILES.PLANT_POT);

  // --- ZONE 4: VERTICAL CORRIDOR TO KITCHEN 5 (x = 27..30, y = 4..14) ---
  paintWood(27, 4, 4, 11);
  for (let y = 5; y <= 17; y++) {
    setTile(ground, w, 28, y, TILES.CARPET_HALL);
    setTile(ground, w, 29, y, TILES.CARPET_HALL);
  }
  fillRect(walls, w, 26, 1, 6, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 26, 2, 6, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 26, 3, 6, 1, TILES.CAFE_WALL_BOT);
  setTile(walls, w, 28, 2, TILES.CAFE_WALL_LIGHTS);
  setTile(walls, w, 29, 2, TILES.POSTER_WALL);

  // --- ZONE 5: KITCHEN (x = 32..41, y = 4..13) ---
  fillRect(ground, w, 32, 4, 10, 10, TILES.KITCHEN_FLOOR);
  fillRect(walls, w, 31, 1, 12, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 31, 2, 12, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 31, 3, 12, 1, TILES.CAFE_WALL_BOT);
  setTile(walls, w, 34, 2, TILES.CHALKBOARD);
  setTile(walls, w, 37, 2, TILES.CAFE_WALL_LIGHTS);
  setTile(walls, w, 40, 2, TILES.FRIDGE_TOP);
  setTile(walls, w, 40, 3, TILES.FRIDGE_BOT);

  // Divider wall 4|5 (x = 31) with open doorway into Kitchen 5 near top (y = 5..6)!
  for (let y = 2; y <= 14; y++) {
    if (y === 5 || y === 6) continue;
    setTile(walls, w, 31, y, TILES.CAFE_WALL_BOT);
  }
  setTile(ground, w, 31, 5, TILES.KITCHEN_FLOOR);
  setTile(ground, w, 31, 6, TILES.KITCHEN_FLOOR);
  // Outer right wall of Kitchen 5 (x = 42, y = 2..14)
  for (let y = 2; y <= 14; y++) {
    setTile(walls, w, 42, y, TILES.CAFE_WALL_BOT);
  }
  // Bottom wall of Kitchen 5 (y = 14, x = 31..42)
  fillRect(walls, w, 31, 14, 12, 1, TILES.CAFE_WALL_TOP);

  // Kitchen furnishings
  setTile(decor, w, 34, 4, TILES.KITCHEN_COUNTER);
  setTile(decor, w, 35, 4, TILES.KITCHEN_SINK);
  setTile(decor, w, 36, 4, TILES.KITCHEN_COUNTER);
  setTile(decor, w, 37, 4, TILES.KITCHEN_STOVE);
  setTile(decor, w, 38, 4, TILES.KITCHEN_COUNTER);
  setTile(decor, w, 41, 4, TILES.WATER_COOLER);
  setTile(decor, w, 35, 9, TILES.CHAIR_WOOD);
  setTile(decor, w, 36, 9, TILES.KITCHEN_TABLE);
  setTile(decor, w, 37, 9, TILES.KITCHEN_TABLE);
  setTile(decor, w, 38, 9, TILES.CHAIR_WOOD);
  setTile(decor, w, 33, 12, TILES.PLANT_POT);

  // --- HORIZONTAL DIVIDER WALL y = 14 between (1, 3) and Corridor 2 ---
  for (let x = 2; x <= 26; x++) {
    // Wide open pass from Hall 1 -> Corridor 2 at x = 4..7
    if (x >= 4 && x <= 7) continue;
    // Lower-left doorway of Room 3 -> Corridor 2 at x = 13..14 (matching sketch!)
    if (x === 13 || x === 14) continue;
    setTile(walls, w, x, 14, TILES.CAFE_WALL_BOT);
  }
  setTile(ground, w, 4, 14, TILES.WOOD_FLOOR);
  setTile(ground, w, 5, 14, TILES.CARPET_HALL);
  setTile(ground, w, 6, 14, TILES.CARPET_HALL);
  setTile(ground, w, 7, 14, TILES.WOOD_FLOOR);
  setTile(ground, w, 13, 14, TILES.DOOR_OPEN_H);
  setTile(ground, w, 14, 14, TILES.DOOR_OPEN_H);

  // --- ZONE 2: LONG CORRIDOR WITH WINDOWS ALONG BOTTOM WALL (x = 2..30, y = 15..19) ---
  paintWood(2, 15, 29, 5);
  for (let x = 5; x <= 29; x++) {
    setTile(ground, w, x, 17, TILES.CARPET_HALL);
  }
  // Right wall of Corridor 2 (x = 31, y = 15..20)
  for (let y = 15; y <= 20; y++) {
    setTile(walls, w, 31, y, TILES.CAFE_WALL_BOT);
  }
  // Panoramic evening windows along the ENTIRE bottom wall of Corridor 2 (y = 20)!
  setTile(walls, w, 2, 20, TILES.CAFE_WALL_TOP);
  for (let x = 3; x <= 29; x++) {
    setTile(walls, w, x, 20, TILES.CORRIDOR_WIN_BOT);
  }
  setTile(walls, w, 30, 20, TILES.CAFE_WALL_TOP);

  // Subtle corridor decor (plants near corners, never blocking the route)
  setTile(decor, w, 2, 19, TILES.PLANT_POT);
  setTile(decor, w, 22, 15, TILES.BENCH_L);
  setTile(decor, w, 23, 15, TILES.BENCH_R);

  // --- ZONE 6: TOILET (BOTTOM-RIGHT, FURNISHED INSIDE & LOCKED UNTIL UNLOCKED) ---
  // Back wall above Toilet 6 (y = 15..16, x = 32..40)
  fillRect(walls, w, 31, 15, 11, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 32, 16, 9, 1, TILES.CAFE_WALL_MID);
  setTile(walls, w, 35, 16, TILES.BATH_MIRROR);
  setTile(walls, w, 31, 16, TILES.SIGN_WC); // WC sign right beside the door!

  // Blue tiled floor of Toilet 6 (x = 32..40, y = 17..19)
  fillRect(ground, w, 32, 17, 9, 3, TILES.BATH_FLOOR);
  // Outer right & bottom walls of Toilet 6
  for (let y = 15; y <= 20; y++) {
    setTile(walls, w, 41, y, TILES.CAFE_WALL_BOT);
  }
  fillRect(walls, w, 31, 20, 11, 1, TILES.CAFE_WALL_TOP);

  // Toilet 6 Door at x = 31, y = 18
  setTile(walls, w, 31, 18, 0);
  setTile(ground, w, 31, 18, bathroomUnlocked ? TILES.BATH_FLOOR : TILES.DOOR_LOCKED_V);

  // Fully furnished inside Toilet 6!
  setTile(decor, w, 35, 17, TILES.BATH_SINK);
  setTile(decor, w, 39, 17, TILES.TOILET_SEAT);
  setTile(decor, w, 33, 19, TILES.PLANT_POT);

  // --- COLLIDERS FOR PLAYABLE EXPLORATION ---
  const colliders: Array<[string, number, number, number, number]> = [
    // Perimeter top walls
    ['wall_top_all', 1, 1, 42, 3],
    // Left wall (with entrance door gap at y=5..6 closed by trigger)
    ['wall_left', 1, 4, 1, 17],
    // Bottom window wall of Corridor 2 + Toilet 6
    ['wall_bottom_2', 1, 20, 41, 1],
    // Vertical wall 1|3
    ['wall_1_3', 11, 4, 1, 11],
    // Vertical wall 3|4
    ['wall_3_4', 26, 4, 1, 11],
    // Vertical wall 4|5 (upper & lower segments leaving doorway at y=5..6)
    ['wall_4_5_top', 31, 4, 1, 1],
    ['wall_4_5_bot', 31, 7, 1, 8],
    // Kitchen right & bottom walls
    ['wall_5_right', 42, 4, 1, 11],
    ['wall_5_bot', 31, 14, 12, 1],
    // Horizontal divider y=14 (gaps: x=4..7 for Hall 1, x=13..14 for Room 3)
    ['wall_div_a', 2, 14, 2, 1],
    ['wall_div_b', 8, 14, 5, 1],
    ['wall_div_c', 15, 14, 12, 1],
    // Toilet 6 top, right, and right-corridor walls
    ['wall_6_top', 31, 15, 11, 2],
    ['wall_6_right', 41, 17, 1, 4],
    ['wall_2_right_top', 31, 15, 1, 3],
    ['wall_2_right_bot', 31, 19, 1, 2],
    // Hall 1 furniture (L-reception + side sofa + plant)
    ['reception_top', 7, 6, 4, 1],
    ['reception_leg', 7, 7, 1, 3],
    ['hall_sofa', 2, 11, 1, 2],
    ['hall_plant', 3, 4, 1, 1],
    // Room 3 furniture
    ['room3_tea', 16, 4, 2, 1],
    ['room3_sofa', 21, 4, 3, 1],
    ['room3_lamp', 25, 4, 1, 1],
    ['room3_table', 17, 8, 5, 1],
    ['room3_plant_tl', 12, 4, 1, 1],
    ['room3_plant_br', 25, 12, 1, 1],
    // Corridor 2 bench & plant
    ['corr2_bench', 22, 15, 2, 1],
    ['corr2_plant', 2, 19, 1, 1],
    // Kitchen 5 counters, table & cooler
    ['kitchen_counters', 34, 4, 5, 1],
    ['kitchen_cooler', 41, 4, 1, 1],
    ['kitchen_table', 35, 9, 4, 1],
    ['kitchen_plant', 33, 12, 1, 1],
    // Toilet 6 furnishings
    ['bath_sink', 35, 17, 1, 1],
    ['bath_toilet', 39, 17, 1, 1],
  ];

  // Lock Toilet 6 door unless explicitly unlocked!
  if (!bathroomUnlocked) {
    colliders.push(['toilet_6_locked_door', 31, 18, 1, 1]);
  }

  for (const [id, x, y, cw, ch] of colliders) {
    objects.push({
      id,
      name: id,
      type: 'collider',
      x: x * TILE_SIZE,
      y: y * TILE_SIZE,
      width: cw * TILE_SIZE,
      height: ch * TILE_SIZE,
    });
  }

  // Warm ambient interior lights across all 6 zones + subtle blue evening light along Corridor 2 windows
  const lights = [
    { x: 6, y: 7, r: 54, c: 0xffcf7a, a: 0.16 }, // Hall 1 reception
    { x: 18, y: 8, r: 64, c: 0xffcf7a, a: 0.15 }, // Room 3 main
    { x: 23.5, y: 5.5, r: 54, c: 0xffcf7a, a: 0.2 }, // Room 3 Ayla corner lamp
    { x: 10, y: 17.5, r: 50, c: 0x9ec4ff, a: 0.12 }, // Corridor 2 evening window glow
    { x: 20, y: 17.5, r: 50, c: 0x9ec4ff, a: 0.12 }, // Corridor 2 evening window glow
    { x: 28.5, y: 10, r: 44, c: 0xffcf7a, a: 0.14 }, // Corridor 4
    { x: 37, y: 7.5, r: 56, c: 0xffe4ad, a: 0.16 }, // Kitchen 5
    { x: 36.5, y: 18, r: 34, c: 0xa8d8ff, a: 0.14 }, // Toilet 6 cool light
  ];
  lights.forEach((l, idx) => {
    objects.push({
      id: `ac_light_${idx}`,
      name: `AntiCafe Light ${idx}`,
      type: 'light',
      x: l.x * TILE_SIZE,
      y: l.y * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: l.r, color: l.c, alpha: l.a },
    });
  });

  return {
    name: 'anticafe_full',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

export function buildAntiCafeMap(): TiledCompatibleMap {
  return buildAntiCafeFullMap({ bathroomUnlocked: false });
}

export function buildGroupRoomMap(): TiledCompatibleMap {
  return buildAntiCafeFullMap({ bathroomUnlocked: false });
}

/**
 * HOME BEDROOM — Used for August 7 Prologue (night) and November 2 Epilogue (daytime in bed)
 */
export function buildBedroomMap(mode: 'night' | 'day' = 'night'): TiledCompatibleMap {
  const w = 24;
  const h = 14;
  const ground = createGrid(w, h, TILES.WALL_VOID);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Cozy bedroom wooden floor (x = 5..18, y = 4..11)
  fillRect(ground, w, 5, 4, 14, 8, TILES.BED_FLOOR);
  // Central bedroom rug
  fillRect(ground, w, 9, 7, 6, 4, TILES.BED_RUG);

  // Perimeter bedroom walls
  fillRect(walls, w, 4, 1, 16, 1, TILES.BED_WALL_TOP);
  fillRect(walls, w, 4, 2, 16, 1, TILES.BED_WALL_MID);
  fillRect(walls, w, 4, 3, 16, 1, TILES.BED_WALL_BOT);

  // Windows (night stars for Aug 7, bright daylight sky for Nov 2 at 1:12 PM!)
  const winTile = mode === 'night' ? TILES.BED_WINDOW_NIGHT : TILES.BED_WINDOW_DAY;
  setTile(walls, w, 10, 2, winTile);
  setTile(walls, w, 11, 2, winTile);
  setTile(walls, w, 7, 2, TILES.WALL_POSTER_MUSIC);
  setTile(walls, w, 14, 2, TILES.POSTER_WALL);

  // Side walls & bottom border
  for (let y = 2; y <= 12; y++) {
    setTile(walls, w, 4, y, TILES.BED_WALL_BOT);
    setTile(walls, w, 19, y, TILES.BED_WALL_BOT);
  }
  fillRect(walls, w, 4, 12, 16, 1, TILES.BED_WALL_TOP);

  // Desk with glowing computer monitor on left side (x = 6..8, y = 4)
  setTile(decor, w, 6, 4, TILES.DESK_LEFT);
  setTile(decor, w, 7, 4, TILES.DESK_MONITOR);
  setTile(decor, w, 8, 4, TILES.DESK_RIGHT);
  setTile(decor, w, 7, 5, TILES.CHAIR_WOOD);

  // Bookshelf / Wardrobe & potted plant
  setTile(walls, w, 17, 2, TILES.BOOKSHELF_TOP);
  setTile(walls, w, 17, 3, TILES.BOOKSHELF_BOT);
  setTile(decor, w, 5, 10, TILES.PLANT_POT);
  setTile(decor, w, 18, 10, TILES.POUF_BLUE);

  // Bed & Nightstand on right side (x = 14..15, y = 4..5, nightstand at x = 13, y = 4)
  setTile(decor, w, 13, 4, TILES.NIGHTSTAND);
  setTile(decor, w, 14, 4, TILES.BED_HEAD_L);
  setTile(decor, w, 15, 4, TILES.BED_HEAD_R);
  setTile(decor, w, 14, 5, TILES.BED_BODY_L);
  setTile(decor, w, 15, 5, TILES.BED_BODY_R);

  // Warm ambient lighting (desk glow + bedside lamp + daylight window beam on Nov 2)
  objects.push(
    {
      id: 'desk_glow',
      name: 'Monitor Glow',
      type: 'light',
      x: 7.5 * TILE_SIZE,
      y: 4.5 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 42, color: 0x6ea8ff, alpha: mode === 'night' ? 0.18 : 0.1 },
    },
    {
      id: 'bedside_lamp',
      name: 'Bedside Lamp',
      type: 'light',
      x: 13.5 * TILE_SIZE,
      y: 4.5 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 48, color: 0xffcf7a, alpha: mode === 'night' ? 0.2 : 0.15 },
    }
  );

  if (mode === 'day') {
    objects.push({
      id: 'window_daylight',
      name: 'Daylight Window',
      type: 'light',
      x: 11 * TILE_SIZE,
      y: 5 * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: 64, color: 0xd9ebff, alpha: 0.16 },
    });
  }

  return {
    name: `bedroom_${mode}`,
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

