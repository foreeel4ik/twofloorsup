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
 * SCENE 04 — THE ANTI-CAFE INTERIOR (30x20 tiles)
 * Exact route: ENTER ANTI-CAFE (left door) -> WALK RIGHT -> TURN LEFT (up) -> TURN LEFT AGAIN (left) -> DOOR -> GROUP ROOM
 */
export function buildAntiCafeMap(): TiledCompatibleMap {
  const w = 30;
  const h = 20;
  const ground = createGrid(w, h, TILES.WALL_VOID);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Interior hardwood floor (x = 2..27, y = 4..17)
  for (let y = 4; y <= 17; y++) {
    for (let x = 2; x <= 27; x++) {
      setTile(ground, w, x, y, (x + y) % 2 === 0 ? TILES.WOOD_FLOOR : TILES.WOOD_FLOOR_ALT);
    }
  }

  // Patterned runner carpet highlighting the real corridor flow: RIGHT -> UP -> LEFT -> GROUP DOOR!
  for (let x = 2; x <= 25; x++) setTile(ground, w, x, 14, TILES.CARPET_HALL);
  for (let y = 5; y <= 14; y++) setTile(ground, w, 25, y, TILES.CARPET_HALL);
  for (let x = 13; x <= 25; x++) setTile(ground, w, x, 5, TILES.CARPET_HALL);

  // Outer perimeter walls
  fillRect(walls, w, 1, 1, 28, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 1, 2, 28, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 1, 3, 28, 1, TILES.CAFE_WALL_BOT);
  for (let x = 14; x <= 26; x += 2) {
    setTile(walls, w, x, 2, TILES.CAFE_WALL_LIGHTS);
  }
  setTile(walls, w, 17, 2, TILES.POSTER_WALL);
  setTile(walls, w, 21, 2, TILES.WALL_POSTER_MUSIC);

  // Side walls & bottom wall
  for (let y = 2; y <= 18; y++) {
    setTile(walls, w, 1, y, TILES.CAFE_WALL_BOT);
    setTile(walls, w, 28, y, TILES.CAFE_WALL_BOT);
  }
  fillRect(walls, w, 1, 18, 28, 1, TILES.CAFE_WALL_TOP);

  // Entrance door on LEFT wall (y = 14) from the 2F staircase
  setTile(walls, w, 1, 14, 0);
  setTile(ground, w, 1, 14, TILES.GROUP_DOOR_OPEN);

  // --- CENTRAL PARTITION WALL forming the real corridor U-turn ---
  // Group Room exterior partition sits at x = 2..12, y = 4..8, and lounge divider at x = 12..22, y = 7..9
  fillRect(walls, w, 2, 4, 11, 5, TILES.WALL_VOID);
  fillRect(walls, w, 12, 4, 1, 5, TILES.CAFE_WALL_BOT);
  fillRect(walls, w, 2, 7, 21, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 2, 8, 21, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 2, 9, 21, 1, TILES.CAFE_WALL_BOT);

  // String lights & chalkboard on the lounge interior wall
  setTile(walls, w, 5, 8, TILES.CHALKBOARD);
  setTile(walls, w, 6, 8, TILES.CHALKBOARD);
  setTile(walls, w, 10, 8, TILES.CAFE_WALL_LIGHTS);
  setTile(walls, w, 14, 8, TILES.POSTER_WALL);
  setTile(walls, w, 18, 8, TILES.CAFE_WALL_LIGHTS);

  // GROUP ROOM DOOR at end of upper-left corridor (x = 12, y = 5)
  setTile(walls, w, 12, 5, 0);
  setTile(ground, w, 12, 5, TILES.GROUP_DOOR_OPEN);

  // --- RECEPTION DESK (top-left of main lounge, x = 4..8, y = 10..11) ---
  setTile(decor, w, 4, 11, TILES.COUNTER_FRONT);
  setTile(decor, w, 5, 11, TILES.COUNTER_TEA);
  setTile(decor, w, 6, 11, TILES.COUNTER_TOP);
  setTile(decor, w, 7, 11, TILES.COUNTER_FRONT);
  setTile(decor, w, 8, 11, TILES.PLANT_POT);

  // --- TABLES, CHAIRS, SOFAS & DECOR IN MAIN LOUNGE ---
  // Upper row tables (above runner carpet)
  setTile(decor, w, 12, 11, TILES.CHAIR_WOOD);
  setTile(decor, w, 13, 11, TILES.TABLE_GAMES);
  setTile(decor, w, 14, 11, TILES.CHAIR_WOOD);

  setTile(decor, w, 18, 11, TILES.CHAIR_WOOD);
  setTile(decor, w, 19, 11, TILES.TABLE_TEA);
  setTile(decor, w, 20, 11, TILES.CHAIR_WOOD);

  // Lower row seating (below runner carpet, y = 16)
  setTile(decor, w, 5, 16, TILES.SOFA_L);
  setTile(decor, w, 6, 16, TILES.SOFA_M);
  setTile(decor, w, 7, 16, TILES.SOFA_R);

  setTile(decor, w, 11, 16, TILES.CHAIR_WOOD);
  setTile(decor, w, 12, 16, TILES.TABLE_TEA);
  setTile(decor, w, 13, 16, TILES.CHAIR_WOOD);

  setTile(decor, w, 17, 16, TILES.CHAIR_WOOD);
  setTile(decor, w, 18, 16, TILES.TABLE_GAMES);
  setTile(decor, w, 19, 16, TILES.CHAIR_WOOD);

  // Corner lamps & bookshelves
  setTile(decor, w, 27, 4, TILES.LAMP_FLOOR);
  setTile(decor, w, 27, 16, TILES.PLANT_POT);
  setTile(decor, w, 22, 16, TILES.POUF_BLUE);
  setTile(decor, w, 23, 16, TILES.POUF_PLUM);
  setTile(walls, w, 25, 2, TILES.BOOKSHELF_TOP);
  setTile(walls, w, 25, 3, TILES.BOOKSHELF_BOT);

  // Warm interior pendant lights
  const lamps = [
    { x: 6, y: 12, r: 52 },
    { x: 13, y: 13, r: 54 },
    { x: 20, y: 13, r: 54 },
    { x: 25, y: 8, r: 46 },
    { x: 18, y: 5, r: 44 },
    { x: 13, y: 5.5, r: 36 },
  ];
  lamps.forEach((l, i) => {
    objects.push({
      id: `cafe_light_${i}`,
      name: `Cafe Lamp ${i}`,
      type: 'light',
      x: l.x * TILE_SIZE,
      y: l.y * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: l.r, color: 0xffca78, alpha: 0.16 },
    });
  });

  return {
    name: 'anticafe',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
}

/**
 * SCENE 05, 06, 07 & PLAYABLE — THE GROUP ROOM (24x16 tiles)
 * Lively private anti-cafe gathering room where the group chat meets.
 */
export function buildGroupRoomMap(): TiledCompatibleMap {
  const w = 24;
  const h = 16;
  const ground = createGrid(w, h, TILES.WALL_VOID);
  const walls = createGrid(w, h, 0);
  const decor = createGrid(w, h, 0);
  const overlay = createGrid(w, h, 0);
  const objects: TiledRectObject[] = [];

  // Hardwood floor (x = 2..21, y = 4..13)
  for (let y = 4; y <= 13; y++) {
    for (let x = 2; x <= 21; x++) {
      setTile(ground, w, x, y, (x + y) % 2 === 0 ? TILES.WOOD_FLOOR : TILES.WOOD_FLOOR_ALT);
    }
  }

  // Central cozy rug
  fillRect(ground, w, 7, 6, 10, 6, TILES.CARPET_GROUP);

  // Perimeter walls
  fillRect(walls, w, 1, 1, 22, 1, TILES.CAFE_WALL_TOP);
  fillRect(walls, w, 1, 2, 22, 1, TILES.CAFE_WALL_MID);
  fillRect(walls, w, 1, 3, 22, 1, TILES.CAFE_WALL_BOT);

  // Back wall string lights, posters & board-game bookshelves
  for (let x = 3; x <= 20; x += 2) {
    setTile(walls, w, x, 2, TILES.CAFE_WALL_LIGHTS);
  }
  setTile(walls, w, 4, 2, TILES.BOOKSHELF_TOP);
  setTile(walls, w, 4, 3, TILES.BOOKSHELF_BOT);
  setTile(walls, w, 8, 2, TILES.POSTER_WALL);
  setTile(walls, w, 14, 2, TILES.WALL_POSTER_MUSIC);
  setTile(walls, w, 19, 2, TILES.POSTER_WALL);

  // Side walls & bottom wall
  for (let y = 2; y <= 14; y++) {
    setTile(walls, w, 1, y, TILES.CAFE_WALL_BOT);
    setTile(walls, w, 22, y, TILES.CAFE_WALL_BOT);
  }
  fillRect(walls, w, 1, 14, 22, 1, TILES.CAFE_WALL_TOP);

  // Entry doorway on the left wall (y = 11)
  setTile(walls, w, 1, 11, 0);
  setTile(ground, w, 1, 11, TILES.GROUP_DOOR_OPEN);

  // --- FURNITURE ---
  // Upper-right lounge sofa (where the female protagonist stands/relaxes nearby!)
  setTile(decor, w, 16, 4, TILES.SOFA_L);
  setTile(decor, w, 17, 4, TILES.SOFA_M);
  setTile(decor, w, 18, 4, TILES.SOFA_R);
  setTile(decor, w, 20, 4, TILES.LAMP_FLOOR);

  // Tea & cookie side table (upper-left)
  setTile(decor, w, 6, 4, TILES.TABLE_TEA);
  setTile(decor, w, 7, 4, TILES.TABLE_WOOD);

  // Central board-game table
  setTile(decor, w, 10, 8, TILES.TABLE_GAMES);
  setTile(decor, w, 11, 8, TILES.TABLE_TEA);
  setTile(decor, w, 12, 8, TILES.TABLE_GAMES);
  setTile(decor, w, 9, 8, TILES.CHAIR_WOOD);
  setTile(decor, w, 13, 8, TILES.CHAIR_WOOD);

  // Casual poufs & corner plants
  setTile(decor, w, 11, 10, TILES.POUF_BLUE);
  setTile(decor, w, 15, 11, TILES.POUF_PLUM);
  setTile(decor, w, 2, 4, TILES.PLANT_POT);
  setTile(decor, w, 21, 12, TILES.PLANT_POT);

  // --- COLLIDERS for FirstPlayableScene ---
  const colliders: Array<[string, number, number, number, number]> = [
    ['wall_top', 1, 1, 22, 3],
    ['wall_bottom', 1, 14, 22, 1],
    ['wall_left_top', 1, 4, 1, 7],
    ['wall_left_bot', 1, 12, 1, 2],
    ['wall_right', 22, 4, 1, 10],
    ['sofa_top', 16, 4, 3, 1],
    ['lamp_corner', 20, 4, 1, 1],
    ['tea_table', 6, 4, 2, 1],
    ['center_table', 9, 8, 5, 1],
    ['plant_tl', 2, 4, 1, 1],
    ['plant_br', 21, 12, 1, 1],
  ];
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

  // Warm ambient lamps (extra warm halo near the corner floor lamp by the female protagonist)
  const roomLights = [
    { x: 6, y: 5, r: 46, a: 0.14 },
    { x: 11.5, y: 8.5, r: 58, a: 0.15 },
    { x: 19, y: 5, r: 56, a: 0.2 },
  ];
  roomLights.forEach((l, idx) => {
    objects.push({
      id: `room_light_${idx}`,
      name: `Room Light ${idx}`,
      type: 'light',
      x: l.x * TILE_SIZE,
      y: l.y * TILE_SIZE,
      width: 16,
      height: 16,
      properties: { radius: l.r, color: 0xffcf7a, alpha: l.a },
    });
  });

  return {
    name: 'group_room',
    width: w,
    height: h,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    layers: { ground, walls, decor, overlay },
    objects,
  };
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

